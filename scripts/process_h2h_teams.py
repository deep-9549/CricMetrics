from __future__ import annotations

from collections import defaultdict

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_numeric, write_json


def build_match_summary(df: pd.DataFrame) -> pd.DataFrame:
    cols = [
        "match_id",
        "date",
        "season",
        "venue",
        "city",
        "match_won_by",
        "win_outcome",
        "toss_winner",
        "toss_decision",
        "innings",
        "batting_team",
    ]
    base = df[cols].copy()

    teams = (
        base[["match_id", "batting_team"]]
        .dropna()
        .drop_duplicates()
        .groupby("match_id")["batting_team"]
        .agg(list)
        .reset_index()
    )

    first_rows = base.sort_values(["match_id", "innings"]).groupby("match_id").first().reset_index()
    summary = first_rows.merge(teams, on="match_id", how="left", suffixes=("", "_list"))
    summary = summary.rename(columns={"batting_team_list": "teams"})
    summary = summary[summary["teams"].apply(lambda x: isinstance(x, list) and len(x) >= 2)].copy()

    summary["team_a"] = summary["teams"].apply(lambda t: sorted([str(t[0]), str(t[1])])[0])
    summary["team_b"] = summary["teams"].apply(lambda t: sorted([str(t[0]), str(t[1])])[1])
    summary["pair_key"] = summary["team_a"] + "_" + summary["team_b"]
    return summary


def top_batters(df: pd.DataFrame, match_ids: list, team: str) -> list[dict]:
    g = (
        df[(df["match_id"].isin(match_ids)) & (df["batting_team"] == team)]
        .groupby("batter", dropna=False)["runs_batter"]
        .sum()
        .sort_values(ascending=False)
        .head(3)
    )
    return [{"name": str(name), "runs": round2(val)} for name, val in g.items()]


def top_bowlers(df: pd.DataFrame, match_ids: list, team: str) -> list[dict]:
    g = (
        df[(df["match_id"].isin(match_ids)) & (df["bowling_team"] == team)]
        .groupby("bowler", dropna=False)["bowler_wicket"]
        .sum()
        .sort_values(ascending=False)
        .head(3)
    )
    return [{"name": str(name), "wickets": int(val)} for name, val in g.items()]


def avg_runrate_by_over(df: pd.DataFrame, match_ids: list, team: str) -> list[dict]:
    team_df = df[(df["match_id"].isin(match_ids)) & (df["batting_team"] == team)]
    innings_over = (
        team_df.groupby(["match_id", "innings", "over"], dropna=False)["runs_total"].sum().reset_index()
    )
    result = []
    for over in range(20):
        og = innings_over[innings_over["over"] == over]
        result.append({"over": over, "avg_runs": round2(og["runs_total"].mean() if not og.empty else 0)})
    return result


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "over",
            "runs_total",
            "runs_batter",
            "bowler_wicket",
            "season",
            "valid_ball",
        ],
    )

    match_summary = build_match_summary(df)

    innings_totals = (
        df.groupby(["match_id", "innings", "batting_team"], dropna=False)["runs_total"].sum().reset_index()
    )

    all_teams = sorted(
        set(match_summary["team_a"].unique().tolist() + match_summary["team_b"].unique().tolist())
    )

    rivalries: dict[str, dict] = {}

    for pair_key, sg in match_summary.groupby("pair_key"):
        team_a = str(sg.iloc[0]["team_a"])
        team_b = str(sg.iloc[0]["team_b"])
        match_ids = sg["match_id"].tolist()

        wins_a = int((sg["match_won_by"] == team_a).sum())
        wins_b = int((sg["match_won_by"] == team_b).sum())
        no_results = int(len(sg) - wins_a - wins_b)
        toss_wins_a = int((sg["toss_winner"] == team_a).sum())
        toss_wins_b = int((sg["toss_winner"] == team_b).sum())

        first_innings = innings_totals[innings_totals["innings"] == 1]
        avg_score_a = round2(
            first_innings[(first_innings["match_id"].isin(match_ids)) & (first_innings["batting_team"] == team_a)][
                "runs_total"
            ].mean()
            if not first_innings.empty
            else 0
        )
        avg_score_b = round2(
            first_innings[(first_innings["match_id"].isin(match_ids)) & (first_innings["batting_team"] == team_b)][
                "runs_total"
            ].mean()
            if not first_innings.empty
            else 0
        )

        venue_counts = (
            sg["venue"]
            .fillna("Unknown Venue")
            .value_counts()
            .rename_axis("venue")
            .reset_index(name="count")
        )
        venues = [{"venue": str(row["venue"]), "count": int(row["count"])} for _, row in venue_counts.iterrows()]

        timeline = []
        for _, row in (
            sg.sort_values("date")[["date", "season", "match_won_by", "win_outcome", "venue"]]
            .rename(columns={"match_won_by": "winner", "win_outcome": "margin"})
            .iterrows()
        ):
            season_value = row.get("season")
            timeline.append(
                {
                    "date": row.get("date"),
                    "season": str(int(season_value)) if pd.notna(season_value) else None,
                    "winner": row.get("winner"),
                    "margin": row.get("margin"),
                    "venue": row.get("venue"),
                }
            )

        score_dist_a = first_innings[
            (first_innings["match_id"].isin(match_ids)) & (first_innings["batting_team"] == team_a)
        ]["runs_total"].tolist()
        score_dist_b = first_innings[
            (first_innings["match_id"].isin(match_ids)) & (first_innings["batting_team"] == team_b)
        ]["runs_total"].tolist()

        rivalries[pair_key] = {
            "team_a": team_a,
            "team_b": team_b,
            "matches_played": int(len(sg)),
            "team_a_wins": wins_a,
            "team_b_wins": wins_b,
            "no_results": no_results,
            "toss_wins_a": toss_wins_a,
            "toss_wins_b": toss_wins_b,
            "avg_score_a": avg_score_a,
            "avg_score_b": avg_score_b,
            "venues": venues,
            "match_timeline": timeline,
            "top_batters_a": top_batters(df, match_ids, team_a),
            "top_batters_b": top_batters(df, match_ids, team_b),
            "top_bowlers_a": top_bowlers(df, match_ids, team_a),
            "top_bowlers_b": top_bowlers(df, match_ids, team_b),
            "avg_runrate_by_over_a": avg_runrate_by_over(df, match_ids, team_a),
            "avg_runrate_by_over_b": avg_runrate_by_over(df, match_ids, team_b),
            "score_distribution_a": [round2(v) for v in score_dist_a],
            "score_distribution_b": [round2(v) for v in score_dist_b],
        }

    payload = {"all_teams": all_teams, "rivalries": rivalries}
    write_json("h2h_teams.json", payload)
    print(f"h2h_teams.json written with {len(rivalries)} rivalries")


if __name__ == "__main__":
    main()

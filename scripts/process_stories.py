from __future__ import annotations

import re

import pandas as pd

from shared_utils import read_ipl_data, round2, to_bool, to_numeric, write_json


MCCULLUM_MATCH_ID = 335982


def parse_margin(value: str) -> float:
    if not isinstance(value, str):
        return 0.0
    m = re.search(r"(\d+)", value)
    return float(m.group(1)) if m else 0.0


def parse_margin_type(value: str) -> str:
    if not isinstance(value, str):
        return "other"
    lowered = value.lower()
    if "wicket" in lowered:
        return "wickets"
    if "run" in lowered:
        return "runs"
    return "other"


def balls_to_overs(balls: int) -> str:
    full_overs = balls // 6
    rem = balls % 6
    return f"{full_overs}.{rem}"


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "over",
            "ball",
            "runs_batter",
            "runs_total",
            "season",
            "team_runs",
            "runs_target",
            "bowler_wicket",
            "runs_bowler",
            "valid_ball",
        ],
    )

    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False

    mcc = df[(df["match_id"] == MCCULLUM_MATCH_ID) & (df["batter"].astype(str).str.contains("McCullum", case=False, na=False))]
    mcc = mcc.sort_values(["innings", "over", "ball"], kind="mergesort").copy()
    mcc["cumulative_runs"] = mcc["runs_batter"].cumsum()

    mccullum_158 = [
        {
            "ball_no": int(i + 1),
            "over": int(row["over"]) if pd.notna(row["over"]) else None,
            "ball": int(row["ball"]) if pd.notna(row["ball"]) else None,
            "runs_batter": round2(row["runs_batter"]),
            "runs_total": round2(row["runs_total"]),
            "cumulative_runs": round2(row["cumulative_runs"]),
            "wicket": bool(row["striker_out_bool"]),
            "extra_type": str(row["extra_type"]) if pd.notna(row["extra_type"]) else None,
        }
        for i, (_, row) in enumerate(mcc.iterrows())
    ]

    over19 = df[df["over"] == 19].copy()
    clutch_moments = []
    if not over19.empty:
        first_ball_over19 = over19.sort_values(["match_id", "innings", "ball"]).groupby(["match_id", "innings"]).first().reset_index()

        for _, row in first_ball_over19.iterrows():
            target = row.get("runs_target", float("nan"))
            team_runs = row.get("team_runs", float("nan"))
            if pd.isna(target) or pd.isna(team_runs):
                continue

            required_start = float(target - (team_runs - row.get("runs_total", 0)))
            if required_start >= 10:
                continue

            mid = row["match_id"]
            innings = row["innings"]
            innings_rows = over19[(over19["match_id"] == mid) & (over19["innings"] == innings)]
            winner = df[df["match_id"] == mid]["match_won_by"].dropna()
            winner_name = str(winner.iloc[0]) if not winner.empty else "Unknown"

            for _, b in innings_rows.iterrows():
                clutch_moments.append(
                    {
                        "match_id": int(mid),
                        "date": str(b.get("date", "")),
                        "season": str(int(b["season"])) if pd.notna(b["season"]) else "Unknown",
                        "batter": str(b.get("batter", "")),
                        "bowler": str(b.get("bowler", "")),
                        "batting_team": str(b.get("batting_team", "")),
                        "bowling_team": str(b.get("bowling_team", "")),
                        "runs_needed_start_over": round2(required_start),
                        "outcome": str(b.get("win_outcome", "")),
                        "winner": winner_name,
                    }
                )

    match_meta = (
        df[["match_id", "date", "match_won_by", "win_outcome", "venue", "season", "superover_winner"]]
        .drop_duplicates(subset=["match_id"])
        .copy()
    )
    match_meta["margin_value"] = match_meta["win_outcome"].astype(str).apply(parse_margin)
    match_meta["margin_type"] = match_meta["win_outcome"].astype(str).apply(parse_margin_type)

    biggest_wins_runs = (
        match_meta[match_meta["margin_type"] == "runs"]
        .sort_values("margin_value", ascending=False)
        .head(20)
    )
    biggest_wins_wickets = (
        match_meta[match_meta["margin_type"] == "wickets"]
        .sort_values("margin_value", ascending=False)
        .head(20)
    )

    biggest_wins = (
        pd.concat([biggest_wins_runs, biggest_wins_wickets], ignore_index=True)
        .rename(columns={"match_won_by": "winner", "win_outcome": "margin"})
    )

    # Determine loser from participating teams.
    teams_per_match = (
        df[["match_id", "batting_team"]]
        .drop_duplicates()
        .groupby("match_id")["batting_team"]
        .agg(list)
        .to_dict()
    )

    biggest_wins_records = []
    for _, r in biggest_wins.iterrows():
        mid = int(r["match_id"])
        teams = teams_per_match.get(r["match_id"], [])
        loser = "Unknown"
        for team in teams:
            if str(team) != str(r["winner"]):
                loser = str(team)
                break

        match_rows = df[df["match_id"] == mid].copy()
        innings_summary = []
        for innings_no in sorted(match_rows["innings"].dropna().unique()):
            innings_rows = match_rows[match_rows["innings"] == innings_no]
            if innings_rows.empty:
                continue

            batting_team_series = innings_rows["batting_team"].dropna()
            batting_team = str(batting_team_series.iloc[0]) if not batting_team_series.empty else "Unknown"

            runs_total = int(innings_rows["runs_total"].fillna(0).sum())
            wickets = int(innings_rows["bowler_wicket"].fillna(0).sum())
            valid_balls = int(innings_rows["valid_ball"].fillna(0).sum())

            batting_cards = (
                innings_rows.groupby("batter", dropna=False)
                .agg(
                    runs=("runs_batter", "sum"),
                    balls=("valid_ball", "sum"),
                    fours=("runs_batter", lambda s: int((s == 4).sum())),
                    sixes=("runs_batter", lambda s: int((s == 6).sum())),
                    dismissals=("striker_out_bool", "sum"),
                )
                .reset_index()
            )
            batting_cards = batting_cards[
                batting_cards["batter"].notna() & (batting_cards["batter"].astype(str).str.strip() != "")
            ]
            batting_cards = batting_cards.sort_values(["runs", "balls"], ascending=[False, True])

            bowling_cards = (
                innings_rows.groupby("bowler", dropna=False)
                .agg(
                    wickets=("bowler_wicket", "sum"),
                    runs=("runs_bowler", "sum"),
                    balls=("valid_ball", "sum"),
                )
                .reset_index()
            )
            bowling_cards = bowling_cards[
                bowling_cards["bowler"].notna() & (bowling_cards["bowler"].astype(str).str.strip() != "")
            ]
            bowling_cards = bowling_cards.sort_values(["wickets", "runs"], ascending=[False, True])

            innings_summary.append(
                {
                    "innings": int(innings_no),
                    "batting_team": batting_team,
                    "runs": runs_total,
                    "wickets": wickets,
                    "balls": valid_balls,
                    "overs": balls_to_overs(valid_balls),
                    "batting": [
                        {
                            "name": str(br["batter"]),
                            "runs": round2(br["runs"]),
                            "balls": int(br["balls"]),
                            "fours": int(br["fours"]),
                            "sixes": int(br["sixes"]),
                            "out": bool(br["dismissals"]),
                        }
                        for _, br in batting_cards.iterrows()
                    ],
                    "bowling": [
                        {
                            "name": str(bw["bowler"]),
                            "wickets": int(bw["wickets"]),
                            "runs": round2(bw["runs"]),
                            "balls": int(bw["balls"]),
                            "overs": balls_to_overs(int(bw["balls"])),
                        }
                        for _, bw in bowling_cards.iterrows()
                    ],
                }
            )

        biggest_wins_records.append(
            {
                "match_id": mid,
                "date": str(r["date"]),
                "winner": str(r["winner"]),
                "loser": loser,
                "margin": str(r["margin"]),
                "margin_type": str(r.get("margin_type", "other")),
                "venue": str(r["venue"]),
                "season": str(int(r["season"])) if pd.notna(r["season"]) else "Unknown",
                "scorecard": {
                    "teams": [str(team) for team in teams],
                    "innings": innings_summary,
                },
            }
        )

    super_over_meta = match_meta[
        match_meta["superover_winner"].notna()
        & (match_meta["superover_winner"].astype(str).str.strip() != "")
    ].copy()
    super_over_meta["date_sort"] = pd.to_datetime(super_over_meta["date"], errors="coerce", dayfirst=True)

    super_over_matches = []
    for _, r in super_over_meta.sort_values(["season", "date_sort", "match_id"], kind="mergesort").iterrows():
        teams = teams_per_match.get(r["match_id"], [])
        team1 = str(teams[0]) if len(teams) > 0 else "Unknown"
        team2 = str(teams[1]) if len(teams) > 1 else "Unknown"
        super_winner = str(r["superover_winner"])
        super_over_matches.append(
            {
                "match_id": int(r["match_id"]),
                "date": str(r["date"]),
                "season": str(int(r["season"])) if pd.notna(r["season"]) else "Unknown",
                "venue": str(r["venue"]),
                "team1": team1,
                "team2": team2,
                "match_winner": str(r["match_won_by"]),
                "superover_winner": super_winner,
                "margin": str(r["win_outcome"]),
            }
        )

    by_team = {}
    for row in super_over_matches:
        participants = [row["team1"], row["team2"]]
        for team in participants:
            if team == "Unknown":
                continue
            by_team.setdefault(team, {"played": 0, "won": 0})
            by_team[team]["played"] += 1
            if row["superover_winner"] == team:
                by_team[team]["won"] += 1

    super_over_by_team = [
        {
            "team": team,
            "played": stats["played"],
            "won": stats["won"],
            "lost": int(stats["played"] - stats["won"]),
            "win_pct": round2((stats["won"] * 100.0) / stats["played"]) if stats["played"] else 0.0,
        }
        for team, stats in by_team.items()
    ]
    super_over_by_team = sorted(super_over_by_team, key=lambda item: (item["won"], item["played"]), reverse=True)

    by_season_counts = {}
    for row in super_over_matches:
        by_season_counts[row["season"]] = by_season_counts.get(row["season"], 0) + 1

    super_over_by_season = [
        {"season": season, "matches": count}
        for season, count in sorted(by_season_counts.items(), key=lambda item: item[0])
    ]

    top_team = super_over_by_team[0]["team"] if super_over_by_team else "N/A"
    super_over_summary = {
        "total_matches": int(len(super_over_matches)),
        "unique_teams": int(len(by_team)),
        "top_team": top_team,
    }

    batting_innings = (
        df.groupby(["match_id", "innings", "batter"], dropna=False)
        .agg(
            runs=("runs_batter", "sum"),
            balls=("ball", "count"),
            batting_team=("batting_team", "first"),
        )
        .reset_index()
        .sort_values("runs", ascending=False)
        .head(20)
    )

    bowling_innings = (
        df.groupby(["match_id", "innings", "bowler"], dropna=False)
        .agg(
            wickets=("bowler_wicket", "sum"),
            runs=("runs_bowler", "sum"),
            bowling_team=("bowling_team", "first"),
        )
        .reset_index()
        .sort_values(["wickets", "runs"], ascending=[False, True])
        .head(20)
    )

    dominant_innings = {
        "batting": [
            {
                "match_id": int(r["match_id"]),
                "innings": int(r["innings"]),
                "name": str(r["batter"]),
                "team": str(r["batting_team"]) if pd.notna(r["batting_team"]) else "Unknown",
                "opposition": next(
                    (
                        str(team)
                        for team in teams_per_match.get(r["match_id"], [])
                        if str(team) != str(r["batting_team"])
                    ),
                    "Unknown",
                ),
                "runs": round2(r["runs"]),
                "balls": int(r["balls"]),
            }
            for _, r in batting_innings.iterrows()
            if pd.notna(r["batter"]) and str(r["batter"]).strip()
        ],
        "bowling": [
            {
                "match_id": int(r["match_id"]),
                "innings": int(r["innings"]),
                "name": str(r["bowler"]),
                "team": str(r["bowling_team"]) if pd.notna(r["bowling_team"]) else "Unknown",
                "opposition": next(
                    (
                        str(team)
                        for team in teams_per_match.get(r["match_id"], [])
                        if str(team) != str(r["bowling_team"])
                    ),
                    "Unknown",
                ),
                "wickets": int(r["wickets"]),
                "runs": round2(r["runs"]),
            }
            for _, r in bowling_innings.iterrows()
            if pd.notna(r["bowler"]) and str(r["bowler"]).strip()
        ],
    }

    payload = {
        "mccullum_158": mccullum_158,
        "clutch_moments": clutch_moments,
        "biggest_wins": biggest_wins_records,
        "dominant_innings": dominant_innings,
        "super_over": {
            "summary": super_over_summary,
            "by_team": super_over_by_team,
            "by_season": super_over_by_season,
            "matches": super_over_matches,
        },
    }

    write_json("stories.json", payload)
    print("stories.json written")


if __name__ == "__main__":
    main()

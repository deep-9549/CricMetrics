from __future__ import annotations

import re
from collections import defaultdict

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_numeric, write_json

TARGET_BUCKETS = ["<140", "140-149", "150-159", "160-169", "170-179", "180-189", "190-199", "200+"]

TEAM_CITY_HINTS = {
    "Chennai": ["Chennai"],
    "Mumbai": ["Mumbai"],
    "Kolkata": ["Kolkata"],
    "Delhi": ["Delhi"],
    "Bangalore": ["Bangalore", "Bengaluru"],
    "Hyderabad": ["Hyderabad"],
    "Jaipur": ["Jaipur", "Rajasthan"],
    "Mohali": ["Punjab", "Mohali"],
    "Pune": ["Pune"],
    "Ahmedabad": ["Ahmedabad", "Gujarat"],
    "Dharamsala": ["Dharamsala"],
    "Indore": ["Indore"],
    "Ranchi": ["Ranchi"],
    "Nagpur": ["Nagpur"],
    "Vizag": ["Vizag", "Visakhapatnam"],
}


def bucket_target(target: float) -> str:
    if target < 140:
        return "<140"
    if target >= 200:
        return "200+"
    lower = int(target // 10 * 10)
    return f"{lower}-{lower + 9}"


def build_match_summary(df: pd.DataFrame) -> pd.DataFrame:
    cols = [
        "match_id",
        "date",
        "season",
        "city",
        "match_won_by",
        "toss_winner",
        "toss_decision",
        "superover_winner",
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
    summary["team1"] = summary["teams"].apply(lambda x: str(x[0]))
    summary["team2"] = summary["teams"].apply(lambda x: str(x[1]))
    return summary


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "runs_total",
            "season",
            "valid_ball",
        ],
    )

    innings_totals = (
        df.groupby(["match_id", "innings", "batting_team"], dropna=False)["runs_total"].sum().reset_index()
    )
    match_summary = build_match_summary(df)

    teams = sorted(set(match_summary["team1"]).union(set(match_summary["team2"])))

    season_stats: dict[str, dict] = {team: {} for team in teams}

    for team in teams:
        team_matches = match_summary[(match_summary["team1"] == team) | (match_summary["team2"] == team)]

        for season, sg in team_matches.groupby("season", dropna=False):
            season_key = str(int(season)) if pd.notna(season) else "Unknown"
            wins = int((sg["match_won_by"] == team).sum())
            losses = int(((sg["match_won_by"] != team) & (sg["match_won_by"].notna())).sum())
            no_results = int(len(sg) - wins - losses)
            toss_wins = int((sg["toss_winner"] == team).sum())

            season_match_ids = sg["match_id"].tolist()
            team_innings = innings_totals[
                (innings_totals["match_id"].isin(season_match_ids)) & (innings_totals["batting_team"] == team)
            ]

            avg_score_batting_first = round2(team_innings[team_innings["innings"] == 1]["runs_total"].mean() or 0)
            avg_score_chasing = round2(team_innings[team_innings["innings"] == 2]["runs_total"].mean() or 0)

            bat_first_wins = 0
            field_first_wins = 0
            chase_buckets = {bucket: {"attempts": 0, "successes": 0} for bucket in TARGET_BUCKETS}

            for _, match in sg.iterrows():
                mid = match["match_id"]
                winner = match["match_won_by"]

                first_innings_row = innings_totals[(innings_totals["match_id"] == mid) & (innings_totals["innings"] == 1)]
                second_innings_row = innings_totals[(innings_totals["match_id"] == mid) & (innings_totals["innings"] == 2)]

                if not first_innings_row.empty:
                    first_team = str(first_innings_row.iloc[0]["batting_team"])
                    if winner == team:
                        if first_team == team:
                            bat_first_wins += 1
                        else:
                            field_first_wins += 1

                if not second_innings_row.empty and str(second_innings_row.iloc[0]["batting_team"]) == team and not first_innings_row.empty:
                    target = float(first_innings_row.iloc[0]["runs_total"] + 1)
                    bucket = bucket_target(target)
                    if bucket in chase_buckets:
                        chase_buckets[bucket]["attempts"] += 1
                        if winner == team:
                            chase_buckets[bucket]["successes"] += 1

            season_stats[team][season_key] = {
                "wins": wins,
                "losses": losses,
                "no_results": no_results,
                "toss_wins": toss_wins,
                "toss_win_pct": round2(safe_div(toss_wins * 100, len(sg))),
                "bat_first_wins": bat_first_wins,
                "field_first_wins": field_first_wins,
                "avg_score_batting_first": avg_score_batting_first,
                "avg_score_chasing": avg_score_chasing,
                "run_chase_success": chase_buckets,
            }

    alltime = {}
    for team in teams:
        team_matches = match_summary[(match_summary["team1"] == team) | (match_summary["team2"] == team)]
        wins = team_matches[team_matches["match_won_by"] == team]

        city_hits = 0
        for _, row in wins.iterrows():
            city = str(row["city"]) if pd.notna(row["city"]) else ""
            hints = []
            for key, values in TEAM_CITY_HINTS.items():
                if key.lower() in team.lower():
                    hints.extend(values)
            if any(h.lower() in city.lower() for h in hints):
                city_hits += 1

        superover_played = team_matches[team_matches["superover_winner"].notna() & (team_matches["superover_winner"].astype(str).str.strip() != "")]
        superover_won = int((superover_played["superover_winner"] == team).sum())

        alltime[team] = {
            "home_wins": city_hits,
            "away_wins": int(len(wins) - city_hits),
            "superover_record": {
                "played": int(len(superover_played)),
                "won": superover_won,
                "lost": int(len(superover_played) - superover_won),
            },
        }

    payload = {"teams": teams, "season_stats": season_stats, "alltime": alltime}
    write_json("teams.json", payload)
    print(f"teams.json written with {len(teams)} teams")


if __name__ == "__main__":
    main()

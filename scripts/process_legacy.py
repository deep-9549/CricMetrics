from __future__ import annotations

from collections import defaultdict

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_bool, to_numeric, write_json


def format_season(value: float) -> str:
    return str(int(value)) if pd.notna(value) else "Unknown"


def build_cap_race_frames(
    season_matches: pd.DataFrame,
    season_match_player: pd.DataFrame,
    player_col: str,
    value_col: str,
    out_col: str,
) -> dict[str, list[dict]]:
    frames_by_season: dict[str, list[dict]] = {}

    for season, match_group in season_matches.groupby("season", dropna=False):
        season_key = format_season(season)
        ordered_matches = match_group.sort_values(["match_date", "match_id"], kind="mergesort")
        cumulative: defaultdict[str, float] = defaultdict(float)
        frames: list[dict] = []

        for _, match_row in ordered_matches.iterrows():
            mid = match_row["match_id"]
            rows = season_match_player[
                (season_match_player["season"] == season) & (season_match_player["match_id"] == mid)
            ]

            for _, player_row in rows.iterrows():
                player_name = player_row.get(player_col)
                if pd.isna(player_name) or str(player_name).strip() == "":
                    continue
                cumulative[str(player_name)] += float(player_row.get(value_col, 0) or 0)

            leaders = sorted(cumulative.items(), key=lambda item: item[1], reverse=True)[:10]
            frame = {
                "match_id": int(match_row["match_id"]),
                "date": str(match_row["date"]),
                "leaders": [{"name": name, out_col: round2(value)} for name, value in leaders],
            }
            frames.append(frame)

        frames_by_season[season_key] = frames

    return frames_by_season


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "runs_batter",
            "valid_ball",
            "bowler_wicket",
            "runs_bowler",
            "season",
        ],
    )

    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False

    match_dates = (
        df[["season", "match_id", "date"]]
        .drop_duplicates(subset=["match_id"])
        .copy()
    )
    match_dates["match_date"] = pd.to_datetime(match_dates["date"], errors="coerce", dayfirst=True)

    batter_innings = (
        df.groupby(["batter", "match_id", "innings"], dropna=False)["runs_batter"].sum().reset_index()
    )

    batters = []
    for batter, g in df.groupby("batter", dropna=False):
        if pd.isna(batter) or str(batter).strip() == "":
            continue
        valid = g[g["valid_ball"] == 1]
        runs = float(g["runs_batter"].sum())
        balls = int(valid.shape[0])
        dismissals = int(g["striker_out_bool"].sum())
        innings = int(g[["match_id", "innings"]].drop_duplicates().shape[0])
        innings_runs = batter_innings[batter_innings["batter"] == batter]["runs_batter"]

        batters.append(
            {
                "name": str(batter),
                "runs": round2(runs),
                "balls": balls,
                "innings": innings,
                "avg": round2(safe_div(runs, dismissals)),
                "sr": round2(safe_div(runs * 100, balls)),
                "fours": int((g["runs_batter"] == 4).sum()),
                "sixes": int((g["runs_batter"] == 6).sum()),
                "fifties": int(((innings_runs >= 50) & (innings_runs < 100)).sum()),
                "hundreds": int((innings_runs >= 100).sum()),
            }
        )

    batters.sort(key=lambda x: x["runs"], reverse=True)

    bowlers = []
    for bowler, g in df.groupby("bowler", dropna=False):
        if pd.isna(bowler) or str(bowler).strip() == "":
            continue
        valid = g[g["valid_ball"] == 1]
        wickets = int(g["bowler_wicket"].fillna(0).sum())
        balls = int(valid.shape[0])
        runs = float(g["runs_bowler"].sum())
        matches = int(g["match_id"].nunique())

        bowlers.append(
            {
                "name": str(bowler),
                "wickets": wickets,
                "economy": round2(safe_div(runs * 6, balls)),
                "avg": round2(safe_div(runs, wickets)),
                "sr": round2(safe_div(balls, wickets)),
                "matches": matches,
            }
        )

    bowlers.sort(key=lambda x: x["wickets"], reverse=True)

    potm = (
        df[["match_id", "player_of_match"]]
        .drop_duplicates(subset=["match_id"])
        .dropna(subset=["player_of_match"])
    )
    potm_counts = potm["player_of_match"].value_counts().to_dict()

    debut_stats = {}
    for player, g in df.groupby("batter", dropna=False):
        if pd.isna(player) or str(player).strip() == "":
            continue
        first_match = g["match_id"].min()
        fg = g[g["match_id"] == first_match]
        debut_stats[str(player)] = {
            "first_match_id": int(first_match),
            "batting_runs": round2(fg["runs_batter"].sum()),
            "batting_balls": int((fg["valid_ball"] == 1).sum()),
            "wickets": 0,
        }

    for player, g in df.groupby("bowler", dropna=False):
        if pd.isna(player) or str(player).strip() == "":
            continue
        first_match = g["match_id"].min()
        fg = g[g["match_id"] == first_match]
        player_key = str(player)
        existing = debut_stats.get(
            player_key,
            {
                "first_match_id": int(first_match),
                "batting_runs": 0,
                "batting_balls": 0,
                "wickets": 0,
            },
        )
        existing["first_match_id"] = min(existing["first_match_id"], int(first_match))
        existing["wickets"] = int(existing.get("wickets", 0) + fg["bowler_wicket"].fillna(0).sum())
        debut_stats[player_key] = existing

    orange_cap_by_season = {}
    purple_cap_by_season = {}

    season_bat = (
        df.groupby(["season", "batter"], dropna=False)["runs_batter"]
        .sum()
        .reset_index()
        .sort_values(["season", "runs_batter"], ascending=[True, False])
    )
    for season, sg in season_bat.groupby("season", dropna=False):
        key = format_season(season)
        orange_cap_by_season[key] = [
            {"name": str(r["batter"]), "runs": round2(r["runs_batter"])}
            for _, r in sg.head(10).iterrows()
            if pd.notna(r["batter"]) and str(r["batter"]).strip()
        ]

    season_bowl = (
        df.groupby(["season", "bowler"], dropna=False)["bowler_wicket"]
        .sum()
        .reset_index()
        .sort_values(["season", "bowler_wicket"], ascending=[True, False])
    )
    for season, sg in season_bowl.groupby("season", dropna=False):
        key = format_season(season)
        purple_cap_by_season[key] = [
            {"name": str(r["bowler"]), "wickets": int(r["bowler_wicket"])}
            for _, r in sg.head(10).iterrows()
            if pd.notna(r["bowler"]) and str(r["bowler"]).strip()
        ]

    bat_by_match = (
        df.groupby(["season", "match_id", "batter"], dropna=False)["runs_batter"]
        .sum()
        .reset_index()
    )

    bowl_by_match = (
        df.groupby(["season", "match_id", "bowler"], dropna=False)["bowler_wicket"]
        .sum()
        .reset_index()
    )

    orange_cap_race_frames = build_cap_race_frames(
        season_matches=match_dates,
        season_match_player=bat_by_match,
        player_col="batter",
        value_col="runs_batter",
        out_col="value",
    )

    purple_cap_race_frames = build_cap_race_frames(
        season_matches=match_dates,
        season_match_player=bowl_by_match,
        player_col="bowler",
        value_col="bowler_wicket",
        out_col="value",
    )

    payload = {
        "all_time_batters": batters,
        "all_time_bowlers": bowlers,
        "potm_counts": {str(k): int(v) for k, v in potm_counts.items()},
        "debut_stats": debut_stats,
        "orange_cap_by_season": orange_cap_by_season,
        "purple_cap_by_season": purple_cap_by_season,
        "orange_cap_race_frames": orange_cap_race_frames,
        "purple_cap_race_frames": purple_cap_race_frames,
    }
    write_json("legacy.json", payload)
    print("legacy.json written")


if __name__ == "__main__":
    main()

from __future__ import annotations

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_bool, to_numeric, write_json


def economy(frame: pd.DataFrame) -> float:
    balls = int((frame["valid_ball"] == 1).sum())
    runs = float(frame["runs_bowler"].sum())
    return round2(safe_div(runs * 6, balls))


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "over",
            "valid_ball",
            "runs_total",
            "runs_bowler",
            "bowler_wicket",
            "season",
        ],
    )

    df["bowler"] = df["bowler"].astype(str).str.strip()
    df = df[df["bowler"].notna() & (df["bowler"] != "")]
    df["bowler_wicket_num"] = pd.to_numeric(df["bowler_wicket"], errors="coerce").fillna(0)
    df["wicket_kind"] = df["wicket_kind"].astype(str).replace("nan", "Unknown")
    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False

    players = sorted(df["bowler"].dropna().unique().tolist())
    stats: dict[str, dict] = {}

    for bowler, g in df.groupby("bowler", dropna=False):
        valid = g[g["valid_ball"] == 1]

        wickets = int(g["bowler_wicket_num"].sum())
        runs_conceded = float(g["runs_bowler"].sum())
        balls_bowled = int(valid.shape[0])
        dot_balls = int(((g["valid_ball"] == 1) & (g["runs_total"] == 0)).sum())

        pp = g[g["over"].between(0, 5, inclusive="both")]
        middle = g[g["over"].between(6, 14, inclusive="both")]
        death = g[g["over"].between(15, 19, inclusive="both")]

        pp_econ = economy(pp)
        middle_econ = economy(middle)
        death_econ = economy(death)

        phase_map = {
            "Powerplay Specialist": pp_econ if pp_econ > 0 else float("inf"),
            "Middle Overs": middle_econ if middle_econ > 0 else float("inf"),
            "Death Bowler": death_econ if death_econ > 0 else float("inf"),
        }
        specialist_tag = min(phase_map, key=phase_map.get)

        economy_by_over = []
        for over in range(20):
            og = g[g["over"] == over]
            economy_by_over.append({"over": over, "economy": economy(og)})

        over_counts = g[g["valid_ball"] == 1]["over"].value_counts()
        most_common_over = int(over_counts.idxmax()) if not over_counts.empty else None

        innings_perf = (
            g.groupby(["match_id", "innings"], dropna=False)
            .agg(wickets=("bowler_wicket_num", "sum"), runs=("runs_bowler", "sum"))
            .reset_index()
            .sort_values(["wickets", "runs"], ascending=[False, True])
        )
        if innings_perf.empty:
            best_figures = {"wickets": 0, "runs": 0}
        else:
            top = innings_perf.iloc[0]
            best_figures = {"wickets": int(top["wickets"]), "runs": round2(top["runs"])}

        wicket_types = (
            g[g["bowler_wicket_num"] > 0]["wicket_kind"].value_counts().to_dict()
        )

        season_stats = []
        for season, sg in g.groupby("season", dropna=False):
            season_stats.append(
                {
                    "season": str(int(season)) if pd.notna(season) else "Unknown",
                    "wickets": int(sg["bowler_wicket_num"].sum()),
                    "economy": economy(sg),
                }
            )
        season_stats.sort(key=lambda x: x["season"])

        stats[str(bowler)] = {
            "wickets": wickets,
            "runs_conceded": round2(runs_conceded),
            "balls_bowled": balls_bowled,
            "overs_bowled": round2(safe_div(balls_bowled, 6)),
            "economy": round2(safe_div(runs_conceded * 6, balls_bowled)),
            "bowling_avg": round2(safe_div(runs_conceded, wickets)),
            "bowling_sr": round2(safe_div(balls_bowled, wickets)),
            "dot_balls": dot_balls,
            "dot_pct": round2(safe_div(dot_balls * 100, balls_bowled)),
            "wicket_types": wicket_types,
            "powerplay_economy": pp_econ,
            "middle_economy": middle_econ,
            "death_economy": death_econ,
            "economy_by_over": economy_by_over,
            "most_common_over": most_common_over,
            "best_figures": best_figures,
            "specialist_tag": specialist_tag,
            "season_stats": season_stats,
        }

    payload = {"players": players, "stats": stats}
    write_json("bowlers.json", payload)
    print(f"bowlers.json written with {len(players)} bowlers")


if __name__ == "__main__":
    main()

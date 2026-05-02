from __future__ import annotations

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_bool, to_numeric, write_json


def phase_strike_rate(frame: pd.DataFrame) -> float:
    balls = int((frame["valid_ball"] == 1).sum())
    runs = float(frame["runs_batter"].sum())
    return round2(safe_div(runs * 100, balls))


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "over",
            "valid_ball",
            "runs_batter",
            "ball",
            "season",
        ],
    )

    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False
    df["batter"] = df["batter"].astype(str).str.strip()
    df = df[df["batter"].notna() & (df["batter"] != "")]

    inning_runs = (
        df.groupby(["batter", "match_id", "innings"], dropna=False)["runs_batter"].sum().reset_index()
    )

    players = sorted(df["batter"].dropna().unique().tolist())
    stats: dict[str, dict] = {}

    for batter, g in df.groupby("batter", dropna=False):
        valid = g[g["valid_ball"] == 1]
        total_runs = float(g["runs_batter"].sum())
        total_balls = int(valid.shape[0])
        innings = int(g[["match_id", "innings"]].drop_duplicates().shape[0])
        dismissals = int(g["striker_out_bool"].sum())

        fours = int((g["runs_batter"] == 4).sum())
        sixes = int((g["runs_batter"] == 6).sum())
        ones = int((g["runs_batter"] == 1).sum())
        twos = int((g["runs_batter"] == 2).sum())
        threes = int((g["runs_batter"] == 3).sum())
        dot_balls = int(((g["runs_batter"] == 0) & (g["valid_ball"] == 1)).sum())

        batter_innings = inning_runs[inning_runs["batter"] == batter]
        fifties = int(((batter_innings["runs_batter"] >= 50) & (batter_innings["runs_batter"] < 100)).sum())
        hundreds = int((batter_innings["runs_batter"] >= 100).sum())

        pp = g[g["over"].between(0, 5, inclusive="both")]
        middle = g[g["over"].between(6, 14, inclusive="both")]
        death = g[g["over"].between(15, 19, inclusive="both")]

        over_runs = (
            g[g["over"].between(0, 19, inclusive="both")]
            .groupby("over", dropna=False)["runs_batter"]
            .sum()
            .to_dict()
        )
        runs_by_over_pct = []
        for over in range(20):
            over_run = float(over_runs.get(over, 0))
            runs_by_over_pct.append(
                {
                    "over": over,
                    "runs": round2(over_run),
                    "pct": round2(safe_div(over_run * 100, total_runs)),
                }
            )

        season_stats = []
        for season, sg in g.groupby("season", dropna=False):
            s_valid = sg[sg["valid_ball"] == 1]
            s_runs = float(sg["runs_batter"].sum())
            s_balls = int(s_valid.shape[0])
            s_dismissals = int(sg["striker_out_bool"].sum())
            season_stats.append(
                {
                    "season": str(int(season)) if pd.notna(season) else "Unknown",
                    "runs": round2(s_runs),
                    "balls": s_balls,
                    "sr": round2(safe_div(s_runs * 100, s_balls)),
                    "avg": round2(safe_div(s_runs, s_dismissals)),
                }
            )

        season_stats.sort(key=lambda x: x["season"])

        stats[str(batter)] = {
            "total_runs": round2(total_runs),
            "total_balls": total_balls,
            "innings": innings,
            "dismissals": dismissals,
            "average": round2(safe_div(total_runs, dismissals)),
            "strike_rate": round2(safe_div(total_runs * 100, total_balls)),
            "fours": fours,
            "sixes": sixes,
            "ones": ones,
            "twos": twos,
            "threes": threes,
            "boundary_pct": round2(safe_div((fours + sixes) * 100, total_balls)),
            "dot_pct": round2(safe_div(dot_balls * 100, total_balls)),
            "fifties": fifties,
            "hundreds": hundreds,
            "powerplay_sr": phase_strike_rate(pp),
            "middle_sr": phase_strike_rate(middle),
            "death_sr": phase_strike_rate(death),
            "batting_first_runs": round2(g.loc[g["innings"] == 1, "runs_batter"].sum()),
            "chasing_runs": round2(g.loc[g["innings"] == 2, "runs_batter"].sum()),
            "runs_by_over_pct": runs_by_over_pct,
            "season_stats": season_stats,
        }

    payload = {"players": players, "stats": stats}
    write_json("batters.json", payload)
    print(f"batters.json written with {len(players)} players")


if __name__ == "__main__":
    main()

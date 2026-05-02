from __future__ import annotations

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_bool, to_numeric, write_json


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        ["match_id", "season", "innings", "over", "ball", "valid_ball", "runs_batter"],
    )

    df["batter"] = df["batter"].astype(str).str.strip()
    df["bowler"] = df["bowler"].astype(str).str.strip()
    df = df[(df["batter"] != "") & (df["bowler"] != "")]
    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False

    valid = df[df["valid_ball"] == 1].copy()
    all_batters = sorted(valid["batter"].dropna().unique().tolist())
    all_bowlers = sorted(valid["bowler"].dropna().unique().tolist())

    matchups: dict[str, dict] = {}

    for (batter, bowler), g in valid.groupby(["batter", "bowler"], dropna=False):
        g = g.sort_values(["match_id", "innings", "over", "ball"], kind="mergesort").copy()

        balls = int(g.shape[0])
        runs = float(g["runs_batter"].sum())
        dismissals = int(g["striker_out_bool"].sum())
        fours = int((g["runs_batter"] == 4).sum())
        sixes = int((g["runs_batter"] == 6).sum())
        dots = int((g["runs_batter"] == 0).sum())

        outcome_distribution = {
            "dots": dots,
            "ones": int((g["runs_batter"] == 1).sum()),
            "twos": int((g["runs_batter"] == 2).sum()),
            "threes": int((g["runs_batter"] == 3).sum()),
            "fours": fours,
            "sixes": sixes,
            "wickets": dismissals,
        }

        g["cumulative_runs"] = g["runs_batter"].cumsum()
        cumulative_runs = [
            {
                "ball_number": int(idx + 1),
                "ball": int(idx + 1),
                "cumulative_runs": round2(row["cumulative_runs"]),
                "runs": round2(row["cumulative_runs"]),
                "is_wicket": bool(row["striker_out_bool"]),
            }
            for idx, (_, row) in enumerate(g.iterrows())
        ]

        season_breakdown = []
        for season, sg in g.groupby("season", dropna=False):
            season_balls = int(sg.shape[0])
            season_runs = float(sg["runs_batter"].sum())
            season_dismissals = int(sg["striker_out_bool"].sum())
            season_breakdown.append(
                {
                    "season": str(int(season)) if pd.notna(season) else "Unknown",
                    "balls": season_balls,
                    "runs": round2(season_runs),
                    "dismissals": season_dismissals,
                    "sr": round2(safe_div(season_runs * 100, season_balls)),
                }
            )
        season_breakdown.sort(key=lambda x: x["season"])

        seasons = sorted({item["season"] for item in season_breakdown})

        record = {
            "balls": balls,
            "runs": round2(runs),
            "dismissals": dismissals,
            "sr": round2(safe_div(runs * 100, balls)),
            "dot_pct": round2(safe_div(dots * 100, balls)),
            "boundary_pct": round2(safe_div((fours + sixes) * 100, balls)),
            "fours": fours,
            "sixes": sixes,
            "seasons": seasons,
            "season_breakdown": season_breakdown,
            "outcome_distribution": outcome_distribution,
            "cumulative_runs": cumulative_runs,
        }

        matchups.setdefault(str(batter), {})[str(bowler)] = record

    payload = {
        "all_batters": all_batters,
        "all_bowlers": all_bowlers,
        "matchups": matchups,
    }
    write_json("h2h_players.json", payload)
    print(
        "h2h_players.json written with "
        f"{len(all_batters)} batters and {len(all_bowlers)} bowlers"
    )


if __name__ == "__main__":
    main()

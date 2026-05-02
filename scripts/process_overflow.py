from __future__ import annotations

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_bool, to_numeric, write_json


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(
        df,
        [
            "match_id",
            "innings",
            "over",
            "runs_total",
            "runs_extras",
            "valid_ball",
            "season",
        ],
    )

    df["striker_out_bool"] = to_bool(df["striker_out"]) if "striker_out" in df.columns else False
    over_runs = (
        df.groupby(["match_id", "innings", "over"], dropna=False)["runs_total"].sum().reset_index()
    )

    avg_runs_per_over = []
    wickets_per_over = []

    innings_count = int(df[["match_id", "innings"]].drop_duplicates().shape[0])

    for over in range(20):
        og = over_runs[over_runs["over"] == over]
        avg_runs_per_over.append({"over": over, "avg_runs": round2(og["runs_total"].mean() if not og.empty else 0)})

        wickets = int(((df["over"] == over) & (df["striker_out_bool"])).sum())
        wickets_per_over.append(
            {
                "over": over,
                "wickets": wickets,
                "wicket_probability": round2(safe_div(wickets, innings_count)),
            }
        )

    pp_innings = (
        df[df["over"].between(0, 5, inclusive="both")]
        .groupby(["season", "match_id", "innings"], dropna=False)["runs_total"]
        .sum()
        .reset_index()
    )
    powerplay_runs_by_season = (
        pp_innings.groupby("season")["runs_total"].mean().reset_index().rename(columns={"runs_total": "avg_runs"})
    )

    death = df[df["over"].between(16, 19, inclusive="both")]
    death_season = (
        death.groupby("season", dropna=False)
        .agg(runs=("runs_total", "sum"), balls=("valid_ball", lambda s: (s == 1).sum()))
        .reset_index()
    )
    death_season["death_economy"] = death_season.apply(
        lambda r: round2(safe_div(r["runs"] * 6, r["balls"])), axis=1
    )

    extras = df.copy()
    extras["extra_type"] = extras["extra_type"].astype(str).str.strip().str.lower()
    extras_group = (
        extras.groupby(["bowling_team", "extra_type"], dropna=False)["runs_extras"].sum().reset_index()
    )

    extras_by_team = []
    for team, tg in extras_group.groupby("bowling_team"):
        row = {"team": str(team), "wides": 0.0, "noballs": 0.0, "legbyes": 0.0, "byes": 0.0}
        for _, r in tg.iterrows():
            t = str(r["extra_type"]).replace(" ", "")
            if t in row:
                row[t] = round2(r["runs_extras"])
        row["total_extras"] = round2(row["wides"] + row["noballs"] + row["legbyes"] + row["byes"])
        extras_by_team.append(row)

    extras_by_team.sort(key=lambda x: x["total_extras"], reverse=True)

    payload = {
        "avg_runs_per_over": avg_runs_per_over,
        "wickets_per_over": wickets_per_over,
        "powerplay_runs_by_season": [
            {
                "season": str(int(r["season"])) if pd.notna(r["season"]) else "Unknown",
                "avg_runs": round2(r["avg_runs"]),
            }
            for _, r in powerplay_runs_by_season.iterrows()
        ],
        "death_economy_by_season": [
            {
                "season": str(int(r["season"])) if pd.notna(r["season"]) else "Unknown",
                "death_economy": round2(r["death_economy"]),
            }
            for _, r in death_season.iterrows()
        ],
        "extras_by_team": extras_by_team,
    }

    write_json("overflow.json", payload)
    print("overflow.json written")


if __name__ == "__main__":
    main()

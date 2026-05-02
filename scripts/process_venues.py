from __future__ import annotations

import pandas as pd

from shared_utils import read_ipl_data, round2, safe_div, to_numeric, write_json

CITY_COORDS = {
    "Mumbai": [19.0760, 72.8777],
    "Chennai": [13.0827, 80.2707],
    "Kolkata": [22.5726, 88.3639],
    "Delhi": [28.7041, 77.1025],
    "Bangalore": [12.9716, 77.5946],
    "Hyderabad": [17.3850, 78.4867],
    "Jaipur": [26.9124, 75.7873],
    "Mohali": [30.7046, 76.7179],
    "Pune": [18.5204, 73.8567],
    "Ahmedabad": [23.0225, 72.5714],
    "Dharamsala": [32.2190, 76.3234],
    "Indore": [22.7196, 75.8577],
    "Ranchi": [23.3441, 85.3096],
    "Nagpur": [21.1458, 79.0882],
    "Vizag": [17.6868, 83.2185],
}


def main() -> None:
    df = read_ipl_data()
    df = to_numeric(df, ["match_id", "innings", "runs_total", "season"])

    match_meta = (
        df[["match_id", "venue", "city", "toss_decision", "match_won_by", "season"]]
        .drop_duplicates(subset=["match_id"])
        .copy()
    )

    innings_totals = (
        df.groupby(["match_id", "innings", "batting_team"], dropna=False)["runs_total"].sum().reset_index()
    )

    first_innings = innings_totals[innings_totals["innings"] == 1].rename(
        columns={"batting_team": "first_team", "runs_total": "first_score"}
    )
    second_innings = innings_totals[innings_totals["innings"] == 2].rename(
        columns={"batting_team": "second_team", "runs_total": "second_score"}
    )

    merged = match_meta.merge(first_innings[["match_id", "first_team", "first_score"]], on="match_id", how="left")
    merged = merged.merge(second_innings[["match_id", "second_team", "second_score"]], on="match_id", how="left")

    stats = {}
    venues = sorted(merged["venue"].dropna().astype(str).unique().tolist())

    for venue, vg in merged.groupby("venue", dropna=False):
        venue_name = str(venue)
        city = str(vg["city"].dropna().iloc[0]) if vg["city"].notna().any() else "Unknown"

        batting_first_wins = int((vg["match_won_by"] == vg["first_team"]).sum())
        matches_played = int(len(vg))

        toss_decision_breakdown = {
            "bat": int((vg["toss_decision"].astype(str).str.lower() == "bat").sum()),
            "field": int((vg["toss_decision"].astype(str).str.lower() == "field").sum()),
        }

        score_by_season_df = vg.groupby("season", dropna=False)["first_score"].mean().reset_index()
        score_by_season = {
            str(int(row["season"])) if pd.notna(row["season"]) else "Unknown": round2(row["first_score"])
            for _, row in score_by_season_df.iterrows()
        }

        coords = CITY_COORDS.get(city, [20.5937, 78.9629])

        stats[venue_name] = {
            "city": city,
            "matches_played": matches_played,
            "avg_first_innings_score": round2(vg["first_score"].mean() if not vg.empty else 0),
            "avg_second_innings_score": round2(vg["second_score"].mean() if not vg.empty else 0),
            "batting_first_win_pct": round2(safe_div(batting_first_wins * 100, matches_played)),
            "toss_decision_breakdown": toss_decision_breakdown,
            "score_by_season": score_by_season,
            "lat": coords[0],
            "lon": coords[1],
        }

    payload = {"venues": venues, "stats": stats, "city_coordinates": CITY_COORDS}
    write_json("venues.json", payload)
    print(f"venues.json written with {len(venues)} venues")


if __name__ == "__main__":
    main()

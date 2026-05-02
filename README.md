# CricMetrics Dashboard

Interactive CricMetrics platform built from ball-by-ball data, focused on clear and exploratory data visualization.

## Overview

This project converts raw IPL delivery-level data into curated analytics datasets and presents them through a modular React dashboard.

Main goals:
- turn noisy cricket event data into insight-ready metrics,
- compare players, teams, venues, and eras through interactive visuals,
- support fast exploration with preprocessed static JSON data.

## Key Features

- End-to-end ETL pipeline from CSV to JSON using Python + pandas.
- Multi-module dashboard architecture in React.
- Recharts-based visualizations for trends, distributions, comparisons, and composition.
- Searchable matchup selectors and interactive module tabs.
- Scorecard drill-down modal in Story module.
- Legacy race animation for Orange and Purple cap leaders.

## Tech Stack

Frontend:
- React
- Vite
- Tailwind CSS
- Recharts

Data processing:
- Python
- pandas

## Architecture

Pipeline flow:
1. Raw dataset at data/raw/ipl_data.csv.
2. Python scripts in scripts/ preprocess and aggregate data.
3. JSON artifacts are generated into public/data/.
4. React app loads these files through DataContext caching.
5. Modules render visuals with Recharts.

Why this approach:
- No runtime backend dependency.
- Fast UI rendering from pre-aggregated data.
- Reproducible analytics by rerunning scripts.

## Project Structure

```text
ipl-analytics/
  data/
    raw/
      ipl_data.csv
  public/
    data/
      batters.json
      bowlers.json
      h2h_players.json
      h2h_teams.json
      teams.json
      overflow.json
      venues.json
      legacy.json
      stories.json
  scripts/
    shared_utils.py
    process_batters.py
    process_bowlers.py
    process_h2h_players.py
    process_h2h_teams.py
    process_teams.py
    process_overflow.py
    process_venues.py
    process_legacy.py
    process_stories.py
  src/
    components/
    context/
    App.jsx
  requirements.txt
  package.json
```

## Setup

### 1. Clone and install Node dependencies

```powershell
git clone https://github.com/kvora49/ipl_analysis.git
cd ipl_analysis
npm install
```

### 2. Create and activate Python virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 3. Install Python dependencies

```powershell
pip install -r requirements.txt
```

## Data Preparation

Place the input dataset here:
- data/raw/ipl_data.csv

Then run preprocessing scripts from project root:

```powershell
python scripts/process_batters.py
python scripts/process_bowlers.py
python scripts/process_h2h_players.py
python scripts/process_h2h_teams.py
python scripts/process_teams.py
python scripts/process_overflow.py
python scripts/process_venues.py
python scripts/process_legacy.py
python scripts/process_stories.py
```

Each script generates one or more analytics payloads under public/data.

## Run the App

Development mode:

```powershell
npm run dev
```

Production build:

```powershell
npm run build
```

Preview build:

```powershell
npm run preview
```

## Visualization Modules

- Batters: career volume, strike patterns, seasonal trends, phase impact.
- Bowlers: wickets, economy control, phase split, dismissal profile.
- Head-to-Head: batter-bowler, batter-batter, bowler-bowler, team-team comparisons.
- Teams: season records, toss effects, chase buckets, home-away context.
- Over Flow: run/wicket tempo by over and phase-level behavior.
- Venues: scoring conditions and toss behavior by stadium.
- Legacy: all-time leaders, records, cap-race animation.
- Stories: super-over narratives, biggest wins, dominant performances, awards hall.

## Core Metrics

- Batting strike rate = Runs / Balls x 100
- Batting average = Runs / Dismissals
- Bowling economy = Runs Conceded x 6 / Balls Bowled
- Bowling average = Runs Conceded / Wickets
- Dot-ball percentage = Dot Balls / Balls x 100
- Win percentage = Wins / Matches x 100

## Troubleshooting

- KeyError on columns:
- check for whitespace in CSV headers,
- confirm source column names match expected schema.

- Missing or empty charts:
- regenerate JSON outputs by rerunning scripts,
- verify files exist under public/data.

- Season anomalies:
- season normalization is handled in scripts/shared_utils.py using date fallbacks,
- verify source date values are valid.

## Roadmap

- Code splitting for large modules.
- CSV/PNG export from key charts.
- More annotations and contextual insight callouts.
- Optional API mode for ad-hoc query-driven analysis.

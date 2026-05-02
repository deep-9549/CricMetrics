# 🏏 IPL Ball-by-Ball Data Visualization — Complete Project Idea

> A comprehensive, interactive analytics dashboard built on ball-by-ball IPL data (64 columns), covering every match from 2008 onwards. The goal is to make IPL data explorable, beautiful, and insightful — from casual fans to hardcore analysts.

---

## 📦 Dataset Overview

The dataset is ball-by-ball and includes the following key column categories:

| Category | Columns |
|---|---|
| Match Info | `match_id`, `date`, `match_type`, `event_name`, `season`, `stage` |
| Teams | `batting_team`, `bowling_team`, `toss_winner`, `toss_decision` |
| Ball Detail | `over`, `ball`, `ball_no`, `valid_ball`, `runs_batter`, `runs_extras`, `runs_total` |
| Batter | `batter`, `bat_pos`, `balls_faced`, `batter_runs`, `batter_balls`, `new_batter` |
| Bowler | `bowler`, `runs_bowler`, `bowler_wicket` |
| Wicket | `wicket_kind`, `player_out`, `fielders`, `striker_out` |
| Extras | `extra_type`, `runs_extras`, `runs_not_boundary` |
| Match Result | `match_won_by`, `win_outcome`, `result_type`, `method`, `runs_target` |
| Venue | `venue`, `city`, `day`, `month`, `year` |
| Partnerships | `batting_partners`, `non_striker`, `non_striker_pos`, `next_batter` |
| DRS | `review_batter`, `team_reviewed`, `review_decision`, `umpires_call` |
| Team State | `team_runs`, `team_balls`, `team_wicket` |

---

## 🗂️ Module Breakdown

---

### Module 1 — 🏏 Batter Analytics

**Goal:** Deep-dive into every batter's performance across seasons, phases, and match contexts.

#### Features
- **Strike Rate Heatmap** — SR across powerplay (ov 1–6), middle (7–15), and death (16–20) overs per batter
- **Scoring Zone Breakdown** — Pie/donut: how many runs came from 1s, 2s, 3s, 4s, 6s, dots
- **Season Evolution Chart** — Line chart: runs, average, and SR per season
- **Dot Ball % Ranking** — Bar chart ranking batters from most to least aggressive
- **Pressure Performance** — Stats split: batting first vs chasing
- **Partnership Analysis** — Top run-scoring pairs using the `batting_partners` column; interactive network graph of partnerships

#### Key Metrics Shown
- Total Runs, Innings, Average, Strike Rate, 50s, 100s
- Boundary % (4s + 6s as % of total balls)
- Dot Ball %, Powerplay SR, Death SR

---

### Module 2 — 🎳 Bowler Analytics

**Goal:** Identify specialists, economy kings, and death-over legends.

#### Features
- **Economy Rate by Over** — Which overs does each bowler bowl cheapest? (Heatmap or line)
- **Wicket Type Breakdown** — Donut chart: bowled, caught, LBW, run out, stumped per bowler
- **Phase Specialist Tags** — Auto-tag bowlers as "Powerplay Specialist", "Death Bowler", "Middle Overs Spinner" based on data
- **Extras Leakage Chart** — Which bowlers give away most wides and no-balls?
- **Wickets Probability by Over** — Bar chart showing which overs see the most wicket-falls historically

#### Key Metrics Shown
- Wickets, Economy Rate, Average, Strike Rate
- Best Figures in an Innings, Most Economical Spell

---

### Module 3 — 🆚 Player vs Player (Head-to-Head)

**Goal:** Let users manually select any two players and explore their interaction or career comparison.

#### Sub-Mode A: Batter vs Bowler

The most exciting module — explore if and how two players have matched up.

**Interaction Flow:**
```
User selects [Batter] + [Bowler]
         ↓
System checks if they have ever faced each other
         ↓
[If YES] → Full battle breakdown
[If NO]  → "Never Faced" card + individual career stats side by side
```

**Stats Shown (when they've faced):**
- Balls Faced, Runs Scored, Dismissals, Strike Rate
- Dot Ball %, Boundary %, Seasons they faced each other

**Charts:**
- **Cumulative Run Progression** — Line chart of total runs batter has scored off this bowler over balls faced
- **Outcome Breakdown Donut** — Dots / 1s / 2s / 3s / 4s / 6s / Wickets
- **Season-by-Season Battle Bar** — How the matchup evolved each IPL season
- **Battle Verdict Card** — Bold visual: "Bowler Dominating" (if SR < 100), "Batter Winning" (if SR > 150), "Evenly Matched" otherwise

---

#### Sub-Mode B: Batter vs Batter (Career Comparison)

Since they don't bowl to each other, this becomes a career and style comparison.

**Stats Cards:**
- Runs, Innings, Average, SR, 50s, 100s, Boundary % — side by side

**Charts:**
- **Radar Chart** — Normalized metrics: runs, SR, avg, boundary%, consistency (5-axis spider)
- **Season Trend Lines** — Both players' runs per season on the same graph
- **Phase-wise Comparison** — Grouped bar: Powerplay SR vs Middle SR vs Death SR for both
- **Knockout/Finals Performance** — Special stats filtered to playoff matches only

---

#### Sub-Mode C: Bowler vs Bowler (Career Comparison)

**Stats Cards:**
- Wickets, Economy, Average, SR, Best Figures — side by side

**Charts:**
- **Radar Chart** — Economy, SR, avg, wickets per game, dot ball%
- **Season Wickets Trend** — Both bowlers on same line chart
- **Phase Economy Comparison** — Grouped bar across powerplay / middle / death overs

---

### Module 4 — 🆚 Team vs Team (Head-to-Head)

**Goal:** Let users pick any 2 franchises and explore their full rivalry history.

**Interaction Flow:**
```
User selects [Team A] + [Team B]
         ↓
All historical matches between these two teams load
         ↓
Full rivalry breakdown renders
```

**Stats Cards:**
- Total Matches Played, Team A Wins, Team B Wins, No Results
- Toss Win % for each team in this rivalry
- Average score posted and average score defended

**Charts:**
- **Win/Loss Timeline Strip** — Horizontal match-by-match result ribbon across seasons (color-coded per winner)
- **Score Distribution Box Plot** — Spread of scores both teams posted against each other
- **Top Performers in this Rivalry** — Batter with most runs, bowler with most wickets, specifically in these head-to-head games
- **Over-by-Over Run Rate Battle** — Average run rate per over for both teams in these matches
- **Venue Breakdown** — Where have they played each other most? Bar chart of venues

---

### Module 5 — 📊 Team & Match Analytics

**Goal:** Season and franchise-level insights.

#### Features
- **Season-wise Team Performance** — Wins, losses, NRR trend per season per team
- **Toss Impact Analysis** — Does winning toss and choosing field/bat improve win %? (Split bar per team)
- **Run Chase Success Rate** — By target range buckets (e.g., 140–149, 150–159 ... 200+)
- **Home vs Away Win Rate** — Per team, based on venue city
- **Superover Records** — Rare but exciting: all superover results and scorecards

---

### Module 6 — 📈 Over-by-Over & Phase Analysis

**Goal:** Understand game flow patterns at a macro level.

#### Features
- **Average Run Rate by Over** — Area chart of average runs scored in each of the 20 overs across all IPL matches
- **Wickets Probability per Over** — Bar chart: which over sees most wickets fall historically?
- **Powerplay Performance Trends** — Year-by-year: has powerplay scoring increased?
- **Death Over Economy Trends** — How have last 4 overs changed across eras?
- **Extras Analysis** — Which teams/bowlers leak most wides, no-balls, leg-byes?

---

### Module 7 — 🗺️ Venue & City Insights

**Goal:** Understand how location shapes the game.

#### Features
- **High vs Low Scoring Grounds** — Average first innings score per venue (bar chart)
- **India Venue Map** — Bubble map of all IPL venues; bubble size = matches played, color = avg score
- **Pitch Behavior by Season** — Same venue, different year: has run-scoring changed?
- **Toss Decision by Venue** — Do teams prefer batting or fielding at each ground?

---

### Module 8 — 🏆 Historical & Legacy

**Goal:** Celebrate IPL's history with fun, shareable charts.

#### Features
- **All-Time Leaderboards** — Interactive sortable table: runs, wickets, sixes, dot balls, 50s, 100s
- **Orange Cap & Purple Cap Race** — Animated bar chart race per season (top run-scorer and wicket-taker race)
- **Player of the Match Frequency** — Who has won it most? Bubble chart or ranked bar
- **Debut Match Performances** — First IPL appearance stats for famous players
- **Best Ever IPL XI** — Data-driven selection with radar charts per chosen player, justified with stats

---

### Module 9 — 🎬 Story Visualizations (Signature Features)

**Goal:** Highlight iconic moments and tell compelling data stories.

#### Features
- **The BB McCullum 158 Replay** — Ball-by-ball animated replay of IPL's first match and his historic knock (data starts from this game!)
- **Clutch Moments Finder** — Filter: last over, <10 runs to win, who bowled/batted and what happened?
- **Biggest Comebacks** — Matches where the team that was most behind still won
- **Most Dominant Performances** — Highest individual scores, best bowling figures, biggest win margins

---

## 🧩 UX Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    🏏 CricMetrics                      │
│              Navigation Bar (Module Tabs)                │
└─────────────────────────────────────────────────────────┘
         │            │           │           │
    [Batters]    [Bowlers]   [Head-to-Head] [Teams]
         │            │           │           │
    [Venues]   [Over Flow]  [Legacy]    [Stories]

Head-to-Head Sub-Navigation:
┌─────────────────────────────────────────────────┐
│  [ Batter vs Bowler ] [ Batter vs Batter ]      │
│  [ Bowler vs Bowler ] [ Team vs Team    ]        │
└─────────────────────────────────────────────────┘
              ↓
  [Searchable Dropdown to select entities]
              ↓
  [ ⚡ Generate Analysis ] button
              ↓
  [Stats Cards + Charts render below]
```

---

## 🛠️ Suggested Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | React (with hooks) |
| Charts | Recharts / D3.js |
| Animated Charts | D3 (bar chart race, animated replays) |
| Maps | Leaflet.js or Mapbox GL JS |
| Radar Charts | Recharts RadarChart or Chart.js |
| Data Processing | Python (pandas) for preprocessing → JSON export |
| Styling | Tailwind CSS |
| State Management | React Context or Zustand |
| Optional Backend | FastAPI (if querying on the fly) or pre-computed JSON files |

---

## 📁 Suggested Project Folder Structure

```
ipl-analytics/
├── data/
│   ├── raw/               ← Original ball-by-ball CSV/Excel
│   └── processed/         ← Pre-computed JSONs per module
├── scripts/
│   ├── process_batters.py
│   ├── process_bowlers.py
│   ├── process_h2h.py
│   └── process_teams.py
├── src/
│   ├── components/
│   │   ├── BatterModule/
│   │   ├── BowlerModule/
│   │   ├── HeadToHead/
│   │   │   ├── BatterVsBowler.jsx
│   │   │   ├── BatterVsBatter.jsx
│   │   │   ├── BowlerVsBowler.jsx
│   │   │   └── TeamVsTeam.jsx
│   │   ├── TeamModule/
│   │   ├── VenueModule/
│   │   ├── OverFlowModule/
│   │   ├── LegacyModule/
│   │   └── StoryModule/
│   ├── utils/
│   │   └── statsHelpers.js
│   └── App.jsx
└── README.md
```

---

## 🚀 Suggested Build Order (Phase-wise)

| Phase | Modules | Why |
|---|---|---|
| Phase 1 | Data Preprocessing (Python) | Foundation — get all JSONs ready |
| Phase 2 | Batter + Bowler Analytics | Core content, highest value |
| Phase 3 | Head-to-Head (all 4 sub-modes) | Most interactive, standout feature |
| Phase 4 | Team vs Team + Match Analytics | Franchise-level storytelling |
| Phase 5 | Venue Map + Over Flow | Polish and depth |
| Phase 6 | Legacy + Story Visualizations | Viral/shareable content layer |

---

## ✨ What Makes This Project Stand Out

- **Ball-by-ball granularity** — most IPL dashboards work at match level; this goes deeper
- **Head-to-head matchup engine** — no popular IPL tool does batter vs bowler properly
- **Story mode** — the McCullum 158 replay is a unique, shareable experience
- **Phase-aware stats** — powerplay/middle/death breakdowns are what analysts actually care about
- **"Never Faced" graceful fallback** — good UX thinking that makes the tool robust
- **Data spans 2008–present** — complete IPL history from Day 1

---

*Dataset columns: 64 | Rows: Ball-by-ball across all IPL seasons | Starting match: April 18, 2008 — KKR vs RCB (IPL's very first game)*

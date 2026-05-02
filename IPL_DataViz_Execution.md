# 🏏 CricMetrics Dashboard — Agent Execution Plan

> **For the AI Agent:** This document is your complete build specification. Read `idea.md` first for full feature context, then follow every phase in this file in order. Do not skip phases. Do not proceed to the next phase until the current one is verified working.

---

## ⚙️ Project Setup & Constraints

### Tech Stack (Fixed — do not deviate)
- **Frontend:** React 18 (Vite scaffold)
- **Charts:** Recharts (primary), D3.js (animations and radar charts only)
- **Maps:** Leaflet.js + react-leaflet
- **Styling:** Tailwind CSS
- **State:** React Context API
- **Data Layer:** Python (pandas) preprocessing → static JSON files in `public/data/`
- **No backend required** — all data is pre-computed and loaded as static JSON

### Dataset
- File: `ipl_data.xlsx` (or `.csv`) — ball-by-ball, 64 columns
- Place raw file at: `data/raw/ipl_data.csv`
- All processed JSON outputs go to: `public/data/`

### Design System
- **Color Palette:**
  - Primary: `#1a1a2e` (dark navy background)
  - Surface: `#16213e` (card background)
  - Accent: `#e94560` (IPL red/pink — highlights, CTAs)
  - Accent 2: `#0f3460` (deep blue — secondary elements)
  - Text Primary: `#eaeaea`
  - Text Muted: `#8892b0`
  - Success/Win: `#00b4d8`
  - Danger/Loss: `#e94560`
  - Chart Colors (sequential): `['#e94560', '#00b4d8', '#f4a261', '#2ec4b6', '#9b5de5', '#fee440']`
- **Font:** Inter (Google Fonts)
- **Border radius:** `rounded-xl` (12px) on all cards
- **Card style:** dark surface with subtle border `border border-white/10`
- **All charts:** dark background, white/muted axis labels, no chart borders

---

## 📁 Final Folder Structure to Create

```
ipl-analytics/
├── data/
│   └── raw/
│       └── ipl_data.csv          ← Agent places the dataset here
├── scripts/
│   ├── process_batters.py
│   ├── process_bowlers.py
│   ├── process_h2h_players.py
│   ├── process_h2h_teams.py
│   ├── process_teams.py
│   ├── process_overflow.py
│   ├── process_venues.py
│   ├── process_legacy.py
│   └── process_stories.py
├── public/
│   └── data/                     ← All pre-computed JSON outputs land here
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   ├── context/
│   │   └── DataContext.jsx
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.jsx
│   │   │   └── StatCard.jsx
│   │   ├── BatterModule/
│   │   │   └── BatterModule.jsx
│   │   ├── BowlerModule/
│   │   │   └── BowlerModule.jsx
│   │   ├── HeadToHead/
│   │   │   ├── HeadToHead.jsx         ← Parent with sub-mode tabs
│   │   │   ├── BatterVsBowler.jsx
│   │   │   ├── BatterVsBatter.jsx
│   │   │   ├── BowlerVsBowler.jsx
│   │   │   └── TeamVsTeam.jsx
│   │   ├── TeamModule/
│   │   │   └── TeamModule.jsx
│   │   ├── OverFlowModule/
│   │   │   └── OverFlowModule.jsx
│   │   ├── VenueModule/
│   │   │   └── VenueModule.jsx
│   │   ├── LegacyModule/
│   │   │   └── LegacyModule.jsx
│   │   └── StoryModule/
│   │       └── StoryModule.jsx
│   └── utils/
│       └── statsHelpers.js
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## Phase 0 — Project Scaffold

### Step 0.1 — Initialise the project
```bash
npm create vite@latest ipl-analytics -- --template react
cd ipl-analytics
npm install
npm install recharts d3 leaflet react-leaflet tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Step 0.2 — Configure Tailwind
In `tailwind.config.js`:
```js
content: ["./index.html", "./src/**/*.{js,jsx}"]
```
In `src/index.css`, add Tailwind directives:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Step 0.3 — Set global styles
In `index.css`, set:
```css
body {
  background-color: #1a1a2e;
  color: #eaeaea;
  font-family: 'Inter', sans-serif;
}
```
Add Inter font import to `index.html`:
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### Step 0.4 — Create folder structure
Create all folders listed in the structure above. Create empty placeholder `.jsx` files for each component.

### Step 0.5 — Create DataContext
`src/context/DataContext.jsx` — a React context that:
- Exposes a `useData()` hook
- Has `loadJson(filename)` utility that fetches from `/data/{filename}.json`
- Caches loaded files so they are not re-fetched

### Step 0.6 — Create Navbar
`src/components/layout/Navbar.jsx`:
- Fixed top navbar, dark background `#0f3460`, IPL red accent
- Logo: "🏏 CricMetrics" in white bold
- Navigation tabs (click to switch active module): Batters | Bowlers | Head-to-Head | Teams | Over Flow | Venues | Legacy | Stories
- Active tab has accent underline `border-b-2 border-[#e94560]`
- Pass `activePage` and `setActivePage` from App via props

### Step 0.7 — Create StatCard component
`src/components/layout/StatCard.jsx`:
- Props: `label`, `value`, `sub` (optional small text below value)
- Dark card `bg-[#16213e] border border-white/10 rounded-xl p-4`
- `label` in muted small text, `value` in large bold white, `sub` in accent color

### Step 0.8 — Wire App.jsx
`src/App.jsx`:
- Import Navbar and all 9 module components
- Track `activePage` state (default: `'batters'`)
- Render only the active module below the Navbar using conditional rendering
- Wrap everything in `DataContext.Provider`

**Verify:** App loads, Navbar renders, clicking tabs switches between empty module placeholders.

---

## Phase 1 — Data Preprocessing (Python Scripts)

> **Agent instruction:** Write and run each script against `data/raw/ipl_data.csv`. Save outputs as JSON to `public/data/`. Verify each JSON is valid and non-empty before moving on.

### Key Column Reference for Scripts

```
match_id, date, season, stage, event_name
batting_team, bowling_team
over, ball, valid_ball
batter, bat_pos, runs_batter, balls_faced, batter_runs, batter_balls
bowler, runs_bowler, bowler_wicket
wicket_kind, player_out, striker_out
extra_type, runs_extras, runs_not_boundary
runs_total, runs_target
match_won_by, win_outcome, toss_winner, toss_decision
venue, city, year, month, day
batting_partners, non_striker
player_of_match, superover_winner
team_runs, team_balls, team_wicket
```

---

### Script 1: `process_batters.py`

**Output:** `public/data/batters.json`

**Logic:**
- Group by `batter`
- For each batter compute:
  - `total_runs` = sum of `runs_batter`
  - `total_balls` = count of valid balls faced (where `valid_ball == 1`)
  - `innings` = count of unique `(match_id, innings)` pairs where batter appeared
  - `dismissals` = count of rows where `striker_out == True`
  - `average` = total_runs / dismissals (handle divide-by-zero)
  - `strike_rate` = (total_runs / total_balls) * 100
  - `fours` = count of rows where `runs_batter == 4`
  - `sixes` = count of rows where `runs_batter == 6`
  - `boundary_pct` = (fours + sixes) / total_balls * 100
  - `dot_pct` = count of rows where `runs_batter == 0` and `valid_ball == 1`, divided by total_balls * 100
  - `fifties` = count of innings where batter scored >= 50 and < 100
  - `hundreds` = count of innings where batter scored >= 100
  - `powerplay_sr` = SR computed only for overs 0–5
  - `middle_sr` = SR only for overs 6–14
  - `death_sr` = SR only for overs 15–19
  - `batting_first_runs`, `chasing_runs` = split by innings number (innings 1 = batting first)
  - `season_stats` = array of `{ season, runs, balls, sr, avg }` per season

**Output JSON shape:**
```json
{
  "players": ["Player A", "Player B", ...],
  "stats": {
    "Player A": {
      "total_runs": 5000,
      "total_balls": 3500,
      "innings": 180,
      "dismissals": 160,
      "average": 31.25,
      "strike_rate": 142.8,
      "fours": 410,
      "sixes": 220,
      "boundary_pct": 18.0,
      "dot_pct": 32.0,
      "fifties": 28,
      "hundreds": 5,
      "powerplay_sr": 130.0,
      "middle_sr": 128.0,
      "death_sr": 165.0,
      "batting_first_runs": 2600,
      "chasing_runs": 2400,
      "season_stats": [
        { "season": "2008", "runs": 400, "balls": 300, "sr": 133.3, "avg": 30.0 }
      ]
    }
  }
}
```

---

### Script 2: `process_bowlers.py`

**Output:** `public/data/bowlers.json`

**Logic:**
- Group by `bowler`
- For each bowler compute:
  - `wickets` = count of rows where `bowler_wicket == 1`
  - `runs_conceded` = sum of `runs_bowler` (this column is runs off bat + extras attributed to bowler)
  - `balls_bowled` = count of valid balls (`valid_ball == 1`)
  - `overs_bowled` = balls_bowled / 6
  - `economy` = (runs_conceded / balls_bowled) * 6
  - `bowling_avg` = runs_conceded / wickets
  - `bowling_sr` = balls_bowled / wickets
  - `dot_balls` = count valid balls where `runs_total == 0`
  - `dot_pct` = dot_balls / balls_bowled * 100
  - `wicket_types` = dict of `wicket_kind` → count
  - `powerplay_economy`, `middle_economy`, `death_economy` = economy split by over phase
  - `economy_by_over` = array of `{ over: 0..19, economy: float }` (average across all matches)
  - `best_figures` = `{ wickets, runs }` for best single-innings performance
  - `specialist_tag` = derive: if powerplay_economy is lowest → "Powerplay Specialist"; if death_economy is lowest → "Death Bowler"; else "Middle Overs"
  - `season_stats` = array of `{ season, wickets, economy }`

**Output JSON shape:** same pattern as batters.json but with bowler fields.

---

### Script 3: `process_h2h_players.py`

**Output:** `public/data/h2h_players.json`

**Logic — Batter vs Bowler matchups:**
- For every unique `(batter, bowler)` pair where they've actually faced (i.e., rows exist with that combination and `valid_ball == 1`):
  - `balls` = count of valid balls
  - `runs` = sum of `runs_batter`
  - `dismissals` = count where `striker_out == True` and `bowler` matches
  - `sr` = (runs / balls) * 100
  - `dot_pct`, `boundary_pct`
  - `fours` = count `runs_batter == 4`
  - `sixes` = count `runs_batter == 6`
  - `seasons` = unique seasons they faced each other
  - `season_breakdown` = array of `{ season, balls, runs, dismissals, sr }`
  - `outcome_distribution` = `{ dots, ones, twos, threes, fours, sixes, wickets }` counts
  - `cumulative_runs` = array of `{ ball_number, cumulative_runs }` (for the run progression line chart)

**Structure:** Store as a nested dict keyed `h2h_players[batter][bowler]` for fast lookup.

Also include:
- `all_batters` = sorted list of all unique batter names
- `all_bowlers` = sorted list of all unique bowler names

**Output JSON shape:**
```json
{
  "all_batters": ["AB de Villiers", ...],
  "all_bowlers": ["SL Malinga", ...],
  "matchups": {
    "Virat Kohli": {
      "SL Malinga": {
        "balls": 45,
        "runs": 38,
        "dismissals": 3,
        "sr": 84.4,
        "dot_pct": 40.0,
        "boundary_pct": 15.5,
        "fours": 5,
        "sixes": 2,
        "seasons": ["2012", "2013", "2015"],
        "season_breakdown": [...],
        "outcome_distribution": { "dots": 18, "ones": 12, "twos": 3, "threes": 1, "fours": 5, "sixes": 2, "wickets": 3 },
        "cumulative_runs": [{"ball": 1, "runs": 0}, ...]
      }
    }
  }
}
```

---

### Script 4: `process_h2h_teams.py`

**Output:** `public/data/h2h_teams.json`

**Logic:**
- Identify all matches. For each unique `(team_a, team_b)` pair (alphabetically sorted to avoid duplicates):
  - `matches_played`
  - `team_a_wins`, `team_b_wins`, `no_results`
  - `toss_wins_a`, `toss_wins_b`
  - `avg_score_a` = avg first innings score when team_a batted first
  - `avg_score_b` = same for team_b
  - `venues` = list of `{ venue, count }`
  - `match_timeline` = array of `{ date, season, winner, margin, venue }` sorted by date
  - `top_batters_a` = top 3 run scorers for team_a in these specific matches `{ name, runs }`
  - `top_batters_b` = same for team_b
  - `top_bowlers_a` = top 3 wicket takers for team_a in these matches
  - `top_bowlers_b` = same for team_b
  - `avg_runrate_by_over_a` = array of `{ over: 0..19, avg_runs: float }` for team_a across all their innings in these matches
  - `avg_runrate_by_over_b` = same for team_b
  - `score_distribution_a` = list of all first-innings total scores team_a posted
  - `score_distribution_b` = same for team_b

**Output JSON shape:**
```json
{
  "all_teams": ["Chennai Super Kings", ...],
  "rivalries": {
    "Chennai Super Kings_Mumbai Indians": {
      "team_a": "Chennai Super Kings",
      "team_b": "Mumbai Indians",
      "matches_played": 35,
      "team_a_wins": 18,
      "team_b_wins": 17,
      "no_results": 0,
      ...
    }
  }
}
```

---

### Script 5: `process_teams.py`

**Output:** `public/data/teams.json`

**Logic:**
- Per team per season:
  - `wins`, `losses`, `no_results`
  - `toss_wins`, `toss_win_pct`
  - `bat_first_wins`, `field_first_wins`
  - `avg_score_batting_first`, `avg_score_chasing`
  - `run_chase_success` = dict of target buckets → `{ attempts, successes }` for buckets: `<140`, `140-149`, `150-159`, `160-169`, `170-179`, `180-189`, `190-199`, `200+`
- Per team all-time:
  - `home_wins` (city matches venue city), `away_wins`
  - `superover_record` = `{ played, won, lost }`

**Output JSON shape:**
```json
{
  "teams": ["Chennai Super Kings", ...],
  "season_stats": {
    "Chennai Super Kings": {
      "2008": { "wins": 8, "losses": 5, ... }
    }
  },
  "alltime": {
    "Chennai Super Kings": { "home_wins": 80, "away_wins": 60, ... }
  }
}
```

---

### Script 6: `process_overflow.py`

**Output:** `public/data/overflow.json`

**Logic:**
- `avg_runs_per_over` = for overs 0–19, compute average total runs scored in that over across all matches/innings
- `wickets_per_over` = for overs 0–19, count total wickets / count of innings (probability of wicket in that over)
- `powerplay_runs_by_season` = per season, avg runs in overs 0–5
- `death_economy_by_season` = per season, avg runs in overs 16–19
- `extras_by_team` = per bowling team, sum of wides, no-balls, leg-byes, byes

---

### Script 7: `process_venues.py`

**Output:** `public/data/venues.json`

**Logic:**
- Per venue:
  - `city`, `matches_played`
  - `avg_first_innings_score`
  - `avg_second_innings_score`
  - `batting_first_win_pct`
  - `toss_decision_breakdown` = `{ bat: count, field: count }`
  - `score_by_season` = `{ season: avg_score }` for pitch behavior tracking
- Include hardcoded latitude/longitude for each known IPL city (for the map):
  ```
  Mumbai: [19.0760, 72.8777]
  Chennai: [13.0827, 80.2707]
  Kolkata: [22.5726, 88.3639]
  Delhi: [28.7041, 77.1025]
  Bangalore: [12.9716, 77.5946]
  Hyderabad: [17.3850, 78.4867]
  Jaipur: [26.9124, 75.7873]
  Mohali: [30.7046, 76.7179]
  Pune: [18.5204, 73.8567]
  Ahmedabad: [23.0225, 72.5714]
  Dharamsala: [32.2190, 76.3234]
  Indore: [22.7196, 75.8577]
  Ranchi: [23.3441, 85.3096]
  Nagpur: [21.1458, 79.0882]
  Vizag: [17.6868, 83.2185]
  ```

---

### Script 8: `process_legacy.py`

**Output:** `public/data/legacy.json`

**Logic:**
- `all_time_batters` = sorted list of all batters with: `{ name, runs, balls, innings, avg, sr, fours, sixes, fifties, hundreds }`
- `all_time_bowlers` = sorted list with: `{ name, wickets, economy, avg, sr, matches }`
- `potm_counts` = per player, count of `player_of_match` awards
- `debut_stats` = per player, their stats from their first `match_id` only
- `orange_cap_by_season` = per season, sorted list of `{ name, runs }` (top 10 per season for animation)
- `purple_cap_by_season` = per season, sorted list of `{ name, wickets }` (top 10 per season)

---

### Script 9: `process_stories.py`

**Output:** `public/data/stories.json`

**Logic:**
- `mccullum_158` = filter `match_id == 335982` (first ever IPL match), get all balls faced by BB McCullum in order, with `{ ball_no, over, ball, runs_batter, runs_total, cumulative_runs, wicket, extra_type }`
- `clutch_moments` = filter rows where `over == 19` and compute required runs at start of over, find all deliveries where required < 10 at start of last over. Return `{ match_id, date, season, batter, bowler, batting_team, bowling_team, outcome, winner }`
- `biggest_wins` = top 20 matches by win margin (both runs and wickets), include `{ match_id, date, winner, loser, margin, venue, season }`
- `dominant_innings` = top 20 individual batting scores, top 20 bowling figures

---

## Phase 2 — Batter Module

**File:** `src/components/BatterModule/BatterModule.jsx`

**Load:** `batters.json` via `useData()`

### Layout
```
[Searchable dropdown: Select a batter]
────────────────────────────────────
[Stat Cards Row: Runs | Innings | Average | SR | 50s | 100s | Boundary% | Dot%]
────────────────────────────────────
[Row 1]: [Scoring Zone Donut] + [Phase Strike Rate Bar (3 bars: PP / Middle / Death)]
[Row 2]: [Season Evolution Line Chart — Runs & SR dual axis]
[Row 3]: [Pressure Split — Batting First vs Chasing side-by-side stat cards]
[Row 4]: [Dot Ball % ranking — horizontal bar chart of top 20 batters]
```

### Chart Specs

**Scoring Zone Donut (Recharts PieChart):**
- Segments: Dots, 1s, 2s, 3s, 4s, 6s
- Colors from design system chart palette
- Center label shows player name

**Phase SR Bar (Recharts BarChart):**
- 3 bars: Powerplay SR, Middle SR, Death SR
- Color gradient from green (low) to red (high) based on value
- Reference line at SR = 100 and SR = 150

**Season Evolution Line (Recharts LineChart):**
- X axis: season
- Two lines: Runs (left Y axis), Strike Rate (right Y axis)
- Dot markers on each season point

**Dot Ball % Ranking (Recharts BarChart, horizontal):**
- Show top 30 batters
- Highlight selected batter's bar in accent red
- Sort descending by dot%

---

## Phase 3 — Bowler Module

**File:** `src/components/BowlerModule/BowlerModule.jsx`

**Load:** `bowlers.json`

### Layout
```
[Searchable dropdown: Select a bowler]
[Specialist Tag Badge — auto-rendered based on data]
────────────────────────────────────
[Stat Cards: Wickets | Economy | Average | SR | Dot% | Best Figures]
────────────────────────────────────
[Row 1]: [Economy by Over line chart] + [Wicket Type Donut]
[Row 2]: [Phase Economy grouped bar: PP / Middle / Death]
[Row 3]: [Season Wickets + Economy trend lines]
[Row 4]: [Wickets Probability per Over — across all matches, bar chart]
```

### Chart Specs

**Economy by Over (Recharts LineChart):**
- X: over 1–20, Y: economy rate
- Reference line at economy = 8 (warning) and economy = 6 (excellent)

**Wicket Type Donut:** same as scoring zone donut pattern.

**Wickets Probability Bar:** static data from `overflow.json`, highlight current bowler's most common over with a tooltip.

---

## Phase 4 — Head-to-Head Module

**File:** `src/components/HeadToHead/HeadToHead.jsx` (parent)

### Sub-mode Tab Bar
Four tabs inside the module:
- `Batter vs Bowler` | `Batter vs Batter` | `Bowler vs Bowler` | `Team vs Team`

---

### Sub-Mode A: BatterVsBowler.jsx

**Load:** `h2h_players.json`

**UI:**
```
[Dropdown: Select Batter] ⚡ VS ⚡ [Dropdown: Select Bowler]
[Generate Battle Button]
────────────────────────────────────
IF never faced:
  [Large "Never Faced in IPL" card with both player career stats side-by-side]

IF faced:
  [Battle Verdict Card — large centered card]
    "BATTER WINNING" / "BOWLER DOMINATING" / "EVENLY MATCHED"
    with SR shown prominently

  [Stat Cards Row: Balls | Runs | Dismissals | SR | Dot% | Boundary% | Seasons Faced]

  [Row 1]: [Outcome Breakdown Donut] + [Season-by-Season Bar]
  [Row 2]: [Cumulative Run Progression Line Chart — full width]
```

**Battle Verdict Logic:**
- SR > 150 → "🏏 BATTER WINNING" (green glow card)
- SR < 100 → "🎳 BOWLER DOMINATING" (red glow card)
- 100 ≤ SR ≤ 150 → "⚖️ EVENLY MATCHED" (blue glow card)

**Cumulative Run Progression:**
- X axis: ball number (sequential), Y: cumulative runs
- Also plot an "expected" line at 100 SR pace for reference
- Markers on dismissal balls (red dot)

---

### Sub-Mode B: BatterVsBatter.jsx

**Load:** `batters.json`

**UI:**
```
[Dropdown: Select Batter 1] VS [Dropdown: Select Batter 2]
[Compare Button]
────────────────────────────────────
[Stat Cards — two columns, one per player, color coded]
[Row 1]: [Radar Chart — 5 axes] + [Phase SR Grouped Bar]
[Row 2]: [Season Runs Trend — both on same chart]
[Row 3]: [Knockout/Finals stats cards if available]
```

**Radar Chart axes (all normalized 0–100):**
- Runs (% of max in dataset), Strike Rate, Average, Boundary %, Consistency (1 - (std dev of season runs / mean))

**Season Trend:**
- Two lines, one per player, different colors from palette
- Shared X axis (seasons), Y axis (runs that season)
- Legend clearly labels each player

---

### Sub-Mode C: BowlerVsBowler.jsx

Same pattern as BatterVsBatter but using bowler stats.

**Radar Chart axes:**
- Wickets (normalized), Economy (inverted — lower is better, so normalize inversely), Average (inverted), SR (inverted), Dot%

**Season Trend:**
- Two lines: wickets per season for each bowler

**Phase Economy Comparison:**
- Grouped bar: 3 groups (PP, Middle, Death), 2 bars per group (one per bowler)

---

### Sub-Mode D: TeamVsTeam.jsx

**Load:** `h2h_teams.json`

**UI:**
```
[Dropdown: Team A] VS [Dropdown: Team B]
[Generate Rivalry Button]
────────────────────────────────────
[Hero Stat Cards: Matches | Team A Wins | Team B Wins | NR]
[Toss Win % cards per team]
────────────────────────────────────
[Row 1]: [Win/Loss Timeline Strip — full width]
[Row 2]: [Over-by-Over Run Rate — two area charts overlaid]
[Row 3]: [Score Distribution — two side-by-side histograms]
[Row 4]: [Top Performers table — 4 columns: Top Bat A, Top Bowl A, Top Bat B, Top Bowl B]
[Row 5]: [Venue Breakdown horizontal bar]
```

**Win/Loss Timeline Strip:**
- One small colored rectangle per match, left to right, chronological
- Team A win = Team A color, Team B win = Team B color
- Hover tooltip: date, venue, winner, margin
- Group by season with season label above

**Over-by-Over Run Rate:**
- Recharts AreaChart, two semi-transparent overlapping areas
- X: overs 1–20, Y: avg runs per over in these head-to-head matches
- Each team gets its franchise color

---

## Phase 5 — Team Module

**File:** `src/components/TeamModule/TeamModule.jsx`

**Load:** `teams.json`

### Layout
```
[Dropdown: Select Team]
[Season Selector (dropdown or slider)]
────────────────────────────────────
[Stat Cards: Wins | Losses | Toss Win% | Bat First Win% | Field First Win%]
────────────────────────────────────
[Row 1]: [Season Performance Line — wins per season across all years]
[Row 2]: [Toss Impact Split Bar] + [Home vs Away Win%]
[Row 3]: [Run Chase Success Rate — grouped bar by target range]
[Superover section — only shows if team has superover data]
```

**Run Chase Success Rate Bar:**
- X: target range buckets (`<140`, `140-149` ... `200+`)
- Two bars per bucket: Attempts and Successes
- Success % shown as a line on a secondary axis

---

## Phase 6 — Over Flow Module

**File:** `src/components/OverFlowModule/OverFlowModule.jsx`

**Load:** `overflow.json`

### Layout
```
[Header: "How does an IPL innings flow?"]
────────────────────────────────────
[Row 1]: [Avg Runs per Over — Area Chart, full width]
[Row 2]: [Wickets Probability per Over — Bar Chart]
[Row 3 — two columns]:
  [Powerplay Scoring by Season — Line]  |  [Death Over Economy by Season — Line]
[Row 4]: [Extras Leakage — horizontal bar chart, top 15 teams]
```

**Avg Runs per Over Area Chart:**
- Shade the powerplay (0–5) region in a faint blue, death (16–19) in faint red
- Tooltip shows exact avg runs for that over

---

## Phase 7 — Venue Module

**File:** `src/components/VenueModule/VenueModule.jsx`

**Load:** `venues.json`

### Layout
```
[India Map — Leaflet, full width, dark tile layer]
  → Each venue = circle marker, radius = matches played, color = avg score
  → Click a venue = shows venue stats panel below map

[Venue Stats Panel (shows on click)]:
  [Stat Cards: Matches | Avg 1st Innings | Avg 2nd Innings | Bat First Win%]
  [Toss Decision pie: Bat vs Field at this ground]
  [Score by Season line — pitch behavior over years]

[Bottom]: [Avg First Innings Score per Venue — horizontal bar, all venues ranked]
```

**Map Tile:** Use `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` (dark Carto tiles, free).

**Initial map center:** `[20.5937, 78.9629]` (center of India), zoom `5`.

---

## Phase 8 — Legacy Module

**File:** `src/components/LegacyModule/LegacyModule.jsx`

**Load:** `legacy.json`

### Layout
```
[Two sub-tabs: Leaderboards | Records & Awards]

--- Leaderboards tab ---
[Toggle: Batters / Bowlers]
[Sortable table — click column header to sort]
  Batters columns: Rank | Player | Runs | Innings | Avg | SR | 50s | 100s | 6s
  Bowlers columns: Rank | Player | Wickets | Economy | Avg | SR | Matches
[Search/filter bar above table]

--- Records tab ---
[Orange Cap Race]: Season selector → Animated bar chart race (D3)
  Bars animate from left showing top 10 run scorers at end of each season
[Purple Cap Race]: Same for wickets
[Player of the Match]: Bubble/bar chart — top 20 POTM winners
[Best Ever IPL XI]: Grid of 11 player cards with their key stats
```

**Sortable Table:** implement column sort on click (ascending/descending toggle). Highlight top 3 rows with subtle gold/silver/bronze left border.

**Bar Chart Race (D3):**
- Season selector shows 2008, 2009 ... latest
- On season select, animate bars racing to new positions
- Each bar labeled with player name and run/wicket count

---

## Phase 9 — Story Module

**File:** `src/components/StoryModule/StoryModule.jsx`

**Load:** `stories.json`

### Layout
```
[Four story cards to select from]:
  🏏 "The McCullum 158"
  ⚡ "Clutch Moments"
  🔥 "Biggest Wins"
  👑 "Dominant Performances"

[Selected story renders below]
```

### McCullum 158 Story
```
[Header with match context: KKR vs RCB, April 18 2008, Bangalore]
[Ball-by-ball animated replay panel]
  → Play / Pause / Reset buttons
  → Each ball animates into view one at a time (1.2s interval)
  → Ball card shows: Over.Ball | Runs | Running Total | Extra if any
  → Score counter updates live
  → Color-coded: dot=grey, 1/2/3=white, 4=blue, 6=red, wicket=skull emoji
[Final scorecard card at end of animation]
```

**Animation:** Use `setInterval` in React with `useState` for current ball index. On Play, iterate through balls array incrementally.

### Clutch Moments
- Filterable table: season, team, outcome (win/loss)
- Each row: match details, batter, bowler, runs needed, outcome

### Biggest Wins
- Two tabs: By Runs | By Wickets
- Top 20 matches shown as ranked cards with match details

### Dominant Performances
- Two tabs: Best Batting | Best Bowling
- Ranked list cards

---

## Phase 10 — Final Polish & QA

### Responsive Design
- All modules must be usable on screens ≥ 768px (tablet minimum)
- On mobile (<768px): stack all chart rows vertically, stat card grid goes 2-column

### Loading States
- Every module that fetches JSON must show a loading spinner while data loads
- Use a simple animated pulse skeleton card

### Empty / Edge Case States
- "Never Faced" card in BatterVsBowler
- "No superover data" text in TeamModule if no superover records exist
- "No data available for this season" if season filter returns empty

### Performance
- JSON files for h2h_players.json may be large — implement lazy loading: only load the specific matchup data when the user clicks Generate, not the entire file upfront
- All other JSONs load on module mount

### Navbar Active State
- The active module tab must always have the accent underline visible
- Module switch must be instant (no loading between tab clicks, data is already fetched)

---

## ✅ Agent Checklist (in order)

- [ ] Phase 0: Scaffold, Tailwind, Navbar, StatCard, DataContext
- [ ] Phase 1: All 9 Python scripts run successfully, 9 JSON files in `public/data/`
- [ ] Phase 1 verify: Print shape and sample of each JSON before moving on
- [ ] Phase 2: BatterModule complete with all 4 chart types
- [ ] Phase 3: BowlerModule complete with all 4 chart types
- [ ] Phase 4A: BatterVsBowler with battle verdict, never-faced fallback, 3 charts
- [ ] Phase 4B: BatterVsBatter with radar and season trend
- [ ] Phase 4C: BowlerVsBowler complete
- [ ] Phase 4D: TeamVsTeam with timeline strip and all charts
- [ ] Phase 5: TeamModule with run chase chart
- [ ] Phase 6: OverFlowModule with all 4 sections
- [ ] Phase 7: VenueModule with Leaflet map working
- [ ] Phase 8: LegacyModule with sortable table and bar chart race
- [ ] Phase 9: StoryModule with McCullum replay animation
- [ ] Phase 10: Responsive check, loading states, edge cases

---

## ⚠️ Agent Rules

1. **Never hardcode data** — all stats must come from the processed JSON files.
2. **Never use `<form>` tags** — use `onClick`/`onChange` handlers on buttons and inputs.
3. **All dropdowns** must be searchable (filter options as user types).
4. **Chart tooltips** must always be enabled — every chart must have a `<Tooltip />`.
5. **Always handle the case** where a JSON fetch fails — show a friendly error message, not a blank screen.
6. **Run each Python script** and verify output before building the corresponding React module.
7. **Phase order is strict** — data must exist before the UI that consumes it.
8. **Commit logical units** — finish one full module before starting the next.

---

*Pair this file with `IPL_DataViz_Project_Idea.md` for full feature context. The idea.md is the "what", this execution.md is the "how and in what order".*

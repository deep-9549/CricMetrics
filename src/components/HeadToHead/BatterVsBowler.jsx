import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const CHART_COLORS = ['#e94560', '#00b4d8', '#f4a261', '#2ec4b6', '#9b5de5', '#fee440', '#ffffff']

const emptyCareerBatter = {
  total_runs: 0,
  innings: 0,
  average: 0,
  strike_rate: 0,
  boundary_pct: 0,
}

const emptyCareerBowler = {
  wickets: 0,
  economy: 0,
  bowling_avg: 0,
  bowling_sr: 0,
  dot_pct: 0,
}

function SearchableList({ label, value, onInputChange, onSelect, options, placeholder }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[#c7c7d9]">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(event) => onInputChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
      />
      <div className="max-h-40 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a2e]">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            className="block w-full px-3 py-2 text-left text-sm text-[#8892b0] hover:bg-white/5 hover:text-white"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

function BatterVsBowler() {
  const { loadJson } = useData()
  const [battersJson, setBattersJson] = useState(null)
  const [bowlersJson, setBowlersJson] = useState(null)
  const [h2hJson, setH2hJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [batterQuery, setBatterQuery] = useState('')
  const [bowlerQuery, setBowlerQuery] = useState('')
  const [selectedBatter, setSelectedBatter] = useState('')
  const [selectedBowler, setSelectedBowler] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [batters, bowlers] = await Promise.all([loadJson('batters'), loadJson('bowlers')])
        if (!active) return
        setBattersJson(batters)
        setBowlersJson(bowlers)
        const firstBatter = batters?.players?.[0] ?? ''
        const firstBowler = bowlers?.players?.[0] ?? ''
        setSelectedBatter(firstBatter)
        setSelectedBowler(firstBowler)
        setBatterQuery(firstBatter)
        setBowlerQuery(firstBowler)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load selector data.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const batterOptions = useMemo(() => {
    const players = battersJson?.players ?? []
    const text = batterQuery.trim().toLowerCase()
    return players.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [battersJson, batterQuery])

  const bowlerOptions = useMemo(() => {
    const players = bowlersJson?.players ?? []
    const text = bowlerQuery.trim().toLowerCase()
    return players.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [bowlersJson, bowlerQuery])

  const batterCareer = battersJson?.stats?.[selectedBatter] ?? emptyCareerBatter
  const bowlerCareer = bowlersJson?.stats?.[selectedBowler] ?? emptyCareerBowler

  const matchup = h2hJson?.matchups?.[selectedBatter]?.[selectedBowler] ?? null
  const faced = Boolean(matchup)

  const outcomeData = matchup
    ? Object.entries(matchup.outcome_distribution ?? {}).map(([name, value]) => ({ name, value }))
    : []

  const seasonData = matchup?.season_breakdown ?? []
  const cumulativeData = matchup
    ? (matchup.cumulative_runs ?? []).map((row) => ({
        ball: row.ball_number ?? row.ball,
        actual: row.cumulative_runs ?? 0,
        expected: row.ball_number ?? row.ball ?? 0,
        wicket: Boolean(row.is_wicket),
      }))
    : []

  const verdict = matchup
    ? matchup.sr > 150
      ? { title: '🏏 BATTER WINNING', tone: 'border-[#2ec4b6]/40 bg-[#2ec4b6]/10 text-[#2ec4b6]' }
      : matchup.sr < 100
        ? { title: '🎳 BOWLER DOMINATING', tone: 'border-[#e94560]/40 bg-[#e94560]/10 text-[#e94560]' }
        : { title: '⚖️ EVENLY MATCHED', tone: 'border-[#00b4d8]/40 bg-[#00b4d8]/10 text-[#00b4d8]' }
    : null

  const handleGenerate = async () => {
    setGenerating(true)
    setError('')
    try {
      const json = await loadJson('h2h_players')
      setH2hJson(json)
    } catch (err) {
      setError(err.message || 'Failed to load head-to-head data.')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error && !battersJson && !bowlersJson) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">
        {error}
      </div>
    )
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto] lg:items-end">
          <SearchableList
            label="Select Batter"
            value={batterQuery}
            onInputChange={setBatterQuery}
            onSelect={(value) => {
              setBatterQuery(value)
              setSelectedBatter(value)
            }}
            options={batterOptions}
            placeholder="Search batter..."
          />

          <div className="pb-2 text-center text-2xl font-bold text-[#e94560]">⚡ VS ⚡</div>

          <SearchableList
            label="Select Bowler"
            value={bowlerQuery}
            onInputChange={setBowlerQuery}
            onSelect={(value) => {
              setBowlerQuery(value)
              setSelectedBowler(value)
            }}
            options={bowlerOptions}
            placeholder="Search bowler..."
          />

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="h-11 rounded-lg bg-[#e94560] px-4 font-semibold text-white transition-colors hover:bg-[#d83a55] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {generating ? 'Loading...' : 'Generate Battle'}
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-[#e94560]">{error}</p> : null}
      </div>

      {!faced ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#16213e] p-6">
            <h3 className="text-lg font-semibold text-white">Never Faced in IPL</h3>
            <p className="mt-2 text-sm text-[#8892b0]">
              This matchup has no recorded IPL balls yet. Here are their career summaries.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <StatCard label={selectedBatter || 'Batter'} value={batterCareer.total_runs} sub={`SR ${batterCareer.strike_rate}`} />
              <StatCard label={selectedBowler || 'Bowler'} value={bowlerCareer.wickets} sub={`Eco ${bowlerCareer.economy}`} />
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16213e] p-6">
            <h3 className="text-lg font-semibold text-white">Career Snapshot</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <StatCard label="Batter Innings" value={batterCareer.innings} />
              <StatCard label="Bowler Economy" value={bowlerCareer.economy} />
              <StatCard label="Batter Average" value={batterCareer.average} />
              <StatCard label="Bowler SR" value={bowlerCareer.bowling_sr} />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className={`rounded-xl border p-6 text-center shadow-lg ${verdict?.tone ?? 'border-white/10 bg-[#16213e]'}`}>
            <h3 className="text-2xl font-extrabold text-white">{verdict?.title ?? 'MATCHUP'}</h3>
            <p className="mt-2 text-4xl font-black text-white">SR {matchup.sr}</p>
            <p className="mt-1 text-sm text-[#c7c7d9]">
              {selectedBatter} vs {selectedBowler}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            <StatCard label="Balls" value={matchup.balls} />
            <StatCard label="Runs" value={matchup.runs} />
            <StatCard label="Dismissals" value={matchup.dismissals} />
            <StatCard label="SR" value={matchup.sr} />
            <StatCard label="Dot %" value={matchup.dot_pct} />
            <StatCard label="Boundary %" value={matchup.boundary_pct} />
            <StatCard label="Seasons Faced" value={(matchup.seasons ?? []).length} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
              <h3 className="mb-3 text-lg font-semibold text-white">Outcome Breakdown</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={outcomeData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={105}>
                      {outcomeData.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
              <h3 className="mb-3 text-lg font-semibold text-white">Season Breakdown</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seasonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="season" stroke="#8892b0" />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Bar dataKey="balls" fill="#00b4d8" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="runs" fill="#e94560" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Cumulative Run Progression</h3>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={cumulativeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="ball" stroke="#8892b0" />
                  <YAxis stroke="#8892b0" />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="actual" stroke="#e94560" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="expected" stroke="#00b4d8" strokeDasharray="6 6" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default BatterVsBowler

import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const CHART_COLORS = ['#e94560', '#00b4d8', '#f4a261', '#2ec4b6', '#9b5de5', '#fee440']

const emptyStats = {
  total_runs: 0,
  total_balls: 0,
  innings: 0,
  dismissals: 0,
  average: 0,
  strike_rate: 0,
  fours: 0,
  sixes: 0,
  ones: 0,
  twos: 0,
  threes: 0,
  boundary_pct: 0,
  dot_pct: 0,
  fifties: 0,
  hundreds: 0,
  powerplay_sr: 0,
  middle_sr: 0,
  death_sr: 0,
  batting_first_runs: 0,
  chasing_runs: 0,
  runs_by_over_pct: [],
  season_stats: [],
}

const getSrColor = (sr) => {
  if (sr < 100) {
    return '#00b4d8'
  }
  if (sr < 150) {
    return '#f4a261'
  }
  return '#e94560'
}

function BatterModule() {
  const { loadJson } = useData()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedBatter, setSelectedBatter] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('batters')
        if (!active) {
          return
        }
        setData(json)
        const first = json?.players?.[0] ?? ''
        setSelectedBatter(first)
        setQuery(first)
      } catch (err) {
        if (!active) {
          return
        }
        setError(err.message || 'Failed to load batter data.')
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

  const players = data?.players ?? []

  const filteredPlayers = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) {
      return players.slice(0, 100)
    }
    return players.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [players, query])

  const batterStats = data?.stats?.[selectedBatter] ?? emptyStats

  const scoringZoneData = useMemo(
    () => [
      { name: 'Dots', value: batterStats.dot_pct ? Math.round((batterStats.dot_pct * batterStats.total_balls) / 100) : 0 },
      { name: '1s', value: batterStats.ones || 0 },
      { name: '2s', value: batterStats.twos || 0 },
      { name: '3s', value: batterStats.threes || 0 },
      { name: '4s', value: batterStats.fours || 0 },
      { name: '6s', value: batterStats.sixes || 0 },
    ],
    [batterStats],
  )

  const phaseSrData = [
    { phase: 'Powerplay', sr: batterStats.powerplay_sr ?? 0 },
    { phase: 'Middle', sr: batterStats.middle_sr ?? 0 },
    { phase: 'Death', sr: batterStats.death_sr ?? 0 },
  ]

  const seasonData = (batterStats.season_stats ?? []).map((row) => ({
    season: row.season,
    runs: row.runs,
    sr: row.sr,
  }))

  const overShareData = useMemo(
    () =>
      (batterStats.runs_by_over_pct ?? []).map((row) => ({
        over: `Ov ${row.over}`,
        pct: row.pct,
        runs: row.runs,
      })),
    [batterStats],
  )

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="h-12 animate-pulse rounded-xl bg-[#16213e]" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="h-24 animate-pulse rounded-xl bg-[#16213e]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#16213e]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#16213e]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#16213e]" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="rounded-xl border border-white/10 bg-[#16213e] p-6">
        <h2 className="text-2xl font-semibold text-white">Batter Analytics</h2>
        <p className="mt-2 text-[#e94560]">Unable to load data: {error}</p>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">Batter Analytics</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search batter..."
              className="w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
            />
            <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a2e]">
              {filteredPlayers.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setSelectedBatter(name)
                    setQuery(name)
                  }}
                  className={`block w-full px-3 py-2 text-left text-sm transition-colors ${
                    selectedBatter === name
                      ? 'bg-[#e94560]/20 text-white'
                      : 'text-[#8892b0] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#1a1a2e] px-4 py-3 text-sm text-[#8892b0]">
            Selected
            <p className="mt-1 text-base font-semibold text-white">{selectedBatter || 'No player selected'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
        <StatCard label="Runs" value={batterStats.total_runs} />
        <StatCard label="Innings" value={batterStats.innings} />
        <StatCard label="Average" value={batterStats.average} />
        <StatCard label="SR" value={batterStats.strike_rate} />
        <StatCard label="50s" value={batterStats.fifties} />
        <StatCard label="100s" value={batterStats.hundreds} />
        <StatCard label="Boundary %" value={batterStats.boundary_pct} />
        <StatCard label="Dot %" value={batterStats.dot_pct} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Scoring Zone Donut</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={scoringZoneData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={105}>
                  {scoringZoneData.map((entry, index) => (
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
          <h3 className="mb-3 text-lg font-semibold text-white">Phase Strike Rate</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseSrData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="phase" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <ReferenceLine y={100} stroke="#00b4d8" strokeDasharray="4 4" />
                <ReferenceLine y={150} stroke="#e94560" strokeDasharray="4 4" />
                <Bar dataKey="sr" radius={[8, 8, 0, 0]}>
                  {phaseSrData.map((item) => (
                    <Cell key={item.phase} fill={getSrColor(item.sr)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Season Evolution</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seasonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="season" stroke="#8892b0" />
              <YAxis yAxisId="left" stroke="#8892b0" />
              <YAxis yAxisId="right" orientation="right" stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="runs" stroke="#00b4d8" strokeWidth={2} dot />
              <Line yAxisId="right" type="monotone" dataKey="sr" stroke="#e94560" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatCard label="Batting First Runs" value={batterStats.batting_first_runs} sub="Innings 1 contribution" />
        <StatCard label="Chasing Runs" value={batterStats.chasing_runs} sub="Innings 2 contribution" />
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-1 text-lg font-semibold text-white">Run Contribution by Over (%)</h3>
        <p className="mb-3 text-sm text-[#8892b0]">
          Percentage of {selectedBatter || 'selected batter'} total runs scored in each over.
        </p>
        <div className="h-[420px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overShareData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="over" stroke="#8892b0" interval={0} angle={-40} textAnchor="end" height={70} />
              <YAxis stroke="#8892b0" unit="%" />
              <Tooltip />
              <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                {overShareData.map((item, index) => (
                  <Cell key={`${item.over}-${index}`} fill={index >= 15 ? '#e94560' : index <= 5 ? '#00b4d8' : '#2ec4b6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}

export default BatterModule

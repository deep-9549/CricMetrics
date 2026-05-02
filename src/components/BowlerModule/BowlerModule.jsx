import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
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
  wickets: 0,
  runs_conceded: 0,
  balls_bowled: 0,
  overs_bowled: 0,
  economy: 0,
  bowling_avg: 0,
  bowling_sr: 0,
  dot_balls: 0,
  dot_pct: 0,
  wicket_types: {},
  powerplay_economy: 0,
  middle_economy: 0,
  death_economy: 0,
  economy_by_over: [],
  most_common_over: null,
  best_figures: { wickets: 0, runs: 0 },
  specialist_tag: '',
  season_stats: [],
}

const getEconomyColor = (economy) => {
  if (economy <= 6) {
    return '#00b4d8'
  }
  if (economy <= 8) {
    return '#f4a261'
  }
  return '#e94560'
}

function BowlerModule() {
  const { loadJson } = useData()
  const [data, setData] = useState(null)
  const [overflow, setOverflow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedBowler, setSelectedBowler] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [bowlerJson, overflowJson] = await Promise.all([loadJson('bowlers'), loadJson('overflow')])
        if (!active) {
          return
        }
        setData(bowlerJson)
        setOverflow(overflowJson)
        const first = bowlerJson?.players?.[0] ?? ''
        setSelectedBowler(first)
        setQuery(first)
      } catch (err) {
        if (!active) {
          return
        }
        setError(err.message || 'Failed to load bowler data.')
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

  const bowlerStats = data?.stats?.[selectedBowler] ?? emptyStats

  const wicketTypeData = useMemo(() => {
    const wicketTypes = bowlerStats.wicket_types ?? {}
    const entries = Object.entries(wicketTypes)
    if (!entries.length) {
      return [{ name: 'No wickets', value: 1 }]
    }

    return entries.map(([name, value]) => ({ name, value }))
  }, [bowlerStats])

  const phaseEconomyData = [
    { phase: 'Powerplay', economy: bowlerStats.powerplay_economy ?? 0 },
    { phase: 'Middle', economy: bowlerStats.middle_economy ?? 0 },
    { phase: 'Death', economy: bowlerStats.death_economy ?? 0 },
  ]

  const seasonData = (bowlerStats.season_stats ?? []).map((row) => ({
    season: row.season,
    wickets: row.wickets,
    economy: row.economy,
  }))

  const wicketProbabilityData = useMemo(() => {
    const base = overflow?.wickets_per_over ?? []
    return base.map((row) => ({
      ...row,
      highlighted: row.over === bowlerStats.most_common_over,
    }))
  }, [overflow, bowlerStats.most_common_over])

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
        <h2 className="text-2xl font-semibold text-white">Bowler Analytics</h2>
        <p className="mt-2 text-[#e94560]">Unable to load data: {error}</p>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">Bowler Analytics</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bowler..."
              className="w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
            />
            <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a2e]">
              {filteredPlayers.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setSelectedBowler(name)
                    setQuery(name)
                  }}
                  className={`block w-full px-3 py-2 text-left text-sm transition-colors ${
                    selectedBowler === name
                      ? 'bg-[#e94560]/20 text-white'
                      : 'text-[#8892b0] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 rounded-lg border border-white/10 bg-[#1a1a2e] px-4 py-3 text-sm text-[#8892b0]">
            <p>
              Selected
              <span className="ml-2 text-base font-semibold text-white">{selectedBowler || 'No bowler selected'}</span>
            </p>
            <p>
              Specialist Tag
              <span className="ml-2 inline-flex rounded-full border border-[#e94560]/40 bg-[#e94560]/15 px-2 py-0.5 text-xs font-semibold text-[#e94560]">
                {bowlerStats.specialist_tag || 'Unclassified'}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Wickets" value={bowlerStats.wickets} />
        <StatCard label="Economy" value={bowlerStats.economy} />
        <StatCard label="Average" value={bowlerStats.bowling_avg} />
        <StatCard label="SR" value={bowlerStats.bowling_sr} />
        <StatCard label="Dot %" value={bowlerStats.dot_pct} />
        <StatCard
          label="Best Figures"
          value={`${bowlerStats.best_figures?.wickets ?? 0}/${bowlerStats.best_figures?.runs ?? 0}`}
          sub="In a single innings"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Economy by Over</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bowlerStats.economy_by_over ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="over" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Legend />
                <ReferenceLine y={6} stroke="#00b4d8" strokeDasharray="4 4" />
                <ReferenceLine y={8} stroke="#e94560" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="economy" stroke="#00b4d8" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Wicket Type Donut</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={wicketTypeData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={105}>
                  {wicketTypeData.map((entry, index) => (
                    <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Phase Economy</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={phaseEconomyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="phase" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <ReferenceLine y={6} stroke="#00b4d8" strokeDasharray="4 4" />
              <ReferenceLine y={8} stroke="#e94560" strokeDasharray="4 4" />
              <Bar dataKey="economy" radius={[8, 8, 0, 0]}>
                {phaseEconomyData.map((item) => (
                  <Cell key={item.phase} fill={getEconomyColor(item.economy)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Season Trend</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seasonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="season" stroke="#8892b0" />
              <YAxis yAxisId="left" stroke="#8892b0" />
              <YAxis yAxisId="right" orientation="right" stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="wickets" stroke="#e94560" strokeWidth={2} dot />
              <Line yAxisId="right" type="monotone" dataKey="economy" stroke="#00b4d8" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Wickets Probability per Over</h3>
        <div className="h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={wicketProbabilityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="over" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <Bar dataKey="wicket_probability" radius={[8, 8, 0, 0]}>
                {wicketProbabilityData.map((item) => (
                  <Cell
                    key={item.over}
                    fill={item.highlighted ? '#e94560' : '#00b4d8'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-sm text-[#8892b0]">
          Highlighted over: {bowlerStats.most_common_over ?? 'N/A'}
        </p>
      </div>
    </section>
  )
}

export default BowlerModule

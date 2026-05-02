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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const getScoreColor = (score) => {
  if (score >= 180) return '#e94560'
  if (score >= 165) return '#f4a261'
  return '#00b4d8'
}

function VenueModule() {
  const { loadJson } = useData()
  const [venuesJson, setVenuesJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedVenue, setSelectedVenue] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('venues')
        if (!active) return
        setVenuesJson(json)
        const firstVenue = json?.venues?.[0] ?? ''
        setSelectedVenue(firstVenue)
        setQuery(firstVenue)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load venue data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const venues = venuesJson?.venues ?? []
  const stats = venuesJson?.stats ?? {}
  const selectedStats = stats[selectedVenue]

  const filteredVenues = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) {
      return venues.slice(0, 100)
    }

    return venues.filter((venue) => venue.toLowerCase().includes(text)).slice(0, 100)
  }, [venues, query])

  const tossPieData = selectedStats
    ? [
        { name: 'Bat', value: selectedStats.toss_decision_breakdown?.bat ?? 0 },
        { name: 'Field', value: selectedStats.toss_decision_breakdown?.field ?? 0 },
      ]
    : []

  const scoreSeasonData = selectedStats
    ? Object.entries(selectedStats.score_by_season ?? {})
        .map(([season, avg]) => ({ season, avg }))
        .sort((a, b) => String(a.season).localeCompare(String(b.season)))
    : []

  const venueRankingData = useMemo(() => {
    return [...venues]
      .map((venue) => ({
        venue,
        avg_first: stats[venue]?.avg_first_innings_score ?? 0,
      }))
      .sort((a, b) => b.avg_first - a.avg_first)
  }, [venues, stats])

  const venueRankingChartHeight = Math.max(680, venueRankingData.length * 34)

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="text-lg font-semibold text-white">Select Venue</h3>
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search venue..."
          className="mt-3 w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
        />
        <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a2e]">
          {filteredVenues.map((venue) => (
            <button
              key={venue}
              type="button"
              onClick={() => {
                setSelectedVenue(venue)
                setQuery(venue)
              }}
              className={`block w-full px-3 py-2 text-left text-sm transition-colors ${
                selectedVenue === venue
                  ? 'bg-[#e94560]/20 text-white'
                  : 'text-[#8892b0] hover:bg-white/5 hover:text-white'
              }`}
            >
              {venue}
            </button>
          ))}
        </div>
      </div>

      {selectedStats ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="text-lg font-semibold text-white">{selectedVenue}</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Matches" value={selectedStats.matches_played} />
            <StatCard label="Avg 1st Innings" value={selectedStats.avg_first_innings_score} />
            <StatCard label="Avg 2nd Innings" value={selectedStats.avg_second_innings_score} />
            <StatCard label="Bat First Win %" value={selectedStats.batting_first_win_pct} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Toss Decision Split</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tossPieData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={105}>
                      <Cell fill="#e94560" />
                      <Cell fill="#00b4d8" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Score by Season</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreSeasonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="season" stroke="#8892b0" />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Line type="monotone" dataKey="avg" stroke="#2ec4b6" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Avg First Innings Score by Venue</h3>
        <div style={{ height: `${venueRankingChartHeight}px` }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={venueRankingData} layout="vertical" margin={{ left: 18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" stroke="#8892b0" />
              <YAxis dataKey="venue" type="category" width={240} stroke="#8892b0" interval={0} />
              <Tooltip />
              <Bar dataKey="avg_first" radius={[0, 6, 6, 0]}>
                {venueRankingData.map((row) => (
                  <Cell key={row.venue} fill={getScoreColor(row.avg_first)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}

export default VenueModule

import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const TEAM_A_COLOR = '#e94560'
const TEAM_B_COLOR = '#00b4d8'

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

const buildBins = (scores) => {
  if (!scores?.length) return []
  const min = Math.floor(Math.min(...scores) / 10) * 10
  const max = Math.ceil(Math.max(...scores) / 10) * 10
  const bins = []

  for (let start = min; start <= max; start += 10) {
    const end = start + 9
    const count = scores.filter((value) => value >= start && value <= end).length
    bins.push({ bucket: `${start}-${end}`, count })
  }

  return bins
}

function TeamVsTeam() {
  const { loadJson } = useData()
  const [h2hJson, setH2hJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [queryA, setQueryA] = useState('')
  const [queryB, setQueryB] = useState('')
  const [selectedA, setSelectedA] = useState('')
  const [selectedB, setSelectedB] = useState('')
  const [activeRivalry, setActiveRivalry] = useState(null)

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('h2h_teams')
        if (!active) return
        setH2hJson(json)
        const first = json?.all_teams?.[0] ?? ''
        const second = json?.all_teams?.[1] ?? first
        setSelectedA(first)
        setSelectedB(second)
        setQueryA(first)
        setQueryB(second)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load team rivalry data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const teams = h2hJson?.all_teams ?? []

  const filteredA = useMemo(() => {
    const text = queryA.trim().toLowerCase()
    return teams.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [teams, queryA])

  const filteredB = useMemo(() => {
    const text = queryB.trim().toLowerCase()
    return teams.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [teams, queryB])

  const rivalryKey = useMemo(() => {
    if (!selectedA || !selectedB || selectedA === selectedB) return ''
    return [selectedA, selectedB].sort().join('_')
  }, [selectedA, selectedB])

  const handleGenerate = () => {
    const rivalry = h2hJson?.rivalries?.[rivalryKey] ?? null
    setActiveRivalry(rivalry)
  }

  const timeline = activeRivalry?.match_timeline ?? []
  const runrateData = useMemo(() => {
    if (!activeRivalry) return []
    return (activeRivalry.avg_runrate_by_over_a ?? []).map((row, idx) => ({
      over: row.over,
      teamA: row.avg_runs,
      teamB: activeRivalry.avg_runrate_by_over_b?.[idx]?.avg_runs ?? 0,
    }))
  }, [activeRivalry])

  const scoreBinsA = useMemo(
    () => buildBins(activeRivalry?.score_distribution_a ?? []),
    [activeRivalry],
  )
  const scoreBinsB = useMemo(
    () => buildBins(activeRivalry?.score_distribution_b ?? []),
    [activeRivalry],
  )

  const venueBreakdown = activeRivalry?.venues ?? []
  const venueChartHeight = Math.max(320, venueBreakdown.length * 34)

  const tossWinPctA = activeRivalry
    ? ((activeRivalry.toss_wins_a / Math.max(activeRivalry.matches_played, 1)) * 100).toFixed(1)
    : '0.0'
  const tossWinPctB = activeRivalry
    ? ((activeRivalry.toss_wins_b / Math.max(activeRivalry.matches_played, 1)) * 100).toFixed(1)
    : '0.0'

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <SearchableList
            label="Team A"
            value={queryA}
            onInputChange={setQueryA}
            onSelect={(value) => {
              setQueryA(value)
              setSelectedA(value)
            }}
            options={filteredA}
            placeholder="Search Team A..."
          />
          <SearchableList
            label="Team B"
            value={queryB}
            onInputChange={setQueryB}
            onSelect={(value) => {
              setQueryB(value)
              setSelectedB(value)
            }}
            options={filteredB}
            placeholder="Search Team B..."
          />
          <button
            type="button"
            onClick={handleGenerate}
            className="h-11 rounded-lg bg-[#e94560] px-4 font-semibold text-white transition-colors hover:bg-[#d83a55]"
          >
            Generate Rivalry
          </button>
        </div>
      </div>

      {!activeRivalry ? (
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#8892b0]">
          Select two different teams and click Generate Rivalry.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Matches" value={activeRivalry.matches_played} />
            <StatCard label={`${activeRivalry.team_a} Wins`} value={activeRivalry.team_a_wins} />
            <StatCard label={`${activeRivalry.team_b} Wins`} value={activeRivalry.team_b_wins} />
            <StatCard label="No Results" value={activeRivalry.no_results} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <StatCard label={`${activeRivalry.team_a} Toss Win %`} value={`${tossWinPctA}%`} />
            <StatCard label={`${activeRivalry.team_b} Toss Win %`} value={`${tossWinPctB}%`} />
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Win/Loss Timeline</h3>
            <div className="flex flex-wrap gap-1">
              {timeline.map((match, idx) => {
                const isTeamAWin = match.winner === activeRivalry.team_a
                const color = isTeamAWin ? TEAM_A_COLOR : TEAM_B_COLOR
                return (
                  <div
                    key={`${match.date}-${idx}`}
                    title={`${match.date} | ${match.venue} | ${match.winner} | ${match.margin}`}
                    className="h-5 w-4 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                )
              })}
            </div>
            <p className="mt-2 text-xs text-[#8892b0]">Hover each block for match details.</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Over-by-Over Run Rate</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={runrateData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="over" stroke="#8892b0" />
                  <YAxis stroke="#8892b0" />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="teamA" name={activeRivalry.team_a} stroke={TEAM_A_COLOR} fill={TEAM_A_COLOR} fillOpacity={0.25} />
                  <Area type="monotone" dataKey="teamB" name={activeRivalry.team_b} stroke={TEAM_B_COLOR} fill={TEAM_B_COLOR} fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
              <h3 className="mb-3 text-lg font-semibold text-white">Score Distribution: {activeRivalry.team_a}</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreBinsA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="bucket" stroke="#8892b0" interval={0} angle={-35} textAnchor="end" height={70} />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Bar dataKey="count" fill={TEAM_A_COLOR} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
              <h3 className="mb-3 text-lg font-semibold text-white">Score Distribution: {activeRivalry.team_b}</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreBinsB}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="bucket" stroke="#8892b0" interval={0} angle={-35} textAnchor="end" height={70} />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Bar dataKey="count" fill={TEAM_B_COLOR} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Top Performers</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-[#c7c7d9]">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-[#8892b0]">
                    <th className="px-3 py-2">Top Bat {activeRivalry.team_a}</th>
                    <th className="px-3 py-2">Top Bowl {activeRivalry.team_a}</th>
                    <th className="px-3 py-2">Top Bat {activeRivalry.team_b}</th>
                    <th className="px-3 py-2">Top Bowl {activeRivalry.team_b}</th>
                  </tr>
                </thead>
                <tbody>
                  {[0, 1, 2].map((idx) => {
                    const batA = activeRivalry.top_batters_a?.[idx]
                    const bowlA = activeRivalry.top_bowlers_a?.[idx]
                    const batB = activeRivalry.top_batters_b?.[idx]
                    const bowlB = activeRivalry.top_bowlers_b?.[idx]
                    return (
                      <tr key={idx} className="border-b border-white/5">
                        <td className="px-3 py-2">{batA ? `${batA.name} (${batA.runs})` : '-'}</td>
                        <td className="px-3 py-2">{bowlA ? `${bowlA.name} (${bowlA.wickets})` : '-'}</td>
                        <td className="px-3 py-2">{batB ? `${batB.name} (${batB.runs})` : '-'}</td>
                        <td className="px-3 py-2">{bowlB ? `${bowlB.name} (${bowlB.wickets})` : '-'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Venue Breakdown</h3>
            <div style={{ height: `${venueChartHeight}px` }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={venueBreakdown} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#8892b0" />
                  <YAxis dataKey="venue" type="category" width={220} stroke="#8892b0" interval={0} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2ec4b6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default TeamVsTeam

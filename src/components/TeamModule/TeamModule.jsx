import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const TARGET_BUCKET_ORDER = ['<140', '140-149', '150-159', '160-169', '170-179', '180-189', '190-199', '200+']

function TeamModule() {
  const { loadJson } = useData()
  const [teamsJson, setTeamsJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('')
  const [selectedSeason, setSelectedSeason] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('teams')
        if (!active) return
        setTeamsJson(json)
        const firstTeam = json?.teams?.[0] ?? ''
        setSelectedTeam(firstTeam)
        setQuery(firstTeam)

        const seasons = Object.keys(json?.season_stats?.[firstTeam] ?? {}).sort()
        setSelectedSeason(seasons[seasons.length - 1] ?? '')
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load team data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const teams = teamsJson?.teams ?? []
  const filteredTeams = useMemo(() => {
    const text = query.trim().toLowerCase()
    return teams.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [teams, query])

  const teamSeasonsMap = teamsJson?.season_stats?.[selectedTeam] ?? {}
  const seasonKeys = Object.keys(teamSeasonsMap).sort()
  const seasonStats = teamSeasonsMap[selectedSeason] ?? null

  const seasonTrendData = seasonKeys.map((season) => ({
    season,
    wins: teamSeasonsMap[season]?.wins ?? 0,
    losses: teamSeasonsMap[season]?.losses ?? 0,
  }))

  const tossImpactData = seasonStats
    ? [
        { metric: 'Bat First Wins', value: seasonStats.bat_first_wins ?? 0 },
        { metric: 'Field First Wins', value: seasonStats.field_first_wins ?? 0 },
      ]
    : []

  const alltime = teamsJson?.alltime?.[selectedTeam]
  const homeAwayData = [
    { metric: 'Home Wins', value: alltime?.home_wins ?? 0 },
    { metric: 'Away Wins', value: alltime?.away_wins ?? 0 },
  ]

  const chaseData = useMemo(() => {
    if (!seasonStats) return []
    const buckets = seasonStats.run_chase_success ?? {}
    return TARGET_BUCKET_ORDER.map((bucket) => {
      const row = buckets[bucket] ?? { attempts: 0, successes: 0 }
      const pct = row.attempts ? (row.successes / row.attempts) * 100 : 0
      return {
        bucket,
        attempts: row.attempts,
        successes: row.successes,
        successPct: Number(pct.toFixed(1)),
      }
    })
  }, [seasonStats])

  const superOver = alltime?.superover_record

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">Team Analytics</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[#c7c7d9]">Select Team</label>
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search team..."
              className="mt-2 w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
            />
            <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a2e]">
              {filteredTeams.map((team) => (
                <button
                  key={team}
                  type="button"
                  onClick={() => {
                    setSelectedTeam(team)
                    setQuery(team)
                    const nextSeasons = Object.keys(teamsJson?.season_stats?.[team] ?? {}).sort()
                    setSelectedSeason(nextSeasons[nextSeasons.length - 1] ?? '')
                  }}
                  className={`block w-full px-3 py-2 text-left text-sm ${
                    selectedTeam === team
                      ? 'bg-[#e94560]/20 text-white'
                      : 'text-[#8892b0] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {team}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[#c7c7d9]">Season</label>
            <select
              value={selectedSeason}
              onChange={(event) => setSelectedSeason(event.target.value)}
              className="mt-2 w-full rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-white outline-none focus:border-[#e94560]"
            >
              {seasonKeys.map((season) => (
                <option key={season} value={season}>
                  {season}
                </option>
              ))}
            </select>
            {!seasonStats ? (
              <p className="mt-3 text-sm text-[#e94560]">No data available for this season.</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Wins" value={seasonStats?.wins ?? 0} />
        <StatCard label="Losses" value={seasonStats?.losses ?? 0} />
        <StatCard label="Toss Win %" value={seasonStats?.toss_win_pct ?? 0} />
        <StatCard label="Bat First Wins" value={seasonStats?.bat_first_wins ?? 0} />
        <StatCard label="Field First Wins" value={seasonStats?.field_first_wins ?? 0} />
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Season Performance Trend</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seasonTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="season" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="wins" stroke="#00b4d8" strokeWidth={2} dot />
              <Line type="monotone" dataKey="losses" stroke="#e94560" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Toss Impact Split</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tossImpactData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="metric" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Bar dataKey="value" fill="#e94560" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Home vs Away Wins</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={homeAwayData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="metric" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Bar dataKey="value" fill="#00b4d8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Run Chase Success by Target Range</h3>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chaseData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="bucket" stroke="#8892b0" />
              <YAxis yAxisId="left" stroke="#8892b0" />
              <YAxis yAxisId="right" orientation="right" stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="attempts" fill="#2ec4b6" radius={[8, 8, 0, 0]} />
              <Bar yAxisId="left" dataKey="successes" fill="#e94560" radius={[8, 8, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="successPct" stroke="#f4a261" strokeWidth={2} dot />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="text-lg font-semibold text-white">Superover Record</h3>
        {superOver && superOver.played > 0 ? (
          <div className="mt-3 grid grid-cols-3 gap-3">
            <StatCard label="Played" value={superOver.played} />
            <StatCard label="Won" value={superOver.won} />
            <StatCard label="Lost" value={superOver.lost} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-[#8892b0]">No superover data.</p>
        )}
      </div>
    </section>
  )
}

export default TeamModule

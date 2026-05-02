import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useData } from '../../context/DataContext'

const STORY_CARDS = [
  { key: 'superover', label: 'Super Over Stories' },
  { key: 'wins', label: 'Biggest Wins' },
  { key: 'dominant', label: 'Dominant Performances' },
  { key: 'awards', label: 'Awards Hall' },
]

function StoryModule() {
  const { loadJson } = useData()
  const [legacyJson, setLegacyJson] = useState(null)
  const [storiesJson, setStoriesJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeStory, setActiveStory] = useState('superover')
  const [winsTab, setWinsTab] = useState('runs')
  const [dominantTab, setDominantTab] = useState('batting')
  const [selectedWinMatch, setSelectedWinMatch] = useState(null)
  const [superSeasonFilter, setSuperSeasonFilter] = useState('all')
  const [superTeamFilter, setSuperTeamFilter] = useState('all')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')

      try {
        const [legacy, stories] = await Promise.all([loadJson('legacy'), loadJson('stories')])
        if (!active) return

        setLegacyJson(legacy)
        setStoriesJson(stories)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load story data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const biggestWins = storiesJson?.biggest_wins ?? []
  const biggestWinsFiltered = biggestWins.filter((row) =>
    winsTab === 'runs'
      ? (row.margin_type ? row.margin_type === 'runs' : String(row.margin).toLowerCase().includes('run'))
      : (row.margin_type ? row.margin_type === 'wickets' : String(row.margin).toLowerCase().includes('wicket')),
  )

  const dominant = storiesJson?.dominant_innings ?? { batting: [], bowling: [] }

  const superOver = storiesJson?.super_over ?? {}
  const superSummary = superOver.summary ?? { total_matches: 0, unique_teams: 0, top_team: 'N/A' }
  const superByTeam = superOver.by_team ?? []
  const superBySeason = superOver.by_season ?? []
  const superMatches = superOver.matches ?? []

  const superTeamOptions = useMemo(() => {
    const set = new Set()
    superByTeam.forEach((row) => {
      if (row.team) set.add(row.team)
    })
    return ['all', ...[...set].sort()]
  }, [superByTeam])

  const superSeasonOptions = useMemo(() => {
    const set = new Set()
    superBySeason.forEach((row) => {
      if (row.season) set.add(row.season)
    })
    return ['all', ...[...set].sort()]
  }, [superBySeason])

  const filteredSuperMatches = useMemo(() => {
    return superMatches.filter((row) => {
      if (superSeasonFilter !== 'all' && row.season !== superSeasonFilter) return false
      if (
        superTeamFilter !== 'all' &&
        row.team1 !== superTeamFilter &&
        row.team2 !== superTeamFilter &&
        row.superover_winner !== superTeamFilter
      )
        return false
      return true
    })
  }, [superMatches, superSeasonFilter, superTeamFilter])

  const topSuperTeam = superByTeam[0]

  const potmData = useMemo(() => {
    return Object.entries(legacyJson?.potm_counts ?? {})
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 20)
  }, [legacyJson])

  const topPotm = potmData[0]

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {STORY_CARDS.map((story) => (
          <button
            key={story.key}
            type="button"
            onClick={() => setActiveStory(story.key)}
            className={`rounded-xl border p-4 text-left transition-colors ${
              activeStory === story.key
                ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                : 'border-white/10 bg-[#16213e] text-[#c7c7d9]'
            }`}
          >
            {story.label}
          </button>
        ))}
      </div>

      {activeStory === 'superover' ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <div className="flex flex-wrap gap-2">
            <h3 className="text-xl font-semibold text-white">Super Over Stories</h3>
            <select
              value={superSeasonFilter}
              onChange={(event) => setSuperSeasonFilter(event.target.value)}
              className="ml-auto rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-sm text-white outline-none"
            >
              {superSeasonOptions.map((season) => (
                <option key={season} value={season}>
                  Season: {season}
                </option>
              ))}
            </select>
            <select
              value={superTeamFilter}
              onChange={(event) => setSuperTeamFilter(event.target.value)}
              className="rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-sm text-white outline-none"
            >
              {superTeamOptions.map((team) => (
                <option key={team} value={team}>
                  Team: {team}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <p className="text-sm text-[#8892b0]">Total Super Overs</p>
              <p className="mt-1 text-xl font-semibold text-white">{superSummary.total_matches}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <p className="text-sm text-[#8892b0]">Teams Involved</p>
              <p className="mt-1 text-xl font-semibold text-white">{superSummary.unique_teams}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <p className="text-sm text-[#8892b0]">Most Successful Team</p>
              <p className="mt-1 text-xl font-semibold text-white">{superSummary.top_team}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <p className="text-sm text-[#8892b0]">Best Super Over Win%</p>
              <p className="mt-1 text-xl font-semibold text-white">{topSuperTeam ? `${topSuperTeam.win_pct}%` : 'N/A'}</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Team Super Over Record</h4>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={superByTeam.slice(0, 10)} margin={{ left: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="team" stroke="#8892b0" angle={-10} height={70} interval={0} textAnchor="end" />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="won" fill="#2ec4b6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="lost" fill="#e94560" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Super Overs by Season</h4>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={superBySeason}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="season" stroke="#8892b0" />
                    <YAxis stroke="#8892b0" />
                    <Tooltip />
                    <Bar dataKey="matches" fill="#00b4d8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
            <h4 className="mb-3 text-base font-semibold text-white">Super Over Match Log</h4>
            <div className="max-h-[420px] overflow-auto">
              <table className="min-w-full text-sm text-[#c7c7d9]">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-[#8892b0]">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Season</th>
                    <th className="px-3 py-2">Match</th>
                    <th className="px-3 py-2">Venue</th>
                    <th className="px-3 py-2">Super Over Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuperMatches.map((row, idx) => (
                    <tr key={`${row.match_id}-${idx}`} className="border-b border-white/5">
                      <td className="px-3 py-2">{row.date}</td>
                      <td className="px-3 py-2">{row.season}</td>
                      <td className="px-3 py-2">{row.team1} vs {row.team2}</td>
                      <td className="px-3 py-2">{row.venue}</td>
                      <td className="px-3 py-2 text-white">{row.superover_winner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {activeStory === 'wins' ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setWinsTab('runs')}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                winsTab === 'runs'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              By Runs
            </button>
            <button
              type="button"
              onClick={() => setWinsTab('wickets')}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                winsTab === 'wickets'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              By Wickets
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {biggestWinsFiltered.slice(0, 20).map((row, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedWinMatch(row)}
                className="rounded-xl border border-white/10 bg-[#1a1a2e] p-3 text-left text-sm text-[#c7c7d9] transition-colors hover:border-[#e94560]/40 hover:bg-[#1a1a2e]/80"
              >
                <p className="font-semibold text-white">#{idx + 1} {row.winner} vs {row.loser}</p>
                <p>{row.date} | {row.venue}</p>
                <p>{row.winner} won by {row.margin}</p>
                <p className="mt-2 text-xs text-[#8892b0]">Click to view full scorecard</p>
              </button>
            ))}
            {biggestWinsFiltered.length === 0 ? (
              <p className="text-sm text-[#8892b0]">No matches found for this margin type.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {activeStory === 'dominant' ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDominantTab('batting')}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                dominantTab === 'batting'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              Best Batting
            </button>
            <button
              type="button"
              onClick={() => setDominantTab('bowling')}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                dominantTab === 'bowling'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              Best Bowling
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {(dominant[dominantTab] ?? []).slice(0, 20).map((row, idx) => (
              <div key={idx} className="rounded-xl border border-white/10 bg-[#1a1a2e] p-3 text-sm text-[#c7c7d9]">
                <p className="font-semibold text-white">#{idx + 1} {row.name}</p>
                {'balls' in row ? (
                  <p>Runs: {row.runs} ({row.balls} balls)</p>
                ) : (
                  <p>Figures: {row.wickets}/{row.runs}</p>
                )}
                <p>Team: {row.team ?? 'Unknown'} | Opp: {row.opposition ?? 'Unknown'}</p>
                <p>Match: {row.match_id} | Innings: {row.innings}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeStory === 'awards' ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="text-xl font-semibold text-white">Awards Hall</h3>
          <p className="text-sm text-[#8892b0]">
            Player of the Match leaders and a compact honor roll for the all-time stars.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Player of the Match Leaders</h4>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={potmData} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis type="number" stroke="#8892b0" />
                    <YAxis dataKey="name" type="category" width={180} stroke="#8892b0" interval={0} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#2ec4b6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
              <h4 className="mb-3 text-base font-semibold text-white">Top Honors Snapshot</h4>
              <div className="space-y-3 text-sm text-[#c7c7d9]">
                <div className="rounded-lg border border-white/10 bg-[#16213e] p-3">
                  <p className="text-[#8892b0]">Most Runs</p>
                  <p className="font-semibold text-white">
                    {legacyJson?.all_time_batters?.[0]?.name} - {legacyJson?.all_time_batters?.[0]?.runs}
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#16213e] p-3">
                  <p className="text-[#8892b0]">Most Wickets</p>
                  <p className="font-semibold text-white">
                    {legacyJson?.all_time_bowlers?.[0]?.name} - {legacyJson?.all_time_bowlers?.[0]?.wickets}
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#16213e] p-3">
                  <p className="text-[#8892b0]">Most Awards</p>
                  <p className="font-semibold text-white">
                    {topPotm ? `${topPotm.name} (${topPotm.value})` : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {selectedWinMatch ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4">
          <div className="w-full max-w-6xl rounded-xl border border-white/10 bg-[#16213e] p-4 shadow-2xl">
            <div className="mb-3 flex items-start gap-3">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Match Scorecard: {selectedWinMatch.winner} vs {selectedWinMatch.loser}
                </h3>
                <p className="text-sm text-[#8892b0]">
                  {selectedWinMatch.date} | {selectedWinMatch.venue} | {selectedWinMatch.margin}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWinMatch(null)}
                className="ml-auto rounded-lg border border-white/20 px-3 py-1.5 text-sm text-[#c7c7d9] hover:border-[#e94560]/50 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="space-y-4">
              {(selectedWinMatch.scorecard?.innings ?? []).map((inning) => (
                <div key={`${selectedWinMatch.match_id}-${inning.innings}`} className="rounded-xl border border-white/10 bg-[#1a1a2e] p-4">
                  <h4 className="text-base font-semibold text-white">
                    Innings {inning.innings}: {inning.batting_team} - {inning.runs}/{inning.wickets} ({inning.overs} overs)
                  </h4>

                  <div className="mt-3 grid gap-4 lg:grid-cols-2">
                    <div className="overflow-x-auto">
                      <p className="mb-2 text-sm font-semibold text-white">Batting</p>
                      <table className="min-w-full text-sm text-[#c7c7d9]">
                        <thead>
                          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-[#8892b0]">
                            <th className="px-2 py-1">Batter</th>
                            <th className="px-2 py-1">R</th>
                            <th className="px-2 py-1">B</th>
                            <th className="px-2 py-1">4s</th>
                            <th className="px-2 py-1">6s</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(inning.batting ?? []).map((row) => (
                            <tr key={`${inning.innings}-${row.name}`} className="border-b border-white/5">
                              <td className="px-2 py-1">{row.name}</td>
                              <td className="px-2 py-1">{row.runs}</td>
                              <td className="px-2 py-1">{row.balls}</td>
                              <td className="px-2 py-1">{row.fours}</td>
                              <td className="px-2 py-1">{row.sixes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-x-auto">
                      <p className="mb-2 text-sm font-semibold text-white">Bowling</p>
                      <table className="min-w-full text-sm text-[#c7c7d9]">
                        <thead>
                          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-[#8892b0]">
                            <th className="px-2 py-1">Bowler</th>
                            <th className="px-2 py-1">O</th>
                            <th className="px-2 py-1">R</th>
                            <th className="px-2 py-1">W</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(inning.bowling ?? []).map((row) => (
                            <tr key={`${inning.innings}-${row.name}`} className="border-b border-white/5">
                              <td className="px-2 py-1">{row.name}</td>
                              <td className="px-2 py-1">{row.overs}</td>
                              <td className="px-2 py-1">{row.runs}</td>
                              <td className="px-2 py-1">{row.wickets}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default StoryModule

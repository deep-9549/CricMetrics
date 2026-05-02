import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../../context/DataContext'

const TAB_OPTIONS = ['Leaderboards', 'Records & Awards']

function LegacyModule() {
  const { loadJson } = useData()
  const [legacyJson, setLegacyJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('Leaderboards')
  const [leaderType, setLeaderType] = useState('Batters')
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState('runs')
  const [sortDir, setSortDir] = useState('desc')
  const [season, setSeason] = useState('')
  const [recordType, setRecordType] = useState('Orange Cap')
  const [isRacePlaying, setIsRacePlaying] = useState(false)
  const [raceSpeedMs, setRaceSpeedMs] = useState(900)
  const [frameIndex, setFrameIndex] = useState(0)

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('legacy')
        if (!active) return
        setLegacyJson(json)
        const seasons = Object.keys(json?.orange_cap_by_season ?? {}).sort()
        setSeason(seasons[seasons.length - 1] ?? '')
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load legacy data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const batterRows = legacyJson?.all_time_batters ?? []
  const bowlerRows = legacyJson?.all_time_bowlers ?? []

  const currentRows = leaderType === 'Batters' ? batterRows : bowlerRows

  const filteredRows = useMemo(() => {
    const text = search.trim().toLowerCase()
    const rows = text
      ? currentRows.filter((row) => row.name?.toLowerCase().includes(text))
      : currentRows

    return [...rows].sort((a, b) => {
      const av = a?.[sortField] ?? 0
      const bv = b?.[sortField] ?? 0
      if (sortDir === 'asc') return av > bv ? 1 : -1
      return av < bv ? 1 : -1
    })
  }, [currentRows, search, sortField, sortDir])

  const orangeBySeason = legacyJson?.orange_cap_by_season ?? {}
  const purpleBySeason = legacyJson?.purple_cap_by_season ?? {}
  const orangeFramesBySeason = legacyJson?.orange_cap_race_frames ?? {}
  const purpleFramesBySeason = legacyJson?.purple_cap_race_frames ?? {}
  const seasons = Object.keys(orangeBySeason).sort()

  const raceFrames = useMemo(() => {
    if (!season) return []
    return recordType === 'Orange Cap'
      ? (orangeFramesBySeason[season] ?? [])
      : (purpleFramesBySeason[season] ?? [])
  }, [recordType, season, orangeFramesBySeason, purpleFramesBySeason])

  const staticRaceData = useMemo(() => {
    return recordType === 'Orange Cap'
      ? (orangeBySeason[season] ?? []).map((row) => ({ name: row.name, value: row.runs }))
      : (purpleBySeason[season] ?? []).map((row) => ({ name: row.name, value: row.wickets }))
  }, [recordType, season, orangeBySeason, purpleBySeason])

  const activeFrame = raceFrames[Math.min(frameIndex, Math.max(raceFrames.length - 1, 0))]

  const raceData = useMemo(() => {
    if (activeFrame?.leaders?.length) {
      return activeFrame.leaders.map((row) => ({ name: row.name, value: row.value }))
    }
    return staticRaceData
  }, [activeFrame, staticRaceData])

  useEffect(() => {
    setFrameIndex(0)
    setIsRacePlaying(false)
  }, [season, recordType])

  useEffect(() => {
    if (!isRacePlaying || raceFrames.length <= 1) return undefined

    const timer = window.setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= raceFrames.length - 1) {
          setIsRacePlaying(false)
          return prev
        }
        return prev + 1
      })
    }, raceSpeedMs)

    return () => window.clearInterval(timer)
  }, [isRacePlaying, raceFrames.length, raceSpeedMs])

  const bestXi = useMemo(() => {
    const topBat = batterRows.slice(0, 6)
    const topBowl = bowlerRows.slice(0, 5)
    return [...topBat, ...topBowl].slice(0, 11)
  }, [batterRows, bowlerRows])

  const onSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortField(field)
    setSortDir('desc')
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">Legacy & Records</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TAB_OPTIONS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                activeTab === tab
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'Leaderboards' ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#16213e] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLeaderType('Batters')
                setSortField('runs')
                setSortDir('desc')
              }}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                leaderType === 'Batters'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              Batters
            </button>
            <button
              type="button"
              onClick={() => {
                setLeaderType('Bowlers')
                setSortField('wickets')
                setSortDir('desc')
              }}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                leaderType === 'Bowlers'
                  ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                  : 'border-white/20 text-[#8892b0]'
              }`}
            >
              Bowlers
            </button>
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search player..."
              className="ml-auto rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-sm text-white outline-none focus:border-[#e94560]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-[#c7c7d9]">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-[#8892b0]">
                  <th className="px-3 py-2">Rank</th>
                  <th className="px-3 py-2">Player</th>
                  {leaderType === 'Batters' ? (
                    <>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('runs')}>Runs</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('innings')}>Innings</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('avg')}>Avg</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('sr')}>SR</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('fifties')}>50s</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('hundreds')}>100s</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('sixes')}>6s</th>
                    </>
                  ) : (
                    <>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('wickets')}>Wkts</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('economy')}>Econ</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('avg')}>Avg</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('sr')}>SR</th>
                      <th className="cursor-pointer px-3 py-2" onClick={() => onSort('matches')}>Matches</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredRows.slice(0, 150).map((row, idx) => (
                  <tr
                    key={row.name}
                    className="border-b border-white/5"
                    style={{
                      borderLeft:
                        idx === 0
                          ? '3px solid #fbbf24'
                          : idx === 1
                            ? '3px solid #c0c0c0'
                            : idx === 2
                              ? '3px solid #cd7f32'
                              : '3px solid transparent',
                    }}
                  >
                    <td className="px-3 py-2">{idx + 1}</td>
                    <td className="px-3 py-2">{row.name}</td>
                    {leaderType === 'Batters' ? (
                      <>
                        <td className="px-3 py-2">{row.runs}</td>
                        <td className="px-3 py-2">{row.innings}</td>
                        <td className="px-3 py-2">{row.avg}</td>
                        <td className="px-3 py-2">{row.sr}</td>
                        <td className="px-3 py-2">{row.fifties}</td>
                        <td className="px-3 py-2">{row.hundreds}</td>
                        <td className="px-3 py-2">{row.sixes}</td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2">{row.wickets}</td>
                        <td className="px-3 py-2">{row.economy}</td>
                        <td className="px-3 py-2">{row.avg}</td>
                        <td className="px-3 py-2">{row.sr}</td>
                        <td className="px-3 py-2">{row.matches}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRecordType('Orange Cap')}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  recordType === 'Orange Cap'
                    ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                    : 'border-white/20 text-[#8892b0]'
                }`}
              >
                Orange Cap
              </button>
              <button
                type="button"
                onClick={() => setRecordType('Purple Cap')}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  recordType === 'Purple Cap'
                    ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                    : 'border-white/20 text-[#8892b0]'
                }`}
              >
                Purple Cap
              </button>
              <select
                value={season}
                onChange={(event) => setSeason(event.target.value)}
                className="ml-auto rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-2 text-sm text-white outline-none"
              >
                {seasons.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRacePlaying(true)}
                disabled={raceFrames.length < 2}
                className="rounded-lg bg-[#e94560] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
              >
                Play
              </button>
              <button
                type="button"
                onClick={() => setIsRacePlaying(false)}
                className="rounded-lg border border-white/20 px-3 py-1.5 text-sm text-[#c7c7d9]"
              >
                Pause
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRacePlaying(false)
                  setFrameIndex(0)
                }}
                className="rounded-lg border border-white/20 px-3 py-1.5 text-sm text-[#c7c7d9]"
              >
                Reset
              </button>

              <select
                value={raceSpeedMs}
                onChange={(event) => setRaceSpeedMs(Number(event.target.value))}
                className="ml-auto rounded-lg border border-white/20 bg-[#1a1a2e] px-3 py-1.5 text-sm text-white outline-none"
              >
                <option value={600}>Fast</option>
                <option value={900}>Normal</option>
                <option value={1300}>Slow</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#8892b0]">
              <span>
                Frame {raceFrames.length ? frameIndex + 1 : 0}/{raceFrames.length}
              </span>
              <span>
                Match: {activeFrame?.match_id ?? 'N/A'}
              </span>
              <span>
                Date: {activeFrame?.date ?? 'N/A'}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(raceFrames.length - 1, 0)}
              step={1}
              value={Math.min(frameIndex, Math.max(raceFrames.length - 1, 0))}
              onChange={(event) => {
                setIsRacePlaying(false)
                setFrameIndex(Number(event.target.value))
              }}
              className="mt-3 w-full accent-[#e94560]"
            />

            <div className="mt-4 h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={raceData} layout="vertical" margin={{ left: 32 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#8892b0" />
                  <YAxis dataKey="name" type="category" width={180} stroke="#8892b0" interval={0} />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    fill={recordType === 'Orange Cap' ? '#e94560' : '#00b4d8'}
                    radius={[0, 6, 6, 0]}
                    isAnimationActive
                    animationDuration={Math.max(300, raceSpeedMs - 120)}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
            <h3 className="mb-3 text-lg font-semibold text-white">Best Ever IPL XI (Data-driven)</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {bestXi.map((player) => (
                <div key={player.name} className="rounded-xl border border-white/10 bg-[#1a1a2e] p-3">
                  <p className="text-sm font-semibold text-white">{player.name}</p>
                  <p className="mt-1 text-xs text-[#8892b0]">
                    {'runs' in player ? `Runs ${player.runs} | SR ${player.sr}` : `Wkts ${player.wickets} | Econ ${player.economy}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default LegacyModule

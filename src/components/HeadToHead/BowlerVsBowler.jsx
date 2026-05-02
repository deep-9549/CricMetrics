import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Radar,
  RadarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const COLORS = ['#e94560', '#00b4d8', '#f4a261', '#2ec4b6']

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

const normalize = (value, min, max, inverse = false) => {
  if (max === min) {
    return 50
  }
  const pct = ((value - min) / (max - min)) * 100
  const scaled = inverse ? 100 - pct : pct
  return Math.max(0, Math.min(100, scaled))
}

function BowlerVsBowler() {
  const { loadJson } = useData()
  const [bowlersJson, setBowlersJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bowlerAQuery, setBowlerAQuery] = useState('')
  const [bowlerBQuery, setBowlerBQuery] = useState('')
  const [selectedBowlerA, setSelectedBowlerA] = useState('')
  const [selectedBowlerB, setSelectedBowlerB] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('bowlers')
        if (!active) return
        setBowlersJson(json)
        const first = json?.players?.[0] ?? ''
        const second = json?.players?.[1] ?? first
        setSelectedBowlerA(first)
        setSelectedBowlerB(second)
        setBowlerAQuery(first)
        setBowlerBQuery(second)
      } catch (err) {
        if (!active) return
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

  const options = bowlersJson?.players ?? []

  const filteredA = useMemo(() => {
    const text = bowlerAQuery.trim().toLowerCase()
    return options.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [options, bowlerAQuery])

  const filteredB = useMemo(() => {
    const text = bowlerBQuery.trim().toLowerCase()
    return options.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [options, bowlerBQuery])

  const statsA = bowlersJson?.stats?.[selectedBowlerA]
  const statsB = bowlersJson?.stats?.[selectedBowlerB]

  const radarBounds = useMemo(() => {
    const allStats = Object.values(bowlersJson?.stats ?? {})
    const qualified = allStats.filter(
      (row) => (row?.balls_bowled ?? 0) >= 120 && (row?.wickets ?? 0) > 0,
    )

    const source = qualified.length ? qualified : allStats

    const wickets = source.map((row) => row?.wickets ?? 0)
    const economies = source.map((row) => row?.economy ?? 0).filter((value) => value > 0)
    const averages = source
      .map((row) => row?.bowling_avg ?? 0)
      .filter((value) => value > 0 && Number.isFinite(value))
    const strikeRates = source
      .map((row) => row?.bowling_sr ?? 0)
      .filter((value) => value > 0 && Number.isFinite(value))
    const dots = source.map((row) => row?.dot_pct ?? 0)

    return {
      wicketsMin: Math.min(...wickets, 0),
      wicketsMax: Math.max(...wickets, 1),
      economyMin: Math.min(...economies, 1),
      economyMax: Math.max(...economies, 12),
      avgMin: Math.min(...averages, 5),
      avgMax: Math.max(...averages, 60),
      srMin: Math.min(...strikeRates, 6),
      srMax: Math.max(...strikeRates, 60),
      dotMin: Math.min(...dots, 0),
      dotMax: Math.max(...dots, 100),
    }
  }, [bowlersJson])

  const radarData = useMemo(() => {
    if (!statsA || !statsB) {
      return []
    }

    return [
      {
        axis: 'Wickets',
        a: normalize(
          statsA.wickets || 0,
          radarBounds.wicketsMin,
          radarBounds.wicketsMax,
        ),
        b: normalize(
          statsB.wickets || 0,
          radarBounds.wicketsMin,
          radarBounds.wicketsMax,
        ),
      },
      {
        axis: 'Economy',
        a: normalize(
          statsA.economy || 0,
          radarBounds.economyMin,
          radarBounds.economyMax,
          true,
        ),
        b: normalize(
          statsB.economy || 0,
          radarBounds.economyMin,
          radarBounds.economyMax,
          true,
        ),
      },
      {
        axis: 'Average',
        a: normalize(
          statsA.bowling_avg || 0,
          radarBounds.avgMin,
          radarBounds.avgMax,
          true,
        ),
        b: normalize(
          statsB.bowling_avg || 0,
          radarBounds.avgMin,
          radarBounds.avgMax,
          true,
        ),
      },
      {
        axis: 'SR',
        a: normalize(
          statsA.bowling_sr || 0,
          radarBounds.srMin,
          radarBounds.srMax,
          true,
        ),
        b: normalize(
          statsB.bowling_sr || 0,
          radarBounds.srMin,
          radarBounds.srMax,
          true,
        ),
      },
      {
        axis: 'Dot %',
        a: normalize(statsA.dot_pct || 0, radarBounds.dotMin, radarBounds.dotMax),
        b: normalize(statsB.dot_pct || 0, radarBounds.dotMin, radarBounds.dotMax),
      },
    ]
  }, [statsA, statsB, radarBounds])

  const seasonData = useMemo(() => {
    const seasons = new Set([...(statsA?.season_stats ?? []).map((row) => row.season), ...(statsB?.season_stats ?? []).map((row) => row.season)])
    return [...seasons].sort().map((season) => {
      const aRow = (statsA?.season_stats ?? []).find((row) => row.season === season)
      const bRow = (statsB?.season_stats ?? []).find((row) => row.season === season)
      return {
        season,
        a: aRow?.wickets ?? 0,
        b: bRow?.wickets ?? 0,
      }
    })
  }, [statsA, statsB])

  const phaseData = [
    { phase: 'Powerplay', a: statsA?.powerplay_economy ?? 0, b: statsB?.powerplay_economy ?? 0 },
    { phase: 'Middle', a: statsA?.middle_economy ?? 0, b: statsB?.middle_economy ?? 0 },
    { phase: 'Death', a: statsA?.death_economy ?? 0, b: statsB?.death_economy ?? 0 },
  ]

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <SearchableList
            label="Select Bowler 1"
            value={bowlerAQuery}
            onInputChange={setBowlerAQuery}
            onSelect={(value) => {
              setBowlerAQuery(value)
              setSelectedBowlerA(value)
            }}
            options={filteredA}
            placeholder="Search bowler 1..."
          />
          <SearchableList
            label="Select Bowler 2"
            value={bowlerBQuery}
            onInputChange={setBowlerBQuery}
            onSelect={(value) => {
              setBowlerBQuery(value)
              setSelectedBowlerB(value)
            }}
            options={filteredB}
            placeholder="Search bowler 2..."
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label={selectedBowlerA || 'Bowler 1'} value={statsA?.wickets ?? 0} sub={`Eco ${statsA?.economy ?? 0}`} />
        <StatCard label={selectedBowlerB || 'Bowler 2'} value={statsB?.wickets ?? 0} sub={`Eco ${statsB?.economy ?? 0}`} />
        <StatCard label="Bowler 1 Avg" value={statsA?.bowling_avg ?? 0} />
        <StatCard label="Bowler 2 Avg" value={statsB?.bowling_avg ?? 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Radar Comparison</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="axis" stroke="#8892b0" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#8892b0" />
                <Tooltip />
                <Legend />
                <Radar name={selectedBowlerA || 'Bowler 1'} dataKey="a" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.25} />
                <Radar name={selectedBowlerB || 'Bowler 2'} dataKey="b" stroke={COLORS[1]} fill={COLORS[1]} fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Season Wickets Trend</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={seasonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="season" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="a" stroke={COLORS[0]} strokeWidth={2} dot />
                <Line type="monotone" dataKey="b" stroke={COLORS[1]} strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Phase Economy Comparison</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={phaseData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="phase" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Bar dataKey="a" name={selectedBowlerA || 'Bowler 1'} fill={COLORS[0]} radius={[8, 8, 0, 0]} />
              <Bar dataKey="b" name={selectedBowlerB || 'Bowler 2'} fill={COLORS[1]} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}

export default BowlerVsBowler

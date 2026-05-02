import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../layout/StatCard'
import { useData } from '../../context/DataContext'

const COLORS = ['#e94560', '#00b4d8']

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

const normalize = (value, min, max) => {
  if (max === min) return 50
  const scaled = ((value - min) / (max - min)) * 100
  return Math.max(0, Math.min(100, scaled))
}

const consistency = (seasonStats) => {
  const runs = (seasonStats ?? []).map((row) => row.runs)
  if (!runs.length) return 0
  const mean = runs.reduce((acc, val) => acc + val, 0) / runs.length
  if (!mean) return 0
  const variance = runs.reduce((acc, val) => acc + (val - mean) ** 2, 0) / runs.length
  const std = Math.sqrt(variance)
  return Math.max(0, 1 - std / mean)
}

function BatterVsBatter() {
  const { loadJson } = useData()
  const [battersJson, setBattersJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [queryA, setQueryA] = useState('')
  const [queryB, setQueryB] = useState('')
  const [selectedA, setSelectedA] = useState('')
  const [selectedB, setSelectedB] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('batters')
        if (!active) return
        setBattersJson(json)
        const first = json?.players?.[0] ?? ''
        const second = json?.players?.[1] ?? first
        setSelectedA(first)
        setSelectedB(second)
        setQueryA(first)
        setQueryB(second)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load batter comparison data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const options = battersJson?.players ?? []
  const stats = battersJson?.stats ?? {}
  const statsA = stats[selectedA]
  const statsB = stats[selectedB]

  const filteredA = useMemo(() => {
    const text = queryA.trim().toLowerCase()
    return options.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [options, queryA])

  const filteredB = useMemo(() => {
    const text = queryB.trim().toLowerCase()
    return options.filter((name) => name.toLowerCase().includes(text)).slice(0, 100)
  }, [options, queryB])

  const radarData = useMemo(() => {
    if (!statsA || !statsB) return []

    const all = Object.values(stats)
    const runsValues = all.map((row) => row.total_runs ?? 0)
    const srValues = all.map((row) => row.strike_rate ?? 0)
    const avgValues = all.map((row) => row.average ?? 0)
    const boundaryValues = all.map((row) => row.boundary_pct ?? 0)
    const consistencyValues = all.map((row) => consistency(row.season_stats) * 100)

    return [
      {
        axis: 'Runs',
        a: normalize(statsA.total_runs ?? 0, Math.min(...runsValues), Math.max(...runsValues)),
        b: normalize(statsB.total_runs ?? 0, Math.min(...runsValues), Math.max(...runsValues)),
      },
      {
        axis: 'Strike Rate',
        a: normalize(statsA.strike_rate ?? 0, Math.min(...srValues), Math.max(...srValues)),
        b: normalize(statsB.strike_rate ?? 0, Math.min(...srValues), Math.max(...srValues)),
      },
      {
        axis: 'Average',
        a: normalize(statsA.average ?? 0, Math.min(...avgValues), Math.max(...avgValues)),
        b: normalize(statsB.average ?? 0, Math.min(...avgValues), Math.max(...avgValues)),
      },
      {
        axis: 'Boundary %',
        a: normalize(
          statsA.boundary_pct ?? 0,
          Math.min(...boundaryValues),
          Math.max(...boundaryValues),
        ),
        b: normalize(
          statsB.boundary_pct ?? 0,
          Math.min(...boundaryValues),
          Math.max(...boundaryValues),
        ),
      },
      {
        axis: 'Consistency',
        a: normalize(consistency(statsA.season_stats) * 100, Math.min(...consistencyValues), Math.max(...consistencyValues)),
        b: normalize(consistency(statsB.season_stats) * 100, Math.min(...consistencyValues), Math.max(...consistencyValues)),
      },
    ]
  }, [stats, statsA, statsB])

  const phaseData = [
    { phase: 'Powerplay', a: statsA?.powerplay_sr ?? 0, b: statsB?.powerplay_sr ?? 0 },
    { phase: 'Middle', a: statsA?.middle_sr ?? 0, b: statsB?.middle_sr ?? 0 },
    { phase: 'Death', a: statsA?.death_sr ?? 0, b: statsB?.death_sr ?? 0 },
  ]

  const seasonData = useMemo(() => {
    const seasons = new Set([
      ...(statsA?.season_stats ?? []).map((row) => row.season),
      ...(statsB?.season_stats ?? []).map((row) => row.season),
    ])

    return [...seasons].sort().map((season) => {
      const aRow = (statsA?.season_stats ?? []).find((row) => row.season === season)
      const bRow = (statsB?.season_stats ?? []).find((row) => row.season === season)
      return {
        season,
        a: aRow?.runs ?? 0,
        b: bRow?.runs ?? 0,
      }
    })
  }, [statsA, statsB])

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
            label="Select Batter 1"
            value={queryA}
            onInputChange={setQueryA}
            onSelect={(value) => {
              setQueryA(value)
              setSelectedA(value)
            }}
            options={filteredA}
            placeholder="Search batter 1..."
          />

          <SearchableList
            label="Select Batter 2"
            value={queryB}
            onInputChange={setQueryB}
            onSelect={(value) => {
              setQueryB(value)
              setSelectedB(value)
            }}
            options={filteredB}
            placeholder="Search batter 2..."
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label={selectedA || 'Batter 1'} value={statsA?.total_runs ?? 0} sub={`SR ${statsA?.strike_rate ?? 0}`} />
        <StatCard label={selectedB || 'Batter 2'} value={statsB?.total_runs ?? 0} sub={`SR ${statsB?.strike_rate ?? 0}`} />
        <StatCard label="Batter 1 Avg" value={statsA?.average ?? 0} />
        <StatCard label="Batter 2 Avg" value={statsB?.average ?? 0} />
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
                <Radar
                  name={selectedA || 'Batter 1'}
                  dataKey="a"
                  stroke={COLORS[0]}
                  fill={COLORS[0]}
                  fillOpacity={0.22}
                />
                <Radar
                  name={selectedB || 'Batter 2'}
                  dataKey="b"
                  stroke={COLORS[1]}
                  fill={COLORS[1]}
                  fillOpacity={0.22}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Phase SR Comparison</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="phase" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Legend />
                <Bar dataKey="a" name={selectedA || 'Batter 1'} fill={COLORS[0]} radius={[8, 8, 0, 0]} />
                <Bar dataKey="b" name={selectedB || 'Batter 2'} fill={COLORS[1]} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Season Runs Trend</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seasonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="season" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="a" name={selectedA || 'Batter 1'} stroke={COLORS[0]} strokeWidth={2} dot />
              <Line type="monotone" dataKey="b" name={selectedB || 'Batter 2'} stroke={COLORS[1]} strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

    </section>
  )
}

export default BatterVsBatter

import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useData } from '../../context/DataContext'

function OverFlowModule() {
  const { loadJson } = useData()
  const [overflowJson, setOverflowJson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const json = await loadJson('overflow')
        if (!active) return
        setOverflowJson(json)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Failed to load over flow data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [loadJson])

  const runsPerOver = overflowJson?.avg_runs_per_over ?? []
  const wicketsPerOver = overflowJson?.wickets_per_over ?? []
  const ppBySeason = overflowJson?.powerplay_runs_by_season ?? []
  const deathBySeason = overflowJson?.death_economy_by_season ?? []

  const extrasByTeam = useMemo(() => {
    return [...(overflowJson?.extras_by_team ?? [])].slice(0, 15)
  }, [overflowJson])

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#16213e]" />
  }

  if (error) {
    return <div className="rounded-xl border border-white/10 bg-[#16213e] p-6 text-[#e94560]">{error}</div>
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">How does an IPL innings flow?</h2>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Avg Runs per Over</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={runsPerOver}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="over" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <ReferenceArea x1={0} x2={5} fill="#00b4d8" fillOpacity={0.09} />
              <ReferenceArea x1={16} x2={19} fill="#e94560" fillOpacity={0.09} />
              <Area type="monotone" dataKey="avg_runs" stroke="#00b4d8" fill="#00b4d8" fillOpacity={0.25} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Wickets Probability per Over</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={wicketsPerOver}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="over" stroke="#8892b0" />
              <YAxis stroke="#8892b0" />
              <Tooltip />
              <Bar dataKey="wicket_probability" fill="#e94560" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Powerplay Scoring by Season</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ppBySeason}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="season" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Line type="monotone" dataKey="avg_runs" stroke="#2ec4b6" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
          <h3 className="mb-3 text-lg font-semibold text-white">Death Over Economy by Season</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={deathBySeason}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="season" stroke="#8892b0" />
                <YAxis stroke="#8892b0" />
                <Tooltip />
                <Line type="monotone" dataKey="death_economy" stroke="#f4a261" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Extras Leakage by Team (Top 15)</h3>
        <div className="h-[560px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={extrasByTeam} layout="vertical" margin={{ left: 38 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" stroke="#8892b0" />
              <YAxis dataKey="team" type="category" width={180} stroke="#8892b0" interval={0} />
              <Tooltip />
              <Bar dataKey="total_extras" fill="#00b4d8" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}

export default OverFlowModule

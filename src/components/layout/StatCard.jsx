function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
      <p className="text-xs uppercase tracking-wide text-[#8892b0]">{label}</p>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      {sub ? <p className="mt-1 text-sm text-[#e94560]">{sub}</p> : null}
    </div>
  )
}

export default StatCard

const NAV_ITEMS = [
  { key: 'batters', label: 'Batters' },
  { key: 'bowlers', label: 'Bowlers' },
  { key: 'head-to-head', label: 'Head-to-Head' },
  { key: 'teams', label: 'Teams' },
  { key: 'over-flow', label: 'Over Flow' },
  { key: 'venues', label: 'Venues' },
  { key: 'legacy', label: 'Legacy' },
  { key: 'stories', label: 'Stories' },
]

function Navbar({ activePage, setActivePage }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#0f3460]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-8">
        <h1 className="text-xl font-bold text-white">🏏 CricMetrics</h1>

        <nav className="overflow-x-auto">
          <ul className="flex min-w-max items-center gap-4 text-sm text-[#eaeaea]">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.key

              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => setActivePage(item.key)}
                    className={`border-b-2 pb-1 transition-colors ${
                      isActive
                        ? 'border-[#e94560] text-white'
                        : 'border-transparent text-[#c7c7d9] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Navbar

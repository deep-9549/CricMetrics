import { useState } from 'react'
import BatterVsBowler from './BatterVsBowler'
import BatterVsBatter from './BatterVsBatter'
import BowlerVsBowler from './BowlerVsBowler'
import TeamVsTeam from './TeamVsTeam'

const MODES = [
  { key: 'batter-vs-bowler', label: 'Batter vs Bowler' },
  { key: 'batter-vs-batter', label: 'Batter vs Batter' },
  { key: 'bowler-vs-bowler', label: 'Bowler vs Bowler' },
  { key: 'team-vs-team', label: 'Team vs Team' },
]

function HeadToHead() {
  const [mode, setMode] = useState('batter-vs-bowler')

  const renderMode = () => {
    switch (mode) {
      case 'batter-vs-bowler':
        return <BatterVsBowler />
      case 'batter-vs-batter':
        return <BatterVsBatter />
      case 'bowler-vs-bowler':
        return <BowlerVsBowler />
      case 'team-vs-team':
        return <TeamVsTeam />
      default:
        return <BatterVsBowler />
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#16213e] p-4">
        <h2 className="text-2xl font-semibold text-white">Head-to-Head</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {MODES.map((item) => {
            const active = item.key === mode
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  active
                    ? 'border-[#e94560] bg-[#e94560]/15 text-white'
                    : 'border-white/20 text-[#8892b0]'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>
      {renderMode()}
    </section>
  )
}

export default HeadToHead

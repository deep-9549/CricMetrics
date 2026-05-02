import { useState } from 'react'
import Navbar from './components/layout/Navbar'
import BatterModule from './components/BatterModule/BatterModule'
import BowlerModule from './components/BowlerModule/BowlerModule'
import HeadToHead from './components/HeadToHead/HeadToHead'
import TeamModule from './components/TeamModule/TeamModule'
import OverFlowModule from './components/OverFlowModule/OverFlowModule'
import VenueModule from './components/VenueModule/VenueModule'
import LegacyModule from './components/LegacyModule/LegacyModule'
import StoryModule from './components/StoryModule/StoryModule'
import { DataProvider } from './context/DataContext'

function App() {
  const [activePage, setActivePage] = useState('batters')

  const renderActiveModule = () => {
    switch (activePage) {
      case 'batters':
        return <BatterModule />
      case 'bowlers':
        return <BowlerModule />
      case 'head-to-head':
        return <HeadToHead />
      case 'teams':
        return <TeamModule />
      case 'over-flow':
        return <OverFlowModule />
      case 'venues':
        return <VenueModule />
      case 'legacy':
        return <LegacyModule />
      case 'stories':
        return <StoryModule />
      default:
        return <BatterModule />
    }
  }

  return (
    <DataProvider>
      <div className="min-h-screen bg-[#1a1a2e] text-[#eaeaea]">
        <Navbar activePage={activePage} setActivePage={setActivePage} />
        <main className="px-4 pb-8 pt-24 md:px-8">{renderActiveModule()}</main>
      </div>
    </DataProvider>
  )
}

export default App

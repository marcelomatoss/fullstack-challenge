import { MainLayout } from '@/components/layout/main-layout'
import { CrashGraph } from '@/components/game/crash-graph'
import { BettingControls } from '@/components/game/betting-controls'
import { RoundBets } from '@/components/game/round-bets'
import { RoundHistory } from '@/components/game/round-history'
import { Leaderboard } from '@/components/game/leaderboard'
import { AutoBetPanel } from '@/components/game/auto-bet-panel'
import { useGameSocket } from '@/hooks/use-game-socket'
import { useState } from 'react'
import { ChartLine, Users, Trophy, Bot } from 'lucide-react'

type SideTab = 'bets' | 'leaderboard' | 'autobet'

export function GamePage() {
  useGameSocket()
  const [sideTab, setSideTab] = useState<SideTab>('bets')

  return (
    <MainLayout>
      <div className="h-full flex flex-col overflow-hidden">
        {/* History bar */}
        <div
          className="shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
        >
          <RoundHistory />
        </div>

        {/* Main area */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          {/* Left column: Graph */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden p-3 pb-0 lg:pb-3">
            {/* Graph */}
            <div className="flex-1 min-h-[280px] lg:min-h-0">
              <CrashGraph />
            </div>

            {/* Betting controls - mobile: below graph */}
            <div className="lg:hidden mt-3">
              <MobileBettingCard />
            </div>
          </div>

          {/* Right sidebar */}
          <div
            className="w-full lg:w-[340px] xl:w-[360px] flex flex-col shrink-0 overflow-hidden"
            style={{ borderLeft: '1px solid rgba(255,255,255,0.04)' }}
          >
            {/* Desktop: betting controls at top */}
            <div
              className="hidden lg:block p-4 shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
            >
              <BettingControls />
            </div>

            {/* Tab selector */}
            <div
              className="flex px-4 pt-3 pb-0 gap-1 shrink-0"
            >
              <SideTabBtn
                active={sideTab === 'bets'}
                onClick={() => setSideTab('bets')}
                icon={<Users className="w-3.5 h-3.5" />}
                label="Apostas"
              />
              <SideTabBtn
                active={sideTab === 'leaderboard'}
                onClick={() => setSideTab('leaderboard')}
                icon={<Trophy className="w-3.5 h-3.5" />}
                label="Ranking"
              />
              <SideTabBtn
                active={sideTab === 'autobet'}
                onClick={() => setSideTab('autobet')}
                icon={<Bot className="w-3.5 h-3.5" />}
                label="Auto"
              />
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-4 pt-3">
              {sideTab === 'bets' && <RoundBets />}
              {sideTab === 'leaderboard' && <Leaderboard />}
              {sideTab === 'autobet' && <AutoBetPanel />}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}

function SideTabBtn({
  active,
  onClick,
  icon,
  label,
}: Readonly<{
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}>) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-2 rounded-t-xl text-xs font-semibold transition-all"
      style={active ? {
        background: 'rgba(255,255,255,0.05)',
        color: '#f0f0ff',
        borderBottom: '2px solid rgba(0,230,118,0.6)',
      } : {
        color: '#4a4a70',
      }}
    >
      {icon}
      {label}
    </button>
  )
}

function MobileBettingCard() {
  const [open, setOpen] = useState(false)
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(13,13,26,0.95)' }}
    >
      <button
        className="w-full flex items-center justify-between px-4 py-3"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-text">
          <ChartLine className="w-4 h-4 text-primary" />
          Fazer Aposta
        </div>
        <span className="text-text-dim text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="px-4 pb-4">
          <BettingControls />
        </div>
      )}
    </div>
  )
}

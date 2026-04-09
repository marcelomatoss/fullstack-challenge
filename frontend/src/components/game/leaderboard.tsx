import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'
import { Trophy, Crown } from 'lucide-react'
import { gameService } from '@/services/game.service'
import { motion } from 'framer-motion'

const PERIODS = [
  { value: 'day', label: '24h' },
  { value: 'week', label: '7d' },
  { value: 'all', label: 'All' },
] as const

interface LeaderEntry {
  playerName: string
  totalProfit: string
  totalBets: number
}

function RankDisplay({ rank }: { rank: number }) {
  if (rank === 1) return <Crown className="w-4 h-4 text-yellow-400" style={{ filter: 'drop-shadow(0 0 6px rgba(255,215,0,0.6))' }} />
  if (rank === 2) return <span className="text-xs font-black text-slate-400">#2</span>
  if (rank === 3) return <span className="text-xs font-black text-amber-600">#3</span>
  return <span className="text-xs font-semibold text-text-dim">#{rank}</span>
}

export function Leaderboard() {
  const [period, setPeriod] = useState<string>('week')

  const { data: leaders, isLoading } = useQuery({
    queryKey: ['leaderboard', period],
    queryFn: () => gameService.getLeaderboard(period, 10),
    refetchInterval: 30000,
  })

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-yellow-400" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-text-dim">
            Top Jogadores
          </span>
        </div>

        {/* Period selector */}
        <div
          className="flex rounded-xl overflow-hidden p-0.5 gap-0.5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className="px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all"
              style={period === p.value ? {
                background: 'rgba(255,255,255,0.1)',
                color: '#f0f0ff',
              } : {
                color: '#4a4a70',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-1">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)' }}>
              <Skeleton className="w-5 h-5 rounded-lg flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)' }} />
              <Skeleton className="flex-1 h-3 rounded" style={{ background: 'rgba(255,255,255,0.06)' }} />
              <Skeleton className="w-16 h-3 rounded" style={{ background: 'rgba(255,255,255,0.06)' }} />
            </div>
          ))
        ) : !leaders || (leaders as LeaderEntry[]).length === 0 ? (
          <p className="text-text-dim text-xs text-center py-6">Nenhum jogador ainda</p>
        ) : (
          (leaders as LeaderEntry[]).map((leader, index) => {
            const profit = Number(leader.totalProfit)
            const isPositive = profit >= 0
            const isTop3 = index < 3

            return (
              <motion.div
                key={leader.playerName}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                style={{
                  background: isTop3
                    ? 'rgba(255,255,255,0.04)'
                    : 'rgba(255,255,255,0.02)',
                  border: isTop3
                    ? '1px solid rgba(255,255,255,0.06)'
                    : '1px solid transparent',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-5 flex items-center justify-center flex-shrink-0">
                    <RankDisplay rank={index + 1} />
                  </div>
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold text-background flex-shrink-0"
                    style={{
                      background: index === 0
                        ? 'linear-gradient(135deg, #ffd700, #ffa000)'
                        : index === 1
                          ? 'linear-gradient(135deg, #c0c0c0, #808080)'
                          : index === 2
                            ? 'linear-gradient(135deg, #cd7f32, #8b4513)'
                            : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    {leader.playerName[0].toUpperCase()}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-text truncate max-w-[70px] block">
                      {leader.playerName}
                    </span>
                    <span className="text-[10px] text-text-dim">
                      {leader.totalBets} apostas
                    </span>
                  </div>
                </div>

                <div className={`text-xs font-mono font-bold ${isPositive ? 'text-primary' : 'text-danger'}`}>
                  {isPositive ? '+' : ''}{formatCurrency(profit)}
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}

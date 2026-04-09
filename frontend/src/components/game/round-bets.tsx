import { useGameState } from '@/hooks/use-game-state'
import { useAuth } from 'react-oidc-context'
import { formatCurrency, formatMultiplier } from '@/lib/utils'
import { BetStatus } from '@/stores/game.store'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, TrendingUp } from 'lucide-react'

export function RoundBets() {
  const { currentRound } = useGameState()
  const auth = useAuth()
  const bets = currentRound?.bets ?? []
  const myId = auth.user?.profile.sub

  const sortedBets = [...bets].sort((a, b) => {
    if (a.status === BetStatus.CASHED_OUT && b.status !== BetStatus.CASHED_OUT) return -1
    if (b.status === BetStatus.CASHED_OUT && a.status !== BetStatus.CASHED_OUT) return 1
    return Number(b.amountCents) - Number(a.amountCents)
  })

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-text-dim" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-text-dim">
            Apostadores
          </span>
        </div>
        <div
          className="px-2 py-0.5 rounded-lg text-xs font-mono font-bold text-text-muted"
          style={{ background: 'rgba(255,255,255,0.05)' }}
        >
          {bets.length}
        </div>
      </div>

      {/* List */}
      <div className="space-y-1 max-h-[280px] overflow-y-auto scrollbar-hide pr-0.5">
        <AnimatePresence mode="popLayout">
          {sortedBets.length === 0 ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-text-dim text-xs text-center py-6"
            >
              Nenhuma aposta ainda
            </motion.p>
          ) : (
            sortedBets.map((bet) => {
              const isMe = bet.playerId === myId
              const isCashedOut = bet.status === BetStatus.CASHED_OUT
              const isLost = bet.status === BetStatus.LOST

              return (
                <motion.div
                  key={bet.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm"
                  style={{
                    background: isCashedOut
                      ? 'rgba(0,230,118,0.07)'
                      : isLost
                        ? 'rgba(255,23,68,0.06)'
                        : isMe
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(255,255,255,0.025)',
                    border: isCashedOut
                      ? '1px solid rgba(0,230,118,0.18)'
                      : isLost
                        ? '1px solid rgba(255,23,68,0.15)'
                        : isMe
                          ? '1px solid rgba(255,255,255,0.1)'
                          : '1px solid transparent',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Avatar */}
                    <div
                      className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-background"
                      style={{
                        background: isCashedOut
                          ? 'linear-gradient(135deg, #00e676, #00bcd4)'
                          : isLost
                            ? 'rgba(255,23,68,0.4)'
                            : 'linear-gradient(135deg, rgba(255,255,255,0.3), rgba(255,255,255,0.1))',
                      }}
                    >
                      {bet.playerName[0].toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-text truncate max-w-[80px]">
                          {bet.playerName}
                        </span>
                        {isMe && (
                          <span className="text-[9px] font-bold text-primary/80 bg-primary/10 px-1 rounded">
                            EU
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-text-dim font-mono">
                        {formatCurrency(Number(bet.amountCents))}
                      </span>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    {isCashedOut && bet.cashoutMultiplier && (
                      <div className="flex flex-col items-end gap-0.5">
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3 text-primary" />
                          <span className="text-xs font-bold font-mono text-primary">
                            {formatMultiplier(bet.cashoutMultiplier)}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-primary/70">
                          +{formatCurrency(Number(bet.payoutCents ?? 0) - Number(bet.amountCents))}
                        </span>
                      </div>
                    )}
                    {isLost && (
                      <span className="text-[10px] font-mono text-danger/70">
                        -{formatCurrency(Number(bet.amountCents))}
                      </span>
                    )}
                    {(bet.status === BetStatus.PLACED || bet.status === BetStatus.PENDING) && (
                      <div
                        className="w-1.5 h-1.5 rounded-full bg-warning"
                        style={{ boxShadow: '0 0 6px rgba(255,145,0,0.6)' }}
                      />
                    )}
                  </div>
                </motion.div>
              )
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

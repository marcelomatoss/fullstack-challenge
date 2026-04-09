import { useGameState } from '@/hooks/use-game-state'
import { formatMultiplier } from '@/lib/utils'
import { motion } from 'framer-motion'
import { Clock } from 'lucide-react'

function getCrashStyle(crashPoint: number) {
  if (crashPoint < 1.5) return {
    bg: 'rgba(255,23,68,0.12)',
    border: 'rgba(255,23,68,0.25)',
    text: '#ff4569',
  }
  if (crashPoint < 3) return {
    bg: 'rgba(255,145,0,0.10)',
    border: 'rgba(255,145,0,0.25)',
    text: '#ff9100',
  }
  if (crashPoint < 10) return {
    bg: 'rgba(0,230,118,0.10)',
    border: 'rgba(0,230,118,0.25)',
    text: '#00e676',
  }
  return {
    bg: 'rgba(124,77,255,0.15)',
    border: 'rgba(124,77,255,0.35)',
    text: '#b47aff',
  }
}

export function RoundHistory() {
  const { roundHistory } = useGameState()

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 overflow-x-auto scrollbar-hide">
      <div className="flex items-center gap-1.5 shrink-0 text-text-dim">
        <Clock className="w-3 h-3" />
        <span className="text-[10px] font-semibold uppercase tracking-widest">Histórico</span>
      </div>

      <div className="w-px h-4 bg-white/10 shrink-0 mx-1" />

      {roundHistory.length === 0 ? (
        <span className="text-text-dim text-xs">Aguardando...</span>
      ) : (
        <div className="flex items-center gap-1.5">
          {roundHistory.slice(0, 20).map((entry, i) => {
            const style = getCrashStyle(entry.crashPoint)
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, scale: 0.7, x: -8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ delay: i * 0.02, type: 'spring', stiffness: 300 }}
                className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-mono font-bold cursor-default select-none"
                style={{
                  background: style.bg,
                  border: `1px solid ${style.border}`,
                  color: style.text,
                }}
                title={`Hash: ${entry.hash}`}
              >
                {formatMultiplier(entry.crashPoint)}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}

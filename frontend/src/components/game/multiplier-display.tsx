import { useGameState } from '@/hooks/use-game-state'
import { formatMultiplier, getMultiplierColor } from '@/lib/utils'
import { motion } from 'framer-motion'

export function MultiplierDisplay() {
  const { multiplier, status } = useGameState()
  const color = getMultiplierColor(multiplier)
  const isCrashed = status === 'CRASHED'
  const isRunning = status === 'RUNNING'

  return (
    <motion.div
      className="flex flex-col items-center gap-1"
      animate={isCrashed ? { x: [0, -5, 5, -3, 3, 0] } : {}}
      transition={{ duration: 0.4 }}
    >
      <motion.span
        className={`font-mono font-bold text-4xl md:text-6xl tracking-tight ${color}`}
        style={{
          textShadow: isCrashed
            ? '0 0 30px rgba(255,51,85,0.6)'
            : isRunning
            ? '0 0 30px rgba(0,255,136,0.4)'
            : 'none',
        }}
        animate={isRunning ? { scale: [1, 1.02, 1] } : {}}
        transition={{ duration: 0.5, repeat: Infinity }}
      >
        {formatMultiplier(multiplier)}
      </motion.span>
      {isCrashed && (
        <motion.span
          className="text-danger font-bold text-sm uppercase tracking-widest"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Crashed!
        </motion.span>
      )}
    </motion.div>
  )
}

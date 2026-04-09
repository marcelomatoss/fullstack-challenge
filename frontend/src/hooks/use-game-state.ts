import { useGameStore } from '@/stores/game.store'
import { RoundStatus } from '@/stores/game.store'

export function useGameState() {
  const {
    currentRound,
    multiplier,
    roundHistory,
    isConnected,
    bettingTimeLeft,
  } = useGameStore()

  const status = currentRound?.status ?? RoundStatus.WAITING
  const isBetting = status === RoundStatus.BETTING
  const isRunning = status === RoundStatus.RUNNING
  const isCrashed = status === RoundStatus.CRASHED
  const isWaiting = status === RoundStatus.WAITING

  return {
    currentRound,
    multiplier,
    roundHistory,
    isConnected,
    bettingTimeLeft,
    status,
    isBetting,
    isRunning,
    isCrashed,
    isWaiting,
  }
}

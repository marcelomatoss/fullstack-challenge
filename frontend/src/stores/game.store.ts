import { create } from 'zustand'

export const RoundStatus = {
  WAITING: 'WAITING',
  BETTING: 'BETTING',
  RUNNING: 'RUNNING',
  CRASHED: 'CRASHED',
} as const
export type RoundStatusType = typeof RoundStatus[keyof typeof RoundStatus]

export const BetStatus = {
  PENDING: 'PENDING',
  PLACED: 'PLACED',
  CASHED_OUT: 'CASHED_OUT',
  LOST: 'LOST',
} as const
export type BetStatusType = typeof BetStatus[keyof typeof BetStatus]

export interface BetInfo {
  id: string
  playerId: string
  playerName: string
  amountCents: number
  status: BetStatusType
  cashoutMultiplier: number | null
  payoutCents: number | null
}

export interface RoundInfo {
  id: string
  status: RoundStatusType
  hash: string
  crashPoint: number | null
  bets: BetInfo[]
}

interface HistoryEntry {
  id: string
  crashPoint: number
  hash: string
}

interface GameState {
  currentRound: RoundInfo | null
  multiplier: number
  roundHistory: HistoryEntry[]
  isConnected: boolean
  bettingTimeLeft: number

  setCurrentRound: (round: RoundInfo) => void
  setMultiplier: (m: number) => void
  addToHistory: (entry: HistoryEntry) => void
  setConnected: (connected: boolean) => void
  setBettingTimeLeft: (time: number) => void
  updateBet: (bet: BetInfo) => void
  addBet: (bet: BetInfo) => void
  reset: () => void
}

export const useGameStore = create<GameState>((set) => ({
  currentRound: null,
  multiplier: 1.0,
  roundHistory: [],
  isConnected: false,
  bettingTimeLeft: 0,

  setCurrentRound: (round) => set({ currentRound: round, multiplier: 1.0 }),
  setMultiplier: (multiplier) => set({ multiplier }),
  addToHistory: (entry) =>
    set((s) => ({
      roundHistory: [entry, ...s.roundHistory].slice(0, 30),
    })),
  setConnected: (isConnected) => set({ isConnected }),
  setBettingTimeLeft: (bettingTimeLeft) => set({ bettingTimeLeft }),
  updateBet: (bet) =>
    set((s) => ({
      currentRound: s.currentRound
        ? {
            ...s.currentRound,
            bets: s.currentRound.bets.map((b) => (b.id === bet.id ? bet : b)),
          }
        : null,
    })),
  addBet: (bet) =>
    set((s) => ({
      currentRound: s.currentRound
        ? {
            ...s.currentRound,
            bets: [...s.currentRound.bets, bet],
          }
        : null,
    })),
  reset: () => set({ currentRound: null, multiplier: 1.0 }),
}))

import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { useGameStore } from '@/stores/game.store'
import type { RoundInfo, BetInfo } from '@/stores/game.store'
import { useSound } from '@/hooks/use-sound'

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:4001'

export function useGameSocket() {
  const socketRef = useRef<Socket | null>(null)
  const { play } = useSound()
  const {
    setConnected,
    setCurrentRound,
    setBettingTimeLeft,
    setMultiplier,
    addToHistory,
    addBet,
    updateBet,
  } = useGameStore()

  useEffect(() => {
    const socket = io(`${SOCKET_URL}/game`, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    })
    socketRef.current = socket

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))

    socket.on('round:start', (data: { id: string; hash: string }) => {
      setCurrentRound({
        id: data.id,
        status: 'BETTING',
        hash: data.hash,
        crashPoint: null,
        bets: [],
      })
      play('tick')
    })

    socket.on('round:betting-countdown', (data: { timeLeft: number }) => {
      setBettingTimeLeft(data.timeLeft)
    })

    socket.on('round:betting-closed', () => {
      const state = useGameStore.getState()
      if (state.currentRound) {
        setCurrentRound({
          ...state.currentRound,
          status: 'RUNNING',
        })
      }
    })

    socket.on('round:tick', (data: { multiplier: number }) => {
      setMultiplier(data.multiplier)
    })

    socket.on('round:crash', (data: { roundId: string; crashPoint: number; hash: string }) => {
      setMultiplier(data.crashPoint)
      addToHistory({ id: data.roundId, crashPoint: data.crashPoint, hash: data.hash })
      const state = useGameStore.getState()
      if (state.currentRound) {
        setCurrentRound({
          ...state.currentRound,
          status: 'CRASHED',
          crashPoint: data.crashPoint,
        })
      }
      play('crash')
    })

    socket.on('bet:placed', (data: BetInfo) => {
      addBet(data)
      play('bet')
    })

    socket.on('bet:cashout', (data: BetInfo) => {
      updateBet(data)
      play('cashout')
    })

    socket.on('round:current', (data: RoundInfo) => {
      setCurrentRound(data)
    })

    return () => {
      socket.disconnect()
    }
  }, [setConnected, setCurrentRound, setBettingTimeLeft, setMultiplier, addToHistory, addBet, updateBet, play])

  return socketRef
}

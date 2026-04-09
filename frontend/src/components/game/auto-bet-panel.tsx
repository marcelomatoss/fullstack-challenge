import { useState, useEffect, useRef, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useGameState } from '@/hooks/use-game-state'
import { usePlaceBet } from '@/hooks/use-bets'
import { useWallet } from '@/hooks/use-wallet'
import { formatCurrency } from '@/lib/utils'
import { Bot, Play, Square, TrendingDown, TrendingUp } from 'lucide-react'

const Strategy = {
  FIXED: 'FIXED',
  MARTINGALE: 'MARTINGALE',
} as const
type StrategyType = (typeof Strategy)[keyof typeof Strategy]

export function AutoBetPanel() {
  const { isBetting, currentRound } = useGameState()
  const placeBet = usePlaceBet()
  const wallet = useWallet()

  const [isActive, setIsActive] = useState(false)
  const [strategy, setStrategy] = useState<StrategyType>(Strategy.FIXED)
  const [baseAmount, setBaseAmount] = useState('10.00')
  const [cashoutAt, setCashoutAt] = useState('2.00')
  const [stopLoss, setStopLoss] = useState('')
  const [stopWin, setStopWin] = useState('')
  const [maxRounds, setMaxRounds] = useState('')

  // Tracking state
  const [roundsPlayed, setRoundsPlayed] = useState(0)
  const [totalProfit, setTotalProfit] = useState(0)
  const [currentBetAmount, setCurrentBetAmount] = useState(0)
  const [consecutiveLosses, setConsecutiveLosses] = useState(0)

  const lastRoundIdRef = useRef<string | null>(null)
  const isActiveRef = useRef(false)

  // Keep ref in sync
  useEffect(() => {
    isActiveRef.current = isActive
  }, [isActive])

  // Auto-place bet when betting phase starts
  useEffect(() => {
    if (!isActiveRef.current || !isBetting || !currentRound) return
    if (lastRoundIdRef.current === currentRound.id) return // ja apostou nessa rodada

    // Calcular valor da aposta
    let betAmountDollars = parseFloat(baseAmount) || 10
    if (strategy === Strategy.MARTINGALE && consecutiveLosses > 0) {
      betAmountDollars = betAmountDollars * Math.pow(2, consecutiveLosses)
    }

    // Stop loss check
    const stopLossVal = parseFloat(stopLoss)
    if (stopLossVal && totalProfit <= -stopLossVal) {
      setIsActive(false)
      return
    }

    // Stop win check
    const stopWinVal = parseFloat(stopWin)
    if (stopWinVal && totalProfit >= stopWinVal) {
      setIsActive(false)
      return
    }

    // Max rounds check
    const maxRoundsVal = parseInt(maxRounds)
    if (maxRoundsVal > 0 && roundsPlayed >= maxRoundsVal) {
      setIsActive(false)
      return
    }

    // Check balance
    const balanceCents = wallet.data?.balanceCents ? Number(wallet.data.balanceCents) : 0
    const betCents = Math.round(betAmountDollars * 100)
    if (betCents > balanceCents) {
      setIsActive(false)
      return
    }

    // Place the bet
    const autoCashoutVal = parseFloat(cashoutAt)
    lastRoundIdRef.current = currentRound.id
    setCurrentBetAmount(betAmountDollars)

    placeBet.mutate(
      { amount: betAmountDollars, autoCashout: autoCashoutVal > 1 ? autoCashoutVal : undefined },
      {
        onSuccess: () => {
          setRoundsPlayed((p) => p + 1)
        },
        onError: () => {
          // Aposta falhou - parar autobet
          setIsActive(false)
        },
      },
    )
  }, [isBetting, currentRound?.id])

  // Track results when round ends
  useEffect(() => {
    if (!currentRound || currentRound.status !== 'CRASHED' || !isActiveRef.current) return

    const myBet = currentRound.bets.find(
      (b) => b.status === 'CASHED_OUT' || b.status === 'LOST',
    )
    if (!myBet) return

    const betAmountR = currentBetAmount
    if (myBet.status === 'CASHED_OUT') {
      const payout = Number(myBet.payoutCents || 0) / 100
      setTotalProfit((p) => p + (payout - betAmountR))
      setConsecutiveLosses(0)
    } else {
      setTotalProfit((p) => p - betAmountR)
      setConsecutiveLosses((c) => c + 1)
    }
  }, [currentRound?.status])

  const handleToggle = useCallback(() => {
    if (isActive) {
      setIsActive(false)
    } else {
      // Reset tracking
      setRoundsPlayed(0)
      setTotalProfit(0)
      setConsecutiveLosses(0)
      lastRoundIdRef.current = null
      setIsActive(true)
    }
  }, [isActive])

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-3.5 h-3.5 text-text-dim" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-text-dim">
            Auto Bet
          </span>
        </div>
        <Button
          variant={isActive ? 'danger' : 'default'}
          size="xs"
          onClick={handleToggle}
          className="gap-1"
        >
          {isActive ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {isActive ? 'Parar' : 'Iniciar'}
        </Button>
      </div>

      {/* Strategy */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          className="py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={
            strategy === Strategy.FIXED
              ? { background: 'rgba(0,230,118,0.12)', border: '1px solid rgba(0,230,118,0.25)', color: '#00e676' }
              : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: '#7070a0' }
          }
          onClick={() => setStrategy(Strategy.FIXED)}
          disabled={isActive}
        >
          Fixo
        </button>
        <button
          className="py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={
            strategy === Strategy.MARTINGALE
              ? { background: 'rgba(255,145,0,0.12)', border: '1px solid rgba(255,145,0,0.25)', color: '#ff9100' }
              : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: '#7070a0' }
          }
          onClick={() => setStrategy(Strategy.MARTINGALE)}
          disabled={isActive}
        >
          Martingale
        </button>
      </div>

      {/* Config fields */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="text-[9px] font-semibold uppercase tracking-widest text-text-dim">Valor (R$)</label>
          <Input type="number" value={baseAmount} onChange={(e) => setBaseAmount(e.target.value)} min={1} step={0.5} disabled={isActive} className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-semibold uppercase tracking-widest text-text-dim">Cashout em</label>
          <Input type="number" value={cashoutAt} onChange={(e) => setCashoutAt(e.target.value)} min={1.01} step={0.1} disabled={isActive} className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-semibold uppercase tracking-widest text-text-dim">
            <TrendingDown className="w-3 h-3 inline mr-0.5 text-danger" />Stop Loss
          </label>
          <Input type="number" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} placeholder="R$" min={0} disabled={isActive} className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-semibold uppercase tracking-widest text-text-dim">
            <TrendingUp className="w-3 h-3 inline mr-0.5 text-primary" />Stop Win
          </label>
          <Input type="number" value={stopWin} onChange={(e) => setStopWin(e.target.value)} placeholder="R$" min={0} disabled={isActive} className="h-9 text-xs" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[9px] font-semibold uppercase tracking-widest text-text-dim">Rodadas (0 = infinito)</label>
        <Input type="number" value={maxRounds} onChange={(e) => setMaxRounds(e.target.value)} placeholder="0" min={0} disabled={isActive} className="h-9 text-xs" />
      </div>

      {/* Status when active */}
      {isActive && (
        <div
          className="rounded-xl p-3 space-y-1.5"
          style={{ background: 'rgba(0,230,118,0.06)', border: '1px solid rgba(0,230,118,0.12)' }}
        >
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-semibold text-primary">Auto bet ativo</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-xs font-mono font-bold text-text">{roundsPlayed}</div>
              <div className="text-[9px] text-text-dim">Rodadas</div>
            </div>
            <div>
              <div className={`text-xs font-mono font-bold ${totalProfit >= 0 ? 'text-primary' : 'text-danger'}`}>
                {totalProfit >= 0 ? '+' : ''}{formatCurrency(Math.round(totalProfit * 100))}
              </div>
              <div className="text-[9px] text-text-dim">Lucro</div>
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-warning">{consecutiveLosses}</div>
              <div className="text-[9px] text-text-dim">Perdas seg.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useGameState } from '@/hooks/use-game-state'
import { usePlaceBet, useCashout } from '@/hooks/use-bets'
import { useWallet } from '@/hooks/use-wallet'
import { useAuth } from 'react-oidc-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, TrendingUp, Minus, Plus } from 'lucide-react'

const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000]
const BET_MIN = 100
const BET_MAX = 100000

export function BettingControls() {
  const { isBetting, isRunning, multiplier, currentRound } = useGameState()
  const placeBet = usePlaceBet()
  const cashout = useCashout()
  const wallet = useWallet()
  const auth = useAuth()

  const [betAmount, setBetAmount] = useState(1000)
  const [autoCashout, setAutoCashout] = useState('')
  const [hasBetThisRound, setHasBetThisRound] = useState(false)

  const myBet = currentRound?.bets.find(
    (b) => b.playerId === auth.user?.profile.sub && b.status === 'PLACED'
  )
  const hasActiveBet = !!myBet || hasBetThisRound

  // Reset ao trocar de rodada
  useEffect(() => {
    setHasBetThisRound(false)
  }, [currentRound?.id])

  const handlePlaceBet = () => {
    const autoCashoutValue = autoCashout ? parseFloat(autoCashout) : undefined
    placeBet.mutate(
      { amount: betAmount / 100, autoCashout: autoCashoutValue },
      { onSuccess: () => setHasBetThisRound(true) }
    )
  }

  const handleCashout = () => cashout.mutate()

  const adjustAmount = (delta: number) => {
    setBetAmount(prev => Math.max(BET_MIN, Math.min(BET_MAX, prev + delta)))
  }

  const potentialPayout = myBet
    ? Math.round(Number(myBet.amountCents) * multiplier)
    : Math.round(betAmount * multiplier)

  const balanceCents = wallet.data?.balanceCents ? Number(wallet.data.balanceCents) : 0
  const canBet = isBetting && !hasActiveBet && !placeBet.isPending

  return (
    <div className="space-y-3">
      {/* Saldo */}
      <div
        className="flex items-center justify-between px-4 py-3 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <span className="text-xs text-text-dim uppercase tracking-widest font-semibold">Saldo</span>
        <span className="font-mono font-bold text-base text-text">
          {wallet.isLoading ? '...' : formatCurrency(balanceCents)}
        </span>
      </div>

      {/* Valor da aposta */}
      <div className="space-y-1.5">
        <label className="text-[10px] font-semibold uppercase tracking-widest text-text-dim px-0.5">
          Valor da Aposta
        </label>
        <div className="flex items-center gap-2">
          <button
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center text-text-muted hover:bg-white/10 hover:text-text transition-all disabled:opacity-30"
            onClick={() => adjustAmount(-100)}
            disabled={!canBet}
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim text-sm font-mono select-none">
              R$
            </span>
            <Input
              type="number"
              value={(betAmount / 100).toFixed(2)}
              onChange={(e) => {
                const cents = Math.round(parseFloat(e.target.value || '0') * 100)
                setBetAmount(Math.max(BET_MIN, Math.min(BET_MAX, cents)))
              }}
              className="pl-10 text-center text-base font-bold"
              min={1}
              max={1000}
              step={0.5}
              disabled={!canBet}
            />
          </div>

          <button
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center text-text-muted hover:bg-white/10 hover:text-text transition-all disabled:opacity-30"
            onClick={() => adjustAmount(100)}
            disabled={!canBet}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick amounts */}
      <div className="grid grid-cols-5 gap-1.5">
        {QUICK_AMOUNTS.map((amount) => (
          <button
            key={amount}
            className="py-1.5 rounded-lg text-xs font-semibold font-mono text-text-muted hover:text-text transition-all disabled:opacity-30"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
            onClick={() => setBetAmount(amount)}
            disabled={!canBet}
          >
            {formatCurrency(amount)}
          </button>
        ))}
      </div>

      {/* Half / Double */}
      <div className="grid grid-cols-2 gap-2">
        <button
          className="py-2 rounded-xl text-xs font-bold text-text-muted hover:text-text transition-all disabled:opacity-30"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
          onClick={() => setBetAmount(Math.max(BET_MIN, Math.floor(betAmount / 2)))}
          disabled={!canBet}
        >
          ½ Dividir
        </button>
        <button
          className="py-2 rounded-xl text-xs font-bold text-text-muted hover:text-text transition-all disabled:opacity-30"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
          onClick={() => setBetAmount(Math.min(BET_MAX, betAmount * 2))}
          disabled={!canBet}
        >
          2× Dobrar
        </button>
      </div>

      {/* Auto cashout */}
      <div className="space-y-1.5">
        <label className="text-[10px] font-semibold uppercase tracking-widest text-text-dim px-0.5">
          Auto Cashout (opcional)
        </label>
        <div className="relative">
          <Input
            type="number"
            placeholder="Ex: 2.00x"
            value={autoCashout}
            onChange={(e) => setAutoCashout(e.target.value)}
            min={1.01}
            step={0.1}
            disabled={!canBet}
            className="pr-10"
          />
          {autoCashout && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-dim text-sm font-mono">x</span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-white/5" />

      {/* Main action button */}
      <AnimatePresence mode="wait">
        {isRunning && hasActiveBet ? (
          <motion.div
            key="cashout"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="animate-cashout-pulse"
          >
            <Button
              variant="warning"
              size="xl"
              className="w-full font-black text-base rounded-2xl"
              onClick={handleCashout}
              disabled={cashout.isPending}
            >
              <TrendingUp className="w-5 h-5" />
              <span>CASH OUT</span>
              <span
                className="ml-1 px-2 py-0.5 rounded-lg text-sm font-black"
                style={{ background: 'rgba(0,0,0,0.25)' }}
              >
                {formatCurrency(potentialPayout)}
              </span>
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="bet"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
          >
            <Button
              variant={hasActiveBet ? 'subtle' : 'default'}
              size="xl"
              className="w-full font-black text-base rounded-2xl"
              onClick={handlePlaceBet}
              disabled={!canBet}
            >
              {hasActiveBet ? (
                <>
                  <div
                    className="w-2 h-2 rounded-full bg-primary"
                    style={{ boxShadow: '0 0 6px rgba(0,230,118,0.8)' }}
                  />
                  Aposta Confirmada
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  {!isBetting ? 'Aguardando...' : `APOSTAR ${formatCurrency(betAmount)}`}
                </>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Potential win info */}
      {isBetting && !hasActiveBet && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-xs text-text-dim"
        >
          Ganho potencial com auto cashout:{' '}
          {autoCashout ? (
            <span className="text-primary font-mono font-semibold">
              {formatCurrency(Math.round(betAmount * parseFloat(autoCashout)))}
            </span>
          ) : (
            <span className="text-text-muted">defina auto cashout</span>
          )}
        </motion.div>
      )}
    </div>
  )
}

import { useRef, useEffect, useCallback } from 'react'
import { useGameState } from '@/hooks/use-game-state'
import { formatMultiplier } from '@/lib/utils'
import { motion } from 'framer-motion'

interface GraphPoint {
  time: number
  multiplier: number
}

export function CrashGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const pointsRef = useRef<GraphPoint[]>([])
  const startTimeRef = useRef<number>(0)
  const animFrameRef = useRef<number>(0)
  const shakeRef = useRef(0)

  const { status, multiplier, bettingTimeLeft, currentRound } = useGameState()

  useEffect(() => {
    if (status === 'RUNNING') {
      pointsRef.current = []
      startTimeRef.current = performance.now()
    }
  }, [status])

  useEffect(() => {
    if (status === 'RUNNING' && multiplier > 1) {
      const elapsed = performance.now() - startTimeRef.current
      pointsRef.current.push({ time: elapsed, multiplier })
    }
  }, [status, multiplier])

  useEffect(() => {
    if (status === 'CRASHED') {
      shakeRef.current = 12
      const interval = setInterval(() => {
        shakeRef.current *= 0.8
        if (shakeRef.current < 0.3) {
          shakeRef.current = 0
          clearInterval(interval)
        }
      }, 25)
      return () => clearInterval(interval)
    } else {
      shakeRef.current = 0
    }
  }, [status])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const dpr = window.devicePixelRatio || 1
    const rect = container.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    canvas.style.width = `${rect.width}px`
    canvas.style.height = `${rect.height}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height

    const shakeX = shakeRef.current ? (Math.random() - 0.5) * shakeRef.current * 2 : 0
    const shakeY = shakeRef.current ? (Math.random() - 0.5) * shakeRef.current * 2 : 0

    ctx.save()
    ctx.translate(shakeX, shakeY)

    // Background
    ctx.fillStyle = '#060610'
    ctx.fillRect(-20, -20, w + 40, h + 40)

    // Subtle grid
    const gridColor = 'rgba(255, 255, 255, 0.025)'
    ctx.strokeStyle = gridColor
    ctx.lineWidth = 1
    const gridSpacing = 50
    for (let x = 0; x < w; x += gridSpacing) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += gridSpacing) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    const pad = { top: 60, right: 40, bottom: 50, left: 50 }
    const gw = w - pad.left - pad.right
    const gh = h - pad.top - pad.bottom

    // ── RUNNING / CRASHED ──────────────────────────────────────────────────
    if (status === 'RUNNING' || status === 'CRASHED') {
      const points = pointsRef.current
      const crashed = status === 'CRASHED'

      if (points.length > 1) {
        const maxTime = points[points.length - 1].time || 1
        const maxMult = Math.max(multiplier + 0.5, 2.5)

        const toX = (t: number) => pad.left + (t / maxTime) * gw
        const toY = (m: number) => pad.top + gh - ((m - 1) / (maxMult - 1)) * gh

        // Curve color
        const lineColor = crashed ? '#ff1744' : '#00e676'
        const glowColor = crashed ? 'rgba(255,23,68,' : 'rgba(0,230,118,'

        // Area fill under curve
        ctx.beginPath()
        for (let i = 0; i < points.length; i++) {
          const px = toX(points[i].time)
          const py = toY(points[i].multiplier)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.lineTo(toX(points[points.length - 1].time), pad.top + gh)
        ctx.lineTo(pad.left, pad.top + gh)
        ctx.closePath()

        const fillGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + gh)
        fillGrad.addColorStop(0, `${glowColor}0.18)`)
        fillGrad.addColorStop(0.6, `${glowColor}0.06)`)
        fillGrad.addColorStop(1, `${glowColor}0)`)
        ctx.fillStyle = fillGrad
        ctx.fill()

        // Main curve line
        ctx.beginPath()
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'

        if (!crashed) {
          const lineGrad = ctx.createLinearGradient(pad.left, pad.top + gh, toX(points[points.length - 1].time), toY(points[points.length - 1].multiplier))
          lineGrad.addColorStop(0, '#00e676')
          lineGrad.addColorStop(0.7, '#00e5ff')
          lineGrad.addColorStop(1, '#7c4dff')
          ctx.strokeStyle = lineGrad
        } else {
          ctx.strokeStyle = '#ff1744'
        }

        // Glow pass
        ctx.shadowColor = lineColor
        ctx.shadowBlur = crashed ? 12 : 16
        for (let i = 0; i < points.length; i++) {
          const px = toX(points[i].time)
          const py = toY(points[i].multiplier)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
        ctx.shadowBlur = 0

        // Dot at tip (running only)
        if (!crashed && points.length > 0) {
          const last = points[points.length - 1]
          const dx = toX(last.time)
          const dy = toY(last.multiplier)

          // Outer halo
          ctx.beginPath()
          ctx.arc(dx, dy, 14, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(0,230,118,0.1)'
          ctx.fill()

          // Mid glow
          ctx.beginPath()
          ctx.arc(dx, dy, 7, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(0,230,118,0.3)'
          ctx.fill()

          // Core
          ctx.beginPath()
          ctx.arc(dx, dy, 4, 0, Math.PI * 2)
          ctx.fillStyle = '#00e676'
          ctx.shadowColor = '#00e676'
          ctx.shadowBlur = 20
          ctx.fill()
          ctx.shadowBlur = 0
        }

        // Axis labels
        ctx.fillStyle = 'rgba(255,255,255,0.2)'
        ctx.font = '11px "JetBrains Mono", monospace'
        ctx.textAlign = 'right'
        ctx.fillText('1.00x', pad.left - 6, pad.top + gh + 4)
        ctx.textAlign = 'right'
        ctx.fillText(formatMultiplier(maxMult), pad.left - 6, pad.top + 4)
      }

      // Central multiplier text
      const mult = formatMultiplier(multiplier)
      const isLow = multiplier < 2
      const multColor = crashed ? '#ff1744' : isLow ? '#ff9100' : '#00e676'

      const fontSize = Math.min(w * 0.13, 80)
      ctx.font = `900 ${fontSize}px "JetBrains Mono", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = multColor
      ctx.shadowBlur = 40
      ctx.fillStyle = multColor
      ctx.fillText(mult, w / 2, h / 2 - (crashed ? 20 : 16))
      ctx.shadowBlur = 0

      if (crashed) {
        // Red overlay flash
        ctx.fillStyle = 'rgba(255,23,68,0.06)'
        ctx.fillRect(0, 0, w, h)

        // CRASHED label
        ctx.font = `700 ${Math.min(w * 0.055, 28)}px "Inter", sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = 'rgba(255,23,68,0.7)'
        ctx.shadowColor = '#ff1744'
        ctx.shadowBlur = 15
        ctx.fillText('CRASHED!', w / 2, h / 2 + fontSize * 0.7)
        ctx.shadowBlur = 0
      }
    }

    // ── BETTING ────────────────────────────────────────────────────────────
    else if (status === 'BETTING') {
      const timeLeft = bettingTimeLeft / 1000
      const progress = timeLeft / 10

      // Background bar
      const barW = Math.min(w * 0.7, 360)
      const barH = 6
      const bx = (w - barW) / 2
      const by = h / 2 + 52

      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      ctx.beginPath()
      ctx.roundRect(bx, by, barW, barH, 3)
      ctx.fill()

      // Progress fill
      const progGrad = ctx.createLinearGradient(bx, 0, bx + barW, 0)
      progGrad.addColorStop(0, '#ff9100')
      progGrad.addColorStop(1, '#ffcc02')
      ctx.fillStyle = progGrad
      ctx.beginPath()
      ctx.roundRect(bx, by, barW * progress, barH, 3)
      ctx.fill()

      // Countdown number
      const fontSize = Math.min(w * 0.16, 88)
      ctx.font = `900 ${fontSize}px "JetBrains Mono", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = '#ff9100'
      ctx.shadowBlur = 35
      ctx.fillStyle = '#ff9100'
      ctx.fillText(timeLeft.toFixed(1) + 's', w / 2, h / 2 - 10)
      ctx.shadowBlur = 0

      ctx.font = `600 ${Math.min(w * 0.038, 18)}px "Inter", sans-serif`
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.shadowBlur = 0
      ctx.fillText('Faça sua aposta!', w / 2, h / 2 + 34)

      // Pulsing border
      const pulse = (Math.sin(Date.now() / 400) + 1) / 2
      ctx.strokeStyle = `rgba(255,145,0,${0.15 + pulse * 0.25})`
      ctx.lineWidth = 2
      const r = 16
      ctx.beginPath()
      ctx.roundRect(4, 4, w - 8, h - 8, r)
      ctx.stroke()
    }

    // ── WAITING ────────────────────────────────────────────────────────────
    else {
      const t = Date.now() / 1000
      const dots = '.'.repeat((Math.floor(t * 2) % 3) + 1)

      ctx.font = `600 ${Math.min(w * 0.045, 22)}px "Inter", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.fillText(`Próxima rodada${dots}`, w / 2, h / 2 - 12)

      if (currentRound?.hash) {
        ctx.font = `400 11px "JetBrains Mono", monospace`
        ctx.fillStyle = 'rgba(255,255,255,0.1)'
        ctx.fillText(`#${currentRound.hash.slice(0, 24)}...`, w / 2, h / 2 + 14)
      }
    }

    ctx.restore()
    animFrameRef.current = requestAnimationFrame(draw)
  }, [status, multiplier, bettingTimeLeft, currentRound?.hash])

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [draw])

  return (
    <motion.div
      ref={containerRef}
      className="relative w-full h-full min-h-[280px] rounded-2xl overflow-hidden"
      style={{ border: '1px solid rgba(255,255,255,0.06)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Corner decorations */}
      <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white/10 rounded-tl-2xl pointer-events-none" />
      <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white/10 rounded-tr-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white/10 rounded-bl-2xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white/10 rounded-br-2xl pointer-events-none" />

      {/* Formula */}
      <div className="absolute bottom-2.5 right-4 text-[9px] font-mono text-white/15 select-none pointer-events-none">
        e<sup>0.00006t</sup> · house 4%
      </div>
    </motion.div>
  )
}

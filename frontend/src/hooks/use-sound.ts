import { useRef, useCallback } from 'react'

/**
 * Synthesized sounds using Web Audio API.
 * No external audio files needed - generates sounds programmatically.
 */

type SoundName = 'bet' | 'cashout' | 'crash' | 'tick' | 'win'

function getAudioContext(): AudioContext | null {
  try {
    return new (window.AudioContext || (window as any).webkitAudioContext)()
  } catch {
    return null
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume: number = 0.3,
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime)
  gain.gain.setValueAtTime(volume, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + duration)
}

function playBetSound(ctx: AudioContext) {
  // Quick ascending beep
  playTone(ctx, 440, 0.1, 'sine', 0.2)
  setTimeout(() => playTone(ctx, 660, 0.1, 'sine', 0.2), 50)
}

function playCashoutSound(ctx: AudioContext) {
  // Success chime - ascending
  playTone(ctx, 523, 0.15, 'sine', 0.25)
  setTimeout(() => playTone(ctx, 659, 0.15, 'sine', 0.25), 100)
  setTimeout(() => playTone(ctx, 784, 0.2, 'sine', 0.25), 200)
}

function playCrashSound(ctx: AudioContext) {
  // Low rumble crash
  playTone(ctx, 100, 0.5, 'sawtooth', 0.3)
  playTone(ctx, 80, 0.3, 'square', 0.15)

  // White noise burst
  const bufferSize = ctx.sampleRate * 0.3
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2))
  }
  const noise = ctx.createBufferSource()
  const noiseGain = ctx.createGain()
  noise.buffer = buffer
  noiseGain.gain.setValueAtTime(0.15, ctx.currentTime)
  noise.connect(noiseGain)
  noiseGain.connect(ctx.destination)
  noise.start()
}

function playTickSound(ctx: AudioContext) {
  playTone(ctx, 1200, 0.03, 'sine', 0.05)
}

function playWinSound(ctx: AudioContext) {
  // Victory fanfare
  const notes = [523, 659, 784, 1047]
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(ctx, freq, 0.2, 'sine', 0.2), i * 120)
  })
}

const soundPlayers: Record<SoundName, (ctx: AudioContext) => void> = {
  bet: playBetSound,
  cashout: playCashoutSound,
  crash: playCrashSound,
  tick: playTickSound,
  win: playWinSound,
}

export function useSound() {
  const ctxRef = useRef<AudioContext | null>(null)

  const play = useCallback((name: SoundName) => {
    try {
      if (!ctxRef.current) {
        ctxRef.current = getAudioContext()
      }
      if (ctxRef.current) {
        // Resume if suspended (browser autoplay policy)
        if (ctxRef.current.state === 'suspended') {
          ctxRef.current.resume()
        }
        soundPlayers[name](ctxRef.current)
      }
    } catch {
      // Audio not available - graceful degradation
    }
  }, [])

  return { play }
}

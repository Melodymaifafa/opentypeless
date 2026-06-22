import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useAppStore } from '../../stores/appStore'

// Geometry ported from voice-to-text overlay (`_draw_wave`): a symmetric,
// mirrored waveform — 13 thin rounded bars, taller in the middle, tapering
// toward the edges. Drives bar height from the live mic volume so it still
// reacts to the user's voice (OpenTypeless behaviour preserved).
const BAR_COUNT = 13
const MIN_HEIGHT = 3
const MAX_HEIGHT = 18
// Edge bars are damped to ~55% of centre — mirror of `env = 1 - 0.45*d`.
const EDGE_DAMP = 0.45

// Per-bar envelope: 1.0 at centre, (1 - EDGE_DAMP) at the outermost bars.
const ENVELOPE = Array.from({ length: BAR_COUNT }, (_, i) => {
  const d = Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2)
  return 1 - EDGE_DAMP * d
})

export function Waveform() {
  const barsRef = useRef<(HTMLDivElement | null)[]>([])
  const rafRef = useRef<number>(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) {
      // Static mirrored shape at mid-height when reduced motion is preferred.
      barsRef.current.forEach((bar, i) => {
        if (!bar) return
        bar.style.height = `${MIN_HEIGHT + ((MAX_HEIGHT - MIN_HEIGHT) / 2) * ENVELOPE[i]}px`
        bar.style.opacity = '0.85'
      })
      return
    }

    const animate = () => {
      const volume = useAppStore.getState().audioVolume
      const now = Date.now()
      barsRef.current.forEach((bar, i) => {
        if (!bar) return
        // Travelling sine per bar (voice-to-text phase term) modulated by the
        // mirrored envelope, scaled by the live mic volume.
        const wobble = Math.sin(now / 120 + i * 0.55) * 0.25
        const normalized = Math.max(0, Math.min(1, (volume + wobble) * ENVELOPE[i]))
        const height = MIN_HEIGHT + (MAX_HEIGHT - MIN_HEIGHT) * normalized
        bar.style.height = `${height}px`
        bar.style.opacity = `${Math.max(0.5, normalized)}`
      })
      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [reduced])

  return (
    <div className="flex items-center justify-center gap-[2.5px] h-5">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            barsRef.current[i] = el
          }}
          className="w-[2.5px] rounded-full bg-white/90"
          style={{
            height: `${MIN_HEIGHT}px`,
            opacity: 0.5,
            transition: 'height 70ms ease-out, opacity 70ms ease-out',
          }}
        />
      ))}
    </div>
  )
}

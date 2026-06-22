import { motion, useReducedMotion } from 'framer-motion'

/**
 * Three dots with a travelling shimmer + subtle size pulse — ported from the
 * voice-to-text overlay (`_draw_dots`). A "thinking" indicator used while the
 * pipeline is transcribing. Dots use the capsule's text colour (white on the
 * dark active shell).
 */
export function ThinkingDots() {
  const reduced = useReducedMotion()

  return (
    <div className="flex items-center gap-[4px] flex-shrink-0">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block w-[5px] h-[5px] rounded-full bg-white/90"
          animate={reduced ? undefined : { opacity: [0.35, 1, 0.35], scale: [0.8, 1.1, 0.8] }}
          transition={{
            repeat: Infinity,
            duration: 1.1,
            // Phase offset per dot creates the left-to-right travelling shimmer.
            delay: i * 0.22,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

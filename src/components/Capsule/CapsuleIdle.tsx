import { motion, useReducedMotion } from 'framer-motion'
import { spring } from '../../lib/animations'

/**
 * Idle indicator ported from the voice-to-text overlay: instead of a mic logo,
 * a short rounded horizontal bar that gently breathes (fades) at rest.
 * Colour is `currentColor` (bg-current) so it inherits the capsule's text colour —
 * dark on the light jelly shell, light on the dark active shell.
 */
export function CapsuleIdle() {
  const reduced = useReducedMotion()

  return (
    <motion.div
      className="relative z-10 flex items-center justify-center w-12 h-6 cursor-pointer"
      whileHover={reduced ? undefined : { scale: 1.06 }}
      whileTap={reduced ? undefined : { scale: 0.94 }}
      transition={spring.smooth}
    >
      <motion.div
        className="rounded-full bg-current"
        style={{ width: 18, height: 3 }}
        animate={reduced ? undefined : { opacity: [0.55, 0.85, 0.55] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      />
    </motion.div>
  )
}

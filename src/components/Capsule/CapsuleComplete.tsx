import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect } from 'react'
import { useAppStore } from '../../stores/appStore'
import { spring } from '../../lib/animations'

export function CapsuleComplete() {
  const { t } = useTranslation()
  const resetRecording = useAppStore((s) => s.resetRecording)
  const setPipelineState = useAppStore((s) => s.setPipelineState)

  useEffect(() => {
    const timer = setTimeout(() => {
      resetRecording()
      setPipelineState('idle')
    }, 1200)
    return () => clearTimeout(timer)
  }, [resetRecording, setPipelineState])

  return (
    <motion.div className="relative z-10 flex items-center gap-1.5 h-8 px-3">
      {/* Finished badge ported from voice-to-text: a green disc with a
          clean white check (replaces the bare grey check icon). */}
      <motion.div
        className="flex items-center justify-center rounded-full"
        style={{
          width: 19,
          height: 19,
          background: 'linear-gradient(180deg, #3fd178 0%, #2bcf6f 100%)',
        }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={spring.smooth}
      >
        <Check size={12} strokeWidth={3} className="text-white" />
      </motion.div>
      <span className="text-[11px] text-white font-medium">{t('capsule.done')}</span>
    </motion.div>
  )
}

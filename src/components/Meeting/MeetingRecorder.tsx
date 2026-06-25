import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Mic, Square, Radio, Loader2 } from 'lucide-react'
import { spring } from '../../lib/animations'
import { useAppStore } from '../../stores/appStore'
import { startMeeting, stopMeeting } from '../../lib/meeting'
import { formatDuration } from './format'
import { toast } from '../Toast'

// Default auto-segment interval / cap, mirrored from the locked core config
// (MEL-74 §2.1 — 5-min segments, 3-hr cap). Display-only hints; the backend
// owns the real timers, the UI never enforces them.
const SEGMENT_INTERVAL_SECS = 300
const MAX_MEETING_SECS = 10800

export function MeetingRecorder() {
  const { t } = useTranslation()
  const meetingState = useAppStore((s) => s.meetingState)
  const segments = useAppStore((s) => s.meetingSegments)
  const progress = useAppStore((s) => s.meetingProgress)
  const error = useAppStore((s) => s.meetingError)
  const resetMeetingLive = useAppStore((s) => s.resetMeetingLive)
  const [busy, setBusy] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const startedRef = useRef<number | null>(null)

  const isRecording = meetingState === 'recording'
  const isFinalizing = meetingState === 'finalizing'

  // Client-side elapsed clock — the core doesn't emit elapsed, so derive it
  // from when recording began (same approach as the instant-mode DurationTimer).
  useEffect(() => {
    if (!isRecording) {
      startedRef.current = null
      setElapsed(0)
      return
    }
    startedRef.current = Date.now()
    setElapsed(0)
    const id = setInterval(() => {
      if (startedRef.current) setElapsed(Math.floor((Date.now() - startedRef.current) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [isRecording])

  const handleStart = async () => {
    setBusy(true)
    resetMeetingLive()
    try {
      await startMeeting()
    } catch (e) {
      console.error('Failed to start meeting:', e)
      toast.error(typeof e === 'string' ? e : t('meeting.failedToStart'))
    } finally {
      setBusy(false)
    }
  }

  const handleStop = async () => {
    setBusy(true)
    try {
      await stopMeeting()
    } catch (e) {
      console.error('Failed to stop meeting:', e)
      toast.error(t('meeting.failedToStop'))
    } finally {
      setBusy(false)
    }
  }

  const doneCount = segments.filter((s) => s.status === 'done').length

  return (
    <div className="rounded-[18px] p-5 jelly-card">
      {meetingState === 'idle' && (
        <div className="flex flex-col items-center text-center gap-3 py-2">
          <div
            className="w-12 h-12 rounded-[14px] flex items-center justify-center"
            style={{
              background: 'linear-gradient(145deg, rgba(42,187,167,0.15), rgba(42,187,167,0.08))',
            }}
          >
            <Mic size={22} className="text-text-secondary" />
          </div>
          <div>
            <h3 className="text-[14px] font-medium">{t('meeting.idleTitle')}</h3>
            <p className="text-[12px] text-text-tertiary mt-1 leading-relaxed max-w-[340px]">
              {t('meeting.idleHint')}
            </p>
          </div>
          <motion.button
            onClick={handleStart}
            disabled={busy}
            whileHover={{ scale: busy ? 1 : 1.04 }}
            whileTap={{ scaleX: 1.06, scaleY: 0.94 }}
            transition={spring.jellyGentle}
            className="flex items-center gap-2 px-5 py-2.5 mt-1 rounded-[12px] bg-accent text-white text-[13px] font-medium border-none cursor-pointer hover:bg-accent-hover transition-colors disabled:opacity-60 disabled:cursor-default jelly-btn"
          >
            <Mic size={15} />
            {t('meeting.startButton')}
          </motion.button>
        </div>
      )}

      {isRecording && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-2.5 h-2.5 rounded-full bg-error"
              />
              <span className="text-[13px] font-medium text-error">{t('meeting.recording')}</span>
            </div>
            <span className="text-[18px] font-mono tabular-nums text-text-primary">
              {formatDuration(elapsed * 1000)}
            </span>
          </div>

          <div className="space-y-1.5 text-[12px] text-text-tertiary">
            <p className="flex items-center gap-1.5">
              <Radio size={12} />
              {t('meeting.autoSegmentHint', { minutes: SEGMENT_INTERVAL_SECS / 60 })}
            </p>
            <p>{t('meeting.autoFinalizeHint', { hours: MAX_MEETING_SECS / 3600 })}</p>
            {segments.length > 0 && (
              <p className="text-text-secondary">
                {t('meeting.segmentsTranscribed', { done: doneCount, total: segments.length })}
              </p>
            )}
          </div>

          <motion.button
            onClick={handleStop}
            disabled={busy}
            whileHover={{ scale: busy ? 1 : 1.03 }}
            whileTap={{ scaleX: 1.05, scaleY: 0.95 }}
            transition={spring.jellyGentle}
            className="flex items-center justify-center gap-2 py-2.5 rounded-[12px] bg-error/10 text-error text-[13px] font-medium border border-error/30 cursor-pointer hover:bg-error/20 transition-colors disabled:opacity-60 disabled:cursor-default jelly-btn"
          >
            <Square size={14} />
            {t('meeting.stopButton')}
          </motion.button>
        </div>
      )}

      {isFinalizing && (
        <div className="flex flex-col gap-3 py-2">
          <div className="flex items-center gap-2.5">
            <Loader2 size={16} className="text-accent animate-spin" />
            <span className="text-[13px] font-medium">{t('meeting.finalizing')}</span>
          </div>
          {progress && (
            <>
              <p className="text-[12px] text-text-secondary">
                {t('meeting.transcribingProgress', { done: progress.done, total: progress.total })}
              </p>
              <div className="h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{
                    width: `${progress.total > 0 ? (progress.done / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </>
          )}
          <p className="text-[11px] text-text-tertiary">{t('meeting.finalizingHint')}</p>
        </div>
      )}

      {error && (
        <p className="mt-3 text-[12px] text-error border-t border-border pt-3">{error}</p>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { X, Download, Copy, Loader2 } from 'lucide-react'
import { revealItemInDir } from '@tauri-apps/plugin-opener'
import { spring } from '../../lib/animations'
import {
  getMeeting,
  exportMeeting,
  type MeetingDetail,
  type ExportFormat,
} from '../../lib/meeting'
import { formatDuration } from './format'
import { toast } from '../Toast'

interface Props {
  sessionId: number
  onClose: () => void
}

// Full-transcript view for one meeting (get_meeting) with export (export_meeting).
// Rendered as a modal overlay so it doesn't disturb the list scroll position.
export function MeetingDetailView({ sessionId, onClose }: Props) {
  const { t } = useTranslation()
  const [detail, setDetail] = useState<MeetingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getMeeting(sessionId)
      .then((d) => {
        if (!cancelled) setDetail(d)
      })
      .catch((e) => {
        console.error('Failed to load meeting:', e)
        if (!cancelled) toast.error(t('meeting.failedToLoad'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, t])

  const handleExport = async (format: ExportFormat) => {
    setExporting(true)
    try {
      const path = await exportMeeting(sessionId, format)
      toast.success(t('meeting.exported'))
      // Reveal the written file in the OS file manager (best-effort).
      try {
        await revealItemInDir(path)
      } catch (e) {
        console.error('Failed to reveal exported file:', e)
      }
    } catch (e) {
      console.error('Failed to export meeting:', e)
      toast.error(t('meeting.failedToExport'))
    } finally {
      setExporting(false)
    }
  }

  const handleCopy = () => {
    if (!detail) return
    navigator.clipboard
      .writeText(detail.full_text)
      .then(() => toast.success(t('meeting.copied')))
      .catch(() => toast.error(t('meeting.failedToCopy')))
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-20 flex flex-col bg-bg-primary"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border">
        <div className="min-w-0">
          <h2 className="text-[14px] font-medium truncate">
            {detail ? detail.created_at.replace('T', ' ') : t('meeting.title')}
          </h2>
          {detail && (
            <p className="text-[11px] text-text-tertiary mt-0.5">
              {formatDuration(detail.duration_ms)} · {detail.stt_provider}
            </p>
          )}
        </div>
        <motion.button
          onClick={onClose}
          whileTap={{ scale: 0.9 }}
          transition={spring.jelly}
          aria-label={t('common.close')}
          className="p-1.5 rounded-[8px] text-text-tertiary hover:text-text-primary hover:bg-bg-secondary transition-colors bg-transparent border-none cursor-pointer flex-shrink-0"
        >
          <X size={16} />
        </motion.button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-text-tertiary">
            <Loader2 size={18} className="animate-spin" />
          </div>
        ) : !detail ? (
          <p className="text-center text-text-tertiary text-[13px] py-12">
            {t('meeting.notFound')}
          </p>
        ) : detail.full_text.trim() ? (
          <p className="text-[13px] text-text-primary leading-relaxed whitespace-pre-wrap">
            {detail.full_text}
          </p>
        ) : (
          <p className="text-center text-text-tertiary text-[13px] py-12">
            {t('meeting.emptyTranscript')}
          </p>
        )}
      </div>

      {/* Actions */}
      {detail && detail.full_text.trim() && (
        <div className="flex items-center gap-2 px-5 py-3 border-t border-border">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors bg-transparent border border-border cursor-pointer"
          >
            <Copy size={13} />
            {t('meeting.copy')}
          </button>
          <div className="flex-1" />
          <button
            onClick={() => handleExport('txt')}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors bg-transparent border border-border cursor-pointer disabled:opacity-60"
          >
            <Download size={13} />
            {t('meeting.exportTxt')}
          </button>
          <button
            onClick={() => handleExport('md')}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] text-white bg-accent hover:bg-accent-hover transition-colors border-none cursor-pointer disabled:opacity-60"
          >
            <Download size={13} />
            {t('meeting.exportMd')}
          </button>
        </div>
      )}
    </motion.div>
  )
}

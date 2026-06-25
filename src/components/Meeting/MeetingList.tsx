import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { FileText, Trash2, RefreshCw } from 'lucide-react'
import { spring } from '../../lib/animations'
import { useAppStore } from '../../stores/appStore'
import { deleteMeeting, type MeetingSession } from '../../lib/meeting'
import { formatDuration } from './format'
import { toast } from '../Toast'

interface Props {
  onOpen: (id: number) => void
  onDeleted: (id: number) => void
  onRefresh: () => void
}

// Past meetings list (list_meetings). Shows date, duration and a status badge;
// click to open the full transcript, trash to delete.
export function MeetingList({ onOpen, onDeleted, onRefresh }: Props) {
  const { t } = useTranslation()
  const meetings = useAppStore((s) => s.meetings)

  const handleDelete = async (e: React.MouseEvent, m: MeetingSession) => {
    e.stopPropagation()
    if (!window.confirm(t('meeting.deleteConfirm'))) return
    try {
      await deleteMeeting(m.id)
      onDeleted(m.id)
    } catch (err) {
      console.error('Failed to delete meeting:', err)
      toast.error(t('meeting.failedToDelete'))
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2 px-1">
        <h3 className="text-[11px] font-medium text-text-tertiary uppercase tracking-wider">
          {t('meeting.historyTitle')}
        </h3>
        <motion.button
          onClick={onRefresh}
          whileTap={{ rotate: 180 }}
          transition={spring.jellyGentle}
          aria-label={t('meeting.refresh')}
          className="p-1 rounded-[6px] text-text-tertiary hover:text-text-primary hover:bg-bg-secondary transition-colors bg-transparent border-none cursor-pointer"
        >
          <RefreshCw size={13} />
        </motion.button>
      </div>

      {meetings.length === 0 ? (
        <p className="text-center text-text-tertiary text-[13px] py-8">
          {t('meeting.noMeetings')}
        </p>
      ) : (
        <div className="space-y-1">
          <AnimatePresence>
            {meetings.map((m) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                whileHover={{ scale: 1.01 }}
                transition={spring.jellyGentle}
                onClick={() => onOpen(m.id)}
                className="group flex items-center gap-3 px-3 py-2.5 rounded-[10px] hover:bg-bg-secondary transition-colors cursor-pointer"
              >
                <FileText size={15} className="text-text-tertiary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-text-primary truncate">
                    {m.created_at.replace('T', ' ')}
                  </p>
                  <p className="text-[11px] text-text-tertiary mt-0.5">
                    {formatDuration(m.duration_ms)}
                    {m.status !== 'archived' && (
                      <span className="ml-2 text-amber-500">
                        {t(`meeting.status.${m.status}`, m.status)}
                      </span>
                    )}
                  </p>
                </div>
                <motion.button
                  onClick={(e) => handleDelete(e, m)}
                  whileTap={{ scaleX: 1.1, scaleY: 0.9 }}
                  transition={spring.jelly}
                  aria-label={t('meeting.delete')}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-[6px] hover:bg-bg-tertiary transition-all bg-transparent border-none cursor-pointer text-text-tertiary hover:text-error flex-shrink-0"
                >
                  <Trash2 size={13} />
                </motion.button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

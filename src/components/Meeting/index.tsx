import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../stores/appStore'
import {
  isMeetingActive,
  listMeetings,
  type MeetingSession,
} from '../../lib/meeting'
import { toast } from '../Toast'
import { MeetingRecorder } from './MeetingRecorder'
import { MeetingList } from './MeetingList'
import { MeetingDetailView } from './MeetingDetailView'

// Meeting recording mode page (MEL-77).
//
// Three areas, top to bottom:
//   1. Recorder — enter/exit meeting mode, live status (elapsed, segments, finalize progress).
//   2. History list — past meetings (list_meetings), open / delete.
//   3. Detail view — full transcript of one meeting (get_meeting), export.
//
// The UI only calls the locked core commands; all recording / transcription /
// storage logic lives in the Rust core (MEL-75/MEL-76).
export function Meeting() {
  const { t } = useTranslation()
  const meetingState = useAppStore((s) => s.meetingState)
  const setMeetingState = useAppStore((s) => s.setMeetingState)
  const meetings = useAppStore((s) => s.meetings)
  const setMeetings = useAppStore((s) => s.setMeetings)
  const [openId, setOpenId] = useState<number | null>(null)
  const prevState = useRef(meetingState)

  const refreshList = async () => {
    try {
      setMeetings(await listMeetings(200, 0))
    } catch (e) {
      // list_meetings lands with MEL-76; until then it's not registered.
      console.error('Failed to list meetings:', e)
      toast.error(t('meeting.failedToLoad'))
    }
  }

  // On mount: recover live state (survives an app reload mid-meeting) + load list.
  useEffect(() => {
    isMeetingActive()
      .then((active) => {
        if (active && meetingState === 'idle') setMeetingState('recording')
      })
      .catch((e) => console.error('Failed to probe meeting state:', e))
    refreshList()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // When a meeting finalizes/archives, refresh the history list so the new one shows.
  useEffect(() => {
    const was = prevState.current
    prevState.current = meetingState
    if ((was === 'finalizing' || was === 'recording') && meetingState === 'idle') {
      refreshList()
    }
    if (meetingState === 'archived') {
      refreshList()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingState])

  const handleDeleted = (id: number) => {
    setMeetings(meetings.filter((m: MeetingSession) => m.id !== id))
    if (openId === id) setOpenId(null)
  }

  return (
    <div className="w-full h-full bg-bg-primary text-text-primary flex flex-col">
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border">
        <h2 className="text-[15px] font-medium">{t('meeting.title')}</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        <MeetingRecorder />
        <MeetingList onOpen={setOpenId} onDeleted={handleDeleted} onRefresh={refreshList} />
      </div>

      {openId !== null && (
        <MeetingDetailView sessionId={openId} onClose={() => setOpenId(null)} />
      )}
    </div>
  )
}

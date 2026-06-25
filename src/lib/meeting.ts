// Meeting recording mode — Tauri command wrappers + shared types.
//
// The backend contract is split across two issues (MEL-75 recording, MEL-76
// read/export). These signatures are LOCKED — the UI only calls them, it never
// reimplements recording/transcription/storage logic.
//
//   start_meeting()                       — enter meeting mode, begin long recording (MEL-75)
//   stop_meeting()                        — manual stop + finalize (MEL-75)
//   is_meeting_active() -> bool           — recovery probe on mount (MEL-75)
//   list_meetings(limit, offset)          — past meetings, newest first (MEL-76)
//   get_meeting(session_id)               — one meeting in full + per-segment (MEL-76)
//   delete_meeting(session_id)            — delete one (MEL-76)
//   export_meeting(session_id, format?)   — export to file, returns written path (MEL-76)
//
// Event channel (emitted by MEL-75 core, payloads mirror its adapters.rs):
//   meeting:state    -> MeetingState
//   meeting:segment  -> { index, status, text }
//   meeting:progress -> { done, total }
//   meeting:error    -> string

import { invoke } from '@tauri-apps/api/core'

// Mirrors `meeting::engine::MeetingState` (snake_case serialized).
export type MeetingState = 'idle' | 'recording' | 'finalizing' | 'archived'

// Mirrors `meeting::engine::SegStatus` (snake_case serialized).
export type SegmentStatus = 'pending' | 'transcribing' | 'done' | 'failed'

// Payload of the `meeting:segment` event.
export interface MeetingSegmentEvent {
  index: number
  status: SegmentStatus
  text: string
}

// Payload of the `meeting:progress` event.
export interface MeetingProgress {
  done: number
  total: number
}

// Mirrors `storage::meeting::MeetingSession` (list header, no segment text).
export interface MeetingSession {
  id: number
  created_at: string
  stt_provider: string
  language: string | null
  full_text: string
  duration_ms: number
  status: string
}

// Mirrors `storage::meeting::MeetingSegment`.
export interface MeetingSegment {
  seg_index: number
  start_ms: number
  end_ms: number
  status: SegmentStatus
  text: string
}

// Mirrors `storage::meeting::MeetingDetail` (session header flattened in + segments).
export type MeetingDetail = MeetingSession & {
  segments: MeetingSegment[]
}

export type ExportFormat = 'md' | 'txt'

// --- Recording control (MEL-75) ---

export async function startMeeting(): Promise<void> {
  return invoke('start_meeting')
}

export async function stopMeeting(): Promise<void> {
  return invoke('stop_meeting')
}

export async function isMeetingActive(): Promise<boolean> {
  return invoke('is_meeting_active')
}

// --- History read / export / delete (MEL-76) ---

export async function listMeetings(limit: number, offset: number): Promise<MeetingSession[]> {
  return invoke('list_meetings', { limit, offset })
}

export async function getMeeting(sessionId: number): Promise<MeetingDetail | null> {
  return invoke('get_meeting', { sessionId })
}

export async function deleteMeeting(sessionId: number): Promise<void> {
  return invoke('delete_meeting', { sessionId })
}

// Returns the absolute path of the written export file.
export async function exportMeeting(
  sessionId: number,
  format: ExportFormat = 'md',
): Promise<string> {
  return invoke('export_meeting', { sessionId, format })
}

import type { Device } from '../lib/device'
import type { GameState } from '../lib/types'

export interface Progress { words: number; known: number; xp: number; level: number; berries: number; goal: number; unit: number; streak: number; bestStreak: number; streakDay: number; freezes: number; lessons: number; stamps: number; badges: number }
export interface Person { uid: string; kind: 'google' | 'guest'; name: string; email: string; first: number; joined: number; seen: number; at: string; visits: number; secs: number; activity: boolean; device?: Device; progress: Progress }
/** t: milliseconds after the start of the visit */
export interface Ev { t: number; k: string; v: string; n?: number }
export interface Visit { id: string; uid: string; start: number; last: number; secs: number; events: Ev[]; answers: number; right: number; missed: Record<string, number>; device?: Device; more: boolean }
export interface AdminLine { id: string; at: number; by: string; what: string; who: string }
export interface Notice { id: string; text: string; at: number }
export interface Data { people: Person[]; visits: Visit[]; blocked: Set<string>; notice: Notice | null; log: AdminLine[]; /** the newest visits only, because there are more than the panel loads */ capped: boolean }

export interface Source {
  demo: boolean
  email: string
  /** Calls back with everything now and after each change. */
  watch(days: number, on: (d: Data) => void, fail: (e: Error) => void): () => void
  progress(uid: string): Promise<GameState | null>
  visitsOf(uid: string): Promise<Visit[]>
  admins(): Promise<string[]>
  block(p: Person, on: boolean): Promise<void>
  erase(p: Person): Promise<void>
  say(text: string): Promise<void>
  /** Deletes visits that started more than this many days ago. Returns how many. */
  tidy(days: number): Promise<number>
}
export const VISIT_LIMIT = 3000

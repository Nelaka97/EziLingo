import type { GameState } from '../lib/types'
import type { Device } from '../lib/device'
import type { AdminLine, Ev, Person, Progress, Visit } from './types'

/** Records are written by learners' browsers, so nothing about their shape is taken for granted. */
type Raw = Record<string, unknown>
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {})
const str = (v: unknown, most = 300) => (typeof v === 'string' ? v.slice(0, most) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const count = (v: unknown, most = 1e9) => Math.min(most, Math.max(0, Math.round(num(v))))
/** No visit is longer. A larger number would not even be a date. */
const DAY = 86_400_000
/** Firestore timestamps, plain numbers, or a time the server has not filled in yet. */
export const time = (v: unknown): number => { const t = v as { toMillis?: () => number } | null; return t && typeof t.toMillis === 'function' ? t.toMillis() : typeof v === 'number' ? num(v) : Date.now() }

function device(v: unknown): Device | undefined {
  const d = obj(v)
  if (d.type !== 'phone' && d.type !== 'tablet' && d.type !== 'computer') return undefined
  return { type: d.type, os: str(d.os, 20) || 'Other', browser: str(d.browser, 30) || 'Other', screen: str(d.screen, 20), lang: str(d.lang, 20), zone: str(d.zone, 60), installed: d.installed === true }
}
const keys: (keyof Progress)[] = ['words', 'known', 'xp', 'level', 'berries', 'goal', 'unit', 'streak', 'bestStreak', 'streakDay', 'freezes', 'lessons', 'stamps', 'badges']
export function readPerson(uid: string, raw: unknown): Person {
  const r = obj(raw)
  const p = obj(r.progress)
  const progress = Object.fromEntries(keys.map((k) => [k, count(p[k])])) as unknown as Progress
  progress.unit = Math.min(12, Math.max(1, progress.unit))
  progress.level = Math.max(1, progress.level)
  return { uid, kind: r.kind === 'google' ? 'google' : 'guest', name: str(r.name, 80), email: str(r.email, 200), first: time(r.first), joined: r.joined ? time(r.joined) : 0, seen: time(r.seen), at: str(r.at, 60), visits: count(r.visits), secs: count(r.secs), activity: r.activity !== false, device: device(r.device), progress }
}
export function readVisit(id: string, raw: unknown): Visit {
  const r = obj(raw)
  const events: Ev[] = (Array.isArray(r.events) ? r.events : []).slice(0, 300).map((x) => { const e = obj(x); return { t: count(e.t, 2 * DAY), k: str(e.k, 20), v: str(e.v), ...(typeof e.n === 'number' ? { n: num(e.n) } : {}) } }).filter((e) => e.k)
  const missed = Object.fromEntries(Object.entries(obj(r.missed)).slice(0, 200).map(([k, n]) => [k.slice(0, 80), count(n)]))
  return { id, uid: str(r.uid, 128), start: time(r.start), last: time(r.last), secs: Math.min(86400, count(r.secs)), events, answers: count(r.answers), right: Math.min(count(r.answers), count(r.right)), missed, device: device(r.device), more: r.more === true }
}
export function readLine(id: string, raw: unknown): AdminLine { const r = obj(raw); return { id, at: time(r.at), by: str(r.by, 200), what: str(r.what, 60), who: str(r.who, 200) } }
/** Saved progress that passed the game's own check, without entries that the person page could not draw. */
export function tidyState(s: GameState): GameState {
  const lessons = Object.fromEntries(Object.entries(obj(s.lessons)).filter(([k]) => /^(g-[a-z]+|[cd]([1-9]|1[0-2]))$/.test(k)).map(([k, v]) => { const l = obj(v); return [k, { stars: count(l.stars, 3), day: count(l.day, 40_000) }] }))
  const days = Object.fromEntries(Object.entries(obj(s.days)).map(([k, v]) => { const d = obj(v); return [k, { new: count(d.new, 1000), reviews: count(d.reviews, 100_000), xp: count(d.xp) }] }))
  const words = Object.fromEntries(Object.entries(s.words).map(([k, w]) => [k, { ...w, right: count(w.right), wrong: count(w.wrong) }]))
  return { ...s, lessons, days, words }
}

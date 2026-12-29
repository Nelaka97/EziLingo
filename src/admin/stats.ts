import { dialogues, grammar, places, topicById, wordById } from '../lib/data'
import { badges } from '../lib/badges'
import { games } from '../lib/games'
import { dayKey, dayNumber } from '../lib/time'
import { shop } from '../lib/shop'
import { plural } from '../lib/util'
import type { Ev, Person, Visit } from './types'

export const ONLINE = 150_000
export const DAY = 86_400_000
export const dayOf = (ms: number) => dayNumber(new Date(ms))
export const isOnline = (p: Person, now: number) => now - p.seen < ONLINE
export const nameOf = (p: Person) => p.name || p.email || `Guest ${p.uid.slice(0, 4).toUpperCase()}`
/** The streak that still counts today, like the one the learner sees. */
export const streakNow = (p: Person, today: number) => (p.progress.streak && today - p.progress.streakDay - 1 <= p.progress.freezes ? p.progress.streak : 0)

export type Sort = 'words' | 'grammar' | 'talk' | 'challenge' | 'review' | 'game' | 'page'
/** Turns an address in the game into something to read. */
export function titleOf(path: string): { sort: Sort; text: string; emoji: string } {
  const [, a = '', b = ''] = path.split('/')
  const town = places[Number(b) - 1]
  if (a === 'learn') return { sort: 'words', text: b === 'extra' ? 'Extra new words' : 'Today’s new words', emoji: '🌱' }
  if (a === 'topic') return { sort: 'words', text: `Words: ${topicById.get(b)?.en ?? b}`, emoji: topicById.get(b)?.emoji ?? '📖' }
  if (a === 'review') return { sort: 'review', text: b ? `Review: ${topicById.get(b)?.en ?? b}` : 'Review', emoji: '🔁' }
  if (a === 'grammar' && b) { const g = grammar.find((x) => x.id === b); return { sort: 'grammar', text: `Grammar: ${g?.en ?? b}`, emoji: g?.emoji ?? '🧩' } }
  if (a === 'talk' && town) return { sort: 'talk', text: `Conversation in ${town.name}: ${dialogues[town.unit - 1]?.en ?? ''}`, emoji: '💬' }
  if (a === 'challenge' && town) return { sort: 'challenge', text: `${town.name} challenge`, emoji: '🏅' }
  if (a === 'play' && b) { const g = games.find((x) => x.id === b); return { sort: 'game', text: `Game: ${g?.en ?? b}`, emoji: g?.emoji ?? '🎮' } }
  const pages: Record<string, string> = { '': 'the map', play: 'the games page', words: 'the word list', grammar: 'the grammar list', alphabet: 'the alphabet', me: 'their own page' }
  return { sort: 'page', text: a === 'town' && town ? `the town of ${town.name}` : pages[a] ?? path, emoji: '👣' }
}
export const isLesson = (path: string) => titleOf(path).sort !== 'page'
export const doing = (path: string) => { if (!path) return 'Not shared'; const t = titleOf(path); return t.sort === 'page' ? `Looking at ${t.text}` : t.text }

export type Group = 'lessons' | 'games' | 'wins' | 'account' | 'pages' | 'problems'
export const groupNames: Record<Group, string> = { lessons: 'Lessons', games: 'Games', wins: 'Goals and badges', account: 'Visits and accounts', pages: 'Pages opened', problems: 'Problems' }
export function describe(e: Ev): { group: Group; emoji: string; text: string } {
  const t = titleOf(e.v)
  switch (e.k) {
    case 'visit': return { group: 'account', emoji: '🚪', text: e.v }
    case 'start': return { group: 'account', emoji: '🎒', text: `Began the game with ${plural(e.n ?? 0, 'word')} a day` }
    case 'signin': return { group: 'account', emoji: '🔑', text: 'Signed in with Google' }
    case 'signout': return { group: 'account', emoji: '👋', text: 'Signed out' }
    case 'page': return t.sort === 'page' ? { group: 'pages', emoji: t.emoji, text: `Opened ${t.text}` } : { group: t.sort === 'game' ? 'games' : 'lessons', emoji: t.emoji, text: `Opened ${t.text}` }
    case 'done': return { group: t.sort === 'game' ? 'games' : 'lessons', emoji: '✅', text: `Finished ${t.text} with ${e.n ?? 0}% right` }
    case 'score': return { group: 'games', emoji: '🎯', text: `Scored ${e.n ?? 0} in ${games.find((g) => g.id === e.v)?.en ?? e.v}` }
    case 'goal': return { group: 'wins', emoji: '🔥', text: `Reached the daily goal of ${plural(e.n ?? 0, 'word')}` }
    case 'badge': return { group: 'wins', emoji: '✨', text: `Earned the sign “${badges.find((b) => b.id === e.v)?.en ?? e.v}”` }
    case 'level': return { group: 'wins', emoji: '⬆️', text: `Reached level ${e.n ?? 0}` }
    case 'buy': return { group: 'wins', emoji: '🧣', text: `Bought: ${shop.find((i) => i.id === e.v)?.en ?? e.v}` }
    case 'aim': return { group: 'account', emoji: '🎚️', text: `Changed the daily amount to ${plural(e.n ?? 0, 'word')}` }
    case 'error': return { group: 'problems', emoji: '⚠️', text: e.v }
    default: return { group: 'pages', emoji: '•', text: `${e.k} ${e.v}` }
  }
}
export const deviceText = (d?: Visit['device']) => (d ? `${d.os} ${d.type}, ${d.browser}` : 'an unknown device')

export interface Row { id: string; at: number; uid: string; visit: Visit; ev: Ev }
/** Every event of every visit, newest first. */
export function rows(visits: Visit[]): Row[] {
  const out: Row[] = []
  for (const v of visits) {
    if (!v.more) out.push({ id: `${v.id}-0`, at: v.start, uid: v.uid, visit: v, ev: { t: -1, k: 'visit', v: `Opened the game on ${deviceText(v.device)}` } })
    v.events.forEach((ev, i) => out.push({ id: `${v.id}-${i + 1}`, at: v.start + ev.t, uid: v.uid, visit: v, ev }))
  }
  return out.sort((a, b) => b.at - a.at || b.ev.t - a.ev.t)
}

export const lastDays = (n: number, now: number) => { const t = dayOf(now); return Array.from({ length: n }, (_, i) => t - n + 1 + i) }
export function daily(people: Person[], visits: Visit[], days: number[]) {
  const kind = new Map(people.map((p) => [p.uid, p.kind]))
  const at = new Map(days.map((d, i) => [d, i]))
  const sets = days.map(() => ({ google: new Set<string>(), guest: new Set<string>() }))
  const minutes = days.map(() => 0)
  for (const v of visits) {
    const i = at.get(dayOf(v.start))
    if (i === undefined) continue
    sets[i][kind.get(v.uid) ?? 'guest'].add(v.uid)
    minutes[i] += v.secs / 60
  }
  const joined = days.map(() => 0), guests = days.map(() => 0)
  for (const p of people) {
    const i = at.get(dayOf(p.kind === 'google' ? p.joined || p.first : p.first))
    if (i !== undefined) (p.kind === 'google' ? joined : guests)[i]++
  }
  return { google: sets.map((s) => s.google.size), guest: sets.map((s) => s.guest.size), minutes: minutes.map(Math.round), joined, guests }
}
/** The days on which each person visited. */
export function activeDays(visits: Visit[]) {
  const out = new Map<string, Set<number>>()
  for (const v of visits) (out.get(v.uid) ?? out.set(v.uid, new Set()).get(v.uid)!).add(dayOf(v.start))
  return out
}
export function overview(people: Person[], visits: Visit[], from: number) {
  const days = activeDays(visits)
  const fresh = people.filter((p) => p.first >= from)
  const all = visits.flatMap((v) => v.events)
  const answers = visits.reduce((n, v) => n + v.answers, 0)
  return {
    active: days.size, fresh: fresh.length, back: fresh.filter((p) => (days.get(p.uid)?.size ?? 0) > 1).length,
    visits: visits.filter((v) => !v.more).length, secs: visits.reduce((n, v) => n + v.secs, 0),
    lessons: all.filter((e) => e.k === 'done').length, goals: all.filter((e) => e.k === 'goal').length,
    answers, right: answers ? visits.reduce((n, v) => n + v.right, 0) / answers : 0,
  }
}
export interface LessonStat { path: string; text: string; emoji: string; sort: Sort; opened: number; finished: number; people: number; score: number }
export function lessons(visits: Visit[]): LessonStat[] {
  const m = new Map<string, { opened: number; finished: number; who: Set<string>; sum: number }>()
  const get = (p: string) => m.get(p) ?? m.set(p, { opened: 0, finished: 0, who: new Set(), sum: 0 }).get(p)!
  for (const v of visits) for (const e of v.events) {
    if (e.k === 'page' && isLesson(e.v)) { const x = get(e.v); x.opened++; x.who.add(v.uid) }
    if (e.k === 'done') { const x = get(e.v); x.finished++; x.sum += e.n ?? 0; x.who.add(v.uid) }
    if (e.k === 'score') get(`/play/${e.v}`).finished++
  }
  // Playing again finishes a lesson twice but opens it once.
  return [...m].map(([path, x]) => ({ path, ...titleOf(path), opened: Math.max(x.opened, x.finished), finished: x.finished, people: x.who.size, score: x.sum && x.finished ? Math.round(x.sum / x.finished) : 0 })).sort((a, b) => b.opened - a.opened)
}
export function hardWords(visits: Visit[]) {
  const m = new Map<string, { misses: number; who: Set<string> }>()
  for (const v of visits) for (const [w, n] of Object.entries(v.missed)) {
    if (!wordById.has(w)) continue
    const x = m.get(w) ?? m.set(w, { misses: 0, who: new Set() }).get(w)!
    x.misses += n; x.who.add(v.uid)
  }
  return [...m].map(([id, x]) => ({ word: wordById.get(id)!, misses: x.misses, people: x.who.size })).sort((a, b) => b.misses - a.misses || b.people - a.people)
}
export function problems(visits: Visit[]) {
  const m = new Map<string, { text: string; times: number; who: Set<string>; last: number; on: Set<string> }>()
  for (const v of visits) for (const e of v.events) if (e.k === 'error') {
    const x = m.get(e.v) ?? m.set(e.v, { text: e.v, times: 0, who: new Set(), last: 0, on: new Set() }).get(e.v)!
    x.times++; x.who.add(v.uid); x.last = Math.max(x.last, v.start + e.t); x.on.add(deviceText(v.device))
  }
  return [...m.values()].sort((a, b) => b.last - a.last)
}
/** Counts people, not visits: each person counts once for each kind of device they used. */
export function tally(visits: Visit[], of: (v: Visit) => string | undefined) {
  const m = new Map<string, Set<string>>()
  for (const v of visits) { const k = of(v); if (k) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(v.uid) }
  return [...m].map(([name, who]) => ({ name, n: who.size })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
}
export function hours(visits: Visit[]) { const out = Array<number>(24).fill(0); for (const v of visits) out[new Date(v.start).getHours()]++; return out }
export const quiet = (people: Person[], now: number) => people.filter((p) => p.kind === 'google' && p.visits > 1 && now - p.seen > 7 * DAY)

export function ago(ms: number, now: number) {
  const m = Math.floor((now - ms) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const d = dayOf(now) - dayOf(ms)
  if (d === 0) return `${Math.floor(m / 60)} h ago`
  return d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : dateText(ms)
}
export const dateText = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const timeText = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const dayText = (d: number) => new Date(`${dayKey(d)}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
export const shortDay = (d: number) => new Date(`${dayKey(d)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const lasting = (secs: number) => { const m = Math.round(secs / 60); return m < 1 ? 'under a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` }

/** A spreadsheet file. Cells that a spreadsheet would run as a formula are made harmless. */
export function csv(head: string[], lines: (string | number)[][]) {
  const cell = (v: string | number) => { const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return '\ufeff' + [head, ...lines].map((l) => l.map(cell).join(',')).join('\r\n')
}

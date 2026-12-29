import type { DayLog, GameState, Word, WordProgress } from './types'
import { grammar, topics, topicsOf, words, wordsOf } from './data'
import { dayKey, dayNumber } from './time'

/** Days until the next review for each box. Box 6 counts as known. */
export const INTERVALS = [0, 1, 2, 4, 8, 16, 35]
export const MAX_BOX = 6
export const KNOWN_BOX = 5

export const fresh = (): GameState => ({
  version: 1, started: false, name: '', goal: 10, startUnit: 1, sound: true, music: false, autoplay: true, slow: false, board: false, activity: true, activityAt: 0,
  xp: 0, berries: 0, streak: 0, bestStreak: 0, streakDay: 0, freezes: 1,
  words: {}, lessons: {}, days: {}, owned: [], outfit: {}, badges: {}, best: {}, updatedAt: 0,
})

export function advance(p: WordProgress | undefined, right: boolean, day: number): WordProgress {
  if (!p) return { box: 1, due: day + INTERVALS[1], right: right ? 1 : 0, wrong: right ? 0 : 1, since: day }
  if (!right) return { ...p, box: 1, due: day + INTERVALS[1], wrong: p.wrong + 1 }
  // Practising a word before it is due keeps it fresh but does not push it further away.
  if (p.due > day) return { ...p, right: p.right + 1 }
  const box = Math.min(MAX_BOX, p.box + 1)
  return { ...p, box, due: day + INTERVALS[box], right: p.right + 1 }
}

export const emptyDay = (): DayLog => ({ new: 0, reviews: 0, xp: 0 })
export const today = (s: GameState, day = dayNumber()): DayLog => s.days[dayKey(day)] ?? emptyDay()
export const learnedCount = (s: GameState) => Object.keys(s.words).length
export const knownCount = (s: GameState) => Object.values(s.words).filter((w) => w.box >= KNOWN_BOX).length

/** The learning queue: from the chosen starting town to the end, then back to what was skipped. */
export function nextWords(s: GameState, n: number): Word[] {
  const order = [...words.filter((w) => w.unit >= s.startUnit), ...words.filter((w) => w.unit < s.startUnit)]
  return order.filter((w) => !s.words[w.id]).slice(0, n)
}
export const remainingToday = (s: GameState, day = dayNumber()) =>
  Math.min(Math.max(0, s.goal - today(s, day).new), words.length - learnedCount(s))

export function dueWords(s: GameState, day = dayNumber()): Word[] {
  return words.filter((w) => s.words[w.id] && s.words[w.id].due <= day)
    .sort((a, b) => s.words[a.id].due - s.words[b.id].due || s.words[a.id].box - s.words[b.id].box)
}

/** Counts a reached goal towards the streak. Missed days are covered by freezes when there are enough. */
export function extendStreak(s: GameState, day: number): Pick<GameState, 'streak' | 'bestStreak' | 'streakDay' | 'freezes'> {
  if (s.streakDay >= day) return s
  const missed = s.streakDay ? day - s.streakDay - 1 : 0
  const saved = missed > 0 && s.streak > 0 && missed <= s.freezes
  const streak = missed === 0 || saved ? s.streak + 1 : 1
  return { streak, bestStreak: Math.max(s.bestStreak, streak), streakDay: day, freezes: saved ? s.freezes - missed : s.freezes }
}
/** The streak to show: it is gone once more days were missed than there are freezes. */
export const liveStreak = (s: GameState, day = dayNumber()) => (s.streak && day - s.streakDay - 1 <= s.freezes ? s.streak : 0)

export const levelOf = (xp: number) => Math.floor(Math.sqrt(xp / 50)) + 1
export const xpFor = (level: number) => 50 * (level - 1) ** 2
export const ranks = [
  { from: 1, lv: 'Sēkla', en: 'Seed', emoji: '🌰' }, { from: 3, lv: 'Asns', en: 'Sprout', emoji: '🌱' },
  { from: 6, lv: 'Lapa', en: 'Leaf', emoji: '🍃' }, { from: 9, lv: 'Puķe', en: 'Flower', emoji: '🌼' },
  { from: 13, lv: 'Krūms', en: 'Bush', emoji: '🌿' }, { from: 18, lv: 'Koks', en: 'Tree', emoji: '🌳' }, { from: 24, lv: 'Mežs', en: 'Forest', emoji: '🌲' },
]
export const rankOf = (level: number) => ranks.findLast((r) => level >= r.from)!

export const topicDone = (s: GameState, id: string) => {
  const t = topics.find((x) => x.id === id)!
  return t.words.filter((w) => s.words[w]).length / t.words.length
}
export function unitProgress(s: GameState, unit: number) {
  const ws = wordsOf(unit)
  const learned = ws.filter((w) => s.words[w.id]).length
  const lessonIds = [...grammar.filter((g) => g.unit === unit).map((g) => g.id), `d${unit}`, `c${unit}`]
  const done = lessonIds.filter((id) => s.lessons[id]).length
  return { learned, total: ws.length, share: (learned / ws.length) * 0.7 + (done / lessonIds.length) * 0.3, stamp: !!s.lessons[`c${unit}`] }
}
/** Where the hedgehog stands on the map: the town of the next new word. */
export const currentUnit = (s: GameState) => nextWords(s, 1)[0]?.unit ?? 12

export type Stop = { kind: 'words' | 'grammar' | 'dialogue' | 'challenge'; id: string; lv: string; en: string; emoji: string; done: number }
export function stopsOf(s: GameState, unit: number): Stop[] {
  const lesson = (id: string) => (s.lessons[id] ? 1 : 0)
  const w: Stop[] = topicsOf(unit).map((t) => ({ kind: 'words', id: t.id, lv: t.lv, en: t.en, emoji: t.emoji, done: topicDone(s, t.id) }))
  const g: Stop[] = grammar.filter((x) => x.unit === unit).map((x) => ({ kind: 'grammar', id: x.id, lv: x.lv, en: x.en, emoji: x.emoji, done: lesson(x.id) }))
  return [
    w[0], w[1], g[0], w[2], w[3], g[1], w[4], w[5],
    { kind: 'dialogue', id: `d${unit}`, lv: 'Saruna', en: 'Conversation', emoji: '💬', done: lesson(`d${unit}`) },
    { kind: 'challenge', id: `c${unit}`, lv: 'Pārbaudījums', en: 'Town challenge', emoji: '🏅', done: lesson(`c${unit}`) },
  ]
}

/** Joins progress from two devices without losing anything from either. */
export function merge(a: GameState, b: GameState): GameState {
  const [older, newer] = a.updatedAt <= b.updatedAt ? [a, b] : [b, a]
  const out: GameState = { ...older, ...newer, words: { ...older.words }, lessons: { ...older.lessons }, days: { ...older.days }, best: { ...older.best } }
  for (const [id, w] of Object.entries(newer.words)) {
    const o = out.words[id]
    out.words[id] = !o || w.right + w.wrong >= o.right + o.wrong ? w : o
  }
  for (const [id, l] of Object.entries(newer.lessons)) {
    const o = out.lessons[id]
    out.lessons[id] = !o || l.stars >= o.stars ? l : o
  }
  for (const [k, d] of Object.entries(newer.days)) {
    const o = out.days[k] ?? emptyDay()
    out.days[k] = { new: Math.max(o.new, d.new), reviews: Math.max(o.reviews, d.reviews), xp: Math.max(o.xp, d.xp) }
  }
  for (const [k, v] of Object.entries(newer.best)) out.best[k] = Math.max(out.best[k] ?? 0, v)
  const streaky = a.streakDay === b.streakDay ? (a.streak >= b.streak ? a : b) : a.streakDay > b.streakDay ? a : b
  return {
    ...out,
    // The newest progress must not switch sharing back on: only a later choice may.
    ...(a.activityAt === b.activityAt ? { activity: a.activity && b.activity } : { activity: (a.activityAt > b.activityAt ? a : b).activity, activityAt: Math.max(a.activityAt, b.activityAt) }),
    started: a.started || b.started, xp: Math.max(a.xp, b.xp), bestStreak: Math.max(a.bestStreak, b.bestStreak),
    streak: streaky.streak, streakDay: streaky.streakDay, freezes: streaky.freezes,
    owned: [...new Set([...a.owned, ...b.owned])], badges: { ...newer.badges, ...older.badges },
  }
}

/** Accepts saved data only when it has the right shape; fills in anything a newer version added. */
export function parseState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<GameState>
  const base = fresh()
  if (r.version !== 1) return null
  for (const k of Object.keys(base) as (keyof GameState)[]) {
    if (r[k] === undefined) continue
    if (typeof r[k] !== typeof base[k] || Array.isArray(r[k]) !== Array.isArray(base[k]) || r[k] === null) return null
  }
  const s = { ...base, ...r }
  s.goal = Math.min(50, Math.max(1, Math.round(s.goal) || 10))
  s.name = s.name.slice(0, 24)
  const ok = new Set(words.map((w) => w.id))
  s.words = Object.fromEntries(Object.entries(s.words).filter(([id, p]) => ok.has(id) && p && Number.isFinite(p.box) && Number.isFinite(p.due)))
  return s
}

import { create } from 'zustand'
import type { GameState, Outfit } from './types'
import { advance, emptyDay, extendStreak, fresh, levelOf, parseState, remainingToday } from './progress'
import { dayKey, dayNumber } from './time'
import { newBadges, type Badge } from './badges'
import { shopItem } from './shop'
import { track } from './track'

const KEY = 'ezilingo'
function load(): GameState {
  try {
    const s = parseState(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
    if (s) return s
  } catch { /* unreadable or blocked storage: start fresh */ }
  return fresh()
}

interface Extra {
  /** badges earned since they were last shown */
  toast: Badge[]
  goalReached: boolean
}
export const useGame = create<GameState & Extra>(() => ({ ...load(), toast: [], goalReached: false }))

export function snapshot(): GameState {
  const { toast: _t, goalReached: _g, ...s } = useGame.getState()
  return s
}
let saveFailed = false
export const storageWorks = () => !saveFailed

/** Every change goes through here: saves, stamps the time and checks for new badges. */
export function update(change: (s: GameState) => Partial<GameState>, touch = true) {
  const before = snapshot()
  let next: GameState = { ...before, ...change(before) }
  if (touch) next.updatedAt = Date.now()
  const earned = newBadges(next)
  if (earned.length) {
    if (touch) earned.forEach((b) => track('badge', b.id))
    const day = dayNumber()
    next = { ...next, badges: { ...next.badges, ...Object.fromEntries(earned.map((b) => [b.id, day])) }, berries: next.berries + earned.length * 15 }
  }
  useGame.setState((s) => ({ ...next, toast: earned.length ? [...s.toast, ...earned] : s.toast }))
  try { localStorage.setItem(KEY, JSON.stringify(next)); saveFailed = false } catch { saveFailed = true }
}
export const replaceState = (s: GameState) => update(() => s, false)
export const resetState = () => { useGame.setState({ ...fresh(), toast: [], goalReached: false }); update(() => ({})) }
/** Starting over keeps the choice about sharing. */
export const startOver = () => { const { activity, activityAt } = snapshot(); resetState(); update(() => ({ activity, activityAt })) }
export const setSharing = (activity: boolean) => update(() => ({ activity, activityAt: Date.now() }))
export const clearToast = () => useGame.setState((s) => ({ toast: s.toast.slice(1) }))
export const clearGoal = () => useGame.setState({ goalReached: false })

function log(s: GameState, add: { new?: number; reviews?: number; xp?: number }, day: number) {
  const d = s.days[dayKey(day)] ?? emptyDay()
  return { ...s.days, [dayKey(day)]: { new: d.new + (add.new ?? 0), reviews: d.reviews + (add.reviews ?? 0), xp: d.xp + (add.xp ?? 0) } }
}

export function earn(xp: number, berries: number) {
  const before = levelOf(snapshot().xp)
  if (levelOf(snapshot().xp + xp) > before) track('level', undefined, levelOf(snapshot().xp + xp))
  update((s) => ({ xp: s.xp + xp, berries: s.berries + berries, days: log(s, { xp }, dayNumber()) }))
}
/** Saves the result for one word. Learning the last word of the day's amount completes the goal. */
export function recordWord(id: string, right: boolean) {
  const day = dayNumber()
  let reached = false
  update((s) => {
    const isNew = !s.words[id]
    const left = remainingToday(s, day)
    const wasDue = !isNew && s.words[id].due <= day
    const next: Partial<GameState> = {
      words: { ...s.words, [id]: advance(s.words[id], right, day) },
      days: log(s, { new: isNew ? 1 : 0, reviews: wasDue ? 1 : 0 }, day),
    }
    if (isNew && left === 1) {
      reached = s.streakDay < day
      Object.assign(next, extendStreak(s, day))
      if (reached) next.berries = s.berries + 20
    }
    return next
  })
  if (reached) { track('goal', undefined, snapshot().goal); useGame.setState({ goalReached: true }) }
}
export function finishLesson(id: string, stars: number) {
  update((s) => ({ lessons: { ...s.lessons, [id]: { stars: Math.max(stars, s.lessons[id]?.stars ?? 0), day: dayNumber() } } }))
}
/** Returns true when this is a new best score. */
export function recordScore(game: string, score: number) {
  track('score', game, score)
  const better = score > (snapshot().best[game] ?? 0)
  if (better) update((s) => ({ best: { ...s.best, [game]: score } }))
  return better
}
export function buy(id: string) {
  const item = shopItem(id)
  if (snapshot().berries >= item.price) track('buy', id)
  update((s) => {
    if (s.berries < item.price) return {}
    if (item.slot === 'freeze') return s.freezes >= 3 ? {} : { berries: s.berries - item.price, freezes: s.freezes + 1 }
    if (s.owned.includes(id)) return {}
    return { berries: s.berries - item.price, owned: [...s.owned, id], outfit: { ...s.outfit, [item.slot]: id } }
  })
}
export function wear(slot: keyof Outfit, id?: string) { update((s) => ({ outfit: { ...s.outfit, [slot]: id } })) }

/** Changing the daily amount. If today's words already reach the new amount, the day counts. */
export function setGoal(goal: number) {
  const day = dayNumber()
  if (goal !== snapshot().goal) track('aim', undefined, goal)
  update((s) => ({ goal, ...((s.days[dayKey(day)]?.new ?? 0) >= goal && s.streakDay < day ? { ...extendStreak(s, day), berries: s.berries + 20 } : {}) }))
}

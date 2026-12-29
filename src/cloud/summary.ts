import type { GameState } from '../lib/types'
import { currentUnit, knownCount, learnedCount, levelOf } from '../lib/progress'

/** What the owner sees about how far someone is. */
export const summaryOf = (s: GameState) => ({
  words: learnedCount(s), known: knownCount(s), xp: s.xp, level: levelOf(s.xp), berries: s.berries, goal: s.goal, unit: currentUnit(s),
  streak: s.streak, bestStreak: s.bestStreak, streakDay: s.streakDay, freezes: s.freezes,
  lessons: Object.keys(s.lessons).filter((k) => !/^c\d+$/.test(k)).length, stamps: Object.keys(s.lessons).filter((k) => /^c\d+$/.test(k)).length, badges: Object.keys(s.badges).length,
})

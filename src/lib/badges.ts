import type { GameState } from './types'
import { KNOWN_BOX } from './progress'

/** Each badge is a traditional Latvian sign, drawn on a small grid (see ui/Sign.tsx). */
export interface Badge { id: string; sign: string; lv: string; en: string; meaning: string; how: string; value: (s: GameState) => number; goal: number }
const learned = (s: GameState) => Object.keys(s.words).length
const count = (s: GameState, prefix: string) => Object.keys(s.lessons).filter((k) => k.startsWith(prefix)).length

export const badges: Badge[] = [
  { id: 'words10', sign: 'dievs', lv: 'Dieva zīme', en: 'Sign of the sky', meaning: 'a roof and a good start', how: 'Learn 10 words', value: learned, goal: 10 },
  { id: 'streak3', sign: 'laima', lv: 'Laimas slotiņa', en: 'Laima’s broom', meaning: 'good luck', how: 'Reach your goal 3 days in a row', value: (s) => s.bestStreak, goal: 3 },
  { id: 'grammar3', sign: 'zigzag', lv: 'Māras līklocis', en: 'Mother Māra’s waves', meaning: 'water', how: 'Finish 3 grammar lessons', value: (s) => count(s, 'g-'), goal: 3 },
  { id: 'words100', sign: 'sun', lv: 'Saule', en: 'Sun', meaning: 'life and warmth', how: 'Learn 100 words', value: learned, goal: 100 },
  { id: 'talk3', sign: 'jumis', lv: 'Jumis', en: 'Double ear of grain', meaning: 'plenty, things in pairs', how: 'Finish 3 conversations', value: (s) => count(s, 'd'), goal: 3 },
  { id: 'streak7', sign: 'moon', lv: 'Mēness', en: 'Moon', meaning: 'the passing of time', how: 'Reach your goal 7 days in a row', value: (s) => s.bestStreak, goal: 7 },
  { id: 'stamp1', sign: 'cross', lv: 'Krusta zīme', en: 'Cross', meaning: 'protection on the road', how: 'Pass your first town challenge', value: (s) => count(s, 'c'), goal: 1 },
  { id: 'known50', sign: 'zalktis', lv: 'Zalktis', en: 'Grass snake', meaning: 'wisdom', how: 'Know 50 words by heart', value: (s) => Object.values(s.words).filter((w) => w.box >= KNOWN_BOX).length, goal: 50 },
  { id: 'words300', sign: 'tree', lv: 'Austras koks', en: 'Tree of dawn', meaning: 'the order of the world', how: 'Learn 300 words', value: learned, goal: 300 },
  { id: 'streak30', sign: 'usins', lv: 'Ūsiņš', en: 'Ūsiņš, keeper of horses', meaning: 'light and good journeys', how: 'Reach your goal 30 days in a row', value: (s) => s.bestStreak, goal: 30 },
  { id: 'grammar24', sign: 'mara', lv: 'Māras krusts', en: 'Māra’s cross', meaning: 'home and hearth', how: 'Finish all 24 grammar lessons', value: (s) => count(s, 'g-'), goal: 24 },
  { id: 'words870', sign: 'auseklis', lv: 'Auseklis', en: 'Morning star', meaning: 'light over darkness', how: 'Learn every word in the game', value: learned, goal: 870 },
]
export const newBadges = (s: GameState) => badges.filter((b) => !s.badges[b.id] && b.value(s) >= b.goal)

export type Pos = 'm' | 'f' | 'v' | 'adj' | 'adv' | 'num' | 'phr' | 'pron' | 'prep' | 'conj'

export interface Word {
  id: string
  topic: string
  unit: number
  lv: string
  en: string
  emoji: string
  pos: Pos
  ex: string
  exEn: string
  /** plural */
  pl?: string
  /** feminine partner */
  f?: string
  /** masculine partner */
  m?: string
  /** present tense: es, tu, viņš */
  forms?: string[]
}
export interface Topic { id: string; unit: number; lv: string; en: string; emoji: string; words: string[] }
export interface Pair { lv: string; en: string }
export interface GrammarPart { title: string; text: string; examples: Pair[]; table?: { head: string[]; rows: string[][] } }
export interface GapQuestion { text: string; answer: string; wrong: string[]; en: string; why: string }
export interface Grammar { id: string; unit: number; lv: string; en: string; emoji: string; big: string; parts: GrammarPart[]; questions: GapQuestion[] }
export interface DialogueLine extends Pair { by: 'me' | 'them'; wrong?: Pair[] }
export interface Dialogue { id: string; unit: number; lv: string; en: string; emoji: string; who: string; scene: string; lines: DialogueLine[] }
export interface Place { unit: number; name: string; inPlace: string; inPlaceEn: string; lv: string; en: string; about: string; fact: string }

export interface WordProgress {
  /** 1 = just learned … 6 = known for good */
  box: number
  /** day number when the next review is due */
  due: number
  right: number
  wrong: number
  /** day number of the first success */
  since: number
}
export interface DayLog { new: number; reviews: number; xp: number }
export interface Outfit { hat?: string; neck?: string; face?: string }
export interface GameState {
  version: 1
  started: boolean
  name: string
  goal: number
  startUnit: number
  sound: boolean
  music: boolean
  autoplay: boolean
  slow: boolean
  board: boolean
  /** may the owner see how the game is used on this device? */
  activity: boolean
  /** when that was last chosen (milliseconds), so the latest choice wins on every device */
  activityAt: number
  xp: number
  berries: number
  streak: number
  bestStreak: number
  /** last day number the daily goal was reached */
  streakDay: number
  freezes: number
  words: Record<string, WordProgress>
  lessons: Record<string, { stars: number; day: number }>
  days: Record<string, DayLog>
  owned: string[]
  outfit: Outfit
  badges: Record<string, number>
  /** best score per mini-game */
  best: Record<string, number>
  updatedAt: number
}

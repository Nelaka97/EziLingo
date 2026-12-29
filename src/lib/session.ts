import type { GapQuestion, Word } from './types'
import { grammarOf, words, wordsOf } from './data'
import { sample, shuffle, tokens } from './util'

export type Step =
  | { type: 'card'; word: Word }
  | { type: 'choose'; word: Word; ask: 'lv' | 'en' | 'audio'; options: Word[] }
  | { type: 'type'; word: Word }
  | { type: 'build'; word: Word; tiles: string[] }
  | { type: 'match'; words: Word[] }
  | { type: 'gap'; q: GapQuestion; pack: string; options: string[] }
export interface Queued { step: Step; /** the last question for this word in the session: saves the result */ final?: boolean; retry?: boolean }

const meaning = (w: Word) => w.en.toLowerCase()
/** Wrong options from the same topic and kind of word, never with the same meaning or picture. */
export function distractors(w: Word, n: number): Word[] {
  const fits = (x: Word) => x.id !== w.id && meaning(x) !== meaning(w) && x.emoji !== w.emoji
  const score = (x: Word) => (x.topic === w.topic ? 3 : 0) + (x.pos === w.pos ? 2 : 0) + (x.unit === w.unit ? 1 : 0) + Math.random() * 2.5
  const pool = words.filter(fits).map((x) => [score(x), x] as const).sort((a, b) => b[0] - a[0])
  const out: Word[] = []
  for (const [, x] of pool) {
    if (out.length === n) break
    if (!out.some((o) => meaning(o) === meaning(x) || o.emoji === x.emoji)) out.push(x)
  }
  return out
}
export const choose = (word: Word, ask: 'lv' | 'en' | 'audio'): Step => ({ type: 'choose', word, ask, options: shuffle([word, ...distractors(word, 3)]) })
export const canBuild = (w: Word) => { const n = tokens(w.ex).length; return n >= 3 && n <= 8 }
export function build(word: Word): Step {
  const own = tokens(word.ex)
  const have = new Set(own.map((t) => t.toLowerCase()))
  const extra = sample(distractors(word, 6).flatMap((d) => tokens(d.ex)).filter((t) => !have.has(t.toLowerCase()) && /^\p{Ll}/u.test(t)), own.length > 5 ? 1 : 2)
  return { type: 'build', word, tiles: shuffle([...own, ...extra]) }
}
export const canType = (w: Word) => w.lv.length <= 14
export const gap = (q: GapQuestion, pack: string): Step => ({ type: 'gap', q, pack, options: shuffle([q.answer, ...q.wrong]) })

/** New words: meet five, practise those five, then the next five. */
export function learnSession(list: Word[]): Queued[] {
  const out: Queued[] = []
  for (let i = 0; i < list.length; i += 5) {
    const group = list.slice(i, i + 5)
    group.forEach((word) => out.push({ step: { type: 'card', word } }))
    shuffle(group).forEach((w, k) => out.push({ step: choose(w, k % 2 ? 'audio' : 'lv') }))
    if (group.length >= 3) out.push({ step: { type: 'match', words: group } })
    shuffle(group).forEach((w, k) => out.push({ step: k % 3 === 0 && canBuild(w) ? build(w) : k % 3 === 1 && canType(w) ? { type: 'type', word: w } : choose(w, 'en'), final: true }))
  }
  return out
}
/** Reviews get harder as a word is remembered longer. */
export function reviewSession(list: Word[], box: (w: Word) => number): Queued[] {
  return shuffle(list).map((w) => {
    const b = box(w)
    const step: Step = b <= 1 ? choose(w, 'lv') : b === 2 ? choose(w, Math.random() < 0.5 ? 'en' : 'audio')
      : b === 3 && canBuild(w) ? build(w) : canType(w) ? { type: 'type', word: w } : choose(w, 'en')
    return { step, final: true }
  })
}
export function challengeSession(unit: number): Queued[] {
  const ws = shuffle(wordsOf(unit))
  const builds = ws.filter(canBuild).slice(0, 3)
  const rest = ws.filter((w) => !builds.includes(w)).slice(0, 8)
  const gaps = grammarOf(unit).flatMap((g) => sample(g.questions, 2).map((q) => gap(q, g.id)))
  const asks = ['lv', 'en', 'audio'] as const
  return shuffle([...builds.map(build), ...rest.map((w, i) => choose(w, asks[i % 3])), ...gaps]).map((step) => ({ step }))
}
export const starsFor = (share: number) => (share >= 0.95 ? 3 : share >= 0.8 ? 2 : 1)
export const sentenceSession = (list: Word[]): Queued[] => sample(list.filter(canBuild), 8).map((w) => ({ step: build(w) }))

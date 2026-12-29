import wordsJson from '../data/words.json'
import topicsJson from '../data/topics.json'
import grammarJson from '../data/grammar.json'
import dialoguesJson from '../data/dialogues.json'
import placesJson from '../data/places.json'
import type { Dialogue, Grammar, Place, Topic, Word } from './types'

export const words = wordsJson as unknown as Word[]
export const topics = topicsJson as Topic[]
export const grammar = grammarJson as Grammar[]
export const dialogues = dialoguesJson as Dialogue[]
export const places = placesJson as Place[]

export const wordById = new Map(words.map((w) => [w.id, w]))
export const topicById = new Map(topics.map((t) => [t.id, t]))
export const topicsOf = (unit: number) => topics.filter((t) => t.unit === unit)
export const grammarOf = (unit: number) => grammar.filter((g) => g.unit === unit)
export const dialogueOf = (unit: number) => dialogues.find((d) => d.unit === unit)!
export const wordsOf = (unit: number) => words.filter((w) => w.unit === unit)
export const place = (unit: number) => places[unit - 1]
export const packOf = (w: Word) => `w-${w.topic}`

export const posName: Record<Word['pos'], string> = {
  m: 'masculine noun', f: 'feminine noun', v: 'verb', adj: 'adjective', adv: 'adverb', num: 'number',
  phr: 'phrase', pron: 'pronoun', prep: 'preposition', conj: 'connecting word',
}

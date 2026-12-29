import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dialogues, grammar, places, topics, words, wordById } from './data'
import { advance, dueWords, extendStreak, fresh, liveStreak, merge, nextWords, parseState, remainingToday, stopsOf } from './progress'
import { build, challengeSession, distractors, learnSession, reviewSession } from './session'
import { checkTyping, strip, tokens } from './util'
import { dayNumber, mondayOf, weekday } from './time'
import { badges } from './badges'
import { spoken } from './spoken'
import { clockWords, numberWords } from './numbers'

const clips = (pack: string): Record<string, [number, number]> => {
  const b = readFileSync(`public/audio/${pack}.bin`)
  const n = b.readUInt32LE(0)
  const head = JSON.parse(b.subarray(4, 4 + n).toString('utf8'))
  for (const [off, len] of Object.values(head) as [number, number][]) if (len < 900 || 4 + n + off + len > b.length) throw new Error(`bad clip in ${pack}`)
  return head
}

describe('course content', () => {
  it('has 12 towns with 6 topics, 2 grammar lessons and a conversation each', () => {
    expect(places).toHaveLength(12)
    for (const p of places) {
      expect(topics.filter((t) => t.unit === p.unit)).toHaveLength(6)
      expect(grammar.filter((g) => g.unit === p.unit)).toHaveLength(2)
      expect(dialogues.filter((d) => d.unit === p.unit)).toHaveLength(1)
      expect(stopsOf(fresh(), p.unit).every(Boolean)).toBe(true)
    }
  })
  it('gives every word an English meaning and a translated example', () => {
    for (const w of words) { expect(w.en && w.ex && w.exEn && w.emoji, w.lv).toBeTruthy(); expect(wordById.get(w.id)).toBe(w) }
    expect(badges.find((b) => b.id === 'words870')!.goal).toBe(words.length)
  })
  it('has a recording for everything it speaks', () => {
    for (const t of topics) {
      const c = clips(`w-${t.id}`)
      for (const id of t.words) { expect(c[id], id).toBeTruthy(); expect(c[wordById.get(id)!.ex], id).toBeTruthy() }
    }
    for (const g of grammar) {
      const c = clips(g.id)
      for (const p of g.parts) for (const e of p.examples) expect(c[strip(e.lv)], e.lv).toBeTruthy()
      for (const q of g.questions) expect(c[spoken(q.text, q.answer)], q.text).toBeTruthy()
    }
    for (const d of dialogues) { const c = clips(d.id); for (const l of d.lines) expect(c[l.lv], l.lv).toBeTruthy() }
    const n = clips('numbers')
    for (let i = 0; i <= 100; i++) expect(n[numberWords(i)], String(i)).toBeTruthy()
    const c = clips('clock')
    for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) expect(c[clockWords(h, m)], `${h}:${m}`).toBeTruthy()
    expect([clockWords(6, 30), clockWords(12, 30), clockWords(7, 25)]).toEqual(['pusseptiņi', 'pusviens', 'septiņi un divdesmit piecas minūtes'])
  })
})

describe('spaced repetition', () => {
  it('moves a word up when due and back to the start when missed', () => {
    let p = advance(undefined, true, 100)
    expect(p).toMatchObject({ box: 1, due: 101 })
    p = advance(p, true, 101)
    expect(p).toMatchObject({ box: 2, due: 103 })
    expect(advance(p, true, 102)).toMatchObject({ box: 2, due: 103 })
    expect(advance(p, false, 103)).toMatchObject({ box: 1, due: 104, wrong: 1 })
  })
  it('gives exactly the chosen amount of words and then stops', () => {
    const s = { ...fresh(), goal: 10 }
    expect(nextWords(s, remainingToday(s, 5))).toHaveLength(10)
    for (const w of nextWords(s, 4)) s.words[w.id] = advance(undefined, true, 5)
    s.days = { '1970-01-06': { new: 4, reviews: 0, xp: 0 } }
    expect(remainingToday(s, 5)).toBe(6)
    expect(remainingToday(s, 6)).toBe(10)
    expect(dueWords(s, 5)).toHaveLength(0)
    expect(dueWords(s, 6)).toHaveLength(4)
  })
  it('starts from the chosen town and comes back for the rest', () => {
    const s = { ...fresh(), startUnit: 12 }
    expect(nextWords(s, 1)[0].unit).toBe(12)
    expect(nextWords(s, 100).at(-1)!.unit).toBe(1)
  })
})

describe('streak', () => {
  const s = { ...fresh(), streak: 4, bestStreak: 4, streakDay: 10, freezes: 1 }
  it('grows on the next day, once per day', () => {
    expect(extendStreak(s, 11)).toMatchObject({ streak: 5, streakDay: 11, freezes: 1 })
    expect(extendStreak(s, 10)).toMatchObject({ streak: 4 })
  })
  it('uses a day off for one missed day and restarts after more', () => {
    expect(extendStreak(s, 12)).toMatchObject({ streak: 5, freezes: 0 })
    expect(extendStreak(s, 13)).toMatchObject({ streak: 1, freezes: 1, bestStreak: 4 })
    expect(liveStreak(s, 12)).toBe(4)
    expect(liveStreak(s, 13)).toBe(0)
  })
})

describe('saving', () => {
  it('joins two devices without losing progress', () => {
    const w = (n: number) => ({ box: n, due: 9, right: n, wrong: 0, since: 1 })
    const a = { ...fresh(), updatedAt: 1, xp: 50, words: { labdien: w(3), kas: w(1) }, owned: ['sun'], streak: 5, streakDay: 9 }
    const b = { ...fresh(), updatedAt: 2, xp: 20, goal: 15, words: { labdien: w(1), kur: w(2) }, owned: ['bow'], streak: 1, streakDay: 4 }
    for (const m of [merge(a, b), merge(b, a)]) {
      expect(m).toMatchObject({ xp: 50, goal: 15, streak: 5, words: { labdien: w(3), kas: w(1), kur: w(2) } })
      expect(m.owned.sort()).toEqual(['bow', 'sun'])
    }
  })
  it('refuses broken files and drops unknown words', () => {
    expect(parseState({ hello: 1 })).toBeNull()
    expect(parseState({ version: 1, words: 'x' })).toBeNull()
    expect(parseState(null)).toBeNull()
    const ok = parseState({ version: 1, goal: 999, words: { nope: { box: 1, due: 1 }, kas: { box: 2, due: 3, right: 1, wrong: 0, since: 1 } } })!
    expect(ok.goal).toBe(50)
    expect(Object.keys(ok.words)).toEqual(['kas'])
  })
})

describe('exercises', () => {
  it('never offers two right answers', () => {
    for (const w of words) {
      const d = distractors(w, 3)
      expect(d).toHaveLength(3)
      expect(new Set([w, ...d].map((x) => x.en)).size).toBe(4)
    }
  })
  it('asks about every new word and saves each one once', () => {
    const list = words.slice(0, 13)
    const q = learnSession(list)
    expect(q.filter((x) => x.step.type === 'card')).toHaveLength(13)
    const finals = q.filter((x) => x.final).map((x) => 'word' in x.step && x.step.word.id)
    expect(finals.sort()).toEqual(list.map((w) => w.id).sort())
    expect(reviewSession(list, () => 3)).toHaveLength(13)
    expect(challengeSession(4)).toHaveLength(15)
  })
  it('builds sentences from their own words', () => {
    for (const w of words) { const s = build(w); if (s.type === 'build') for (const t of tokens(w.ex)) expect(s.tiles).toContain(t) }
  })
  it('accepts typing without the Latvian marks, but says so', () => {
    expect(checkTyping(' Paldies! ', 'paldies')).toBe('exact')
    expect(checkTyping('ludzu', 'lūdzu')).toBe('marks')
    expect(checkTyping('ludza', 'lūdzu')).toBe('wrong')
  })
})

describe('calendar', () => {
  it('counts days in local time and weeks from Monday', () => {
    const n = dayNumber(new Date(2026, 11, 29, 23, 59))
    expect(weekday(n)).toBe(1)
    expect(dayNumber(new Date(2026, 11, 30, 0, 1))).toBe(n + 1)
    expect(weekday(mondayOf(n))).toBe(0)
  })
})

// Turns the plain-text course files in content/ into src/data/*.json.
// Edit the text files, then run: npm run content
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => readFileSync(path.join(root, 'content', f), 'utf8').split('\n').map((l) => l.trim())
const cells = (s) => s.split('|').map((c) => c.trim())
const fail = (msg) => { throw new Error(msg) }

// ---------- words ----------
const topics = []
const words = []
const seen = new Set()
for (const file of readdirSync(path.join(root, 'content/words')).sort()) {
  const unit = Number(file.slice(1, 3))
  let topic
  for (const line of read(`words/${file}`)) {
    if (!line) continue
    if (line.startsWith('## ')) {
      const [id, lv, en, emoji] = cells(line.slice(3))
      topic = { id, unit, lv, en, emoji, words: [] }
      topics.push(topic)
      continue
    }
    const c = cells(line)
    if (c.length !== 7) fail(`${file}: expected 7 columns: ${line}`)
    const [lv, en, emoji, pos, forms, ex, exEn] = c
    if (seen.has(lv)) fail(`duplicate word ${lv}`)
    seen.add(lv)
    const w = { id: lv, topic: topic.id, unit, lv, en, emoji, pos, ex, exEn }
    if (pos === 'v') { if (forms) w.forms = forms.split(',').map((x) => x.trim()) }
    else for (const part of forms.split(';').filter(Boolean)) {
      const [k, v] = part.split('=').map((x) => x.trim())
      w[k] = v
    }
    words.push(w)
    topic.words.push(lv)
  }
}

// ---------- grammar ----------
const grammar = []
let g
for (const line of read('grammar.txt')) {
  if (!line) continue
  if (line.startsWith('# ')) {
    const [id, unit, lv, en, emoji] = cells(line.slice(2))
    g = { id, unit: Number(unit), lv, en, emoji, big: '', parts: [], questions: [] }
    grammar.push(g)
    continue
  }
  const i = line.indexOf(':')
  const key = line.slice(0, i)
  const val = line.slice(i + 1).trim()
  const part = g.parts.at(-1)
  if (key === 'big') g.big = val
  else if (key === 'part') { const [title, text] = cells(val); g.parts.push({ title, text, examples: [] }) }
  else if (key === 'table') part.table = { head: cells(val), rows: [] }
  else if (key === 'row') part.table.rows.push(cells(val))
  else if (key === 'ex') { const [lv, en] = cells(val); part.examples.push({ lv, en }) }
  else if (key === 'q') {
    const [text, answer, wrong, en, why] = cells(val)
    if (!why || !text.includes('___')) fail(`bad question: ${line}`)
    g.questions.push({ text, answer, wrong: wrong.split(',').map((x) => x.trim()), en, why })
  } else fail(`unknown key ${key}`)
}

// ---------- dialogues ----------
const dialogues = []
let d
for (const line of read('dialogues.txt')) {
  if (!line) continue
  if (line.startsWith('# ')) {
    const [id, unit, lv, en, emoji, who] = cells(line.slice(2))
    d = { id, unit: Number(unit), lv, en, emoji, who, scene: '', lines: [] }
    dialogues.push(d)
  } else if (line.startsWith('scene:')) d.scene = line.slice(6).trim()
  else {
    const options = line.slice(2).split('||').map((o) => { const [lv, en] = cells(o); return { lv, en } })
    d.lines.push(line.startsWith('A:') ? { by: 'them', ...options[0] } : { by: 'me', ...options[0], wrong: options.slice(1) })
  }
}

// ---------- places ----------
const places = read('places.txt').filter(Boolean).map((l) => {
  const [unit, name, inPlace, inPlaceEn, lv, en, about, fact] = cells(l)
  return { unit: Number(unit), name, inPlace, inPlaceEn, lv, en, about, fact }
})

const out = { words, topics, grammar, dialogues, places }
for (const [name, data] of Object.entries(out)) writeFileSync(path.join(root, 'src/data', `${name}.json`), JSON.stringify(data))
console.log(`${words.length} words, ${topics.length} topics, ${grammar.length} grammar lessons, ${grammar.reduce((n, x) => n + x.questions.length, 0)} questions, ${dialogues.length} dialogues, ${places.length} places`)

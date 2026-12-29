import { useDeferredValue, useMemo, useState } from 'react'
import type { Word } from '../lib/types'
import { grammar, packOf, place, places, topicById, topics, wordById, words } from '../lib/data'
import { KNOWN_BOX, knownCount, learnedCount } from '../lib/progress'
import { useGame } from '../lib/store'
import { withoutMarks } from '../lib/util'
import { Btn, Dialog, LinkBtn, Picture, Speak, Stars } from '../ui/bits'
import { lookVars } from '../ui/Scene'
import { GrammarPages } from './Lessons'
import { WordFacts } from './Player'

const steps = ['New', 'Just met', 'Met', 'Familiar', 'Nearly known', 'Known', 'Known by heart']
const Strength = ({ box }: { box: number }) => <span className="strength" role="img" aria-label={steps[box]} title={steps[box]}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={box >= i ? 'on' : ''} />)}</span>

export function Words() {
  const s = useGame()
  const [find, setFind] = useState('')
  const [unit, setUnit] = useState(0)
  const [show, setShow] = useState<'all' | 'mine' | 'known' | 'new'>('all')
  const [open, setOpen] = useState<Word>()
  const q = withoutMarks(useDeferredValue(find))
  const list = useMemo(() => words.filter((w) => {
    const p = s.words[w.id]
    if (unit && w.unit !== unit) return false
    if (show === 'mine' && !p) return false
    if (show === 'known' && !(p?.box >= KNOWN_BOX)) return false
    if (show === 'new' && p) return false
    return !q || withoutMarks(w.lv).includes(q) || w.en.toLowerCase().includes(q) || [w.pl, w.f, ...(w.forms ?? [])].some((f) => f && withoutMarks(f).includes(q))
  }), [q, unit, show, s.words])
  const shown = topics.map((t) => ({ t, ws: list.filter((w) => w.topic === t.id) })).filter((x) => x.ws.length)
  return (
    <main className="page">
      <h1><span lang="lv">Vārdi</span> <small>Words</small></h1>
      <p className="lead">{learnedCount(s)} of {words.length} words learned, {knownCount(s)} known well.</p>
      <div className="filters">
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search in Latvian or English" aria-label="Search words" />
        <select value={unit} onChange={(e) => setUnit(Number(e.target.value))} aria-label="Town"><option value={0}>All towns</option>{places.map((p) => <option key={p.unit} value={p.unit}>{p.unit}. {p.en}</option>)}</select>
        <div className="seg" role="group" aria-label="Show">{([['all', 'All'], ['mine', 'Learned'], ['known', 'Known well'], ['new', 'Not yet']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}>{l}</button>)}</div>
      </div>
      {!shown.length && <p className="empty">{q ? `No word matches “${find}”. Check the spelling or choose “All”.` : show === 'known' ? 'Words arrive here after five good reviews.' : show === 'mine' ? 'Your learned words will appear here. Start with today’s words on the map.' : 'You have learned all of these words.'}</p>}
      {shown.map(({ t, ws }) => (
        <section key={t.id} className="wtopic" style={lookVars(t.unit)}>
          <h2><Picture of={t.emoji} /> <span lang="lv">{t.lv}</span> <small>{t.en}</small></h2>
          <ul>{ws.map((w) => <li key={w.id} className={s.words[w.id] ? 'have' : ''}><button type="button" className="wbtn" onClick={() => setOpen(w)}><Picture of={w.emoji} /><span><b lang="lv">{w.lv}</b><span>{w.en}</span></span></button><Strength box={s.words[w.id]?.box ?? 0} /><Speak pack={packOf(w)} text={w.lv} /></li>)}</ul>
        </section>
      ))}
      {open && <Dialog title={open.lv} onClose={() => setOpen(undefined)}><div className="wordview" style={lookVars(open.unit)}>
        <Picture of={open.emoji} className="card-pic" /><p className="card-en">{open.en}</p><Speak pack={packOf(open)} text={open.lv} slow /><WordFacts w={open} />
        <div className="example"><Speak pack={packOf(open)} text={open.ex} /><p><b lang="lv">{open.ex}</b><br />{open.exEn}</p></div>
        <p className="hint">{topicById.get(open.topic)!.en}, {place(open.unit).name}. {steps[s.words[open.id]?.box ?? 0]}.</p>
      </div></Dialog>}
    </main>
  )
}

const letters: [string, string, string][] = [
  ['a', 'u in “cup”', 'acs'], ['ā', 'a in “father”', 'ābols'], ['b', 'b', 'brālis'], ['c', 'ts in “cats”', 'cukurs'], ['č', 'ch in “chair”', 'četri'], ['d', 'd', 'diena'],
  ['e', 'e in “bed” or a in “cat”', 'ezers'], ['ē', 'the same, but long', 'ēst'], ['f', 'f', 'filma'], ['g', 'g in “go”', 'galds'], ['ģ', 'soft, near “dy”', 'ģimene'], ['h', 'h, a little rough', 'hokejs'],
  ['i', 'i in “sit”', 'istaba'], ['ī', 'ee in “see”', 'īss'], ['j', 'y in “yes”', 'jūra'], ['k', 'k', 'kaķis'], ['ķ', 'soft, near “ty”', 'ķirsis'], ['l', 'l', 'lampa'],
  ['ļ', 'lli in “million”', 'ļoti'], ['m', 'm', 'māja'], ['n', 'n', 'nakts'], ['ņ', 'ny in “canyon”', 'ņemt'], ['o', 'wo in Latvian words, plain o in many borrowed ones', 'ola'], ['p', 'p', 'pils'],
  ['r', 'rolled r', 'roka'], ['s', 's', 'saule'], ['š', 'sh in “shoe”', 'šalle'], ['t', 't', 'tēvs'], ['u', 'u in “put”', 'upe'], ['ū', 'oo in “moon”', 'ūdens'], ['v', 'v', 'vējš'], ['z', 'z', 'ziema'], ['ž', 's in “measure”', 'žurnālists'],
]
const pairs: [string, string, string][] = [['ie', 'ea in “ear”, said quickly', 'iela'], ['ai', 'y in “my”', 'maize'], ['ei', 'ay in “day”', 'meita'], ['au', 'ow in “cow”', 'auss'], ['dz', 'ds in “beds”', 'dzintars'], ['dž', 'j in “jumper”', 'džemperis']]
export function Alphabet() {
  const row = ([l, hint, id]: [string, string, string]) => { const w = wordById.get(id)!; return <li key={l} className={/[āčēģīķļņšūž]/.test(l) ? 'special' : ''}><span className="letter" lang="lv">{l.length === 1 ? l.toUpperCase() : ''}{l}</span><span><small>{hint}</small><b lang="lv">{w.lv}</b> {w.en}</span><Speak pack={packOf(w)} text={w.lv} /></li> }
  return (
    <main className="page">
      <a className="link" href="#/grammar">All grammar</a>
      <h1><span lang="lv">Alfabēts</span> <small>The alphabet</small></h1>
      <p className="lead">Good news: Latvian is read almost exactly as it is written, and the stress is nearly always on the first syllable.</p>
      <div className="rules"><p><b>ā ē ī ū</b> The line makes the vowel long. It can change the meaning: Rīga is Riga, Rīgā is in Riga.</p><p><b>č š ž</b> The hook gives ch, sh and the s in “measure”.</p><p><b>ģ ķ ļ ņ</b> The small comma makes the letter soft, as if a quick y followed it.</p></div>
      <h2>33 letters</h2><ul className="letters">{letters.map(row)}</ul>
      <h2>Letters that work together</h2><ul className="letters">{pairs.map(row)}</ul>
    </main>
  )
}

export function GrammarList() {
  const s = useGame()
  const [open, setOpen] = useState<string>()
  const g = grammar.find((x) => x.id === open)
  return (
    <main className="page">
      <h1><span lang="lv">Gramatika</span> <small>Grammar</small></h1>
      <p className="lead">Latvian says with an ending what English says with a small word. Learn the five endings below and the rest falls into place.</p>
      <section className="cases" aria-label="The five endings">
        {[['Kas?', 'who, what', 'māja', 'galds', 'The basic form', 'g-gender'], ['Kā?', 'whose, of what', 'mājas', 'galda', 'Owner, amount, after no, pie, zem', 'g-gen'], ['Kam?', 'to whom', 'mājai', 'galdam', 'I have, I like, it hurts', 'g-have'], ['Ko?', 'whom, what', 'māju', 'galdu', 'The thing you see or buy, after ar, uz', 'g-acc'], ['Kur?', 'where', 'mājā', 'galdā', 'In, at, on', 'g-loc']].map(([q, en, f, m, use, id], i) => (
          <button key={q} type="button" onClick={() => setOpen(id)} className={`case case-${i}`}><b lang="lv">{q}</b><span>{en}</span><span className="case-f" lang="lv">{f}</span><span className="case-m" lang="lv">{m}</span><small>{use}</small></button>
        ))}
      </section>
      <a className="tile-link t-abc" href="#/alphabet"><span className="tile-n">Āā</span><span><b lang="lv">Alfabēts</b><br />33 letters and how to say them</span></a>
      {places.map((p) => <section key={p.unit} style={lookVars(p.unit)} className="glist"><h2>{p.unit}. {p.name} <small>{p.en}</small></h2><ul>{grammar.filter((x) => x.unit === p.unit).map((x) => (
        <li key={x.id}><Picture of={x.emoji} /><span><b lang="lv">{x.lv}</b><span>{x.en}</span></span>{s.lessons[x.id] && <Stars n={s.lessons[x.id].stars} />}<span className="glist-go"><Btn kind="plain" onClick={() => setOpen(x.id)}>Read</Btn><LinkBtn to={`/grammar/${x.id}`}>Practise</LinkBtn></span></li>
      ))}</ul></section>)}
      {g && <Dialog title={g.en} onClose={() => setOpen(undefined)}><div className="gview" style={lookVars(g.unit)}><p className="lead">{g.big}</p><GrammarPages id={g.id} /><LinkBtn to={`/grammar/${g.id}`} big>Practise this</LinkBtn></div></Dialog>}
    </main>
  )
}

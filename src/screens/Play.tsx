import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Word } from '../lib/types'
import { packOf, words as allWords } from '../lib/data'
import { hush, loadPack, say } from '../lib/audio'
import { distractors } from '../lib/session'
import { clockWords, numberWords } from '../lib/numbers'
import { currentUnit } from '../lib/progress'
import { earn, recordScore, snapshot, useGame } from '../lib/store'
import { sfx } from '../lib/sfx'
import { pick, plural, sample, shuffle } from '../lib/util'
import { leave } from '../lib/router'
import { Berry, Btn, Confetti, CountUp, Icon, Picture, Speak } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { lookVars, Scene } from '../ui/Scene'
import { pool } from './Lessons'

export const games = [
  { id: 'rain', lv: 'Ogu lietus', en: 'Berry rain', about: 'Catch the right word before it lands', emoji: '🫐', c: 9 },
  { id: 'memory', lv: 'Atmiņa', en: 'Memory', about: 'Find the pairs', emoji: '🃏', c: 4 },
  { id: 'sprint', lv: 'Minūte', en: 'One minute', about: 'True or not? As many as you can', emoji: '⚡', c: 11 },
  { id: 'gender', lv: 'Viņš vai viņa?', en: 'He or she?', about: 'Sort masculine and feminine words', emoji: '🧺', c: 2 },
  { id: 'numbers', lv: 'Skaitļi', en: 'Numbers', about: 'Hear a number, tap it in', emoji: '🔢', c: 7 },
  { id: 'clock', lv: 'Pulkstenis', en: 'The clock', about: 'What time is it?', emoji: '🕰️', c: 6 },
  { id: 'listen', lv: 'Klausies!', en: 'Listen!', about: 'Pick the word you hear', emoji: '🎧', c: 3 },
  { id: 'sentences', lv: 'Teikumi', en: 'Sentences', about: 'Put the words in order', emoji: '🧩', c: 10 },
]
export function Play() {
  const best = useGame((s) => s.best)
  return (
    <main className="page">
      <h1><span lang="lv">Spēles</span> <small>Games</small></h1>
      <p className="lead">Games use the words you have learned. Every right answer earns a berry for your hedgehog.</p>
      <ul className="games">{games.map((g) => <li key={g.id}><a href={`#/play/${g.id}`} className="game" style={lookVars(g.c)}><span className="game-pic"><Picture of={g.emoji} /></span><span className="game-text"><b lang="lv">{g.lv}</b><span>{g.en}</span><small>{g.about}</small></span>{best[g.id] ? <span className="game-best">Best {best[g.id]}</span> : null}</a></li>)}</ul>
    </main>
  )
}

/** Intro, game and score screen shared by the arcade games. */
function Shell({ id, how, children }: { id: string; how: string; children: (end: (score: number, line: string) => void) => ReactNode }) {
  const g = games.find((x) => x.id === id)!
  const [phase, setPhase] = useState<'intro' | 'play' | 'end'>('intro')
  const [result, setResult] = useState({ score: 0, line: '', best: false })
  const outfit = useGame((s) => s.outfit)
  const end = useCallback((score: number, line: string) => {
    hush()
    const best = recordScore(id, score)
    earn(Math.min(60, score), Math.min(20, Math.ceil(score / 5)))
    setResult({ score, line, best }); setPhase('end'); sfx.win()
  }, [id])
  return (
    <main className={`player arcade arcade-${id}`} style={lookVars(g.c)}>
      <header className="player-top"><button type="button" className="round" aria-label="Leave the game" onClick={() => leave('/play')}><Icon name="close" /></button><h1 className="arcade-title"><span lang="lv">{g.lv}</span></h1></header>
      {phase === 'intro' && <div className="summary"><span className="game-pic game-pic-big"><Picture of={g.emoji} /></span><h2><span lang="lv">{g.lv}</span></h2><p className="lead">{g.en}</p><p className="how">{how}</p><Btn big onClick={() => setPhase('play')}>Play</Btn></div>}
      {phase === 'play' && children(end)}
      {phase === 'end' && <div className="summary">{result.best && <Confetti />}<Hedgehog mood="cheer" size={190} outfit={outfit} /><p className="score"><CountUp to={result.score} /></p><p className="lead">{result.best ? 'Jauns rekords! A new record!' : 'Points'}</p><p>{result.line}</p><p className="gain"><Berry /> {plural(Math.min(20, Math.ceil(result.score / 5)), 'berry', 'berries')}</p><div className="row"><Btn kind="plain" onClick={() => leave('/play')}>Done</Btn><Btn big onClick={() => setPhase('play')}>Play again</Btn></div></div>}
    </main>
  )
}
/** Runs the newest version of a function every frame while mounted, with the elapsed seconds. */
function useFrame(f: (dt: number) => void) {
  const ref = useRef(f)
  ref.current = f
  useEffect(() => {
    let id = 0, last = performance.now()
    const loop = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; if (document.visibilityState === 'visible') ref.current(dt); id = requestAnimationFrame(loop) }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [])
}

// ---------- berry rain ----------
interface Drop { key: number; w: Word; lane: number; y: number; state: '' | 'hit' | 'bad' }
export const Rain = () => <Shell id="rain" how="An English word appears above the hedgehog. Tap the berry with the right Latvian word before it lands. You have three lives.">{(end) => <RainGame end={end} />}</Shell>
function RainGame({ end }: { end: (n: number, line: string) => void }) {
  const [list] = useState(pool)
  const g = useRef({ drops: [] as Drop[], target: null as Word | null, lives: 3, caught: 0, points: 0, combo: 0, key: 0, wait: 0, over: false })
  const [, draw] = useState(0)
  const wave = () => {
    const s = g.current
    const target = pick(list.filter((w) => w !== s.target))
    s.target = target
    s.drops = shuffle([target, ...distractors(target, 2)]).map((w, lane) => ({ key: ++s.key, w, lane, y: -0.1 - Math.random() * 0.22, state: '' }))
  }
  const lose = () => { const s = g.current; s.lives--; s.combo = 0; s.wait = 0.9; sfx.wrong(); if (s.target) { void say(packOf(s.target), s.target.lv); s.drops.forEach((d) => { if (d.w === s.target) d.state = 'hit' }) } }
  useFrame((dt) => {
    const s = g.current
    if (s.over) return
    if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) { if (s.lives <= 0) { s.over = true; end(s.points, `You caught ${plural(s.caught, 'berry', 'berries')}.`); return } wave() } }
    else if (!s.target) wave()
    else {
      const speed = 0.13 + Math.min(0.16, s.caught * 0.006)
      for (const d of s.drops) d.y += speed * dt
      if (s.drops.find((d) => d.w === s.target)!.y > 0.86) lose()
    }
    draw((n) => n + 1)
  })
  const tap = (d: Drop) => {
    const s = g.current
    if (s.wait > 0 || s.over || d.state) return
    if (d.w === s.target) { d.state = 'hit'; s.caught++; s.combo++; s.points += 2 + Math.min(3, Math.floor(s.combo / 4)); s.wait = 0.55; sfx.right(s.combo); void say(packOf(d.w), d.w.lv) } else { d.state = 'bad'; lose() }
  }
  const s = g.current
  return (
    <div className="rain">
      <Scene unit={currentUnit(snapshot())} />
      <div className="rain-hud"><span aria-label={`${s.lives} lives`}>{[0, 1, 2].map((i) => <span key={i} className={i < s.lives ? 'life' : 'life lost'}>❤</span>)}</span><b>{s.points}</b></div>
      {s.drops.map((d) => <button key={d.key} type="button" lang="lv" className={`drop ${d.state}`} style={{ left: `${(d.lane + 0.5) * 33.33}%`, transform: `translate(-50%, 0) translateY(calc(${d.y} * var(--fall)))` }} onPointerDown={() => tap(d)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') tap(d) }}>{d.w.lv}</button>)}
      <div className="rain-target"><Hedgehog size={104} mood={s.wait > 0 && s.combo ? 'cheer' : 'happy'} load={Math.min(10, s.caught)} outfit={useGame.getState().outfit} /><p aria-live="polite">{s.target && <><Picture of={s.target.emoji} /> <b>{s.target.en}</b></>}</p></div>
    </div>
  )
}

// ---------- memory ----------
export const Memory = () => <Shell id="memory" how="Turn over two cards at a time. Match each Latvian word with its meaning, in as few turns as you can.">{(end) => <MemoryGame end={end} />}</Shell>
function MemoryGame({ end }: { end: (n: number, line: string) => void }) {
  const [cards] = useState(() => { const t = sample(pool(), 6); return shuffle(t.flatMap((w) => [{ w, lv: true }, { w, lv: false }])) })
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const turns = useRef(0)
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || found.includes(cards[i].w.id)) return
    sfx.flip()
    const c = cards[i]
    if (c.lv) void say(packOf(c.w), c.w.lv)
    const now = [...open, i]
    setOpen(now)
    if (now.length < 2) return
    turns.current++
    if (cards[now[0]].w.id === c.w.id) {
      const f = [...found, c.w.id]
      setTimeout(() => { sfx.right(f.length); setFound(f); setOpen([]); if (f.length === 6) setTimeout(() => end(Math.max(10, 70 - (turns.current - 6) * 4), `All six pairs in ${plural(turns.current, 'turn')}.`), 900) }, 450)
    } else setTimeout(() => setOpen([]), 1150)
  }
  return <div className="memory">{cards.map((c, i) => {
    const up = open.includes(i) || found.includes(c.w.id)
    return <button key={i} type="button" className={`mem ${up ? 'up' : ''} ${found.includes(c.w.id) ? 'found' : ''}`} onClick={() => flip(i)} aria-label={up ? (c.lv ? c.w.lv : c.w.en) : `Card ${i + 1}, face down`}><span className="mem-in"><span className="mem-back" /><span className={`mem-front ${c.lv ? 'mem-lv' : ''}`} lang={c.lv ? 'lv' : undefined}>{up && (c.lv ? c.w.lv : <><Picture of={c.w.emoji} /><small>{c.w.en}</small></>)}</span></span></button>
  })}</div>
}

// ---------- timers ----------
function useCountdown(seconds: number, done: () => void) {
  const left = useRef(seconds)
  const [n, setN] = useState(seconds)
  const over = useRef(false)
  useFrame((dt) => { if (over.current) return; left.current -= dt; const c = Math.ceil(left.current); if (c !== n) { setN(c); if (c <= 5 && c > 0) sfx.tick() } if (left.current <= 0) { over.current = true; done() } })
  return n
}
const TimeBar = ({ left, of, score }: { left: number; of: number; score: number }) => <div className="timebar"><div className={left <= 10 ? 'low' : ''}><i style={{ width: `${(left / of) * 100}%` }} /></div><span aria-label={`${left} seconds left`}>{left}</span><b aria-label={`${score} points`}>{score}</b></div>

// ---------- one minute ----------
export const Sprint = () => <Shell id="sprint" how="Does the English word match the Latvian one? Answer as many as you can in 60 seconds. Runs of right answers score more.">{(end) => <SprintGame end={end} />}</Shell>
function SprintGame({ end }: { end: (n: number, line: string) => void }) {
  const [list] = useState(pool)
  const make = useCallback((not?: Word) => { const w = pick(list.filter((x) => x !== not)); const same = Math.random() < 0.5; return { w, shown: same ? w : distractors(w, 1)[0], same } }, [list])
  const [q, setQ] = useState(() => make())
  const st = useRef({ points: 0, right: 0, n: 0, combo: 0 })
  const [flash, setFlash] = useState('')
  const left = useCountdown(60, () => end(st.current.points, `${st.current.right} of ${st.current.n} right.`))
  const reply = (yes: boolean) => {
    const s = st.current
    s.n++
    if (yes === q.same) { s.right++; s.combo++; s.points += 1 + Math.min(2, Math.floor(s.combo / 5)); sfx.right(s.combo); setFlash('good') } else { s.combo = 0; sfx.wrong(); setFlash('bad') }
    setQ(make(q.w))
  }
  useArrow((l) => reply(l))
  return (
    <div className="sprint">
      <TimeBar left={left} of={60} score={st.current.points} />
      <article key={st.current.n} className={`card quick-card flash-${flash}`}><h2 lang="lv">{q.w.lv}</h2><span className="equals">=</span><p className="card-en"><Picture of={q.shown.emoji} /> {q.shown.en}</p></article>
      <div className="two"><Btn kind="good" big onClick={() => reply(true)}><span lang="lv">Jā</span> <small>yes</small></Btn><Btn kind="main" big className="btn-no" onClick={() => reply(false)}><span lang="lv">Nē</span> <small>no</small></Btn></div>
    </div>
  )
}
function useArrow(f: (left: boolean) => void) {
  const ref = useRef(f)
  ref.current = f
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') ref.current(true); if (e.key === 'ArrowRight') ref.current(false) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
}

// ---------- he or she ----------
export const Gender = () => <Shell id="gender" how="Is the word masculine (viņš) or feminine (viņa)? Look at the last letter. You get 20 words.">{(end) => <GenderGame end={end} />}</Shell>
function GenderGame({ end }: { end: (n: number, line: string) => void }) {
  const [list] = useState(() => {
    const single = (w: Word) => (w.pos === 'm' || w.pos === 'f') && !w.lv.includes(' ')
    const mine = shuffle(pool().filter(single)).slice(0, 14)
    return shuffle([...mine, ...sample(allWords.filter((w) => single(w) && w.unit <= Math.max(4, currentUnit(snapshot())) && !mine.includes(w)), 20 - mine.length)])
  })
  const [at, setAt] = useState(0)
  const [miss, setMiss] = useState<Word>()
  const right = useRef(0), combo = useRef(0)
  const w = list[at]
  const reply = (m: boolean) => {
    if (miss || !w) return
    if (m === (w.pos === 'm')) { right.current++; combo.current++; sfx.right(combo.current); step() } else { combo.current = 0; sfx.wrong(); setMiss(w) }
  }
  const step = () => { setMiss(undefined); if (at + 1 >= list.length) end(right.current * 3, `${right.current} of ${list.length} right.`); else setAt(at + 1) }
  useArrow(reply)
  if (!w) return null
  const [stem, tail] = [w.lv.slice(0, -1), w.lv.slice(-1)]
  return (
    <div className="sprint">
      <p className="ask">{at + 1} of {list.length}</p>
      <article key={at} className="card quick-card"><Picture of={w.emoji} className="card-pic" /><h2 lang="lv">{stem}<mark>{tail}</mark></h2><p>{w.en}</p>
        {miss && <p className="miss" role="status"><b lang="lv">{w.lv}</b> is {w.pos === 'm' ? 'masculine' : 'feminine'}{(w.pos === 'f' && /s$/.test(w.lv)) ? '. It is one of the few feminine words in -s.' : w.pos === 'm' ? ': words in -s, -š and -i belong to viņš.' : ': words in -a and -e belong to viņa.'}</p>}</article>
      {miss ? <Btn big autoFocus onClick={step}>Next</Btn> : <div className="two"><Btn big className="btn-he" onClick={() => reply(true)}><span lang="lv">viņš</span> <small>masculine</small></Btn><Btn big className="btn-she" onClick={() => reply(false)}><span lang="lv">viņa</span> <small>feminine</small></Btn></div>}
    </div>
  )
}

// ---------- numbers ----------
export const Numbers = () => <Shell id="numbers" how="Listen to the number and tap it in. The numbers grow from 0 to 100. There are ten.">{(end) => <NumbersGame end={end} />}</Shell>
function NumbersGame({ end }: { end: (n: number, line: string) => void }) {
  const [list] = useState(() => [...sample(Array.from({ length: 11 }, (_, i) => i), 3), ...sample(Array.from({ length: 9 }, (_, i) => i + 11), 3), ...sample(Array.from({ length: 81 }, (_, i) => i + 20), 4)])
  const [at, setAt] = useState(0)
  const [typed, setTyped] = useState('')
  const [shown, setShown] = useState<boolean>()
  const right = useRef(0)
  const n = list[at]
  const text = numberWords(n)
  useEffect(() => { void say('numbers', text) }, [text])
  const check = () => { if (!typed || shown !== undefined) return; const ok = Number(typed) === n; if (ok) { right.current++; sfx.right(right.current) } else sfx.wrong(); setShown(ok) }
  const next = () => { setShown(undefined); setTyped(''); if (at + 1 >= list.length) end(right.current * 6, `${right.current} of ${list.length} right.`); else setAt(at + 1) }
  const press = (d: string) => { if (shown !== undefined) return; sfx.tap(); setTyped((t) => (d === '⌫' ? t.slice(0, -1) : (t + d).slice(0, 3))) }
  const keys = useRef({ press, check, next, shown }); keys.current = { press, check, next, shown }
  useEffect(() => { const k = (e: KeyboardEvent) => { const c = keys.current; if (/^\d$/.test(e.key)) c.press(e.key); else if (e.key === 'Backspace') c.press('⌫'); else if (e.key === 'Enter') { e.preventDefault(); if (c.shown === undefined) c.check(); else c.next() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return (
    <div className="sprint">
      <p className="ask">{at + 1} of {list.length}</p>
      <article className={`card quick-card ${shown === undefined ? '' : shown ? 'flash-good' : 'flash-bad'}`}><Speak pack="numbers" text={text} big slow label="Listen again" /><p className="typed" aria-live="polite">{typed || '?'}</p>{shown !== undefined && <p role="status"><b lang="lv">{text}</b> = {n}</p>}</article>
      {shown === undefined ? <div className="pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((d) => <button key={d} type="button" onClick={() => press(d)} aria-label={d === '⌫' ? 'Delete' : d}>{d}</button>)}<button type="button" className="pad-ok" onClick={check} disabled={!typed} aria-label="Check"><Icon name="check" /></button></div> : <Btn big onClick={next}>{at + 1 === list.length ? 'See your score' : 'Next'}</Btn>}
    </div>
  )
}

// ---------- clock ----------
export const Clock = () => <Shell id="clock" how="Look at the clock and choose the right time. Remember that half past looks ahead: 6:30 is pusseptiņi.">{(end) => <ClockGame end={end} />}</Shell>
function ClockGame({ end }: { end: (n: number, line: string) => void }) {
  const make = () => { const r = Math.random(); return { h: 1 + Math.floor(Math.random() * 12), m: r < 0.3 ? 0 : r < 0.65 ? 30 : 5 * (1 + Math.floor(Math.random() * 11)) } }
  const rounds = useMemo(() => Array.from({ length: 10 }, () => {
    const t = make()
    const wrap = (h: number) => ((h + 11) % 12) + 1
    const near = [{ h: wrap(t.h + 1), m: t.m }, { h: wrap(t.h - 1), m: t.m }, { h: t.h, m: t.m === 30 ? 0 : 30 }, { h: t.h, m: t.m === 10 ? 20 : 10 }]
    return { t, options: shuffle([t, ...sample(near, 3)]).map((o) => clockWords(o.h, o.m)) }
  }), [])
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<string>()
  const right = useRef(0)
  useEffect(() => { void loadPack('clock').catch(() => {}) }, [])
  const { t, options } = rounds[at]
  const good = clockWords(t.h, t.m)
  const choose = (o: string) => { if (picked) return; setPicked(o); if (o === good) { right.current++; sfx.right(right.current) } else sfx.wrong(); setTimeout(() => void say('clock', good), 350) }
  const next = () => { setPicked(undefined); if (at + 1 >= rounds.length) end(right.current * 6, `${right.current} of ${rounds.length} right.`); else setAt(at + 1) }
  return (
    <div className="sprint">
      <p className="ask">{at + 1} of {rounds.length}. <span lang="lv">Cik ir pulkstenis?</span> <small>What time is it?</small></p>
      <Face h={t.h} m={t.m} />
      <p className="clock-digits">{t.h}:{String(t.m).padStart(2, '0')}</p>
      <div className="options options-one">{options.map((o) => <button key={o} type="button" lang="lv" disabled={!!picked} className={`option ${picked && o === good ? 'is-right' : ''} ${picked === o && o !== good ? 'is-wrong' : ''}`} onClick={() => choose(o)}><span>{o}</span></button>)}</div>
      {picked && <Btn big autoFocus onClick={next}>{at + 1 === rounds.length ? 'See your score' : 'Next'}</Btn>}
    </div>
  )
}
const Face = ({ h, m }: { h: number; m: number }) => (
  <svg viewBox="0 0 200 200" className="face" role="img" aria-label={`Clock showing ${h}:${String(m).padStart(2, '0')}`}><circle cx="100" cy="104" r="92" fill="var(--deep)" /><circle cx="100" cy="100" r="92" fill="var(--main)" /><circle cx="100" cy="100" r="78" fill="#fff" />{Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <text key={i} x={100 + Math.sin(a) * 63} y={106 - Math.cos(a) * 63} textAnchor="middle" fontSize="17" fontWeight="700" fill="#1e2a5a">{i + 1}</text> })}<g strokeLinecap="round" stroke="#1e2a5a"><path className="hand" d="M100 100V64" strokeWidth="9" style={{ transform: `rotate(${h * 30 + m / 2}deg)` }} /><path className="hand" d="M100 100V46" strokeWidth="5" stroke="#f0355e" style={{ transform: `rotate(${m * 6}deg)` }} /></g><circle cx="100" cy="100" r="7" fill="#1e2a5a" /></svg>
)

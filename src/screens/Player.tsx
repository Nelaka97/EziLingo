import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Word } from '../lib/types'
import type { Queued, Step } from '../lib/session'
import { packOf, posName } from '../lib/data'
import { hush, loadPack, say } from '../lib/audio'
import { clearGoal, earn, recordWord, useGame } from '../lib/store'
import { spoken } from '../lib/spoken'
import { checkTyping, normal, plural, shuffle, tokens } from '../lib/util'
import { sfx } from '../lib/sfx'
import { here, track, trackAnswer } from '../lib/track'
import { Belt, Berry, Btn, Confetti, CountUp, Dialog, Flame, Icon, Picture, Speak } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { lookVars } from '../ui/Scene'

type Verdict = { ok: boolean; note?: string; answer: string; en: string; pack: string; say: string; why?: string }
export interface Result { right: number; total: number; share: number }
interface Props {
  title: string
  unit: number
  queue: Queued[]
  /** learn: a word is saved once it is answered right. review: the first answer counts. quiz: nothing is saved per word. */
  mode: 'learn' | 'review' | 'quiz'
  onQuit: () => void
  onFinish?: (r: Result) => void
  summary: (r: Result) => ReactNode
}
const praise = [['Lieliski!', 'Great!'], ['Pareizi!', 'Correct!'], ['Ļoti labi!', 'Very good!'], ['Super!', 'Super!'], ['Malacis!', 'Well done!']]

export function Player({ title, unit, queue: first, mode, onQuit, onFinish, summary }: Props) {
  const [queue, setQueue] = useState(first)
  const [at, setAt] = useState(0)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [combo, setCombo] = useState(0)
  const [asking, setAsking] = useState(false)
  const score = useRef({ right: 0, total: 0 })
  const cur = queue[at]
  const asked = first.filter((q) => q.step.type !== 'card').length
  const goal = useGame((s) => s.goalReached)

  useEffect(() => { new Set(first.flatMap((q) => ('word' in q.step ? [packOf(q.step.word)] : q.step.type === 'gap' ? [q.step.pack] : q.step.words.map(packOf)))).forEach((p) => void loadPack(p).catch(() => {})) }, [first])
  useEffect(() => () => hush(), [])

  const next = useCallback(() => {
    hush()
    setVerdict(null)
    if (at + 1 >= queue.length) {
      const { right, total } = score.current
      track('done', here(), total ? (right / total) * 100 : 100)
      onFinish?.({ right, total, share: total ? right / total : 1 })
      if (!useGame.getState().goalReached) sfx.win()
    }
    setAt(at + 1)
    scrollTo(0, 0)
  }, [at, queue.length, onFinish])

  const answer = useCallback((v: Verdict, words: Word[] = []) => {
    if (verdict) return
    setVerdict(v)
    if (!cur.retry) { trackAnswer(v.ok, 'word' in cur.step ? cur.step.word.id : undefined); score.current.total++; if (v.ok) score.current.right++ }
    if (v.ok) { sfx.right(combo); setCombo(combo + 1); earn(cur.final ? 10 : 5, 1) } else { sfx.wrong(); setCombo(0); navigator.vibrate?.(60) }
    if (cur.final) for (const w of words) {
      if (mode === 'learn' ? v.ok : mode === 'review') recordWord(w.id, v.ok)
    }
    if (!v.ok) {
      const again: Queued = { step: 'options' in cur.step ? { ...cur.step, options: shuffle(cur.step.options as never[]) } as Step : cur.step, retry: true, final: mode === 'learn' && cur.final }
      setQueue((q) => { const c = [...q]; c.splice(Math.min(c.length, at + 4), 0, again); return c })
    }
    if (useGame.getState().autoplay && v.say && !(v.ok && cur.step.type === 'choose' && cur.step.ask === 'audio')) setTimeout(() => void say(v.pack, v.say), 420)
  }, [verdict, cur, combo, mode, at])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || asking || at >= queue.length) return
      if (verdict || cur.step.type === 'card') { e.preventDefault(); next() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [verdict, cur, next, asking, at, queue.length])

  if (!cur) {
    const { right, total } = score.current
    return (
      <main className="player done" style={lookVars(unit)}>
        {goal ? <GoalReached onNext={clearGoal} /> : <div className="summary">{summary({ right, total, share: total ? right / total : 1 })}</div>}
      </main>
    )
  }
  const passed = queue.slice(0, at).filter((q) => !q.retry && q.step.type !== 'card').length
  const [lv, en] = praise[(at + combo) % praise.length]
  return (
    <main className="player" style={lookVars(unit)}>
      <header className="player-top">
        <button type="button" className="round" aria-label="Leave the lesson" onClick={() => setAsking(true)}><Icon name="close" /></button>
        <Belt share={passed / asked} />
        <span role="img" className={`combo ${combo >= 3 ? 'hot' : ''}`} aria-label={`${combo} right in a row`} key={combo}>{combo >= 3 && <Flame size={18} />}{combo >= 2 && `${combo}×`}</span>
      </header>
      <h1 className="sr">{title}</h1>
      <div className="stage" key={at}><StepView step={cur.step} retry={!!cur.retry} verdict={verdict} answer={answer} next={next} /></div>
      {verdict && (
        <div className={`verdict ${verdict.ok ? 'good' : 'bad'}`} role="status">
          <div className="verdict-in">
            <Hedgehog mood={verdict.ok ? 'cheer' : 'sad'} size={84} className="verdict-hog" />
            <div className="verdict-text">
              <strong>{verdict.ok ? <>{lv} <small>{en}</small></> : <>Vēl nē. <small>Not yet. It will come back.</small></>}</strong>
              <p className="verdict-answer"><b lang="lv">{verdict.answer}</b> {verdict.say && <Speak pack={verdict.pack} text={verdict.say} />} <span>{verdict.en}</span></p>
              {(verdict.note || verdict.why) && <p>{verdict.note ?? verdict.why}</p>}
            </div>
            <Btn kind={verdict.ok ? 'good' : 'main'} big autoFocus onClick={next}>Continue</Btn>
          </div>
        </div>
      )}
      {asking && <Dialog title="Leave this lesson?" onClose={() => setAsking(false)}>
        <p>{mode === 'quiz' ? 'Your score for this round will not be saved.' : 'The words you have already finished are saved. The rest will wait for you.'}</p>
        <div className="row"><Btn kind="plain" onClick={() => setAsking(false)}>Keep learning</Btn><Btn onClick={onQuit}>Leave</Btn></div>
      </Dialog>}
    </main>
  )
}

export function GoalReached({ onNext }: { onNext: () => void }) {
  const s = useGame()
  useEffect(() => { sfx.goal() }, [])
  return (
    <div className="summary">
      <Confetti />
      <Hedgehog mood="cheer" outfit={s.outfit} load={10} size={230} />
      <h1>Dienas mērķis sasniegts!</h1>
      <p className="lead">You reached today’s goal: {plural(s.goal, 'word')}.</p>
      <p className="streak-big"><Flame size={56} /><CountUp to={s.streak} /> <span>{s.streak === 1 ? 'day in a row' : 'days in a row'}</span></p>
      <p className="gain"><Berry /> 20 berries for reaching the goal</p>
      <Btn big onClick={onNext}>Continue</Btn>
    </div>
  )
}

interface StepProps { step: Step; retry: boolean; verdict: Verdict | null; answer: (v: Verdict, words?: Word[]) => void; next: () => void }
function StepView(p: StepProps) {
  switch (p.step.type) {
    case 'card': return <Card word={p.step.word} next={p.next} />
    case 'choose': return <Choose {...p} step={p.step} />
    case 'type': return <Typing {...p} word={p.step.word} />
    case 'build': return <Build {...p} step={p.step} />
    case 'match': return <Match {...p} words={p.step.words} />
    case 'gap': return <Gap {...p} step={p.step} />
  }
}
const wordVerdict = (w: Word, ok: boolean, note?: string): Verdict => ({ ok, note, answer: w.lv, en: w.en, pack: packOf(w), say: w.lv })
const useAutoSay = (pack: string, text: string, always = false) => useEffect(() => { if (always || useGame.getState().autoplay) void say(pack, text) }, [pack, text, always])

export function WordFacts({ w }: { w: Word }) {
  const cls = w.pos === 'm' ? 'tag-m' : w.pos === 'f' ? 'tag-f' : ''
  return (
    <ul className="facts">
      <li className={cls}>{posName[w.pos]}</li>
      {w.pl && <li>many: <b lang="lv">{w.pl}</b></li>}
      {w.f && <li>{w.pos === 'm' ? 'woman' : 'feminine'}: <b lang="lv">{w.f}</b></li>}
      {w.m && <li>man: <b lang="lv">{w.m}</b></li>}
      {w.forms && (w.forms[0].includes(' ') || w.forms.length < 3
        ? w.forms.map((f) => <li key={f}><b lang="lv">{f}</b></li>)
        : ['es', 'tu', 'viņš, viņa'].map((who, i) => <li key={who}><span lang="lv">{who}</span> <b lang="lv">{w.forms![i]}</b></li>))}
    </ul>
  )
}
function Card({ word: w, next }: { word: Word; next: () => void }) {
  useAutoSay(packOf(w), w.lv)
  useEffect(() => sfx.flip(), [])
  return (
    <>
      <p className="ask">New word</p>
      <article className="card">
        <Picture of={w.emoji} className="card-pic" />
        <h2 lang="lv">{w.lv}</h2>
        <p className="card-en">{w.en}</p>
        <Speak pack={packOf(w)} text={w.lv} slow />
        <WordFacts w={w} />
        <div className="example"><Speak pack={packOf(w)} text={w.ex} label="Listen to the example" /><p><b lang="lv">{w.ex}</b><br />{w.exEn}</p></div>
      </article>
      <div className="foot"><Btn big onClick={next}>I’ve got it</Btn></div>
    </>
  )
}

function useKeys(n: number, pick: (i: number) => void, off: boolean) {
  useEffect(() => {
    if (off) return
    const f = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (i >= 0 && i < n) pick(i) }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  })
}
function Choose({ step, verdict, answer }: StepProps & { step: Extract<Step, { type: 'choose' }> }) {
  const { word: w, ask, options } = step
  const [picked, setPicked] = useState<string>()
  const pick = (o: Word) => { if (verdict) return; setPicked(o.id); answer(wordVerdict(w, o.id === w.id, o.id === w.id ? undefined : `You chose ${o.lv}, which means “${o.en}”.`), [w]) }
  useKeys(4, (i) => pick(options[i]), !!verdict)
  useEffect(() => { if (ask === 'audio') void say(packOf(w), w.lv); else if (ask === 'lv' && useGame.getState().autoplay) void say(packOf(w), w.lv) }, [ask, w])
  return (
    <>
      <p className="ask">{ask === 'lv' ? 'What does this mean?' : ask === 'en' ? 'How do you say this in Latvian?' : 'What do you hear?'}</p>
      <div className={`prompt prompt-${ask}`}>
        {ask === 'audio' ? <Speak pack={packOf(w)} text={w.lv} big slow label="Listen again" /> : ask === 'lv' ? <><h2 lang="lv">{w.lv}</h2><Speak pack={packOf(w)} text={w.lv} slow /></> : <><Picture of={w.emoji} /><h2>{w.en}</h2></>}
      </div>
      <div className="options">
        {options.map((o, i) => (
          <button key={o.id} type="button" disabled={!!verdict} className={`option ${verdict && o.id === w.id ? 'is-right' : ''} ${picked === o.id && o.id !== w.id ? 'is-wrong' : ''}`} onClick={() => pick(o)}>
            <kbd aria-hidden="true">{i + 1}</kbd>
            {ask === 'en' ? <span lang="lv">{o.lv}</span> : <><Picture of={o.emoji} /><span>{o.en}</span></>}
          </button>
        ))}
      </div>
    </>
  )
}

const marks = [...'āčēģīķļņšūž']
function Typing({ word: w, verdict, answer }: StepProps & { word: Word }) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const check = () => {
    if (verdict || !text.trim()) return
    const r = checkTyping(text, w.lv)
    ref.current?.blur()
    answer(wordVerdict(w, r !== 'wrong', r === 'marks' ? 'Almost perfect. Look at the marks above and below the letters.' : r === 'wrong' ? `You wrote “${text.trim()}”.` : undefined), [w])
  }
  const add = (m: string) => {
    const el = ref.current!
    const a = el.selectionStart ?? text.length
    setText(text.slice(0, a) + m + text.slice(el.selectionEnd ?? a))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + 1, a + 1) })
  }
  return (
    <>
      <p className="ask">Write it in Latvian</p>
      <div className="prompt prompt-en"><Picture of={w.emoji} /><h2>{w.en}</h2></div>
      <form className="typing" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); check() }}>
        <input ref={ref} lang="lv" value={text} onChange={(e) => setText(e.target.value)} disabled={!!verdict} aria-label="Your answer in Latvian" placeholder={`${w.lv[0]}…`} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && e.nativeEvent.stopPropagation()} />
        <div className="marks">{marks.map((m) => <button key={m} type="button" disabled={!!verdict} onClick={() => add(m)} aria-label={`Insert ${m}`}>{m}</button>)}</div>
        <div className="foot"><Btn big type="submit" disabled={!text.trim() || !!verdict}>Check</Btn></div>
      </form>
    </>
  )
}

function Build({ step, verdict, answer }: StepProps & { step: Extract<Step, { type: 'build' }> }) {
  const w = step.word
  const [used, setUsed] = useState<number[]>([])
  const check = () => {
    const mine = used.map((i) => step.tiles[i])
    const want = tokens(w.ex)
    const exact = normal(mine.join(' ')) === normal(want.join(' '))
    const sameWords = [...mine].sort().join('|') === [...want].sort().join('|')
    answer({ ok: exact || sameWords, answer: w.ex, en: w.exEn, pack: packOf(w), say: w.ex, note: exact ? undefined : sameWords ? 'You used the right words. This is the usual order.' : `Your sentence: ${mine.join(' ')}` }, [w])
  }
  const put = (i: number) => { sfx.tap(); setUsed([...used, i]) }
  return (
    <>
      <p className="ask">Build the sentence in Latvian</p>
      <div className="prompt prompt-en"><Picture of={w.emoji} /><h2 className="sentence">{w.exEn}</h2></div>
      <div className="line" aria-label="Your sentence">{used.map((i) => <button key={i} type="button" className="tile" lang="lv" disabled={!!verdict} onClick={() => { sfx.tap(); setUsed(used.filter((x) => x !== i)) }}>{step.tiles[i]}</button>)}{!used.length && <span className="line-hint">Tap the words in order</span>}</div>
      <div className="tiles">{step.tiles.map((t, i) => <button key={i} type="button" className="tile" lang="lv" disabled={used.includes(i) || !!verdict} onClick={() => put(i)}>{t}</button>)}</div>
      <div className="foot"><Btn big disabled={!used.length || !!verdict} onClick={check}>Check</Btn></div>
    </>
  )
}

function Match({ words, answer, verdict }: StepProps & { words: Word[] }) {
  const left = useMemo(() => shuffle(words), [words])
  const right = useMemo(() => shuffle(words), [words])
  const [sel, setSel] = useState<{ side: 'lv' | 'en'; id: string }>()
  const [done, setDone] = useState<string[]>([])
  const [bad, setBad] = useState<string>()
  const misses = useRef(0)
  const tap = (side: 'lv' | 'en', w: Word) => {
    if (side === 'lv') void say(packOf(w), w.lv)
    if (!sel || sel.side === side) { sfx.tap(); setSel({ side, id: w.id }); return }
    if (sel.id === w.id) {
      const d = [...done, w.id]
      sfx.right(d.length); setDone(d); setSel(undefined)
      if (d.length === words.length) { const l = words[0]; setTimeout(() => answer({ ...wordVerdict(l, true), answer: 'Visi pāri atrasti', en: 'All pairs found', say: '', note: misses.current ? undefined : 'Not a single miss!' }), 350) }
    } else { misses.current++; sfx.wrong(); setBad(w.id + side); setSel(undefined); setTimeout(() => setBad(undefined), 450) }
  }
  const col = (side: 'lv' | 'en', list: Word[]) => <div className="match-col">{list.map((w) => (
    <button key={w.id} type="button" lang={side === 'lv' ? 'lv' : undefined} disabled={done.includes(w.id) || !!verdict} className={`option match ${sel?.side === side && sel.id === w.id ? 'is-sel' : ''} ${done.includes(w.id) ? 'is-right' : ''} ${bad === w.id + side ? 'is-wrong' : ''}`} aria-pressed={sel?.side === side && sel.id === w.id} onClick={() => tap(side, w)}>{side === 'lv' ? w.lv : <><Picture of={w.emoji} /><span>{w.en}</span></>}</button>
  ))}</div>
  return <><p className="ask">Match the pairs</p><div className="match-grid">{col('lv', left)}{col('en', right)}</div></>
}

function Gap({ step, verdict, answer }: StepProps & { step: Extract<Step, { type: 'gap' }> }) {
  const { q, pack, options } = step
  const [picked, setPicked] = useState<string>()
  const full = spoken(q.text, q.answer)
  const pick = (o: string) => { if (verdict) return; setPicked(o); answer({ ok: o === q.answer, answer: full, en: q.en, pack, say: full, why: q.why }) }
  useKeys(4, (i) => pick(options[i]), !!verdict)
  const [before, after] = q.text.split('___')
  return (
    <>
      <p className="ask">Fill the gap</p>
      <div className="prompt prompt-gap"><h2 lang="lv" className="sentence">{before}<span className={`gap ${picked ? 'full' : ''}`}>{verdict ? q.answer : ' '}</span>{after}</h2><p>{q.en}</p></div>
      <div className="options options-short">{options.map((o, i) => <button key={o} type="button" lang="lv" disabled={!!verdict} className={`option ${verdict && o === q.answer ? 'is-right' : ''} ${picked === o && o !== q.answer ? 'is-wrong' : ''}`} onClick={() => pick(o)}><kbd aria-hidden="true">{i + 1}</kbd><span>{o}</span></button>)}</div>
    </>
  )
}

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Word } from '../lib/types'
import { dialogues, grammar, place, topicById, wordById } from '../lib/data'
import { challengeSession, choose, gap, learnSession, reviewSession, sentenceSession, starsFor } from '../lib/session'
import { currentUnit, dueWords, nextWords, remainingToday } from '../lib/progress'
import { earn, finishLesson, snapshot, useGame } from '../lib/store'
import { here, track } from '../lib/track'
import { hush, say } from '../lib/audio'
import { sfx } from '../lib/sfx'
import { plural, sample, shuffle, strip } from '../lib/util'
import { go, leave } from '../lib/router'
import { Belt, Berry, Btn, Confetti, Ending, Icon, Picture, Speak, Stars } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { lookVars, Scene } from '../ui/Scene'
import { Player, type Result } from './Player'

const accuracy = (r: Result) => `${Math.round(r.share * 100)}% right first time`
function Summary({ title, en, children, actions, stars, sad }: { title: string; en: string; children?: ReactNode; actions: ReactNode; stars?: number; sad?: boolean }) {
  const outfit = useGame((s) => s.outfit)
  return <>{!sad && <Confetti />}<Hedgehog mood={sad ? 'think' : 'cheer'} outfit={outfit} size={200} />{stars !== undefined && <Stars n={stars} big />}<h1 lang="lv">{title}</h1><p className="lead">{en}</p>{children}<div className="row">{actions}</div></>
}
const WordRow = ({ list }: { list: Word[] }) => <ul className="wordrow">{list.map((w) => <li key={w.id}><Picture of={w.emoji} /><b lang="lv">{w.lv}</b><span>{w.en}</span></li>)}</ul>

/** The daily words. Never more than the amount the learner chose, in rounds of up to ten. */
export function Learn({ extra, topic }: { extra?: boolean; topic?: string }) {
  const [round, setRound] = useState(0)
  const [list] = useWords(round, () => {
    const s = snapshot()
    if (topic) return topicById.get(topic)!.words.filter((w) => !s.words[w]).slice(0, 6).map((w) => wordById.get(w)!)
    return nextWords(s, extra ? 5 : Math.min(10, remainingToday(s)))
  })
  const queue = useMemo(() => learnSession(list), [list])
  const back = topic ? `/town/${topicById.get(topic)!.unit}` : '/'
  const left = useGame((s) => (topic ? topicById.get(topic)!.words.filter((w) => !s.words[w]).length : extra ? 0 : remainingToday(s)))
  if (!list.length) return <Nothing title="Viss izdarīts!" en={topic ? 'You have already learned every word in this topic.' : 'You have learned all of today’s words.'} back={back} />
  return <Player key={round} title="New words" unit={list[0].unit} queue={queue} mode="learn" onQuit={() => leave(back)} summary={(r) => (
    <Summary title={`${list.length} jauni vārdi!`} en={`${plural(list.length, 'new word')}. ${accuracy(r)}.`} actions={<>
      <Btn kind="plain" onClick={() => leave(back)}>Done</Btn>
      {left > 0 && <Btn big onClick={() => setRound(round + 1)}>{topic ? 'Next words' : `Learn the next ${Math.min(10, left)}`}</Btn>}
    </>}><WordRow list={list} /></Summary>
  )} />
}
function useWords(round: number, make: () => Word[]) {
  // The list is fixed when a round starts, even though progress changes during it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return [useMemo(make, [round])]
}

export function Review({ topic }: { topic?: string }) {
  const [round, setRound] = useState(0)
  const [list] = useWords(round, () => {
    const s = snapshot()
    return topic ? sample(topicById.get(topic)!.words.filter((w) => s.words[w]).map((w) => wordById.get(w)!), 12) : dueWords(s).slice(0, 15)
  })
  const queue = useMemo(() => { const s = snapshot(); return reviewSession(list, (w) => s.words[w.id]?.box ?? 1) }, [list])
  const left = useGame((s) => dueWords(s).length)
  const back = topic ? `/town/${topicById.get(topic)!.unit}` : '/'
  if (!list.length) return <Nothing title="Nav ko atkārtot!" en="Nothing to review right now. Your words come back just before you would forget them." back={back} />
  return <Player key={round} title="Review" unit={list[0].unit} queue={queue} mode="review" onQuit={() => leave(back)} summary={(r) => (
    <Summary title="Laba atmiņa!" en={`Good memory! ${plural(list.length, "word")} reviewed. ${accuracy(r)}.`} actions={<><Btn kind="plain" onClick={() => leave(back)}>Done</Btn>{!topic && left > 0 && <Btn big onClick={() => setRound(round + 1)}>Review {Math.min(15, left)} more</Btn>}</>} />
  )} />
}

export function Challenge({ unit }: { unit: number }) {
  const [round, setRound] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const queue = useMemo(() => challengeSession(unit), [unit, round])
  const p = place(unit)
  const pass = (r: Result) => r.share >= 0.8
  const finish = useCallback((r: Result) => { if (r.share >= 0.8) { if (!snapshot().lessons[`c${unit}`]) earn(50, 30); finishLesson(`c${unit}`, starsFor(r.share)) } }, [unit])
  const back = () => leave(`/town/${unit}`)
  return <Player key={round} title={`${p.name} challenge`} unit={unit} queue={queue} mode="quiz" onQuit={back} onFinish={finish} summary={(r) => pass(r)
    ? <Summary title={`${p.name} ir tava!`} en={`${p.name} is yours! ${r.right} of ${r.total} right.`} stars={starsFor(r.share)} actions={<Btn big onClick={back}>Continue</Btn>}><Stamp unit={unit} /></Summary>
    : <Summary sad title="Gandrīz!" en={`Almost! ${r.right} of ${r.total} right. You need ${Math.ceil(r.total * 0.8)} to get the stamp of ${p.name}.`} actions={<><Btn kind="plain" onClick={back}>Back to {p.name}</Btn><Btn big onClick={() => setRound(round + 1)}>Try again</Btn></>} />} />
}
export function Stamp({ unit, small }: { unit: number; small?: boolean }) {
  return <figure className={`stamp ${small ? 'stamp-small' : ''}`} style={lookVars(unit)}><Scene unit={unit} /><figcaption>{place(unit).name}</figcaption></figure>
}

export function Nothing({ title, en, back }: { title: string; en: string; back: string }) {
  return <main className="player done"><div className="summary"><Hedgehog mood="sleep" size={200} /><h1 lang="lv">{title}</h1><p className="lead">{en}</p><Btn big onClick={() => leave(back)}>Back</Btn></div></main>
}

// ---------- grammar ----------
export function GrammarPages({ id }: { id: string }) {
  const g = grammar.find((x) => x.id === id)!
  return <>{g.parts.map((p) => <section className="gpart" key={p.title}><GrammarPart id={id} part={p} /></section>)}</>
}
function GrammarPart({ id, part }: { id: string; part: (typeof grammar)[number]['parts'][number] }) {
  return (
    <>
      <h2>{part.title}</h2><p className="gtext">{part.text}</p>
      {part.table && <div className="gtable"><table><thead><tr>{part.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{part.table.rows.map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i}><Ending text={c} /></td>)}</tr>)}</tbody></table></div>}
      {part.examples.map((e) => <div className="example" key={e.lv}><Speak pack={id} text={strip(e.lv)} /><p><b lang="lv"><Ending text={e.lv} /></b><br />{e.en}</p></div>)}
    </>
  )
}
export function GrammarLesson({ id }: { id: string }) {
  const g = grammar.find((x) => x.id === id)!
  const [page, setPage] = useState(0)
  const [round, setRound] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const queue = useMemo(() => shuffle(g.questions).map((q) => ({ step: gap(q, g.id) })), [g, round])
  const finish = useCallback((r: Result) => { if (!snapshot().lessons[id]) earn(30, 10); finishLesson(id, starsFor(r.share)) }, [id])
  const back = () => leave(`/town/${g.unit}`)
  const last = g.parts.length
  if (page > last) return <Player key={round} title={g.en} unit={g.unit} queue={queue} mode="quiz" onQuit={back} onFinish={finish} summary={(r) => (
    <Summary title={g.lv} en={`${g.en}: ${r.right} of ${r.total} right.`} stars={starsFor(r.share)} actions={<><Btn kind="plain" onClick={() => setRound(round + 1)}>Practise again</Btn><Btn big onClick={back}>Continue</Btn></>} />
  )} />
  const part = g.parts[page - 1]
  return (
    <main className="player" style={lookVars(g.unit)}>
      <header className="player-top"><button type="button" className="round" aria-label="Leave the lesson" onClick={back}><Icon name="close" /></button><Belt share={page / (last + 1)} /></header>
      <div className="stage reading" key={page}>
        {page === 0
          ? <article className="bigpic"><Hedgehog mood="think" size={150} /><div><p className="ask">The big picture</p><h1><span lang="lv">{g.lv}</span> <small>{g.en}</small></h1><p className="lead">{g.big}</p></div></article>
          : <article className="gcard"><p className="ask">Part {page} of {last}</p><GrammarPart id={id} part={part} /></article>}
        <div className="foot">{page > 0 && <Btn kind="plain" big onClick={() => setPage(page - 1)}>Back</Btn>}<Btn big onClick={() => { hush(); setPage(page + 1); scrollTo(0, 0) }}>{page === 0 ? 'Show me' : page === last ? `Practise: ${g.questions.length} questions` : 'Next part'}</Btn></div>
      </div>
    </main>
  )
}

// ---------- conversation ----------
export function Talk({ unit }: { unit: number }) {
  const d = dialogues[unit - 1]
  const [at, setAt] = useState(-1)
  const [tried, setTried] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [english, setEnglish] = useState(false)
  const line = d.lines[at]
  const options = useMemo(() => (line?.by === 'me' ? shuffle([{ lv: line.lv, en: line.en }, ...line.wrong!]) : []), [line])
  const over = at >= d.lines.length
  const total = d.lines.filter((l) => l.by === 'me').length
  useEffect(() => {
    if (line?.by !== 'them') return
    let live = true
    void say(d.id, line.lv).then(() => { if (live) setTimeout(() => live && setAt((n) => n + 1), 350) })
    const id = setTimeout(() => live && setAt((n) => (n === at ? n + 1 : n)), 7000)
    return () => { live = false; clearTimeout(id) }
  }, [line, d.id, at])
  useEffect(() => { document.querySelector('.chat')?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [at])
  useEffect(() => () => hush(), [])
  const stars = misses === 0 ? 3 : misses <= 2 ? 2 : 1
  const pick = (o: { lv: string; en: string }) => {
    if (o.lv !== line.lv) { sfx.wrong(); setMisses(misses + 1); setTried([...tried, o.lv]); return }
    sfx.right(at); setTried([]); earn(5, 1)
    void say(d.id, o.lv).then(() => setTimeout(() => {
      setAt((n) => n + 1)
      if (at + 1 >= d.lines.length) { if (!snapshot().lessons[d.id]) earn(30, 10); finishLesson(d.id, stars); track('done', here(), (total / (total + misses)) * 100); sfx.win() }
    }, 250))
  }
  const back = () => leave(`/town/${unit}`)
  return (
    <main className="player talk" style={lookVars(unit)}>
      <header className="player-top"><button type="button" className="round" aria-label="Leave the conversation" onClick={back}><Icon name="close" /></button><Belt share={Math.max(0, at) / d.lines.length} /></header>
      {at < 0 ? (
        <div className="stage reading"><article className="bigpic"><Hedgehog size={150} /><div><p className="ask">Conversation in {place(unit).name}</p><h1><span lang="lv">{d.lv}</span> <small>{d.en}</small></h1><p className="lead">{d.scene} Choose what to say.</p></div></article><div className="foot"><Btn big onClick={() => setAt(0)}>Start talking</Btn></div></div>
      ) : (
        <div className="stage">
          <h1 className="sr">{d.en}</h1>
          <div className="chat" aria-live="polite">{d.lines.slice(0, over ? undefined : line.by === 'them' ? at + 1 : at).map((l, i) => (
            <div key={i} className={`bubble ${l.by}`}>{l.by === 'them' && <strong>{d.who}</strong>}<p><b lang="lv">{l.lv}</b> <Speak pack={d.id} text={l.lv} /></p><p>{l.en}</p></div>
          ))}</div>
          {!over && line.by === 'me' && <div className="replies"><p className="ask">What do you say? <button type="button" className="link" aria-pressed={english} onClick={() => setEnglish(!english)}>{english ? 'Hide English' : 'Show English'}</button></p>{options.map((o) => <button key={o.lv} type="button" disabled={tried.includes(o.lv)} className={`option reply ${tried.includes(o.lv) ? 'is-wrong' : ''}`} onClick={() => pick(o)}><span lang="lv">{o.lv}</span>{(english || tried.includes(o.lv)) && <small>{o.en}</small>}</button>)}</div>}
          {over && <div className="talk-end"><Stars n={stars} big /><p className="lead">{misses ? `You finished the conversation with ${plural(misses, 'miss', 'misses')}.` : `A perfect conversation: ${total} of ${total} right first time.`}</p><div className="row"><Btn kind="plain" onClick={() => { setAt(0); setMisses(0) }}>Say it again</Btn><Btn big onClick={back}>Continue</Btn></div></div>}
        </div>
      )}
    </main>
  )
}

// ---------- games that use the lesson player ----------
export function pool(): Word[] {
  const s = snapshot()
  const known = Object.keys(s.words).map((w) => wordById.get(w)!)
  return known.length >= 16 ? known : [...known, ...nextWords(s, 24 - known.length)]
}
export function QuickGame({ kind }: { kind: 'listen' | 'sentences' }) {
  const [round, setRound] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const queue = useMemo(() => (kind === 'listen' ? sample(pool(), 12).map((w) => ({ step: choose(w, 'audio') })) : sentenceSession(pool())), [kind, round])
  return <Player key={round} title={kind === 'listen' ? 'Listening' : 'Sentences'} unit={currentUnit(snapshot())} queue={queue} mode="quiz" onQuit={() => leave('/play')} summary={(r) => (
    <Summary title={kind === 'listen' ? 'Labas ausis!' : 'Skaisti teikumi!'} en={`${kind === 'listen' ? 'Good ears' : 'Beautiful sentences'}! ${r.right} of ${r.total} right.`} stars={starsFor(r.share)} actions={<><Btn kind="plain" onClick={() => leave('/play')}>Done</Btn><Btn big onClick={() => setRound(round + 1)}>Play again</Btn></>}><p className="gain"><Berry /> one berry for every right answer</p></Summary>
  )} />
}
export const openTown = (u: number) => go(`/town/${u}`)

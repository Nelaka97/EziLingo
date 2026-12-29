import { useState } from 'react'
import { grammar, place, places, topicById, words } from '../lib/data'
import { currentUnit, dueWords, learnedCount, nextWords, remainingToday, stopsOf, today, unitProgress } from '../lib/progress'
import { setGoal, useGame } from '../lib/store'
import { dayKey, dayNumber, mondayOf } from '../lib/time'
import { plural } from '../lib/util'
import { Btn, Dialog, Icon, LinkBtn, Picture } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { LAND, spots } from '../ui/latvia'
import { look, lookVars, Scene } from '../ui/Scene'
import { Stamp } from './Lessons'

export const GOALS = [5, 10, 15, 20]
export function GoalPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const set = (n: number) => onChange(Math.max(1, Math.min(50, n)))
  return (
    <div className="goalpick">
      <div className="goal-quick" role="group" aria-label="Words per day">{GOALS.map((n) => <button key={n} type="button" className="goal" aria-pressed={value === n} onClick={() => set(n)}><b>{n}</b><span>{['relaxed', 'steady', 'serious', 'intense'][GOALS.indexOf(n)]}</span></button>)}</div>
      <div className="stepper"><button type="button" className="round" aria-label="One word fewer" onClick={() => set(value - 1)}>−</button><output aria-live="polite"><b>{value}</b> {value === 1 ? 'word' : 'words'} a day</output><button type="button" className="round" aria-label="One word more" onClick={() => set(value + 1)}>+</button></div>
      <p className="hint">About {Math.max(2, Math.round(value * 0.8))} minutes a day. All {words.length} words in {plural(Math.ceil(words.length / value), 'day')}.</p>
    </div>
  )
}


/** The big picture: all of Latvia, one town per part of the course. */
export function LatviaMap() {
  const s = useGame()
  const now = currentUnit(s)
  return (
    <svg viewBox="-4 0 524 334" className="map" role="group" aria-label="Map of Latvia with 12 towns">
      <path d={LAND} className="land-side" transform="translate(0 9)" /><path d={LAND} className="land" />
      <path d="M245 120q8 40-24 66t-42 82M330 84q-40 40-86 52M500 214q-70 70-120 60" className="rivers" />
      <polyline points={spots.map((p) => p.join()).join(' ')} className="route" />
      <polyline points={spots.slice(0, now).map((p) => p.join()).join(' ')} className="route route-done" />
      {places.map((p, i) => {
        const [x, y] = spots[i]
        const u = unitProgress(s, p.unit)
        const left = [2, 5].includes(p.unit) ? p.unit === 5 : p.unit === 8
        return (
          <a key={p.unit} href={`#/town/${p.unit}`} className={`pin ${p.unit === now ? 'pin-now' : ''}`} aria-label={`${p.unit}. ${p.name}: ${p.en}, ${Math.round(u.share * 100)}% done`}>
            <circle cx={x} cy={y} r="24" fill="transparent" />
            <circle cx={x} cy={y + 3} r="15" fill={look(p.unit).deep} /><circle cx={x} cy={y} r="15" fill={look(p.unit).main} />
            <circle cx={x} cy={y} r="15" fill="none" stroke="#fff" strokeWidth="3.5" pathLength="100" strokeDasharray={`${u.share * 100} 100`} transform={`rotate(-90 ${x} ${y})`} className="pin-ring" />
            <text x={x} y={y + 5} textAnchor="middle" className="pin-n">{u.stamp ? '★' : p.unit}</text>
            <text x={x + (left ? -4 : 0)} y={y + (p.unit !== now && (p.unit === 11 || p.unit === 12 || p.unit === 3 || p.unit === 2) ? -21 : 33)} textAnchor="middle" className="pin-name">{p.name}</text>
          </a>
        )
      })}
      <foreignObject x={spots[now - 1][0] - 25} y={spots[now - 1][1] - 60} width="50" height="50" className="map-hog"><Hedgehog size={48} outfit={s.outfit} /></foreignObject>
    </svg>
  )
}

function Week() {
  const s = useGame()
  const t = dayNumber()
  return (
    <ol className="week" aria-label="This week">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d, i) => {
      const n = mondayOf(t) + i
      const log = s.days[dayKey(n)]
      const got = !!log && log.new >= Math.min(s.goal, log.new || Infinity) && log.new > 0
      return <li key={d} className={`${got ? 'got' : ''} ${n === t ? 'is-today' : ''}`} aria-label={`${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}: ${plural(log?.new ?? 0, 'new word')}`}><span aria-hidden="true">{got ? log.new : ''}</span><small aria-hidden="true">{d}</small></li>
    })}</ol>
  )
}

export function Home() {
  const s = useGame()
  const [picking, setPicking] = useState(false)
  const unit = currentUnit(s)
  const p = place(unit)
  const left = remainingToday(s)
  const log = today(s)
  const due = dueWords(s).length
  const all = learnedCount(s) === words.length
  const nextGrammar = grammar.filter((g) => g.unit >= Math.min(unit, s.startUnit)).find((g) => !s.lessons[g.id]) ?? grammar.find((g) => !s.lessons[g.id])
  const load = Math.min(10, Math.round((Math.min(log.new, s.goal) / s.goal) * 10))
  const preview = nextWords(s, Math.min(left, 3))
  return (
    <main className="home">
      <section className="hero" style={lookVars(unit)}>
        <Scene unit={unit} />
        <div className="hero-text">
          <p className="hero-place"><span lang="lv">{p.name}</span></p>
          <h1>{left ? `Sveiki${s.name ? `, ${s.name}` : ''}!` : all ? 'Tu zini visus vārdus!' : 'Šodien viss izdarīts!'} <small>{left ? 'Hello! Ready for today?' : all ? 'You have learned every word.' : 'All done for today!'}</small></h1>
          <p className="hero-count"><b>{Math.min(log.new, s.goal)}</b> of {s.goal} words today <button type="button" className="link" onClick={() => setPicking(true)}>Change amount</button></p>
          {left ? <LinkBtn to="/learn" big>{log.new ? `Learn ${left} more` : `Learn ${plural(left, 'word')}`}</LinkBtn> : !all && <LinkBtn to="/learn/extra" kind="plain" big>Learn 5 extra words</LinkBtn>}
          {preview.length > 0 && <p className="hero-next">Next: {preview.map((w) => <span key={w.id}><Picture of={w.emoji} /> <span lang="lv">{w.lv}</span></span>)}</p>}
        </div>
        <Hedgehog className="hero-hog" size="100%" mood={left ? 'happy' : 'cheer'} outfit={s.outfit} load={load} title={`Your hedgehog is carrying ${load} of 10 berries`} />
      </section>

      <section className="quick" aria-label="Also for today">
        <a className={`tile-link t-review ${due ? '' : 'is-calm'}`} href="#/review"><span className="tile-n">{due}</span><span><b>Review</b><br />{due ? `${plural(due, 'word is', 'words are')} ready to come back` : 'Nothing is due right now'}</span></a>
        {nextGrammar && <a className="tile-link t-grammar" href={`#/grammar/${nextGrammar.id}`}><Picture of={nextGrammar.emoji} /><span><b lang="lv">{nextGrammar.lv}</b><br />Grammar: {nextGrammar.en}</span></a>}
        <a className="tile-link t-play" href="#/play"><Picture of="🎮" /><span><b>Play</b><br />Eight quick games with your words</span></a>
        <div className="tile-week"><b>This week</b><Week /></div>
      </section>

      <section className="journey">
        <h2>Your journey around Latvia</h2>
        <p className="sub">Twelve towns, from your first hello to your first job interview. You can visit any town at any time.</p>
        <LatviaMap />
        <ol className="towns">{places.map((t) => {
          const u = unitProgress(s, t.unit)
          return <li key={t.unit}><a href={`#/town/${t.unit}`} className={`town ${t.unit === unit ? 'town-now' : ''}`} style={lookVars(t.unit)}><Scene unit={t.unit} /><span className="town-text"><b>{t.unit}. {t.name}</b><span>{t.en}</span></span><span className="town-share">{u.stamp ? <Icon name="star" size={18} /> : null}{Math.round(u.share * 100)}%</span></a></li>
        })}</ol>
      </section>
      {picking && <Dialog title="Words per day" onClose={() => setPicking(false)}><GoalPicker value={s.goal} onChange={setGoal} /></Dialog>}
    </main>
  )
}

export function Town({ unit }: { unit: number }) {
  const s = useGame()
  const p = place(unit)
  const u = unitProgress(s, unit)
  const stops = stopsOf(s, unit)
  const next = stops.findIndex((x) => x.done < 1)
  const to = (k: (typeof stops)[number]) => k.kind === 'words' ? (k.done >= 1 ? `/review/${k.id}` : `/topic/${k.id}`) : k.kind === 'grammar' ? `/grammar/${k.id}` : k.kind === 'dialogue' ? `/talk/${unit}` : `/challenge/${unit}`
  return (
    <main className="townpage" style={lookVars(unit)}>
      <header className="town-hero"><Scene unit={unit} /><a href="#/" className="round" aria-label="Back to the map"><Icon name="back" /></a><div className="town-title"><h1><span lang="lv">{p.name}</span></h1><p><b lang="lv">{p.lv}</b> {p.en}</p></div></header>
      <div className="town-info"><p className="lead">{p.about}.</p><p>{p.fact}</p><p className="town-count">{u.learned} of {u.total} words learned</p>{u.stamp && <Stamp unit={unit} small />}</div>
      <ol className="path">{stops.map((k, i) => (
        <li key={k.id} className={`stop stop-${k.kind} ${k.done >= 1 ? 'stop-done' : ''} ${i === next ? 'stop-next' : ''}`}>
          <a href={`#${to(k)}`}>
            <span className="stop-btn" style={{ '--share': `${k.done * 100}%` } as React.CSSProperties}><Picture of={k.emoji} />{k.done >= 1 && <span className="stop-tick"><Icon name="check" size={16} /></span>}</span>
            {i === next && <Hedgehog size={74} outfit={s.outfit} className="stop-hog" />}
            <span className="stop-text"><b lang="lv">{k.lv}</b><span>{k.kind === 'grammar' ? `Grammar: ${k.en}` : k.en}</span>{k.kind === 'words' && k.done > 0 && k.done < 1 && <small>{Math.round(k.done * topicById.get(k.id)!.words.length)} of {topicById.get(k.id)!.words.length} words</small>}{k.kind === 'challenge' && k.done < 1 && <small>Get 80% right to earn the {p.name} stamp</small>}</span>
          </a>
        </li>
      ))}</ol>
      <nav className="row town-nav" aria-label="Other towns">{unit > 1 && <Btn kind="plain" onClick={() => { location.hash = `/town/${unit - 1}`; scrollTo(0, 0) }}>{place(unit - 1).name}</Btn>}{unit < 12 && <Btn kind="plain" onClick={() => { location.hash = `/town/${unit + 1}`; scrollTo(0, 0) }}>{place(unit + 1).name}</Btn>}</nav>
    </main>
  )
}

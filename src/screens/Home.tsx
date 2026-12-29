import { useState } from 'react'
import { grammar, place, places, topicById, words } from '../lib/data'
import { currentUnit, dueWords, learnedCount, nextWords, remainingToday, stopsOf, today, unitProgress } from '../lib/progress'
import { update, useGame } from '../lib/store'
import { dayKey, dayNumber, mondayOf } from '../lib/time'
import { plural } from '../lib/util'
import { Btn, Dialog, Icon, LinkBtn, Picture } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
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

const LAND = 'M449.7 82.9L461.9 82.7L460.6 95.2L483.6 113.0L482.3 129.7L472.6 136.8L477.3 144.5L468.9 169.6L479.8 166.1L488.5 172.8L485.3 182.4L493.3 189.5L495.3 202.2L503.2 207.3L501.0 213.1L506.0 221.2L509.7 242.5L505.0 258.8L502.2 256.8L490.3 262.4L479.3 274.9L476.8 281.9L470.1 286.7L466.4 303.0L455.7 302.5L449.7 298.2L443.5 303.8L435.7 298.2L424.0 298.9L414.6 312.6L407.6 317.1L400.4 315.6L397.4 319.3L389.4 317.8L375.5 309.4L368.5 295.9L335.1 265.6L332.9 259.0L311.2 256.6L292.1 251.7L285.1 238.6L280.9 223.2L278.1 220.6L276.4 225.5L273.6 224.9L264.9 229.0L251.2 242.7L246.5 243.1L240.0 238.8L227.6 244.2L216.6 237.1L208.1 234.3L198.9 235.2L197.7 231.8L191.0 232.0L184.5 235.2L168.6 229.4L160.6 231.3L156.6 237.3L153.1 238.2L143.4 224.5L125.7 232.6L115.0 226.6L94.3 227.3L86.1 223.8L57.7 237.5L51.5 237.8L39.3 246.8L33.1 248.3L26.4 256.2L23.6 266.1L14.2 267.6L8.2 244.6L10.4 212.0L12.2 212.0L13.4 223.4L12.4 225.1L14.7 227.7L15.7 226.6L15.4 217.2L9.9 206.7L14.4 189.3L13.9 171.5L25.9 161.6L36.8 148.8L39.1 140.6L39.6 113.2L58.7 79.3L63.7 75.4L79.4 73.7L113.0 55.5L121.7 54.0L120.5 67.9L125.0 75.4L150.9 99.7L157.6 102.9L166.8 137.4L172.3 142.3L184.0 146.0L188.7 152.2L196.7 153.9L214.6 148.1L220.3 141.0L232.5 134.2L245.5 117.0L246.0 106.1L242.8 79.9L243.8 72.0L242.5 62.8L238.5 55.5L239.0 39.6L245.7 39.8L247.5 35.5L254.7 29.7L265.2 29.5L268.7 24.0L274.4 25.9L278.1 22.9L283.6 22.0L291.8 14.7L298.5 15.4L301.0 24.0L303.0 24.8L306.8 21.8L304.3 16.5L306.5 13.4L309.5 18.4L314.5 19.9L318.7 24.8L324.4 27.6L327.2 33.2L337.6 32.5L341.9 41.1L357.3 42.8L358.1 51.6L367.8 60.4L376.7 73.7L385.9 78.4L390.7 84.4L393.7 82.7L397.1 83.8L404.6 77.4L411.3 77.4L416.6 70.3L424.0 72.4L431.3 80.1L447.4 84.2L449.7 82.9Z'
const spots: [number, number][] = [[234, 162], [192, 164], [54, 100], [84, 152], [26, 210], [186, 202], [232, 214], [440, 212], [392, 290], [318, 118], [274, 134], [312, 74]]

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
      {picking && <Dialog title="Words per day" onClose={() => setPicking(false)}><GoalPicker value={s.goal} onChange={(goal) => update(() => ({ goal }))} /></Dialog>}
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

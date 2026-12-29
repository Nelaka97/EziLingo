import { useMemo, useState } from 'react'
import { places } from '../lib/data'
import { plural } from '../lib/util'
import { LAND, spots } from '../ui/latvia'
import { Btn, Picture } from '../ui/bits'
import { Bars, Columns, Split } from './charts'
import { download, Face, Head, Panel, useDesk, Who } from './parts'
import { ago, daily, dateText, dayOf, dayText, describe, doing, groupNames, hardWords, hours, isOnline, lastDays, lasting, lessons, nameOf, overview, problems, quiet, rows, shortDay, tally, timeText, type Group, type LessonStat, type Row } from './stats'
import type { Person } from './types'

/** Where everyone is on the journey: one dot per town, bigger with more people. */
function Journey({ people }: { people: Person[] }) {
  const [on, setOn] = useState<number>()
  const { now } = useDesk()
  const at = places.map((p) => people.filter((x) => x.progress.unit === p.unit))
  const most = Math.max(1, ...at.map((l) => l.length))
  const show = on === undefined ? undefined : at[on]
  return (
    <div className="journey-map">
      <svg viewBox="-4 0 524 334" role="group" aria-label="Map of Latvia with the number of people in each town">
        <path d={LAND} className="j-side" transform="translate(0 7)" /><path d={LAND} className="j-land" />
        <polyline points={spots.map((p) => p.join()).join(' ')} className="j-route" />
        {places.map((p, i) => {
          const [x, y] = spots[i], n = at[i].length, r = n ? 11 + Math.sqrt(n / most) * 11 : 5
          const live = at[i].some((q) => isOnline(q, now))
          return <g key={p.unit} className={`j-town ${[2, 6, 7].includes(p.unit) ? 'crowded' : ''} ${n ? '' : 'is-empty'} ${on === i ? 'on' : ''}`} tabIndex={0} role="img" aria-label={`${p.name}: ${plural(n, 'person', 'people')}${n ? `, ${at[i].slice(0, 6).map(nameOf).join(', ')}` : ''}`} onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} onPointerLeave={() => setOn(undefined)} onFocus={() => setOn(i)} onBlur={() => setOn(undefined)}>
            <circle cx={x} cy={y} r="24" fill="transparent" />{live && <circle cx={x} cy={y} r={r + 5} className="j-live" />}<circle cx={x} cy={y} r={r} className="j-dot" />
            {n > 0 && <text x={x} y={y + 5} className="j-n">{n}</text>}<text x={p.unit === 1 ? x + r + 6 : x} y={p.unit === 1 ? y + 5 : [3, 11, 12, 2].includes(p.unit) ? y - r - 6 : y + r + 15} style={p.unit === 1 ? { textAnchor: 'start' } : undefined} className="j-name">{p.name}</text></g>
        })}
      </svg>
      <p className="j-caption" aria-hidden="true">{show ? <><b>{places[on!].name}</b> ({places[on!].en}): {show.length ? show.slice(0, 5).map(nameOf).join(', ') + (show.length > 5 ? ` and ${show.length - 5} more` : '') : 'nobody right now'}</> : 'Point at or tap a town to see who is there.'}</p>
    </div>
  )
}

export function Overview() {
  const { data, visits, days, from, now } = useDesk()
  const people = data.people
  const o = useMemo(() => overview(people, visits, from), [people, visits, from])
  const list = useMemo(() => lastDays(days, now), [days, dayOf(now)]) // eslint-disable-line react-hooks/exhaustive-deps
  const d = useMemo(() => daily(people, visits, list), [people, visits, list])
  const top = useMemo(() => lessons(visits).slice(0, 6), [visits])
  const feed = useMemo(() => rows(visits).filter((r) => describe(r.ev).group !== 'pages').slice(0, 9), [visits])
  const issues = useMemo(() => problems(visits), [visits])
  const online = people.filter((p) => isOnline(p, now))
  const gone = quiet(people, now)
  const labels = list.map(shortDay)
  const every = days === 7 ? 1 : days === 30 ? 10 : 15
  const by = new Map(people.map((p) => [p.uid, p]))
  if (!people.length) return <><Head title="Overview" period={false} /><Panel title="Nobody has played yet"><p>People appear here a few seconds after they start the game with Firebase connected. Share the link, or open the game yourself to see your own row.</p></Panel></>
  return (
    <>
      <Head title="Overview" />
      <section className="top">
        <div className="top-map"><h2>Where everyone is</h2><Journey people={people} /></div>
        <div className="now"><h2>{online.length ? `${online.length} online now` : 'Nobody online now'}</h2>
          {online.length ? <ul>{online.slice(0, 6).map((p) => <li key={p.uid}><Face person={p} /><span><Who person={p} uid={p.uid} /><small>{doing(p.at)}</small></span></li>)}</ul> : <p>{people[0] && <>Last here: <Who person={people[0]} uid={people[0].uid} />, {ago(people[0].seen, now)}.</>}</p>}
          {online.length > 6 && <a href="#/people">See all {online.length}</a>}
        </div>
      </section>
      <dl className="figures">
        <div><dt>People in total</dt><dd>{people.length}</dd><small>{people.filter((p) => p.kind === 'google').length} signed in, {people.filter((p) => p.kind === 'guest').length} guests</small></div>
        <div><dt>New</dt><dd>{o.fresh}</dd><small>{o.back} came back on another day</small></div>
        <div><dt>Active</dt><dd>{o.active}</dd><small>{plural(o.visits, 'visit')}</small></div>
        <div><dt>Time played</dt><dd>{lasting(o.secs)}</dd><small>{o.visits ? lasting(o.secs / o.visits) : '0 min'} per visit</small></div>
        <div><dt>Lessons finished</dt><dd>{o.lessons}</dd><small>{plural(o.goals, 'daily goal')} reached</small></div>
        <div><dt>Right answers</dt><dd>{Math.round(o.right * 100)}%</dd><small>of {o.answers.toLocaleString('en-GB')} answers</small></div>
      </dl>
      <div className="grid2">
        <Panel title="People active each day"><Columns labels={labels} every={every} unit="people" series={[{ name: 'Signed in', values: d.google }, { name: 'Guests', values: d.guest }]} /></Panel>
        <Panel title="New people each day"><Columns labels={labels} every={every} unit="people" series={[{ name: 'Signed in', values: d.joined }, { name: 'Guests', values: d.guests }]} /></Panel>
        <Panel title="What just happened"><Feed list={feed} by={by} /><a href="#/activity">See all activity</a></Panel>
        <div className="stackup">
          <Panel title="Most opened"><Bars list={top.map((l) => ({ key: l.path, label: <><Picture of={l.emoji} /> {l.text}</>, n: l.opened }))} /><a href="#/learning">See learning</a></Panel>
          <Panel title="Worth a look">
            {!issues.length && !gone.length && <p>Nothing needs you. No problems were recorded and nobody has gone quiet.</p>}
            <ul className="todo">{issues.length > 0 && <li><span aria-hidden="true">⚠️</span><a href="#/problems">{plural(issues.length, 'kind of problem', 'kinds of problems')} recorded</a></li>}
              {gone.length > 0 && <li><span aria-hidden="true">💤</span><span><a href="#/people?quiet">{plural(gone.length, 'signed-in person has', 'signed-in people have')} been away for a week</a><small>{gone.slice(0, 3).map(nameOf).join(', ')}{gone.length > 3 && ` and ${gone.length - 3} more`}</small></span></li>}</ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
export function Feed({ list, by, who = true }: { list: Row[]; by: Map<string, Person>; who?: boolean }) {
  const { now } = useDesk()
  if (!list.length) return <p className="none">Nothing in this period.</p>
  return <ul className="feed">{list.map((r) => { const d = describe(r.ev); return <li key={r.id} className={d.group === 'problems' ? 'is-bad' : ''}><Picture of={d.emoji} /><span>{who && <><Who person={by.get(r.uid)} uid={r.uid} /> </>}<span>{d.text}</span></span><time dateTime={new Date(r.at).toISOString()} title={`${dateText(r.at)}, ${timeText(r.at)}`}>{who ? ago(r.at, now) : timeText(r.at)}</time></li> })}</ul>
}

export function Activity() {
  const { data, visits } = useDesk()
  const [group, setGroup] = useState<Group | 'all'>('all')
  const [find, setFind] = useState('')
  const [most, setMost] = useState(100)
  const by = useMemo(() => new Map(data.people.map((p) => [p.uid, p])), [data.people])
  const all = useMemo(() => rows(visits), [visits])
  const list = useMemo(() => {
    const q = find.trim().toLowerCase()
    return all.filter((r) => { const d = describe(r.ev); if (group !== 'all' && d.group !== group) return false; if (!q) return true; const p = by.get(r.uid); return `${p ? `${nameOf(p)} ${p.email}` : ''} ${d.text}`.toLowerCase().includes(q) })
  }, [all, group, find, by])
  const shown = list.slice(0, most)
  const parts = [...Map.groupBy(shown, (r) => dayOf(r.at))]
  return (
    <>
      <Head title="Activity" about="Everything that happened in the game, newest first. It updates by itself." />
      <div className="tools">
        <label className="field"><b>Find</b><input type="search" value={find} placeholder="Name, email, lesson…" onChange={(e) => { setFind(e.target.value); setMost(100) }} /></label>
        <label className="field"><b>Show</b><select value={group} onChange={(e) => { setGroup(e.target.value as Group | 'all'); setMost(100) }}><option value="all">Everything</option>{Object.entries(groupNames).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <Btn kind="plain" disabled={!list.length} onClick={() => download('ezilingo-activity', ['Time', 'Person', 'Email', 'Type', 'What happened', 'Device', 'Visit'], list.map((r) => { const d = describe(r.ev), p = by.get(r.uid); return [new Date(r.at).toISOString(), p ? nameOf(p) : 'Deleted person', p?.email ?? '', groupNames[d.group], d.text, r.visit.device ? `${r.visit.device.os} ${r.visit.device.browser}` : '', r.visit.id] }))}>Download {list.length.toLocaleString('en-GB')} rows</Btn>
      </div>
      {!list.length && <p className="none">{all.length ? 'Nothing matches. Try another word or show everything.' : 'Nothing was recorded in this period.'}</p>}
      {parts.map(([day, l]) => <section key={day} className="log-day"><h2>{dayText(day)}</h2><ul className="log">{l.map((r) => { const d = describe(r.ev); const p = by.get(r.uid); return <li key={r.id} className={d.group === 'problems' ? 'is-bad' : ''}><time dateTime={new Date(r.at).toISOString()}>{timeText(r.at)}</time><Face person={p} size={28} /><Who person={p} uid={r.uid} /><span className="log-what"><Picture of={d.emoji} /> {d.text}</span></li> })}</ul></section>)}
      {list.length > most && <Btn kind="plain" onClick={() => setMost(most + 200)}>Show 200 more</Btn>}
    </>
  )
}

const kinds: [string, (l: LessonStat) => boolean][] = [['Words and reviews', (l) => l.sort === 'words' || l.sort === 'review'], ['Grammar', (l) => l.sort === 'grammar'], ['Conversations and challenges', (l) => l.sort === 'talk' || l.sort === 'challenge'], ['Games', (l) => l.sort === 'game']]
export function Learning() {
  const { data, visits } = useDesk()
  const [all, setAll] = useState(false)
  const list = useMemo(() => lessons(visits), [visits])
  const hard = useMemo(() => hardWords(visits), [visits])
  const ps = data.people
  const steps = [['Started the game', ps.length], ['Learned 10 words', ps.filter((p) => p.progress.words >= 10).length], ['Finished a lesson', ps.filter((p) => p.progress.lessons > 0).length], ['Learned 100 words', ps.filter((p) => p.progress.words >= 100).length], ['Passed a town challenge', ps.filter((p) => p.progress.stamps > 0).length], ['Learned 300 words', ps.filter((p) => p.progress.words >= 300).length]] as const
  return (
    <>
      <Head title="Learning" about="What people choose, how it goes, and what is hard." />
      <div className="grid2">
        <Panel title="How far people get" about="Everyone so far, not only this period."><Bars max={Math.max(1, ps.length)} list={steps.map(([label, n]) => ({ key: label, label, n }))} /></Panel>
        <Panel title="Hardest words" about="Counted when the first answer was wrong.">{hard.length ? <><ol className="hard">{hard.slice(0, all ? 60 : 8).map((h) => <li key={h.word.id}><Picture of={h.word.emoji} /><span><b lang="lv">{h.word.lv}</b><small>{h.word.en}</small></span><span className="num"><b>{h.misses}</b><small>{plural(h.misses, 'miss', 'misses').split(' ')[1]}, {plural(h.people, 'person', 'people')}</small></span></li>)}</ol>{hard.length > 8 && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show more words'}</button>}</> : <p className="none">No wrong answers in this period.</p>}</Panel>
      </div>
      {kinds.map(([name, fits]) => { const l = list.filter(fits); return <Panel key={name} title={name} wide>{l.length ? <div className="scroll"><table className="sheet"><thead><tr><th>{name === 'Games' ? 'Game' : 'Lesson'}</th><th className="num">People</th><th className="num">Opened</th><th className="num">Finished</th><th className="num">Right answers</th></tr></thead><tbody>{l.map((x) => <tr key={x.path}><th scope="row"><Picture of={x.emoji} /> {x.text}</th><td className="num">{x.people}</td><td className="num">{x.opened}</td><td className="num">{x.finished}</td><td className="num">{x.score ? `${x.score}%` : 'not scored'}</td></tr>)}</tbody></table></div> : <p className="none">Nobody opened these in this period.</p>}</Panel> })}
    </>
  )
}

const langName = (code: string) => { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code } catch { return code } }
export function Devices() {
  const { visits } = useDesk()
  const of = (f: Parameters<typeof tally>[1]) => tally(visits, f)
  const bars = (l: { name: string; n: number }[]) => (l.length ? <Bars list={l.slice(0, 8).map((x) => ({ key: x.name, label: x.name, n: x.n }))} /> : <p className="none">Nothing recorded in this period.</p>)
  const clock = hours(visits.filter((v) => !v.more))
  return (
    <>
      <Head title="Devices" about="Counted in people. Someone who uses a phone and a computer counts once for each." />
      <div className="grid2">
        <Panel title="Type"><Split unit="people" list={of((v) => v.device && v.device.type[0].toUpperCase() + v.device.type.slice(1))} /></Panel>
        <Panel title="Opened from" about="People can add the game to their home screen."><Split unit="people" list={of((v) => v.device && (v.device.installed ? 'Home screen' : 'Browser'))} /></Panel>
        <Panel title="System">{bars(of((v) => v.device?.os))}</Panel>
        <Panel title="Browser">{bars(of((v) => v.device?.browser))}</Panel>
        <Panel title="Device language">{bars(of((v) => (v.device?.lang ? langName(v.device.lang) : undefined)))}</Panel>
        <Panel title="Time zone" about="The closest thing to a location. No addresses are recorded.">{bars(of((v) => v.device?.zone.replace(/_/g, ' ') || undefined))}</Panel>
        <Panel title="Screen size">{bars(of((v) => v.device?.screen || undefined))}</Panel>
        <Panel title="When people start playing" about="In your own time zone."><Columns labels={clock.map((_, h) => `${String(h).padStart(2, '0')}:00`)} every={6} unit="visits" series={[{ name: 'Visits', values: clock }]} /></Panel>
      </div>
    </>
  )
}

export function Problems() {
  const { visits, data, now } = useDesk()
  const list = useMemo(() => problems(visits), [visits])
  const by = new Map(data.people.map((p) => [p.uid, p]))
  return (
    <>
      <Head title="Problems" about="Errors the game ran into on people’s devices, grouped when they are the same." />
      {!list.length && <Panel title="No problems recorded" wide><p>If the game breaks on someone’s device, the message shows up here with the person and device.</p></Panel>}
      {list.map((p) => { const [what, where] = p.text.split(' | '); return <section key={p.text} className="box wide problem"><h2>{what}</h2>{where && <code>{where}</code>}<p>{plural(p.times, 'time')}, last {ago(p.last, now)}</p><p>Seen by {[...p.who].slice(0, 6).map((u, i) => <span key={u}>{i > 0 && ', '}<Who person={by.get(u)} uid={u} /></span>)}{p.who.size > 6 && ` and ${p.who.size - 6} more`}</p><p className="hint">On {[...p.on].slice(0, 4).join('; ')}</p></section> })}
    </>
  )
}

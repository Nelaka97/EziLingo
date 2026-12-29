import { useEffect, useMemo, useState } from 'react'
import { grammar, places, wordById, words } from '../lib/data'
import { unitProgress } from '../lib/progress'
import { dayKey } from '../lib/time'
import type { GameState } from '../lib/types'
import { plural } from '../lib/util'
import { Btn, Dialog, Picture, Stars } from '../ui/bits'
import { Bars, Columns, Weave } from './charts'
import { download, Face, Head, Panel, useDesk } from './parts'
import { Feed } from './Pages'
import { activeDays, ago, dateText, dayOf, dayText, deviceText, doing, isOnline, lastDays, lasting, nameOf, quiet, rows, shortDay, streakNow, timeText, titleOf } from './stats'
import type { Person, Visit } from './types'

const filters = { all: 'Everyone', google: 'Signed in', guest: 'Guests', online: 'Online now', quiet: 'Away for a week', blocked: 'Blocked' }
type Filter = keyof typeof filters
const sorts = { seen: 'Last here', first: 'Newest', words: 'Most words', streak: 'Longest streak', secs: 'Most time', name: 'Name' }
type SortBy = keyof typeof sorts

export function People() {
  const { data, now } = useDesk()
  const [filter, setFilter] = useState<Filter>(location.hash.endsWith('?quiet') ? 'quiet' : 'all')
  const [sort, setSort] = useState<SortBy>('seen')
  const [find, setFind] = useState('')
  const [most, setMost] = useState(100)
  const today = dayOf(now)
  const days = useMemo(() => activeDays(data.visits), [data.visits])
  const list = useMemo(() => {
    const away = new Set(quiet(data.people, now).map((p) => p.uid))
    const fits: Record<Filter, (p: Person) => boolean> = { all: () => true, google: (p) => p.kind === 'google', guest: (p) => p.kind === 'guest', online: (p) => isOnline(p, now), quiet: (p) => away.has(p.uid), blocked: (p) => data.blocked.has(p.uid) }
    const q = find.trim().toLowerCase()
    const by: Record<SortBy, (a: Person, b: Person) => number> = { seen: (a, b) => b.seen - a.seen, first: (a, b) => b.first - a.first, words: (a, b) => b.progress.words - a.progress.words, streak: (a, b) => streakNow(b, today) - streakNow(a, today), secs: (a, b) => b.secs - a.secs, name: (a, b) => nameOf(a).localeCompare(nameOf(b)) }
    return data.people.filter((p) => fits[filter](p) && (!q || `${nameOf(p)} ${p.email}`.toLowerCase().includes(q))).sort(by[sort])
  }, [data, filter, sort, find, now, today])
  return (
    <>
      <Head title="People" period={false} about={`${plural(data.people.filter((p) => p.kind === 'google').length, 'person', 'people')} signed in with Google and ${plural(data.people.filter((p) => p.kind === 'guest').length, 'guest')} so far.`} />
      <div className="tools">
        <label className="field"><b>Find</b><input type="search" value={find} placeholder="Name or email" onChange={(e) => setFind(e.target.value)} /></label>
        <label className="field"><b>Show</b><select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>{Object.entries(filters).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="field"><b>Order</b><select value={sort} onChange={(e) => setSort(e.target.value as SortBy)}>{Object.entries(sorts).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <Btn kind="plain" disabled={!list.length} onClick={() => download('ezilingo-people', ['Name', 'Email', 'Type', 'First visit', 'Signed up', 'Last here', 'Visits', 'Minutes', 'Town', 'Words', 'Known well', 'Level', 'Points', 'Streak', 'Best streak', 'Daily amount', 'Lessons', 'Stamps', 'Device', 'Language', 'Time zone'], list.map((p) => [nameOf(p), p.email, p.kind === 'google' ? 'Signed in' : 'Guest', new Date(p.first).toISOString(), p.joined ? new Date(p.joined).toISOString() : '', new Date(p.seen).toISOString(), p.visits, Math.round(p.secs / 60), places[p.progress.unit - 1].name, p.progress.words, p.progress.known, p.progress.level, p.progress.xp, streakNow(p, today), p.progress.bestStreak, p.progress.goal, p.progress.lessons, p.progress.stamps, p.device ? deviceText(p.device) : '', p.device?.lang ?? '', p.device?.zone ?? '']))}>Download the list</Btn>
      </div>
      {!list.length ? <p className="none">{data.people.length ? 'Nobody matches.' : 'Nobody has played yet.'}</p> : (
        <ul className="people">
          <li className="people-head" aria-hidden="true"><span>Person</span><span>Working on</span><span>Words</span><span>Streak</span><span>Last 14 days</span><span>Last here</span></li>
          {list.slice(0, most).map((p) => (
            <li key={p.uid}><a href={`#/person/${p.uid}`}>
              <span className="p-name"><Face person={p} /><span><b>{nameOf(p)}</b><small>{data.blocked.has(p.uid) ? 'Blocked' : p.email || 'Not signed in'}</small></span></span>
              <span className="p-doing"><span>{doing(p.at)}</span><small>{places[p.progress.unit - 1].name}, level {p.progress.level}, {p.device ? `${p.device.os} ${p.device.type}` : 'device not shared'}</small></span>
              <span className="p-words num"><b>{p.progress.words}</b><small> words</small></span>
              <span className="p-streak num"><b>{streakNow(p, today)}</b><small> day streak</small></span>
              <span className="p-weave"><Weave days={days.get(p.uid)} today={today} /></span>
              <span className="p-seen">{isOnline(p, now) ? <b className="live">Online</b> : ago(p.seen, now)}</span>
            </a></li>
          ))}
        </ul>
      )}
      {list.length > most && <Btn kind="plain" onClick={() => setMost(most + 100)}>Show 100 more</Btn>}
    </>
  )
}

export function PersonPage({ uid }: { uid: string }) {
  const { data, source, now } = useDesk()
  const p = data.people.find((x) => x.uid === uid)
  const [state, setState] = useState<GameState | null | 'error'>()
  const [visits, setVisits] = useState<Visit[] | 'error'>()
  const [asking, setAsking] = useState<'block' | 'erase'>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const seen = p?.seen
  useEffect(() => {
    let live = true
    source.progress(uid).then((s) => { if (live) setState(s) }, () => { if (live) setState('error') })
    source.visitsOf(uid).then((v) => { if (live) setVisits(v) }, () => { if (live) setVisits('error') })
    return () => { live = false }
  }, [source, uid, seen])
  const back = <a href="#/people" className="back">All people</a>
  if (!p) return <>{back}<Head title="This person is not here" period={false} about="Their records were deleted, or the link is wrong." /></>
  const today = dayOf(now)
  const s = state && state !== 'error' ? state : null
  const mine = Array.isArray(visits) ? visits : []
  const blocked = data.blocked.has(uid)
  const act = async (f: () => Promise<void>, then?: () => void) => { setBusy(true); setError(''); try { await f(); setAsking(undefined); then?.() } catch { setAsking(undefined); setError('That did not work. Check your connection and try again.') } finally { setBusy(false) } }
  const answers = mine.reduce((n, v) => n + v.answers, 0), right = mine.reduce((n, v) => n + v.right, 0)
  const days = lastDays(30, now)
  const hard = s ? Object.entries(s.words).filter(([, w]) => w.wrong > 0).sort((a, b) => b[1].wrong - a[1].wrong).slice(0, 8) : []
  const done = s ? Object.entries(s.lessons).sort((a, b) => b[1].day - a[1].day) : []
  const used = [...new Map(mine.filter((v) => v.device).map((v) => [deviceText(v.device), v])).values()]
  const lessonName = (id: string) => titleOf(id.startsWith('g-') || grammar.some((g) => g.id === id) ? `/grammar/${id}` : id[0] === 'd' ? `/talk/${id.slice(1)}` : `/challenge/${id.slice(1)}`)
  const by = new Map([[uid, p]])
  return (
    <>
      {back}
      <header className="person"><Face person={p} size={72} /><div><h1>{nameOf(p)}</h1><p>{p.kind === 'google' ? p.email : 'Guest, not signed in'}{blocked && <b className="tag-bad">Blocked</b>}</p><p className="sub">{isOnline(p, now) ? <><b className="live">Online</b> {doing(p.at)}</> : <>Last here {ago(p.seen, now)}: {doing(p.at)}</>}</p></div>
        <div className="person-do"><Btn kind="plain" disabled={busy} onClick={() => (blocked ? void act(() => source.block(p, false)) : setAsking('block'))}>{blocked ? 'Unblock' : 'Block'}</Btn><Btn kind="plain" disabled={busy} onClick={() => setAsking('erase')}>Delete records</Btn></div></header>
      {error && <p className="error" role="alert">{error}</p>}
      <dl className="figures">
        <div><dt>Words learned</dt><dd>{p.progress.words}</dd><small>of {words.length}, {p.progress.known} known well</small></div>
        <div><dt>Level</dt><dd>{p.progress.level}</dd><small>{p.progress.xp.toLocaleString('en-GB')} points</small></div>
        <div><dt>Streak</dt><dd>{streakNow(p, today)}</dd><small>best {plural(p.progress.bestStreak, 'day')}</small></div>
        <div><dt>Time played</dt><dd>{lasting(p.secs)}</dd><small>{plural(p.visits, 'visit')}</small></div>
        <div><dt>Right answers</dt><dd>{answers ? `${Math.round((right / answers) * 100)}%` : 'None yet'}</dd><small>of {answers.toLocaleString('en-GB')}</small></div>
        <div><dt>Daily amount</dt><dd>{p.progress.goal}</dd><small>new words a day</small></div>
      </dl>
      <div className="grid2">
        <div className="stackup">
        <Panel title="New words each day" about={p.kind === 'guest' ? undefined : 'The last 30 days.'}>{s ? <Columns labels={days.map(shortDay)} every={10} unit="new words" series={[{ name: 'New words', values: days.map((d) => s.days[dayKey(d)]?.new ?? 0) }]} /> : <Detail state={state} guest={p.kind === 'guest'} />}</Panel>
        {s && <Panel title="Hard for them">{hard.length ? <ol className="hard">{hard.map(([id, w]) => { const x = wordById.get(id)!; return <li key={id}><Picture of={x.emoji} /><span><b lang="lv">{x.lv}</b><small>{x.en}</small></span><span className="num"><b>{w.wrong}</b><small>wrong, {w.right} right</small></span></li> })}</ol> : <p className="none">No wrong answers yet.</p>}</Panel>}
        {s && <Panel title={`Lessons finished: ${done.length}`}>{done.length ? <ul className="done-list">{done.map(([id, l]) => { const t = lessonName(id); return <li key={id}><Picture of={t.emoji} /><span>{t.text}<small>{dayText(l.day)}</small></span><Stars n={l.stars} /></li> })}</ul> : <p className="none">No lessons finished yet.</p>}</Panel>}
        </div>
        <div className="stackup">
        <Panel title="The journey" about={`Now in ${places[p.progress.unit - 1].name}. Words and lessons done in each town.`}>{s ? <Bars short max={100} list={places.map((t) => { const u = unitProgress(s, t.unit); return { key: t.name, label: `${t.unit}. ${t.name}${u.stamp ? ' ★' : ''}`, n: Math.round(u.share * 100), shown: `${Math.round(u.share * 100)}%` } })} /> : <Detail state={state} guest={p.kind === 'guest'} />}</Panel>
        <Panel title="About them"><dl className="facts2"><div><dt>First visit</dt><dd>{dateText(p.first)}</dd></div>{p.joined > 0 && <div><dt>Signed up</dt><dd>{dateText(p.joined)}</dd></div>}<div><dt>Badges, stamps</dt><dd>{p.progress.badges} of 12, {p.progress.stamps} of 12</dd></div>{p.device && <><div><dt>Language</dt><dd>{p.device.lang}</dd></div><div><dt>Time zone</dt><dd>{p.device.zone.replace(/_/g, ' ')}</dd></div></>}<div><dt>ID</dt><dd><code>{p.uid}</code></dd></div></dl></Panel>
        <Panel title="Devices">{!p.activity ? <p>They chose not to share visits and devices.</p> : used.length ? <ul className="feed">{used.map((v) => <li key={v.id}><Picture of={{ phone: '📱', tablet: '📲', computer: '💻' }[v.device!.type]} /><span>{deviceText(v.device)}<small>{v.device!.screen}{v.device!.installed && ', on the home screen'}</small></span><time>{ago(v.start, now)}</time></li>)}</ul> : <p className="none">None recorded.</p>}</Panel>
        </div>
      </div>
      <Panel title="Visits" wide>
        {visits === undefined ? <p className="none">Loading…</p> : visits === 'error' ? <p className="error">The visits could not load. Reload the page to try again.</p> : !mine.length ? <p className="none">{p.activity ? 'No visits are stored.' : 'They chose not to share visits.'}</p>
          : <div className="visits">{mine.slice(0, 60).map((v, i) => <details key={v.id} open={i === 0}><summary><b>{dayText(dayOf(v.start))}, {timeText(v.start)}</b><span>{lasting(v.secs)}, {deviceText(v.device)}{v.answers ? `, ${v.right} of ${v.answers} right` : ''}</span></summary><Feed who={false} by={by} list={rows([v]).filter((r) => r.ev.k !== 'visit').reverse()} /></details>)}{mine.length > 60 && <p className="hint">Showing the newest 60 of {mine.length} visits.</p>}</div>}
      </Panel>
      {asking === 'block' && <Dialog title={`Block ${nameOf(p)}?`} onClose={() => setAsking(undefined)}><p>Their progress stops saving to the account, they leave the weekly board, and nothing new is recorded. They can still play on their own device. You can undo this.</p><div className="row"><Btn kind="plain" onClick={() => setAsking(undefined)}>Cancel</Btn><Btn disabled={busy} onClick={() => void act(() => source.block(p, true))}>Block</Btn></div></Dialog>}
      {asking === 'erase' && <Dialog title={`Delete the records of ${nameOf(p)}?`} onClose={() => setAsking(undefined)}><p>This deletes their saved progress, visits and board row from the database for good. If they play again, their device starts a new record{p.kind === 'google' ? ' and saves its own copy of the progress. Block them too if you do not want that' : ''}.</p>{p.kind === 'google' && <p>Their sign-in itself stays in Firebase. Remove it under Authentication, Users.</p>}<div className="row"><Btn kind="plain" onClick={() => setAsking(undefined)}>Keep them</Btn><Btn className="btn-no" disabled={busy} onClick={() => void act(() => source.erase(p), () => { location.hash = '/people' })}>Delete records</Btn></div></Dialog>}
    </>
  )
}
const Detail = ({ state, guest }: { state: unknown; guest: boolean }) => <p className="none">{state === undefined ? 'Loading…' : state === 'error' ? 'This could not load. Reload the page to try again.' : guest ? 'Guests keep their progress on their own device, so only the totals above are known.' : 'No saved progress yet.'}</p>

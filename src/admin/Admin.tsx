import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { cloudReady } from '../cloud/config'
import { usePath } from '../lib/router'
import { Btn } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { DeskContext, Head, PERIODS, type Desk } from './parts'
import { dayOf, isOnline } from './stats'
import type { Data, Source } from './types'
import type { Door } from './live'
import { Activity, Devices, Learning, Overview, Problems } from './Pages'
import { People, PersonPage } from './People'
import { Settings } from './Settings'

const live = () => import('./live')
/** Decides what to show: the sign-in page, a closed door, or the panel. */
export function Admin() {
  const demo = new URLSearchParams(location.search).has('demo')
  const [door, setDoor] = useState<Door | null>(null)
  const [source, setSource] = useState<Source | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (demo) { void import('./demo').then((m) => setSource(m.demoSource())); return }
    if (!cloudReady) return
    let stop = () => {}, gone = false
    live().then((m) => { if (!gone) stop = m.watchDoor((d) => { setDoor(d); setSource(d.at === 'in' ? m.liveSource(d.email) : null) }) }).catch(() => setDoor({ at: 'offline' }))
    return () => { gone = true; stop() }
  }, [demo])
  const enter = () => { setError(''); live().then((m) => m.enter()).catch((e: { code?: string }) => { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') setError(e.code === 'auth/popup-blocked' ? 'Your browser blocked the Google window. Allow pop-ups for this page and try again.' : e.code === 'auth/unauthorized-domain' ? 'Add this web address to the authorised domains in Firebase, then try again.' : 'Google sign-in did not work. Check your connection and try again.') }) }
  const leave = () => void live().then((m) => m.leave())
  const sample = <a href="?demo">Look around with sample data</a>

  if (source) return <Panel source={source} onLeave={demo ? () => { location.search = '' } : leave} />
  if (demo) return <Gate title="Opening the panel" />
  if (!cloudReady) return <Gate title="The panel is not connected yet"><p>It reads from the same Firebase project as Google sign-in. Follow “Turn on Google sign-in” and “The owner’s panel” in the README, then deploy again.</p><p>{sample}</p></Gate>
  if (!door) return <Gate title="Opening the panel" />
  if (door.at === 'offline') return <Gate title="No connection"><p>The panel could not reach the database. Check your connection.</p><Btn onClick={() => location.reload()}>Try again</Btn></Gate>
  if (door.at === 'not-owner') return (
    <Gate title="This page is for the owner"><p>You are signed in as <b>{door.email}</b>, which is not on the owner list.</p>
      <details><summary>I am the owner</summary><ol><li>Open Firestore Database in the Firebase console.</li><li>Start a collection named <code>admins</code>.</li><li>Add a document with this ID: <code>{door.email}</code>. It needs no fields, but the console asks for one, so add <code>owner</code> with any text.</li><li>Reload this page.</li></ol><p>If that is done, check that the newest <code>firestore.rules</code> are published.</p></details>
      <div className="row row-left"><Btn onClick={leave}>Use another account</Btn><a href="../">Go to the game</a></div></Gate>
  )
  return <Gate title="Owner’s panel"><p>See who is learning, how far they are and what needs fixing.</p><Btn big onClick={enter}>Sign in with Google</Btn>{error && <p className="error" role="alert">{error}</p>}</Gate>
}
const Gate = ({ title, children }: { title: string; children?: ReactNode }) => <main className="gate"><Hedgehog size={170} mood="happy" /><div className="gate-in"><h1>{title}</h1>{children}</div></main>

const tabs = [['', 'Overview'], ['people', 'People'], ['activity', 'Activity'], ['learning', 'Learning'], ['devices', 'Devices'], ['problems', 'Problems'], ['settings', 'Settings']]

function Panel({ source, onLeave }: { source: Source; onLeave: () => void }) {
  const path = usePath()
  const [, a = '', b] = path.split('/')
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState('')
  const [now, setNow] = useState(Date.now)
  const [days, setDays] = useState(() => { const n = Number(localStorage.getItem('ezilingo-admin-days')); return PERIODS.includes(n) ? n : 30 })
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(id) }, [])
  // The strip of 14 days needs two weeks, also when the period is one.
  useEffect(() => source.watch(Math.max(14, days), (d) => { setData(d); setNow(Date.now()); setFailed('') }, (e) => setFailed(e.message)), [source, days])
  useEffect(() => { scrollTo(0, 0) }, [path])
  const desk = useMemo<Desk | null>(() => {
    if (!data) return null
    const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1)
    return { data, source, now, days, setDays, from: +start, visits: data.visits.filter((v) => v.start >= +start) }
  }, [data, source, now, days])
  const online = data ? data.people.filter((p) => isOnline(p, now)).length : 0
  const errors = useMemo(() => new Set(data?.visits.filter((v) => dayOf(v.start) > dayOf(now) - 7).flatMap((v) => v.events.filter((e) => e.k === 'error').map((e) => e.v))).size, [data, now])
  const active = a === 'person' ? 'people' : a
  return (
    <div className="desk">
      <header className="side">
        <a className="brand" href="#/"><Hedgehog size={46} /><span><b>EziLingo</b><small>Owner’s panel</small></span></a>
        <nav aria-label="Panel">{tabs.map(([to, name]) => <a key={to} href={`#/${to}`} aria-current={active === to ? 'page' : undefined}>{name}{to === 'people' && online > 0 && <span className="online-n" title={`${online} online now`}>{online}<span className="sr"> online now</span></span>}{to === 'problems' && errors > 0 && <span className="warn-n">{errors}<span className="sr"> this week</span></span>}</a>)}</nav>
        <div className="side-foot"><small>{source.email}</small><a href="../">Open the game</a><button type="button" className="link" onClick={onLeave}>{source.demo ? 'Leave sample data' : 'Sign out'}</button></div>
      </header>
      <main className="work">
        {source.demo && <p className="demo-note" role="note">These are made-up people, to show how the panel works. Nothing you do here is saved.</p>}
        {failed && <p className="error" role="alert">The live connection stopped: {failed}. <button type="button" className="link" onClick={() => location.reload()}>Reload</button></p>}
        {data?.capped && <p className="demo-note" role="note">There are more visits than the panel loads at once, so figures cover the newest 3,000. Choose a shorter period for complete numbers.</p>}
        {!desk ? <p className="none" role="status">Loading…</p> : <DeskContext.Provider value={desk}>
          {a === '' && <Overview />}{a === 'people' && <People />}{a === 'person' && b && <PersonPage key={b} uid={b} />}{a === 'activity' && <Activity />}{a === 'learning' && <Learning />}{a === 'devices' && <Devices />}{a === 'problems' && <Problems />}{a === 'settings' && <Settings />}
          {!tabs.some(([t]) => t === active) && <Head title="This page does not exist" />}
        </DeskContext.Provider>}
      </main>
    </div>
  )
}

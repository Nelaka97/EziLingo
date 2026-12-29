import type { User } from 'firebase/auth'
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, increment, query, serverTimestamp, where, writeBatch, type Firestore } from 'firebase/firestore/lite'
import { summaryOf } from './summary'
import { snapshot } from '../lib/store'
import { here, takeNotes, type Note } from '../lib/track'
import { thisDevice } from '../lib/device'

/**
 * Keeps two kinds of records for the owner's panel:
 *   people/{uid}   one row per learner: who, when last here, how far they are
 *   visits/{id}    one row per visit: device, minutes, answers and what happened
 * A visit is saved about once a minute while someone is playing, not after every tap.
 */
const TICK = 15_000
const EVERY = 4 // ticks between saves
const IDLE = 120_000
const NEW_VISIT = 30 * 60_000
const MAX_EVENTS = 300

interface Visit { id: string; t0: number; secs: number; events: { t: number; k: string; v?: string; n?: number }[]; answers: number; right: number; missed: Record<string, number>; more: boolean; made: boolean }
const isGuest = (u: User) => !u.providerData.some((p) => p.providerId === 'google.com')
let db: Firestore
let user: User | null = null
let person: 'unknown' | 'new' | 'known' = 'unknown'
let joined = false
let visit: Visit | null = null
let device: ReturnType<typeof thisDevice> | undefined
let lastInput = Date.now()
let counted = 0 // seconds already added to the person's total
let ticks = 0
let dirty = false
let running: Promise<void> | null = null
let started = false

const newVisit = (more = false): Visit => ({ id: doc(collection(db, 'visits')).id, t0: Date.now(), secs: 0, events: [], answers: 0, right: 0, missed: {}, more, made: false })

function collect() {
  if (!visit) return
  const got = takeNotes()
  if (!snapshot().activity) return
  const add = (n: Note) => { visit!.events.push({ t: Math.max(0, n.at - visit!.t0), k: n.k, ...(n.v === undefined ? {} : { v: n.v }), ...(n.n === undefined ? {} : { n: n.n }) }); dirty = true }
  // Notes from before this person signed in are not theirs. The first page of the visit may be a few seconds older.
  got.notes.filter((n) => n.at > visit!.t0 - 60_000).forEach(add)
  for (const a of got.answers) {
    visit.answers++
    if (a.ok) visit.right++
    else if (a.word && (visit.missed[a.word] || Object.keys(visit.missed).length < 150)) visit.missed[a.word] = (visit.missed[a.word] ?? 0) + 1
    dirty = true
  }
}

async function write() {
  const u = user
  const s = snapshot()
  if (!u || !visit || !s.started) return
  const guest = isGuest(u)
  if (guest && !s.activity) return
  collect()
  const v = visit
  const secs = v.secs
  dirty = false
  try {
    const row = doc(db, 'people', u.uid)
    if (person === 'unknown') {
      const got = await getDoc(row)
      person = got.exists() ? 'known' : 'new'
      joined = got.exists() && !!got.data().joined
    }
    const batch = writeBatch(db)
    const about = {
      kind: guest ? 'guest' : 'google', name: guest ? '' : (u.displayName || u.providerData[0]?.displayName || s.name).slice(0, 80), email: guest ? '' : u.email ?? '',
      seen: serverTimestamp(), at: s.activity ? here().slice(0, 60) : '', progress: summaryOf(s), activity: s.activity,
      ...(s.activity ? { device: (device ??= thisDevice()) } : {}), ...(!guest && !joined ? { joined: serverTimestamp() } : {}),
    }
    const first = s.activity && !v.made && !v.more
    const more = s.activity ? secs - counted : 0
    if (person === 'new') batch.set(row, { ...about, first: serverTimestamp(), visits: first ? 1 : 0, secs: more })
    else batch.update(row, { ...about, ...(s.activity ? {} : { device: deleteField() }), visits: increment(first ? 1 : 0), secs: increment(more) })
    if (s.activity) {
      const log = { last: serverTimestamp(), secs, events: v.events.slice(0, MAX_EVENTS), answers: v.answers, right: v.right, missed: v.missed }
      const at = doc(db, 'visits', v.id)
      if (v.made) batch.update(at, log)
      else batch.set(at, { ...log, uid: u.uid, start: serverTimestamp(), device: (device ??= thisDevice()), more: v.more })
    }
    await batch.commit()
    if (user?.uid !== u.uid) return
    person = 'known'
    if (!guest) joined = true
    if (visit === v) { v.made = s.activity; counted = secs }
    // A very long visit continues in a second row.
    if (v.events.length >= MAX_EVENTS && visit === v) { const rest = v.events.slice(MAX_EVENTS); visit = newVisit(true); counted = 0; visit.events = rest.map((e) => ({ ...e, t: Math.max(0, e.t + v.t0 - visit!.t0) })) }
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    // The owner removed the row while the page was open: start it again next time.
    if (code.endsWith('not-found')) { person = 'unknown'; v.made = false } else if (code.endsWith('permission-denied')) { user = null } else dirty = true
  }
}
/** One save at a time; a save asked for during another one runs after it. */
export function flush(): Promise<void> {
  running = (running ?? Promise.resolve()).then(write)
  return running
}

function tick() {
  // With sharing off, the row changes only when they arrive and leave.
  if (!user || !snapshot().activity) return
  const playing = document.visibilityState === 'visible' && Date.now() - lastInput < IDLE
  if (playing && visit) visit.secs += TICK / 1000
  collect()
  if (++ticks % EVERY === 0 && (playing || dirty)) void flush()
}
function wake() {
  const now = Date.now()
  if (user && visit && now - lastInput > NEW_VISIT) {
    const again = visit.made
    if (again) { visit = newVisit(); counted = 0; visit.events.push({ t: 0, k: 'page', v: here().slice(0, 60) }); void flush() }
  }
  lastInput = now
}

/** Starts (or, without a person, stops) keeping records. A guest who signs in for the first time keeps the same visit. */
export function follow(database: Firestore, u: User | null) {
  db = database
  if (!started) {
    started = true
    setInterval(tick, TICK)
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { passive: true })
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { collect(); if (user && visit) void flush() } else wake() })
  }
  if (u && u.uid === user?.uid && visit) { void flush(); return }
  user = u
  person = 'unknown'
  joined = false
  visit = u ? newVisit() : null
  counted = 0
  if (u) { void flush() }
}
/** Saves what is left and stops, before signing out. */
export async function lastWords() { await flush(); user = null; visit = null }
export async function settled() { await running }

/** Removes the visits, and with `all` also the learner's row. */
export async function forget(uid: string, all: boolean) {
  await settled()
  const got = await getDocs(query(collection(db, 'visits'), where('uid', '==', uid)))
  for (let i = 0; i < got.docs.length; i += 400) {
    const b = writeBatch(db)
    got.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref))
    await b.commit()
  }
  if (all) await deleteDoc(doc(db, 'people', uid))
  if (visit) { visit = newVisit(); counted = 0 }
}
/** Stops at once, without saving. */
export function pause() { user = null; visit = null }

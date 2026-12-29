import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence, signInWithCredential, signInWithPopup, signOut } from 'firebase/auth'
import { addDoc, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch, type Query } from 'firebase/firestore'
import { firebaseConfig } from '../cloud/config'
import { parseState } from '../lib/progress'
import { dayKey, dayNumber, mondayOf } from '../lib/time'
import { readLine, readPerson, readVisit, tidyState } from './read'
import { VISIT_LIMIT, type Data, type Person, type Source } from './types'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const testing = !!import.meta.env.VITE_FIREBASE_EMULATOR
if (testing) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080) }
void setPersistence(auth, browserLocalPersistence).catch(() => {})

export type Door = { at: 'out' } | { at: 'not-owner'; email: string } | { at: 'offline' } | { at: 'in'; email: string }
/** Who is at the door? The database rules decide again on every read, this only picks the screen. */
export const watchDoor = (on: (d: Door) => void) => onAuthStateChanged(auth, async (u) => {
  if (!u || !u.email || u.isAnonymous) { on({ at: 'out' }); return }
  try { on((await getDoc(doc(db, 'admins', u.email))).exists() ? { at: 'in', email: u.email } : { at: 'not-owner', email: u.email }) } catch (e) { on((e as { code?: string }).code === 'permission-denied' ? { at: 'not-owner', email: u.email } : { at: 'offline' }) }
})
export async function enter() {
  const choose = new GoogleAuthProvider()
  choose.setCustomParameters({ prompt: 'select_account' })
  await (testing ? signInWithCredential(auth, GoogleAuthProvider.credential(localStorage.getItem('test-person') ?? '{"sub":"1","email":"test@example.com","email_verified":true,"name":"Test"}')) : signInWithPopup(auth, choose))
}
export const leave = () => signOut(auth)

const day = 86400000
async function sweep(q: Query) {
  let n = 0
  for (;;) {
    const got = await getDocs(query(q, limit(400)))
    if (got.empty) return n
    const b = writeBatch(db)
    got.docs.forEach((d) => b.delete(d.ref))
    await b.commit()
    n += got.size
  }
}
export function liveSource(email: string): Source {
  const note = (what: string, who = '') => addDoc(collection(db, 'adminlog'), { at: serverTimestamp(), by: email, what, who: who.slice(0, 200) })
  const label = (p: Person) => p.email || `Guest ${p.uid.slice(0, 4).toUpperCase()}`
  return {
    demo: false, email,
    watch(days, on, fail) {
      const d: Data = { people: [], visits: [], blocked: new Set(), notice: null, log: [], capped: false }
      const waiting = new Set(['people', 'visits', 'blocked', 'notice', 'log'])
      const got = (part: string) => { waiting.delete(part); if (!waiting.size) on({ ...d }) }
      const from = new Date(); from.setHours(0, 0, 0, 0)
      const stops = [
        onSnapshot(query(collection(db, 'people'), orderBy('seen', 'desc'), limit(3000)), (s) => { d.people = s.docs.map((x) => readPerson(x.id, x.data())); got('people') }, fail),
        onSnapshot(query(collection(db, 'visits'), where('start', '>=', Timestamp.fromMillis(+from - (days - 1) * day)), orderBy('start', 'desc'), limit(VISIT_LIMIT)), (s) => { d.visits = s.docs.map((x) => readVisit(x.id, x.data())); d.capped = s.size >= VISIT_LIMIT; got('visits') }, fail),
        onSnapshot(collection(db, 'blocked'), (s) => { d.blocked = new Set(s.docs.map((x) => x.id)); got('blocked') }, fail),
        onSnapshot(doc(db, 'config', 'notice'), (s) => { const n = s.data({ serverTimestamps: 'estimate' }); d.notice = n?.text ? { id: String(n.id), text: String(n.text), at: n.at?.toMillis?.() ?? Date.now() } : null; got('notice') }, fail),
        onSnapshot(query(collection(db, 'adminlog'), orderBy('at', 'desc'), limit(200)), (s) => { d.log = s.docs.map((x) => readLine(x.id, x.data({ serverTimestamps: 'estimate' }))); got('log') }, fail),
      ]
      return () => stops.forEach((f) => f())
    },
    async progress(uid) { const s = await getDoc(doc(db, 'users', uid)); try { const got = s.exists() ? parseState(JSON.parse(String(s.data().data))) : null; return got && tidyState(got) } catch { return null } },
    async visitsOf(uid) { return (await getDocs(query(collection(db, 'visits'), where('uid', '==', uid), limit(1000)))).docs.map((x) => readVisit(x.id, x.data())).sort((a, b) => b.start - a.start) },
    async admins() { return (await getDocs(collection(db, 'admins'))).docs.map((x) => x.id) },
    async block(p, on) {
      if (on) { await setDoc(doc(db, 'blocked', p.uid), { at: serverTimestamp(), by: email }); await deleteDoc(doc(db, 'weeks', dayKey(mondayOf(dayNumber())), 'players', p.uid)) } else await deleteDoc(doc(db, 'blocked', p.uid))
      await note(on ? 'Blocked' : 'Unblocked', label(p))
    },
    async erase(p) {
      await sweep(query(collection(db, 'visits'), where('uid', '==', p.uid)))
      await deleteDoc(doc(db, 'weeks', dayKey(mondayOf(dayNumber())), 'players', p.uid))
      await deleteDoc(doc(db, 'users', p.uid))
      await deleteDoc(doc(db, 'people', p.uid))
      await note('Deleted the records of', p.kind === 'guest' ? label(p) : 'a signed-in learner') // no email: their data is gone
    },
    async say(text) {
      if (text) await setDoc(doc(db, 'config', 'notice'), { id: String(Date.now()), text, at: serverTimestamp() }); else await deleteDoc(doc(db, 'config', 'notice'))
      await note(text ? 'Showed a message to everyone' : 'Removed the message', text.slice(0, 200))
    },
    async tidy(days) { const n = await sweep(query(collection(db, 'visits'), where('start', '<', Timestamp.fromMillis(Date.now() - days * day)))); await note(`Deleted visits older than ${days} days`, `${n} visits`); return n },
  }
}

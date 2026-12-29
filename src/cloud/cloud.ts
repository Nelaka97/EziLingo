import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, connectAuthEmulator, deleteUser, getAuth, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup, setPersistence, signInWithCredential, signInWithPopup, signOut, type User } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, getFirestore, limit, orderBy, query, runTransaction, setDoc } from 'firebase/firestore/lite'
import type { GameState } from '../lib/types'
import { liveStreak, merge, parseState } from '../lib/progress'
import { dayKey, dayNumber, mondayOf } from '../lib/time'
import { replaceState, resetState, snapshot, useGame } from '../lib/store'
import { firebaseConfig } from './config'
import { setCloud } from './status'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const testing = !!import.meta.env.VITE_FIREBASE_EMULATOR
if (testing) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
const userDoc = (uid: string) => doc(db, 'users', uid)
const week = () => dayKey(mondayOf(dayNumber()))
const playerDoc = (uid: string) => doc(db, 'weeks', week(), 'players', uid)
export const weekXp = (s: GameState) => { const m = mondayOf(dayNumber()); return Array.from({ length: 7 }, (_, i) => s.days[dayKey(m + i)]?.xp ?? 0).reduce((a, b) => a + b, 0) }

let user: User | null = null
let ready = false
let pending = 0
let sent = 0
/** On this device, whose progress is this? Stops one person's words from landing in another account. */
const OWNER = 'ezilingo-owner'

async function sync() {
  if (!user) return
  const uid = user.uid
  setCloud({ state: 'saving' })
  try {
    const joined = await runTransaction(db, async (t) => {
      const got = await t.get(userDoc(uid))
      const theirs = got.exists() ? parseState(JSON.parse(got.data().data)) : null
      const mine = snapshot()
      const all = theirs ? merge(mine, theirs) : mine
      t.set(userDoc(uid), { data: JSON.stringify(all), savedAt: Date.now() })
      return all
    })
    if (user?.uid !== uid) return
    sent = snapshot().updatedAt
    // Anything learned while the request was running stays.
    replaceState(merge(snapshot(), joined))
    await shareScore(uid)
    setCloud({ state: 'saved' })
  } catch (e) { console.warn('sync failed', e); setCloud({ state: 'error' }) }
}
async function shareScore(uid: string) {
  const s = snapshot()
  if (s.board && s.name) await setDoc(playerDoc(uid), { name: s.name, xp: weekXp(s), streak: liveStreak(s), hat: s.outfit.hat ?? '', neck: s.outfit.neck ?? '', face: s.outfit.face ?? '' })
}

void setPersistence(auth, browserLocalPersistence).catch(() => {})
onAuthStateChanged(auth, async (u) => {
  user = u
  ready = false
  if (!u) { setCloud({ user: null, state: 'idle' }); return }
  setCloud({ user: { name: u.displayName ?? '', email: u.email ?? '' } })
  const owner = localStorage.getItem(OWNER)
  if (owner && owner !== u.uid) resetState()
  localStorage.setItem(OWNER, u.uid)
  if (!snapshot().name && u.displayName) replaceState({ ...snapshot(), name: u.displayName.split(' ')[0].slice(0, 24) })
  await sync()
  ready = true
})
useGame.subscribe((s) => {
  if (!ready || !user || s.updatedAt === sent) return
  clearTimeout(pending)
  pending = window.setTimeout(() => void sync(), 4000)
})
addEventListener('online', () => { if (ready) void sync() })
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ready && snapshot().updatedAt !== sent) { clearTimeout(pending); void sync() } })

/** The Google window. With the local emulator, a made-up person signs in without it. */
const pretend = () => GoogleAuthProvider.credential(localStorage.getItem('test-person') ?? '{"sub":"1","email":"test@example.com","email_verified":true,"name":"Test"}')
export async function signIn() {
  try { await (testing ? signInWithCredential(auth, pretend()) : signInWithPopup(auth, new GoogleAuthProvider())) } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
    throw new Error(code === 'auth/popup-blocked' ? 'Your browser blocked the Google window. Allow pop-ups for this page and try again.' : code === 'auth/unauthorized-domain' ? 'This web address is not on the allowed list in Firebase yet.' : 'Google sign-in did not work. Check your connection and try again.', { cause: e })
  }
}
export async function leaveAccount() { clearTimeout(pending); if (snapshot().updatedAt !== sent) await sync(); ready = false; await signOut(auth) }
export async function deleteAccount() {
  if (!user) return
  await (testing ? reauthenticateWithCredential(user, pretend()) : reauthenticateWithPopup(user, new GoogleAuthProvider()))
  const u = user
  ready = false
  clearTimeout(pending)
  await deleteDoc(playerDoc(u.uid)).catch(() => {})
  await deleteDoc(userDoc(u.uid))
  await deleteUser(u)
  localStorage.removeItem(OWNER)
}
export interface Player { id: string; name: string; xp: number; streak: number; hat: string; neck: string; face: string; me: boolean }
export async function leaderboard(): Promise<Player[]> {
  const got = await getDocs(query(collection(db, 'weeks', week(), 'players'), orderBy('xp', 'desc'), limit(20)))
  return got.docs.map((d) => ({ id: d.id, me: d.id === user?.uid, ...(d.data() as Omit<Player, 'id' | 'me'>) }))
}
export async function setBoard(on: boolean) { if (!user) return; if (on) await shareScore(user.uid); else await deleteDoc(playerDoc(user.uid)) }

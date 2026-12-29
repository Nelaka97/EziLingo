import { initializeApp, type FirebaseError } from 'firebase/app'
import { browserLocalPersistence, connectAuthEmulator, deleteUser, getAuth, GoogleAuthProvider, linkWithCredential, linkWithPopup, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup, setPersistence, signInAnonymously, signInWithCredential, signInWithPopup, signOut, type User } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, runTransaction, setDoc } from 'firebase/firestore/lite'
import type { GameState } from '../lib/types'
import { liveStreak, merge, parseState } from '../lib/progress'
import { dayKey, dayNumber, mondayOf } from '../lib/time'
import { replaceState, resetState, setSharing, snapshot, useGame } from '../lib/store'
import { firebaseConfig } from './config'
import { setCloud, useCloud } from './status'
import { flush, follow, forget, lastWords, pause, settled } from './record'
import { track, trackError } from '../lib/track'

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

/** The signed-in learner. Guests have an anonymous id for the records only, so they are not in here. */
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
    const shared = snapshot().activity
    replaceState(merge(snapshot(), joined))
    // Switched off on another device: what this one recorded goes too.
    if (shared && !snapshot().activity) await forget(uid, false)
    await shareScore(uid)
    setCloud({ state: 'saved' })
  } catch (e) {
    console.warn('sync failed', e)
    const code = (e as FirebaseError).code ?? ''
    if (code.endsWith('permission-denied') && (await getDoc(doc(db, 'blocked', uid)).then((d) => d.exists(), () => false))) { ready = false; setCloud({ state: 'blocked' }); return }
    if (navigator.onLine && !code.endsWith('unavailable')) trackError(e, 'saving progress')
    setCloud({ state: 'error' })
  }
}
async function shareScore(uid: string) {
  const s = snapshot()
  if (s.board && s.name) await setDoc(playerDoc(uid), { name: s.name, xp: weekXp(s), streak: liveStreak(s), hat: s.outfit.hat ?? '', neck: s.outfit.neck ?? '', face: s.outfit.face ?? '' })
}

void setPersistence(auth, browserLocalPersistence).catch(() => {})
const isGuest = (u: User | null) => !!u && !u.providerData.some((p) => p.providerId === 'google.com')
async function enter(u: User | null) {
  user = isGuest(u) ? null : u
  ready = false
  if (!user || !u) {
    setCloud({ user: null, state: 'idle' })
    if (u && snapshot().activity) follow(db, u); else { follow(db, null); void beGuest() }
    return
  }
  setCloud({ user: { name: u.displayName ?? u.providerData[0]?.displayName ?? '', email: u.email ?? '' } })
  const owner = localStorage.getItem(OWNER)
  if (owner && owner !== u.uid) resetState()
  localStorage.setItem(OWNER, u.uid)
  const name = u.displayName ?? u.providerData[0]?.displayName
  if (!snapshot().name && name) replaceState({ ...snapshot(), name: name.split(' ')[0].slice(0, 24) })
  await sync()
  if (user?.uid !== u.uid) return
  follow(db, u)
  if (closed()) return
  ready = true
}
const closed = () => useCloud.getState().state === 'blocked'
let asked = false
/** Someone playing without an account gets a random id. Not on a device that belongs to an account, or when they switched it off. */
async function beGuest() {
  const s = snapshot()
  if (asked || auth.currentUser || !s.started || !s.activity || localStorage.getItem(OWNER)) return
  asked = true
  // Fails quietly when guest records are not switched on in Firebase.
  await signInAnonymously(auth).catch(() => {})
}
onAuthStateChanged(auth, (u) => void enter(u))
useGame.subscribe((s, was) => {
  if (s.started && !was.started) { if (auth.currentUser) void flush(); else void beGuest() }
  if (!ready || !user || s.updatedAt === sent) return
  clearTimeout(pending)
  pending = window.setTimeout(() => void sync(), 4000)
})
addEventListener('online', () => { if (ready) void sync() })
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ready && snapshot().updatedAt !== sent) { clearTimeout(pending); void sync() } })

/** The Google window. With the local emulator, a made-up person signs in without it. */
const pretend = () => GoogleAuthProvider.credential(localStorage.getItem('test-person') ?? '{"sub":"1","email":"test@example.com","email_verified":true,"name":"Test"}')
export async function signIn() {
  const guest = isGuest(auth.currentUser) ? auth.currentUser : null
  try {
    if (!guest) await (testing ? signInWithCredential(auth, pretend()) : signInWithPopup(auth, new GoogleAuthProvider()))
    else try {
      // A first sign-in turns the guest into an account, so the owner sees one person and not two.
      await (testing ? linkWithCredential(guest, pretend()) : linkWithPopup(guest, new GoogleAuthProvider()))
      await guest.getIdToken(true)
      track('signin')
      await enter(guest)
      return
    } catch (e) {
      const known = GoogleAuthProvider.credentialFromError(e as FirebaseError) ?? (testing ? pretend() : null)
      if (!['auth/credential-already-in-use', 'auth/email-already-in-use'].includes((e as FirebaseError).code) || !known) throw e
      // They already have an account: the guest record goes, the account stays.
      pause()
      await forget(guest.uid, true).catch(() => {})
      asked = true
      // Deleting any user signs out whoever is here, so it has to come before the sign-in.
      await deleteUser(guest).catch(() => {})
      await signInWithCredential(auth, known)
    }
    track('signin')
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
    throw new Error(code === 'auth/popup-blocked' ? 'Your browser blocked the Google window. Allow pop-ups for this page and try again.' : code === 'auth/unauthorized-domain' ? 'This web address is not on the allowed list in Firebase yet.' : 'Google sign-in did not work. Check your connection and try again.', { cause: e })
  }
}
export async function leaveAccount() { clearTimeout(pending); if (ready && snapshot().updatedAt !== sent) await sync(); ready = false; track('signout'); await lastWords(); await signOut(auth) }
export async function deleteAccount() {
  if (!user) return
  await (testing ? reauthenticateWithCredential(user, pretend()) : reauthenticateWithPopup(user, new GoogleAuthProvider()))
  const u = user
  ready = false
  clearTimeout(pending)
  setSharing(false)
  pause()
  // If this fails the account stays, so nobody is told their records are gone when they are not.
  await forget(u.uid, true)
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

/** The switch under Me. Off: visits so far are deleted, and a guest leaves no trace at all. */
export async function setActivity(on: boolean) {
  const u = auth.currentUser
  if (on) { if (u) { await flush(); if (ready) { clearTimeout(pending); await sync() } } else { asked = false; await beGuest() } return }
  if (!u) return
  if (isGuest(u)) { pause(); await forget(u.uid, true); await deleteUser(u); return }
  await settled()
  await forget(u.uid, false)
  await flush()
  // Tell the account at once, so another device does not start recording again.
  if (ready) { clearTimeout(pending); await sync() }
}
/** A message from the owner to everyone, if there is one. */
void getDoc(doc(db, 'config', 'notice')).then((d) => {
  const n = d.data()
  if (n && typeof n.text === 'string' && n.text && typeof n.id === 'string') setCloud({ notice: { id: n.id, text: n.text.slice(0, 400) } })
}).catch(() => {})

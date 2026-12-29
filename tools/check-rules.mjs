// Checks firestore.rules against a local Firebase emulator:
//   npx firebase-tools emulators:exec --project demo-ezilingo "node tools/check-rules.mjs"
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, linkWithCredential, signInAnonymously, signInWithCredential } from 'firebase/auth'
import { addDoc, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, increment, limit, orderBy, query, serverTimestamp, setDoc, terminate, updateDoc, where } from 'firebase/firestore/lite'

const project = 'demo-ezilingo'
const root = `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents`
await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${project}/databases/(default)/documents`, { method: 'DELETE' })
const seed = (path) => fetch(`${root}/${path}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{"fields":{"owner":{"stringValue":"yes"}}}' })
let n = 0
function person() {
  const app = initializeApp({ apiKey: 'x', projectId: project }, `p${n++}`)
  const auth = getAuth(app), db = getFirestore(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080)
  return { auth, db }
}
const credential = (id, verified = true) => GoogleAuthProvider.credential(JSON.stringify({ sub: id, email: `${id}@example.com`, email_verified: verified, name: id }))
const google = async (id, verified) => { const p = person(); await signInWithCredential(p.auth, credential(id, verified)); return { ...p, uid: p.auth.currentUser.uid, email: `${id}@example.com` } }
const guest = async () => { const p = person(); await signInAnonymously(p.auth); return { ...p, uid: p.auth.currentUser.uid, email: '' } }

let failed = 0
const yes = async (what, f) => { try { await f(); console.log('ok   ', what) } catch (e) { failed++; console.log('FAIL ', what, e.code ?? e) } }
const no = async (what, f) => { try { await f(); failed++; console.log('FAIL ', what, '(was allowed)') } catch (e) { if (e.code === 'permission-denied') console.log('ok   ', what); else { failed++; console.log('FAIL ', what, e.code ?? e) } } }

await seed('admins/owner@example.com'); await seed('admins/fake@example.com')
const [owner, fake, anna, ben, gus] = await Promise.all([google('owner'), google('fake', false), google('anna'), google('ben'), guest()])
const nobody = person()
const device = { type: 'phone', os: 'iOS', browser: 'Safari', screen: '390×844', lang: 'en', zone: 'Europe/Riga', installed: false }
const row = (p, more = {}) => ({ kind: p.email ? 'google' : 'guest', name: p.email ? 'Anna' : '', email: p.email, first: serverTimestamp(), seen: serverTimestamp(), at: '/', visits: 1, secs: 0, activity: true, device, progress: { words: 1 }, ...(p.email ? { joined: serverTimestamp() } : {}), ...more })
const visit = (p, more = {}) => ({ uid: p.uid, start: serverTimestamp(), last: serverTimestamp(), secs: 0, events: [{ t: 0, k: 'page', v: '/' }], answers: 0, right: 0, missed: {}, device, more: false, ...more })
const people = (who, p = who) => doc(who.db, 'people', p.uid)
const visits = (who, id) => doc(who.db, 'visits', id)

await yes('a learner writes their row', () => setDoc(people(anna), row(anna)))
await yes('a guest writes their row', () => setDoc(people(gus), row(gus)))
await no('a guest cannot claim an email', () => setDoc(people(gus), row(gus, { email: 'anna@example.com' })))
await no('a learner cannot claim another email', () => setDoc(people(ben), row(ben, { email: 'anna@example.com' })))
await no('nobody writes another row', () => setDoc(people(ben, anna), row(anna)))
await no('no extra fields', () => setDoc(people(ben), row(ben, { extra: 1 })))
await yes('time adds up', () => updateDoc(people(anna), { secs: increment(60), visits: increment(1), seen: serverTimestamp() }))
await no('time cannot go back', () => updateDoc(people(anna), { secs: 0, seen: serverTimestamp() }))
await no('the first visit cannot change', () => updateDoc(people(anna), { first: serverTimestamp(), seen: serverTimestamp() }))
await yes('a visit starts', () => setDoc(visits(anna, 'v1'), visit(anna)))
await yes('a guest visit starts', () => setDoc(visits(gus, 'v2'), visit(gus)))
await no('no visit for someone else', () => setDoc(visits(ben, 'v3'), visit(anna)))
await no('no visit without signing in', () => setDoc(doc(nobody.db, 'visits', 'v4'), visit(anna)))
await yes('a visit grows', () => updateDoc(visits(anna, 'v1'), { last: serverTimestamp(), secs: 60, events: [{ t: 0, k: 'page', v: '/' }, { t: 9, k: 'goal' }] }))
await no('a visit cannot lose events', () => updateDoc(visits(anna, 'v1'), { last: serverTimestamp(), events: [] }))
await no('others cannot change a visit', () => updateDoc(visits(ben, 'v1'), { last: serverTimestamp(), secs: 99 }))
await yes('a learner saves progress', () => setDoc(doc(anna.db, 'users', anna.uid), { data: '{}', savedAt: 1 }))
await no('a guest does not save progress', () => setDoc(doc(gus.db, 'users', gus.uid), { data: '{}', savedAt: 1 }))
for (const [name, who] of [['a learner', ben], ['a guest', gus], ['an unverified owner email', fake], ['a stranger', nobody]]) {
  await no(`${name} cannot list people`, () => getDocs(collection(who.db, 'people')))
  await no(`${name} cannot list visits`, () => getDocs(collection(who.db, 'visits')))
  await no(`${name} cannot read progress`, () => getDoc(doc(who.db, 'users', anna.uid)))
  await no(`${name} cannot see the owners`, () => getDocs(collection(who.db, 'admins')))
  await no(`${name} cannot become owner`, () => setDoc(doc(who.db, 'admins', 'ben@example.com'), { a: 1 }))
  await no(`${name} cannot write the message`, () => setDoc(doc(who.db, 'config', 'notice'), { id: '1', text: 'x', at: serverTimestamp() }))
  await no(`${name} cannot block`, () => setDoc(doc(who.db, 'blocked', anna.uid), { at: serverTimestamp(), by: 'x' }))
}
await no('a guest cannot read the board', () => getDocs(collection(gus.db, 'weeks', '2026-01-05', 'players')))
await yes('a learner reads the board', () => getDocs(collection(ben.db, 'weeks', '2026-01-05', 'players')))
await yes('the owner lists people', async () => { if ((await getDocs(query(collection(owner.db, 'people'), orderBy('seen', 'desc'), limit(3000)))).size !== 2) throw new Error('wrong count') })
await yes('the owner lists visits', () => getDocs(query(collection(owner.db, 'visits'), orderBy('start', 'desc'))))
await yes('the owner lists one person’s visits', () => getDocs(query(collection(owner.db, 'visits'), where('uid', '==', anna.uid))))
await yes('the owner reads progress', () => getDoc(doc(owner.db, 'users', anna.uid)))
await no('the owner cannot change progress', () => setDoc(doc(owner.db, 'users', anna.uid), { data: '{}', savedAt: 2 }))
await no('the owner cannot add owners', () => setDoc(doc(owner.db, 'admins', 'ben@example.com'), { a: 1 }))
await yes('the owner writes the message', () => setDoc(doc(owner.db, 'config', 'notice'), { id: '1', text: 'Sveiki', at: serverTimestamp() }))
await yes('a stranger reads the message', () => getDoc(doc(nobody.db, 'config', 'notice')))
const line = await addDoc(collection(owner.db, 'adminlog'), { at: serverTimestamp(), by: owner.email, what: 'Test', who: '' })
await no('log lines stay', () => deleteDoc(line))
await yes('the owner blocks', () => setDoc(doc(owner.db, 'blocked', anna.uid), { at: serverTimestamp(), by: owner.email }))
await no('a blocked learner cannot save', () => setDoc(doc(anna.db, 'users', anna.uid), { data: '{}', savedAt: 3 }))
await no('a blocked learner is not recorded', () => setDoc(visits(anna, 'v9'), visit(anna)))
await yes('a blocked learner still reads their progress', () => getDoc(doc(anna.db, 'users', anna.uid)))
await yes('a learner deletes their own visits', async () => { for (const d of (await getDocs(query(collection(anna.db, 'visits'), where('uid', '==', anna.uid)))).docs) await deleteDoc(d.ref) })
await yes('a guest becomes a learner and keeps the row', async () => { await linkWithCredential(gus.auth.currentUser, credential('gus')); await gus.auth.currentUser.getIdToken(true); await updateDoc(people(gus), { kind: 'google', name: 'Gus', email: 'gus@example.com', joined: serverTimestamp(), seen: serverTimestamp() }) })
await yes('the owner deletes a row', () => deleteDoc(people(owner, gus)))
console.log(failed ? `${failed} failed` : 'All rules hold.')
await Promise.all([owner, fake, anna, ben, gus, nobody].map((p) => terminate(p.db)))
process.exit(failed ? 1 : 0)

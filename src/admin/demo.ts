import { grammar, topicsOf, words, wordsOf } from '../lib/data'
import { newBadges } from '../lib/badges'
import { fresh, levelOf } from '../lib/progress'
import type { Device } from '../lib/device'
import type { GameState } from '../lib/types'
import { dayKey, dayNumber } from '../lib/time'
import { summaryOf } from '../cloud/summary'
import type { Data, Ev, Person, Source, Visit } from './types'

/** Made-up people, to see the panel before anyone has signed up. Nothing here is saved anywhere. */
const names = ['Anna Example', 'Marco Example', 'Priya Example', 'Tom Example', 'Leila Example', 'Jonas Example', 'Sofia Example', 'Ahmed Example', 'Grace Example', 'Pavel Example', 'Mei Example', 'Lucas Example', 'Nora Example', 'Daniel Example']
const kit: Device[] = [
  { type: 'phone', os: 'Android', browser: 'Chrome', screen: '412×915', lang: 'en-GB', zone: 'Europe/Riga', installed: true },
  { type: 'phone', os: 'iOS', browser: 'Safari', screen: '390×844', lang: 'en-US', zone: 'Europe/Riga', installed: false },
  { type: 'computer', os: 'Windows', browser: 'Chrome', screen: '1920×1080', lang: 'en-US', zone: 'Europe/Riga', installed: false },
  { type: 'computer', os: 'macOS', browser: 'Safari', screen: '1512×982', lang: 'en-GB', zone: 'Europe/Helsinki', installed: false },
  { type: 'phone', os: 'Android', browser: 'Samsung Internet', screen: '360×780', lang: 'ru-LV', zone: 'Europe/Riga', installed: false },
  { type: 'tablet', os: 'iPadOS', browser: 'Safari', screen: '820×1180', lang: 'it-IT', zone: 'Europe/Rome', installed: true },
  { type: 'computer', os: 'Windows', browser: 'Edge', screen: '1536×864', lang: 'de-DE', zone: 'Europe/Berlin', installed: false },
]
const DAY = 86400000
export function sample(now: number) {
  let seed = 7
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  const of = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)]
  const people: Person[] = [], visits: Visit[] = [], states = new Map<string, GameState>()
  const today = dayNumber(new Date(now))
  for (let i = 0; i < 24; i++) {
    const google = i < names.length
    const uid = `${google ? 'demo' : `${(4096 + i * 2621).toString(16).slice(0, 4)}`}${i}sample`
    const age = google ? int(3, 60) : int(0, 25)
    const keen = google ? 0.3 + r() * 0.6 : r() * 0.35
    const s: GameState = { ...fresh(), started: true, name: google ? names[i].split(' ')[0] : '', goal: of([5, 10, 10, 15, 20]), startUnit: of([1, 1, 1, 4]) }
    const queue = words.filter((w) => w.unit >= s.startUnit)
    const mine = [of(kit), ...(r() < 0.35 ? [of(kit)] : [])]
    const gone = google && i % 6 === 5 ? 9 : 0
    let first = 0, last = 0, secs = 0, n = 0, at = '/'
    for (let d = Math.min(age, 89); d >= gone; d--) {
      const live = d === 0 && [0, 2, 7, 16].includes(i)
      if (!live && d !== Math.min(age, 89) && r() > keen) continue
      const night = new Date(now); night.setHours(0, 0, 0, 0)
      const time = live ? now - int(4, 15) * 60000 : Math.min(+night - d * DAY + int(7 * 60, 22 * 60) * 60000, now - 40 * 60000)
      if (time < +night - d * DAY) continue
      const events: Ev[] = [{ t: 0, k: 'page', v: '/' }]
      const v: Visit = { id: `${uid}-${d}`, uid, start: time, last: time, secs: 0, events, answers: 0, right: 0, missed: {}, device: of(mine), more: false }
      let t = 8000
      const add = (k: string, what = '', num?: number) => events.push({ t, k, v: what, ...(num === undefined ? {} : { n: num }) })
      if (!first) { first = time; add('start', '', s.goal); if (google) add('signin') }
      const log = { new: 0, reviews: 0, xp: 0 }
      const unit = queue.find((w) => !s.words[w.id])?.unit ?? 12
      const play = (path: string, asked: number) => { add('page', path); t += int(90, 320) * 1000; const right = Math.round(asked * (0.62 + r() * 0.38)); v.answers += asked; v.right += right; for (let k = right; k < asked; k++) { const w = of(wordsOf(unit)); v.missed[w.id] = (v.missed[w.id] ?? 0) + 1 } add('done', path, Math.round((right / asked) * 100)); log.xp += right * 7; at = path }
      const fill = r() < 0.8 ? s.goal : int(1, s.goal)
      for (const w of queue.filter((x) => !s.words[x.id]).slice(0, fill)) { s.words[w.id] = { box: Math.min(6, 1 + Math.floor(d / 6)), due: today + int(-1, 6), right: int(1, 8), wrong: Math.floor(r() * r() * 7), since: today - d }; log.new++ }
      play('/learn', fill * 2)
      if (log.new >= s.goal) { add('goal', '', s.goal); s.streak = s.streakDay >= today - d - 1 ? s.streak + 1 : 1; s.streakDay = today - d; s.bestStreak = Math.max(s.bestStreak, s.streak) }
      if (n > 1 && r() < 0.6) { play('/review', int(8, 24)); log.reviews += 12 }
      const g = grammar.find((x) => x.unit >= s.startUnit && !s.lessons[x.id])
      if (g && r() < 0.4) { play(`/grammar/${g.id}`, 8); s.lessons[g.id] = { stars: int(1, 3), day: today - d } }
      if (r() < 0.2) { play(`/talk/${unit}`, 6); s.lessons[`d${unit}`] = { stars: int(1, 3), day: today - d } }
      if (unit > s.startUnit && !s.lessons[`c${unit - 1}`] && r() < 0.6) { play(`/challenge/${unit - 1}`, 15); s.lessons[`c${unit - 1}`] = { stars: int(1, 3), day: today - d } }
      if (r() < 0.45) { const game = of(['rain', 'rain', 'memory', 'sprint', 'gender', 'numbers', 'clock']); add('page', `/play/${game}`); t += int(60, 200) * 1000; add('score', game, int(8, 62)); at = `/play/${game}` }
      if (r() < 0.15) { add('page', `/topic/${of(topicsOf(unit)).id}`); t += 40000 }
      if (i === 4 && d < 6) add('error', 'The recording could not be played | at play (/assets/audio.js:14:220)')
      if (i === 9 && r() < 0.2) add('error', 'Failed to fetch | saving progress')
      const was = levelOf(s.xp)
      s.xp += log.xp; s.berries += Math.round(log.xp / 8)
      if (levelOf(s.xp) > was) add('level', '', levelOf(s.xp))
      for (const b of newBadges(s)) { s.badges[b.id] = today - d; add('badge', b.id) }
      s.days[dayKey(today - d)] = log
      if (live) { const k = (now - time) / (t + 20000); events.forEach((e) => { e.t = Math.round(e.t * k) }); t = now - time - 20000 }
      v.secs = Math.round(t / 1000); v.last = time + t
      last = v.last; secs += v.secs; n++
      visits.push(v)
    }
    if (!n) continue
    const latest = visits[visits.length - 1]
    people.push({ uid, kind: google ? 'google' : 'guest', name: google ? names[i] : '', email: google ? `${names[i].split(' ')[0].toLowerCase()}@example.com` : '', first, joined: google ? first : 0, seen: last, at, visits: n, secs, activity: true, device: latest.device, progress: summaryOf(s) })
    states.set(uid, s)
  }
  people.sort((a, b) => b.seen - a.seen)
  visits.sort((a, b) => b.start - a.start)
  return { people, visits, states }
}
export function demoSource(): Source {
  const all = sample(Date.now())
  let days = 30
  const d: Data = { people: all.people, visits: [], blocked: new Set(), notice: null, log: [], capped: false }
  let tell = () => {}
  const note = (what: string, who = '') => { d.log = [{ id: String(d.log.length), at: Date.now(), by: 'you@example.com', what, who }, ...d.log] }
  return {
    demo: true, email: 'you@example.com',
    watch(n, on) { days = n; tell = () => on({ ...d, visits: all.visits.filter((v) => v.start > Date.now() - days * DAY) }); tell(); return () => { tell = () => {} } },
    progress: async (uid) => all.states.get(uid) ?? null,
    visitsOf: async (uid) => all.visits.filter((v) => v.uid === uid),
    admins: async () => ['you@example.com'],
    block: async (p, on) => { d.blocked = new Set(d.blocked); if (on) d.blocked.add(p.uid); else d.blocked.delete(p.uid); note(on ? 'Blocked' : 'Unblocked', p.email || 'a guest'); tell() },
    erase: async (p) => { d.people = d.people.filter((x) => x.uid !== p.uid); all.visits = all.visits.filter((v) => v.uid !== p.uid); note('Deleted the records of', p.kind === 'guest' ? 'a guest' : 'a signed-in learner'); tell() },
    say: async (text) => { d.notice = text ? { id: String(Date.now()), text, at: Date.now() } : null; note(text ? 'Showed a message to everyone' : 'Removed the message', text); tell() },
    tidy: async (n) => { const keep = all.visits.filter((v) => v.start > Date.now() - n * DAY); const gone = all.visits.length - keep.length; all.visits = keep; note(`Deleted visits older than ${n} days`, `${gone} visits`); tell(); return gone },
  }
}

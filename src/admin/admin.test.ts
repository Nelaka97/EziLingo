import { describe as group, expect, it } from 'vitest'
import { readDevice } from '../lib/device'
import { fresh, merge } from '../lib/progress'
import { readPerson, readVisit, tidyState } from './read'
import { sample } from './demo'
import { csv, daily, dayOf, describe, hardWords, isLesson, lastDays, lessons, overview, problems, rows, tally, titleOf } from './stats'

const now = Date.UTC(2026, 5, 15, 10)
const base = { uid: 'a', start: now - 60_000, last: now, secs: 60, answers: 4, right: 3, missed: { labdien: 1, nonsense: 9 }, device: { type: 'phone', os: 'iOS', browser: 'Safari', screen: '1×1', lang: 'en', zone: 'Europe/Riga', installed: false }, more: false }

group('records from browsers', () => {
  it('survives anything', () => {
    for (const raw of [null, 5, [], { progress: 'x', name: 7, seen: 'soon', device: { type: 'fridge' } }]) {
      const p = readPerson('u', raw)
      expect(p.name).toBe(''); expect(p.device).toBeUndefined(); expect(p.progress.unit).toBe(1); expect(p.progress.level).toBe(1)
    }
    const v = readVisit('v', { events: [null, 'x', { k: 'page', t: -5, v: { evil: 1 } }, { t: 1 }], missed: { a: 'x' }, answers: 1, right: 50 })
    expect(v.events).toEqual([{ t: 0, k: 'page', v: '' }]); expect(v.right).toBe(1)
    expect(() => rows([v]).map((r) => describe(r.ev))).not.toThrow()
  })
  it('keeps dates and progress drawable', () => {
    const v = readVisit('v', { start: now, events: [{ t: 1e300, k: 'page', v: '/' }] })
    expect(() => rows([v]).map((r) => new Date(r.at).toISOString())).not.toThrow()
    const s = tidyState({ ...fresh(), lessons: { 'g-but': null, d3: { stars: 99, day: 'x' }, d99: {} }, days: { '2026-01-01': { new: 'x' } } } as never)
    expect(s.lessons).toEqual({ 'g-but': { stars: 0, day: 0 }, d3: { stars: 3, day: 0 } }); expect(s.days['2026-01-01'].new).toBe(0)
  })
  it('lets only a later choice switch sharing back on', () => {
    const off = { ...fresh(), activity: false, activityAt: 5, updatedAt: 10 }
    const played = { ...fresh(), updatedAt: 99 }
    expect(merge(off, played).activity).toBe(false); expect(merge(played, off).activity).toBe(false)
    expect(merge(off, { ...played, activityAt: 6 }).activity).toBe(true)
  })
  it('reads devices', () => {
    const of = (ua: string, touch = 0) => { const d = readDevice(ua, touch, 1, 1); return `${d.type} ${d.os} ${d.browser}` }
    expect(of('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile/15E148 Safari/604.1', 5)).toBe('phone iOS Safari')
    expect(of('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/19.0 Safari/605.1.15', 5)).toBe('tablet iPadOS Safari')
    expect(of('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/19.0 Safari/605.1.15')).toBe('computer macOS Safari')
    expect(of('Mozilla/5.0 (Linux; Android 16; SM-S931B) SamsungBrowser/29.0 Chrome/136.0 Mobile Safari/537.36', 5)).toBe('phone Android Samsung Internet')
    expect(of('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36 Edg/140.0')).toBe('computer Windows Edge')
  })
})
group('figures', () => {
  const v = readVisit('v', { ...base, events: [{ t: 0, k: 'page', v: '/' }, { t: 1, k: 'page', v: '/grammar/g-but' }, { t: 2, k: 'done', v: '/grammar/g-but', n: 80 }, { t: 3, k: 'error', v: 'Boom | here' }, { t: 4, k: 'page', v: '/play/rain' }, { t: 5, k: 'score', v: 'rain', n: 30 }] })
  const p = readPerson('a', { kind: 'google', first: now - 60_000, seen: now })
  it('adds up lessons, words and problems', () => {
    expect(lessons([v]).find((l) => l.path === '/grammar/g-but')).toMatchObject({ opened: 1, finished: 1, people: 1, score: 80 })
    expect(lessons([v]).find((l) => l.path === '/play/rain')).toMatchObject({ opened: 1, finished: 1 })
    expect(hardWords([v]).map((h) => h.word.id)).toEqual(['labdien'])
    expect(problems([v, { ...v, id: 'w', uid: 'b' }])[0]).toMatchObject({ times: 2 })
    expect(tally([v, { ...v, id: 'w' }], (x) => x.device?.os)).toEqual([{ name: 'iOS', n: 1 }])
    expect(overview([p], [v], now - 1e9)).toMatchObject({ active: 1, fresh: 1, back: 0, visits: 1, lessons: 1 })
  })
  it('counts days', () => {
    const days = lastDays(7, now)
    expect(days).toHaveLength(7); expect(days[6]).toBe(dayOf(now))
    const d = daily([p], [v], days)
    expect(d.google[6]).toBe(1); expect(d.joined[6]).toBe(1); expect(d.guest[6]).toBe(0)
  })
  it('names lessons', () => {
    expect(titleOf('/talk/4').text).toMatch(/Kuldīga/); expect(isLesson('/town/3')).toBe(false); expect(isLesson('/grammar/g-but')).toBe(true); expect(titleOf('/what').text).toBe('/what')
  })
  it('makes safe spreadsheets', () => { expect(csv(['a'], [['=1+1'], ['x,"y"'], [-3]])).toBe('\ufeffa\r\n\'=1+1\r\n"x,""y"""\r\n-3') })
  it('has steady sample data', () => { const s = sample(now); expect(s.people.length).toBeGreaterThan(15); expect(s.visits.every((x) => x.last <= now + 1000 && x.start <= x.last)).toBe(true) })
})

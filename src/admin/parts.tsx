import { createContext, useContext, type ReactNode } from 'react'
import { csv, isOnline, nameOf } from './stats'
import type { Data, Person, Source } from './types'

export interface Desk { data: Data; source: Source; now: number; days: number; setDays: (n: number) => void; /** visits inside the chosen period */ visits: Data['visits']; from: number }
export const DeskContext = createContext<Desk | null>(null)
export const useDesk = () => useContext(DeskContext)!
export const PERIODS = [7, 30, 90]

export function Head({ title, about, period = true }: { title: string; about?: ReactNode; period?: boolean }) {
  const { days, setDays } = useDesk()
  return (
    <header className="head"><div><h1>{title}</h1>{about && <p className="sub">{about}</p>}</div>
      {period && <div className="period" role="group" aria-label="Period">{PERIODS.map((n) => <button key={n} type="button" aria-pressed={n === days} onClick={() => { setDays(n); localStorage.setItem('ezilingo-admin-days', String(n)) }}>{n} days</button>)}</div>}
    </header>
  )
}
export function Face({ person, size = 36 }: { person?: Person; size?: number }) {
  const { now } = useDesk()
  const name = person?.name || person?.email || ''
  const tint = [...(person?.uid ?? '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 5, 7) % 5
  return <span className={`face ${name ? `face-${tint}` : 'face-guest'}`} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{name ? name.split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase() : '?'}{person && isOnline(person, now) && <i />}</span>
}
export const Who = ({ person, uid }: { person?: Person; uid: string }) => (person ? <a className="who" href={`#/person/${uid}`}>{nameOf(person)}</a> : <span className="who">Deleted person</span>)
export const Panel = ({ title, about, children, wide }: { title: string; about?: ReactNode; children: ReactNode; wide?: boolean }) => <section className={`box ${wide ? 'wide' : ''}`}><h2>{title}</h2>{about && <p className="hint">{about}</p>}{children}</section>

export function download(name: string, head: string[], lines: (string | number)[][]) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv(head, lines)], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

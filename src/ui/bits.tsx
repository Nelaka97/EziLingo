import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { onSpeaking, say } from '../lib/audio'
import { sfx } from '../lib/sfx'

const flags = import.meta.glob<string>('../../node_modules/flag-icons/flags/4x3/{lv,lt,ee,fi,se,de,pl,ua,fr,it,es,gb,gb-eng}.svg', { eager: true, query: '?url', import: 'default' })
const flag = (code: string) => flags[`../../node_modules/flag-icons/flags/4x3/${code}.svg`]

/** The picture for a word: an emoji, a flag (flag:lv) or a short text such as a number (#15). */
export function Picture({ of, className = '' }: { of: string; className?: string }) {
  if (of.startsWith('flag:')) return <span className={`pic pic-flag ${className}`} aria-hidden="true"><img src={flag(of.slice(5))} alt="" /></span>
  if (of.startsWith('#')) return <span className={`pic pic-text ${className}`} data-len={of.length - 1} aria-hidden="true">{of.slice(1)}</span>
  return <span className={`pic ${className}`} aria-hidden="true">{of}</span>
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'plain' | 'good' | 'quiet'; big?: boolean }
export function Btn({ kind = 'main', big, className = '', onClick, children, ...rest }: BtnProps) {
  return <button type="button" className={`btn btn-${kind} ${big ? 'btn-big' : ''} ${className}`} onClick={(e) => { sfx.tap(); onClick?.(e) }} {...rest}>{children}</button>
}
export function LinkBtn({ to, kind = 'main', big, children, className = '' }: { to: string; kind?: 'main' | 'plain' | 'good' | 'quiet'; big?: boolean; children: ReactNode; className?: string }) {
  return <a href={`#${to}`} className={`btn btn-${kind} ${big ? 'btn-big' : ''} ${className}`} onClick={() => sfx.tap()}>{children}</a>
}

const paths: Record<string, ReactNode> = {
  sound: <><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor" /><path d="M17 8.500a5 5 0 0 1 0 7M19.5 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />,
  back: <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
  check: <path d="M5 12.500l4.5 4.500L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />,
  map: <path d="M3 6l6-2.5 6 2.5 6-2.500V18l-6 2.5-6-2.500L3 20.500zM9 3.500V18M15 6v14.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />,
  play: <><path d="M7 7h10a5 5 0 0 1 5 5l-1 4.500a2.5 2.5 0 0 1-4.5 1L15 15H9l-1.5 2.500a2.5 2.5 0 0 1-4.5-1L2 12a5 5 0 0 1 5-5z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M8 9.500v3M6.5 11h3M16 10v.01M17.5 12v.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></>,
  words: <path d="M4 5.500A2.5 2.5 0 0 1 6.5 3H20v15H6.500A2.5 2.5 0 0 0 4 20.500zM4 20.500A2.5 2.5 0 0 0 6.5 21H20v-3M8.5 7.500h7M8.5 11h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />,
  grammar: <path d="M10 3.500h4v4a2 2 0 1 0 3.5 0H21v5.500h-1a2 2 0 1 0 0 4h1v3.500h-5v-1a2 2 0 1 0-4 0v1H7v-5H6a2 2 0 1 1 0-4h1V7.500h3z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />,
  me: <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21q0-6.5 8-6.500t8 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  star: <path d="M12 2.500l2.9 6 6.6.9-4.8 4.6 1.2 6.500L12 17.3 6.1 20.500l1.2-6.500L2.5 9.400l6.6-.9z" fill="currentColor" />,
}
export const Icon = ({ name, size = 24 }: { name: string; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{paths[name]}</svg>

/** Plays the recording. The second button plays it slowly. */
export function Speak({ pack, text, slow = false, label, big }: { pack: string; text: string; slow?: boolean; label?: string; big?: boolean }) {
  const [on, setOn] = useState(false)
  useEffect(() => onSpeaking((t) => setOn(t === text)), [text])
  return (
    <span className="speaks">
      <button type="button" className={`speak ${on ? 'on' : ''} ${big ? 'speak-big' : ''}`} onClick={(e) => { e.stopPropagation(); void say(pack, text) }} aria-label={label ?? `Listen: ${text}`}><Icon name="sound" size={big ? 40 : 22} /></button>
      {slow && <button type="button" className="speak speak-slow" onClick={(e) => { e.stopPropagation(); void say(pack, text, true) }} aria-label="Listen slowly"><span aria-hidden="true" className="pic">🐌</span></button>}
    </span>
  )
}

/** Shows [bracketed] endings in colour. */
export function Ending({ text }: { text: string }) {
  return <>{text.split(/(\[[^\]]*\])/).map((p, i) => (p.startsWith('[') ? <mark key={i}>{p.slice(1, -1)}</mark> : p))}</>
}
/** Lesson progress: a red and white Latvian belt that gets woven as you go. */
export function Belt({ share, label = 'Lesson progress' }: { share: number; label?: string }) {
  const v = Math.round(Math.min(1, share) * 100)
  return <div className="belt" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${v}%` }} /></div>
}
export const Stars = ({ n, big }: { n: number; big?: boolean }) => (
  <span className={`stars ${big ? 'stars-big' : ''}`} role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''} style={{ animationDelay: `${i * 0.18}s` }}><Icon name="star" size={big ? 52 : 18} /></span>)}</span>
)
export const Berry = ({ size = 22 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><circle cx="8" cy="16" r="6" fill="#f0355e" /><circle cx="16.5" cy="15" r="6" fill="#d11f49" /><path d="M8 10q1-6 7-7M16 9q0-3-1-6" stroke="#17a66a" strokeWidth="2" fill="none" strokeLinecap="round" /><circle cx="6" cy="14" r="1.5" fill="#fff" opacity=".8" /></svg>
export const Flame = ({ size = 22, lit = true }: { size?: number; lit?: boolean }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 1.500q1 4 4 7t3 6.500a7 7 0 0 1-14 0q0-3.5 2.5-6 .5 2 2 2.500Q8.5 6 12 1.5" fill={lit ? '#ff7a1a' : '#b9c3dc'} /><path d="M12 12q3 2.5 3 5a3 3 0 0 1-6 0q0-2.5 3-5" fill={lit ? '#ffd24a' : '#e3e8f4'} /></svg>

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }} aria-label={title}>
      <div className="dialog-in"><header><h2>{title}</h2><button type="button" className="round" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" size={20} /></button></header>{children}</div>
    </dialog>
  )
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Berries, leaves and paper in Latvian forest colours. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    if (calm()) return
    const g = c.getContext('2d')!
    const k = Math.min(2, devicePixelRatio)
    c.width = innerWidth * k; c.height = innerHeight * k
    g.scale(k, k)
    const colours = ['#f0355e', '#ffb21a', '#17a66a', '#18a9e6', '#7a6cf0', '#fff']
    const bits = Array.from({ length: 130 }, (_, i) => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 15, vy: -6 - Math.random() * 13, r: 4 + Math.random() * 6, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: colours[i % 6], round: i % 3 === 0 }))
    let id = 0, n = 0
    const draw = () => {
      g.clearRect(0, 0, innerWidth, innerHeight)
      for (const b of bits) {
        b.vy += 0.32; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.a += b.va
        g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c
        if (b.round) { g.beginPath(); g.arc(0, 0, b.r * 0.8, 0, 7); g.fill() } else g.fillRect(-b.r, -b.r / 2, b.r * 2, b.r)
        g.restore()
      }
      if (++n < 200) id = requestAnimationFrame(draw); else g.clearRect(0, 0, innerWidth, innerHeight)
    }
    draw()
    return () => cancelAnimationFrame(id)
  }, [])
  return <canvas ref={ref} className="confetti" aria-hidden="true" />
}
/** Counts up to a number for score screens. */
export function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(calm() ? to : 0)
  useEffect(() => {
    if (calm()) { setN(to); return }
    const start = performance.now()
    let id = requestAnimationFrame(function f(t) { const p = Math.min(1, (t - start) / 900); setN(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) id = requestAnimationFrame(f) })
    return () => cancelAnimationFrame(id)
  }, [to])
  return <>{n}</>
}

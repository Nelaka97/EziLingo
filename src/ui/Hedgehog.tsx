import type { Outfit } from '../lib/types'

export type Mood = 'happy' | 'cheer' | 'sad' | 'think' | 'sleep'
const rad = (d: number) => (d * Math.PI) / 180
function spikes(n: number, rx: number, ry: number, depth: number, turn = 0) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = rad((i * 180) / n + turn)
    const k = i % 2 ? 1 - depth : 1
    pts.push(`${(100 + Math.cos(a) * rx * k).toFixed(1)},${(104 + Math.sin(a) * ry * k).toFixed(1)}`)
  }
  return pts.join(' ')
}
const back = spikes(26, 92, 86, 0.16)
const mid = spikes(22, 78, 73, 0.15, 8)

/** Places on the spines where collected words sit, filled from the outside in. */
const perches = [200, 340, 217, 323, 234, 306, 186, 354, 251, 289].map((d, i) => ({ x: 100 + Math.cos(rad(d)) * 80, y: 104 + Math.sin(rad(d)) * 75, i }))

function Fruit({ kind, x, y }: { kind: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <g className="fruit">
        {kind === 0 && <><circle r="10" fill="#f0355e" /><path d="M0-9q1-6 6-7" stroke="#5b3a1e" strokeWidth="2.5" fill="none" strokeLinecap="round" /><path d="M2-12q6-5 10 0-5 4-10 0" fill="#17a66a" /><circle cx="-3.5" cy="-3" r="2.4" fill="#fff" opacity=".7" /></>}
        {kind === 1 && <><circle r="8.5" fill="#4b3bcb" /><path d="M-3-4l3 2 3-2-1 3.500h-4z" fill="#2a1f86" /><circle cx="-3" cy="2" r="1.8" fill="#fff" opacity=".5" /></>}
        {kind === 2 && <><path d="M-10-1q10-8 20 0-4 5-7 6l-1 6h-4l-1-6q-4-1-7-6" fill="#ffb21a" /><path d="M-10-1q10-8 20 0-10 4-20 0" fill="#ffcf5c" /></>}
        {kind === 3 && <><path d="M0-11Q12-3 0 12-12-3 0-11" fill="#ff7a1a" /><path d="M0-9V10M0-2l4-3M0 3l5-4M0-2l-4-3M0 3l-5-4" stroke="#c24e00" strokeWidth="1.5" fill="none" /></>}
      </g>
    </g>
  )
}

function Hat({ id }: { id?: string }) {
  switch (id) {
    case 'wreath':
      return <g>{[-44, -30, -15, 0, 15, 30, 44].map((x, i) => {
        const y = 66 + (x * x) / 95
        return <g key={x} transform={`translate(${100 + x} ${y - 10})`}><path d="M-8 4q-6-4-8 2 5 4 8-2M8 4q6-4 8 2-5 4-8-2" fill="#17a66a" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos(rad(a)) * 5} cy={Math.sin(rad(a)) * 5} r="4" fill={i % 2 ? '#fff' : ['#f0355e', '#18a9e6'][(i / 2) % 2]} />)}<circle r="3.5" fill="#ffb21a" /></g>
      })}</g>
    case 'oak':
      return <g>{[-46, -33, -19, -6, 7, 20, 33, 46].map((x, i) => <path key={x} transform={`translate(${100 + x} ${58 + (x * x) / 95}) rotate(${x * 1.1}) scale(1.250)`} d="M0 10q-7-2-5-6-5-3-1-6-3-5 2-6 1-5 4-5t4 5q5 1 2 6 4 3-1 6 2 4-5 6" fill={i % 2 ? '#0f8a56' : '#22bd7b'} />)}</g>
    case 'beanie':
      return <g><path d="M56 70q0-52 44-52t44 52" fill="#f0355e" /><path d="M64 52l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8" fill="none" stroke="#fff" strokeWidth="4" /><rect x="50" y="62" width="100" height="16" rx="8" fill="#fff" /><circle cx="100" cy="14" r="11" fill="#fff" /></g>
    case 'grad':
      return <g><path d="M66 50v18q34 14 68 0V50" fill="#1b2350" /><path d="M100 22l58 22-58 22-58-22z" fill="#2a3580" /><path d="M100 44l44 8v22" fill="none" stroke="#ffb21a" strokeWidth="3.5" /><circle cx="144" cy="78" r="5" fill="#ffb21a" /></g>
    case 'crown':
      return <g><path d="M60 72l-6-38 22 16 24-28 24 28 22-16-6 38q-40 10-80 0" fill="#ffb21a" stroke="#e08a00" strokeWidth="3" strokeLinejoin="round" />{[[76, 62], [100, 64], [124, 62]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="6" ry="7" fill="#ff7a1a" />)}</g>
    default: return null
  }
}
function Neck({ id }: { id?: string }) {
  switch (id) {
    case 'scarf':
      return <g><path d="M46 152q54 30 108 0l3 14q-57 32-114 0z" fill="#d7263d" /><path d="M56 164l7 6 7-3 7 6 7-3 8 5 8-4 8 4 8-5 7 3 7-6 7 3 7-6" fill="none" stroke="#fff" strokeWidth="3" /><path d="M126 166l18-6 8 30-19 4z" fill="#d7263d" /><path d="M131 172l13-4M134 183l13-4" stroke="#fff" strokeWidth="3" /></g>
    case 'bow':
      return <g transform="translate(100 168)"><path d="M0 0l-24-13v26zM0 0l24-13v26z" fill="#4b3bcb" stroke="#4b3bcb" strokeWidth="5" strokeLinejoin="round" /><circle r="7" fill="#7a6cf0" /></g>
    case 'beads':
      return <g>{Array.from({ length: 11 }, (_, i) => { const a = rad(18 + i * 14.4); return <ellipse key={i} cx={100 + Math.cos(a) * 55} cy={136 + Math.sin(a) * 34} rx="6.5" ry="6" fill={i % 2 ? '#ffb21a' : '#e97a00'} /> })}</g>
    default: return null
  }
}
function Glasses({ id }: { id?: string }) {
  if (id === 'glasses') return <g fill="rgba(255,255,255,.25)" stroke="#1e2a5a" strokeWidth="4"><circle cx="78" cy="118" r="17" /><circle cx="122" cy="118" r="17" /><path d="M95 116q5-4 10 0" fill="none" /></g>
  if (id === 'sun') return <g fill="#1e2a5a"><path d="M58 106h38l-3 16q-5 9-15 9t-15-9zM104 106h38l-5 16q-5 9-15 9t-15-9z" /><path d="M94 109h12" stroke="#1e2a5a" strokeWidth="5" /><path d="M66 111l8 0-6 9zM112 111l8 0-6 9z" fill="#fff" opacity=".45" /></g>
  return null
}

interface Props { mood?: Mood; outfit?: Outfit; /** how many of the day's words sit on the spines */ load?: number; size?: number | string; className?: string; title?: string }
export function Hedgehog({ mood = 'happy', outfit = {}, load = 0, size = 160, className = '', title }: Props) {
  const up = mood === 'cheer'
  return (
    <svg viewBox="-8 -4 216 208" width={size} height={size} className={`hog hog-${mood} ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <ellipse className="hog-shadow" cx="100" cy="194" rx="62" ry="7" fill="#1e2a5a" opacity=".16" />
      <g className="hog-body">
        <ellipse cx="76" cy="186" rx="17" ry="9" fill="#b9793f" /><ellipse cx="124" cy="186" rx="17" ry="9" fill="#b9793f" />
        <polygon points={back} fill="#6a4023" stroke="#6a4023" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={mid} fill="#8a5730" stroke="#8a5730" strokeWidth="4" strokeLinejoin="round" />
        {perches.slice(0, load).map((p) => <Fruit key={p.i} kind={p.i % 4} x={p.x} y={p.y} />)}
        <circle cx="52" cy="92" r="13" fill="#c98a4f" /><circle cx="148" cy="92" r="13" fill="#c98a4f" /><circle cx="53" cy="93" r="7" fill="#f3b9a0" /><circle cx="147" cy="93" r="7" fill="#f3b9a0" />
        <path d="M100 92q-14-22-36-10-18 12-18 42 0 58 54 58t54-58q0-30-18-42-22-12-36 10" fill="#ffe6c4" />
        <ellipse cx="100" cy="168" rx="30" ry="14" fill="#fff4e2" />
        <Neck id={outfit.neck} />
        <g fill="#c98a4f">
          <path className="hog-arm-l" d={up ? 'M46 142q-26-10-28-34 14-6 20 6 4 12 20 14z' : 'M50 146q-14 8-10 24 10 6 16-4 2-10 8-14z'} />
          <path className="hog-arm-r" d={up ? 'M154 142q26-10 28-34-14-6-20 6-4 12-20 14z' : 'M150 146q14 8 10 24-10 6-16-4-2-10-8-14z'} />
        </g>
        <ellipse cx="66" cy="138" rx="9" ry="6" fill="#ff9d9d" opacity=".75" /><ellipse cx="134" cy="138" rx="9" ry="6" fill="#ff9d9d" opacity=".75" />
        {mood === 'sleep' ? <g fill="none" stroke="#1e2a5a" strokeWidth="4" strokeLinecap="round"><path d="M69 119q9 7 18 0M113 119q9 7 18 0" /></g>
          : up ? <g fill="none" stroke="#1e2a5a" strokeWidth="5" strokeLinecap="round"><path d="M68 121q10-12 20 0M112 121q10-12 20 0" /></g>
          : <g className="hog-eyes"><circle cx="78" cy="118" r="10" fill="#1e2a5a" /><circle cx="122" cy="118" r="10" fill="#1e2a5a" /><circle cx={mood === 'think' ? 80 : 75} cy="113.5" r="3.8" fill="#fff" /><circle cx={mood === 'think' ? 124 : 119} cy="113.5" r="3.8" fill="#fff" /><circle cx="81" cy="121" r="1.8" fill="#fff" /><circle cx="125" cy="121" r="1.8" fill="#fff" /></g>}
        {mood === 'sad' && <g stroke="#6a4023" strokeWidth="4" strokeLinecap="round"><path d="M66 103l14-5M134 103l-14-5" /></g>}
        <ellipse cx="100" cy="134" rx="9" ry="7" fill="#1e2a5a" /><ellipse cx="97" cy="131.5" rx="3" ry="2" fill="#fff" opacity=".7" />
        {up ? <path d="M86 145q14 5 28 0-2 16-14 16t-14-16" fill="#b3243f" /> : <path d={mood === 'sad' ? 'M89 154q11-9 22 0' : mood === 'think' ? 'M92 150h14' : 'M88 146q6 7 12 1 6 6 12-1'} fill="none" stroke="#1e2a5a" strokeWidth="3.5" strokeLinecap="round" />}
        <Glasses id={outfit.face} />
        <Hat id={outfit.hat} />
        {mood === 'sleep' && <g className="hog-zzz" fill="#4b3bcb" fontFamily="var(--display)" fontWeight="800"><text x="160" y="44" fontSize="26">z</text><text x="176" y="24" fontSize="20">z</text></g>}
      </g>
    </svg>
  )
}

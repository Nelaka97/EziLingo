import { useState, type ReactNode } from 'react'

/** Checked for colour-blind readers in this order. Every chart also names its colours and has a table. */
export const colours = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
export interface Series { name: string; values: number[] }

function top(max: number) {
  if (max <= 4) return 4
  const p = 10 ** Math.max(0, Math.floor(Math.log10(max)) - 1)
  return [4, 6, 8, 10, 12, 16, 20, 30, 40, 60, 80, 100].map((k) => k * p).find((v) => v >= max)!
}
export const Key = ({ names }: { names: string[] }) => <ul className="key">{names.map((n, i) => <li key={n}><i style={{ background: colours[i] }} />{n}</li>)}</ul>

/** Columns over time, stacked when there is more than one series. */
export function Columns({ labels, series, unit, every = 1 }: { labels: string[]; series: Series[]; unit: string; every?: number }) {
  const [on, setOn] = useState<number>()
  const sums = labels.map((_, i) => series.reduce((n, s) => n + s.values[i], 0))
  const max = top(Math.max(...sums))
  return (
    <figure className="chart">
      {series.length > 1 && <Key names={series.map((s) => s.name)} />}
      <div className="cols" onPointerLeave={() => setOn(undefined)}>
        {[1, 0.5, 0].map((k) => <span key={k} className="grid" style={{ bottom: `${k * 100}%` }}><small>{(max * k).toLocaleString('en-GB')}</small></span>)}
        <div className="cols-in">{labels.map((l, i) => (
          <div key={l} className={`col ${on === i ? 'on' : ''}`} tabIndex={0} role="img" aria-label={`${l}: ${series.map((s) => `${s.values[i]} ${series.length > 1 ? s.name.toLowerCase() : unit}`).join(', ')}`} onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(undefined)}>
            <span className="stack" style={{ height: `${(sums[i] / max) * 100}%` }}>{series.map((s, k) => s.values[i] > 0 && <i key={s.name} style={{ flexGrow: s.values[i], background: colours[k] }} />).reverse()}</span>
          </div>
        ))}</div>
        {on !== undefined && <div className="tip" style={{ left: `${((on + 0.5) / labels.length) * 100}%`, translate: `${-((on + 0.5) / labels.length) * 100}% 0` }} aria-hidden="true"><b>{labels[on]}</b>{series.map((s, k) => <span key={s.name}><i style={{ background: colours[k] }} /><strong>{s.values[on].toLocaleString('en-GB')}</strong> {series.length > 1 ? s.name.toLowerCase() : unit}</span>)}</div>}
      </div>
      <div className="xs" aria-hidden="true">{labels.map((l, i) => <span key={l} className={i > labels.length - 4 && labels.length > 7 ? 'late' : ''}>{i % every === 0 && <small>{l}</small>}</span>)}</div>
      <Table head={['', ...series.map((s) => (series.length > 1 ? s.name : unit))]} rows={labels.map((l, i) => [l, ...series.map((s) => s.values[i])])} />
    </figure>
  )
}
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  const [open, setOpen] = useState(false)
  return <details className="as-table" onToggle={(e) => setOpen(e.currentTarget.open)}><summary>Show as a table</summary>{open && <div className="scroll"><table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, k) => (k ? <td key={k} className="num">{c}</td> : <th key={k} scope="row">{c}</th>))}</tr>)}</tbody></table></div>}</details>
}
export interface Bar { key: string; label: ReactNode; n: number; shown?: string; note?: string }
/** Horizontal bars with the number at the end. */
export function Bars({ list, short, max = Math.max(1, ...list.map((b) => b.n)) }: { list: Bar[]; max?: number; /** names fit beside the bars */ short?: boolean }) {
  return <ul className={`bars ${short ? 'bars-short' : ''}`}>{list.map((b) => <li key={b.key}><span className="bar-label">{b.label}{b.note && <small>{b.note}</small>}</span><span className="bar"><i style={{ width: `${(b.n / max) * 100}%` }} /></span><b>{b.shown ?? b.n.toLocaleString('en-GB')}</b></li>)}</ul>
}
/** One whole in parts. Small parts beyond the fourth are added together. */
export function Split({ list, unit }: { list: { name: string; n: number }[]; unit: string }) {
  const parts = list.length > 4 ? [...list.slice(0, 3), { name: 'Other', n: list.slice(3).reduce((n, x) => n + x.n, 0) }] : list
  const all = parts.reduce((n, x) => n + x.n, 0)
  if (!all) return <p className="none">Nothing recorded in this period.</p>
  return (
    <figure className="chart">
      <div className="split" role="img" aria-label={parts.map((p) => `${p.name}: ${p.n} ${unit}`).join(', ')}>{parts.map((p, i) => <i key={p.name} style={{ flexGrow: p.n, background: colours[i] }} />)}</div>
      <ul className="split-key">{parts.map((p, i) => <li key={p.name}><i style={{ background: colours[i] }} />{p.name}<b>{p.n}</b><small>{Math.round((p.n / all) * 100)}%</small></li>)}</ul>
    </figure>
  )
}
/** Fourteen days woven like a Latvian belt: a red square for every day with a visit. */
export function Weave({ days, today }: { days?: Set<number>; today: number }) {
  const list = Array.from({ length: 14 }, (_, i) => !!days?.has(today - 13 + i))
  const n = list.filter(Boolean).length
  return <svg className="weave" viewBox="0 0 168 14" role="img" aria-label={`Visited on ${n} of the last 14 days`}><title>{`Visited on ${n} of the last 14 days`}</title>{list.map((on, i) => <g key={i} transform={`translate(${i * 12} 1)`}><rect width="11" height="12" fill={on ? '#d7263d' : '#e6ebf5'} />{on && <path d="M5.500 1.500L10 6l-4.500 4.500L1 6zM5.500 4.300L3.800 6l1.700 1.700L7.200 6z" fill="#fff" fillRule="evenodd" />}</g>)}</svg>
}

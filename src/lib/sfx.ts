import { useGame } from './store'

/** All game sounds are made here in the browser. The main voice is a plucked string, like the Latvian kokle. */
let ctx: AudioContext | undefined
let out: GainNode
function ac() {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.5
    out.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
const strings = new Map<number, AudioBuffer>()
function string(freq: number) {
  const c = ac()
  let b = strings.get(freq)
  if (!b) {
    const n = Math.round(c.sampleRate * 1.4)
    b = c.createBuffer(1, n, c.sampleRate)
    const d = b.getChannelData(0)
    const period = Math.round(c.sampleRate / freq)
    for (let i = 0; i < period; i++) d[i] = Math.random() * 2 - 1
    for (let i = period; i < n; i++) d[i] = (d[i - period] + d[i - period + 1]) * 0.497
    for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (n * 0.3))
    strings.set(freq, b)
  }
  return b
}
function pluck(freq: number, at = 0, gain = 0.5) {
  const c = ac()
  const s = c.createBufferSource()
  const g = c.createGain()
  s.buffer = string(freq)
  g.gain.value = gain
  s.connect(g).connect(out)
  s.start(c.currentTime + at)
}
function tone(from: number, to: number, length: number, type: OscillatorType, gain: number, at = 0) {
  const c = ac()
  const o = c.createOscillator()
  const g = c.createGain()
  const t = c.currentTime + at
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + length)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + length)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + length)
}
// D pentatonic, a common kokle tuning colour
const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880, 987.77, 1174.66]
const on = () => useGame.getState().sound
const guard = (f: () => void) => () => { if (on()) try { f() } catch { /* no audio on this device */ } }

export const sfx = {
  tap: guard(() => tone(520, 380, 0.05, 'triangle', 0.12)),
  flip: guard(() => tone(260, 620, 0.12, 'sine', 0.14)),
  /** climbs the scale as the run of right answers grows */
  right: (combo: number) => guard(() => { const i = Math.min(combo, 7); pluck(scale[i], 0, 0.55); pluck(scale[i + 2], 0.09, 0.55) })(),
  wrong: guard(() => { tone(200, 130, 0.22, 'triangle', 0.3); tone(150, 98, 0.28, 'sine', 0.3, 0.08) }),
  berry: guard(() => tone(700, 1250, 0.09, 'sine', 0.16)),
  win: guard(() => [0, 2, 3, 5, 7, 8].forEach((n, i) => pluck(scale[n], i * 0.11, 0.55))),
  goal: guard(() => { [0, 3, 5, 3, 5, 7, 8, 10].forEach((n, i) => pluck(scale[n], i * 0.13, 0.55)); [0, 3, 5].forEach((n) => pluck(scale[n], 1.12, 0.45)) }),
  tick: guard(() => tone(900, 800, 0.03, 'square', 0.04)),
}

// ---------- optional quiet background kokle ----------
let timer = 0
export function setMusic(play: boolean) {
  clearTimeout(timer)
  if (!play) return
  let i = 3
  const next = () => {
    if (document.visibilityState === 'visible' && ctx?.state === 'running') {
      i = Math.max(0, Math.min(8, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]))
      pluck(scale[i], 0, 0.1)
      if (Math.random() < 0.3) pluck(scale[Math.max(0, i - 3)] / 2, 0, 0.09)
    }
    timer = window.setTimeout(next, [420, 420, 840, 1260][Math.floor(Math.random() * 4)])
  }
  next()
}
/** Browsers allow sound only after the first tap. */
export function unlockAudio() { try { ac() } catch { /* not supported */ } }

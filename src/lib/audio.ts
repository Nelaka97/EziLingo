import { useGame } from './store'

/** Lesson recordings: one file per lesson with a small header that says where each clip starts. */
interface Pack { head: Record<string, [number, number]>; body: ArrayBuffer }
const packs = new Map<string, Promise<Pack>>()

export function loadPack(name: string): Promise<Pack> {
  let p = packs.get(name)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}audio/${name}.bin`).then(async (r) => {
      if (!r.ok) throw new Error(`audio ${name}: ${r.status}`)
      const buf = await r.arrayBuffer()
      const n = new DataView(buf).getUint32(0, true)
      return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), body: buf.slice(4 + n) }
    })
    p.catch(() => packs.delete(name))
    packs.set(name, p)
  }
  return p
}

let player: HTMLAudioElement | undefined
let url = ''
let turn = 0
const listeners = new Set<(speaking: string) => void>()
export const onSpeaking = (f: (text: string) => void) => { listeners.add(f); return () => { listeners.delete(f) } }
const tell = (text: string) => listeners.forEach((f) => f(text))

export async function say(pack: string, text: string, slow = useGame.getState().slow): Promise<void> {
  const mine = ++turn
  try {
    const p = await loadPack(pack)
    if (mine !== turn) return
    const at = p.head[text]
    if (!at) { console.warn('no recording for', pack, text); return }
    player ??= new Audio()
    player.pause()
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(new Blob([p.body.slice(at[0], at[0] + at[1])], { type: 'audio/mpeg' }))
    player.src = url
    player.playbackRate = slow ? 0.72 : 1
    tell(text)
    await player.play()
    await new Promise<void>((done) => { player!.onended = () => done(); player!.onpause = () => done(); player!.onerror = () => done() })
  } catch { /* offline, or the browser is waiting for a first tap */ } finally { if (mine === turn) tell('') }
}
export function hush() { turn++; player?.pause(); tell('') }

/** Notes about how the game is used, for the owner's panel (see src/cloud/record.ts). Nothing leaves the device unless sign-in is set up. */
export type Kind = 'start' | 'page' | 'done' | 'score' | 'goal' | 'badge' | 'level' | 'buy' | 'aim' | 'signin' | 'signout' | 'error'
/** at: milliseconds. v: which page, lesson, game or badge. n: the score, level or amount. */
export interface Note { at: number; k: Kind; v?: string; n?: number }

const notes: Note[] = []
const answers: { word?: string; ok: boolean }[] = []
export function track(k: Kind, v?: string, n?: number) {
  notes.push({ at: Date.now(), k, ...(v === undefined ? {} : { v: v.slice(0, 300) }), ...(n === undefined ? {} : { n: Math.round(n) }) })
  if (notes.length > 300) notes.shift()
}
export function trackAnswer(ok: boolean, word?: string) {
  answers.push({ ok, word })
  if (answers.length > 1000) answers.shift()
}
/** Hands over everything noted since the last call. */
export const takeNotes = () => ({ notes: notes.splice(0), answers: answers.splice(0) })
/** The lesson or page on screen now, such as "/grammar/g-acc". */
export const here = () => location.hash.slice(1) || '/'

const seen = new Set<string>()
/** The same problem is noted once per visit, so a loop cannot flood the log. */
export function trackError(what: unknown, where = '') {
  const e = what as { message?: string; stack?: string } | undefined
  const line = e?.stack?.split('\n').find((l) => /:\d+:\d+/.test(l))?.trim().replace(/https?:\/\/[^/\s]+/g, '') ?? where
  const text = `${e?.message ?? String(what)}${line ? ` | ${line}` : ''}`.slice(0, 300)
  if (seen.has(text) || seen.size >= 20) return
  seen.add(text)
  track('error', text)
}
export function watchErrors() {
  addEventListener('error', (e) => trackError(e.error ?? e.message, `${e.filename}:${e.lineno}`))
  addEventListener('unhandledrejection', (e) => trackError(e.reason))
}

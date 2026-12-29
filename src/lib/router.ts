import { useSyncExternalStore } from 'react'
const read = () => location.hash.slice(1) || '/'
export const usePath = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, read)
export const go = (to: string) => { location.hash = to }
/** Leaves a lesson without filling the browser history with finished lessons. */
export const leave = (to: string) => location.replace(`#${to}`)

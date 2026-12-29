import { create } from 'zustand'
import { cloudReady } from './config'

export interface CloudStatus { user: { name: string; email: string } | null; state: 'idle' | 'saving' | 'saved' | 'error' | 'blocked'; notice: { id: string; text: string } | null }
export const useCloud = create<CloudStatus>(() => ({ user: null, state: 'idle', notice: null }))
export const setCloud = (s: Partial<CloudStatus>) => useCloud.setState(s)
/** Firebase is only downloaded when sign-in is set up. */
let mod: Promise<typeof import('./cloud')> | undefined
export const cloud = () => (mod ??= import('./cloud'))
export const startCloud = () => { if (cloudReady) void cloud().catch(() => { mod = undefined }) }

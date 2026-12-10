// A tiny document store. Remote mode talks to the Cloudflare Worker (D1); local mode uses this browser's storage.
import { useSyncExternalStore } from 'react'
import type { Docs } from './model'

export interface SyncConf { url: string; pin: string }
export interface Snapshot { docs: Docs; state: 'loading' | 'ready' | 'error'; remote: boolean; error?: 'pin' | 'network' }

const CONF_KEY = 'wlt-sync', LOCAL_KEY = 'wlt-local'

export function getConf(): SyncConf | null {
  try { const c = JSON.parse(localStorage.getItem(CONF_KEY) || 'null'); return c?.url && c?.pin ? c : null } catch { return null }
}
export function setConf(c: SyncConf | null) {
  try { c ? localStorage.setItem(CONF_KEY, JSON.stringify(c)) : localStorage.removeItem(CONF_KEY) } catch { /* storage blocked */ }
}

async function call(conf: SyncConf, method: string, path: string, body?: unknown) {
  const r = await fetch(cleanUrl(conf.url) + path, {
    method,
    headers: { 'X-PIN': conf.pin, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (r.status === 401) throw new Error('pin')
  if (!r.ok) throw new Error('http ' + r.status)
  return r.status === 204 ? null : r.json()
}

/** Tidy what people paste: add https://, drop a trailing /api/... or slash, trim spaces. */
export function cleanUrl(raw: string) {
  let u = raw.trim().replace(/\s+/g, '')
  if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u
  return u.replace(/\/api(\/.*)?$/i, '').replace(/\/+$/, '')
}

export type TestResult = { ok: true } | { ok: false; why: 'pin' | 'unreachable' | 'http'; status?: number; detail?: string }
export async function testConf(conf: SyncConf): Promise<TestResult> {
  let r: Response
  try { r = await fetch(conf.url + '/api/state', { headers: { 'X-PIN': conf.pin } }) }
  catch (e) { return { ok: false, why: 'unreachable', detail: (e as Error).message } }
  if (r.status === 401) return { ok: false, why: 'pin' }
  if (!r.ok) return { ok: false, why: 'http', status: r.status }
  return { ok: true }
}

class DocStore {
  private snap: Snapshot
  private listeners = new Set<() => void>()
  private conf = getConf()

  constructor() {
    this.snap = { docs: {}, state: 'loading', remote: !!this.conf }
    this.load()
    if (this.conf) {
      setInterval(() => document.visibilityState === 'visible' && this.load(), 30000)
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.load())
    }
  }
  private emit(patch: Partial<Snapshot>) { this.snap = { ...this.snap, ...patch }; this.listeners.forEach(f => f()) }

  async load() {
    try {
      if (this.conf) {
        const j = (await call(this.conf, 'GET', '/api/state')) as { docs: { collection: string; id: string; data: unknown }[] }
        const docs: Docs = {}
        for (const d of j.docs || []) docs[d.collection + '/' + d.id] = d.data
        this.emit({ docs, state: 'ready', error: undefined })
      } else {
        let docs: Docs = {}
        try { docs = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') } catch { /* empty */ }
        this.emit({ docs, state: 'ready' })
      }
    } catch (e) {
      this.emit({ state: this.snap.state === 'ready' ? 'ready' : 'error', error: (e as Error).message === 'pin' ? 'pin' : 'network' })
    }
  }

  /** Save (value) or delete (null) one document. Updates the screen at once, then the server. */
  async write(collection: string, id: string, value: unknown | null) {
    const key = collection + '/' + id, docs = { ...this.snap.docs }
    if (value == null) delete docs[key]; else docs[key] = structuredClone(value)
    this.emit({ docs })
    if (this.conf) await call(this.conf, value == null ? 'DELETE' : 'PUT', `/api/doc/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, value ?? undefined)
    else try { localStorage.setItem(LOCAL_KEY, JSON.stringify(docs)) } catch { throw new Error('storage') }
  }

  subscribe = (f: () => void) => { this.listeners.add(f); return () => this.listeners.delete(f) }
  get = () => this.snap
}

export const store = new DocStore()
export const useStore = () => useSyncExternalStore(store.subscribe, store.get)

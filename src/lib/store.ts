// Signed-in data store. The Worker returns only the profiles linked to this account.
import { useSyncExternalStore } from 'react'
import type { Docs } from './model'

/** The sync API. Override at build time with VITE_API_URL. */
export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'https://weight-tracker-api.vp171097.workers.dev'
const TOKEN_KEY = 'wlt-token', CACHE_KEY = 'wlt-cache'

export interface Snapshot { auth: 'checking' | 'out' | 'in'; docs: Docs; profiles: string[]; self: string; phone: string; state: 'loading' | 'ready' | 'offline' }
export class ApiError extends Error { constructor(public status: number, public code: string, public data: Record<string, unknown> = {}) { super(code) } }

const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
const setToken = (t: string | null) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY) } catch { /* private mode */ } }

export async function api<T = unknown>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  let r: Response
  try {
    r = await fetch(API + path, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(auth && getToken() ? { Authorization: 'Bearer ' + getToken() } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch { throw new ApiError(0, 'offline') }
  const data = r.status === 204 ? {} : await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 401 && auth && (data as { error?: string }).error === 'signed_out') store.signedOut()
    throw new ApiError(r.status, (data as { error?: string }).error || 'error', data as Record<string, unknown>)
  }
  return data as T
}

/** Which profile a document belongs to: its id is the profile id or "<profile>-...". */
export const ownerOf = (id: string) => id.split('-')[0]

class Store {
  private snap: Snapshot = { auth: getToken() ? 'checking' : 'out', docs: {}, profiles: [], self: '', phone: '', state: 'loading' }
  private ls = new Set<() => void>()
  constructor() {
    if (this.snap.auth === 'checking') {
      try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (c) this.snap = { ...this.snap, ...c, auth: 'in', state: 'loading' } } catch { /* no cache */ }
      this.refresh()
    }
    setInterval(() => this.snap.auth === 'in' && document.visibilityState === 'visible' && this.refresh(), 30000)
    document.addEventListener('visibilitychange', () => this.snap.auth === 'in' && document.visibilityState === 'visible' && this.refresh())
  }
  private emit(p: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...p }
    if (this.snap.auth === 'in') try { localStorage.setItem(CACHE_KEY, JSON.stringify({ docs: this.snap.docs, profiles: this.snap.profiles, self: this.snap.self, phone: this.snap.phone })) } catch { /* full */ }
    this.ls.forEach(f => f())
  }
  async refresh() {
    try {
      const [me, data] = await Promise.all([api<{ phone: string; self: string; profiles: string[] }>('GET', '/api/me'), api<{ docs: { collection: string; id: string; data: unknown }[] }>('GET', '/api/data')])
      const docs: Docs = {}
      for (const d of data.docs) docs[d.collection + '/' + d.id] = d.data
      this.emit({ auth: 'in', docs, profiles: me.profiles, self: me.self, phone: me.phone, state: 'ready' })
    } catch (e) {
      if ((e as ApiError).status === 401) return
      this.emit({ state: 'offline', auth: this.snap.auth === 'checking' ? 'in' : this.snap.auth })
    }
  }
  signedIn(token: string) { setToken(token); this.emit({ auth: 'in', state: 'loading', docs: {}, profiles: [], self: '' }); return this.refresh() }
  signedOut() { setToken(null); try { localStorage.removeItem(CACHE_KEY) } catch { /* ignore */ } this.emit({ auth: 'out', docs: {}, profiles: [], self: '', phone: '', state: 'ready' }) }
  async signOut() { try { await api('POST', '/api/signout') } catch { /* already gone */ } this.signedOut() }

  /** Save (value) or delete (null) one document. The screen updates at once, then the server. */
  async write(collection: string, id: string, value: unknown | null) {
    const key = collection + '/' + id, docs = { ...this.snap.docs }, before = this.snap.docs
    if (value == null) delete docs[key]; else docs[key] = structuredClone(value)
    this.emit({ docs })
    try { await api(value == null ? 'DELETE' : 'PUT', `/api/p/${ownerOf(id)}/doc/${collection}/${encodeURIComponent(id)}`, value ?? undefined) }
    catch (e) { this.emit({ docs: before }); throw e }
  }
  /** New profile with its own phone + PIN login; it is added to this account too. */
  async createProfile(v: { first: string; last: string; phone: string; pin: string }) { const { id } = await api<{ id: string }>('POST', '/api/profiles', v); await this.refresh(); return id }
  /** Add someone's existing profile to this account with their phone + PIN. */
  async importProfile(phone: string, pin: string) { const { id } = await api<{ id: string }>('POST', '/api/import', { phone, pin }); await this.refresh(); return id }
  /** Remove a profile from this account only, or delete it for everyone. */
  async drop(pid: string, everyone: boolean) {
    await api('DELETE', everyone ? `/api/p/${pid}` : `/api/p/${pid}/access`)
    const docs: Docs = {}
    for (const [k, v] of Object.entries(this.snap.docs)) if (ownerOf(k.split('/')[1]) !== pid) docs[k] = v
    this.emit({ docs, profiles: this.snap.profiles.filter(p => p !== pid) })
  }
  subscribe = (f: () => void) => { this.ls.add(f); return () => this.ls.delete(f) }
  get = () => this.snap
}

export const store = new Store()
export const useStore = () => useSyncExternalStore(store.subscribe, store.get)

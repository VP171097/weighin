import { ApiError, api, store } from './store'
import { toast } from '../components/ui'
import { COLORS, dailyOf, fmt, iso, type DailyDoc, type Diet, type Entry, type Person, type Place, type PlanKey, type ProfileDoc, type SettingsDoc, type Sex } from './model'

export const errText = (e: unknown) => {
  const { code: c, data } = e as ApiError
  if (c === 'offline') return 'No connection. Check your internet and try again.'
  if (c === 'signed_out') return 'You were signed out. Please sign in again.'
  if (c === 'no_access') return 'You no longer have access to this profile.'
  if (c === 'exists') return 'That phone number already has a profile. Use Import instead.'
  if (c === 'bad_phone') return 'Enter a valid mobile number.'
  if (c === 'bad_pin') return 'The PIN must be exactly 6 digits.'
  if (c === 'bad_name') return 'Enter a first name.'
  if (c === 'wrong_code') return 'That family code is not right. Ask whoever set up Weighin.'
  if (c === 'wrong') return typeof data?.left === 'number' ? `Phone or PIN is not right. ${data.left} tr${data.left === 1 ? 'y' : 'ies'} left before a 15-minute lock.` : 'Phone or PIN is not right.'
  if (c === 'locked') return `Too many wrong PINs. Try again after ${new Date(String(data?.until)).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`
  if (c === 'too_many') return 'You can have up to 12 profiles.'
  if (c === 'own_profile') return 'This is your own profile; it can only be deleted.'
  return 'Something went wrong. Please try again.'
}
const failed = (e: unknown) => toast(errText(e), 'warn')

export async function saveEntry(p: Person, wk: number, w: number, waist: number | null, note: string) {
  const rec: Entry = { person: p.id, wk, w: Math.round(w * 10) / 10, waist: waist && waist > 0 ? Math.round(waist * 10) / 10 : null, note: note.trim().slice(0, 140), at: new Date().toISOString() }
  try { await store.write('entries', `${p.id}-${wk}`, rec); toast(`Saved ${p.name}, week ${wk}: ${fmt(rec.w)} kg`, 'ok'); return true } catch (e) { failed(e); return false }
}
/** Merge a change into a day's log (steps / water / sleep) without wiping the other values. */
export async function saveDaily(p: Person, date: string, patch: Partial<Pick<DailyDoc, 'steps' | 'water' | 'sleep'>>, quiet = false) {
  const old = dailyOf(store.get().docs, p.id, date)
  const next: DailyDoc = { ...(old ?? {}), ...patch, person: p.id, date, at: new Date().toISOString() }
  for (const k of ['steps', 'water', 'sleep'] as const) if (next[k] != null && !(next[k]! > 0)) delete next[k]
  const empty = next.steps == null && next.water == null && next.sleep == null
  try { await store.write('steps', `${p.id}-${date}`, empty ? null : next); return true } catch (e) { if (!quiet) failed(e); return false }
}

export async function deleteEntry(p: Person, wk: number) {
  try { await store.write('entries', `${p.id}-${wk}`, null); toast('Entry deleted') } catch (e) { failed(e) }
}

export interface PersonInput { name: string; plan: PlanKey; startDate: Date; start: number; goal: number; sex?: Sex; height?: number; birthYear?: number }
export interface LoginInput { first: string; last: string; phone: string; pin: string }

/** Creates a profile on the server (existing = undefined) or updates one. Returns its id, or null if it failed. */
export async function savePerson(existing: Person | undefined, all: Person[], v: PersonInput, login?: LoginInput) {
  try {
    const id = existing?.id ?? await store.createProfile(login!)
    let color = existing?.color ?? 0
    if (!existing) { const used = new Set(all.map(p => p.color)); while (used.has(color) && color < COLORS - 1) color++ }
    const prev = (store.get().docs['profiles/' + id] || {}) as Partial<ProfileDoc>
    const prof: ProfileDoc = { ...prev, name: v.name, plan: v.plan, color, order: existing?.order ?? Math.max(0, ...all.map(p => (p.order < 99 ? p.order : 0))) + 1 }
    const settings: SettingsDoc = { ...(existing?.settings ?? {}), startDate: iso(v.startDate), goal: Math.round(v.goal * 10) / 10, sex: v.sex, height: v.height, birthYear: v.birthYear }
    const old = existing?.entries.find(e => e.wk === 0)
    await store.write('profiles', id, prof)
    await store.write('settings', id, JSON.parse(JSON.stringify(settings)))
    await store.write('entries', `${id}-0`, { person: id, wk: 0, w: Math.round(v.start * 10) / 10, waist: old?.waist ?? null, note: old?.note || 'Starting weight', at: old?.at ?? new Date().toISOString() } satisfies Entry)
    toast(existing ? `${v.name} updated` : `${v.name} created. Next weigh-in in a week!`, 'ok')
    return id
  } catch (e) { failed(e); return null }
}

export async function changePin(p: Person, old: string, pin: string) {
  try { await api('POST', `/api/p/${p.id}/pin`, { old, pin }); toast(`PIN changed for ${p.name}. Other devices signed in as ${p.name} are signed out.`, 'ok'); return true }
  catch (e) { toast((e as ApiError).code === 'wrong' ? 'The current PIN is not right.' : errText(e), 'warn'); return false }
}
export async function revokeOthers(p: Person) {
  try { await api('POST', `/api/p/${p.id}/revoke-others`); toast(`Only you (and ${p.name}'s own login) can see ${p.name} now. Change the PIN so they can't import it again.`, 'ok'); return true } catch (e) { failed(e); return false }
}

/** Saves one preference (diet, place) into the profile's settings, so it follows the profile to every device. */
export async function setPref(p: Person, patch: { diet?: Diet; place?: Place; daySwap?: string[] }) {
  try { await store.write('settings', p.id, { ...p.settings, ...patch }) } catch (e) { failed(e) }
}

/** Full reset: every weigh-in (start included), all steps and all settings (start, goal, pace, body details,
 *  food and gym choices, swaps). Only the name, colour and the phone + PIN login are kept. */
export async function resetData(p: Person) {
  try {
    const docs = store.get().docs
    for (const k of Object.keys(docs)) {
      const [c, id] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)]
      if ((c === 'entries' || c === 'steps') && (id === p.id || id.startsWith(p.id + '-'))) await store.write(c, id, null)
    }
    if (docs['settings/' + p.id]) await store.write('settings', p.id, null)
    const prof = (docs['profiles/' + p.id] || {}) as Partial<ProfileDoc>
    await store.write('profiles', p.id, { name: prof.name ?? p.name, first: prof.first, last: prof.last, color: p.color, order: p.order, plan: 'standard' } satisfies ProfileDoc)
    toast(`${p.name} has been reset. Set a new starting point to begin again.`, 'ok')
    return true
  } catch (e) { failed(e); return false }
}

export async function dropProfile(p: Person, everyone: boolean) {
  try { await store.drop(p.id, everyone); toast(everyone ? `${p.name} deleted for everyone` : `${p.name} removed from your account`, 'ok'); return true } catch (e) { failed(e); return false }
}

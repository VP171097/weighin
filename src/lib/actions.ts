import { store } from './store'
import { toast } from '../components/ui'
import { COLORS, fmt, iso, newId, type Entry, type Person, type PlanKey, type ProfileDoc } from './model'

const failed = (e: unknown) => toast((e as Error).message === 'pin' ? 'Wrong PIN. Check the sync settings.' : 'Could not save. Check your connection and try again.', 'warn')

export async function saveEntry(person: Person | { id: string; name: string }, wk: number, w: number, waist: number | null, note: string) {
  const rec: Entry = {
    person: person.id, wk, w: Math.round(w * 10) / 10,
    waist: waist && waist > 0 ? Math.round(waist * 10) / 10 : null,
    note: note.trim().slice(0, 140), at: new Date().toISOString(),
  }
  try { await store.write('entries', `${person.id}-${wk}`, rec); toast(`Saved ${person.name}, week ${wk}: ${fmt(rec.w)} kg`, 'ok') } catch (e) { failed(e) }
}

export async function deleteEntry(p: Person, wk: number) {
  try { await store.write('entries', `${p.id}-${wk}`, null); toast('Entry deleted') } catch (e) { failed(e) }
}

export interface PersonInput { name: string; plan: PlanKey; startDate: Date; start: number; goal: number }

/** Creates a person (existing = undefined) or updates one. Returns the person's id. */
export async function savePerson(existing: Person | undefined, all: Person[], v: PersonInput) {
  const id = existing?.id ?? newId()
  let color = existing?.color ?? 0
  if (!existing) { const used = new Set(all.map(p => p.color)); while (used.has(color) && color < COLORS - 1) color++ }
  const prof: ProfileDoc = { name: v.name, plan: v.plan, color, order: existing?.order ?? Math.max(0, ...all.map(p => p.order)) + 1 }
  const old = existing?.entries.find(e => e.wk === 0)
  try {
    await store.write('settings', id, { startDate: iso(v.startDate), goal: Math.round(v.goal * 10) / 10 })
    await store.write('profiles', id, prof)
    await store.write('entries', `${id}-0`, { person: id, wk: 0, w: Math.round(v.start * 10) / 10, waist: old?.waist ?? null, note: old?.note || 'Starting weight', at: new Date().toISOString() } satisfies Entry)
    toast(existing ? `${v.name} updated` : `${v.name} added. Next weigh-in in a week!`, 'ok')
  } catch (e) { failed(e) }
  return id
}

export async function wipePerson(p: Person, remove: boolean) {
  try {
    for (const e of p.entries) await store.write('entries', `${p.id}-${e.wk}`, null)
    for (const k of Object.keys(store.get().docs)) if (k.startsWith(`steps/${p.id}-`)) await store.write('steps', k.slice(6), null)
    await store.write('settings', p.id, null)
    if (remove) await store.write('profiles', p.id, { name: p.name, plan: p.plan, color: p.color, order: p.order, deleted: true } satisfies ProfileDoc)
    toast(remove ? `${p.name} removed` : `${p.name} reset. Set a new starting point to begin again.`, 'ok')
  } catch (e) { failed(e) }
}

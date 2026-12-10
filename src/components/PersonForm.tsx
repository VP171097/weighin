import { useState, type FormEvent } from 'react'
import { PLANS, iso, parseISO, today, type Person, type PlanKey } from '../lib/model'
import { savePerson } from '../lib/actions'
import { ConfirmButton, toast } from './ui'
import { wipePerson } from '../lib/actions'

/** Add a person, set a starting point, or edit name / plan / start / goal. */
export function PersonForm({ p, all, onDone, onRemoved }: { p?: Person; all: Person[]; onDone: (id?: string) => void; onRemoved?: () => void }) {
  const [name, setName] = useState(p?.name ?? '')
  const [plan, setPlan] = useState<PlanKey>(p?.plan ?? 'standard')
  const [sd, setSd] = useState(iso(p?.startDate ?? today()))
  const [sw, setSw] = useState(p?.start != null ? String(p.start) : '')
  const [gw, setGw] = useState(p ? String(p.goal) : '')
  const [busy, setBusy] = useState(false)
  const isNew = !p || !p.ready

  async function submit(e: FormEvent) {
    e.preventDefault()
    const d = parseISO(sd), s = parseFloat(sw), g = parseFloat(gw)
    if (!name.trim()) return toast('Enter a name.', 'warn')
    if (!d) return toast('Pick a start date.', 'warn')
    if (!(s >= 35 && s <= 250 && g >= 35 && g <= 250)) return toast('Enter weights between 35 and 250 kg.', 'warn')
    if (!(g < s)) return toast('The goal weight should be below the starting weight.', 'warn')
    setBusy(true)
    const id = await savePerson(p, all, { name: name.trim().slice(0, 30), plan, startDate: d, start: s, goal: g })
    setBusy(false); onDone(id)
  }

  return (
    <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
      <p className="font-semibold sm:col-span-2">{!p ? 'Add a person' : isNew ? `Set ${p.name}'s starting point` : `Edit ${p.name}`}</p>
      <label className="lbl">Name<input className="field" maxLength={30} required value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="lbl">Plan pace
        <select className="field" value={plan} onChange={e => setPlan(e.target.value as PlanKey)}>
          {Object.entries(PLANS).map(([k, v]) => <option key={k} value={k}>{v.label} ({v.hint})</option>)}
        </select>
      </label>
      <label className="lbl">Start date<input className="field" type="date" required value={sd} onChange={e => setSd(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="lbl">Start (kg)<input className="field" type="number" inputMode="decimal" step="0.1" min={35} max={250} required value={sw} onChange={e => setSw(e.target.value)} /></label>
        <label className="lbl">Goal (kg)<input className="field" type="number" inputMode="decimal" step="0.1" min={35} max={250} required value={gw} onChange={e => setGw(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <button className="btn btn-primary" disabled={busy}>{!p ? 'Add person' : isNew ? 'Start tracking' : 'Save'}</button>
        {(!p || !isNew) && <button type="button" className="btn" onClick={() => onDone()}>Cancel</button>}
        {p && <ConfirmButton className="ml-auto" label="Remove this person" confirm={`Tap again: remove ${p.name} and all their data`} onConfirm={async () => { await wipePerson(p, true); if (onRemoved) onRemoved(); else onDone() }} />}
      </div>
      <p className="text-[13px] text-mute sm:col-span-2">Weekly targets are worked out from these at the chosen pace, with a checkpoint every 4 weeks.</p>
    </form>
  )
}

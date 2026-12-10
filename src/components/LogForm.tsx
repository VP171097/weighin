import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import { col, curWk, dOf, dStr, horizon, target, fmt, wday, type Person } from '../lib/model'
import { saveEntry } from '../lib/actions'
import { toast } from './ui'

/** Weekly weigh-in form. `pick` lets the log table open a given person and week here for editing. */
export function LogForm({ people, pick }: { people: Person[]; pick: { id: string; wk: number; n: number } | null }) {
  const ready = people.filter(p => p.ready)
  const [who, setWho] = useState(ready[0]?.id ?? '')
  const p = ready.find(x => x.id === who) ?? ready[0]
  const [wk, setWk] = useState(p ? curWk(p) : 0)
  const [w, setW] = useState(''), [waist, setWaist] = useState(''), [note, setNote] = useState('')
  const max = p ? Math.max(horizon(p) + 8, curWk(p) + 2, ...p.entries.map(e => e.wk)) : 0
  const existing = p?.entries.find(e => e.wk === wk)

  useEffect(() => { if (pick) { setWho(pick.id); setWk(pick.wk) } }, [pick])
  useEffect(() => { if (p && !pick) setWk(Math.min(curWk(p), max)) }, [p?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setW(existing ? String(existing.w) : p ? String(p.entries.at(-1)?.w ?? '') : ''); setWaist(existing?.waist ? String(existing.waist) : ''); setNote(existing?.note ?? '')
  }, [p?.id, wk, existing?.at]) // eslint-disable-line react-hooks/exhaustive-deps

  const weeks = useMemo(() => p ? Array.from({ length: max + 1 }, (_, i) => i) : [], [p, max])
  if (!p) return <p className="rounded-2xl bg-card p-5 text-mute">Add a person and set their starting point to start logging.</p>

  const nudge = (d: number) => { const base = parseFloat(w) || (p.entries.at(-1)?.w ?? p.start!) ; setW(fmt(Math.max(35, base + d))) }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const kg = parseFloat(w)
    if (!(kg >= 35 && kg <= 250)) return toast('Enter a weight between 35 and 250 kg.', 'warn')
    if (wk === 0 && !(kg > p!.goal)) return toast('Starting weight should be above the goal.', 'warn')
    await saveEntry(p!, wk, kg, parseFloat(waist) || null, note)
  }
  const c = col(p.color)

  return (
    <form onSubmit={submit} style={{ ['--c' as string]: c }} className="grid gap-4 rounded-3xl bg-card p-5 md:grid-cols-[1fr_1fr] lg:grid-cols-[1.2fr_1.3fr_.8fr_1.4fr_auto] lg:items-end">
      {ready.length > 1 && <div className="md:col-span-2 lg:col-span-5">
        <div className="lbl mb-1">Who</div>
        <div className="flex flex-wrap gap-1.5">
          {ready.map(x => (
            <button key={x.id} type="button" onClick={() => setWho(x.id)} aria-pressed={x.id === p.id}
              className="chip border border-line" style={x.id === p.id ? { background: col(x.color), color: 'var(--color-page)', borderColor: 'transparent' } : undefined}>{x.name}</button>
          ))}
        </div>
      </div>}
      <label className="lbl">Week
        <select className="field" value={wk} onChange={e => setWk(+e.target.value)}>
          {weeks.map(i => <option key={i} value={i}>Week {i}{i === 0 ? ' (start)' : ''} · {wday(dOf(p, i))} {dStr(dOf(p, i))}</option>)}
        </select>
      </label>
      <label className="lbl">Weight (kg) <span className="font-normal">plan: {fmt(target(p, wk))}</span>
        <div className="flex gap-1.5">
          <button type="button" className="btn px-3" aria-label="Minus 0.1 kg" onClick={() => nudge(-0.1)}><Minus size={16} /></button>
          <input className="field min-w-20 text-center tabular-nums" type="number" inputMode="decimal" step="0.1" min={35} max={250} required value={w} onChange={e => setW(e.target.value)} />
          <button type="button" className="btn px-3" aria-label="Plus 0.1 kg" onClick={() => nudge(0.1)}><Plus size={16} /></button>
        </div>
      </label>
      <label className="lbl">Waist (in)<input className="field" type="number" inputMode="decimal" step="0.1" min={15} max={80} placeholder="optional" value={waist} onChange={e => setWaist(e.target.value)} /></label>
      <label className="lbl md:col-span-2 lg:col-span-1">Note<input className="field" maxLength={140} placeholder="e.g. missed 2 walks, festival week" value={note} onChange={e => setNote(e.target.value)} /></label>
      <button className="btn btn-primary md:col-span-2 lg:col-span-1">{existing ? `Update week ${wk}` : 'Save weigh-in'}</button>
    </form>
  )
}

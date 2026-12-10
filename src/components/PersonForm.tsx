import { useState, type FormEvent } from 'react'
import { PLANS, iso, parseISO, today, type Person, type PlanKey, type Sex } from '../lib/model'
import { savePerson } from '../lib/actions'
import { PhoneInput, PinInput, phoneOk, pinOk } from './inputs'
import { toast } from './ui'

/**
 * Profile details: name, plan pace, start date, start and goal weight, and optional sex / height / birth year
 * (used to work out personal calories). With `withLogin`, also a phone + new PIN, creating a new profile.
 */
export function PersonForm({ p, all, onDone, withLogin, submitLabel }: { p?: Person; all: Person[]; onDone: (id: string | null) => void; withLogin?: boolean; submitLabel?: string }) {
  const [first, setFirst] = useState(p?.settings && p.first !== 'there' ? p.first : ''), [last, setLast] = useState(p?.last ?? '')
  const [plan, setPlan] = useState<PlanKey>(p?.plan ?? 'standard')
  const [sd, setSd] = useState(iso(p?.startDate ?? today()))
  const [sw, setSw] = useState(p?.start != null ? String(p.start) : ''), [gw, setGw] = useState(p?.goal ? String(p.goal) : '')
  const [sex, setSex] = useState<Sex | ''>(p?.sex ?? ''), [ht, setHt] = useState(p?.height ? String(p.height) : ''), [by, setBy] = useState(p?.birthYear ? String(p.birthYear) : '')
  const [phone, setPhone] = useState(''), [pin, setPin] = useState(''), [pin2, setPin2] = useState('')
  const [busy, setBusy] = useState(false)
  const yr = new Date().getFullYear()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const d = parseISO(sd), s = parseFloat(sw), g = parseFloat(gw), h = ht ? parseFloat(ht) : undefined, b = by ? parseInt(by, 10) : undefined
    if (!first.trim()) return toast('Enter a first name.', 'warn')
    if (withLogin && !phoneOk(phone)) return toast('Enter a 10-digit mobile number for this profile.', 'warn')
    if (withLogin && !pinOk(pin)) return toast('Create a 6-digit PIN for this profile.', 'warn')
    if (withLogin && pin !== pin2) return toast('The two PINs do not match.', 'warn')
    if (!d) return toast('Pick a start date.', 'warn')
    if (!(s >= 30 && s <= 250 && g >= 30 && g <= 250)) return toast('Enter weights between 30 and 250 kg.', 'warn')
    if (!(g < s)) return toast('The goal weight should be below the starting weight.', 'warn')
    if (h !== undefined && !(h >= 120 && h <= 220)) return toast('Height should be between 120 and 220 cm.', 'warn')
    if (b !== undefined && !(b >= yr - 100 && b <= yr - 12)) return toast('Check the birth year.', 'warn')
    setBusy(true)
    const name = `${first.trim()} ${last.trim()}`.trim()
    const id = await savePerson(p, all, { name, plan, startDate: d, start: s, goal: g, sex: sex || undefined, height: h, birthYear: b },
      withLogin ? { first: first.trim(), last: last.trim(), phone, pin } : undefined)
    setBusy(false)
    if (id) onDone(id)
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <label className="lbl">First name<input className="field" maxLength={30} required value={first} onChange={e => setFirst(e.target.value)} autoComplete="off" /></label>
        <label className="lbl">Last name<input className="field" maxLength={30} value={last} onChange={e => setLast(e.target.value)} autoComplete="off" /></label>
      </fieldset>

      {withLogin && (
        <fieldset className="grid gap-3 rounded-2xl border border-line p-4">
          <legend className="px-1 text-sm font-bold">Login for this profile</legend>
          <p className="-mt-1 text-[13px] text-mute">They can sign in with these on their own phone. Anyone else needs both to import this profile.</p>
          <PhoneInput value={phone} onChange={setPhone} label="Their mobile number" />
          <div className="grid gap-3 sm:grid-cols-2"><PinInput label="Create a 6-digit PIN" value={pin} onChange={setPin} /><PinInput label="Confirm PIN" value={pin2} onChange={setPin2} /></div>
        </fieldset>
      )}

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-bold">Goal and pace</legend>
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-line" role="radiogroup" aria-label="Plan pace">
          {(Object.keys(PLANS) as PlanKey[]).map(k => (
            <button key={k} type="button" role="radio" aria-checked={plan === k} onClick={() => setPlan(k)}
              className={`min-h-12 px-2 py-1.5 text-sm font-semibold transition ${plan === k ? 'bg-[var(--c,var(--color-ink))] text-page' : 'hover:bg-page'}`}>
              {PLANS[k].label}<span className="block text-[12px] font-medium opacity-75">{PLANS[k].hint}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="lbl">Start date<input className="field" type="date" required value={sd} onChange={e => setSd(e.target.value)} /></label>
          <label className="lbl">Starting weight (kg)<input className="field" type="number" inputMode="decimal" step="0.1" min={30} max={250} required value={sw} onChange={e => setSw(e.target.value)} /></label>
          <label className="lbl">Goal weight (kg)<input className="field" type="number" inputMode="decimal" step="0.1" min={30} max={250} required value={gw} onChange={e => setGw(e.target.value)} /></label>
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-bold">For personal calorie targets <span className="font-medium text-mute">(optional)</span></legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="lbl">Sex
            <select className="field" value={sex} onChange={e => setSex(e.target.value as Sex | '')}><option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option></select>
          </label>
          <label className="lbl">Height (cm)<input className="field" type="number" inputMode="numeric" min={120} max={220} value={ht} onChange={e => setHt(e.target.value)} /></label>
          <label className="lbl">Birth year<input className="field" type="number" inputMode="numeric" min={yr - 100} max={yr - 12} placeholder={String(yr - 30)} value={by} onChange={e => setBy(e.target.value)} /></label>
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary h-12 px-6" disabled={busy}>{busy ? 'Saving…' : submitLabel ?? 'Save'}</button>
        {p?.ready && <button type="button" className="btn h-12" onClick={() => onDone(null)}>Cancel</button>}
      </div>
    </form>
  )
}

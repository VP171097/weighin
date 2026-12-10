import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download, UserPlus } from 'lucide-react'
import type { Person } from '../lib/model'
import { store } from '../lib/store'
import { errText } from '../lib/actions'
import { PersonForm } from './PersonForm'
import { PhoneInput, PinInput, phoneOk, pinOk } from './inputs'
import { toast } from './ui'

/** Add profile: create a new one (with its own phone + PIN), or import someone's existing profile with their phone + PIN. */
export default function AddProfile({ all, onDone }: { all: Person[]; onDone: (id: string | null) => void }) {
  const [mode, setMode] = useState<'new' | 'import'>('new')
  const [phone, setPhone] = useState(''), [pin, setPin] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)

  async function doImport(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (!phoneOk(phone)) return setErr('Enter their 10-digit mobile number.')
    if (!pinOk(pin)) return setErr('Enter their 6-digit PIN.')
    setBusy(true)
    try {
      const before = new Set(store.get().profiles), id = await store.importProfile(phone, pin)
      const name = (store.get().docs['profiles/' + id] as { name?: string } | undefined)?.name ?? 'Profile'
      toast(before.has(id) ? `${name} is already on your account` : `${name} added to your account`, 'ok'); onDone(id)
    } catch (e2) { setErr(errText(e2)); setPin('') }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div><h2 className="text-3xl font-extrabold">Add profile</h2><p className="mt-1 text-mute">Create a new profile, or add someone's existing one with their phone and PIN.</p></div>
        <button type="button" className="btn" onClick={() => onDone(null)}>Cancel</button>
      </div>
      <div className="mb-5 grid grid-cols-2 rounded-2xl bg-card p-1" role="tablist">
        {([['new', 'Create new', UserPlus], ['import', 'Import profile', Download]] as const).map(([m, l, Icon]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr('') }} className="relative min-h-12 rounded-xl font-bold">
            {mode === m && <motion.span layoutId="addtab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
            <span className={`relative inline-flex items-center gap-2 ${mode === m ? '' : 'text-mute'}`}><Icon size={18} />{l}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {mode === 'new' ? (
          <motion.section key="new" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} className="rounded-3xl bg-card p-5 sm:p-7">
            <PersonForm all={all} withLogin onDone={onDone} submitLabel="Create profile" />
          </motion.section>
        ) : (
          <motion.form key="import" onSubmit={doImport} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="grid gap-4 rounded-3xl bg-card p-5 sm:p-7">
            <p className="text-mute">Enter the mobile number and PIN of the person whose profile you want to add. Their weigh-ins, steps and plans will appear on your account too.</p>
            <PhoneInput value={phone} onChange={setPhone} label="Their mobile number" />
            <PinInput label="Their 6-digit PIN" value={pin} onChange={setPin} />
            {err && <p role="alert" className="rounded-xl bg-warn/15 px-3 py-2 text-[14px] font-semibold text-warn">{err}</p>}
            <button className="btn btn-primary h-12" disabled={busy}>{busy ? 'Checking…' : 'Import profile'}</button>
            <p className="text-[12px] text-mute">5 wrong PINs lock that profile for 15 minutes.</p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}

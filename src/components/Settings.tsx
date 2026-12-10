import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { BellRing, CalendarPlus, KeyRound, LogOut, ShieldCheck, Trash2, UserCog, UserMinus, Users, RotateCcw } from 'lucide-react'
import { downloadIcs, reminderIcs } from '../lib/reminders'
import { curWk, dOf, wday } from '../lib/model'
import { col, type Person } from '../lib/model'
import { api, store, useStore } from '../lib/store'
import { changePin, dropProfile, resetData, revokeOthers } from '../lib/actions'
import { PersonForm } from './PersonForm'
import { Avatar } from './ProfileMenu'
import { Appearance, LookCard } from './Look'
import { PinInput, pinOk } from './inputs'
import { ConfirmButton, toast } from './ui'
import { t } from '../lib/i18n'

function Card({ icon, title, children, tone }: { icon: ReactNode; title: string; children: ReactNode; tone?: 'danger' }) {
  return (
    <section className={`rounded-3xl p-5 sm:p-6 ${tone === 'danger' ? 'border-2 border-warn/40 bg-warn/5' : 'bg-card'}`}>
      <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold">{icon}{t(title)}</h3>
      {children}
    </section>
  )
}

/** Settings for one profile (details, PIN, who can see it, reset, remove/delete) plus the signed-in account. */
export default function Settings({ p, all, onRemoved, onReset }: { p?: Person; all: Person[]; onRemoved: () => void; onReset: () => void }) {
  const snap = useStore()
  const isSelf = !!p && p.id === snap.self
  const [access, setAccess] = useState<number | null>(null)
  const [old, setOld] = useState(''), [pin, setPin] = useState(''), [pin2, setPin2] = useState(''), [busy, setBusy] = useState(false)

  useEffect(() => { setAccess(null); if (p) api<{ accounts: number }>('GET', `/api/p/${p.id}/access`).then(r => setAccess(r.accounts)).catch(() => setAccess(null)) }, [p?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function pinSubmit(e: FormEvent) {
    e.preventDefault()
    if (!p) return
    if (!pinOk(old) || !pinOk(pin)) return toast('PINs are 6 digits.', 'warn')
    if (pin !== pin2) return toast('The new PINs do not match.', 'warn')
    setBusy(true); if (await changePin(p, old, pin)) { setOld(''); setPin(''); setPin2('') } setBusy(false)
  }

  return (
    <div className="grid gap-5">
      {!p ? (
        <p className="rounded-3xl bg-card p-6 text-mute">Pick a profile from the menu at the top to see its settings.</p>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Avatar p={p} size={52} />
            <div><h2 className="text-3xl leading-tight font-extrabold">{p.name}</h2><p className="text-mute">{isSelf ? 'Your own profile' : 'Profile on your account'} · settings apply to this profile only</p></div>
          </div>

          <LookCard p={p} />

          <Card icon={<UserCog size={20} />} title="Profile details">
            <div style={{ ['--c' as string]: col(p.color) }}><PersonForm key={p.id + (p.settings.startDate ?? '')} p={p} all={all} onDone={() => undefined} submitLabel="Save changes" /></div>
          </Card>

          {p.ready && (
            <Card icon={<BellRing size={20} />} title="Reminders">
              <p className="mb-3 text-[14px] text-mute">Adds a repeating reminder to {p.id === snap.self ? 'your' : `${p.first}'s`} phone calendar, which then notifies on time. Open the downloaded file and tap Add.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn" onClick={() => { const d = dOf(p, curWk(p) + 1); downloadIcs('weighin-weekly-weigh-in.ics', reminderIcs({ title: `Weighin: weigh-in day (${p.first})`, note: 'Weigh yourself before breakfast, then log it in Weighin.', first: d, hour: 7, minute: 30, weekly: true, url: location.origin + location.pathname })); toast('Reminder file downloaded. Open it to add to your calendar.', 'ok') }}>
                  <CalendarPlus size={16} /> Weekly weigh-in · {p.startDate ? wday(dOf(p, 1)) : ''} 7:30 am
                </button>
                <button type="button" className="btn" onClick={() => { downloadIcs('weighin-daily-log.ics', reminderIcs({ title: `Weighin: log steps & water (${p.first})`, note: "Log today's steps and water in Weighin.", first: new Date(), hour: 21, minute: 0, weekly: false, url: location.origin + location.pathname })); toast('Reminder file downloaded. Open it to add to your calendar.', 'ok') }}>
                  <CalendarPlus size={16} /> Daily steps &amp; water · 9:00 pm
                </button>
              </div>
            </Card>
          )}

          <Card icon={<KeyRound size={20} />} title={`${isSelf ? 'Your' : `${p.first}'s`} PIN`}>
            <form onSubmit={pinSubmit} className="grid gap-4">
              <p className="text-[14px] text-mute">Changing the PIN signs out other devices using this profile's login, and stops anyone importing it with the old PIN.</p>
              <div className="grid gap-4 md:grid-cols-3">
                <PinInput label="Current PIN" value={old} onChange={setOld} />
                <PinInput label="New PIN" value={pin} onChange={setPin} />
                <PinInput label="Confirm new PIN" value={pin2} onChange={setPin2} />
              </div>
              <button className="btn btn-primary w-fit" disabled={busy}>{busy ? 'Saving…' : 'Change PIN'}</button>
            </form>
          </Card>

          <Card icon={<Users size={20} />} title="Who can see this profile">
            <p className="text-[15px]">{access == null ? 'Checking…' : access <= 1 ? 'Only this account.' : `${access} accounts, including this one and ${p.first}'s own login.`}</p>
            <p className="mt-1 text-[13px] text-mute">Someone can add this profile to their account only with its mobile number and PIN.</p>
            {access != null && access > (isSelf ? 1 : 2) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ConfirmButton label={<><ShieldCheck size={15} /> Remove everyone else</>} confirm="Tap again to remove their access" onConfirm={async () => { if (await revokeOthers(p)) setAccess(isSelf ? 1 : 2) }} />
                <span className="text-[13px] text-mute">Then change the PIN so they can't import it again.</span>
              </div>
            )}
          </Card>

          <Card icon={<Trash2 size={20} />} title="Reset or remove" tone="danger">
            <div className="grid gap-4">
              <Row title="Reset profile" text="Deletes all weigh-ins, steps, start and goal, pace, body details and meal and gym choices. Only the name, mobile number and PIN are kept.">
                <ConfirmButton label={<><RotateCcw size={15} /> Reset</>} confirm="Tap again: erase everything" onConfirm={async () => { if (await resetData(p)) onReset() }} />
              </Row>
              {!isSelf && (
                <Row title="Remove from my account" text={`${p.first} keeps their profile and data; it just disappears from your account.`}>
                  <ConfirmButton label={<><UserMinus size={15} /> Remove</>} confirm="Tap again to remove" onConfirm={async () => { if (await dropProfile(p, false)) onRemoved() }} />
                </Row>
              )}
              <Row title={isSelf ? 'Delete my account' : 'Delete profile for everyone'} text={isSelf ? 'Deletes your profile, weigh-ins, steps and login for good. You will be signed out.' : `Deletes ${p.first}'s profile, data and login for everyone who has it. This can't be undone.`}>
                <ConfirmButton label={<><Trash2 size={15} /> Delete</>} confirm="Tap again: delete forever" onConfirm={async () => { if (await dropProfile(p, true)) { if (isSelf) store.signedOut(); else onRemoved() } }} />
              </Row>
            </div>
          </Card>
        </>
      )}

      <Appearance />

      <Card icon={<LogOut size={20} />} title="Account">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px]">Signed in with <b>{snap.phone || 'your mobile'}</b>{snap.self && all.find(x => x.id === snap.self) ? <> as <b>{all.find(x => x.id === snap.self)!.name}</b></> : null}</p>
          <button type="button" className="btn" onClick={() => store.signOut()}><LogOut size={16} /> Sign out</button>
        </div>
      </Card>
    </div>
  )
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warn/20 pb-4 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-64"><div className="font-bold">{title}</div><div className="text-[14px] text-mute">{text}</div></div>
      {children}
    </div>
  )
}

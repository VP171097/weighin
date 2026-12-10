import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Cloud, CloudOff, HardDrive, Plus, Users } from 'lucide-react'
import { MAX_PEOPLE, PLANS, col, type Person } from '../lib/model'

export const EVERYONE = 'all'

function Avatar({ p, size = 32 }: { p?: Person; size?: number }) {
  return (
    <span className="grid flex-none place-items-center rounded-full font-extrabold text-page" style={{ width: size, height: size, fontSize: size * .44, background: p ? col(p.color) : 'var(--color-ink)' }}>
      {p ? p.name.slice(0, 1).toUpperCase() : <Users size={size * .5} />}
    </span>
  )
}

/** Top-corner profile switcher: pick a person or Everyone, add a profile, see sync status. */
export function ProfileMenu({ people, active, setActive, onAdd, sync, onSync }: {
  people: Person[]; active: string; setActive: (id: string) => void; onAdd: () => void
  sync: { text: string; remote: boolean; error: boolean }; onSync: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const cur = people.find(p => p.id === active)

  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])

  const pick = (id: string) => { setActive(id); setOpen(false) }
  const SyncIcon = sync.error ? CloudOff : sync.remote ? Cloud : HardDrive
  const item = 'flex w-full min-h-12 items-center gap-3 rounded-xl px-3 text-left font-semibold transition hover:bg-card'

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="flex min-h-12 items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pr-3 pl-1.5 font-bold transition hover:border-mute">
        <Avatar p={cur} />
        <span className="max-w-32 truncate">{cur ? cur.name : active === EVERYONE ? 'Everyone' : 'Choose profile'}</span>
        {sync.error && <span className="size-2 rounded-full bg-warn" aria-label="Sync problem" />}
        <ChevronDown size={18} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: .97 }} transition={{ duration: .15 }}
            className="absolute right-0 z-40 mt-2 w-72 origin-top-right rounded-2xl border border-line bg-page p-1.5 shadow-2xl">
            <div className="px-3 pt-2 pb-1 text-[12px] font-bold tracking-wide text-mute">Profiles</div>
            {people.map(p => (
              <button key={p.id} role="menuitemradio" aria-checked={p.id === active} className={item} onClick={() => pick(p.id)}>
                <Avatar p={p} />
                <span className="min-w-0 flex-1"><span className="block truncate">{p.name}</span><span className="block text-[12px] font-medium text-mute">{p.ready ? `${PLANS[p.plan].label} pace` : 'Not started yet'}</span></span>
                {p.id === active && <Check size={18} />}
              </button>
            ))}
            <button role="menuitemradio" aria-checked={active === EVERYONE} className={item} onClick={() => pick(EVERYONE)}>
              <Avatar /><span className="flex-1">Everyone</span>{active === EVERYONE && <Check size={18} />}
            </button>
            {people.length < MAX_PEOPLE && (
              <button role="menuitem" className={`${item} text-[var(--p0)]`} onClick={() => { setOpen(false); onAdd() }}>
                <span className="grid size-8 place-items-center rounded-full border-2 border-dashed border-current"><Plus size={16} /></span>Add profile
              </button>
            )}
            <div className="my-1.5 border-t border-line" />
            <button role="menuitem" className={`${item} text-[14px] ${sync.error ? 'text-warn' : 'text-mute'}`} onClick={() => { setOpen(false); onSync() }}>
              <SyncIcon size={18} /><span className="flex-1">{sync.text}</span><span className="text-[12px]">Sync settings</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

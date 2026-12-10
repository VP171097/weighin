import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, LogOut, Plus, Settings, Users } from 'lucide-react'
import { MAX_PEOPLE, PLANS, col, type Person } from '../lib/model'
import { t } from '../lib/i18n'

export const EVERYONE = 'all'

export function Avatar({ p, size = 32 }: { p?: Person; size?: number }) {
  return (
    <span className="grid flex-none place-items-center rounded-full font-extrabold text-page" style={{ width: size, height: size, fontSize: size * .44, background: p ? col(p.color) : 'var(--color-ink)' }}>
      {p ? (p.emoji ? <span style={{ fontSize: size * .55 }}>{p.emoji}</span> : p.name.slice(0, 1).toUpperCase()) : <Users size={size * .5} />}
    </span>
  )
}

/** Top-corner menu: switch profile or Everyone, add a profile, open settings, sign out. */
export function ProfileMenu({ people, active, self, setActive, onAdd, onSettings, onSignOut }: {
  people: Person[]; active: string; self: string; setActive: (id: string) => void; onAdd: () => void; onSettings: () => void; onSignOut: () => void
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

  const item = 'flex w-full min-h-12 items-center gap-3 rounded-xl px-3 text-left font-semibold transition hover:bg-card'
  const run = (f: () => void) => () => { setOpen(false); f() }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="flex min-h-12 items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pr-3 pl-1.5 font-bold shadow-sm transition hover:border-mute">
        <Avatar p={cur} />
        <span className="max-w-32 truncate">{cur ? cur.first : active === EVERYONE ? t('Everyone') : t('Choose')}</span>
        <ChevronDown size={18} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: .97 }} transition={{ duration: .15 }}
            className="absolute right-0 z-40 mt-2 w-72 origin-top-right rounded-2xl border border-line bg-page p-1.5 shadow-2xl">
            <div className="px-3 pt-2 pb-1 text-[12px] font-bold text-mute">{t('Your profiles')}</div>
            {people.map(p => (
              <button key={p.id} role="menuitemradio" aria-checked={p.id === active} className={item} onClick={run(() => setActive(p.id))}>
                <Avatar p={p} />
                <span className="min-w-0 flex-1"><span className="block truncate">{p.name}{p.id === self && <span className="ml-1.5 text-[12px] font-medium text-mute">{t('(you)')}</span>}</span>
                  <span className="block text-[12px] font-medium text-mute">{p.ready ? t(`${PLANS[p.plan].label} pace`) : t('Not started yet')}</span></span>
                {p.id === active && <Check size={18} />}
              </button>
            ))}
            {people.length > 1 && (
              <button role="menuitemradio" aria-checked={active === EVERYONE} className={item} onClick={run(() => setActive(EVERYONE))}>
                <Avatar /><span className="flex-1">{t('Everyone')}</span>{active === EVERYONE && <Check size={18} />}
              </button>
            )}
            {people.length < MAX_PEOPLE && (
              <button role="menuitem" className={`${item} text-[var(--p0)]`} onClick={run(onAdd)}>
                <span className="grid size-8 place-items-center rounded-full border-2 border-dashed border-current"><Plus size={16} /></span>{t('Add profile')}
              </button>
            )}
            <div className="my-1.5 border-t border-line" />
            <button role="menuitem" className={item} onClick={run(onSettings)}><Settings size={18} className="ml-1.5" /><span className="flex-1">{t('Settings')}{cur ? ` · ${cur.first}` : ''}</span></button>
            <button role="menuitem" className={`${item} text-mute`} onClick={run(onSignOut)}><LogOut size={18} className="ml-1.5" /><span className="flex-1">{t('Sign out')}</span></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

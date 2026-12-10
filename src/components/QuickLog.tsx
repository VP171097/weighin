import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { Droplet, Footprints, Moon, Plus, Scale, X, Minus } from 'lucide-react'
import { col, crossed, curWk, dOf, dStr, dailyOf, fmt, iso, stepTarget, target, today, waterGoal, wday, type Person } from '../lib/model'
import { saveDaily, saveEntry } from '../lib/actions'
import { useStore } from '../lib/store'
import { celebrate } from './celebrate'
import { toast } from './ui'
import { t } from '../lib/i18n'

type Kind = 'weight' | 'steps' | 'water' | 'sleep'
const TABS: { id: Kind; label: string; Icon: typeof Scale }[] = [
  { id: 'weight', label: 'Weight', Icon: Scale }, { id: 'steps', label: 'Steps', Icon: Footprints },
  { id: 'water', label: 'Water', Icon: Droplet }, { id: 'sleep', label: 'Sleep', Icon: Moon },
]

/** Floating "+" button and the quick-log sheet: weight, today's steps, water and last night's sleep. */
export function QuickLog({ p }: { p: Person }) {
  const [open, setOpen] = useState(false), [kind, setKind] = useState<Kind>('weight')
  useEffect(() => { const f = (e: Event) => { setKind(((e as CustomEvent).detail as Kind) || 'weight'); setOpen(true) }; addEventListener('quicklog', f); return () => removeEventListener('quicklog', f) }, [])
  const c = col(p.color)
  return (
    <>
      <motion.button type="button" aria-label="Quick log" onClick={() => { setKind('weight'); setOpen(true) }}
        initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} whileHover={{ scale: 1.08 }} whileTap={{ scale: .92 }} transition={{ type: 'spring', bounce: .5 }}
        className="fixed right-[max(20px,env(safe-area-inset-right))] bottom-[max(20px,env(safe-area-inset-bottom))] z-40 grid size-16 place-items-center rounded-full text-white shadow-[0_10px_30px_-6px_rgba(0,0,0,.45)]"
        style={{ background: c }}>
        <Plus size={30} strokeWidth={2.6} />
      </motion.button>
      <AnimatePresence>{open && <Sheet p={p} kind={kind} setKind={setKind} close={() => setOpen(false)} />}</AnimatePresence>
    </>
  )
}
/** Open the quick-log sheet on a given tab from anywhere. */
export const openQuickLog = (k: Kind = 'weight') => dispatchEvent(new CustomEvent('quicklog', { detail: k }))

function Sheet({ p, kind, setKind, close }: { p: Person; kind: Kind; setKind: (k: Kind) => void; close: () => void }) {
  const drag = useDragControls(), c = col(p.color)
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [close])
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
      <motion.div role="dialog" aria-modal aria-label="Quick log" onClick={e => e.stopPropagation()} style={{ ['--c' as string]: c }}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .6 }} onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) close() }}
        className="w-full max-w-lg rounded-t-[28px] bg-page p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]">
        <div className="mx-auto mb-3 h-1.5 w-12 cursor-grab touch-none rounded-full bg-line sm:hidden" onPointerDown={e => drag.start(e)} />
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t('Quick log')} · {p.first}</h2><button type="button" aria-label="Close" className="grid size-10 place-items-center rounded-full hover:bg-card" onClick={close}><X size={20} /></button></div>
        <div className="mb-5 grid grid-cols-4 gap-1 rounded-2xl bg-card p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setKind(id)} className="relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] font-bold">
              {kind === id && <motion.span layoutId="qltab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .35 }} />}
              <Icon size={18} className="relative" style={kind === id ? { color: c } : undefined} /><span className={`relative ${kind === id ? '' : 'text-mute'}`}>{t(label)}</span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={kind} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: .18 }}>
            {kind === 'weight' && <Weight p={p} done={close} />}
            {kind === 'steps' && <Steps p={p} done={close} />}
            {kind === 'water' && <Water p={p} />}
            {kind === 'sleep' && <Sleep p={p} done={close} />}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

function Big({ value, unit }: { value: string; unit: string }) {
  return <div className="text-center"><motion.span key={value} initial={{ y: -8, opacity: .4 }} animate={{ y: 0, opacity: 1 }} className="inline-block text-6xl font-extrabold tabular-nums">{value}</motion.span><span className="ml-2 text-xl font-bold text-mute">{unit}</span></div>
}
const Step = ({ label, onClick }: { label: ReactNode; onClick: () => void }) => <motion.button type="button" whileTap={{ scale: .9 }} onClick={onClick} className="btn h-14 flex-1 text-lg">{label}</motion.button>

function Weight({ p, done }: { p: Person; done: () => void }) {
  const cw = curWk(p), last = p.entries.at(-1)!, logged = p.entries.some(e => e.wk === cw && cw > 0)
  const [wk, setWk] = useState(logged ? cw : Math.max(1, cw)), existing = p.entries.find(e => e.wk === wk)
  const [w, setW] = useState(existing?.w ?? last.w)
  useEffect(() => { setW(p.entries.find(e => e.wk === wk)?.w ?? last.w) }, [wk]) // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(cw + 1, ...p.entries.map(e => e.wk))
  async function save() {
    const passed = crossed(p, w), first = p.entries.length === 1
    if (!(await saveEntry(p, wk, w, existing?.waist ?? null, existing?.note ?? ''))) return
    done()
    if (w <= p.goal && last.w > p.goal) celebrate('goal', `Goal reached! ${fmt(w)} kg 🎉`)
    else if (passed.length) celebrate('checkpoint', `Checkpoint passed: ${fmt(Math.min(...passed))} kg`)
    else if (first && w < last.w) celebrate('first', `First kilos down: −${fmt(last.w - w)} kg`)
  }
  return (
    <div className="grid gap-4">
      <select className="field" value={wk} onChange={e => setWk(+e.target.value)}>
        {Array.from({ length: max }, (_, i) => i + 1).reverse().map(i => <option key={i} value={i}>Week {i} · {wday(dOf(p, i))} {dStr(dOf(p, i))}{p.entries.some(e => e.wk === i) ? ' ✓' : ''}</option>)}
      </select>
      <Big value={fmt(w)} unit="kg" />
      <p className="-mt-2 text-center text-[14px] text-mute">Plan for week {wk}: {fmt(target(p, wk))} kg · last {fmt(last.w)} kg</p>
      <div className="flex gap-2"><Step label="−0.5" onClick={() => setW(x => Math.max(30, Math.round((x - .5) * 10) / 10))} /><Step label="−0.1" onClick={() => setW(x => Math.max(30, Math.round((x - .1) * 10) / 10))} /><Step label="+0.1" onClick={() => setW(x => Math.round((x + .1) * 10) / 10)} /><Step label="+0.5" onClick={() => setW(x => Math.round((x + .5) * 10) / 10)} /></div>
      <button type="button" className="btn btn-primary h-14 text-lg" onClick={save}>{t(existing ? 'Update week {n}' : 'Save week {n}', { n: wk })}</button>
    </div>
  )
}

function Steps({ p, done }: { p: Person; done: () => void }) {
  const snap = useStore(), key = iso(today()), cur = dailyOf(snap.docs, p.id, key)?.steps ?? 0, tg = stepTarget(p, today())
  const [n, setN] = useState(cur)
  const save = async () => { if (await saveDaily(p, key, { steps: n })) { toast(`${n.toLocaleString('en-IN')} steps today`, 'ok'); done(); if (cur < tg && n >= tg) celebrate('steps', `Step target hit! ${n.toLocaleString('en-IN')} steps`) } }
  return (
    <div className="grid gap-4">
      <Big value={n.toLocaleString('en-IN')} unit="steps" />
      <div className="h-2.5 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full" style={{ background: n >= tg ? 'var(--color-ok)' : 'var(--c)' }} animate={{ width: `${Math.min(100, (n / tg) * 100)}%` }} /></div>
      <p className="-mt-2 text-center text-[14px] text-mute">Today's target {tg.toLocaleString('en-IN')}</p>
      <input className="field text-center text-lg" inputMode="numeric" placeholder="Type today's total" onChange={e => { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); setN(Number.isFinite(v) ? Math.min(100000, v) : cur) }} />
      <div className="flex gap-2"><Step label="+500" onClick={() => setN(x => x + 500)} /><Step label="+1,000" onClick={() => setN(x => x + 1000)} /><Step label="+2,000" onClick={() => setN(x => x + 2000)} /></div>
      <button type="button" className="btn btn-primary h-14 text-lg" onClick={save}>{t('Save steps')}</button>
    </div>
  )
}

function Water({ p }: { p: Person }) {
  const snap = useStore(), key = iso(today()), cur = dailyOf(snap.docs, p.id, key)?.water ?? 0, goal = waterGoal(p)
  const set = async (n: number) => { const v = Math.max(0, Math.min(30, n)); if (await saveDaily(p, key, { water: v }) && cur < goal && v >= goal) celebrate('streak', 'Water goal done for today 💧') }
  return (
    <div className="grid gap-4">
      <Big value={String(cur)} unit={`of ${goal} glasses`} />
      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: goal }, (_, i) => (
          <motion.button key={i} type="button" aria-label={`Glass ${i + 1}`} whileTap={{ scale: .85 }} onClick={() => set(i < cur ? i : i + 1)}
            className="grid size-11 place-items-center rounded-xl border-2 transition" style={i < cur ? { background: '#2b8cff', borderColor: '#2b8cff', color: '#fff' } : { borderColor: 'var(--color-line)', color: 'var(--color-mute)' }}>
            <motion.span initial={false} animate={{ scale: i < cur ? [1.3, 1] : 1 }}><Droplet size={20} fill={i < cur ? 'currentColor' : 'none'} /></motion.span>
          </motion.button>
        ))}
      </div>
      <p className="text-center text-[14px] text-mute">One glass = 250 ml · tap a glass to fill up to it</p>
      <div className="flex gap-2"><Step label={<Minus size={18} />} onClick={() => set(cur - 1)} /><Step label={t('+1 glass')} onClick={() => set(cur + 1)} /></div>
    </div>
  )
}

function Sleep({ p, done }: { p: Person; done: () => void }) {
  const snap = useStore(), key = iso(today()), cur = dailyOf(snap.docs, p.id, key)?.sleep ?? 7
  const [h, setH] = useState(cur)
  const save = async () => { if (await saveDaily(p, key, { sleep: h })) { toast(`${fmt(h)} hours of sleep saved`, 'ok'); done() } }
  return (
    <div className="grid gap-4">
      <Big value={fmt(h)} unit="hours" />
      <input type="range" min={3} max={12} step={0.5} value={h} onChange={e => setH(+e.target.value)} className="w-full accent-[var(--c)]" aria-label="Hours of sleep last night" />
      <p className="text-center text-[14px] text-mute">{h < 6 ? 'Short night: hunger is usually higher the next day.' : h < 7 ? 'A bit under the 7–8 hours that help weight loss.' : 'Good sleep: it helps keep cravings down.'}</p>
      <button type="button" className="btn btn-primary h-14 text-lg" onClick={save}>{t('Save sleep')}</button>
    </div>
  )
}

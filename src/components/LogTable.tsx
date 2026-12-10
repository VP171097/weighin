import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Pencil, Trash2 } from 'lucide-react'
import { col, dOf, dStr, fmt, target, type Person } from '../lib/model'
import { deleteEntry } from '../lib/actions'
import { ConfirmButton } from './ui'
import { Empty } from './Empty'
import { openQuickLog } from './QuickLog'

/** Weekly log, one tab per person, newest first. */
export function LogTable({ people, onEdit }: { people: Person[]; onEdit: (id: string, wk: number) => void }) {
  const ready = people.filter(p => p.ready)
  const [tab, setTab] = useState<string | null>(null)
  const p = ready.find(x => x.id === tab) ?? ready[0]
  if (!p) return <Empty art="scale" title="No weigh-ins yet" text="Set a starting point to begin." />
  const rows = [...p.entries].reverse()
  const emptyNote = p.entries.length < 2 && ready.length === 1

  if (emptyNote) return (
    <Empty art="scale" color={col(p.color)} title="Only the start so far" text={`${p.first} started at ${p.entries[0].w} kg. Weigh in once a week, same weekday, before breakfast, and each week appears here.`}
      action={<button type="button" className="btn btn-primary" style={{ ['--c' as string]: col(p.color) }} onClick={() => openQuickLog('weight')}>Log first weigh-in</button>} />
  )
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist">
        {ready.map(x => (
          <button key={x.id} role="tab" aria-selected={x.id === p.id} onClick={() => setTab(x.id)}
            className="chip border border-line" style={x.id === p.id ? { background: col(x.color), color: 'var(--color-page)', borderColor: 'transparent' } : undefined}>
            {x.name} <span className="opacity-70">{x.entries.length}</span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-3xl bg-card">
        <div className="hidden grid-cols-[1.2fr_1fr_.9fr_.9fr_.8fr_2fr_auto] gap-3 border-b border-line px-5 py-3 text-[13px] font-semibold text-mute md:grid">
          <span>Week</span><span className="text-right">Weight</span><span className="text-right">Change</span><span className="text-right">vs plan</span><span className="text-right">Waist</span><span>Note</span><span className="w-[150px]" />
        </div>
        <AnimatePresence initial={false}>
          {rows.map(e => {
            const i = p.entries.indexOf(e), prev = i > 0 ? p.entries[i - 1] : null
            const ch = prev ? e.w - prev.w : null, d = e.w - target(p, e.wk)
            return (
              <motion.div key={e.wk} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-line px-5 py-3 last:border-0 md:grid-cols-[1.2fr_1fr_.9fr_.9fr_.8fr_2fr_auto]">
                <span><b>Week {e.wk}</b> <span className="text-[13px] text-mute">{dStr(dOf(p, e.wk), false)}</span></span>
                <span className="text-right font-bold tabular-nums">{fmt(e.w)} kg</span>
                <span className={`text-right tabular-nums max-md:text-left max-md:text-sm ${ch == null ? 'text-mute' : ch <= 0 ? 'text-ok' : 'text-warn'}`}>
                  <span className="text-mute md:hidden">Change </span>{ch == null ? '–' : (ch > 0 ? '+' : '') + fmt(ch)}
                </span>
                <span className={`text-right tabular-nums max-md:text-sm ${e.wk === 0 ? 'text-mute' : d <= 1 ? 'text-ok' : d > 2 ? 'text-warn' : ''}`}>
                  <span className="text-mute md:hidden">vs plan </span>{e.wk === 0 ? 'start' : (d > 0 ? '+' : '') + fmt(d)}
                </span>
                <span className="text-right tabular-nums text-mute max-md:hidden">{e.waist ? fmt(e.waist) + '"' : ''}</span>
                <span className="text-sm max-md:col-span-2">{e.waist ? <span className="text-mute md:hidden">Waist {fmt(e.waist)}" · </span> : null}{e.note}</span>
                <span className="flex w-[150px] justify-end gap-1 max-md:col-span-2 max-md:w-auto max-md:justify-start">
                  <button className="chip hover:bg-page" onClick={() => onEdit(p.id, e.wk)}><Pencil size={14} /> Edit</button>
                  {e.wk > 0 && <ConfirmButton label={<><Trash2 size={14} /> Delete</>} confirm="Confirm delete" onConfirm={() => deleteEntry(p, e.wk)} />}
                </span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

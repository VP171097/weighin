import { useMemo, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Flame, Footprints, Minus, Plus, Target, Trophy } from 'lucide-react'
import { col, dStr, iso, parseISO, today, type Person, type PlanKey } from '../lib/model'
import { store, useStore } from '../lib/store'
import { toast } from './ui'

const DAY = 864e5
// Daily step targets by plan pace and phase (weeks 1–4, 5–12, 13+), from the workout plan.
const TARGETS: Record<PlanKey, [number, number, number]> = { gentle: [5000, 7000, 8500], standard: [7500, 10000, 11000], strict: [10000, 12000, 12500] }
export function stepTarget(p: Person, d: Date) {
  const wk = p.startDate ? Math.max(0, Math.floor((d.getTime() - p.startDate.getTime()) / (7 * DAY))) : 0
  const t = TARGETS[p.plan]
  return wk < 4 ? t[0] : wk < 12 ? t[1] : t[2]
}
interface StepDoc { person: string; date: string; steps: number; at: string }
const fmtN = (n: number) => n.toLocaleString('en-IN')

export default function Steps({ people }: { people: Person[] }) {
  const ready = people.filter(p => p.ready)
  const [sel, setSel] = useState(ready[0]?.id)
  const p = ready.find(x => x.id === sel) ?? ready[0]
  const snap = useStore()
  const [date, setDate] = useState(iso(today()))
  const [val, setVal] = useState('')

  const byDate = useMemo(() => {
    const m: Record<string, number> = {}
    if (!p) return m
    for (const [k, v] of Object.entries(snap.docs)) {
      const s = v as StepDoc
      if (k.startsWith('steps/') && s?.person === p.id && typeof s.steps === 'number') m[s.date] = s.steps
    }
    return m
  }, [snap.docs, p])

  if (!p) return <p className="rounded-3xl bg-card p-6 text-mute">Set a starting point for a profile first; step targets follow their plan pace.</p>

  const c = col(p.color), t0 = today()
  const days = Array.from({ length: 14 }, (_, i) => new Date(t0.getTime() - (13 - i) * DAY))
  const sel_d = parseISO(date) ?? t0, cur = byDate[date] ?? 0, target = stepTarget(p, sel_d)
  const todayKey = iso(t0), todaySteps = byDate[todayKey] ?? 0, todayTarget = stepTarget(p, t0)
  // Streak: days in a row hitting the target, counting back from today (or yesterday if today isn't done yet).
  let streak = 0
  for (let i = todaySteps >= todayTarget ? 0 : 1; i < 365; i++) {
    const d = new Date(t0.getTime() - i * DAY)
    if ((byDate[iso(d)] ?? 0) >= stepTarget(p, d)) streak++; else break
  }
  const week = days.slice(-7), weekAvg = Math.round(week.reduce((s, d) => s + (byDate[iso(d)] ?? 0), 0) / 7)
  const hit = week.filter(d => (byDate[iso(d)] ?? 0) >= stepTarget(p, d)).length
  const maxBar = Math.max(...days.map(d => Math.max(byDate[iso(d)] ?? 0, stepTarget(p, d)))) * 1.08
  const pct = Math.min(1, cur / target), R = 70, C = 2 * Math.PI * R

  async function save(steps: number) {
    const n = Math.max(0, Math.min(100000, Math.round(steps)))
    const id = `${p!.id}-${date}`
    try {
      await store.write('steps', id, n === 0 ? null : { person: p!.id, date, steps: n, at: new Date().toISOString() } satisfies StepDoc)
      setVal(''); toast(n ? `${fmtN(n)} steps saved for ${dStr(sel_d, false)}` : 'Steps cleared', 'ok')
    } catch (e) {
      toast((e as Error).message.startsWith('http 400') ? 'Your sync server needs an update to save steps: run "wrangler deploy" again (see README).' : 'Could not save. Check your connection.', 'warn')
    }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); const n = parseInt(val.replace(/[^0-9]/g, ''), 10); if (!Number.isFinite(n)) return toast('Enter your step count.', 'warn'); save(n) }

  return (
    <div className="grid gap-8 [&>*]:min-w-0">
      {ready.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {ready.map(x => (
            <button key={x.id} type="button" onClick={() => setSel(x.id)} aria-pressed={x.id === p.id} className="chip border border-line"
              style={x.id === p.id ? { background: col(x.color), color: 'var(--color-page)', borderColor: 'transparent' } : undefined}>{x.name}</button>
          ))}
        </div>
      )}

      <section className="grid items-center gap-6 rounded-3xl bg-card p-5 sm:grid-cols-[auto_1fr] sm:p-7" style={{ ['--c' as string]: c }}>
        <div className="relative mx-auto size-[180px]">
          <svg viewBox="0 0 180 180" className="size-full -rotate-90">
            <circle cx={90} cy={90} r={R} fill="none" stroke="var(--color-line)" strokeWidth={16} />
            <motion.circle cx={90} cy={90} r={R} fill="none" stroke={cur >= target ? 'var(--color-ok)' : c} strokeWidth={16} strokeLinecap="round"
              strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct) }} transition={{ duration: .8, ease: 'easeOut' }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div><div className="text-[34px] leading-none font-extrabold tabular-nums">{fmtN(cur)}</div>
              <div className="mt-1 text-[13px] text-mute">of {fmtN(target)}</div>
              {cur >= target && <div className="mt-1 inline-flex items-center gap-1 text-[13px] font-bold text-ok"><Trophy size={14} /> Target hit</div>}</div>
          </div>
        </div>
        <form onSubmit={submit} className="grid gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="lbl">Day<input className="field" type="date" max={todayKey} value={date} onChange={e => { setDate(e.target.value || todayKey); setVal('') }} /></label>
            <p className="pb-2.5 text-[15px] font-semibold">{date === todayKey ? 'Today' : dStr(sel_d)} · target {fmtN(target)}</p>
          </div>
          <label className="lbl">Steps (from your phone's step counter)
            <input className="field text-lg tabular-nums" inputMode="numeric" placeholder={cur ? `${fmtN(cur)} saved · type a new total` : 'e.g. 8450'} value={val} onChange={e => setVal(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary">Save total</button>
            {[500, 1000, 2000].map(n => <button key={n} type="button" className="btn" onClick={() => save(cur + n)}><Plus size={15} />{fmtN(n)}</button>)}
            {cur > 0 && <button type="button" className="btn" onClick={() => save(cur - 500)} aria-label="Minus 500 steps"><Minus size={15} />500</button>}
          </div>
        </form>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        {[[Flame, 'Streak', `${streak} day${streak === 1 ? '' : 's'}`, 'in a row at target'], [Footprints, 'Last 7 days', `${fmtN(weekAvg)} a day`, 'average'], [Target, 'Target hit', `${hit} of 7 days`, `today's target ${fmtN(todayTarget)}`]].map(([I, l, v, s]) => {
          const Icon = I as typeof Flame
          return <div key={l as string} className="rounded-2xl bg-card p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-mute"><Icon size={16} />{l as string}</div><div className="mt-1 text-xl font-extrabold">{v as string}</div><div className="text-[13px] text-mute">{s as string}</div></div>
        })}
      </div>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">Last 14 days</h3>
        <div className="rounded-3xl bg-card p-4 sm:p-5">
          <div className="flex h-48 items-end gap-1 sm:gap-2">
            {days.map((d, i) => {
              const k = iso(d), s = byDate[k] ?? 0, tg = stepTarget(p, d), ok = s >= tg
              return (
                <button key={k} type="button" onClick={() => { setDate(k); setVal(''); scrollTo({ top: 0, behavior: 'smooth' }) }} title={`${dStr(d)}: ${fmtN(s)} steps (target ${fmtN(tg)})`}
                  className="group relative flex h-full flex-1 flex-col justify-end">
                  <span className="absolute inset-x-0 border-t-2 border-dashed border-mute/50" style={{ bottom: `${(tg / maxBar) * 100}%` }} />
                  <motion.span initial={{ height: 0 }} animate={{ height: `${(s / maxBar) * 100}%` }} transition={{ duration: .5, delay: i * .02 }}
                    className={`w-full rounded-t-md ${k === date ? 'ring-2 ring-ink ring-offset-2 ring-offset-[var(--color-card)]' : ''}`} style={{ background: ok ? 'var(--color-ok)' : c, opacity: s ? 1 : .15, minHeight: 4 }} />
                </button>
              )
            })}
          </div>
          <div className="mt-2 flex gap-1 text-center text-[11px] text-mute sm:gap-2">
            {days.map((d, i) => <span key={i} className="flex-1">{i % 2 === 1 || days.length < 10 ? d.toLocaleDateString('en-IN', { day: 'numeric' }) : ''}</span>)}
          </div>
          <p className="mt-3 text-[13px] text-mute">Green = target hit · dashed line = that day's target · tap a bar to edit that day</p>
        </div>
      </section>
      <p className="text-[13px] text-mute">Targets follow the plan pace and rise as the weeks go on: gentle 5,000 → 8,500, standard 7,500 → 11,000, stricter 10,000 → 12,500 steps a day. Walking 10–15 minutes after lunch and dinner adds roughly 2,000–3,000 steps.</p>
    </div>
  )
}

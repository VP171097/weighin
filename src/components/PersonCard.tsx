import { motion } from 'motion/react'
import { Check, Pencil, RotateCcw, Trophy, TrendingDown, TrendingUp } from 'lucide-react'
import { PLANS, col, curWk, dOf, dStr, fmt, horizon, stats, wday, type Person } from '../lib/model'
import { wipePerson } from '../lib/actions'
import { RouteLine } from './RouteLine'
import { ConfirmButton, Num } from './ui'

export function PersonCard({ p, onEdit }: { p: Person; onEdit: () => void }) {
  const s = stats(p), c = col(p.color)
  // Next weigh-in: this week's if it isn't logged yet (shown as due), otherwise next week's.
  const cw = curWk(p), logged = p.entries.some(e => e.wk === cw), next = cw === 0 || logged ? cw + 1 : cw, due = next === cw
  const ahead = s.diff < -0.05, behind = s.diff > 2
  return (
    <>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {[['Now', s.last.w, 'kg'], ['Lost', Math.max(0, s.lost), 'kg'], ['To go', s.rem, 'kg']].map(([l, v, u]) => (
          <div key={l as string} className="min-w-0">
            <div className="text-[13px] font-semibold text-mute">{l}</div>
            <div className="text-[clamp(24px,3.6vw,36px)] leading-tight font-extrabold tabular-nums whitespace-nowrap"><Num value={v as number} /> <span className="text-[.55em] text-mute">{u}</span></div>
          </div>
        ))}
      </div>
      <RouteLine p={p} />
      {p.entries.length < 2 ? (
        <p className="font-semibold text-mute">Starting point set. {due ? `Week ${next} weigh-in is due (${wday(dOf(p, next))} ${dStr(dOf(p, next))}).` : `Next weigh-in: ${wday(dOf(p, next))} ${dStr(dOf(p, next))}.`}</p>
      ) : (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
          <span>Week {s.last.wk}:</span>
          <span className={`inline-flex items-center gap-1 ${behind ? 'text-warn' : 'text-ok'}`}>
            {Math.abs(s.diff) < 0.05 ? <Check size={18} /> : ahead ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
            {Math.abs(s.diff) < 0.05 ? 'exactly on plan' : ahead ? `${fmt(-s.diff)} kg ahead of plan` : `${fmt(s.diff)} kg ${behind ? 'behind' : 'above'} plan`}
          </span>
          {s.eta === 'reached' ? <span className="inline-flex items-center gap-1" style={{ color: c }}><Trophy size={18} /> Goal reached!</span>
            : s.eta && <span className="text-mute">· at this pace, {fmt(p.goal)} kg by {dStr(s.eta)}</span>}
        </motion.p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-line pt-3 text-[13px] text-mute">
        <span className="mr-auto">Started {wday(p.startDate!)} {dStr(p.startDate!)} at {fmt(p.start!)} kg · goal {fmt(p.goal)} kg · plan reaches it {dStr(dOf(p, horizon(p)))} · {PLANS[p.plan].hint}</span>
        <button type="button" className="chip hover:bg-page" onClick={onEdit}><Pencil size={15} /> Edit</button>
        <ConfirmButton label={<><RotateCcw size={15} /> Reset</>} confirm="Tap again to erase all weigh-ins" onConfirm={() => wipePerson(p, false)} />
      </div>
    </>
  )
}

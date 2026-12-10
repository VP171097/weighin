import { useState } from 'react'
import { motion } from 'motion/react'
import { col, dOf, dStr, fmt, horizon, points, target, trend, type Person } from '../lib/model'
import { useWidth } from './ui'
import { Empty } from './Empty'
import { openQuickLog } from './QuickLog'

/** Planned (dashed) vs actual (solid) weight by week since each person's start, with a hover/tap readout. */
export function Chart({ people }: { people: Person[] }) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hide, setHide] = useState<Record<string, boolean>>({})
  const [showTrend, setShowTrend] = useState(true)
  const [hover, setHover] = useState<number | null>(null)
  const ppl = people.filter(p => p.ready)
  const shown = ppl.filter(p => !hide[p.id])
  const H = W < 520 ? 300 : 360, n = W < 520

  if (!ppl.length) return <Empty art="chart" title="No plan yet" text="Set a starting point and goal to see the plan line here." />
  if (ppl.length === 1 && ppl[0].entries.length < 2) return (
    <Empty art="chart" color={col(ppl[0].color)} title="Your line starts next week" text={`The dashed plan is ready. After ${ppl[0].first}'s first weekly weigh-in, the real line starts drawing here.`}
      action={<button type="button" className="btn btn-primary" style={{ ['--c' as string]: col(ppl[0].color) }} onClick={() => openQuickLog('weight')}>Log a weigh-in</button>} />
  )

  const base = shown.length ? shown : ppl
  const all = base.flatMap(p => [...p.entries.map(e => e.w), p.goal])
  const XM = Math.ceil(Math.max(8, ...base.map(p => Math.max(horizon(p), p.entries.at(-1)!.wk))) / 4) * 4
  const y1 = Math.ceil((Math.max(...all) + 1) / 4) * 4, y0 = Math.floor((Math.min(...all) - 2) / 4) * 4
  const L = n ? 34 : 44, R = n ? 14 : 22, T = 14, B = 30
  const X = (w: number) => L + (w / XM) * (W - L - R), Y = (k: number) => T + ((y1 - k) / (y1 - y0)) * (H - T - B)
  const ys = y1 - y0 > 48 ? 16 : y1 - y0 > 24 ? 8 : 4, xs = XM > 40 ? (n ? 16 : 8) : n ? 8 : 4
  const path = (pts: [number, number][]) => pts.map(([w, k], i) => `${i ? 'L' : 'M'}${X(w)},${Y(k)}`).join('')

  function move(clientX: number, el: SVGSVGElement) {
    const r = el.getBoundingClientRect(), wk = Math.round(((clientX - r.left - L) / (W - L - R)) * XM)
    setHover(wk < 0 || wk > XM ? null : wk)
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {ppl.map(p => (
          <button key={p.id} type="button" onClick={() => setHide(h => ({ ...h, [p.id]: !h[p.id] }))} aria-pressed={!hide[p.id]}
            className={`chip border border-line ${hide[p.id] ? 'opacity-45' : ''}`}>
            <span className="h-[3px] w-5 rounded" style={{ background: col(p.color) }} />{p.name}
          </button>
        ))}
        <button type="button" onClick={() => setShowTrend(v => !v)} aria-pressed={showTrend} className={`chip border border-line ${showTrend ? '' : 'opacity-45'}`}>
          <span className="h-[5px] w-5 rounded-full bg-mute/50" />Trend
        </button>
        <span className="ml-auto self-center text-[13px] text-mute">solid = actual · dashed = plan · soft = trend</span>
      </div>
      <div ref={ref} className="relative rounded-3xl bg-card p-2" style={{ height: H + 16 }}>
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label="Planned versus actual weight by week" className="touch-pan-y"
            onPointerMove={e => move(e.clientX, e.currentTarget)} onPointerLeave={() => setHover(null)} onPointerDown={e => move(e.clientX, e.currentTarget)}>
            {Array.from({ length: Math.floor((y1 - y0) / ys) + 1 }, (_, i) => y0 + i * ys).map(k => (
              <g key={k}><line x1={L} x2={W - R} y1={Y(k)} y2={Y(k)} stroke="var(--color-line)" /><text x={L - 6} y={Y(k) + 4} textAnchor="end" fontSize={12} fill="var(--color-mute)">{k}</text></g>
            ))}
            {Array.from({ length: Math.floor(XM / xs) + 1 }, (_, i) => i * xs).map(w => (
              <text key={w} x={X(w)} y={H - 8} textAnchor="middle" fontSize={12} fill="var(--color-mute)">{n ? 'W' + w : 'Wk ' + w}</text>
            ))}
            {[...new Set(shown.map(p => p.goal))].map((g, i) => {
              const who = shown.filter(p => p.goal === g), c = who.length === 1 ? col(who[0].color) : 'var(--color-ok)'
              return <g key={g}><line x1={L} x2={W - R} y1={Y(g)} y2={Y(g)} stroke={c} strokeWidth={1.5} opacity={.45} />
                <text x={L + 8} y={Y(g) + (i % 2 ? 16 : -7)} fontSize={12} fontWeight={600} fill={c}>{who.map(p => p.name).join(', ')} goal {fmt(g)} kg</text></g>
            })}
            {shown.map(p => {
              const c = col(p.color)
              return (
                <g key={p.id}>
                  <path d={path(points(p))} fill="none" stroke={c} strokeWidth={2} strokeDasharray="6 5" opacity={.55} />
                  {showTrend && p.entries.length > 2 && <motion.path d={path(trend(p))} fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={.18}
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }} />}
                  <motion.path d={path(p.entries.map(e => [e.wk, e.w]))} fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: 'easeOut' }} />
                  {p.entries.map(e => <circle key={e.wk} cx={X(e.wk)} cy={Y(e.w)} r={hover === e.wk ? 6.5 : 4.5} fill={c} stroke="var(--color-card)" strokeWidth={2} />)}
                </g>
              )
            })}
            {hover != null && <line x1={X(hover)} x2={X(hover)} y1={T} y2={H - B} stroke="var(--color-mute)" strokeDasharray="3 3" />}
          </svg>
        )}
        {hover != null && W > 0 && (
          <div className="pointer-events-none absolute top-3 z-10 min-w-44 rounded-xl bg-ink px-3 py-2 text-[13px] text-page shadow-lg"
            style={X(hover) > W / 2 ? { right: W - X(hover) + 14 } : { left: X(hover) + 14 }}>
            <div className="mb-1 font-bold">Week {hover}</div>
            {shown.map(p => {
              const e = p.entries.find(x => x.wk === hover)
              return <div key={p.id} className="flex items-center gap-2 whitespace-nowrap">
                <span className="size-2 rounded-full" style={{ background: col(p.color) }} />
                {p.name}: {e ? `${fmt(e.w)} kg` : '–'} <span className="opacity-70">plan {fmt(target(p, hover))}</span>
                <span className="opacity-60">{dStr(dOf(p, hover), false)}</span>
              </div>
            })}
          </div>
        )}
      </div>
    </div>
  )
}

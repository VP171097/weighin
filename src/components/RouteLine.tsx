import { motion } from 'motion/react'
import { col, dOf, dStr, fmt, points, stats, type Person } from '../lib/model'
import { useWidth } from './ui'

/** The progress line, drawn like a metro route: start → checkpoints → goal, with a "you are here" marker. */
export function RouteLine({ p }: { p: Person }) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const s = stats(p), st = p.start as number, g = p.goal, c = col(p.color)
  const pad = 22, y = 56, narrow = W < 460
  const X = (kg: number) => pad + ((st - kg) / (st - g)) * (W - 2 * pad)
  const all = points(p), stops = all.filter((s, i) => i === 0 || i === all.length - 1 ? true : X(s[1]) - X(all[i - 1][1]) >= 18 && X(all[all.length - 1][1]) - X(s[1]) >= 18), cur = X(Math.max(g, Math.min(st, s.last.w)))
  return (
    <div ref={ref} className="relative h-[112px]">
      {W > 0 && (
        <svg width={W} height={112} role="img" aria-label={`${p.name}: ${Math.round(s.pct * 100)}% of the way to ${fmt(g)} kg`} className="absolute inset-0 overflow-visible">
          <line x1={pad} y1={y} x2={W - pad} y2={y} stroke="var(--color-line)" strokeWidth={10} strokeLinecap="round" />
          <motion.line x1={pad} y1={y} y2={y} initial={{ x2: pad }} animate={{ x2: cur }} transition={{ duration: .9, ease: 'easeOut' }} stroke={c} strokeWidth={10} strokeLinecap="round" />
          {stops.map(([wk, kg], i) => {
            const cx = X(kg), done = s.last.w <= kg + 1e-9, end = i === stops.length - 1
            return (
              <g key={i}>
                <circle cx={cx} cy={y} r={end ? 11 : 8} fill={done ? c : 'var(--color-page)'} stroke={c} strokeWidth={3} />
                {(!narrow || i % 2 === 0 || end) && <text x={cx} y={y + 30} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--color-ink)">{fmt(kg)}</text>}
                {!narrow && i > 0 && <text x={cx} y={y + 46} textAnchor="middle" fontSize={11} fill="var(--color-mute)">{dStr(dOf(p, Math.round(wk)), false)}</text>}
              </g>
            )
          })}
          <motion.g initial={{ x: pad }} animate={{ x: cur }} transition={{ duration: .9, ease: 'easeOut' }}>
            <g transform={`translate(0 ${y - 22})`}>
              <rect x={-26} y={-16} width={52} height={22} rx={11} fill="var(--color-ink)" />
              <text y={0} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--color-page)">{Math.round(s.pct * 100)}%</text>
              <path d="M-5 6 L5 6 L0 12Z" fill="var(--color-ink)" />
            </g>
          </motion.g>
        </svg>
      )}
    </div>
  )
}

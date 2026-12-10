import type { ReactNode } from 'react'
import { motion } from 'motion/react'

type Art = 'scale' | 'steps' | 'chart'

/** Small drawings for empty screens: a bathroom scale, footprints, a chart starting to rise. */
function Drawing({ art, color }: { art: Art; color: string }) {
  if (art === 'scale') return (
    <svg viewBox="0 0 120 100" className="h-24 w-28" aria-hidden>
      <rect x="18" y="30" width="84" height="56" rx="16" fill="var(--color-line)" />
      <rect x="26" y="38" width="68" height="40" rx="10" fill="var(--color-page)" />
      <path d="M44 62 A16 16 0 0 1 76 62" fill="none" stroke="var(--color-line)" strokeWidth="5" strokeLinecap="round" />
      <motion.line x1="60" y1="62" x2="60" y2="48" stroke={color} strokeWidth="4" strokeLinecap="round" style={{ originX: '60px', originY: '62px' }}
        animate={{ rotate: [-50, 30, -10, 10, 0] }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5 }} />
      <circle cx="60" cy="62" r="4" fill={color} />
    </svg>
  )
  if (art === 'steps') return (
    <svg viewBox="0 0 120 100" className="h-24 w-28" aria-hidden>
      {[[30, 70, -12], [52, 46, 10], [74, 62, -12], [96, 36, 10]].map(([x, y, r], i) => (
        <motion.g key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ delay: i * .35, duration: 2.4, repeat: Infinity, repeatDelay: .4 }} transform={`rotate(${r} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx="7" ry="11" fill={i % 2 ? color : 'var(--color-mute)'} opacity=".8" />
          <circle cx={x} cy={y - 15} r="3.5" fill={i % 2 ? color : 'var(--color-mute)'} opacity=".8" />
        </motion.g>
      ))}
    </svg>
  )
  return (
    <svg viewBox="0 0 120 100" className="h-24 w-28" aria-hidden>
      <path d="M14 84 H108 M14 84 V14" stroke="var(--color-line)" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 30 L100 74" stroke="var(--color-mute)" strokeWidth="3" strokeDasharray="6 6" opacity=".6" />
      <motion.path d="M22 30 L46 40 L64 46" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.2 }} />
      <circle cx="22" cy="30" r="5" fill={color} />
    </svg>
  )
}

export function Empty({ art, title, text, action, color = 'var(--p0)' }: { art: Art; title: string; text: string; action?: ReactNode; color?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid place-items-center gap-2 rounded-3xl bg-card px-6 py-8 text-center">
      <Drawing art={art} color={color} />
      <div className="text-lg font-extrabold">{title}</div>
      <p className="max-w-sm text-[15px] text-mute">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </motion.div>
  )
}

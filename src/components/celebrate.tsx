import { useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import confetti from 'canvas-confetti'
import { Award, Flame, Footprints, PartyPopper, Trophy } from 'lucide-react'

type Kind = 'checkpoint' | 'goal' | 'steps' | 'streak' | 'first'
let current: { id: number; kind: Kind; text: string } | null = null
const ls = new Set<() => void>()
const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Confetti + a badge card in the middle of the screen. Bigger burst for the goal. */
export function celebrate(kind: Kind, text: string) {
  current = { id: Date.now(), kind, text }; ls.forEach(f => f())
  if (!reduce()) {
    const colors = ['#0a5cff', '#00a05a', '#ffb400', '#e6261f', '#7a3cff']
    if (kind === 'goal') {
      const end = Date.now() + 1800
      const frame = () => { confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0 }, colors }); confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1 }, colors }); if (Date.now() < end) requestAnimationFrame(frame) }
      frame()
    } else confetti({ particleCount: kind === 'steps' ? 80 : 140, spread: 80, startVelocity: 42, origin: { y: .65 }, colors, scalar: 1.05 })
  }
  setTimeout(() => { if (current?.text === text) { current = null; ls.forEach(f => f()) } }, 3400)
}

const ICON = { checkpoint: Award, goal: Trophy, steps: Footprints, streak: Flame, first: PartyPopper }

export function Celebration() {
  const c = useSyncExternalStore(f => { ls.add(f); return () => ls.delete(f) }, () => current)
  return (
    <AnimatePresence>
      {c && (
        <motion.div key={c.id} className="pointer-events-none fixed inset-0 z-[60] grid place-items-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div initial={{ scale: .6, y: 30, rotate: -4 }} animate={{ scale: 1, y: 0, rotate: 0 }} exit={{ scale: .9, opacity: 0 }} transition={{ type: 'spring', bounce: .5, duration: .6 }}
            className="pointer-events-auto flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-page px-8 py-7 text-center shadow-2xl ring-1 ring-line" onClick={() => { current = null; ls.forEach(f => f()) }}>
            {(() => { const I = ICON[c.kind]; return (
              <motion.span className="grid size-16 place-items-center rounded-full bg-[#ffb400] text-white" animate={{ rotate: [0, -12, 12, -6, 0], scale: [1, 1.15, 1] }} transition={{ duration: .9, delay: .15 }}><I size={32} /></motion.span>
            ) })()}
            <div className="text-xl font-extrabold text-balance">{c.text}</div>
            <div className="text-[13px] text-mute">Tap to close</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

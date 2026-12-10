import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AnimatePresence, animate, motion } from 'motion/react'
import { CircleCheck, TriangleAlert, Info } from 'lucide-react'

/* ---------- toasts ---------- */
type Tone = 'ok' | 'warn' | 'info'
let toasts: { id: number; text: string; tone: Tone }[] = []
const tl = new Set<() => void>()
export function toast(text: string, tone: Tone = 'info') {
  const id = Date.now() + Math.random()
  toasts = [...toasts.slice(-2), { id, text, tone }]; tl.forEach(f => f())
  setTimeout(() => { toasts = toasts.filter(t => t.id !== id); tl.forEach(f => f()) }, 3800)
}
export function Toasts() {
  const list = useSyncExternalStore(f => { tl.add(f); return () => tl.delete(f) }, () => toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[55] flex flex-col items-center gap-2 p-4 pb-[max(100px,calc(env(safe-area-inset-bottom)+92px))]" aria-live="polite">
      <AnimatePresence>
        {list.map(t => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 24, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}
            className="pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-page shadow-xl">
            {t.tone === 'ok' ? <CircleCheck size={18} className="text-ok" /> : t.tone === 'warn' ? <TriangleAlert size={18} className="text-warn" /> : <Info size={18} />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ---------- a button that asks for a second tap ---------- */
export function ConfirmButton({ label, confirm, onConfirm, className = '' }: { label: ReactNode; confirm: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t) }, [armed])
  return (
    <button type="button" className={`chip ${armed ? 'bg-warn text-page' : 'text-warn hover:bg-card'} ${className}`}
      onClick={() => { if (armed) { setArmed(false); onConfirm() } else setArmed(true) }}>
      {armed ? confirm : label}
    </button>
  )
}

/* ---------- a number that counts to its new value ---------- */
const show = (v: number, digits: number) => digits === 0 ? Math.round(v).toLocaleString('en-IN') : (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace(/\.0$/, '')
export function Num({ value, digits = 1 }: { value: number; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null), prev = useRef(value)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const c = animate(prev.current, value, { duration: .6, ease: 'easeOut', onUpdate: v => { el.textContent = show(v, digits) } })
    prev.current = value
    return () => c.stop()
  }, [value, digits])
  return <span ref={ref}>{show(value, digits)}</span>
}

/* ---------- element width, for drawing SVG at real size ---------- */
// A callback ref, so it starts measuring whenever the element appears (e.g. after an empty state is replaced).
export function useWidth<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null), [w, setW] = useState(0)
  useLayoutEffect(() => {
    if (!el) return
    setW(Math.round(el.getBoundingClientRect().width))
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el); return () => ro.disconnect()
  }, [el])
  return [setEl, w] as const
}

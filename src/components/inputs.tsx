import { useRef } from 'react'

/** Six separate digit boxes that behave like one PIN field (paste, backspace and arrows work). */
export function PinInput({ value, onChange, label, autoFocus, id }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean; id?: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = value.padEnd(6, ' ').slice(0, 6).split('')
  const set = (i: number, d: string) => {
    const next = (value.padEnd(6, ' ').slice(0, i) + d + value.padEnd(6, ' ').slice(i + 1)).replace(/\s+$/, '')
    onChange(next.replace(/ /g, '').length === next.length ? next : next)
  }
  return (
    <fieldset className="grid gap-1">
      <legend className="lbl mb-1">{label}</legend>
      <div className="flex gap-2" onPaste={e => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(5, t.length)]?.focus() } }}>
        {digits.map((d, i) => (
          <input key={i} ref={el => { refs.current[i] = el }} id={i === 0 ? id : undefined} aria-label={`${label} digit ${i + 1}`}
            className="h-14 w-full min-w-0 rounded-xl border border-line bg-page text-center text-2xl font-extrabold outline-none transition focus:border-[var(--c,var(--p0))] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--c,var(--p0))_20%,transparent)]"
            type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={1} autoFocus={autoFocus && i === 0} value={d.trim()}
            onChange={e => { const c = e.target.value.replace(/\D/g, '').slice(-1); if (!c) return; set(i, c); refs.current[i + 1]?.focus() }}
            onKeyDown={e => {
              if (e.key === 'Backspace') { e.preventDefault(); if (d.trim()) set(i, ' '); else if (i > 0) { set(i - 1, ' '); refs.current[i - 1]?.focus() } }
              if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
              if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus()
            }} />
        ))}
      </div>
    </fieldset>
  )
}
export const pinOk = (v: string) => /^\d{6}$/.test(v)

/** Mobile number with a +91 prefix; accepts other country codes if typed with +. */
export function PhoneInput({ value, onChange, label = 'Mobile number', autoFocus }: { value: string; onChange: (v: string) => void; label?: string; autoFocus?: boolean }) {
  return (
    <label className="lbl">{label}
      <div className="flex">
        <span className="grid h-11 place-items-center rounded-l-xl border border-r-0 border-line bg-card px-3 text-base font-semibold text-mute">+91</span>
        <input className="field rounded-l-none" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" autoFocus={autoFocus}
          value={value} onChange={e => onChange(e.target.value.replace(/[^\d+ ]/g, '').slice(0, 16))} />
      </div>
    </label>
  )
}
export const phoneOk = (v: string) => { const d = v.replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 || (v.trim().startsWith('+') && d.length >= 11 && d.length <= 15) }

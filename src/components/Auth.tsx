import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Footprints, LineChart, Lock, Utensils } from 'lucide-react'
import { api, store } from '../lib/store'
import { errText } from '../lib/actions'
import { PhoneInput, PinInput, phoneOk, pinOk } from './inputs'
import { setLang, t, useLang } from '../lib/i18n'

/** The animated route on the landing page: a line from start to goal with stations lighting up. */
function Route() {
  const stops = [40, 120, 200, 280, 360, 440]
  return (
    <svg viewBox="0 0 480 180" className="w-full max-w-lg" aria-hidden>
      <path d="M40 120 C 120 120, 140 60, 220 60 S 340 120, 440 70" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="14" strokeLinecap="round" />
      <motion.path d="M40 120 C 120 120, 140 60, 220 60 S 340 120, 440 70" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.2 }} />
      {stops.map((x, i) => {
        const y = [120, 102, 63, 72, 104, 70][i]
        return <motion.circle key={x} cx={x} cy={y} r={i === stops.length - 1 ? 13 : 9} fill="#0a5cff" stroke="#fff" strokeWidth="4"
          initial={{ scale: .6 }} animate={{ scale: [0.6, 1.15, 1] }} transition={{ delay: i * .38, duration: .5, repeat: Infinity, repeatDelay: 3.6 - .5 }} />
      })}
      <text x="440" y="40" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800">Goal</text>
      <text x="40" y="158" textAnchor="middle" fill="rgba(255,255,255,.8)" fontSize="13" fontWeight="700">Start</text>
    </svg>
  )
}

export default function Auth() {
  const lang = useLang()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [first, setFirst] = useState(''), [last, setLast] = useState('')
  const [phone, setPhone] = useState(''), [pin, setPin] = useState(''), [pin2, setPin2] = useState(''), [code, setCode] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (mode === 'up' && !first.trim()) return setErr('Enter your first name.')
    if (!phoneOk(phone)) return setErr('Enter a 10-digit mobile number.')
    if (!pinOk(pin)) return setErr('Your PIN is 6 digits.')
    if (mode === 'up' && pin !== pin2) return setErr('The two PINs do not match.')
    if (mode === 'up' && !code.trim()) return setErr('Enter the family code.')
    setBusy(true)
    try {
      const r = mode === 'in'
        ? await api<{ token: string }>('POST', '/api/signin', { phone, pin }, false)
        : await api<{ token: string }>('POST', '/api/signup', { first: first.trim(), last: last.trim(), phone, pin, code: code.trim() }, false)
      await store.signedIn(r.token)
    } catch (e2) { setErr(errText(e2)); setPin(''); setPin2('') }
    setBusy(false)
  }
  const switchTo = (m: 'in' | 'up') => { setMode(m); setErr(''); setPin(''); setPin2('') }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative overflow-hidden bg-[#0a5cff] px-[max(6vw,20px)] pt-[max(36px,env(safe-area-inset-top))] pb-10 text-white lg:flex lg:flex-col lg:justify-between lg:py-14">
        <div className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-[#00a05a]/30 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-3"><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-11 rounded-2xl ring-2 ring-white/40" /><span className="text-2xl font-extrabold">Weighin</span>
            <button type="button" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} className="ml-auto rounded-full bg-white/15 px-3 py-1.5 text-[14px] font-bold transition hover:bg-white/25">{lang === 'hi' ? 'English' : 'हिन्दी'}</button></div>
          <h1 className="mt-8 max-w-xl text-[clamp(36px,6vw,60px)] leading-[1.02] font-extrabold tracking-tight text-balance">{t('One weekly weigh-in at a time.')}</h1>
          <p className="mt-4 max-w-lg text-lg text-white/85">{t('Track weight against a plan that fits your pace, log daily steps, and follow meal and workout plans made for Indian kitchens.')}</p>
        </div>
        <div className="relative mt-8"><Route /></div>
        <ul className="relative mt-6 grid max-w-xl gap-3 text-[15px] text-white/90 sm:grid-cols-2">
          {[[LineChart, 'Weekly targets & goal date'], [Footprints, 'Daily steps with streaks'], [Utensils, 'Veg / non-veg meal plans'], [Lock, 'Private: your profiles, your PIN']].map(([I, tx]) => {
            const Icon = I as typeof Lock
            return <li key={tx as string} className="flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-lg bg-white/15"><Icon size={17} /></span>{t(tx as string)}</li>
          })}
        </ul>
      </section>

      <section className="grid place-items-center px-[max(6vw,20px)] py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-card p-1">
            {([['in', 'Sign in'], ['up', 'Sign up']] as const).map(([m, l]) => (
              <button key={m} type="button" onClick={() => switchTo(m)} className="relative min-h-11 rounded-xl font-bold">
                {mode === m && <motion.span layoutId="authtab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
                <span className={`relative ${mode === m ? '' : 'text-mute'}`}>{t(l)}</span>
              </button>
            ))}
          </div>
          <h2 className="text-3xl font-extrabold">{t(mode === 'in' ? 'Welcome back' : 'Create your account')}</h2>
          <p className="mt-1 mb-6 text-mute">{t(mode === 'in' ? 'Sign in with your mobile number and 6-digit PIN.' : 'Your mobile number and a 6-digit PIN will be your login.')}</p>

          <form onSubmit={submit} className="grid gap-4" style={{ ['--c' as string]: '#0a5cff' }}>
            <AnimatePresence initial={false}>
              {mode === 'up' && (
                <motion.div key="names" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-2 gap-3 overflow-hidden">
                  <label className="lbl">{t('First name')}<input className="field" autoComplete="given-name" value={first} onChange={e => setFirst(e.target.value)} maxLength={30} /></label>
                  <label className="lbl">{t('Last name')}<input className="field" autoComplete="family-name" value={last} onChange={e => setLast(e.target.value)} maxLength={30} /></label>
                </motion.div>
              )}
            </AnimatePresence>
            <PhoneInput value={phone} onChange={setPhone} autoFocus label={t('Mobile number')} />
            <PinInput label={t(mode === 'in' ? 'PIN' : 'Create a 6-digit PIN')} value={pin} onChange={setPin} />
            {mode === 'up' && (
              <>
                <PinInput label={t('Confirm PIN')} value={pin2} onChange={setPin2} />
                <label className="lbl">{t('Family code')}<input className="field" autoCapitalize="none" autoCorrect="off" value={code} onChange={e => setCode(e.target.value)} placeholder="Ask whoever set up Weighin" /></label>
              </>
            )}
            {err && <p role="alert" className="rounded-xl bg-warn/15 px-3 py-2 text-[14px] font-semibold text-warn">{err}</p>}
            <button className="btn btn-primary mt-1 h-12 text-base" disabled={busy}>{t(busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account')} {!busy && <ArrowRight size={18} />}</button>
          </form>
          <p className="mt-5 text-center text-[14px] text-mute">
            {mode === 'in' ? <>{t('New here?')} <button type="button" className="font-bold text-[var(--p0)]" onClick={() => switchTo('up')}>{t('Create an account')}</button></> : <>{t('Already have an account?')} <button type="button" className="font-bold text-[var(--p0)]" onClick={() => switchTo('in')}>{t('Sign in')}</button></>}
          </p>
          <p className="mt-6 text-center text-[12px] text-mute">Forgot your PIN? Ask whoever set up Weighin to reset it. 5 wrong PINs lock the account for 15 minutes.</p>
        </div>
      </section>
    </div>
  )
}

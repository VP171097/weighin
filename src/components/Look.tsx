import { useState } from 'react'
import { motion } from 'motion/react'
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react'
import { COLORS, col, type Person, type ProfileDoc } from '../lib/model'
import { store } from '../lib/store'
import { errText } from '../lib/actions'
import { getTheme, setTheme, type Theme } from '../lib/theme'
import { Avatar } from './ProfileMenu'
import { toast } from './ui'
import { t, useLang, setLang, type Lang } from '../lib/i18n'

const EMOJIS = ['', '😀', '😎', '🦁', '🐯', '🐼', '🦊', '🐻', '🐨', '🌸', '🌻', '🌈', '⭐', '🔥', '💪', '🏃', '🚴', '🧘', '🥗', '🍎', '🎯', '🏆', '🚀', '❤️']

/** Profile colour and emoji avatar (saved with the profile, so every device shows it). */
export function LookCard({ p }: { p: Person }) {
  const save = async (patch: Partial<ProfileDoc>) => {
    const prev = (store.get().docs['profiles/' + p.id] || {}) as ProfileDoc
    try { await store.write('profiles', p.id, { ...prev, name: prev.name ?? p.name, plan: prev.plan ?? p.plan, order: prev.order ?? p.order, color: prev.color ?? p.color, ...patch }) } catch (e) { toast(errText(e), 'warn') }
  }
  return (
    <section className="rounded-3xl bg-card p-5 sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold"><Palette size={20} />{t('Look')}</h3>
      <div className="flex flex-wrap items-center gap-5">
        <motion.div key={(p.emoji ?? '') + p.color} initial={{ scale: .7, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: .5 }}><Avatar p={p} size={72} /></motion.div>
        <div className="grid flex-1 gap-4">
          <div>
            <div className="lbl mb-2">{t('Colour')}</div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: COLORS }, (_, i) => (
                <motion.button key={i} type="button" whileTap={{ scale: .85 }} aria-label={`Colour ${i + 1}`} aria-pressed={p.color === i} onClick={() => save({ color: i })}
                  className="grid size-10 place-items-center rounded-full text-white ring-offset-2 ring-offset-[var(--color-card)] transition" style={{ background: col(i), boxShadow: p.color === i ? `0 0 0 3px ${col(i)}` : undefined }}>
                  {p.color === i && <Check size={18} />}
                </motion.button>
              ))}
            </div>
          </div>
          <div>
            <div className="lbl mb-2">{t('Avatar')}</div>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map(e => (
                <motion.button key={e || 'none'} type="button" whileTap={{ scale: .85 }} whileHover={{ y: -2 }} aria-pressed={(p.emoji ?? '') === e} onClick={() => save({ emoji: e || undefined })}
                  className={`grid size-10 place-items-center rounded-xl text-xl transition ${(p.emoji ?? '') === e ? 'bg-page ring-2' : 'hover:bg-page'}`} style={(p.emoji ?? '') === e ? { ['--tw-ring-color' as string]: col(p.color) } : undefined}>
                  {e || <span className="text-[13px] font-extrabold text-mute">{p.name.slice(0, 1).toUpperCase()}</span>}
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Light / dark / follow the phone. Per device. */
export function Appearance() {
  const tr = t, lang = useLang()
  const [t_, setT] = useState<Theme>(getTheme)
  const opts: [Theme, string, typeof Sun][] = [['system', 'Follow phone', Monitor], ['light', 'Light', Sun], ['dark', 'Dark', Moon]]
  return (
    <section className="rounded-3xl bg-card p-5 sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold"><Sun size={20} />{t('Appearance')}</h3>
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-page p-1">
        {opts.map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => { setT(id); setTheme(id) }} className="relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[13px] font-bold">
            {t_ === id && <motion.span layoutId="themetab" className="absolute inset-0 rounded-xl bg-card shadow-sm" transition={{ type: 'spring', bounce: .25, duration: .4 }} />}
            <motion.span className="relative" animate={t_ === id ? { rotate: [0, -20, 20, 0] } : {}} transition={{ duration: .5 }}><Icon size={18} /></motion.span>
            <span className={`relative ${t_ === id ? '' : 'text-mute'}`}>{tr(label)}</span>
          </button>
        ))}
      </div>
      <div className="lbl mt-5 mb-2">{tr('Language')}</div>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-page p-1">
        {([['en', 'English'], ['hi', 'हिन्दी']] as [Lang, string][]).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setLang(id)} className="relative min-h-12 rounded-xl font-bold">
            {lang === id && <motion.span layoutId="langtab" className="absolute inset-0 rounded-xl bg-card shadow-sm" transition={{ type: 'spring', bounce: .25, duration: .4 }} />}
            <span className={`relative ${lang === id ? '' : 'text-mute'}`}>{label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

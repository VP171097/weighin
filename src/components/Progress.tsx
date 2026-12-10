import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Images, Lock, Share2, Trash2 } from 'lucide-react'
import { bmi, col, dOf, dStr, fmt, iso, today, type Person } from '../lib/model'
import { useStore } from '../lib/store'
import { badgesFor, weekSummary } from '../lib/achievements'
import { addPhoto, deletePhoto, listPhotos, type Photo } from '../lib/photos'
import { ConfirmButton, Num, toast } from './ui'
import { t } from '../lib/i18n'

/** Draws the weekly summary as a 1080×1350 image to share on WhatsApp or save. */
async function shareCard(p: Person, s: ReturnType<typeof weekSummary>, color: string) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!, css = getComputedStyle(document.documentElement)
  const base = css.getPropertyValue(`--p${p.color}`).match(/#[0-9a-f]{6}/i)?.[0] ?? '#0a5cff'
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, base); grad.addColorStop(1, '#0b1020'); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(W - 80, 120, 260, 0, 7); g.fill()
  await document.fonts.ready
  const F = (w: number, s2: number) => `${w} ${s2}px "Figtree Variable", system-ui, sans-serif`
  g.fillStyle = '#fff'; g.font = F(800, 46); g.fillText('Weighin', 80, 120)
  g.font = F(600, 36); g.globalAlpha = .8; g.fillText(`${dStr(s.from, false)} – ${dStr(s.to, false)}`, 80, 180); g.globalAlpha = 1
  g.font = F(800, 92); g.fillText(`${p.first}'s week`, 80, 320)
  const rows: [string, string][] = [
    ['Weight', `${fmt(s.now)} kg  (${s.change <= 0 ? '−' : '+'}${fmt(Math.abs(s.change))})`], ['Lost so far', `${fmt(s.lost)} kg · ${Math.round(s.pct * 100)}% to goal`],
    ['Steps', `${s.steps.toLocaleString('en-IN')} · ${s.stepDays}/7 days at target`], ['Step streak', `${s.streak} day${s.streak === 1 ? '' : 's'}`],
    ...(s.sleep ? [['Sleep', `${fmt(s.sleep)} h a night`] as [string, string]] : []), ...(s.water ? [['Water', `${fmt(s.water)} glasses a day`] as [string, string]] : []),
  ]
  rows.forEach(([k, v], i) => {
    const y = 450 + i * 140
    g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(80, y - 70, W - 160, 112, 28); g.fill()
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = F(600, 32); g.fillText(k, 120, y - 14)
    g.fillStyle = '#fff'; g.font = F(800, 44); g.fillText(v, 120, y + 30)
  })
  g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(80, H - 150, W - 160, 22, 11); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(80, H - 150, Math.max(22, (W - 160) * s.pct), 22, 11); g.fill()
  g.font = F(600, 30); g.globalAlpha = .8; g.fillText('One weekly weigh-in at a time', 80, H - 70); g.globalAlpha = 1
  const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/png'))
  const file = new File([blob], `weighin-${p.first.toLowerCase()}-${iso(today())}.png`, { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${p.first}'s week on Weighin` }); return }
  } catch (e) { if ((e as Error).name === 'AbortError') return }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000)
  toast('Summary image saved', 'ok'); void color
}

export default function Progress({ p }: { p: Person }) {
  const snap = useStore(), c = col(p.color)
  const badges = useMemo(() => badgesFor(p, snap.docs), [p, snap.docs]), s = useMemo(() => weekSummary(p, snap.docs), [p, snap.docs])
  const earned = badges.filter(b => b.earned).length
  return (
    <div className="grid gap-8 [&>*]:min-w-0">
      <section>
        <div className="mb-3 flex items-end justify-between gap-3"><h3 className="text-lg font-extrabold">{t('This week')}</h3>
          <motion.button type="button" whileTap={{ scale: .95 }} className="btn" onClick={() => shareCard(p, s, c)}><Share2 size={16} /> {t('Share')}</motion.button></div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[28px] p-6 text-white" style={{ background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 50%, #0b1020))` }}>
          <div className="pointer-events-none absolute -top-20 -right-10 size-60 rounded-full bg-white/15 blur-2xl" />
          <p className="relative text-white/80">{dStr(s.from, false)} – {dStr(s.to, false)}</p>
          <div className="relative mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Weight', <><Num value={s.now} /> kg</>, `${s.change <= 0 ? '−' : '+'}${fmt(Math.abs(s.change))} since last`], ['Steps', <Num value={s.steps} digits={0} />, `${s.stepDays}/7 days at target`],
              ['Sleep', s.sleep ? `${fmt(s.sleep)} h` : '–', 'average a night'], ['Water', s.water ? `${fmt(s.water)}` : '–', 'glasses a day']].map(([k, v, sub], i) => (
              <motion.div key={k as string} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 * i }} className="rounded-2xl bg-white/15 p-3">
                <div className="text-[13px] text-white/75">{k}</div><div className="text-2xl font-extrabold tabular-nums">{v}</div><div className="text-[12px] text-white/75">{sub}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">{t('Badges')} <span className="text-mute">· {earned} of {badges.length}</span></h3>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {badges.map((b, i) => (
            <motion.div key={b.id} initial={{ opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * .03, type: 'spring', bounce: .4 }}
              whileHover={b.earned ? { y: -4, rotate: [-2, 2, 0] } : undefined} title={b.desc}
              className={`relative flex flex-col items-center rounded-2xl p-3 text-center ${b.earned ? 'bg-card shadow-sm ring-2 ring-[#ffb400]/60' : 'bg-card/60'}`}>
              <div className="relative grid size-14 place-items-center">
                <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="25" fill="none" stroke="var(--color-line)" strokeWidth="4" />
                  <motion.circle cx="28" cy="28" r="25" fill="none" stroke={b.earned ? '#ffb400' : c} strokeWidth="4" strokeLinecap="round" strokeDasharray={157} initial={{ strokeDashoffset: 157 }} animate={{ strokeDashoffset: 157 * (1 - (b.progress ?? 0)) }} transition={{ duration: .8, delay: i * .03 }} /></svg>
                <span className={`text-2xl ${b.earned ? '' : 'opacity-35 grayscale'}`}>{b.emoji}</span>
                {!b.earned && <Lock size={12} className="absolute -right-0.5 -bottom-0.5 text-mute" />}
              </div>
              <div className={`mt-2 text-[13px] leading-tight font-bold ${b.earned ? '' : 'text-mute'}`}>{b.title}</div>
              <div className="mt-0.5 text-[11px] leading-tight text-mute">{b.desc}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <BeforeNow p={p} />
      <Photos p={p} />
    </div>
  )
}

function BeforeNow({ p }: { p: Person }) {
  const first = p.entries[0], last = p.entries.at(-1)!, waist0 = p.entries.find(e => e.waist)?.waist, waistN = [...p.entries].reverse().find(e => e.waist)?.waist
  const b0 = p.height ? first.w / (p.height / 100) ** 2 : null, bN = bmi(p)
  const months = p.entries.filter((e, i) => e.wk % 4 === 0 || i === p.entries.length - 1)
  return (
    <section>
      <h3 className="mb-3 text-lg font-extrabold">{t('Before and now')}</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Weight', `${fmt(first.w)} kg`, `${fmt(last.w)} kg`, first.w - last.w, 'kg'], ['Waist', waist0 ? `${fmt(waist0)}"` : '–', waistN ? `${fmt(waistN)}"` : '–', waist0 && waistN ? waist0 - waistN : null, 'in'],
          ['BMI', b0 ? fmt(b0) : '–', bN ? fmt(bN) : '–', b0 && bN ? b0 - bN : null, '']].map(([k, a, n, d, u]) => (
          <div key={k as string} className="rounded-2xl bg-card p-4">
            <div className="text-[13px] font-semibold text-mute">{k}</div>
            <div className="mt-1 flex items-baseline gap-2"><span className="text-mute line-through decoration-1">{a}</span><span className="text-2xl font-extrabold">{n}</span></div>
            {d != null && <div className={`text-[13px] font-bold ${(d as number) > 0 ? 'text-ok' : 'text-mute'}`}>{(d as number) > 0 ? '−' : '+'}{fmt(Math.abs(d as number))} {u}</div>}
            {k === 'Waist' && !waistN && <div className="text-[12px] text-mute">Add waist when you log a weigh-in</div>}
            {k === 'BMI' && !bN && <div className="text-[12px] text-mute">Add height in Settings</div>}
          </div>
        ))}
      </div>
      {months.length > 1 && (
        <div className="mt-3 overflow-hidden rounded-2xl bg-card">
          {months.map((e, i) => (
            <div key={e.wk} className="flex items-center gap-3 border-b border-line px-4 py-3 text-[15px] last:border-0">
              <span className="w-24 font-bold">{e.wk === 0 ? 'Start' : `Week ${e.wk}`}</span><span className="text-mute">{dStr(dOf(p, e.wk), false)}</span>
              <span className="ml-auto font-bold tabular-nums">{fmt(e.w)} kg</span>
              <span className={`w-16 text-right text-[13px] font-bold tabular-nums ${i && e.w < months[i - 1].w ? 'text-ok' : 'text-mute'}`}>{i ? `${e.w <= months[i - 1].w ? '−' : '+'}${fmt(Math.abs(e.w - months[i - 1].w))}` : ''}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Photos({ p }: { p: Person }) {
  const [list, setList] = useState<Photo[]>([]), [urls, setUrls] = useState<Record<string, string>>({}), [split, setSplit] = useState(50)
  const input = useRef<HTMLInputElement>(null)
  const load = () => listPhotos(p.id).then(setList).catch(() => setList([]))
  useEffect(() => { load() }, [p.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const u: Record<string, string> = {}; list.forEach(x => { u[x.id] = URL.createObjectURL(x.blob) }); setUrls(u); return () => Object.values(u).forEach(URL.revokeObjectURL) }, [list])
  const a = list[0], b = list.at(-1)
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div><h3 className="text-lg font-extrabold">{t('Progress photos')}</h3><p className="text-[13px] text-mute">Saved on this device only. They are never uploaded.</p></div>
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { await addPhoto(p.id, iso(today()), f); toast('Photo saved on this device', 'ok'); load() } catch { toast('Could not save the photo', 'warn') } }} />
        <motion.button type="button" whileTap={{ scale: .95 }} className="btn btn-primary" style={{ ['--c' as string]: col(p.color) }} onClick={() => input.current?.click()}><Camera size={16} /> {t('Add photo')}</motion.button>
      </div>
      {list.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-3xl border-2 border-dashed border-line p-8 text-center text-mute"><Images size={36} /><p>Take a photo every 4 weeks, same spot and light. You'll love the comparison later.</p></div>
      ) : (
        <>
          {a && b && a.id !== b.id && urls[a.id] && urls[b.id] && (
            <div className="mb-3">
              <div className="relative aspect-[3/4] max-h-[520px] w-full overflow-hidden rounded-3xl bg-card sm:aspect-[4/3]">
                <img src={urls[b.id]} alt={`Latest, ${b.date}`} className="absolute inset-0 size-full object-contain" />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}><img src={urls[a.id]} alt={`First, ${a.date}`} className="absolute inset-0 size-full object-contain" /></div>
                <div className="absolute inset-y-0 w-1 bg-white shadow" style={{ left: `${split}%` }} />
                <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[12px] font-bold text-white">{dStr(new Date(a.date), false)}</span>
                <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[12px] font-bold text-white">{dStr(new Date(b.date), false)}</span>
              </div>
              <input type="range" min={0} max={100} value={split} onChange={e => setSplit(+e.target.value)} className="mt-2 w-full" aria-label="Compare first and latest photo" />
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <AnimatePresence>
              {list.map(x => urls[x.id] && (
                <motion.figure key={x.id} layout initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }} className="group relative overflow-hidden rounded-2xl bg-card">
                  <img src={urls[x.id]} alt={x.date} className="aspect-square w-full object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 px-2 py-1 text-[11px] font-bold text-white">{dStr(new Date(x.date), false)}</figcaption>
                  <div className="absolute top-1 right-1 opacity-0 transition group-hover:opacity-100 max-sm:opacity-100"><ConfirmButton className="!min-h-7 !px-2 bg-page/90" label={<Trash2 size={13} />} confirm="Delete?" onConfirm={async () => { await deletePhoto(x.id); load() }} /></div>
                </motion.figure>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </section>
  )
}

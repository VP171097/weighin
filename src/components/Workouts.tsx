import { useState } from 'react'
import { motion } from 'motion/react'
import { Dumbbell, Footprints, HeartPulse, House, StretchHorizontal } from 'lucide-react'
import { PLANS, type Person, type PlanKey } from '../lib/model'
import { DAYS, EVERY_DAY, GYM_TIP, SAFETY, STRETCH, WORKOUTS, WORKOUTS_GYM, todayDay, type Place } from '../lib/plans-content'
import { PacePicker } from './PacePicker'

const PLACE_KEY = 'wlt-place-'

export default function Workouts({ person }: { person?: Person }) {
  const [pace, setPace] = useState<PlanKey>(person?.plan ?? 'standard')
  const [place, setPlaceRaw] = useState<Place>(() => { try { return localStorage.getItem(PLACE_KEY + (person?.id ?? '')) === 'gym' ? 'gym' : 'home' } catch { return 'home' } })
  const setPlace = (p: Place) => { setPlaceRaw(p); try { localStorage.setItem(PLACE_KEY + (person?.id ?? ''), p) } catch { /* private mode */ } }
  const w = (place === 'gym' ? WORKOUTS_GYM : WORKOUTS)[pace], today = todayDay()

  return (
    <div className="grid gap-8 [&>*]:min-w-0">
      <PacePicker person={person} pace={pace} setPace={setPace} />
      <div>
        <div className="lbl mb-1">Where you train</div>
        <div className="grid w-full grid-cols-2 overflow-hidden rounded-xl border border-line sm:inline-grid sm:w-auto" role="radiogroup" aria-label="Where you train">
          {([['home', 'No gym', 'Walking + home bodyweight', House], ['gym', 'Gym', 'Weights, machines + cardio', Dumbbell]] as const).map(([id, label, hint, Icon]) => (
            <button key={id} type="button" role="radio" aria-checked={place === id} onClick={() => setPlace(id)}
              className={`min-h-11 px-4 py-1.5 text-sm font-semibold transition sm:px-6 ${place === id ? 'bg-ink text-page' : 'hover:bg-card'}`}>
              <span className="inline-flex items-center gap-1.5"><Icon size={15} />{label}</span>
              <span className="block text-[12px] font-medium opacity-75">{hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[[HeartPulse, 'Style', w.who], [Footprints, 'Steps', w.steps], [Dumbbell, 'Strength', w.strengthPerWeek]].map(([I, t, v]) => {
          const Icon = I as typeof Footprints
          return <div key={t as string} className="rounded-2xl bg-card p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-mute"><Icon size={16} />{t as string}</div><div className="mt-1 text-lg font-extrabold">{v as string}</div></div>
        })}
      </div>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">This week · {PLANS[pace].label} · {place === 'gym' ? 'Gym' : 'No gym'}</h3>
        <ol className="grid gap-2 sm:grid-cols-7">
          {DAYS.map((d, i) => (
            <motion.li key={pace + place + d} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .03 }}
              className={`rounded-2xl p-3 ${d === today ? 'bg-ink text-page' : 'bg-card'}`}>
              <div className="text-[13px] font-bold">{d === today ? 'Today' : d}</div>
              <div className="mt-1 text-[15px] leading-snug">{w.week[d]}</div>
            </motion.li>
          ))}
        </ol>
        <p className="mt-3 text-[15px] font-semibold">{EVERY_DAY}</p>
      </section>

      <section className="rounded-3xl bg-card p-5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Footprints size={18} /> {place === 'gym' ? 'Progress, step by step' : 'Walking, step by step'}</h3>
        <ol className="grid gap-3 sm:grid-cols-3">
          {w.phases.map(([t, v], i) => (
            <li key={t} className="relative rounded-2xl bg-page p-4">
              <div className="mb-1 inline-flex size-7 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-page">{i + 1}</div>
              <div className="font-bold">{t}</div><div className="text-mute">{v}</div>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {w.circuits.map(c => (
          <section key={c.name} className="rounded-3xl bg-card p-5">
            <h3 className="flex items-center gap-2 text-lg font-extrabold"><Dumbbell size={18} /> {c.name}</h3>
            <p className="mb-3 text-[14px] text-mute">{c.note}</p>
            <ol className="grid gap-2">{c.moves.map((m, i) => <li key={m} className="flex items-center gap-3 rounded-xl bg-page px-3 py-2.5"><span className="w-5 text-right font-bold text-mute tabular-nums">{i + 1}</span>{m}</li>)}</ol>
          </section>
        ))}
        <section className="rounded-3xl bg-card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><StretchHorizontal size={18} /> Stretching, 10 min</h3>
          <ul className="flex flex-wrap gap-2">{STRETCH.map(s => <li key={s} className="rounded-full bg-page px-3 py-1.5 text-[15px]">{s}</li>)}</ul>
        </section>
      </div>
      <p className="text-[13px] text-mute">{place === 'gym' ? GYM_TIP + ' ' : ''}{SAFETY}</p>
    </div>
  )
}

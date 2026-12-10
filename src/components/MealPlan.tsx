import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Ban, Droplets, Flame, Leaf, Drumstick, Repeat } from 'lucide-react'
import { PLANS, type Person, type PlanKey } from '../lib/model'
import { DAYS, MEAL_PLANS, NEVER, SWAPS, VEG_DAYS, dayMeals, isNonVeg, todayDay, type Day } from '../lib/plans-content'
import { PacePicker } from './PacePicker'

export default function MealPlan({ person }: { person?: Person }) {
  const [pace, setPace] = useState<PlanKey>(person?.plan ?? 'standard')
  const [day, setDay] = useState<Day>(todayDay())
  const plan = MEAL_PLANS[pace], today = todayDay(), veg = VEG_DAYS.includes(day)

  return (
    <div className="grid gap-8 [&>*]:min-w-0">
      <PacePicker person={person} pace={pace} setPace={setPace} />

      <div className="grid gap-3 sm:grid-cols-3">
        {[[Flame, 'Calories', plan.deficit, plan.example], [Drumstick, 'Protein', plan.protein, 'paneer, dal, sprouts, chicken, eggs'], [Droplets, 'Water', plan.water, 'a glass before each meal']].map(([I, t, v, s]) => {
          const Icon = I as typeof Flame
          return <div key={t as string} className="rounded-2xl bg-card p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-mute"><Icon size={16} />{t as string}</div><div className="mt-1 text-lg font-extrabold">{v as string}</div><div className="text-[13px] text-mute">{s as string}</div></div>
        })}
      </div>

      <section>
        <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
          {DAYS.map(d => (
            <button key={d} role="tab" aria-selected={d === day} onClick={() => setDay(d)}
              className={`chip relative flex-none border border-line ${d === day ? 'bg-ink text-page' : ''}`}>
              {d}{VEG_DAYS.includes(d) && <Leaf size={13} className="text-ok" />}{d === today && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-ok" />}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.ol key={pace + day} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .2 }}
            className="overflow-hidden rounded-3xl bg-card">
            <li className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 text-sm font-semibold">
              {day === today ? 'Today' : day} · {PLANS[pace].label} pace
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] ${veg ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'}`}>
                {veg ? <><Leaf size={13} /> Fully vegetarian day</> : <><Drumstick size={13} /> Non-veg at dinner</>}
              </span>
            </li>
            {dayMeals(plan, day).map(m => (
              <li key={m.slot} className="grid grid-cols-[92px_1fr] gap-3 border-b border-line px-5 py-3.5 last:border-0 sm:grid-cols-[150px_1fr]">
                <div><div className="font-bold">{m.slot}</div><div className="text-[13px] text-mute">{m.time}</div></div>
                <div className="flex items-start gap-2 text-[17px]">{m.dish}{isNonVeg(m.dish) && <span className="mt-1 size-3 flex-none rounded-sm border-2 border-[#b3261e] p-[1.5px]"><span className="block size-full rounded-full bg-[#b3261e]" /></span>}</div>
              </li>
            ))}
          </motion.ol>
        </AnimatePresence>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-3xl bg-card p-5">
          <h3 className="mb-3 text-lg font-extrabold">Portions per meal · {PLANS[pace].label}</h3>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 text-[15px]">
            {plan.portions.map(([k, v]) => <div key={k} className="contents"><dt className="border-b border-line py-2 text-mute">{k}</dt><dd className="border-b border-line py-2 text-right font-semibold">{v}</dd></div>)}
          </dl>
        </section>
        <section className="rounded-3xl bg-card p-5">
          <h3 className="mb-3 text-lg font-extrabold">Rules for this pace</h3>
          <ul className="grid gap-2">{plan.rules.map(r => <li key={r} className="flex gap-2"><span className="mt-2 size-1.5 flex-none rounded-full bg-ink" />{r}</li>)}</ul>
          <h3 className="mt-5 mb-2 flex items-center gap-2 text-lg font-extrabold"><Ban size={18} className="text-warn" /> Never in this plan</h3>
          <ul className="grid gap-1.5 text-[15px] text-mute">{NEVER.map(r => <li key={r}>{r}</li>)}</ul>
        </section>
      </div>

      <section className="rounded-3xl bg-card p-5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Repeat size={18} /> Easy swaps (same slot, same day type)</h3>
        <dl className="grid gap-3 sm:grid-cols-2">{SWAPS.map(([k, v]) => <div key={k}><dt className="font-bold">{k}</dt><dd className="text-mute">{v}</dd></div>)}</dl>
      </section>
      <p className="text-[13px] text-mute">Calorie figures are estimates from age, height and weight; the examples are for the family members the plan was written for. A dietitian can fine-tune it for anyone with a health condition.</p>
    </div>
  )
}

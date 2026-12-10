import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftRight, Ban, Droplets, Flame, Leaf, Drumstick, Repeat } from 'lucide-react'
import { PLANS, calories, type Person, type PlanKey } from '../lib/model'
import { DAYS, DIETS, MEAL_PLANS, NEVER_FOR, SWAPS, dayMeals, effectiveMenu, isNonVeg, menuFor, portionsFor, todayDay, type Day, type Diet } from '../lib/plans-content'
import { PacePicker } from './PacePicker'
import { setPref } from '../lib/actions'

export default function MealPlan({ person }: { person?: Person }) {
  const [pace, setPace] = useState<PlanKey>(person?.plan ?? 'standard')
  const [day, setDay] = useState<Day>(todayDay())
  const [localDiet, setLocalDiet] = useState<Diet>('both')
  const diet = person?.diet ?? localDiet
  const setDiet = (d: Diet) => { if (person) setPref(person, { diet: d }); else setLocalDiet(d) }
  const [localSwap, setLocalSwap] = useState<string[]>([])
  const swaps = person?.daySwap ?? localSwap
  const toggleSwap = (d: Day) => { const next = swaps.includes(d) ? swaps.filter(x => x !== d) : [...swaps, d]; if (person) setPref(person, { daySwap: next }); else setLocalSwap(next) }
  const plan = MEAL_PLANS[pace], menu = effectiveMenu(pace, diet, swaps), today = todayDay(), cal = person ? calories(person, pace) : null
  const baseVeg = (d: Day) => !menuFor(pace, diet)[d].some(isNonVeg)
  const meals = dayMeals(plan, day, menu), vegDay = (d: Day) => !menu[d].some(isNonVeg), veg = vegDay(day)

  return (
    <div className="grid gap-8 [&>*]:min-w-0">
      <PacePicker person={person} pace={pace} setPace={setPace} />
      <div>
        <div className="lbl mb-1">Food preference</div>
        <div className="grid w-full grid-cols-3 overflow-hidden rounded-xl border border-line sm:inline-grid sm:w-auto" role="radiogroup" aria-label="Food preference">
          {DIETS.map(d => (
            <button key={d.id} type="button" role="radio" aria-checked={diet === d.id} onClick={() => setDiet(d.id)}
              className={`min-h-11 px-3 py-1.5 text-sm font-semibold transition sm:px-5 ${diet === d.id ? (d.id === 'veg' ? 'bg-ok text-page' : d.id === 'nonveg' ? 'bg-[#b3261e] text-white' : 'bg-ink text-page') : 'hover:bg-card'}`}>
              <span className="inline-flex items-center gap-1.5">{d.id === 'veg' ? <Leaf size={15} /> : d.id === 'nonveg' ? <Drumstick size={15} /> : null}{d.label}</span>
              <span className="block text-[12px] font-medium opacity-75">{d.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[[Flame, 'Calories', cal ? `${cal.target.toLocaleString('en-IN')} kcal a day` : plan.deficit, cal ? `${plan.deficit}; maintenance ≈ ${cal.maintenance.toLocaleString('en-IN')}` : plan.example], [Drumstick, 'Protein', cal ? `about ${cal.protein} g a day` : plan.protein, diet === 'veg' ? 'paneer, soya, tofu, dal, sprouts' : 'paneer, dal, sprouts, chicken, eggs'], [Droplets, 'Water', cal ? `about ${cal.water} L a day` : plan.water, 'a glass before each meal']].map(([I, t, v, s]) => {
          const Icon = I as typeof Flame
          return <div key={t as string} className="rounded-2xl bg-card p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-mute"><Icon size={16} />{t as string}</div><div className="mt-1 text-lg font-extrabold">{v as string}</div><div className="text-[13px] text-mute">{s as string}</div></div>
        })}
      </div>

      <section>
        <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
          {DAYS.map(d => (
            <button key={d} role="tab" aria-selected={d === day} onClick={() => setDay(d)}
              className={`chip relative flex-none border border-line ${d === day ? 'bg-ink text-page' : ''}`}>
              {d}{vegDay(d) && diet !== 'veg' && <Leaf size={13} className="text-ok" />}{diet === 'both' && swaps.includes(d) && <ArrowLeftRight size={12} className="text-mute" aria-label="swapped" />}{d === today && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-ok" />}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.ol key={pace + diet + day + swaps.includes(day)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .2 }}
            className="overflow-hidden rounded-3xl bg-card">
            <li className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 text-sm font-semibold">
              {day === today ? 'Today' : day} · {PLANS[pace].label} pace
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] ${veg ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'}`}>
                {veg ? <><Leaf size={13} /> Vegetarian day</> : <><Drumstick size={13} /> {diet === 'both' && !swaps.includes(day) ? 'Non-veg at dinner' : 'Includes non-veg'}</>}
              </span>
              {diet === 'both' && (
                <button type="button" onClick={() => toggleSwap(day)}
                  className={`ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold transition active:scale-95 ${veg ? 'border-[#b3261e]/40 text-[#b3261e] hover:bg-[#b3261e]/10' : 'border-ok/40 text-ok hover:bg-ok/10'}`}>
                  <ArrowLeftRight size={14} />
                  {swaps.includes(day) ? `Back to ${baseVeg(day) ? 'veg' : 'non-veg'}` : veg ? 'Make non-veg' : 'Make veg'}
                </button>
              )}
            </li>
            {meals.map(m => (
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
          <h3 className="mb-3 text-lg font-extrabold">Portions per meal · {PLANS[pace].label} · {DIETS.find(d => d.id === diet)!.label}</h3>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 text-[15px]">
            {portionsFor(plan, diet).map(([k, v]) => <div key={k} className="contents"><dt className="border-b border-line py-2 text-mute">{k}</dt><dd className="border-b border-line py-2 text-right font-semibold">{v}</dd></div>)}
          </dl>
        </section>
        <section className="rounded-3xl bg-card p-5">
          <h3 className="mb-3 text-lg font-extrabold">Rules for this pace</h3>
          <ul className="grid gap-2">{plan.rules.map(r => <li key={r} className="flex gap-2"><span className="mt-2 size-1.5 flex-none rounded-full bg-ink" />{r}</li>)}</ul>
          <h3 className="mt-5 mb-2 flex items-center gap-2 text-lg font-extrabold"><Ban size={18} className="text-warn" /> Never in this plan</h3>
          <ul className="grid gap-1.5 text-[15px] text-mute">{(diet === 'both' && swaps.length ? [...NEVER_FOR.both.slice(0, 3), `Your swaps this week: ${DAYS.filter(d => swaps.includes(d)).map(d => `${d} → ${baseVeg(d) ? 'non-veg' : 'veg'}`).join(', ')}`] : NEVER_FOR[diet]).map(r => <li key={r}>{r}</li>)}</ul>
        </section>
      </div>

      <section className="rounded-3xl bg-card p-5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Repeat size={18} /> Easy swaps (same slot, same day type)</h3>
        <dl className="grid gap-3 sm:grid-cols-2">{SWAPS.filter(([k]) => diet !== 'veg' || !/^Non-veg/.test(k)).map(([k, v]) => <div key={k}><dt className="font-bold">{k}</dt><dd className="text-mute">{v}</dd></div>)}</dl>
      </section>
      <p className="text-[13px] text-mute">Calorie targets are estimates (Mifflin-St Jeor, light activity) from the sex, height, birth year and latest weight in Settings. A dietitian can fine-tune them for anyone with a health condition.</p>
    </div>
  )
}

import { motion } from 'motion/react'
import { ArrowRight, CalendarCheck, CalendarClock, Dumbbell, Flame, Footprints, Plus, Utensils } from 'lucide-react'
import { PLANS, calories, col, curWk, dOf, dStr, fmt, horizon, iso, stats, stepTarget, today, wday, type Person } from '../lib/model'
import { WORKOUTS, WORKOUTS_GYM, MEAL_PLANS, dayMeals, effectiveMenu, todayDay } from '../lib/plans-content'
import { useStore } from '../lib/store'
import { saveDaily } from '../lib/actions'
import { celebrate } from './celebrate'
import { openQuickLog } from './QuickLog'
import { Avatar } from './ProfileMenu'
import { RouteLine } from './RouteLine'
import { Num, toast } from './ui'
import { t } from '../lib/i18n'

type Tab = 'tracker' | 'steps' | 'meals' | 'workouts'
const greet = () => { const h = new Date().getHours(); return t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') }
const tile = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } }

/** Next meal slot from the clock: before 9 breakfast, before 11 mid-morning, before 2 lunch, before 5 snack, before 8:30 dinner. */
function nextMeal(p: Person) {
  const h = new Date().getHours() + new Date().getMinutes() / 60
  const meals = dayMeals(MEAL_PLANS[p.plan], todayDay(), effectiveMenu(p.plan, p.diet, p.daySwap))
  const slot = h < 9.5 ? 'Breakfast' : h < 11.5 ? 'Mid-morning' : h < 14.5 ? 'Lunch' : h < 17.5 ? 'Evening snack' : h < 20.5 ? 'Dinner' : 'Bedtime'
  return meals.find(m => m.slot === slot) ?? meals[1]
}

export function Hero({ p, go, people = [p], switchTo }: { p: Person; go: (t: Tab) => void; people?: Person[]; switchTo?: (id: string) => void }) {
  const snap = useStore()
  const s = stats(p), c = col(p.color), cal = calories(p)
  const cw = curWk(p), loggedThisWeek = p.entries.some(e => e.wk === cw && cw > 0), dueWk = loggedThisWeek ? cw + 1 : Math.max(1, cw)
  const dueDate = dOf(p, dueWk), dueToday = iso(dueDate) === iso(today()), overdue = dueDate < today() && !loggedThisWeek
  const tKey = iso(today()), steps = ((snap.docs[`steps/${p.id}-${tKey}`] as { steps?: number } | undefined)?.steps) ?? 0, stTarget = stepTarget(p, today())
  const meal = nextMeal(p), workout = (p.place === 'gym' ? WORKOUTS_GYM : WORKOUTS)[p.plan].week[todayDay()]
  const addSteps = async (n: number) => {
    if (await saveDaily(p, tKey, { steps: steps + n })) {
      toast(`${(steps + n).toLocaleString('en-IN')} steps today`, 'ok')
      if (steps < stTarget && steps + n >= stTarget) celebrate('steps', `Step target hit! ${(steps + n).toLocaleString('en-IN')} steps`)
    }
  }
  const R = 26, C = 2 * Math.PI * R, sp = Math.min(1, steps / stTarget)

  return (
    <div className="grid gap-5">
      {(overdue || dueToday) && (
        <motion.button type="button" onClick={() => openQuickLog('weight')} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-2xl bg-warn/15 px-4 py-3 text-left font-semibold text-warn">
          <motion.span animate={{ rotate: [0, -14, 14, -8, 0] }} transition={{ repeat: Infinity, repeatDelay: 2.5, duration: .7 }}><CalendarClock size={22} /></motion.span>
          <span className="flex-1">{dueToday ? t('Today is weigh-in day for {name}.', { name: p.first }) : t('Week {n} weigh-in is waiting.', { n: dueWk })} {t('Weigh before breakfast.')}</span>
          <span className="rounded-full bg-warn px-3 py-1 text-[13px] text-page">{t('Log now')}</span>
        </motion.button>
      )}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative touch-pan-y overflow-hidden rounded-[28px] p-5 text-white select-none sm:p-7"
        style={{ background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 55%, #0b1020))` }}
        drag={people.length > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={.35}
        onDragEnd={(_, i) => {
          if (!switchTo || people.length < 2 || (Math.abs(i.offset.x) < 80 && Math.abs(i.velocity.x) < 500)) return
          const at = people.findIndex(x => x.id === p.id), step = i.offset.x < 0 ? 1 : -1
          switchTo(people[(at + step + people.length) % people.length].id)
        }}>
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-white/80">{greet()},</p>
            <h2 className="text-[clamp(30px,5vw,44px)] leading-tight font-extrabold">{p.first}</h2>
          </div>
          <div className="flex flex-wrap gap-2 text-[13px] font-semibold">
            <span className="rounded-full bg-white/20 px-3 py-1">{t(`${PLANS[p.plan].label} pace`)}</span>
            {cal && <span className="rounded-full bg-white/20 px-3 py-1">{cal.target.toLocaleString('en-IN')} {t('kcal/day')}</span>}
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {[['Now', s.last.w], ['Lost', Math.max(0, s.lost)], ['To go', s.rem]].map(([l, v]) => (
            <div key={l as string}><div className="text-[13px] text-white/75">{t(l as string)}</div><div className="text-[clamp(26px,4.4vw,42px)] leading-tight font-extrabold tabular-nums whitespace-nowrap"><Num value={v as number} /><span className="ml-1 text-[.5em] text-white/75">kg</span></div></div>
          ))}
        </div>
        <div className="relative mt-3 rounded-2xl bg-page/95 px-2 text-ink"><RouteLine p={p} /></div>
        {people.length > 1 && (
          <div className="relative mt-3 flex items-center justify-center gap-1.5" aria-label="Swipe to switch profile">
            {people.map(x => <button key={x.id} type="button" aria-label={x.name} onClick={() => switchTo?.(x.id)} className={`h-2 rounded-full transition-all ${x.id === p.id ? 'w-6 bg-white' : 'w-2 bg-white/45'}`} />)}
            <span className="ml-2 text-[12px] text-white/70 max-sm:hidden">{t('swipe or tap to switch')}</span>
          </div>
        )}
        <p className="relative mt-3 text-[14px] text-white/85">
          {s.eta === 'reached' ? `${t('Goal reached!')} ${fmt(p.goal)} kg.` : s.eta ? `${t("At this pace you'll reach {kg} kg by {d}", { kg: fmt(p.goal), d: dStr(s.eta) })} · ${t('plan says {d}', { d: dStr(dOf(p, horizon(p))) })}` : t('plan says {d}', { d: dStr(dOf(p, horizon(p))) })}
          {p.entries.length > 1 && <> · {Math.abs(s.diff) < .05 ? t('on plan') : s.diff < 0 ? t('{kg} kg ahead', { kg: fmt(-s.diff) }) : t(s.diff > 2 ? '{kg} kg behind plan' : '{kg} kg above plan', { kg: fmt(s.diff) })}</>}
        </p>
      </motion.section>

      <section>
        <h3 className="mb-3 text-lg font-extrabold">{t('Today')} · {wday(today())} {dStr(today(), false)}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <motion.button {...tile} transition={{ delay: .05 }} type="button" onClick={() => openQuickLog('weight')}
            className={`group flex flex-col rounded-3xl p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${overdue || dueToday ? 'bg-warn/15' : 'bg-card'}`}>
            <span className="flex items-center gap-2 text-[13px] font-bold text-mute">{loggedThisWeek ? <CalendarCheck size={16} className="text-ok" /> : <CalendarClock size={16} />} {t('Weigh-in')}</span>
            <span className="mt-2 text-lg leading-snug font-extrabold">{loggedThisWeek ? t('Week {n} done ✓', { n: cw }) : overdue ? t('Week {n} is due', { n: dueWk }) : dueToday ? t('Due today') : t('Next: {d}', { d: `${wday(dueDate)} ${dStr(dueDate, false)}` })}</span>
            <span className="mt-auto pt-3 text-[13px] font-semibold" style={{ color: c }}>{loggedThisWeek ? t('{kg} kg logged', { kg: fmt(s.last.w) }) : t('Log weigh-in')} <ArrowRight size={13} className="inline transition group-hover:translate-x-0.5" /></span>
          </motion.button>

          <motion.div {...tile} transition={{ delay: .1 }} className="flex flex-col rounded-3xl bg-card p-4">
            <span className="flex items-center gap-2 text-[13px] font-bold text-mute"><Footprints size={16} /> {t('Steps')}</span>
            <div className="mt-2 flex items-center gap-3">
              <svg viewBox="0 0 64 64" className="size-14 -rotate-90 flex-none"><circle cx="32" cy="32" r={R} fill="none" stroke="var(--color-line)" strokeWidth="7" />
                <motion.circle cx="32" cy="32" r={R} fill="none" stroke={sp >= 1 ? 'var(--color-ok)' : c} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - sp) }} transition={{ duration: .7 }} /></svg>
              <div><div className="text-lg leading-tight font-extrabold tabular-nums">{steps.toLocaleString('en-IN')}</div><div className="text-[13px] text-mute">{t('of')} {stTarget.toLocaleString('en-IN')}</div></div>
            </div>
            <div className="mt-auto flex gap-1.5 pt-3">
              <button type="button" className="chip border border-line bg-page" onClick={() => addSteps(1000)}><Plus size={14} />1,000</button>
              <button type="button" className="chip" style={{ color: c }} onClick={() => go('steps')}>{t('Log')} <ArrowRight size={13} /></button>
            </div>
          </motion.div>

          <motion.button {...tile} transition={{ delay: .15 }} type="button" onClick={() => go('meals')} className="group flex flex-col rounded-3xl bg-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className="flex items-center gap-2 text-[13px] font-bold text-mute"><Utensils size={16} /> {meal.slot}{meal.time ? ` · ${meal.time}` : ''}</span>
            <span className="mt-2 line-clamp-3 text-[15px] leading-snug font-bold">{meal.dish}</span>
            <span className="mt-auto pt-3 text-[13px] font-semibold" style={{ color: c }}>{t("Today's meals")} <ArrowRight size={13} className="inline transition group-hover:translate-x-0.5" /></span>
          </motion.button>

          <motion.button {...tile} transition={{ delay: .2 }} type="button" onClick={() => go('workouts')} className="group flex flex-col rounded-3xl bg-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className="flex items-center gap-2 text-[13px] font-bold text-mute"><Dumbbell size={16} /> {t('Workout')} · {t(p.place === 'gym' ? 'Gym' : 'No gym')}</span>
            <span className="mt-2 text-[15px] leading-snug font-bold">{workout}</span>
            <span className="mt-auto pt-3 text-[13px] font-semibold" style={{ color: c }}>{t('See exercises')} <ArrowRight size={13} className="inline transition group-hover:translate-x-0.5" /></span>
          </motion.button>
        </div>
        {!cal && <p className="mt-3 flex items-center gap-2 text-[13px] text-mute"><Flame size={14} /> Add sex, height and birth year in Settings to get a personal calorie target.</p>}
      </section>
    </div>
  )
}

/** Everyone view: one compact card per profile; tap to open it. */
export function Overview({ people, open }: { people: Person[]; open: (id: string) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {people.map((p, i) => {
        const s = p.ready ? stats(p) : null, c = col(p.color)
        return (
          <motion.button key={p.id} type="button" onClick={() => open(p.id)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .05 }}
            className="group rounded-3xl bg-card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-center gap-3"><Avatar p={p} size={44} />
              <div className="min-w-0 flex-1"><div className="truncate text-lg font-extrabold">{p.name}</div><div className="text-[13px] text-mute">{p.ready ? `${PLANS[p.plan].label} pace · goal ${fmt(p.goal)} kg` : 'Not started yet'}</div></div>
              <ArrowRight size={18} className="text-mute transition group-hover:translate-x-1" /></div>
            {s && (
              <>
                <div className="mt-4 flex items-end justify-between"><span className="text-3xl font-extrabold tabular-nums">{fmt(s.last.w)}<span className="ml-1 text-sm text-mute">kg</span></span><span className="text-[14px] font-bold text-ok">−{fmt(Math.max(0, s.lost))} kg</span></div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full" style={{ background: c }} initial={{ width: 0 }} animate={{ width: `${s.pct * 100}%` }} transition={{ duration: .8, delay: i * .05 }} /></div>
                <div className="mt-1.5 text-[12px] text-mute">{Math.round(s.pct * 100)}% of the way · {fmt(s.rem)} kg to go</div>
              </>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

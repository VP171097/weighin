import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Dumbbell, LineChart, Utensils } from 'lucide-react'
import { PLANS, buildPeople, col } from './lib/model'
import { useStore } from './lib/store'
import { PersonCard } from './components/PersonCard'
import { PersonForm } from './components/PersonForm'
import { LogForm } from './components/LogForm'
import { Chart } from './components/Chart'
import { LogTable } from './components/LogTable'
import { SyncPanel } from './components/SyncPanel'
import { EVERYONE, ProfileMenu } from './components/ProfileMenu'
import { Toasts } from './components/ui'

// Meal plan and workouts load only when opened, so the tracker stays fast.
const MealPlan = lazy(() => import('./components/MealPlan'))
const Workouts = lazy(() => import('./components/Workouts'))

const TABS = [
  { id: 'tracker', label: 'Tracker', Icon: LineChart },
  { id: 'meals', label: 'Meal plan', Icon: Utensils },
  { id: 'workouts', label: 'Workouts', Icon: Dumbbell },
] as const
type Tab = (typeof TABS)[number]['id']
const tabFromHash = (): Tab => (TABS.find(t => '#' + t.id === location.hash)?.id ?? 'tracker')
const ACTIVE_KEY = 'wlt-active'
const card = { initial: { opacity: 0, y: 16, scale: .98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, scale: .96 } }

export default function App() {
  const snap = useStore()
  const people = useMemo(() => buildPeople(snap.docs), [snap.docs])
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [active, setActiveRaw] = useState<string>(() => { try { return localStorage.getItem(ACTIVE_KEY) || EVERYONE } catch { return EVERYONE } })
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  const [adding, setAdding] = useState(false)
  const [sync, setSync] = useState(false)
  const [pick, setPick] = useState<{ id: string; wk: number; n: number } | null>(null)
  const loading = snap.state === 'loading'

  const setActive = (id: string) => { setActiveRaw(id); try { localStorage.setItem(ACTIVE_KEY, id) } catch { /* private mode */ } }
  const person = people.find(p => p.id === active)
  const shown = person ? [person] : people // a removed profile falls back to everyone
  const count = people.reduce((n, p) => n + p.entries.length, 0)

  useEffect(() => { const f = () => setTab(tabFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (t: Tab) => { setTab(t); history.replaceState(null, '', t === 'tracker' ? location.pathname : '#' + t); scrollTo({ top: 0 }) }

  const syncText = loading ? 'Loading…' : snap.error === 'pin' ? 'Wrong PIN' : snap.error === 'network' ? 'Offline · last data' : `${snap.remote ? 'Synced' : 'This device only'} · ${count} weigh-ins`

  return (
    <div className="mx-auto max-w-6xl px-[max(5vw,16px)] pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[clamp(38px,7vw,60px)] leading-[1.02] font-extrabold tracking-tight">Weighin</h1>
          <p className="mt-1.5 text-mute">Road to our goal weight · weigh in once a week, same weekday, before breakfast</p>
        </div>
        <ProfileMenu people={people} active={person ? active : EVERYONE} setActive={setActive}
          onAdd={() => { setAdding(true); go('tracker') }} onSync={() => setSync(true)}
          sync={{ text: syncText, remote: snap.remote, error: !!snap.error }} />
      </header>

      <nav className="sticky top-0 z-30 -mx-[max(5vw,16px)] mb-6 bg-page/85 px-[max(5vw,16px)] py-2 backdrop-blur" aria-label="Sections">
        <div className="flex gap-1 rounded-2xl bg-card p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
              className="relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-bold transition">
              {tab === id && <motion.span layoutId="tab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
              <span className={`relative inline-flex items-center gap-2 ${tab === id ? '' : 'text-mute'}`}><Icon size={17} /><span className="max-[380px]:hidden">{label}</span></span>
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence>{sync && <motion.div {...card} className="mb-5"><SyncPanel onClose={() => setSync(false)} /></motion.div>}</AnimatePresence>

      {tab === 'tracker' && (
        <>
          <section className={`grid gap-5 ${shown.length > 1 || adding ? 'md:grid-cols-2' : ''}`}>
            <AnimatePresence mode="popLayout">
              {!loading && shown.map(p => (
                <motion.article key={p.id} layout {...card} className="rounded-3xl bg-card p-5 sm:p-6" style={{ borderTop: `6px solid ${col(p.color)}` }}>
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[28px] leading-none font-extrabold" style={{ color: col(p.color) }}>{p.name}</h2>
                    <span className="rounded-full bg-page px-3 py-1 text-[13px] font-semibold text-mute">{PLANS[p.plan].label} plan</span>
                  </header>
                  {!p.ready || editing[p.id]
                    ? <div style={{ ['--c' as string]: col(p.color) }}><PersonForm p={p} all={people} onDone={() => setEditing(e => ({ ...e, [p.id]: false }))} /></div>
                    : <PersonCard p={p} onEdit={() => setEditing(e => ({ ...e, [p.id]: true }))} />}
                </motion.article>
              ))}
              {!loading && adding && (
                <motion.article key="add" layout {...card} className="rounded-3xl bg-card p-5 sm:p-6">
                  <PersonForm all={people} onDone={id => { setAdding(false); if (id) setActive(id) }} />
                </motion.article>
              )}
              {!loading && !people.length && !adding && (
                <motion.p key="empty" {...card} className="rounded-3xl bg-card p-6 text-mute">No profiles yet. Open the menu at the top right and tap <b>Add profile</b>.</motion.p>
              )}
              {loading && [0, 1].map(i => <div key={i} className="h-72 animate-pulse rounded-3xl bg-card" />)}
            </AnimatePresence>
          </section>

          <section id="log" className="mt-12 scroll-mt-20">
            <h2 className="mb-4 text-2xl font-extrabold">Log a weigh-in</h2>
            {!loading && <LogForm key={person?.id ?? EVERYONE} people={shown} pick={pick} />}
          </section>
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-extrabold">Planned vs actual weight</h2>
            {!loading && <Chart people={shown} />}
          </section>
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-extrabold">Weekly log</h2>
            {!loading && <LogTable people={shown} onEdit={(id, wk) => { setPick({ id, wk, n: Date.now() }); document.getElementById('log')?.scrollIntoView({ behavior: 'smooth' }) }} />}
            <p className="mt-4 text-[13px] text-mute">Targets follow each person's plan pace, scaled to their own start and goal, with checkpoints every 4 weeks. A swing of 0.5–1 kg is normal water weight; judge the trend.</p>
          </section>
        </>
      )}

      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-card" />}>
        {tab === 'meals' && <MealPlan key={person?.id ?? EVERYONE} person={person} />}
        {tab === 'workouts' && <Workouts key={person?.id ?? EVERYONE} person={person} />}
      </Suspense>
      <Toasts />
    </div>
  )
}

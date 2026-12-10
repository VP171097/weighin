import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Dumbbell, Footprints, LineChart, Plus, UserRound, Utensils } from 'lucide-react'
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
const Steps = lazy(() => import('./components/Steps'))

const TABS = [
  { id: 'tracker', label: 'Tracker', Icon: LineChart },
  { id: 'steps', label: 'Steps', Icon: Footprints },
  { id: 'meals', label: 'Meals', Icon: Utensils },
  { id: 'workouts', label: 'Workouts', Icon: Dumbbell },
] as const
type Tab = (typeof TABS)[number]['id']
const tabFromHash = (): Tab => (TABS.find(t => '#' + t.id === location.hash)?.id ?? 'tracker')
const ACTIVE_KEY = 'wlt-active', NONE = 'none'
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
  // Everyone → all profiles; a profile → just them; nothing picked (or a removed profile) → no one, with a chooser.
  const view: string = person ? active : active === EVERYONE ? EVERYONE : NONE
  const shown = adding ? [] : person ? [person] : view === EVERYONE ? people : []
  const count = people.reduce((n, p) => n + p.entries.length, 0)

  useEffect(() => { const f = () => setTab(tabFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (t: Tab) => { if (t !== 'tracker') setAdding(false); setTab(t); history.replaceState(null, '', t === 'tracker' ? location.pathname : '#' + t); scrollTo({ top: 0 }) }

  const syncText = loading ? 'Loading…' : snap.error === 'pin' ? 'Wrong PIN' : snap.error === 'network' ? 'Offline · last data' : `${snap.remote ? 'Synced' : 'This device only'} · ${count} weigh-ins`

  return (
    <div className="mx-auto max-w-6xl px-[max(5vw,16px)] pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[clamp(38px,7vw,60px)] leading-[1.02] font-extrabold tracking-tight">Weighin</h1>
          <p className="mt-1.5 text-mute">Road to our goal weight · weigh in once a week, same weekday, before breakfast</p>
        </div>
        <ProfileMenu people={people} active={view} setActive={id => { setAdding(false); setActive(id) }}
          onAdd={() => { setAdding(true); go('tracker') }} onSync={() => setSync(true)}
          sync={{ text: syncText, remote: snap.remote, error: !!snap.error }} />
      </header>

      <nav className="sticky top-0 z-30 -mx-[max(5vw,16px)] mb-6 bg-page/85 px-[max(5vw,16px)] py-2 backdrop-blur" aria-label="Sections">
        <div className="flex gap-1 rounded-2xl bg-card p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
              className="relative flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl py-1 text-[15px] font-bold transition">
              {tab === id && <motion.span layoutId="tab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
              <span className={`relative inline-flex flex-col items-center gap-0.5 whitespace-nowrap sm:flex-row sm:gap-2 ${tab === id ? '' : 'text-mute'}`}><Icon size={17} /><span className="text-[12px] sm:text-[15px]">{label}</span></span>
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence>{sync && <motion.div {...card} className="mb-5"><SyncPanel onClose={() => setSync(false)} /></motion.div>}</AnimatePresence>

      {!loading && view === NONE && !adding && (
        <motion.section {...card} className="mx-auto max-w-xl rounded-3xl bg-card p-6 text-center sm:p-8">
          <UserRound size={40} className="mx-auto text-mute" />
          <h2 className="mt-3 text-2xl font-extrabold">Choose a profile</h2>
          <p className="mt-1 text-mute">Pick whose progress to open, or add a new profile.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {people.map(p => <button key={p.id} type="button" className="chip border border-line min-h-11 px-4" onClick={() => setActive(p.id)}>
              <span className="size-2.5 rounded-full" style={{ background: col(p.color) }} />{p.name}</button>)}
            {people.length > 1 && <button type="button" className="chip border border-line min-h-11 px-4" onClick={() => setActive(EVERYONE)}>Everyone</button>}
            <button type="button" className="btn btn-primary" onClick={() => { setAdding(true); go('tracker') }}><Plus size={16} /> Add profile</button>
          </div>
        </motion.section>
      )}

      {tab === 'tracker' && adding && !loading && (
        <motion.section {...card} className="mx-auto max-w-2xl">
          <article className="rounded-3xl bg-card p-5 sm:p-6">
            <h2 className="text-[28px] leading-none font-extrabold">New profile</h2>
            <PersonForm all={people} onDone={id => { setAdding(false); if (id) setActive(id) }} />
          </article>
        </motion.section>
      )}

      {tab === 'tracker' && !adding && (loading || shown.length > 0) && (
        <>
          <section className={`grid gap-5 ${shown.length > 1 ? 'md:grid-cols-2' : ''}`}>
            <AnimatePresence mode="popLayout">
              {!loading && shown.map(p => (
                <motion.article key={p.id} layout {...card} className="rounded-3xl bg-card p-5 sm:p-6" style={{ borderTop: `6px solid ${col(p.color)}` }}>
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[28px] leading-none font-extrabold" style={{ color: col(p.color) }}>{p.name}</h2>
                    <span className="rounded-full bg-page px-3 py-1 text-[13px] font-semibold text-mute">{PLANS[p.plan].label} plan</span>
                  </header>
                  {!p.ready || editing[p.id]
                    ? <div style={{ ['--c' as string]: col(p.color) }}><PersonForm p={p} all={people} onDone={() => setEditing(e => ({ ...e, [p.id]: false }))} onRemoved={() => { setEditing(e => ({ ...e, [p.id]: false })); setActive(NONE) }} /></div>
                    : <PersonCard p={p} onEdit={() => setEditing(e => ({ ...e, [p.id]: true }))} />}
                </motion.article>
              ))}
              {loading && [0, 1].map(i => <div key={i} className="h-72 animate-pulse rounded-3xl bg-card" />)}
            </AnimatePresence>
          </section>

          {!loading && shown.some(p => p.ready) && (
            <>
              <section id="log" className="mt-12 scroll-mt-20">
                <h2 className="mb-4 text-2xl font-extrabold">Log a weigh-in</h2>
                <LogForm key={view} people={shown} pick={pick} />
              </section>
              <section className="mt-12">
                <h2 className="mb-4 text-2xl font-extrabold">Planned vs actual weight</h2>
                <Chart people={shown} />
              </section>
              <section className="mt-12">
                <h2 className="mb-4 text-2xl font-extrabold">Weekly log</h2>
                <LogTable people={shown} onEdit={(id, wk) => { setPick({ id, wk, n: Date.now() }); document.getElementById('log')?.scrollIntoView({ behavior: 'smooth' }) }} />
                <p className="mt-4 text-[13px] text-mute">Targets follow each person's plan pace, scaled to their own start and goal, with checkpoints every 4 weeks. A swing of 0.5–1 kg is normal water weight; judge the trend.</p>
              </section>
            </>
          )}
        </>
      )}

      {!loading && view === EVERYONE && !adding && tab === 'tracker' && !people.length && (
        <p className="rounded-3xl bg-card p-6 text-mute">No profiles yet. Open the menu at the top right and tap <b>Add profile</b>.</p>
      )}

      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-card" />}>
        {tab === 'steps' && !adding && view !== NONE && <Steps key={view} people={shown} />}
        {tab === 'meals' && !adding && view !== NONE && <MealPlan key={view} person={person} />}
        {tab === 'workouts' && !adding && view !== NONE && <Workouts key={view} person={person} />}
      </Suspense>
      <Toasts />
    </div>
  )
}

import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Dumbbell, Footprints, LineChart, Plus, Settings as Gear, Trophy, UserRound, Utensils, WifiOff } from 'lucide-react'
import { buildPeople, col } from './lib/model'
import { store, useStore } from './lib/store'
import { PersonForm } from './components/PersonForm'
import { LogForm } from './components/LogForm'
import { Chart } from './components/Chart'
import { LogTable } from './components/LogTable'
import { Hero, Overview } from './components/Home'
import { EVERYONE, ProfileMenu } from './components/ProfileMenu'
import { Toasts } from './components/ui'
import Auth from './components/Auth'
import { QuickLog } from './components/QuickLog'
import { Celebration } from './components/celebrate'
import { t, useLang } from './lib/i18n'

// Pages other than Home load only when opened, so the app starts fast.
const Steps = lazy(() => import('./components/Steps'))
const MealPlan = lazy(() => import('./components/MealPlan'))
const Workouts = lazy(() => import('./components/Workouts'))
const Settings = lazy(() => import('./components/Settings'))
const Progress = lazy(() => import('./components/Progress'))
const AddProfile = lazy(() => import('./components/AddProfile'))

const TABS = [
  { id: 'tracker', label: 'Home', Icon: LineChart },
  { id: 'steps', label: 'Steps', Icon: Footprints },
  { id: 'meals', label: 'Meals', Icon: Utensils },
  { id: 'workouts', label: 'Workouts', Icon: Dumbbell },
  { id: 'progress', label: 'Progress', Icon: Trophy },
] as const
type Page = (typeof TABS)[number]['id'] | 'settings' | 'add'
const PAGES: Page[] = ['tracker', 'steps', 'meals', 'workouts', 'progress', 'settings', 'add']
const pageFromHash = (): Page => (PAGES.find(p => '#' + p === location.hash) ?? 'tracker')
const ACTIVE_KEY = 'wlt-active', NONE = 'none'
const fade = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: .2 } }

export default function App() {
  useLang()
  const snap = useStore()
  if (snap.auth === 'out') return <><Auth /><Toasts /></>
  if (snap.auth === 'checking' || (snap.state === 'loading' && !snap.profiles.length)) {
    return <div className="grid min-h-dvh place-items-center"><motion.img src={`${import.meta.env.BASE_URL}icon.svg`} alt="Loading Weighin" className="size-16 rounded-2xl" animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} /></div>
  }
  return <SignedIn />
}

function SignedIn() {
  const snap = useStore()
  const people = useMemo(() => buildPeople(snap.docs, snap.profiles), [snap.docs, snap.profiles])
  const [page, setPage] = useState<Page>(pageFromHash)
  const [active, setActiveRaw] = useState<string>(() => { try { return localStorage.getItem(ACTIVE_KEY) || '' } catch { return '' } })
  const [editing, setEditing] = useState(false)
  const [pick, setPick] = useState<{ id: string; wk: number; n: number } | null>(null)

  const setActive = (id: string) => { setActiveRaw(id); setEditing(false); try { localStorage.setItem(ACTIVE_KEY, id) } catch { /* private mode */ } }
  // Default to your own profile; a profile that's gone (or "none" after removing one) shows a chooser.
  const chosen = active || snap.self
  const person = people.find(p => p.id === chosen)
  const view = person ? chosen : chosen === EVERYONE && people.length > 1 ? EVERYONE : NONE
  const shown = person ? [person] : view === EVERYONE ? people : []

  useEffect(() => { const f = () => setPage(pageFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (p: Page) => { setPage(p); history.replaceState(null, '', p === 'tracker' ? location.pathname : '#' + p); scrollTo({ top: 0 }) }
  const isTab = TABS.some(t => t.id === page)

  return (
    <div className="mx-auto max-w-6xl px-[max(5vw,16px)] pt-[max(16px,env(safe-area-inset-top))] pb-28">
      <header className="mb-4 flex items-center justify-between gap-3">
        <button type="button" onClick={() => go('tracker')} className="flex items-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-10 rounded-xl" />
          <span className="text-[28px] leading-none font-extrabold tracking-tight max-[360px]:hidden">Weighin</span>
        </button>
        <div className="flex items-center gap-2">
          {snap.state === 'offline' && <span className="hidden items-center gap-1 rounded-full bg-warn/15 px-3 py-1.5 text-[13px] font-semibold text-warn sm:inline-flex"><WifiOff size={14} /> Offline</span>}
          <button type="button" onClick={() => go('settings')} aria-label="Settings" className={`grid size-12 place-items-center rounded-full border border-line bg-card transition hover:border-mute ${page === 'settings' ? 'ring-2 ring-ink' : ''}`}><Gear size={20} /></button>
          <ProfileMenu people={people} active={view} self={snap.self} setActive={id => { setActive(id); if (page === 'add') go('tracker') }}
            onAdd={() => go('add')} onSettings={() => go('settings')} onSignOut={() => store.signOut()} />
        </div>
      </header>

      {page !== 'add' && (
        <nav className="sticky top-0 z-30 -mx-[max(5vw,16px)] mb-6 bg-page/85 px-[max(5vw,16px)] py-2 backdrop-blur" aria-label="Sections">
          <div className="flex gap-1 rounded-2xl bg-card p-1">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => go(id)} aria-current={page === id ? 'page' : undefined} className="relative flex min-h-12 flex-1 items-center justify-center rounded-xl py-1 font-bold transition">
                {page === id && <motion.span layoutId="tab" className="absolute inset-0 rounded-xl bg-page shadow-sm" transition={{ type: 'spring', bounce: .2, duration: .4 }} />}
                <span className={`relative inline-flex flex-col items-center gap-0.5 whitespace-nowrap sm:flex-row sm:gap-2 ${page === id ? '' : 'text-mute'}`}><Icon size={17} /><span className="text-[12px] sm:text-[15px]">{t(label)}</span></span>
              </button>
            ))}
          </div>
        </nav>
      )}

      <AnimatePresence mode="wait">
        <motion.main key={page + view} {...fade}>
          {isTab && view === NONE && (
            <section className="mx-auto max-w-xl rounded-3xl bg-card p-6 text-center sm:p-8">
              <UserRound size={40} className="mx-auto text-mute" />
              <h2 className="mt-3 text-2xl font-extrabold">{t('Choose a profile')}</h2>
              <p className="mt-1 text-mute">{t('Pick whose progress to open, or add a profile.')}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {people.map(p => <button key={p.id} type="button" className="chip min-h-11 border border-line px-4" onClick={() => setActive(p.id)}><span className="size-2.5 rounded-full" style={{ background: col(p.color) }} />{p.name}</button>)}
                {people.length > 1 && <button type="button" className="chip min-h-11 border border-line px-4" onClick={() => setActive(EVERYONE)}>Everyone</button>}
                <button type="button" className="btn btn-primary" onClick={() => go('add')}><Plus size={16} /> Add profile</button>
              </div>
            </section>
          )}

          {page === 'tracker' && person && (!person.ready || editing ? (
            <section className="mx-auto max-w-2xl rounded-3xl bg-card p-5 sm:p-7" style={{ ['--c' as string]: col(person.color) }}>
              <h2 className="text-3xl font-extrabold">{person.ready ? `Edit ${person.first}'s plan` : person.id === snap.self ? `Welcome, ${person.first}!` : `Set up ${person.first}`}</h2>
              <p className="mt-1 mb-5 text-mute">{person.ready ? 'Change the start, goal or pace.' : 'Set the starting point and goal. Weekly targets are worked out from these.'}</p>
              <PersonForm p={person} all={people} onDone={() => setEditing(false)} submitLabel={person.ready ? 'Save' : 'Start tracking'} />
            </section>
          ) : (
            <>
              <Hero p={person} go={go} people={people.filter(x => x.ready)} switchTo={setActive} />
              <section id="log" className="mt-12 scroll-mt-20"><h2 className="mb-4 text-2xl font-extrabold">{t('Log a weigh-in')}</h2><LogForm key={person.id} people={shown} pick={pick} /></section>
              <section className="mt-12"><h2 className="mb-4 text-2xl font-extrabold">{t('Planned vs actual weight')}</h2><Chart people={shown} /></section>
              <section className="mt-12"><h2 className="mb-4 text-2xl font-extrabold">{t('Weekly log')}</h2>
                <LogTable people={shown} onEdit={(id, wk) => { setPick({ id, wk, n: Date.now() }); document.getElementById('log')?.scrollIntoView({ behavior: 'smooth' }) }} />
                <p className="mt-4 text-[13px] text-mute">Targets follow the plan pace, scaled to the start and goal, with checkpoints every 4 weeks. A swing of 0.5–1 kg is normal water weight; judge the trend.</p>
              </section>
            </>
          ))}

          {page === 'tracker' && view === EVERYONE && (
            <>
              <h2 className="mb-4 text-2xl font-extrabold">{t('Everyone')}</h2>
              <Overview people={people} open={setActive} />
              {people.some(p => p.ready) && <section className="mt-12"><h2 className="mb-4 text-2xl font-extrabold">{t('Planned vs actual weight')}</h2><Chart people={people} /></section>}
            </>
          )}

          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-card" />}>
            {page === 'steps' && view !== NONE && <Steps people={shown} />}
            {page === 'meals' && view !== NONE && <MealPlan key={view} person={person} />}
            {page === 'workouts' && view !== NONE && <Workouts key={view} person={person} />}
            {page === 'progress' && person?.ready && <Progress p={person} />}
            {page === 'progress' && view !== NONE && !person?.ready && <p className="rounded-3xl bg-card p-6 text-mute">{view === EVERYONE ? 'Pick one profile from the menu to see its badges, weekly summary and photos.' : 'Set a starting point first.'}</p>}
            {page === 'settings' && <Settings p={person} all={people} onRemoved={() => { setActive(NONE); go('tracker') }} onReset={() => go('tracker')} />}
            {page === 'add' && <AddProfile all={people} onDone={id => { if (id) setActive(id); go('tracker') }} />}
          </Suspense>
        </motion.main>
      </AnimatePresence>
      {person?.ready && page !== 'add' && page !== 'settings' && <QuickLog key={person.id} p={person} />}
      <Celebration />
      <Toasts />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Cloud, CloudOff, HardDrive, Plus } from 'lucide-react'
import { MAX_PEOPLE, PLANS, buildPeople, col } from './lib/model'
import { useStore } from './lib/store'
import { PersonCard } from './components/PersonCard'
import { PersonForm } from './components/PersonForm'
import { LogForm } from './components/LogForm'
import { Chart } from './components/Chart'
import { LogTable } from './components/LogTable'
import { SyncPanel } from './components/SyncPanel'
import { Toasts } from './components/ui'

const card = { initial: { opacity: 0, y: 16, scale: .98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, scale: .96 } }

export default function App() {
  const snap = useStore()
  const people = useMemo(() => buildPeople(snap.docs), [snap.docs])
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  const [adding, setAdding] = useState(false)
  const [sync, setSync] = useState(false)
  const [pick, setPick] = useState<{ id: string; wk: number; n: number } | null>(null)
  const count = people.reduce((n, p) => n + p.entries.length, 0)
  const loading = snap.state === 'loading'

  const badge = snap.error === 'pin' ? 'Wrong PIN · tap to fix' : snap.error === 'network' ? 'Offline · showing last data' : snap.remote ? `Synced · ${count} weigh-ins` : `On this device only · ${count} weigh-ins`
  const Icon = snap.error ? CloudOff : snap.remote ? Cloud : HardDrive

  return (
    <div className="mx-auto max-w-6xl px-[max(5vw,16px)] pt-[max(28px,env(safe-area-inset-top))] pb-28">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(34px,6vw,54px)] leading-[1.02] font-extrabold tracking-tight text-balance">Road to our goal weight</h1>
          <p className="mt-2 text-mute">Everyone with their own start date, goal and pace · weigh in once a week, same weekday, before breakfast</p>
        </div>
        <button type="button" onClick={() => setSync(s => !s)} className={`chip border border-line bg-card ${snap.error ? 'text-warn' : 'text-mute'}`}>
          <Icon size={16} /> {loading ? 'Loading…' : badge}
        </button>
      </header>

      <AnimatePresence>{sync && <motion.div {...card} className="mb-5"><SyncPanel onClose={() => setSync(false)} /></motion.div>}</AnimatePresence>

      <section className="grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {!loading && people.map(p => (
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
          {!loading && (adding
            ? <motion.article key="add" layout {...card} className="rounded-3xl bg-card p-5 sm:p-6"><PersonForm all={people} onDone={() => setAdding(false)} /></motion.article>
            : people.length < MAX_PEOPLE && (
              <motion.button key="addbtn" layout {...card} type="button" onClick={() => setAdding(true)}
                className="grid min-h-36 place-items-center rounded-3xl border-2 border-dashed border-line text-lg font-extrabold text-mute transition hover:border-mute hover:text-ink">
                <span className="inline-flex items-center gap-2"><Plus /> Add a person</span>
              </motion.button>
            ))}
          {loading && [0, 1].map(i => <div key={i} className="h-72 animate-pulse rounded-3xl bg-card" />)}
        </AnimatePresence>
      </section>

      <section id="log" className="mt-12 scroll-mt-6">
        <h2 className="mb-4 text-2xl font-extrabold">Log a weigh-in</h2>
        {!loading && <LogForm people={people} pick={pick} />}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-extrabold">Planned vs actual weight</h2>
        {!loading && <Chart people={people} />}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-extrabold">Weekly log</h2>
        {!loading && <LogTable people={people} onEdit={(id, wk) => { setPick({ id, wk, n: Date.now() }); document.getElementById('log')?.scrollIntoView({ behavior: 'smooth' }) }} />}
        <p className="mt-4 text-[13px] text-mute">Targets follow each person's plan pace (from the meal plan doc), scaled to their own start and goal, with checkpoints every 4 weeks. A swing of 0.5–1 kg is normal water weight; judge the trend.</p>
      </section>
      <Toasts />
    </div>
  )
}

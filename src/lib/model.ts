// Plans, people and the maths behind targets, progress and projections.

export type PlanKey = 'gentle' | 'standard' | 'strict'
export type Diet = 'both' | 'veg' | 'nonveg'
export type Place = 'home' | 'gym'
export type Sex = 'male' | 'female'

export interface Entry { person: string; wk: number; w: number; waist: number | null; note: string; at: string }
export interface ProfileDoc { name: string; first?: string; last?: string; emoji?: string; plan: PlanKey; color: number; order: number; deleted?: boolean }
export interface SettingsDoc { startDate?: string; goal?: number; sex?: Sex; height?: number; birthYear?: number; diet?: Diet; place?: Place; daySwap?: string[] }
export type Docs = Record<string, unknown>

// Paces come from the meal plan doc. Each shape keeps the doc's faster first weeks.
export const PLANS: Record<PlanKey, { label: string; hint: string; loss: number; shape: [number, number][] }> = {
  gentle: { label: 'Gentle', hint: '~0.35 kg/week', loss: 8, shape: [[0, 88], [4, 86.5], [8, 85], [12, 83.5], [16, 82], [20, 80.5], [22, 80]] },
  standard: { label: 'Standard', hint: '~0.55 kg/week', loss: 16, shape: [[0, 96], [4, 93.5], [8, 91], [12, 88.5], [16, 86], [20, 84], [24, 82], [28, 80]] },
  strict: { label: 'Stricter', hint: '~0.75 kg/week', loss: 16, shape: [[0, 96], [4, 93], [8, 90], [12, 87], [16, 84], [20, 81], [22, 80]] },
}

export const COLORS = 6
export const MAX_PEOPLE = 12
const DAY = 864e5

export interface Person {
  id: string; name: string; plan: PlanKey; color: number; order: number
  startDate: Date | null; goal: number; entries: Entry[]; start: number | null; ready: boolean
  first: string; last: string; emoji?: string
  sex?: Sex; height?: number; birthYear?: number; diet: Diet; place: Place; daySwap: string[]; settings: SettingsDoc
}

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parseISO = (v?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null }
export const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()) }
export const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '')
export const dStr = (d: Date, year = true) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) })
export const wday = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short' })
export const col = (c: number) => `var(--p${c % COLORS})`
export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

const isPlan = (v: unknown): v is PlanKey => typeof v === 'string' && v in PLANS
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

/** The account's profiles (ids from the server), with their details, settings and weigh-ins. */
export function buildPeople(docs: Docs, ids: string[]): Person[] {
  const entries: Record<string, Entry[]> = {}
  for (const [key, v] of Object.entries(docs)) {
    if (!key.startsWith('entries/')) continue
    const e = v as Entry
    if (e && typeof e.person === 'string' && num(e.wk) !== undefined && num(e.w) !== undefined) (entries[e.person] ||= []).push(e)
  }
  return ids
    .map((id, i) => {
      const p = (docs['profiles/' + id] || {}) as Partial<ProfileDoc>
      const s = (docs['settings/' + id] || {}) as SettingsDoc
      const list = (entries[id] || []).sort((a, b) => a.wk - b.wk)
      const startDate = parseISO(s.startDate), start = list.find(e => e.wk === 0)?.w ?? null
      return {
        id, name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 40) : 'New profile', first: String(p.first ?? p.name ?? '').split(' ')[0] || 'there', last: String(p.last ?? ''), emoji: typeof p.emoji === 'string' && p.emoji.length <= 8 ? p.emoji : undefined, plan: isPlan(p.plan) ? p.plan : 'standard',
        color: Number.isInteger(p.color) ? (p.color as number) % COLORS : i % COLORS, order: num(p.order) ?? 99 + i,
        startDate, goal: num(s.goal) ?? 0, entries: list, start, ready: start != null && startDate != null && num(s.goal) != null,
        sex: s.sex === 'male' || s.sex === 'female' ? s.sex : undefined, height: num(s.height), birthYear: num(s.birthYear),
        diet: s.diet === 'veg' || s.diet === 'nonveg' ? s.diet : 'both', place: s.place === 'gym' ? 'gym' : 'home',
        daySwap: Array.isArray(s.daySwap) ? s.daySwap.filter(d => typeof d === 'string').slice(0, 7) : [], settings: s,
      } satisfies Person
    })
    .sort((a, b) => a.order - b.order)
}

const DEFICIT: Record<PlanKey, number> = { gentle: 400, standard: 600, strict: 800 }
/** Daily calories from Mifflin-St Jeor (light activity × 1.35) minus the pace's deficit, if sex, height and birth year are set. */
export function calories(p: Person, pace: PlanKey = p.plan) {
  const w = p.entries.at(-1)?.w ?? p.start
  if (!p.sex || !p.height || !p.birthYear || !w) return null
  const age = new Date().getFullYear() - p.birthYear
  const bmr = 10 * w + 6.25 * p.height - 5 * age + (p.sex === 'male' ? 5 : -161)
  const maintenance = Math.round((bmr * 1.35) / 10) * 10
  const target = Math.max(p.sex === 'male' ? 1500 : 1300, Math.round((maintenance - DEFICIT[pace]) / 50) * 50)
  return { maintenance, target, protein: Math.round(w * (pace === 'strict' ? 1.3 : 1.15) / 5) * 5, water: Math.round(w * 0.035 * 2) / 2 }
}
export const bmi = (p: Person) => { const w = p.entries.at(-1)?.w ?? p.start; return p.height && w ? w / (p.height / 100) ** 2 : null }

export const dOf = (p: Person, wk: number) => new Date((p.startDate as Date).getTime() + wk * 7 * DAY)
export const curWk = (p: Person) => (p.startDate ? Math.max(0, Math.floor((today().getTime() - p.startDate.getTime()) / (7 * DAY))) : 0)

/** Plan checkpoints [week, kg] scaled to this person's start and goal, keeping the plan's pace. */
export function points(p: Person): [number, number][] {
  const pl = PLANS[p.plan], st = p.start as number, t = (st - p.goal) / pl.loss, o = pl.shape[0][1]
  return pl.shape.map(([w, k]) => [w * t, st - (o - k) * t])
}
export const horizon = (p: Person) => Math.ceil(points(p).at(-1)![0])
export function target(p: Person, wk: number) {
  const a = points(p)
  for (let i = 1; i < a.length; i++) {
    const [w0, k0] = a[i - 1], [w1, k1] = a[i]
    if (wk <= w1) return k0 + ((k1 - k0) * (wk - w0)) / (w1 - w0)
  }
  return p.goal
}
export function stats(p: Person) {
  const last = p.entries.at(-1) as Entry, st = p.start as number, g = p.goal
  const lost = st - last.w, rem = Math.max(0, last.w - g)
  const pct = Math.max(0, Math.min(1, lost / (st - g))), diff = last.w - target(p, last.wk)
  let eta: Date | 'reached' | null = null
  if (rem === 0) eta = 'reached'
  else if (last.wk > 0 && lost / last.wk > 0.05) eta = dOf(p, last.wk + Math.ceil(rem / (lost / last.wk)))
  const rate = last.wk > 0 ? lost / last.wk : 0
  return { last, lost, rem, pct, diff, eta, rate }
}

// Daily step targets by plan pace and phase (weeks 1–4, 5–12, 13+), from the workout plan.
const STEP_TARGETS: Record<PlanKey, [number, number, number]> = { gentle: [5000, 7000, 8500], standard: [7500, 10000, 11000], strict: [10000, 12000, 12500] }
export function stepTarget(p: Person, d: Date) {
  const wk = p.startDate ? Math.max(0, Math.floor((d.getTime() - p.startDate.getTime()) / (7 * DAY))) : 0
  const t = STEP_TARGETS[p.plan]
  return wk < 4 ? t[0] : wk < 12 ? t[1] : t[2]
}

/** One day's log for a person: steps, water (glasses of 250 ml) and sleep (hours). Stored as steps/<person>-<YYYY-MM-DD>. */
export interface DailyDoc { person: string; date: string; steps?: number; water?: number; sleep?: number; at: string }
export const dailyOf = (docs: Docs, pid: string, date: string) => (docs[`steps/${pid}-${date}`] || null) as DailyDoc | null
/** Water target in glasses: from personal calories if set, else 12 (3 L). */
export const waterGoal = (p: Person) => { const c = calories(p); return Math.round(((c?.water ?? 3) * 1000) / 250) }

/** Checkpoints (kg) a weigh-in newly passes compared with the previous lowest weight; used for celebrations. */
export function crossed(p: Person, newW: number) {
  if (!p.ready) return []
  const prevBest = Math.min(...p.entries.map(e => e.w))
  return points(p).slice(1).map(([, k]) => k).filter(k => newW <= k + 1e-9 && prevBest > k + 1e-9)
}

/** Smoothed weight (exponential moving average, α = 0.5) so one water-heavy week doesn't look like failure. */
export function trend(p: Person): [number, number][] {
  let v = p.entries[0]?.w ?? 0
  return p.entries.map((e, i) => { v = i ? 0.5 * e.w + 0.5 * v : e.w; return [e.wk, Math.round(v * 10) / 10] })
}
/** Stuck = the last weigh-ins over at least 2 weeks haven't gone down (by 0.2 kg or more). */
export function plateau(p: Person) {
  const e = p.entries.filter(x => x.wk > 0)
  if (e.length < 3) return null
  const last = e.slice(-3), weeks = last[2].wk - last[0].wk, change = last[2].w - last[0].w
  return weeks >= 2 && change > -0.2 ? { weeks, change, since: last[0].wk } : null
}

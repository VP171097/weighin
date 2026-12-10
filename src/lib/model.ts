// Plans, people and the maths behind targets, progress and projections.

export type PlanKey = 'gentle' | 'standard' | 'strict'

export interface Entry { person: string; wk: number; w: number; waist: number | null; note: string; at: string }
export interface ProfileDoc { name: string; plan: PlanKey; color: number; order: number; deleted?: boolean }
export interface SettingsDoc { startDate?: string; goal?: number }
export type Docs = Record<string, unknown>

// Paces come from the meal plan doc. Each shape keeps the doc's faster first weeks.
export const PLANS: Record<PlanKey, { label: string; hint: string; loss: number; shape: [number, number][] }> = {
  gentle: { label: 'Gentle', hint: '~0.35 kg/week', loss: 8, shape: [[0, 88], [4, 86.5], [8, 85], [12, 83.5], [16, 82], [20, 80.5], [22, 80]] },
  standard: { label: 'Standard', hint: '~0.55 kg/week', loss: 16, shape: [[0, 96], [4, 93.5], [8, 91], [12, 88.5], [16, 86], [20, 84], [24, 82], [28, 80]] },
  strict: { label: 'Stricter', hint: '~0.75 kg/week', loss: 16, shape: [[0, 96], [4, 93], [8, 90], [12, 87], [16, 84], [20, 81], [22, 80]] },
}

export const COLORS = 6
export const MAX_PEOPLE = 8
const DAY = 864e5
const DEFAULTS: Record<string, ProfileDoc> = {
  vivek: { name: 'Vivek', plan: 'standard', color: 0, order: 0 },
  mom: { name: 'Mom', plan: 'gentle', color: 1, order: 1 },
}

export interface Person {
  id: string; name: string; plan: PlanKey; color: number; order: number
  startDate: Date | null; goal: number; entries: Entry[]; start: number | null; ready: boolean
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

export function buildPeople(docs: Docs): Person[] {
  const profiles: Record<string, ProfileDoc> = {}
  for (const [id, d] of Object.entries(DEFAULTS)) profiles[id] = { ...d }
  const legacy = docs['settings/main'] as { plan?: string; startDate?: string } | undefined
  if (legacy && isPlan(legacy.plan)) profiles.vivek.plan = legacy.plan

  const entries: Record<string, Entry[]> = {}
  for (const [key, v] of Object.entries(docs)) {
    const [c, id] = key.split('/')
    if (c === 'profiles' && v && typeof (v as ProfileDoc).name === 'string') profiles[id] = { ...(profiles[id] || {}), ...(v as ProfileDoc) }
    if (c === 'entries') {
      const e = v as Entry
      if (e && typeof e.person === 'string' && num(e.wk) !== undefined && num(e.w) !== undefined) (entries[e.person] ||= []).push(e)
    }
  }
  return Object.entries(profiles)
    .filter(([, p]) => !p.deleted)
    .map(([id, p]) => {
      const s = (docs['settings/' + id] || {}) as SettingsDoc
      const list = (entries[id] || []).sort((a, b) => a.wk - b.wk)
      const startDate = parseISO(s.startDate) || (id in DEFAULTS ? parseISO(legacy?.startDate) : null)
      const start = list.find(e => e.wk === 0)?.w ?? null
      return {
        id, name: String(p.name || 'Person').slice(0, 30), plan: isPlan(p.plan) ? p.plan : 'standard',
        color: Number.isInteger(p.color) ? p.color % COLORS : 0, order: num(p.order) ?? 99,
        startDate, goal: num(s.goal) ?? 80, entries: list, start, ready: start != null && startDate != null,
      }
    })
    .sort((a, b) => a.order - b.order)
}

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

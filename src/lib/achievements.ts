import { dailyOf, iso, points, stats, stepTarget, today, waterGoal, type Docs, type Person } from './model'

export interface Badge { id: string; title: string; desc: string; earned: boolean; emoji: string; progress?: number }
const DAY = 864e5

/** Longest run of consecutive days (ending today or yesterday) where `ok(date)` holds. */
function streak(ok: (d: Date) => boolean) {
  const t = today(); let n = 0
  for (let i = ok(t) ? 0 : 1; i < 400; i++) { const d = new Date(t.getTime() - i * DAY); if (ok(d)) n++; else break }
  return n
}
function best(ok: (d: Date) => boolean, days = 120) {
  const t = today(); let b = 0, run = 0
  for (let i = days; i >= 0; i--) { const d = new Date(t.getTime() - i * DAY); run = ok(d) ? run + 1 : 0; b = Math.max(b, run) }
  return b
}

export function badgesFor(p: Person, docs: Docs): Badge[] {
  if (!p.ready) return []
  const s = stats(p), lost = Math.max(0, s.lost)
  const checkpoints = points(p).slice(1).map(([, k]) => k), passed = checkpoints.filter(k => Math.min(...p.entries.map(e => e.w)) <= k + 1e-9).length
  const stepsOn = (d: Date) => dailyOf(docs, p.id, iso(d))?.steps ?? 0
  const hit = (d: Date) => stepsOn(d) >= stepTarget(p, d), wg = waterGoal(p)
  const water = (d: Date) => (dailyOf(docs, p.id, iso(d))?.water ?? 0) >= wg
  const wks = p.entries.map(e => e.wk).filter(w => w > 0).sort((a, b) => a - b)
  let run = 0, bestRun = 0; wks.forEach((w, i) => { run = i && w === wks[i - 1] + 1 ? run + 1 : 1; bestRun = Math.max(bestRun, run) })
  const stepBest = best(hit), maxSteps = Math.max(0, ...Object.entries(docs).filter(([k]) => k.startsWith(`steps/${p.id}-`)).map(([, v]) => (v as { steps?: number }).steps ?? 0))
  const pctB = (n: number) => ({ earned: s.pct >= n / 100, progress: Math.min(1, s.pct / (n / 100)) })
  const kgB = (n: number) => ({ earned: lost >= n, progress: Math.min(1, lost / n) })
  return [
    { id: 'first', emoji: '🎯', title: 'First weigh-in', desc: 'Logged your first week', earned: p.entries.length > 1, progress: p.entries.length > 1 ? 1 : 0 },
    { id: 'kg1', emoji: '🪶', title: '1 kg down', desc: 'Lost your first kilo', ...kgB(1) },
    { id: 'kg3', emoji: '💪', title: '3 kg down', desc: 'Three kilos lighter', ...kgB(3) },
    { id: 'kg5', emoji: '🔥', title: '5 kg down', desc: 'Five kilos gone', ...kgB(5) },
    { id: 'kg10', emoji: '🚀', title: '10 kg down', desc: 'Double digits', ...kgB(10) },
    { id: 'cp', emoji: '🏁', title: `Checkpoints ${passed}/${checkpoints.length}`, desc: 'Plan checkpoints passed', earned: passed > 0, progress: passed / checkpoints.length },
    { id: 'p25', emoji: '🌱', title: 'Quarter way', desc: '25% of the way to goal', ...pctB(25) },
    { id: 'p50', emoji: '🌗', title: 'Halfway', desc: '50% of the way to goal', ...pctB(50) },
    { id: 'p75', emoji: '⛰️', title: 'Almost there', desc: '75% of the way to goal', ...pctB(75) },
    { id: 'goal', emoji: '🏆', title: 'Goal reached', desc: 'You did it', ...pctB(100) },
    { id: 'wk4', emoji: '📅', title: '4 weeks in a row', desc: 'Weighed in 4 weeks running', earned: bestRun >= 4, progress: Math.min(1, bestRun / 4) },
    { id: 'st3', emoji: '👟', title: '3-day step streak', desc: 'Step target 3 days running', earned: stepBest >= 3, progress: Math.min(1, stepBest / 3) },
    { id: 'st7', emoji: '⚡', title: '7-day step streak', desc: 'A full week at target', earned: stepBest >= 7, progress: Math.min(1, stepBest / 7) },
    { id: 'k10', emoji: '🔟', title: '10,000 steps', desc: 'One day with 10k+ steps', earned: maxSteps >= 10000, progress: Math.min(1, maxSteps / 10000) },
    { id: 'w7', emoji: '💧', title: 'Hydrated week', desc: 'Water goal 7 days running', earned: best(water) >= 7, progress: Math.min(1, best(water) / 7) },
  ]
}
export const currentStepStreak = (p: Person, docs: Docs) => streak(d => (dailyOf(docs, p.id, iso(d))?.steps ?? 0) >= stepTarget(p, d))

/** Last 7 days at a glance, for the weekly summary card. */
export function weekSummary(p: Person, docs: Docs) {
  const t = today(), days = Array.from({ length: 7 }, (_, i) => new Date(t.getTime() - (6 - i) * DAY))
  const logs = days.map(d => dailyOf(docs, p.id, iso(d)))
  const steps = logs.reduce((a, l) => a + (l?.steps ?? 0), 0), stepDays = days.filter((d, i) => (logs[i]?.steps ?? 0) >= stepTarget(p, d)).length
  const sl = logs.map(l => l?.sleep).filter((x): x is number => !!x), wa = logs.map(l => l?.water).filter((x): x is number => !!x)
  const s = stats(p), prev = p.entries.length > 1 ? p.entries.at(-2)!.w : p.start!
  return { steps, stepDays, sleep: sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null, water: wa.length ? wa.reduce((a, b) => a + b, 0) / wa.length : null,
    change: s.last.w - prev, now: s.last.w, lost: Math.max(0, s.lost), pct: s.pct, from: days[0], to: t, streak: currentStepStreak(p, docs) }
}

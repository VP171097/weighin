import { PLANS, col, type Person, type PlanKey } from '../lib/model'

/** Shows whose pace this is, and lets you switch pace to compare. */
export function PacePicker({ person, pace, setPace }: { person?: Person; pace: PlanKey; setPace: (p: PlanKey) => void }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="grid w-full grid-cols-3 overflow-hidden rounded-xl border border-line sm:inline-flex sm:w-auto">
        {(Object.keys(PLANS) as PlanKey[]).map(k => (
          <button key={k} type="button" aria-pressed={pace === k} onClick={() => setPace(k)}
            className={`min-h-11 px-3 py-1.5 text-sm font-semibold transition sm:px-4 ${pace === k ? 'bg-ink text-page' : 'hover:bg-card'}`}>
            {PLANS[k].label} <span className="block text-[12px] opacity-70 sm:inline sm:text-sm">{PLANS[k].hint}</span>
          </button>
        ))}
      </div>
      <p className="self-center text-[14px] text-mute">
        {person ? <>Showing <b style={{ color: col(person.color) }}>{person.name}</b>{pace === person.plan ? `'s pace` : `, compared at another pace (theirs is ${PLANS[person.plan].label})`}</> : 'Pick a profile at the top to open their pace.'}
      </p>
    </div>
  )
}

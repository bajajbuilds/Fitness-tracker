import { cardioMinutes, isClass, longDate, nextDay, startLift, sum, today, weekOf } from '../logic'
import { Help } from '../Guide'
import { Install } from '../Install'
import { useStore } from '../store'
import type { PlanDay, Session } from '../types'
import { useAccount } from '../account'
import { go, Icon, Tip } from '../ui'

export const plate = (plan: PlanDay[], dayId: string | null) => {
  const i = plan.findIndex((d) => d.id === dayId)
  return i < 0 ? 'var(--steel)' : `var(--p${(i % 4) + 1})`
}

/** The end of a barbell. Each session this week slides one plate on. */
function Barbell({ sessions, plan }: { sessions: Session[]; plan: PlanDay[] }) {
  const n = sessions.length
  const step = Math.min(34, 230 / Math.max(n, 1))
  return (
    <svg className="barbell" viewBox="0 0 360 150" role="img"
      aria-label={n ? `A barbell with ${n} ${n === 1 ? 'plate' : 'plates'}, one for each session this week` : 'An empty barbell'}>
      <defs>
        <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8f3f4" /><stop offset=".45" stopColor="#d8cdd0" /><stop offset="1" stopColor="#a8979b" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#35191f" stopOpacity=".16" />
        </linearGradient>
      </defs>
      <rect x="-20" y="69" width="90" height="12" fill="url(#bar)" />
      <rect x="82" y="64" width="262" height="22" rx="4" fill="url(#bar)" />
      <rect x="66" y="53" width="18" height="44" rx="4" fill="url(#bar)" />
      {sessions.map((s, i) => {
        const h = s.type === 'cardio' ? 78 : 136
        const w = Math.min(s.type === 'cardio' ? 18 : 29, step - 3)
        const box = { x: 87 + i * step, y: 75 - h / 2, width: w, height: h, rx: Math.min(6, w / 3) }
        return (
          <g key={s.id} className="plate" style={{ animationDelay: `${i * 70}ms` }}>
            <rect {...box} fill={s.type === 'cardio' ? 'var(--steel)' : plate(plan, s.dayId)} />
            <rect {...box} fill="url(#shade)" />
          </g>
        )
      })}
    </svg>
  )
}

export function Home() {
  const { data, update } = useStore()
  const { plan, sessions, draft } = data
  const { linked, state } = useAccount()
  const thisWeek = sessions.filter((s) => weekOf(s.date) === weekOf(today())).sort((a, b) => a.date.localeCompare(b.date) || a.started - b.started)
  const lifts = thisWeek.filter((s) => s.type === 'lift').length
  const cardio = sum(thisWeek.map((s) => (s.type === 'cardio' && !isClass(s) ? cardioMinutes(s) : 0)))
  const classes = thisWeek.filter(isClass).length
  const next = nextDay(plan, sessions)
  const title = (d: PlanDay) => `Day ${plan.indexOf(d) + 1}: ${d.name}`
  const start = (d: PlanDay | null) => {
    update((x) => ({ ...x, draft: startLift(d, d ? title(d) : 'Other workout') }))
    go('/log')
  }
  return (
    <main className="home">
      <section className="week">
        <div>
          <div className="top"><p>{longDate(today())}</p>
            <div><button type="button" className="help" onClick={() => go('/profile')}><Icon name="person" />{linked && state !== 'expired' ? 'Profile' : 'Log in'}</button><Help /></div></div>
          <h1>{lifts || cardio || classes
            ? [lifts && `${lifts} ${lifts === 1 ? 'workout' : 'workouts'}`, classes && `${classes} ${classes === 1 ? 'class' : 'classes'}`, cardio && `${cardio} min cardio`].filter(Boolean).join(', ') + ' this week'
            : 'Nothing logged yet this week'}</h1>
        </div>
        <Barbell sessions={thisWeek} plan={plan} />
      </section>

      <Tip>Each plate on the bar is one session this week. Start the next day below, or choose another.</Tip>
      <Install dismissable />

      {draft ? (
        <section className="next" style={{ background: plate(plan, draft.dayId) }}>
          <p>In progress</p>
          <h2>{draft.title}</h2>
          <button type="button" className="btn" onClick={() => go('/log')}>Carry on</button>
        </section>
      ) : next && (
        <section className="next" style={{ background: plate(plan, next.id) }}>
          <p>Next up</p>
          <h2>{title(next)}</h2>
          <p className="names">{next.exercises.map((e) => e.name).join(', ')}</p>
          <button type="button" className="btn" onClick={() => start(next)}>Start workout</button>
        </section>
      )}

      <section className="others">
        {!draft && <>
          <h3>Or choose another</h3>
          {plan.filter((d) => d !== next).map((d) => (
            <button key={d.id} type="button" className="line" onClick={() => start(d)}>
              <i style={{ background: plate(plan, d.id) }} /><b>{title(d)}</b><small>{d.exercises.length} exercises</small>
            </button>
          ))}
          <button type="button" className="line" onClick={() => start(null)}><i /><b>Other workout</b><small>Pick as you go</small></button>
        </>}
        <button type="button" className="line" onClick={() => go('/cardio')}><i /><b>Log cardio or a class</b><small>Yoga, Pilates, run</small></button>
      </section>
    </main>
  )
}

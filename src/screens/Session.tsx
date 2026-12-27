import { useState } from 'react'
import { zones } from '../data'
import { HealthButton } from '../Health'
import { lastTime, longDate, metricOf, num, pointsOf, setsText, cardioMinutes, isClass, tidy } from '../logic'
import { useStore } from '../store'
import type { Lift } from '../types'
import { Confirm, feelText, go, Icon } from '../ui'
import { CardioForm } from './Cardio'
import { LiftDetails, LiftEditor } from './Workout'

export function SessionView({ id }: { id: string }) {
  const { data, removeSession } = useStore()
  const [asking, setAsking] = useState(false)
  const s = data.sessions.find((x) => x.id === id)
  if (!s) return <main><h1>That session is gone</h1><button type="button" className="btn" onClick={() => go('/history')}>See history</button></main>
  const facts = [
    s.type === 'lift' ? s.minutes && `${num(s.minutes)} min` : `${num(cardioMinutes(s))} min`,
    s.hr && `${num(s.hr)} bpm average`, s.feel && `Felt ${feelText(s.feel)!.toLowerCase()}`,
  ].filter(Boolean)
  return (
    <main className="session">
      <div className="bar">
        <button type="button" className="ico" aria-label="Back to history" onClick={() => go('/history')}><Icon name="back" /></button>
        <div><h1>{s.title}</h1><p>{[longDate(s.date), ...facts].join(', ')}</p></div>
      </div>
      {s.note && <p className="note">{s.note}</p>}
      {s.type === 'lift' ? (
        <ul className="recap">
          {s.exercises.map((e) => {
            const last = lastTime(e.name, data.sessions, s)
            let diff: number | null = null, unit = ''
            if (last) {
              const metric = metricOf([last, { session: s, log: e }])
              const a = pointsOf([last], metric)[0], b = pointsOf([{ session: s, log: e }], metric)[0]
              if (a && b) { diff = b.value - a.value; unit = metric }
            }
            return (
              <li key={e.id}>
                <div><b>{e.name}</b><span>{setsText(e.sets, e.kind)}{e.feel ? `, felt ${feelText(e.feel)!.toLowerCase()}` : ''}</span></div>
                <em className={diff && diff > 0 ? 'up' : ''}>
                  {diff == null ? 'First time' : diff === 0 ? 'Same as last' : `${diff > 0 ? '+' : '−'}${num(Math.abs(diff))} ${unit}`}</em>
              </li>
            )
          })}
        </ul>
      ) : !isClass(s) && (
        <ul className="recap">
          {zones.map((z, i) => s.zones[i] > 0 && (
            <li key={z.name}><div><b>{z.name}</b><span>{z.hint}</span></div><em>{num(s.zones[i])} min</em></li>
          ))}
        </ul>
      )}
      <HealthButton session={s} />
      <div className="row">
        <button type="button" className="btn quiet" onClick={() => setAsking(true)}>Delete</button>
        <button type="button" className="btn" onClick={() => go(`/edit/${s.id}`)}>Edit</button>
      </div>
      {asking && <Confirm title="Delete this session?" text="It will be removed from your history and your progress." yes="Delete"
        onClose={() => setAsking(false)} onYes={() => { go('/history'); removeSession(s.id) }} />}
    </main>
  )
}

function EditLift({ initial }: { initial: Lift }) {
  const { saveSession } = useStore()
  const [lift, setLift] = useState(initial)
  const clean = tidy(lift)
  return (
    <main className="workout">
      <div className="bar">
        <button type="button" className="ico" aria-label="Back without saving" onClick={() => history.back()}><Icon name="back" /></button>
        <div><h1>Edit {lift.title}</h1></div>
        <button type="button" className="btn small" disabled={!clean.exercises.length}
          onClick={() => { saveSession(clean); go(`/session/${lift.id}`) }}>Save</button>
      </div>
      <LiftDetails lift={lift} onChange={setLift} />
      <LiftEditor lift={lift} onChange={setLift} />
    </main>
  )
}

export function EditSession({ id }: { id: string }) {
  const s = useStore().data.sessions.find((x) => x.id === id)
  if (!s) return <SessionView id={id} />
  return s.type === 'lift' ? <EditLift initial={s} /> : <CardioForm initial={s} />
}

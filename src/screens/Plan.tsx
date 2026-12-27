import { useState } from 'react'
import { starterPlan, uid } from '../data'
import { useAccount } from '../account'
import { readBackup, today } from '../logic'
import { Install } from '../Install'
import { useStore } from '../store'
import type { Data, PlanDay, PlanExercise } from '../types'
import { Confirm, ExercisePicker, Icon, Stepper, Tip } from '../ui'
import { plate } from './Home'

export function Plan() {
  const { data, update } = useStore()
  const { linked } = useAccount()
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState<PlanDay | null>(null)
  const [removing, setRemoving] = useState<PlanDay | null>(null)
  const [incoming, setIncoming] = useState<Data | null>(null)
  const [message, setMessage] = useState('')
  const setDay = (id: string, fn: (d: PlanDay) => PlanDay) => update((d) => ({ ...d, plan: d.plan.map((x) => (x.id === id ? fn(x) : x)) }))
  const setEx = (day: string, id: string, p: Partial<PlanExercise>) =>
    setDay(day, (d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? { ...e, ...p } : e)) }))
  const move = (day: string, i: number, by: number) => setDay(day, (d) => {
    const list = [...d.exercises]
    const [e] = list.splice(i, 1)
    list.splice(i + by, 0, e)
    return { ...d, exercises: list }
  })
  const save = async () => {
    const file = new File([JSON.stringify(data)], `gym-log-${today()}.json`, { type: 'application/json' })
    // On a phone the share sheet is the way to save to Files or send by email.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }) } catch { /* closed the share sheet */ }
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <main className="plan">
      <h1>Your plan</h1>
      <Tip>Tap a day to add, remove or reorder its exercises, and to set your targets.</Tip>
      <p className="soft">Changes here apply to your next workout. Past ones stay as they were.</p>
      {data.plan.map((day, n) => (
        <section key={day.id} className="day">
          <button type="button" className="line" aria-expanded={open === day.id} onClick={() => setOpen(open === day.id ? null : day.id)}>
            <i style={{ background: plate(data.plan, day.id) }} /><b>Day {n + 1}: {day.name}</b><small>{day.exercises.length} exercises</small>
          </button>
          {open === day.id && (
            <div className="day-in">
              <label className="field" htmlFor={`name-${day.id}`}><span>Name</span>
                <input id={`name-${day.id}`} className="text" value={day.name} onChange={(e) => { const name = e.target.value; setDay(day.id, (d) => ({ ...d, name })) }} /></label>
              {day.exercises.map((e, i) => (
                <div key={e.id} className="plan-ex">
                  <b>{e.name}</b>
                  <div className="moves">
                    <button type="button" className="ico" disabled={!i} aria-label={`Move ${e.name} up`} onClick={() => move(day.id, i, -1)}><Icon name="up" /></button>
                    <button type="button" className="ico" disabled={i === day.exercises.length - 1} aria-label={`Move ${e.name} down`} onClick={() => move(day.id, i, 1)}><Icon name="down" /></button>
                    <button type="button" className="ico" aria-label={`Remove ${e.name}`} onClick={() => setDay(day.id, (d) => ({ ...d, exercises: d.exercises.filter((x) => x.id !== e.id) }))}><Icon name="close" /></button>
                  </div>
                  <Stepper value={e.sets} step={1} label={`sets of ${e.name}`} unit="sets" onChange={(v) => setEx(day.id, e.id, { sets: Math.min(12, Math.max(1, Math.round(v ?? 1))) })} />
                  <label className="aim"><input id={`aim-${e.id}`} className="text" value={e.target} aria-label={`Target ${e.kind === 'time' ? 'seconds' : 'reps'} for ${e.name}`}
                    onChange={(x) => setEx(day.id, e.id, { target: x.target.value })} /><small>{e.kind === 'time' ? 'sec' : e.perSide ? 'reps each leg' : 'reps'}</small></label>
                </div>
              ))}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => setRemoving(day)}>Remove day</button>
                <button type="button" className="btn" onClick={() => setAdding(day)}>Add exercise</button>
              </div>
            </div>
          )}
        </section>
      ))}
      <button type="button" className="btn quiet wide" onClick={() => {
        const day = { id: uid(), name: 'New day', exercises: [] }
        update((d) => ({ ...d, plan: [...d.plan, day] }))
        setOpen(day.id)
      }}>Add a day</button>
      {!data.plan.length && <button type="button" className="link" onClick={() => update((d) => ({ ...d, plan: starterPlan() }))}>Bring back the original plan</button>}

      <Install />

      <section className="backup">
        <h2>Backup</h2>
        <p>{linked ? 'Your log is saved to your account. You can also keep a copy as a file.' : 'Your log is stored on this device only. Log in to save it online, or keep a copy as a file.'}</p>
        <div className="row">
          <button type="button" className="btn quiet" onClick={save}>Save a copy</button>
          <label className="btn quiet file" htmlFor="restore">Restore a copy
            <input id="restore" type="file" accept="application/json,.json" onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try { setIncoming(readBackup(await f.text())); setMessage('') } catch { setMessage('That file is not a Gym Log copy, so nothing was changed.') }
            }} /></label>
        </div>
        <p role="status">{message}</p>
      </section>

      {adding && <ExercisePicker title={`Add to ${adding.name}`} onClose={() => setAdding(null)} onPick={(name, kind) => {
        setDay(adding.id, (d) => ({ ...d, exercises: [...d.exercises, { id: uid(), name, kind, sets: 3, target: kind === 'time' ? '30' : '12' }] }))
        setAdding(null)
      }} />}
      {removing && <Confirm title={`Remove ${removing.name}?`} text="The day leaves your plan. Workouts you already logged stay in your history." yes="Remove day"
        onClose={() => setRemoving(null)} onYes={() => { update((d) => ({ ...d, plan: d.plan.filter((x) => x.id !== removing.id) })); setRemoving(null) }} />}
      {incoming && <Confirm title="Replace what is here?" text={`The copy has ${incoming.sessions.length} sessions. It will replace the ${data.sessions.length} on this device.`} yes="Replace"
        onClose={() => setIncoming(null)} onYes={() => { update((d) => {
          // The copy replaces the account's log too, so sessions it does not hold count as deleted.
          const ids = new Set(incoming.sessions.map((s) => s.id))
          return { ...incoming, removed: [...(d.removed ?? []), ...d.sessions.map((s) => s.id)].filter((id) => !ids.has(id)) }
        }); setIncoming(null); setMessage('Your copy is restored.') }} />}
    </main>
  )
}

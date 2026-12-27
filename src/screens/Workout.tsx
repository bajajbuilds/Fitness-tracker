import { useState } from 'react'
import { ago, blankSet, elapsedMinutes, fillSet, lastTime, logFrom, setsText, suggested, targetText, tidy, today, num } from '../logic'
import { useStore } from '../store'
import type { ExerciseLog, Lift, SetLog } from '../types'
import { Confirm, ExercisePicker, FeelPicker, feelText, go, Icon, NumField, Sheet, Stepper, Tip } from '../ui'
import { HowTo } from './Videos'
import { Player } from './Player'

export const patchSet = (l: Lift, exId: string, i: number, set: SetLog): Lift => ({
  ...l, exercises: l.exercises.map((e) => (e.id === exId ? { ...e, sets: e.sets.map((s, j) => (j === i ? set : s)) } : e)),
})

function ExerciseCard({ log, lift, onChange, onSwap, onRemove, onPlay }: {
  log: ExerciseLog; lift: Lift; onChange: (l: ExerciseLog) => void
  onSwap: () => void; onRemove: () => void; onPlay?: () => void
}) {
  const { data } = useStore()
  const last = lastTime(log.name, data.sessions, lift)
  const setAt = (i: number, s: SetLog) => onChange({ ...log, sets: log.sets.map((x, j) => (j === i ? s : x)) })
  const unit = log.kind === 'time' ? 'sec' : 'reps'
  const finished = log.sets.length > 0 && log.sets.every((s) => s.done)
  return (
    <article className={`ex${finished ? ' finished' : ''}`}>
      <header>
        <div><h2>{log.name}</h2><p>{targetText(log, log.sets.length)}</p></div>
        <div className="ex-side"><HowTo name={log.name} />
          {onPlay && !finished && (
            <button type="button" className="play" aria-label={`Play ${log.name} with timer`} onClick={onPlay}><Icon name="play" /></button>
          )}
        </div>
      </header>
      {last && (
        <p className="last">Last time <b>{setsText(last.log.sets, log.kind)}</b>
          <span> {ago(last.session.date, lift.date === today() ? today() : lift.date)}{last.log.feel ? `, felt ${feelText(last.log.feel)!.toLowerCase()}` : ''}</span></p>
      )}
      <div className={`sets ${log.kind === 'weight' ? 'two' : 'one'}`}>
        <div className="head" aria-hidden="true"><span>Set</span>{log.kind === 'weight' && <span>kg</span>}<span>{unit}</span><span>Done</span></div>
        {log.sets.map((s, i) => {
          const g = suggested(log, i, last?.log)
          return (
            <div key={i} className={s.done ? 'done' : ''}>
              <span>{i + 1}</span>
              {log.kind === 'weight' && (
                <NumField value={s.w} hint={g.w == null ? '' : num(g.w)} label={`Set ${i + 1} weight in kg`} onChange={(w) => setAt(i, { ...s, w })} />
              )}
              <NumField id={`${log.id}-${i}`} value={s.r} hint={g.r == null ? '' : num(g.r)} label={`Set ${i + 1} ${unit}`} onChange={(r) => setAt(i, { ...s, r })} />
              <button type="button" className="tick" aria-pressed={s.done} aria-label={`Set ${i + 1} done`}
                onClick={() => {
                  if (s.done) return setAt(i, { ...s, done: false })
                  const filled = fillSet(log, i, last?.log)
                  if (filled.r) setAt(i, filled)
                  else document.getElementById(`${log.id}-${i}`)?.focus()
                }}><Icon name="check" /></button>
            </div>
          )
        })}
      </div>
      {log.sets.some((s) => s.done || s.r != null) && (
        <div className="felt"><span>How did it feel?</span>
          <FeelPicker value={log.feel} label={`How ${log.name} felt`} onChange={(feel) => onChange({ ...log, feel })} /></div>
      )}
      <footer>
        <button type="button" onClick={() => onChange({ ...log, sets: [...log.sets, blankSet()] })}>Add set</button>
        {log.sets.length > 1 && <button type="button" onClick={() => onChange({ ...log, sets: log.sets.slice(0, -1) })}>Remove set</button>}
        <button type="button" onClick={onSwap}>Swap</button>
        <button type="button" onClick={onRemove}>Remove</button>
      </footer>
    </article>
  )
}

/** Used for a workout in progress and for correcting an old one. */
export function LiftEditor({ lift, onChange, playable, onPlay }: {
  lift: Lift; onChange: (fn: (l: Lift) => Lift) => void; playable?: boolean; onPlay?: (exId: string) => void
}) {
  const [picking, setPicking] = useState<'add' | ExerciseLog | null>(null)
  const [removing, setRemoving] = useState<ExerciseLog | null>(null)
  const drop = (id: string) => onChange((l) => ({ ...l, exercises: l.exercises.filter((e) => e.id !== id) }))
  return (
    <>
      {lift.exercises.map((log) => (
        <ExerciseCard key={log.id} log={log} lift={lift}
          onChange={(next) => onChange((l) => ({ ...l, exercises: l.exercises.map((e) => (e.id === log.id ? next : e)) }))}
          onSwap={() => setPicking(log)}
          onRemove={() => (log.sets.some((s) => s.done || s.r != null) ? setRemoving(log) : drop(log.id))}
          onPlay={playable && onPlay ? () => onPlay(log.id) : undefined} />
      ))}
      <button type="button" className="btn quiet wide" onClick={() => setPicking('add')}>Add exercise</button>
      {picking && (
        <ExercisePicker title={picking === 'add' ? 'Add exercise' : `Swap ${picking.name}`} like={picking === 'add' ? undefined : picking.name}
          onClose={() => setPicking(null)}
          onPick={(name, kind) => {
            const old = picking === 'add' ? null : picking
            // A swapped timed hold keeps no rep target, and the other way round.
            const target = old && (old.kind === 'time') === (kind === 'time') ? old.target : kind === 'time' ? '30' : '12'
            const fresh = logFrom({ name, kind, sets: old?.sets.length ?? 3, target, perSide: old?.perSide })
            onChange((l) => ({ ...l, exercises: old ? l.exercises.map((e) => (e.id === old.id ? fresh : e)) : [...l.exercises, fresh] }))
            setPicking(null)
          }} />
      )}
      {removing && (
        <Confirm title={`Remove ${removing.name}?`} text="The sets you entered for it will go too." yes="Remove"
          onClose={() => setRemoving(null)} onYes={() => { drop(removing.id); setRemoving(null) }} />
      )}
    </>
  )
}

/** Date, length, heart rate, feel and note: the same for finishing and editing. */
export function LiftDetails({ lift, onChange }: { lift: Lift; onChange: (fn: (l: Lift) => Lift) => void }) {
  return (
    <div className="fields">
      <div className="field"><span>How did it feel overall?</span>
        <FeelPicker value={lift.feel} label="How the workout felt" onChange={(feel) => onChange((l) => ({ ...l, feel }))} /></div>
      <label className="field" htmlFor="lift-date"><span>Date</span>
        <input id="lift-date" className="text" type="date" max={today()} value={lift.date}
          onChange={(e) => { const date = e.target.value; if (date) onChange((l) => ({ ...l, date })) }} /></label>
      <div className="field"><span>Length</span>
        <Stepper value={lift.minutes} step={5} label="minutes" start={40} unit="min" hint="–" onChange={(minutes) => onChange((l) => ({ ...l, minutes }))} /></div>
      <div className="field"><span>Average heart rate <small>optional</small></span>
        <Stepper value={lift.hr} step={5} label="heart rate" start={120} unit="bpm" hint="–" onChange={(hr) => onChange((l) => ({ ...l, hr }))} /></div>
      <label className="field tall" htmlFor="lift-note"><span>Note <small>optional</small></span>
        <textarea id="lift-note" className="text" rows={2} value={lift.note} onChange={(e) => { const note = e.target.value; onChange((l) => ({ ...l, note })) }} /></label>
    </div>
  )
}

export function Workout() {
  const { data, update, saveSession } = useStore()
  const [sheet, setSheet] = useState<'finish' | 'discard' | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const draft = data.draft
  if (!draft) return <main><h1>No workout in progress</h1><button type="button" className="btn" onClick={() => go('/')}>Choose a workout</button></main>
  const change = (fn: (l: Lift) => Lift) => update((d) => (d.draft ? { ...d, draft: fn(d.draft) } : d))
  const sets = draft.exercises.flatMap((e) => e.sets)
  const done = sets.filter((s) => s.done).length
  const usable = tidy(draft).exercises.length > 0
  const finish = () => {
    const saved = tidy(draft)
    saveSession(saved)
    update((d) => ({ ...d, draft: null }))
    go(`/session/${saved.id}`)
  }
  return (
    <main className="workout">
      <div className="bar">
        <button type="button" className="ico" aria-label="Back" onClick={() => go('/')}><Icon name="back" /></button>
        <div><h1>{draft.title}</h1><p>{done} of {sets.length} sets done</p></div>
        <button type="button" className="btn small" disabled={!usable}
          onClick={() => { change((l) => ({ ...l, minutes: l.minutes ?? elapsedMinutes(l.started) })); setSheet('finish') }}>Finish</button>
        <progress max={sets.length || 1} value={done} aria-label="Sets done" />
      </div>
      <Tip>Grey numbers are from last time, or your target. Tap the tick to use them, or type your own first.</Tip>
      <LiftEditor lift={draft} onChange={change} playable onPlay={setPlaying} />
      <button type="button" className="link danger" onClick={() => setSheet('discard')}>Discard this workout</button>
      {sheet === 'finish' && (
        <Sheet title="Finish workout" onClose={() => setSheet(null)}>
          <LiftDetails lift={draft} onChange={change} />
          <button type="button" className="btn wide" onClick={finish}>Save workout</button>
        </Sheet>
      )}
      {sheet === 'discard' && (
        <Confirm title="Discard this workout?" text="Everything entered in it will be lost." yes="Discard" onClose={() => setSheet(null)}
          onYes={() => { update((d) => ({ ...d, draft: null })); go('/') }} />
      )}
      {playing && <Player lift={draft} startAt={playing} onChange={change} onClose={() => setPlaying(null)} />}
    </main>
  )
}

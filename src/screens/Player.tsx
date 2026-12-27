import { useEffect, useRef, useState } from 'react'
import { lastTime, setText, suggested } from '../logic'
import { useStore } from '../store'
import type { Lift, SetLog } from '../types'
import { Icon, Stepper } from '../ui'
import { plate } from './Home'
import { patchSet } from './Workout'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
type Phase = { is: 'ready' } | { is: 'work'; from: number } | { is: 'rest'; until: number }

/** Follow-along mode: time the set, tick it off, count down the rest, move on. */
export function Player({ lift, startAt, onChange, onClose }: {
  lift: Lift; startAt: string; onChange: (fn: (l: Lift) => Lift) => void; onClose: () => void
}) {
  const { data, update } = useStore()
  const box = useRef<HTMLDialogElement>(null)
  const audio = useRef<AudioContext | null>(null)
  const firstOpen = (ex: string) => Math.max(0, lift.exercises.find((e) => e.id === ex)!.sets.findIndex((s) => !s.done))
  const [at, setAt] = useState(() => ({ ex: startAt, i: firstOpen(startAt) }))
  const [phase, setPhase] = useState<Phase>({ is: 'ready' })
  const [prev, setPrev] = useState<{ ex: string; i: number } | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const d = box.current!
    if (!d.open) d.showModal()
    const t = setInterval(() => setNow(Date.now()), 250)
    let lock: WakeLockSentinel | undefined
    let gone = false
    const hold = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (gone) l.release(); else lock = l }).catch(() => {})
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      gone = true
      clearInterval(t); lock?.release(); audio.current?.close(); audio.current = null
      document.removeEventListener('visibilitychange', hold); d.close()
    }
  }, [])

  const log = lift.exercises.find((e) => e.id === at.ex)!
  const past = lastTime(log.name, data.sessions, lift)
  const set = log.sets[at.i]
  const hint = suggested(log, at.i, past?.log)
  const shown: SetLog = { ...set, w: set.w ?? hint.w, r: set.r ?? hint.r }

  const beep = () => {
    navigator.vibrate?.([200, 100, 200])
    const a = audio.current
    if (!a) return
    for (const t of [0, 0.25]) {
      const o = a.createOscillator(), g = a.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.25, a.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + 0.2)
      o.connect(g).connect(a.destination)
      o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.2)
    }
  }
  const play = () => {
    // Phones only allow sound that starts from a tap, so open it here.
    audio.current ??= new AudioContext()
    audio.current.resume()
    setNow(Date.now())
    setPhase({ is: 'work', from: Date.now() })
  }
  const elapsed = phase.is === 'work' ? Math.max(0, Math.floor((now - phase.from) / 1000)) : 0
  const left = phase.is === 'rest' ? Math.max(0, Math.ceil((phase.until - now) / 1000)) : 0

  useEffect(() => {
    if (phase.is === 'rest' && left === 0) { beep(); setPhase({ is: 'ready' }) }
  }, [phase, left])

  /** The next set not yet ticked: this exercise first, then the ones after it, then any skipped. */
  const following = () => {
    const from = lift.exercises.indexOf(log)
    const order = [...lift.exercises.slice(from), ...lift.exercises.slice(0, from)]
    for (const e of order) {
      const i = e.sets.findIndex((s, j) => !s.done && !(e.id === at.ex && j === at.i))
      if (i >= 0) return { ex: e.id, i }
    }
    return null
  }
  const done = () => {
    const r = log.kind === 'time' ? Math.max(1, elapsed) : shown.r ?? 1
    const next = following()
    onChange((l) => patchSet(l, at.ex, at.i, { w: shown.w, r, done: true }))
    if (!next) return onClose()
    setPrev(at)
    setAt(next)
    setNow(Date.now())
    setPhase({ is: 'rest', until: Date.now() + data.rest * 1000 })
  }
  const nudge = (s: number) => {
    if (phase.is !== 'rest') return
    setPhase({ is: 'rest', until: Math.max(Date.now(), phase.until + s * 1000) })
    update((d) => ({ ...d, rest: Math.min(600, Math.max(15, d.rest + s)) }))
  }
  const steppers = (ex: string, i: number, s: SetLog) => {
    const e = lift.exercises.find((x) => x.id === ex)!
    const save = (x: SetLog) => onChange((l) => patchSet(l, ex, i, x))
    return (
      <div className="dials">
        {e.kind === 'weight' && <Stepper value={s.w} step={2.5} label="weight" unit="kg" hint="–" onChange={(w) => save({ ...e.sets[i], w })} />}
        {(e.kind !== 'time' || s.done) && <Stepper value={s.r} step={e.kind === 'time' ? 5 : 1} label={e.kind === 'time' ? 'seconds' : 'reps'}
          unit={e.kind === 'time' ? 'sec' : 'reps'} hint="–" onChange={(r) => save({ ...e.sets[i], r })} />}
      </div>
    )
  }
  const was = prev && lift.exercises.find((e) => e.id === prev.ex)
  return (
    <dialog ref={box} className="player" aria-label="Follow along" style={{ background: phase.is === 'rest' ? 'var(--rest)' : plate(data.plan, lift.dayId) }}
      onCancel={(e) => { e.preventDefault(); onClose() }}>
      <button type="button" className="ico" aria-label="Close and go back to the list" onClick={onClose}><Icon name="close" /></button>
      {phase.is === 'rest' && prev && was ? (
        <>
          <div className="who"><p>Rest</p><h2>Next: {log.name}, set {at.i + 1}</h2></div>
          <div className="time" role="timer">{clock(left)}</div>
          <div className="nudge"><button type="button" onClick={() => nudge(-15)}>−15 sec</button><button type="button" onClick={() => nudge(15)}>+15 sec</button></div>
          <div className="who"><p>You did {was.name}, set {prev.i + 1}. Adjust if needed.</p></div>
          {steppers(prev.ex, prev.i, was.sets[prev.i])}
          <button type="button" className="btn white wide" onClick={() => setPhase({ is: 'ready' })}>Skip rest</button>
        </>
      ) : (
        <>
          <div className="who">
            <p>Set {at.i + 1} of {log.sets.length}{log.target && `, aim for ${log.target}${log.kind === 'time' ? ' sec' : ''}${log.perSide ? ' each leg' : ''}`}</p>
            <h2>{log.name}</h2>
            {past && <p>Last time {setText(past.log.sets[at.i] ?? past.log.sets.at(-1)!, log.kind)}</p>}
          </div>
          <div className="time" role="timer">{clock(elapsed)}</div>
          {steppers(at.ex, at.i, shown)}
          {phase.is === 'work'
            ? <button type="button" className="btn white wide" onClick={done}><Icon name="check" /> Set done</button>
            : <button type="button" className="btn white wide" onClick={play}><Icon name="play" /> Play</button>}
        </>
      )}
    </dialog>
  )
}

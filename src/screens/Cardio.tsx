import { useState } from 'react'
import { cardioTypes, classTypes, uid } from '../data'
import { cardioMinutes, isClass, today } from '../logic'
import { useStore } from '../store'
import type { Cardio } from '../types'
import { FeelPicker, go, Icon, Stepper, Tip, ZoneFields } from '../ui'

export function CardioForm({ initial }: { initial?: Cardio }) {
  const { saveSession } = useStore()
  const [c, setC] = useState<Cardio>(() => initial ?? {
    id: uid(), type: 'cardio', date: today(), started: Date.now(), title: 'Walk', zones: [0, 0, 0, 0, 0], hr: null, note: '',
  })
  const set = (p: Partial<Cardio>) => setC((x) => ({ ...x, ...p }))
  const timed = isClass(c)
  const pick = (title: string) => setC((x) => {
    const toClass = classTypes.includes(title)
    if (toClass === isClass(x)) return { ...x, title }
    // Going between the two ways of logging starts the time again, so nothing hidden gets counted.
    const { minutes: _, ...rest } = x
    return { ...rest, title, zones: [0, 0, 0, 0, 0], ...(toClass ? { minutes: null } : {}) }
  })
  const total = cardioMinutes(c)
  return (
    <main className="form">
      <div className="bar">
        <button type="button" className="ico" aria-label="Back" onClick={() => history.back()}><Icon name="back" /></button>
        <div><h1>{initial ? `Edit ${initial.title}` : 'Log cardio or a class'}</h1></div>
      </div>
      <Tip>Classes only need a length. For cardio, add minutes to the zones you worked in.</Tip>
      {[{ name: 'Yoga, Pilates and studio', types: classTypes }, { name: 'Cardio', types: cardioTypes }].map((g) => (
        <section key={g.name}><h3>{g.name}</h3>
          <div className="chips" role="group" aria-label={g.name}>
            {g.types.map((t) => <button key={t} type="button" aria-pressed={c.title === t} onClick={() => pick(t)}>{t}</button>)}
          </div></section>
      ))}
      {!timed && <>
        <h2>Minutes in each zone</h2>
        <p className="soft">Not sure of the zone? Go by how hard it felt.</p>
        <ZoneFields value={c.zones} onChange={(zones) => set({ zones })} />
      </>}
      <div className="fields">
        {timed && <div className="field"><span>Length</span>
          <Stepper value={c.minutes ?? null} step={5} start={40} label="minutes" unit="min" hint="–" onChange={(minutes) => set({ minutes })} /></div>}
        <div className="field"><span>Average heart rate <small>optional</small></span>
          <Stepper value={c.hr} step={5} label="heart rate" start={120} unit="bpm" hint="–" onChange={(hr) => set({ hr })} /></div>
        <div className="field"><span>How did it feel?</span><FeelPicker value={c.feel} label="How it felt" onChange={(feel) => set({ feel })} /></div>
        <label className="field" htmlFor="cardio-date"><span>Date</span>
          <input id="cardio-date" className="text" type="date" max={today()} value={c.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
        <label className="field tall" htmlFor="cardio-note"><span>Note <small>optional</small></span>
          <textarea id="cardio-note" className="text" rows={2} value={c.note} onChange={(e) => set({ note: e.target.value })} /></label>
      </div>
      <button type="button" className="btn wide" disabled={!total} onClick={() => { saveSession({ ...c, note: c.note.trim() }); go(`/session/${c.id}`) }}>
        {total ? `Save ${c.title}` : 'Add some minutes to save'}
      </button>
    </main>
  )
}

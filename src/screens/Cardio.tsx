import { useState } from 'react'
import { cardioTypes, uid } from '../data'
import { sum, today } from '../logic'
import { useStore } from '../store'
import type { Cardio } from '../types'
import { FeelPicker, go, Icon, Stepper, ZoneFields } from '../ui'

export function CardioForm({ initial }: { initial?: Cardio }) {
  const { saveSession } = useStore()
  const [c, setC] = useState<Cardio>(() => initial ?? {
    id: uid(), type: 'cardio', date: today(), started: Date.now(), title: 'Walk', zones: [0, 0, 0, 0, 0], hr: null, note: '',
  })
  const set = (p: Partial<Cardio>) => setC((x) => ({ ...x, ...p }))
  const types = cardioTypes.includes(c.title) ? cardioTypes : [...cardioTypes, c.title]
  return (
    <main className="form">
      <div className="bar">
        <button type="button" className="ico" aria-label="Back" onClick={() => history.back()}><Icon name="back" /></button>
        <div><h1>{initial ? 'Edit cardio' : 'Log cardio'}</h1></div>
      </div>
      <div className="chips" role="group" aria-label="Type of cardio">
        {types.map((t) => <button key={t} type="button" aria-pressed={c.title === t} onClick={() => set({ title: t })}>{t}</button>)}
      </div>
      <h2>Minutes in each zone</h2>
      <p className="soft">Not sure of the zone? Go by how hard it felt.</p>
      <ZoneFields value={c.zones} onChange={(zones) => set({ zones })} />
      <div className="fields">
        <div className="field"><span>Average heart rate <small>optional</small></span>
          <Stepper value={c.hr} step={5} label="heart rate" start={120} unit="bpm" hint="–" onChange={(hr) => set({ hr })} /></div>
        <div className="field"><span>How did it feel?</span><FeelPicker value={c.feel} label="How it felt" onChange={(feel) => set({ feel })} /></div>
        <label className="field" htmlFor="cardio-date"><span>Date</span>
          <input id="cardio-date" className="text" type="date" max={today()} value={c.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
        <label className="field tall" htmlFor="cardio-note"><span>Note <small>optional</small></span>
          <textarea id="cardio-note" className="text" rows={2} value={c.note} onChange={(e) => set({ note: e.target.value })} /></label>
      </div>
      <button type="button" className="btn wide" disabled={!sum(c.zones)} onClick={() => { saveSession({ ...c, note: c.note.trim() }); go(`/session/${c.id}`) }}>
        {sum(c.zones) ? 'Save cardio' : 'Add some minutes to save'}
      </button>
    </main>
  )
}

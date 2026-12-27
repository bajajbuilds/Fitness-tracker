import { useState } from 'react'
import { LineChart, WeekBars } from '../charts'
import { zones } from '../data'
import { addDays, byTime, changes, historyOf, num, pointsOf, sameName, shortDate, sum, today, weekly, weeks, type Change } from '../logic'
import { useStore } from '../store'
import { go, Tip } from '../ui'

const ranges = [{ label: '4 weeks', days: 27 }, { label: '3 months', days: 90 }, { label: 'All', days: 0 }]
const unitOf = { kg: 'kg', reps: 'reps', sec: 'sec' }
const diffText = (c: Change) => (c.times < 2 ? 'Once so far' : c.diff === 0 ? 'No change' : `${c.diff > 0 ? '+' : '−'}${num(Math.abs(c.diff))} ${unitOf[c.metric]}`)

export function Progress() {
  const { data } = useStore()
  const [range, setRange] = useState(1)
  const [byWeek, setByWeek] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const all = [...data.sessions].sort(byTime)
  if (!all.length) {
    return (
      <main><h1>Progress</h1>
        <p className="empty">Save a workout and your progress starts here: the weight on each exercise over time, workouts per week, and minutes in each heart rate zone.</p>
        <button type="button" className="btn" onClick={() => go('/')}>Choose a workout</button></main>
    )
  }
  const { days } = ranges[range]
  const wanted = days ? addDays(today(), -days) : all[0].date
  const inRange = all.filter((s) => s.date >= wanted)
  const from = inRange[0]?.date ?? wanted
  const list = changes(inRange)
  const current = list.find((c) => chosen && sameName(c.name, chosen)) ?? list[0]
  const points = current ? pointsOf(historyOf(current.name, inRange), current.metric) : []
  const shown = byWeek ? weekly(points) : points
  const wk = weeks(inRange, from)
  const zoneTotals = zones.map((_, i) => sum(wk.map((w) => w.zones[i])))
  const minutes = sum(zoneTotals)
  const hr = inRange.flatMap((s) => (s.type === 'cardio' && s.hr ? [{ date: s.date, value: s.hr, detail: s.title }] : []))
  const classMinutes = sum(wk.map((w) => w.classes))
  const lifts = sum(wk.map((w) => w.lifts))

  // The summary in words: only what the numbers show.
  const compared = list.filter((c) => c.times > 1)
  const up = compared.filter((c) => c.diff > 0).sort((a, b) => b.diff / b.first.value - a.diff / a.first.value)
  const lines = [
    `${lifts} ${lifts === 1 ? 'workout' : 'workouts'}${minutes ? ` and ${num(minutes)} minutes of cardio` : ''} since ${shortDate(from)}.`,
    ...up.slice(0, 3).map((c) => `${c.name}: up ${num(c.diff)} ${unitOf[c.metric]}, from ${num(c.first.value)} to ${num(c.latest.value)}.`),
    compared.length > 0 && `${up.length} of ${compared.length} exercises are up on where they started.`,
    classMinutes > 0 && `${num(classMinutes)} minutes of yoga, Pilates and other classes.`,
    minutes > 0 && `Most cardio was in ${zones[zoneTotals.indexOf(Math.max(...zoneTotals))].name}.`,
  ].filter((x): x is string => !!x)

  return (
    <main className="progress">
      <h1>Progress</h1>
      <Tip>Tap an exercise in the list to see its graph. Touch a graph to see the numbers behind it.</Tip>
      <div className="feel" role="group" aria-label="Time range">
        {ranges.map((r, i) => <button key={r.label} type="button" aria-pressed={i === range} onClick={() => setRange(i)}>{r.label}</button>)}
      </div>
      {!inRange.length ? <p className="empty">Nothing logged in the last {ranges[range].label}. Try a longer range.</p> : <>
        <section className="summary">{lines.map((l, i) => (i ? <p key={i}>{l}</p> : <h2 key={i}>{l}</h2>))}</section>

        {current && <section>
          <div className="title-row"><h2>{current.name}</h2>
            <div className="feel mini" role="group" aria-label="Show each">
              <button type="button" aria-pressed={!byWeek} onClick={() => setByWeek(false)}>By day</button>
              <button type="button" aria-pressed={byWeek} onClick={() => setByWeek(true)}>By week</button>
            </div></div>
          <p className="soft">{{ kg: 'Heaviest set, kg', reps: 'Most reps in a set', sec: 'Longest hold, seconds' }[current.metric]}</p>
          <LineChart points={shown} unit={unitOf[current.metric]} week={byWeek} label={`${current.name}: ${diffText(current)} since ${shortDate(current.first.date)}`} />
          {points.length === 1 && <p className="soft">One session so far. The line starts with the next one.</p>}
        </section>}

        {list.length > 0 && <section>
          <h2>All exercises</h2><p className="soft">Tap one to see its graph.</p>
          <div className="table" >
            {list.map((c) => (
              <button key={c.name} type="button" aria-pressed={c === current}
                onClick={() => { setChosen(c.name); document.querySelector('.title-row')?.scrollIntoView({ block: 'center' }) }}>
                <b>{c.name}</b><span>{num(c.latest.value)} {unitOf[c.metric]}</span><em className={c.diff > 0 ? 'up' : ''}>{diffText(c)}</em>
              </button>
            ))}
          </div>
        </section>}

        <section><h2>Workouts per week</h2>
          <WeekBars weeks={wk} unit={(n) => `${n} ${n === 1 ? 'workout' : 'workouts'}`} label="Workouts per week"
            series={[{ name: 'Workouts', color: 'var(--data)', of: (w) => w.lifts }]} /></section>

        {minutes > 0 && <section><h2>Heart rate zones</h2><p className="soft">Cardio minutes per week</p>
          <WeekBars weeks={wk} unit={(n) => `${num(n)} min`} label="Cardio minutes per week in each zone"
            series={zones.map((z, i) => ({ name: z.name, color: `var(--z${i + 1})`, of: (w) => w.zones[i] }))} />
          <ul className="legend">{zones.map((z, i) => <li key={z.name}><i style={{ background: `var(--z${i + 1})` }} />{z.name} <b>{num(zoneTotals[i])} min</b></li>)}</ul>
        </section>}
        {classMinutes > 0 && <section><h2>Yoga, Pilates and classes</h2><p className="soft">Minutes per week</p>
          <WeekBars weeks={wk} unit={(n) => `${num(n)} min`} label="Class minutes per week"
            series={[{ name: 'Classes', color: 'var(--data)', of: (w) => w.classes }]} /></section>}
        {hr.length > 1 && <section><h2>Average heart rate</h2><p className="soft">Each session, bpm</p>
          <LineChart points={hr} unit="bpm" label="Average heart rate for each session" best={false} /></section>}
      </>}
    </main>
  )
}

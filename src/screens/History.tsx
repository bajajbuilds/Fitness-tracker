import { byTime, longDate, num, shortDate, cardioMinutes, today, weekOf, addDays } from '../logic'
import { useStore } from '../store'
import { feelText, go, Tip } from '../ui'
import { plate } from './Home'

export function History() {
  const { data } = useStore()
  const list = [...data.sessions].sort(byTime).reverse()
  const groups = [...new Set(list.map((s) => weekOf(s.date)))]
  const now = weekOf(today())
  const name = (w: string) => (w === now ? 'This week' : w === addDays(now, -7) ? 'Last week' : `Week of ${shortDate(w)}`)
  return (
    <main>
      <h1>History</h1>
      <Tip>Tap any session to see it, fix a number or delete it.</Tip>
      {!list.length && <p className="empty">Every workout you save is kept here, week by week.</p>}
      {groups.map((w) => (
        <section key={w} className="others">
          <h3>{name(w)}</h3>
          {list.filter((s) => weekOf(s.date) === w).map((s) => (
            <button key={s.id} type="button" className="line two" onClick={() => go(`/session/${s.id}`)}>
              <i style={{ background: s.type === 'lift' ? plate(data.plan, s.dayId) : undefined }} />
              <b>{s.title}</b>
              <small>{[longDate(s.date),
                s.type === 'lift' ? `${s.exercises.length} ${s.exercises.length === 1 ? 'exercise' : 'exercises'}` : `${num(cardioMinutes(s))} min`,
                s.feel && `felt ${feelText(s.feel)!.toLowerCase()}`].filter(Boolean).join(', ')}</small>
            </button>
          ))}
        </section>
      ))}
    </main>
  )
}

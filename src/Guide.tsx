import { useState, type ReactNode } from 'react'
import { useStore } from './store'
import { Icon, Sheet } from './ui'

const steps: { title: string; text: string; picture: ReactNode }[] = [
  {
    title: 'Pick a day', text: 'Your plan is already here. Tap Start workout on the next day, or choose another.',
    picture: <div className="demo-next"><b>Day 1: Upper body</b><span className="btn small">Start workout</span></div>,
  },
  {
    title: 'Tick each set', text: 'Type the weight and reps, then tap the tick. Same as last time? Just tap the tick and the grey numbers go in for you.',
    picture: <div className="sets two"><div className="done"><span>1</span><span className="num">40</span><span className="num">12</span><span className="tick" aria-pressed="true"><Icon name="check" /></span></div></div>,
  },
  {
    title: 'Beat last time', text: 'Every exercise shows what you did before and how it felt.',
    picture: <p className="last">Last time <b>40 kg × 12, 12, 10</b><span> 7 days ago, felt good</span></p>,
  },
  {
    title: 'Play, if you like', text: 'The play button times your set, counts down your rest and moves you to the next one.',
    picture: <div className="demo-play"><span className="play"><Icon name="play" /></span><b>0:45</b></div>,
  },
  {
    title: 'Not sure how?', text: 'Tap How to under an exercise, or open Videos, to watch it done properly.',
    picture: <div className="demo-play"><Icon name="videos" /><b>How to</b></div>,
  },
  {
    title: 'See how you are going', text: 'Progress shows each exercise as a graph, by day or by week, plus your cardio zones and classes.',
    picture: <svg className="demo-line" viewBox="0 0 260 90" aria-hidden="true"><path d="M10 74L58 66 106 68 154 44 202 38 248 16" className="line-mark" />{[[10, 74], [58, 66], [106, 68], [154, 44], [202, 38], [248, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" className="dot" />)}</svg>,
  },
  {
    title: 'Bring your music', text: 'Save your Spotify, Amazon Music or Apple Music playlist under Music and open it with one tap.',
    picture: <div className="demo-play"><Icon name="music" /><b>Leg day</b></div>,
  },
]

export function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const s = steps[i]
  const last = i === steps.length - 1
  return (
    <Sheet title={s.title} onClose={onClose}>
      <div className="tour">
        <div className="demo" aria-hidden="true">{s.picture}</div>
        <p aria-live="polite">{s.text}</p>
        <div className="dots" role="img" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((x, k) => <i key={x.title} className={k === i ? 'on' : ''} />)}</div>
        <div className="row">
          <button type="button" className="btn quiet" onClick={() => (i ? setI(i - 1) : onClose())}>{i ? 'Back' : 'Skip'}</button>
          <button type="button" className="btn" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </Sheet>
  )
}

/** The tour opens by itself once. After that it lives behind the Help button. */
export function Help() {
  const { data, update } = useStore()
  const fresh = !data.toured && !data.sessions.length && !data.draft
  const [open, setOpen] = useState<'menu' | 'tour' | null>(fresh ? 'tour' : null)
  const tips = data.tips !== false
  return (
    <>
      <button type="button" className="help" onClick={() => setOpen('menu')}><Icon name="help" />Help</button>
      {open === 'menu' && (
        <Sheet title="Help" onClose={() => setOpen(null)}>
          <button type="button" className="toggle" role="switch" aria-checked={tips} onClick={() => update((d) => ({ ...d, tips: !tips }))}>
            <span><b>Show tips</b><small>A short note at the top of each page</small></span><i />
          </button>
          <button type="button" className="btn wide" onClick={() => setOpen('tour')}>Show me how it works</button>
        </Sheet>
      )}
      {open === 'tour' && <Tour onClose={() => { update((d) => ({ ...d, toured: true })); setOpen(null) }} />}
    </>
  )
}

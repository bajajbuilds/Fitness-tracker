import { useEffect, useRef, useState, type ReactNode } from 'react'
import { feels, library, zones } from './data'
import { num, parseNum, sameName, sum } from './logic'
import { useStore } from './store'
import type { Feel, Kind } from './types'

export const go = (path: string) => { location.hash = path }

const paths: Record<string, string> = {
  workout: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  progress: 'M4 19h16M6 15l4-5 4 3 5-7',
  history: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
  plan: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M15 5l-7 7 7 7',
  videos: 'M4 6h16v12H4zM10.5 9.5v5l4-2.5z',
  music: 'M9 18V6l10-2v11M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8h.01',
  close: 'M6 6l12 12M18 6L6 18',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  swap: 'M4 8h14l-4-4M20 16H6l4 4',
}
export const Icon = ({ name }: { name: string }) =>
  name === 'play' ? (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
  ) : (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )

/** A short note at the top of a page. Switched on and off under Help. */
export function Tip({ children }: { children: ReactNode }) {
  return useStore().data.tips === false ? null : <p className="page-tip">{children}</p>
}

export function NumField({ value, onChange, label, hint, id }: {
  value: number | null; onChange: (n: number | null) => void; label: string; hint?: string; id?: string
}) {
  const [text, setText] = useState(value == null ? '' : num(value))
  // Follow outside changes (a tick, a stepper) without fighting half-typed text like "42."
  useEffect(() => {
    setText((t) => (parseNum(t) === value ? t : value == null ? '' : num(value)))
  }, [value])
  return (
    <input
      id={id} className="num" type="text" inputMode="decimal" autoComplete="off" aria-label={label} placeholder={hint} value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value
        if (!/^\d*[.,]?\d*$/.test(t)) return
        setText(t)
        onChange(parseNum(t))
      }}
      onBlur={() => setText(value == null ? '' : num(value))}
    />
  )
}

export function Stepper({ value, onChange, step, label, unit, hint, start = 0 }: {
  value: number | null; onChange: (n: number | null) => void; step: number; label: string; unit?: string; hint?: string; start?: number
}) {
  // A blank dial starts near a sensible value, so heart rate does not begin at 5.
  const base = value ?? start
  return (
    <div className="stepper">
      <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(Math.max(0, base - step))}>−</button>
      <span><NumField value={value} onChange={onChange} label={label} hint={hint} />{unit && <small>{unit}</small>}</span>
      <button type="button" aria-label={`More ${label}`} onClick={() => onChange(base + step)}>+</button>
    </div>
  )
}

export function FeelPicker({ value, onChange, label }: { value?: Feel; onChange: (f?: Feel) => void; label: string }) {
  return (
    <div className="feel" role="group" aria-label={label}>
      {feels.map((f) => (
        <button key={f.value} type="button" aria-pressed={value === f.value}
          onClick={() => onChange(value === f.value ? undefined : f.value)}>{f.label}</button>
      ))}
    </div>
  )
}
export const feelText = (f?: Feel) => feels.find((x) => x.value === f)?.label

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="sheet-in">
        <header><h2>{title}</h2><button type="button" className="ico" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm({ title, text, yes, no = 'Keep it', onYes, onClose }: {
  title: string; text: string; yes: string; no?: string; onYes: () => void; onClose: () => void
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="row">
        <button type="button" className="btn quiet" onClick={onClose}>{no}</button>
        <button type="button" className="btn danger" onClick={onYes}>{yes}</button>
      </div>
    </Sheet>
  )
}

/** Choose an exercise, or type one that is not listed. With `like`, its own muscle group comes first. */
export function ExercisePicker({ title, like, onPick, onClose }: {
  title: string; like?: string; onPick: (name: string, kind: Kind) => void; onClose: () => void
}) {
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<Kind>('weight')
  const home = like && library.find((x) => sameName(x.name, like))?.group
  const text = q.trim()
  const found = library.filter((x) => !(like && sameName(x.name, like))
    && (x.name + ' ' + x.group).toLowerCase().includes(text.toLowerCase()))
  const groups = [...new Set(found.map((x) => x.group))].sort((a, b) => Number(b === home) - Number(a === home))
  const [opened, setOpened] = useState<string | undefined>(home)
  const exact = library.some((x) => sameName(x.name, text))
  // Matches come first. Typing something new shows the add button straight away.
  const own = text && !exact && (
    <div className="own">
      <div className="feel" role="group" aria-label="What to record">
        {([['weight', 'kg and reps'], ['reps', 'Reps only'], ['time', 'Seconds']] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
        ))}
      </div>
      <button type="button" className="btn" onClick={() => onPick(text, kind)}>Add “{text}”</button>
    </div>
  )
  return (
    <Sheet title={title} onClose={onClose}>
      <input id="find-exercise" className="text" type="text" placeholder="Search or type your own" aria-label="Search or type your own exercise"
        value={q} onChange={(e) => setQ(e.target.value)} />
      {!found.length && own}
      <div className="pick">
        {groups.map((g) => (
          <section key={g}>
            <button type="button" className="group" aria-expanded={!!text || opened === g} onClick={() => setOpened(opened === g ? undefined : g)}>
              <b>{g}</b><small>{found.filter((x) => x.group === g).length}</small><Icon name={text || opened === g ? 'up' : 'down'} /></button>
            {(text || opened === g) && found.filter((x) => x.group === g).map((x) => (
              <button key={x.name} type="button" onClick={() => onPick(x.name, x.kind)}>{x.name}</button>
            ))}
          </section>
        ))}
      </div>
      {found.length > 0 && own}
    </Sheet>
  )
}

export function ZoneFields({ value, onChange }: { value: number[]; onChange: (z: number[]) => void }) {
  return (
    <div className="zones">
      {zones.map((z, i) => (
        <div key={z.name} className="zone">
          <i style={{ background: `var(--z${i + 1})` }} />
          <div><b>{z.name}</b><small>{z.hint}</small></div>
          <Stepper value={value[i] || null} step={5} label={`minutes in ${z.name}`} unit="min" hint="0"
            onChange={(n) => onChange(value.map((v, j) => (j === i ? n ?? 0 : v)))} />
        </div>
      ))}
      <p className="total">Total <b>{num(sum(value))} min</b></p>
    </div>
  )
}

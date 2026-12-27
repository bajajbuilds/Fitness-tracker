import { uid } from './data'
import type { Cardio, Data, ExerciseLog, Kind, Lift, PlanDay, PlanExercise, Session, SetLog } from './types'

// ---- dates (always local, never UTC) ----
const p2 = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const today = () => dayKey(new Date())
export const toDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (key: string, n: number) => {
  const d = toDate(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
/** The Monday of the week that holds this date. */
export const weekOf = (key: string) => addDays(key, -((toDate(key).getDay() + 6) % 7))
export const shortDate = (key: string) => toDate(key).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })
export const longDate = (key: string) =>
  toDate(key).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })
export const ago = (key: string, now = today()) => {
  const days = Math.round((toDate(now).getTime() - toDate(key).getTime()) / 864e5)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  return `on ${shortDate(key)}`
}

// ---- numbers ----
export const num = (n: number) => String(Math.round(n * 100) / 100)
/** "42,5" and "42.5" both work. Blank or nonsense is null. */
export const parseNum = (s: string): number | null => {
  const t = s.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? n : null
}
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

// ---- describing sets ----
export const targetText = (e: { kind: Kind; target: string; perSide?: boolean }, sets: number) =>
  e.target
    ? `${sets} × ${e.target}${e.kind === 'time' ? ' sec' : ''}${e.perSide ? ' each leg' : ''}`
    : `${sets} ${sets === 1 ? 'set' : 'sets'}`

export const setText = (s: SetLog, kind: Kind) => {
  if (kind === 'time') return `${num(s.r ?? 0)} sec`
  if (kind === 'weight' && s.w != null) return `${num(s.w)} kg × ${num(s.r ?? 0)}`
  return `${num(s.r ?? 0)} reps`
}
/** "40 kg × 12, 12, 10" when the weight holds, or each set in full when it changes. */
export const setsText = (sets: SetLog[], kind: Kind) => {
  if (!sets.length) return ''
  const w = sets[0].w
  const reps = sets.map((s) => num(s.r ?? 0)).join(', ')
  if (kind === 'time') return `${reps} sec`
  if (sets.every((s) => s.w == null) || kind === 'reps') return `${reps} reps`
  if (sets.every((s) => s.w === w)) return `${num(w!)} kg × ${reps}`
  return sets.map((s) => setText(s, kind)).join(', ')
}

// ---- history lookups ----
const key = (name: string) => name.trim().toLowerCase()
export const sameName = (a: string, b: string) => key(a) === key(b)
export const isClass = (s: Session): s is Cardio & { minutes: number | null } => s.type === 'cardio' && s.minutes !== undefined
export const cardioMinutes = (s: Cardio) => (s.minutes !== undefined ? s.minutes ?? 0 : sum(s.zones))
export const isLift = (s: Session): s is Lift => s.type === 'lift'
export const byTime = (a: Session, b: Session) => a.date.localeCompare(b.date) || a.started - b.started

export interface Past { session: Lift; log: ExerciseLog }
/** Every time this exercise was done, oldest first, whichever day it was on. */
export const historyOf = (name: string, sessions: Session[]): Past[] =>
  sessions.filter(isLift).sort(byTime).flatMap((session) => {
    const logs = session.exercises.filter((e) => sameName(e.name, name) && e.sets.length)
    if (!logs.length) return []
    return [{ session, log: logs.length === 1 ? logs[0] : { ...logs[0], sets: logs.flatMap((l) => l.sets) } }]
  })

/** The most recent time before the given session. This is the benchmark to beat. */
export const lastTime = (name: string, sessions: Session[], before: Session): Past | undefined =>
  historyOf(name, sessions.filter((s) => s.id !== before.id && byTime(s, before) < 0)).at(-1)

// ---- building and finishing a workout ----
export const blankSet = (): SetLog => ({ w: null, r: null, done: false })
export const logFrom = (e: Omit<PlanExercise, 'id'>): ExerciseLog => ({
  id: uid(), name: e.name, kind: e.kind, target: e.target,
  ...(e.perSide ? { perSide: true } : {}),
  sets: Array.from({ length: e.sets }, blankSet),
})
export const startLift = (day: PlanDay | null, title: string): Lift => ({
  id: uid(), type: 'lift', date: today(), started: Date.now(), dayId: day?.id ?? null, title,
  minutes: null, hr: null, note: '', exercises: day ? day.exercises.map(logFrom) : [],
})

/** What a set is assumed to be until the person types something else. */
export const suggested = (log: ExerciseLog, i: number, last?: ExerciseLog): { w: number | null; r: number | null } => {
  const l = last && (last.sets[i] ?? last.sets.at(-1))
  const earlier = log.sets.slice(0, i).findLast((s) => s.w != null)
  return {
    // A weight typed today beats last time's, so changing set 1 carries down.
    w: log.kind === 'weight' ? earlier?.w ?? l?.w ?? null : null,
    r: l?.r ?? parseNum(log.target.match(/\d+/)?.[0] ?? ''),
  }
}
export const fillSet = (log: ExerciseLog, i: number, last?: ExerciseLog): SetLog => {
  const s = log.sets[i]
  const g = suggested(log, i, last)
  return { w: s.w ?? g.w, r: s.r ?? g.r, done: true }
}

/** Keep sets that were ticked or that have reps typed in. Drop everything untouched. */
export const tidy = (l: Lift): Lift => ({
  ...l,
  note: l.note.trim(),
  exercises: l.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.r != null && s.r > 0).map((s) => ({ ...s, done: true })) }))
    .filter((e) => e.sets.length),
})
/** Minutes since the start, or nothing when it was plainly left open. */
export const elapsedMinutes = (started: number, now = Date.now()) => {
  const m = Math.round((now - started) / 6e4)
  return m >= 1 && m <= 240 ? m : null
}

/** The day after the last planned one done, looping round. */
export const nextDay = (plan: PlanDay[], sessions: Session[]): PlanDay | undefined => {
  const done = sessions.filter(isLift).sort(byTime).findLast((s) => plan.some((d) => d.id === s.dayId))
  if (!done) return plan[0]
  return plan[(plan.findIndex((d) => d.id === done.dayId) + 1) % plan.length]
}

// ---- progress ----
export type Metric = 'kg' | 'reps' | 'sec'
/** Heaviest set when any weight was used, otherwise most reps or longest hold. */
export const metricOf = (past: Past[]): Metric => {
  if (past.at(-1)?.log.kind === 'time') return 'sec'
  return past.some((p) => p.log.sets.some((s) => s.w != null)) ? 'kg' : 'reps'
}
export interface Point { date: string; value: number; detail: string }
export const pointsOf = (past: Past[], metric = metricOf(past)): Point[] =>
  past.flatMap(({ session, log }) => {
    const vals = log.sets.map((s) => (metric === 'kg' ? s.w : s.r)).filter((v): v is number => v != null)
    return vals.length ? [{ date: session.date, value: Math.max(...vals), detail: setsText(log.sets, log.kind) }] : []
  })
/** One point per week: that week's best. */
export const weekly = (points: Point[]): Point[] => {
  const best = new Map<string, Point>()
  for (const p of points) {
    const w = weekOf(p.date)
    const b = best.get(w)
    if (!b || p.value > b.value) best.set(w, { ...p, date: w })
  }
  return [...best.values()]
}

export interface Change { name: string; metric: Metric; first: Point; latest: Point; best: Point; times: number; diff: number }
export const changes = (sessions: Session[]): Change[] => {
  const names = new Map<string, string>()
  for (const s of sessions.filter(isLift)) for (const e of s.exercises) names.set(key(e.name), e.name)
  return [...names.values()].flatMap((name) => {
    const past = historyOf(name, sessions)
    const metric = metricOf(past)
    const pts = pointsOf(past, metric)
    if (!pts.length) return []
    const first = pts[0], latest = pts.at(-1)!
    return [{
      name, metric, first, latest, times: pts.length, diff: latest.value - first.value,
      best: pts.reduce((a, b) => (b.value > a.value ? b : a)),
    }]
  }).sort((a, b) => b.times - a.times || a.name.localeCompare(b.name))
}

export interface Week { start: string; lifts: number; cardio: number; zones: number[]; classes: number }
/** Every week from the first to this one, with empty weeks kept so gaps show. */
export const weeks = (sessions: Session[], from: string, to = today()): Week[] => {
  const out: Week[] = []
  for (let w = weekOf(from); w <= to; w = addDays(w, 7)) {
    const inWeek = sessions.filter((s) => weekOf(s.date) === w)
    const cardio = inWeek.flatMap((s) => (s.type === 'cardio' ? [s] : []))
    out.push({
      classes: sum(cardio.filter(isClass).map(cardioMinutes)),
      start: w, lifts: inWeek.length - cardio.length, cardio: cardio.length,
      zones: [0, 1, 2, 3, 4].map((z) => sum(cardio.map((c) => c.zones[z] ?? 0))),
    })
  }
  return out
}

// ---- backup ----
export const readBackup = (text: string): Data => {
  const d = JSON.parse(text)
  const ok = d && d.version === 1 && Array.isArray(d.plan) && Array.isArray(d.sessions)
    && d.plan.every((x: PlanDay) => x.id && typeof x.name === 'string' && Array.isArray(x.exercises))
    && d.sessions.every((s: Session) => s.id && /^\d{4}-\d\d-\d\d$/.test(s.date)
      && (s.type === 'lift' ? Array.isArray(s.exercises) && s.exercises.every((e) => Array.isArray(e.sets))
        : s.type === 'cardio' && Array.isArray(s.zones)))
  if (!ok) throw new Error('Not a Gym Log backup')
  return { version: 1, plan: d.plan, sessions: d.sessions, draft: d.draft ?? null, rest: d.rest ?? 60,
    ...(d.tips === false ? { tips: false } : {}), ...(d.toured ? { toured: true } : {}),
    ...(Array.isArray(d.playlists) ? { playlists: d.playlists.filter((p: { url?: unknown }) => typeof p?.url === 'string') } : {}),
    ...(typeof d.name === 'string' && d.name ? { name: d.name.slice(0, 60) } : {}),
    ...(Array.isArray(d.removed) && d.removed.length ? { removed: d.removed.filter((x: unknown) => typeof x === 'string') } : {}) }
}

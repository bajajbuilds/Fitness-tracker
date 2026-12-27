import type { Playlist } from './music'

/** weight: kg and reps. reps: reps only. time: seconds held. */
export type Kind = 'weight' | 'reps' | 'time'
export type Feel = 1 | 2 | 3

export interface PlanExercise {
  id: string
  name: string
  kind: Kind
  sets: number
  target: string
  perSide?: boolean
}
export interface PlanDay {
  id: string
  name: string
  exercises: PlanExercise[]
}

/** r is reps, or seconds when the exercise is timed. */
export interface SetLog {
  w: number | null
  r: number | null
  done: boolean
}
export interface ExerciseLog {
  id: string
  name: string
  kind: Kind
  target: string
  perSide?: boolean
  feel?: Feel
  sets: SetLog[]
}
export interface Lift {
  id: string
  type: 'lift'
  date: string // YYYY-MM-DD, local
  started: number
  dayId: string | null
  title: string
  minutes: number | null
  hr: number | null
  feel?: Feel
  note: string
  exercises: ExerciseLog[]
}
export interface Cardio {
  id: string
  type: 'cardio'
  date: string
  started: number
  title: string
  zones: number[] // minutes in zones 1 to 5
  /** Set for a class logged by length alone, such as yoga. The zones are then all 0. */
  minutes?: number | null
  hr: number | null
  feel?: Feel
  note: string
}
export type Session = Lift | Cardio

export interface Data {
  version: 1
  plan: PlanDay[]
  sessions: Session[]
  draft: Lift | null
  rest: number
  /** Page tips are on unless switched off. */
  tips?: boolean
  toured?: boolean
  playlists?: Playlist[]
  /** What to call the person, from their profile. */
  name?: string
  /** Sessions deleted here that the account may still hold. */
  removed?: string[]
}

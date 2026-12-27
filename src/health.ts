import { cardioMinutes } from './logic'
import type { Session } from './types'

/** A website cannot write to Apple Health, so a shortcut on the phone does it. Its name must match exactly. */
export const SHORTCUT = 'Gym Log to Health'
/** Switches the Apple Health button and tour step off, for example while a new shortcut is being signed. */
export const HEALTH_READY = true
export const SHORTCUT_FILE = '/Gym%20Log%20to%20Health.shortcut'

/** Apple Health's own names for what each session is. The shortcut has one step for each. */
const types: Record<string, string> = {
  Walk: 'Walking', Treadmill: 'Walking', 'Incline Walk': 'Walking', Run: 'Running', Hike: 'Hiking', Bike: 'Cycling', Spin: 'Cycling', 'Air Bike': 'Cycling',
  'Cross-trainer': 'Elliptical', Rower: 'Rowing', 'Ski Erg': 'Cross Country Skiing', Stairs: 'Stair Climbing', Swim: 'Swimming',
  HIIT: 'High Intensity Interval Training', Boxing: 'Boxing', Dance: 'Dance',
  Yoga: 'Yoga', 'Hot Yoga': 'Yoga', 'Yin Yoga': 'Yoga', 'Mat Pilates': 'Pilates', 'Reformer Pilates': 'Pilates', Barre: 'Barre',
  Stretching: 'Flexibility', 'Tai Chi': 'Tai Chi', 'Aqua Class': 'Water Fitness',
}
export const healthType = (s: Session) => (s.type === 'lift' ? 'Traditional Strength Training' : types[s.title] ?? 'Other')
export const healthMinutes = (s: Session) => Math.round((s.type === 'lift' ? s.minutes : cardioMinutes(s)) ?? 0)

const pad = (n: number) => String(n).padStart(2, '0')
/** Local start time. Cardio is written down afterwards, so its length is taken off. */
export const healthStart = (s: Session) => {
  const t = new Date(s.started - (s.type === 'cardio' ? healthMinutes(s) * 60_000 : 0))
  return `${s.date} ${pad(t.getHours())}:${pad(t.getMinutes())}`
}
export const healthLink = (s: Session) =>
  `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${encodeURIComponent(
    JSON.stringify({ type: healthType(s), minutes: healthMinutes(s), start: healthStart(s) }))}`

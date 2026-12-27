import type { Data, Kind, PlanDay, PlanExercise } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const ex = (name: string, sets: number, target: string, kind: Kind = 'weight', perSide = false): PlanExercise => ({
  id: uid(), name, kind, sets, target, ...(perSide ? { perSide } : {}),
})

/** The three-day plan from the client's PDF. */
export const starterPlan = (): PlanDay[] => [
  {
    id: 'day-1', name: 'Upper body', exercises: [
      ex('Lat Pulldowns', 3, '12'), ex('Seated Rows', 3, '12'), ex('Shoulder Press', 3, '10'),
      ex('Lateral Raises', 3, '15'), ex('Chest Press', 3, '12'), ex('Face Pulls', 3, '15'),
      ex('Ab Crunches', 3, '15'), ex('Plank', 3, '30–45', 'time'),
    ],
  },
  {
    id: 'day-2', name: 'Lower body', exercises: [
      ex('Glute Drive', 3, '12'), ex('Leg Press', 3, '12'), ex('Romanian Deadlifts', 3, '10'),
      ex('Lying Hamstring Curls', 3, '12'), ex('Leg Extensions', 3, '12'), ex('Hip Abductors', 3, '15'),
      ex('Hip Adductors', 3, '12'), ex('Calf Raises', 3, '15'), ex('Leg Raises', 3, '12', 'reps'),
    ],
  },
  {
    id: 'day-3', name: 'Full body', exercises: [
      ex('Walking Lunges', 3, '12', 'weight', true), ex('Cable Kickbacks', 3, '12', 'weight', true),
      ex('Lat Pulldowns', 3, '12'), ex('Lateral Raises', 3, '15'), ex('Chest Press', 3, '12'),
      ex('Bicep Curls', 3, '12'), ex('Tricep Pushdowns', 3, '12'), ex('Plank', 3, '30–45', 'time'),
    ],
  },
]

export const emptyData = (): Data => ({ version: 1, plan: starterPlan(), sessions: [], draft: null, rest: 60 })

export interface LibraryItem { name: string; group: string; kind: Kind }
const group = (g: string, kind: Kind, names: string) =>
  names.split(', ').map((name): LibraryItem => ({ name, group: g, kind }))

export const library: LibraryItem[] = [
  ...group('Back', 'weight', 'Lat Pulldowns, Seated Rows, Single-arm Dumbbell Rows, Bent-over Rows, Straight-arm Pulldowns, Assisted Pull-ups'),
  ...group('Back', 'reps', 'Pull-ups, Back Extensions'),
  ...group('Shoulders', 'weight', 'Shoulder Press, Dumbbell Shoulder Press, Lateral Raises, Cable Lateral Raises, Front Raises, Face Pulls, Rear Delt Flys'),
  ...group('Chest', 'weight', 'Chest Press, Bench Press, Dumbbell Bench Press, Incline Press, Chest Flys, Cable Crossovers'),
  ...group('Chest', 'reps', 'Push-ups'),
  ...group('Arms', 'weight', 'Bicep Curls, Hammer Curls, Cable Curls, Tricep Pushdowns, Overhead Tricep Extensions'),
  ...group('Arms', 'reps', 'Bench Dips'),
  ...group('Legs', 'weight', 'Leg Press, Squats, Goblet Squats, Walking Lunges, Split Squats, Step-ups, Leg Extensions, Romanian Deadlifts, Deadlifts, Lying Hamstring Curls, Seated Hamstring Curls, Calf Raises'),
  ...group('Glutes and hips', 'weight', 'Glute Drive, Hip Thrusts, Cable Kickbacks, Hip Abductors, Hip Adductors'),
  ...group('Glutes and hips', 'reps', 'Glute Bridges'),
  ...group('Core', 'weight', 'Ab Crunches, Cable Crunches, Russian Twists'),
  ...group('Core', 'reps', 'Leg Raises, Sit-ups, Dead Bugs, Mountain Climbers'),
  ...group('Core', 'time', 'Plank, Side Plank, Hollow Hold'),
]

export const cardioTypes = ['Walk', 'Run', 'Bike', 'Cross-trainer', 'Rower', 'Stairs', 'Swim', 'Class']

export const zones = [
  { name: 'Zone 1', hint: 'Very easy, warm-up pace' },
  { name: 'Zone 2', hint: 'Easy, you can hold a chat' },
  { name: 'Zone 3', hint: 'Moderate, short sentences' },
  { name: 'Zone 4', hint: 'Hard, a few words' },
  { name: 'Zone 5', hint: 'All out, no talking' },
]

export const feels = [
  { value: 1, label: 'Easy' },
  { value: 2, label: 'Good' },
  { value: 3, label: 'Hard' },
] as const

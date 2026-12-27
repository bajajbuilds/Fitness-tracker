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
  ...group('Back', 'weight', 'Lat Pulldowns, Close-grip Lat Pulldowns, Reverse-grip Lat Pulldowns, Single-arm Lat Pulldowns, Straight-arm Pulldowns, Seated Rows, Wide-grip Seated Rows, Machine Rows, Chest-supported Rows, Single-arm Dumbbell Rows, Single-arm Cable Rows, Bent-over Rows, Pendlay Rows, T-bar Rows, Smith Machine Rows, Upright Rows, Dumbbell Pullovers, Assisted Pull-ups, Weighted Pull-ups, Rack Pulls, Shrugs, Dumbbell Shrugs'),
  ...group('Back', 'reps', 'Pull-ups, Chin-ups, Neutral-grip Pull-ups, Inverted Rows, Back Extensions, Supermans'),
  ...group('Back', 'time', 'Dead Hang'),
  ...group('Chest', 'weight', 'Chest Press, Incline Chest Press Machine, Bench Press, Incline Bench Press, Decline Bench Press, Close-grip Bench Press, Smith Machine Bench Press, Dumbbell Bench Press, Incline Dumbbell Press, Incline Press, Decline Dumbbell Press, Floor Press, Chest Flys, Incline Dumbbell Flys, Pec Deck, Cable Crossovers, Low-to-high Cable Flys, Landmine Press, Weighted Dips'),
  ...group('Chest', 'reps', 'Push-ups, Knee Push-ups, Incline Push-ups, Decline Push-ups, Diamond Push-ups, Chest Dips'),
  ...group('Shoulders', 'weight', 'Shoulder Press, Dumbbell Shoulder Press, Overhead Press, Smith Machine Shoulder Press, Arnold Press, Push Press, Lateral Raises, Cable Lateral Raises, Machine Lateral Raises, Front Raises, Cable Front Raises, Plate Front Raises, Face Pulls, Rear Delt Flys, Reverse Pec Deck, Cable Rear Delt Flys, Band Pull-aparts, Internal Rotations, External Rotations'),
  ...group('Shoulders', 'reps', 'Pike Push-ups, Handstand Push-ups'),
  ...group('Arms', 'weight', 'Bicep Curls, Barbell Curls, EZ-bar Curls, Hammer Curls, Rope Hammer Curls, Cable Curls, Incline Dumbbell Curls, Preacher Curls, Machine Curls, Concentration Curls, Spider Curls, Reverse Curls, Tricep Pushdowns, Rope Pushdowns, Overhead Tricep Extensions, Cable Overhead Extensions, Skull Crushers, Tricep Kickbacks, Machine Tricep Dips, Wrist Curls, Reverse Wrist Curls'),
  ...group('Arms', 'reps', 'Bench Dips, Tricep Dips, Close-grip Push-ups'),
  ...group('Legs', 'weight', 'Leg Press, Single-leg Press, Squats, Front Squats, Goblet Squats, Hack Squats, Smith Machine Squats, Box Squats, Sumo Squats, Pendulum Squats, Belt Squats, Walking Lunges, Reverse Lunges, Forward Lunges, Side Lunges, Curtsy Lunges, Split Squats, Bulgarian Split Squats, Step-ups, Leg Extensions, Single-leg Extensions, Deadlifts, Sumo Deadlifts, Trap Bar Deadlifts, Romanian Deadlifts, Single-leg Romanian Deadlifts, Stiff-leg Deadlifts, Good Mornings, Lying Hamstring Curls, Seated Hamstring Curls, Standing Hamstring Curls, Calf Raises, Seated Calf Raises, Leg Press Calf Raises, Tibialis Raises'),
  ...group('Legs', 'reps', 'Bodyweight Squats, Jump Squats, Pistol Squats, Nordic Curls, Swiss Ball Hamstring Curls'),
  ...group('Legs', 'time', 'Wall Sit'),
  ...group('Glutes and hips', 'weight', 'Glute Drive, Hip Thrusts, Single-leg Hip Thrusts, Smith Machine Hip Thrusts, Cable Kickbacks, Machine Glute Kickbacks, Cable Pull-throughs, Hip Abductors, Cable Hip Abductions, Hip Adductors, Cable Hip Adductions, Reverse Hyperextensions'),
  ...group('Glutes and hips', 'reps', 'Glute Bridges, Single-leg Glute Bridges, Donkey Kicks, Fire Hydrants, Clamshells, Banded Side Steps, Frog Pumps'),
  ...group('Core', 'weight', 'Ab Crunches, Cable Crunches, Russian Twists, Cable Woodchops, Pallof Press, Weighted Sit-ups, Dumbbell Side Bends'),
  ...group('Core', 'reps', 'Leg Raises, Hanging Leg Raises, Hanging Knee Raises, Captain\u2019s Chair Knee Raises, Sit-ups, Decline Sit-ups, Reverse Crunches, Bicycle Crunches, Toe Touches, Heel Taps, V-ups, Dead Bugs, Bird Dogs, Mountain Climbers, Flutter Kicks, Scissor Kicks, Ab Wheel Rollouts, Swiss Ball Crunches, Plank Shoulder Taps'),
  ...group('Core', 'time', 'Plank, Side Plank, Hollow Hold, L-sit, Bear Hold, Copenhagen Plank'),
  ...group('Full body and functional', 'weight', 'Kettlebell Swings, Kettlebell Cleans, Kettlebell Snatches, Turkish Get-ups, Thrusters, Power Cleans, Clean and Jerk, Snatches, Medicine Ball Slams, Wall Balls, Dumbbell Clean and Press, Man Makers'),
  ...group('Full body and functional', 'reps', 'Burpees, Box Jumps, Broad Jumps, Jumping Jacks, Star Jumps, High Knees, Bear Crawls, Inchworms, TRX Rows, TRX Push-ups, TRX Squats, Muscle-ups, Tyre Flips'),
  ...group('Full body and functional', 'time', 'Farmer\u2019s Carry, Suitcase Carry, Sled Push, Sled Pull, Battle Ropes, Skipping, Handstand Hold'),
  // Yoga poses are held, so they are logged in seconds.
  ...group('Yoga', 'time', 'Child\u2019s Pose, Downward Dog, Upward Dog, Cobra Pose, Sphinx Pose, Cat-Cow, Mountain Pose, Forward Fold, Halfway Lift, Low Lunge, High Lunge, Warrior 1, Warrior 2, Warrior 3, Reverse Warrior, Side Angle Pose, Triangle Pose, Half Moon Pose, Pyramid Pose, Wide-legged Forward Fold, Chair Pose, Eagle Pose, Tree Pose, Dancer Pose, Garland Pose, Goddess Pose, Yoga Plank, Yoga Side Plank, Chaturanga, Dolphin Pose, Crow Pose, Side Crow, Headstand, Forearm Stand, Yoga Handstand, Boat Pose, Bridge Pose, Wheel Pose, Camel Pose, Bow Pose, Locust Pose, Fish Pose, Shoulder Stand, Plough Pose, Pigeon Pose, Lizard Pose, Half Splits, Full Splits, Butterfly Pose, Head-to-knee Pose, Seated Forward Fold, Seated Twist, Supine Twist, Thread the Needle, Puppy Pose, Hero Pose, Happy Baby, Reclined Butterfly, Legs Up the Wall, Corpse Pose'),
  ...group('Yoga', 'reps', 'Sun Salutation A, Sun Salutation B'),
  ...group('Mat Pilates', 'reps', 'The Hundred, Roll-up, Roll-over, Single Leg Circles, Rolling Like a Ball, Single Leg Stretch, Double Leg Stretch, Single Straight Leg Stretch, Double Straight Leg Stretch, Criss Cross, Spine Stretch Forward, Open Leg Rocker, Corkscrew, Pilates Saw, Swan Dive, Single Leg Kick, Double Leg Kick, Neck Pull, Pilates Scissors, Pilates Bicycle, Shoulder Bridge, Spine Twist, Jackknife, Side Kick Front and Back, Side Kick Up and Down, Side Kick Circles, Side Leg Lifts, Pilates Teaser, Hip Circles, Swimming, Leg Pull Front, Leg Pull Back, Kneeling Side Kick, Side Bend, Boomerang, Seal, Pilates Push-up, Pelvic Curl, Chest Lift, Chest Lift with Rotation, Toe Taps, Mermaid Stretch'),
  ...group('Reformer Pilates', 'reps', 'Reformer Footwork: Toes, Reformer Footwork: Arches, Reformer Footwork: Heels, Reformer Footwork: V Position, Reformer Single-leg Footwork, Reformer Running, Reformer Calf Raises, Reformer Jumping (Jumpboard), Reformer Hundred, Reformer Coordination, Reformer Bridging, Reformer Feet in Straps: Frogs, Reformer Feet in Straps: Leg Circles, Reformer Feet in Straps: Lowers and Lifts, Reformer Short Spine, Reformer Long Spine, Reformer Overhead, Reformer Rowing, Reformer Chest Expansion, Reformer Arm Circles, Reformer Hug a Tree, Reformer Bicep Curls, Reformer Tricep Press, Reformer Pulling Straps, Reformer T Pull, Reformer Long Box Teaser, Reformer Swan, Reformer Short Box Round Back, Reformer Short Box Flat Back, Reformer Short Box Side Bend, Reformer Tree, Reformer Long Stretch, Reformer Down Stretch, Reformer Up Stretch, Reformer Elephant, Reformer Knee Stretch: Round Back, Reformer Knee Stretch: Flat Back, Reformer Knees Off, Reformer Stomach Massage, Reformer Semi-circle, Reformer Side-lying Leg Press, Reformer Side Splits, Reformer Scooter, Reformer Standing Lunges, Reformer Skating, Reformer Bear, Reformer Pike, Reformer Snake, Reformer Star, Reformer Mermaid'),
  ...group('Reformer Pilates', 'time', 'Reformer Plank, Reformer Side Plank, Reformer Splits Stretch, Reformer Hip Flexor Stretch'),
  ...group('Stretching and mobility', 'time', 'Hamstring Stretch, Quad Stretch, Hip Flexor Stretch, Calf Stretch, Glute Stretch, Groin Stretch, Chest Stretch, Lat Stretch, Shoulder Stretch, Tricep Stretch, Neck Stretch, Lower Back Stretch, Foam Rolling, Couch Stretch, 90/90 Hip Stretch, Deep Squat Hold'),
  ...group('Stretching and mobility', 'reps', 'Arm Circles, Leg Swings, Hip Openers, Thoracic Rotations, Wall Slides, Ankle Rocks, World\u2019s Greatest Stretch'),
]

export const cardioTypes = ['Walk', 'Run', 'Treadmill', 'Incline Walk', 'Hike', 'Bike', 'Spin', 'Cross-trainer', 'Rower', 'Ski Erg', 'Air Bike', 'Stairs', 'Swim', 'HIIT', 'Boxing', 'Dance', 'Sport', 'Class']
/** Whole sessions logged by length alone. Heart rate zones would only get in the way. */
export const classTypes = ['Yoga', 'Hot Yoga', 'Yin Yoga', 'Mat Pilates', 'Reformer Pilates', 'Barre', 'Stretching', 'Tai Chi', 'Aqua Class']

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

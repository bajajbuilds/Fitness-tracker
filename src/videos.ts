import { sameName } from './logic'

export interface Video { name: string; id: string; who: string }
const list = (rows: string): Video[] =>
  rows.trim().split('\n').map((r) => {
    const [name, id, who] = r.trim().split(' | ')
    return { name, id, who }
  })

/** YouTube videos, one per exercise. The name must match the exercise list. */
export const videos = list(`
  Lat Pulldowns | j9jtjL8FhPI | Erin Stern, two-time Figure Olympia champion
  Seated Rows | xQNrFHEMhI4 | Bodybuilding.com
  Shoulder Press | 3R14MnZbcpw | Colossus Fitness
  Lateral Raises | 3VcKaXpzqRo | Scott Herman
  Chest Press | n8TOta_pfr4 | Livestrong
  Face Pulls | eTCBSFlCJ_s | National Academy of Sports Medicine
  Ab Crunches | MKmrqcoCZ-M | Howcast
  Plank | pvIjsG5Svck | Children’s Hospital Colorado
  Glute Drive | txRN3YTyPlE | Bodyplex
  Leg Press | W1SD96lrudY | Jay Cutler, four-time Mr. Olympia
  Romanian Deadlifts | _oyxCn2iSjU | Jeff Nippard, natural bodybuilder and coach
  Lying Hamstring Curls | vl5nUdE9mWM | Physique Development
  Leg Extensions | KO0-I-JAi8Q | Jay Cutler, four-time Mr. Olympia
  Hip Abductors | OjI5OpV6IWA | Colossus Fitness
  Hip Adductors | MLBm7i341Rw | Colossus Fitness
  Calf Raises | SVtg-1loH4c | Colossus Fitness
  Leg Raises | JB2oyawG9KI | Livestrong
  Walking Lunges | Pbmj6xPo-Hw | Buff Dudes
  Cable Kickbacks | 5jJNfIlKTmg | Colossus Fitness
  Bicep Curls | av7-8igSXTs | Livestrong
  Tricep Pushdowns | 8WL0m0vLAPo | Livestrong
  Squats | bEv6CCg2BC8 | Jeff Nippard, natural bodybuilder and coach
  Bench Press | gRVjAtPip0Y | Buff Dudes
  Deadlifts | r4MzxtBKyNE | Men’s Health
  Hip Thrusts | xDmFkJxPzeM | Jeff Nippard, natural bodybuilder and coach
  Goblet Squats | gCESNsDsbqk | BuiltLean
  Bulgarian Split Squats | SkNsa3eBwLA | Max Euceda
  Pull-ups | eGo4IYlbE5g | Calisthenicmovement
  Push-ups | IODxDxX7oi4 | Calisthenicmovement
  Single-arm Dumbbell Rows | roCP6wCXPqo | Men’s Health
  Assisted Pull-ups | wFj808u2HWU | PureGym
  Kettlebell Swings | sSESeQAir2M | Well+Good
  Downward Dog | j97SSGsnCAQ | Yoga With Adriene
  Sun Salutation A | UPszTB6UzaA | SarahBethYoga
  Warrior 2 | 4Ejz7IgODlU | Yoga With Adriene
  Pigeon Pose | M1gEGLtF1p0 | Well+Good
  Child’s Pose | kH12QrSGedM | Baptist Health
  Bridge Pose | NnbvPeAIhmA | Yoga With Adriene
  The Hundred | UaqpuUzs1i8 | Howcast
  Roll-up | FZNwIJ03fhQ | Howcast
  Pilates Teaser | UJ5gZQSqlXo | Howcast
  Shoulder Bridge | jCSfXZToPCI | Howcast
  Reformer Footwork: Toes | eS239WhTUtY | Saran Pilates
  Reformer Elephant | LFxfm_0v24Q | Align-Pilates
  Reformer Long Stretch | UqkfgmRd1F0 | Pilatesology
  Reformer Short Spine | Gs6S79GO4-A | Jessica Valant
  Hip Flexor Stretch | DXuStgWuJV8 | Bupa Health
  Foam Rolling | aPar3wLsU9Y | Got ROM
`)

/** Longer videos of famous athletes training. */
export const champions = list(`
  Ten favourite exercises | RaO2MC_zfeM | Chris Bumstead, six-time Classic Physique Mr. Olympia
  Shaping the shoulders | BpoZdYz7L4E | Erin Stern, two-time Figure Olympia champion
  Chest and calves | zf5GJrwYGc8 | Jay Cutler, four-time Mr. Olympia
  Back workout | 2gY-tlVE56I | Jay Cutler with Eddie Hall, World’s Strongest Man 2017
`)

export const videoFor = (name: string) => videos.find((v) => sameName(v.name, name))
export const searchVideos = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to do ${name} proper form`)}`

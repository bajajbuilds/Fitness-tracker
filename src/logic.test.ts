import { describe, expect, it } from 'vitest'
import { cardioTypes, classTypes, emptyData, library, starterPlan } from './data'
import * as L from './logic'
import { readMusicLink } from './music'
import * as S from './sync'
import { champions, videos } from './videos'
import type { Cardio, Data, ExerciseLog, Lift, SetLog } from './types'

const set = (w: number | null, r: number | null, done = true): SetLog => ({ w, r, done })
const log = (name: string, sets: SetLog[], kind: ExerciseLog['kind'] = 'weight'): ExerciseLog =>
  ({ id: name, name, kind, target: '12', sets })
const lift = (date: string, exercises: ExerciseLog[], dayId: string | null = null): Lift =>
  ({ id: date + dayId, type: 'lift', date, started: 0, dayId, title: 'x', minutes: null, hr: null, note: '', exercises })
const cardio = (date: string, zones: number[]): Cardio =>
  ({ id: 'c' + date, type: 'cardio', date, started: 0, title: 'Walk', zones, hr: null, note: '' })

describe('plan', () => {
  it('holds the three days from the PDF', () => {
    expect(starterPlan().map((d) => d.exercises.length)).toEqual([8, 9, 8])
  })
  it('suggests the day after the last one, looping round', () => {
    const plan = starterPlan()
    expect(L.nextDay(plan, [])!.id).toBe('day-1')
    expect(L.nextDay(plan, [lift('2026-01-05', [], 'day-1')])!.id).toBe('day-2')
    expect(L.nextDay(plan, [lift('2026-01-09', [], 'day-3'), lift('2026-01-05', [], 'day-1')])!.id).toBe('day-1')
    expect(L.nextDay(plan, [lift('2026-01-05', [], 'day-1'), lift('2026-01-06', [])])!.id).toBe('day-2')
  })
})

describe('dates', () => {
  it('starts weeks on Monday, across month and daylight-saving edges', () => {
    expect(L.weekOf('2026-12-27')).toBe('2026-12-21')
    expect(L.weekOf('2026-12-21')).toBe('2026-12-21')
    expect(L.weekOf('2026-03-01')).toBe('2026-02-23')
    expect(L.addDays('2026-10-03', 2)).toBe('2026-10-05')
  })
})

describe('benchmarks', () => {
  const a = lift('2026-01-05', [log('Lat Pulldowns', [set(40, 12), set(40, 10)])], 'day-1')
  const b = lift('2026-01-09', [log('lat pulldowns', [set(42.5, 12)])], 'day-3')
  const now = lift('2026-01-12', [log('Lat Pulldowns', [set(null, null, false), set(null, null, false)])], 'day-1')
  it('uses the latest earlier session, even from another day', () => {
    expect(L.lastTime('Lat Pulldowns', [b, a, now], now)!.session.date).toBe('2026-01-09')
    expect(L.lastTime('Lat Pulldowns', [a, b], b)!.session.date).toBe('2026-01-05')
    expect(L.lastTime('Lat Pulldowns', [a, b], a)).toBeUndefined()
  })
  it('fills a ticked set from last time', () => {
    expect(L.fillSet(now.exercises[0], 1, a.exercises[0])).toEqual(set(40, 10))
    expect(L.fillSet(now.exercises[0], 1, b.exercises[0])).toEqual(set(42.5, 12))
  })
  it('carries a new weight down to later sets, and falls back to the target', () => {
    const e = log('Lat Pulldowns', [set(45, 8), set(null, null, false)])
    expect(L.fillSet(e, 1, a.exercises[0])).toEqual(set(45, 10))
    expect(L.fillSet({ ...e, target: '30–45' }, 1)).toEqual(set(45, 30))
  })
})

describe('finishing', () => {
  it('keeps typed or ticked sets only', () => {
    const t = L.tidy(lift('2026-01-05', [
      log('A', [set(40, 12), set(40, 12, false), set(40, null, false)]), log('B', [set(null, null, false)]),
    ]))
    expect(t.exercises).toHaveLength(1)
    expect(t.exercises[0].sets).toEqual([set(40, 12), set(40, 12)])
  })
  it('ignores a workout left open overnight', () => {
    expect(L.elapsedMinutes(0, 50 * 6e4)).toBe(50)
    expect(L.elapsedMinutes(0, 600 * 6e4)).toBeNull()
  })
})

describe('text', () => {
  it('shortens sets when the weight holds', () => {
    expect(L.setsText([set(40, 12), set(40, 10)], 'weight')).toBe('40 kg × 12, 10')
    expect(L.setsText([set(40, 12), set(42.5, 10)], 'weight')).toBe('40 kg × 12, 42.5 kg × 10')
    expect(L.setsText([set(null, 45), set(null, 30)], 'time')).toBe('45, 30 sec')
  })
  it('reads decimals with a comma and rejects junk', () => {
    expect([L.parseNum('42,5'), L.parseNum(''), L.parseNum('abc'), L.parseNum('-3')]).toEqual([42.5, null, null, null])
  })
})

describe('progress', () => {
  const s = [
    lift('2026-01-05', [log('Row', [set(30, 12), set(35, 8)]), log('Plank', [set(null, 30)], 'time')]),
    lift('2026-01-07', [log('Row', [set(37.5, 8)])]),
    lift('2026-01-14', [log('Row', [set(40, 6)]), log('Plank', [set(null, 45)], 'time')]),
    cardio('2026-01-20', [5, 30, 0, 0, 0]),
  ]
  it('measures weight for lifts and seconds for holds', () => {
    const c = L.changes(s)
    expect(c.map((x) => [x.name, x.metric, x.diff, x.times])).toEqual([['Row', 'kg', 5, 3], ['Plank', 'sec', 15, 2]])
  })
  it('takes the best of each week', () => {
    expect(L.weekly(L.pointsOf(L.historyOf('Row', s))).map((p) => [p.date, p.value]))
      .toEqual([['2026-01-05', 37.5], ['2026-01-12', 40]])
  })
  it('keeps empty weeks and adds up zones', () => {
    const w = L.weeks(s, '2026-01-05', '2026-01-30')
    expect(w.map((x) => [x.lifts, x.cardio])).toEqual([[2, 0], [1, 0], [0, 1], [0, 0]])
    expect(w[2].zones).toEqual([5, 30, 0, 0, 0])
  })
})

describe('backup', () => {
  it('round-trips and rejects other files', () => {
    const d = emptyData()
    expect(L.readBackup(JSON.stringify(d))).toEqual(d)
    expect(() => L.readBackup('{"a":1}')).toThrow()
    expect(() => L.readBackup('{"version":1,"plan":[],"sessions":[{"id":"x"}]}')).toThrow()
  })
})

describe('exercise list', () => {
  it('names each exercise once, because history is matched by name', () => {
    const names = library.map((x) => x.name.toLowerCase())
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })
  it('holds every exercise in the starting plan, recorded the same way', () => {
    for (const e of starterPlan().flatMap((d) => d.exercises)) expect(library.find((x) => x.name === e.name)?.kind).toBe(e.kind)
  })
  it('does not offer a class as cardio too', () => {
    expect(classTypes.filter((c) => cardioTypes.includes(c))).toEqual([])
  })
})

describe('classes', () => {
  it('count by length and stay out of the zones', () => {
    const yoga: Cardio = { ...cardio('2026-01-06', [0, 0, 0, 0, 0]), minutes: 45 }
    expect(L.isClass(yoga)).toBe(true)
    expect(L.cardioMinutes(yoga)).toBe(45)
    const [w] = L.weeks([yoga, cardio('2026-01-07', [0, 20, 0, 0, 0])], '2026-01-05', '2026-01-07')
    expect([w.classes, L.sum(w.zones), w.cardio]).toEqual([45, 20, 2])
    expect(L.isClass(JSON.parse(JSON.stringify(yoga)))).toBe(true)
  })
})

describe('videos', () => {
  it('belong to a listed exercise and are well formed', () => {
    expect(videos.filter((v) => !library.some((x) => x.name === v.name))).toEqual([])
    expect([...videos, ...champions].filter((v) => !/^[\w-]{11}$/.test(v.id) || !v.who)).toEqual([])
    expect(new Set(videos.map((v) => v.name)).size).toBe(videos.length)
  })
  it('cover every exercise in the starting plan', () => {
    const names = starterPlan().flatMap((d) => d.exercises.map((e) => e.name))
    expect(names.filter((n) => !videos.some((v) => v.name === n))).toEqual([])
  })
})

describe('music links', () => {
  it('knows each app and what can play inside the page', () => {
    expect(readMusicLink('https://open.spotify.com/intl-de/playlist/37i9dQZF1DX76Wlfdnj7AP?si=abc')!.embed).toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DX76Wlfdnj7AP')
    expect(readMusicLink('Listen to this: https://spotify.link/xyz')).toMatchObject({ service: 'Spotify' })
    expect(readMusicLink('https://music.apple.com/au/playlist/gym/pl.123')!.embed).toBe('https://embed.music.apple.com/au/playlist/gym/pl.123')
    expect(readMusicLink('https://music.amazon.com.au/playlists/B07')).toEqual({ service: 'Amazon Music', url: 'https://music.amazon.com.au/playlists/B07' })
    expect(readMusicLink('music.youtube.com/playlist?list=PL1')!.service).toBe('YouTube Music')
  })
  it('refuses anything else', () => {
    for (const x of ['', 'hello', 'javascript:alert(1)', 'https://evil.com/open.spotify.com/playlist/1', 'https://notspotify.com/x', 'https://open.spotify.com.evil.com/playlist/1'])
      expect(readMusicLink(x)).toBeNull()
  })
  it('survive a backup', () => {
    const d = { ...emptyData(), tips: false, toured: true, playlists: [{ id: 'a', name: 'Gym', url: 'https://spotify.link/x' }] }
    expect(L.readBackup(JSON.stringify(d))).toEqual(d)
  })
})

describe('accounts', () => {
  const lift = (id: string, note = ''): Lift => ({ id, type: 'lift', date: '2026-12-20', started: 1, dayId: 'day-1', title: 'T', minutes: 40, hr: null, note, exercises: [] })
  const online = (d: Data): S.Remote => ({ main: S.mainOf(d), sessions: Object.fromEntries(d.sessions.map((s) => [s.id, JSON.stringify(s)])) })
  const none: S.Remote = { main: null, sessions: {} }
  const ids = (d: Data) => d.sessions.map((s) => s.id).sort()

  it('keep what was logged before signing up, and send all of it', () => {
    const phone = { ...emptyData(), sessions: [lift('a'), lift('b')] }
    const out = S.merge(phone, null, none)
    expect(ids(out)).toEqual(['a', 'b'])
    const c = S.changesSince(out, S.linkTo('u', none))
    expect(Object.keys(c.set)).toEqual(['a', 'b'])
    expect(c.main).not.toBeNull()
    expect(S.nothing(S.changesSince(out, S.afterSending(S.linkTo('u', none), c)))).toBe(true)
  })
  it('join two logs without losing either', () => {
    const remote = online({ ...emptyData(), name: 'Sam', sessions: [lift('a')] })
    const out = S.merge({ ...emptyData(), sessions: [lift('b')] }, null, remote)
    expect(ids(out)).toEqual(['a', 'b'])
    expect(out.name).toBe('Sam')
    expect(out.plan).toHaveLength(3)
  })
  it('keep a day changed on either device when plans first meet', () => {
    const mine = emptyData(); mine.plan[0].name = 'Mine'
    expect(S.merge(mine, null, online(emptyData())).plan.map((d) => d.name)).toEqual(['Mine', 'Lower body', 'Full body'])
    const theirs = emptyData(); theirs.plan[0].name = 'Theirs'
    const both = S.merge(mine, null, online(theirs)).plan
    expect(both.map((d) => d.name)).toEqual(['Theirs', 'Lower body', 'Full body', 'Mine'])
    expect(new Set(both.map((d) => d.id)).size).toBe(4)
    expect(S.merge(emptyData(), null, online(theirs)).plan[0].name).toBe('Theirs')
  })
  it('follow edits and deletions made on another device', () => {
    const before = { ...emptyData(), sessions: [lift('a'), lift('b')] }
    const link = S.linkTo('u', online(before))
    const out = S.merge(before, link, online({ ...before, sessions: [lift('a', 'edited')] }))
    expect(out.sessions).toEqual([lift('a', 'edited')])
  })
  it('let an offline edit win over a deletion or an older copy', () => {
    const before = { ...emptyData(), sessions: [lift('a'), lift('b')] }
    const link = S.linkTo('u', online(before))
    const mine = { ...before, sessions: [lift('a', 'mine'), lift('b', 'mine')] }
    const out = S.merge(mine, link, online({ ...before, sessions: [lift('a')] }))
    expect(out.sessions).toEqual(mine.sessions)
  })
  it('only delete online what was deleted on purpose', () => {
    const before = { ...emptyData(), sessions: [lift('a'), lift('b')] }
    const link = S.linkTo('u', online(before))
    const lost = { ...before, sessions: [] }
    expect(S.changesSince(lost, link).del).toEqual([])
    expect(ids(S.merge(lost, link, online(before)))).toEqual(['a', 'b'])
    const removed = { ...before, sessions: [lift('b')], removed: ['a'] }
    expect(ids(S.merge(removed, link, online(before)))).toEqual(['b'])
    expect(S.changesSince(removed, link).del).toEqual(['a'])
  })
  it('ignore a broken record instead of losing the log', () => {
    const out = S.merge({ ...emptyData(), sessions: [lift('a')] }, null, { main: '{bad', sessions: { x: 'nope', y: '{}' } })
    expect(ids(out)).toEqual(['a'])
    expect(out.plan).toHaveLength(3)
  })
})

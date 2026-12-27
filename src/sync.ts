import { emptyData, starterPlan, uid as newId } from './data'
import { readBackup } from './logic'
import type { Data, PlanDay, Session } from './types'

/** What the account holds. Everything is kept as the JSON text the app wrote. */
export interface Remote { main: string | null; sessions: Record<string, string> }
/** What this device last agreed with the account, as short hashes. */
export interface Link { uid: string; main: string | null; sessions: Record<string, string> }
export interface Changes { main: string | null; set: Record<string, string>; del: string[] }

/** cyrb53: small and fast. It only has to notice a change. */
export const hash = (text: string) => {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

/** The shared part of the log apart from sessions. A workout in progress and the tips switch stay on the device. */
export const mainOf = (d: Data) =>
  JSON.stringify({ name: d.name ?? '', plan: d.plan, rest: d.rest, playlists: d.playlists ?? [] })

const readMain = (text: string, d: Data): Data => {
  try {
    const m = JSON.parse(text)
    const ok = readBackup(JSON.stringify({ version: 1, sessions: [], ...m }))
    return { ...d, plan: ok.plan, rest: ok.rest, playlists: ok.playlists, name: ok.name }
  } catch {
    return d
  }
}
const readSession = (text: string): Session | null => {
  try {
    return readBackup(JSON.stringify({ version: 1, plan: [], sessions: [JSON.parse(text)] })).sessions[0]
  } catch {
    return null
  }
}

const content = (d: PlanDay) => JSON.stringify([d.name, d.exercises.map((e) => [e.name, e.kind, e.sets, e.target, !!e.perSide])])

/** Two plans meet for the first time. The account's plan stays, and any day changed on this device is kept too. */
const joinPlans = (mine: PlanDay[], theirs: PlanDay[]) => {
  const untouched = (d: PlanDay) => starterPlan().some((s) => s.id === d.id && content(s) === content(d))
  const plan = [...theirs]
  for (const d of mine) {
    if (untouched(d) || plan.some((x) => content(x) === content(d))) continue
    const i = plan.findIndex((x) => x.id === d.id)
    if (i >= 0 && untouched(plan[i])) plan[i] = d
    else plan.push(i >= 0 ? { ...d, id: newId() } : d)
  }
  return plan
}

/**
 * Brings the account's log and this device's log together. A session is only dropped when it was
 * deleted on purpose: here (listed in `removed`), or on another device while unchanged on this one.
 */
export const merge = (local: Data, link: Link | null, remote: Remote): Data => {
  const removed = new Set(local.removed)
  const sessions = new Map<string, Session>()
  for (const s of local.sessions) {
    const known = link?.sessions[s.id]
    const unchanged = known !== undefined && known === hash(JSON.stringify(s))
    const theirs = remote.sessions[s.id]
    if (theirs === undefined) {
      if (!unchanged) sessions.set(s.id, s)
    } else sessions.set(s.id, (unchanged && readSession(theirs)) || s)
  }
  for (const [id, text] of Object.entries(remote.sessions)) {
    if (sessions.has(id) || removed.has(id)) continue
    const s = readSession(text)
    if (s) sessions.set(id, s)
  }
  let out: Data = { ...local, sessions: [...sessions.values()], removed: local.removed?.filter((id) => id in remote.sessions) }
  if (remote.main !== null) {
    if (link?.main == null) {
      const theirs = readMain(remote.main, out)
      const lists = theirs.playlists ?? []
      out = {
        ...theirs, plan: joinPlans(local.plan, theirs.plan), name: theirs.name || local.name,
        playlists: [...lists, ...(local.playlists ?? []).filter((p) => !lists.some((x) => x.url === p.url))],
      }
    } else if (link.main === hash(mainOf(local))) out = readMain(remote.main, out)
  }
  return out
}

export const linkTo = (uid: string, remote: Remote): Link => ({
  uid, main: remote.main === null ? null : hash(remote.main),
  sessions: Object.fromEntries(Object.entries(remote.sessions).map(([id, t]) => [id, hash(t)])),
})

/** What this device still has to send. */
export const changesSince = (d: Data, link: Link): Changes => {
  const main = mainOf(d)
  const set: Record<string, string> = {}
  for (const s of d.sessions) {
    const text = JSON.stringify(s)
    if (link.sessions[s.id] !== hash(text)) set[s.id] = text
  }
  return { main: link.main === hash(main) ? null : main, set, del: (d.removed ?? []).filter((id) => id in link.sessions) }
}
export const nothing = (c: Changes) => c.main === null && !c.del.length && !Object.keys(c.set).length

/** The link once those changes have reached the account. */
export const afterSending = (link: Link, c: Changes): Link => {
  const sessions = { ...link.sessions }
  for (const [id, t] of Object.entries(c.set)) sessions[id] = hash(t)
  for (const id of c.del) delete sessions[id]
  return { ...link, main: c.main === null ? link.main : hash(c.main), sessions }
}

/** An empty log for the next person on this device, keeping its own switches. */
export const cleared = (d: Data): Data => ({ ...emptyData(), ...(d.tips === false ? { tips: false } : {}), ...(d.toured ? { toured: true } : {}) })

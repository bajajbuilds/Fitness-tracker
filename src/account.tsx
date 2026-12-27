import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Person } from './cloud'
import { useStore } from './store'
import { afterSending, changesSince, cleared, linkTo, mainOf, merge, nothing, type Link } from './sync'
import type { Data } from './types'

const LINK = 'gym-log-account'
/** Anything not yet online when someone logs out waits here for their next login on this device. */
const KEPT = (uid: string) => `gym-log-kept-${uid}`
const readJson = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}
const readLink = () => readJson<Link>(LINK)
const saveLink = (l: Link) => localStorage.setItem(LINK, JSON.stringify(l))
const loadCloud = () => import('./cloud')

/** saved: all online. waiting: safe on the device, not online yet. expired: the login needs doing again. */
export type SyncState = 'saving' | 'saved' | 'waiting' | 'expired'
interface Account {
  person: Person | null
  /** True once this device belongs to an account, even before the login has been checked. */
  linked: boolean
  state: SyncState
  signUp: (name: string, email: string, password: string) => Promise<void>
  logIn: (email: string, password: string) => Promise<void>
  sendReset: (email: string) => Promise<void>
  logOut: () => Promise<void>
  remove: (password: string) => Promise<void>
}
const Ctx = createContext<Account>(null!)
export const useAccount = () => useContext(Ctx)

export function AccountProvider({ children }: { children: ReactNode }) {
  const { data, update, latest } = useStore()
  const [person, setPerson] = useState<Person | null>(null)
  const [linked, setLinked] = useState(() => !!readLink())
  const [state, setState] = useState<SyncState>('saving')
  const who = useRef<Person | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  /** Runs one at a time. Fetching is only needed when another device may have changed something. */
  const sync = (fetch: boolean) => {
    const job = queue.current.then(async () => {
      const p = who.current
      if (!p) return false
      const cloud = await loadCloud()
      let link = readLink()
      // Never send a plan before seeing the one the account already has.
      if (link?.main == null) fetch = true
      if (!fetch && link?.uid === p.uid && nothing(changesSince(latest(), link))) return true
      setState('saving')
      try {
        if (fetch || link?.uid !== p.uid) {
          const remote = await cloud.pull(p.uid)
          if (who.current?.uid !== p.uid) return false
          update((d) => merge(d, link?.uid === p.uid ? link : null, remote))
          link = linkTo(p.uid, remote)
          saveLink(link)
        }
        const changes = changesSince(latest(), link)
        if (!nothing(changes)) {
          await cloud.push(p.uid, changes)
          link = afterSending(link, changes)
          saveLink(link)
        }
        const left = new Set(Object.keys(link.sessions))
        if (latest().removed?.some((id) => !left.has(id))) update((d) => ({ ...d, removed: d.removed?.filter((id) => left.has(id)) }))
        setState('saved')
        return true
      } catch (e) {
        setState(/permission-denied|unauthenticated/.test(String((e as { code?: string }).code)) ? 'expired' : 'waiting')
        return false
      }
    })
    queue.current = job.catch(() => {})
    return job
  }

  /** Makes this device hold the right person's log before anything is sent. */
  const enter = async (p: Person, name?: string) => {
    const link = readLink()
    if (link && link.uid !== p.uid) {
      localStorage.setItem(KEPT(link.uid), JSON.stringify({ data: latest(), link }))
      update(cleared)
      localStorage.removeItem(LINK)
    }
    const kept = readJson<{ data: Data; link: Link }>(KEPT(p.uid))
    if (kept && link?.uid !== p.uid) {
      update((d) => ({
        ...kept.data, draft: d.draft ?? kept.data.draft,
        sessions: [...kept.data.sessions, ...d.sessions.filter((s) => !kept.data.sessions.some((k) => k.id === s.id))],
      }))
      saveLink(kept.link)
    }
    localStorage.removeItem(KEPT(p.uid))
    // Remembered before the first sync, so a lost signal here does not look like being logged out.
    if (readLink()?.uid !== p.uid) saveLink({ uid: p.uid, main: null, sessions: {} })
    if (name) update((d) => ({ ...d, name }))
    who.current = p
    // The app opens once their log has arrived, so nobody is greeted as new by mistake.
    await sync(true)
    setPerson(p)
    setLinked(true)
  }

  // Someone already logged in: check with the account when the app opens, comes back or gets a signal.
  useEffect(() => {
    if (!linked) return
    let stop = () => {}, gone = false
    loadCloud().then((c) => {
      if (gone) return
      stop = c.watch((p) => {
        if (who.current?.uid === p?.uid && p) return
        if (p && readLink()?.uid === p.uid) { who.current = p; setPerson(p); sync(true) }
        else if (!p && readLink()) { who.current = null; setPerson(null); setState('expired') }
      })
    }).catch(() => setState('waiting'))
    const back = () => { if (document.visibilityState === 'visible' && who.current) sync(true) }
    addEventListener('online', back)
    document.addEventListener('visibilitychange', back)
    return () => { gone = true; stop(); removeEventListener('online', back); document.removeEventListener('visibilitychange', back) }
  }, [linked])

  // Send changes shortly after they are made. Ticking sets in a workout does not count until it is finished.
  const main = mainOf(data)
  useEffect(() => {
    if (!who.current) return
    const t = setTimeout(() => sync(false), 1200)
    return () => clearTimeout(t)
  }, [data.sessions, data.removed, main])

  return (
    <Ctx.Provider value={{
      person, linked, state,
      signUp: async (name, email, password) => enter(await (await loadCloud()).signUp(email, password), name),
      logIn: async (email, password) => enter(await (await loadCloud()).logIn(email, password)),
      sendReset: async (email) => (await loadCloud()).sendReset(email),
      logOut: async () => {
        const p = who.current
        const cloud = await loadCloud()
        const sent = p ? await sync(false) : false
        const link = readLink()
        if (link && (!sent || latest().draft)) localStorage.setItem(KEPT(link.uid), JSON.stringify({ data: latest(), link }))
        who.current = null
        localStorage.removeItem(LINK)
        await cloud.logOut()
        update(cleared)
        setPerson(null)
        setLinked(false)
      },
      remove: async (password) => {
        await (await loadCloud()).removeAccount(password)
        who.current = null
        localStorage.removeItem(LINK)
        setPerson(null)
        setLinked(false)
      },
    }}>
      {children}
    </Ctx.Provider>
  )
}

/** Firebase's error codes, in words that say what to do. */
export const problem = (e: unknown) => {
  const code = String((e as { code?: string })?.code ?? '')
  if (/email-already-in-use/.test(code)) return 'There is already an account with that email. Log in instead.'
  if (/invalid-credential|wrong-password|user-not-found/.test(code)) return 'That email and password do not match. Check both, or tap Forgot password.'
  if (/invalid-email/.test(code)) return 'That email does not look right. Check it for typing mistakes.'
  if (/weak-password|password-does-not-meet/.test(code)) return 'Choose a longer password, at least 8 characters.'
  if (/too-many-requests/.test(code)) return 'Too many tries. Wait a few minutes, then try again.'
  if (/network|unavailable/.test(code) || !navigator.onLine) return 'No connection. Check your signal and try again.'
  return 'That did not work. Try again in a moment.'
}

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { emptyData } from './data'
import { readBackup } from './logic'
import type { Data, Session } from './types'

const KEY = 'gym-log'

const load = (): Data => {
  const raw = localStorage.getItem(KEY)
  if (!raw) return emptyData()
  try {
    return readBackup(raw)
  } catch {
    // Never write over data we could not read: keep a copy before starting fresh.
    localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw)
    return emptyData()
  }
}

interface Store {
  data: Data
  saveFailed: boolean
  /** The newest log, readable between renders. */
  latest: () => Data
  update: (fn: (d: Data) => Data) => void
  saveSession: (s: Session) => void
  removeSession: (id: string) => void
}
const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(load)
  const [saveFailed, setSaveFailed] = useState(false)
  const now = useRef(data)
  const show = (d: Data) => { now.current = d; setData(d) }
  // Saved straight away, so syncing never gets ahead of what is stored on the device.
  const update = (fn: (d: Data) => Data) => {
    const next = fn(now.current)
    if (next === now.current) return
    show(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  useEffect(() => {
    // Ask the browser not to clear the log when the phone runs low on space.
    navigator.storage?.persist?.().catch(() => {})
    // Two open tabs must not overwrite each other.
    const sync = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) show(readBackup(e.newValue))
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])

  return (
    <Ctx.Provider value={{
      data, saveFailed, update, latest: () => now.current,
      saveSession: (s) => update((d) => ({ ...d, sessions: [...d.sessions.filter((x) => x.id !== s.id), s] })),
      removeSession: (id) => update((d) => ({
        ...d, sessions: d.sessions.filter((x) => x.id !== id), removed: [...(d.removed ?? []).filter((x) => x !== id), id],
      })),
    }}>
      {children}
    </Ctx.Provider>
  )
}

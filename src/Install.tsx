import { useEffect, useState } from 'react'

interface InstallEvent extends Event { prompt: () => Promise<unknown> }
let waiting: InstallEvent | null = null
const listeners = new Set<() => void>()
// Chrome fires this once, often before React has drawn anything, so catch it at load.
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  waiting = e as InstallEvent
  listeners.forEach((f) => f())
})

const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
/** Shortcuts can write to Apple Health on an iPhone or iPad. */
export const isIPhone = isApple
const HIDE = 'gym-log-hide-install'

/** How to put the app on the home screen. Safari has no install button, so it gets the steps. */
export function Install({ dismissable }: { dismissable?: boolean }) {
  const [, redraw] = useState(0)
  const [hidden, setHidden] = useState(() => !!dismissable && localStorage.getItem(HIDE) === '1')
  useEffect(() => {
    const f = () => redraw((n) => n + 1)
    listeners.add(f)
    return () => { listeners.delete(f) }
  }, [])
  if (hidden || installed() || (!waiting && !isApple)) return null
  return (
    <section className="install">
      <h2>Put Gym Log on your home screen</h2>
      {waiting
        ? <p>It opens like any other app and works without a signal.</p>
        : <p>In Safari, tap Share, then Add to Home Screen. Then log in there with the same email, and your workouts will be waiting.</p>}
      <div className="install-row">
        {waiting && <button type="button" className="btn small" onClick={async () => { await waiting?.prompt(); waiting = null; redraw((n) => n + 1) }}>Install</button>}
        {dismissable && <button type="button" className="btn small quiet" onClick={() => { localStorage.setItem(HIDE, '1'); setHidden(true) }}>Not now</button>}
      </div>
    </section>
  )
}

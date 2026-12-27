import { useState } from 'react'
import { HEALTH_READY, healthLink, healthMinutes, SHORTCUT, SHORTCUT_FILE } from './health'
import { isIPhone } from './Install'
import type { Session } from './types'
import { Icon, Sheet } from './ui'

const READY = 'gym-log-health-ready', SENT = 'gym-log-health-sent'
const sentIds = (): string[] => { try { return JSON.parse(localStorage.getItem(SENT) ?? '[]') } catch { return [] } }

/** On a finished session, iPhone only: hands it to the shortcut that writes it into Apple Health. */
export function HealthButton({ session }: { session: Session }) {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(() => sentIds().includes(session.id))
  if (!isIPhone || !HEALTH_READY) return null
  const minutes = healthMinutes(session)
  const send = () => {
    localStorage.setItem(READY, '1')
    localStorage.setItem(SENT, JSON.stringify([...new Set([...sentIds(), session.id])].slice(-300)))
    setSent(true)
    setOpen(false)
    location.href = healthLink(session)
  }
  return (
    <section className="health">
      <button type="button" className="btn quiet wide" disabled={!minutes}
        onClick={() => (localStorage.getItem(READY) === '1' && !sent ? send() : setOpen(true))}>
        <Icon name="heart" />{sent ? 'Sent to Apple Health' : 'Save to Apple Health'}</button>
      {!minutes && <p className="soft">Tap Edit and add a length first. Apple Health needs one.</p>}
      {open && (
        <Sheet title={sent ? 'Send it again?' : 'Save to Apple Health'} onClose={() => setOpen(false)}>
          {sent && <p>This one was already sent. Sending it again adds a second copy in Apple Health.</p>}
          <ol className="steps">
            <li><b>Add the shortcut</b><span>Only needed once. Open the file, then tap Add Shortcut. Keep the name “{SHORTCUT}”.</span>
              <a className="btn small quiet" href={SHORTCUT_FILE} target="_blank" rel="noreferrer">Get the shortcut</a></li>
            <li><b>Save this workout</b><span>Shortcuts opens. The first time, tap Allow when it asks about Health.</span>
              <button type="button" className="btn small" onClick={send}>{sent ? 'Send again' : 'Save this workout'}</button></li>
          </ol>
          <p className="soft">Did you also record this on your Apple Watch? Then skip this, or it will be counted twice.</p>
        </Sheet>
      )}
    </section>
  )
}

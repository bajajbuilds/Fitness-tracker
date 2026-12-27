import { useState, type FormEvent } from 'react'
import { problem, useAccount } from '../account'
import { useStore } from '../store'
import { Confirm, go, Icon, Sheet } from '../ui'

const WELCOMED = 'gym-log-welcomed'
export const welcomed = () => localStorage.getItem(WELCOMED) === '1'

function AuthForm({ first, onDone }: { first: 'join' | 'login'; onDone: () => void }) {
  const { signUp, logIn, sendReset } = useAccount()
  const [mode, setMode] = useState(first)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const join = mode === 'join'
  const run = async (work: () => Promise<void>) => {
    setBusy(true); setError(''); setNote('')
    try { await work() } catch (e) { setError(problem(e)) }
    setBusy(false)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your email address.')
    if (join && password.length < 8) return setError('Choose a password with at least 8 characters.')
    if (!password) return setError('Enter your password.')
    run(async () => {
      await (join ? signUp(name.trim(), email.trim(), password) : logIn(email.trim(), password))
      onDone()
    })
  }
  const forgot = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your email above first, then tap Forgot password.')
    run(async () => {
      await sendReset(email.trim())
      setNote('If that email has an account, a link to choose a new password is on its way. Check your junk mail too.')
    })
  }
  return (
    <form className="auth" onSubmit={submit} noValidate>
      <div className="feel" role="group" aria-label="New or returning">
        <button type="button" aria-pressed={join} onClick={() => { setMode('join'); setError('') }}>Create account</button>
        <button type="button" aria-pressed={!join} onClick={() => { setMode('login'); setError('') }}>Log in</button>
      </div>
      {join && <label htmlFor="auth-name"><span>First name <small>optional</small></span>
        <input id="auth-name" className="text" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <label htmlFor="auth-email"><span>Email</span>
        <input id="auth-email" className="text" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label htmlFor="auth-password"><span>Password {join && <small>at least 8 characters</small>}</span>
        <input id="auth-password" className="text" type={show ? 'text' : 'password'} autoComplete={join ? 'new-password' : 'current-password'} autoCapitalize="none" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <div className="auth-row">
        <button type="button" className="link" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>
        {!join && <button type="button" className="link" disabled={busy} onClick={forgot}>Forgot password</button>}
      </div>
      {error && <p className="bad" role="alert">{error}</p>}
      <p role="status">{note}</p>
      <button type="submit" className="btn wide" disabled={busy}>{busy ? 'One moment' : join ? 'Create account' : 'Log in'}</button>
    </form>
  )
}

/** The first thing a new person sees. It can be skipped, and comes back under Profile. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const n = useStore().data.sessions.length
  const done = () => { localStorage.setItem(WELCOMED, '1'); onDone() }
  return (
    <main className="welcome">
      <h1>{n ? 'Keep your log safe' : 'Welcome to Gym Log'}</h1>
      <p>{n
        ? `Create an account and the ${n === 1 ? 'session' : `${n} sessions`} on this phone will be saved to it. Log in on any phone or computer to see them.`
        : 'Create an account so your workouts are saved and you can see them on any phone or computer.'}</p>
      <AuthForm first="join" onDone={done} />
      <button type="button" className="link" onClick={done}>Use without an account</button>
    </main>
  )
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const { remove } = useAccount()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <form className="auth" onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true); setError('')
        try { await remove(password); onClose() } catch (x) { setError(problem(x)); setBusy(false) }
      }}>
        <p>Your login and your online log are deleted for good. The workouts on this phone stay here.</p>
        <label htmlFor="delete-password"><span>Your password</span>
          <input id="delete-password" className="text" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="bad" role="alert">{error}</p>}
        <div className="row">
          <button type="button" className="btn quiet" onClick={onClose}>Keep it</button>
          <button type="submit" className="btn danger" disabled={!password || busy}>Delete account</button>
        </div>
      </form>
    </Sheet>
  )
}

const states = {
  saving: 'Saving to your account',
  saved: 'Everything is saved to your account',
  waiting: 'Saved on this phone. It will go to your account when there is a signal.',
  expired: 'Log in again to keep saving to your account.',
}

export function Profile() {
  const { data, update } = useStore()
  const { person, linked, state, sendReset, logOut } = useAccount()
  const [asking, setAsking] = useState<'out' | 'delete' | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const bar = (
    <div className="bar">
      <button type="button" className="ico" aria-label="Back" onClick={() => go('/')}><Icon name="back" /></button>
      <div><h1>{person && data.name ? data.name : 'Profile'}</h1>{person && <p>{person.email}</p>}</div>
    </div>
  )
  if (!person) return (
    <main className="profile">
      {bar}
      {linked && state !== 'expired' ? <p className="soft">Opening your account</p> : <>
        <p>{linked ? states.expired : 'With an account your workouts are saved online, and you can see them on any phone or computer.'}</p>
        <AuthForm first={linked ? 'login' : 'join'} onDone={() => {}} />
      </>}
    </main>
  )
  const count = data.sessions.length
  return (
    <main className="profile">
      {bar}
      <p className={`sync ${state}`} role="status"><i />{states[state]}</p>
      <div className="fields">
        <label className="field" htmlFor="profile-name"><span>First name</span>
          <input id="profile-name" className="text" autoComplete="given-name" maxLength={60} value={data.name ?? ''} onChange={(e) => { const name = e.target.value; update((d) => ({ ...d, name })) }} /></label>
        <div className="field"><span>Logged so far</span><b>{count} {count === 1 ? 'session' : 'sessions'}</b></div>
        <div className="field"><span>Member since</span><b>{new Date(person.since).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
      </div>
      <button type="button" className="btn quiet wide" disabled={busy} onClick={async () => {
        setBusy(true)
        try { await sendReset(person.email); setNote('A link to choose a new password is on its way. Check your junk mail too.') } catch (e) { setNote(problem(e)) }
        setBusy(false)
      }}>Change password</button>
      <p role="status">{note}</p>
      <button type="button" className="btn quiet wide" onClick={() => setAsking('out')}>Log out</button>
      <button type="button" className="link danger" onClick={() => setAsking('delete')}>Delete account</button>
      {asking === 'out' && <Confirm title="Log out?" text={state === 'saved'
        ? 'Your workouts leave this phone but stay in your account. Log in to see them again.'
        : 'Some changes are not in your account yet. They will wait on this phone until you log in here again.'} yes="Log out"
        no="Stay logged in" onClose={() => setAsking(null)} onYes={async () => { setAsking(null); await logOut(); go('/') }} />}
      {asking === 'delete' && <DeleteAccount onClose={() => setAsking(null)} />}
    </main>
  )
}

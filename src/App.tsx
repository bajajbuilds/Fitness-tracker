import { useEffect, useState } from 'react'
import { CardioForm } from './screens/Cardio'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { Music } from './screens/Music'
import { Plan } from './screens/Plan'
import { Profile, Welcome, welcomed } from './screens/Profile'
import { Progress } from './screens/Progress'
import { EditSession, SessionView } from './screens/Session'
import { Videos } from './screens/Videos'
import { Workout } from './screens/Workout'
import { useAccount } from './account'
import { useStore } from './store'
import { Icon } from './ui'

const tabs = [
  { path: '/', label: 'Workout', icon: 'workout' }, { path: '/progress', label: 'Progress', icon: 'progress' },
  { path: '/history', label: 'History', icon: 'history' }, { path: '/videos', label: 'Videos', icon: 'videos' },
  { path: '/music', label: 'Music', icon: 'music' }, { path: '/plan', label: 'Plan', icon: 'plan' },
]
const read = () => location.hash.slice(1) || '/'

export function App() {
  const { saveFailed } = useStore()
  const { linked } = useAccount()
  const [greeting, setGreeting] = useState(() => !welcomed())
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => { setPath(read()); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  // Once opened, Music stays loaded so its player is not cut off by changing tabs.
  const [musicOpened, setMusicOpened] = useState(false)
  if (path === '/music' && !musicOpened) setMusicOpened(true)
  const [, page, id] = path.split('/')
  const tab = page === 'session' || page === 'edit' ? '/history' : page === 'log' || page === 'cardio' || page === 'profile' ? '/' : path
  if (greeting && !linked && path === '/') return <Welcome onDone={() => setGreeting(false)} />
  return (
    <>
      {saveFailed && <p className="alert" role="alert">This device is not letting the app save. Free up some space, or turn off private browsing.</p>}
      {page === 'log' ? <Workout /> : page === 'cardio' ? <CardioForm /> : page === 'progress' ? <Progress />
        : page === 'history' ? <History /> : page === 'videos' ? <Videos /> : page === 'music' ? null : page === 'plan' ? <Plan />
        : page === 'profile' ? <Profile />
        : page === 'session' ? <SessionView key={id} id={id} /> : page === 'edit' ? <EditSession key={id} id={id} /> : <Home />}
      {musicOpened && <Music hidden={page !== 'music'} />}
      <nav aria-label="Main">
        {tabs.map((t) => <a key={t.path} href={`#${t.path}`} aria-current={tab === t.path ? 'page' : undefined}><Icon name={t.icon} />{t.label}</a>)}
      </nav>
    </>
  )
}

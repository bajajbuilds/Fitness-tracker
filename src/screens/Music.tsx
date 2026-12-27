import { useState } from 'react'
import { uid } from '../data'
import { musicApps, readMusicLink } from '../music'
import { useStore } from '../store'
import { Icon, Tip } from '../ui'

/** Stays on the page while other tabs are open, so the player here keeps going. */
export function Music({ hidden }: { hidden: boolean }) {
  const { data, update } = useStore()
  const [link, setLink] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [here, setHere] = useState<string | null>(null)
  const playlists = data.playlists ?? []
  const add = () => {
    const m = readMusicLink(link)
    if (!m) return setError('Paste a link from Spotify, Amazon Music, Apple Music or YouTube Music.')
    update((d) => ({ ...d, playlists: [...(d.playlists ?? []), { id: uid(), name: name.trim() || `${m.service} playlist`, url: m.url }] }))
    setLink(''); setName(''); setError('')
  }
  return (
    <main className="music" hidden={hidden}>
      <h1>Music</h1>
      <Tip>In your music app, open a playlist, tap Share, then Copy link. Paste it here once and it stays for every workout.</Tip>
      {playlists.map((p) => {
        const m = readMusicLink(p.url)
        if (!m) return null
        return (
          <article key={p.id} className="tune">
            <header><div><b>{p.name}</b><small>{m.service}</small></div>
              <button type="button" className="ico" aria-label={`Remove ${p.name}`} onClick={() => {
                if (here === p.id) setHere(null)
                update((d) => ({ ...d, playlists: d.playlists?.filter((x) => x.id !== p.id) }))
              }}><Icon name="close" /></button></header>
            <div className={m.embed ? 'row' : ''}>
              <a className="btn" href={m.url} target="_blank" rel="noopener noreferrer">Open {m.service}</a>
              {m.embed && <button type="button" className="btn quiet" onClick={() => setHere(here === p.id ? null : p.id)}>{here === p.id ? 'Close player' : 'Play here'}</button>}
            </div>
            {here === p.id && m.embed && <>
              <iframe title={`${p.name} on ${m.service}`} src={m.embed} height={m.height} loading="lazy"
                allow="autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture" />
              <p className="soft">Hearing only short clips? {m.service} limits its player inside other apps, mostly on phones. Open {m.service} for full songs.</p>
            </>}
          </article>
        )
      })}
      <form className="add-tune" onSubmit={(e) => { e.preventDefault(); add() }}>
        <h2>Add a playlist</h2>
        <label htmlFor="tune-link">Link</label>
        <input id="tune-link" className="text" type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="Paste a playlist link" value={link}
          onChange={(e) => { setLink(e.target.value); setError('') }} />
        <label htmlFor="tune-name">Name <small>optional</small></label>
        <input id="tune-name" className="text" type="text" placeholder="Leg day" value={name} onChange={(e) => setName(e.target.value)} />
        <p role="alert" className="bad">{error}</p>
        <button type="submit" className="btn wide" disabled={!link.trim()}>Save playlist</button>
      </form>
      <h2>Or just open your app</h2>
      <div className="chips">{musicApps.map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a>)}</div>
      <p className="soft">No password is needed here. You stay signed in inside your own music app, and it keeps playing while you log.</p>
    </main>
  )
}

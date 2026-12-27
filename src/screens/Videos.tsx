import { useState } from 'react'
import { library } from '../data'
import { sameName } from '../logic'
import { useStore } from '../store'
import { Icon, Sheet, Tip } from '../ui'
import { champions, searchVideos, videoFor, type Video } from '../videos'

export function VideoSheet({ video, onClose }: { video: Video; onClose: () => void }) {
  return (
    <Sheet title={video.name} onClose={onClose}>
      <div className="frame">
        <iframe title={`${video.name}, ${video.who}`} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <p className="who-line">{video.who}</p>
      <div className="row">
        <a className="btn quiet" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">Open in YouTube</a>
        <a className="btn quiet" href={searchVideos(video.name)} target="_blank" rel="noopener noreferrer">More like this</a>
      </div>
    </Sheet>
  )
}

/** Plays our pick for the exercise, or looks it up on YouTube when there is none. */
export function HowTo({ name }: { name: string }) {
  const [open, setOpen] = useState(false)
  const video = videoFor(name)
  if (!video) return <a href={searchVideos(name)} target="_blank" rel="noopener noreferrer">How to</a>
  return <>
    <button type="button" onClick={() => setOpen(true)}>How to</button>
    {open && <VideoSheet video={video} onClose={() => setOpen(false)} />}
  </>
}

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`

function Row({ name, onPlay }: { name: string; onPlay: (v: Video) => void }) {
  const v = videoFor(name)
  return v ? (
    <button type="button" className="video" onClick={() => onPlay(v)}>
      <span className="pic"><img src={thumb(v.id)} alt="" loading="lazy" /><Icon name="play" /></span>
      <span><b>{name}</b><small>{v.who}</small></span>
    </button>
  ) : (
    <a className="video" href={searchVideos(name)} target="_blank" rel="noopener noreferrer"><span><b>{name}</b><small>Look it up on YouTube</small></span></a>
  )
}

export function Videos() {
  const { data } = useStore()
  const [q, setQ] = useState('')
  const [playing, setPlaying] = useState<Video | null>(null)
  const [opened, setOpened] = useState<string | null>(null)
  const text = q.trim().toLowerCase()
  const planned = data.plan.flatMap((d) => d.exercises.map((e) => e.name)).filter((n, i, a) => a.findIndex((x) => sameName(x, n)) === i)
  const groups = [
    { title: 'In your plan', names: planned },
    // Ones with a chosen video come first in each group.
    ...[...new Set(library.map((x) => x.group))].map((g) => ({
      title: g, names: library.filter((x) => x.group === g).map((x) => x.name).sort((a, b) => Number(!!videoFor(b)) - Number(!!videoFor(a))),
    })),
  ]
  const found = library.filter((x) => `${x.name} ${x.group}`.toLowerCase().includes(text)).map((x) => x.name)
    .sort((a, b) => Number(!!videoFor(b)) - Number(!!videoFor(a)))
  return (
    <main className="videos">
      <h1>How to do it</h1>
      <Tip>Tap an exercise to watch it done properly. Ones without a picture open a YouTube search. You need a signal to watch.</Tip>
      <input id="find-video" className="text" type="text" placeholder="Search exercises" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
      {text ? (
        <section>{found.map((n) => <Row key={n} name={n} onPlay={setPlaying} />)}
          {!found.length && <a className="btn quiet wide" href={searchVideos(q.trim())} target="_blank" rel="noopener noreferrer">Search YouTube for “{q.trim()}”</a>}</section>
      ) : <>
        <section>
          <h2>Train with the champions</h2>
          <div className="champs">
            {champions.map((v) => (
              <button key={v.id} type="button" onClick={() => setPlaying(v)}>
                <span className="pic"><img src={thumb(v.id)} alt="" loading="lazy" /><Icon name="play" /></span><b>{v.name}</b><small>{v.who}</small>
              </button>
            ))}
          </div>
        </section>
        <section className="pick">
          <h2>By exercise</h2>
          {groups.map((g) => (
            <div key={g.title}>
              <button type="button" className="group" aria-expanded={opened === g.title} onClick={() => setOpened(opened === g.title ? null : g.title)}>
                <b>{g.title}</b><small>{g.names.length}</small><Icon name={opened === g.title ? 'up' : 'down'} /></button>
              {opened === g.title && g.names.map((n) => <Row key={n} name={n} onPlay={setPlaying} />)}
            </div>
          ))}
        </section>
      </>}
      <p className="soft">Videos are on YouTube and belong to the people who made them.</p>
      {playing && <VideoSheet video={playing} onClose={() => setPlaying(null)} />}
    </main>
  )
}

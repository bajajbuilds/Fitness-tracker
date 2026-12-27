export interface Playlist { id: string; name: string; url: string }
export interface MusicLink { service: string; url: string; embed?: string; height?: number }

const is = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

/** Works out which music app a pasted link belongs to. Anything unknown is refused. */
export const readMusicLink = (text: string): MusicLink | null => {
  // Phones often share a sentence with the link inside it.
  const found = text.match(/https?:\/\/\S+/i)?.[0] ?? (/^[\w.-]+\.\w+\/\S+$/.test(text.trim()) ? `https://${text.trim()}` : null)
  if (!found) return null
  let u: URL
  try { u = new URL(found) } catch { return null }
  u.protocol = 'https:'
  const h = u.hostname.toLowerCase()
  const url = u.href
  if (h === 'open.spotify.com' || h === 'play.spotify.com') {
    const m = u.pathname.match(/\/(playlist|album|track|artist|show|episode)\/([A-Za-z0-9]+)/)
    return m ? { service: 'Spotify', url, embed: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, height: 352 } : { service: 'Spotify', url }
  }
  if (is(h, 'spotify.link') || is(h, 'spotify.com')) return { service: 'Spotify', url }
  if (h === 'music.apple.com') {
    const ok = /\/(playlist|album|station)\//.test(u.pathname)
    return { service: 'Apple Music', url, ...(ok ? { embed: `https://embed.music.apple.com${u.pathname}${u.search}`, height: 450 } : {}) }
  }
  if (/^music\.amazon\.(com|com\.au|co\.uk|in|ca|de|fr|it|es|co\.jp|com\.br|com\.mx)$/.test(h)) return { service: 'Amazon Music', url }
  if (h === 'music.youtube.com' || is(h, 'youtube.com') || h === 'youtu.be') return { service: 'YouTube Music', url }
  return null
}

export const musicApps = [
  { name: 'Spotify', url: 'https://open.spotify.com/' },
  { name: 'Amazon Music', url: 'https://music.amazon.com/' },
  { name: 'Apple Music', url: 'https://music.apple.com/' },
  { name: 'YouTube Music', url: 'https://music.youtube.com/' },
]

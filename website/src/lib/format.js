// Small text helpers.
export function timeAgo(date) {
  const s = Math.max(1, (Date.now() - new Date(date)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  if (s < 604800) return `${Math.floor(s / 86400)}d`
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: new Date(date).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

export const fullDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

export const roleLabel = (roles = []) =>
  roles.length === 2 ? 'Founder · Builder' : roles[0] === 'founder' ? 'Founder' : roles[0] === 'builder' ? 'Builder' : ''

// Props for an <img>: the picture in the size it is shown (sharp on phone screens) instead of the full upload, as the
// lightest format the browser knows. If Cloudinary can't make it, the original. Without a width: a photo in the feed.
export function sized(url = '', size = 0) {
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\//.test(url) || /\.gif$/i.test(url)) return { src: url }
  const px = size <= 48 ? 96 : 240 // two sizes only, so each picture is made once or twice
  const to = size ? `c_fill,w_${px},h_${px}` : 'c_limit,w_1280'
  return { src: url.replace('/upload/', `/upload/${to},f_auto,q_auto/`), onError: (e) => { if (e.currentTarget.src !== url) e.currentTarget.src = url } }
}

export const STAGES = { idea: 'Idea', prototype: 'Prototype', launched: 'Launched' }
export const TYPE_LABEL = { post: 'Post', question: 'Question', article: 'Article' }

export const readingMinutes = (text = '') => Math.max(1, Math.round(text.split(/\s+/).length / 220))

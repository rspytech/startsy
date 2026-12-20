// Same as website/src/lib/format.js.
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

export const STAGES = { idea: 'Idea', prototype: 'Prototype', launched: 'Launched' }
export const TYPE_LABEL = { post: 'Post', question: 'Question', article: 'Article' }

export const readingMinutes = (text = '') => Math.max(1, Math.round(text.split(/\s+/).length / 220))

// A photo from our picture host (Cloudinary) at the size the phone needs, so feeds load fast on mobile data.
// Any other address is returned as it is.
export const sized = (url, width) => String(url || "").replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/, `$1w_${width},c_limit,q_auto,f_auto/`);

// startsy world: telling others. A post on startsy with the pixel picture of the startup (founder, 2026-12-25: "he should have an
// option of posting it in startsy app with a default image of pixel form of his startup, I have opened a startup like linkedin"),
// or the phone's own way of sharing.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITY, clock } from '../../../web-backend/src/world/engine.js'
import { ROUNDS, STAGES } from '../../../web-backend/src/world/path.js'
import { api } from '../lib/api'
import { pictureOf } from './art/picture'
import { words } from './format'

const SITE = 'https://www.startsy.in'
export const invite = (username) => `${SITE}/world${username ? `?by=${username}` : ''}`
export const addressOf = (username) => (username ? `${SITE}/world/s/${username}` : invite())
export function saying(s, what) { // the words of a post; they can be changed before it is posted
  const b = BUSINESSES[s.biz], where = CITY[s.city].name
  if (what === 'raise') { const [sum] = s.rounds.at(-1); return `${s.name} has closed its ${ROUNDS[s.rounds.length - 1].name} in startsy world: ${words(sum)} on day ${clock(s.t).day}. Who builds next to me?` }
  if (what === 'exit') return s.over.how === 'ipo' ? `${s.name} is on the stock exchange of startsy world. It took ${s.over.day} days from the first customer to the bell.` : `I have sold ${s.name} in startsy world for ${words(s.over.value)}. The next one is already in my head.`
  if (what === 'stage') return `${s.name} has reached a new stage in startsy world: ${STAGES[s.stage].name}. ${s.at.length > 1 ? `We are in ${s.at.length} cities now.` : `It all started in ${where}.`}`
  return `I have opened a startup: ${s.name}, ${/^[aeiou]/i.test(b.name) ? 'an' : 'a'} ${b.name[0] === 'A' && b.name[1] === 'I' ? b.name : b.name[0].toLowerCase() + b.name.slice(1)} in ${where}. Come and have a look, and open your own next door.`
}
export async function post(s, what, username, text = saying(s, what)) {
  const form = new FormData()
  form.append('image', new File([await pictureOf(s, what)], 'startup.png', { type: 'image/png' }))
  const { url } = await api('/uploads/image', { method: 'POST', form })
  const { post } = await api('/posts', { method: 'POST', body: { type: 'post', title: '', body: text, topic: '', images: [url], link: addressOf(username), anonymous: false } })
  return post
}
// Through the phone (WhatsApp, Instagram ...), with the picture where that is possible; else straight to WhatsApp. true: it has been handed over.
export async function share({ text, url, s, what }) {
  if (navigator.share) {
    try {
      const files = s ? [new File([await pictureOf(s, what)], 'startup.png', { type: 'image/png' })] : null, full = { text: `${text}\n${url}`, ...(files && { files }) }
      await navigator.share(files && navigator.canShare?.({ files }) ? full : { text, url })
      return true
    } catch (e) { if (e?.name === 'AbortError') return false }
  }
  window.open(whatsapp(text, url), '_blank', 'noopener')
  return true
}
export const whatsapp = (text, url) => `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`
export const copy = (text) => navigator.clipboard.writeText(text).then(() => true, () => false)

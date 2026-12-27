// startsy world: telling others. A post on startsy with the pixel picture of the startup (founder, 2026-12-25: "he should have an
// option of posting it in startsy app with a default image of pixel form of his startup"), or the phone's own way of sharing.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITY, clock } from '../../../web-backend/src/world/engine.js'
import { ROUNDS, STAGES } from '../../../web-backend/src/world/path.js'
import { api } from '../lib/api'
import { pictureOf } from './art/picture'
import { many, words } from './format'
import { lessonOf } from './steps'

const SITE = 'https://www.startsy.in/world/' // a page that exists as a file (scripts/postbuild.mjs): no detour, and chats show its picture
// Game.jsx leads on: ?open=<business> to opening one, ?s=<username> to a startup
export const invite = (username, biz) => `${SITE}${username ? `?by=${username}${biz ? `&open=${biz}` : ''}` : ''}`
export const addressOf = (username) => `${SITE}${username ? `?s=${username}` : ''}`
export function saying(s, what) { // the words of a post; they can be changed before it is posted
  const b = BUSINESSES[s.biz], where = CITY[s.city].name
  if (what === 'raise') { const [sum] = s.rounds.at(-1); return `${s.name} has closed its ${ROUNDS[s.rounds.length - 1]} in startsy world: ${words(sum)} on day ${clock(s.t).day}. Who builds next to me?` }
  if (what === 'exit' && s.over.how === 'broke') { const [, next] = lessonOf(s, s.over.why?.[0] || {}); return `${s.name} is bankrupt after ${many(s.over.day, 'day')} in startsy world. Lesson learned: ${next || 'the bills have to stay below the sales.'} Starting again.` }
  if (what === 'exit') return s.over.how === 'ipo' ? `${s.name} is on the S Exchange now, in startsy world. It took ${s.over.day} days from the first customer to the bell.` : `I have sold ${s.name} in startsy world for ${words(s.over.value)}. The next one is already in my head.`
  if (what === 'deal') { const d = s.deals.at(-1); return `${s.name} and ${d.name} shook hands in startsy world: ${BUSINESSES[d.biz].gives} ${b.place}. Who makes a deal with me next?` }
  if (what === 'stage') return `${s.name} has reached a new stage in startsy world: ${STAGES[s.stage].name}. ${s.at.length > 1 ? `We are in ${s.at.length} cities now.` : `It all started in ${where}.`}`
  return `I have opened a startup: ${s.name}. ${b.name} in ${where}. Come and have a look, and open your own next door.`
}
export async function post(s, what, username, text = saying(s, what)) {
  const form = new FormData()
  form.append('image', new File([await pictureOf(s, what)], 'startup.png', { type: 'image/png' }))
  const { url } = await api('/uploads/image', { method: 'POST', form })
  const { post } = await api('/posts', { method: 'POST', body: { type: 'post', title: '', body: text, topic: '', images: [url], link: addressOf(username), anonymous: false } })
  return post
}
// Through the phone's own list of apps, with the picture where that is possible. Where there is no such list the words are copied.
// Gives 'sent', 'copied', or '' when nothing left the page.
export async function share({ text, url, s, what }) {
  if (navigator.share) {
    try {
      const files = s ? [new File([await pictureOf(s, what)], 'startup.png', { type: 'image/png' })] : null, full = { text: `${text}\n${url}`, ...(files && { files }) }
      await navigator.share(files && navigator.canShare?.({ files }) ? full : { text, url })
      return 'sent'
    } catch (e) { if (e?.name === 'AbortError') return '' }
  }
  return navigator.clipboard.writeText(`${text}\n${url}`).then(() => 'copied', () => '')
}

// startsy world: telling others. A post on startsy with the pixel picture of the startup (founder, 2026-12-25: "he should have an
// option of posting it in startsy app with a default image of pixel form of his startup"), or the phone's own way of sharing.
import { BUSINESSES } from '../../../web-backend/src/world/businesses.js'
import { CITY, tradesOf } from '../../../web-backend/src/world/engine.js'
import { thing } from '../../../web-backend/src/world/life.js'
import { STAGES } from '../../../web-backend/src/world/path.js'
import { SUPPLY } from '../../../web-backend/src/world/supply.js'
import { api } from '../lib/api'
import { pictureOf } from './art/picture'
import { lower, many, words } from './format'
import { lessonOf } from './steps'

const SITE = 'https://www.startsy.in/world/' // a page that exists as a file (scripts/postbuild.mjs): no detour, and chats show its picture
// Game.jsx leads on: ?open=<business> to opening one, ?s=<username> to a startup
export const invite = (username, biz) => `${SITE}${username ? `?by=${username}${biz ? `&open=${biz}` : ''}` : ''}`
export const addressOf = (username) => `${SITE}${username ? `?s=${username}` : ''}`
// what: a word, or { what, ... } with what it is about: a friend, a thing and its city, a company, a badge, a place in a list
export const kindOf = (what) => what.what || what
export function saying(s, what) { // the words of a post; they can be changed before it is posted
  const b = BUSINESSES[s.biz], where = CITY[s.city].name, x = what.id && thing(what.id), a = x && `${/^[aeiou]/i.test(x.name) ? 'an' : 'a'} ${lower(x.name)}`
  const about = {
    raise: () => { const [sum, share] = s.rounds.at(-1); return `The startsy fund is in: ${words(sum)} for ${Math.round(share * 1000) / 10}% of ${s.name}.` },
    cofounder: () => `${what.friend} is now a co-founder of ${s.name}.`,
    thing: () => `Mine now: ${a} in ${CITY[what.city].name}, paid with what ${s.name} earned.`,
    gift: () => `${a[0].toUpperCase()}${a.slice(1)} for ${CITY[what.city].name}, from ${s.name}.`,
    sight: () => `${what.line} In startsy world.`,
    race: () => what.v === 'casino' ? `${what.name} was ${['the fullest', 'the second fullest', 'the third fullest'][what.place - 1]} house on the beach of Goa tonight, in startsy world. ${words(what.prize)} on top for the owner.` : what.v === 'cricket' || what.v === 'football' ? `${what.name} has won a ${what.v} match in ${what.v === 'cricket' ? 'Mumbai' : 'Guwahati'}, in startsy world. ${words(what.prize)} of prize money.` : `${what.place === 1 ? 'First' : what.place === 2 ? 'Second' : 'Third'} place for ${what.name} ${{ track: 'on the race track in Shillong', boats: 'in the snake boat race of Kochi', rally: 'on the mountain rally of Leh' }[what.v]}, in startsy world. ${words(what.prize)} of prize money.`,
    firm: () => `${s.name} has bought ${what.name}.`,
    badge: () => `New badge in startsy world: ${what.name}.`,
    top: () => `${s.name} is number one in ${CITY[what.city].name}.`,
    rich: () => `Number ${what.n} of the richest founders in startsy world.`,
    city: () => `${s.name} is in ${CITY[what.city].name} now. That makes ${s.at.length} cities.`,
  }[kindOf(what)]
  if (about) return about()
  const by = what.by
  what = kindOf(what)
  if (what === 'exit' && s.over.how === 'broke') { const [, next] = lessonOf(s, s.over.why?.[0] || {}); return `${s.name} is bankrupt after ${many(s.over.day, 'day')} in startsy world. Lesson learned: ${next || 'the bills have to stay below the sales.'} Starting again.` }
  if (what === 'exit' && s.over.how === 'bought') return `${by || 'Another founder'} has bought ${s.name} for ${words(s.over.value)}. On to the next one.`
  if (what === 'exit') return s.over.how === 'ipo' ? `${s.name} is on the S Exchange now, in startsy world. It took ${s.over.day} days from the first customer to the bell.` : `I have sold ${s.name} in startsy world for ${words(s.over.value)}. The next one is already in my head.`
  if (what === 'deal') { const d = tradesOf(s).at(-1); return d ? `${d.buys ? `${s.name} runs on ${d.name}` : `${d.name} runs on ${s.name}`} in startsy world: ${SUPPLY[d.buys ? d.biz : s.biz].what.toLowerCase()} in every sale. Who makes a deal with me next?` : `${s.name} has a new partner in startsy world. Who makes a deal with me next?` }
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

// startsy world: bringing a friend. The same parts on the Friends page and behind the reminder over the picture (founder, 2026-12-26:
// "Add a friend to your startup should keep on flashing periodically until they do it").
import { useState } from 'react'
import { Avatar, useLoad } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Account } from './Crew'
import { invite, saying, share } from './share'
import { lower } from './format'
import { DUTIES } from './steps'
import { useWorld } from './store'
import { Btn, Icon, Item, Sheet, Tile } from './ui'

const MOST = 10 // so many friends count
export const lonely = ({ game: s, seat, crew }) => seat < 0 && !crew && !s.me.friends // nobody they know is here: the reminder goes on

export function Bring({ s, username, toast, bare }) { // bare: in a window that says already what it is about
  const { seat, me } = useWorld(), url = invite(username), own = seat < 0, n = Math.min(MOST, (own ? s.me : me).friends || 0)
  const send = async () => { const r = await share({ text: `${own ? saying(s) : `I run ${lower(DUTIES[seat][0])} at ${s.name} in startsy world.`} Open yours through this link, and we both get a head start.`, url, s, what: 'opened' }); if (r === 'copied') toast('copy', 'Copied. Paste it into any chat.'); if (r === 'sent') toast('tick', 'Sent.') } // through the phone's own list of apps; where there is none, the words are copied
  const copy = () => navigator.clipboard.writeText(url).then(() => toast('copy', 'Copied. Paste it anywhere.'), () => toast('close', 'Your browser does not allow copying.'))
  if (!username) return <Account>Every friend you bring makes you both 5% better, for good. Your link comes with a free account.</Account>
  return (
    <section className={bare ? 'space-y-3' : 'w-box space-y-3 px-3.5 py-3.5'}>
      {!bare && <header className="flex items-baseline justify-between gap-3"><h1 className="font-display text-lg leading-tight">Bring your friends</h1><span className="tnum text-sm text-soft">{n} of {MOST}</span></header>}
      <p className="text-sm text-soft">Each friend who joins brings you 15 minutes of double everything, and makes you both 5% better for good{own ? '' : ', in the startups that are your own'}.</p>
      <div className="flex gap-1.5" aria-hidden="true">{Array.from({ length: MOST }, (_, i) => <span key={i} className={`grid h-8 flex-1 place-items-center rounded-lg ${i < n ? 'bg-go/15 text-go' : 'bg-white/5 text-muted/60'}`}><Icon name="person" size={16} /></span>)}</div>
      <div className="flex gap-2"><Btn className="flex-1" data-cta="world_invite" onClick={send}><Icon name="send" size={18} />Send to friends</Btn><button type="button" className="w-icon" aria-label="Copy link" data-cta="world_invite" onClick={copy}><Icon name="link" size={18} /></button></div>
    </section>
  )
}
export function Person({ p, toast }) { // somebody you follow who is not here yet
  const [asked, setAsked] = useState(p.invited)
  const ask = async () => { setAsked(true); try { await api('/world/invite', { method: 'POST', body: { id: p.id } }) } catch (e) { setAsked(false); toast('close', e.message) } }
  return <Item pic={<Avatar user={p} size={40} />} name={p.name || p.username} sub={`@${p.username}`} right={<Btn small tone="quiet" disabled={asked} data-cta="world_invite" onClick={ask}>{asked ? 'Invited' : 'Invite'}</Btn>} />
}
export function AddFriend({ toast, onClose }) { // behind the reminder: a friend with a startup next door, or one who runs this one with you
  const s = useWorld().game, me = useAuth().user?.username, { data } = useLoad(me ? '/world/invite' : [])
  return (
    <Sheet title="Add a friend to your startup" icon={<Tile icon="people" hue={1} size={48} />} onClose={onClose}>
      <Bring s={s} username={me} toast={toast} bare />
      {me && (
        <ul className="w-box w-list">
          <Item icon="shake" hue={s.hue} name="Bring a co-founder" sub="They run it with you, for a part of the company" to="/world/admin/hire" cta="world_hire" onOpen={onClose} right={<Icon name="right" size={18} className="text-muted" />} />
          {data?.people?.slice(0, 4).map((p) => <Person key={p.id} p={p} toast={toast} />)}
        </ul>
      )}
    </Sheet>
  )
}

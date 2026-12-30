// startsy world: what lights up over the lower edge of the picture now and then, one thing at a time. In the first half of a minute "Add a
// friend to your startup", until somebody is there (founder, 2026-12-26: it "should keep on flashing periodically until they do it"), in the
// second half a tip, or a founder who is playing right now. The clock of the startup says when, so nothing has to be remembered.
import { useNavigate } from 'react-router-dom'
import { OPEN } from '../../../web-backend/src/world/deals.js'
import { trades } from '../../../web-backend/src/world/supply.js'
import { lonely } from './Invite'
import { pathOf } from './map'
import { useWorld } from './store'
import { ALL, TOPICS } from './tips'
import { Fold, Icon, Item, Sheet, Tile } from './ui'

const Sign = ({ gold, cta, onClick, children }) => <div className="w-toasts"><button type="button" data-cta={cta} onClick={onClick} className={`w-toast w-sign ${gold ? 'gold' : ''}`}>{children}</button></div>
export function Flash({ open }) {
  const W = useWorld(), navigate = useNavigate(), s = W.game, at = s.t % 60, n = Math.floor(s.t / 60), who = W.mate
  if (at < 12) return lonely(W) && (
    <Sign gold cta="world_friend" onClick={() => open('friend')}><Icon name="people" size={22} /><span><b className="block font-display text-[0.9375rem] font-normal leading-tight">Add a friend to your startup</b>15 minutes of double everything</span><Icon name="right" size={18} /></Sign>
  )
  if (at < 30 || at >= 43) return null
  if (who && n % 2) {
    const deal = s.stage >= OPEN && who.stage >= OPEN && trades(s.biz, who.biz)
    return <Sign cta="world_mate" onClick={() => (deal ? open({ deal: { who } }) : navigate(pathOf(who)))}><Tile biz={who.biz} hue={who.hue} size={34} /><span><b className="block font-medium">{who.by} is playing right now</b><span className="text-soft">{who.name}. {deal ? 'Offer them a deal' : 'Have a look'}</span></span><Icon name="right" size={18} className="text-muted" /></Sign>
  }
  const list = ALL.filter((x) => x.from <= s.stage && x.to >= s.stage), tip = list[(who ? n >> 1 : n) % list.length]
  return !s.seen.includes('quiet') && <Sign onClick={() => open({ tips: tip.topic })}><Icon name="bulb" size={20} className="text-gold" /><span>{tip.text}</span></Sign>
}
export function Tips({ at, open, onClose }) { // all of them, by topic; at: the one that is open already
  const s = useWorld().game, mine = (t) => t.tips.filter(([from]) => from <= s.stage), n = TOPICS.reduce((sum, t) => sum + mine(t).length, 0)
  return (
    <Sheet title="Tips" icon={<Tile icon="bulb" hue={1} size={48} />} sub={n < ALL.length ? `${n} of ${ALL.length}, more with every stage` : `All ${n}`} onClose={onClose}>
      <ul className="w-box w-list"><Item icon="eye" hue={s.hue} name="Show me around" sub="What is where, in seven steps" onOpen={() => open('guide')} right={<Icon name="right" size={18} className="text-muted" />} /></ul>
      {TOPICS.map((t) => <Fold key={t.id} name={t.name} right={mine(t).length} open={at === t.id}><ul className="space-y-2.5 text-sm text-soft">{mine(t).map(([, text]) => <li key={text} className="flex gap-2.5"><Icon name={t.icon} size={16} className="mt-0.5 text-gold" /><span>{text}</span></li>)}</ul></Fold>)}
    </Sheet>
  )
}

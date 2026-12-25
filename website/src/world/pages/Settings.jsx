// /world/settings: the sign over the door, sounds and tips, and starting over (founder, 2026-12-25: "there should an option of
// starting over on the settings of the game").
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { EXIT_FROM } from '../../../../web-backend/src/world/path.js'
import { TownScene } from '../Pictures'
import { many } from '../format'
import { setSound, sounds } from '../sound'
import { guest, over, play, rename, useWorld } from '../store'
import { Btn, Card, Icon, Sheet, Switch, Tile, Why } from '../ui'

function Name({ s }) {
  const { toast } = useOutletContext(), [name, setName] = useState(s.name), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const save = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { await rename(name.trim()); toast('tick', 'There is a new sign over the door.') } catch (x) { setError(x.message) } setBusy(false) }
  return (
    <Card title="The name over the door">
      <form onSubmit={save} className="flex gap-2"><input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required aria-label="The name of your startup" className="field min-w-0 flex-1 !rounded-full px-4" /><Btn type="submit" disabled={busy || name.trim().length < 2 || name.trim() === s.name}>Save</Btn></form>
      {error && <p role="alert" className="mt-2 text-sm text-alert">{error}</p>}
    </Card>
  )
}
function Sounds({ s }) {
  const [set, setSet] = useState(sounds), turn = (k) => (v) => { setSound(k, v); setSet(sounds()) }
  const rows = [
    ['sound', 'Sound', 'Short tones when something happens', set.sound, turn('sound')],
    navigator.vibrate && window.matchMedia('(pointer: coarse)').matches && ['buzz', 'Vibration', 'A small tick under your finger', set.buzz, turn('buzz')],
    ['robot', "Dot's tips", 'Switch them on, and Dot shows you around from the start', !s.seen.includes('quiet'), (v) => play('seen', v ? 'again' : 'quiet')],
  ].filter(Boolean)
  return <Card title="Sound and help"><ul className="space-y-3">{rows.map(([icon, name, text, on, turn]) => <li key={name} className="flex items-center gap-3"><Tile icon={icon} dark={!on} /><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{name}</span><span className="block text-[0.8125rem] text-muted">{text}</span></span><Switch on={on} label={name} onChange={turn} /></li>)}</ul></Card>
}
function Over({ s }) {
  const { show, toast } = useOutletContext(), [ask, setAsk] = useState(''), [busy, setBusy] = useState(false), all = ask === 'erase'
  const go = async () => { setBusy(true); try { await over(ask) } catch (e) { toast('close', e.message); setBusy(false); setAsk('') } } // afterwards the frame leads to the page where a startup is opened
  const list = (icon, tone, text) => <li className="flex items-start gap-2.5"><Icon name={icon} size={18} className={`mt-0.5 ${tone}`} /><span className="text-soft">{text}</span></li>
  return (
    <Card title="Start over">
      <p className="text-sm text-soft">Close {s.name} and open something else, in any city.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Btn tone="quiet" className="flex-1" onClick={() => setAsk('restart')}><Icon name="undo" size={18} />Start over</Btn><Btn tone="quiet" className="flex-1" onClick={() => setAsk('erase')}>Erase everything</Btn></div>
      {ask && (
        <Sheet title={all ? 'Erase everything?' : `Close ${s.name}?`} onClose={() => setAsk('')}>
          <ul className="space-y-2.5">
            {list('close', 'text-alert', `Gone for good: the building, the team, the money and ${many(s.at.length, 'city', 'cities')}.`)}
            {all ? list('close', 'text-alert', 'Your reputation, your badges and your daily present go too.') : list('tick', 'text-go', 'Yours to keep: reputation, badges and the bonus from your friends.')}
            {all && list('tick', 'text-go', 'Only the bonus from your friends stays.')}
          </ul>
          {!all && s.stage >= EXIT_FROM && <div className="w-box gold flex items-center gap-3 px-3 py-2.5"><p className="min-w-0 flex-1 text-sm text-soft">Somebody would buy it. Then you also get reputation<Why term="reputation" /> for the next one.</p><Btn small tone="gold" className="shrink-0" onClick={() => { setAsk(''); show({ page: 'finance', spot: 'exit' }) }}>Sell it</Btn></div>}
          <Btn tone="red" className="w-full" disabled={busy} onClick={go}>{all ? 'Erase everything' : 'Close it and start over'}</Btn>
          <Btn tone="quiet" className="w-full" onClick={() => setAsk('')}>Keep building</Btn>
        </Sheet>
      )}
    </Card>
  )
}
export default function Settings() {
  const s = useWorld().game
  return (
    <>
      <TownScene />
      <main className="w-page">
        {guest() && <Card title={`Keep ${s.name}`} tone="on"><p className="mb-3 text-sm text-soft">So far only this browser knows about it. A free account keeps it safe and lets you go on from any device.</p><div className="flex gap-2"><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex flex-1">Make an account</Link><Link to="/login" state={{ from: '/world' }} className="w-btn quiet !flex">I have one</Link></div></Card>}
        <Name key={s.name} s={s} />
        <Sounds s={s} />
        <Over s={s} />
      </main>
    </>
  )
}

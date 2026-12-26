// /world/settings: the name of the startup, sounds and tips, and starting over (founder, 2026-12-25: "there should an option of
// starting over on the settings of the game").
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { EXIT_FROM } from '../../../../web-backend/src/world/path.js'
import { Job } from '../Crew'
import { TownScene } from '../Pictures'
import { many } from '../format'
import { choices, choose } from '../sound'
import { S, changed, guest, over, play, rename, useWorld } from '../store'
import { Btn, Card, Fold, Icon, Item, Sheet, Switch, Why } from '../ui'

function Name({ s, onClose }) {
  const { toast } = useOutletContext(), [name, setName] = useState(s.name), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const save = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { await rename(name.trim()); toast('tick', 'There is a new sign over the door.'); onClose() } catch (x) { setError(x.message); setBusy(false) } }
  return (
    <Sheet title="Name of your startup" onClose={onClose}>
      <form onSubmit={save} className="space-y-3.5">
        <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required aria-label="The name of your startup" className="field w-full !rounded-full px-4" />
        {error && <p role="alert" className="text-sm text-alert">{error}</p>}
        <Btn type="submit" className="w-full" disabled={busy || name.trim().length < 2 || name.trim() === s.name}>Save</Btn>
      </form>
    </Sheet>
  )
}
function Over({ s, erase, onClose }) {
  const { show, toast } = useOutletContext(), [busy, setBusy] = useState(false)
  const go = async () => { setBusy(true); try { await over(erase ? 'erase' : 'restart') } catch (e) { toast('close', e.message); onClose() } } // afterwards the frame leads to the page where a startup is opened
  const list = (icon, tone, text) => <li className="flex items-start gap-2.5"><Icon name={icon} size={18} className={`mt-0.5 ${tone}`} /><span className="text-soft">{text}</span></li>
  return (
    <Sheet title={erase ? 'Erase everything?' : `Close ${s.name}?`} onClose={onClose}>
      <ul className="space-y-2.5">
        {list('close', 'text-alert', `Gone for good: the building, the team, the money and ${many(s.at.length, 'city', 'cities')}.`)}
        {erase ? list('close', 'text-alert', 'Your reputation, your badges and your daily present go too.') : list('tick', 'text-go', 'Yours to keep: reputation, badges and the bonus from your friends.')}
        {erase && list('tick', 'text-go', 'Only the bonus from your friends stays.')}
        {S.crew && list('people', 'text-muted', 'Whoever works here is free again and keeps what they have earned.')}
      </ul>
      {!erase && s.stage >= EXIT_FROM && <div className="w-box gold flex items-center gap-3 px-3 py-2.5"><p className="min-w-0 flex-1 text-sm text-soft">Somebody would buy it. Then you also get reputation<Why term="reputation" /> for the next one.</p><Btn small tone="gold" className="shrink-0" onClick={() => { onClose(); show({ page: 'finance', spot: 'exit' }) }}>Sell it</Btn></div>}
      <Btn tone="red" className="w-full" disabled={busy} onClick={go}>{erase ? 'Erase everything' : 'Close it and start over'}</Btn>
      <Btn tone="quiet" className="w-full" onClick={onClose}>Keep building</Btn>
    </Sheet>
  )
}
export default function Settings() {
  const s = useWorld().game, [open, setOpen] = useState(''), [set, setSet] = useState(choices), turn = (k) => (v) => { choose(k, v); setSet(choices()); changed() }, shut = () => setOpen(''), more = <Icon name="right" size={18} className="text-muted" />
  const flip = (icon, name, sub, on, change) => <Item icon={icon} hue={s.hue} dark={!on} name={name} sub={sub} right={<Switch on={on} label={name} onChange={change} />} />
  return (
    <>
      <TownScene />
      <main className="w-page">
        <h1 className="px-1 font-display text-xl">Settings</h1>
        {guest() && <Card title={`Keep ${s.name}`} tone="on"><p className="mb-3 text-sm text-soft">So far only this browser knows about it. A free account keeps it safe.</p><div className="flex gap-2"><Link to="/signup?play=1" data-cta="world_save" className="w-btn !flex flex-1">Make an account</Link><Link to="/login" state={{ from: '/world' }} className="w-btn quiet !flex">I have one</Link></div></Card>}
        {S.seat >= 0 && <Job />}
        <ul className="w-box w-list">
          {S.seat < 0 && <Item icon="pen" hue={s.hue} name={s.name} sub="Name of your startup" onOpen={() => setOpen('name')} right={more} />}
          {flip('sound', 'Sound', 'Short tones', set.sound, turn('sound'))}
          {navigator.vibrate && window.matchMedia('(pointer: coarse)').matches && flip('buzz', 'Vibration', 'Under your finger', set.buzz, turn('buzz'))}
          {flip('flag', 'Your stage', 'The line above the pages', set.stage, turn('stage'))}
          {flip('robot', "Dot's tips", 'On his line and over the picture', !s.seen.includes('quiet'), (v) => play('seen', v ? 'again' : 'quiet'))}
        </ul>
        {S.seat < 0 && <ul className="w-box w-list"><Item icon="undo" dark name="Start over" sub="Open something else, anywhere" onOpen={() => setOpen('restart')} right={more} /></ul>}
        {S.seat < 0 && <Fold name="Advanced"><Btn tone="quiet" className="w-full" onClick={() => setOpen('erase')}>Erase everything</Btn></Fold>}
      </main>
      {open === 'name' && <Name s={s} onClose={shut} />}
      {(open === 'restart' || open === 'erase') && <Over s={s} erase={open === 'erase'} onClose={shut} />}
    </>
  )
}

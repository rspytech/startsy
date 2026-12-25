// /world/new: opening a startup in three steps. The business (three ways to play, 25 of them, each with its six steps up), the city on
// the map, the name and the colour. The address says how far it is: /world/new, /world/new/kitchen, /world/new/kitchen?city=pune.
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLoad } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { BUSINESSES, BUSINESS_IDS, FAVOURITE, LAYERS, feeds } from '../../../../web-backend/src/world/businesses.js'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { CITY, matchOf } from '../../../../web-backend/src/world/engine.js'
import City, { Cities, suits } from '../City'
import Dots from '../Dots'
import { Back } from '../Layout'
import { DotFace, Model, Street } from '../Pictures'
import { HUES } from '../art/iso'
import { lower, num } from '../format'
import { useMap } from '../map'
import { sound } from '../sound'
import { TEAM, brief, listed } from '../steps'
import { by, kept, open, start, useWorld } from '../store'
import { Btn, Card, Explains, Icon, Say, Scene, Seg, Sheet, Tile, Why, hueOf } from '../ui'

const STYLES = [ // the three ways to play of the founder's blueprint: its layers and what it is like
  { name: 'Hustler', layers: [3], say: 'Many small sales, every single day. Money comes in fast, margins are thin, and something always breaks.' },
  { name: 'Brand Builder', layers: [4], say: 'People buy your name. Stars count for more here, and so does every campaign you pay for.' },
  { name: 'Kingmaker', layers: [1, 2], say: 'You make what every other startup needs. A slow start, and later nobody gets past you.' },
]
const NONE = {}, COLOURS = ['Green', 'Yellow', 'Red', 'Sky blue', 'White', 'Orange', 'Pink', 'Leaf green']

// ---- 1: what -------------------------------------------------------------------------------------------------------------------------------------
function About({ biz, onClose, take }) { // one business: what it is, the six things it will sell, whom it needs
  const b = BUSINESSES[biz], L = LAYERS[b.layer], from = BUSINESS_IDS.filter((x) => feeds(x, biz))
  return (
    <Sheet title={b.name} onClose={onClose} picture={<Model s={{ biz, city: 'pune', hue: 0, stage: 6 }} height="min(210px, 27svh)" pay />}>
      <p className="text-soft">{b.what}</p>
      <ol className="grid grid-cols-2 gap-x-3 gap-y-2.5">{b.lines.map((l, i) => <li key={l.name} className="flex items-center gap-2.5 text-sm"><Tile icon={l.icon} size={36} dark={i > 0} /><span className="min-w-0 leading-tight">{l.name}<span className="tnum mt-0.5 block text-[0.8125rem] text-muted"><Say>{`§${num(l.price[0])}`}</Say></span></span></li>)}</ol>
      <ul className="space-y-1.5 border-t border-line pt-3 text-sm text-soft">
        {b.feeds.length > 0 && <li><span className="text-muted">You supply</span> {listed(b.feeds)}<Why term="synergy" /></li>}
        {from.length > 0 && <li><span className="text-muted">You need</span> {listed(from)}</li>}
        <li><span className="text-muted">Your best people</span> {lower(TEAM[L.heads[0]][0])} and {lower(TEAM[L.heads[1]][0])}, {Math.round((FAVOURITE - 1) * 100)}% better here</li>
      </ul>
      <Btn className="w-full" onClick={take}>Build this</Btn>
    </Sheet>
  )
}
function What({ pick }) {
  const [style, setStyle] = useState(0), [about, setAbout] = useState(null), Y = STYLES[style]
  return (
    <>
      <Seg label="How you want to play" value={style} onChange={setStyle} options={STYLES.map((x, i) => [i, x.name])} />
      <p className="px-1 text-sm text-soft">{Y.say}</p>
      {Y.layers.map((l) => (
        <Card key={l} title={LAYERS[l].name}>
          <ul className="-my-1">
            {BUSINESS_IDS.filter((b) => BUSINESSES[b].layer === l).map((b) => <li key={b}><button type="button" onClick={() => { sound('open'); setAbout(b) }} className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-3 rounded-2xl px-1.5 py-2 text-left transition-colors hover:bg-raised"><Tile biz={b} size={48} /><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{BUSINESSES[b].name}</span><span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">{BUSINESSES[b].tag}</span></span><Icon name="right" size={18} className="text-muted" /></button></li>)}
          </ul>
        </Card>
      ))}
      {about && <About biz={about} onClose={() => setAbout(null)} take={() => pick(about)} />}
    </>
  )
}

// ---- 2: where ------------------------------------------------------------------------------------------------------------------------------------
function Where({ biz, home, picked, pick, map, env }) {
  const best = CITIES.filter((c) => c.id !== home && !env?.many[c.id]?.includes(biz)).sort((a, b) => matchOf(biz, b.id) - matchOf(biz, a.id)).slice(0, home ? 3 : 4)
  return (
    <>
      {picked ? <City id={picked} biz={biz} there={map.cities[picked]} env={env} onClose={() => pick(null)} /> : (
        <Card title={`Best cities for ${lower(brief(biz))}`} term="segments">
          <ul className="-my-1">{[...(home ? [CITY[home]] : []), ...best].map((c) => { const [word, tone] = suits(biz, c.id); return <li key={c.id}><button type="button" onClick={() => { sound('open'); pick(c.id) }} className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-3 rounded-2xl px-1.5 py-2 text-left transition-colors hover:bg-raised"><Tile icon={c.id === home ? 'person' : 'pin'} /><span className="min-w-0 flex-1"><span className="block font-display leading-tight">{c.name}{c.id === home && <span className="ml-1.5 font-sans text-[0.8125rem] text-muted">where you live</span>}</span><span className="block text-[0.8125rem] leading-snug text-muted">{c.who}</span></span><span className={`shrink-0 text-[0.8125rem] ${tone}`}>{word}</span></button></li> })}</ul>
        </Card>
      )}
      <Cities value={picked || ''} onChange={pick} more={(id) => `, ${lower(suits(biz, id)[0])}`} />
    </>
  )
}

export default function Start() {
  const W = useWorld(), { user, status } = useAuth(), { business } = useParams(), [params] = useSearchParams(), navigate = useNavigate(), map = useMap(), { data } = useLoad('/world/now')
  const biz = BUSINESSES[business] ? business : null, city = CITY[params.get('city')] ? params.get('city') : null, step = !biz ? 0 : !city ? 1 : 2, mid = useRef(null)
  const home = user && CITIES.find((c) => new RegExp(`\\b${c.name}\\b`, 'i').test(`${user.city} ${user.college}`))?.id // people write "VJTI Mumbai"
  const [picked, setPicked] = useState(null), [name, setName] = useState(''), [hue, setHue] = useState(0), [turn, setTurn] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [mine] = useState(kept), friend = by(), rep = W.me.rep || 0
  useEffect(() => { mid.current?.scrollTo(0, 0); mid.current?.querySelector('.w-page')?.scrollTo(0, 0) }, [step])
  useEffect(() => { document.title = 'Open a startup · startsy world' }, [])
  useEffect(() => { if (biz) return; const t = setInterval(() => setTurn((n) => n + 1), 11_000); return () => clearInterval(t) }, [biz]) // the next building grows on the first page
  if (W.phase === 'ready' && !W.game?.over) return <Navigate to="/world" replace state={busy ? { opened: true } : null} />

  const query = params.get('city') ? `?city=${params.get('city')}` : '', ok = name.trim().length > 1
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { await start({ biz, name: name.trim(), city, hue }); sound('stage') } catch (x) { if (x.status === 409) await open(); setError(x.message); setBusy(false) }
  }
  const says = step === 1 ? 'Every city decides in its own way. Tap one and see who lives there.' : step === 2 ? 'Last question: what do people read over your door?'
    : status === 'out' && mine ? `${mine} is safe in your account. Log in and go on where you stopped.` : friend ? `@${friend} sent you. Open a startup, and you both run at double speed for a while.` : rep ? `People remember you. Everything you open now is ${num(rep * 2)}% better from its first hour.` : 'Pick something you would tell your friends about. I carry the boxes.'
  const show = biz || BUSINESS_IDS[(turn * 7 + 13) % BUSINESS_IDS.length] // on the first page one business after the other
  return (
    <Explains>{() => (
      <div className="w-app" data-scene={step === 1 ? 'map' : 'town'} style={hueOf(step === 2 ? hue : 0)}>
        <header className="w-hud">
          <Back />
          <p className="min-w-0 flex-1 truncate text-center font-display text-lg">Open a startup</p>
          <ol className="flex shrink-0 gap-1.5 pr-2" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <li key={i} className={`h-1.5 w-5 rounded-full ${i <= step ? 'bg-go' : 'bg-white/15'}`} />)}</ol>
        </header>
        <div className="w-mid" ref={mid}>
          {step === 1 ? <Dots mine={NONE} cities={map.cities} picked={picked} onPick={setPicked} /> : <Street s={{ biz: show, name: step ? name.trim() || 'Your name' : BUSINESSES[show].lines[5].name, city: city || 'pune', hue: step ? hue : 0, stage: 0 }} grow={!step} hour={step ? 17 : 13} />}
          <div className="w-goal flex items-center gap-3 px-3 py-3">
            {biz && <Tile biz={biz} hue={step === 2 ? hue : 0} />}
            <div className="min-w-0 flex-1"><h1 className="font-display text-xl leading-tight">{['What do you want to build?', 'Where do you open?', 'Put your name on it'][step]}</h1>{biz && <p className="truncate text-[0.8125rem] text-muted">{brief(biz)}{city && ` in ${CITY[city].name}`}</p>}</div>
            {biz && <Link to={step === 2 ? `/world/new/${biz}` : `/world/new${query}`} className="w-btn quiet small">Change</Link>}
            {!biz && status === 'out' && <Link to="/login" state={{ from: '/world' }} className="w-btn quiet small">Log in</Link>}
          </div>
          <main className="w-page">
            {step === 0 && <What pick={(b) => { setHue(0); navigate(`/world/new/${b}${query}`) }} />}
            {step === 1 && <Where biz={biz} home={home} picked={picked} pick={setPicked} map={map} env={data?.env} />}
            {step === 2 && (
              <form id="open" onSubmit={go} className="w-box space-y-4 px-3 py-4">
                <label className="block"><span className="mb-1.5 block text-sm text-soft">The name of your startup</span><input autoFocus={window.matchMedia('(pointer: fine)').matches} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required autoComplete="off" className="field !rounded-full px-4" /></label>
                <fieldset><legend className="mb-1.5 text-sm text-soft">Its colour</legend><div className="flex flex-wrap gap-1.5">{HUES.map(([c], i) => <label key={c} className="grid size-11 cursor-pointer place-items-center rounded-full border border-transparent transition-colors has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-go"><input type="radio" name="hue" checked={hue === i} onChange={() => { sound('open'); setHue(i) }} aria-label={COLOURS[i]} className="sr-only" /><i className="size-7 rounded-full" style={{ background: c }} /></label>)}</div></fieldset>
                {error && <p role="alert" className="text-sm text-alert">{error}</p>}
                {!user && <p className="text-[0.8125rem] text-muted">You can play first and save it with a free account later.</p>}
              </form>
            )}
          </main>
        </div>
        <aside key={says} className="w-says rise" aria-label="Dot says"><DotFace pose={{ eyes: 'happy', arms: step ? 'point' : 'up' }} /><p className="min-w-0 flex-1 text-sm leading-snug">{says}</p></aside>
        {step > 0 && <div className="w-dock"><div className="flex w-full max-w-md px-3 py-2.5">{step === 1 ? <Btn className="flex-1" disabled={!picked} onClick={() => navigate(`/world/new/${biz}?city=${picked}`)}>{picked ? `Open in ${CITY[picked].name}` : 'Pick a city'}</Btn> : <Btn type="submit" form="open" className="flex-1" snd="" disabled={busy || !ok} data-cta="world_open">{busy ? 'Hanging up the sign…' : 'Open the doors'}</Btn>}</div></div>}
      </div>
    )}</Explains>
  )
}

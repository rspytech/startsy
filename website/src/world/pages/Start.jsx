// /world/new: opening a startup in three steps. The business (three ways to play, 25 of them, each with its six steps up), the city on
// the map, the name and the colour. The address says how far it is: /world/new, /world/new/kitchen, /world/new/kitchen?city=pune.
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLoad } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { BUSINESSES, BUSINESS_IDS, FAVOURITE, LAYERS } from '../../../../web-backend/src/world/businesses.js'
import { NEEDS, feeds } from '../../../../web-backend/src/world/supply.js'
import { CITIES } from '../../../../web-backend/src/world/cities.js'
import { CITY, matchOf, purseOf } from '../../../../web-backend/src/world/engine.js'
import { thing } from '../../../../web-backend/src/world/life.js'
import { CAPITAL } from '../../../../web-backend/src/world/numbers.js'
import City, { Cities, suits } from '../City'
import { Jobs } from '../Crew'
import { StakeAsks } from '../Stake'
import { useSwitch } from '../Firms'
import Living from '../Living'
import { Owns } from '../Things'
import { Back, useToasts } from '../Layout'
import { DotFace, Model, Street } from '../Pictures'
import { lower, num } from '../format'
import { useMap } from '../map'
import { sound } from '../sound'
import { TEAM, brief, listed } from '../steps'
import { by, kept, mine as own, open, start, useWorld } from '../store'
import { Btn, Explains, Fold, Hues, Item, Money, Seg, Sheet, Tile, Why, hueOf } from '../ui'

const STYLES = [ // the three ways to play of the founder's blueprint: its layers and what it is like
  { name: 'Hustler', layers: [3], say: 'Many small sales, every single day.' },
  { name: 'Brand Builder', layers: [4], say: 'People buy your name and your stars.' },
  { name: 'Kingmaker', layers: [1, 2], say: 'You make what all the others need.' },
]
const NONE = {}

// ---- 1: what -------------------------------------------------------------------------------------------------------------------------------------
function About({ biz, onClose, take }) { // one business: what it is, the six things it will sell, and behind a tap whom it needs
  const b = BUSINESSES[biz], L = LAYERS[b.layer], to = BUSINESS_IDS.filter((x) => feeds(biz, x))
  return (
    <Sheet title={b.name} sub={b.tag} onClose={onClose} picture={<Model s={{ biz, city: 'pune', hue: 0, stage: 6 }} height="min(210px, 27svh)" pay />}>
      <ol className="grid grid-cols-3 gap-2 text-center">{b.lines.map((l, i) => <li key={l.name} className="flex flex-col items-center gap-1.5 text-[0.8125rem] leading-tight text-soft"><Tile icon={l.icon} size={44} dark={i > 0} />{l.name}</li>)}</ol>
      <Fold name="Details" bare>
        <p className="mb-3 text-sm text-soft">{b.what}</p>
        <ul className="space-y-1.5 text-sm text-soft">
          <li><span className="text-muted">Your first price</span> <Money n={b.lines[0].price[0]} /></li>
          {to.length > 0 && <li><span className="text-muted">You supply</span> {listed(to)}<Why term="synergy" /></li>}
          <li><span className="text-muted">You need</span> {listed(NEEDS[biz])}</li>
          <li><span className="text-muted">Your best people</span> {lower(TEAM[L.heads[0]][0])} and {lower(TEAM[L.heads[1]][0])}, {Math.round((FAVOURITE - 1) * 100)}% better here</li>
        </ul>
      </Fold>
      <Btn className="w-full" onClick={take}>Build this</Btn>
    </Sheet>
  )
}
function What({ pick }) {
  const [style, setStyle] = useState(0), [about, setAbout] = useState(null), Y = STYLES[style]
  return (
    <>
      <Seg label="How you want to play" value={style} onChange={setStyle} options={STYLES.map((x, i) => [i, x.name])} />
      <p className="text-center text-sm text-soft">{Y.say}</p>
      <ul className="grid grid-cols-3 gap-2">
        {BUSINESS_IDS.filter((b) => Y.layers.includes(BUSINESSES[b].layer)).map((b) => (
          <li key={b} className="grid"><button type="button" aria-label={BUSINESSES[b].name} onClick={() => { sound('open'); setAbout(b) }} className="w-box flex flex-col items-center gap-2 px-1.5 pb-2.5 pt-3 transition-colors hover:border-go"><Tile biz={b} size={48} /><span className="grid min-h-8 place-items-center text-[0.8125rem] font-medium leading-tight">{brief(b)}</span></button></li>
        ))}
      </ul>
      {about && <About biz={about} onClose={() => setAbout(null)} take={() => pick(about)} />}
    </>
  )
}

// ---- 2: where ------------------------------------------------------------------------------------------------------------------------------------
function Where({ biz, home, picked, pick, map, env }) {
  const best = CITIES.filter((c) => c.id !== home && !map.cities[c.id]?.same?.[biz]).sort((a, b) => matchOf(biz, b.id) - matchOf(biz, a.id)).slice(0, home ? 2 : 3)
  if (picked) return <City id={picked} biz={biz} there={map.cities[picked]} env={env} onClose={() => pick(null)} />
  return (
    <>
      <ul className="w-box w-list">{[...(home ? [CITY[home]] : []), ...best].map((c) => { const [word, tone] = suits(biz, c.id); return <Item key={c.id} icon={c.id === home ? 'person' : 'pin'} name={c.name} sub={c.id === home ? 'Where you live' : c.state} onOpen={() => pick(c.id)} right={<span className={`shrink-0 text-[0.8125rem] ${tone}`}>{word}</span>} /> })}</ul>
      <Cities value="" onChange={pick} more={(id) => suits(biz, id)[0]} />
    </>
  )
}

export default function Start() {
  const W = useWorld(), { user, status } = useAuth(), { business } = useParams(), [params] = useSearchParams(), navigate = useNavigate(), map = useMap(), { data } = useLoad('/world/now')
  const biz = BUSINESSES[business] ? business : null, city = CITY[params.get('city')] ? params.get('city') : null, step = !biz ? 0 : !city ? 1 : 2, mid = useRef(null), [toast, toasts] = useToasts(), [going, goOn] = useSwitch(toast)
  const home = user && CITIES.find((c) => new RegExp(`\\b${c.name}\\b`, 'i').test(`${user.city} ${user.college}`))?.id // people write "VJTI Mumbai"
  const [picked, setPicked] = useState(null), [name, setName] = useState(''), [hue, setHue] = useState(0), [turn, setTurn] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [mine] = useState(kept), friend = by(), rep = W.me.rep || 0, [capital, setCapital] = useState(0), purse = user ? purseOf(own()) : 0
  useEffect(() => { mid.current?.scrollTo(0, 0); mid.current?.querySelector('.w-page')?.scrollTo(0, 0) }, [step])
  useEffect(() => { document.title = 'Open a startup · startsy world' }, [])
  useEffect(() => { if (biz) return; const t = setInterval(() => setTurn((n) => n + 1), 11_000); return () => clearInterval(t) }, [biz]) // the next building grows on the first page
  if (W.phase === 'ready' && !W.game?.over) return <Navigate to="/world" replace state={busy ? { opened: true } : null} />

  const query = params.get('city') ? `?city=${params.get('city')}` : '', ok = name.trim().length > 1
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { await start({ biz, name: name.trim(), city, hue, ...(capital && { capital }) }); sound('stage') } catch (x) { if (x.status === 409) await open(); setError(x.message); setBusy(false) }
  }
  const says = step === 1 ? (picked ? 'This is what it looks like there. The green button opens your startup here.' : 'Every city buys in its own way. Tap one.') : step === 2 ? 'What do people read over your door?'
    : status === 'out' && mine ? `${mine} is safe in your account. Log in to go on.` : W.freed ? 'You are free again. What you have earned there makes your name bigger.' : friend ? `@${friend} sent you. You both get double speed for a while.` : rep ? `People remember you: ${num(rep * 2)}% better from the first hour.` : 'Pick what you would tell your friends about.'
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
          {step === 1 ? <Living mine={NONE} cities={map.cities} picked={picked} onPick={setPicked} /> : <Street s={{ biz: show, name: step ? name.trim() || 'Your name' : BUSINESSES[show].lines[5].name, city: city || 'pune', hue: step ? hue : 0, stage: 0 }} grow={!step} hour={step ? 17 : 13} />}
          <main className="w-page">
            <header className="flex items-center gap-3 px-1">
              {biz && <Tile biz={biz} hue={step === 2 ? hue : 0} />}
              <div className="min-w-0 flex-1"><h1 className="font-display text-xl leading-tight">{['What do you want to build?', 'Where do you open?', 'Put your name on it'][step]}</h1>{biz && <p className="truncate text-[0.8125rem] text-muted">{brief(biz)}{city && ` in ${CITY[city].name}`}</p>}</div>
              {biz && <Link to={step === 2 ? `/world/new/${biz}` : `/world/new${query}`} className="w-btn quiet small">Change</Link>}
              {!biz && status === 'out' && <Link to="/login" state={{ from: '/world' }} className="w-btn quiet small">Log in</Link>}
            </header>
            {step === 0 && <><Jobs toast={toast} /><StakeAsks />{user && W.me.things?.length > 0 && <section className="w-box space-y-2 px-3.5 py-3" aria-label="Yours"><h2 className="text-sm text-muted">Yours, also without a startup</h2><Owns things={W.me.things.slice(-3).reverse()} />{W.me.things.at(-1)[5] && <p className="text-sm text-soft">{thing(W.me.things.at(-1)[0]).name}: a present from {W.me.things.at(-1)[5]}.</p>}{W.me.things.length > 3 && <Link to={`/world/s/${user.username}`} className="w-btn quiet small !flex">Show all {W.me.things.length}</Link>}</section>}{W.garage.length > 0 && <ul className="w-box w-list">{W.garage.map((x) => <Item key={x.id} pic={<Tile biz={x.biz} hue={x.hue} />} name={x.name} sub="Your company" right={<Btn small className="shrink-0" disabled={going} onClick={() => goOn(x)}>Go on</Btn>} />)}</ul>}</>}
            {step === 0 && <What pick={(b) => { setHue(0); navigate(`/world/new/${b}${query}`) }} />}
            {step === 1 && <Where biz={biz} home={home} picked={picked} pick={setPicked} map={map} env={data?.env} />}
            {step === 2 && (
              <form id="open" onSubmit={go} className="w-box space-y-4 px-3 py-4">
                <label className="block"><span className="mb-1.5 block text-sm text-soft">The name of your startup</span><input autoFocus={window.matchMedia('(pointer: fine)').matches} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required autoComplete="off" className="field !rounded-full px-4" /></label>
                <Hues value={hue} onChange={setHue} />
                {purse >= CAPITAL[1] && <div><p className="mb-1.5 text-sm text-soft">Your own money</p><Seg label="Your own money" value={capital} onChange={setCapital} options={CAPITAL.filter((n) => n <= purse).map((n) => [n, n ? <Money key={n} n={n} /> : 'Nothing'])} />{capital > 0 && <p className="mt-1.5 text-[0.8125rem] text-muted">It is gone if the company fails.</p>}</div>}
                {error && <p role="alert" className="text-sm text-alert">{error}</p>}
                {!user && <p className="text-[0.8125rem] text-muted">You can play first and save it with a free account later.</p>}
              </form>
            )}
            {(picked || step === 2) && step > 0 && <div className="w-foot pt-2">{step === 1 ? <Btn className="flex-1" onClick={() => navigate(`/world/new/${biz}?city=${picked}`)}>Open in {CITY[picked].name}</Btn> : <Btn type="submit" form="open" className="flex-1" snd="" disabled={busy || !ok} data-cta="world_open">{busy ? 'Hanging up the sign…' : 'Open the doors'}</Btn>}</div>}
          </main>
        </div>
        <aside className="w-next" aria-label="Dot says"><DotFace pose={{ eyes: 'happy', arms: step ? 'point' : 'up' }} /><p key={says} className="rise min-w-0 flex-1 text-sm leading-snug">{says}</p></aside>
        {toasts}
      </div>
    )}</Explains>
  )
}

// startsy world: a match in one of the two stadiums, alive. The stadium is a render (scripts/venue-art), the players are renders too, from eight sides in eight poses. The server has
// decided how each part of the match goes (web-backend/src/world/venues.js, duel); here it is played so that it ends like that. Without a match both grounds have a quiet training on.
import { useRef } from 'react'
import { Scene, still } from './ui'
import { venueArt } from './venues'

const LAST = 10, CELL = [54, 84, 27, 72], ART = { w: 2000, h: 1400, px: 100, at: [1000, 720] }, GROUND = 0.1 // LAST: seconds of one part; CELL: one view of a player in the strip and where their feet are
const loaded = new Map(), image = (name) => { if (!loaded.has(name)) { const i = new Image(); i.src = venueArt(name); loaded.set(name, i) } const i = loaded.get(name); return i.complete && i.naturalWidth ? i : null }
const spot = (x, y, z = GROUND) => [ART.at[0] + (x - y) * ART.px, ART.at[1] + ((x + y) / 2 - 1.2247 * z) * ART.px]
const luck = (...a) => { let h = 2166136261; for (const c of a.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 }
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), toward = (a, b, far) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return d <= far ? b : [a[0] + ((b[0] - a[0]) / d) * far, a[1] + ((b[1] - a[1]) / d) * far] }

// ---- football: ten places the ball goes to in each part; whoever is nearest runs there. Side 0 plays towards +x ------------------------------------------------------
const ELEVEN = [[-1.95, 0], [-1.3, -0.9], [-1.4, -0.3], [-1.4, 0.3], [-1.3, 0.9], [-0.6, -0.55], [-0.75, 0], [-0.6, 0.55], [0.2, -0.85], [0.35, 0], [0.2, 0.85]], STEPS = 10
function plays(key, goals) { // [[x, y, whose ball, a goal?] ...]
  const out = []
  for (let i = 0; i <= STEPS; i++) {
    const g = goals.find(([at]) => at === i), next = goals.find(([at]) => at > i && at - i < 3), after = goals.find(([at]) => at === i - 1), side = g ? g[1] : next ? next[1] : luck(key, i, 'side') < 0.5 ? 0 : 1, k = side ? -1 : 1, near = next ? 3 - (next[0] - i) : luck(key, i, 'far') * 1.6
    out.push(g ? [2.13 * k, (luck(key, i, 'y') - 0.5) * 0.36, side, true] : after || (!i && !goals.length) ? [0, 0, 1 - (after?.[1] ?? 1)] : [clamp(k * (-0.7 + near * 0.95) + (luck(key, i, 'x') - 0.5) * 0.6, -1.7, 1.7), (luck(key, i, 'y') - 0.5) * (near > 1.5 ? 1 : 2.2), side])
  }
  return out
}
class Football {
  constructor() { this.men = [0, 1].flatMap((side) => ELEVEN.map(([x, y], n) => ({ side, n, x: side ? -x : x, y, far: n * 1.7, a: side ? Math.PI : 0, pose: 4 }))); this.ball = [0, 0, 0] }
  step(at, dt, key, when) { // at: how much of this part is over
    if (this.key !== key) { this.key = key; this.list = plays(key, when) }
    const t = at * STEPS, i = Math.min(STEPS - 1, Math.floor(t)), k = clamp((t - i) / 0.62, 0, 1), a = this.list[i], b = this.list[i + 1], far = Math.hypot(b[0] - a[0], b[1] - a[1]), goal = b[3], in_ = a[3] && t - i < 0.75
    const e = 1 - (1 - k) ** 1.6; this.ball = in_ ? [a[0], a[1], 0.03] : a[3] ? [mix(a[0], b[0], k), mix(a[1], b[1], k), 0.02] : [mix(a[0], b[0], e), mix(a[1], b[1], e), 0.02 + Math.sin(Math.PI * k) * (goal ? 0.12 : far > 1.3 ? 0.3 : 0.02)]
    for (const side of [0, 1]) { // one of each side goes for the ball, the others move with it
      const s = side ? -1 : 1, men = this.men.filter((m) => m.side === side), goTo = k < 1 && !goal && !a[3] ? b : [this.ball[0], this.ball[1]], first = men.slice(1).sort((p, q) => Math.hypot(p.x - goTo[0], p.y - goTo[1]) - Math.hypot(q.x - goTo[0], q.y - goTo[1]))[0]
      for (const m of men) {
        const [hx, hy] = ELEVEN[m.n], push = clamp(this.ball[0] * s, -1.4, 1.6) * 0.55 + (b[2] === side ? 0.18 : -0.12)
        let to = m.n ? [clamp((hx + push) * s, -1.85, 1.85), clamp(hy * 0.92 + this.ball[1] * 0.3, -1.3, 1.3)] : [-1.97 * s, clamp(this.ball[1] * 0.25, -0.2, 0.2)], fast = 0.55
        if (a[3]) to = in_ ? (a[2] === side ? [a[0] * 0.86 - s * (m.n % 4) * 0.1, a[1] + ((m.n % 5) - 2) * 0.16] : [m.x, m.y]) : [hx * s * (hx > 0 ? -0.2 : 1), hy]
        else if (m === first) { to = b[2] === side || k > 0.5 ? [goTo[0] - 0.05 * s, goTo[1]] : [mix(m.x, goTo[0], 0.5), mix(m.y, goTo[1], 0.5)]; fast = 0.95 }
        if (!m.n && goal && b[2] !== side && k > 0.35) { to = [-1.99 * s, b[1] * 0.45]; fast = 1.1 }
        const [x, y] = toward([m.x, m.y], to, fast * dt), went = Math.hypot(x - m.x, y - m.y), speed = dt ? went / dt : 0
        if (speed > 0.12) m.a = Math.atan2(y - m.y, x - m.x); else m.a = Math.atan2(this.ball[1] - m.y, this.ball[0] - m.x)
        Object.assign(m, { x, y, far: m.far + went }); m.pose = speed > 0.12 ? Math.floor(m.far / 0.075) % 4 : 4
        if (in_ && a[2] === side && speed < 0.3) m.pose = 6
        if (m === first && b[2] === side && k < 0.12 && !a[3]) m.pose = 5
        if (!m.n && goal && b[2] !== side && k > 0.45) { m.pose = 7; m.a = s > 0 ? 0 : Math.PI }
      }
    }
    return { men: this.men.map((m) => ({ ...m, kit: m.side })), balls: [this.ball], say: in_ ? ['Goal', a[2]] : null, done: when.filter(([w]) => w <= t).length }
  }
}

// ---- cricket: six balls in each part. Side 0 bats -------------------------------------------------------------------------------------------------------------------
const FIELD = [[0.16, 0.62], [-0.9, 0.5], [1.15, 0.35], [-1.3, -0.5], [1.35, -0.6], [-0.5, -1.35], [0.6, -1.4], [-1.9, 0.75], [1.95, 0.9]], BALLS = 6, ROPE = 2.25
class Cricket {
  constructor() { this.men = [...FIELD, [0.09, -0.95]].map(([x, y], n) => ({ n, x, y, far: n, a: 0, pose: 4 })) }
  step(at, dt, key, balls) {
    const t = at * BALLS, i = Math.min(BALLS - 1, Math.floor(t)), k = t - i, what = balls[i] ?? 0, run = 0.3, hit = 0.42, W = what === 'W', caught = W && luck(key, i, 'how') < 0.6, n = Math.floor(luck(key, i, 'who') * FIELD.length), who = FIELD[n] // a ball: run up, down the pitch, hit, and where it goes
    const turn = caught || (!W && what < 4) ? Math.atan2(who[1] - 0.27, who[0]) + (what && !W ? 0.16 : 0) : luck(key, i, 'way') * 2 * Math.PI, far = W && !caught ? 0 : what === 6 ? 3.1 : what === 4 ? ROPE - 0.05 : what === 0 ? 0.45 : Math.hypot(who[0], who[1] - 0.27) * (caught ? 1 : 0.9)
    const line = luck(key, i, 'line') * 0.05 - 0.01, fly = clamp((k - hit) / 0.36, 0, 1), e = 1 - (1 - fly) ** 1.7; let ball
    if (k < run) ball = null; else if (k < hit) { const q = (k - run) / (hit - run); ball = [mix(0.06, line, q), mix(-0.3, 0.25, q), mix(0.26, q < 0.7 ? 0.02 : 0.08, Math.min(1, q / 0.7))] }
    else if (W && !caught) ball = [line, 0.3 + fly * 0.2, 0.04]
    else ball = [Math.cos(turn) * far * e, 0.27 + Math.sin(turn) * far * e, 0.05 + Math.sin(Math.PI * fly) * (what === 6 ? 1.15 : caught ? 0.7 : what === 4 ? 0.1 : 0.05) + (what === 6 ? e * 0.55 : 0)]
    for (const m of this.men) {
      const bowls = m.n === 9, home = bowls ? [0.09, -0.95] : FIELD[m.n]; let to = home, fast = 0.5
      if (bowls) { if (k < run) { m.x = 0.09; m.y = mix(-0.95, -0.34, k / run); m.far += dt * 0.9 } else to = [0.09, -0.3]; fast = k > 0.85 ? 1.6 : 0.3 }
      else if (ball && k > hit && !(W && !caught)) { const close = m.n === n && (caught || what < 4) || (what >= 4 && Math.hypot(m.x - ball[0], m.y - ball[1]) < 0.9); if (close) { to = [clamp(ball[0], -2, 2), clamp(ball[1], -2, 2)]; fast = 0.9 } }
      const [x, y] = bowls && k < run ? [m.x, m.y] : toward([m.x, m.y], to, fast * dt), went = Math.hypot(x - m.x, y - m.y), moves = (bowls && k < run) || (dt && went / dt > 0.1)
      m.a = bowls && k < run ? Math.PI / 2 : moves ? Math.atan2(y - m.y, x - m.x) : Math.atan2(0.27 - y, -x); Object.assign(m, { x, y, far: m.far + went }); m.pose = bowls && k > run - 0.05 && k < run + 0.07 ? 5 : moves ? Math.floor(m.far / 0.07) % 4 : 4
    }
    const runs = !W && what > 0 && what < 4 && k > hit + 0.04, swap = runs ? clamp((k - hit - 0.04) / 0.42, 0, 1) * what : 0, q = swap % 2 > 1 ? 2 - (swap % 2) : swap % 2, batter = { kit: 0, x: -0.05, y: mix(0.27, -0.24, runs ? q : 0), a: -Math.PI / 2, pose: runs && swap < what ? Math.floor(t * 40) % 4 : k > hit - 0.03 && k < hit + 0.22 ? 7 : 6 }, other = { kit: 0, x: 0.1, y: mix(-0.3, 0.24, runs ? q : 0), a: Math.PI / 2, pose: runs && swap < what ? Math.floor(t * 40 + 2) % 4 : 4 }
    return { men: [...this.men.map((m) => ({ ...m, kit: 1 })), batter, other], balls: ball ? [ball] : [], say: k > 0.62 && (W || what >= 4) ? [W ? (caught ? 'Caught' : 'Bowled') : what === 6 ? 'Six' : 'Four', W ? 1 : 0] : null, done: i + (k > 0.6 ? 1 : 0) }
  }
}

class Ground {
  constructor(W, H, dpr, sport) { Object.assign(this, { W, H, dpr, t: 0, cam: null, sport, game: sport === 'football' ? new Football() : new Cricket() }) }
  frame(g, dt, { me, foe, race, onScore, onEnd }) {
    const { W, H, dpr, sport } = this, now = race && `${race.part}${race.started}`, state = race?.rows[race.part + 1]
    if (race && this.part !== now) { this.part = now; this.at = race.started ? 0 : 1 } if (!race) this.part = undefined
    this.t += dt; if (race && this.at < 1) { this.at = still() ? 1 : Math.min(1, this.at + dt / LAST); if (this.at === 1 && race.started) setTimeout(onEnd, 0) }
    const round = Math.floor(this.t / 20), idle = (this.t / 20) % 1, live = race && this.at < 1, list = race ? (sport === 'football' ? state.when : state.balls) : sport === 'football' ? [] : [1, 4, 0, 2, 6, 1]
    const on = race && !live ? this.last || this.game.step(1, 0, `${me}${foe}${race.part}`, list) : this.game.step(race ? this.at : idle, Math.min(dt, 0.1), race ? `${me}${foe}${race.part}` : `quiet${round}`, list); this.last = live ? on : race ? on : null
    if (live && on.done !== this.told) { this.told = on.done; setTimeout(() => onScore(on.done), 0) }
    const ball = on.balls[0], pic = image(sport) || image(`${sport}-s`), fit = Math.min(W / 1960, H / 1330), [bx, by] = spot(ball ? clamp(ball[0], -2, 2) * 0.72 : 0, ball ? clamp(ball[1], -2, 2) * 0.72 : 0), near = Math.max(fit * 1.7, Math.min(W, H * 1.5) / 640), want = live ? [bx, by, near] : [1000, 650, fit], ease = this.cam && dt ? 1 - 0.12 ** dt : 1
    this.cam = this.cam ? this.cam.map((v, i) => v + (want[i] - v) * ease) : want
    const [cx, cy, z] = this.cam, X = (x) => W / 2 + (x - cx) * z, Y = (y) => H / 2 + (y - cy) * z
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    if (pic) g.drawImage(pic, X(0), Y(0), ART.w * z, ART.h * z)
    const kits = [me || (sport === 'football' ? 'hills' : 'ocean'), foe || (sport === 'football' ? 'bluejay' : 'lion')], s = (sport === 'football' ? 0.56 : 0.6) * z
    if (ball) { const [x, y] = spot(ball[0], ball[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(X(x), Y(y), 3.4 * z, 1.8 * z, 0, 0, 7); g.fill() }
    for (const m of on.men.sort((a, b) => a.x + a.y - b.x - b.y)) {
      const strip = image(`run-${kits[m.kit]}`), [x, y] = spot(m.x, m.y), n = ((Math.round((m.a / (2 * Math.PI)) * 8) % 8) + 8) % 8
      if (strip) g.drawImage(strip, (m.pose * 8 + n) * CELL[0], 0, CELL[0], CELL[1], X(x) - CELL[2] * s, Y(y) - CELL[3] * s, CELL[0] * s, CELL[1] * s)
    }
    if (ball) { const [x, y] = spot(ball[0], ball[1], GROUND + ball[2]), r = Math.max(1.6 * dpr, 2.9 * z); g.fillStyle = sport === 'football' ? '#ffffff' : '#c4161c'; g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fill() }
    if (live && on.say) { g.font = `400 ${34 * dpr}px Alata`; g.textAlign = 'center'; g.lineWidth = 6 * dpr; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,10,10,.8)'; g.fillStyle = on.say[1] ? '#f26d6d' : '#00de62'; g.strokeText(on.say[0], W / 2, H * 0.3); g.fillText(on.say[0], W / 2, H * 0.3); g.textAlign = 'left' }
  }
}
// race: { rows, part, started } while there is a match. onScore hears how many of this part's goals or balls have been, onEnd that the part is over
export default function Duel({ sport, me, foe, race, onScore, onEnd, label, children }) {
  const now = useRef(null)
  now.current = { me, foe, race, onScore, onEnd }
  return <Scene fine className={`venue ${race ? 'on' : ''}`} label={label} make={(W, H, dpr) => new Ground(W, H, dpr, sport)} draw={(T, g, t, dt) => T.frame(g, dt, now.current)}>{children}</Scene>
}

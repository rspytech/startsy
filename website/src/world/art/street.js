// startsy world: the street of a startup with what founders own in that city (founder, 2026-12-31: "shown to everyone on every page"). There is little
// room: homes and landmarks stand at half their size beside the shop, across the road and behind, three cars park at the corner on the left.
// Apart from town.js, which the light pages of startsy load too.
import { drives, thing } from '../../../../web-backend/src/world/life.js'
import { lutOf, rgb } from './iso'
import { cutOut, fetchPics, lay, nameOf, paste, sheetOf, tags, wear } from './owned'
import { AT } from './life'
import { Town, WIDE } from './town'

const HALF = 0.48, PLACES = [[1.55, -4, 3.95, -1.6], [-6.6, -4, -4.2, -1.6, 1], [-4, -6.6, -1.6, -4.2, 1], [-6.6, -12, -4.2, -9.6], [-12, -6.6, -9.6, -4.2]] // the last number: only beside a small shop
const PARK = [-4, 1.6, -1.6, 4], BAYS = [[-2.2, 1.95], [-2.9, 2.75], [-3.6, 3.55]]
const BIG = ['homes', 'places', 'gifts', 'marks'], LONG = 48
// Yours first, then the dearest; everybody once before somebody has a second one here
export function forStreet(things) {
  const some = (ok, most) => { const all = things.filter((o) => AT[o.what] && ok(o)), seen = new Set(), first = all.filter((o) => !seen.has(o.id) && seen.add(o.id)); return [...first, ...all.filter((o) => !first.includes(o))].slice(0, most) }
  return { big: some((o) => BIG.includes(thing(o.what)?.kind) || o.what === 'rocket', PLACES.length), cars: some((o) => drives(thing(o.what)) && AT[o.what][0] / AT[o.what][4] < LONG, BAYS.length) }
}
const NOTHING = { big: [], cars: [] }

export class Avenue extends Town {
  constructor(Wd, Hd, dpr, low, { owned = NOTHING, ...more }) { // Wd, Hd: the screen in its own points; low: the picture is at least so many of its own pixels high (light.jsx)
    const k = Math.max(1, Math.min(Math.floor(Wd / 210), Math.floor(Hd / low))), W = Math.ceil(Wd / k), H = Math.ceil(Hd / k)
    super(W, H, more)
    Object.assign(this, { Wd, Hd, dpr, k, unit: k / dpr, w: W, h: H, left: 0, top: 0, slip: [0, 0], paper: sheetOf(W, H), glass: sheetOf(W, H), front: new Uint32Array(W * H), belongs: new Uint8Array(W * H), pics: {}, sprites: [], owned: NOTHING, asked: null })
    this.over = new ImageData(new Uint8ClampedArray(this.front.buffer), W, H)
    this.set({ owned })
  }
  set({ owned = this.asked || NOTHING, ...more }) {
    if (owned !== this.asked) { this.asked = owned; if (!fetchPics(this.pics, [...owned.big, ...owned.cars], () => this.settle(owned))) this.settle(owned) }
    const dark = this.lampLit, was = this.hour
    super.set(more)
    if (this.sprites?.length && (dark !== this.lampLit || was !== this.hour)) this.furnish()
  }
  settle(owned) { if (owned === this.asked) { const has = (o) => this.pics[nameOf(o.what)]; this.owned = { big: owned.big.filter(has), cars: owned.cars.filter(has) }; this.make(this.hour) } }
  make(hour) { super.make(hour); if (this.pics) this.furnish() }
  lots() { // who stands where; a tall building leaves no room beside it
    const { big, cars } = this.owned || NOTHING, places = PLACES.filter((p) => !p[4] || WIDE[this.me?.tier || 0] < 2.2)
    return { homes: big.slice(0, places.length).map((o, i) => [o, places[i]]), cars: cars.map((o, i) => [o, BAYS[i]]) }
  }
  keeps(o) { // town.js asks: may this house or tree stand here?
    const { homes, cars } = this.lots(), [a, b, c, d] = o.x0 === undefined ? [o.x, o.y, o.x, o.y] : [o.x0, o.y0, o.x1, o.y1]
    return o.is === 'startup' || [...homes.map((x) => x[1]), ...(cars.length ? [PARK] : [])].every(([x0, y0, x1, y1]) => c <= x0 || x1 <= a || d <= y0 || y1 <= b)
  }
  furnish() { // when all houses stand
    this.sprites = []; this.belongs.fill(0)
    const lut = lutOf(this.hour), put = (o, x, y, size) => {
      const [w, h, ax, ay, q0] = AT[o.what], q = q0 / size, [X, Y] = this.at(x, y), it = { ...o, x: X - ax / q, y: Y - ay / q, wide: w / q, high: h / q, q, d: x + y }
      wear(it, this.pics, this.lampLit, lut); cutOut(it, this.W, this.H, this.deep, (n) => !this.belongs[n], (n) => { this.belongs[n] = 1 }); this.sprites.push(it)
    }, { homes, cars } = this.lots()
    for (const [o, [x0, y0, x1, y1]] of homes) put(o, (x0 + x1) / 2, (y0 + y1) / 2, HALF)
    for (const [o, [x, y]] of cars) put(o, x, y, 0.85)
    this.sprites.sort((a, b) => a.d - b.d)
  }
  owns(a, b) { // whose home or car is at this place of the screen
    return this.sprites.findLast((o) => { const x = Math.floor((a + this.left - o.x) * o.q), y = Math.floor((b + this.top - o.y) * o.q); return x >= 0 && y >= 0 && x < o.sheet.width && y < o.sheet.height && o.sheet.getContext('2d').getImageData(x, y, 1, 1).data[3] === 255 })
  }
  px(X, Y, c, d = -1e8) { // who walks in front of a finer picture is laid over it
    if (!this.live || !this.sprites?.length) return super.px(X, Y, c, d)
    if (!c || X < 0 || Y < 0 || X >= this.W || Y >= this.H) return
    const i = (Y | 0) * this.W + (X | 0)
    if (d >= this.deep[i]) (this.belongs[i] || d > 50 ? this.front : this.buf)[i] = typeof c === 'number' ? c : rgb(c)
  }
  begin() { this.front.fill(0); super.begin() }
  show(g) {
    lay(this, g, this.paper, this.img)
    const tops = this.sprites.map((o) => [o, paste(this, g, o, o.x, o.y)]).filter((x) => x[1])
    lay(this, g, this.glass, this.over)
    tags(this, g, tops.reverse())
  }
}

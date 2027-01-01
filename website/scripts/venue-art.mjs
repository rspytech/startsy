// Draws the attractions of startsy world: node scripts/venue-art.mjs [name ...]. They go to public/world/venue/. This needs a graphics card.
// <place>.webp is the large picture, <place>-s.webp the small one for the map and the town (480 points wide).
import { mkdirSync, writeFileSync } from 'node:fs'
import { TEAMS } from '../../web-backend/src/world/racing.js'
import { CLUBS, ELEVENS } from '../../web-backend/src/world/matches.js'
import { HOUSES } from '../../web-backend/src/world/houses.js'
import { FRAME } from '../src/world/art/circuit.js'
import { close, shoot } from './venue-art/render.mjs'

const dir = new URL('../public/world/venue/', import.meta.url), only = process.argv.slice(2), lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), put = (name, data) => { writeFileSync(new URL(name, dir), data); console.log(name, Math.round(data.length / 1024), 'KB') }
const DUSK = { sun: [0.62, 0.18, 0.30], sunlight: [2.3, 1.15, 0.55], skyTop: [0.10, 0.13, 0.34], skyLow: [0.50, 0.33, 0.40] } // evening
const GROUND = { w: 2000, h: 1400, px: 100, at: [1000, 720], lo: [-5, -5, -1.6], hi: [5, 5, 3], size: 3 }
const place = async (name, o, plan, from = name) => { const [big, small] = await shoot(from, { rays: 120, smaller: [480], ...o }, plan); put(`${name}.webp`, big); put(`${name}-s.webp`, small) }
const DRAW = {
  track: async () => place('track', { ...FRAME, lo: [-5, -5, -1.6], hi: [5, 5, 2.2], size: 3 }, (await import('./venue-art/track.mjs')).plan()),
  racers: async () => { // each team's car, in the studio; and all of them small, seen from 24 sides, for the race itself
    const car = ([, , [a, b, c], pat]) => ({ cA: lin(a), cB: lin(b), cC: lin(c), pat, lo: [-3.2, -3.2, -0.01], hi: [3.2, 3.2, 1.2] })
    for (const t of TEAMS) { const [big, small] = await shoot('racer', { w: 1400, h: 700, rays: 300, smaller: [420], quality: 0.88, lens: 1, room: 1, eye: [6.1, -4.9, 2.3], aim: [0.27, 0.29, 0.4], fov: 0.41, size: 2, ...car(t) }); put(`car-${t[0]}.webp`, big); put(`car-${t[0]}-s.webp`, small)
      const [strip] = await shoot('racer', { w: 136 * 24, h: 88, rays: 120, lens: 2, px: 15, at: [68, 50], size: 3, ...car(t) }); put(`run-${t[0]}.webp`, strip) }
  },
  cricket: () => place('cricket', { ...GROUND, pat: 0, cA: lin('#1f4fa8'), cB: lin('#f0912a'), cC: [0.25, 0.6, 1] }, null, 'stadium'),
  football: () => place('football', { ...GROUND, pat: 1, cA: lin('#b81425'), cB: lin('#e9e9e6'), cC: [1, 0.35, 0.2] }, null, 'stadium'),
  kits: async () => { // the shirt of each team, and its players small, from eight sides in eight poses, for the match itself
    for (const [list, turn] of [[ELEVENS, 1], [CLUBS, 0]]) for (const [id, , [a, b, c], pat] of list) { const k = { cA: lin(a), cB: lin(b), cC: lin(c), pat, turn, lo: [-1.2, -1.2, -0.01], hi: [1.2, 1.2, 2.4] }
      const [big, small] = await shoot('kit', { w: 1000, h: 900, rays: 260, smaller: [300], quality: 0.88, lens: 1, room: 1, eye: [3.3, -0.85, 0.95], aim: [0, turn * 0.03, 0.43], fov: 0.315, ...k }); put(`car-${id}.webp`, big) /* as the cars are called, so that one name fits every place */; put(`car-${id}-s.webp`, small)
      const [strip] = await shoot('player', { w: 54 * 64, h: 84, rays: 90, lens: 3, px: 27, at: [27, 72], size: 2, ...k }); put(`run-${id}.webp`, strip) }
  },
  zoo: async () => place('zoo', { ...GROUND, split: 4, tile: 60, hi: [5, 5, 3.4], h: 1440, at: [1000, 760] }, (await import('./venue-art/zoo.mjs')).plan()),
  animals: async () => { // each animal in the studio, and small from eight sides in four steps, for the walks in the zoo
    for (const [pat, id] of ['deer', 'yak', 'redpanda', 'bear', 'zebra', 'giraffe', 'leopard', 'tiger', 'lion', 'rhino', 'elephant'].entries()) { if (process.argv[3] && !process.argv[3].split(',').includes(id)) continue; const k = { pat, lo: [-1.7, -1.7, -0.01], hi: [1.7, 1.7, 2.3] }, high = id === 'giraffe' || id === 'deer'
      const [big, small] = await shoot('animal', { w: 960, h: 800, rays: 240, smaller: [300], quality: 0.88, lens: 1, room: 1, eye: [3.9, -3.3, 1.5], aim: [0.02, 0, high ? 0.92 : 0.64], fov: high ? 0.44 : 0.35, ...k }); put(`it-${id}.webp`, big); put(`it-${id}-s.webp`, small)
      const [strip] = await shoot('animal', { w: 84 * 32, h: 96, rays: 90, lens: 3, px: id === 'redpanda' ? 25 : 30, at: [42, 78], size: 2, ...k }); put(`walk-${id}.webp`, strip) }
  },
  casino: () => place('casino', { ...GROUND, ...DUSK, split: 8, tile: 40, hi: [5, 5, 3.9], h: 1560, at: [1000, 880], pat: 9, expo: 0.95 }, null, 'goa'),
  houses: async () => { // each casino in the studio
    for (const [pat, [id]] of HOUSES.entries()) { const [big, small] = await shoot('goa', { w: 960, h: 800, rays: 260, smaller: [300], quality: 0.88, lens: 1, room: 1, eye: [4.4, 3.5, 2.3], aim: [0, 0, [0.66, 0.66, 0.72, 0.5, 1.15, 0.95][pat]], fov: [0.47, 0.47, 0.47, 0.44, 0.6, 0.58][pat], lo: [-2.2, -2.2, -0.01], hi: [2.2, 2.2, 2.8], pat }); put(`car-${id}.webp`, big); put(`car-${id}-s.webp`, small) }
  },
  race: async () => { // the racing car of Life (life.js), for the shop and turned for the town; scripts/venue-art/race.py makes them ready for the game
    const car = { cA: lin('#d8060f'), cB: lin('#1a1a1c'), cC: lin('#f4f2ea'), pat: 0, lo: [-3.2, -3.2, -0.01], hi: [3.2, 3.2, 1.2], lens: 0, rays: 200, size: 3, quality: 1 }
    for (const [name, k, turn] of [['race', 11, 0], ['race-1', 7, Math.PI / 2]]) put(`${name}.webp`, (await shoot('racer', { ...car, w: 60 * k, h: 38 * k, px: 7.4 * k, at: [30 * k, 21 * k], turn }))[0])
  },
}
mkdirSync(dir, { recursive: true })
for (const [name, draw] of Object.entries(DRAW)) if (!only.length || only.includes(name)) await draw()
await close()

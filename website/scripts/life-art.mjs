// Draws what a founder can buy in startsy world: node scripts/life-art.mjs [id ...]
// One picture of each, for the shop and for the living city: public/world/life/<id>.png. Cars and planes park the other way round in the city: <id>-1.png.
// How big the city shows them is in src/world/art/life.json: [width, height, where the middle of its ground is (x, y), points to a unit, 1 if it is turned]; 16 units are a tile.
// Pixels with alpha 254 take the buyer's colour, 253 are windows (lit at night): see colour() and painted() in life-art/voxel.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { png } from './life-art/voxel.mjs'

const dir = new URL('../public/world/life/', import.meta.url), list = new URL('../src/world/art/life.json', import.meta.url), only = process.argv.slice(2), at = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}, all = []
const STAYS = ['balloon', 'glider', 'airship', 'rocket'] // these fly over the town, or stand on a pad of their own
mkdirSync(dir, { recursive: true })
for (const kind of ['wheels', 'homes', 'places', 'air', 'sea', 'isles', 'gifts', 'marks']) {
  const F = await import(`./life-art/${kind}.mjs`), ground = F.ground ?? true
  for (const name of F.names) {
    const id = kind === 'sea' && name === 'house' ? 'houseboat' : name
    all.push(id)
    if (only.length && !only.includes(id)) continue
    const V = F.make(name), turned = (kind === 'wheels' || kind === 'air') && !STAYS.includes(id), show = V.picture(0, { ground }), town = turned ? V.picture(1, { ground }) : show
    writeFileSync(new URL(`${id}.png`, dir), png(show))
    if (turned) writeFileSync(new URL(`${id}-1.png`, dir), png(town))
    at[id] = [town.w, town.h, ...town.at.map((v) => Math.round(v * 10) / 10), V.q, ...(turned ? [1] : [])]
  }
}
writeFileSync(list, `{\n${all.filter((id) => at[id]).map((id) => `${JSON.stringify(id)}:${JSON.stringify(at[id])}`).join(',\n')}\n}\n`)

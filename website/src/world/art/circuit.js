// The line of the race track in Shillong: the picture of it (scripts/venue-art/track.glsl) and the cars that drive on that picture (Race.jsx) use the same one.
const BENDS = [[-3, -2.8], [0, -2.8], [2.6, -2.8], [3.8, -2.2], [3.7, -1.1], [2.5, -0.7], [1.6, 0.1], [2.4, 1], [3.8, 1.4], [4, 2.6], [3, 3.7], [1.4, 3.6], [0.7, 2.5], [0.2, 1.2], [-0.8, 0.6], [-1.6, 1.4], [-1.4, 2.8], [-2.3, 3.8], [-3.6, 3.3], [-3.9, 1.8], [-3.2, 0.4], [-3.9, -1], [-4, -2.2]]
const at = (i) => BENDS[(i + BENDS.length) % BENDS.length]
const curve = (i, t) => [0, 1].map((k) => { const [a, b, c, d] = [-1, 0, 1, 2].map((n) => at(i + n)[k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) })
export const LINE = (() => { // 800 points, all equally far apart: [x, y]
  const fine = []; for (let i = 0; i < BENDS.length; i++) for (let k = 0; k < 120; k++) fine.push(curve(i, k / 120))
  const far = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; far.push(far[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])) }
  const out = []; for (let n = 0, i = 0; n < 800; n++) { const d = (far.at(-1) * n) / 800; while (far[i + 1] < d) i++; const a = fine[i], b = fine[(i + 1) % fine.length], t = (d - far[i]) / (far[i + 1] - far[i]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
  return out
})()
export const WIDE = 0.2 // from the middle of the road to its edge
export const rise = (x, y) => 0.1 + 0.1 * Math.sin(x * 0.55 + 0.4) * Math.cos(y * 0.5) // how high the road lies there
export const FRAME = { w: 2000, h: 1360, px: 100, at: [1000, 660] } // the picture: one unit to the side is px points, and the middle of the ground is at `at`
export const spot = (x, y, z) => [FRAME.at[0] + (x - y) * FRAME.px, FRAME.at[1] + ((x + y) / 2 - 1.2247 * z) * FRAME.px]

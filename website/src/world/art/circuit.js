// The line of the race track in Shillong: the picture of it (scripts/venue-art/track.glsl) and the cars that drive on that picture (Race.jsx) use the same one.
const BENDS = [[-3, -2.8], [0, -2.8], [2.6, -2.8], [3.8, -2.2], [3.7, -1.1], [2.5, -0.7], [1.6, 0.1], [2.4, 1], [3.8, 1.4], [4, 2.6], [3, 3.7], [1.4, 3.6], [0.7, 2.5], [0.2, 1.2], [-0.8, 0.6], [-1.6, 1.4], [-1.4, 2.8], [-2.3, 3.8], [-3.6, 3.3], [-3.9, 1.8], [-3.2, 0.4], [-3.9, -1], [-4, -2.2]]
const curve = (BENDS, i, t) => [0, 1].map((k) => { const [a, b, c, d] = [-1, 0, 1, 2].map((n) => BENDS[(i + n + BENDS.length) % BENDS.length][k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) })
const lineOf = (BENDS) => { // 800 points, all equally far apart: [x, y]
  const fine = []; for (let i = 0; i < BENDS.length; i++) for (let k = 0; k < 120; k++) fine.push(curve(BENDS, i, k / 120))
  const far = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; far.push(far[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])) }
  const out = []; for (let n = 0, i = 0; n < 800; n++) { const d = (far.at(-1) * n) / 800; while (far[i + 1] < d) i++; const a = fine[i], b = fine[(i + 1) % fine.length], t = (d - far[i]) / (far[i + 1] - far[i]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
  return out
}
export const LINE = lineOf(BENDS)
export const WIDE = 0.2 // from the middle of the road to its edge
export const rise = (x, y) => 0.1 + 0.1 * Math.sin(x * 0.55 + 0.4) * Math.cos(y * 0.5) // how high the road lies there
export const FRAME = { w: 2000, h: 1360, px: 100, at: [1000, 660] } // the picture: one unit to the side is px points, and the middle of the ground is at `at`
export const spot = (x, y, z) => [FRAME.at[0] + (x - y) * FRAME.px, FRAME.at[1] + ((x + y) / 2 - 1.2247 * z) * FRAME.px]
// The three races: the line, the picture, how high the way lies, how large a boat or a car is, how far apart they keep to the side, and how many of the 800 points they cover in one part of a race
const WATER = lineOf([[-3.6, -2.6], [-1, -3.4], [2, -3.2], [3.7, -1.9], [3.5, 0.7], [3.8, 2.7], [2, 3.7], [-0.1, 2.9], [-1.9, 3.7], [-3.7, 2.7], [-3.4, 0.2]])
const PASS = lineOf([[-3.8, 2.6], [-1.2, 3.8], [1.5, 3.4], [3.7, 3.9], [4.1, 2.3], [2.3, 1.7], [0.6, 0.9], [2.1, 0], [3.9, -0.6], [3.5, -2.1], [1.4, -1.8], [-0.4, -0.8], [-1.6, -2], [-3.3, -1.7], [-3.9, -0.4], [-2.3, 0.5], [-2.7, 1.6]])
const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const COURSES = {
  race: { art: 'track', line: LINE, rise, frame: FRAME, mid: [1000, 655], size: 11 / 15, cell: [136, 88, 68, 50], side: 0.07, lap: 900, gap: 1 },
  boats: { art: 'boats', line: WATER, rise: () => 0.03, frame: { w: 2000, h: 1420, px: 100, at: [1000, 740] }, mid: [1000, 715], size: 0.88, cell: [200, 130, 100, 78], side: 0.2, lap: 420, gap: 1.5, wake: true },
  rally: { art: 'rally', line: PASS, rise: (x, y) => 0.1 + 1.25 * soft(3.5, -6.5, x + y), frame: { w: 2000, h: 1660, px: 100, at: [1000, 1020] }, mid: [1000, 850], size: 0.62, cell: [136, 88, 68, 52], side: 0.06, lap: 700, gap: 1.2, dust: true },
}

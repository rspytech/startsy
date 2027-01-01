// What zoo.glsl has to know about every place on the ground: how high it lies, how far outside of the nearest fence, which fence, how far from the water.
import { YARDS, pond } from '../../src/world/art/zoo.js'

const fract = (v) => v - Math.floor(v), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c) }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = fract(x), g = fract(y), u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, b, t) => a + (b - a) * t; return m(m(hash(i, j), hash(i + 1, j), u), m(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
const fbm = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; a *= 0.5 } return s }
const PEAKS = [[-4.15, -4.1, 1.75, 2.2], [-4.3, -1.9, 1.2, 1.5], [-1.7, -4.35, 1.05, 1.5]]
export function plan(N = 1024) {
  const out = new Float32Array(N * N * 4)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * 10.4, y = ((j + 0.5) / N - 0.5) * 10.4, back = step(-3.2, -4.6, Math.min(x + 0.9 * step(0, 3, y), y + 1.1 * step(0.6, 3, x))), ridge = 1 - Math.abs(2 * fbm(x * 1.5 + 3, y * 1.5) - 1)
    const hill = back * (0.35 + PEAKS.reduce((n, [a, b, h, r]) => n + h * step(r, 0, Math.hypot(x - a, y - b)), 0) * (0.45 + 0.65 * ridge) + 0.1 * noise(x * 6, y * 6))
    let far = 9, k = 0; YARDS.forEach(([a, b, r], n) => { const e = Math.hypot(x - a, y - b) - r * (1 + 0.045 * Math.sin(Math.atan2(y - b, x - a) * 3 + n * 2)); if (e < far) { far = e; k = n } })
    const w = pond(x, y)
    out.set([0.1 + hill + 0.05 * (noise(x * 2.2, y * 2.2) - 0.5) * step(0, -0.3, far) - 0.12 * step(0.06, -0.08, w), far, k, w], (j * N + i) * 4)
  }
  return out
}

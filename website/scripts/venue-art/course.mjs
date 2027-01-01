// What course.glsl has to know about every place on the ground of the backwaters (0) and of the mountain pass (1): how far the way is, where along it, how high the ground lies, how much may grow there
import { COURSES } from '../../src/world/art/circuit.js'

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, mix = (a, b, t) => a + (b - a) * t
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
const ridge = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 6; i++) { s += a * (1 - Math.abs(2 * noise(x, y) - 1)) ** 2; x = x * 2.07 + 3.1; y = y * 2.07 + 1.7; a *= 0.48 } return s }
const PEAKS = [[-4.1, -4.1, 3.1, 2.5], [-1.5, -4.5, 2.3, 2.1], [1.1, -4.6, 1.7, 1.8], [-4.6, -2.5, 2, 1.7], [3.4, -4.4, 1.2, 1.6], [-4.7, 0.6, 0.8, 1.3]]
export function plan(kind, N = 1024) {
  const { line: L, rise } = COURSES[kind], out = new Float32Array(N * N * 4), far = (x, y) => { let best = 99, at = 0; for (let i = 0; i < 800; i++) { const d = (L[i][0] - x) ** 2 + (L[i][1] - y) ** 2; if (d < best) { best = d; at = i } } const b = L[(at + 1) % 800], a = L[(at + 799) % 800], ux = b[0] - a[0], uy = b[1] - a[1], n = Math.hypot(ux, uy), side = (ux * (y - a[1]) - uy * (x - a[0])) / n; return [Math.abs(side) < 0.25 && Math.sqrt(best) < 0.25 ? Math.abs(side) : Math.sqrt(best), at / 800, side < 0 ? -1 : 1] }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * 10.4, y = ((j + 0.5) / N - 0.5) * 10.4, [a, s, side] = far(x, y); let z, grow
    if (kind === 'boats') { const bank = a + 0.12 * (noise(x * 2.2, y * 2.2) - 0.5); z = mix(-0.22, 0.13 + 0.05 * noise(x * 1.4, y * 1.4), step(0.48, 0.70, bank)); grow = step(0.72, 0.9, bank) }
    else {
      const road = rise(x, y), lake = Math.hypot((x + 0.75) * 0.9, (y - 2.25) * 1.05); let high = 0; for (const [px, py, h, r] of PEAKS) { const d = Math.hypot(x - px, y - py) / r; high = Math.max(high, h * Math.max(0, 1 - d) ** 1.25) }
      z = road + step(0.22, 0.95, a) * (high * (0.62 + 0.75 * ridge(x * 0.8, y * 0.8)) + 0.34 * step(0.3, 1.3, a) * ridge(x * 0.7 + 5, y * 0.7) - 0.05) - step(0.95, 0.72, lake) * 0.34; grow = step(0.3, 0.45, a) * step(1.0, 1.1, lake) * step(0.5, 0.25, high)
    }
    out.set([a * side, s, z, grow], (j * N + i) * 4)
  }
  return out
}

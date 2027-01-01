// What track.glsl has to know about every place on the ground: see there.
import { LINE, WIDE, rise } from '../../src/world/art/circuit.js'

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const wave = (x, y) => Math.sin(x * 1.3 + 1) * Math.cos(y * 1.1 - 0.5) + 0.5 * Math.sin(x * 2.7 - y * 1.9) + 0.25 * Math.sin(x * 5.1 + y * 4.3)
export function plan(N = 1024) {
  const out = new Float32Array(N * N * 4), far = (x, y) => { let best = 9, at = 0; for (let i = 0; i < 800; i += 8) { const d = (LINE[i][0] - x) ** 2 + (LINE[i][1] - y) ** 2; if (d < best || !i) { best = d; at = i } } for (let i = at - 8; i < at + 8; i++) { const a = LINE[(i + 800) % 800], b = LINE[(i + 801) % 800], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy))), d = (a[0] + ux * t - x) ** 2 + (a[1] + uy * t - y) ** 2; if (d <= best) { best = d; at = i + t } } const a = LINE[(Math.floor(at) + 800) % 800], b = LINE[(Math.floor(at) + 801) % 800], side = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); return [Math.sqrt(best) * (side < 0 ? -1 : 1), ((at + 800) % 800) / 800] }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * 10.4, y = ((j + 0.5) / N - 0.5) * 10.4, [d, s] = far(x, y), a = Math.abs(d), lake = Math.hypot((x + 1.9) * 0.75, (y + 1.15) * 1.15)
    const built = y < -2.9 && x > -3.3 && x < 3.4 ? 1 : 0, hill = (step(-3.1, -4.6, y) * (1 - step(-3.9, -3.3, x) * step(3.9, 3.4, x)) * 0.62 + step(-4.2, -5, x) * 0.7 * step(3.4, 1, y)) * (0.7 + 0.3 * wave(x, y)) + 0.05 * wave(x, y)
    let z = rise(x, y) + Math.max(-0.05, hill) * step(WIDE + 0.06, WIDE + 0.75, a); if (built) z = rise(x, y) * step(0, 0.2, 0.3) * 0 + 0.1
    if (a < 0.5 && built) z = 0.1 + (rise(x, y) - 0.1) * step(0.45, 0.24, a)
    z -= step(1.15, 0.95, lake) * 0.3
    const near = Math.min(a, ...[0.25, 0.45, 0.65, 0.85].map((k) => Math.abs(far(x - k, y - k)[0]) - 0.02 + k * 0.05)) // nothing stands between the road and whoever looks at it
    const open = built || lake < 1.35 || (x > 0.4 && x < 2.4 && y > -2.2 && y < -1.2) || (x > 2.3 && x < 3.6 && y > -0.2 && y < 1) || (y < -2 && y > -2.9 && x < -1.5) || Math.max(Math.abs(x), Math.abs(y)) > 4.6
    const wood = open ? 0 : step(0.3, 0.46, near) * (0.35 + 0.65 * step(-0.35, 0.5, wave(x * 1.1 + 2, y * 1.1)))
    out.set([d, s, z, wood], (j * N + i) * 4)
  }
  return out
}

// startsy world: short sounds made by the browser itself (no files), and a tap you can feel on a phone. Both can be switched off
// in the game's settings, like the line with the stage; the choice stays in this browser, and so does whether somebody has had the tour
// (guided: Guide.jsx). Nothing sounds before the first tap.
const KEY = 'startsy.world.sound'
let ctx = null, out = null, last = 0
const ALL = { sound: true, buzz: true, stage: true, guided: false }, set = (() => { try { return { ...ALL, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return ALL } })()
export const choices = () => ({ ...set })
export function choose(k, v) { set[k] = v; try { localStorage.setItem(KEY, JSON.stringify(set)) } catch { /* for this visit only */ } }

function note(at, hz, long, { type = 'square', loud = 0.5, to = hz } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(hz, at); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + long)
  g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.001, at + long)
  o.connect(g).connect(out); o.start(at); o.stop(at + long + 0.02)
}
const row = (t, list, gap, long, opts) => list.forEach((hz, i) => note(t + i * gap, hz, long, opts))
const SOUNDS = {
  tap: (t) => { const k = 1 + Math.random() * 0.12; note(t, 620 * k, 0.05, { loud: 0.22 }); note(t + 0.045, 930 * k, 0.07, { loud: 0.2 }) },
  buy: (t) => row(t, [392, 523, 659], 0.045, 0.09, { loud: 0.3 }),
  double: (t) => { row(t, [523, 659, 784, 1047], 0.07, 0.16, { loud: 0.36 }); note(t + 0.28, 1047, 0.35, { type: 'triangle', loud: 0.6 }) },
  claim: (t) => { row(t, [784, 988, 1175, 1568], 0.055, 0.12, { loud: 0.3 }) },
  stage: (t) => { row(t, [392, 494, 587, 784, 988, 1175], 0.09, 0.2, { loud: 0.34 }); row(t + 0.56, [784, 988, 1175], 0, 0.7, { type: 'triangle', loud: 0.4 }) },
  rush: (t) => note(t, 220, 0.5, { type: 'sawtooth', loud: 0.22, to: 1100 }),
  event: (t) => row(t, [659, 523], 0.13, 0.2, { type: 'triangle', loud: 0.7 }),
  letter: (t) => row(t, [880, 1175], 0.1, 0.18, { type: 'triangle', loud: 0.6 }),
  no: (t) => note(t, 180, 0.14, { loud: 0.22, to: 120 }),
  open: (t) => note(t, 440, 0.05, { type: 'triangle', loud: 0.4, to: 560 }),
}
const BUZZ = { tap: 6, buy: 12, double: [15, 40, 25], claim: [10, 30, 20], stage: [20, 50, 20, 50, 60], rush: [30, 30, 30], no: 30 }
export function sound(kind) {
  if (!document.querySelector('.w-app')) return // only in the game: the owner's pages borrow its buttons
  if (set.buzz && BUZZ[kind] && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(BUZZ[kind])
  if (!set.sound || !navigator.userActivation?.hasBeenActive && !ctx) return
  try {
    if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.16; out.connect(ctx.destination) }
    if (ctx.state === 'suspended') ctx.resume()
    if (kind === 'tap' && ctx.currentTime - last < 0.05) return
    last = ctx.currentTime
    SOUNDS[kind]?.(ctx.currentTime + 0.01)
  } catch { /* a browser without sound */ }
}

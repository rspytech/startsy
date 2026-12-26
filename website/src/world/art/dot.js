// startsy world: Dot, the founder's mascot (lib/dot.js), as rows of colours, so that he can stand in the pictures of the game.
import { DOT, drawDot } from '../../lib/dot'

const kept = new Map()
let g = null
export function dotRows(pose = {}) {
  const key = JSON.stringify(pose)
  if (!kept.has(key)) {
    if (!g) { const c = document.createElement('canvas'); c.width = DOT.W; c.height = DOT.H; g = c.getContext('2d', { willReadFrequently: true }) }
    drawDot(g, pose)
    const d = g.getImageData(0, 0, DOT.W, DOT.H).data, hex = (i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')
    // his body is not in the middle of its canvas: only the part around it is kept
    kept.set(key, Array.from({ length: DOT.H }, (_, y) => Array.from({ length: 22 }, (_, x) => { const i = (y * DOT.W + x + 8) * 4; return d[i + 3] > 200 ? hex(i) : null })))
  }
  return kept.get(key)
}

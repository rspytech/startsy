// startsy world: tiny letters for signs in the pictures, five pixels high. Capital letters, figures and a few signs; whatever else a
// name is written in is left out, and then the sign stays empty (`fits`).
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '+': '000010111010000', '-': '000000111000000', '/': '001001010100100', '%': '101001010100101', '&': '010101010101011', '?': '110001010000010', ' ': '000000000000000',
}
const WIDE = { M: ['10001', '11011', '10101', '10001', '10001'], W: ['10001', '10001', '10101', '11011', '10001'], '.': ['0', '0', '0', '0', '1'], ',': ['00', '00', '00', '01', '10'], "'": ['1', '1', '0', '0', '0'], '!': ['1', '1', '1', '0', '1'], ':': ['0', '1', '0', '1', '0'], '(': ['01', '10', '10', '10', '01'], ')': ['10', '01', '01', '01', '10'] }
const rows = (c) => WIDE[c] || (G[c] && [0, 3, 6, 9, 12].map((i) => G[c].slice(i, i + 3)))
const plain = (s) => String(s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'")
export const fits = (s) => [...plain(s)].every(rows)
export const widthOf = (s) => [...plain(s)].reduce((n, c) => n + (rows(c)?.[0].length ?? 0) + 1, -1)
// Letters as rows of colours, the way Stage.put and people are drawn
export function letters(s, colour, rim = null) {
  const list = [...plain(s)].map(rows).filter(Boolean), out = Array.from({ length: 5 }, () => [])
  list.forEach((g, i) => { for (let y = 0; y < 5; y++) { if (i) out[y].push(null); for (const b of g[y]) out[y].push(b === '1' ? colour : null) } })
  if (!rim) return out
  const w = out[0].length, at = (x, y) => (y >= 0 && y < 5 && x >= 0 && x < w ? out[y][x] : null)
  return Array.from({ length: 7 }, (_, y) => Array.from({ length: w + 2 }, (_, x) => at(x - 1, y - 1) || ([-1, 0, 1].some((a) => [-1, 0, 1].some((b) => at(x - 1 + a, y - 1 + b))) ? rim : null)))
}
// The same for a normal canvas (the map of India)
export function write(g, s, x, y, colour, rim = '#0a0a0a') { letters(s, colour, rim).forEach((row, j) => row.forEach((c, i) => { if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1) } })) }

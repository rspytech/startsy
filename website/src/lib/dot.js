// Dot, startsy's mascot: a copy of the founder's dot.js (DOT.md). Only change: the retired tail code is left out
// and the two names are exported for the website. Draws on a 32 x 24 canvas; show it with image-rendering: pixelated.
// Pixel sprite on a 32×24 grid, feet on the bottom row. Brand cues from the logo:
//   · a green square body with the logo's dark-green offset shadow (one pixel down-right)
//   · the ↖ arrow from the bottom of the logo's S as a tuft on his head (no tail)
// Pose options: sq (-1 squash … +1 stretch), eyes (n|happy|wide|shut|worried|angry|sad|star|heart|wink|dizzy|sleepy|determined|squint), look (-1..1), lookY, arms (down|up|wave|point),
// mouth (none|smile|open|o|grin|frown|wavy|tongue|smirk|teeth), blush, tear, mark (!|?|heart|zz|spark|anger), arms also thumb|hips, walk (frame int), air (bool), blink (bool), sweat (bool), t (seconds, for wave)
const DOT = { W: 32, H: 24, CX: 19, C: { b: '#00DE62', d: '#00A84A', sh: 'rgba(0,223,95,0.4)', e: '#0A0A0A', hi: '#C8FFE0', m: '#063B1D', sw: '#8FD8FF' } };
// body box for a pose (grid units on the 32×24 canvas)
DOT.box = (o = {}) => { const sq = o.sq || 0; let bw = 10, bh = 10;
  if (sq <= -.5) { bw = 13; bh = 7 } else if (sq <= -.15) { bw = 11; bh = 9 } else if (sq >= .5) { bw = 8; bh = 12 } else if (sq >= .15) { bw = 9; bh = 11 }
  const feet = o.air ? 0 : 1; return { bw, bh, feet, bx: Math.round(DOT.CX - bw / 2), by: DOT.H - 1 - feet - bh - (o.air ? 1 : 0) } };
function drawDot(X, o = {}) {
  const C = DOT.C; X.clearRect(0, 0, DOT.W, DOT.H);
  const px = (x, y, c) => { if (x < 0 || y < 0 || x >= DOT.W || y >= DOT.H) return; X.fillStyle = c; X.fillRect(x, y, 1, 1) };
  const { bw, bh, feet, bx, by } = DOT.box(o);
  if (o.bare) { for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) px(bx + x + 1, by + y + 1, C.sh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) px(bx + x, by + y, C.b); return }
  // logo-style offset shadow (down-right), drawn first
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) px(bx + x + 1, by + y + 1, C.sh);
  // body: a square with crisp corners (it's a full stop, not a blob), darker right/bottom edge
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) px(bx + x, by + y, (x == bw - 1 || y == bh - 1) ? C.d : C.b);
  px(bx + 1, by + 1, C.hi); px(bx + 2, by + 1, C.hi); px(bx + 1, by + 2, C.hi);
  const Tx = bx, Ty = by - 5;   // the logo's ↖ arrow as a tuft on the head
  [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [0, 3], [1, 1], [2, 2], [3, 3], [4, 4]].forEach(([dx, dy]) => px(Tx + dx, Ty + dy, C.b));
  // feet
  if (feet) { const f = [bx + 2, bx + bw - 4]; f.forEach((x, i) => { const up = o.walk != null && ((o.walk + i) % 2); if (!up) { px(x, by + bh, C.d); px(x + 1, by + bh, C.d) } else { px(x, by + bh - 0, C.d) } }) }
  else { px(bx + 2, by + bh, C.d); px(bx + bw - 3, by + bh, C.d) }
  // arms
  const arms = o.arms || 'down', ay2 = by + Math.floor(bh * .55);
  const L = (x, y) => px(x, y, C.b);
  if (arms === 'up') { L(bx - 1, by + 1); L(bx - 1, by); L(bx - 2, by - 1); L(bx + bw, by + 1); L(bx + bw, by); L(bx + bw + 1, by - 1) }
  else if (arms === 'wave') { L(bx - 1, ay2); L(bx - 1, ay2 + 1); const u = Math.floor((o.t || 0) * 8) % 2; L(bx + bw, by + 1); L(bx + bw + (u ? 1 : 0), by); L(bx + bw + (u ? 1 : 0), by - 1) }
  else if (arms === 'L') { L(bx - 1, by + 1); L(bx - 1, by); L(bx - 2, by - 1); L(bx + bw, ay2); L(bx + bw, ay2 + 1) }
  else if (arms === 'R') { L(bx - 1, ay2); L(bx - 1, ay2 + 1); L(bx + bw, by + 1); L(bx + bw, by); L(bx + bw + 1, by - 1) }
  else if (arms === 'thumb') { L(bx - 1, ay2); L(bx - 1, ay2 + 1); L(bx + bw, ay2); L(bx + bw + 1, ay2); L(bx + bw + 1, ay2 - 1); L(bx + bw + 1, ay2 - 2) }
  else if (arms === 'hips') { L(bx - 1, ay2); L(bx - 2, ay2 - 1); L(bx - 1, ay2 + 1); L(bx + bw, ay2); L(bx + bw + 1, ay2 - 1); L(bx + bw, ay2 + 1) }
  else if (arms === 'point') { L(bx - 1, ay2); L(bx - 1, ay2 + 1); L(bx + bw, ay2); L(bx + bw + 1, ay2); L(bx + bw + 2, ay2) }
  else { L(bx - 1, ay2); L(bx - 1, ay2 + 1); L(bx + bw, ay2); L(bx + bw, ay2 + 1) }
  // eyes: two 2×2 squares (square like the dot), with a 1-pixel glint
  const look = Math.round(o.look || 0), lookY = Math.round(o.lookY || 0);
  const ey = by + Math.max(2, Math.floor(bh * .3)) + lookY, e1 = bx + Math.floor(bw * .2) + look, e2 = bx + bw - 2 - Math.floor(bw * .2) + look;
  const eyes = o.blink ? 'shut' : (o.eyes || 'n');
  const R = '#FF4D6D', Y = '#FFD84D', W = '#ffffff';
  const two = (ex, c = C.e) => { px(ex, ey, c); px(ex + 1, ey, c); px(ex, ey + 1, c); px(ex + 1, ey + 1, c) };
  [e1, e2].forEach((ex, side) => {
    if (eyes === 'happy') { px(ex, ey + 1, C.e); px(ex + 1, ey, C.e); px(ex + 2, ey + 1, C.e) }
    else if (eyes === 'shut') { px(ex, ey + 1, C.e); px(ex + 1, ey + 1, C.e) }
    else if (eyes === 'wide') { for (let y = -1; y < 2; y++) { px(ex, ey + y, C.e); px(ex + 1, ey + y, C.e) } px(ex, ey - 1, W) }
    else if (eyes === 'heart') { [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]].forEach(([x, y]) => px(ex + x - (side ? 0 : 1), ey - 1 + y, R)) }
    else if (eyes === 'star') { [[1, 0], [0, 1], [2, 1], [1, 2]].forEach(([x, y]) => px(ex + x - (side ? 0 : 1), ey - 1 + y, C.e)); px(ex + 1 - (side ? 0 : 1), ey, Y) }
    else if (eyes === 'dizzy') { [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].forEach(([x, y]) => px(ex + x - (side ? 0 : 1), ey - 1 + y, C.e)) }
    else if (eyes === 'wink') { if (side) { px(ex, ey, C.e); px(ex + 1, ey + 1, C.e); px(ex, ey + 1, C.e) } else { two(ex); px(ex + 1, ey, W) } }
    else if (eyes === 'sleepy') { px(ex, ey, C.d); px(ex + 1, ey, C.d); px(ex, ey + 1, C.e); px(ex + 1, ey + 1, C.e) }
    else if (eyes === 'squint') { const f = side ? [[1, -1], [0, 0], [1, 1]] : [[0, -1], [1, 0], [0, 1]]; f.forEach(([x, y]) => px(ex + x, ey + y, C.e)) }
    else if (eyes === 'sad') { px(ex, ey + 1, C.e); px(ex + 1, ey + 1, C.e); px(ex, ey, C.e); px(ex + 1, ey, C.e); px(ex + (side ? 0 : 1), ey, W) }
    else { two(ex); px(ex + 1, ey, W) }
  });
  // brows
  const br = (pts) => pts.forEach(([x, y]) => px(x, y, C.e));
  if (eyes === 'worried' || o.worried) br([[e1 - 1, ey - 2], [e1, ey - 2], [e2 + 1, ey - 2], [e2 + 2, ey - 2]]);
  if (eyes === 'angry') br([[e1 - 1, ey - 2], [e1, ey - 2], [e1 + 1, ey - 1], [e2 + 2, ey - 2], [e2 + 1, ey - 2], [e2, ey - 1]]);
  if (eyes === 'sad') br([[e1 - 1, ey - 1], [e1, ey - 2], [e1 + 1, ey - 2], [e2 + 2, ey - 1], [e2 + 1, ey - 2], [e2, ey - 2]]);
  if (eyes === 'determined') { br([[e1 - 1, ey - 1], [e1, ey - 1], [e1 + 1, ey - 1], [e2, ey - 1], [e2 + 1, ey - 1], [e2 + 2, ey - 1]]) }
  if (o.blush) { const P2 = '#FF8FA3'; px(e1 - 1, ey + 2, P2); px(e1, ey + 2, P2); px(e2 + 1, ey + 2, P2); px(e2 + 2, ey + 2, P2) }
  if (o.tear) { const k = Math.floor(((o.t || 0) * 2.5) % 3); px(e2, ey + 2 + k, C.sw); if (k < 2) px(e2, ey + 3 + k, C.sw) }
  // mouth
  const mx = bx + Math.floor(bw / 2) - 1, my = ey + 3; const mdef = { happy: 'smile', heart: 'smile', star: 'grin', sad: 'frown', angry: 'teeth', wink: 'smirk', dizzy: 'wavy', determined: 'flat' };
  const mo = o.mouth || mdef[eyes] || 'none'; const m = (pts, c = C.m) => pts.forEach(([x, y]) => px(mx + x, my + y, c));
  if (mo === 'smile') m([[-1, 0], [0, 1], [1, 1], [2, 0]]);
  else if (mo === 'open') m([[0, 0], [1, 0], [0, 1], [1, 1]]);
  else if (mo === 'o') m([[0, 0], [1, 0]]);
  else if (mo === 'grin') { m([[-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [1, 1]]); px(mx + 1, my + 1, '#FF7A8A') }
  else if (mo === 'frown') m([[-1, 1], [0, 0], [1, 0], [2, 1]]);
  else if (mo === 'wavy') m([[-1, 1], [0, 0], [1, 1], [2, 0]]);
  else if (mo === 'tongue') { m([[-1, 0], [0, 1], [1, 1], [2, 0]]); px(mx + 1, my + 2, '#FF7A8A') }
  else if (mo === 'smirk') m([[0, 1], [1, 1], [2, 0]]);
  else if (mo === 'teeth') { m([[-1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1]]); px(mx, my, W); px(mx + 1, my, W) }
  else if (mo === 'flat') m([[0, 1], [1, 1]]);
  // a little sign above the head, right of the tuft
  const mk = o.mark; if (mk) { const ax = bx + 7, ay = by - 6; const S = (pts, c) => pts.forEach(([x, y]) => px(ax + x, ay + y, c));
    if (mk === '!') S([[1, 0], [1, 1], [1, 2], [1, 4]], W);
    else if (mk === '?') S([[0, 0], [1, 0], [2, 0], [2, 1], [1, 2], [1, 4]], W);
    else if (mk === 'heart') S([[0, 1], [2, 1], [0, 2], [1, 2], [2, 2], [1, 3]], R);
    else if (mk === 'zz') { S([[0, 1], [1, 1], [2, 1], [3, 1], [2, 2], [1, 3], [0, 4], [1, 4], [2, 4], [3, 4]], W); S([[4, -3], [5, -3], [6, -3], [5, -2], [4, -1], [5, -1], [6, -1]], 'rgba(255,255,255,.6)') }
    else if (mk === 'spark') { S([[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], Y); px(bx - 3, by + 1, Y); px(bx - 2, by + 2, W) }
    else if (mk === 'anger') S([[0, 1], [1, 1], [1, 0], [3, 0], [3, 1], [4, 1], [0, 3], [1, 3], [1, 4], [3, 4], [3, 3], [4, 3]], R) }
  if (o.sweat) { px(bx + bw + 1, by + 1, C.sw); px(bx + bw + 1, by + 2, C.sw) }
}

export { DOT, drawDot }

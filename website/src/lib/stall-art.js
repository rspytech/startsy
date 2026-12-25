// The pictures of Dot's chai stall (components/Stall.jsx), drawn pixel by pixel. Show every canvas with image-rendering: pixelated.
const T = { alert: "#f26d6d", curb: "#2a2e2e", dark: "#0d0e0e", dash: "#3a3e3e", go: "#00de62", go2: "#00a84a", gold: "#f0bf45", gold2: "#8a6c22", ink: "#ffffff", low: "#5b6161", mid: "#8a8f8f", road: "#0c0d0d", roof: "#3a3f3f", soft: "#d4d4d4", warm: "#e9e2c4" };
const noise = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// One person's face, 18 x 18. The same person always looks the same.
export function drawFace(canvas, { id = 1, kind = "met", gender = "M", age = 30, mood = "" }) {
  canvas.width = canvas.height = 18; const g = canvas.getContext("2d"), p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, c = { "": T.mid, met: "#f2f2f2", mine: T.go, left: "#170d0d" }[kind], d = { "": T.low, met: "#a3a3a3", mine: T.go2, left: T.alert }[kind], hair = age > 57 ? T.soft : ["#3a3e3e", "#4b3a2b", "#33373c", "#57412e"][id % 4], ink = kind === "left" ? T.alert : "#0a0a0a";
  p(4, 5, 10, 10, c); p(13, 5, 1, 10, d); p(4, 14, 10, 1, d); if (kind === "left") { p(4, 5, 10, 1, d); p(4, 5, 1, 10, d); }
  if (gender === "F") { p(3, 3, 12, 3, hair); p(3, 6, 1, 7, hair); p(14, 6, 1, 7, hair); if (id % 2) p(12, 2, 3, 2, hair); } else { p(4, 3, 10, 2, hair); p(4, 5, id % 2 ? 3 : 1, 1, hair); p(13, 5, 1, 1, hair); }
  p(6, 8, 2, 2, ink); p(10, 8, 2, 2, ink); if (kind !== "left") { p(7, 8, 1, 1, T.ink); p(11, 8, 1, 1, T.ink); } if (age > 57) p(5, 7, 8, 1, T.roof);
  if (mood === "sad") { p(7, 13, 1, 1, ink); p(8, 12, 2, 1, ink); p(10, 13, 1, 1, ink); } else if (mood === "flat") p(7, 12, 4, 1, ink); else { p(7, 12, 1, 1, ink); p(8, 13, 2, 1, ink); p(10, 12, 1, 1, ink); }
  p(5, 15, 2, 1, d); p(11, 15, 2, 1, d);
}

// The four things on the counter, 12 x 12 each:
const GOOD = {
  chai: ["....5...5...", "...5...5....", "....5...5...", ".1111111111.", ".1222222221.", ".1333333331.", "..13323331..", "..13333231..", "..13233331..", "...133331...", "...133331...", "...111111..."],
  samosa: ["............", ".....444....", "....465554..", "...4655554..", "...4655554..", "..46555554..", "..465555554.", ".4655555554.", ".4655555554.", "465555555554", "446464646464", ".4444444444."],
  paper: ["............", ".7777777777.", ".7888888887.", ".7888888887.", ".7777777777.", ".7555778887.", ".7555777777.", ".7555778887.", ".7777777777.", ".7888878887.", ".7777777777.", ".5555555555."],
  coconut: [".......7....", "......7.....", "......7.....", "...aa7aaa...", "..abd7ddaa..", ".abbdddaaac.", ".abbaaaaaac.", ".abaaaaaacc.", ".aaaaaaaacc.", ".caaaaaaccc.", "..ccaaaccc..", "...cccccc..."],
}, INK = { 1: "#cfd4d4", 2: "#cf8a45", 3: "#a8622a", 4: T.gold2, 5: T.mid, 6: "#ffe08a", 7: "#f2f2f2", 8: T.roof, a: "#4f8f55", b: "#83bd84", c: "#2f5f38", d: T.warm };
export function drawGood(canvas, id) {
  const g = canvas.getContext("2d"); g.clearRect(0, 0, 12, 12);
  GOOD[id].forEach((r, y) => [...r].forEach((v, x) => { const c = v === "5" && id === "samosa" ? "#d99a3a" : INK[v]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }));
}
// What Dot sees from behind the counter: his awning, two bulbs, the houses across the road at night.
export function drawStreet(canvas) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext("2d"), p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, road = H - 15;
  p(0, 0, W, H, "#0a0a0a");
  for (let x = -5, i = 0; x < W; i++) {
    const w = 15 + Math.floor(noise(i, 1) * 12), h = 26 + Math.floor(noise(i, 2) * (H - 58));
    p(x, road - h, w, h, i % 2 ? "#141616" : "#191c1c"); p(x, road - h, w, 1, T.curb); if (i % 3 !== 1) { p(x + 3, road - h - 5, 5, 5, "#101212"); p(x + 3, road - h - 5, 5, 1, T.curb); }
    for (let a = x + 3; a < x + w - 3; a += 5) for (let b = road - h + 4; b < road - 6; b += 7) p(a, b, 2, 3, noise(a, b, 3) < 0.3 ? "#6e6a55" : "#0d0e0e");
    x += w;
  }
  p(0, road, W, 1, T.curb); p(0, road + 1, W, H, T.road); for (let x = 2; x < W; x += 12) p(x, road + 7, 6, 1, T.dash);
  for (let x = 0; x < W; x++) { const s = Math.floor(x / 6), k = x % 6, low = k === 0 || k === 5 ? 9 : 10; p(x, 0, 1, low, s % 2 ? T.dark : T.go); if (!(s % 2)) p(x, low - 1, 1, 1, T.go2); }
  for (const x of [Math.round(W * 0.32), Math.round(W * 0.68)]) { p(x, 10, 1, 4, T.low); p(x - 1, 14, 3, 3, T.gold); p(x, 15, 1, 1, "#fff6da"); }
}

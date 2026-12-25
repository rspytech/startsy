// The world's pictures, drawn pixel by pixel in startsy's colours: a town, India made of people, and one person's face.
// Show every canvas with image-rendering: pixelated. No images, no packages.
const T = {
  ground: "#111313", path: "#1b1e1e", path2: "#191b1b", curb: "#2a2e2e", road: "#0c0d0d", dash: "#3a3e3e", zebra: "#474c4c", pool: "#262a28", roof: "#3a3f3f", left: "#2b2f2f", right: "#1e2121", edge: "#5b6161", dark: "#0d0e0e", lit: "#d9d2b4", warm: "#e9e2c4", tan: "#a49e86",
  dim: "#141616", ink: "#ffffff", soft: "#d4d4d4", mid: "#8a8f8f", low: "#5b6161", go: "#00de62", go2: "#00a84a", gold: "#f0bf45", gold2: "#8a6c22", alert: "#f26d6d", tree: "#2c322f",
};
const G = Object.fromEntries(Object.entries({ // small signs, one per industry and necessity
  food: "001111100/010000010/111111111/111111111/000000000/111111111/111111111/000000000/111111111/111111111", farm: "0001000/0101010/0111110/0011100/0101010/0111110/0001000/0001000", shops: "0011100/0100010/1111111/1111111/1111111/1111111/1111111", looks: "011000110/111111111/111111111/001111100/001111100/001111100/001111100",
  carry: "11111111/11100111/11100111/11111111/11111111/11111111/11111111", home: "0001000/0011100/0111110/1111111/0111110/0110110/0110110", learn: "111101111/100010001/101010101/100010001/101010101/100010001/111111111", care: "0110110/1111111/1111111/0111110/0011100/0001000", money: "1111111/0001100/1111111/0001100/1111000/0110000/0011000/0001100",
  fun: "0100000/0111000/0111100/0111111/0111100/0111000/0100000", travel: "000010000/000111000/010111100/111111110/111111111/111111111", green: "0001000/0100010/0011100/1011101/0011100/0100010/0001000", own: "11111/11111/11111/11111/11111", public: "1100011/1100011/1111111/1111111/1100011/1100011/1100011", power: "000110/001100/011000/111110/001100/011000/110000",
}).map(([k, v]) => [k, v.split("/")]));
export { G as SIGNS };
const noise = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const seen = {}, rgb = (c) => (seen[c] ??= (255 << 24) | (parseInt(c.slice(5, 7), 16) << 16) | (parseInt(c.slice(3, 5), 16) << 8) | parseInt(c.slice(1, 3), 16)) >>> 0;

// One town. canvas: any size, 260 x 346 fits a phone at 1.5 screen pixels each. Everything stands on tiles: x runs to the lower right, y to
// the lower left, z up. The two roads cross at (0, 0).
//   kind "M" metro, "C" city, "T" town, "V" villages; seed: the place's number; festival: true hangs the lamps
//   shops: [{ id, mark: an industry, mine }], mine first; people: [{ id, kind: "" | "met" | "mine" | "left", talks }]; you: a 32 x 24 canvas with Dot
//   tick: count it up twice a second and people walk
//   slab: cut out a piece of town this many tiles from the crossing to each edge, on a clear background (0 = town up to every edge);
//   cut: how far its left and right ends reach (7 and 10.5 hold every building and fit a phone)
//   rise(d): how far a thing d tiles from the crossing has come out of the ground, 0 to 1 (null = everything stands)
// Returns where things are, in canvas pixels, for the page's tags and taps: { bank: [x, y], fuel, phone, power, mandi, public, you, shops: { id: [x, y] }, people: [[id, x, y]] }
const grounds = new Map(); // the ground looks the same every time and is the slow part: drawn once per picture size
export function drawTown(canvas, { kind = "C", seed = 1, festival = false, shops = [], people = [], you = null, tick = 0, slab = 0, cut = 2 * slab, rise = null, ox = canvas.width / 2, oy = Math.round(canvas.height * 0.595) } = {}) {
  const W = canvas.width, H = canvas.height, buf = new Uint32Array(W * H), spots = { shops: {}, people: [] };
  let sink = 0; // how deep the building being drawn still is in the ground
  const at = (x, y, z = 0) => [Math.round(ox + (x - y) * 16), Math.round(oy + (x + y) * 8 - (z > 0 ? Math.max(0, z - sink) : z))], px = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < W && y < H) buf[(y | 0) * W + (x | 0)] = rgb(c); }, val = (p, ...a) => (typeof p === "function" ? p(...a) : p);
  const flat = (x0, y0, x1, y1, z, paint) => { // ground or roof
    if (sink && z > 0) { z = Math.round(z - sink); if (z <= 0) return; }
    const top = Math.max(0, at(x0, y0)[1] - z - 1), low = Math.min(H - 1, at(x1, y1)[1] - z + 1), l = Math.max(0, at(x0, y1)[0] - 1), r = Math.min(W - 1, at(x1, y0)[0] + 1);
    for (let Y = top; Y <= low; Y++) for (let X = l; X <= r; X++) { const u = (X + 0.5 - ox) / 16, v = (Y + 0.5 - oy + z) / 8, x = (u + v) / 2, y = (v - u) / 2; if (x >= x0 && x < x1 && y >= y0 && y < y1) px(X, Y, val(paint, x - x0, y - y0, X, Y)); }
  };
  const wall = (side, a, b, c, z0, z1, paint) => { // the two walls we can see: paint(column, height, columns, full height)
    const n = Math.round((b - a) * 16), [sx, sy] = side === "l" ? at(a, c) : at(c, b);
    const deep = Math.round(sink);
    for (let i = 0; i < n; i++) for (let h = deep ? Math.max(z0, deep) : z0; h < z1; h++) px(sx + i, sy + (side === "l" ? i >> 1 : -((i + 1) >> 1)) - h + deep - 1, val(paint, i, h - z0, n, z1 - z0));
  };
  const box = (x0, y0, x1, y1, z0, z1, l = T.left, r = T.right, t = T.roof, edge = T.edge) => { wall("l", x0, x1, y1, z0, z1, l); wall("r", y0, y1, x1, z0, z1, r); flat(x0, y0, x1, y1, z1, t); if (edge) { wall("l", x0, x1, y1, z1, z1 + 1, edge); wall("r", y0, y1, x1, z1, z1 + 1, edge); } };
  const panes = (s, tone, lit, { fw = 7, fh = 10, left = 3, base = 4 } = {}) => (i, h, n, top) => { const c = Math.floor((i - left) / fw), f = Math.floor((h - base) / fh), a = i - left - c * fw, b = h - base - f * fh; if (c < 0 || f < 0 || a > 2 || b > 3 || left + c * fw + 3 > n - 2 || base + f * fh + 4 > top - 2) return tone; const r = noise(s, c * 7 + 3, f * 13 + 1); return r < lit ? (r < lit * 0.35 && a === 1 ? T.tan : T.lit) : T.dim; };
  const tank = (x, y, z) => box(x, y, x + 0.42, y + 0.42, z, z + 8, (i, h) => (h % 3 === 1 ? "#232727" : "#181b1b"), (i, h) => (h % 3 === 1 ? "#191c1c" : "#101212"), "#2b3030", "#333939"); // the black water tank on every roof
  const lamps = (x0, y0, x1, y1, z) => { if (!festival) return; const put = (x, y, bright) => { const [a, b] = at(x, y, z + 1); px(a, b - 1, T.gold); if (bright) px(a, b - 2, "#fff0c2"); }; for (let i = 0; i < (x1 - x0) * 16; i += 4) put(x0 + i / 16, y1, i % 8 === 0); for (let i = 2; i < (y1 - y0) * 16; i += 4) put(x1, y1 - i / 16, i % 8 === 2); };
  const sign = (x, y, z, mark, back = T.ink, shade = "#a3a3a3") => { const g = G[mark] || G.own, w = g[0].length + 6, h = g.length + 4, [a, b] = at(x, y, z), l = a - (w >> 1), top = b - h - 3; if (z && z - sink < 3) return [a, top]; for (const i of [2, w - 3]) for (let k = 0; k < 4; k++) px(l + i, b - k, T.low); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(l + i, top + j, g[j - 2]?.[i - 3] === "1" ? T.dark : i === w - 1 || j === h - 1 ? shade : back); return [a, top]; };
  const post = (x, y, n, c = T.low) => { const [a, b] = at(x, y); for (let k = 0; k < n; k++) px(a, b - k, c); return [a, b]; };

  const build = {
    flats({ x0, y0, x1, y1, h, s }) { box(x0, y0, x1, y1, 0, h, panes(s, T.left, 0.56), panes(s + 9, T.right, 0.5), (a, b) => (a < 0.12 || b < 0.12 || a > x1 - x0 - 0.12 || b > y1 - y0 - 0.12 ? "#474d4d" : T.roof)); tank(x0 + 0.3, y0 + 0.3, h); if (h > 50) tank(x0 + 0.95, y0 + 0.4, h); lamps(x0, y0, x1, y1, h); },
    house({ x0, y0, x1, y1, h, s }) { const l = panes(s, T.left, 0.7, { fw: 9, left: 13, base: 5 }); box(x0, y0, x1, y1, 0, h, (i, k, n, m) => (i > 4 && i < 9 && k < 9 ? "#121414" : l(i, k, n, m)), panes(s + 5, T.right, 0.6, { fw: 9, base: 5 })); if (kind !== "V" || s % 3 === 0) tank(x0 + 0.25, y0 + 0.25, h); lamps(x0, y0, x1, y1, h); },
    shop({ x0, y0, x1, y1, h = 21, shop }) { // a startup: lit front, striped awning, its sign on the roof. Green = mine
      const m = shop.mine, a = m ? T.go : T.soft, b = m ? T.go2 : T.mid, lip = 0.34, front = (tone, shade, board) => (i, k, n) => (k < 11 && i > 3 && i < n - 4 ? (k < 5 ? (i % 6 < 5 ? shade : T.dark) : (i + k) % 9 === 0 ? "#b7ae8c" : m ? T.warm : "#8f8a76") : k > 12 && k < h - 1 && i > 1 && i < n - 2 ? board : tone);
      box(x0, y0, x1, y1, 0, h, front(T.left, "#4b4f4b", a), front(T.right, "#3c403c", b)); wall("l", x0 + 0.1, x1 + lip, y1 + lip, 9, 12, (i) => (i % 6 < 3 ? a : T.dark)); wall("r", y0 + 0.1, y1 + lip, x1 + lip, 9, 12, (i) => (i % 6 < 3 ? b : T.dark));
      flat(x0 + 0.1, y1, x1 + lip, y1 + lip, 12, (p) => (Math.floor(p * 16) % 6 < 3 ? a : T.path)); flat(x1, y0 + 0.1, x1 + lip, y1 + lip, 12, (p, q) => (Math.floor(q * 16) % 6 < 3 ? b : T.path)); tank(x0 + 0.25, y0 + 0.3, h); lamps(x0, y0, x1, y1, h);
      spots.shops[shop.id] = sign((x0 + x1) / 2 + 0.25, (y0 + y1) / 2 + 0.25, h, shop.mark, a, b);
    },
    bank({ x0, y0, x1, y1, h = 27 }) { const face = (tone, col, door) => (i, k, n) => (k < 3 ? "#454a4a" : k > 20 ? (k === 21 ? "#6a7070" : tone) : i % 7 < 2 ? col : i > (n >> 1) - 5 && i < (n >> 1) + 4 && k < 14 ? door : k > 6 && k < 15 ? T.tan : T.dark); box(x0, y0, x1, y1, 0, h, face("#363b3b", T.mid, T.warm), face("#262a2a", T.low, "#b7ae8c"), "#434848"); lamps(x0, y0, x1, y1, h); spots.bank = sign((x0 + x1) / 2 + 0.1, (y0 + y1) / 2 + 0.1, h, "money"); },
    fuel({ x0, y0, x1, y1 }) {
      flat(x0, y0, x1, y1, 0, (a, b, X, Y) => ((X + Y) % 2 ? "#3a3d38" : "#2f3230")); const leg = (x, y) => box(x, y, x + 0.14, y + 0.14, 0, 19, "#7b8080", "#4a4f4f", T.soft, null); leg(x0 + 0.15, y0 + 0.15); leg(x1 - 0.3, y0 + 0.15); leg(x0 + 0.15, y1 - 0.3);
      for (const x of [x0 + 0.65, x0 + 1.4]) box(x, y1 - 1.05, x + 0.34, y1 - 0.79, 0, 10, (i, k) => (k > 5 && k < 9 ? T.warm : T.soft), T.mid, T.ink, null); leg(x1 - 0.3, y1 - 0.3);
      box(x0, y0, x1, y1, 19, 25, (i, k) => (k > 0 && k < 5 ? "#c9c9c9" : "#777d7d"), (i, k) => (k > 0 && k < 5 ? T.mid : "#4a4f4f"), "#4a5050"); lamps(x0, y0, x1, y1, 25); spots.fuel = at((x0 + x1) / 2, (y0 + y1) / 2, 27);
    },
    phone({ x0, y0, x1, y1, h = 17 }) {
      box(x0, y0, x1, y1, 0, h, (i, k, n) => (k < 9 && i > 3 && i < n - 4 ? (k < 3 ? "#5a5f58" : T.lit) : k > 10 ? T.soft : T.left), (i, k, n) => (k < 9 && i > 3 && i < n - 4 ? T.tan : k > 10 ? T.mid : T.right)); const [sx, sy] = at((x0 + x1) / 2, (y0 + y1) / 2, h), up = 58;
      for (let k = 0; k < up; k++) { const w = Math.round(6 - (4.4 * k) / up), s = k % 8, a = Math.round((s / 4) * w); px(sx - w, sy - k, "#9aa0a0"); px(sx + w, sy - k, "#6b7171"); px(sx - w + a, sy - k, T.low); px(sx + w - a, sy - k, T.low); if (!s) for (let i = -w; i <= w; i++) px(sx + i, sy - k, "#7b8080"); }
      for (const [dx, dy] of [[-5, up - 9], [4, up - 11], [-1, up - 2]]) for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) px(sx + dx + i, sy - dy - k, i === 2 ? "#a3a3a3" : "#f2f2f2"); for (let k = 0; k < 6; k++) px(sx, sy - up - 7 - k, T.soft); px(sx, sy - up - 13, T.alert); px(sx + 1, sy - up - 13, T.alert);
      for (const [r, c] of [[8, "#b5b9b9"], [12, "#7b8080"], [16, "#4a4f4f"]]) if ((tick + r / 4) % 4 !== 1) for (let a = -0.62; a <= 0.62; a += 0.02) for (const d of [1, -1]) px(Math.round(sx + (d > 0 ? 1 : 0) + d * Math.cos(a) * r), Math.round(sy - up - 8 + Math.sin(a) * r), c); spots.phone = [sx + 14, sy - 22];
    },
    public({ x0, y0, x1, y1, h = 31 }) { const l = panes(41, "#3c4141", 0.8, { fw: 6, base: 3, left: 2 }); box(x0, y0, x1, y1, 0, h, (i, k, n, m) => (i > (n >> 1) - 6 && i < (n >> 1) + 5 && k < 11 ? (i === n >> 1 ? T.dark : T.warm) : l(i, k, n, m)), panes(43, "#292d2d", 0.75, { fw: 6, base: 3, left: 2 }), "#4a5050"); lamps(x0, y0, x1, y1, h); spots.public = sign((x0 + x1) / 2 + 0.1, (y0 + y1) / 2 + 0.1, h, "public"); },
    mandi({ x0, y0, x1, y1 }) { // open stalls under striped cloth, sacks and crates in front
      for (let r = 0; r < 2; r++) { const a = y0 + r * 1.2, b = a + 0.78; box(x0, a, x1, b, 0, 5, (i, k) => (k > 2 ? [T.gold2, "#6a7070", "#9a9f9f", T.low, "#b7ae8c"][Math.floor(i / 5) % 5] : "#33302a"), "#2b2a26", (p, q, X, Y) => (noise(X, Y, 3) < 0.5 ? "#6a6450" : noise(X, Y, 4) < 0.5 ? "#8f8a76" : "#4b4f4b"), null); for (const x of [x0, (x0 + x1) / 2 - 0.05, x1 - 0.12]) box(x, b - 0.1, x + 0.09, b, 5, 14, "#7b8080", "#4a4f4f", T.roof, null); wall("l", x0, x1, b + 0.1, 13, 16, (i) => (i % 8 < 4 ? T.soft : T.roof)); wall("r", a, b + 0.1, x1, 13, 16, (i) => (i % 8 < 4 ? T.mid : T.curb)); flat(x0, a, x1, b + 0.1, 16, (p) => (Math.floor(p * 16) % 8 < 4 ? "#b9bdbd" : T.roof)); }
      spots.mandi = at((x0 + x1) / 2 - 0.4, (y0 + y1) / 2, 20);
    },
    power({ x0, y0, x1, y1 }) { flat(x0, y0, x1, y1, 0, "#202423"); for (const x of [x0 + 0.25, x0 + 1.25]) { box(x, y0 + 0.3, x + 0.6, y0 + 0.9, 2, 14, (i) => (i % 3 ? "#6a7070" : T.left), (i) => (i % 3 ? "#4a4f4f" : T.right), T.mid); for (const d of [0.12, 0.36]) { const [a, b] = at(x + d, y0 + 0.6, 15); for (let k = 0; k < 5; k++) px(a, b - k, k % 2 ? T.low : T.soft); } } wall("l", x0, x1, y1, 0, 7, (i, k) => (i % 4 === 0 || k === 6 || k === 2 ? "#6a7070" : null)); wall("r", y0, y1, x1, 0, 7, (i, k) => (i % 4 === 0 || k === 6 || k === 2 ? "#4a4f4f" : null)); spots.power = sign(x0 + 0.55, y1 + 0.05, 0, "power"); },
    field({ x0, y0, x1, y1, s }) { flat(x0, y0, x1, y1, 0, (a, b, X, Y) => (Math.floor(b * 5) % 2 ? (noise(X, Y, s) < 0.6 ? "#353b30" : "#262b24") : "#1a1c19")); },
    tree({ x, y, s = 1 }) { const [a, b] = at(x, y), r = Math.round(6 * s); for (let k = 0; k < 5; k++) { px(a, b - k, "#4a3f30"); px(a + 1, b - k, "#33302a"); } for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j * 1.25 < r * r + noise(i, j, a) * r) px(a + i, b - 4 - r + j, i + j < -r * 0.4 ? "#3a423d" : noise(i, j, b) < 0.12 ? "#434b46" : i + j > r * 0.7 ? "#1f2422" : T.tree); },
    lamp({ x, y }) { const [a, b] = post(x, y, 21, "#7b8080"); for (let i = 0; i < 5; i++) px(a + i, b - 21, T.mid); for (let i = 3; i < 6; i++) { px(a + i, b - 20, "#fff6da"); px(a + i, b - 19, T.lit); } },
    pole({ x, y }) { const [a, b] = post(x, y, 33); for (let i = -3; i <= 3; i++) px(a + i, b - 31, "#6a7070"); },
    bus({ x, y }) { box(x, y, x + 0.62, y + 2.1, 2, 14, (i, k) => (k > 5 && k < 10 ? T.warm : k === 4 ? T.ink : "#9aa0a0"), (i, k) => (k > 5 && k < 10 && i % 6 < 5 ? (noise(i / 6, 5) < 0.75 ? T.lit : "#33302a") : k === 3 || k === 4 ? T.soft : "#747a7a"), "#a9aeae"); for (const d of [0.35, 1.6]) { const [a, b] = at(x + 0.62, y + d); for (let i = -2; i < 3; i++) for (let k = 0; k < 4; k++) if (Math.abs(i) < 2 || k % 3) px(a + i, b - k, "#0a0a0a"); } },
    auto({ x, y, along }) { const [w, d] = along ? [0.42, 0.78] : [0.78, 0.42]; box(x, y, x + w, y + d, 1, 6, "#7b8080", T.low, T.roof, null); const side = (c) => (i, k, n) => (k < 4 && i > 1 && i < n - 2 ? "#101212" : c); box(x + 0.03, y + 0.03, x + w - 0.03, y + d - 0.03, 6, 12, side("#c79a35"), side(T.gold2), T.gold, null); const [a, b] = at(x + w, y + d); px(a - 2, b - 3, "#fff6da"); px(a - 1, b - 3, "#fff6da"); },
    bike({ x, y }) { const [a, b] = at(x, y), pal = { 1: T.mid, 2: T.dark, 3: T.soft, 4: T.low, 5: "#7b8080" }; ["000111000000", "000121000000", "000111033330", "001111133330", "000111133330", "000044444400", "055004440550", "505500005055", "055000000550"].forEach((r, j) => [...r].forEach((v, i) => v !== "0" && px(a - 6 + i, b - 8 + j, pal[v]))); },
    // A person is a small square, like Dot: grey = a stranger, white = you have met, green = your customer, hollow red = left you or is unhappy
    person({ x, y, p, i: n }) {
      const [a, b] = at(x, y), k = p.kind || "", v = Math.floor(noise(p.id, 7) * 5), c = { "": ["#8d9292", "#7f8484", "#9aa0a0", "#747a7a", "#a3a8a8"][v], met: T.ink, mine: T.go, left: T.alert }[k], d = { "": T.low, met: "#a3a3a3", mine: T.go2, left: T.alert }[k], hair = ["#2b2f2f", T.roof, null, "#4a4f4f", "#c9c9c9"][Math.floor(noise(p.id, 9) * 5)], eye = k === "left" ? T.alert : k ? "#0a0a0a" : "#4a4f4f";
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const rim = i % 4 === 0 || j % 4 === 0; px(a - 2 + i, b - 6 + j, k === "left" ? (rim ? c : "#170d0d") : !k && hair && !j ? hair : i === 4 || j === 4 ? d : c); }
      px(a - 1, b - 4, eye); px(a + 1, b - 4, eye); const leg = k ? d : T.roof; px(a - 1, b - 1 - (tick + n) % 2, leg); px(a + 1, b - 1 - (tick + n + 1) % 2, leg);
      if (p.talks) ["0111110", "1111111", "1010101", "1111111", "0111110", "0010000"].forEach((r, j) => [...r].forEach((q, i) => px(a - 1 + i, b - 14 + j, q === "1" ? T.ink : j === 2 ? "#0a0a0a" : null))); // has something to say
      spots.people.push([p.id, a, b - 4]);
    },
    you({ x, y }) { const [a, b] = at(x, y); spots.you = [a, b - 8]; const d = you.getContext("2d").getImageData(0, 0, 32, 24).data; for (let j = 0; j < 24; j++) for (let i = 0; i < 32; i++) if (d[(j * 32 + i) * 4 + 3] > 200) px(a - 19 + i, b - 23 + j, "#" + [0, 1, 2].map((q) => d[(j * 32 + i) * 4 + q].toString(16).padStart(2, "0")).join("")); },
  };

  // The ground: paths, two roads that cross again every 8 tiles, and pools of light under the street lamps
  const lights = [[-4.05, -1.2], [1.2, -5], [-1.2, 5], [5, 1.2], [-5, -1.2], [1.2, 1.2], [-6.8, 1.2], [1.2, 6.6], [-9.2, -9.2], [6.8, -1.2]], near = (v) => Math.abs(v - Math.round(v / 8) * 8);
  const size = [W, H, ox, oy, slab, cut].join(), edge = slab || 26, before = grounds.get(size);
  if (before) buf.set(before);
  else {
  if (!slab) buf.fill(rgb("#0a0a0a"));
  else for (const side of ["l", "r"]) wall(side, slab - cut, slab, slab, -9, 0, (i, h) => (h > 7 ? T.curb : h > 5 ? (side === "l" ? "#1d2020" : "#171a1a") : noise(i >> 2, h >> 1, 9) < 0.16 ? "#1b1e1e" : side === "l" ? "#141616" : "#101212")); // the cut earth
  flat(-edge, -edge, edge, edge, 0, (p, q, X, Y) => {
    const x = p - edge, y = q - edge;
    if (slab && Math.abs(x - y) > cut) return null;
    const dx = near(x), dy = near(y), glow = Math.min(...lights.map(([a, b]) => (x - a) ** 2 + (y - b) ** 2)), bright = glow < 0.75 || (glow < 1.7 && (X + Y) % 2 === 0), plain = bright ? "#1a1c1b" : T.road;
    if (dx < 0.95 && dy < 0.95) return plain;
    if (dx < 0.95 || dy < 0.95) { const [along, across, side] = dx < 0.95 ? [y, dx, x] : [x, dy, y], end = near(along); return end > 1.02 && end < 1.5 && across < 0.85 ? (Math.floor(side * 5 + 100) % 2 ? T.zebra : T.road) : across < 0.045 && end > 1.7 && Math.floor(along * 1.6 + 200) % 2 ? T.dash : plain; }
    return dx < 1.02 || dy < 1.02 ? T.curb : dx < 1.42 || dy < 1.42 ? (bright ? "#2c302e" : (Math.floor(x * 4 + 200) + Math.floor(y * 4 + 200)) % 2 ? T.path : T.path2) : bright ? T.pool : noise(X, Y) < 0.03 ? "#1a1d1c" : T.ground;
  });
  if (grounds.size > 7) grounds.clear();
  grounds.set(size, buf.slice());
  }
  if (festival) flat(-1.74, -1.74, -0.74, -0.74, 0, (a, b) => { const dx = a - 0.5, dy = b - 0.5, d = Math.hypot(dx, dy) * 2, k = (Math.atan2(dy, dx) * 8) / (2 * Math.PI), petal = Math.abs(k - Math.round(k)); return d > 1 ? null : d < 0.16 ? T.gold : d > 0.9 ? "#cfcfcf" : d > 0.3 && d < 0.8 && petal < 0.32 * Math.sin(((d - 0.3) / 0.5) * Math.PI) ? (Math.round(k) % 2 ? T.gold : "#f2f2f2") : d > 0.82 ? T.curb : null; }); // a rangoli at the door

  // Who stands where. The necessities have fixed plots, the first shop gets the corner, homes fill the rest.
  const lot = (is, x0, y0, x1, y1, more) => ({ is, x0, y0, x1, y1, ...more }), r = (n) => noise(seed, n, 5), home = (n, x0, y0, x1, y1, tall) => { const h = { M: 52 + 40 * r(n), C: 40 + 34 * r(n), T: 24 + 20 * r(n), V: 0 }[kind]; return kind === "V" && r(n + 40) < 0.55 ? lot("field", x0, y0, x1, y1, { s: n }) : tall && h ? lot("flats", x0, y0, x1, y1, { h: Math.round(h), s: seed * 31 + n }) : lot("house", x0, y0, x1, y1, { h: Math.round(15 + 9 * r(n)), s: seed * 17 + n }); };
  const plots = [[-3.75, -3.5, -1.75, -1.75], [4.7, 4.8, 6.5, 6.5], [-4, 4.6, -2, 6.35], [1.8, -6.5, 3.6, -4.75], [4.7, -3.7, 6.5, -1.9]], things = [
    ...plots.map((q, i) => (shops[i] ? lot("shop", ...q, { shop: shops[i] }) : home(60 + i, ...q, i === 0))), lot("phone", -6.5, -6.5, -4.6, -4.6), lot("fuel", -4.2, 1.75, -1.75, 4), lot("bank", 1.75, -4, 4, -1.75), lot("power", 1.75, 1.8, 3.9, 3.1), lot("public", 4.4, 1.7, 6.6, 4), lot("mandi", 1.75, 4.2, 4, 6.6),
    ...[[-6.55, -3.7, -4.35, -1.7, 1], [-3.7, -6.5, -1.7, -4.3, 1], [-6.6, 1.7, -4.8, 3.8, 1], [-11.5, -3.8, -9.6, -1.8, 1], [-14.4, -6.4, -12.4, -4.6], [-11.4, -6.6, -9.6, -4.7], [-3.9, -11.6, -1.9, -9.6, 1], [-6.5, -11.5, -4.7, -9.6], [-6.4, -14.4, -4.6, -12.4], [-11.6, -11.6, -9.6, -9.6], [-14.4, -11.6, -12.4, -9.6, 1], [-11.6, -14.4, -9.6, -12.4, 1], [-3.8, 9.6, -1.8, 11.6], [9.6, -3.8, 11.6, -1.8], [1.8, 9.6, 3.8, 11.4], [9.6, 1.8, 11.4, 3.8], [9.6, 9.6, 11.6, 11.6]].map(([a, b, c, d, tall], i) => home(i + 1, a, b, c, d, tall)),
    ...[[1.65, 3.6], [4.1, -4.5], [-1.6, 6.9], [6.9, 4.4], [-7, -1.6], [-1.6, -6.95], [4.3, 6.9], [-9.4, -7], [-7, -9.4], [-4.5, 4.4]].map(([x, y], i) => ({ is: "tree", x, y, s: 0.85 + 0.25 * r(i + 80) })), ...lights.map(([x, y]) => ({ is: "lamp", x, y })), ...[3.4, -3.3, -8.8, 8.9].map((y) => ({ is: "pole", x: 1.3, y })),
    { is: "bus", x: -0.72, y: -5.6 }, { is: "auto", x: 2.6, y: 0.3 }, { is: "auto", x: -3.4, y: -0.62 }, { is: "auto", x: 0.3, y: 4.6, along: true }, { is: "bike", x: -0.4, y: 0.55 }, { is: "bike", x: 5.2, y: -0.35 },
  ];
  // Customers queue at my door; everyone else walks the paths, always near the same spot
  const queue = [[-1.2, -2.75], [-1.26, -3.2], [-1.18, -3.65], [-1.24, -4.1], [-0.2, -0.9], [-2.15, -1.2], [-2.6, -1.25], [-3.05, -1.18]], walk = [];
  const free = (x, y) => { const [X, Y] = at(x, y); return (!slab || (Math.max(Math.abs(x), Math.abs(y)) < slab - 0.25 && Math.abs(x - y) < cut - 0.4)) && X > 5 && X < W - 5 && Y > (slab ? 5 : H * 0.2) && Y < H - 14 && Math.hypot(x + 0.62, y + 1.9) > 1 && queue.every(([a, b]) => Math.hypot(x - a, y - b) > 0.5); }; // in view, and not in anybody's way
  for (const s of [-1.22, 1.22, -6.9, 6.9, -9.15, 9.15]) for (let v = -9; v <= 9; v += 0.66) if (near(v) > 1.5) { if (free(s, v)) walk.push([s, v, 1]); if (free(v, s)) walk.push([v, s, 0]); }
  const taken = new Set(); let q = 0;
  people.forEach((p, i) => { if (p.at) { things.push({ is: "person", x: p.at[0], y: p.at[1], p, i }); return; } if (p.kind === "mine" && q < queue.length) { const [x, y] = queue[q++]; things.push({ is: "person", x, y, p, i }); return; } let n = Math.floor(noise(p.id, 3) * walk.length); for (let j = 0; taken.has(n) && j < walk.length; j++) n = (n + 7) % walk.length; if (taken.has(n)) return; taken.add(n); const [x, y, up] = walk[n], sway = 0.22 * Math.sin((tick + p.id * 5) / 3); things.push({ is: "person", x: x + (up ? 0 : sway), y: y + (up ? sway : 0), p, i }); });
  if (you) things.push({ is: "you", x: -0.62, y: -1.9 });
  const far = (o) => (o.x0 !== undefined ? (o.x0 + o.x1 + o.y0 + o.y1) / 2 - (o.is === "field" ? 9 : 0) : o.x + o.y + ({ bus: 1.36, auto: 0.6 }[o.is] || 0)); // far things first
  const inside = (o) => !slab || (o.x0 !== undefined ? Math.min(o.x0, o.y0) >= -slab && Math.max(o.x1, o.y1) <= slab && Math.max(o.x1 - o.y0, o.y1 - o.x0) <= cut : Math.abs(o.x - o.y) < cut - 0.2 && Math.min(o.x, o.y) >= -slab && Math.max(o.x, o.y + ({ bus: 2.1, auto: 0.8 }[o.is] || 0.2)) <= slab);
  const tall = { phone: 90, fuel: 26, bank: 28, public: 32, mandi: 17, power: 14, shop: 22, field: 0 }, up = (o) => (rise ? Math.min(1, Math.max(0, rise(o.x0 !== undefined ? Math.max(Math.abs(o.x0 + o.x1), Math.abs(o.y0 + o.y1)) / 2 : Math.max(Math.abs(o.x), Math.abs(o.y)), o))) : 1);
  things.filter(inside).sort((a, b) => far(a) - far(b)).forEach((o) => { const r = up(o); if (r <= 0 || (r < 1 && o.x0 === undefined)) return; sink = r < 1 ? (1 - r) * (o.h || tall[o.is] || 20) : 0; build[o.is](o); sink = 0; });
  const string = (a, b, sag, bulbs) => { const [x0, y0] = at(...a), [x1, y1] = at(...b), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const f = i / n, x = Math.round(x0 + (x1 - x0) * f), y = Math.round(y0 + (y1 - y0) * f + sag * 4 * f * (1 - f)); px(x, y, bulbs ? "#33302a" : T.roof); if (bulbs && i % 5 === 2) for (const d of [1, 2]) px(x, y + d, [T.gold, "#fff0c2", T.lit][((i / 5) | 0) % 3]); } };
  for (const [a, b] of [[-8.8, -3.3], [-3.3, 3.4], [3.4, 8.9]]) if (!slab || (a > -slab && b < slab && up({ x: 1.3, y: a }) >= 1)) string([1.3, a, 31], [1.3, b, 31], 4);
  if (festival && !slab) { string([-1.75, -4.5, 40], [1.8, -4.8, 22], 7, 1); string([-4.6, -1.7, 32], [-4.2, 1.75, 25], 7, 1); }
  canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), W, H), 0, 0);
  return spots;
}

// India made of people, one small square each, never a border. people: [{ lat, lon, ... }]; colour(p) gives a tone, { c, top, hollow } or null.
export function drawIndia(canvas, people, { colour, size = () => 1, scale = 3, pad = 6, zoom = 1, dx = 0, dy = 0 }) { // zoom and dx, dy (CSS pixels): the part being looked at
  const w = canvas.width / scale, h = canvas.height / scale, g = canvas.getContext("2d"), k = Math.min((w - 2 * pad) / 27.2, (h - 2 * pad) / 29.2) * zoom, at = (p) => [w / 2 + dx * zoom + ((p.lon - 68.2) * 0.92 - 12.51) * k, h / 2 + dy * zoom + (36.2 - p.lat - 14.6) * k];
  g.clearRect(0, 0, canvas.width, canvas.height);
  for (const top of [0, 1, 2]) for (const p of people) { const c = colour(p); if (!c || (c.top || 0) !== top) continue; const [x, y] = at(p), s = size(p) * scale; g.fillStyle = g.strokeStyle = c.c || c; g.lineWidth = scale * 0.7; if (c.hollow) g.strokeRect(x * scale - s / 2, y * scale - s / 2, s, s); else g.fillRect(Math.round(x * scale - s / 2), Math.round(y * scale - s / 2), Math.round(s), Math.round(s)); }
  return at; // where a place is, for names and taps
}

// One person's face, 18 x 18. The same person always looks the same.
export function drawFace(canvas, { id = 1, kind = "met", gender = "M", age = 30, mood = "" }) {
  canvas.width = canvas.height = 18; const g = canvas.getContext("2d"), p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, c = { "": T.mid, met: "#f2f2f2", mine: T.go, left: "#170d0d" }[kind], d = { "": T.low, met: "#a3a3a3", mine: T.go2, left: T.alert }[kind], hair = age > 57 ? T.soft : ["#3a3e3e", "#4b3a2b", "#33373c", "#57412e"][id % 4], ink = kind === "left" ? T.alert : "#0a0a0a";
  p(4, 5, 10, 10, c); p(13, 5, 1, 10, d); p(4, 14, 10, 1, d); if (kind === "left") { p(4, 5, 10, 1, d); p(4, 5, 1, 10, d); }
  if (gender === "F") { p(3, 3, 12, 3, hair); p(3, 6, 1, 7, hair); p(14, 6, 1, 7, hair); if (id % 2) p(12, 2, 3, 2, hair); } else { p(4, 3, 10, 2, hair); p(4, 5, id % 2 ? 3 : 1, 1, hair); p(13, 5, 1, 1, hair); }
  p(6, 8, 2, 2, ink); p(10, 8, 2, 2, ink); if (kind !== "left") { p(7, 8, 1, 1, T.ink); p(11, 8, 1, 1, T.ink); } if (age > 57) p(5, 7, 8, 1, T.roof);
  if (mood === "sad") { p(7, 13, 1, 1, ink); p(8, 12, 2, 1, ink); p(10, 13, 1, 1, ink); } else if (mood === "flat") p(7, 12, 4, 1, ink); else { p(7, 12, 1, 1, ink); p(8, 13, 2, 1, ink); p(10, 12, 1, 1, ink); }
  p(5, 15, 2, 1, d); p(11, 15, 2, 1, d);
}

// Dot's chai stall (components/Stall.jsx). The four things on the counter, 12 x 12 each:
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

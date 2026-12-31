#version 300 es
// One car in a photo studio, light ray by light ray (studio.mjs). Car: x runs to the front, y from the middle, z up; 5 units are a metre.
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp usampler3D;
uniform sampler2D curves, rects, mats, bits; // curves: how high the body and the roof are and how wide it is, along x. bits: pillars, doors, panes
uniform sampler3D parts; uniform usampler3D partMat; uniform vec3 partSize;
uniform vec2 res, at; uniform float px, seed; uniform int way, spp;
uniform float L, low, R, tyre, chin, brow, bow, bowBack, round_, roundRoof, tum, high, x0, x1, sill, crown; uniform vec2 wheels; uniform vec3 mirror, arc; uniform vec4 open_; // open_: from x, to x, how wide, from how high: a car without a roof
uniform int spokes, white, nRects, nPillars, nDoors, nPanes, mPaint, mTop, mFrame, mCap, mRim, seats;
layout(location = 0) out vec4 A; layout(location = 1) out vec4 B; layout(location = 2) out vec4 C;
const float ZS = 0.8165, PI = 3.14159265;
const int PAINT = 1, TONE = 2, SEAM = 3, PLAIN = 4, METAL = 5, GLASS = 6, LAMP = 7, REDL = 8, RUBBER = 9;
uvec4 st;
float rnd() { st = st * 1664525u + 1013904223u; st.x += st.y * st.w; st.y += st.z * st.x; st.z += st.x * st.y; st.w += st.y * st.z; st ^= st >> 16u; st.x += st.y * st.w; st.y += st.z * st.x; return float(st.x >> 8) / 16777216.0; }
float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.0); return max(a, b) + h * h * 0.25 / k; }
float smin(float a, float b, float k) { return -smax(-a, -b, k); }
vec4 curve(float x) { float u = clamp((x + 2.0) * 32.0, 0.0, 1278.0); int i = int(u); return mix(texelFetch(curves, ivec2(i, 0), 0), texelFetch(curves, ivec2(i + 1, 0), 0), u - float(i)); }
float ends(float f, float h, float w) { return L - bow * pow(f / w, 2.6) - chin * max(0.0, 1.0 - h * 2.4) - brow * pow(max(0.0, h - 0.5), 1.5); }
float starts(float f, float h, float w) { return 0.35 * max(0.0, 1.0 - h * 2.0) + 0.7 * max(0.0, h - 0.6) + bowBack * pow(f / w, 2.6); }
float body(vec3 p) {
  float f = abs(p.y); vec4 c = curve(p.x); float w = c.z, h = clamp((p.z - low) / (c.x - low), -0.2, 1.3);
  float d = min(length(p.xz - vec2(wheels.x, R)), length(p.xz - vec2(wheels.y, R))), mid = smoothstep(wheels.x + R, wheels.x + R + 1.6, p.x) * (1.0 - smoothstep(wheels.y - R - 1.6, wheels.y - R, p.x));
  float s = w * (1.0 - 0.075 * pow(max(0.0, (h - 0.62) / 0.38), 2.0) - 0.05 * pow(max(0.0, (0.35 - h) / 0.35), 1.5)) - 0.1 * mid * exp(-pow((h - 0.36) / 0.17, 2.0)) + 0.2 * exp(-pow((d - R - 0.35) / 0.55, 2.0));
  float dx = min(abs(p.x - wheels.x), abs(p.x - wheels.y)), over = R + sqrt(max(0.0, (R + 0.8) * (R + 0.8) - dx * dx)), top = c.x - crown * f * f / (w * w);
  if (dx < R + 0.8) top = mix(top, smax(top, over, 0.5), smoothstep(w - tyre - 1.8, w - tyre * 0.6, f));
  float o = smax(p.z - top, f - s, round_);
  o = smax(o, p.x - ends(f, h, w), round_ * 0.9); o = smax(o, starts(f, h, w) - p.x, round_ * 0.9); o = smax(o, low - p.z, 0.2);
  float well = max(d - R - 0.3, w - tyre - 0.7 - f); // where the wheels turn
  o = max(o, -well);
  if (open_.z > 0.0) o = smax(o, -max(max(abs(p.x - (open_.x + open_.y) * 0.5) - (open_.y - open_.x) * 0.5, f - open_.z), open_.w - p.z), 0.25);
  return o * 0.75;
}
vec4 cabinAt(vec3 p, out float side) { // its distance; how far from the roof line, how far from the side
  float f = abs(p.y), w0 = curve(p.x).z, x = p.x + 0.9 * f * f / (w0 * w0) * clamp((p.x - (x0 + x1) * 0.52) / 3.0, -1.0, 1.0); vec4 c = curve(x), e = curve(x + 0.05);
  float k = (e.y - c.y) * 20.0, t = (p.z - c.y + 0.32 * f * f / (w0 * w0)) / sqrt(1.0 + k * k), b = curve(p.x).x, g = w0 * (0.93 - tum * pow(clamp((p.z - b) / (high - b), 0.0, 1.2), 1.25));
  side = f - g;
  return vec4(max(smax(t, side, roundRoof), b - 0.7 - p.z), t, x, k);
}
float cabin(vec3 p) { if (open_.z > 0.0) return 99.0; float s; return cabinAt(p, s).x * 0.8; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float wheel(vec3 p, out int m) {
  float s = p.x > (wheels.x + wheels.y) * 0.5 ? wheels.y : wheels.x, w = curve(s).z - 0.12, T = tyre * 0.5;
  vec3 q = vec3(p.x - s, abs(p.y) - (w - T), p.z - R); float r = length(q.xz), rr = R * (white == 1 ? 0.62 : 0.72), o = q.y - T;
  m = RUBBER;
  if (r > R + 1.0) return r - R - 0.4;
  float ty = max(length(max(vec2(r - R + 0.35, abs(q.y) - T + 0.35), 0.0)) + min(max(r - R + 0.35, abs(q.y) - T + 0.35), 0.0) - 0.35, rr - r);
  ty += 0.02 * smoothstep(R * 0.93, R * 0.97, r) * step(0.5, fract(q.y * 2.2)); // its tread
  float best = ty, v;
  v = max(abs(r - rr + 0.03) - 0.07, abs(q.y) - T + 0.1); if (v < best) { best = v; m = 100 + mRim; } // the edge of the rim
  float a = atan(q.z, q.x), n = float(max(spokes, 1));
  if (spokes <= 1) { v = max(r - rr, abs(o + 0.16 + 0.22 * (r / rr) * (r / rr) + 0.05 * smoothstep(0.03, 0.0, abs(r - rr * 0.62) - 0.03)) - 0.06); if (v < best) { best = v; m = 100 + mRim; } }
  else {
    float u = (fract(a / (2.0 * PI) * n + 0.25) - 0.5) * 2.0 * PI / n, side = abs(r * sin(u)), wide = n > 8.0 ? rr * mix(0.085, 0.07, r / rr) : rr * mix(0.17, 0.11, r / rr);
    if (n < 8.0) side = abs(side - rr * 0.1 * smoothstep(0.25, 0.9, r / rr)); // spokes that split
    v = max(max(side - wide, r - rr), abs(o + 0.2 + 0.18 * (1.0 - r / rr) + 0.3 * side) - 0.09); if (v < best) { best = v; m = 100 + mRim; }
    v = max(r - rr * 0.2, abs(o + 0.36) - 0.14); if (v < best) { best = v; m = 100 + mRim; }
    v = max(r - rr * 0.09, abs(o + 0.24) - 0.05); if (v < best) { best = v; m = 96; }
    v = max(r - rr * 0.76, abs(o + 0.95) - 0.06); if (v < best) { best = v; m = 97; } // the brake behind it
    vec2 z = vec2(cos(a - 2.6), sin(a - 2.6)) * r; v = max(max(abs(z.x - rr * 0.62) - rr * 0.2, abs(z.y) - rr * 0.36), abs(o + 0.85) - 0.2); if (v < best) { best = v; m = 95; }
  }
  v = max(r - rr, abs(o + 1.4) - 0.1); if (v < best) { best = v; m = 98; }
  return best * 0.85;
}
float part(vec3 p) {
  vec3 q = vec3(p.x + 1.0, p.y + partSize.y * 0.5, p.z / ZS), e = q - clamp(q, vec3(0.05), partSize - 0.05); float out_ = length(e);
  return texture(parts, (q - e) / partSize).r * 0.8 + out_ * 0.7;
}
float glassHouse(vec3 p) { vec3 q = vec3(p.x - mirror.x, abs(p.y) - curve(mirror.x).z - 0.3, p.z - mirror.z); if (dot(q, q) > 9.0) return length(q) - 1.5; float k = length(q / vec3(0.42, 0.62, 0.4)); return min((k - 1.0) * 0.38, box(q + vec3(0.1, 0.45, 0.2), vec3(0.18, 0.4, 0.07), 0.05)); }
float map(vec3 p, out int m) { // m: 0 body, 1 cabin, 2 a part, 3 mirror, 90 and more: wheels
  float d = body(p), v = cabin(p); m = 0;
  if (v < d) m = 1;
  d = min(d, v);
  int k; v = wheel(p, k); if (v < d) { d = v; m = k + (k < 90 ? 1000 : 0); }
  v = part(p); if (v < d) { d = v; m = 2; }
  if (mirror.x > 0.0) { v = glassHouse(p); if (v < d) { d = v; m = 3; } }
  return d;
}
float map(vec3 p) { int m; return map(p, m); }
vec3 normal(vec3 p, int m) { float e = m == 2 ? 0.09 : m == 0 || m == 1 ? 0.03 : 0.012; vec2 h = vec2(1, -1); return normalize(h.xyy * map(p + h.xyy * e) + h.yyx * map(p + h.yyx * e) + h.yxy * map(p + h.yxy * e) + h.xxx * map(p + h.xxx * e)); }
bool march(vec3 o, vec3 d, out float t, out int m) {
  vec3 a = (vec3(-1.6, -8.5, 0) - o) / d, b = (vec3(L + 1.8, 8.5, partSize.z * ZS) - o) / d, lo = min(a, b), hi = max(a, b); t = max(0.0, max(lo.x, max(lo.y, lo.z))); float far = min(hi.x, min(hi.y, hi.z));
  if (far <= t) return false;
  for (int i = 0; i < 190; i++) { float v = map(o + d * t, m); if (v < 0.004) return true; t += max(v, 0.004); if (t > far) return false; }
  return false;
}
// what it is made of
struct Mat { int kind; vec3 c; float rough, coat, glow, k; };
Mat of(int id) { vec4 a = texelFetch(mats, ivec2(id, 0), 0), b = texelFetch(mats, ivec2(id, 1), 0); return Mat(int(a.w), a.rgb, b.x, b.y, b.z, 1.0); }
Mat plain(vec3 c, float rough, float coat) { return Mat(PLAIN, c, rough, coat, 0.0, 1.0); }
Mat pick(bool one, Mat a, Mat b) { if (one) return a; return b; }
Mat look(int kind, int id, vec2 uv, vec2 hs, vec2 raw, float n, float duty, int b) { // uv: from the middle of its field, hs: half of its size
  float edge = min(hs.x - abs(uv.x), hs.y - abs(uv.y));
  if (kind == 1) return of(fract((raw.x * n + 0.5) * 0.5) < 0.5 ? id : b);
  if (kind == 2) return of(fract(raw.y * n * 0.5) > 0.5 ? b : id);
  if (kind == 3) { vec2 g = vec2(raw.x + raw.y * 0.8, raw.x - raw.y * 0.8) * 3.6; g = abs(fract(g) - 0.5); if (edge < 0.05) return of(id); return pick(max(g.x, g.y) > 0.37, of(id), plain(vec3(0.004), 0.6, 0.0)); }
  if (kind == 5) { bool ink = abs(uv.y) < hs.y * 0.5 && abs(uv.x) < hs.x * 0.84 && fract(uv.x * 4.6 + 0.2) < 0.62 && sin(floor(uv.x * 4.6 + 0.2) * 7.1 + floor(uv.y * 9.0) * 3.7) > -0.55; return pick(edge < 0.03 || ink, plain(vec3(0.02), 0.4, 0.4), plain(vec3(0.72), 0.4, 0.5)); }
  if (kind == 4) return of(fract((raw.x + n * duty * 0.5) / n) < duty ? id : b);
  Mat m = of(id);
  if (m.kind == LAMP && hs.y > 0.2) { // a housing with projectors and a line of light
    float l = min(hs.y - abs(uv.y), hs.x - abs(uv.x)); int count = max(1, int(hs.x / hs.y * 0.62 + 0.3)); float s = hs.x * 2.0 / float(count), u = mod(uv.x + hs.x, s) - s * 0.5, r = length(vec2(u, uv.y)) / (min(hs.y, s * 0.5) * 0.74);
    if (l < 0.035) return plain(vec3(0.01), 0.2, 1.0);
    if (l < 0.09 && uv.y < 0.0) { m.glow *= 0.35; m.c *= 0.8; return m; }
    if (r < 0.55) return Mat(LAMP, vec3(0.9, 0.95, 1.0), 0.1, 1.0, 0.75, 1.0);
    if (r < 0.95) return Mat(METAL, vec3(0.6), 0.12, 0.0, 0.0, 1.0);
    return Mat(METAL, vec3(0.07, 0.075, 0.08), 0.25, 0.0, 0.0, 1.0);
  }
  if (m.kind == REDL && hs.y > 0.22) { float l = min(hs.y - abs(uv.y), hs.x - abs(uv.x)); if (l < 0.035) return plain(vec3(0.02, 0.0, 0.0), 0.2, 1.0); if (l < 0.17) return m; m.glow *= 0.12; m.c *= 0.55; }
  return m;
}
bool field(int part_, vec2 q, float s, float depth, out Mat m) { // the first field at this place. q: how far from the middle (or along) and how high, in the units of the drawing
  for (int i = 0; i < nRects; i++) {
    vec4 a = texelFetch(rects, ivec2(0, i), 0), b = texelFetch(rects, ivec2(1, i), 0), c = texelFetch(rects, ivec2(2, i), 0);
    if (int(c.x) != part_) continue;
    if (c.w > 0.0) { vec2 o = q - vec2(a.x < 0.0 ? s + a.x : a.x, a.y); float r = length(o); if (r < c.w && depth < b.z) { r /= c.w; m = of(int(r > 0.86 && c.z >= 0.0 ? c.z : b.x)); if (m.kind == LAMP && r > 0.5 && (r < 0.68 || r > 0.78)) m = Mat(METAL, vec3(r < 0.68 ? 0.7 : 0.25), 0.12, 0.0, 0.0, 1.0); return true; } continue; }
    float f0 = a.x, f1 = a.y; if (part_ < 2) { f0 = f0 < 0.0 ? s + f0 : f0; f1 = f1 == 0.0 ? s + 3.0 : f1 < 0.0 ? s + f1 : f1; if (f0 == 0.0) f0 = -f1; f1 = min(f1, 60.0); }
    if (depth > b.z) continue;
    vec2 u = vec2(q.x, q.y - (q.x - max(f0, 0.0)) * b.w), lo = vec2(f0, a.z), hi = vec2(f1, a.w), seen = vec2(min(hi.x, part_ < 2 ? s : hi.x), hi.y), mid = (lo + hi) * 0.5, hs = (hi - lo) * 0.5; float r = min(0.28, min(hs.x, hs.y) * 0.6);
    vec2 e = abs(u - mid) - hs + r; if (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) > r) continue;
    vec2 m2 = (lo + seen) * 0.5; m = look(int(b.y), int(b.x), u - m2, max((seen - lo) * 0.5, 0.01), vec2(q.x, q.y), texelFetch(rects, ivec2(3, i), 0).x, texelFetch(rects, ivec2(3, i), 0).y, int(texelFetch(rects, ivec2(3, i), 0).z)); return true;
  }
  return false;
}
Mat seam() { return Mat(SEAM, vec3(0.01), 0.5, 0.0, 0.0, 0.14); }
Mat material(vec3 p, vec3 n, int id) {
  if (id >= 1000) return pick(white == 1 && length(vec2(p.x - (p.x > (wheels.x + wheels.y) * 0.5 ? wheels.y : wheels.x), p.z - R)) < R * 0.84 && abs(n.y) > 0.6, plain(vec3(0.75, 0.72, 0.64), 0.6, 0.0), plain(vec3(0.016), 0.65, 0.12));
  if (id >= 100) return of(id - 100);
  if (id == 95) return plain(vec3(0.5, 0.02, 0.015), 0.3, 0.8);
  if (id == 96) return Mat(METAL, vec3(0.75), 0.15, 0.0, 0.0, 1.0);
  if (id == 97) return Mat(METAL, vec3(0.42), 0.35, 0.0, 0.0, 1.0);
  if (id == 98) return plain(vec3(0.006), 0.8, 0.0);
  if (id == 3) return pick(n.x < -0.75, plain(vec3(0.02), 0.05, 1.0), pick(p.z < mirror.z - 0.18, plain(vec3(0.012), 0.35, 0.6), of(mCap)));
  if (id == 2) { vec3 q = vec3(p.x + 1.0, p.y + partSize.y * 0.5, p.z / ZS) - n * 0.09; ivec3 s = textureSize(partMat, 0), i = ivec3(q / partSize * vec3(s)); uint best = 0u; float near = 99.0; for (int k = -2; k < 3; k++) for (int j = -2; j < 3; j++) for (int h = -2; h < 3; h++) { uint v = texelFetch(partMat, clamp(i + ivec3(h, j, k), ivec3(0), s - 1), 0).r; float d = float(h * h + j * j + k * k); if (v > 0u && d < near) { near = d; best = v; } } float f = abs(p.y), w = curve(p.x).z; Mat m = of(best == 0u ? mPaint : int(best)), m2; if (m.kind == PAINT && n.x > 0.15 && L - p.x < 5.0 && field(4, vec2(f, p.z / ZS), w * 0.985, 0.0, m2)) return m2; return m; }
  float f = abs(p.y), z = p.z / ZS; vec4 c = curve(p.x); Mat m; float w = c.z;
  if (id == 1 && p.z > c.x - crown - 0.02) {
    float side; vec4 k = cabinAt(p, side); float up = z - c.x / ZS; bool beside = side > k.y - 0.02; vec3 rub = vec3(0.008);
    if (arc.z > 0.0 && abs(length(vec2(p.x - arc.x, (z - arc.y) * 1.05)) - arc.z) < 0.2 && p.x < arc.x + 2.6 && beside) return Mat(METAL, vec3(0.8), 0.12, 0.0, 0.0, 1.0);
    if (beside) {
      if (k.y > -0.4 || side < -0.3) return of(mFrame);
      if (k.y > -0.47) return plain(rub, 0.2, 1.0);
      if (up < 0.16) return plain(rub, up < 0.09 ? 0.4 : 0.2, 1.0);
      for (int i = 0; i < nPillars; i++) { vec4 q = texelFetch(bits, ivec2(i, 0), 0); float d = abs(p.x - q.x - q.y * up); bool outer = i == 0 || i == nPillars - 1; if (d < q.z * (outer ? 1.0 : 0.72)) return pick(outer, of(mFrame), plain(rub, 0.12, 1.0)); if (d < q.z + 0.07 && outer) return plain(rub, 0.2, 1.0); }
      return Mat(GLASS, vec3(0.02, 0.03, 0.03), 0.0, 1.0, 0.0, 1.0);
    }
    for (int i = 0; i < nPanes; i++) { vec4 q = texelFetch(bits, ivec2(i, 2), 0); if (k.z > q.x && k.z < q.y) { if (side > -0.36) return of(mFrame); if (side > -0.52 || (k.z - q.x) * sqrt(1.0 + k.w * k.w) < 0.18 || (q.y - k.z) * sqrt(1.0 + k.w * k.w) < 0.18 || up < 0.1) return plain(rub, 0.1, 1.0); return Mat(GLASS, vec3(0.02, 0.03, 0.03), 0.0, 1.0, 0.0, 1.0); } }
    if (side > -0.42 && mTop != mFrame) return of(mFrame);
    m = of(mTop); if (m.kind == PAINT && abs(side + 0.5) < 0.04) return seam();
    return m;
  }
  float h = clamp((p.z - low) / (c.x - low), 0.0, 1.2), s = w * 0.985, ahead = ends(f, h, w) - p.x, behind = p.x - starts(f, h, w);
  if (open_.z > 0.0 && p.x > open_.x - 0.05 && p.x < open_.y + 0.05 && f < open_.z + 0.03 && p.z < c.x - 0.3) return plain(vec3(0.2, 0.095, 0.04), 0.5, 0.2);
  if (n.z < -0.6) return plain(vec3(0.01), 0.8, 0.0);
  if (length(p.xz - vec2(wheels.x, R)) < R + 0.33 || length(p.xz - vec2(wheels.y, R)) < R + 0.33) if (abs(n.y) < 0.5 && n.z < 0.3 && f < w - 0.12) return plain(vec3(0.006), 0.9, 0.0);
  if (ahead < 4.5 && n.x > 0.1 && field(4, vec2(f, z), s, ahead, m)) return m;
  if (ahead < 4.5 && field(0, vec2(f, z), s, ahead, m) && (m.kind != PLAIN || n.x > 0.45)) return m; // a dark opening looks forward, it does not run round the corner
  if (behind < 3.0 && field(1, vec2(f, z), s, behind, m)) return m;
  bool beside = abs(n.y) > 0.55;
  if (beside) {
    if (arc.z > 0.0 && p.x < arc.x + 2.6) { float r = length(vec2(p.x - arc.x, (z - arc.y) * 1.05)); if (abs(r - arc.z) < 0.2) return Mat(METAL, vec3(0.8), 0.12, 0.0, 0.0, 1.0); if (r > arc.z && r < arc.z + 1.1 && p.x < arc.x - 1.0 && z > 2.0) return plain(vec3(0.006), 0.6, 0.0); }
    if (field(2, vec2(p.x, z), 0.0, 0.0, m)) return m;
    if (z < sill) return plain(vec3(0.014), 0.45, 0.35);
    float bot = max(sill, low / ZS + 0.6);
    for (int i = 0; i < nDoors; i++) if (abs(p.x - texelFetch(bits, ivec2(i, 1), 0).x) < 0.042 && z > bot + 0.35) return seam();
    if (nDoors > 0 && p.x > texelFetch(bits, ivec2(0, 1), 0).x && p.x < texelFetch(bits, ivec2(nDoors - 1, 1), 0).x && abs(z - bot - 0.35) < 0.045) return seam();
  }
  if (p.z < low + 0.42) return plain(vec3(0.012), 0.55, 0.2);
  if (!beside && n.z > 0.45) {
    if (field(3, vec2(f, p.x), 0.0, 0.0, m)) return m;
    if (p.x > x1 - 0.2 && p.x < L - 1.5 && abs(f - w * 0.8) < 0.04) return seam();
    if (f < w * 0.8 && abs(ahead - 1.25) < 0.05) return seam();
    if (p.x > x1 - 0.7 && p.x < x1 - 0.15 && f < w * 0.72) return plain(vec3(0.01), 0.5, 0.2); // where the wipers sit
  }
  return of(mPaint);
}
vec3 toView(vec3 d) { return way == 0 ? d : vec3(-d.y, d.x, d.z); }
vec3 toCar(vec3 d) { return way == 0 ? d : vec3(d.y, -d.x, d.z); }
const vec3 SUN = vec3(-0.295, 0.541, 0.787);
vec3 around(vec3 n, float r2, float phi) { vec3 t = normalize(cross(abs(n.z) < 0.9 ? vec3(0, 0, 1) : vec3(1, 0, 0), n)), b = cross(n, t); float r = sqrt(r2); return normalize(t * r * cos(phi) + b * r * sin(phi) + n * sqrt(max(0.0, 1.0 - r2))); }
vec3 env(vec3 dir, bool sun) { // the studio: a big soft lamp above, a long one at each side, a dark line where the wall meets the floor
  vec3 d = toView(dir);
  if (d.z < 0.0) return vec3(0.15, 0.152, 0.158) * mix(0.75, 1.0, smoothstep(0.0, -0.4, d.z));
  vec3 c = mix(vec3(0.2, 0.215, 0.24), vec3(0.62, 0.68, 0.78), smoothstep(0.02, 0.75, d.z));
  vec2 u = d.xy / max(d.z, 0.05), v = vec2(u.x * 0.7071 + u.y * 0.7071, u.x * 0.7071 - u.y * 0.7071); // v.x: towards the eye
  c += vec3(4.2, 4.1, 3.9) * smoothstep(0.06, 0.0, max(abs(v.x + 0.75) - 0.3, abs(v.y) - 1.9));
  c += vec3(1.5, 1.5, 1.55) * smoothstep(0.02, 0.06, d.z) * smoothstep(0.34, 0.28, d.z) * smoothstep(0.35, 0.5, dot(normalize(d.xy), normalize(vec2(-0.35, 1.0))));
  c += vec3(0.95, 1.0, 1.1) * smoothstep(0.06, 0.1, d.z) * smoothstep(0.3, 0.24, d.z) * smoothstep(0.55, 0.65, dot(normalize(d.xy), normalize(vec2(1.0, -0.2))));
  if (sun) c += vec3(26, 25, 22) * smoothstep(0.9935, 0.9965, dot(d, SUN));
  return c;
}
float shade(vec3 p, vec3 n) { vec3 s = toCar(around(SUN, rnd() * 0.006, rnd() * 6.2832)); float c = dot(n, s), t; int m; return c <= 0.0 || march(p + n * 0.03, s, t, m) ? 0.0 : c; }
float fres(float c, float f0) { return f0 + (1.0 - f0) * pow(clamp(1.0 - c, 0.0, 1.0), 5.0); }
const vec3 LIGHT = vec3(2.1, 2.02, 1.86);
vec3 inside(vec3 p, vec3 d) { // through the glass: seats, a dashboard, and out again on the other side
  float t = 0.12, mid = (x0 + x1) * 0.5; vec3 q; float b = curve(mid).x;
  for (int i = 0; i < 60; i++) {
    q = p + d * t; float f = abs(q.y), w = curve(q.x).z, v = 99.0, sx = x1 - (x1 - x0) * 0.49;
    v = min(v, box(q - vec3(sx - (q.z - b) * 0.25, sign(q.y) * w * 0.42, b - 0.6), vec3(0.42, w * 0.24, 1.75), 0.35));
    v = min(v, box(q - vec3(sx - 0.62, sign(q.y) * w * 0.42, b + 1.62), vec3(0.24, w * 0.11, 0.42), 0.2));
    if (seats > 1) { v = min(v, box(q - vec3(sx - 4.4 - (q.z - b) * 0.25, 0, b - 0.6), vec3(0.42, w * 0.72, 1.5), 0.35)); v = min(v, box(q - vec3(sx - 4.9, sign(q.y) * w * 0.42, b + 1.25), vec3(0.22, w * 0.11, 0.35), 0.18)); }
    v = min(v, box(q - vec3(x1 - 1.9, 0, b - 0.45), vec3(1.5, w * 0.84, 0.42), 0.3));
    vec3 e = q - vec3(x1 - 3.7, w * 0.42, b - 0.05); e.xz = mat2(0.9, 0.43, -0.43, 0.9) * e.xz; v = min(v, length(vec2(length(e.yz) - 0.78, e.x)) - 0.09);
    v = min(v, q.z - (b - 1.1));
    if (v < 0.02) { float l = 0.35 + 0.65 * clamp((q.z - b + 1.0) / 2.6, 0.0, 1.0); return vec3(0.075, 0.07, 0.066) * l; }
    float c = -cabin(q); if (c < 0.03) { float s; vec4 k = cabinAt(q, s); Mat m = material(q, normalize(vec3(0, s > k.y ? sign(q.y) : 0.0, s > k.y ? 0.0 : 1.0)), 1); return m.kind == GLASS ? env(d, false) * 0.42 + vec3(0.015, 0.02, 0.02) : vec3(0.02); }
    t += max(min(v, c), 0.02);
  }
  return vec3(0.03);
}
vec3 seen(vec3 o, vec3 d, bool sun) { // what comes back along a ray that has left the first surface
  vec3 sum = vec3(0), by = vec3(1);
  for (int i = 0; i < 3; i++) {
    float t; int id;
    if (!march(o, d, t, id)) {
      if (d.z < -0.01) { vec3 g = o - d * (o.z / d.z); float ts; int ms; float sh = march(g + vec3(0, 0, 0.03), toCar(SUN), ts, ms) ? 0.0 : 1.0; vec2 k = max(abs(g.xy - vec2(L * 0.5, 0)) - vec2(L * 0.42, 3.6), 0.0); return sum + by * vec3(0.16, 0.162, 0.168) * (0.35 + 0.65 * smoothstep(0.0, 3.5, length(k))) * (0.6 + 0.75 * sh); }
      return sum + by * env(d, sun);
    }
    vec3 p = o + d * t, n = normal(p, id); Mat m = material(p, n, id);
    if (m.kind == PAINT || m.kind == TONE || m.kind == SEAM) { m.c = vec3(0.3) * m.k; m.coat = 1.0; m.rough = 0.05; }
    sum += by * m.c * m.glow;
    bool mirror_ = m.kind == METAL || rnd() < fres(dot(-d, n), 0.04) * m.coat;
    if (m.kind == GLASS && !mirror_) return sum + by * vec3(0.03, 0.035, 0.036);
    if (mirror_) { if (m.kind == METAL) by *= m.c; vec3 r = reflect(d, n); d = m.rough > 0.04 ? around(r, m.rough * m.rough * rnd(), rnd() * 6.2832) : r; if (dot(d, n) < 0.0) return sum; sun = m.rough < 0.3; }
    else { by *= m.c; sum += by * LIGHT * shade(p, n); d = around(n, rnd(), rnd() * 6.2832); sun = false; }
    o = p + n * 0.02;
    if (max(by.x, max(by.y, by.z)) < 0.02) return sum;
  }
  return sum;
}
vec3 glossy(vec3 p, vec3 n, vec3 d, float rough) { vec3 r = reflect(d, n), e = around(r, rough * rough * rnd(), rnd() * 6.2832); if (dot(e, n) < 0.0) e = reflect(e, n); return min(seen(p + n * 0.02, e, rough < 0.3), vec3(12)); }
void main() {
  st = uvec4(uvec2(gl_FragCoord.xy), uint(seed), 7u) * uvec4(1973u, 9277u, 26699u, 31847u) + 91u; rnd(); rnd();
  vec3 e = toCar(vec3(0.61237, 0.61237, 0.5)), rt = toCar(vec3(0.70711, -0.70711, 0)), up = toCar(vec3(-0.35355, -0.35355, 0.86603));
  A = B = C = vec4(0);
  for (int i = 0; i < spp; i++) {
    vec2 q = (vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) + vec2(rnd(), rnd()) - 0.5 - at) / (px * 1.41421); vec3 o = vec3(L * 0.5, 0, 0) + rt * q.x - up * q.y + e * 60.0, d = -e; float t; int id;
    if (!march(o, d, t, id)) {
      vec3 g = o + d * (o.z / e.z), n = vec3(0, 0, 1); float ts; int ms, k; vec3 a = around(n, rnd(), rnd() * 6.2832); float dark = march(g + n * 0.02, a, ts, ms) && ts < 14.0 ? 1.0 : 0.0; a = toCar(around(SUN, rnd() * 0.02, rnd() * 6.2832)); float sun = march(g + n * 0.02, a, ts, k) ? 1.0 : 0.0;
      C += vec4(0.36 * sun + 0.62 * dark, 1, 0, 0); continue;
    }
    vec3 p = o + d * t, n = normal(p, id); if (dot(n, d) > 0.0) n = normalize(n - 1.05 * dot(n, d) * d); Mat m = material(p, n, id); float c = dot(-d, n);
    if (m.kind == PAINT || m.kind == TONE || m.kind == SEAM) {
      vec3 l = LIGHT * shade(p, n) + min(seen(p + n * 0.02, around(n, rnd(), rnd() * 6.2832), false), vec3(8)), s = m.kind == SEAM ? vec3(0) : glossy(p, n, d, 0.03) * fres(c, 0.07), fl = glossy(p, n, d, 0.42); const vec3 Y = vec3(0.3, 0.6, 0.1);
      B += vec4(m.k * (0.5 * dot(l, Y) + 0.42 * dot(fl, Y)), dot(s, Y), 0, 1); continue;
    }
    vec3 v = m.c * m.glow;
    if (m.kind == METAL) v += m.c * glossy(p, n, d, m.rough);
    else if (m.kind == GLASS && id == 2) v += glossy(p, n, d, 0.0) * fres(c, 0.06) + min(seen(p + d * 0.75, d, false), vec3(4)) * 0.8 + 0.02; // a pane that stands by itself
    else if (m.kind == GLASS) v += glossy(p, n, d, 0.0) * fres(c, 0.045) + inside(p, d);
    else { v += m.c * (LIGHT * shade(p, n) + min(seen(p + n * 0.02, around(n, rnd(), rnd() * 6.2832), false), vec3(8))) * 0.9; if (m.coat > 0.0) v += glossy(p, n, d, m.rough * 0.5) * fres(c, 0.045) * m.coat; }
    A += vec4(v, 1);
  }
}

// The zoo in the hills of Sikkim: seven grounds with low fences, paths between them, a glass house for birds, a gate, and the snow behind. The animals walk on it later (Zoo.jsx, src/world/art/zoo.js has the same seven grounds).
const int GROUND = 1, ROCK = 2, TREE = 3, TRUNK = 4, POST = 5, RAIL = 6, WATER = 7, STONE = 8, GLASS = 9, STEEL = 10, WALL = 11, TILE = 12, SIGN = 13, CLOTH = 14, LEAF = 15, LAMP = 16;
const float EDGE = 4.75;
const vec3 YARD[7] = vec3[7](vec3(-2.3, -1.7, 1.22), vec3(0.65, -2.35, 1.15), vec3(-2.75, 1.35, 1.12), vec3(0.15, 0.55, 1.34), vec3(3.05, -0.35, 1.08), vec3(2.55, 2.55, 1.12), vec3(-0.45, 3.3, 1.05));
vec4 plot(vec2 p) { return texture(plan, p / 10.4 + 0.5); } // zoo.mjs: how high, how far outside the nearest fence, which one, how far from the water
vec2 yard(vec2 p) { vec4 L = plot(p); ivec2 c = ivec2((p / 10.4 + 0.5) * 1024.0); return vec2(L.y, texelFetch(plan, clamp(c, 0, 1023), 0).z); }
float hill(vec2 p) { return plot(p).x - 0.1; }
float pond(vec2 p) { return plot(p).w; }
float ground(vec2 p) { return plot(p).x; }
const vec2 DOME = vec2(3.35, -3.35);
void fir(inout float d, vec3 p, float s, vec2 o, float seed_) {
  vec2 c = floor((p.xy + o) / s), m = (c + 0.5) * s - o, q = p.xy - m - (vec2(hash(c + 5.0 + seed_), hash(c + 9.0)) - 0.5) * s * 0.4; vec4 M = plot(m); vec2 y = M.yz; float cell = s * 0.5 - max(abs(p.x - m.x), abs(p.y - m.y)) + 0.02, hi_ = M.x - 0.1;
  bool wild = hi_ > 0.03 && hi_ < 1.0, yes = (wild ? hash(c + 2.0) < 0.85 : y.x < -0.42 && M.w > 0.24 ? hash(c + seed_) < 0.13 : y.x > 0.24 && hi_ < 0.05 && hash(c + seed_) < 0.55) && max(abs(m.x), abs(m.y)) < 4.5 && length(m - DOME) > 1.2 && length(m - vec2(4.1, 4.1)) > 1.0;
  if (!yes) { d = min(d, max(cell, 0.02) + 0.05); return; }
  float h = (wild ? 0.48 : 0.40) * (0.75 + 0.6 * hash(c + 3.0)), z = M.x, v = (p.z - z) / h, a = length(q);
  if (wild || hash(c + 8.0) < 0.4) { float e = max(a - 0.10 * (1.06 - v) * (1.0 + 0.34 * (1.0 - fract(v * 4.6))) - 0.012 * sin(atan(q.y, q.x) * 6.0 + v * 21.0), max(-v + 0.12, v - 1.0) * h); U(d, min(e * 0.42, max(cell, 0.02) + 0.03), TREE); }
  else { vec3 b = vec3(q, p.z - z - h * 0.72); float e = length(b) - 0.115 + 0.03 * (noise(q * 40.0 + b.z * 30.0) - 0.5) + 0.02 * sin(atan(q.y, q.x) * 5.0 + b.z * 30.0); U(d, min(e * 0.6, max(cell, 0.02) + 0.04), LEAF); }
  U(d, max(a - 0.013, abs(p.z - z - h * 0.3) - h * 0.3), TRUNK);
}
float shape(vec3 p) {
  float d = 1e3; id = 0; vec4 L = plot(p.xy); float G = L.x, H = G - 0.1, rim = box2(p.xy, vec2(EDGE), 0.5) + 0.05 * (noise(vec2(atan(p.y, p.x) * 9.0, p.z * 2.5)) - 0.5) + 0.14 * max(0.0, -p.z) * (0.6 + noise(vec2(atan(p.y, p.x) * 5.0, p.z * 1.2)));
  U(d, smax((p.z - G) * (H > 0.01 ? 0.36 : 0.75), rim * 0.8, 0.05), rim > -0.035 && p.z < G - 0.05 ? ROCK : GROUND); d = max(d, -p.z - 1.15 - 0.3 * noise(p.xy * 1.3));
  U(d, max(p.z - 0.062, L.w - 0.1), WATER);
  vec2 y = yard(p.xy); int k = int(y.y);
  if (p.z < 0.6) { // the fence, and stones in the grounds
    vec2 q = p.xy - YARD[k].xy; float a = atan(q.y, q.x), R = YARD[k].z, seg = 0.17 / R, s = (fract(a / seg) - 0.5) * seg * R, z = p.z - 0.1; U(d, max(length(vec2(y.x, s)) - 0.016, abs(z - 0.075) - 0.085) * 0.8, POST); U(d, min(length(vec2(y.x, z - 0.14)), length(vec2(y.x, z - 0.075))) * 0.8 - 0.007, RAIL);
    for (int i = 0; i < 3; i++) { float n = float(k * 3 + i); vec2 c = YARD[k].xy + (R * 0.72) * vec2(cos(hash(vec2(n, 1.0)) * 6.28), sin(hash(vec2(n, 1.0)) * 6.28)) * (0.55 + 0.45 * hash(vec2(n, 2.0))); if (pond(c) < 0.12) continue; vec3 b = p - vec3(c, 0.1); float r = 0.10 + 0.10 * hash(vec2(n, 3.0)); U(d, (length(b * vec3(1, 1.2, 1.3)) - r + 0.07 * (noise(b.xy * 9.0 + b.z * 7.0) - 0.5)) * 0.6, STONE); }
    vec3 b = p - vec3(YARD[k].xy + vec2(R * 0.80, R * 0.80), 0.1); b.xy = rot(b.xy, 0.785); U(d, box(b - vec3(0, 0, 0.19), vec3(0.015, 0.10, 0.055), 0.005), SIGN); U(d, tube(b - vec3(0, 0, 0.08), 0.01, 0.09, 0.0), POST);
  }
  if (rim < -0.02) { fir(d, p, 0.34, vec2(0.0), 0.0); fir(d, p, 0.27, vec2(0.12, 0.17), 31.0); }
  // the glass house
  { vec3 b = p - vec3(DOME, 0.1); float e = length(b) - 1.0; if (e > 0.3) d = min(d, e - 0.1); else { vec3 n = normalize(b); float f = 1e3, q = acos(clamp(n.z, -1.0, 1.0)), a = atan(n.y, n.x); float ring = abs(fract(q * 4.2) - 0.5) / 4.2; float side = abs(fract(a * 14.0 / (2.0 * PI) + 0.5 * mod(floor(q * 4.2 + 0.5), 2.0)) - 0.5) * 2.0 * PI / 14.0 * sin(q); f = length(vec2(length(b) - 0.95, min(ring, side))) - 0.014; U(d, max(f * 0.7, -b.z), STEEL); U(d, max(abs(length(b) - 0.93) - 0.004, -b.z), GLASS); U(d, max(length(b.xy) - 0.99, abs(b.z - 0.035) - 0.035), WALL); vec3 g = b - vec3(0.1, 0.1, 0.3); U(d, (length(g) - 0.30 + 0.06 * (noise(g.xy * 14.0 + g.z * 9.0) - 0.5)) * 0.6, LEAF); vec3 h = b - vec3(-0.35, 0.25, 0.25); U(d, (length(h) - 0.2 + 0.05 * (noise(h.xy * 14.0 + h.z * 9.0) - 0.5)) * 0.6, LEAF); } }
  // the gate at the front, with two small houses, umbrellas and lamps
  { vec3 b = p - vec3(4.02, 4.02, 0.1); b.xy = rot(b.xy, 0.785); vec3 a = vec3(b.x, abs(b.y), b.z); float e = box(b - vec3(0, 0, 0.5), vec3(0.3, 1.0, 0.6), 0.0); if (e > 0.2) d = min(d, e - 0.05); else { U(d, box(a - vec3(0, 0.50, 0.34), vec3(0.10, 0.10, 0.34), 0.015), WALL); U(d, box(a - vec3(0, 0.50, 0.71), vec3(0.15, 0.15, 0.025), 0.01), TILE); float arch = max(abs(length(vec2(b.y, (b.z - 0.5) * 1.5)) - 0.50) - 0.055, max(abs(b.x) - 0.045, 0.5 - b.z)); U(d, arch * 0.7, SIGN); U(d, box(b - vec3(0, 0, 0.50), vec3(0.035, 0.42, 0.055), 0.01), SIGN); U(d, max(box(a - vec3(0, 0.80, 0.14), vec3(0.14, 0.17, 0.14), 0.01), -1.0), WALL); vec3 r = a - vec3(0, 0.80, 0.30); U(d, max(abs(r.x) * 0.55 + r.z - 0.07, max(-r.z - 0.02, abs(r.y) - 0.21)) * 0.8, TILE); } }
  for (int i = 0; i < 5; i++) { vec2 m = i == 0 ? vec2(1.55, -0.72) : i == 1 ? vec2(-1.25, 2.35) : i == 2 ? vec2(1.25, 2.05) : i == 3 ? vec2(-1.18, -0.42) : vec2(3.95, 1.05); vec3 b = p - vec3(m, 0.1); U(d, tube(b - vec3(0, 0, 0.13), 0.008, 0.14, 0.0), POST); U(d, max(abs(b.z - 0.30 + length(b.xy) * 0.42) - 0.008, length(b.xy) - 0.17) * 0.8, CLOTH); U(d, tube(b - vec3(0, 0, 0.085), 0.07, 0.006, 0.0), WALL); }
  for (int i = 0; i < 6; i++) { vec2 m = i == 0 ? vec2(1.95, 1.15) : i == 1 ? vec2(-1.35, 0.95) : i == 2 ? vec2(1.9, -1.35) : i == 3 ? vec2(0.85, 2.3) : i == 4 ? vec2(-0.85, -1.15) : vec2(3.6, 1.6); vec3 b = p - vec3(m, 0.1); U(d, tube(b - vec3(0, 0, 0.17), 0.008, 0.17, 0.0), STEEL); U(d, length(b - vec3(0, 0, 0.36)) - 0.026, LAMP); }
  return d;
}
Look look(int m, vec3 p, vec3 n) {
  float g = noise(p.xy * 64.0), f = fbm(p.xy * 3.0); vec2 y = yard(p.xy);
  if (m == GROUND) {
    float H = hill(p.xy); vec3 grass = mix(vec3(0.055, 0.135, 0.03), vec3(0.115, 0.215, 0.045), f) * (0.75 + 0.5 * g);
    if (H > 0.02) { vec3 rock = mix(vec3(0.16, 0.15, 0.145), vec3(0.33, 0.31, 0.29), fbm(p.xy * 5.0 + p.z * 3.0)); vec3 c = mix(grass, rock, ramp(0.75, 1.1, p.z + 0.5 * f + (1.0 - n.z) * 0.5)); return dull(mix(c, vec3(0.88, 0.91, 0.95), ramp(1.05, 1.32, p.z + 0.45 * fbm(p.xy * 4.0) - (1.0 - n.z) * 0.35))); }
    int k = int(y.y); if (y.x < 0.0) { vec3 c = k == 0 || k == 3 ? grass : k == 1 || k == 5 ? mix(grass, vec3(0.40, 0.31, 0.17), 0.35 + 0.5 * ramp(0.35, 0.6, noise(p.xy * 2.6))) : k == 2 ? mix(grass * 0.9, vec3(0.30, 0.29, 0.27), 0.5 * ramp(0.4, 0.6, noise(p.xy * 2.1))) : mix(vec3(0.46, 0.34, 0.17), vec3(0.58, 0.45, 0.25), f) * (0.85 + 0.3 * g); c = mix(c, vec3(0.23, 0.17, 0.10), ramp(0.10, 0.02, pond(p.xy)) * 0.8); return dull(c); }
    if (y.x < 0.34 || length(p.xy - vec2(3.9, 3.9)) < 0.9) { vec2 t = p.xy / 0.13; t.x += 0.5 * mod(floor(t.y), 2.0); vec2 q = fract(t); vec3 c = mix(vec3(0.42, 0.34, 0.26), vec3(0.56, 0.48, 0.38), hash(floor(t))) * (min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)) < 0.05 ? 0.6 : 1.0); return dull(c * (0.85 + 0.25 * f)); }
    float bloom = hash(floor(p.xy * 26.0)); if (bloom > 0.965) return dull(bloom > 0.988 ? vec3(0.75, 0.12, 0.25) : bloom > 0.976 ? vec3(0.85, 0.65, 0.1) : vec3(0.8, 0.78, 0.8)); return dull(grass);
  }
  if (m == ROCK) { float q = noise(vec2(p.z * 9.0 + fbm(p.xy * 2.0) * 3.0, 1.0)), k = fbm(vec2(atan(p.y, p.x) * 14.0, p.z * 5.0)); return dull(p.z > ground(p.xy) - 0.14 ? vec3(0.09, 0.055, 0.03) : mix(vec3(0.17, 0.14, 0.115), vec3(0.34, 0.29, 0.24), q * 0.6 + k * 0.5)); }
  if (m == WATER) return Look(vec3(0.015, 0.11, 0.12), 0.03 + 0.05 * noise(p.xy * 30.0), 0.0, 1.0, vec3(0));
  if (m == TREE) { float snow = ramp(0.6, 1.0, p.z) * ramp(0.1, 0.6, n.z); return dull(mix(mix(vec3(0.02, 0.075, 0.03), vec3(0.06, 0.15, 0.04), hash(floor(p.xy / 0.34))) * (0.8 + 0.5 * noise(p.xy * 90.0 + p.z * 50.0)), vec3(0.85), snow * 0.8)); }
  if (m == LEAF) { float h = hash(floor(p.xy / 0.34)); vec3 c = h < 0.16 ? vec3(0.45, 0.07, 0.14) : mix(vec3(0.04, 0.11, 0.025), vec3(0.12, 0.2, 0.035), h); return dull(c * (0.75 + 0.6 * noise(p.xy * 80.0 + p.z * 60.0))); }
  if (m == TRUNK) return dull(vec3(0.1, 0.06, 0.035));
  if (m == POST) return dull(vec3(0.20, 0.11, 0.055));
  if (m == RAIL) return dull(vec3(0.26, 0.15, 0.075));
  if (m == STONE) return dull(mix(vec3(0.2, 0.19, 0.18), vec3(0.38, 0.36, 0.33), fbm(p.xy * 9.0 + p.z * 6.0)));
  if (m == GLASS) return Look(vec3(0.16, 0.30, 0.30), 0.04, 0.0, 1.0, vec3(0.02, 0.035, 0.035));
  if (m == STEEL) return Look(vec3(0.78, 0.8, 0.82), 0.3, 0.0, 0.6, vec3(0));
  if (m == WALL) return dull(vec3(0.74, 0.70, 0.62) * (0.9 + 0.15 * g));
  if (m == TILE) return Look(vec3(0.42, 0.11, 0.05) * (0.8 + 0.3 * step(0.5, fract((p.x - p.y) * 14.0))), 0.5, 0.0, 0.3, vec3(0));
  if (m == SIGN) return Look(vec3(0.02, 0.34, 0.13), 0.4, 0.0, 0.4, vec3(0.0, 0.03, 0.01));
  if (m == CLOTH) { float a = atan(fract(p.y * 0.5) - 0.5, fract(p.x * 0.5) - 0.5); return dull(fract(a * 1.3) < 0.5 ? vec3(0.85) : hash(floor(p.xy)) < 0.5 ? vec3(0.7, 0.1, 0.05) : vec3(0.02, 0.4, 0.2)); }
  if (m == LAMP) return Look(vec3(0.9), 0.3, 0.0, 0.3, vec3(1.6, 1.3, 0.8));
  return dull(vec3(0.4));
}

// The two stadiums: pat 0 is the cricket ground of Mumbai, round; pat 1 the football stadium of Guwahati, a rounded square. The stands are high at the back and low in front, so that one sees the grass.
// cA: the seats, cB: the seats in the pattern, cC: the light on the roof's edge
const int GROUND = 1, ROCK = 2, TREE = 3, SEAT = 4, CROWD = 5, ROOF = 6, WHITE = 7, GLASS = 8, STEEL = 11, LIGHT = 12, TRUNK = 13, FLAG = 14, BOARD = 15, NET = 16, WOOD = 17, SHOW = 18, RIB = 19, SEA = 20;
const float EDGE = 4.75, Z0 = 0.1, ROW = 0.105, RISE = 0.062;
vec2 core() { return pat == 0 ? vec2(0.0) : vec2(1.5, 0.85); } // the straight part of each side
float round_() { return pat == 0 ? 2.42 : 0.85; }
float edge(vec2 p) { return length(p - clamp(p, -core(), core())) - round_(); } // how far outside the grass
float along(vec2 p, float e) { vec2 c = clamp(p, -core(), core()), v = p - c; return (abs(v.x) > 1e-5 ? c.y * sign(v.x) : 0.0) - (abs(v.y) > 1e-5 ? c.x * sign(v.y) : 0.0) + atan(v.y, v.x) * (round_() + e); }
float back(vec2 p) { return ramp(0.5, -0.12, dot(normalize(p + 1e-4), vec2(0.70710678))); } // 1 away from the viewer, 0 in front
float deepAt(vec2 p) { return floor(mix(5.0, pat == 0 ? 18.0 : 20.0, back(p)) + 0.5) * ROW; }
float lift(float k) { return Z0 + 0.09 + k * RISE + (k > 8.5 ? 0.2 + (k - 9.0) * 0.016 : 0.0); } // the upper tier is steeper and begins higher
float sea(vec2 p) { return pat == 0 ? ramp(3.72, 4.0, p.y + 0.07 * sin(p.x * 2.1) + 0.03 * sin(p.x * 7.0)) : 0.0; } // Mumbai: the beach, and the sea behind it
bool aisle(float u) { return mod(u + 50.0, 0.84) < 0.065; }
float person(vec3 q) { return min(length(q - vec3(0, 0, 0.067)) - 0.0185, rod(q, vec3(0), vec3(0, 0, 0.034), 0.027)); }
void tree(inout float d, vec3 p, vec2 c, float s, vec2 shift) { // one in each square of a grid where plan allows it
  vec2 n = floor((p.xy + shift) / s), m = (n + 0.5) * s - shift, q = p.xy - m - (vec2(hash(n + 5.0), hash(n + 9.0)) - 0.5) * s * 0.4; float e = edge(m), cell = s * 0.5 - max(abs(p.x - m.x), abs(p.y - m.y)) + 0.02;
  bool free_ = e > deepAt(m) + 0.42 && max(abs(m.x), abs(m.y)) < 4.5 && hash(n + 3.0) < 0.72 && sea(m + vec2(0, 0.3)) < 0.01;
  if (!free_) { d = min(d, max(cell, 0.02) + 0.05); return; }
  float h = 0.2 + 0.16 * hash(n + 2.0), r = 0.085 + 0.05 * hash(n + 4.0); vec3 o = vec3(q, p.z - Z0 - h); float wob = 0.022 * (noise(q * 46.0 + o.z * 31.0) - 0.5) + 0.02 * sin(atan(q.y, q.x) * 4.0 + o.z * 24.0);
  U(d, min((length(o * vec3(1, 1, 0.85)) - r + wob) * 0.6, max(cell, 0.02) + 0.04), TREE); U(d, tube(vec3(q, p.z - Z0 - h * 0.4), 0.012, h * 0.4, 0.0), TRUNK);
}
float shape(vec3 p) {
  float d = 1e3; id = 0; float e = edge(p.xy), D = deepAt(p.xy), u = along(p.xy, e), B = back(p.xy);
  float rim = box2(p.xy, vec2(EDGE), 0.5) + 0.05 * (noise(vec2(atan(p.y, p.x) * 9.0, p.z * 2.5)) - 0.5) + 0.14 * max(0.0, -p.z) * (0.6 + noise(vec2(atan(p.y, p.x) * 5.0, p.z * 1.2)));
  float G = Z0 - 0.26 * sea(p.xy); U(d, smax((p.z - G) * 0.75, rim * 0.8, 0.05), rim > -0.035 && p.z < G - 0.05 ? ROCK : GROUND); if (pat == 0) U(d, max(max(p.z - 0.0 - 0.012 * noise(p.xy * vec2(3.0, 9.0)), 3.7 - p.y), rim + 0.01) * 0.8, SEA); d = max(d, -p.z - 1.15 - 0.3 * noise(p.xy * 1.3));
  // the stands
  float s = e - 0.2, top = lift(D / ROW) + 0.1;
  if (s > -0.25 && s < D + 0.35 && p.z < top + 1.1) {
    float k = clamp(floor(s / ROW), 0.0, D / ROW - 1.0), h = lift(k), q = s - (k + 0.5) * ROW, z = p.z - h;
    float mass = max(max(-s, s - D), z); U(d, mass * 0.55, k > 7.5 && k < 9.5 && s < 9.0 * ROW ? GLASS : SEAT);
    if (s > 9.0 * ROW - 0.01 && s < 9.0 * ROW + 0.05) U(d, max(abs(s - 9.0 * ROW) - 0.006, max(z - 0.035, -z - 0.24)) * 0.7, k > 8.5 ? SHOW : GLASS); // boxes between the tiers, and a band of light
    for (int i = 0; i < 2; i++) { float kk = k + float(i) * (q > 0.0 ? 1.0 : -1.0); if (kk < 0.0 || kk > D / ROW - 1.0) continue; float R = round_() + 0.2 + (kk + 0.5) * ROW, uu = along(p.xy, 0.2 + (kk + 0.5) * ROW), w = 0.092, c = floor(uu / w); if (aisle((c + 0.5) * w) || hash(vec2(c, kk) + 3.3) < 0.1) continue; U(d, person(vec3((fract(uu / w) - 0.5) * w, s - (kk + 0.45) * ROW, p.z - lift(kk))) * 0.7, CROWD); }
    // the wall outside, with fins
    float fin = (fract(u / 0.16) - 0.5) * 0.16; U(d, max(abs(s - D - 0.03) - 0.02, p.z - top) * 0.7, GLASS); U(d, max(max(abs(fin) - 0.012, abs(s - D - 0.07) - 0.07), p.z - top - 0.03) * 0.6, WHITE); U(d, max(abs(s - D - 0.06) - 0.09, abs(p.z - top) - 0.018) * 0.7, WHITE);
  }
  // the roof: a thin shell on ribs, only over the high part
  if (B > 0.25) {
    float x = (s - D * 0.34) / (D * 0.66 + 0.26), z = top + 0.3 - 0.34 * (x - 0.35) * (x - 0.35) + 0.05, lim = max(-x, x - 1.0) * D * 0.7, cut = (0.55 - B) * 1.5, sag = 0.025 * abs(sin(u * 3.74)); U(d, max(max(abs(p.z - z + sag) - 0.011, lim), cut) * 0.55, ROOF);
    float rib = (fract(u / 0.84 + 0.0387) - 0.5) * 0.84; U(d, max(max(length(vec2(rib, p.z - z - 0.03)) - 0.02, lim - 0.05), cut) * 0.55, RIB); U(d, max(max(length(vec2(x * D * 0.7, p.z - z)) - 0.026, cut), -1.0) * 0.55, LIGHT);
    U(d, max(max(abs(rib) - 0.014, abs(s - D - 0.12) - 0.014), max(p.z - z, top - p.z - 0.6)) * 0.55, RIB);
  }
  // around the grass
  U(d, max(abs(e - 0.1) - 0.008, abs(p.z - Z0 - 0.035) - 0.035) * 0.8, BOARD);
  if (pat == 0) {
    for (int i = 0; i < 2; i++) { vec2 m = p.xy - vec2(0.0, i == 0 ? 0.3 : -0.3); for (int j = -1; j < 2; j++) U(d, tube(vec3(m.x - 0.013 * float(j), m.y, p.z - Z0 - 0.035), 0.004, 0.035, 0.0), WOOD); }
    U(d, box(vec3(abs(p.x), p.y + 2.3, p.z - Z0 - 0.11) - vec3(0.0, 0, 0), vec3(0.2, 0.012, 0.1), 0.0), WHITE);
  } else for (int i = 0; i < 2; i++) { // the goals
    vec3 g = vec3((i == 0 ? p.x : -p.x) - 2.05, p.y, p.z - Z0); float post = min(rod(vec3(g.x, abs(g.y), g.z), vec3(0, 0.26, 0), vec3(0, 0.26, 0.17), 0.01), rod(g, vec3(0, -0.26, 0.17), vec3(0, 0.26, 0.17), 0.01)); U(d, post, WHITE);
    float net = max(abs(g.x - 0.12 + 0.35 * max(0.0, g.z - 0.02)) - 0.002, max(abs(g.y) - 0.26, abs(g.z - 0.085) - 0.085)); net = min(net, max(abs(abs(g.y) - 0.26) - 0.002, max(abs(g.x - 0.055) - 0.055, abs(g.z - 0.08) - 0.08))); vec2 q = abs(fract(vec2(g.y + g.x, g.z) / 0.03) - 0.5); U(d, max(net, 0.011 - max(0.0, max(q.x, q.y) - 0.38) * 0.1), NET);
  }
  // lights on four masts, two screens, flags at the entrance
  for (int i = 0; i < 3; i++) { vec2 m = (pat == 0 ? vec2(3.45, 3.45) : vec2(3.25, 2.9)) * vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0); if (i == 0) m = vec2(-3.6, -3.6); vec3 b = p - vec3(m, Z0); float far_ = max(abs(b.x), abs(b.y)) - 0.4; if (far_ > 0.2) { d = min(d, far_); continue; }
    U(d, rod(b, vec3(0), vec3(0, 0, 2.5), 0.03), STEEL); vec2 to = -normalize(m); vec3 h = vec3(dot(b.xy, vec2(-to.y, to.x)), dot(b.xy, to), b.z - 2.6); h.yz = rot(h.yz, -0.45); U(d, box(h, vec3(0.27, 0.025, 0.19), 0.01), STEEL); vec2 g = vec2(fract(h.x / 0.09 + 0.5) - 0.5, fract(h.z / 0.09 + 0.5) - 0.5) * 0.09; U(d, max(tube(vec3(g, h.y - 0.03).xyz, 0.034, 0.012, 0.0), max(abs(h.x) - 0.225, abs(h.z) - 0.135)), LIGHT); }
  for (int i = 0; i < 2; i++) { vec3 b = p; if (i == 1) b.xy = b.yx * vec2(1, 1); float y = -(round_() + core().y + 0.2 + 8.0 * ROW); if (pat == 1 && i == 1) y = -(round_() + core().x + 0.2 + 8.0 * ROW); if (i == 1) b = vec3(p.y, p.x, p.z); vec3 q = b - vec3(0.0, y, lift(9.0) + 0.3); U(d, box(q, vec3(0.42, 0.03, 0.2), 0.01), STEEL); U(d, box(q - vec3(0, 0.03, 0), vec3(0.395, 0.006, 0.18), 0.0), SHOW); }
  for (int i = 0; i < 6; i++) { vec2 m = vec2(3.95 - 0.34 * float(i), 4.3); for (int j = pat == 0 ? 1 : 0; j < 2; j++) { vec3 b = p - vec3(j == 0 ? m : m.yx, Z0); U(d, tube(b - vec3(0, 0, 0.3), 0.007, 0.3, 0.0), STEEL); U(d, box(b - vec3(0.085, 0.012 * sin(b.x * 36.0), 0.52), vec3(0.08, 0.003, 0.055), 0.0) * 0.8, FLAG); } }
  if (e > D + 0.3 && rim < -0.02) { tree(d, p, vec2(0), 0.37, vec2(0.0)); tree(d, p, vec2(0), 0.29, vec2(0.13, 0.19)); } else if (p.z < 0.6) d = min(d, max(0.03, D + 0.42 - e));
  return d;
}
vec3 shirt(vec2 c) { float h = hash(c + 8.1); return h < 0.34 ? cA * 0.9 + 0.02 : h < 0.5 ? vec3(0.78, 0.76, 0.7) : h < 0.62 ? cB * 0.9 : h < 0.72 ? vec3(0.85, 0.36, 0.03) : h < 0.8 ? vec3(0.03, 0.12, 0.42) : h < 0.88 ? vec3(0.8, 0.62, 0.08) : h < 0.94 ? vec3(0.62, 0.05, 0.04) : vec3(0.05); }
float line(float v, float w) { return step(abs(v), w); }
Look look(int m, vec3 p, vec3 n) {
  float e = edge(p.xy), g = noise(p.xy * 70.0), f = fbm(p.xy * 3.0), D = deepAt(p.xy), s = e - 0.2, u = along(p.xy, e); vec2 a = abs(p.xy);
  if (m == GROUND) {
    if (e < 0.0) { // the grass
      vec3 c = mix(vec3(0.05, 0.155, 0.03), vec3(0.085, 0.21, 0.04), f) * (0.8 + 0.4 * g);
      if (pat == 0) {
        float r = length(p.xy); c *= mod(floor((p.x + 9.0) / 0.3) + 0.0, 2.0) < 0.5 ? 1.17 : 0.88; if (r > 1.25 && mod(floor(atan(p.y, p.x) * 24.0 / PI) + 48.0, 2.0) < 0.5) c *= 1.06;
        if (a.x < 0.5 && a.y < 0.42) { c = mix(c, vec3(0.2, 0.24, 0.07), 0.35); } if (a.x < 0.085 && a.y < 0.37) c = mix(vec3(0.5, 0.38, 0.2), vec3(0.62, 0.5, 0.3), f) * (0.85 + 0.3 * g);
        if (line(a.y - 0.3, 0.005) * step(a.x, 0.08) > 0.0 || line(a.y - 0.262, 0.005) * step(a.x, 0.11) > 0.0 || (line(a.x - 0.05, 0.004) > 0.0 && a.y > 0.262 && a.y < 0.35)) c = vec3(0.85);
        vec2 o = vec2(p.x, max(a.y - 0.3, 0.0)); if (abs(length(o) - 1.02) < 0.008 && fract(atan(p.y, p.x) * 9.0) < 0.6) c = vec3(0.85); if (abs(e + 0.13) < 0.016) c = vec3(0.9); // the circle, and the rope
      } else {
        vec2 h = vec2(2.05, 1.42); c *= mod(floor((p.x + 2.05) / 0.2278), 2.0) < 0.5 ? 1.2 : 0.85; float w = 0.0095; bool in_ = a.x < h.x + w && a.y < h.y + w;
        float L = 0.0; L = max(L, line(a.x - h.x, w)); L = max(L, line(a.y - h.y, w)); L = max(L, line(p.x, w)); L = max(L, line(length(p.xy) - 0.36, w)); L = max(L, step(length(p.xy), 0.022));
        L = max(L, line(a.x - h.x + 0.62, w) * step(a.y, 0.78)); L = max(L, line(a.y - 0.78, w) * step(h.x - 0.62, a.x)); L = max(L, line(a.x - h.x + 0.22, w) * step(a.y, 0.4)); L = max(L, line(a.y - 0.4, w) * step(h.x - 0.22, a.x)); L = max(L, line(length(a - vec2(h.x - 0.42, 0.0)) - 0.34, w) * step(a.x, h.x - 0.62)); L = max(L, step(length(a - vec2(h.x - 0.42, 0)), 0.018)); L = max(L, line(length(a - h) - 0.06, w));
        if (in_ && L > 0.0) c = vec3(0.86);
      }
      return dull(c);
    }
    if (e < 0.22) return dull(vec3(0.16, 0.05, 0.035) * (0.85 + 0.3 * g)); // the track around it
    vec2 t = fract(p.xy / 0.17); vec3 c = mix(vec3(0.27, 0.26, 0.25), vec3(0.36, 0.34, 0.32), hash(floor(p.xy / 0.17))) * (min(min(t.x, t.y), min(1.0 - t.x, 1.0 - t.y)) < 0.04 ? 0.7 : 1.0) * (0.85 + 0.3 * f); // the square in front of the gates
    float green = ramp(0.48, 0.56, e - D) * ramp(0.3, 0.42, noise(p.xy * 0.9 + 3.0)); c = mix(c, mix(vec3(0.055, 0.135, 0.03), vec3(0.11, 0.2, 0.045), f) * (0.75 + 0.5 * g), green);
    float w = sea(p.xy + vec2(0, 0.22)); c = mix(c, vec3(0.56, 0.45, 0.29) * (0.85 + 0.3 * g) * (1.0 - 0.45 * sea(p.xy - vec2(0, 0.06))), w);
    return dull(c);
  }
  if (m == SEA) { float k = p.y + 0.07 * sin(p.x * 2.1) + 0.03 * sin(p.x * 7.0), foam = ramp(0.05, 0.0, abs(k - 3.9 - 0.02 * noise(p.xy * 8.0))) + 0.6 * ramp(0.03, 0.0, abs(k - 4.16 - 0.04 * noise(p.xy * 5.0))) * step(0.45, noise(p.xy * 4.0)); if (foam > 0.5) return dull(vec3(0.85)); return Look(mix(vec3(0.05, 0.3, 0.3), vec3(0.01, 0.1, 0.17), ramp(3.85, 4.5, k)), 0.08 + 0.1 * noise(p.xy * 26.0), 0.0, 1.0, vec3(0)); }
  if (m == ROCK) { float q = noise(vec2(p.z * 9.0 + fbm(p.xy * 2.0) * 3.0, 1.0)), k = fbm(vec2(atan(p.y, p.x) * 14.0, p.z * 5.0)); return dull(p.z > Z0 - 0.14 ? vec3(0.09, 0.055, 0.03) : mix(vec3(0.17, 0.14, 0.115), vec3(0.34, 0.29, 0.24), q * 0.6 + k * 0.5)); }
  if (m == TREE) { float h = hash(floor(p.xy / 0.37)); return dull(mix(vec3(0.03, 0.09, 0.025), vec3(0.085, 0.17, 0.035), h) * (0.75 + 0.6 * noise(p.xy * 80.0 + p.z * 60.0))); }
  if (m == TRUNK) return dull(vec3(0.1, 0.06, 0.035));
  if (m == SEAT) { if (aisle(u)) return dull(vec3(0.32)); float k = floor(s / ROW); bool b = sin(u * 1.1) * 3.0 + k * 0.5 > 5.2; return Look((b ? cB : cA) * (0.75 + 0.25 * step(0.25, fract(u / 0.046))), 0.5, 0.0, 0.25, vec3(0)); }
  if (m == CROWD) { float k = clamp(floor(s / ROW), 0.0, 40.0), c = floor(along(p.xy, 0.2 + (k + 0.5) * ROW) / 0.092), z = p.z - lift(k); return dull(z > 0.05 ? mix(vec3(0.22, 0.12, 0.07), vec3(0.03, 0.02, 0.02), step(0.45, hash(vec2(c, k) + 1.7))) : shirt(vec2(c, k))); }
  if (m == ROOF) return Look(vec3(0.84, 0.85, 0.86), 0.35, 0.0, 0.4, n.z < 0.0 ? vec3(0.1, 0.095, 0.085) : vec3(0));
  if (m == RIB) return Look(vec3(0.62, 0.64, 0.66), 0.35, 0.0, 0.5, vec3(0));
  if (m == WHITE) return Look(vec3(0.76, 0.77, 0.78), 0.5, 0.0, 0.25, vec3(0));
  if (m == GLASS) return Look(vec3(0.03, 0.045, 0.055), 0.06, 0.0, 1.0, hash(floor(vec2(u / 0.16, p.z / 0.17))) < 0.45 ? vec3(0.5, 0.36, 0.17) : vec3(0.02, 0.02, 0.02));
  if (m == LIGHT) return Look(vec3(0.9), 0.2, 0.0, 0.5, p.z > 2.2 ? vec3(7.0, 6.6, 5.6) : cC * 2.2);
  if (m == SHOW) { float k = hash(floor(vec2(u * 9.0, p.z * 40.0))); bool big = abs(p.x) < 0.5 || abs(p.y) < 0.5; return Look(vec3(0.02), 0.1, 0.0, 1.0, big && s < 9.0 * ROW ? mix(cA, vec3(0.9), step(0.72, k)) * 1.5 + 0.1 : mix(cC, cA, step(0.5, fract(u * 0.35))) * 1.3); }
  if (m == BOARD) { float k = floor(u / 0.62), h = hash(vec2(k, 2.0)); vec3 c = h < 0.3 ? vec3(0.0, 0.6, 0.2) : h < 0.55 ? cA : h < 0.75 ? vec3(0.9) : cB; float t = step(0.5, hash(vec2(floor(u / 0.035), k))) * step(abs(p.z - Z0 - 0.035), 0.013) * step(0.18, fract(u / 0.62)) * step(fract(u / 0.62), 0.8); return Look(mix(c, h < 0.75 && h > 0.55 ? vec3(0.05) : vec3(0.95), t), 0.4, 0.0, 0.3, c * 0.15); }
  if (m == NET) return dull(vec3(0.85));
  if (m == WOOD) return dull(vec3(0.75, 0.55, 0.28));
  if (m == FLAG) { float h = floor(hash(floor(p.xy / 0.34 + 0.2)) * 4.0); return dull(h < 1.0 ? cA : h < 2.0 ? cB : h < 3.0 ? vec3(0.85) : vec3(0.02, 0.45, 0.16)); }
  return Look(vec3(0.35), 0.4, 0.0, 0.4, vec3(0));
}

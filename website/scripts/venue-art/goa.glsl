// The six casinos of Goa on one beach in the evening (pat 9), or one of them in the studio (pat 0 to 5): a villa, a river boat, a fort, a shell, a tower, a palace. Front sides look to +x and +y.
const int WALL = 1, TRIM = 2, ROOF = 3, GLOW = 4, GOLD = 5, GLASS = 6, DARK = 7, SAND = 101, SEA = 102, TRUNK = 103, FROND = 104, WOOD = 105, ROAD = 106, POOL = 107, CLOTH = 108, LAMP = 109, ROCK = 110, SKIN = 111;
const vec2 SPOT[6] = vec2[6](vec2(0.55, 0.35), vec2(1.3, 3.75), vec2(-3.1, 0.55), vec2(3.2, -2.5), vec2(-3.1, -3.0), vec2(0.1, -2.75));
const vec3 CA[6] = vec3[6](vec3(0.80, 0.62, 0.36), vec3(0.86, 0.83, 0.76), vec3(0.50, 0.27, 0.14), vec3(0.86, 0.90, 0.92), vec3(0.13, 0.03, 0.22), vec3(0.78, 0.60, 0.36));
const vec3 CB[6] = vec3[6](vec3(0.03, 0.30, 0.22), vec3(0.50, 0.03, 0.04), vec3(0.62, 0.44, 0.26), vec3(0.10, 0.50, 0.60), vec3(0.55, 0.32, 0.07), vec3(0.34, 0.02, 0.05));
const vec3 CG[6] = vec3[6](vec3(1.0, 0.55, 0.18), vec3(1.0, 0.66, 0.22), vec3(1.0, 0.42, 0.10), vec3(0.30, 0.85, 1.0), vec3(1.0, 0.22, 0.75), vec3(1.0, 0.68, 0.22));
float ring(vec3 p, float r, float w) { return length(vec2(length(p.xy) - r, p.z)) - w; }
float mansard(vec3 p, vec2 b, float h) { vec2 a = abs(p.xy) - b; float s = max(a.x, a.y); return max(max(max(s + p.z * 0.30, s + 0.30 * h + (p.z - h) * 1.6) * 0.53, p.z - h * 1.16), -p.z); } // a steep roof with a flat one on top
float every(float x, float s, float n) { return x - s * clamp(floor(x / s + 0.5), -n, n); }
void house(inout float d, vec3 p, int k) {
  int was = id; float e = 1e3; int m = 0; 
  if (k == 0) { // a villa with a veranda, two floors, a tiled roof
    U(e, box(p - vec3(0, 0, 0.05), vec3(1.0, 0.86, 0.05), 0.02), 2); U(e, box(p - vec3(-0.06, -0.06, 0.42), vec3(0.72, 0.58, 0.36), 0.01), 1); U(e, box(p - vec3(0, 0, 0.43), vec3(0.94, 0.8, 0.018), 0.005), 2);
    vec3 a = vec3(abs(p.xy), p.z); U(e, tube(vec3(every(p.x, 0.226, 4.0), a.y - 0.76, p.z - 0.42), 0.024, 0.34, 0.0), 2); U(e, tube(vec3(a.x - 0.9, every(p.y, 0.253, 3.0), p.z - 0.42), 0.024, 0.34, 0.0), 2);
    U(e, max(box(vec3(every(p.x, 0.056, 16.0), a.y - 0.77, p.z - 0.50), vec3(0.006, 0.006, 0.05), 0.0), a.x - 0.92), 2); U(e, box(vec3(p.x, a.y - 0.77, p.z - 0.55), vec3(0.92, 0.01, 0.008), 0.0), 2); U(e, box(vec3(a.x - 0.91, p.y, p.z - 0.55), vec3(0.01, 0.78, 0.008), 0.0), 2);
    vec3 r = p - vec3(0, 0, 0.77); float h = r.z + 0.56 * max(a.x - 0.44, a.y - 0.30) - 0.36; U(e, max(h * 0.84, max(-r.z, max(a.x - 1.02, a.y - 0.88))), 3);
    U(e, box(p - vec3(0, 0, 1.19), vec3(0.16, 0.16, 0.13), 0.01), 1); U(e, max((p.z - 1.32 + 0.8 * max(a.x, a.y) - 0.18) * 0.75, 1.31 - p.z), 3); U(e, rod(p, vec3(0, 0, 1.48), vec3(0, 0, 1.66), 0.008), 5);
    U(e, box(p - vec3(0.94, 0, 0.66), vec3(0.03, 0.34, 0.07), 0.01), 4); for (int i = 0; i < 3; i++) U(e, box(p - vec3(1.02 + 0.06 * float(i), 0, 0.07 - 0.025 * float(i)), vec3(0.06, 0.26 + 0.03 * float(i), 0.025), 0.0), 2);
  } else if (k == 1) { // a river boat, three decks, a wheel behind, two funnels
    float w = 0.40 * (1.0 - 0.75 * ramp(0.55, 1.5, p.x)); U(e, max(abs(p.y) - w * (0.86 + 0.5 * p.z), max(abs(p.z - 0.09) - 0.13, abs(p.x) - 1.36)) * 0.8, p.z > 0.13 ? 5 : 3);
    for (int i = 0; i < 3; i++) { float f = float(i), L = 1.02 - 0.2 * f, W = 0.36 - 0.05 * f, z = 0.34 + 0.25 * f; vec3 q = p - vec3(-0.12 - 0.05 * f, 0, z); U(e, box(q, vec3(L - 0.09, W - 0.08, 0.12), 0.01), 1); U(e, box(q - vec3(0, 0, 0.125), vec3(L, W, 0.012), 0.004), 2); U(e, tube(vec3(every(q.x, 0.15, floor((L - 0.02) / 0.15)), abs(q.y) - W + 0.02, q.z), 0.011, 0.12, 0.0), 2); U(e, box(vec3(q.x, abs(q.y) - W + 0.015, q.z + 0.055), vec3(L, 0.005, 0.006), 0.0), 5); }
    U(e, box(p - vec3(0.32, 0, 1.08), vec3(0.16, 0.14, 0.11), 0.01), 1); U(e, box(p - vec3(0.32, 0, 1.2), vec3(0.2, 0.18, 0.012), 0.0), 3);
    vec3 a = vec3(p.x - 0.02, abs(p.y) - 0.17, p.z); U(e, tube(a - vec3(0, 0, 1.28), 0.045, 0.3, 0.0), 7); U(e, tube(a - vec3(0, 0, 1.56), 0.06, 0.03, 0.01), 5); U(e, tube(a - vec3(0, 0, 1.36), 0.048, 0.035, 0.0), 3);
    vec3 q = p - vec3(-1.34, 0, 0.3); float g = atan(q.z, q.x), s = (fract(g / 0.5236) - 0.5) * 0.5236 * length(q.xz); U(e, max(abs(length(q.xz) - 0.27) - 0.014, abs(abs(q.y) - 0.24) - 0.014), 3); U(e, max(max(abs(s) - 0.012, length(q.xz) - 0.30), abs(q.y) - 0.25) * 0.8, 3);
    U(e, box(p - vec3(0.0, abs(p.y) > 0.3 ? sign(p.y) * 0.37 : 0.37, 0.50), vec3(0.34, 0.012, 0.055), 0.0), 4); U(e, rod(p, vec3(1.28, 0, 0.2), vec3(1.28, 0, 0.62), 0.008), 5);
  } else if (k == 2) { // an old fort, with lanterns on the walls
    vec2 a = abs(p.xy); float o = max(max(a.x, a.y), (a.x + a.y) * 0.7071) - 0.86 + p.z * 0.16; float top = 0.56 + 0.07 * step(0.45, fract(atan(p.y, p.x) * 7.64)); U(e, max(max(o, -(o + 0.12) * step(0.3, p.z)), p.z - top) * 0.7, 1);
    U(e, tube(p - vec3(0, 0, 0.5), 0.42, 0.5, 0.0) , 1); U(e, tube(p - vec3(0, 0, 0.99), 0.46, 0.035, 0.01), 2); float c = step(0.5, fract(atan(p.y, p.x) * 1.91)); U(e, max(abs(length(p.xy) - 0.43) - 0.03, abs(p.z - 1.05) - 0.055 * c) * 0.7, 1);
    U(e, max((length(p.xy) - 0.37 * (1.0 - (p.z - 1.06) / 0.46)) * 0.75, abs(p.z - 1.29) - 0.23), 3); U(e, rod(p, vec3(0, 0, 1.5), vec3(0, 0, 1.74), 0.009), 5); U(e, max(box(p - vec3(0.09, 0, 1.68), vec3(0.09, 0.006, 0.045), 0.0), 0.0), 4);
    for (int i = 0; i < 4; i++) { float n = 0.785 + 1.5708 * float(i); vec3 q = p - vec3(cos(n) * 0.80, sin(n) * 0.80, 0.0); U(e, tube(q - vec3(0, 0, 0.42), 0.19 - 0.03 * q.z, 0.42, 0.01), 1); U(e, tube(q - vec3(0, 0, 0.84), 0.22, 0.03, 0.01), 2); U(e, max((length(q.xy) - 0.24 * (1.0 - (q.z - 0.86) / 0.34)) * 0.7, abs(q.z - 1.03) - 0.17), 3); }
    float b = atan(p.y, p.x), t = (fract(b / 0.3927) - 0.5) * 0.3927 * 0.86; U(e, length(vec3(length(p.xy) - 0.92, t, p.z - 0.44) / vec3(1, 1, 1.4)) - 0.032, 4);
    for (int i = 0; i < 2; i++) { vec3 q = p - (i == 0 ? vec3(0.83, 0, 0) : vec3(0, 0.83, 0)); if (i == 1) q.xy = q.yx; U(e, max(max(abs(q.x) - 0.06, abs(q.y) - 0.13), q.z - 0.28 - sqrt(max(0.0, 0.0169 - q.y * q.y)) * 0.8) * 0.8, 4); }
  } else if (k == 3) { // white shells, one behind the other
    U(e, tube(p - vec3(0, 0, 0.06), 1.0, 0.06, 0.02), 2);
    for (int i = 0; i < 4; i++) { float f = float(i), r = 0.98 - 0.17 * f; vec3 q = p - vec3(-0.46 + 0.36 * f, -0.46 + 0.36 * f, 0.1); q.xy = rot(q.xy, 0.7854); q.z /= 1.25; q.x *= 1.25; float s = abs(length(q) - r * 0.82) - 0.022, c = max(s, q.x - 0.13 + 0.25 * abs(q.y)); U(e, max(c, -q.z) * 0.62, 1); float gl = max(max(abs(q.x + 0.06 - 0.1 * f) - 0.012, length(q) - r * 0.80), -q.z); U(e, gl * 0.62, 6); U(e, max(max(abs(length(q) - r * 0.82) - 0.032, abs(q.x - 0.12 + 0.25 * abs(q.y)) - 0.014), -q.z) * 0.6, 4); }
    U(e, ring(p - vec3(0, 0, 0.11), 1.0, 0.014), 4);
  } else if (k == 4) { // a turning tower with rings of light
    float t = p.z * 0.55; vec3 q = vec3(rot(p.xy, t), p.z); float w = 0.50 - 0.10 * p.z / 2.9 + 0.05 * cos(atan(q.y, q.x) * 3.0), b = max((length(q.xy) - w) * 0.75, abs(p.z - 1.5) - 1.4); U(e, b, 1);
    float z = p.z - 0.28 * clamp(floor(p.z / 0.28 + 0.5), 1.0, 10.0); U(e, max((length(q.xy) - w - 0.022) * 0.75, abs(z) - 0.016), mod(floor(p.z / 0.28 + 0.5), 2.0) < 0.5 ? 5 : 4);
    U(e, tube(p - vec3(0, 0, 0.12), 0.86, 0.12, 0.03), 2); U(e, ring(p - vec3(0, 0, 0.25), 0.84, 0.02), 4); U(e, tube(p - vec3(0, 0, 2.93), 0.36, 0.05, 0.02), 5); U(e, ring(p - vec3(0, 0, 3.12), 0.24, 0.03), 4); U(e, rod(p, vec3(0, 0, 2.9), vec3(0, 0, 3.55), 0.016), 5); U(e, rod(vec3(abs(p.xy), p.z), vec3(0.12, 0.12, 2.95), vec3(0.17, 0.17, 3.12), 0.012), 5);
    vec3 a = p - vec3(0.62, 0.62, 0.30); a.xy = rot(a.xy, 0.7854); U(e, box(a, vec3(0.26, 0.3, 0.022), 0.01), 5); U(e, box(a - vec3(0.25, 0, 0.0), vec3(0.02, 0.28, 0.045), 0.01), 4);
  } else { // a palace of the grand old kind: steps, arches, steep roofs, a clock, gold on every edge
    vec2 a = abs(p.xy); U(e, box(p - vec3(0, 0, 0.06), vec3(1.3, 1.04, 0.06), 0.01), 2); U(e, box(p - vec3(0, 0, 0.15), vec3(1.2, 0.94, 0.04), 0.01), 2); U(e, box(p - vec3(0, 0, 0.50), vec3(1.02, 0.76, 0.34), 0.01), 1); U(e, box(p - vec3(0, 0, 0.86), vec3(1.07, 0.81, 0.03), 0.008), 5); U(e, box(p - vec3(0, 0, 1.06), vec3(0.66, 0.5, 0.2), 0.01), 1); U(e, box(p - vec3(0, 0, 1.27), vec3(0.70, 0.54, 0.025), 0.008), 5);
    U(e, mansard(p - vec3(0, 0, 1.29), vec2(0.66, 0.5), 0.46), 3); U(e, max(abs(box2(p.xy, vec2(0.525, 0.365), 0.0)) - 0.014, abs(p.z - 1.77) - 0.02), 5);
    for (int i = 0; i < 2; i++) { vec3 q = i == 0 ? vec3(p.x - 0.60, p.y, p.z - 1.50) : vec3(p.y - 0.44, p.x, p.z - 1.50); U(e, max(length(q.yz) - 0.17, abs(q.x) - 0.06), 5); U(e, max(length(q.yz) - 0.14, abs(q.x) - 0.066), 4); U(e, box(q - vec3(0.066, 0, 0.045), vec3(0.004, 0.008, 0.055), 0.0), 7); U(e, box(q - vec3(0.066, 0.035, 0), vec3(0.004, 0.04, 0.008), 0.0), 7); }
    vec3 c = vec3(a - vec2(0.98, 0.72), p.z); U(e, box(c - vec3(0, 0, 0.66), vec3(0.16, 0.16, 0.56), 0.008), 1); U(e, box(c - vec3(0, 0, 1.23), vec3(0.19, 0.19, 0.022), 0.005), 5); U(e, mansard(c - vec3(0, 0, 1.25), vec2(0.16), 0.34), 3); U(e, rod(c, vec3(0, 0, 1.6), vec3(0, 0, 1.86), 0.009), 5); U(e, length(c - vec3(0, 0, 1.86)) - 0.022, 5);
    U(e, rod(p, vec3(0, 0, 1.8), vec3(0, 0, 2.42), 0.011), 5); U(e, box(p - vec3(0.14, 0, 2.33), vec3(0.13, 0.006, 0.07), 0.0), 3);
    for (int i = 0; i < 2; i++) { vec3 q = i == 0 ? vec3(p.x - 1.03, p.y, p.z) : vec3(p.y - 0.77, p.x, p.z); U(e, max(max(abs(q.x) - 0.05, abs(q.y) - 0.19), q.z - 0.46 - sqrt(max(0.0, 0.0361 - q.y * q.y)) * 1.1) * 0.75, 4); for (int s = 0; s < 3; s++) U(e, box(q - vec3(0.20 + 0.07 * float(s), 0, 0.11 - 0.04 * float(s)), vec3(0.05, 0.3, 0.03), 0.0), 3); }
  }
  m = id; id = was; if (e < d) { d = e; id = 10 * (k + 1) + m; }
}
float coast(vec2 p) { return p.y - 1.95 - 0.22 * sin(p.x * 0.9 + 0.6) - 0.1 * sin(p.x * 2.3); } // over zero: the sea
float road(vec2 p) { return min(abs(length(p - vec2(-0.9, -5.6)) - 4.35), min(abs(p.y + 0.95 + 0.2 * sin(p.x * 0.8)), max(abs(p.x + 1.62 - 0.1 * sin(p.y * 1.5)), max(-4.8 - p.y, p.y - 0.9)))) - 0.13; }
float land(vec2 p) { float c = coast(p); return 0.1 - 0.16 * ramp(-0.35, 0.5, c) + 0.012 * noise(p * 7.0) * ramp(0.0, -0.5, c); }
void palm(inout float d, vec3 p, float h, float s) {
  float far = length(p.xy) - 0.42; if (far > 0.25 || p.z > h + 0.5) { d = min(d, max(far, p.z - h - 0.4) + 0.05); return; }
  vec2 lean = 0.10 * vec2(cos(s * 9.0), sin(s * 9.0)) * (p.z / h) * (p.z / h); U(d, max(length(p.xy - lean) - 0.022 + 0.008 * p.z / h - 0.003 * sin(p.z * 90.0), p.z - h) * 0.8, TRUNK);
  vec3 q = p - vec3(0.10 * vec2(cos(s * 9.0), sin(s * 9.0)), h); float n = 9.0, a = atan(q.y, q.x) + s * 5.0, c = (fract(a / (2.0 * PI) * n) - 0.5) * 2.0 * PI / n, r = length(q.xy); vec2 f = vec2(r * cos(c), r * sin(c)); float z = q.z - 0.10 * sin(min(f.x, 0.5) * 7.0) + 1.1 * f.x * f.x; U(d, max(max(abs(z + abs(f.y) * 0.5) - 0.008, abs(f.y) - 0.06 * sin(clamp(f.x / 0.42, 0.0, 1.0) * PI) - 0.003), f.x - 0.42) * 0.55, FROND);
}
float shape(vec3 p) {
  float d = 1e3; id = 0;
  if (pat < 6) { U(d, p.z, FLOOR); vec3 q = p; q.xy = rot(q.xy, spin); if (pat == 1) { q.xy = rot(q.xy, -0.25); } house(d, q / (pat == 4 ? 0.72 : 1.0), pat); return pat == 4 ? min(d * 0.72, p.z) : d; }
  float G = land(p.xy), rim = box2(p.xy, vec2(4.75), 0.5) + 0.05 * (noise(vec2(atan(p.y, p.x) * 9.0, p.z * 2.5)) - 0.5) + 0.14 * max(0.0, -p.z) * (0.6 + noise(vec2(atan(p.y, p.x) * 5.0, p.z * 1.2)));
  U(d, smax((p.z - G) * 0.9, rim * 0.8, 0.05), rim > -0.035 && p.z < G - 0.03 ? ROCK : SAND); d = max(d, -p.z - 1.15 - 0.3 * noise(p.xy * 1.3));
  if (coast(p.xy) > -0.5) { float wave = 0.016 * sin(coast(p.xy) * 9.0 + 1.5 * noise(p.xy * 1.6)) + 0.010 * noise(p.xy * 9.0); U(d, max(max(p.z - 0.035 - wave, rim + 0.01), -p.z - 0.9) * 0.8, SEA); }
  for (int k = 0; k < 6; k++) { vec3 q = p - vec3(SPOT[k], k == 1 ? 0.02 : 0.09); float R = k == 1 ? 1.5 : k == 5 ? 1.75 : 1.35, far = max(length(q.xy) - R, q.z - (k == 4 ? 3.6 : 2.5)); if (far > 0.2) { d = min(d, far + 0.02); continue; } if (k == 1) q.xy = rot(q.xy, -0.15); house(d, q, k); }
  // the pool, umbrellas, a jetty, lamps
  vec2 w = p.xy - vec2(3.1, 0.35); float pl = length(w / vec2(1.0, 0.72)) - 0.78 + 0.12 * sin(atan(w.y, w.x) * 3.0 + 1.0); U(d, max(pl * 0.6, p.z - 0.125), ROAD); U(d, max(pl * 0.6 + 0.06, p.z - 0.132), POOL);
  for (int i = 0; i < 9; i++) { float f = float(i); vec2 m = i < 5 ? vec2(-3.9 + 0.78 * f, 1.35 + 0.13 * sin(f * 2.7)) : vec2(2.0 + 0.72 * (f - 5.0), i == 5 || i == 8 ? 0.95 : 1.28); vec3 q = p - vec3(m, 0.1); if (length(q.xy) > 0.5) { d = min(d, length(q.xy) - 0.3); continue; } U(d, tube(q - vec3(0, 0, 0.14), 0.008, 0.14, 0.0), WOOD); U(d, max((q.z - 0.31 + 0.5 * length(q.xy)) * 0.8, max(0.19 - q.z, length(q.xy) - 0.2)), CLOTH); U(d, box(q - vec3(0.17, 0.05, 0.035), vec3(0.045, 0.12, 0.01), 0.005), TRIM); }
  { vec3 q = p - vec3(-1.3, 3.2, 0.12); U(d, max(box(q, vec3(0.13, 1.35, 0.018), 0.0), -max(abs(every(q.y, 0.09, 20.0)) - 0.003, -q.z)), WOOD); U(d, tube(vec3(abs(q.x) - 0.12, every(q.y, 0.45, 3.0), q.z + 0.08), 0.018, 0.16, 0.0), WOOD); U(d, length(vec3(abs(q.x) - 0.12, every(q.y, 0.45, 3.0), q.z - 0.10)) - 0.026, LAMP); }
  for (int i = 0; i < 9; i++) { float f = float(i); vec3 q = p - vec3(-4.0 + f, -0.72 - 0.2 * sin((-4.0 + f) * 0.8), 0.1); U(d, tube(q - vec3(0, 0, 0.14), 0.008, 0.14, 0.0), DARK); U(d, length(q - vec3(0, 0, 0.3)) - 0.03, LAMP); }
  // palms: one in some squares of a grid, never on a road, a house or the water
  for (int j = 0; j < 2; j++) { float s = j == 0 ? 0.74 : 0.9; vec2 o = j == 0 ? vec2(0.1) : vec2(0.35, 0.5), c = floor((p.xy + o) / s), m = (c + 0.5) * s - o + (vec2(hash(c + 5.0), hash(c + 9.0)) - 0.5) * s * 0.15; bool yes = hash(c + 2.0 + float(j)) < 0.8 && coast(m) < -0.28 && road(m) > 0.1 && max(abs(m.x), abs(m.y)) < 4.35 && length((m - vec2(3.1, 0.35)) / vec2(1.0, 0.72)) > 1.05; for (int k = 0; k < 6; k++) yes = yes && length(m - SPOT[k]) > (k == 5 ? 1.5 : k == 1 ? 0.2 : 1.12); float cell = s * 0.5 - max(abs(p.x - (c.x + 0.5) * s + o.x), abs(p.y - (c.y + 0.5) * s + o.y)) + 0.03; if (yes) { float e = d; int was = id; palm(d, p - vec3(m, 0.08), 0.62 + 0.3 * hash(c + 3.0), hash(c)); if (d < e) d = min(d, max(cell, 0.02) + 0.05) < d ? max(cell, 0.02) + 0.05 : d; } else d = min(d, max(cell, 0.03) + 0.06); }
  return d;
}
float grid(vec3 p, vec3 n, float w, float h, float a, float b) { float t = abs(n.x) > abs(n.y) ? p.y : p.x; vec2 q = vec2(fract(t / w + 0.5) - 0.5, fract(p.z / h) - 0.5); return step(abs(q.x), a) * step(abs(q.y), b) * step(abs(n.z), 0.4); } // windows
Look look(int m, vec3 p, vec3 n) {
  if (m > 10 && m < 70) {
    int k = m / 10 - 1, t = m - 10 * (k + 1); vec3 q = pat < 6 ? vec3(rot(p.xy, spin), p.z) / (pat == 4 ? 0.72 : 1.0) : p - vec3(SPOT[k], k == 1 ? 0.02 : 0.09); if (k == 1) q.xy = rot(q.xy, pat < 6 ? -0.25 : -0.15); float low = pat < 6 ? 0.26 : 1.0;
    if (t == 1) {
      float w = k == 0 ? grid(q - vec3(0, 0, 0.1), n, 0.226, 0.34, 0.26, 0.33) : k == 1 ? grid(q - vec3(0, 0, 0.215), n, 0.15, 0.25, 0.3, 0.28) : k == 5 ? grid(q - vec3(0, 0, 0.18), n, 0.204, 0.34, 0.25, 0.32) : k == 2 ? step(abs(fract(atan(q.y, q.x) * 1.91) - 0.5), 0.16) * step(abs(fract(q.z / 0.3) - 0.5), 0.22) * step(0.6, q.z) * step(length(q.xy), 0.46) : k == 4 ? step(0.12, abs(fract(atan(q.y, q.x) * 3.82) - 0.5)) * step(0.16, abs(fract(q.z / 0.28) - 0.5)) * step(0.25, q.z) : 0.0;
      if (w > 0.5) { float on = hash(floor(vec2((abs(n.x) > abs(n.y) ? q.y : q.x) * (k == 4 ? 9.0 : 5.0) + 40.0, q.z / 0.28)) + float(k)); return Look(vec3(0.05), 0.1, 0.0, 1.0, (on < 0.78 ? mix(CG[k], vec3(1.0, 0.7, 0.35), 0.6) * (1.5 + 1.6 * on) : vec3(0.05)) * low); }
      float f = k == 2 ? step(0.1, fract(q.z / 0.085)) * step(0.06, fract(atan(q.y, q.x) * 5.0 + 0.5 * floor(q.z / 0.085))) : 1.0; vec3 c = CA[k] * (0.72 + 0.28 * f) * (0.9 + 0.2 * noise(q.xy * 14.0 + q.z * 9.0)); return Look(c, k == 3 ? 0.15 : 0.6, 0.0, k == 3 || k == 4 ? 0.9 : 0.15, vec3(0));
    }
    if (t == 2) return Look(mix(vec3(0.82, 0.78, 0.70), CA[k], k == 4 ? 0.8 : 0.25), 0.5, 0.0, 0.3, vec3(0));
    if (t == 3) { float s = k == 0 ? 0.72 + 0.35 * step(0.5, fract((abs(n.x) > abs(n.y) ? q.y : q.x) * 16.0)) * (0.8 + 0.2 * step(0.3, fract(q.z * 20.0))) : 0.85 + 0.2 * step(0.5, fract(atan(q.y, q.x) * 5.0)); return Look((k == 0 ? vec3(0.42, 0.10, 0.045) : k == 2 ? vec3(0.03, 0.26, 0.24) : CB[k]) * s, 0.4, 0.0, 0.45, vec3(0)); }
    if (t == 4) return Look(vec3(0.3), 0.5, 0.0, 0.3, CG[k] * 4.2 * low);
    if (t == 5) return Look(vec3(0.95, 0.66, 0.24), 0.22, 1.0, 0.0, vec3(0));
    if (t == 6) return Look(vec3(0.04, 0.12, 0.15), 0.05, 0.0, 1.0, CG[k] * (0.25 + 0.5 * step(0.3, fract(q.z * 9.0)) * step(0.2, fract((q.x - q.y) * 5.0))) * low);
    return Look(vec3(0.03), 0.3, 0.0, 0.7, vec3(0));
  }
  if (m == TRIM) return dull(vec3(0.75, 0.7, 0.62)); if (m == DARK) return dull(vec3(0.04));
  if (m == SAND) {
    float c = coast(p.xy), g = noise(p.xy * 60.0), f = fbm(p.xy * 2.6); vec3 sand = mix(vec3(0.56, 0.41, 0.25), vec3(0.72, 0.56, 0.36), f) * (0.85 + 0.25 * g) * mix(1.0, 0.55, ramp(-0.16, 0.02, c)), grass = mix(vec3(0.045, 0.12, 0.03), vec3(0.11, 0.21, 0.045), f) * (0.75 + 0.5 * g); float r = road(p.xy);
    vec3 q = mix(grass, sand, ramp(-1.15, -0.85, c + 0.3 * (noise(p.xy * 5.0) - 0.5))); if (r < 0.06) { q = r < 0.0 ? vec3(0.17, 0.155, 0.15) * (0.85 + 0.3 * g) : vec3(0.55, 0.50, 0.43); } return dull(q);
  }
  if (m == SEA) { float c = coast(p.xy), foam = ramp(0.62, 0.8, noise(p.xy * 7.0) + 0.55 * ramp(0.26, 0.02, c)) * ramp(0.5, 0.1, c); return Look(mix(mix(vec3(0.05, 0.30, 0.31), vec3(0.01, 0.10, 0.17), ramp(0.1, 1.5, c)), vec3(0.85), foam), 0.08, 0.0, 1.0 - foam, vec3(0)); }
  if (m == TRUNK) return dull(vec3(0.24, 0.15, 0.085)); if (m == FROND) return Look(mix(vec3(0.03, 0.12, 0.03), vec3(0.10, 0.23, 0.045), noise(p.xy * 9.0)), 0.45, 0.0, 0.35, vec3(0));
  if (m == WOOD) return dull(vec3(0.33, 0.20, 0.11) * (0.8 + 0.4 * noise(p.xy * vec2(8.0, 60.0)))); if (m == ROAD) return dull(vec3(0.72, 0.66, 0.56));
  if (m == POOL) return Look(vec3(0.02, 0.33, 0.40), 0.05, 0.0, 1.0, vec3(0.0, 0.16, 0.20)); if (m == CLOTH) return dull(fract(atan(p.y - floor(p.y), p.x - floor(p.x)) * 3.0) < 0.5 ? vec3(0.75, 0.10, 0.08) : vec3(0.85, 0.80, 0.70));
  if (m == LAMP) return Look(vec3(0.5), 0.5, 0.0, 0.0, vec3(5.0, 3.0, 1.2));
  float s = noise(vec2(p.z * 9.0 + fbm(p.xy * 2.0) * 3.0, 1.0)); return dull(mix(vec3(0.24, 0.16, 0.11), vec3(0.45, 0.33, 0.22), s * 0.6 + 0.4 * fbm(vec2(atan(p.y, p.x) * 14.0, p.z * 5.0))));
}

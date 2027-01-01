// The race track in the hills of Shillong. plan (track.mjs): how far the road is, where along the road, how high the ground lies, how thick the forest is.
const int GROUND = 1, ROCK = 2, TREE = 3, SEAT = 4, CROWD = 5, ROOF = 6, WHITE = 7, GLASS = 8, WATER = 9, TENT = 10, STEEL = 11, SCREEN = 12, TRUNK = 13, FLAG = 14, WALL = 15;
const float EDGE = 4.75;
vec4 plot(vec2 p) { return texture(plan, p / 10.4 + 0.5); }
float crowd(vec3 p, float s) { vec2 c = floor(p.xy / s); if (hash(c + 3.3) < 0.14) return s * 0.5; vec3 q = vec3((fract(p.xy / s) - 0.5) * s, p.z); return min(length(q - vec3(0, 0, 0.066)) - 0.019, rod(q, vec3(0), vec3(0, 0, 0.032), 0.028)); }
void stand(inout float d, vec3 p, float w, float deep) { // rows of seats that rise to the back; p.y: from the front to the back
  float b = box(p - vec3(0, deep * 0.5, 0.35), vec3(w + 0.1, deep * 0.5 + 0.3, 0.75), 0.0); if (b > 0.25) { d = min(d, b); return; }
  float row = deep / 9.0, k = clamp(floor(p.y / row), 0.0, 8.0), h = 0.1 + k * 0.058; vec3 q = vec3(p.x, p.y - (k + 0.5) * row, p.z - h);
  float steps = max(box2(p.yz - vec2(deep * 0.5, 0.3), vec2(deep * 0.5, 0.3), 0.0), (p.z - 0.1 - p.y * 0.058 / row - 0.03)); steps = max(steps, min(q.z, 0.06)); U(d, max(box(q + vec3(0, 0, 0.5), vec3(w, row * 0.5, 0.5), 0.0), -1.0) * 0.8, SEAT);
  if (abs(p.x) < w - 0.03 && p.y > 0.0 && p.y < deep && mod(p.x + 10.0, 0.72) > 0.07) { float s = row; vec3 c = vec3(p.x, q.y + 0.5 * s + k * s, q.z); U(d, crowd(c, s) * 0.8, CROWD); }
  float z = 0.86 + 0.1 * sin((p.y / deep) * 2.2 + 0.3); U(d, max(abs(p.z - z) - 0.012, box2(p.xy - vec2(0, deep * 0.6), vec2(w + 0.06, deep * 0.62), 0.05)) * 0.8, ROOF);
  vec3 c = p; c.x = mod(p.x + 10.0, 0.72) - 0.36; if (abs(p.x) < w) { U(d, rod(c, vec3(0, deep, 0.2), vec3(0, deep, z), 0.016), WHITE); U(d, rod(c, vec3(0, deep, 0.62), vec3(0, deep * 0.25, 0.9), 0.01), WHITE); }
}
void tent(inout float d, vec3 p, float r) { vec3 q = abs(p); float h = 0.17 + 0.17 * exp(-length(p.xy) * 2.2 / r * 1.4); U(d, max(max(q.x, q.y) - r, p.z - h) * 0.6, TENT); }
float shape(vec3 p) {
  float d = 1e3; id = 0; vec4 L = plot(p.xy); float rim = box2(p.xy, vec2(EDGE), 0.5) + 0.05 * (noise(vec2(atan(p.y, p.x) * 9.0, p.z * 2.5)) - 0.5) + 0.14 * max(0.0, -p.z) * (0.6 + noise(vec2(atan(p.y, p.x) * 5.0, p.z * 1.2)));
  float g = (p.z - L.z) * (L.z > 0.24 ? 0.3 : 0.6); U(d, smax(g, rim * 0.8, 0.05), rim > -0.035 && p.z < L.z - 0.05 ? ROCK : GROUND); U(d, 1e3, 0); d = max(d, -p.z - 1.15 - 0.3 * noise(p.xy * 1.3));
  U(d, max(p.z + 0.02, length((p.xy - vec2(-1.9, -1.15)) * vec2(0.75, 1.15)) - 1.1), WATER);
  if (L.w > 0.01 && rim < -0.02) { // the forest: one tree in every square of the grid, or none
    for (int n = 0; n < 2; n++) { float s = n == 0 ? 0.3 : 0.23; vec2 o = float(n) * vec2(0.13, 0.17), c = floor((p.xy + o) / s), m = (c + 0.5) * s - o; float r = hash(c + float(n) * 31.0), k = plot(m).w; vec2 q = p.xy - m - (vec2(hash(c + 5.0), hash(c + 9.0)) - 0.5) * s * 0.34; float z = plot(m).z, cell = s * 0.5 - max(abs(p.x - m.x), abs(p.y - m.y)) + 0.02;
      if (r < k) { float h = (0.34 + 0.34 * hash(c + 2.0)) * (n == 0 ? 1.0 : 0.75), v = (p.z - z) / h, a = length(q), wob = 0.012 * sin(atan(q.y, q.x) * 6.0 + v * 21.0); float e = max(a - (0.088 * (1.06 - v) * (1.0 + 0.34 * (1.0 - fract(v * 4.6))) + wob), max(-v + 0.12, v - 1.0) * h); U(d, min(e * 0.42, max(cell, 0.02) + 0.03), TREE); U(d, max(a - 0.012, abs(p.z - z - 0.03) - 0.05), TRUNK); }
      else d = min(d, max(cell, 0.02) + 0.04); }
  }
  // along the straight: two stands with a tower between them, the pits beside them
  vec3 q = vec3(p.x, -3.28 - p.y, p.z - 0.1); stand(d, q - vec3(1.75, 0, 0), 1.35, 1.0);
  { vec3 b = p - vec3(-1.35, -3.62, 0.34); float e = box(b, vec3(1.35, 0.24, 0.24), 0.02); if (e > 0.5) d = min(d, e - 0.2); else { vec3 c = b; c.x = mod(b.x + 1.35, 0.3) - 0.15; float door = box(c - vec3(0, 0.24, -0.1), vec3(0.11, 0.06, 0.1), 0.01); U(d, max(e, -door), WHITE); U(d, box(b - vec3(0, 0.19, -0.1), vec3(1.3, 0.01, 0.12), 0.0), GLASS); U(d, box(b - vec3(0, 0.245, 0.11), vec3(1.33, 0.012, 0.07), 0.0), GLASS); U(d, box(b - vec3(0, 0.03, 0.34), vec3(1.42, 0.33, 0.016), 0.015), ROOF); vec3 k = b; k.x = mod(b.x + 1.35, 0.54) - 0.27; U(d, max(tube(k - vec3(0, 0.3, 0.28), 0.01, 0.08, 0.0), abs(b.x) - 1.3), STEEL); } }
  { vec3 b = p - vec3(0.2, -3.6, 0.0); U(d, box(b - vec3(0, 0, 0.55), vec3(0.11, 0.11, 0.55), 0.02), WHITE); U(d, box(b - vec3(0, 0, 1.12), vec3(0.2, 0.2, 0.1), 0.03), GLASS); U(d, box(b - vec3(0, 0, 1.24), vec3(0.24, 0.24, 0.02), 0.02), ROOF); U(d, box(b - vec3(0, 0.125, 0.66), vec3(0.085, 0.012, 0.3), 0.005), SCREEN); U(d, rod(b, vec3(0, 0, 1.2), vec3(0, 0, 1.55), 0.008), STEEL); }
  // tents for the guests, a big screen, flags
  for (int i = 0; i < 4; i++) tent(d, p - vec3(0.72 + 0.44 * float(i), -1.75, 0.1 + 0.05), 0.19);
  { vec3 b = p - vec3(2.95, 0.45, 0.14); b.xy = rot(b.xy, 0.62); U(d, box(b - vec3(0, 0, 0.42), vec3(0.34, 0.035, 0.19), 0.01), STEEL); U(d, box(b - vec3(0, 0.035, 0.42), vec3(0.315, 0.01, 0.168), 0.0), SCREEN); U(d, box(vec3(abs(b.x) - 0.24, b.y, b.z - 0.12), vec3(0.018, 0.018, 0.13), 0.0), STEEL); }
  for (int i = 0; i < 5; i++) { vec3 b = p - vec3(-3.1 + 0.3 * float(i), -2.28, 0.1); U(d, tube(b - vec3(0, 0, 0.22), 0.006, 0.22, 0.0), STEEL); U(d, box(b - vec3(0.07, 0.012 * sin(b.x * 40.0), 0.38), vec3(0.065, 0.003, 0.045), 0.0) * 0.8, FLAG); }
  // lights on tall masts, and a low wall along the straight
  for (int i = 0; i < 6; i++) { vec2 m = i == 0 ? vec2(-4.35, -3.3) : i == 1 ? vec2(4.4, -3.2) : i == 2 ? vec2(0.3, 3.9) : i == 3 ? vec2(-0.2, -0.3) : i == 4 ? vec2(4.5, 0.1) : vec2(-4.5, 2.6); vec3 b = p - vec3(m, 0.1); U(d, tube(b - vec3(0, 0, 0.75), 0.014, 0.75, 0.0), STEEL); U(d, box(b - vec3(0, 0, 1.5), vec3(0.11, 0.03, 0.06), 0.01), SCREEN); }
  U(d, box(p - vec3(0, -3.12, 0.15), vec3(3.2, 0.012, 0.045), 0.0), WALL);
  return d;
}
vec3 shirt(vec2 c) { float h = hash(c + 8.1); return h < 0.3 ? vec3(0.75, 0.73, 0.68) : h < 0.46 ? vec3(0.62, 0.05, 0.04) : h < 0.58 ? vec3(0.85, 0.36, 0.03) : h < 0.7 ? vec3(0.03, 0.12, 0.42) : h < 0.8 ? vec3(0.02, 0.36, 0.17) : h < 0.9 ? vec3(0.8, 0.62, 0.08) : vec3(0.05); }
Look look(int m, vec3 p, vec3 n) {
  vec4 L = plot(p.xy); float a = abs(L.x), w = 0.2;
  if (m == GROUND) {
    float f = fbm(p.xy * 3.0), g = noise(p.xy * 60.0); vec3 c = mix(vec3(0.055, 0.135, 0.03), vec3(0.115, 0.215, 0.045), f) * (0.75 + 0.5 * g); c = mix(c, vec3(0.045, 0.1, 0.025), clamp(L.w * 1.3, 0.0, 0.8));
    if (a < 0.62 && L.w < 0.1) c *= 0.9 + 0.22 * step(0.5, fract((p.x + p.y) * 2.2)); // mown in stripes beside the road
    float trap = ramp(0.06, -0.06, min(length((p.xy - vec2(4.15, -2.65)) * vec2(1, 1.1)) - 0.55, min(length(p.xy - vec2(4.3, 3.2)) - 0.62, min(length(p.xy - vec2(-3.5, 3.85)) - 0.55, length(p.xy - vec2(1.1, 0.1)) - 0.32)))); c = mix(c, vec3(0.5, 0.4, 0.26) * (0.8 + 0.4 * g), trap * step(w + 0.06, a));
    bool pits = p.y < -3.0 && p.y > -3.42 && p.x > -3.1 && p.x < 0.45; if (pits && a > w) c = vec3(0.085) * (0.8 + 0.4 * g);
    if (a < w + 0.055 && a > w) { float k = step(0.5, fract(L.y * 150.0)); return Look(mix(vec3(0.7, 0.03, 0.02), vec3(0.85), k), 0.5, 0.0, 0.4, vec3(0)); }
    if (a < w) { float q = 0.055 + 0.02 * g + 0.03 * fbm(p.xy * 9.0); q *= 1.0 - 0.35 * ramp(0.1, 0.02, abs(L.x + 0.05 * sin(L.y * 60.0))); c = vec3(q, q, q * 1.06); if (a > w - 0.022 && a < w - 0.008) c = vec3(0.8);
      if (abs(p.x - 0.55) < 0.075 && p.y < -2.0) c = vec3(mod(floor(p.x / 0.05) + floor(p.y / 0.05), 2.0) < 0.5 ? 0.85 : 0.02); // where it begins and ends
      else if (p.y < -2.5 && p.x > -2.4 && p.x < 0.35) { float s = fract(p.x / 0.27); if (abs(a - 0.09) < 0.05 && s < 0.07) c = vec3(0.8); } return Look(c, 0.45, 0.0, 0.25, vec3(0)); }
    return dull(c);
  }
  if (m == ROCK) { float s = noise(vec2(p.z * 9.0 + fbm(p.xy * 2.0) * 3.0, 1.0)), k = fbm(vec2(atan(p.y, p.x) * 14.0, p.z * 5.0)); return dull(p.z > L.z - 0.14 ? vec3(0.09, 0.055, 0.03) : mix(vec3(0.17, 0.14, 0.115), vec3(0.34, 0.29, 0.24), s * 0.6 + k * 0.5)); }
  if (m == WATER) return Look(vec3(0.015, 0.09, 0.11), 0.03 + 0.05 * noise(p.xy * 30.0), 0.0, 1.0, vec3(0));
  if (m == TREE) { float h = hash(floor(p.xy / 0.3)); return dull(mix(vec3(0.02, 0.075, 0.03), vec3(0.06, 0.15, 0.04), h) * (0.8 + 0.5 * noise(p.xy * 90.0 + p.z * 50.0))); }
  if (m == TRUNK) return dull(vec3(0.1, 0.06, 0.035));
  if (m == SEAT) return dull(vec3(0.3, 0.32, 0.34));
  if (m == CROWD) { float s = 1.0 / 9.0; vec3 q = vec3(p.x - 1.75, -3.28 - p.y, 0); vec2 c = floor(q.xy / s); float k = clamp(floor(q.y / s), 0.0, 8.0), z = p.z - 0.1 - 0.1 - k * 0.058; return dull(z > 0.05 ? mix(vec3(0.22, 0.12, 0.07), vec3(0.03, 0.02, 0.02), step(0.5, hash(c + 1.7))) : shirt(c)); }
  if (m == ROOF) return Look(vec3(0.86), 0.3, 0.0, 0.5, vec3(0));
  if (m == WHITE) return Look(vec3(0.72, 0.73, 0.74), 0.5, 0.0, 0.2, vec3(0));
  if (m == GLASS) return Look(vec3(0.02, 0.03, 0.04), 0.04, 0.0, 1.0, vec3(0.03, 0.025, 0.015));
  if (m == TENT) return Look(vec3(0.88, 0.87, 0.84), 0.6, 0.0, 0.1, vec3(0));
  if (m == SCREEN) { vec2 q = floor(p.xz * 60.0); return Look(vec3(0.02), 0.1, 0.0, 1.0, p.z > 1.3 ? vec3(5.0, 4.6, 3.6) : vec3(0.02, 0.75, 0.3) * (0.4 + hash(q))); }
  if (m == FLAG) { float h = floor((p.x + 3.1) / 0.3 + 0.5); return dull(h < 1.0 ? vec3(0.7, 0.03, 0.02) : h < 2.0 ? vec3(0.85, 0.4, 0.02) : h < 3.0 ? vec3(0.85) : h < 4.0 ? vec3(0.02, 0.4, 0.15) : vec3(0.02, 0.15, 0.55)); }
  if (m == WALL) return dull(vec3(0.75) * (fract(p.x * 1.2) < 0.5 ? vec3(1) : vec3(0.02, 0.55, 0.22)));
  return Look(vec3(0.35), 0.4, 0.0, 0.4, vec3(0));
}

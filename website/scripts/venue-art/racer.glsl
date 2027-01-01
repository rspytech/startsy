// A racing car of today: open wheels, a halo, wings in front and behind. x is forward, one unit a metre; turn: which way it looks; room 1: in the studio.
float loft(vec3 p, float a, float b, float y, vec4 w, vec4 h, vec4 c, float n) { // a body along x from a to b: how wide, how high and where its middle is, at four places in between
  float t = clamp((p.x - a) / (b - a), 0.0, 1.0) * 3.0, f = smoothstep(0.0, 1.0, fract(min(t, 2.9999))); int i = int(min(t, 2.9999));
  float W = mix(w[i], w[i + 1], f), H = mix(h[i], h[i + 1], f), Z = mix(c[i], c[i + 1], f); vec2 q = abs(vec2((p.y - y) / W, (p.z - Z) / H));
  float d = (pow(pow(q.x, n) + pow(q.y, n), 1.0 / n) - 1.0) * min(W, H);
  return smax(d, max(a - p.x, p.x - b), 0.05);
}
const int PAINT = 1, CARBON = 2, TYRE = 3, RIM = 4, HELMET = 5, VISOR = 6, LAMP = 7, SUIT = 8, WING = 9;
float wheel(vec3 p, float w, float r) { vec2 q = vec2(length(p.xz) - r, abs(p.y) - w) + 0.07; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 0.07; }
float shape(vec3 p) {
  p.xy = rot(p.xy, spin); float d = 1e3; id = 0; vec3 a = vec3(p.x, abs(p.y), p.z);
  U(d, p.z, FLOOR);
  float whole = box(p - vec3(0, 0, 0.5), vec3(2.95, 1.08, 0.6), 0.0); if (whole > 0.4) return min(d, whole - 0.1 > 0.1 ? whole - 0.1 : 0.1);
  // the body
  float nose = loft(p, 0.5, 2.78, 0.0, vec4(0.34, 0.27, 0.17, 0.11), vec4(0.24, 0.2, 0.13, 0.055), vec4(0.4, 0.38, 0.31, 0.2), 3.2);
  float tub = loft(p, -0.9, 0.62, 0.0, vec4(0.3, 0.36, 0.38, 0.34), vec4(0.3, 0.28, 0.25, 0.24), vec4(0.4, 0.4, 0.4, 0.4), 3.4);
  float cover = loft(p, -2.3, -0.28, 0.0, vec4(0.05, 0.13, 0.2, 0.15), vec4(0.13, 0.27, 0.42, 0.38), vec4(0.42, 0.46, 0.52, 0.6), 2.4);
  float fin = box(p - vec3(-1.62, 0, 0.72 - 0.12 * (p.x + 1.62)), vec3(0.62, 0.008, 0.13), 0.006);
  float pod = loft(a, -1.75, 0.42, 0.5, vec4(0.07, 0.2, 0.27, 0.24), vec4(0.09, 0.15, 0.2, 0.17), vec4(0.3, 0.35, 0.4, 0.43), 3.0);
  float body = smin(min(nose, tub), cover, 0.08); body = smin(body, pod, 0.12);
  float hole = box(p - vec3(0.06, 0, 0.72), vec3(0.42, 0.2, 0.24), 0.16); body = smax(body, -hole, 0.03);
  float mouth = box(a - vec3(0.46, 0.53, 0.45), vec3(0.14, 0.17, 0.085), 0.05); body = smax(body, -mouth, 0.02);
  float scoop = length((p - vec3(-0.24, 0, 0.87)) * vec3(0.6, 1, 1)) - 0.075; body = smax(body, -scoop, 0.02);
  U(d, body * 0.62, PAINT); U(d, fin, PAINT);
  U(d, box(a - vec3(0.38, 0.53, 0.45), vec3(0.03, 0.16, 0.08), 0.01), CARBON);
  // the floor and what guides the air
  float fl = box(p - vec3(-0.35, 0, 0.075), vec3(1.5, 0.74 - 0.14 * ramp(0.4, 1.3, p.x) - 0.08 * ramp(-1.2, -1.8, p.x), 0.018), 0.012); U(d, fl * 0.9, CARBON);
  U(d, box(a - vec3(0.75, 0.5, 0.2), vec3(0.28, 0.01, 0.11), 0.008), CARBON); U(d, box(a - vec3(-0.9, 0.73, 0.1), vec3(0.6, 0.01, 0.04), 0.006), CARBON);
  U(d, box(vec3(p.x + 2.1, p.y, p.z - 0.17 - 0.25 * max(0.0, -p.x - 1.85)), vec3(0.3, 0.42, 0.014), 0.01), CARBON);
  for (int i = 0; i < 2; i++) U(d, box(a - vec3(-2.15, 0.14 + 0.22 * float(i), 0.17), vec3(0.25, 0.008, 0.09), 0.006), CARBON);
  // the wing in front: four thin blades that rise to the outside
  for (int i = 0; i < 4; i++) { float k = float(i), x = 2.86 - 0.115 * k - 0.16 * a.y, z = 0.1 + 0.032 * k + 0.05 * a.y * k * 0.4; vec3 q = vec3(p.x - x, a.y, p.z - z); q.xz = rot(q.xz, -0.16 - 0.1 * k); U(d, box(q - vec3(0, i == 0 ? 0.45 : 0.53, 0), vec3(0.062, i == 0 ? 0.47 : 0.38, 0.008), 0.007) * 0.85, i > 1 ? WING : CARBON); }
  U(d, box(a - vec3(2.52, 0.935, 0.17), vec3(0.26, 0.01, 0.1), 0.01), WING);
  // the wing behind
  for (int i = 0; i < 2; i++) { float k = float(i); vec3 q = p - vec3(-2.48 - 0.16 * k, 0, 0.83 + 0.085 * k + 0.05 * ramp(0.3, 0.5, a.y)); q.xz = rot(q.xz, 0.12 + 0.42 * k); U(d, box(q, vec3(0.13 - 0.04 * k, 0.5, 0.012), 0.01), i == 0 ? CARBON : WING); }
  U(d, max(box(a - vec3(-2.5, 0.51, 0.66), vec3(0.24, 0.011, 0.3), 0.01), -(box(a - vec3(-2.24, 0.51, 0.42), vec3(0.14, 0.05, 0.14), 0.08))), WING);
  U(d, box(vec3(p.x + 2.4, a.y, p.z - 0.45), vec3(0.09, 0.42, 0.01), 0.008), CARBON); U(d, rod(a, vec3(-2.2, 0.06, 0.4), vec3(-2.5, 0.06, 0.82), 0.018), CARBON);
  U(d, box(p - vec3(-2.5, 0, 0.36), vec3(0.05, 0.035, 0.07), 0.015), LAMP);
  // the driver, the halo and the mirrors
  U(d, length((p - vec3(-0.02, 0, 0.72)) * vec3(0.92, 1.05, 1)) - 0.142, HELMET); U(d, box(p - vec3(0.05, 0, 0.52), vec3(0.16, 0.16, 0.1), 0.08), SUIT);
  { vec3 q = p - vec3(0.06, 0, 0.79); float r = box2(q.xy, vec2(0.5, 0.245), 0.24); U(d, length(vec2(r, q.z - 0.02 * q.x)) * 0.95 - 0.024, CARBON); U(d, rod(p, vec3(0.55, 0, 0.8), vec3(0.78, 0, 0.56), 0.02), CARBON); U(d, rod(a, vec3(-0.34, 0.21, 0.78), vec3(-0.42, 0.24, 0.56), 0.03), CARBON); }
  U(d, box(a - vec3(0.48, 0.55, 0.68), vec3(0.03, 0.085, 0.035), 0.02), WING); U(d, rod(a, vec3(0.46, 0.55, 0.65), vec3(0.4, 0.36, 0.55), 0.01), CARBON);
  U(d, box(p - vec3(-0.3, 0, 1.02), vec3(0.05, 0.07, 0.02), 0.015), WING); U(d, rod(p, vec3(-0.3, 0, 0.95), vec3(-0.3, 0, 1.02), 0.015), CARBON);
  // wheels and the arms that hold them
  float w1 = wheel(a - vec3(1.72, 0.82, 0.355), 0.155, 0.355), w2 = wheel(a - vec3(-1.72, 0.79, 0.355), 0.2, 0.355);
  float h1 = max(length(a.xz - vec2(1.72, 0.355)) - 0.235, abs(a.y - 0.97) - 0.02), h2 = max(length(a.xz - vec2(-1.72, 0.355)) - 0.235, abs(a.y - 0.985) - 0.02);
  U(d, max(w1, -h1), TYRE); U(d, max(w2, -h2), TYRE);
  U(d, max(length(vec3(a.x - 1.72, (a.y - 0.82) * 1.0, a.z - 0.355)) - 0.27, abs(a.y - 0.9) - 0.055), RIM); U(d, max(length(a.xz - vec2(-1.72, 0.355)) - 0.232, abs(a.y - 0.9) - 0.072), RIM); U(d, length(a - vec3(1.72, 0.95, 0.355)) - 0.045, WING); U(d, length(a - vec3(-1.72, 0.97, 0.355)) - 0.045, WING);
  for (int i = 0; i < 2; i++) { float z = i == 0 ? 0.24 : 0.48; U(d, rod(a, vec3(1.72, 0.7, z), vec3(1.45, 0.2, z - 0.03), 0.016), CARBON); U(d, rod(a, vec3(1.72, 0.7, z), vec3(2.0, 0.16, z - 0.05), 0.016), CARBON); U(d, rod(a, vec3(-1.72, 0.62, z), vec3(-1.3, 0.12, z), 0.018), CARBON); U(d, rod(a, vec3(-1.72, 0.62, z), vec3(-2.05, 0.1, z), 0.018), CARBON); }
  return d;
}
vec3 livery(vec3 p) { // which of the three colours is where: each pattern is one of our own
  float s = abs(p.y); int k = pat;
  float cut = k % 4 == 0 ? p.x + 0.9 * p.z - 0.05 : k % 4 == 1 ? 0.62 - p.z - 0.1 * p.x : k % 4 == 2 ? sin(p.x * 1.6 + 0.9) * 0.3 + p.z - 0.5 : p.x + 0.55 + 1.1 * p.z - 0.5 * s;
  vec3 c = cut > 0.0 ? cA : cB; if (abs(cut) < 0.035) c = cC;
  if (p.x > 2.05) c = k % 2 == 0 ? cB : cA; if (abs(p.x - 2.02) < 0.035) c = cC; // the tip of the nose
  if (s < 0.045 && p.x > 0.6 && p.x < 2.0) c = cC;
  vec2 q = vec2(p.x - 1.28, s - 0.0); if (p.z > 0.4 && length(q) < 0.13) c = vec3(0.9); // a plate for the number
  return c;
}
Look look(int m, vec3 p, vec3 n) {
  p.xy = rot(p.xy, spin); vec3 a = vec3(p.x, abs(p.y), p.z);
  if (m == PAINT) return Look(livery(p), 0.12, 0.0, 1.0, vec3(0));
  if (m == WING) return Look(a.x > 2.0 ? cB : a.x < -2.0 ? (a.y > 0.49 && a.z < 0.62 ? cC : cA) : cC, 0.15, 0.0, 1.0, vec3(0));
  if (m == CARBON) { float w = step(0.5, fract((p.x + p.y) * 18.0)) * 0.5 + 0.5; return Look(vec3(0.016, 0.017, 0.019) * (0.7 + 0.6 * w), 0.3, 0.0, 0.9, vec3(0)); }
  if (m == TYRE) { float r = length(a.xz - vec2(a.x > 0.0 ? 1.72 : -1.72, 0.355)); bool band = a.y > 0.9 && r > 0.262 && r < 0.298 && fract(atan(a.z - 0.355, a.x - (a.x > 0.0 ? 1.72 : -1.72)) / PI * 2.0 + 0.1) > 0.25; return Look(band ? vec3(0.85, 0.65, 0.04) : vec3(0.018), 0.55, 0.0, 0.5, vec3(0)); }
  if (m == RIM) { vec2 q = a.xz - vec2(a.x > 0.0 ? 1.72 : -1.72, 0.355); float k = fract(atan(q.y, q.x) / (2.0 * PI) * 9.0); bool gap = k < 0.24 && length(q) > 0.07; return Look(gap ? vec3(0.02) : length(q) > 0.215 ? cC : vec3(0.16), gap ? 0.5 : 0.3, 0.0, gap ? 0.3 : 0.9, vec3(0)); }
  if (m == HELMET) { vec3 q = p - vec3(-0.02, 0, 0.72); if (q.x > 0.03 && abs(q.z - 0.01) < 0.045) return Look(vec3(0.02, 0.025, 0.04), 0.03, 0.0, 1.0, vec3(0)); return Look(abs(q.y) < 0.03 ? cC : q.z > 0.07 ? cA : vec3(0.85), 0.1, 0.0, 1.0, vec3(0)); }
  if (m == LAMP) return Look(vec3(0.3, 0, 0), 0.5, 0.0, 0.0, vec3(2.4, 0.06, 0.04));
  return dull(cB * 0.6 + 0.05);
}

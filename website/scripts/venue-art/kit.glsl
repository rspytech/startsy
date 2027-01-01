// The shirt of a team, as if somebody wore it, with a ball in front of it (turn 1: a cricket ball and a bat, 0: a football). pat: 0 plain with other sides, 1 stripes, 2 halves, 3 a band across the chest, 4 a sash.
const int CLOTH = 1, INNER = 2, LEATHER = 3, WOOD = 4, GRIP = 5, BALL = 6;
float sheet_(vec3 p) { // the cloth, full: the trunk and two sleeves
  float t = clamp(p.z / 0.74, 0.0, 1.0), w = mix(0.245, 0.262, ramp(0.1, 0.75, t)) * (1.0 - 0.30 * ramp(0.84, 1.03, t)), h = mix(0.125, 0.135, t) * (1.0 - 0.25 * ramp(0.8, 1.0, t)); vec2 q = abs(p.yx) / vec2(w, h);
  float body = (pow(pow(q.x, 2.6) + pow(q.y, 2.6), 1.0 / 2.6) - 1.0) * h; body = smax(body, p.z - 0.765 + 0.30 * max(0.0, abs(p.y) - 0.07), 0.03);
  vec3 s = vec3(p.x, abs(p.y), p.z); vec3 a = vec3(0, 0.19, 0.645), b = vec3(0.03, 0.43, 0.43), d = normalize(b - a); float k = clamp(dot(s - a, d), 0.0, 0.36), r = mix(0.096, 0.092, k / 0.36); float arm = length((s - a - d * k) * vec3(1.12, 1, 1)) - r; arm = max(arm, dot(s - a, d) - 0.285);
  return smin(body, arm, 0.055);
}
float folds(vec3 p) { float y = abs(p.y); return 0.006 * sin(p.z * 21.0 + 9.0 * y + 3.0 * noise(p.yz * 6.0)) * ramp(0.5, 0.05, p.z) + 0.007 * sin((y * 1.2 - p.z) * 34.0 + 4.0 * noise(p.yz * 5.0 + 3.0)) * ramp(0.1, 0.2, y) * ramp(0.36, 0.6, p.z) + 0.016 * (noise(p.yz * 7.0 + p.x * 3.0) - 0.5); }
float leather(vec3 q, float r) { return length(q) - r; }
const vec3 AT = vec3(0.30, -0.27, 0.11);
vec3 batAt(vec3 p) { p -= vec3(0.24, 0.30, 0.0); p.yz = rot(p.yz, -0.11); p.xz = rot(p.xz, -0.16); return p; }
float shape(vec3 p) {
  float d = 1e3; id = 0; U(d, p.z, FLOOR); vec3 c = p - vec3(0, 0, 0.02);
  float b = box(c - vec3(0, 0, 0.38), vec3(0.2, 0.56, 0.42), 0.0);
  if (b > 0.12) d = min(d, b); else {
    float s = sheet_(c) + folds(c), neck = length((c - vec3(0.035, 0, 0.79)) * vec3(0.95, 1, 0.8)) - 0.088, shell = max(abs(s + 0.005) - 0.005, -neck); shell = max(shell, -(c.z - 0.004)); U(d, shell * 0.6, s > -0.005 ? CLOTH : INNER);
    float rim = length(vec2(neck, s + 0.004)) - 0.0085; U(d, rim * 0.55, GRIP);
  }
  if (turn > 0.5) {
    U(d, leather(p - vec3(0.30, -0.25, 0.062), 0.062), LEATHER);
    vec3 q = batAt(p); float z = q.z - 0.34, w = 0.07, back = 0.022 + 0.018 * ramp(0.3, 0.0, abs(z + 0.12)) * (1.0 - abs(q.y) / w); float blade = max(box(vec3(q.x - 0.0, q.y, z), vec3(back, w, 0.33), 0.018), z - 0.33 + 0.9 * max(0.0, abs(q.y) - 0.02)); U(d, blade * 0.8, WOOD); U(d, tube(q - vec3(0, 0, 0.80), 0.021 + 0.0012 * sin(q.z * 420.0), 0.17, 0.008) * 0.8, GRIP);
  } else U(d, leather(p - AT, 0.11), BALL);
  return d;
}
vec3 shirt(vec3 p) { // the pattern
  float y = p.y, s = abs(y) + 0.0; bool arm = s > 0.235 + 0.1 * ramp(0.55, 0.75, p.z) * 0.0 && p.z > 0.36; vec3 c = cA;
  if (pat == 0) { if (arm && dot(vec2(s, p.z) - vec2(0.19, 0.645), normalize(vec2(0.24, -0.215))) > 0.245) c = cB; if (!arm && s > 0.205 && p.z < 0.52) c = cB; }
  if (pat == 1) c = mod(floor((y + 0.0375) / 0.075), 2.0) < 0.5 ? cA : cB;
  if (pat == 2) c = y > 0.0 ? cA : cB;
  if (pat == 3) { if (p.z > 0.40 && p.z < 0.52 && !arm) c = cB; if (!arm && (abs(p.z - 0.392) < 0.008 || abs(p.z - 0.528) < 0.008)) c = cC; if (arm && dot(vec2(s, p.z) - vec2(0.19, 0.645), normalize(vec2(0.24, -0.215))) > 0.235) c = cB; }
  if (pat == 4) { float k = (p.z - 0.40) * 0.72 - y * 0.69; if (abs(k) < 0.062 && !arm) c = cB; else if (abs(k) < 0.075 && !arm) c = cC; if (arm && dot(vec2(s, p.z) - vec2(0.19, 0.645), normalize(vec2(0.24, -0.215))) > 0.25) c = cB; }
  if (p.z < 0.022) c = pat == 2 ? c : cB; return c;
}
Look look(int m, vec3 p, vec3 n) {
  vec3 c = p - vec3(0, 0, 0.02); float w = 0.9 + 0.1 * sin(p.y * 1400.0) * sin(p.z * 1400.0);
  if (m == CLOTH) { vec3 k = shirt(c); vec2 q = vec2(c.y + 0.105, c.z - 0.60); float badge = max(abs(q.x) - 0.026, abs(q.y) - 0.03 + 0.5 * max(0.0, -q.y - 0.005) * step(0.0, abs(q.x))); badge = max(badge, abs(q.x) * 0.9 - q.y * 0.55 - 0.031); if (c.x > 0.0 && badge < 0.0) k = badge > -0.005 ? cC : mix(cB, cA, step(0.0, q.x)); if (length(k - vec3(0)) < 0.02) k = vec3(0.012); return Look(k * w, 0.62, 0.0, 0.5, vec3(0)); }
  if (m == INNER) return dull(cA * 0.45);
  if (m == GRIP) return Look(cB * 0.95 + 0.004, 0.7, 0.0, 0.2, vec3(0));
  if (m == LEATHER) { vec3 q = normalize(p - vec3(0.30, -0.25, 0.062)); q.xy = rot(q.xy, 0.6); q.xz = rot(q.xz, 0.5); float s = abs(q.z), a = atan(q.y, q.x) * 26.0; if (s < 0.018 || (s < 0.12 && s > 0.045 && fract(a) < 0.36)) return dull(vec3(0.82, 0.76, 0.62)); return Look(vec3(0.42, 0.012, 0.018) * (0.85 + 0.3 * noise(q.xy * 20.0)), 0.16, 0.0, 1.0, vec3(0)); }
  if (m == WOOD) { vec3 q = batAt(p); float g = noise(vec2(q.y * 90.0, q.z * 3.0)); vec3 k = mix(vec3(0.66, 0.45, 0.22), vec3(0.80, 0.60, 0.34), g); if (q.z > 0.43 && q.z < 0.60 && q.x > 0.0) k = q.z < 0.455 || q.z > 0.575 ? cC : cA; return Look(k, 0.3, 0.0, 0.7, vec3(0)); }
  if (m == BALL) { // twelve black fields, twenty white ones
    vec3 q = normalize(p - AT); q.xy = rot(q.xy, 0.5); q.xz = rot(q.xz, 0.35); const float G = 1.618034; float a = -1.0, b = -1.0; for (int i = 0; i < 12; i++) { int ax = i / 4; float s = (i & 1) == 0 ? 1.0 : -1.0, t = (i & 2) == 0 ? 1.0 : -1.0; vec3 v = ax == 0 ? vec3(0, s, t * G) : ax == 1 ? vec3(s, t * G, 0) : vec3(t * G, 0, s); float k = dot(q, normalize(v)); if (k > a) { b = a; a = k; } else if (k > b) b = k; }
    bool dark_ = a > 0.938 + 0.0; float seam = abs(a - 0.938); float edge = a - b; if (seam < 0.005 || (a < 0.938 && edge < 0.012)) return dull(vec3(0.05)); return Look(dark_ ? mix(vec3(0.015), cA, 0.55) : vec3(0.84, 0.85, 0.86), 0.25, 0.0, 0.9, vec3(0));
  }
  return dull(vec3(0.5));
}

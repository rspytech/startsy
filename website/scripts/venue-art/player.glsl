// One player, small, in the colours of a team: seen from 8 sides in 8 poses (lens 3). 0 to 3 running, 4 standing, 5 throwing or kicking. turn 1, cricket: 6 waits with the bat, 7 hits. turn 0, football: 6 cheers, 7 a goalkeeper's leap.
const int SHIRT = 1, SHORTS = 2, SKIN = 3, HAIR = 4, SOCK = 5, SHOE = 6, BAT = 7, PAD = 8, HELMET = 9;
float limb(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r, s, h); }
float shape(vec3 p) {
  float d = 1e3; id = 0; U(d, p.z, FLOOR); p.xy = rot(p.xy, spin); int P = int(pose + 0.5); bool cricket = turn > 0.5, bats = cricket && P > 5;
  float ph = P < 4 ? float(P) * PI * 0.5 : 0.0, sw = P < 4 ? sin(ph + 0.6) : 0.0, lift_ = P < 4 ? 0.035 * abs(cos(ph + 0.6)) : 0.0, lean = P < 4 ? 0.13 : bats ? 0.16 : 0.02; vec3 o = p;
  if (!cricket && P == 7) { p.z -= 0.55; p.yz = rot(p.yz, -1.15); p.z += 0.55; }
  p.z -= lift_; vec3 hip = vec3(0, 0, 0.93), chest = vec3(lean, 0, 1.36), head = vec3(lean * 1.35 + 0.02, 0, 1.70);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1.0 : -1.0, k = sw * s; vec3 h = hip + vec3(0, 0.1 * s, 0), kn = h + vec3(0.36 * k + 0.07, 0.01 * s, -0.43 + 0.08 * abs(k)), ft = kn + vec3(k > 0.0 ? 0.10 * k : 0.36 * k, 0, -0.43 + 0.17 * max(0.0, -k));
    if (P == 5 && !cricket && i == 1) { kn = h + vec3(0.34, 0, -0.27); ft = kn + vec3(0.34, 0.05, -0.18); } if (bats) { h.x -= 0.02; kn = h + vec3(0.24 * s + 0.08, 0.02 * s, -0.42); ft = kn + vec3(0.06 * s - 0.04, 0, -0.44); } if (!cricket && P == 7) { kn = h + vec3(0.16 * s, 0.05 * s, -0.36); ft = kn + vec3(-0.16, 0.0, -0.36); }
    U(d, limb(p, h, kn, 0.105, 0.075), cricket ? SHORTS : p.z > kn.z + 0.10 ? SHORTS : SKIN); U(d, limb(p, kn, ft, 0.07, 0.05), cricket ? (bats ? PAD : SHORTS) : SOCK); if (bats) U(d, box(p - mix(kn, ft, 0.45) - vec3(0.06, 0, 0), vec3(0.04, 0.09, 0.27), 0.03), PAD); U(d, limb(p, ft + vec3(-0.03, 0, -0.03), ft + vec3(0.15, 0, -0.045), 0.05, 0.04), SHOE);
    vec3 sh = chest + vec3(0, 0.205 * s, 0.09), el = sh + vec3(-0.24 * k + 0.02, 0.07 * s, -0.27), ha = el + vec3(0.22 - 0.1 * k, -0.03 * s, 0.02 - 0.16 * k);
    if (P == 4) { el = sh + vec3(-0.03, 0.08 * s, -0.29); ha = el + vec3(0.08, -0.01 * s, -0.25); } if (P == 5) { el = sh + vec3(0.06, 0.22 * s, s < 0.0 && cricket ? 0.2 : -0.06); ha = el + vec3(0.1, 0.12 * s, s < 0.0 && cricket ? 0.26 : -0.02); }
    if (!cricket && (P == 6 || P == 7)) { el = sh + vec3(0.05, 0.1 * s, 0.25); ha = el + vec3(0.03, 0.04 * s, 0.27); } if (bats) { ha = P == 6 ? vec3(0.2, 0.12, 0.92) + vec3(0, 0.05 * s, 0.04 * s) : vec3(0.28, 0.30, 1.60) + vec3(0, 0.04 * s, 0.05 * s); el = mix(sh, ha, 0.5) + vec3(-0.05, 0.1 * s, -0.08); }
    U(d, limb(p, sh, el, 0.07, 0.06), SHIRT); U(d, limb(p, el, ha, 0.046, 0.04), bats ? SHIRT : SKIN); U(d, length(p - ha) - 0.055, bats ? PAD : SKIN);
  }
  vec3 q = p - mix(hip, chest, 0.55); q.x -= (p.z - mix(hip, chest, 0.55).z) * lean * 0.9; vec2 r = vec2(0.13, 0.2 + 0.03 * ramp(-0.25, 0.25, q.z)); float trunk = (length(q.xy / r) - 1.0) * 0.13; trunk = smax(trunk, abs(q.z) - 0.31, 0.09); U(d, trunk * 0.9, p.z > 0.98 ? SHIRT : SHORTS);
  U(d, limb(p, chest + vec3(0, 0, 0.14), head, 0.06, 0.06), SKIN); U(d, length((p - head) * vec3(1, 1.12, 0.9)) - 0.115, SKIN); U(d, length(p - head - vec3(-0.022, 0, 0.032)) - (cricket ? 0.132 : 0.118), cricket ? HELMET : HAIR);
  if (cricket) U(d, box(p - head - vec3(0.13, 0, 0.05), vec3(0.075, 0.08, 0.012), 0.01), HELMET);
  if (bats) { vec3 a = P == 6 ? vec3(0.2, 0.12, 0.98) : vec3(0.28, 0.30, 1.66), b = P == 6 ? vec3(0.26, 0.10, 0.1) : vec3(-0.12, 0.72, 2.22); vec3 e = normalize(b - a); float t = dot(p - a, e); vec3 c = p - a - e * t; U(d, t < 0.28 ? max(length(c) - 0.022, max(-t - 0.05, t - 0.3)) : max(length(c * vec3(1.0, 0.72, 1.0)) - 0.062, t - 0.92), BAT); }
  return d * 0.85;
}
Look look(int m, vec3 p, vec3 n) {
  vec3 q = p; q.xy = rot(q.xy, spin);
  if (m == SHIRT) { vec3 c = cA; float y = q.y; if (pat == 1) c = mod(floor((y + 0.045) / 0.09), 2.0) < 0.5 ? cA : cB; if (pat == 2) c = y > 0.0 ? cA : cB; if (pat == 3 && abs(q.z - 1.25) < 0.075) c = cB; if (pat == 4 && abs((q.z - 1.2) * 0.7 - y * 0.7) < 0.07) c = cB; if (pat == 0 && abs(y) > 0.27) c = cB; return Look(c * 0.95 + 0.006, 0.6, 0.0, 0.4, vec3(0)); }
  if (m == SHORTS) return Look((turn > 0.5 ? cA * 0.85 : pat == 1 || pat == 2 ? cB : mix(cA, cB, 0.75)) + 0.006, 0.7, 0.0, 0.3, vec3(0));
  if (m == SKIN) return Look(vec3(0.36, 0.18, 0.09), 0.5, 0.0, 0.35, vec3(0));
  if (m == HAIR) return dull(vec3(0.018, 0.013, 0.01));
  if (m == SOCK) return dull(cA * 0.9 + 0.01);
  if (m == SHOE) return dull(vec3(0.75));
  if (m == BAT) return Look(vec3(0.74, 0.52, 0.27), 0.4, 0.0, 0.4, vec3(0));
  if (m == PAD) return dull(vec3(0.8, 0.8, 0.77));
  if (m == HELMET) return Look(cB * 0.9 + 0.01, 0.3, 0.0, 0.8, vec3(0));
  return dull(vec3(0.5));
}

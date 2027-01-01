// The animals of the zoo in Sikkim, one body with other measures for each. pat: 0 spotted deer, 1 yak, 2 red panda, 3 mountain bear, 4 zebra, 5 giraffe, 6 snow leopard, 7 tiger, 8 lion, 9 rhino, 10 elephant.
// x is forward; spin turns it. Small ones are drawn larger than they are, so that all fill the picture alike.
const int FUR = 1, NOSE = 2, EYE = 3, HORN = 4, HOOF = 5, MANE = 6, EARIN = 7, WHITE_ = 8;
struct Beast { float len, high, fat, deep, neck, up, head, snout, snoutR, leg, foot, tail, tailR, hump; }; // half the length between the legs; to the belly; how wide; how deep; neck: length and angle; head; snout: length, width; legs; feet; tail; shoulder hump
Beast beast() {
  if (pat == 0) return Beast(0.42, 0.62, 0.17, 0.21, 0.44, 1.0, 0.115, 0.17, 0.055, 0.042, 0.032, 0.16, 0.035, 0.0);
  if (pat == 1) return Beast(0.50, 0.42, 0.29, 0.34, 0.24, 0.1, 0.175, 0.20, 0.105, 0.085, 0.07, 0.42, 0.075, 0.13);
  if (pat == 2) return Beast(0.36, 0.26, 0.19, 0.20, 0.16, 0.55, 0.185, 0.09, 0.065, 0.082, 0.07, 0.72, 0.105, 0.0);
  if (pat == 3) return Beast(0.46, 0.36, 0.28, 0.32, 0.20, 0.35, 0.195, 0.17, 0.085, 0.115, 0.10, 0.07, 0.05, 0.05);
  if (pat == 4) return Beast(0.48, 0.58, 0.22, 0.25, 0.40, 0.75, 0.125, 0.25, 0.075, 0.056, 0.044, 0.40, 0.025, 0.0);
  if (pat == 5) return Beast(0.33, 0.66, 0.16, 0.19, 0.92, 1.18, 0.088, 0.16, 0.05, 0.043, 0.032, 0.34, 0.018, 0.05);
  if (pat == 6) return Beast(0.50, 0.42, 0.165, 0.19, 0.22, 0.42, 0.160, 0.050, 0.068, 0.060, 0.062, 0.92, 0.072, 0.0);
  if (pat == 7) return Beast(0.58, 0.47, 0.195, 0.225, 0.22, 0.40, 0.190, 0.065, 0.082, 0.068, 0.068, 0.74, 0.042, 0.02);
  if (pat == 8) return Beast(0.55, 0.50, 0.185, 0.22, 0.24, 0.50, 0.180, 0.085, 0.082, 0.064, 0.064, 0.66, 0.026, 0.02);
  if (pat == 9) return Beast(0.56, 0.36, 0.33, 0.36, 0.24, -0.06, 0.185, 0.30, 0.125, 0.125, 0.11, 0.30, 0.025, 0.05);
  return Beast(0.46, 0.50, 0.34, 0.38, 0.16, 0.45, 0.235, 0.10, 0.10, 0.135, 0.125, 0.34, 0.024, 0.06);
}
float limb(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r, s, h); }
float egg(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.0) / max(1e-4, length(p / (r * r))); }
vec3 headAt(Beast B, out vec3 chest) { chest = vec3(B.len * 0.95, 0, B.high + B.deep * 1.1); return chest + B.neck * vec3(cos(B.up), 0, sin(B.up)) + vec3(0.06, 0, 0.02); }
float shape(vec3 p) {
  float d = 1e3; id = 0; U(d, p.z, FLOOR); p.xy = rot(p.xy, spin); Beast B = beast(); float whole = box(p - vec3(-0.05, 0, 0.95), vec3(1.5, 0.62, 0.98), 0.0); if (whole > 0.3) return min(d, whole);
  vec3 a = vec3(p.x, abs(p.y), p.z), chest, head = headAt(B, chest); float side = p.y > 0.0 ? 1.0 : -1.0; bool cat = pat == 6 || pat == 7 || pat == 8, big = pat == 9 || pat == 10;
  float mid = B.high + B.deep, r = B.deep; vec3 q = p - vec3(0, 0, mid);
  float body = limb(vec3(q.x, q.y * r / B.fat, q.z + 0.03 * cos(q.x * 3.0)), vec3(-B.len * 0.82, 0, 0), vec3(B.len * 0.82, 0, 0.015), r * 0.96, r) * min(1.0, B.fat / r);
  body += pat < 9 && pat != 1 && pat != 3 ? 0.05 * ramp(0.42, 0.0, abs(q.x + B.len * 0.38)) * ramp(0.05, -0.2, q.z) : 0.0; // the belly goes up towards the back legs
  if (B.hump > 0.0) body = smin(body, egg(p - vec3(B.len * 0.72, 0, mid + r * 0.72), vec3(0.22, B.fat * 0.62, r * 0.35 + B.hump)), 0.12);
  if (pat == 10) body = smin(body, egg(q - vec3(-0.02, 0, 0.1), vec3(0.62, 0.30, 0.37)), 0.1);
  float neck = limb(p, chest - vec3(0.10, 0, 0.02), head - vec3(0.05, 0, 0), min(r * 0.8, B.fat * 0.9) * (pat == 5 ? 0.75 : 1.0), B.head * (pat == 5 ? 0.72 : 0.84)); body = smin(body, neck, 0.10);
  // the head, a little down at the nose
  vec3 h = p - head; h.xz = rot(h.xz, pat == 5 || pat == 4 || pat == 0 ? -0.55 : pat == 9 ? -0.40 : -0.16); vec3 ha = vec3(h.x, abs(h.y), h.z);
  float skull = egg(h, vec3(B.head * 1.12, B.head * (cat || pat == 2 || pat == 3 ? 1.02 : 0.82), B.head)); float snout = limb(h, vec3(B.head * 0.45, 0, -B.head * 0.18), vec3(B.head * 0.85 + B.snout, 0, -B.head * 0.30), B.snoutR * 1.25, B.snoutR); skull = smin(skull, snout, 0.06);
  if (cat || pat == 2) skull = smin(skull, length(ha - vec3(B.head * 0.55, B.head * 0.48, -B.head * 0.28)) - B.head * 0.42, 0.06); // cheeks
  body = smin(body, skull, 0.06);
  // legs
  for (int i = 0; i < 2; i++) {
    bool back = i == 1; float step_ = side * (back ? -1.0 : 1.0) * (lens == 3 ? 0.17 * sin(pose * PI * 0.5 + 0.5) : big ? 0.035 : 0.06); vec3 top = vec3(back ? -B.len * 0.86 : B.len * 0.80, B.fat * 0.56, mid - r * 0.15), kn = vec3(top.x + (back ? (big ? -0.0 : 0.05) : 0.01) + step_ * 0.5, B.fat * 0.62, B.high * 0.55), ho = vec3(top.x + (back && !big ? -0.07 : 0.0) + step_ * 0.9, B.fat * 0.62, B.high * 0.26), ft = vec3(ho.x + 0.01 + (back ? 0.02 : 0.0), B.fat * 0.62, B.foot * 0.85);
    body = smin(body, limb(a, top, kn, B.leg * (big ? 1.4 : back ? 2.15 : 1.75), B.leg * 1.15), 0.09); body = smin(body, min(limb(a, kn, ho, B.leg * 1.12, B.leg * 0.92), limb(a, ho, ft, B.leg * 0.92, B.foot)), 0.035);
    if (cat || pat == 2 || pat == 3) body = smin(body, egg(a - ft - vec3(0.05, 0, -0.012), vec3(B.foot * 1.55, B.foot * 1.12, B.foot * 0.8)), 0.03); else U(d, tube(a - ft + vec3(-0.008, 0, B.foot * 0.38), B.foot * 1.12, B.foot * 0.42, 0.01) * 0.9, HOOF);
  }
  // ears, tail
  float er = pat == 10 ? 0.0 : cat ? 0.055 : pat == 2 ? 0.07 : pat == 3 ? 0.07 : 0.085; vec3 ea = vec3(-B.head * 0.2, B.head * (cat || pat == 2 || pat == 3 ? 0.70 : 0.72), B.head * 0.78), e = ha - ea;
  if (er > 0.0) { bool long_ = !(cat || pat == 2 || pat == 3); if (long_) e.yz = rot(e.yz, pat == 9 ? 1.1 : pat == 4 ? 1.15 : 0.35); float ear = long_ ? egg(e - vec3(0, 0.07, 0), vec3(0.022, 0.10, 0.042)) : egg(e - vec3(0, 0, 0.01), vec3(0.03, er, er * 1.1)); body = smin(body, ear, 0.02); U(d, long_ ? egg(e - vec3(0.014, 0.075, 0), vec3(0.016, 0.075, 0.027)) : egg(e - vec3(0.018, 0, 0.012), vec3(0.02, er * 0.66, er * 0.72)), EARIN); }
  else { vec3 f = ha - vec3(-0.03, B.head * 0.78, 0.02); f.xy = rot(f.xy, 0.42); float fl = egg(f - vec3(-0.02, 0.19, -0.08), vec3(0.024, 0.25, 0.33 - 0.25 * max(0.0, f.y - 0.15))) + 0.012 * sin(f.y * 20.0 + f.z * 9.0); body = smin(body, fl, 0.03); }
  vec3 t0 = vec3(-B.len * 0.86 - r * 0.72, 0, mid + r * 0.45), t1, t2; if (cat) { t1 = t0 + vec3(-B.tail * 0.38, 0.05, -B.tail * 0.42); t2 = t1 + vec3(-B.tail * 0.42, 0.10, B.tail * 0.10); } else if (pat == 2) { t1 = t0 + vec3(-0.30, 0.04, -0.12); t2 = t1 + vec3(-0.38, 0.14, 0.02); } else { t1 = t0 + vec3(-0.06, 0, -B.tail * 0.5); t2 = t1 + vec3(0.0, 0.01, -B.tail * 0.5); }
  float tail = min(limb(p, t0 + vec3(0.1, 0, -0.02), t1, B.tailR * (cat ? 1.1 : 0.9), B.tailR * (pat == 2 ? 1.2 : 1.0)), limb(p, t1, t2, B.tailR * (pat == 2 ? 1.2 : 1.0), B.tailR * (pat == 2 ? 0.75 : pat == 1 ? 1.5 : 0.85))); body = smin(body, tail, 0.05);
  if (pat == 8 || pat == 4 || pat == 5 || pat == 9 || pat == 10) U(d, egg(p - t2, vec3(0.045, 0.04, 0.09)) + 0.012 * noise(p.yz * 90.0), MANE);
  // horns, tusks, a trunk, manes
  if (pat == 0) { vec3 s = ha - vec3(-0.02, 0.05, B.head * 0.8); float w = min(limb(s, vec3(0), vec3(-0.10, 0.11, 0.22), 0.017, 0.014), limb(s, vec3(-0.10, 0.11, 0.22), vec3(-0.02, 0.17, 0.46), 0.014, 0.008)); w = min(w, min(limb(s, vec3(-0.02, 0.025, 0.05), vec3(0.11, 0.05, 0.15), 0.012, 0.007), limb(s, vec3(-0.09, 0.12, 0.26), vec3(-0.17, 0.14, 0.40), 0.012, 0.007))); U(d, w * 0.9, HORN); }
  if (pat == 1) { vec3 s = ha - vec3(-0.03, B.head * 0.5, B.head * 0.75); float w = min(limb(s, vec3(0), vec3(0.0, 0.17, 0.05), 0.036, 0.028), limb(s, vec3(0.0, 0.17, 0.05), vec3(0.06, 0.20, 0.26), 0.028, 0.008)); U(d, w * 0.9, HORN); }
  if (pat == 5) { U(d, limb(ha, vec3(-0.03, 0.035, B.head * 0.7), vec3(-0.06, 0.05, B.head * 1.7), 0.014, 0.016), FUR); U(d, length(ha - vec3(-0.06, 0.05, B.head * 1.75)) - 0.024, MANE); }
  if (pat == 9) { float x = B.head * 0.85 + B.snout; U(d, limb(h, vec3(x - 0.03, 0, 0.02), vec3(x + 0.05, 0, 0.30), 0.062, 0.008) * 0.9, HORN); U(d, limb(h, vec3(x - 0.18, 0, 0.06), vec3(x - 0.17, 0, 0.19), 0.05, 0.01) * 0.9, HORN); }
  if (pat == 10) { float tr = 1e3; vec3 k0 = vec3(B.head * 0.75, 0, -0.06); vec3 ks[6]; ks[0] = k0; ks[1] = vec3(0.37, 0, -0.24); ks[2] = vec3(0.41, 0, -0.45); ks[3] = vec3(0.41, 0, -0.64); ks[4] = vec3(0.47, 0, -0.78); ks[5] = vec3(0.58, 0, -0.80); for (int i = 0; i < 5; i++) tr = smin(tr, limb(h, ks[i], ks[i + 1], 0.115 - 0.016 * float(i), 0.099 - 0.016 * float(i)), 0.02); body = smin(body, tr - 0.0022 * sin(h.z * 120.0), 0.08); body = smin(body, egg(ha - vec3(0.05, 0.08, 0.17), vec3(0.15, 0.1, 0.11)), 0.06); U(d, min(limb(ha, vec3(0.20, 0.13, -0.17), vec3(0.42, 0.17, -0.34), 0.036, 0.028), limb(ha, vec3(0.42, 0.17, -0.34), vec3(0.60, 0.15, -0.30), 0.028, 0.008)) * 0.9, WHITE_); }
  if (pat == 8) { vec3 m = p - head + vec3(0.085, 0, 0.055); float w = egg(m, vec3(0.20, 0.285, 0.325)); w = smin(w, egg(p - chest - vec3(0.04, 0, 0.0), vec3(0.20, 0.22, 0.30)), 0.1); float an = atan(m.y, m.z); w += 0.022 * sin(an * 23.0 + m.x * 30.0) + 0.05 * (noise(vec2(an * 9.0, m.x * 12.0)) - 0.5); U(d, w * 0.55, MANE); }
  if (pat == 4) { vec3 m = p - mix(chest, head, 0.55) - vec3(-0.14, 0, 0.13); m.xz = rot(m.xz, B.up + 0.05); U(d, (box(m, vec3(0.25, 0.018, 0.085), 0.015) + 0.02 * (noise(vec2(m.x * 80.0, 1.0)) - 0.3)) * 0.7, MANE); }
  if (pat == 1) { float c = 0.07 + 0.05 * noise(vec2(p.x * 26.0 + p.z * 2.0, side)); float skirt = max(box(p - vec3(-0.02, 0, B.high * 0.92), vec3(B.len * 1.12, B.fat * 0.98, 0.26 + c), 0.16), -p.z + 0.13 + c); body = smin(body, skirt * 0.8, 0.06); }
  // eyes and nose
  float ew = B.head * (cat || pat == 2 || pat == 3 ? 0.43 : 0.72), es = pat == 10 || pat == 9 ? 0.020 : cat ? 0.030 : pat == 3 ? 0.023 : 0.028; vec3 ey = vec3(cat || pat == 2 || pat == 3 ? B.head * 0.90 : B.head * 0.55, ew, B.head * 0.22); if (pat == 10) ey = vec3(0.20, 0.155, 0.06); if (pat == 9) ey = vec3(0.17, 0.145, 0.06); U(d, length(ha - ey) - es, EYE);
  if (pat < 9) U(d, egg(h - vec3(B.head * 0.85 + B.snout + B.snoutR * 0.78, 0, -B.head * 0.30 + B.snoutR * 0.42), vec3(0.026, pat == 2 ? 0.026 : B.snoutR * 0.46, 0.024)), NOSE);
  float hair = pat == 10 || pat == 9 ? 0.006 * (fbm(p.xz * 16.0 + p.y * 9.0) - 0.5) + (pat == 9 ? 0.010 * ramp(0.03, 0.0, abs(abs(p.x - 0.02) - 0.33)) : 0.0) : (pat == 1 ? 0.045 : pat == 3 || pat == 2 ? 0.020 : 0.007) * (noise(vec2(p.x * 42.0 + p.y * 30.0, p.z * 15.0)) - 0.5); U(d, (body + hair) * 0.72, FUR);
  return d;
}
Look look(int m, vec3 p, vec3 n) {
  p.xy = rot(p.xy, spin); Beast B = beast(); vec3 chest, head = headAt(B, chest); vec3 h = p - head; h.xz = rot(h.xz, pat == 5 || pat == 4 || pat == 0 ? -0.55 : pat == 9 ? -0.40 : -0.16); float mid = B.high + B.deep, g = noise(vec2(p.x * 150.0 + p.y * 110.0, p.z * 45.0)), f = fbm(vec2(p.x * 6.0 + p.y * 3.0, p.z * 6.0)), y = abs(p.y), leg_ = ramp(B.high * 1.05, B.high * 0.85, p.z), under = max(ramp(0.1, 0.75, -n.z) * (1.0 - leg_), leg_ * (0.55 * ramp(B.fat * 0.66, B.fat * 0.45, y) + 0.45 * ramp(B.high * 0.5, 0.0, p.z))); bool onHead = h.x > -B.head * 0.9 && length(h.yz) < B.head * 1.7;
  if (m == EYE) { vec3 ey = vec3(B.head * 0.90, B.head * 0.43, B.head * 0.22), v = vec3(h.x, abs(h.y), h.z) - ey; bool cat = pat == 6 || pat == 7 || pat == 8; float pupil = length(v.yz - vec2(0.004, 0.0)); return Look(cat && pupil > 0.0125 && pupil < 0.024 ? (pat == 6 ? vec3(0.34, 0.42, 0.30) : vec3(0.58, 0.33, 0.04)) : vec3(0.010, 0.007, 0.005), 0.05, 0.0, 1.0, vec3(0)); }
  if (m == NOSE) return Look(pat == 7 || pat == 8 ? vec3(0.28, 0.1, 0.08) : vec3(0.012), 0.25, 0.0, 0.8, vec3(0));
  if (m == HORN) return Look(pat == 9 ? vec3(0.13, 0.115, 0.10) : pat == 1 ? mix(vec3(0.24, 0.2, 0.15), vec3(0.03), ramp(0.0, 0.25, h.z - 0.18)) : vec3(0.27, 0.17, 0.09), 0.4, 0.0, 0.5, vec3(0));
  if (m == HOOF) return dull(pat == 10 ? vec3(0.28, 0.25, 0.22) : vec3(0.035, 0.028, 0.022));
  if (m == WHITE_) return Look(vec3(0.82, 0.76, 0.62), 0.3, 0.0, 0.6, vec3(0));
  if (m == EARIN) return dull(pat == 2 ? vec3(0.75, 0.7, 0.62) : vec3(0.32, 0.2, 0.15));
  if (m == MANE) return dull((pat == 8 ? mix(vec3(0.16, 0.055, 0.018), vec3(0.42, 0.19, 0.06), g * 0.6 + f * 0.5) : vec3(0.03, 0.022, 0.018)));
  vec3 c = vec3(0.3);
  if (pat == 0) { c = mix(vec3(0.36, 0.145, 0.045), vec3(0.5, 0.23, 0.08), f); vec2 q = vec2(p.x + 0.05 * sin(p.z * 9.0), p.z) * 13.0, i = floor(q), w = fract(q) - 0.5 - 0.3 * (vec2(hash(i), hash(i + 7.0)) - 0.5); if (length(w) < 0.21 && p.z > mid - B.deep * 0.55 && p.x < B.len * 1.1 && p.x > -B.len * 1.25) c = vec3(0.82, 0.76, 0.66); c = mix(c, vec3(0.75, 0.68, 0.58), under); }
  if (pat == 1) { c = mix(vec3(0.016, 0.011, 0.008), vec3(0.06, 0.036, 0.022), g); if (h.x > B.head + 0.06) c = vec3(0.34, 0.3, 0.26); }
  if (pat == 2) { c = mix(vec3(0.40, 0.10, 0.018), vec3(0.58, 0.19, 0.04), g * 0.5 + f * 0.5); if (p.z < mid - B.deep * 0.55) c = vec3(0.028, 0.016, 0.012); if (p.x < -B.len * 0.86 - B.deep * 0.8) { float t = -p.x; c = fract(t * 6.6) < 0.45 ? vec3(0.66, 0.36, 0.14) : c * 0.75; } if (onHead) { float cheek = length(vec3(h.x - 0.10, abs(h.y) - 0.10, h.z + 0.055) * vec3(0.5, 1, 1)), brow = length(vec2(abs(h.y) - 0.085, h.z - 0.105)); if (h.x > 0.14 && h.z < 0.02 && abs(h.y) < 0.085) c = vec3(0.8, 0.76, 0.7); if (cheek < 0.065 || (brow < 0.032 && h.x > 0.03)) c = vec3(0.8, 0.76, 0.7); float tear = abs(abs(h.y) - 0.088 - 0.25 * max(0.0, -h.z)); if (h.x > 0.06 && h.z < 0.03 && h.z > -0.13 && tear < 0.019) c = vec3(0.30, 0.07, 0.015); } }
  if (pat == 3) { c = mix(vec3(0.010, 0.009, 0.009), vec3(0.035, 0.03, 0.028), g); if (h.x > B.head * 0.95) c = vec3(0.24, 0.14, 0.075); float v = p.z - chest.z + 0.02 - 1.1 * abs(p.y); if (p.x > B.len * 0.95 && abs(v + 0.08) < 0.032 && y < 0.15 && h.x < 0.0) c = vec3(0.72, 0.62, 0.42); }
  if (pat == 4) { float s = p.x < B.len * 0.9 ? p.x * 9.5 + 1.2 * ramp(-0.2, -0.6, p.x) * (p.z - mid) * 5.0 + 0.6 * sin(p.z * 7.0) : dot(p - chest, vec3(cos(B.up), 0, sin(B.up))) * 11.0 + 0.5; if (p.z < B.high) s = p.z * 15.0 + 0.3 * sin(p.x * 9.0); if (onHead) s = h.x * 20.0 + abs(h.y) * 9.0; c = fract(s) < 0.5 ? vec3(0.018) : vec3(0.80, 0.77, 0.72); if (h.x > B.head + B.snout * 0.72) c = vec3(0.03); if (under > 0.7 && y < B.fat * 0.5 && p.z > B.high * 0.9) c = vec3(0.8, 0.77, 0.72); }
  if (pat == 5) { vec2 q = vec2(p.x * 1.0 + 0.3 * sin(p.z * 4.0), p.z) * 8.5, i = floor(q); float a = 9.0, b = 9.0; for (int k = 0; k < 9; k++) { vec2 o = i + vec2(k % 3 - 1, k / 3 - 1), w = o + 0.5 + 0.7 * (vec2(hash(o), hash(o + 11.0)) - 0.5); float l = length(q - w); if (l < a) { b = a; a = l; } else if (l < b) b = l; } c = b - a < 0.16 ? vec3(0.76, 0.60, 0.38) : mix(vec3(0.34, 0.13, 0.035), vec3(0.47, 0.21, 0.06), f); if (p.z < B.high * 0.62 || (onHead && h.x > 0.05)) c = vec3(0.74, 0.60, 0.40); }
  if (pat == 6 || pat == 7 || pat == 8) {
    vec3 pale = vec3(0.80, 0.76, 0.68); bool tail = p.x < -B.len * 0.86 - B.deep * 0.75;
    if (pat == 8) c = mix(vec3(0.50, 0.28, 0.10), vec3(0.64, 0.40, 0.17), f);
    if (pat == 7) { c = mix(vec3(0.62, 0.20, 0.018), vec3(0.76, 0.31, 0.04), f); float s = p.x * 10.5 + 1.1 * noise(vec2(p.x * 4.0, p.z * 9.0)) + 0.8 * abs(p.z - mid), w = 0.30 * ramp(mid - B.deep * 1.25, mid + B.deep * 0.5, p.z) + 0.10; if (tail) { s = p.x * 11.0; w = 0.42; } if (p.z < B.high) { s = p.z * 13.0 + p.x; w = 0.22; } c = mix(c, pale, under); if (!onHead && abs(fract(s) - 0.5) < w * 0.5) c = vec3(0.012); }
    if (pat == 6) { c = mix(vec3(0.44, 0.42, 0.38), vec3(0.60, 0.57, 0.52), f); vec2 q = vec2(p.x + 0.03 * sin(p.z * 21.0), p.z + y * 0.4) * (tail ? 7.5 : 9.5), i = floor(q), w = fract(q) - 0.5 - 0.25 * (vec2(hash(i), hash(i + 5.0)) - 0.5); float l = length(w * vec2(1, 1.1)) + 0.06 * (noise(q * 5.0) - 0.5); bool ring = p.z > B.high * 1.05 && !onHead; if (ring ? l < 0.37 && l > 0.21 : l < 0.2) c = vec3(0.035, 0.03, 0.028); else if (ring && l < 0.21) c *= 0.72; c = mix(c, pale, under * 0.8); }
    if (onHead) { if (h.x > B.head * 0.85 && h.z < 0.0) c = pale; if (length(vec2(abs(h.y) - B.head * 0.44, h.z - B.head * 0.50)) < 0.030 && h.x > 0.0 && pat != 8) c = pale; if (pat == 7 && h.x > -0.05) { float s = h.z * 26.0 - abs(h.y) * 7.0; if (h.z > B.head * 0.45 && abs(h.y) < B.head * 0.6 && fract(s) < 0.36) c = vec3(0.012); if (abs(h.y) > B.head * 0.66 && fract(h.z * 17.0 + abs(h.y) * 9.0) < 0.36) c = vec3(0.012); } if (pat == 6 && h.z > B.head * 0.4) { vec2 q = h.xy * 32.0; if (length(fract(q) - 0.5) < 0.26) c = vec3(0.035); } if (abs(h.y) < 0.004 && h.z < -B.head * 0.3 && h.x > B.head) c = vec3(0.03); }
  }
  if (pat == 9) c = mix(vec3(0.17, 0.155, 0.145), vec3(0.30, 0.275, 0.25), f) * (1.0 - 0.45 * ramp(0.02, 0.0, abs(abs(p.x - 0.02) - 0.33)));
  if (pat == 10) c = mix(vec3(0.165, 0.155, 0.15), vec3(0.29, 0.27, 0.26), f) * (0.88 + 0.12 * noise(vec2(p.x * 8.0, p.z * 46.0)));
  return Look(c * (0.78 + 0.44 * g), 0.75, 0.0, pat > 8 ? 0.15 : 0.1, vec3(0));
}

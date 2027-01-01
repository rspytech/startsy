#version 300 es
// One place, or one thing in it, lit by the sun and the sky, light ray by light ray (render.mjs). Every place brings its own shape() and look(); z is up.
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D plan; uniform vec2 res, at; uniform float px, seed, size, turn, fov, far; uniform int spp, lens, room, pat; uniform vec3 eye, aim, lo, hi, sun, sunlight, skyTop, skyLow, cA, cB, cC;
out vec4 O;
const float PI = 3.14159265; const int FLOOR = 99;
uvec4 st; float spin, pose; int id; // id: what the nearest thing is made of
float rnd() { st = st * 1664525u + 1013904223u; st.x += st.y * st.w; st.y += st.z * st.x; st.z += st.x * st.y; st.w += st.y * st.z; st ^= st >> 16u; st.x += st.y * st.w; st.y += st.z * st.x; return float(st.x >> 8) / 16777216.0; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float box2(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
float tube(vec3 p, float r, float h, float e) { vec2 q = vec2(length(p.xy) - r, abs(p.z) - h) + e; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - e; } // upright
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0); return min(a, b) - h * h * 0.25 / k; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
float ramp(float a, float b, float x) { return smoothstep(a, b, x); }
void U(inout float d, float e, int m) { if (e < d) { d = e; id = m; } }
struct Look { vec3 c; float rough, metal, coat; vec3 glow; }; // coat: a clear shine on top of the colour
Look dull(vec3 c) { return Look(c, 1.0, 0.0, 0.0, vec3(0)); }
//PLACE
vec3 normal(vec3 p, float e) { int keep = id; vec2 k = vec2(1, -1); vec3 n = normalize(k.xyy * shape(p + k.xyy * e) + k.yyx * shape(p + k.yyx * e) + k.yxy * shape(p + k.yxy * e) + k.xxx * shape(p + k.xxx * e)); id = keep; return n; }
bool inside(vec3 o, vec3 d, out float a, out float b) { vec3 q = 1.0 / d, s = (lo - o) * q, t = (hi - o) * q, n = min(s, t), f = max(s, t); a = max(max(n.x, n.y), max(n.z, 0.0)); b = min(f.x, min(f.y, f.z)); return b > a; }
float march(vec3 o, vec3 d, int most) { float t, end; if (!inside(o, d, t, end)) return -1.0; for (int i = 0; i < most; i++) { float s = shape(o + d * t); if (s < 0.0004 * size) return t; t += s; if (t > end) return -1.0; } return most > 150 ? t : -1.0; }
vec3 sky(vec3 d) {
  if (room == 1) { // a photo studio: one big soft light above, a long one on each side, a dark floor
    float top = ramp(0.72, 0.8, d.z), side = ramp(0.06, 0.1, d.z) * ramp(0.34, 0.3, d.z) * ramp(0.35, 0.5, abs(d.y)), back = ramp(0.1, 0.16, d.z) * ramp(0.5, 0.42, d.z) * ramp(-0.75, -0.85, d.x);
    return vec3(0.16, 0.17, 0.19) * (0.5 + 0.5 * d.z) + top * vec3(4.2) + side * vec3(2.6, 2.7, 2.9) + back * vec3(1.8, 1.9, 2.1);
  }
  return mix(skyLow, skyTop, pow(clamp(d.z, 0.0, 1.0), 0.5)) * (d.z < 0.0 ? max(0.25, 1.0 + 2.0 * d.z) : 1.0) + sunlight * 0.1 * pow(max(0.0, dot(d, sun)), 24.0);
}
vec3 about(vec3 n) { float a = 2.0 * PI * rnd(), z = 2.0 * rnd() - 1.0, r = sqrt(1.0 - z * z); return normalize(n + 0.999 * vec3(r * cos(a), r * sin(a), z)); }
vec3 blurred(vec3 d, float r) { float a = 2.0 * PI * rnd(), z = 2.0 * rnd() - 1.0, q = sqrt(1.0 - z * z); return normalize(d + r * r * vec3(q * cos(a), q * sin(a), z) * 0.98); }
vec4 trace(vec3 o, vec3 d) {
  vec3 all = vec3(0), w = vec3(1);
  for (int n = 0; n < 4; n++) {
    float t = march(o, d, n == 0 ? 420 : 170);
    if (t < 0.0) { if (n == 0) return vec4(0); all += w * sky(d); break; }
    vec3 p = o + d * t; int m = id; vec3 N = normal(p, 0.0006 * size); if (dot(N, d) > 0.0) N = normalize(N - 1.02 * dot(N, d) * d);
    if (m == FLOOR) { if (n == 0) { vec3 q = about(N); float hit = march(p + N * 0.004 * size, q, 90); return vec4(0, 0, 0, hit > 0.0 && id != FLOOR ? 0.85 : 0.0); } all += w * sky(reflect(d, N)) * 0.12; break; }
    Look L = look(m, p, N); all += w * L.glow;
    vec3 q = p + N * 0.0016 * size; float F = L.coat * (0.04 + 0.96 * pow(1.0 - max(0.0, -dot(d, N)), 5.0));
    if (L.metal > 0.5) { w *= L.c; d = blurred(reflect(d, N), L.rough); if (dot(d, N) < 0.0) d = reflect(d, N); o = q; continue; }
    if (rnd() < F) { d = blurred(reflect(d, N), L.rough); if (dot(d, N) < 0.0) d = reflect(d, N); o = q; continue; }
    w *= L.c;
    if (room == 0) { vec3 s = blurred(sun, 0.16); float c = dot(s, N); if (c > 0.0 && march(q, s, 110) < 0.0) all += w * sunlight * c; }
    d = about(N); o = q;
    if (n > 1) { float k = max(w.x, max(w.y, w.z)); if (rnd() > k) break; w /= k; }
  }
  return vec4(min(all, vec3(12)), 1);
}
void main() {
  st = uvec4(gl_FragCoord.xy, seed * 7919.0, 77u); rnd(); rnd(); vec4 sum = vec4(0);
  spin = turn; vec2 mid = at; if (lens > 1) { float n = floor(gl_FragCoord.x / (2.0 * at.x)); spin = n * 2.0 * PI * 2.0 * at.x / res.x; mid.x += n * 2.0 * at.x; if (lens == 3) { spin = mod(n, 8.0) * PI / 4.0; pose = floor(n / 8.0); } } // a strip: the same thing from all sides (2), or from eight sides in eight poses (3)
  for (int i = 0; i < spp; i++) {
    vec2 s = gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5; vec3 o, d;
    if (lens != 1) { s = (vec2(s.x, res.y - s.y) - mid) / px; const float E = 0.5, C = 0.8660254, H = 0.70710678; vec3 R = vec3(H, -H, 0), V = vec3(-E * H, -E * H, C), T = vec3(C * H, C * H, E); o = (R * s.x - V * s.y) * H + T * far; d = -T; } // as the towns are drawn: one to the side is half of one down
    else { s = (s - 0.5 * res) / res.y; vec3 f = normalize(aim - eye), r = normalize(cross(f, vec3(0, 0, 1))), u = cross(r, f); o = eye; d = normalize(f + fov * (s.x * r + s.y * u)); }
    vec4 c = trace(o, d); sum += vec4(c.rgb * (c.a > 0.99 ? 1.0 : 0.0), c.a);
  }
  O = sum;
}

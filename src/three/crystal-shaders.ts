import { MAX_PLANES } from './gem';

export const quadVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Added as light, so the photo's black background disappears into the page.
export const portraitFrag = /* glsl */ `
uniform sampler2D uMap; uniform float uNarrow; varying vec2 vUv;
void main() {
  vec3 c = max(texture2D(uMap, vUv).rgb - 0.0012, 0.0);
  float side = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
  float ends = smoothstep(0.0, mix(0.12, 0.4, uNarrow), vUv.y) * smoothstep(1.0, 0.9, vUv.y);
  gl_FragColor = vec4(c, side * ends);
}`;

export const dustVert = /* glsl */ `
attribute float aSeed; uniform float uTime, uScale; varying float vA;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.06 + aSeed * 40.0) * 0.03;
  p.y += cos(uTime * 0.05 + aSeed * 60.0) * 0.03;
  vA = 0.12 + 0.3 * fract(aSeed * 7.1) * (0.6 + 0.4 * sin(uTime * (0.3 + aSeed) + aSeed * 90.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uScale * (1.2 + 1.3 * pow(fract(aSeed * 31.7), 5.0));
}`;
export const dustFrag = /* glsl */ `
varying float vA;
void main() { gl_FragColor = vec4(vec3(1.0, 0.93, 0.89), smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vA); }`;

// The light let out when the crystal breaks: a core, rays, and a rainbow ring racing outwards.
export const burstFrag = /* glsl */ `
uniform float uAge, uGlow; varying vec2 vUv;
vec3 rainbow(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p), a = atan(p.y, p.x), fade = smoothstep(1.0, 0.6, r);
  float hit = exp(-uAge * 2.4);
  float rays = pow(0.5 + 0.5 * sin(a * 9.0 + uAge * 0.6), 6.0) + 0.6 * pow(0.5 + 0.5 * sin(a * 14.0 - uAge * 0.4 + 1.3), 9.0);
  vec3 c = vec3(1.0, 0.86, 0.76) * (exp(-r * 7.0) * hit * 2.2 + rays * exp(-r * 4.0) * hit * 0.9);
  float d = (r - uAge * 0.62) / 0.11;
  c += rainbow(0.02 + 0.8 * clamp(d * 0.5 + 0.5, 0.0, 1.0)) * exp(-d * d * 2.0) * exp(-uAge * 1.7) * 0.8;
  c += mix(vec3(0.42, 0.3, 0.8), vec3(0.9, 0.5, 0.36), 0.5 + 0.5 * sin(a + uAge * 0.5)) * exp(-pow((r - 0.42) / 0.16, 2.0)) * uGlow * 0.022;
  gl_FragColor = vec4(c * fade, 1.0);
}`;

export const gemVert = /* glsl */ `
varying vec3 vP; varying vec3 vNo;
void main() { vP = position; vNo = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Follows light through the crystal: in through one face, bouncing inside, and out through another.
// Red, green and blue bend by different amounts, which is where the rainbow comes from.
export const gemFrag = /* glsl */ `
uniform sampler2D uBack; uniform vec4 uPlanes[${MAX_PLANES}]; uniform int uCount;
uniform mat3 uRot; uniform vec3 uCentre; uniform float uSize, uAspect, uFlash, uTime;
varying vec3 vP; varying vec3 vNo;

vec3 lights(vec3 d) {
  vec3 c = vec3(0.004);
  c += vec3(1.0, 0.8, 0.7) * 1.7 * smoothstep(0.84, 0.97, dot(d, normalize(vec3(-0.55, 0.65, 0.5))));
  c += vec3(1.0, 0.3, 0.34) * 0.9 * smoothstep(0.8, 0.98, dot(d, normalize(vec3(0.8, 0.12, 0.5))));
  c += vec3(0.46, 0.28, 1.0) * 0.6 * smoothstep(0.82, 0.98, dot(d, normalize(vec3(-0.65, -0.6, 0.35))));
  c += vec3(1.0, 0.46, 0.28) * 0.9 * smoothstep(0.82, 0.98, dot(d, normalize(vec3(0.25, -0.85, 0.3))));
  c += vec3(0.85, 0.7, 1.0) * 0.5 * smoothstep(0.86, 0.98, dot(d, normalize(vec3(0.45, 0.85, -0.2))));
  c += vec3(1.0) * 0.7 * smoothstep(0.05, 0.02, abs(d.y - 0.28 * d.x - 0.1)) * smoothstep(0.1, 0.5, d.z);
  return c;
}
float leave(vec3 p, vec3 d, out vec3 n) {
  float best = 1e3; n = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < ${MAX_PLANES}; i++) {
    if (i >= uCount) break;
    float a = dot(uPlanes[i].xyz, d);
    if (a > 1e-4) {
      float t = (uPlanes[i].w - dot(uPlanes[i].xyz, p)) / a;
      if (t < best) { best = t; n = uPlanes[i].xyz; }
    }
  }
  return max(best, 0.0);
}
vec3 outside(vec3 p, vec3 d) {
  vec3 w = uRot * d;
  vec3 c = lights(w);
  if (w.z < -0.05) {
    vec3 o = uCentre + uRot * p * uSize;
    vec2 uv = (o.xy + w.xy * min((o.z + 0.55) / -w.z, 1.6)) / vec2(2.0 * uAspect, 2.0) + 0.5;
    vec2 e = smoothstep(vec2(0.0), vec2(0.06), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv);
    c += texture2D(uBack, uv).rgb * e.x * e.y * smoothstep(0.05, 0.25, -w.z);
  }
  return c;
}
vec3 follow(vec3 p, vec3 n, vec3 view, float ior) {
  vec3 d = refract(view, n, 1.0 / ior), m;
  float keep = 1.0;
  for (int i = 0; i < BOUNCES; i++) {
    p += d * leave(p, d, m);
    vec3 o = refract(d, -m, ior);
    if (dot(o, o) > 0.0) return outside(p, o) * keep;
    d = reflect(d, -m);
    keep *= 0.9;
  }
  return outside(p, d) * keep * 0.6;
}
void main() {
  vec3 n = normalize(vNo);
  vec3 view = vec3(0.0, 0.0, -1.0) * uRot; // same as multiplying by the inverse rotation
  float facing = clamp(-dot(n, view), 0.0, 1.0);
  vec3 c = vec3(follow(vP, n, view, 1.45).r, follow(vP, n, view, 1.475).g, follow(vP, n, view, 1.505).b);
  float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
  c = c * (1.0 - fres) + lights(uRot * reflect(view, n)) * (fres + 0.1);

  // Thin bright edges where two faces meet.
  float near = 1.0;
  for (int i = 0; i < ${MAX_PLANES}; i++) {
    if (i >= uCount) break;
    if (dot(uPlanes[i].xyz, n) < 0.995) near = min(near, uPlanes[i].w - dot(uPlanes[i].xyz, vP));
  }
  vec3 wn = uRot * n;
  c += mix(vec3(1.0, 0.75, 0.65), vec3(0.75, 0.72, 1.0), 0.5 + 0.5 * wn.x) * smoothstep(0.008, 0.0, near) * (0.18 + 0.5 * pow(1.0 - facing, 2.0));
  c += vec3(1.0, 0.72, 0.6) * uFlash * 0.6 * (0.3 + 0.7 * (1.0 - facing));
  gl_FragColor = vec4(c, 1.0);
}`;

export const grainFrag = /* glsl */ `
uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
// Whole-number noise (PCG). The usual sin() version draws faint diagonal lines across the portrait.
float hash(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x >> 8u) / 16777216.0;
}
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  float n = hash(uvec3(gl_FragCoord.xy, uTime * 18.0)) - 0.5;
  // Less grain in the blacks keeps the background clean.
  gl_FragColor = vec4(c.rgb + n * (0.006 + 0.012 * smoothstep(0.02, 0.3, max(c.r, c.b))), 1.0);
}`;

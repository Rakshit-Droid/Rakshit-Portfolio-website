export const planeVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Portrait: edges fade into the dark, and a warm light follows the pointer.
export const portraitFrag = /* glsl */ `
uniform sampler2D uMap; uniform vec2 uLight; uniform float uNarrow;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uMap, vUv).rgb;
  float d = distance(vUv * vec2(0.8, 1.0), uLight * vec2(0.8, 1.0));
  c *= 0.82 + 0.5 * exp(-d * d * 7.0);
  float side = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
  float ends = smoothstep(0.0, mix(0.12, 0.4, uNarrow), vUv.y) * smoothstep(1.0, 0.9, vUv.y);
  gl_FragColor = vec4(c, side * ends);
}`;

export const backdropFrag = /* glsl */ `
uniform vec3 uVoid; uniform vec2 uGlow; uniform float uAspect; varying vec2 vUv;
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
  float d = length(p - uGlow);
  vec3 c = uVoid + vec3(0.034, 0.011, 0.011) * exp(-d * d * 2.2) + vec3(0.005, 0.003, 0.011) * exp(-dot(p - vec2(-uAspect, 1.0), p - vec2(-uAspect, 1.0)) * 0.5);
  gl_FragColor = vec4(c, 1.0);
}`;

export const dustVert = /* glsl */ `
attribute float aSeed; uniform float uTime, uScale; uniform vec2 uPointer; varying float vA; varying float vSeed;
void main() {
  vec3 p = position;
  float depth = 0.3 + 0.7 * fract(aSeed * 7.13);
  p.x += sin(uTime * 0.08 + aSeed * 40.0) * 0.03 - uPointer.x * 0.04 * depth;
  p.y += cos(uTime * 0.06 + aSeed * 60.0) * 0.03 - uPointer.y * 0.04 * depth;
  vSeed = aSeed;
  vA = depth * (0.55 + 0.45 * sin(uTime * (0.4 + aSeed) + aSeed * 90.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uScale * (1.4 + 3.0 * pow(fract(aSeed * 31.7), 6.0));
}`;
export const dustFrag = /* glsl */ `
varying float vA; varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5);
  vec3 c = mix(vec3(1.0, 0.72, 0.6), vec3(0.72, 0.66, 1.0), step(0.78, fract(vSeed * 13.3)));
  gl_FragColor = vec4(c, smoothstep(0.5, 0.1, d) * vA * 0.5);
}`;

export const bubbleVert = /* glsl */ `
uniform float uTime, uWobble; uniform vec2 uVel; varying vec3 vN; varying vec3 vLocal;
vec3 bend(vec3 p) {
  float w = sin(p.x * 3.1 + uTime * 1.1) + sin(p.y * 3.7 - uTime * 0.9) + sin((p.z + p.x) * 2.9 + uTime * 1.3);
  float poke = sin(p.y * 5.0 + uTime * 13.0) + sin(p.x * 6.0 - uTime * 11.0);
  p *= 1.0 + 0.011 * w + 0.045 * uWobble * poke;
  float speed = length(uVel);
  if (speed > 0.0001) {
    vec2 dir = uVel / speed; float s = min(speed, 1.0) * 0.22;
    float along = dot(p.xy, dir); vec2 across = p.xy - along * dir;
    p.xy = along * (1.0 + s) * dir + across * (1.0 - s * 0.6);
  }
  return p;
}
void main() {
  vec3 n = normalize(position);
  vec3 t = normalize(abs(n.y) < 0.95 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  vec3 p = bend(n);
  vN = normalMatrix * normalize(cross(bend(normalize(n + t * 0.02)) - p, bend(normalize(n + b * 0.02)) - p));
  if (dot(vN, normalMatrix * n) < 0.0) vN = -vN;
  vLocal = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

// Reads the picture behind the bubble, bends it, then adds rainbow edges and reflections.
export const bubbleFrag = /* glsl */ `
uniform sampler2D uBack; uniform vec2 uRes; uniform float uTime, uRadius, uAspect; varying vec3 vN; varying vec3 vLocal;
vec3 film(float x) { return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.3, 0.58))); }
float arc(vec2 p, float r0, float width, float angle, float span) {
  float a = abs(mod(atan(p.y, p.x) - angle + 3.14159, 6.28318) - 3.14159);
  return exp(-pow((length(p) - r0) / width, 2.0)) * smoothstep(span, span * 0.35, a);
}
void main() {
  vec3 N = normalize(vN);
  float f = 1.0 - clamp(N.z, 0.0, 1.0);
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 toUv = uRadius / vec2(2.0 * uAspect, 2.0);
  float k = 0.2 + 1.5 * pow(f, 2.2);
  float split = 0.035 + 0.12 * f;
  vec3 c = vec3(
    texture2D(uBack, uv - N.xy * k * (1.0 - split) * toUv).r,
    texture2D(uBack, uv - N.xy * k * toUv).g,
    texture2D(uBack, uv - N.xy * k * (1.0 + split) * toUv).b);

  float swirl = sin(vLocal.x * 3.0 + vLocal.y * 2.0 + uTime * 0.5) * 0.12 + sin(vLocal.y * 5.0 - uTime * 0.35) * 0.08;
  vec3 tint = mix(film(f * 1.9 + swirl + vLocal.y * 0.25), vec3(1.0, 0.6, 0.52), 0.6);
  float edge = pow(f, 2.4);
  c *= 1.0 - 0.45 * smoothstep(0.45, 0.8, f) * smoothstep(1.0, 0.8, f);
  c += tint * edge * 0.62 + tint * 0.012;
  // Peach light pooling low in the glass, like the liquid in the bottle.
  c += vec3(1.0, 0.36, 0.28) * 0.17 * smoothstep(0.35, -0.9, N.y + N.x * 0.25) * (0.35 + f);
  c += vec3(0.35, 0.22, 0.75) * pow(f, 1.3) * 0.12 * smoothstep(-0.2, 0.9, -N.y);

  vec2 p = N.xy; float shift = sin(uTime * 0.4) * 0.06;
  vec3 warm = vec3(1.0, 0.8, 0.7); vec3 pink = vec3(1.0, 0.5, 0.62); vec3 cool = vec3(0.75, 0.82, 1.0);
  c += warm * 2.4 * arc(p, 0.90, 0.022, 2.1 + shift, 0.5);
  c += pink * 1.3 * arc(p, 0.80, 0.03, 2.3 + shift, 0.3);
  c += cool * 1.7 * arc(p, 0.91, 0.018, 0.65 - shift, 0.36);
  c += pink * 1.5 * arc(p, 0.88, 0.022, -1.15 + shift, 0.32);
  c += warm * 0.8 * arc(p, 0.77, 0.02, -1.0 - shift, 0.2);
  c += cool * 0.9 * arc(p, 0.955, 0.02, 3.4, 0.7);
  gl_FragColor = vec4(c, 1.0);
}`;

export const flareFrag = /* glsl */ `
uniform float uPower; uniform vec3 uTint; varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float d = length(p);
  vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * p;
  float rays = exp(-abs(p.y) * 70.0) * exp(-abs(p.x) * 4.2) + 0.7 * exp(-abs(p.x) * 80.0) * exp(-abs(p.y) * 6.5)
    + 0.35 * exp(-abs(q.y) * 90.0) * exp(-abs(q.x) * 6.0);
  float a = (rays + exp(-d * d * 320.0) * 1.6 + exp(-d * 8.0) * 0.16) * smoothstep(1.0, 0.4, d) * uPower;
  gl_FragColor = vec4(uTint * a, 1.0);
}`;

export const dropVert = /* glsl */ `
attribute float aSize; uniform float uScale, uLife;
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale * (0.4 + 0.6 * uLife); }`;
export const dropFrag = /* glsl */ `
uniform float uLife;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.85, d) * (0.15 + pow(d, 4.0)) + exp(-pow(length(gl_PointCoord - vec2(0.36)) * 9.0, 2.0)) * 1.4;
  gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.64), vec3(0.74, 0.7, 1.0), gl_PointCoord.y) * a * uLife, 1.0);
}`;

export const grainFrag = /* glsl */ `
uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  float n = fract(sin(dot(gl_FragCoord.xy + floor(uTime * 18.0) * 3.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(c.rgb + n * 0.045, 1.0);
}`;

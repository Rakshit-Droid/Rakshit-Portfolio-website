import { Vector3, Vector4 } from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export const MAX_PLANES = 24;

/** A flat side: points inside satisfy n·p <= d. A gem is everything inside all of its sides. */
export interface Plane { n: Vector3; d: number }
export interface Solid { planes: Plane[]; centre: Vector3; geometry: ConvexGeometry; uniforms: Vector4[]; count: number }

const plane = (x: number, y: number, z: number, d: number): Plane => ({ n: new Vector3(x, y, z).normalize(), d });

/** A ring of n sides through radius r at height y. A positive slope leans them in towards the top. */
const ring = (n: number, slope: number, r: number, y = 0, turn = 0): Plane[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return plane(Math.cos(a), slope, Math.sin(a), (r + slope * y) / Math.hypot(1, slope));
  });
const top = (y: number) => plane(0, 1, 0, y);
const bottom = (y: number) => plane(0, -1, 0, y);

/** A tall, slightly uneven crystal: the one on Home. */
function home(): Plane[] {
  const out: Plane[] = [];
  [0.02, -0.03, 0.05, -0.01, 0.03, -0.04].forEach((w, i) => {
    const a = (i / 6) * Math.PI * 2;
    out.push(plane(Math.cos(a), 0.08, Math.sin(a), 0.43 + w));
    out.push(plane(Math.cos(a + 0.12), 0.62 + w, Math.sin(a + 0.12), 0.61 - w * 0.6));
    out.push(plane(Math.cos(a + 0.5), -0.48 + w, Math.sin(a + 0.5), 0.54 + w * 0.5));
  });
  return [...out, plane(0.3, 1, 0.14, 0.88)];
}

/** A thick rectangle with its corners and front edges cut away. */
function tablet(): Plane[] {
  const out: Plane[] = [];
  for (const x of [-1, 1]) {
    out.push(plane(x, 0, 0, 0.62), plane(0, x, 0, 0.86), plane(0, 0, x, 0.34));
    for (const y of [-1, 1]) out.push(plane(x, y, 0, 0.85), plane(x, 0, y * 1.1, 0.53), plane(0, x, y * 1.4, 0.68));
  }
  return out;
}

/** Twelve five-sided faces. */
function orb(): Plane[] {
  const g = (1 + Math.sqrt(5)) / 2, out: Plane[] = [];
  for (const s of [-1, 1]) for (const u of [-1, 1]) out.push(plane(0, s, u * g, 0.7), plane(s, u * g, 0, 0.7), plane(u * g, 0, s, 0.7));
  return out;
}

/** Flat front and back with bevelled edges; straight sides that turn in to a point below. */
function shield(): Plane[] {
  const out: Plane[] = [top(0.72)];
  for (const s of [-1, 1]) {
    out.push(plane(0, 0, s, 0.2));                 // front and back
    out.push(plane(s, 0.05, 0, 0.62));             // sides
    out.push(plane(s, -0.95, 0, 0.5));             // lower edges, meeting in a point
    out.push(plane(0, 0.7, s, 0.6));               // top bevels
    for (const x of [-1, 1]) out.push(plane(x, 0, s * 1.3, 0.62), plane(x, -0.9, s * 1.2, 0.58)); // side and lower bevels
  }
  return out;
}

/** Every crystal on the site: its shape, how much of its space it fills, and the colour of the light inside. */
export const cuts = {
  home: { planes: home, size: 1, hue: null },
  tablet: { planes: tablet, size: 0.88, hue: 0.54 },
  spire: { planes: () => [...ring(4, 0.1, 0.3), ...ring(4, 0.45, 0.24, 0.8), ...ring(4, 0, 0.385, 0, 0.5), ...ring(4, -1.3, 0.3, -0.85, 0.2)], size: 1, hue: 0.88 },
  diamond: { planes: () => [top(0.42), ...ring(8, 1.15, 0.86, 0.12), ...ring(8, -1.12, 0.84, 0.06, 0.5)], size: 1, hue: 0.22 },
  orb: { planes: orb, size: 0.74, hue: 0.4 },
  kite: { planes: () => [...ring(3, 0.8, 0.42, 0.1), ...ring(3, -0.45, 0.42, -0.1, 0.5), top(0.75), bottom(1.1)], size: 0.9, hue: 0.7 },
  pyramid: { planes: () => [...ring(5, 0.6, 0.5, 0), ...ring(5, -2.2, 0.75, -0.55, 0.5)], size: 0.8, hue: 0.06 },
  // Six straight sides with bevelled ends, like a column of measured readings.
  prism: { planes: () => [...ring(6, 0, 0.5), ...ring(6, 0.9, 0.5, 0.62, 0.5), ...ring(6, -0.9, 0.5, -0.62, 0.5), top(0.9), bottom(0.9)], size: 0.85, hue: 0.14 },
  // A shield: flat front and back, wide at the top, coming to a point, for an agent that guards what it may do.
  shield: { planes: shield, size: 0.9, hue: 0.32 },
} satisfies Record<string, { planes: () => Plane[]; size: number; hue: number | null }>;
export type Cut = keyof typeof cuts;

function corners(planes: Plane[]): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++)
      for (let k = j + 1; k < planes.length; k++) {
        const [a, b, c] = [planes[i], planes[j], planes[k]];
        const bc = b.n.clone().cross(c.n), det = a.n.dot(bc);
        if (Math.abs(det) < 1e-6) continue;
        const p = bc.multiplyScalar(a.d)
          .add(c.n.clone().cross(a.n).multiplyScalar(b.d))
          .add(a.n.clone().cross(b.n).multiplyScalar(c.d))
          .divideScalar(det);
        if (planes.every((q) => q.n.dot(p) <= q.d + 1e-5) && !out.some((o) => o.distanceTo(p) < 1e-4)) out.push(p);
      }
  return out;
}

/** Each flat side with its corners in order around the edge, for drawing without 3D. */
export function sides(planes: Plane[]): { n: Vector3; points: Vector3[] }[] {
  const pts = corners(planes);
  return planes.flatMap(({ n, d }) => {
    const on = pts.filter((p) => Math.abs(n.dot(p) - d) < 1e-4);
    if (on.length < 3) return [];
    const mid = on.reduce((s, p) => s.add(p), new Vector3()).divideScalar(on.length);
    const u = on[0].clone().sub(mid).normalize(), v = n.clone().cross(u);
    const angle = (p: Vector3) => { const r = p.clone().sub(mid); return Math.atan2(r.dot(v), r.dot(u)); };
    return [{ n, points: on.sort((a, b) => angle(a) - angle(b)) }];
  });
}

/** Builds the drawable shape, moved so its middle is at the origin. Returns null for slivers. */
export function solid(planes: Plane[], recentre: boolean): Solid | null {
  const pts = corners(planes);
  if (pts.length < 4) return null;
  const used = planes.filter((q) => pts.filter((p) => Math.abs(q.n.dot(p) - q.d) < 1e-4).length >= 3);
  const centre = recentre ? pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length) : new Vector3();
  const moved = used.map((q) => ({ n: q.n, d: q.d - q.n.dot(centre) }));
  const uniforms = Array.from({ length: MAX_PLANES }, (_, i) => {
    const q = moved[i];
    return q ? new Vector4(q.n.x, q.n.y, q.n.z, q.d) : new Vector4(0, 0, 0, 1);
  });
  return { planes: moved, centre, geometry: new ConvexGeometry(pts.map((p) => p.sub(centre))), uniforms, count: Math.min(moved.length, MAX_PLANES) };
}

/** Cuts the crystal with a few planes into pieces that fit back together exactly. */
export function shatter(planes: Plane[]): Solid[] {
  const cuts = [plane(0.9, 0.25, 0.3, 0.03), plane(-0.2, 0.95, 0.35, 0.16), plane(0.25, 0.8, -0.6, -0.2), plane(0.3, -0.2, 1, -0.02)];
  let parts = [planes];
  for (const c of cuts) {
    parts = parts.flatMap((p) => [[...p, c], [...p, { n: c.n.clone().negate(), d: -c.d }]]).filter((p) => corners(p).length >= 4);
  }
  return parts.map((p) => solid(p, true)).filter((s): s is Solid => s !== null);
}

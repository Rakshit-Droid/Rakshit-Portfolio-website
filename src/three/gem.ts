import { Vector3, Vector4 } from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export const MAX_PLANES = 24;

/** A flat side: points inside satisfy n·p <= d. A gem is everything inside all of its sides. */
export interface Plane { n: Vector3; d: number }
export interface Solid { planes: Plane[]; centre: Vector3; geometry: ConvexGeometry; uniforms: Vector4[]; count: number }

const plane = (x: number, y: number, z: number, d: number): Plane => ({ n: new Vector3(x, y, z).normalize(), d });

/** A tall, slightly uneven crystal. The same seed always gives the same cut; 0 is the one on Home. */
export function crystalPlanes(seed = 0): Plane[] {
  const wobble = [0.02, -0.03, 0.05, -0.01, 0.03, -0.04].map((w, i) => (seed ? 0.07 * Math.sin(seed * 12.9 + i * 78.2) : w));
  const out: Plane[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, w = wobble[i];
    out.push(plane(Math.cos(a), 0.08, Math.sin(a), 0.43 + w));
    out.push(plane(Math.cos(a + 0.12), 0.62 + w, Math.sin(a + 0.12), 0.61 - w * 0.6));
    out.push(plane(Math.cos(a + 0.5), -0.48 + w, Math.sin(a + 0.5), 0.54 + w * 0.5));
  }
  out.push(plane(0.3, 1, 0.14, 0.88));
  return out;
}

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

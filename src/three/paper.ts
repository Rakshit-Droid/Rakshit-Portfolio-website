import { OrthographicCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import { crystalPlanes, shatter, solid } from './gem';
import { glass } from './glass';
import { glow } from './revolve';

const SECONDS = 3;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
type P = [number, number];

function hull(pts: P[]): P[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P[]) => {
    const h: P[] = [];
    for (const p of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...half(s), ...half(s.reverse())];
}
/** How far the edge of a shape around 0,0 is in one direction. */
function reach(shape: P[], x: number, y: number) {
  let best = 0;
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length], ex = b[0] - a[0], ey = b[1] - a[1], det = x * ey - y * ex;
    if (Math.abs(det) < 1e-9) return;
    const t = (a[0] * ey - a[1] * ex) / det, k = (a[0] * y - a[1] * x) / det;
    if (t > best && k > -1e-6 && k < 1 + 1e-6) best = t;
  });
  return best;
}

/** Breaks the crystal into the sections of the résumé. Everything follows one number from 0 (crystal) to 1 (paper). */
export async function paper(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('canvas'), spot = $('[data-spot]'), sheet = $('.sheet'), stage = $('.stage'), after = $('.after');
  const panels = [...root.querySelectorAll<HTMLElement>('.panel')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  const scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const back = glow(0), planes = crystalPlanes(0);
  const whole = glass(solid(planes, false)!, back);
  const shards = shatter(planes)
    .map((s) => { s.geometry.computeBoundingSphere(); return { ...glass(s, back), home: s.centre, size: s.geometry.boundingSphere!.radius }; })
    .sort((a, b) => b.size - a.size);
  scene.add(whole.mesh, ...shards.map((s) => s.mesh));

  const lean = new Quaternion().setFromAxisAngle(new Vector3(0.45, 0, 1).normalize(), -0.2);
  const up = new Vector3(0, 1, 0), turn = new Quaternion(), spin = new Quaternion(), axis = new Vector3(), from = new Vector3(), via = new Vector3(), to = new Vector3(), v = new Vector3();
  let W = 1, H = 1, p = 0, dir = 0, angle = 0.5, last = 0, raf = 0;
  const world = (x: number, y: number, out: Vector3) => out.set((x - W / 2) / (H / 2), (H / 2 - y) / (H / 2), 0);

  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(W, H, false);
    camera.right = W / H; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    [whole, ...shards].forEach((g) => { g.u.uAspect.value = W / H; });
    draw();
  }
  function unfold(panel: HTMLElement, r: DOMRect, g: (typeof shards)[number], u: number) {
    if (u <= 0) { panel.style.opacity = '0'; return; }
    panel.style.opacity = String(clamp(u * 4));
    panel.style.setProperty('--shine', String(1 - ease(u)));
    if (u >= 1) { panel.style.clipPath = ''; return; }
    g.mesh.updateMatrixWorld();
    const at = g.mesh.geometry.getAttribute('position'), cx = r.left + r.width / 2, cy = r.top + r.height / 2, pts: P[] = [];
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(g.mesh.matrixWorld);
      pts.push([W / 2 + v.x * H / 2 - cx, H / 2 - v.y * H / 2 - cy]);
    }
    const w = r.width / 2, h = r.height / 2, box: P[] = [[-w, -h], [w, -h], [w, h], [-w, h]];
    const shape = hull(pts), angles = [...box.map(([x, y]) => Math.atan2(y, x)), ...Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2 - Math.PI)].sort((a, b) => a - b);
    const k = ease(u);
    panel.style.clipPath = `polygon(${angles.map((a) => {
      const x = Math.cos(a), y = Math.sin(a), d = reach(shape, x, y) * (1 - k) + reach(box, x, y) * k;
      return `${(w + x * d).toFixed(1)}px ${(h + y * d).toFixed(1)}px`;
    })})`;
  }
  function draw() {
    const s = spot.getBoundingClientRect(), size = s.height / H / 1.12;
    turn.copy(lean).multiply(spin.setFromAxisAngle(up, angle));
    const cx = s.left + s.width / 2, cy = s.top + s.height / 2;
    whole.mesh.visible = p <= 0;
    world(cx, cy, whole.mesh.position);
    whole.mesh.quaternion.copy(turn);
    whole.sync(size);
    const boxes = panels.map((el) => el.getBoundingClientRect());
    shards.forEach((g, i) => {
      g.mesh.visible = p > 0;
      if (p <= 0) return;
      const n = i % panels.length, r = boxes[n], lead = i < panels.length, late = n * 0.016;
      const e = ease(clamp((p - 0.07 - late) / 0.49)), u = clamp((p - 0.56 - late) / 0.28), pop = 1 - Math.exp(-p * 16);
      v.copy(g.home).applyQuaternion(turn).multiplyScalar(size);
      world(cx, cy, from);
      via.copy(from).addScaledVector(v, 3.4);
      from.add(v).addScaledVector(v, pop * 0.8 * (1 - e));
      world(r.left + r.width / 2, r.top + r.height / 2, to);
      g.mesh.position.copy(from).multiplyScalar((1 - e) ** 2).addScaledVector(via, 2 * e * (1 - e)).addScaledVector(to, e * e);
      axis.set(Math.sin(i * 2.1), Math.cos(i * 1.3), Math.sin(i * 0.7 + 1)).normalize();
      g.mesh.quaternion.setFromAxisAngle(axis, e * (2.5 + (i % 3))).multiply(turn);
      g.sync(size * (lead ? 1 + e * 0.5 : 1 - clamp((e - 0.5) * 2)) || 1e-4);
      g.u.uFlash.value = 0.9 * Math.exp(-p * 9) * clamp(p * 30);
      g.u.uOpacity.value = lead ? 1 - clamp(u * 1.8) : 1;
      if (g.u.uOpacity.value <= 0) g.mesh.visible = false;
      if (lead) unfold(panels[n], r, g, u);
    });
    if (p <= 0) panels.forEach((el) => { el.style.opacity = '0'; });
    renderer.render(scene, camera);
  }
  function settle() {
    dir = 0;
    const open = p >= 1;
    root.classList.toggle('closed', !open);
    root.classList.remove('moving');
    sheet.inert = after.inert = !open;
    stage.inert = open;
    if (open) panels.forEach((el) => { el.style.cssText = ''; });
    canvas.style.visibility = open ? 'hidden' : '';
    if (!open) draw();
  }
  function frame(t: number) {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    if (!dir) angle += (dt * Math.PI * 2) / 14;
    else {
      p = clamp(p + (dir * dt) / SECONDS);
      if (p === 0 || p === 1) { const opened = p === 1; settle(); (opened ? sheet : $('[data-open]')).focus({ preventScroll: true }); }
    }
    if (p < 1) { draw(); run(); }
  }
  function run() { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); }
  function go(way: 1 | -1, now = calm.matches) {
    if (way < 0) scrollTo({ top: 0, behavior: 'instant' });
    last = performance.now();
    canvas.style.visibility = '';
    if (now) { p = way > 0 ? 1 : 0; settle(); (way > 0 ? sheet : $('[data-open]')).focus({ preventScroll: true }); if (way < 0) run(); return; }
    dir = way;
    if (way > 0) root.classList.remove('closed');
    root.classList.add('moving');
    stage.inert = sheet.inert = after.inert = true;
    run();
  }

  $('[data-open]').addEventListener('click', () => go(1));
  spot.addEventListener('click', () => go(1));
  $('[data-now]').addEventListener('click', () => go(1, true));
  $('[data-skip]').addEventListener('click', () => { if (dir) go(dir as 1 | -1, true); });
  $('[data-close]').addEventListener('click', () => go(-1));
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (p < 1) run(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); go(1, true); });
  shards.forEach((g) => { g.mesh.visible = true; });
  await renderer.compileAsync(scene, camera);
  root.classList.add('ready');
  p = calm.matches ? 1 : 0;
  settle();
  resize();
  if (p < 1) { last = performance.now(); run(); }
  if (import.meta.env.DEV) Object.assign(window, { paperAt: (x: number) => { cancelAnimationFrame(raf); p = x; root.classList.toggle('closed', x <= 0); root.classList.toggle('moving', x > 0 && x < 1); draw(); if (x >= 1) settle(); } });
}
import { Color, DataTexture, LinearFilter, OrthographicCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import { cuts, shatter, solid, type Cut } from './gem';
import { glass } from './glass';

const TURN_TIME = 14; // seconds for one full turn
const SWAY = 0.2; // how far broken pieces drift out and back, as a share of the gap

/** Soft lights standing in for the portrait on Home. They are only ever seen through the glass. */
export function glow(hue: number | null) {
  const N = 64, data = new Uint8Array(N * N * 4);
  const spots = [[0.3, 0.72, 0.26, 200, 120, 84], [0.72, 0.6, 0.2, 150, 40, 52], [0.28, 0.28, 0.22, 74, 44, 170], [0.68, 0.24, 0.2, 180, 84, 44]];
  // Each crystal gets its own colours. Without a hue it keeps the ones from Home.
  if (hue !== null) spots.forEach((s, i) => {
    const c = new Color().setHSL((hue + i * 0.13) % 1, 0.62, [0.5, 0.42, 0.46, 0.44][i]);
    s.splice(3, 3, c.r * 255, c.g * 255, c.b * 255);
  });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    for (const [sx, sy, r, ...rgb] of spots) {
      const k = Math.exp(-((x / N - sx) ** 2 + (y / N - sy) ** 2) / (r * r * 0.5));
      rgb.forEach((v, c) => { data[i + c] = Math.min(255, data[i + c] + v * k * 0.7); });
    }
    data[i + 3] = 255;
  }
  const texture = new DataTexture(data, N, N);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
/** A glass crystal, whole or broken, turning on its own axis. */
export async function revolve(box: HTMLElement) {
  const cut = cuts[box.dataset.cut as Cut];
  const card = box.closest<HTMLElement>('.card');
  const canvas = box.querySelector('canvas')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);

  const apart = Number(box.dataset.apart), planes = cut.planes(), back = glow(cut.hue);
  // Either the whole crystal, or its pieces held apart.
  const pieces = (apart ? shatter(planes) : [solid(planes, false)!]).map((s) => ({ ...glass(s, back), home: s.centre, points: s.geometry.getAttribute('position') }));
  const scene = new Scene().add(...pieces.map((s) => s.mesh));
  const camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  // How much room it needs through a whole turn.
  let wide = 0, high = -Infinity, low = Infinity;
  const v = new Vector3();
  for (const { home, points } of pieces) for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i).addScaledVector(home, 1 + apart * (1 + SWAY));
    wide = Math.max(wide, Math.hypot(v.x, v.z));
    high = Math.max(high, v.y);
    low = Math.min(low, v.y);
  }
  const tall = (high - low) / 2 + 0.1;
  wide += 0.24;
  camera.position.y = (high + low) / 2;

  const lean = new Quaternion().setFromAxisAngle(new Vector3(0.45, 0, 1).normalize(), -0.2);
  const up = new Vector3(0, 1, 0), q = new Quaternion();
  let angle = 0.5, speed = 1, flash = 0, time = 0, last = 0, raf = 0, onScreen = true, lost = false;

  function draw() {
    const gap = apart * (1 + SWAY * Math.sin(time * 0.8));
    for (const { mesh, u, sync, home } of pieces) {
      mesh.quaternion.copy(lean).multiply(q.setFromAxisAngle(up, angle));
      // Each piece is lit as if it were still in place, so the colours run on across the gaps.
      mesh.position.copy(home).applyQuaternion(mesh.quaternion);
      u.uFlash.value = flash;
      sync(1);
      mesh.position.multiplyScalar(1 + gap);
    }
    renderer.render(scene, camera);
  }
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(w, h, false);
    camera.top = Math.max(tall, (wide * h) / w) / (apart ? 1 : cut.size);
    camera.bottom = -camera.top;
    camera.right = camera.top * w / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    if (!lost) draw();
  }
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 0.1), lit = card?.matches(':hover, :focus-within') ? 1 : 0;
    // Pointing at a project makes its crystal spin faster and light up.
    speed += ((lit ? 3.2 : 1) - speed) * (1 - Math.exp(-dt * 4));
    flash += (lit * 0.14 - flash) * (1 - Math.exp(-dt * 5));
    angle = (angle + (dt * speed * Math.PI * 2) / TURN_TIME) % (Math.PI * 2);
    time += dt;
    last = t;
    draw();
  }
  function run() {
    cancelAnimationFrame(raf);
    if (lost || calm.matches || document.hidden || !onScreen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  await renderer.compileAsync(scene, camera);
  resize();
  box.classList.add('live');
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(box);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; box.classList.remove('live'); run(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; resize(); box.classList.add('live'); run(); });
  run();
}

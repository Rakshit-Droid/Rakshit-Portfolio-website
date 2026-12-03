import { DataTexture, LinearFilter, Matrix3, Matrix4, Mesh, OrthographicCamera, Quaternion, Scene, ShaderMaterial, Vector3, WebGLRenderer } from 'three';
import { gemFrag, gemVert } from './crystal-shaders';
import { crystalPlanes, solid } from './gem';

const TURN_TIME = 14; // seconds for one full turn
const HALF_HEIGHT = 1.2;

/** Soft lights standing in for the portrait on Home. They are only ever seen through the glass. */
function glow() {
  const N = 64, data = new Uint8Array(N * N * 4);
  const spots = [[0.3, 0.72, 0.26, 200, 120, 84], [0.72, 0.6, 0.2, 150, 40, 52], [0.28, 0.28, 0.22, 74, 44, 170], [0.68, 0.24, 0.2, 180, 84, 44]];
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
/** The glass crystal from Home, turning on its own axis and nothing else. */
export function revolve(box: HTMLElement) {
  const canvas = box.querySelector('canvas')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);

  const shape = solid(crystalPlanes(), false)!;
  const back = glow();
  const rot = new Matrix3();
  const mesh = new Mesh(shape.geometry, new ShaderMaterial({
    vertexShader: gemVert,
    fragmentShader: gemFrag.replace('gl_FragColor = vec4(c, 1.0);', 'gl_FragColor = vec4(c, 1.0);\n  #include <colorspace_fragment>'),
    defines: { BOUNCES: 5 },
    uniforms: {
      uBack: { value: back }, uPlanes: { value: shape.uniforms }, uCount: { value: shape.count }, uRot: { value: rot },
      uCentre: { value: new Vector3() }, uSize: { value: 1 }, uAspect: { value: 1 }, uFlash: { value: 0 }, uTime: { value: 0 },
    },
  }));
  const scene = new Scene().add(mesh);
  const camera = new OrthographicCamera(-1, 1, HALF_HEIGHT, -HALF_HEIGHT, -10, 10);
  camera.position.y = -0.08; // the point is longer than the top

  const lean = new Quaternion().setFromAxisAngle(new Vector3(0.45, 0, 1).normalize(), -0.2);
  const up = new Vector3(0, 1, 0), q = new Quaternion(), m4 = new Matrix4();
  let angle = 0.5, last = 0, raf = 0, onScreen = true, lost = false;

  function draw() {
    mesh.quaternion.copy(lean).multiply(q.setFromAxisAngle(up, angle));
    rot.setFromMatrix4(m4.makeRotationFromQuaternion(mesh.quaternion));
    renderer.render(scene, camera);
  }
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.right = HALF_HEIGHT * w / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    if (!lost) draw();
  }
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    angle = (angle + (Math.min((t - last) / 1000, 0.1) * Math.PI * 2) / TURN_TIME) % (Math.PI * 2);
    last = t;
    draw();
  }
  function run() {
    cancelAnimationFrame(raf);
    if (lost || calm.matches || document.hidden || !onScreen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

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

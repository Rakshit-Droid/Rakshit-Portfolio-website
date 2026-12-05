import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, HalfFloatType, LinearFilter, Matrix3, Matrix4, Mesh,
  OrthographicCamera, PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, SRGBColorSpace, Texture,
  Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { cuts, shatter, solid, type Solid } from './gem';
import * as sh from './crystal-shaders';

const VOID = new Color('#020202');
const OPEN_FOR = 7; // seconds a message stays before the crystal closes over it
const FREE_FOR = 2.6; // seconds it flies after a throw before it drifts again
const DRIFT = 0.24; // top speed while wandering; the hero is 2 units tall
const IDLE_SPIN = new Vector3(0.05, 0.32, 0.03);

export async function startHero() {
  const root = document.documentElement;
  const canvas = document.querySelector('canvas')!;
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const img = document.querySelector<HTMLImageElement>('.portrait')!;
  const button = document.querySelector<HTMLButtonElement>('#poke')!;
  const reveal = document.querySelector<HTMLElement>('#reveal')!;
  const messages = [...reveal.querySelectorAll<HTMLElement>('[data-message]')];
  const stats = document.querySelector<HTMLOutputElement>('#stats')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const showStats = new URLSearchParams(location.search).has('stats');

  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(VOID);
  renderer.autoClear = false;
  // Reuses the photo already on the page instead of loading and decoding it again.
  await img.decode();
  const texture = new Texture(img);
  texture.needsUpdate = true;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  const camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const back = new Scene(), front = new Scene();
  const time = { value: 0 }, scale = { value: 1 }, flash = { value: 0 }, aspectU = { value: 1 }, sizeU = { value: 0.4 };

  const portrait = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    vertexShader: sh.quadVert, fragmentShader: sh.portraitFrag, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uMap: { value: texture }, uNarrow: { value: 0 } },
  }));
  portrait.position.z = -2;
  back.add(portrait);

  const burst = new Mesh(new PlaneGeometry(3, 3), new ShaderMaterial({
    vertexShader: sh.quadVert, fragmentShader: sh.burstFrag, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { uAge: { value: 99 }, uGlow: { value: 0 } },
  }));
  burst.position.z = -1.5;
  back.add(burst);

  const COUNT = 220;
  const dustPos = new Float32Array(COUNT * 3), seeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    dustPos.set([(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 2.2, -1], i * 3);
    seeds[i] = Math.random();
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  const dust = new Points(dustGeo, new ShaderMaterial({
    vertexShader: sh.dustVert, fragmentShader: sh.dustFrag, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: time, uScale: scale },
  }));
  dust.frustumCulled = false;
  back.add(dust);

  const backTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter });
  const bounces = innerWidth < innerHeight ? 3 : 5;
  function gem(s: Solid) {
    const mesh = new Mesh(s.geometry, new ShaderMaterial({
      vertexShader: sh.gemVert, fragmentShader: sh.gemFrag, defines: { BOUNCES: bounces },
      uniforms: {
        uBack: { value: backTarget.texture }, uPlanes: { value: s.uniforms }, uCount: { value: s.count }, uRot: { value: new Matrix3() },
        uCentre: { value: new Vector3() }, uSize: sizeU, uAspect: aspectU, uFlash: flash, uTime: time,
      },
    }));
    mesh.frustumCulled = false;
    front.add(mesh);
    return mesh;
  }
  const planes = cuts.home.planes();
  const whole = gem(solid(planes, false)!);
  const pieces = shatter(planes).map((s, i) => ({
    mesh: gem(s), centre: s.centre,
    out: s.centre.clone().normalize().multiply(new Vector3(1, 0.8, 0.5)),
    axis: new Vector3(Math.sin(i * 2.1), Math.cos(i * 1.7), Math.sin(i * 3.3)).normalize(),
    orbit: (i / 14) * Math.PI * 2 + 0.2 * Math.sin(i * 5.1), wide: 0.86 + 0.3 * ((i * 0.382) % 1),
    far: 0.75 + 0.45 * ((i * 0.618) % 1),
  }));

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const frontPass = new RenderPass(front, camera);
  frontPass.clear = false;
  frontPass.clearDepth = true;
  const grain = new ShaderPass(new ShaderMaterial({
    vertexShader: sh.quadVert, fragmentShader: sh.grainFrag, uniforms: { tDiffuse: { value: null }, uTime: time },
  }));
  grain.uniforms.uTime = time;
  // The glow is soft, so it is worked out at half size.
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.1, 0.3, 1.0), bloomSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => bloomSize(Math.ceil(w / 2), Math.ceil(h / 2));
  for (const pass of [new RenderPass(back, camera), frontPass, bloom, new OutputPass(), grain]) {
    composer.addPass(pass);
  }

  let aspect = 1, narrow = false, size = 0.4, quality = 1, now = 0;
  const buffer = new Vector2(), home = new Vector2(), pos = new Vector2(), vel = new Vector2();
  const aim = new Vector2();
  let aimUntil = 0;
  const turn = new Quaternion(), spin = IDLE_SPIN.clone();
  let onScreen = true, scrolled = 0;
  const spot = new Vector2(), orbit = new Vector2();
  let open = false, closeAt = 0, next = 0, ring = 0;
  let held = false, letGo = -Infinity, brokeAt = -Infinity, apart = 0, apartVel = 0;
  const hand = new Vector2(), downAt = new Vector2();
  let downTime = 0, dragged = false;

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    aspect = w / h;
    narrow = aspect < 1;
    const dpr = Math.min(devicePixelRatio, narrow ? 1.35 : 1.5) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    renderer.getDrawingBufferSize(buffer);
    backTarget.setSize(Math.ceil(buffer.x * 0.7), Math.ceil(buffer.y * 0.7));
    Object.assign(camera, { left: -aspect, right: aspect });
    camera.updateProjectionMatrix();
    scale.value = dpr * Math.max(0.8, h / 800);
    aspectU.value = aspect;

    const height = narrow ? Math.max(1.36, (2 * aspect * 1.2) / 0.8) : 2.06;
    portrait.scale.set(height * 0.8, height, 1);
    portrait.position.x = narrow ? 0 : aspect * 0.43;
    portrait.position.y = narrow ? 1 - height / 2 : 0;
    portrait.material.uniforms.uNarrow.value = narrow ? 1 : 0;
    size = sizeU.value = narrow ? Math.min(0.3, aspect * 0.55) : 0.46;
    // Where a message appears: the empty space above the name, or the upper middle on phones.
    spot.set(narrow ? 0 : -aspect * 0.45, narrow ? 0.32 : 0.42);
    orbit.set(narrow ? aspect * 0.86 : Math.min(0.62, aspect * 0.46), narrow ? 0.4 : 0.42);
    home.set(portrait.position.x - portrait.scale.x * (narrow ? 0.27 : 0.4), portrait.position.y + height * (narrow ? 0.2 : 0.15));
  }

  const room = () => new Vector2(Math.max(0, aspect - size * 0.6), Math.max(0, 1 - size * 0.75));
  // Leans towards the outside, so it doesn't keep hanging around the middle.
  const outer = () => { const n = Math.random() * 2 - 1; return Math.sign(n) * Math.abs(n) ** 0.45; };
  /** Picks somewhere new to float to, far enough away to be worth the trip. */
  function wander() {
    const r = room();
    for (let i = 0; i < 12; i++) {
      aim.set(outer() * r.x, outer() * r.y);
      if (narrow) aim.y = Math.max(aim.y, -0.1); // below this it fades out behind the words
      if (aim.distanceTo(pos) > Math.min(0.7, r.length() * 0.6)) break;
    }
    aimUntil = now + 14;
  }

  /** Breaks the crystal open on the next message. Breaking it again moves to the one after. */
  function breakIt() {
    if (!open && ring > 0.3) return;
    messages.forEach((m, i) => { m.hidden = i !== next; });
    next = (next + 1) % messages.length;
    open = true;
    clearTimeout(hiding);
    reveal.classList.add('open');
    button.textContent = calm.matches ? 'See another' : 'Break it again';
    if (calm.matches) return placeReveal(spot);
    held = false;
    closeAt = now + OPEN_FOR;
    brokeAt = now;
    apartVel = 5.5;
    spin.multiplyScalar(0.6);
  }

  let hiding = 0;
  function close() {
    if (!open) return;
    open = false;
    reveal.classList.remove('open');
    hiding = window.setTimeout(() => messages.forEach((m) => { m.hidden = true; }), 400);
  }
  function placeReveal(at: Vector2) {
    reveal.style.left = `${(at.x / aspect + 1) * 50}%`;
    reveal.style.top = `${(1 - at.y) * 50}%`;
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const toWorld = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    return new Vector2(((e.clientX - r.left) / r.width * 2 - 1) * aspect, 1 - (e.clientY - r.top) / r.height * 2);
  };
  const over = (p: Vector2) => p.distanceTo(pos) < size * 0.95;

  hero.addEventListener('pointerdown', (e) => {
    if (calm.matches || e.button !== 0 || (e.target as Element).closest('a, button')) return;
    if (open) {
      if (!reveal.contains(e.target as Node)) close();
      return;
    }
    const p = toWorld(e);
    if (!over(p)) return;
    e.preventDefault();
    hero.setPointerCapture(e.pointerId);
    held = true;
    dragged = false;
    hand.copy(p);
    downAt.copy(p);
    downTime = now;
    hero.style.cursor = 'grabbing';
  });
  hero.addEventListener('pointermove', (e) => {
    const p = toWorld(e);
    if (held) {
      hand.copy(p);
      if (p.distanceTo(downAt) > 0.04) dragged = true;
    } else if (!calm.matches && !open) {
      hero.style.cursor = over(p) ? 'grab' : '';
      // Brushing past gives it a nudge.
      if (over(p)) spin.add(new Vector3(e.movementY, e.movementX, 0).multiplyScalar(0.006));
    }
  });
  const release = (e: PointerEvent) => {
    if (!held) return;
    held = false;
    hero.style.cursor = '';
    if (e.type === 'pointerup' && !dragged && now - downTime < 0.4) breakIt();
    else letGo = now;
  };
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);
  button.addEventListener('click', breakIt);

  const q = new Quaternion(), v3 = new Vector3(), m4 = new Matrix4();
  function place(mesh: typeof whole, at: Vector3, rot: Quaternion) {
    mesh.position.copy(at);
    mesh.quaternion.copy(rot);
    mesh.scale.setScalar(size);
    mesh.material.uniforms.uCentre.value.copy(at);
    mesh.material.uniforms.uRot.value.setFromMatrix4(m4.makeRotationFromQuaternion(rot));
  }

  function update(dt: number) {
    now += dt;
    time.value = now;
    if (open) {
      vel.x += ((spot.x - pos.x) * 16 - vel.x * 7) * dt;
      vel.y += ((spot.y - pos.y) * 16 - vel.y * 7) * dt;
    } else if (held) {
      vel.x += ((hand.x - pos.x) * 150 - vel.x * 20) * dt;
      vel.y += ((hand.y - pos.y) * 150 - vel.y * 20) * dt;
    } else if (now - letGo < FREE_FOR) {
      vel.multiplyScalar(Math.exp(-dt * 0.7));
      const edgeX = aspect - size * 0.55, edgeY = 1 - size * 0.8;
      if (Math.abs(pos.x) > edgeX && pos.x * vel.x > 0) { vel.x *= -0.8; spin.y *= -1; }
      if (Math.abs(pos.y) > edgeY && pos.y * vel.y > 0) { vel.y *= -0.8; spin.x *= -1; }
    } else {
      if (now > aimUntil || pos.distanceTo(aim) < 0.12) wander();
      const to = new Vector2().subVectors(aim, pos);
      to.setLength(DRIFT * Math.min(1, 0.35 + to.length()));
      to.x += Math.sin(now * 0.5) * 0.03;
      to.y += Math.sin(now * 0.7) * 0.04;
      vel.lerp(to, 1 - Math.exp(-dt * 0.9));
    }
    if (vel.length() > 5) vel.setLength(5);
    pos.addScaledVector(vel, dt);

    // Moving it makes it tumble; left alone, it settles to a slow turn.
    spin.x += (-vel.y * 2.2) * dt;
    spin.y += (vel.x * 2.2) * dt;
    spin.lerp(IDLE_SPIN, 1 - Math.exp(-dt * 0.9));
    if (spin.length() > 7) spin.setLength(7);
    const angle = spin.length() * dt;
    if (angle > 0) turn.premultiply(q.setFromAxisAngle(v3.copy(spin).normalize(), angle)).normalize();

    // Reading or tabbing into the message keeps it open.
    if (open && (reveal.matches(':hover') || reveal.contains(document.activeElement))) closeAt = Math.max(closeAt, now + 2);
    if (open && (now > closeAt || scrolled > 0.45)) close();
    // Shards burst out first, then settle into a ring around the message.
    const age = now - brokeAt;
    ring += ((open && age > 0.25 ? 1 : 0) - ring) * (1 - Math.exp(-dt * (open ? 2.6 : 4)));
    if (!open && ring < 0.01) ring = 0;
    if (open || ring > 0) placeReveal(pos);
    burst.position.set(pos.x, pos.y, -1.5);
    burst.material.uniforms.uAge.value = age;
    burst.material.uniforms.uGlow.value = ring;
    burst.visible = age < 6 || ring > 0;

    const pulled = Math.max(0, scrolled - 0.15) * 1.5;
    const wide = open || pulled > 0, goal = Math.max(open ? 1 : ring > 0.05 ? 0.15 : 0, pulled);
    apartVel += ((goal - apart) * (wide ? 16 : 34) - apartVel * (wide ? 6.5 : 5)) * dt;
    apart += apartVel * dt;
    if (!wide && ring === 0 && apart <= 0.004) {
      if (apartVel < -0.05) flash.value = 1; // the click as it joins up
      apart = apartVel = 0;
    }
    flash.value *= Math.exp(-dt * 4);

    const broken = apart > 0.004 || ring > 0;
    whole.visible = !broken;
    place(whole, v3.set(pos.x, pos.y, 0), turn);
    for (const p of pieces) {
      p.mesh.visible = broken;
      if (!broken) continue;
      const own = new Quaternion().setFromAxisAngle(p.axis, apart * (0.9 + 0.25 * Math.sin(now * 0.8 + p.far * 9)));
      const at = p.centre.clone().addScaledVector(p.out, apart * p.far).multiplyScalar(size).applyQuaternion(turn);
      const a = p.orbit + now * 0.22;
      at.lerp(v3.set(Math.cos(a) * orbit.x * p.wide, Math.sin(a) * orbit.y * p.wide, at.z * 0.3), ring);
      place(p.mesh, at.add(new Vector3(pos.x, pos.y, 0)), turn.clone().multiply(own));
    }
  }

  function draw() {
    renderer.setRenderTarget(backTarget);
    renderer.clear();
    renderer.render(back, camera);
    renderer.setRenderTarget(null);
    composer.render();
  }

  // Lowers quality only while that actually helps, and goes back up once frames are smooth again.
  // Slow frames while the page is still loading used to leave the photo blurry for good.
  let frames = 0, spent = 0, settle = 3, before = 0, smooth = 0, raised = false, locked = false;
  const change = (to: number) => {
    quality = to;
    frames = spent = smooth = 0;
    settle = 1;
    resize();
  };
  function measure(dt: number) {
    if ((settle -= dt) > 0) return;
    frames++;
    spent += dt;
    if (spent < 1) return;
    const fps = frames / spent;
    if (showStats) stats.value = `${fps.toFixed(0)} fps, ${buffer.x}×${buffer.y}, quality ${quality.toFixed(2)}`;
    frames = spent = 0;
    if (locked) return;
    if (fps < 50) {
      smooth = 0;
      // Going back up made it slow: step down again and stay there.
      if (raised) return (locked = true), change(Math.max(0.7, quality - 0.15));
      // Lowering didn't help: the slowness is somewhere else, so keep the sharp picture.
      if (quality < 1 && fps < before * 1.15) return (locked = true), change(1);
      if (quality > 0.7) {
        before ||= fps;
        change(quality - 0.15);
      }
    } else if (fps >= 57 && quality < 1 && ++smooth >= 3) {
      raised = true;
      change(Math.min(1, quality + 0.15));
    }
  }

  let last = 0, raf = 0;
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const real = (t - last) / 1000;
    last = t;
    update(Math.min(real, 1 / 30));
    draw();
    if (real < 0.5) measure(real);
  }
  function run() {
    cancelAnimationFrame(raf);
    root.classList.toggle('still', calm.matches);
    if (!open) button.textContent = calm.matches ? 'See what’s inside' : 'Break the crystal';
    if (calm.matches) {
      close();
      ring = 0;
      pos.copy(home);
      vel.set(0, 0);
      apart = apartVel = flash.value = 0;
      brokeAt = -Infinity;
      held = false;
      update(0);
      draw();
    } else if (!document.hidden && onScreen) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  stats.hidden = !showStats;
  turn.setFromAxisAngle(new Vector3(0.25, 0.2, 1).normalize(), -0.42);
  resize();
  pos.copy(home);
  wander();
  new ResizeObserver(() => { resize(); wander(); if (calm.matches) run(); }).observe(hero);
  // Scrolling pulls the crystal apart. Nothing is drawn once it's out of view.
  const onScroll = () => { scrolled = Math.min(1, Math.max(0, scrollY / hero.clientHeight)); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    root.classList.remove('gl');
  });
  update(0);
  // Lets the graphics card prepare in the background, so the page doesn't freeze.
  // It has to prepare for the surface it will draw on, or the work is done twice.
  for (const p of pieces) p.mesh.visible = true;
  renderer.setRenderTarget(composer.renderTarget1);
  const ready = [renderer.compileAsync(back, camera), renderer.compileAsync(front, camera)];
  renderer.setRenderTarget(null);
  await Promise.all(ready);
  update(0);
  draw();
  root.classList.add('gl');
  run();

  if (import.meta.env.DEV) {
    Object.assign(window, {
      heroBench(n = 60) {
        const gl = renderer.getContext(), px = new Uint8Array(4);
        const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        draw(); wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) { draw(); wait(); }
        return { ms: (performance.now() - t) / n, size: buffer.toArray() };
      },
      heroState: () => ({ pos: pos.toArray(), vel: vel.length(), open, ring, spin: spin.length(), apart, held, pieces: pieces.length, home: home.toArray(), quality }),
      // Moves the scene on by itself, for checks while the page is in the background.
      heroStep(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60); draw(); },
    });
  }
}

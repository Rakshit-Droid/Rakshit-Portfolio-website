import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, HalfFloatType, IcosahedronGeometry, LinearFilter, Mesh,
  OrthographicCamera, PlaneGeometry, Points, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as sh from './bubble-shaders';

const VOID = new Color('#050303');
const POKES_TO_POP = 3;
const DROPS = 110;

export async function startHero() {
  const canvas = document.querySelector('canvas')!;
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const img = document.querySelector<HTMLImageElement>('.portrait')!;
  const stats = document.querySelector<HTMLOutputElement>('#stats')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const showStats = new URLSearchParams(location.search).has('stats');

  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(VOID);
  renderer.autoClear = false;
  const texture = await new TextureLoader().loadAsync(img.currentSrc || img.src);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  const camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const back = new Scene();
  const front = new Scene();
  const pointer = new Vector2();
  const time = { value: 0 };
  const scale = { value: 1 };

  const portrait = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    vertexShader: sh.planeVert, fragmentShader: sh.portraitFrag,
    uniforms: { uMap: { value: texture }, uLight: { value: new Vector2(0.35, 0.6) }, uNarrow: { value: 0 } },
  }));
  portrait.position.z = -2;
  back.add(portrait);

  // A painted backdrop, with a soft glow, so the photo's faded edges match it exactly.
  const backdropU = { uVoid: { value: VOID }, uGlow: { value: new Vector2() }, uAspect: { value: 1 } };
  const backdrop = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: sh.planeVert, fragmentShader: sh.backdropFrag, uniforms: backdropU, depthWrite: false,
  }));
  backdrop.position.z = -3;
  backdrop.renderOrder = -1;
  back.add(backdrop);
  // Adding the photo as light makes its black background disappear without a cutout.
  Object.assign(portrait.material, { transparent: true, blending: AdditiveBlending, depthWrite: false });

  // Dust covers a wide area so it fills any screen shape.
  const COUNT = 900;
  const dustPos = new Float32Array(COUNT * 3), seeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    dustPos.set([(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 2.3, -1], i * 3);
    seeds[i] = Math.random();
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  const dust = new Points(dustGeo, new ShaderMaterial({
    vertexShader: sh.dustVert, fragmentShader: sh.dustFrag, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: time, uScale: scale, uPointer: { value: pointer } },
  }));
  dust.frustumCulled = false;
  back.add(dust);

  const backTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter });
  const vel = new Vector2();
  const bubbleU = {
    uTime: time, uWobble: { value: 0 }, uVel: { value: vel }, uBack: { value: backTarget.texture },
    uRes: { value: new Vector2() }, uRadius: { value: 0.3 }, uAspect: { value: 1 },
  };
  const bubble = new Mesh(new IcosahedronGeometry(1, 40), new ShaderMaterial({
    vertexShader: sh.bubbleVert, fragmentShader: sh.bubbleFrag, uniforms: bubbleU,
  }));
  front.add(bubble);

  const flares = ([[-0.5, 0.75, '#ffe2d2', 0.95], [0.74, 0.52, '#cfdcff', 0.6], [0.36, -0.8, '#ff9fae', 0.6]] as const).map(([x, y, tint, size]) => {
    const mesh = new Mesh(new PlaneGeometry(size, size), new ShaderMaterial({
      vertexShader: sh.planeVert, fragmentShader: sh.flareFrag, transparent: true, depthTest: false, depthWrite: false,
      blending: AdditiveBlending, uniforms: { uPower: { value: 1 }, uTint: { value: new Color(tint) } },
    }));
    mesh.position.set(x, y, 1.5);
    mesh.renderOrder = 2;
    bubble.add(mesh);
    return mesh;
  });

  const dropPos = new Float32Array(DROPS * 3), dropVel = new Float32Array(DROPS * 2), dropSize = new Float32Array(DROPS);
  const dropGeo = new BufferGeometry();
  dropGeo.setAttribute('position', new BufferAttribute(dropPos, 3));
  dropGeo.setAttribute('aSize', new BufferAttribute(dropSize, 1));
  const life = { value: 0 };
  const drops = new Points(dropGeo, new ShaderMaterial({
    vertexShader: sh.dropVert, fragmentShader: sh.dropFrag, transparent: true, depthTest: false, depthWrite: false,
    blending: AdditiveBlending, uniforms: { uScale: scale, uLife: life },
  }));
  drops.frustumCulled = false;
  drops.visible = false;
  front.add(drops);

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const frontPass = new RenderPass(front, camera);
  frontPass.clear = false;
  frontPass.clearDepth = true;
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.38, 0.55, 0.82);
  const grain = new ShaderPass(new ShaderMaterial({
    vertexShader: sh.planeVert, fragmentShader: sh.grainFrag, uniforms: { tDiffuse: { value: null }, uTime: time },
  }));
  grain.uniforms.uTime = time;
  for (const pass of [new RenderPass(back, camera), frontPass, bloom, new OutputPass(), grain]) composer.addPass(pass);

  let aspect = 1, narrow = false, radius = 0.3, quality = 1;
  const home = new Vector2();
  const pos = new Vector2(), target = new Vector2(), speed = new Vector2();

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    aspect = w / h;
    narrow = aspect < 1;
    const dpr = Math.min(devicePixelRatio, narrow ? 1.5 : 1.75) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    renderer.getDrawingBufferSize(bubbleU.uRes.value);
    backTarget.setSize(bubbleU.uRes.value.x, bubbleU.uRes.value.y);
    Object.assign(camera, { left: -aspect, right: aspect });
    camera.updateProjectionMatrix();
    scale.value = dpr * Math.max(0.8, h / 800);

    const height = narrow ? Math.max(1.36, (2 * aspect * 1.2) / 0.8) : 2.06;
    portrait.scale.set(height * 0.8, height, 1);
    portrait.position.x = narrow ? 0 : aspect * 0.43;
    portrait.position.y = narrow ? 1 - height / 2 : 0;
    portrait.material.uniforms.uNarrow.value = narrow ? 1 : 0;
    radius = narrow ? Math.min(0.24, aspect * 0.42) : 0.34;
    bubbleU.uRadius.value = radius;
    bubbleU.uAspect.value = aspect;
    backdrop.scale.x = aspect;
    backdropU.uAspect.value = aspect;
    // Rests by the hair, so the face stays clear until someone plays with it.
    home.set(portrait.position.x - portrait.scale.x * (narrow ? 0.24 : 0.36), portrait.position.y + height * (narrow ? 0.22 : 0.2));
  }

  let lastMove = -Infinity, wobble = 0, pokes = 0, grow = 1, growSpeed = 0, bornAt = 0, now = 0;

  const toWorld = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    return new Vector2(((e.clientX - r.left) / r.width * 2 - 1) * aspect, 1 - (e.clientY - r.top) / r.height * 2);
  };

  function poke() {
    if (grow < 0.6) return;
    wobble = 1;
    if (++pokes < POKES_TO_POP) return;
    pokes = 0;
    for (let i = 0; i < DROPS; i++) {
      const a = Math.random() * Math.PI * 2, r = radius * (0.75 + Math.random() * 0.3), v = 0.25 + Math.random() ** 2 * 1.5;
      dropPos.set([pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r, 2], i * 3);
      dropVel.set([Math.cos(a) * v, Math.sin(a) * v], i * 2);
      dropSize[i] = 3 + Math.random() ** 3 * 22;
    }
    dropGeo.attributes.aSize.needsUpdate = true;
    life.value = 1;
    grow = growSpeed = 0;
    bornAt = now + 1.1;
  }

  hero.addEventListener('pointermove', (e) => { target.copy(toWorld(e)); lastMove = now; });
  hero.addEventListener('pointerdown', (e) => {
    if (calm.matches || (e.target as Element).closest('button')) return;
    const p = toWorld(e);
    target.copy(p);
    lastMove = now;
    if (p.distanceTo(pos) < radius * 1.15) poke();
  });
  document.querySelector('#poke')!.addEventListener('click', poke);

  function update(dt: number) {
    now += dt;
    time.value = now;
    const active = now - lastMove < 3.5;
    const goal = active ? target : new Vector2(home.x + Math.sin(now * 0.45) * 0.07, home.y + Math.sin(now * 0.62) * 0.06);
    // A soft spring, so the bubble trails behind and settles.
    speed.x += ((goal.x - pos.x) * 16 - speed.x * 6.2) * dt;
    speed.y += ((goal.y - pos.y) * 16 - speed.y * 6.2) * dt;
    pos.addScaledVector(speed, dt);
    vel.lerp(new Vector2(speed.x * 0.4, speed.y * 0.4), Math.min(1, dt * 8));
    wobble *= Math.exp(-dt * 2.6);
    bubbleU.uWobble.value = wobble;

    if (now > bornAt) {
      growSpeed += ((1 - grow) * 90 - growSpeed * 9) * dt;
      grow = Math.max(0, grow + growSpeed * dt);
    }
    bubble.visible = grow > 0.01;
    bubble.scale.setScalar(Math.max(0.001, radius * grow));
    bubble.position.set(pos.x, pos.y, 0);
    backdropU.uGlow.value.copy(pos);
    flares.forEach((f, i) => { f.material.uniforms.uPower.value = 0.75 + 0.4 * Math.sin(now * (0.9 + i * 0.35) + i * 2); });

    pointer.lerp(new Vector2(target.x / aspect, target.y), Math.min(1, dt * 3));
    const light = active ? target : pos;
    const lx = (light.x - portrait.position.x) / portrait.scale.x + 0.5, ly = (light.y - portrait.position.y) / portrait.scale.y + 0.5;
    portrait.material.uniforms.uLight.value.lerp(new Vector2(lx, ly), Math.min(1, dt * 4));

    drops.visible = life.value > 0.01;
    if (drops.visible) {
      for (let i = 0; i < DROPS; i++) {
        dropVel[i * 2] *= Math.exp(-dt * 1.8);
        dropVel[i * 2 + 1] = dropVel[i * 2 + 1] * Math.exp(-dt * 1.8) - 0.35 * dt;
        dropPos[i * 3] += dropVel[i * 2] * dt;
        dropPos[i * 3 + 1] += dropVel[i * 2 + 1] * dt;
      }
      dropGeo.attributes.position.needsUpdate = true;
      life.value = Math.max(0, life.value - dt / 1.3);
    }
  }

  function draw() {
    renderer.setRenderTarget(backTarget);
    renderer.clear();
    renderer.render(back, camera);
    renderer.setRenderTarget(null);
    composer.render();
  }

  // Steps quality down while that helps. If a step doesn't help, something else is limiting frames
  // (battery saver, a 30 Hz screen), so it goes back and stops trying.
  let frames = 0, spent = 0, settle = 1.5, before = 0, locked = false;
  function measure(dt: number) {
    if ((settle -= dt) > 0) return;
    frames++;
    spent += dt;
    if (spent < 1) return;
    const fps = frames / spent;
    if (showStats) stats.value = `${fps.toFixed(0)} fps, ${bubbleU.uRes.value.x}×${bubbleU.uRes.value.y}, quality ${quality.toFixed(2)}`;
    frames = spent = 0;
    if (locked) return;
    if (quality < 0.75 && fps < before * 1.25) {
      quality = 1;
      locked = true;
      resize();
    } else if (fps < 45 && quality > 0.6) {
      before ||= fps;
      quality -= 0.15;
      settle = 1;
      resize();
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
    if (calm.matches) {
      target.copy(home);
      pos.copy(home);
      vel.set(0, 0);
      wobble = 0;
      grow = 1;
      life.value = 0;
      update(0);
      draw();
    } else if (!document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  const root = document.documentElement;
  stats.hidden = !showStats;
  resize();
  pos.copy(home);
  target.copy(home);
  portrait.material.uniforms.uLight.value.set(0.35, 0.6);
  new ResizeObserver(() => { resize(); if (calm.matches) run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    root.classList.remove('gl');
  });
  update(0);
  draw();
  root.classList.add('gl');
  run();

  if (import.meta.env.DEV) {
    // Render cost per frame, measured by waiting for the GPU, so it doesn't depend on screen refresh.
    Object.assign(window, {
      heroBench(n = 60) {
        const gl = renderer.getContext(), px = new Uint8Array(4);
        const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        draw(); wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) { draw(); wait(); }
        return { ms: (performance.now() - t) / n, size: bubbleU.uRes.value.toArray(), calls: renderer.info.render.calls };
      },
      heroState: () => ({ pos: pos.toArray(), grow, wobble, pokes, quality, locked }),
    });
  }
}

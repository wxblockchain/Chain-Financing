// Vena WAVE home film (from WS-736 main.js + journey.js), packaged for the no-build prototype.
// window.VenaFilm.mount(opts) builds the stage, update(opts) swaps texts, unmount() stops every
// frame, listener and WebGL resource. Nothing runs while it is not mounted.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTokens } from './tokens.js';
import { createWorld, ZONES } from './world.js';

const TRACK = 290, SAMPLES = 400, table = [0];
{ const v = p => p < .07 ? p / .07 : p < .7 ? 1 : p < .92 ? 1 - (p - .7) / .22 * .9 : .1 * (1 - (p - .92) / .08); let acc = 0; for (let i = 1; i <= SAMPLES; i++) { acc += v((i - .5) / SAMPLES); table.push(acc); } for (let i = 0; i <= SAMPLES; i++) table[i] = table[i] / acc * TRACK; }
function travel(p) { const f = Math.min(1, Math.max(0, p)) * SAMPLES, i = Math.floor(f); return i >= SAMPLES ? TRACK : table[i] + (table[i + 1] - table[i]) * (f - i); }
const WHEEL_SPAN = 2600; // pixels of wheel travel for the whole film
const SLOGAN = 'Where <span class="c-w">World</span>-<span class="c-a">Assets</span> are <span class="c-v">Verified</span> and <span class="c-e">Exflowed</span>.';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let inst = null;

function create(opts) {
 const ac = new AbortController(), sig = { signal: ac.signal };
 const on = (target, type, fn, o = {}) => target.addEventListener(type, fn, { ...o, signal: ac.signal });
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 let o = opts, raf = 0, alive = true;

 // ---------------------------------------------------------------- DOM
 const canvas = document.createElement('canvas');
 canvas.className = 'vf-canvas'; canvas.setAttribute('role', 'img');
 const space = document.querySelector('.vw-space');
 if (space) space.after(canvas); else document.body.prepend(canvas);
 const root = document.createElement('div');
 root.className = 'vf-root';
 root.innerHTML = `<div class="vf-grain" aria-hidden="true"></div>
  <section class="vf-opening"><h1 class="vf-slogan">${SLOGAN}</h1><p class="vf-sub" hidden></p><div class="vf-hint"><span class="vf-mouse" aria-hidden="true"></span><span class="vf-hint-t"></span></div></section>
  <section class="vf-finale" aria-hidden="true"><p class="vf-slogan">${SLOGAN}</p>
   <svg class="vf-callouts" aria-hidden="true"><polyline class="vf-line"/><polyline class="vf-line"/><circle class="vf-dot" r="4"/><circle class="vf-dot" r="4"/></svg>
   <div class="vf-stat vf-stat-l"><span></span><strong></strong></div><div class="vf-stat vf-stat-r"><span></span><strong></strong></div></section>
  <p class="vf-fallback" role="status" hidden></p>`;
 const bar = document.createElement('aside');
 bar.className = 'vf-playback';
 bar.innerHTML = '<span class="vf-pct" role="status">0%</span><div class="vf-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><button type="button" class="vf-skip"><span class="vf-skip-t"></span> <span aria-hidden="true">■</span></button>';
 canvas.after(root); document.body.append(bar);
 const q = (s, r = root) => r.querySelector(s);
 const openingEl = q('.vf-opening'), finaleEl = q('.vf-finale');
 const lines = [...root.querySelectorAll('.vf-line')], dots = [...root.querySelectorAll('.vf-dot')];
 const stats = [q('.vf-stat-l'), q('.vf-stat-r')];
 const progressBar = q('.vf-track i', bar), progressText = q('.vf-pct', bar), progressRole = q('.vf-track', bar);

 function applyText() {
  const t = o.text || {};
  canvas.setAttribute('aria-label', t.canvas || '');
  q('.vf-hint-t').textContent = t.hint || '';
  const sub = q('.vf-sub'); sub.textContent = t.sub || ''; sub.hidden = !t.sub;
  q('.vf-skip-t', bar).textContent = t.skip || '';
  q('.vf-skip', bar).setAttribute('aria-label', t.skipLabel || t.skip || '');
  bar.setAttribute('aria-label', t.progress || '');
  progressRole.setAttribute('aria-label', t.progress || '');
  q('.vf-fallback').textContent = t.fallback || '';
  (o.stats || []).slice(0, 2).forEach((s, i) => { stats[i].querySelector('span').textContent = s.label; stats[i].dataset.value = s.value; });
 }
 applyText();

 // ---------------------------------------------------------------- journey (wheel / touch / keys scrub)
 let progress = 0, target = 0, state = 'film', previous = null, frozen = null;
 const at = new URLSearchParams(location.search).get('at'); // ?at=0.4 freezes one frame for review
 if (at !== null && at !== '') { frozen = true; progress = target = Math.min(1, Math.max(0, +at)); }
 function setState(next) {
  state = next; document.body.dataset.playback = next;
  document.documentElement.classList.toggle('vf-locked', next === 'film');
  o.onState?.(next);
 }
 function release(toContent) {
  progress = target = 1; previous = null; frozen = null; setState('complete');
  if (toContent) {
   const el = o.content?.();
   if (el) { el.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' }); el.focus({ preventScroll: true }); }
  }
 }
 function enter(p) { window.scrollTo({ top: 0, behavior: 'instant' }); frozen = null; target = p; setState('film'); }
 function scrub(delta, e) {
  if (o.blocked?.(e)) return false;
  if (state === 'complete') {
   if (scrollY <= 0 && delta < 0) { enter(Math.max(0, 1 + delta / WHEEL_SPAN)); return true; }
   return false;
  }
  frozen = null;
  if (delta > 0 && target >= 1 && progress > .995) { release(false); return true; }
  target = Math.min(1, Math.max(0, target + delta / WHEEL_SPAN));
  return true;
 }
 on(q('.vf-skip', bar), 'click', () => release(true));
 on(document, 'click', e => {
  const brand = o.brand && e.target.closest?.(o.brand);
  if (!brand || reduce.matches) return;
  e.preventDefault(); enter(0);
 }, { capture: true });
 on(window, 'wheel', e => {
  if (e.ctrlKey) return;
  const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
  if (scrub(delta, e)) e.preventDefault();
 }, { passive: false });
 let touchY = null;
 on(window, 'touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
 on(window, 'touchmove', e => {
  if (e.touches.length !== 1 || touchY === null) return;
  const y = e.touches[0].clientY, delta = (touchY - y) * 3; touchY = y;
  if (scrub(delta, e)) e.preventDefault();
 }, { passive: false });
 on(window, 'keydown', e => {
  const tg = e.target;
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (tg && tg !== document.body && tg !== document.documentElement && tg.closest?.('input,textarea,select,button,a,[contenteditable],[tabindex]'))) return;
  const step = { ArrowDown: 120, PageDown: 400, ' ': 400, ArrowUp: -120, PageUp: -400 }[e.key];
  if (step !== undefined && scrub(step, e)) e.preventDefault();
  if (e.key === 'End' && state === 'film' && !o.blocked?.(e)) { e.preventDefault(); release(true); }
  if (e.key === 'Home' && state === 'complete' && scrollY <= 0 && !o.blocked?.(e)) { e.preventDefault(); enter(0); }
 });
 on(reduce, 'change', e => { if (e.matches && state === 'film') release(false); });
 const startComplete = frozen === null && (reduce.matches || o.startComplete);
 setState(startComplete ? 'complete' : 'film');
 if (startComplete) progress = target = 1;

 // ---------------------------------------------------------------- renderer
 let renderer = null;
 try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
 catch (err) { renderer = null; }
 const fallback = () => { document.body.classList.add('vf-no-webgl'); q('.vf-fallback').hidden = false; if (state !== 'complete') release(false); };
 let api;
 if (!renderer) { fallback(); }
 else api = boot();

 function boot() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05080f'); scene.fog = new THREE.FogExp2('#05080f', .03);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 260); camera.position.set(0, 0, 12);
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, .04); scene.environment = envTarget.texture; room.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xb7d8ff, 0x18202d, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 4); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7aa9ff, 5); rim.position.set(4, 2, -4); scene.add(rim);
  const green = new THREE.PointLight(0x7fb2ff, 25, 20); green.position.set(3, -3, 4); scene.add(green);
  const suit = new THREE.MeshStandardMaterial({ color: 0xe7eced, roughness: .48, metalness: .13 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x9faab4, roughness: .6, metalness: .35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17202b, roughness: .35, metalness: .7 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0x071426, metalness: 1, roughness: .1, clearcoat: 1 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xa8ccff, emissive: 0x3fb8ff, emissiveIntensity: 1.5 });
  function mesh(geo, mat, parent, pos = [0, 0, 0], scale = [1, 1, 1]) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); parent.add(m); return m; }
  const rig = new THREE.Group(), flip = new THREE.Group(), astronaut = new THREE.Group(); scene.add(rig); rig.add(flip); flip.add(astronaut);
  function capsule(parent, x, y, z, r, h, mat = suit) { return mesh(new THREE.CapsuleGeometry(r, h, 6, 16), mat, parent, [x, y, z]); }
  mesh(new THREE.BoxGeometry(.95, 1.23, .43), seam, astronaut, [0, .13, -.4]);
  mesh(new THREE.BoxGeometry(.78, .95, .23), dark, astronaut, [0, .12, -.65]);
  capsule(astronaut, 0, .03, 0, .49, .55).scale.set(1, .98, .75);
  mesh(new THREE.SphereGeometry(.64, 40, 32), suit, astronaut, [0, 1.02, 0], [1, 1, .94]);
  mesh(new THREE.SphereGeometry(.535, 40, 32), visor, astronaut, [0, 1.07, .24], [1, .78, .74]);
  const helmetRing = mesh(new THREE.TorusGeometry(.47, .027, 10, 64), seam, astronaut, [0, 1.07, .49]); helmetRing.scale.y = .79;
  mesh(new THREE.BoxGeometry(.4, .035, .012), new THREE.MeshBasicMaterial({ color: 0xb4caff }), astronaut, [-.02, 1.3, .61]).rotation.z = -.12;
  mesh(new THREE.TorusGeometry(.36, .07, 10, 32), dark, astronaut, [0, .59, 0]).rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(.5, .4, .12), seam, astronaut, [0, .15, .38]);
  mesh(new THREE.BoxGeometry(.41, .3, .13), suit, astronaut, [0, .18, .46]);
  mesh(new THREE.BoxGeometry(.24, .06, .03), dark, astronaut, [0, .23, .54]);
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(.025, 10, 10), i === 0 ? glow : dark, astronaut, [-.12 + i * .12, .1, .54]);
  for (const x of [-.27, .27]) { mesh(new THREE.CylinderGeometry(.065, .065, .035, 16), dark, astronaut, [x, -.32, .34]).rotation.x = Math.PI / 2; }
  const limbs = [];
  for (const side of [-1, 1]) {
   const arm = new THREE.Group(); arm.position.set(side * .47, .35, 0); arm.rotation.z = side * .64; astronaut.add(arm); limbs.push(arm);
   capsule(arm, side * .06, -.25, 0, .18, .29);
   mesh(new THREE.TorusGeometry(.17, .035, 8, 24), seam, arm, [side * .06, -.48, 0]).rotation.x = Math.PI / 2;
   capsule(arm, side * .06, -.7, .06, .16, .22);
   mesh(new THREE.TorusGeometry(.145, .045, 8, 24), dark, arm, [side * .06, -.91, .06]).rotation.x = Math.PI / 2;
   capsule(arm, side * .06, -1.04, .09, .155, .08);
   const leg = new THREE.Group(); leg.position.set(side * .255, -.45, 0); leg.rotation.z = side * .13; leg.rotation.x = side * .16; astronaut.add(leg); limbs.push(leg);
   capsule(leg, 0, -.32, 0, .225, .34);
   for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(.205, .02, 8, 24), seam, leg, [0, -.56 - i * .045, .01]).rotation.x = Math.PI / 2;
   capsule(leg, 0, -.87, .02, .19, .28);
   mesh(new THREE.BoxGeometry(.39, .25, .64), suit, leg, [0, -1.17, .13]); mesh(new THREE.BoxGeometry(.4, .065, .65), dark, leg, [0, -1.32, .13]);
   mesh(new THREE.BoxGeometry(.16, .08, .02), glow, arm, [side * .07, -.25, .18]);
  }
  const hoseCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(.28, -.3, .38), new THREE.Vector3(.68, -.5, .3), new THREE.Vector3(.7, .05, -.4), new THREE.Vector3(.3, .28, -.6)]);
  mesh(new THREE.TubeGeometry(hoseCurve, 32, .045, 8, false), seam, astronaut);
  const orbit = new THREE.Group(); scene.add(orbit);
  const tokens = createTokens(orbit);
  const world = createWorld(scene);
  let time = 0, last = performance.now(), mouse = { x: 0, y: 0 }, prevD = 0, speed = 0, visible = !document.hidden;
  const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const lerp = THREE.MathUtils.lerp;
  on(window, 'pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); layoutCallouts(); }
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); fallback(); });
  const poses = [[0, -.25, .1], [.35, .45, -.75], [-1.05, .1, .25], [.55, -.6, .95], [.05, -.35, .08]];
  const flips = [{ at: -ZONES.tunnel[0] + 2, axis: 'x', turn: 1 }, { at: -ZONES.chain[0] + 2, axis: 'z', turn: -1 }, { at: -ZONES.gates[0] + 2, axis: 'x', turn: -1 }, { at: -ZONES.gates[1] + 4, axis: 'y', turn: 1 }];
  const sceneEdges = [-ZONES.tunnel[0], -ZONES.chain[0], -ZONES.gates[0], -ZONES.gates[1]];
  const bgDark = new THREE.Color('#05080f'), bgChain = new THREE.Color('#04102a'), bgBlue = new THREE.Color('#0b1a5c'), rimBase = new THREE.Color(0x7aa9ff), rimChain = new THREE.Color(0x4fc0ff), rimBlue = new THREE.Color(0x5b7bff);
  const ARRIVAL = .74;
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  let lineLengths = [0, 0];
  function layoutCallouts() {
   const w = innerWidth, h = innerHeight, cx = w / 2;
   q('.vf-callouts').setAttribute('viewBox', `0 0 ${w} ${h}`);
   const shapes = [[[cx - h * .3, h * .63], [cx - h * .38, h * .52], [w * .08, h * .52]], [[cx + h * .3, h * .5], [cx + h * .38, h * .64], [w * .88, h * .64]]];
   shapes.forEach((pts, i) => {
    lines[i].setAttribute('points', pts.map(p => p.join(',')).join(' ')); dots[i].setAttribute('cx', pts[0][0]); dots[i].setAttribute('cy', pts[0][1]);
    lineLengths[i] = pts.slice(1).reduce((sum, p, k) => sum + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0); lines[i].style.strokeDasharray = lineLengths[i];
    if (w >= 700) { const [x, y] = pts[2]; stats[i].style.top = `${y - 12}px`; stats[i].style.transform = 'translateY(-100%)'; if (i === 0) { stats[i].style.left = `${x}px`; stats[i].style.right = ''; } else { stats[i].style.right = `${w - x}px`; stats[i].style.left = ''; } }
    else { stats[i].style.top = ''; stats[i].style.transform = ''; stats[i].style.left = stats[i].style.right = ''; }
   });
  }
  layoutCallouts();
  function tick(now) {
   const dt = previous === null ? 0 : Math.min((now - previous) / 1000, .05); previous = now;
   if (!frozen && state === 'film') { progress += (target - progress) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(target - progress) < 1e-4) progress = target; }
  }
  function draw(now) {
   if (!alive) return;
   raf = requestAnimationFrame(draw); tick(now); if (!visible) return;
   const dt = Math.min((now - last) / 1000, .05); last = now; if (!reduce.matches) time += dt;
   // Content covers the stage once the reader has scrolled well past it: keep the last frame.
   if (state === 'complete' && scrollY > innerHeight * 1.3) return;
   const mobile = innerWidth < 700;
   const d = travel(progress); speed = lerp(speed, Math.min(40, Math.abs(d - prevD) / Math.max(dt, .001)), .2); prevD = d;
   const ends = 1 - smooth(.02, .12, progress) * (1 - smooth(.7, .9, progress));
   const distance = lerp(16, 12, ends);
   const camZ = 12 - d, az = camZ - distance, s = -az;
   const chainMix = smooth(108, 124, s) * (1 - smooth(186, 200, s)), gateMix = smooth(198, 212, s) * (1 - smooth(258, 272, s));
   scene.background.copy(bgDark).lerp(bgChain, chainMix * .9).lerp(bgBlue, gateMix * .9); scene.fog.color.copy(scene.background);
   rim.color.copy(rimBase).lerp(rimChain, chainMix).lerp(rimBlue, gateMix);
   const arrival = smooth(ARRIVAL, 1, progress);
   const sideX = 0, finalY = mobile ? -.15 : -.55, startX = 0;
   const flightX = Math.sin(s * .045) * .7, flightY = Math.cos(s * .037) * .45;
   const x = progress < .5 ? lerp(flightX, startX, 1 - smooth(.02, .12, progress)) : lerp(flightX, sideX, smooth(.72, .9, progress));
   const y = lerp(flightY, finalY, ends) + Math.sin(time * .7) * .12;
   rig.position.set(x, y, az);
   rig.scale.setScalar((mobile ? .62 : 1) * (progress < .5 ? lerp(1, .8, 1 - smooth(.02, .12, progress)) : lerp(1, .74, smooth(.72, .92, progress))));
   let zone = 0; for (let i = 0; i < sceneEdges.length; i++) if (s > sceneEdges[i] - 8) zone = i + 1;
   const from = poses[Math.max(0, zone - 1)], to = poses[zone], w = zone === 0 ? 1 : smooth(sceneEdges[zone - 1] - 8, sceneEdges[zone - 1] + 10, s);
   astronaut.rotation.set(lerp(from[0], to[0], w) + Math.sin(time * .4) * .08, lerp(from[1], to[1], w) + Math.sin(time * .3) * .14, lerp(from[2], to[2], w) + Math.sin(time * .5) * .1);
   flip.rotation.set(0, 0, 0);
   flips.forEach(f => { const k = smooth(f.at - 9, f.at + 9, s); flip.rotation[f.axis] += f.turn * k * Math.PI * 2; });
   flip.rotation.y += time * .55; flip.rotation.x += Math.sin(time * .35) * .25;
   const dive = smooth(sceneEdges[1] - 8, sceneEdges[1] + 10, s) * (1 - smooth(sceneEdges[2] - 8, sceneEdges[2] + 6, s));
   limbs[0].rotation.z = lerp(-.6, -2.5, dive) - Math.sin(time * .65) * .12; limbs[2].rotation.z = lerp(.65, 2.5, dive) + Math.sin(time * .7) * .15;
   limbs[1].rotation.x = -.16 + Math.sin(time * .8) * .12 + dive * .3; limbs[3].rotation.x = .16 - Math.sin(time * .8 + 1) * .12 + dive * .3;
   const bank = Math.sin(s * .03) * (1 - ends);
   camera.fov = lerp(56, 40, ends); camera.updateProjectionMatrix();
   camera.position.x = THREE.MathUtils.damp(camera.position.x, (reduce.matches ? 0 : mouse.x * .45) + flightX * .55 * (1 - ends), 4, dt);
   camera.position.y = THREE.MathUtils.damp(camera.position.y, (reduce.matches ? 0 : -mouse.y * .3) + flightY * .55 * (1 - ends), 4, dt);
   camera.position.z = camZ; camera.lookAt(camera.position.x * .4, camera.position.y * .4, camZ - 15); camera.rotation.z += reduce.matches ? 0 : bank * .14;
   orbit.position.set(sideX, finalY, az);
   tokens.update(time, arrival, mobile, sideX);
   world.update({ camera, dt, time, speed, chainMix, gateMix, arrival, centre: orbit.position });
   overlays(smooth);
   renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(draw);
  return {
   dispose() {
    scene.traverse(obj => {
     obj.geometry?.dispose?.();
     const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
     mats.forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); });
    });
    envTarget.dispose();
    renderer.dispose(); renderer.forceContextLoss();
   }
  };
 }
 // Overlays: opening slogan fades as the flight begins; finale draws in as the tokens settle.
 const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
 function overlays(smooth) {
  const fadeByScroll = state === 'complete' ? 1 - smooth(0, innerHeight * .55, scrollY) : 1;
  const open = 1 - smooth(.02, .08, progress), fin = smooth(.86, .98, progress) * fadeByScroll;
  openingEl.style.opacity = open; openingEl.style.visibility = open > .01 ? 'visible' : 'hidden'; openingEl.setAttribute('aria-hidden', String(open < .1));
  finaleEl.style.opacity = Math.min(1, fin * 1.4); finaleEl.style.visibility = fin > .01 ? 'visible' : 'hidden'; finaleEl.setAttribute('aria-hidden', String(fin < .1));
  const drawn = smooth(.9, 1, progress);
  lines.forEach((l, i) => { const len = parseFloat(l.style.strokeDasharray) || 0; l.style.strokeDashoffset = len * (1 - drawn); });
  dots.forEach(d_ => d_.style.opacity = smooth(.88, .92, progress));
  stats.forEach(el => { const a_ = smooth(.94, 1, progress), v = +el.dataset.value || 0; el.style.opacity = a_; el.querySelector('strong').textContent = money.format(a_ >= 1 ? v : Math.round(v * (1 - Math.pow(1 - a_, 3)))); });
  const pct = Math.round(progress * 100);
  progressBar.style.height = `${progress * 100}%`; progressText.textContent = `${pct}%`; progressRole.setAttribute('aria-valuenow', pct);
 }
 // Without WebGL the overlays still follow the journey state (static final frame).
 if (!api) {
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const loop = () => { if (!alive) return; raf = requestAnimationFrame(loop); overlays(sm); };
  raf = requestAnimationFrame(loop);
 }

 return {
  update(next) { o = next; applyText(); },
  seek(p) { frozen = true; progress = target = Math.min(1, Math.max(0, +p)); if (state !== 'film') setState('film'); },
  finish: release,
  get state() { return state; }, get progress() { return progress; },
  destroy() {
   alive = false; cancelAnimationFrame(raf); ac.abort();
   try { api?.dispose(); } catch (err) { /* context already gone */ }
   canvas.remove(); root.remove(); bar.remove();
   document.documentElement.classList.remove('vf-locked'); delete document.body.dataset.playback; document.body.classList.remove('vf-no-webgl');
  }
 };
}

export function mount(opts) { if (inst) inst.update(opts); else inst = create(opts); return inst; }
export function update(opts) { inst?.update(opts); }
export function unmount() { if (inst) { inst.destroy(); inst = null; } }
export function seek(p) { inst?.seek(p); }
export function finish(toContent) { inst?.finish(toContent); }
export function state() { return inst ? inst.state : 'unmounted'; }
export function progress() { return inst ? inst.progress : 0; }

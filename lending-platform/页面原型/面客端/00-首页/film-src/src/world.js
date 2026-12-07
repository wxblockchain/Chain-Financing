import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
// Every scene sits at a fixed depth on one track. The camera flies through them, so
// each space emerges from the fog ahead while the previous one passes behind: no cuts.
export const MACARON = [0xffb5d8, 0xa8f5df, 0xc7a8ff, 0xffd09a, 0x9fd8ff];
export const ZONES = { tunnel: [-30, -100], chain: [-114, -192], gates: [-206, -264] };
let seed = 7361;
const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function glyphTexture(char) {
 const c = document.createElement('canvas'); c.width = c.height = 64; const ctx = c.getContext('2d');
 ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 52px "Courier New", monospace';
 ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; ctx.fillText(char, 32, 35);
 const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTexture() {
 const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d');
 const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
 g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
 ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

function at(parent, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }

export function createWorld(scene) {
 seed = 7361; // same layout on every mount
 const metal = new THREE.MeshStandardMaterial({ color: 0x536577, metalness: .94, roughness: .18 });
 const mirror = new THREE.MeshPhysicalMaterial({ color: 0x7485a5, metalness: .95, roughness: .11, clearcoat: 1, envMapIntensity: 1.8 });
 const glow = new THREE.MeshBasicMaterial({ color: 0x8fdcff });
 const lightA = new THREE.MeshBasicMaterial({ color: 0xbacfff }), lightB = new THREE.MeshBasicMaterial({ color: 0x3fb8ff });
 const spinners = [];

 // 1 · Mirror tunnel: square frames, reflective panels and helical light ribbons.
 const tunnel = new THREE.Group(); scene.add(tunnel);
 const [t0, t1] = ZONES.tunnel;
 const frameBar = new THREE.BoxGeometry(.045, 7.4, .08), frameBarH = new THREE.BoxGeometry(7.4, .045, .08), node = new THREE.SphereGeometry(.075, 8, 8);
 for (let z = t0, i = 0; z > t1; z -= 3, i++) {
  const g = new THREE.Group(); g.position.z = z; g.rotation.z = i * .11; tunnel.add(g);
  for (const s of [-1, 1]) {
   at(g, frameBar, metal, s * 3.7, 0, 0);
   at(g, frameBarH, metal, 0, s * 3.7, 0);
   at(g, node, glow, s * 3.7, s * 3.7, 0);
  }
  spinners.push({ obj: g, speed: (i % 2 ? .12 : -.08) });
 }
 const panelGeo = new RoundedBoxGeometry(1.8, 3.9, .065, 2, .04), stripGeo = new THREE.BoxGeometry(.025, 3, .03);
 for (let z = t0 - 4, ring = 0; z > t1; z -= 9, ring++) {
  const g = new THREE.Group(); g.position.z = z; tunnel.add(g); spinners.push({ obj: g, speed: ring % 2 ? .2 : -.15 });
  for (let k = 0; k < 8; k++) {
   const a = k / 8 * Math.PI * 2 + ring * .3;
   const p = new THREE.Mesh(panelGeo, mirror); p.position.set(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 0); p.rotation.set(0, Math.sin(k + ring) * .25, a); g.add(p);
   const l = new THREE.Mesh(stripGeo, k % 2 ? lightA : lightB); l.position.set(.85, 0, .07); p.add(l);
  }
 }
 for (let i = 0; i < 8; i++) {
  const pts = []; for (let j = 0; j <= 50; j++) { const z = t0 + 6 - j * (t0 - t1 + 10) / 50, a = j * .19 + i * Math.PI / 4; pts.push(new THREE.Vector3(Math.cos(a) * 4.6, Math.sin(a) * 4.6, z)); }
  tunnel.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, .018, 4, false), i % 2 ? lightA : lightB));
 }

 // 2 · Blockchain channel: a helix of linked blocks inside a stream of 0/1 and particles.
 const chain = new THREE.Group(); scene.add(chain);
 const [c0, c1] = ZONES.chain;
 const blockMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4fa8, metalness: .55, roughness: .18, clearcoat: 1, emissive: 0x0a1f4d, emissiveIntensity: .6 });
 const blockGeo = new RoundedBoxGeometry(.92, .92, .92, 3, .1);
 const perRing = 9, ringGap = 4.2, rings = Math.floor((c0 - c1) / ringGap);
 const blocks = new THREE.InstancedMesh(blockGeo, blockMat, perRing * rings); chain.add(blocks);
 const edgePos = [], linkPos = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
 const cube = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)).attributes.position.array;
 const centers = [];
 for (let r = 0, n = 0; r < rings; r++) for (let k = 0; k < perRing; k++, n++) {
  const a = k / perRing * Math.PI * 2 + r * .42, rad = 4.3 + Math.sin(r * 1.7 + k) * .35;
  const c = new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, c0 - r * ringGap - k * ringGap / perRing);
  e.set(r * .3, k * .5, a); q.setFromEuler(e); m.compose(c, q, new THREE.Vector3(1, 1, 1)); blocks.setMatrixAt(n, m); centers.push(c);
  const v = new THREE.Vector3();
  for (let j = 0; j < cube.length; j += 3) { v.set(cube[j], cube[j + 1], cube[j + 2]).applyQuaternion(q).add(c); edgePos.push(v.x, v.y, v.z); }
 }
 for (let i = 1; i < centers.length; i++) linkPos.push(...centers[i - 1].toArray(), ...centers[i].toArray());
 const edgeGeo = new THREE.BufferGeometry(); edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePos, 3));
 chain.add(new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: .75 })));
 const linkGeo = new THREE.BufferGeometry(); linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPos, 3));
 chain.add(new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: .55 })));
 const binary = new THREE.Group(); chain.add(binary);
 for (const [char, color] of [['0', 0x4fc0ff], ['1', 0x9cc2ff]]) {
  const pos = [];
  for (let i = 0; i < 1400; i++) { const a = random() * Math.PI * 2, rad = 1.9 + random() * 6.5; pos.push(Math.cos(a) * rad, Math.sin(a) * rad, c0 + 8 - random() * (c0 - c1 + 16)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  binary.add(new THREE.Points(g, new THREE.PointsMaterial({ map: glyphTexture(char), color, size: .34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
 }
 const dustPos = []; for (let i = 0; i < 2200; i++) { const a = random() * Math.PI * 2, rad = .8 + random() * 8; dustPos.push(Math.cos(a) * rad, Math.sin(a) * rad, c0 + 8 - random() * (c0 - c1 + 16)); }
 const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPos, 3));
 chain.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xc4dcff, size: .05, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })));
 const hashRing = new THREE.TorusGeometry(3.2, .02, 6, 96), hashMat = new THREE.MeshBasicMaterial({ color: 0x5cc6ff, transparent: true, opacity: .7 });
 for (let z = c0 - 6; z > c1; z -= 12) { const ring = new THREE.Mesh(hashRing, hashMat); ring.position.z = z; chain.add(ring); }
 spinners.push({ obj: binary, speed: .1 });

 // 3 · Blue dimension: rounded gates with light glyphs.
 const gates = new THREE.Group(); scene.add(gates);
 const [g0, g1] = ZONES.gates;
 const blue = new THREE.MeshPhysicalMaterial({ color: 0x1f3fd1, metalness: .35, roughness: .22, clearcoat: 1 });
 const wallGeo = new RoundedBoxGeometry(7.6, 1.4, .4, 3, .18), glyphGeo = new THREE.TorusGeometry(1.6, .07, 8, 48, Math.PI * 1.55);
 for (let z = g0, i = 0; z > g1; z -= 4, i++) {
  const gate = new THREE.Group(); gate.position.z = z; gate.rotation.z = i * .14; gates.add(gate); spinners.push({ obj: gate, speed: i % 2 ? .1 : -.1 });
  for (let side = 0; side < 4; side++) {
   const a = side * Math.PI / 2;
   const wall = new THREE.Mesh(wallGeo, blue); wall.position.set(Math.sin(a) * 4, Math.cos(a) * 4, 0); wall.rotation.z = -a; gate.add(wall);
   const glyph = new THREE.Mesh(glyphGeo, i % 3 ? lightA : lightB); glyph.position.set(Math.sin(a) * 3.5, Math.cos(a) * 3.5, .28); glyph.rotation.z = a + i * .6; gate.add(glyph);
  }
 }

 // Shared along the whole track: metal shards and a far star field.
 const shardGeo = new THREE.OctahedronGeometry(1);
 const shards = [];
 for (let i = 0; i < 140; i++) {
  const a = random() * Math.PI * 2, rad = 3 + random() * 11;
  const s = new THREE.Mesh(shardGeo, metal); s.scale.setScalar(.1 + random() * .2); s.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 10 - random() * 290); s.rotation.set(random() * 6, random() * 6, 0); scene.add(s); shards.push(s);
 }
 const stars = []; for (let i = 0; i < 2600; i++) stars.push((random() - .5) * 160, (random() - .5) * 110, 20 - random() * 420);
 // Mostly white-blue stars, sprinkled with macaron tints.
 const starCol = []; for (let i = 0; i < stars.length / 3; i++) { const c = new THREE.Color(random() < .16 ? MACARON[Math.floor(random() * MACARON.length)] : 0xd4e0f5); starCol.push(c.r, c.g, c.b); }
 const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3)); starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCol, 3));
 scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ vertexColors: true, size: .05, transparent: true, opacity: .8, fog: false })));

 // Electric wave rings: wavy loops whose radius ripples over time. Portals sit at every
 // scene boundary; a second set radiates from the astronaut once the tokens arrive.
 const WAVE_PTS = 220, waves = [];
 function waveLoop(color) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WAVE_PTS * 3), 3));
  const line = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  line.frustumCulled = false; scene.add(line); return line;
 }
 const portalZ = [-24, -62, -108, -152, -200, -236, -268];
 portalZ.forEach((z, i) => { for (let k = 0; k < 3; k++) waves.push({ line: waveLoop(k === 1 ? MACARON[i % MACARON.length] : k ? 0x5cc6ff : 0xe8f0ff), z, radius: 3.4 + k * 1.1, lobes: 6 + k * 3 + i % 3, amp: .14 + k * .05, speed: 2.2 - k * .5, phase: i + k * 2, spin: (k % 2 ? 1 : -1) * .3 }); });
 const ripples = []; for (let k = 0; k < 4; k++) ripples.push({ line: waveLoop(k % 2 ? 0x8fdcff : MACARON[k]), offset: k / 4, lobes: 10 + k * 4 });
 function shapeWave(line, radius, lobes, amp, t, phase) {
  const a = line.geometry.attributes.position.array;
  for (let j = 0; j < WAVE_PTS; j++) { const th = j / WAVE_PTS * Math.PI * 2, r = radius + amp * Math.sin(lobes * th + t) * Math.sin(th * 2 + phase + t * .3); a[j * 3] = Math.cos(th) * r; a[j * 3 + 1] = Math.sin(th) * r; a[j * 3 + 2] = 0; }
  line.geometry.attributes.position.needsUpdate = true;
 }

 // Camera-relative warp streaks and a far glow keep space opening up at the centre.
 const STREAKS = 520, streakData = [];
 const streakPos = new Float32Array(STREAKS * 6), streakCol = new Float32Array(STREAKS * 6);
 for (let i = 0; i < STREAKS; i++) { const a = random() * Math.PI * 2, rad = 1.6 + Math.pow(random(), .7) * 16; streakData.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad, z: -random() * 110 }); }
 const streakGeo = new THREE.BufferGeometry();
 streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3)); streakGeo.setAttribute('color', new THREE.BufferAttribute(streakCol, 3));
 const streakMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
 const streaks = new THREE.LineSegments(streakGeo, streakMat); streaks.frustumCulled = false; scene.add(streaks);
 const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x6b86ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
 core.scale.set(46, 46, 1); core.renderOrder = -1; scene.add(core);
 const tint = new THREE.Color();

 return {
  update({ camera, dt, time, speed, chainMix, gateMix, arrival, centre }) {
   spinners.forEach(s => { s.obj.rotation.z += s.speed * dt; });
   shards.forEach((s, i) => { s.rotation.y = time * .2 + i; s.rotation.z = time * .1 + i; });
   // Streaks: fast during flight, a gentle constant pull once the journey arrives.
   const flow = Math.max(speed, 6 + arrival * 4), len = .15 + flow * .055, cam = camera.position;
   tint.set(0xbfd3ff).lerp(new THREE.Color(0x7fd3ff), chainMix).lerp(new THREE.Color(0x9db4ff), gateMix);
   for (let i = 0; i < STREAKS; i++) {
    const s = streakData[i]; s.z += flow * dt; if (s.z > 2) s.z -= 112;
    const k = i * 6, fade = Math.min(1, (s.z + 110) / 40) * (.45 + Math.min(1, flow / 25) * .5);
    streakPos[k] = cam.x + s.x; streakPos[k + 1] = cam.y + s.y; streakPos[k + 2] = cam.z + s.z;
    streakPos[k + 3] = cam.x + s.x; streakPos[k + 4] = cam.y + s.y; streakPos[k + 5] = cam.z + s.z - len;
    streakCol[k] = tint.r * fade; streakCol[k + 1] = tint.g * fade; streakCol[k + 2] = tint.b * fade; streakCol[k + 3] = streakCol[k + 4] = streakCol[k + 5] = 0;
   }
   streakGeo.attributes.position.needsUpdate = true; streakGeo.attributes.color.needsUpdate = true;
   core.position.set(cam.x * .4, cam.y * .4, cam.z - 120);
   core.material.color.set(0x4a63d6).lerp(new THREE.Color(0x2a6fe0), chainMix).lerp(new THREE.Color(0x3d5cff), gateMix);
   core.material.opacity = .35 + arrival * .25 + Math.sin(time * 1.3) * .05;
   const camZ = camera.position.z;
   waves.forEach(w => {
    const ahead = camZ - w.z; // distance from camera to the portal
    w.line.visible = ahead > -2 && ahead < 70;
    if (!w.line.visible) return;
    shapeWave(w.line, w.radius * (1 + .04 * Math.sin(time * 2 + w.phase)), w.lobes, w.amp, time * w.speed, w.phase);
    w.line.position.set(0, 0, w.z); w.line.rotation.z = time * w.spin;
    w.line.material.opacity = Math.min(1, ahead / 6) * .8;
   });
   ripples.forEach((r, k) => {
    const cycle = (time * .22 + r.offset) % 1;
    r.line.visible = arrival > .02;
    if (!r.line.visible) return;
    shapeWave(r.line, 1.2 + cycle * 5.2, r.lobes, .06 + cycle * .12, time * 3, k);
    r.line.position.copy(centre); r.line.position.z -= 1.2;
    r.line.material.opacity = arrival * Math.sin(cycle * Math.PI) * .55;
   });
  }
 };
}

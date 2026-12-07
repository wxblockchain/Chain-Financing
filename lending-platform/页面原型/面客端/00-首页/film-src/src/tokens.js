import * as THREE from 'three';
import { marks } from './token-marks.js';
// Brand colours and marks drawn as each token's own face. `pos` is the resting place
// around the astronaut; sizes and depths differ on purpose for a layered composition.
const definitions = [
 { name: 'BTC', color: '#f7931a', size: 0.7, pos: [-2.0, 1.4, 0.6] },
 { name: 'ETH', color: '#627eea', size: 0.58, pos: [1.5, 2.1, -0.4] },
 { name: 'USDT', color: '#26a17b', size: 0.52, pos: [2.2, -1.55, 0.6] },
 { name: 'USDC', color: '#2775ca', size: 0.58, pos: [-2.3, -0.7, -0.2] },
 { name: 'XRP', color: '#23292f', size: 0.42, pos: [0.6, -2.3, 1.0] },
 { name: 'SOL', color: '#0c0c10', size: 0.42, pos: [-0.9, 2.5, -1.2] },
 { name: 'TRX', color: '#eb0029', size: 0.4, pos: [2.6, 1.25, -1.4] },
 { name: 'XAUT', color: '#f4f1ea', size: 0.5, pos: [-1.4, -2.2, 0.3] },
 { name: 'RLUSD', color: '#0a84ff', size: 0.38, pos: [-3.0, 0.6, -1.6] },
 { name: 'HSK', color: '#101114', size: 0.46, pos: [1.2, -1.0, 1.8] }
];
// Small far copies add a second layer of depth behind the main ring.
const echoes = [
 { name: 'ETH', size: .18, pos: [-3.4, 2.4, -4.5] }, { name: 'BTC', size: .2, pos: [3.3, -2.3, -5] },
 { name: 'SOL', size: .16, pos: [.2, 3.3, -5.5] }, { name: 'USDT', size: .17, pos: [-2.6, -2.9, -4.8] },
 { name: 'HSK', size: .15, pos: [3.6, 2.6, -6] }
];

const textures = {};
function faceTexture(name) {
 if (textures[name]) return textures[name];
 const c = document.createElement('canvas'); c.width = c.height = 512; const ctx = c.getContext('2d');
 ctx.save(); marks[name](ctx); ctx.restore();
 const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
 return (textures[name] = texture);
}

export function createTokens(parent) {
 for (const k in textures) delete textures[k]; // fresh textures per renderer
 // A closed lathed profile gives a thick, inflated disc with continuous round edges.
 const profile = [[0, -.2], [.18, -.205], [.38, -.195], [.5, -.16], [.57, -.09], [.59, 0], [.57, .09], [.5, .16], [.38, .195], [.18, .205], [0, .2]].map(([x, y]) => new THREE.Vector2(x, y));
 const geometry = new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(56), 64); geometry.rotateX(Math.PI / 2);
 const face = new THREE.PlaneGeometry(.9, .9);
 const colors = Object.fromEntries(definitions.map(d => [d.name, d.color]));
 const tokens = [...definitions, ...echoes].map((def, i) => {
  const color = colors[def.name];
  const group = new THREE.Group(); group.name = `token-${def.name}`; parent.add(group);
  const material = new THREE.MeshPhysicalMaterial({ color, metalness: .05, roughness: .22, clearcoat: .85, clearcoatRoughness: .14, transmission: .08, thickness: .55, ior: 1.42, attenuationColor: new THREE.Color(color), attenuationDistance: 1.4, envMapIntensity: .95 });
  group.add(new THREE.Mesh(geometry, material));
  const map = faceTexture(def.name);
  // The mark glows slightly so white and gold logos stay crisp under the glossy coat.
  const faceMat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .55, transparent: true, roughness: .27, metalness: .08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const front = new THREE.Mesh(face, faceMat); front.position.z = .213; group.add(front);
  const back = front.clone(); back.position.z = -.213; back.rotation.y = Math.PI; group.add(back);
  return { group, def, delay: Math.min(i, 9) * .045 + (i >= definitions.length ? .08 : 0), phase: i * 1.7 };
 });
 const end = new THREE.Vector3(), near = new THREE.Vector3(), start = new THREE.Vector3(), p = new THREE.Vector3();
 return {
  // arrival 0→1: tokens leave the deep centre, sweep close past the viewer, then settle smaller.
  update(time, arrival, mobile, centreX) {
   tokens.forEach(({ group, def, delay, phase }) => {
    const t = THREE.MathUtils.clamp((arrival - delay) / .46, 0, 1), e = 1 - Math.pow(1 - t, 3);
    group.visible = t > 0;
    const k = mobile ? .52 : 1;
    end.set(def.pos[0] * k + Math.sin(time * .35 + phase) * .14, def.pos[1] * k + Math.sin(time * .5 + phase) * .12, def.pos[2] + Math.cos(time * .3 + phase) * .15);
    start.set(-centreX + Math.sin(phase) * .4, Math.cos(phase) * .4, -64);
    near.set(end.x * 1.9 + Math.sign(end.x || 1) * .6, end.y * 1.7, 6.5);
    p.copy(start).multiplyScalar((1 - e) * (1 - e)).addScaledVector(near, 2 * (1 - e) * e).addScaledVector(end, e * e);
    group.position.copy(p);
    const swell = 1 + 1.1 * Math.sin(Math.PI * Math.min(1, e * 1.08));
    group.scale.setScalar(def.size * (mobile ? .62 : 1) * (t >= 1 ? 1 : swell));
    group.rotation.set(Math.sin(time * .3 + phase) * .2 + (1 - e) * 1.2, Math.sin(time * .24 + phase) * .45 + (1 - e) * 1.8, Math.sin(time * .2 + phase) * .14);
   });
  }
 };
}

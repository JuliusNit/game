// Gäste, Bedienung und Kunden im Café (cafeplatz.js). Sitzende Figuren in 24 Voxel/m mit angewinkelten Beinen.
// Alle festen Körperteile liegen in einem Mesh, nur der rechte Arm bewegt sich (reden, zur Tasse greifen).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VoxGrid, geometriesToGroup } from '../voxel.js';
import { buildPerson } from '../interiorRoom.js';

const E = 1 / 24, SITZ = 0.47, WEIT = 110;
const SHIRTS = [0xe74c3c, 0x3498db, 0xecf0f1, 0x9b59b6, 0x2ecc71, 0xf1c40f, 0x34495e, 0xe67e22, 0x1abc9c];
const PANTS = [0x2b2f36, 0x1f3a5f, 0x5d4037, 0x7f8c8d], HAIR = [0x3b2a1a, 0xd9a441, 0x111111, 0x7a4b2a, 0xb0b0b0], SKIN = [0xe0ac7e, 0x8d5524, 0xf1c27d, 0xc68642, 0xffdbac];

function beineSitzend(g, pants, shoes = 0x1b1b1d) {
  const { legL, legR } = g.userData.parts, pal = [null, { color: pants, jitter: 0.04 }, { color: shoes, jitter: 0.03 }];
  const v = new VoxGrid(4, 16, 15), hoch = Math.round(SITZ / E);        // Oberschenkel waagerecht auf dem Sitz, Unterschenkel senkrecht
  v.box(0, hoch, 0, 3, hoch + 3, 11, 1); v.box(0, 3, 8, 3, hoch, 11, 1); v.box(0, 0, 8, 3, 2, 13, 2);
  for (const [p, x] of [[legL, -5], [legR, 1]]) { p.removeFromParent(); const m = geometriesToGroup(v.mesh(pal, E, [0, 0, 0])); m.position.set(x * E, 18 * E - SITZ, -3 * E); g.add(m); }
}
export class CafeGaeste {
  constructor(scene, leute) {
    this.g = new THREE.Group(); this.g.name = 'cafegaeste'; this.arme = [];
    const teile = new Map(), nimm = (o) => o.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.clone().applyMatrix4(m.matrixWorld); let a = teile.get(m.material); if (!a) teile.set(m.material, (a = [])); a.push(q); });
    leute.forEach((l, i) => {
      const bar = l.rolle === 'barista', pants = PANTS[i % PANTS.length];
      const p = buildPerson({ shirt: bar ? 0xf2f2f2 : SHIRTS[i % SHIRTS.length], pants, hair: HAIR[(i * 3 + 1) % HAIR.length], skin: SKIN[(i * 2) % SKIN.length], ...(bar ? { pants: 0x2f5a3a, tie: 0x2f5a3a } : {}), ...(i % 6 === 4 ? { cap: 0x2e6fd8 } : {}) });
      const { armL, armR } = p.userData.parts;
      if (l.sitz) beineSitzend(p, pants);
      p.position.set(l.x, l.y - (l.sitz ? 18 * E - SITZ : 0), l.z); p.rotation.y = l.rot;
      const ruhe = l.sitz ? -0.95 : bar ? -0.75 : -0.15; armL.rotation.x = ruhe;
      armR.removeFromParent(); p.updateMatrixWorld(true); nimm(p);
      const halter = new THREE.Group(); halter.position.copy(p.position); halter.rotation.y = l.rot; armR.rotation.x = ruhe; halter.add(armR); this.g.add(halter);
      armR.traverse((m) => { if (m.isMesh) m.castShadow = false; });
      this.arme.push({ a: armR, ruhe, t: i * 2.7, hub: l.sitz ? 0.45 : bar ? 0.25 : 0.5 });
    });
    for (const [mat, geos] of teile) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; this.g.add(m); geos.forEach((q) => q.dispose()); }
    this.x = leute.reduce((s, l) => s + l.x, 0) / leute.length; this.z = leute.reduce((s, l) => s + l.z, 0) / leute.length;
    scene.add(this.g);
  }
  update(dt, p) {
    this.g.visible = Math.hypot(p.x - this.x, p.z - this.z) < WEIT;
    if (!this.g.visible) return;
    for (const q of this.arme) { q.t += dt; const w = Math.max(0, Math.sin(q.t * 0.8)); q.a.rotation.x = q.ruhe - q.hub * w * (0.75 + 0.25 * Math.sin(q.t * 5)); }
  }
}

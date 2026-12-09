// Hologramm rechts im Tuning: das ausgewählte Teil schwebt und dreht sich in einer eigenen Szene
// (wird über das Garagenbild gezeichnet, kann also nie durch Wände oder das Auto drehen).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { buildPartModel } from './partsModel.js';
import { NEONS, PAINTS } from './tuning.js';

const V = 0.0625;
const vox = (g, pal, c) => geometriesToGroup(g.mesh(pal, V, c || [-g.sx / 2 * V, 0, -g.sz / 2 * V]), { receiveShadow: false });

function coilover(item) {
  const g = new VoxGrid(10, 26, 10), c = 4.5;
  const spring = item.height < -0.07 ? 4 : item.height < 0 ? 5 : 3;
  const pal = [, { color: 0x2b2e33, jitter: 0.03 }, { color: 0xc4c8ce, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }, { color: 0x2e6fd8, jitter: 0.03 }, { color: 0xc0392b, jitter: 0.03 }, { color: 0xd4af37, jitter: 0.03 }];
  for (let y = 0; y < 26; y++) for (let x = 0; x < 10; x++) for (let z = 0; z < 10; z++) {
    const d = Math.hypot(x - c, z - c);
    if (y < 3 && d < 2.2) g.set(x, y, z, 1);                                      // Auge unten
    else if (y < 14 && d < 1.8) g.set(x, y, z, 1);                                // Dämpferrohr
    else if (y < 23 && d < 0.9) g.set(x, y, z, 2);                                // Kolbenstange
    if (y === 6 && d < 3.4) g.set(x, y, z, item.height < -0.07 ? 6 : 2);           // Federteller (Gewinde: gold)
    if (y >= 7 && y <= 21) { const a = Math.atan2(z - c, x - c), ph = ((a / (2 * Math.PI) + 0.5) * 3.5 + y / 4.3) % 1; if (Math.abs(d - 3.6) < 0.8 && ph < 0.45) g.set(x, y, z, spring); }
    if (y >= 22 && d < 3.6) g.set(x, y, z, 3);                                    // Domlager
  }
  return vox(g, pal);
}
function sprayCan(color) {
  const g = new VoxGrid(8, 18, 8), c = 3.5;
  const pal = [, { color, jitter: 0.02 }, { color: 0xc4c8ce, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }];
  for (let y = 0; y < 18; y++) for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) {
    const d = Math.hypot(x - c, z - c);
    if (y < 13 && d < 3.3) g.set(x, y, z, y < 1 || y === 12 ? 2 : 1);
    else if (y < 15 && d < 2.2) g.set(x, y, z, 2);
    else if (y < 17 && d < 1.2) g.set(x, y, z, 3);
  }
  return vox(g, pal);
}
function neonStrip(color) {
  const g = new VoxGrid(24, 3, 4);
  const pal = [, { color: 0x1c1d20, jitter: 0.02 }, { color, group: 'glow', jitter: 0 }];
  g.box(0, 1, 0, 23, 2, 3, 1); g.box(0, 0, 1, 23, 0, 2, 2);
  const m = vox(g, pal); m.rotation.x = 0.5; return m;
}
function lamp(item) {
  const g = new VoxGrid(10, 10, 6), c = 4.5;
  const pal = [, { color: 0x2b2e33, jitter: 0.03 }, { color: 0xc4c8ce, jitter: 0.03 }, { color: item.color, group: 'glow', jitter: 0 }, { color: 0xa2a3a5, jitter: 0.02, group: 'glass' }];
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) for (let z = 0; z < 6; z++) {
    const d = Math.hypot(x - c, y - c);
    if (d > 4.8) continue;
    if (z === 5) g.set(x, y, z, 4); else if (z === 4) { if (d < 1.6) g.set(x, y, z, 3); } else if (z >= 2) { if (d > 3.6) g.set(x, y, z, 2); } else g.set(x, y, z, 1);
  }
  return vox(g, pal);
}
function wing(item) {
  const g = new VoxGrid(28, 10, 8);
  const pal = [, { color: 0x26282c, jitter: 0.16 }];
  if (item.wing) { g.box(0, 7, 1, 27, 8, 6, 1); g.box(5, 0, 3, 6, 6, 4, 1); g.box(21, 0, 3, 22, 6, 4, 1); g.box(0, 5, 0, 0, 9, 7, 1); g.box(27, 5, 0, 27, 9, 7, 1); }
  else if (item.lip) { g.box(0, 0, 0, 27, 1, 5, 1); g.box(2, 2, 0, 25, 2, 1, 1); }
  else return null;
  return vox(g, pal);
}

export function buildHoloPart(k, item, st, model) {
  if (k === 'paint') return sprayCan(PAINTS[item].color);
  if (k === 'neon') return neonStrip(NEONS[item]);
  if (k === 'suspension') return buildPartModel(k, item, st) || coilover(item); // Federn in ihrer Farbe
  if (k === 'lights') return item.underglow ? (() => { const gg = new THREE.Group(); const a = lamp(item); a.position.y = 0.25; gg.add(a); const b = neonStrip(NEONS[st.neonIdx ?? 0] ?? 0x00e5ff); gg.add(b); return gg; })() : lamp(item);
  if (k === 'wing') return wing(item);
  if (k === 'front') return item.front ? wing({ lip: true }) : null;
  if ((k === 'rims' || k === 'tires') && model) { const w = model.wheels.find((w) => w.front) || model.wheels[0]; const s = w.spin.clone(); const g = new THREE.Group(); s.rotation.set(0, Math.PI / 2, 0); s.position.y = 0.45; g.add(s); return g; }
  if (k === 'kit') return model && item.kit ? model.group.clone(true) : null; // ganzes Auto mit dem Set als Hologramm (Kopie, das Garagen-Auto bleibt stehen)
  if (k === 'hood') { if (item.off || !model?.hood) return null; const h = model.hood.pivot.children[0].clone(); const g = new THREE.Group(); const box = new THREE.Box3().setFromObject(h); const c = box.getCenter(new THREE.Vector3()); h.position.sub(c); h.position.y += (box.max.y - box.min.y) / 2; g.add(h); return g; }
  return buildPartModel(k, item, st);
}

// Startwinkel je Teil (Kamera schaut von +z): Felgen/Reifen frontal auf die Felgenseite,
// Auspuff von hinten auf die Endrohre, sonst leicht schräg von vorne. LEAD: Start 20° davor, damit
// die Direktansicht erst kurz nach dem Start kommt (Drehung läuft mit +y)
const LEAD = 20 * Math.PI / 180;
const HOLO_START = { default: 0.5, rims: Math.PI - LEAD, tires: Math.PI - LEAD, exhaust: Math.PI - LEAD };

export class Holo {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
    this.scene.add(new THREE.HemisphereLight(0xdff4ff, 0x203040, 1.4));
    const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 3); this.scene.add(d);
    const rim = new THREE.DirectionalLight(0x6fe3ff, 1.4); rim.position.set(-3, 1, -2); this.scene.add(rim);
    this.spin = new THREE.Group(); this.scene.add(this.spin);
    // Projektor: leuchtender Ring + Lichtkegel
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; this.scene.add(ring);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 1.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    cone.position.y = 0.6; cone.visible = false; this.scene.add(cone);
    this.base = ring; this.obj = null; this.t = 0; this.fitR = 0.5;
  }
  // k = Teil-Art: Drehung startet bei jedem neuen Teil neu, in der Ansicht, in der man es am besten sieht
  set(obj, k) {
    this.spin.clear(); this.obj = obj;
    this.spin.rotation.y = HOLO_START[k] ?? HOLO_START.default; this.t = 0;
    if (!obj) return;
    // auf eine Kugel einpassen: beim Drehen ragt nie etwas aus dem Bild
    const sph = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
    obj.scale.multiplyScalar(0.5 / Math.max(sph.radius, 0.01));
    const s2 = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
    obj.position.sub(s2.center);
    this.spin.add(obj);
  }
  update(dt) { this.t += dt; this.spin.rotation.y += dt * 0.7; this.spin.position.y = Math.sin(this.t * 1.6) * 0.04; }
  render(renderer, x, y, w, h) {
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    // Abstand so, dass die Kugel (r = 0,5 + Schweben) in Breite und Höhe ganz reinpasst, mit Rand
    const vf = this.camera.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * this.camera.aspect), r = 0.58;
    const dist = r / Math.sin(Math.min(vf, hf)) * 1.08;
    this.camera.position.set(0, dist * 0.28, dist * 0.96); this.camera.lookAt(0, 0, 0);
    renderer.setScissorTest(true); renderer.setScissor(x, y, w, h); renderer.setViewport(x, y, w, h);
    renderer.autoClear = false; renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = true; renderer.setScissorTest(false);
  }
}

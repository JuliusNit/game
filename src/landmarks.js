// Feine Sehenswürdigkeiten und Bauteile (16 Voxel/m = 0,0625 m): Statue auf dem Hafenplatz,
// Brunnen-Fontäne, Bahnhofsuhr, Tragseile/Hänger/Versteifungsträger der Hängebrücke,
// Pfeilerköpfe unter dem Highway, Schilderbrücken vor den Ausfahrten.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, geometriesToGroup, hash3 } from './voxel.js';
import { GROUND, riverX, riverHalf, pathAt } from './geo.js';
import { Instanced } from './props.js';
import { FONT } from './pixelfont.js';

const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, ...extra });
pal(1, 0x5e9a80, { jitter: 0.1 });   // Bronze mit Patina
pal(2, 0x467a63, { jitter: 0.1 });
pal(3, 0x7fb59b, { jitter: 0.08 });
pal(4, 0xffc040, { group: 'glow', jitter: 0.1 });
pal(5, 0x2f8fd0, { group: 'water', jitter: 0.15 });
pal(6, 0xbfe4f5, { group: 'water', jitter: 0.1 });
pal(7, 0xf2f0e8, { jitter: 0.02 });  // Zifferblatt
pal(8, 0x1d1f22, { jitter: 0.02 });
pal(9, 0x2f7d4a, { jitter: 0.03 });  // Schild grün
pal(10, 0xf2f2ee, { jitter: 0.0 });  // Schrift weiß
pal(11, 0x8e959c, { jitter: 0.04 }); // Stahl
pal(12, 0x5a6168, { jitter: 0.04 });

const F = 0.0625;

// Stadtgründer-Statue: Mantel, erhobener Arm mit Fahne, Schriftrolle
function statueModel() {
  const g = new VoxGrid(40, 100, 30);
  const cx = 20, cz = 15;
  const disc = (y, r, id, fold = true) => {
    for (let x = 0; x < 40; x++) for (let z = 0; z < 30; z++) {
      const d = Math.hypot(x + 0.5 - cx, (z + 0.5 - cz) * 1.2);
      if (d < r) g.set(x, y, z, fold && (Math.floor(Math.atan2(z - cz, x - cx) * 5) & 1) && d > r - 1.5 ? 2 : id);
    }
  };
  for (let y = 0; y < 50; y++) disc(y, 9 - y * 0.06, 1);            // Mantel
  for (let y = 0; y < 3; y++) for (const sx of [-4, 3]) g.box(cx + sx, y, cz - 7, cx + sx + 2, y + 1, cz - 4, 2); // Schuhspitzen
  for (let y = 50; y < 66; y++) disc(y, 6.4 - Math.max(0, y - 60) * 0.25, 1, false); // Oberkörper
  for (let y = 64; y < 68; y++) disc(y, 2.6, 3, false);               // Hals
  for (let y = 67; y < 79; y++) disc(y, 4.4 - Math.abs(y - 72.5) * 0.18, 3, false); // Kopf
  for (let y = 76; y < 80; y++) disc(y, 4.6 - (y - 76) * 0.6, 2, false); // Haar
  // rechter Arm erhoben mit Fahnenstange
  for (let i = 0; i < 22; i++) g.box(cx + 6 + Math.floor(i * 0.25), 60 + i, cz - 1, cx + 8 + Math.floor(i * 0.25), 61 + i, cz + 1, 1);
  g.box(cx + 10, 40, cz, cx + 11, 99, cz + 1, 2);                   // Stange
  for (let y = 84; y < 98; y++) for (let x = 12; x < 22 + Math.floor((y - 84) * 0.2); x++) g.set(cx + x - 1, y, cz, (x + y) % 5 ? 1 : 3); // Fahne
  // linker Arm mit Schriftrolle
  for (let i = 0; i < 14; i++) g.box(cx - 8 - Math.floor(i * 0.12), 62 - i, cz - 1, cx - 6 - Math.floor(i * 0.12), 63 - i, cz + 1, 1);
  g.box(cx - 11, 44, cz - 4, cx - 8, 50, cz + 3, 3);
  return g.mesh(PAL, F, [-cx * F, 0, -cz * F]);
}
function sprayModel() {
  const g = new VoxGrid(64, 48, 64);
  for (let y = 0; y < 46; y++) g.box(31, y, 31, 32, y, 32, y > 40 ? 6 : 5);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    for (let t = 0; t < 1; t += 0.02) {
      const r = 3 + t * 22, y = 30 + Math.sin(t * Math.PI) * 10 - t * 26;
      if (y < 0) break;
      g.set(32 + Math.cos(a) * r, y, 32 + Math.sin(a) * r, t > 0.8 ? 6 : 5);
    }
  }
  return g.mesh(PAL, F, [-32 * F, 0, -32 * F], false);
}
function clockModel() {
  const g = new VoxGrid(26, 26, 2);
  for (let x = 0; x < 26; x++) for (let y = 0; y < 26; y++) {
    const d = Math.hypot(x - 12.5, y - 12.5);
    if (d < 12.5) g.set(x, y, 0, d > 11.3 ? 8 : 7);
    const a = Math.atan2(y - 12.5, x - 12.5);
    if (d > 9 && d < 11 && Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) > 0.42) g.set(x, y, 1, 8);
  }
  for (let i = 0; i < 9; i++) g.set(12 + Math.round(i * 0.2), 13 + i, 1, 8); // Stundenzeiger
  for (let i = 0; i < 11; i++) g.set(13 + i, 12, 1, 8);                       // Minutenzeiger
  return g.mesh(PAL, F, [-13 * F, -13 * F, 0]);
}
// Schilderbrücke über den Highway (Schild über den rechten Spuren), 16 Voxel/m:
// Fachwerk-Stützen, zwei Gurte mit Diagonalen, grünes Schild mit Rand, 3D-Schrift „AUSFAHRT“ und Pfeil.
function gantryModel() {
  const S = F, W = 328;
  const g = new VoxGrid(W, 132, 12);
  for (const x0 of [0, W - 6]) {
    g.box(x0, 0, 0, x0 + 5, 1, 11, 12);                                  // Fußplatte
    g.box(x0, 2, 2, x0 + 1, 128, 3, 11); g.box(x0 + 4, 2, 2, x0 + 5, 128, 3, 11); // zwei Stiele
    for (let y = 4; y < 124; y += 8) for (let i = 0; i < 4; i++) g.set(x0 + 1 + i, y + i, 2, 11); // Diagonalen
  }
  g.box(0, 116, 1, W - 1, 119, 4, 12); g.box(0, 126, 1, W - 1, 129, 4, 12); // Gurte
  for (let x = 4; x < W - 4; x += 12) for (let i = 0; i < 6; i++) { g.set(x + i, 120 + i, 2, 11); g.set(x + 11 - i, 120 + i, 3, 11); } // Fachwerk
  const x0 = W / 2 + 20, x1 = W / 2 + 150;
  g.box(x0, 80, 5, x1, 115, 6, 9);                                          // Schildtafel
  g.box(x0, 80, 7, x1, 81, 7, 10); g.box(x0, 114, 7, x1, 115, 7, 10); g.box(x0, 80, 7, x0 + 1, 115, 7, 10); g.box(x1 - 1, 80, 7, x1, 115, 7, 10);
  for (const x of [x0 + 10, x1 - 10]) g.box(x, 112, 4, x + 1, 119, 4, 12); // Halter
  let cx = x0 + 6;
  for (const ch of 'AUSFAHRT') { const m = FONT[ch]; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (m[r][c] === '1') g.box(cx + c * 2, 106 - r * 2, 7, cx + c * 2 + 1, 107 - r * 2, 7, 10); cx += 12; }
  // Pfeil schräg nach rechts unten
  for (let i = 0; i < 14; i++) g.box(x1 - 22 + i, 98 - i, 7, x1 - 20 + i, 99 - i, 7, 10);
  g.box(x1 - 10, 84, 7, x1 - 6, 89, 7, 10); g.box(x1 - 16, 84, 7, x1 - 6, 86, 7, 10);
  return g.greedy(PAL, S, [-W / 2 * S, 0, -6 * S]);
}

export const __lmModels = { gantry: gantryModel };
export class Landmarks {
  constructor(scene, world) {
    const add = (geos, x, y, z, rot = 0) => { const g = geometriesToGroup(geos); g.position.set(x, y, z); g.rotation.y = rot; scene.add(g); return g; };
    for (const m of world.monuments) {
      if (m.type === 'statue') add(statueModel(), m.x, m.y, m.z, Math.PI);
      if (m.type === 'fountain') add(sprayModel(), m.x, m.y, m.z, 0);
      if (m.type === 'clock') { const c = clockModel(); add(c, m.x, m.y + 0.5, m.z + 0.02, 0); add(c, m.x, m.y + 0.5, m.z - 5.02, Math.PI); add(c, m.x + 2.52, m.y + 0.5, m.z - 2.5, Math.PI / 2); add(c, m.x - 2.52, m.y + 0.5, m.z - 2.5, -Math.PI / 2); }
    }
    // ---------- Hängebrücke ----------
    const steel = new THREE.MeshLambertMaterial({ color: 0x9aa3ab });
    const darkSteel = new THREE.MeshLambertMaterial({ color: 0x5d666e });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const bars = [], girders = [], anchors = [];
    const seg = (list, a, b, t) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
      m.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(t, L, t));
      list.push(m);
    };
    const bb = world.bigBridge;
    if (bb) {
      const [t0, t1] = bb.towers, top = bb.top - 0.5, low = GROUND + 2.6;
      const xm = (t0 + t1) / 2, hs = (t1 - t0) / 2;
      const rh = riverHalf(bb.z), bank = rh + 1.5; // Seitenfelder enden an der Kaimauer
      const a0 = bb.rx - bank, a1 = bb.rx + bank;
      const cableY = (x) => {
        if (x >= t0 && x <= t1) return low + (top - low) * ((x - xm) / hs) ** 2;
        const [ta, aa] = x < t0 ? [t0, a0] : [t1, a1];
        const t = (x - ta) / (aa - ta);
        return top + (GROUND + 2.6 - top) * t - 1.2 * Math.sin(Math.PI * t);
      };
      for (const cz of [bb.z - 12, bb.z + 12]) {
        let prev = null;
        for (let x = a0; x <= a1 + 0.01; x += 1) {
          const p = [x, cableY(x), cz];
          if (prev) seg(bars, prev, p, 0.42);
          prev = p;
          const xi = Math.round(x);
          if (xi % 3 === 0 && p[1] > GROUND + 1.2 && Math.abs(x - bb.rx) < rh - 1 && Math.abs(x - t0) > 1.2 && Math.abs(x - t1) > 1.2) seg(bars, [x, GROUND - 0.2, cz], [x, p[1], cz], 0.1);
        }
        // Versteifungsträger entlang der Fahrbahn
        const m = new THREE.Matrix4().compose(new THREE.Vector3((a0 + a1) / 2, GROUND - 1.2, cz + (cz < bb.z ? 0.6 : -0.6)), new THREE.Quaternion(), new THREE.Vector3(a1 - a0, 2, 1.2));
        girders.push(m);
      }
      // Ankerblöcke der Tragseile auf der Kaimauer
      for (const cz of [bb.z - 12, bb.z + 12]) for (const ax of [a0, a1]) anchors.push(new THREE.Matrix4().compose(new THREE.Vector3(ax + (ax < bb.rx ? -0.6 : 0.6), GROUND + 1.2, cz), new THREE.Quaternion(), new THREE.Vector3(2.2, 2.8, 1.6)));
    }
    // ---------- Pfeilerköpfe unter dem Highway ----------
    for (const p of world.piers || []) {
      const h = Math.max(0.6, p.top - p.y);
      girders.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + h / 2, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.ang), new THREE.Vector3(p.w - 2, h, 2.2)));
    }
    const concrete = new THREE.MeshLambertMaterial({ color: 0xaaa79f });
    const mkInst = (list, mat) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(box, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = true; im.receiveShadow = true;
      scene.add(im);
    };
    mkInst(bars, steel);
    mkInst(girders.slice(0, bb ? 2 : 0), darkSteel);
    mkInst(girders.slice(bb ? 2 : 0), concrete);
    mkInst(anchors, concrete);
    // ---------- Schilderbrücken vor den Ausfahrten ----------
    const hw = world.hwPath, gm = [];
    for (const r of world.ramps) {
      if (!r.exit) continue;
      const along = r.dir;
      const g = pathAt(hw, r.hwA - along * 40); // vor dem Verzögerungsstreifen
      if (!world.deckAt(g.x, g.z)) continue;
      // Fahrtrichtung along: rechte Seite ist +n bei along=+1
      const fx = g.tx * along, fz = g.tz * along;
      const rot = Math.atan2(-fx, -fz); // Schild schaut dem Verkehr entgegen
      gm.push(new THREE.Matrix4().compose(new THREE.Vector3(g.x, g.y, g.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(along > 0 ? 1 : -1, 1, 1)));
    }
    if (gm.length) new Instanced(scene, gantryModel(), gm.length).set(gm);
  }
}

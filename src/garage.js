// Garage: Voxel-Raum mit fester Kamera. Einrichtung hängt vom Spielstand ab.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { NEONS } from './tuning.js';

const GX = 26, GY = 11, GZ = 22, S = 0.5;
const OFF = [-GX / 2 * S, -S, -GZ / 2 * S + 1];

export class Garage {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0f12);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    this.camera.position.set(0, 4.6, 10.5);
    this.camera.lookAt(0, 1.2, 0);
    this.room = null;
    this.lights = new THREE.Group();
    this.scene.add(this.lights);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    this.carSlot = new THREE.Group();
    this.carSlot.rotation.y = -0.6;
    this.scene.add(this.carSlot);
    this.time = 0;
  }

  build(state) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => o.geometry?.dispose()); }
    this.lights.clear();
    const d = state.decor;
    const neon = NEONS[state.neon];
    const pal = [];
    const set = (id, color, extra = {}) => (pal[id] = { color, ...extra });
    // IDs
    set(1, 0x8e4b36, { jitter: 0.12 }); // Backstein
    set(2, 0x6b6660, { jitter: 0.05 }); // Fuge
    set(3, 0x9a9a96, { jitter: 0.06 }); // Putz
    set(4, 0xe9e9e6, { jitter: 0.03 }); // weiß
    set(5, 0xc0392b, { jitter: 0.03 }); // Rennstreifen
    set(6, 0x7b7d7f, { jitter: 0.12 }); // Beton
    set(7, 0x5b5d5f, { jitter: 0.1 });  // Riss
    set(8, 0xd5d5d0, { jitter: 0.04 }); set(9, 0xa9aaa6, { jitter: 0.04 }); // Fliesen
    set(10, 0x2c2f33, { jitter: 0.02 }); set(11, 0xf1c40f, { jitter: 0.02 }); // Epoxid + Linie
    set(12, 0x111111, { jitter: 0.02 }); set(13, 0xf5f5f5, { jitter: 0.02 }); // Schachbrett
    set(14, 0xfff3c4, { group: 'glow', jitter: 0 }); // Lampe
    set(15, neon, { group: 'glow', jitter: 0 });     // RGB-Streifen
    set(16, 0x7a5230, { jitter: 0.08 }); // Holz
    set(17, 0x9da3a8, { jitter: 0.06 }); // Metall
    set(18, 0xb22222, { jitter: 0.05 }); // rot lackiert
    set(19, 0x5a3b28, { jitter: 0.1 });  // alte Couch
    set(20, 0x1d1d1f, { jitter: 0.05 }); // Leder
    set(21, 0x2b2b2b, { jitter: 0.05 }); // Gummi/Hanteln
    set(22, 0x3355aa, { jitter: 0.05 }); // Bank-Polster
    set(23, 0x8a1c1c, { jitter: 0.05 }); // Boxsack
    set(24, 0x26282b, { jitter: 0.05 }); // Decke
    set(25, 0x4a4d52, { jitter: 0.04 }); // Tor
    // Poster-Farben
    const posterCols = [0xe74c3c, 0xf39c12, 0x2ecc71, 0x3498db, 0x9b59b6, 0xecf0f1, 0x1abc9c, 0x111111];
    posterCols.forEach((c, i) => set(30 + i, c, { jitter: 0.02 }));

    const g = new VoxGrid(GX, GY, GZ);
    // Boden
    for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) {
      let id = 6;
      if (d.floor === 0) id = hash3(x, 1, z) < 0.08 ? 7 : 6;
      if (d.floor === 1) id = ((x >> 1) + (z >> 1)) % 2 ? 8 : 9;
      if (d.floor === 2) id = (x === 2 || x === GX - 3 || z === 2) ? 11 : 10;
      if (d.floor === 3) id = ((x >> 1) + (z >> 1)) % 2 ? 12 : 13;
      g.set(x, 0, z, id);
    }
    // Wände (hinten z=0, links x=0, rechts x=GX-1), Decke
    const wallId = (a, y) => {
      if (d.walls === 0) return ((y % 2 === 0 ? a % 4 === 0 : (a + 2) % 4 === 0)) ? 2 : 1;
      if (d.walls === 1) return 3;
      return y === 4 ? 5 : 4;
    };
    for (let y = 1; y < GY; y++) {
      for (let x = 0; x < GX; x++) g.set(x, y, 0, wallId(x, y));
      for (let z = 0; z < GZ; z++) { g.set(0, y, z, wallId(z, y)); g.set(GX - 1, y, z, wallId(z, y)); }
    }
    for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) g.set(x, GY - 1, z, 24);
    // Rolltor in der Rückwand
    g.box(8, 1, 0, 17, 7, 0, 25);
    for (let y = 1; y <= 7; y += 2) g.box(8, y, 0, 17, y, 0, 17);

    // Licht
    if (d.light === 0) {
      g.box(12, GY - 2, 10, 13, GY - 2, 11, 14);
      const p = new THREE.PointLight(0xffd59a, 14, 18, 1.4); p.position.set(0, 4.0, 1.5); this.lights.add(p);
    } else if (d.light === 1) {
      for (const z of [5, 11, 17]) g.box(6, GY - 2, z, 19, GY - 2, z, 14);
      const p = new THREE.PointLight(0xf2f7ff, 26, 22, 1.2); p.position.set(0, 4.2, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(0xf2f7ff, 12, 18, 1.2); p2.position.set(0, 4.2, -3.5); this.lights.add(p2);
    } else {
      for (let x = 4; x < GX - 4; x += 4) for (const z of [5, 10, 15]) g.box(x, GY - 2, z, x + 1, GY - 2, z + 1, 14);
      for (let z = 1; z < GZ; z++) { g.set(1, 1, z, 15); g.set(GX - 2, 1, z, 15); }
      for (let x = 1; x < GX - 1; x++) g.set(x, 1, 1, 15);
      const p = new THREE.PointLight(0xffffff, 34, 24, 1.1); p.position.set(0, 4.3, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(neon, 10, 12, 1.5); p2.position.set(0, 0.6, -2); this.lights.add(p2);
    }
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, d.light === 0 ? 0.25 : 0.55);
    this.lights.add(hemi);

    // Poster (Pixelbilder an der Rückwand / linken Wand)
    const poster = (px, py, pz, axis, seed) => {
      const bg = 30 + Math.floor(hash3(seed, 1, 1) * 8);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) {
        let id = bg;
        // simples Auto-Motiv
        if (b === 1 && a > 0 && a < 4) id = 30 + ((bg - 30 + 3) % 8);
        if (b === 2 && a > 0 && a < 3) id = 30 + ((bg - 30 + 3) % 8);
        if (b === 0 && (a === 1 || a === 3)) id = 37;
        if (b === 4 && hash3(seed, a, 2) < 0.5) id = 35;
        if (axis === 'z') g.set(px + a, py + b, pz, id); else g.set(px, py + b, pz + a, id);
      }
    };
    if (d.poster >= 1) poster(19, 4, 1, 'z', 3);
    if (d.poster >= 2) { poster(3, 4, 1, 'z', 7); poster(1, 4, 6, 'x', 11); poster(GX - 2, 4, 12, 'x', 19); }

    // Werkstatt (links hinten) – Werkzeugstufe
    g.box(1, 1, 2, 2, 2, 8, 16);                 // Werkbank
    g.set(2, 3, 3, 17); g.set(2, 3, 5, 18); g.set(2, 3, 7, 17);
    if (d.tool >= 1) {
      g.box(1, 4, 2, 1, 7, 8, 16);                // Lochwand
      for (let z = 2; z <= 8; z += 2) for (let y = 4; y <= 7; y += 2) g.set(2, y, z, hash3(z, y, 3) < 0.5 ? 17 : 18);
      g.box(4, 1, 1, 5, 3, 2, 18);                // Werkzeugwagen
      g.box(4, 2, 1, 5, 2, 2, 17);
    }
    if (d.tool >= 2) {
      // Hebebühnen-Säulen neben dem Auto
      g.box(6, 1, 10, 6, 8, 10, 18); g.box(19, 1, 10, 19, 8, 10, 18);
      g.box(5, 1, 10, 7, 1, 10, 17); g.box(18, 1, 10, 20, 1, 10, 17);
      // Kompressor + Reifenregal
      g.box(GX - 4, 1, 1, GX - 2, 3, 2, 18);
      for (let y = 1; y < 7; y += 2) g.box(GX - 5, y, 1, GX - 5, y + 1, 3, 21);
    }
    // Sofa (rechte Wand vorne)
    if (d.sofa === 1) { g.box(GX - 3, 1, 13, GX - 2, 2, 19, 19); g.box(GX - 2, 3, 13, GX - 2, 3, 19, 19); }
    if (d.sofa === 2) {
      g.box(GX - 3, 1, 12, GX - 2, 1, 19, 20); g.box(GX - 2, 2, 12, GX - 2, 3, 19, 20);
      g.box(GX - 3, 2, 12, GX - 3, 2, 12, 20); g.box(GX - 3, 2, 19, GX - 3, 2, 19, 20);
      g.box(GX - 6, 1, 14, GX - 5, 1, 17, 16);
    }
    // Gym (linke Wand vorne)
    if (d.gym >= 1) {
      g.box(2, 1, 14, 3, 1, 18, 22); g.set(2, 1, 15, 21); g.set(3, 2, 12, 21); g.set(3, 1, 12, 21);
      g.box(1, 1, 20, 2, 1, 20, 21);
    }
    if (d.gym >= 2) {
      g.box(1, 1, 11, 1, 6, 11, 17); g.box(4, 1, 11, 4, 6, 11, 17); g.box(1, 5, 11, 4, 5, 11, 21);
      g.box(5, 2, 19, 6, 6, 20, 23); g.box(5, 7, 19, 5, GY - 2, 19, 17);
    }

    this.room = geometriesToGroup(g.mesh(pal, S, OFF), { castShadow: false });
    this.scene.add(this.room);
  }

  setCar(model) {
    this.carSlot.clear();
    if (model) { this.carSlot.add(model.group); model.group.position.set(0, 0, 0.4); }
  }

  update(dt) {
    this.time += dt;
    // Auto dreht sich langsam hin und her (wie auf einer Präsentation)
    this.carSlot.rotation.y = -0.6 + Math.sin(this.time * 0.25) * 0.35;
  }
}

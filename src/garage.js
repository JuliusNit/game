// Garage: Voxel-Raum mit fester Kamera. Einrichtung hängt vom Spielstand ab.
// Raum und Möbel in 0,0625-m-Voxeln – exakt die Auflösung des Spielerautos.
// Die Möbel sind in Grob-Koordinaten (0,125 m) angelegt und werden mit box()/set()
// verdoppelt; Boden, Wände, Poster, Zylinder und Kleinteile sind direkt fein (fb/fs).
import * as THREE from 'three';
import { VoxGrid, meshVoxels, geometriesToGroup, hash3 } from './voxel.js';
import { NEONS } from './tuning.js';
import { buildLift } from './lift.js';

const F = 0.0625;                              // = VS des Spielerautos
const GX = 104, GY = 44, GZ = 88;               // 13 × 5,5 × 11 m
const OFF = [-GX * F, -8 * F, -GZ * F + 1];    // Bodenoberkante bei y = 0 (Gitter ist 2× so groß)
// Innenraum: x 4..99, y ab 4, z ab 4 (Rückwand bei z < 4)
const X0 = 4, X1 = GX - 5, Y0 = 4, Y1 = GY - 5, Z0 = 4;
const WHEEL_YAW = 0.55;   // Felgen-Ansicht: Kamera so weit vor der Felgenachse (weiter links im Bild, man sieht auch die Front)
const CAR_Z = 0.3, LIFT_H = 1.35;               // Stellplatz (Mitte Radstand) und Höhe der hochgefahrenen Bühne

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
    this.scene.add(this.carSlot);
    this.time = 0;
    this.model = null; this.lift = null; this.anim = null;
    this.carZ = CAR_Z; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.hoodE = 0; this.hoodT = 0; this.trunkE = 0; this.trunkT = 0; this.gateE = 0; this.shiftE = 0; this.shiftT = 0; this.steerE = 1;
    this.view = 'home'; this.uYaw = this.uYawT = 0; this.uPitch = this.uPitchT = 0; this.uZoom = this.uZoomT = 1;
    const p0 = this.viewPose('home'); this.camPos = p0.pos.clone(); this.camLook = p0.look.clone();
    this.buildGate();
  }

  build(state) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => o.geometry?.dispose()); }
    this.lights.clear();
    const d = state.decor;
    const neon = NEONS[state.neon];
    const pal = [];
    const set = (id, color, extra = {}) => (pal[id] = { color, ...extra });
    set(1, 0x8e4b36, { jitter: 0.1 }); set(26, 0x7a3f2e, { jitter: 0.1 }); set(27, 0xa05a40, { jitter: 0.1 }); // Backstein
    set(2, 0x6b6660, { jitter: 0.05 }); // Fuge
    set(3, 0x9a9a96, { jitter: 0.06 }); // Putz
    set(4, 0xe9e9e6, { jitter: 0.03 }); // weiß
    set(5, 0xc0392b, { jitter: 0.03 }); // Rennstreifen
    set(6, 0x7b7d7f, { jitter: 0.1 });  // Beton
    set(7, 0x55575a, { jitter: 0.08 }); // Riss
    set(28, 0x3d3a36, { jitter: 0.1 }); // Ölfleck
    set(8, 0xd5d5d0, { jitter: 0.04 }); set(9, 0xa9aaa6, { jitter: 0.04 }); // Fliesen
    set(10, 0x2c2f33, { jitter: 0.02 }); set(11, 0xf1c40f, { jitter: 0.02 }); // Epoxid + Linie
    set(12, 0x111111, { jitter: 0.02 }); set(13, 0xf5f5f5, { jitter: 0.02 }); // Schachbrett
    set(14, 0xfff3c4, { group: 'glow', jitter: 0 }); // Lampe
    set(15, neon, { group: 'glow', jitter: 0 });     // RGB-Streifen
    set(16, 0x7a5230, { jitter: 0.08 }); set(29, 0x5e3e24, { jitter: 0.08 }); // Holz hell / dunkel
    set(17, 0x9da3a8, { jitter: 0.05 }); // Metall
    set(39, 0x55595e, { jitter: 0.05 }); // Metall dunkel
    set(18, 0xb22222, { jitter: 0.04 }); // rot lackiert
    set(19, 0x6b4630, { jitter: 0.08 }); set(40, 0x5a3b28, { jitter: 0.08 }); // alte Couch
    set(20, 0x1d1d1f, { jitter: 0.04 }); set(41, 0x2c2c30, { jitter: 0.04 }); // Leder
    set(21, 0x2b2b2b, { jitter: 0.05 }); // Gummi/Reifen
    set(22, 0x3355aa, { jitter: 0.05 }); // Bank-Polster
    set(23, 0x8a1c1c, { jitter: 0.05 }); // Boxsack
    set(24, 0x26282b, { jitter: 0.05 }); // Decke
    set(25, 0x4a4d52, { jitter: 0.03 }); // Tor
    set(42, 0xe8a33a, { jitter: 0.03 }); // Gelb (Hebebühne, Griffe)
    set(43, 0x2a5d8f, { jitter: 0.05 }); // blaues Fass
    set(44, 0xdddddd, { jitter: 0.02 }); // Tasse / Manometer
    set(45, 0x1a1a1a, { jitter: 0.02 }); // Lochwand-Loch / Kabel
    const posterCols = [0xe74c3c, 0xf39c12, 0x2ecc71, 0x3498db, 0x9b59b6, 0xecf0f1, 0x1abc9c, 0x111111];
    posterCols.forEach((c, i) => set(30 + i, c, { jitter: 0.02 }));

    const g = new VoxGrid(GX * 2, GY * 2, GZ * 2);
    // fein (0,0625 m)
    const fb = (a, b, c, d2, e, f, v) => g.box(a, b, c, d2, e, f, v);
    const fs = (x, y, z, v) => g.set(x, y, z, v);
    // grob (0,125 m) → 2×2×2 feine Voxel
    const box = (a, b, c, d2, e, f, v) => g.box(a * 2, b * 2, c * 2, d2 * 2 + 1, e * 2 + 1, f * 2 + 1, v);
    const cset = (x, y, z, v) => box(x, y, z, x, y, z, v);
    // Zylinder: Mittelpunkt/Radius in Grob-Einheiten, gerastert fein (runder)
    const cylY = (cx, cz, r, y0, y1, v, rin = -1) => { // stehender Zylinder (optional Ring)
      const C = cx * 2, Z = cz * 2, R = r * 2, RI = rin * 2;
      for (let x = Math.floor(C - R); x <= C + R; x++) for (let z = Math.floor(Z - R); z <= Z + R; z++) {
        const dd = Math.hypot(x + 0.5 - C, z + 0.5 - Z);
        if (dd <= R && dd > RI) for (let y = y0 * 2; y <= y1 * 2 + 1; y++) g.set(x, y, z, v);
      }
    };
    const cylX = (cy, cz, r, x0, x1, v) => { // liegender Zylinder entlang X
      const C = cy * 2, Z = cz * 2, R = r * 2;
      for (let y = Math.floor(C - R); y <= C + R; y++) for (let z = Math.floor(Z - R); z <= Z + R; z++) {
        if (Math.hypot(y + 0.5 - C, z + 0.5 - Z) <= R) for (let x = x0 * 2; x <= x1 * 2 + 1; x++) g.set(x, y, z, v);
      }
    };

    // --- Boden (fein: Fugen 1 Voxel = 6 cm) ---
    for (let x = 0; x < GX * 2; x++) for (let z = 0; z < GZ * 2; z++) {
      let id = 6;
      if (d.floor === 0) {
        if (x % 64 === 0 || z % 64 === 0) id = 7;                       // Dehnfugen
        const crack = Math.abs(Math.sin(x * 0.105 + 1.3) * 10 + 60 + Math.sin(x * 0.7) * 1.2 - z) < 0.6 && x > 100 && x < 160;
        if (crack) id = 7;
        const oil = Math.hypot(x - 112, (z - 80) * 1.3) < 12 + hash3(x >> 1, 2, z >> 1) * 4;
        if (oil && hash3(x, 3, z) < 0.85) id = 28;
        else if (Math.hypot(x - 126, z - 70) < 3 || Math.hypot(x - 100, z - 92) < 2) id = 28; // Tropfen
      }
      if (d.floor === 1) id = (x % 12 === 0 || z % 12 === 0) ? 9 : 8;    // Fliesen 75 cm mit Fuge
      if (d.floor === 2) id = ((x >= 16 && x <= 18) || (x >= 189 && x <= 191) || (z >= 16 && z <= 18)) ? 11 : 10;
      if (d.floor === 3) id = ((x >> 3) + (z >> 3)) % 2 ? 12 : 13;
      fb(x, Y0 * 2 - 2, z, x, Y0 * 2 - 1, z, id);
    }

    // --- Wände (hinten, links, rechts) + Decke, fein: Ziegel 31 × 12 cm mit 6-cm-Fugen ---
    const wallId = (a, y) => {
      const yy = y - Y0 * 2;
      if (d.walls === 0) {
        const row = Math.floor(yy / 3);
        if (yy % 3 === 2) return 2;                                     // Lagerfuge
        const sh = row % 2 ? 3 : 0;
        if ((a + sh) % 6 === 5) return 2;                               // Stoßfuge
        const n = hash3(Math.floor((a + sh) / 6), row, 5);
        return n < 0.33 ? 1 : n < 0.66 ? 26 : 27;
      }
      if (d.walls === 1) return hash3(a >> 1, y >> 1, 9) < 0.08 ? 7 : 3; // Putz mit Flecken
      if (y >= 34 && y <= 37) return 5;
      if (y === 32 || y === 39) return 20;
      if (y < Y0 * 2 + 3) return 39;                                    // Sockelleiste
      return 4;
    };
    const IX0 = X0 * 2, IX1 = X1 * 2 + 1, IZ0 = Z0 * 2;
    for (let y = Y0 * 2; y < GY * 2; y++) {
      for (let x = 0; x < GX * 2; x++) fb(x, y, IZ0 - 2, x, y, IZ0 - 1, wallId(x, y));
      for (let z = 0; z < GZ * 2; z++) { const w = wallId(z, y); fb(IX0 - 2, y, z, IX0 - 1, y, z, w); fb(IX1 + 1, y, z, IX1 + 2, y, z, w); }
    }
    fb(0, Y1 * 2 + 2, 0, GX * 2 - 1, Y1 * 2 + 3, GZ * 2 - 1, 24);
    for (let x = 12; x < GX; x += 24) {                                 // Deckenträger als I-Profil
      fb(x * 2, Y1 * 2 - 2, IZ0, x * 2 + 3, Y1 * 2 - 2, GZ * 2 - 1, 39);
      fb(x * 2 + 1, Y1 * 2 - 1, IZ0, x * 2 + 2, Y1 * 2 + 1, GZ * 2 - 1, 39);
      fb(x * 2, Y1 * 2 + 1, IZ0, x * 2 + 3, Y1 * 2 + 1, GZ * 2 - 1, 39);
      for (let z = IZ0 + 6; z < GZ * 2; z += 24) fs(x * 2 + 1, Y1 * 2 - 3, z, 17); // Nieten
    }

    // --- Rolltor in der Rückwand ---
    fb(64, Y0 * 2, IZ0 - 2, 143, 63, IZ0 + 1, 0);                        // Toröffnung (Rolltor ist ein eigenes, bewegliches Teil)
    box(30, Y0, Z0, 31, 33, Z0 + 1, 39); box(72, Y0, Z0, 73, 33, Z0 + 1, 39); // Führungsschienen
    box(30, 32, Z0, 73, 35, Z0 + 2, 39);                                // Wickelkasten

    // --- Licht ---
    if (d.light === 0) {
      fb(65, 68, 89, 65, Y1 * 2 + 1, 89, 45);                           // Kabel (seitlich, damit die offene Haube frei ist)
      box(31, 34, 43, 33, 35, 45, 39);                                  // Fassung
      box(31, 32, 43, 33, 33, 45, 14);                                  // Glühbirne
      const p = new THREE.PointLight(0xffd59a, 14, 18, 1.4); p.position.set(-2.4, 3.9, 1.0); this.lights.add(p);
      const p2 = new THREE.PointLight(0xffd59a, 6, 12, 1.4); p2.position.set(1.5, 3.6, 3.5); this.lights.add(p2);
    } else if (d.light === 1) {
      for (const z of [20, 44, 68]) {
        box(24, Y1 - 1, z - 1, 79, Y1 - 1, z + 1, 17);                  // Gehäuse
        fb(50, Y1 * 2 - 3, z * 2, 157, Y1 * 2 - 3, z * 2 + 1, 14);      // Röhre (fein)
        fb(73, Y1 * 2, z * 2, 73, Y1 * 2 + 1, z * 2, 45); fb(135, Y1 * 2, z * 2, 135, Y1 * 2 + 1, z * 2, 45); // Aufhängung
      }
      const p = new THREE.PointLight(0xf2f7ff, 26, 22, 1.2); p.position.set(0, 4.2, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(0xf2f7ff, 12, 18, 1.2); p2.position.set(0, 4.2, -3.5); this.lights.add(p2);
    } else {
      for (let x = 16; x < GX - 16; x += 16) for (const z of [20, 40, 60]) {
        box(x - 1, Y1, z - 1, x + 6, Y1, z + 6, 39);                    // Rahmen
        fb(x * 2, Y1 * 2 - 1, z * 2, x * 2 + 11, Y1 * 2 - 1, z * 2 + 11, 14); // LED-Panel
        fb(x * 2 + 5, Y1 * 2 - 1, z * 2, x * 2 + 6, Y1 * 2 - 1, z * 2 + 11, 17); fb(x * 2, Y1 * 2 - 1, z * 2 + 5, x * 2 + 11, Y1 * 2 - 1, z * 2 + 6, 17); // Raster
      }
      fb(IX0, Y0 * 2 + 3, IZ0, IX0, Y0 * 2 + 3, GZ * 2 - 1, 15); fb(IX1, Y0 * 2 + 3, IZ0, IX1, Y0 * 2 + 3, GZ * 2 - 1, 15); // RGB-Streifen fein
      fb(IX0, Y0 * 2 + 3, IZ0, IX1, Y0 * 2 + 3, IZ0, 15);
      const p = new THREE.PointLight(0xffffff, 34, 24, 1.1); p.position.set(0, 4.3, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(neon, 10, 12, 1.5); p2.position.set(0, 0.6, -2); this.lights.add(p2);
    }
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, d.light === 0 ? 0.25 : 0.55);
    this.lights.add(hemi);

    // --- Poster: 32 × 40 feine Pixel (2 × 2,5 m), Auto-Motiv mit Schriftzug und Rahmen ---
    const poster = (px, py, pz, axis, seed) => {
      const bg = 30 + Math.floor(hash3(seed, 1, 1) * 7);
      const car = 30 + ((bg - 30 + 3) % 7), wheel = 37, text = bg === 35 ? 37 : 35;
      const W = 32, Hh = 40;
      const inCar = (a, b) => {                                          // Seitenansicht mit runder Haube
        if (b >= 10 && b <= 15 && a >= 4 && a <= 27) return !(b === 15 && (a < 6 || a > 25));
        if (b >= 16 && b <= 20) { const l = 10 + (b - 16), r = 22 - (b - 16) * 0.6; return a >= l && a <= r; }
        return false;
      };
      for (let a = 0; a < W; a++) for (let b = 0; b < Hh; b++) {
        let id = bg;
        if (a === 0 || a === W - 1 || b === 0 || b === Hh - 1) id = 37;  // Rahmen
        else if (Math.hypot(a - 9.5, b - 9.5) < 3.2 || Math.hypot(a - 22.5, b - 9.5) < 3.2) id = Math.hypot(a - 9.5, b - 9.5) < 1.2 || Math.hypot(a - 22.5, b - 9.5) < 1.2 ? 35 : wheel; // Räder + Felge
        else if (inCar(a, b)) id = (b === 18 || b === 19) && a >= 13 && a <= 20 ? 35 : car; // Karosserie + Fenster
        else if (b === 13 && a === 26) id = 31;                         // Scheinwerfer
        else if (b === 13 && a === 5) id = 30;                          // Rücklicht
        else if (b >= 27 && b <= 33 && a >= 5 && a <= 26 && (a % 4 !== 3) && hash3(seed, a, b >> 1) < 0.62) id = text; // Schrift
        else if (b >= 4 && b <= 5) id = 36 === bg ? 37 : 36;            // Straße
        else if (b === 3 && a % 6 < 3) id = 35;                         // Mittelstreifen
        else if (b > 22 && hash3(seed, a, b) < 0.015) id = 35;          // Sterne
        if (axis === 'z') fs(px + a, py + b, pz, id); else fs(px, py + b, pz + a, id);
      }
    };
    if (d.poster >= 1) poster(152, 32, IZ0, 'z', 3);
    if (d.poster >= 2) { poster(20, 32, IZ0, 'z', 7); poster(IX0, 32, 48, 'x', 11); poster(IX1, 32, 96, 'x', 19); }

    // --- Werkstatt (links hinten) – Werkzeugstufe ---
    // Werkbank: Holzplatte, Beine, Ablage, Schubladen, Schraubstock
    box(4, 11, 8, 11, 12, 35, 16);
    for (const z of [8, 35]) for (const x of [4, 11]) box(x, Y0, z, x, 10, z, 39);
    box(4, 6, 8, 11, 6, 35, 29);                                        // Ablage
    for (let z = 12; z <= 30; z += 6) { box(11, 8, z, 11, 10, z + 4, 29); box(12, 9, z + 1, 12, 9, z + 3, 17); } // Schubladen + Griffe
    box(8, 13, 12, 10, 14, 15, 39); box(11, 13, 13, 12, 13, 14, 17);    // Schraubstock
    box(6, 13, 22, 9, 13, 22, 18); box(6, 13, 23, 6, 14, 23, 39);       // Hammer
    box(7, 13, 28, 7, 13, 32, 42); box(7, 13, 26, 7, 13, 27, 17);       // Schraubendreher
    if (d.tool >= 1) {
      box(4, 16, 8, 4, 30, 35, 16);                                     // Lochwand
      for (let y = 33; y <= 60; y += 2) for (let z = 17; z <= 70; z += 2) fs(10, y, z, 45); // Lochraster (fein)
      for (let i = 0; i < 6; i++) {                                     // Schraubenschlüssel, nach Größe
        const z = 10 + i * 2, len = 3 + i;
        box(5, 27 - len, z, 5, 27, z, 17); box(5, 27 - len - 1, z, 5, 27 - len - 1, z + 1, 17);
      }
      box(5, 22, 24, 5, 27, 24, 29); box(5, 26, 23, 5, 27, 26, 39);     // Hammer
      box(5, 19, 28, 5, 26, 33, 17); box(5, 19, 28, 5, 26, 28, 29);     // Säge
      box(5, 18, 29, 5, 18, 33, 39);
      // Werkzeugwagen mit Schubladen, Griffen, Rollen
      box(16, 6, 4, 25, 16, 11, 18);
      for (let y = 8; y <= 15; y += 2) { box(16, y, 12, 25, y, 12, 39); box(19, y + 1, 12, 22, y + 1, 12, 17); }
      box(16, 17, 4, 25, 17, 11, 17); box(15, 17, 4, 15, 18, 11, 17);   // Deckel + Schiebegriff
      for (const x of [17, 24]) for (const z of [5, 10]) box(x, Y0, z, x, 5, z, 21);
    }
    if (d.tool >= 2) {
      // Kompressor: liegender Kessel, Motor, Manometer, Räder
      cylX(10, 9, 3.5, 86, 98, 18);
      box(88, 14, 7, 92, 17, 11, 39); box(93, 15, 8, 95, 16, 10, 17);
      box(96, 14, 9, 96, 15, 10, 44);
      for (const x of [87, 97]) box(x, Y0, 6, x, 6, 6, 21);
      // Reifenstapel
      for (let i = 0; i < 4; i++) cylY(84, 20, 4.5, Y0 + i * 3, Y0 + i * 3 + 2, 21, 2);
      // Ölfass
      cylY(96, 22, 3, Y0, 14, 43); cylY(96, 22, 3, 15, 15, 39); cylY(96, 22, 3, 9, 9, 39);
    }

    // --- Sofa (rechte Wand vorne) ---
    if (d.sofa === 1) {                                                 // alte Couch mit Kissen
      box(90, 6, 52, 99, 8, 79, 19);
      for (let z = 52; z <= 79; z += 9) box(90, 9, z + 1, 97, 9, z + 7, 40); // Sitzkissen
      box(97, 9, 52, 99, 16, 79, 19);                                   // Lehne
      box(90, 6, 50, 99, 11, 51, 40); box(90, 6, 80, 99, 11, 81, 40);   // Armlehnen
      for (const z of [51, 80]) for (const x of [90, 98]) cset(x, Y0 + 1, z, 29), cset(x, Y0, z, 29);
    }
    if (d.sofa === 2) {                                                 // Ledersofa + Couchtisch
      box(90, 6, 48, 99, 8, 79, 20);
      for (let z = 48; z <= 79; z += 8) box(90, 9, z, 96, 9, z + 6, 41);
      box(97, 9, 48, 99, 17, 79, 20);
      for (let y = 10; y <= 16; y += 3) box(96, y, 48, 96, y, 79, 41);  // Steppnähte
      box(88, 6, 46, 99, 12, 47, 20); box(88, 6, 80, 99, 12, 81, 20);
      for (const z of [47, 80]) box(89, Y0, z, 89, 5, z, 17);
      box(76, 9, 56, 85, 9, 71, 29);                                    // Tischplatte
      for (const x of [77, 84]) for (const z of [57, 70]) box(x, Y0, z, x, 8, z, 39);
      box(79, 10, 60, 80, 11, 61, 44); box(82, 10, 64, 84, 10, 68, 32); // Tasse + Zeitschrift
    }

    // --- Gym (linke Wand vorne) ---
    if (d.gym >= 1) {
      box(8, 9, 56, 15, 10, 75, 22);                                    // Polster
      for (const z of [58, 73]) { box(11, Y0, z, 12, 8, z, 39); box(9, Y0, z, 14, Y0, z, 39); }
      const dumbbell = (x, z) => { box(x, Y0 + 1, z, x + 5, Y0 + 1, z, 39); box(x, Y0, z - 1, x, Y0 + 2, z + 1, 21); box(x + 5, Y0, z - 1, x + 5, Y0 + 2, z + 1, 21); };
      dumbbell(18, 60); dumbbell(18, 64);
      box(4, Y0, 80, 11, Y0, 87, 21);                                   // Matte
    }
    if (d.gym >= 2) {
      for (const x of [4, 18]) { box(x, Y0, 44, x + 1, 27, 47, 17); box(x - 1, Y0, 43, x + 2, Y0, 48, 39); } // Rack
      for (let y = 10; y <= 24; y += 3) { cset(6, y, 45, 42); cset(17, y, 45, 42); } // Ablagestifte
      box(2, 23, 45, 21, 23, 45, 39);                                   // Langhantel
      for (const x of [2, 3, 20, 21]) box(x, 20, 43, x, 26, 47, 21);    // Scheiben
      cylY(30, 80, 3, 10, 26, 23);                                      // Boxsack
      cylY(30, 80, 3, 26, 26, 20); cylY(30, 80, 3, 10, 10, 20);
      box(30, 27, 80, 30, Y1, 80, 39);                                  // Kette
    }

    // Außenseiten von Wänden/Decke/Boden sieht die Kamera nie: Alles außerhalb des Raums gilt
    // beim Meshen als massiv, so entstehen dort keine Flächen.
    const RX0 = IX0 - 2, RX1 = IX1 + 2, RY0 = Y0 * 2 - 2, RY1 = Y1 * 2 + 3, RZ0 = IZ0 - 2;
    const get = (x, y, z) => (x < RX0 || x > RX1 || y < RY0 || y > RY1 || z < RZ0 || z >= GZ * 2) ? (z >= GZ * 2 ? 0 : 6) : g.get(x, y, z);
    const geos = meshVoxels({ x0: RX0, y0: RY0, z0: RZ0, x1: RX1 + 1, y1: RY1 + 1, z1: GZ * 2, get, palette: pal, scale: F, offset: OFF });
    this.room = geometriesToGroup(geos, { castShadow: false });
    this.scene.add(this.room);
  }

  // ---------- Rolltor, Hebebühne, Auto, Kamera ----------
  buildGate() {
    // Rolltor in der Rückwand: Lamellen in 16 Voxeln/m, rollt nach oben in den Wickelkasten
    const g = new VoxGrid(GX * 2, GY * 2, 12), IZ0 = Z0 * 2;
    const pal = [, { color: 0x4a4d52, jitter: 0.03 }, { color: 0x9da3a8, jitter: 0.05 }, { color: 0xe8a33a, jitter: 0.03 }, { color: 0x1a1a1a, jitter: 0.02 }];
    for (let y = Y0 * 2; y <= 63; y++) for (let x = 64; x <= 143; x++) { g.set(x, y, IZ0 - 2, 1); if ((y - Y0 * 2) % 3 === 0) g.set(x, y, IZ0 - 1, 2); }
    for (let x = 100; x <= 107; x++) g.set(x, 13, IZ0, 3); g.set(100, 12, IZ0, 3); g.set(107, 12, IZ0, 3); // Griff
    for (let x = 102; x <= 105; x++) for (let y = 9; y <= 10; y++) g.set(x, y, IZ0 - 1, 2); g.set(103, 9, IZ0, 4); // Schloss
    const top = 64 * F + OFF[1];
    this.gate = new THREE.Group(); this.gate.position.y = top;
    const m = geometriesToGroup(g.mesh(pal, F, OFF), { castShadow: false }); m.position.y = -top;
    this.gate.add(m); this.scene.add(this.gate);
    // Draußen: Hof mit Asphalt (Pixel-Textur 16 px/m) und Abendlicht, sichtbar wenn das Tor offen ist
    const M = 20, cv = document.createElement('canvas'); cv.width = cv.height = M * 16;
    const cx = cv.getContext('2d');
    for (let y = 0; y < M * 16; y++) for (let x = 0; x < M * 16; x++) { const n = ((x * 73856093) ^ (y * 19349663)) >>> 0, v = 74 + (n % 12); cx.fillStyle = `rgb(${v},${v + 1},${v + 3})`; cx.fillRect(x, y, 1, 1); }
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(M, M), new THREE.MeshLambertMaterial({ map: tex }));
    yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.0, Z0 * 2 * F + OFF[2] - M / 2 - 0.15);
    this.scene.add(yard);
    const sky = new THREE.PointLight(0xffd6a0, 70, 18, 1.2); sky.position.set(0, 3.4, -9); this.scene.add(sky);
  }

  setCar(model) {
    if (this.model) this.model.group.removeFromParent();
    this.model = model;
    if (!model) return;
    this.carSlot.add(model.group);
    if (!this.lift || Math.abs(this.lift.W - model.dims.W) > 0.01) {
      if (this.lift) this.lift.group.removeFromParent();
      this.lift = buildLift(model.dims.W);
      this.lift.group.position.z = CAR_Z;
      this.scene.add(this.lift.group);
    }
    if (model.hood) model.hood.set(this.hoodE);
    if (model.trunk) model.trunk.set(this.trunkE);
    this.place();
  }

  // Auto auf die Bühne setzen: Teller heben die Karosserie an der Unterkante an
  place() {
    const m = this.model; if (!m) return;
    const rideH = m.body.position.y, low = Math.min(0.12, rideH - 0.02), h = low + (LIFT_H - low) * this.liftE;
    this.lift.setHeight(h); this.lift.setSwing(this.swingE);
    m.group.position.set(0, Math.max(0, h - rideH), this.carZ - (m.dims.front + m.dims.rear) / 2);
    m.group.rotation.set(0, 0, 0); m.body.rotation.set(0, 0, 0); // immer gerade (keine Fahrtrichtung/Neigung aus der Stadt)
  }

  // Kamera-Ansichten relativ zum Auto
  // focus: Kamera zielt auf das echte Teil im gebauten Auto ('wheel', 'nitro', 'exhaust'), sonst feste Ansicht
  setView(name, focus = null) { if (name !== this.view || focus !== this.focus) { this.uYawT = 0; this.uPitchT = 0; this.uZoomT = 1; } this.view = name; this.focus = focus; }
  // Blick aufs Teil: wird jedes Bild neu aus dem Modell gerechnet, folgt also Auswahl (anderer Auspuff), Bühne und Lenkung
  focusPose() {
    const m = this.model; if (!m || !this.focus) return null;
    m.group.updateMatrixWorld(true);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (this.focus === 'wheel' || this.focus === 'fender') {
      // rechtes Vorderrad, Kamera auf der Achse der Felge (mit Lenkeinschlag), etwas von vorn: Felge mittig im Bild
      const w = m.wheels.filter((x) => x.front).sort((a, b) => b.pivot.position.x - a.pivot.position.x)[0]; if (!w) return null;
      const c = w.pivot.getWorldPosition(V3(0, 0, 0)), q = w.pivot.getWorldQuaternion(new THREE.Quaternion());
      const n = V3(1, 0, 0).applyQuaternion(q); n.y = 0; n.normalize();
      const a = Math.atan2(n.z, n.x) + WHEEL_YAW, far = this.focus === 'fender' ? 2.3 : 1.45;
      return { pos: V3(c.x + Math.cos(a) * far, c.y + 0.16 * far, c.z + Math.sin(a) * far), look: c };
    }
    if (this.focus === 'nitro') {
      if (!m.nitroAt) return null;
      const c = m.body.localToWorld(V3(...m.nitroAt)), back = Math.sign(c.z - CAR_Z) || -1;
      return { pos: V3(c.x + 0.9, c.y + 2.0, c.z + back * 1.25), look: c };   // schräg von oben ins offene Kofferraumfach
    }
    if (this.focus === 'exhaust') {
      const t = m.exOut; if (!t || !t.length) return null;
      const c = V3(0, 0, 0), d = V3(0, 0, 0);
      for (const [x, y, z, ux, uy, uz] of t) { c.add(V3(x, y, z)); d.add(V3(ux, uy, uz)); }
      c.multiplyScalar(1 / t.length); d.normalize();
      let spread = 0; for (const [x, y, z] of t) spread = Math.max(spread, c.distanceTo(V3(x, y, z)));
      // Endrohre von außen ansehen: in Austrittsrichtung, nach rechts/oben gekippt, zum Fahrzeugende hin (Heck oder Haube)
      const end = Math.sign(c.z) || -1, off = V3(d.x + 0.65, c.y > 0.7 ? 0.8 : 0.45, d.z * 0.6 + 0.8 * end).normalize(); // hohe Rohre (Haube, Hochrohre) etwas von oben
      if (d.y > 0.6) c.y -= 0.25;   // Hochrohre: Mitte des Rohrs statt nur die Öffnung
      const far = Math.min(3.4, 1.9 + spread * 1.2);
      const look = m.group.localToWorld(c.clone());
      return { pos: look.clone().addScaledVector(off, far), look };
    }
    return null;
  }
  // Finger/Maus: Kamera um den Blickpunkt drehen, zwei Finger/Mausrad = Zoom (weich, bleibt bis zur nächsten Ansicht)
  orbitBy(dx, dy) { this.uYawT -= dx * 0.008; this.uPitchT = Math.max(-0.5, Math.min(0.9, this.uPitchT + dy * 0.005)); }
  zoomBy(f) { this.uZoomT = Math.max(0.45, Math.min(1.8, this.uZoomT * f)); }
  viewPose(name) {
    const m = this.model, H = Math.max(0, (LIFT_H - (m ? m.body.position.y : 0.2)) * this.liftE);
    const d = m ? m.dims : { L: 4.4, W: 1.8, front: 2.2, rear: -2.2 }, fz = CAR_Z + (d.front - d.rear) / 2, rz = CAR_Z - (d.front - d.rear) / 2;
    const rearEngine = m && m.hood && m.hood.dir > 0;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const fp = name === this.view && this.focusPose(); if (fp) return fp;
    switch (name) {
      case 'home': return { pos: V3(3.4, 2.6, 7.2), look: V3(-0.2, 0.8, CAR_Z) };
      case 'over': return { pos: V3(3.7, H + 1.8, CAR_Z + 4.5), look: V3(0, H + 0.5, CAR_Z) };
      case 'engine': return rearEngine
        ? { pos: V3(0.9, H + 2.5, rz - 2.3), look: V3(0, H + 0.5, rz + 0.9) }
        : { pos: V3(0.9, H + 2.5, fz + 2.3), look: V3(0, H + 0.5, fz - 0.9) };
      case 'front': return { pos: V3(1.7, H + 1.3, fz + 3.4), look: V3(0, H + 0.5, fz - 0.3) };
      case 'wheel': return { pos: V3(d.W / 2 + 1.7, H + 0.55, fz + 0.55), look: V3(d.W / 2 - 0.1, H + 0.36, fz - 1.05) };
      case 'side': return { pos: V3(5.2, H + 0.7, CAR_Z), look: V3(0, H + 0.4, CAR_Z) };
      case 'under': return { pos: V3(3.1, 0.45, CAR_Z + 4.0), look: V3(0, H + 0.1, CAR_Z) };
      // Kofferraum von oben (Nitro ohne Flaschen): gegenüber vom Motor
      case 'trunk': return rearEngine
        ? { pos: V3(0.9, H + 2.4, fz + 1.4), look: V3(0, H + 0.7, fz - 0.7) }
        : { pos: V3(0.9, H + 2.4, rz - 1.4), look: V3(0, H + 0.7, rz + 0.7) };
      case 'rear': return { pos: V3(2.3, Math.max(0.5, H - 0.25), rz - 1.45), look: V3(0, H + 0.15, rz + 0.7) };
      default: return this.viewPose('home');
    }
  }

  // Kamerafahrt mit gedämpfter Feder (weich an, weich aus); Position läuft auf einem Bogen ums Auto, nie quer hindurch
  glide(p, dt) {
    if (!this.cv) this.cv = { a: 0, r: 0, y: 0 };
    const v = this.cv, T = 0.42, om = 2 / T, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const damp = (cur, tgt, key) => { const ch = cur - tgt, tmp = (v[key] + om * ch) * dt; v[key] = (v[key] - om * tmp) * ex; return tgt + (ch + tmp) * ex; };
    const cyl = (q) => [Math.atan2(q.x, q.z - CAR_Z), Math.hypot(q.x, q.z - CAR_Z)];
    let [a0, r0] = cyl(this.camPos); const [a1, r1] = cyl(p.pos);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = damp(a0, a0 + da, 'a'), r = Math.max(1.2, damp(r0, r1, 'r')), y = damp(this.camPos.y, p.pos.y, 'y');
    this.camPos.set(Math.sin(a) * r, y, CAR_Z + Math.cos(a) * r);
    for (const c of ['x', 'y', 'z']) { const key = 'l' + c; v[key] = v[key] || 0; this.camLook[c] = damp(this.camLook[c], p.look[c], key); }
  }
  // Einfahren (Ladebild): Tor auf, Auto fährt vorwärts auf die Bühne, Tor zu
  // Räder stehen dabei gerade (kein Einschlag), damit das Auto nicht schräg wirkt; erst auf dem Stand schlagen sie zur Schau ein
  playEnter(done) { this.anim = { kind: 'enter', t: 0, done }; this.carZ = -9; this.liftE = 0; this.liftT = 0; this.swingE = 0; this.gateE = 1; this.steerE = 0; this.view = 'home'; if (this.model) for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = 0; }
  // Ohne Animation direkt auf den Stand (Spielstart, Neustart nach Tod): nie draußen vor dem Tor stehen lassen
  parkNow() { this.anim = null; this.carZ = CAR_Z; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.gateE = 0; this.steerE = 1; this.place(); }
  // Rausfahren: Arme weg, Tor auf, Auto rollt rückwärts raus
  playLeave(done) { this.anim = { kind: 'leave', t: 0, done }; this.liftT = 0; this.hoodT = 0; this.trunkT = 0; this.view = 'home'; }
  skipAnim() { if (!this.anim) return; this.anim.t = 99; }

  update(dt) {
    this.time += dt;
    const k = 1 - Math.exp(-dt * 3.2), ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
    const a = this.anim;
    if (a) {
      a.t += dt;
      let roll = 0;
      if (a.kind === 'enter') {
        const T = a.t;
        this.gateE = T < 2.9 ? 1 : 1 - ease(cl((T - 2.9) / 1.1));
        const u = ease(cl((T - 0.3) / 2.6)), z = -9 + (CAR_Z + 9) * u;
        roll = z - this.carZ; this.carZ = z;
        this.swingE = ease(cl((T - 3.3) / 0.8));
        if (T > 4.3) { this.carZ = CAR_Z; this.anim = null; this.swingE = 1; this.gateE = 0; a.done && a.done(); }
      } else {
        const T = a.t;
        const down = this.liftE > 0.01;
        if (down) { this.liftE = Math.max(0, this.liftE - dt * 0.9); a.t = 0; }
        else {
          this.swingE = 1 - ease(cl(T / 0.7));
          this.gateE = ease(cl((T - 0.5) / 1.1));
          const u = ease(cl((T - 1.4) / 2.4)), z = CAR_Z + (-9 - CAR_Z) * u;
          roll = z - this.carZ; this.carZ = z;
          if (T > 3.9) { this.anim = null; a.done && a.done(); }
        }
      }
      if (this.model && roll) for (const w of this.model.wheels) w.spin.rotation.x += roll / 0.33;
      if (this.anim && this.anim.kind === 'leave') this.steerE = Math.max(0, this.steerE - dt * 2.5);
    } else {
      this.liftE += (this.liftT - this.liftE) * Math.min(1, dt * 0.9) + Math.sign(this.liftT - this.liftE) * Math.min(Math.abs(this.liftT - this.liftE), dt * 0.25);
    }
    // Lenkeinschlag der Vorderräder: beim Fahren gerade, erst auf dem Stand zur Schau eingeschlagen
    if (this.model) {
      if (!this.anim || (this.anim.kind === 'enter' && this.carZ >= CAR_Z - 0.01)) this.steerE = Math.min(1, this.steerE + dt * 1.2);
      // Felgen-Ansicht: Rad zur Kamera hin einschlagen, damit man von vorn-links genau auf die Felge schaut
      this.stSign = (this.stSign ?? 1) + (((this.focus === 'wheel' || this.focus === 'fender') && this.view === 'wheel' ? -1 : 1) - (this.stSign ?? 1)) * Math.min(1, dt * 3);
      const st = Math.min(0.35, this.model.steerVis ?? 0.35) * ease(cl(this.steerE)) * this.stSign;
      for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = st;
    }
    this.hoodE += (this.hoodT - this.hoodE) * Math.min(1, dt * 2.5);
    if (this.model?.hood) this.model.hood.set(ease(cl(this.hoodE)));
    this.trunkE += (this.trunkT - this.trunkE) * Math.min(1, dt * 2.5);   // Kofferraum (Nitro)
    if (this.model?.trunk) this.model.trunk.set(ease(cl(this.trunkE)));
    if (this.gate) this.gate.scale.y = Math.max(0.02, 1 - this.gateE * 0.98);
    this.place();
    // Kamera gleitet weich zur gewünschten Ansicht, nie Sprünge
    const p = this.viewPose(this.view);
    this.uYaw += (this.uYawT - this.uYaw) * k * 2; this.uPitch += (this.uPitchT - this.uPitch) * k * 2; this.uZoom += (this.uZoomT - this.uZoom) * k * 2;
    if (Math.abs(this.uYaw) > 1e-4 || Math.abs(this.uPitch) > 1e-4 || Math.abs(this.uZoom - 1) > 1e-4) {
      const v = p.pos.clone().sub(p.look), d = v.length() * this.uZoom;
      const yaw = Math.atan2(v.x, v.z) + this.uYaw, pit = Math.max(-0.35, Math.min(1.35, Math.asin(Math.max(-1, Math.min(1, v.y / v.length()))) + this.uPitch));
      p.pos.set(p.look.x + Math.sin(yaw) * Math.cos(pit) * d, Math.max(0.25, p.look.y + Math.sin(pit) * d), p.look.z + Math.cos(yaw) * Math.cos(pit) * d);
      p.pos.set(Math.max(-5.7, Math.min(5.7, p.pos.x)), Math.min(4.6, p.pos.y), Math.max(-3.7, Math.min(11, p.pos.z))); // in der Garage bleiben
    }
    this.glide(p, dt);
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    // Bild nach rechts versetzen, damit das Auto links steht und rechts Platz fürs Hologramm ist
    this.shiftE += (this.shiftT - this.shiftE) * k;
    const W = this.vw || 1280, Hh = this.vh || 720;
    if (this.shiftE > 0.002) this.camera.setViewOffset(W, Hh, W * 0.17 * this.shiftE, 0, W, Hh); else this.camera.clearViewOffset();
  }
}

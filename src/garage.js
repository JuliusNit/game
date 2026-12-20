// Garage: Voxel-Raum mit fester Kamera. Einrichtung hängt vom Spielstand ab.
// Raum und Möbel in 24 Voxeln/m (0,0417 m) – so fein wie die Karosserie des Spielerautos.
// Alle Möbel sind in echten Metermaßen angelegt (Weltkoordinaten) und werden auf das Raster gelegt.
import * as THREE from 'three';
import { VoxGrid, meshVoxels, geometriesToGroup, hash3 } from './voxel.js';
import { NEONS } from './tuning.js';
import { buildLift } from './lift.js';
import { SHELL_PAL, shellWall, shellExtras } from './immobilien.js';

const VPM = 24, F = 1 / VPM;                    // 24 Voxel/m wie die Karosserie
const OX = -6.25, OY = -0.25, OZ = -4.25;       // Gitter-Ursprung in m
const NX = 300, NY = 120, NZ = 258;             // 12,5 × 5 × 10,75 m
// Innenraum: x −6..6 m, Boden y = 0, Decke y = 4,5 m, Rückwand innen z = −4 m, vorne offen bis z = 6,5 m
const RX_IN0 = -6, RX_IN1 = 6, RZ_IN0 = -4, CEIL = 4.5;
const GATE_W = 3.0, GATE_H = 2.75;              // Rolltor-Öffnung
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

  // style: Innenausbau der Immobilie (immobilien.js): 'start' = Wände aus der Einrichtung, sonst Haus/Fabrik/Lagerhaus
  build(state, style = this.style || 'start') {
    this.style = style;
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
    for (const [k, v] of Object.entries(SHELL_PAL)) pal[k] = v;

    const g = new VoxGrid(NX, NY, NZ);
    // Werkzeuge in Metern (Weltkoordinaten), gerastert auf 24 Voxel/m
    const I = (m, o) => Math.round((m - o) * VPM);
    const mb = (x0, y0, z0, x1, y1, z1, v) => {                       // Quader [x0,x1) × [y0,y1) × [z0,z1)
      const xa = I(Math.min(x0, x1), OX), xb = Math.max(xa, I(Math.max(x0, x1), OX) - 1);
      const ya = I(Math.min(y0, y1), OY), yb = Math.max(ya, I(Math.max(y0, y1), OY) - 1);
      const za = I(Math.min(z0, z1), OZ), zb = Math.max(za, I(Math.max(z0, z1), OZ) - 1);
      g.box(xa, ya, za, xb, yb, zb, v);
    };
    const cylY = (cx, cz, r, y0, y1, v, rin = -1) => {               // stehender Zylinder (optional Ring)
      const ya = I(y0, OY), yb = Math.max(ya, I(y1, OY) - 1);
      for (let x = I(cx - r, OX) - 1; x <= I(cx + r, OX) + 1; x++) for (let z = I(cz - r, OZ) - 1; z <= I(cz + r, OZ) + 1; z++) {
        const dd = Math.hypot((x + 0.5) / VPM + OX - cx, (z + 0.5) / VPM + OZ - cz);
        if (dd <= r && dd > rin) for (let y = ya; y <= yb; y++) g.set(x, y, z, v);
      }
    };
    const cylX = (cy, cz, r, x0, x1, v, rin = -1) => {               // liegender Zylinder entlang X
      const xa = I(x0, OX), xb = Math.max(xa, I(x1, OX) - 1);
      for (let y = I(cy - r, OY) - 1; y <= I(cy + r, OY) + 1; y++) for (let z = I(cz - r, OZ) - 1; z <= I(cz + r, OZ) + 1; z++) {
        const dd = Math.hypot((y + 0.5) / VPM + OY - cy, (z + 0.5) / VPM + OZ - cz);
        if (dd <= r && dd > rin) for (let x = xa; x <= xb; x++) g.set(x, y, z, v);
      }
    };
    const IX0 = I(RX_IN0, OX), IX1 = I(RX_IN1, OX) - 1, IY0 = I(0, OY), IYC = I(CEIL, OY), IZ0 = I(RZ_IN0, OZ);
    const vx = (i) => (i + 0.5) / VPM + OX, vz = (k) => (k + 0.5) / VPM + OZ; // Voxel-Mitte in m

    // --- Boden (Fugen 1 Voxel = 4 cm) ---
    for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
      const wx = vx(x), wz = vz(z);
      const fx = (wx + 6.5) * 16, fz = (wz + 4.5) * 16;               // alte 16er-Koordinaten für die Muster
      let id = 6;
      if (d.floor === 0) {
        if (((wx + 6.5) % 4 + 4) % 4 < 1 / VPM || ((wz + 4.5) % 4 + 4) % 4 < 1 / VPM) id = 7; // Dehnfugen alle 4 m
        const crack = Math.abs(Math.sin(fx * 0.105 + 1.3) * 10 + 60 + Math.sin(fx * 0.7) * 1.2 - fz) < 0.34 && fx > 100 && fx < 160;
        if (crack) id = 7;
        const oil = Math.hypot(fx - 112, (fz - 80) * 1.3) < 12 + hash3(Math.floor(fx) >> 1, 2, Math.floor(fz) >> 1) * 4;
        if (oil && hash3(x, 3, z) < 0.85) id = 28;
        else if (Math.hypot(fx - 126, fz - 70) < 3 || Math.hypot(fx - 100, fz - 92) < 2) id = 28; // Tropfen
      }
      if (d.floor === 1) id = ((x - IX0) % 18 === 0 || (z - IZ0) % 18 === 0) ? 9 : 8; // Fliesen 75 cm mit Fuge
      if (d.floor === 2) id = (Math.abs(Math.abs(wx) - 5.4) < 0.07 || Math.abs(wz + 3.4) < 0.07) ? 11 : 10; // Epoxid + gelbe Linien 12 cm
      if (d.floor === 3) id = (Math.floor((wx + 6.5) * 2) + Math.floor((wz + 4.5) * 2)) % 2 ? 12 : 13; // Schachbrett 50 cm
      g.box(x, IY0 - 2, z, x, IY0 - 1, z, id);
    }

    // --- Wände (hinten, links, rechts) + Decke: Ziegel 21 × 8 cm mit 4-cm-Fugen (Läuferverband) ---
    const wallId = (a, y) => {
      const yy = y - IY0, h = yy / VPM;
      if (d.walls === 0) {
        const row = Math.floor(yy / 3);
        if (yy % 3 === 2) return 2;                                     // Lagerfuge
        const sh = row % 2 ? 3 : 0;
        if ((a + sh) % 6 === 5) return 2;                               // Stoßfuge
        const n = hash3(Math.floor((a + sh) / 6), row, 5);
        return n < 0.33 ? 1 : n < 0.66 ? 26 : 27;
      }
      if (d.walls === 1) return hash3(a >> 1, y >> 1, 9) < 0.08 ? 7 : 3; // Putz mit Flecken
      if (h >= 1.6 && h < 1.85) return 5;                               // Rennstreifen
      if ((h >= 1.5 && h < 1.55) || (h >= 1.9 && h < 1.95)) return 20;
      if (h < 0.17) return 39;                                          // Sockelleiste
      return 4;
    };
    if (style === 'start') for (let y = IY0; y < IYC; y++) {
      for (let x = 0; x < NX; x++) g.box(x, y, IZ0 - 2, x, y, IZ0 - 1, wallId(x, y));
      for (let z = 0; z < NZ; z++) { const w = wallId(z, y); g.box(IX0 - 2, y, z, IX0 - 1, y, z, w); g.box(IX1 + 1, y, z, IX1 + 2, y, z, w); }
    } else {                                                            // Immobilie mit eigenem Ausbau (Fenster, Türen, Paneele)
      for (let y = IY0; y < IYC; y++) {
        const h = (y - IY0 + 0.5) / VPM;
        for (let x = 0; x < NX; x++) { g.set(x, y, IZ0 - 1, shellWall(style, 'b', vx(x), h, 0)); g.set(x, y, IZ0 - 2, shellWall(style, 'b', vx(x), h, 1)); }
        for (let z = IZ0; z < NZ; z++) {
          const u = vz(z);
          g.set(IX0 - 1, y, z, shellWall(style, 'l', u, h, 0)); g.set(IX0 - 2, y, z, shellWall(style, 'l', u, h, 1));
          g.set(IX1 + 1, y, z, shellWall(style, 'r', u, h, 0)); g.set(IX1 + 2, y, z, shellWall(style, 'r', u, h, 1));
        }
      }
      shellExtras(style, (side, x0, y0, z0, x1, y1, z1, v) => { if (side !== 'f') mb(x0, y0, z0, x1, y1, z1, v); });
    }
    g.box(0, IYC, 0, NX - 1, IYC + 1, NZ - 1, style === 'haus' ? 89 : 24); // Decke (Haus: weiß verputzt, ohne Stahlträger)
    if (style !== 'haus') for (const bx of [-4.5, -1.5, 1.5, 4.5]) {                          // Deckenträger: I-Profil 21 × 21 cm
      const c = I(bx, OX);
      g.box(c - 2, IYC - 1, IZ0, c + 2, IYC - 1, NZ - 1, 39);           // Obergurt
      g.box(c, IYC - 4, IZ0, c, IYC - 2, NZ - 1, 39);                   // Steg
      g.box(c - 2, IYC - 5, IZ0, c + 2, IYC - 5, NZ - 1, 39);           // Untergurt
      for (let z = IZ0 + 12; z < NZ; z += 24) { g.set(c - 2, IYC - 6, z, 17); g.set(c + 2, IYC - 6, z, 17); } // Nieten
    }

    // --- Rolltor in der Rückwand: Öffnung 3,0 × 2,75 m ---
    mb(-GATE_W / 2, 0, RZ_IN0 - 0.1, GATE_W / 2, GATE_H, RZ_IN0 + 0.05, 0); // Toröffnung (das Tor ist ein eigenes, bewegliches Teil)
    mb(-GATE_W / 2 - 0.09, 0, RZ_IN0, -GATE_W / 2, GATE_H + 0.2, RZ_IN0 + 0.09, 39); // Führungsschienen
    mb(GATE_W / 2, 0, RZ_IN0, GATE_W / 2 + 0.09, GATE_H + 0.2, RZ_IN0 + 0.09, 39);
    mb(-GATE_W / 2 - 0.12, GATE_H, RZ_IN0, GATE_W / 2 + 0.12, GATE_H + 0.42, RZ_IN0 + 0.3, 39); // Wickelkasten

    // --- Licht ---
    if (d.light === 0) {                                                // nackte Glühbirne an der Strippe
      mb(-2.45, 3.79, 1.0, -2.41, CEIL, 1.04, 45);                      // Kabel
      mb(-2.49, 3.71, 0.96, -2.37, 3.79, 1.08, 39);                     // Fassung 12 cm
      mb(-2.49, 3.59, 0.96, -2.37, 3.71, 1.08, 14);                     // Glühbirne
      const p = new THREE.PointLight(0xffd59a, 14, 18, 1.4); p.position.set(-2.4, 3.9, 1.0); this.lights.add(p);
      const p2 = new THREE.PointLight(0xffd59a, 6, 12, 1.4); p2.position.set(1.5, 3.6, 3.5); this.lights.add(p2);
    } else if (d.light === 1) {                                         // Leuchtstoff-Wannen 1,5 m an Seilen
      for (const z of [-2.0, 1.0, 4.0]) for (const x0 of [-2.4, 0.9]) {
        mb(x0, 4.04, z - 0.08, x0 + 1.5, 4.12, z + 0.08, 17);           // Gehäuse
        mb(x0 + 0.04, 4.0, z - 0.04, x0 + 1.46, 4.04, z + 0.04, 14);    // Röhre
        for (const ax of [x0 + 0.2, x0 + 1.26]) mb(ax, 4.12, z - 0.02, ax + 0.04, CEIL, z + 0.02, 45); // Seile
      }
      const p = new THREE.PointLight(0xf2f7ff, 26, 22, 1.2); p.position.set(0, 4.2, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(0xf2f7ff, 12, 18, 1.2); p2.position.set(0, 4.2, -3.5); this.lights.add(p2);
    } else {                                                            // LED-Panels 62 × 62 cm
      for (const x of [-4, -2.5, 0, 2.5, 4]) for (const z of [-2.2, 0.8, 3.8]) {
        mb(x - 0.31, CEIL - 0.04, z - 0.31, x + 0.31, CEIL, z + 0.31, 39); // Rahmen
        mb(x - 0.27, CEIL - 0.05, z - 0.27, x + 0.27, CEIL - 0.04, z + 0.27, 14); // Panel
      }
      const sy = 0.17, sh = sy + 1 / VPM;                               // RGB-Streifen über der Sockelleiste
      mb(RX_IN0, sy, RZ_IN0, RX_IN0 + 1 / VPM, sh, 6.5, 15); mb(RX_IN1 - 1 / VPM, sy, RZ_IN0, RX_IN1, sh, 6.5, 15);
      mb(RX_IN0, sy, RZ_IN0, -GATE_W / 2 - 0.09, sh, RZ_IN0 + 1 / VPM, 15); mb(GATE_W / 2 + 0.09, sy, RZ_IN0, RX_IN1, sh, RZ_IN0 + 1 / VPM, 15);
      const p = new THREE.PointLight(0xffffff, 34, 24, 1.1); p.position.set(0, 4.3, 1); this.lights.add(p);
      const p2 = new THREE.PointLight(neon, 10, 12, 1.5); p2.position.set(0, 0.6, -2); this.lights.add(p2);
    }
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, d.light === 0 ? 0.25 : 0.55);
    this.lights.add(hemi);

    // --- Poster A0 (84 × 117 cm = 20 × 28 Voxel), Auto-Motiv mit Schriftzug und Rahmen ---
    const poster = (px, py, pz, axis, seed) => {                        // px/py/pz = linke untere Ecke in m
      const bg = 30 + Math.floor(hash3(seed, 1, 1) * 7);
      const car = 30 + ((bg - 30 + 3) % 7), wheel = 37, text = bg === 35 ? 37 : 35;
      const W = 20, Hh = 28;
      const inCar = (a, b) => {                                          // Seitenansicht mit runder Haube (Motiv in 32 × 40)
        if (b >= 10 && b <= 15.9 && a >= 4 && a <= 27.9) return !(b >= 15 && (a < 6 || a > 25.9));
        if (b >= 16 && b <= 20.9) { const l = 10 + (b - 16), r = 22.9 - (b - 16) * 0.6; return a >= l && a <= r; }
        return false;
      };
      const ix = I(px, OX), iy = I(py, OY), iz = I(pz, OZ);
      for (let i = 0; i < W; i++) for (let j = 0; j < Hh; j++) {
        const a = (i + 0.5) / W * 32, b = (j + 0.5) / Hh * 40, ai = Math.floor(a), bi = Math.floor(b);
        let id = bg;
        if (i === 0 || i === W - 1 || j === 0 || j === Hh - 1) id = 37;  // Rahmen
        else if (Math.hypot(a - 10, b - 10) < 3.3 || Math.hypot(a - 23, b - 10) < 3.3) id = Math.hypot(a - 10, b - 10) < 1.4 || Math.hypot(a - 23, b - 10) < 1.4 ? 35 : wheel; // Räder + Felge
        else if (inCar(a, b)) id = (bi === 18 || bi === 19) && a >= 13 && a <= 20.9 ? 35 : car; // Karosserie + Fenster
        else if (bi === 13 && ai >= 26) id = 31;                         // Scheinwerfer
        else if (bi === 13 && ai <= 5 && ai >= 4) id = 30;               // Rücklicht
        else if (b >= 27 && b <= 33.9 && a >= 5 && a <= 26.9 && (ai % 4 !== 3) && hash3(seed, ai, bi >> 1) < 0.62) id = text; // Schrift
        else if (b >= 4 && b <= 5.9) id = 36 === bg ? 37 : 36;           // Straße
        else if (bi === 3 && ai % 6 < 3) id = 35;                        // Mittelstreifen
        else if (b > 22 && hash3(seed, ai, bi) < 0.02) id = 35;          // Sterne
        if (axis === 'z') g.set(ix + i, iy + j, iz, id); else if (axis === 'x') g.set(ix, iy + j, iz + i, id); else g.set(ix, iy + j, iz + W - 1 - i, id);
      }
    };
    if (d.poster >= 1) poster(2.6, 1.35, RZ_IN0, 'z', 3);
    if (d.poster >= 2) { poster(-3.9, 1.5, RZ_IN0, 'z', 7); poster(RX_IN0, 1.35, -0.9, 'x', 11); poster(RX_IN1 - 1 / VPM, 1.35, 2.55, 'xr', 19); }

    // --- Werkstatt (links hinten) – Werkzeugstufe ---
    // Werkbank 2,0 × 0,7 m, Arbeitshöhe 0,9 m: Holzplatte, Stahlbeine, Ablage, Schubladenblock, Schraubstock
    const BX0 = RX_IN0, BX1 = RX_IN0 + 0.7, BZ0 = -3.5, BZ1 = -1.5;
    mb(BX0, 0.86, BZ0, BX1, 0.9, BZ1, 16);                              // Platte 4 cm
    for (const x of [BX0, BX1 - 0.05]) for (const z of [BZ0, BZ1 - 0.05]) mb(x, 0, z, x + 0.05, 0.86, z + 0.05, 39); // Beine 5 × 5 cm
    mb(BX0, 0.14, BZ0, BX1, 0.18, BZ1, 29);                             // Ablage
    mb(BX1 - 0.45, 0.48, BZ1 - 0.8, BX1, 0.86, BZ1 - 0.05, 29);         // Schubladenblock
    for (let k = 0; k < 3; k++) {
      const y0 = 0.5 + k * 0.12;
      mb(BX1, y0 + 0.1, BZ1 - 0.8, BX1 + 0.01, y0 + 0.12, BZ1 - 0.05, 39); // Fuge
      mb(BX1, y0 + 0.04, BZ1 - 0.5, BX1 + 0.04, y0 + 0.08, BZ1 - 0.35, 17); // Griff
    }
    mb(BX1 - 0.2, 0.9, -3.25, BX1 - 0.02, 1.02, -3.05, 39);             // Schraubstock: Körper
    mb(BX1 - 0.02, 0.94, -3.25, BX1 + 0.06, 1.06, -3.05, 39);           // Backen
    mb(BX1 + 0.06, 0.98, -3.32, BX1 + 0.1, 1.02, -2.98, 17);            // Knebel
    mb(BX0 + 0.25, 0.9, -2.62, BX0 + 0.55, 0.94, -2.58, 29);            // Hammer: Stiel 30 cm
    mb(BX0 + 0.5, 0.9, -2.68, BX0 + 0.55, 0.96, -2.54, 18);             //         Kopf
    mb(BX0 + 0.35, 0.9, -2.1, BX0 + 0.39, 0.94, -2.0, 42);              // Schraubendreher: Griff
    mb(BX0 + 0.36, 0.9, -2.0, BX0 + 0.38, 0.92, -1.85, 17);             //                  Klinge
    if (d.tool >= 1) {
      // Lochwand 2,0 × 1,0 m über der Werkbank, Löcher im 8-cm-Raster
      const lx = I(RX_IN0, OX), ly0 = I(1.05, OY), ly1 = I(2.05, OY) - 1, lz0 = I(BZ0, OZ), lz1 = I(BZ1, OZ) - 1;
      for (let y = ly0; y <= ly1; y++) for (let z = lz0; z <= lz1; z++) g.set(lx, y, z, (y - ly0) % 2 === 1 && (z - lz0) % 2 === 1 ? 45 : 16);
      const tx = RX_IN0 + 1 / VPM, tx1 = tx + 1 / VPM;                  // Werkzeug hängt 1 Voxel vor der Wand
      for (let i = 0; i < 6; i++) {                                     // Schraubenschlüssel 12–27 cm, nach Größe
        const z = -3.35 + i * 0.09, len = 0.12 + i * 0.03;
        mb(tx, 1.9 - len, z, tx1, 1.9, z + 0.04, 17);                   // Schaft
        mb(tx, 1.86 - len, z - 0.02, tx1, 1.9 - len, z + 0.06, 17);     // Maul
      }
      mb(tx, 1.45, -2.78, tx1, 1.78, -2.74, 29); mb(tx, 1.78, -2.84, tx1, 1.84, -2.68, 39); // Hammer
      mb(tx, 1.55, -2.5, tx1, 1.67, -2.05, 17); mb(tx, 1.53, -2.05, tx1, 1.71, -1.93, 29);  // Säge: Blatt + Griff
      mb(tx, 1.3, -1.85, tx1, 1.5, -1.81, 42); mb(tx, 1.5, -1.87, tx1, 1.54, -1.79, 39);    // Zange
      // Werkzeugwagen 70 × 45 × 100 cm: Schubladen, Griffe, Deckel, Schiebebügel, Lenkrollen
      const WX0 = -4.6, WX1 = -3.9, WZ0 = RZ_IN0 + 0.05, WZ1 = WZ0 + 0.45;
      mb(WX0, 0.12, WZ0, WX1, 0.95, WZ1, 18);
      for (let k = 0; k < 5; k++) {
        const y = 0.16 + k * 0.16;
        mb(WX0, y + 0.12, WZ1, WX1, y + 0.16, WZ1 + 0.01, 39);          // Fuge
        mb(WX0 + 0.2, y + 0.06, WZ1, WX1 - 0.2, y + 0.1, WZ1 + 0.04, 17); // Griffleiste
      }
      mb(WX0, 0.95, WZ0, WX1, 0.99, WZ1, 17);                           // Deckel
      mb(WX0 - 0.08, 0.75, WZ0 + 0.08, WX0 - 0.04, 0.99, WZ1 - 0.08, 17); mb(WX0 - 0.04, 0.95, WZ0 + 0.08, WX0, 0.99, WZ1 - 0.08, 17); // Bügel
      for (const x of [WX0 + 0.03, WX1 - 0.09]) for (const z of [WZ0 + 0.03, WZ1 - 0.09]) { mb(x, 0, z, x + 0.06, 0.08, z + 0.06, 21); mb(x + 0.01, 0.08, z + 0.01, x + 0.05, 0.12, z + 0.05, 39); }
    }
    if (d.tool >= 2) {
      // Kompressor 50 l: liegender Kessel Ø 36 cm × 70 cm, Motor, Manometer, Räder
      const KZ = RZ_IN0 + 0.35;
      cylX(0.27, KZ, 0.18, 4.6, 5.3, 18);
      mb(4.7, 0.45, KZ - 0.12, 5.0, 0.62, KZ + 0.1, 39); mb(5.0, 0.48, KZ - 0.08, 5.12, 0.58, KZ + 0.06, 17); // Motor + Pumpe
      mb(5.16, 0.45, KZ + 0.04, 5.24, 0.53, KZ + 0.08, 44);              // Manometer
      for (const x of [4.62, 5.22]) { cylX(0.08, KZ - 0.14, 0.08, x, x + 0.04, 21); cylX(0.08, KZ + 0.14, 0.08, x, x + 0.04, 21); }
      // Reifenstapel: 4 Reifen Ø 63 cm, 20 cm breit
      for (let i = 0; i < 4; i++) { const y = i * 0.2; cylY(3.6, RZ_IN0 + 0.45, 0.315, y + 0.04, y + 0.16, 21, 0.2); cylY(3.6, RZ_IN0 + 0.45, 0.29, y, y + 0.2, 21, 0.21); } // gerundete Flanken
      // Ölfass 200 l: Ø 58 cm, 88 cm hoch, zwei Rollsicken
      const FX = RX_IN1 - 0.35, FZ = -2.4;
      cylY(FX, FZ, 0.29, 0, 0.88, 43); cylY(FX, FZ, 0.29, 0.86, 0.9, 39);
      for (const y of [0.29, 0.59]) cylY(FX, FZ, 0.3, y, y + 0.04, 39);
    }

    // --- Sofa (rechte Wand vorne): Sitzhöhe 45 cm, Rückenlehne 85 cm, 90 cm tief ---
    const SX1 = RX_IN1;
    if (d.sofa === 1) {                                                 // alte Dreisitzer-Couch 2,0 m
      const z0 = 2.0, z1 = 4.0;
      for (const x of [SX1 - 0.85, SX1 - 0.1]) for (const z of [z0 + 0.05, z1 - 0.1]) mb(x, 0, z, x + 0.05, 0.1, z + 0.05, 29); // Füße
      mb(SX1 - 0.9, 0.1, z0 + 0.16, SX1, 0.37, z1 - 0.16, 19);          // Sockel
      for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.9, 0.37, a + 0.02, SX1 - 0.22, 0.46, a + 0.54, 40); } // Sitzkissen
      mb(SX1 - 0.22, 0.37, z0 + 0.16, SX1, 0.85, z1 - 0.16, 19);        // Lehne
      for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.34, 0.46, a + 0.03, SX1 - 0.22, 0.8, a + 0.53, 40); } // Rückenkissen
      for (const a of [z0, z1 - 0.16]) mb(SX1 - 0.9, 0.1, a, SX1, 0.62, a + 0.16, 40); // Armlehnen
    }
    if (d.sofa === 2) {                                                 // Ledersofa 2,2 m + Couchtisch
      const z0 = 1.8, z1 = 4.0;
      for (const x of [SX1 - 0.88, SX1 - 0.1]) for (const z of [z0 + 0.05, z1 - 0.1]) mb(x, 0, z, x + 0.05, 0.12, z + 0.05, 17); // Chromfüße
      mb(SX1 - 0.95, 0.12, z0 + 0.18, SX1, 0.38, z1 - 0.18, 20);
      for (let k = 0; k < 3; k++) { const a = z0 + 0.18 + k * 0.613; mb(SX1 - 0.95, 0.38, a + 0.02, SX1 - 0.25, 0.47, a + 0.6, 41); } // Sitzkissen
      mb(SX1 - 0.25, 0.38, z0 + 0.18, SX1, 0.9, z1 - 0.18, 20);         // Lehne
      for (const y of [0.55, 0.67, 0.79]) mb(SX1 - 0.29, y, z0 + 0.2, SX1 - 0.25, y + 0.04, z1 - 0.2, 41); // Steppnähte
      for (const a of [z0, z1 - 0.18]) mb(SX1 - 0.95, 0.12, a, SX1, 0.64, a + 0.18, 20); // Armlehnen
      // Couchtisch 110 × 60 cm, 46 cm hoch
      const tx0 = SX1 - 1.95, tz0 = 2.35;
      mb(tx0, 0.42, tz0, tx0 + 0.6, 0.46, tz0 + 1.1, 29);
      for (const x of [tx0 + 0.03, tx0 + 0.53]) for (const z of [tz0 + 0.03, tz0 + 1.03]) mb(x, 0, z, x + 0.04, 0.42, z + 0.04, 39);
      cylY(tx0 + 0.18, tz0 + 0.25, 0.045, 0.46, 0.56, 44);               // Tasse
      mb(tx0 + 0.3, 0.46, tz0 + 0.6, tx0 + 0.51, 0.5, tz0 + 0.9, 32);    // Zeitschrift
    }

    // --- Gym (linke Wand vorne) ---
    if (d.gym >= 1) {
      // Flachbank 1,2 m × 30 cm, 45 cm hoch
      mb(-5.2, 0.38, 2.8, -4.9, 0.46, 4.0, 22);
      for (const z of [2.9, 3.84]) { mb(-5.08, 0, z, -5.02, 0.38, z + 0.06, 39); mb(-5.25, 0, z, -4.85, 0.04, z + 0.06, 39); }
      const dumbbell = (x, z) => {                                      // Kurzhantel 35 cm
        mb(x, 0.06, z - 0.02, x + 0.35, 0.1, z + 0.02, 39);
        for (const e of [x, x + 0.29]) cylX(0.085, z, 0.085, e, e + 0.06, 21);
      };
      dumbbell(-4.6, 3.1); dumbbell(-4.6, 3.45);
      mb(RX_IN0, 0, 4.5, RX_IN0 + 0.6, 0.04, 6.3, 21);                  // Matte 1,8 × 0,6 m
    }
    if (d.gym >= 2) {
      // Kniebeugenständer: Pfosten 2,1 m, 1,2 m auseinander, Langhantel 2,2 m mit Scheiben Ø 45 cm
      const RZ = 1.0;
      for (const x of [-5.24, -4.04]) {
        mb(x, 0, RZ, x + 0.08, 2.1, RZ + 0.08, 17);                     // Pfosten
        mb(x - 0.06, 0, RZ - 0.3, x + 0.14, 0.04, RZ + 0.38, 39);       // Fuß
        for (let y = 0.5; y < 2.0; y += 0.125) mb(x + 0.02, y, RZ + 0.08, x + 0.06, y + 0.04, RZ + 0.09, 42); // Lochraster-Markierung
        mb(x, 1.32, RZ + 0.08, x + 0.08, 1.36, RZ + 0.16, 39); mb(x, 1.36, RZ + 0.12, x + 0.08, 1.44, RZ + 0.16, 39); // J-Haken
      }
      cylX(1.39, RZ + 0.12, 0.025, -5.7, -3.5, 39);                     // Stange
      for (const x of [-5.55, -3.71]) cylX(1.39, RZ + 0.12, 0.225, x, x + 0.06, 21); // Scheiben
      // Boxsack Ø 35 cm, 1,2 m, an der Kette
      cylY(-3.0, 5.0, 0.175, 0.7, 1.9, 23);
      cylY(-3.0, 5.0, 0.175, 1.86, 1.9, 20); cylY(-3.0, 5.0, 0.175, 0.7, 0.74, 20);
      mb(-3.02, 1.9, 4.98, -2.98, CEIL, 5.02, 39);                      // Kette
    }

    // Außenseiten von Wänden/Decke/Boden sieht die Kamera nie: Alles außerhalb des Raums gilt
    // beim Meshen als massiv, so entstehen dort keine Flächen.
    const RX0 = IX0 - 2, RX1 = IX1 + 2, RY0 = IY0 - 2, RY1 = IYC + 1, RZ0 = IZ0 - 2;
    const get = (x, y, z) => (x < RX0 || x > RX1 || y < RY0 || y > RY1 || z < RZ0 || z >= NZ) ? (z >= NZ ? 0 : 6) : g.get(x, y, z);
    const geos = meshVoxels({ x0: RX0, y0: RY0, z0: RZ0, x1: RX1 + 1, y1: RY1 + 1, z1: NZ, get, palette: pal, scale: F, offset: [OX, OY, OZ] });
    this.room = geometriesToGroup(geos, { castShadow: false });
    this.scene.add(this.room);
  }

  // ---------- Rolltor, Hebebühne, Auto, Kamera ----------
  buildGate() {
    // Rolltor in der Rückwand: 3,0 × 2,75 m, Lamellen 12,5 cm in 24 Voxeln/m, rollt nach oben in den Wickelkasten
    const nx = Math.round(GATE_W * VPM), ny = Math.round(GATE_H * VPM), g = new VoxGrid(nx, ny, 5);
    const pal = [, { color: 0x4a4d52, jitter: 0.03 }, { color: 0x9da3a8, jitter: 0.05 }, { color: 0xe8a33a, jitter: 0.03 }, { color: 0x1a1a1a, jitter: 0.02 }];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.set(x, y, 1, 1); g.set(x, y, 2, 1); if (y % 3 === 0) g.set(x, y, 3, 2); }
    const hc = nx >> 1;
    for (let x = hc - 4; x <= hc + 3; x++) g.set(x, 22, 3, 3); g.set(hc - 4, 21, 3, 3); g.set(hc + 3, 21, 3, 3); // Griff 33 cm auf 0,9 m
    g.set(hc + 6, 19, 3, 4); g.set(hc + 6, 20, 3, 2);                                                         // Schloss
    const top = GATE_H, z0 = RZ_IN0 - 3 / VPM;
    this.gate = new THREE.Group(); this.gate.position.y = top;
    const m = geometriesToGroup(g.mesh(pal, F, [-GATE_W / 2, 0, z0 - 1 / VPM]), { castShadow: false }); m.position.y = -top;
    this.gate.add(m); this.scene.add(this.gate);
    // Draußen: Hof mit Asphalt (Pixel-Textur 16 px/m) und Abendlicht, sichtbar wenn das Tor offen ist
    const M = 20, cv = document.createElement('canvas'); cv.width = cv.height = M * 16;
    const cx = cv.getContext('2d');
    for (let y = 0; y < M * 16; y++) for (let x = 0; x < M * 16; x++) { const n = ((x * 73856093) ^ (y * 19349663)) >>> 0, v = 74 + (n % 12); cx.fillStyle = `rgb(${v},${v + 1},${v + 3})`; cx.fillRect(x, y, 1, 1); }
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(M, M), new THREE.MeshLambertMaterial({ map: tex }));
    yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.0, RZ_IN0 - M / 2 - 0.15);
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

// Immobilienmakler innen (Julius, 2026-12-20): Büro in 24 Voxeln/m, echte Maße.
// Raum x −5..5 m, z −4..4 m (vorne offen, dort steht die Kamera), Boden y = 0, Decke 3,2 m.
// In der Mitte ein Modelltisch (1,9 × 1,7 m, 82 cm hoch), auf dem das Modell der gewählten Immobilie steht.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { FONT } from './pixelfont.js';

const VPM = 24, F = 1 / VPM;
const X0 = -5, X1 = 5, Z0 = -4, Z1 = 4, H = 3.2;
const OX = X0 - 2 * F, OY = -2 * F, OZ = Z0 - 2 * F;
const NX = Math.round((X1 - X0 + 4 * F) * VPM), NY = Math.round((H + 4 * F) * VPM), NZ = Math.round((Z1 - Z0 + 2 * F) * VPM);
export const MK_TABLE = { x: 0, z: 0.625, y: 20 / 24, w: 2.0, d: 2.0 };   // Maße auf dem 24er-Raster (Platte 83,3 cm)

export function buildMaklerRoom() {
  const pal = [null];
  const c = (color, extra = {}) => { pal.push({ color, jitter: 0.03, ...extra }); return pal.length - 1; };
  const oak = [c(0xb07d4f, { jitter: 0.05 }), c(0xa06f44, { jitter: 0.05 }), c(0xc08a58, { jitter: 0.05 })], gap = c(0x5e3e24);
  const wall = c(0xf1eee8, { jitter: 0.015 }), skirt = c(0x6b4630), ceil = c(0xf4f3f0, { jitter: 0.01 }), lamp = c(0xfff4dc, { group: 'glow', jitter: 0 });
  const teal = c(0x16a085, { jitter: 0.02 }), white = c(0xffffff, { jitter: 0 }), black = c(0x1b1c1f, { jitter: 0.02 });
  const sky = c(0x8fc3e8, { jitter: 0.02 }), grass = c(0x5c9b46, { jitter: 0.05 }), roofR = c(0xa8442e, { jitter: 0.04 }), houseW = c(0xe9dcc3, { jitter: 0.03 }), winB = c(0x2c3e50, { jitter: 0.02 }), brickC = c(0x8e4b36, { jitter: 0.06 }), steelC = c(0x9aa1a8, { jitter: 0.03 });
  const deskW = c(0xf4f4f4, { jitter: 0.01 }), deskD = c(0x3c3f44), chrome = c(0xc9ced3, { jitter: 0.02 }), leather = c(0x1d1d1f), screen = c(0x3a7bd5, { group: 'glow', jitter: 0.02 });
  const binders = [c(0x2e6fd8), c(0xc0392b), c(0xf1c40f), c(0x27ae60), c(0x7f8c8d)], potC = c(0xd9d4cc), soil = c(0x3b2a1a), leaf = [c(0x2f7d32, { jitter: 0.08 }), c(0x3f9a3f, { jitter: 0.08 })];
  const led = c(0xdff7ff, { group: 'glow', jitter: 0 }), water = c(0x7fc4ef, { jitter: 0.02 }), paper = c(0xf3f1ea, { jitter: 0.01 });

  const g = new VoxGrid(NX, NY, NZ);
  const I = (m, o) => Math.round((m - o) * VPM);
  const mb = (x0, y0, z0, x1, y1, z1, v) => {
    const xa = I(Math.min(x0, x1), OX), xb = Math.max(xa, I(Math.max(x0, x1), OX) - 1);
    const ya = I(Math.min(y0, y1), OY), yb = Math.max(ya, I(Math.max(y0, y1), OY) - 1);
    const za = I(Math.min(z0, z1), OZ), zb = Math.max(za, I(Math.max(z0, z1), OZ) - 1);
    g.box(xa, ya, za, xb, yb, zb, v);
  };
  const cylY = (cx, cz, r, y0, y1, v) => {
    const ya = I(y0, OY), yb = Math.max(ya, I(y1, OY) - 1);
    for (let x = I(cx - r, OX) - 1; x <= I(cx + r, OX) + 1; x++) for (let z = I(cz - r, OZ) - 1; z <= I(cz + r, OZ) + 1; z++) {
      if (Math.hypot((x + 0.5) / VPM + OX - cx, (z + 0.5) / VPM + OZ - cz) <= r) for (let y = ya; y <= yb; y++) g.set(x, y, z, typeof v === 'function' ? v(x, y, z) : v);
    }
  };
  const IY0 = I(0, OY), IYC = I(H, OY), IX0 = I(X0, OX), IX1 = I(X1, OX) - 1, IZ0 = I(Z0, OZ);

  // Parkett: Dielen 1 m × 12,5 cm, versetzt
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
    const row = Math.floor(z / 3), xx = x + (row * 7) % 24;
    const id = xx % 24 === 23 ? gap : oak[Math.floor(hash3(Math.floor(xx / 24), row, 3) * 3)];
    g.box(x, IY0 - 2, z, x, IY0 - 1, z, id);
  }
  // Wände weiß mit Sockelleiste 8 cm, Decke mit Einbauleuchten
  for (let y = IY0; y < IYC; y++) {
    const id = y - IY0 < 2 ? skirt : wall;
    for (let x = 0; x < NX; x++) g.box(x, y, IZ0 - 2, x, y, IZ0 - 1, id);
    for (let z = IZ0; z < NZ; z++) { g.box(IX0 - 2, y, z, IX0 - 1, y, z, id); g.box(IX1 + 1, y, z, IX1 + 2, y, z, id); }
  }
  g.box(0, IYC, 0, NX - 1, IYC + 1, NZ - 1, ceil);
  for (const x of [-3, -1, 1, 3]) for (const z of [-2.5, 0, 2.5]) { const r = 0.09; for (let a = -r; a <= r; a += F) for (let b = -r; b <= r; b += F) if (a * a + b * b <= r * r) mb(x + a, H - F, z + b, x + a + F, H, z + b + F, lamp); }

  // Logo-Wand: türkise Platte 3,6 × 1,0 m, erhabener Schriftzug IMMOBILIEN (1 Pixel = 1 Voxel = 4 cm)
  mb(-1.8, 1.75, Z0, 1.8, 2.75, Z0 + 2 * F, teal);
  const txt = 'IMMOBILIEN', tw = (txt.length * 6 - 1) * F;
  [...txt].forEach((ch, i) => (FONT[ch] || []).forEach((row, ry) => [...row].forEach((b, rx) => {
    if (b !== '1') return;
    const x = -tw / 2 + (i * 6 + rx) * F, y = 2.25 + 3.5 * F - ry * F;
    mb(x, y - F, Z0 + 2 * F, x + F, y, Z0 + 3 * F, white);
  })));
  mb(-1.2, 1.9, Z0 + 2 * F, 1.2, 1.9 + F, Z0 + 3 * F, white);                 // Linie unter der Schrift

  // Bilder: Rahmen 1,6 × 1,1 m mit Pixel-Bild (Haus / Fabrik)
  const picture = (x0, kind) => {
    const y0 = 1.35, w = 1.6, h = 1.1;
    mb(x0, y0, Z0, x0 + w, y0 + h, Z0 + 2 * F, black);
    mb(x0 + 2 * F, y0 + 2 * F, Z0 + F, x0 + w - 2 * F, y0 + h - 2 * F, Z0 + 2 * F, white);   // Passepartout
    const ax = x0 + 5 * F, ay = y0 + 5 * F, aw = w - 10 * F, ah = h - 10 * F;
    for (let px = 0; px < aw - 1e-6; px += F) for (let py = 0; py < ah - 1e-6; py += F) {
      const u = px / aw, v = py / ah;
      let id = v < 0.25 ? grass : sky;
      if (kind === 0) {                                                       // Haus mit Satteldach und Garage
        if (u > 0.2 && u < 0.62 && v >= 0.25 && v < 0.6) id = (u > 0.28 && u < 0.36 && v > 0.38 && v < 0.5) || (u > 0.46 && u < 0.54 && v > 0.38 && v < 0.5) ? winB : houseW;
        if (v >= 0.6 && Math.abs(u - 0.41) < 0.25 - (v - 0.6) * 0.9) id = roofR;
        if (u >= 0.62 && u < 0.85 && v >= 0.25 && v < 0.48) id = u > 0.65 && u < 0.82 && v < 0.42 ? steelC : houseW;
      } else {                                                                // Fabrik mit Sheddach und Schornstein
        if (u > 0.12 && u < 0.88 && v >= 0.25 && v < 0.58) id = (Math.floor(u * 12) % 2 === 0 && v > 0.36 && v < 0.5) ? winB : brickC;
        if (v >= 0.58 && v < 0.72 && u > 0.12 && u < 0.88 && ((u - 0.12) % 0.19) / 0.19 < (v - 0.58) / 0.14) id = brickC;
        if (u > 0.74 && u < 0.8 && v >= 0.58 && v < 0.95) id = brickC;
      }
      mb(ax + px, ay + py, Z0 + F, ax + px + F, ay + py + F, Z0 + 2 * F, id);
    }
  };
  picture(-4.4, 0); picture(2.8, 1);

  // Regal links mit Ordnern
  const sx0 = X0, sx1 = X0 + 0.4, sz0 = -2.6, sz1 = -0.6;
  mb(sx0, 0, sz0, sx1, 2.0, sz0 + F, deskW); mb(sx0, 0, sz1 - F, sx1, 2.0, sz1, deskW);
  for (const y of [0, 0.5, 1.0, 1.5, 1.96]) mb(sx0, y, sz0, sx1, y + 0.04, sz1, deskW);
  for (const y of [0.04, 0.54, 1.04, 1.54]) for (let z = sz0 + 2 * F, k = 0; z < sz1 - 3 * F; z += 0.085, k++) {
    if (hash3(k, Math.round(y * 10), 1) < 0.15) continue;
    mb(sx0 + 0.04, y, z, sx1 - 0.04, y + 0.32, z + 0.075, binders[Math.floor(hash3(k, Math.round(y * 10), 2) * binders.length)]);
    mb(sx1 - 0.06, y + 0.12, z + 0.02, sx1 - 0.04, y + 0.16, z + 0.055, paper);  // Etikett
  }

  // Wasserspender links vorne
  mb(X0 + 0.1, 0, 2.4, X0 + 0.42, 1.0, 2.72, deskW);
  cylY(X0 + 0.26, 2.56, 0.14, 1.0, 1.45, water);
  mb(X0 + 0.42, 0.78, 2.5, X0 + 0.46, 0.84, 2.62, chrome);

  // Pflanzen
  const plant = (x, z, hgt) => {
    cylY(x, z, 0.2, 0, 0.42, potC); cylY(x, z, 0.17, 0.42, 0.44, soil);
    for (let y = 0.44; y < 0.44 + hgt; y += F) {
      const r = 0.12 + 0.18 * Math.sin(Math.PI * (y - 0.44) / hgt);
      cylY(x, z, r, y, y + F, (gx, gy, gz) => (hash3(gx, gy, gz) < 0.55 ? leaf[(gx + gz) & 1] : 0));
    }
  };
  plant(X0 + 0.45, 1.3, 1.1); plant(X1 - 0.45, 3.2, 1.3); plant(X1 - 0.45, -3.4, 0.9);

  // Schreibtisch rechts (75 cm hoch), Bildschirm, Chefsessel, zwei Kundenstühle
  const dx0 = 3.2, dx1 = 4.1, dz0 = -2.2, dz1 = -0.6;
  mb(dx0, 0.72, dz0, dx1, 0.76, dz1, deskW);
  for (const [x, z] of [[dx0 + 0.03, dz0 + 0.03], [dx1 - 0.07, dz0 + 0.03], [dx0 + 0.03, dz1 - 0.07], [dx1 - 0.07, dz1 - 0.07]]) mb(x, 0, z, x + 0.04, 0.72, z + 0.04, chrome);
  mb(dx0 + 0.02, 0.36, dz0 + 0.05, dx0 + 0.04, 0.72, dz1 - 0.05, deskW);          // Sichtblende
  mb(dx1 - 0.3, 0.76, -1.6, dx1 - 0.2, 0.78, -1.3, deskD);                        // Fuß Bildschirm
  mb(dx1 - 0.27, 0.78, -1.47, dx1 - 0.23, 0.95, -1.43, deskD);
  mb(dx1 - 0.3, 0.92, -1.75, dx1 - 0.27, 1.25, -1.15, black); mb(dx1 - 0.31, 0.94, -1.73, dx1 - 0.3, 1.23, -1.17, screen);
  mb(dx0 + 0.2, 0.76, -1.0, dx0 + 0.5, 0.77, -0.75, paper);                        // Exposé
  const chair = (x, z, faceX) => {                                                // Sitz 45 cm, Lehne zur Gegenseite
    cylY(x, z, 0.25, 0, 0.03, chrome); mb(x - 0.02, 0.03, z - 0.02, x + 0.02, 0.42, z + 0.02, chrome);
    mb(x - 0.24, 0.42, z - 0.24, x + 0.24, 0.48, z + 0.24, leather);
    const bx = x - faceX * 0.24;
    mb(Math.min(bx, bx - faceX * 0.06), 0.48, z - 0.24, Math.max(bx, bx - faceX * 0.06), 0.95, z + 0.24, leather);
  };
  chair(2.75, -1.8, 1); chair(2.75, -1.0, 1);

  // Modelltisch: weißer Sockel, Platte mit Kante, LED-Fuge
  const T = MK_TABLE;
  mb(T.x - T.w / 2 + 0.08, 0, T.z - T.d / 2 + 0.08, T.x + T.w / 2 - 0.08, 0.72, T.z + T.d / 2 - 0.08, deskW);
  mb(T.x - T.w / 2 + 0.1, 0.72, T.z - T.d / 2 + 0.1, T.x + T.w / 2 - 0.1, 0.74, T.z + T.d / 2 - 0.1, led);
  mb(T.x - T.w / 2, 0.74, T.z - T.d / 2, T.x + T.w / 2, T.y - F, T.z + T.d / 2, deskD);   // Kante
  mb(T.x - T.w / 2, T.y - F, T.z - T.d / 2, T.x + T.w / 2, T.y, T.z + T.d / 2, deskW);   // weiße Platte

  const room = geometriesToGroup(g.mesh(pal, F, [OX, OY, OZ]));
  const staff = [{ pos: [4.5, 0, -1.4], rotY: -Math.PI / 2, look: { shirt: 0xf4f4f4, pants: 0x2c3e50, hair: 0x6b4423, tie: 0x16a085 } }];
  return { room, staff };
}

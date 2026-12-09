// Drag-Strecke im Ostviertel (Planquadrate K2–L7, früher der Berg) und Baumarkt (C8).
// Hier entstehen nur die Bauwerke im 1-m-Weltgitter (Tribünen, Leitwände, Eingangshalle,
// Start- und Zielbrücke, Baumarkt). Feine Teile in 16 Voxel/m (Publikum auf Sitzschalen,
// Startampel, Boxen, Flutlicht, Paletten) legt die Stadtplanung als Liste ab;
// gezeichnet werden sie in dragprops.js.
import { N, GROUND, DRAG, BAUMARKT } from './geo.js';
import { B, facadeId } from './blocks.js';
import { hash3 } from './voxel.js';
import { writeBox } from './buildings.js';

// Tribüne: 7 Sitzreihen à 2 m, jede 1 m höher, Rückwand (ohne Dach, Julius 2026-12-09)
const ROWS = 7;
export const STANDS = { z0: 108, z1: 292 };

export function buildDragStrip(W) {
  const D = DRAG;
  const det = W.dragDetails = { seats: [], tree: null, speakers: [], floods: [], gantries: [], tires: [], pallets: [], tireWall: [], divider: [], rail: [] };
  W.details.storefront = W.details.storefront || [];
  // gepflastert und als belegt markiert (dort entstehen keine Häuser)
  const plaza = (x, z) => { const c = x + N * z; if (W.road[c] || W.get(x, GROUND, z)) return; W.set(x, GROUND - 1, z, B.PLAZA); W.sidewalk[c] = 5; };
  // ---- Reifenwände entlang der Bahn (feine Reifenstapel, darunter unsichtbare Kollision), Lücke zum Fahrerlager ----
  for (let z = D.z0; z < D.z1; z++) for (const x of [D.x0 - 1, D.x1]) {
    if (x === D.x0 - 1 && z < 108) continue; // Einfahrt vom Fahrerlager
    if (W.road[x + N * z]) continue;
    W.set(x, GROUND - 1, z, B.CONCRETE); W.set(x, GROUND, z, B.INVIS);
    if ((z - D.z0) % 2 === 0) det.tireWall.push({ x: x + 0.5, z: z + 1 });
  }
  // ---- Trennung in der Mitte: hinter der Startampel erst Leitplanke, dann Betonschutzwand bis vor die Reifen am Ende ----
  const sepZ0 = D.startZ + 8, railEnd = D.startZ + 20;
  for (let z = sepZ0; z < D.z1 - 4; z++) for (const x of [D.cx - 1, D.cx]) W.set(x, GROUND, z, B.INVIS);
  for (let z = sepZ0; z < D.z1 - 4; z += 2) (z < railEnd ? det.rail : det.divider).push({ x: D.cx, z: z + 1 });
  // Reifenstapel am Ende des Auslaufs
  for (let x = D.x0; x < D.x1; x++) for (const z of [D.z1 - 2, D.z1 - 1]) { W.set(x, GROUND, z, B.INVIS); det.tires.push({ x: x + 0.5, z: z + 0.5 }); }

  // ---- Tribünen links und rechts ----
  for (const side of [-1, 1]) {
    const front = side < 0 ? D.x0 - 2 : D.x1 + 1;           // Laufgang direkt hinter der Leitwand
    const ang = side < 0 ? Math.PI / 2 : -Math.PI / 2;      // Blick zur Bahn
    for (let z = STANDS.z0; z < STANDS.z1; z++) {
      plaza(front, z);
      for (let r = 0; r < ROWS; r++) {
        const h = r + 1;
        for (let k = 1; k <= 2; k++) {
          const x = front + side * (2 * r + k);
          for (let y = GROUND - 1; y < GROUND + h; y++) W.set(x, y, z, B.CONCRETE);
        }
      }
      // Rückwand + Dachstützen
      const xb = front + side * (2 * ROWS + 1);
      for (let y = GROUND - 1; y < GROUND + ROWS + 2; y++) W.set(xb, y, z, B.CONCRETE);
    }
    for (let r = 0; r < ROWS; r++) {
      const xr = front + side * (2 * r + 2) + 0.5 - side * 0.15; // hintere Hälfte der Reihe
      for (let z = STANDS.z0 + 0.5; z < STANDS.z1; z += 0.8) {
        if ((Math.floor(z) - STANDS.z0) % 46 < 2) continue;
        const s = hash3(Math.floor(z * 10), r, side + 7);
        det.seats.push({ x: xr, y: GROUND + r + 1, z, ang, k: s < 0.68 ? 1 + Math.floor(hash3(Math.floor(z * 10), r, 3) * 6) : 0 });
      }
    }
    // Flutlichtmasten hinter den Tribünen
    for (let z = STANDS.z0 + 10; z < STANDS.z1; z += 44) det.floods.push({ x: front + side * (2 * ROWS + 2.5), z, ang });
  }

  // ---- Start- und Zielbrücke (Stahlportal über die Bahn, Schild mit Leuchtschrift) ----
  for (const [z, text, color] of [[D.startZ - 2, 'START', 0x2ecc71], [D.finishZ, 'ZIEL', 0xe74c3c]]) {
    for (const x of [D.x0 - 1, D.x1]) for (let y = GROUND; y < GROUND + 8; y++) W.set(x, y, z, B.STEEL);
    for (let x = D.x0 - 1; x <= D.x1; x++) W.set(x, GROUND + 8, z, B.STEEL);
    det.gantries.push({ z, text, color });
    W.details.storefront.push({ x0: D.x0 + 4, w: D.x1 - D.x0 - 8, z: z + 1, dir: 1, y: GROUND + 7, cells: [], door: [0, 0], type: 'garage',
      sign: { a0: 0, a1: D.x1 - D.x0 - 8, y: GROUND + 7, text, color } });
  }
  // Startampel („Christmas Tree“) zwischen den Spuren, kurz hinter der Startlinie, Lampen zu den Fahrern (Richtung Start)
  det.tree = { x: D.cx, z: D.startZ + 6, ang: Math.PI };

  // ---- Eingangshalle (J2): Klubhaus mit großem Tor zum Fahrerlager ----
  const hall = { x0: 452, z0: 48, x1: 498, z1: 72 };
  const doors = [[8, 13], [20, 25], [32, 37]];
  const E = (yy, a, len, S) => {
    if (yy === 9) return 'band';
    if (S === 'S') {
      if (doors.some(([u0, u1]) => a >= u0 && a <= u1) && yy < 5) return 'garage';
      if (a === 41 || a === 42) return yy === 0 ? 'doorLo' : yy === 1 ? 'doorHi' : 'wall';
      if (yy === 6 || yy === 7) return a % 3 === 1 ? 'loft' : 'wall';
    }
    if (yy >= 6 && yy <= 7 && a % 4 === 2 && a < len - 1) return 'loftD';
    return 'wall';
  };
  writeBox(W, hall, 10, 7, E, new Uint8Array(N * N));
  for (let x = hall.x0; x < hall.x1; x++) for (let z = hall.z0; z < hall.z1; z++) W.set(x, GROUND + 10, z, B.ROOF);
  W.buildings.push({ ox: hall.x0, oz: hall.z0, w: hall.x1 - hall.x0, d: hall.z1 - hall.z0, h: 10, s: 9091, type: 'special', flatRoof: true });
  const cells = [];
  for (let a = 0; a < hall.x1 - hall.x0; a++) for (let yy = 0; yy < 9; yy++) { const k = E(yy, a, hall.x1 - hall.x0, 'S'); if (k !== 'wall' && k !== 'band') cells.push([a, yy, k]); }
  W.details.storefront.push({ x0: hall.x0, w: hall.x1 - hall.x0, z: hall.z1, dir: 1, y: GROUND, cells, door: [41, 2], type: 'drag',
    sign: { a0: 8, a1: 38, y: GROUND + 8, text: 'DRAG CLUB', color: 0xff3fa4 } });
  for (let z = 40; z < 74; z++) for (let x = 446; x < 500; x++) plaza(x, z);
  for (let z = 40; z < 110; z++) for (let x = 497; x < D.x0 - 1; x++) plaza(x, z);
  for (let z = 44; z < 340; z++) for (let x = D.x1 + 2 * ROWS + 2; x < 588; x++) plaza(x, z);
  for (let z = D.z0; z < 108; z++) for (let x = D.x1 + 1; x < D.x1 + 2 * ROWS + 2; x++) plaza(x, z);
  W.dragHall = { x: 484, z: hall.z1 + 1, door: { x: 484, z: hall.z1 } };
  // Musikboxen vor der Halle (Tuner-Treff)
  for (const [x, z, a] of [[458, 76, 0], [470, 76, 0], [489, 76, 0], [496, 82, -Math.PI / 2]]) det.speakers.push({ x, z, ang: a });
}

// ---------- Baumarkt (C8) ----------
export function buildBaumarkt(W) {
  const r = BAUMARKT, w = r.x1 - r.x0, h = 9;
  const dx0 = Math.floor(w / 2) - 2;
  const E = (yy, a, len, S) => {
    if (yy === h - 1) return 'band';
    if (S === 'S') {
      if (a >= dx0 && a < dx0 + 4) return yy === 0 ? 'shop' : yy === 1 ? 'shopHi' : 'wall';
      if (a > 1 && a < len - 2 && yy < 2 && a % 6 !== 0) return yy === 0 ? 'shop' : 'shopHi';
    }
    if (S === 'W' && a > 3 && a < 10 && yy < 4) return 'garage'; // Warenannahme
    return 'wall';
  };
  writeBox(W, r, h, 9, E, new Uint8Array(N * N));
  for (let x = r.x0; x < r.x1; x++) for (let z = r.z0; z < r.z1; z++) W.set(x, GROUND + h, z, B.ROOF);
  // oranger Streifen unter der Traufe
  const band = facadeId(15, 'band');
  for (let x = r.x0; x < r.x1; x++) for (const z of [r.z0, r.z1 - 1]) W.set(x, GROUND + h - 2, z, band);
  for (let z = r.z0; z < r.z1; z++) for (const x of [r.x0, r.x1 - 1]) W.set(x, GROUND + h - 2, z, band);
  W.buildings.push({ ox: r.x0, oz: r.z0, w, d: r.z1 - r.z0, h, s: 7171, type: 'special', flatRoof: true });
  const cells = [];
  for (let a = 0; a < w; a++) for (let yy = 0; yy < h; yy++) { const k = E(yy, a, w, 'S'); if (k !== 'wall' && k !== 'band') cells.push([a, yy, k]); }
  W.details.storefront.push({ x0: r.x0, w, z: r.z1, dir: 1, y: GROUND, cells, door: [dx0, 4], type: 'baumarkt',
    sign: { a0: 4, a1: w - 4, y: GROUND + h - 4, text: 'BAUMARKT', color: 0xf39c12 } });
  // Vorplatz zwischen Tür und Parkplatz, Paletten mit Ware an der Wand
  for (let x = r.x0; x < r.x1; x++) for (let z = r.z1; z < r.z1 + 2; z++) if (!W.road[x + N * z]) W.set(x, GROUND - 1, z, B.PLAZA);
  W.dragDetails.pallets = [];
  for (let x = r.x0 + 2; x < r.x0 + dx0 - 2; x += 2.2) W.dragDetails.pallets.push({ x, z: r.z1 + 0.8, k: Math.floor(hash3(Math.floor(x), 2, 5) * 3) });
  for (let x = r.x0 + dx0 + 7; x < r.x1 - 2; x += 2.2) W.dragDetails.pallets.push({ x, z: r.z1 + 0.8, k: Math.floor(hash3(Math.floor(x), 2, 5) * 3) });
  W.baumarkt = { x: r.x0 + dx0 + 2, z: r.z1 + 1, door: { x: r.x0 + dx0 + 2, z: r.z1 } };
  W.parkings = W.parkings || [];
}

// Hafen-Deko der neuen Welt (Julius, 2026-12-11), alles echte 24er-Voxel:
// – Containerinseln (40-Fuß, gewellte Wände, Türen mit Verriegelungsstangen, Eckbeschläge), rundum
//   mindestens 9 m frei bis zum Gehweg, damit man um die Stapel driften kann.
// – Containerbrücke (Ship-to-Shore-Kran) an der Nordkai des Beckens: Portal über dem Hafengleis,
//   Ausleger übers Wasser, A-Bock mit Abspannungen, Katze mit Kanzel, Spreader mit Container.
// – Doppelstabmatten-Zaun entlang der Hafengrenze (layout HARBOR), Lücken an Straßen, Wasser und Strand.
// hafenTeile() liefert Bauteile mit Grundriss-Rechteck (für die Kachel-Zuordnung), hafenVox() malt sie.
import { B } from '../blocks.js';
import * as L from './layout.js';

const CW = 2.44, CH = 2.59;                 // Container: Breite, Höhe (40 Fuß: 12,19 m lang)
const CL = 12.19;
const COLS = [B.CONT_RED, B.CONT_BLUE, B.CONT_GREEN, B.CONT_ORANGE, B.CONT_WHITE, B.CONT_GREEN, B.CONT_RED, B.CONT_BLUE];
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Containerinseln (nur im Hafen, an der Kai): Mitte, Reihen quer (nebeneinander), Länge entlang x
// Hafenfläche zwischen Becken (Kaikante z 531), Hafenstraße (Gehweg x 220) und Küstenstraße (Zaun z 614):
// 3 × 4 Inseln à 3 Reihen, dazwischen 10–11 m breite Gassen zum Driften, an der Kaikante 9 m frei.
export const STACKS = [];
for (const z of [544, 563.3, 582.7, 602]) for (const x of [157.1, 179.3, 201.5]) STACKS.push({ x, z, rows: 3 });
// Containerbrücke: Mitte x, Schiene wasserseitig zW (Kaikante 405), landseitig zL, Spur ±SX
export const CRANE = { x: 162, zW: 403.2, zL: 386, sx: 8, tip: 446, back: 366, rail: [148, 214] };

function bboxOf(pts, pad) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  return [x0 - pad, z0 - pad, x1 + pad, z1 + pad];
}
const box = (cx, cz, A, O, y0, y1, m, ux = 1, uz = 0) => ({ t: 'box', cx, cz, ux, uz, A, O, y0, y1, m, bb: bboxOf([[cx - A, cz - A], [cx + A, cz + A], [cx - O, cz - O], [cx + O, cz + O]], 0.1) });
const line = (p0, p1, r, m) => ({ t: 'line', p0, p1, r, m, bb: bboxOf([[p0[0], p0[2]], [p1[0], p1[2]]], r + 0.1) });

export function hafenTeile(w) {
  const G = L.G, out = [];
  const gAt = (x, z) => w.th[w.c(x, z)];

  // ---------- Container ----------
  for (const S of STACKS) {
    const g = gAt(S.x, S.z);
    for (let r = 0; r < S.rows; r++) {
      const cz = S.z + (r - (S.rows - 1) / 2) * (CW + 0.3);
      const hs = hash(S.x * 7 + r, S.z | 0), n = 1 + Math.floor(hs * 4);   // 1–4 hoch
      for (let l = 0; l < n; l++) {
        const m = COLS[Math.floor(hash(S.x + l * 13, cz * 3 + r) * COLS.length)];
        const dx = (hash(l, r + S.z) - 0.5) * 0.25;                          // nicht ganz bündig gestapelt
        out.push({ t: 'cont', cx: S.x + dx, cz, L: CL, y0: g + l * CH, m, bb: [S.x + dx - CL / 2 - 0.1, cz - CW / 2 - 0.1, S.x + dx + CL / 2 + 0.1, cz + CW / 2 + 0.1] });
      }
    }
  }

  // ---------- Containerbrücke ----------
  const K = CRANE, g = gAt(K.x, (K.zW + K.zL) / 2), X = K.x;
  const BL = B.CRANE, BW = B.CRANE_W, BD = B.CONT_DARK;
  const yPortal = g + 12, yCross = g + 24, yBoom = g + 25.6, yBoomT = g + 27.4;
  // Kranschienen
  for (const z of [K.zW, K.zL]) out.push(box((K.rail[0] + K.rail[1]) / 2, z, (K.rail[1] - K.rail[0]) / 2, 0.09, g - 0.05, g + 0.07, B.STEEL));
  for (const sx of [-K.sx, K.sx]) for (const z of [K.zW, K.zL]) {
    const x = X + sx;
    // Fahrwerk: Rahmen und drei Räder auf der Schiene
    out.push(box(x, z, 2.1, 0.55, g + 0.62, g + 1.15, BD));
    for (const a of [-1.4, 0, 1.4]) out.push(box(x + a, z, 0.38, 0.22, g + 0.07, g + 0.62, BD));
    // Bein bis zum oberen Querträger
    out.push(box(x, z, 0.6, 0.6, g + 1.15, yCross, BL));
  }
  for (const sx of [-K.sx, K.sx]) {
    const x = X + sx;
    out.push(box(x, (K.zW + K.zL) / 2, (K.zW - K.zL) / 2 + 0.6, 0.6, yPortal, yPortal + 1.6, BL, 0, 1));   // Portalriegel (quer zur Kai)
    for (const [z0, dz] of [[K.zL + 0.6, 1], [K.zW - 0.6, -1]]) out.push(line([x, yPortal - 3, z0], [x, yPortal, z0 + dz * 3], 0.28, BL));   // Kopfbänder
    out.push(line([x, yPortal + 1.6, K.zL + 0.6], [x, yCross, K.zW - 0.6], 0.3, BL));                       // Diagonale im Oberteil
  }
  for (const z of [K.zW, K.zL]) out.push(box(X, z, K.sx + 0.6, 0.7, yCross, yBoom, BL));                // obere Querträger
  // Ausleger: zwei Kastenträger übers Wasser, Querverbände
  const gx = 2.8;
  for (const s of [-1, 1]) out.push(box(X + s * gx, (K.tip + K.back) / 2, (K.tip - K.back) / 2, 0.5, yBoom, yBoomT, BL, 0, 1));
  for (let z = K.back + 2; z <= K.tip - 1; z += 6) out.push(box(X, z, gx + 0.3, 0.2, yBoom, yBoom + 0.35, BL));
  // Maschinenhaus hinten
  out.push(box(X, K.back + 5, gx + 1.4, 5, yBoomT, yBoomT + 3.8, BW));
  out.push(box(X, K.back + 5, gx + 1.6, 5.2, yBoomT + 3.8, yBoomT + 4.1, BL));
  // A-Bock mit Kopfriegel und Abspannungen
  const zA = K.zW - 4, yA = g + 41;
  for (const s of [-1, 1]) {
    const x = X + s * gx;
    out.push(line([x, yBoomT, K.zW], [x, yA, zA], 0.45, BL));
    out.push(line([x, yBoomT, K.zL], [x, yA, zA], 0.45, BL));
    out.push(line([x, yA, zA], [x, yBoomT, K.tip - 0.5], 0.16, BW));            // Vorderabspannung zur Spitze
    out.push(line([x, yA, zA], [x, yBoomT, (K.zW + K.tip) / 2 + 4], 0.16, BW));  // Mitte
    out.push(line([x, yA, zA], [x, yBoomT + 3.8, K.back + 1], 0.18, BW));        // Rückabspannung
  }
  out.push(box(X, zA, gx + 0.6, 0.6, yA - 0.6, yA + 0.6, BL));
  // Katze, Kanzel, Seile, Spreader mit Container
  const zT = 426;
  out.push(box(X, zT, gx + 0.7, 2.2, yBoomT, yBoomT + 1.4, BW));
  out.push(box(X, zT - 3.4, 1.1, 1.1, yBoom - 2.6, yBoom, BW));                     // Kanzel
  out.push(box(X, zT - 3.4, 1.15, 1.15, yBoom - 2.0, yBoom - 0.7, B.CABIN));        // Fensterband
  out.push(box(X, zT - 3.4, 0.3, 0.3, yBoom - 0.1, yBoom + 0.1, BW));
  const ySp = g + 9.4;
  for (const a of [-1.6, 1.6]) for (const b of [-1, 1]) out.push(box(X + a, zT + b, 0.05, 0.05, ySp + 0.6, yBoom, BD));
  out.push(box(X, zT, 1.9, 1.3, ySp + 0.6, ySp + 0.9, B.CONT_YELLOW));              // Kopfblock
  out.push(box(X, zT, CL / 2, 1.22, ySp, ySp + 0.6, B.CONT_YELLOW));          // Spreader
  out.push({ t: 'cont', cx: X, cz: zT, L: CL, y0: ySp - CH, m: B.CONT_ORANGE, bb: [X - CL / 2 - 0.1, zT - 1.4, X + CL / 2 + 0.1, zT + 1.4] });

  // ---------- Kaimauer zum Meer: Abdeckkante, Fender an der Wand, Poller; Prellbock am Gleisende ----------
  for (const Q of L.KAI) {
    const len = Q.z1 - Q.z0;
    out.push(box(Q.x0 + 0.2, (Q.z0 + Q.z1) / 2, 0.3, len / 2, G - 0.35, G + 0.17, B.CONCRETE));
    for (let z = Q.z0 + 5; z < Q.z1 - 2; z += 10) {
      out.push(box(Q.x0 - 0.2, z + 5 < Q.z1 - 1 ? z + 5 : z + 2, 0.2, 0.3, L.WATER_Y - 0.6, G - 0.5, B.CONT_DARK));      // Fender
      out.push(box(Q.x0 + 1.1, z, 0.17, 0.17, G, G + 0.5, B.CONT_DARK), box(Q.x0 + 1.1, z, 0.27, 0.27, G + 0.5, G + 0.67, B.CONT_DARK));   // Poller
    }
  }
  { const x = 129.6, z = 392;
    for (const dz of [-0.72, 0.72]) out.push(box(x, z + dz, 0.14, 0.14, G, G + 1.25, B.CONT_DARK), box(x - 0.6, z + dz, 0.6, 0.12, G, G + 0.5, B.CONT_DARK));
    for (let i = 0; i < 5; i++) out.push(box(x + 0.2, z - 1.2 + i * 0.6, 0.14, 0.3, G + 0.85, G + 1.25, i % 2 ? B.CONT_WHITE : B.CONT_RED)); }

  // ---------- Zaun entlang der Hafengrenze ----------
  const H = L.HARBOR, step = 0.25;
  const footNear = (x, z, r) => {
    for (let dz = -r; dz <= r; dz += 0.5) for (let dx = -r; dx <= r; dx += 0.5) { const c = w.c(x + dx, z + dz); if (w.foot[c] || w.gcnt[c]) return true; }
    return false;
  };
  for (let i = 0; i < H.length; i++) {
    const [x0, z0] = H[i], [x1, z1] = H[(i + 1) % H.length], len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / step);
    const ok = new Uint8Array(n), ys = new Float32Array(n);
    for (let s = 0; s < n; s++) {
      const u = (s + 0.5) * step / len, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, c = w.c(x, z);
      ys[s] = w.th[c];
      const deckLow = w.dcnt[c] && w.dyD[c] - w.th[c] < 3.5;
      ok[s] = !w.wat[c] && w.th[c] >= G - 0.6 && !deckLow && !footNear(x, z, 1.5) ? 1 : 0;
    }
    // ganz kurze Reststücke weglassen
    for (let s = 0; s < n;) { let e = s; while (e < n && ok[e] === ok[s]) e++; if (ok[s] && e - s < 8) ok.fill(0, s, e); s = e; }
    if (ok.some((v) => v)) out.push({ t: 'fence', x0, z0, x1, z1, len, ok, ys, step, bb: bboxOf([[x0, z0], [x1, z1]], 0.3) });
  }
  return out;
}

const rect = (cx, cz, ux, uz, A, O) => {
  const nx = -uz, nz = ux;
  return [[cx - ux * A - nx * O, cz - uz * A - nz * O], [cx + ux * A - nx * O, cz + uz * A - nz * O], [cx + ux * A + nx * O, cz + uz * A + nz * O], [cx - ux * A + nx * O, cz - uz * A + nz * O]];
};

export function hafenVox(C, items, U) {
  const V = C.V, e = V >= 24 ? 1 / V : 0;
  for (const it of items) {
    if (it.t === 'box') {
      C.scan(rect(it.cx, it.cz, it.ux, it.uz, it.A, it.O), (k) => C.add(k, U(it.y0), U(it.y1), it.m));
    } else if (it.t === 'line') {
      const [ax, ay, az] = it.p0, [bx, by, bz] = it.p1, dx = bx - ax, dy = by - ay, dz = bz - az, Lh = Math.hypot(dx, dz), L3 = Math.hypot(dx, dy, dz), r = it.r;
      if (Lh < 1e-3) { C.scan(rect(ax, az, 1, 0, r, r), (k) => C.add(k, U(Math.min(ay, by)), U(Math.max(ay, by)), it.m)); continue; }
      const ux = dx / Lh, uz = dz / Lh, D = r / Lh, pad = r * Lh / L3;
      C.scan(rect((ax + bx) / 2, (az + bz) / 2, ux, uz, Lh / 2 + r, r), (k, px, pz) => {
        const t = ((px - ax) * ux + (pz - az) * uz) / Lh;
        const ta = Math.max(0, t - D), tb = Math.min(1, t + D); if (ta > tb) return;
        const ya = ay + dy * ta, yb = ay + dy * tb;
        C.add(k, U(Math.min(ya, yb) - pad), U(Math.max(ya, yb) + pad), it.m);
      });
    } else if (it.t === 'cont') {
      const hL = it.L / 2, W2 = CW / 2, y0 = it.y0, y1 = y0 + CH, m = it.m;
      C.scan(rect(it.cx, it.cz, 1, 0, hL, W2), (k, px, pz) => {
        const a = px - it.cx, o = pz - it.cz, A = Math.abs(a), O = Math.abs(o);
        const side = O > W2 - e, end = A > hL - e, corner = A > hL - 0.16 && O > W2 - 0.16;
        let full = (!side && !end) || corner;
        if (!full && side && !end) full = Math.floor((a + hL) * V) % 7 < 3;                 // Wellblech
        else if (!full && end) full = Math.floor((o + W2) * V) % 14 < 2;                     // Verriegelungsstangen
        if (full) C.add(k, U(y0), U(y1), m);
        else { const rb = end ? 0.25 : 0.16, rt = end ? 0.2 : 0.12; C.add(k, U(y0), U(y0 + rb), m); C.add(k, U(y1 - rt), U(y1), m); }
        if (corner) { C.add(k, U(y0), U(y0 + 0.12), B.CONT_DARK); C.add(k, U(y1 - 0.12), U(y1), B.CONT_DARK); }   // Eckbeschläge
      });
    } else if (it.t === 'fence') {
      const { x0, z0, x1, z1, len, ok, ys, step } = it, ux = (x1 - x0) / len, uz = (z1 - z0) / len, n = ok.length;
      const half = 0.5 * (Math.abs(ux) + Math.abs(uz)) / V + 1e-4, pw = Math.max(0.07, half);
      C.scan(rect((x0 + x1) / 2, (z0 + z1) / 2, ux, uz, len / 2, pw), (k, px, pz) => {
        const u = (px - x0) * ux + (pz - z0) * uz, o = Math.abs(-(px - x0) * uz + (pz - z0) * ux);
        const s = Math.floor(u / step); if (s < 0 || s >= n || !ok[s]) return;
        const y = ys[s], fu = u - s * step;
        const post = u % 2.5 < 0.13 || (s > 0 && !ok[s - 1] && fu < 0.13) || (s + 1 < n && !ok[s + 1] && step - fu < 0.13);
        if (post) { C.add(k, U(y - 0.2), U(y + 2.12), B.CONT_DARK); return; }
        if (o > half) return;
        if (Math.floor(u * V) % 5 === 0) C.add(k, U(y + 0.04), U(y + 2.02), B.FENCE);   // senkrechte Stäbe
        for (const h of [0.06, 0.7, 1.34, 1.94]) C.add(k, U(y + h), U(y + h) + Math.max(1, Math.round(0.08 * V)), B.FENCE);   // Doppelstäbe waagrecht
      });
    }
  }
}

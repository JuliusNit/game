// Backstein-Fabriken im Gewerbegebiet der neuen Welt (Julius, 2026-12-16, nach zwei Fotos), alles echte 24er-Voxel:
// – 'werk': zwei- bis dreigeschossiges Fabrikgebäude aus rotem Backstein: Lisenen zwischen den Fensterachsen,
//   hohe Fenster mit Segmentbogen, dunklem Ziegelsturz, Steinsohlbank und Sprossen aus Stahl, Sockel, gestuftes
//   Kranzgesims mit Zahnschnitt, Satteldach mit Ortgang-Abdeckung, Rundfenster im Giebel, Kaminstutzen,
//   Regenfallrohre, Stahltür mit Vordach. Daneben ein Werkhof mit 1–2 hohen runden Schornsteinen (Sockel,
//   Ringbänder, Kopf mit Ruß) und rostigen Tanks (Leiter, Geländer, Rohr zur Fabrik).
// – 'halle': lange Werkhalle, innen hohl: Backsteinwände mit hohen Rundbogenfenstern (Sprossen, teils
//   zerbrochene Scheiben), innen Ziegelpfeiler mit Kranbahn, Stahlfachwerk-Binder, Pfetten, Hängelampen,
//   Dach mit Oberlichtbändern und Dachreiter (Laterne), teils fehlende Platten; große Tore in beiden Giebeln,
//   man kann durchfahren.
// planFab läuft im Hauptthread (haeuser.js), fabVox malt in den Kachel-Workern (über towerVox).
import { PALETTE, T as TX } from '../blocks.js';
import { propVox, LH } from './lagerhalle.js';

const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- Farben: feste IDs 72–99 (in der neuen Welt frei) ----------
let nid = 72;
const reg = (cols, extra = {}) => cols.map((c) => { const k = nid++; PALETTE[k] = { color: c, ...extra }; return k; });
const BRICK = reg([0x8c3b27, 0x9b4930, 0x7e3425, 0xa2553a], { tile: TX.BRICK, jitter: 0.05 });
const [BRICKD, BRICKS] = reg([0x5c2a1f, 0x4a3530], { tile: TX.BRICK, jitter: 0.05 });
const [STONE, FLOOR] = reg([0xb8ab93, 0x7b786f], { tile: TX.CONCRETE, jitter: 0.03 });
const [ROOFT, ROOFR, ROOFR2, FRAME, GLASSF, GLASSK, STEEL, TANKC, SOOT, DOORG] =
  reg([0x3b3937, 0x6d4b36, 0x56392a, 0x2c2f31, 0x3c4a50, 0x93a9a2, 0x3a3e41, 0x4b3b31, 0x231d1b, 0x3e5a49]);
const RUST = reg([0x7a4a2d, 0x8c5c37, 0x60493d], { jitter: 0.06 });
const [HOLE] = reg([0x15181a]);   // zerbrochene Scheibe vor massivem Körper (Werk): dunkel statt Ziegel dahinter
if (nid > 100) throw new Error('fabrik: Farb-IDs überlaufen');

const SB = 0.2;        // Wandfläche liegt 0,2 m hinter der Grundrisskante (Lisenen, Sockel und Gesims stehen vor)
const CP = 0.75;       // Eckpfeiler
const rect = (cx, cz, ux, uz, A, O) => {
  const nx = -uz, nz = ux;
  return [[cx - ux * A - nx * O, cz - uz * A - nz * O], [cx + ux * A - nx * O, cz + uz * A - nz * O], [cx + ux * A + nx * O, cz + uz * A + nz * O], [cx - ux * A + nx * O, cz - uz * A + nz * O]];
};

// Achsen einer Wand der Länge Ls: Lisenen-Mitten (innen) und Fenster-Mitten
function bays(Ls, P0) {
  const nb = Math.max(2, Math.round((Ls - 2 * CP) / P0)), bw = (Ls - 2 * CP) / nb;
  const pil = [], cs = [];
  for (let i = 1; i < nb; i++) pil.push(CP + i * bw);
  for (let i = 0; i < nb; i++) cs.push(CP + (i + 0.5) * bw);
  return { Ls, nb, bw, pil, cs };
}

// o: Ecke, t: Längsrichtung, n: Querrichtung, L × D Meter, Boden auf yP; ds: Seite w = 0 ↔ w = D tauschen
export function planFab(o, t, n, L, D, yP, yLow, hid, kind, ds, garage = false) {
  const h = (k) => hsh(hid, k, 577);
  const T = { gew: 1, fab: 1, t: kind, id: hid, o, tv: t, nv: n, L, D, ds, y: yP, yl: yLow - yP };
  T.wall = BRICK[Math.floor(h(1) * BRICK.length)];
  const W2 = (u, w) => { const v = ds ? D - w : w; return [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]; };
  const props = [], extra = [];
  let pk = 0; const rnd = () => h(200 + pk++);
  const ymaxA = [];
  if (kind === 'werk') {
    const A = 9, rot = h(2) < 0.5;                      // Werkhof (Schornsteine, Tanks) an einem Giebel
    T.b0 = rot ? A : 0; T.b1 = rot ? L : L - A;
    const Lb = T.b1 - T.b0;
    T.nf = h(3) < 0.3 ? 3 : 2; T.FL = 4.2; T.base = 0.9; T.He = T.base + T.nf * T.FL + 0.9;
    T.rise = D / 2 * 0.42;
    T.sides = [bays(Lb, 3.9), bays(Lb, 3.9), bays(D, 3.9), bays(D, 3.9)];
    const op = [[], [], [], []];
    const doorBay = 1 + Math.floor(h(5) * Math.max(1, T.sides[0].nb - 2));
    for (let s = 0; s < 4; s++) {
      const S = T.sides[s], hw = Math.min(0.95, S.bw / 2 - 0.55);
      S.cs.forEach((c, i) => {
        for (let f = 0; f < T.nf; f++) {
          if (s === 0 && f === 0 && i === doorBay) { op[s].push({ c, hw: 1.05, y0: 0, y1: 2.55, ar: 0.35, k: 'door' }); continue; }
          const y0 = T.base + f * T.FL + 0.85, ar = hw * 0.32, y1 = T.base + (f + 1) * T.FL - 0.95 - ar;
          op[s].push({ c, hw, y0, y1, ar, k: 'win', brk: 0.04 });
        }
      });
      if (s >= 2) op[s].push({ c: D / 2, r: 0.62, yc: T.He + T.rise * 0.42, k: 'ocu' });
    }
    T.op = op; T.door = T.sides[0].cs[doorBay];
    T.stack = { u: Lb * (h(6) < 0.5 ? 0.18 : 0.82), w: D / 2 + 1.6 };   // Kaminstutzen auf dem Dach
    // Werkhof: Schornsteine und Tanks (Weltkoordinaten)
    const uc = rot ? A / 2 : L - A / 2, nch = L >= 33 ? (h(7) < 0.4 ? 2 : 1) : (h(7) < 0.45 ? 1 : 0);
    let wq = 2.6;
    for (let i = 0; i < nch; i++) {
      const H = 26 + h(8 + i) * 12, r0 = 1.5, r1 = 1.0, [x, z] = W2(uc, wq);
      extra.push({ t: 'chim', x, z, ux: t[0], uz: t[1], H, r0, r1, m: T.wall }); ymaxA.push(H);
      wq += 4.4;
    }
    wq += 0.4;
    while (true) {
      const R = 1.5 + rnd() * 0.7;
      if (wq + 2 * R > D - 0.3) break;
      const Ht = 5.5 + rnd() * 3.5, wcT = wq + R, [x, z] = W2(uc + (rnd() - 0.5) * 1.2, wcT);
      const away = [t[0] * (rot ? -1 : 1), t[1] * (rot ? -1 : 1)];   // Leiter zur Gassenseite (weg von der Fabrik)
      extra.push({ t: 'tank', x, z, R, H: Ht, m: RUST[Math.floor(rnd() * RUST.length)], lx: away[0], lz: away[1] });
      // Rohr vom Tank zur Giebelwand der Fabrik
      const ph = 2.4 + rnd() * 2.2, ge = rot ? A + SB : L - A - SB, [gx, gz] = W2(ge, wcT);
      extra.push({ t: 'pipe', x0: x, z0: z, x1: gx, z1: gz, y: ph, r: 0.16 });
      ymaxA.push(Ht + 2);
      wq += 2 * R + 0.8;
    }
    // Requisiten an den Längswänden (höchstens 1,2 m vor der Wand), nicht vor der Tür
    for (const [ww, back] of [[-0.55, -1], [D + 0.55, 1]]) {
      for (let u = 2; u < Lb - 2; u += 3.5 + rnd() * 4) {
        if (rnd() > 0.4 || (back < 0 && Math.abs(u - T.door) < 3)) continue;
        const k = Math.floor(rnd() * 3), [x, z] = W2(T.b0 + u, ww);
        if (k === 0) for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) { const [bx, bz] = W2(T.b0 + u + i * 0.62, ww); props.push({ t: 'bar', x: bx, z: bz, y: yP, m: LH.BARREL[Math.floor(rnd() * LH.BARREL.length)] }); }
        else if (k === 1) { props.push({ t: 'pal', x, z, ux: t[0], uz: t[1], y: yP }); props.push({ t: 'crate', x, z, ux: t[0], uz: t[1], A: 0.5, O: 0.34, H: 0.6 + rnd() * 0.4, y: yP + 0.14 }); }
        else props.push({ t: 'tire', x, z, y: yP, n: 2 + Math.floor(rnd() * 4) });
      }
    }
    if (h(9) < 0.6) { const [x, z] = W2(T.b0 + T.door + 1.9, -0.7), f = ds ? [-n[0], -n[1]] : [n[0], n[1]]; props.push({ t: 'man', x, z, ux: -f[0], uz: -f[1], y: yP, vest: rnd() < 0.5 ? LH.VESTO : LH.VESTY, hel: rnd() < 0.5 ? LH.HELW : LH.HELY, k: 0 }); }
  } else {
    T.b0 = 0; T.b1 = L;
    T.He = 11 + Math.round(h(3) * 3) * 0.75; T.base = 0.9; T.rise = D / 2 * 0.48; T.WT = 0.6;
    T.decay = h(4) < 0.65 ? 0.3 : 0.07;
    T.sides = [bays(L, 6), bays(L, 6), bays(D, 5.2), bays(D, 5.2)];
    T.PH = T.He - 3.4;                                   // Kranbahn-Höhe
    const op = [[], [], [], []], GH = 4.2;
    for (let s = 0; s < 4; s++) {
      const S = T.sides[s];
      if (s >= 2) {
        op[s].push({ c: D / 2, hw: GH, y0: 0, y1: 5.9, ar: 1.1, k: 'gate' });
        op[s].push({ c: D / 2, r: 1.35, yc: T.He + T.rise * 0.36, k: 'ocu', brk: T.decay });
        S.pil = S.pil.filter((p) => Math.abs(p - D / 2) > GH + 0.6);
      }
      const hw = Math.min(1.7, S.bw / 2 - 0.65);
      for (const c of S.cs) {
        if (s >= 2 && Math.abs(c - D / 2) < GH + hw + 0.6) continue;
        const ar = hw * 0.55;
        op[s].push({ c, hw, y0: 2.0, y1: T.He - 1.5 - ar, ar, k: 'win', brk: T.decay });
      }
    }
    T.op = op;
    // Hängelampen an jedem zweiten Binder
    // Requisiten innen an den Längswänden (Fahrgasse in der Mitte frei) und außen an den Längswänden
    const wi = SB + T.WT + 0.95;
    // als Spieler-Garage (Alte Lagerhalle) innen leer: dort steht die Einrichtung der Garage
    for (const [ww, back] of garage ? [[-0.55, -1], [D + 0.55, 1]] : [[wi, 1], [D - wi, -1], [-0.55, -1], [D + 0.55, 1]]) {
      for (let u = 3; u < L - 3; u += 3 + rnd() * 5) {
        if (rnd() > 0.45) continue;
        const k = Math.floor(rnd() * 4), [x, z] = W2(u, ww);
        if (k === 0) for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) { const [bx, bz] = W2(u + (i % 2) * 0.62, ww + back * Math.floor(i / 2) * 0.6); props.push({ t: 'bar', x: bx, z: bz, y: yP, m: LH.BARREL[Math.floor(rnd() * LH.BARREL.length)] }); }
        else if (k === 1) { props.push({ t: 'pal', x, z, ux: t[0], uz: t[1], y: yP }); props.push({ t: 'crate', x, z, ux: t[0], uz: t[1], A: 0.5, O: 0.34, H: 0.6 + rnd() * 0.4, y: yP + 0.14 }); }
        else if (k === 2) props.push({ t: 'tire', x, z, y: yP, n: 1 + Math.floor(rnd() * 5) });
        else props.push({ t: 'pal', x, z, ux: t[0], uz: t[1], y: yP });
      }
    }
    if (!garage && h(9) < 0.5) { const [x, z] = W2(L * (0.3 + h(10) * 0.4), D / 2 + 2.5); props.push({ t: 'man', x, z, ux: t[0], uz: t[1], y: yP, vest: LH.VESTO, hel: LH.HELY, k: 0 }); }
  }
  T.props = props; T.extra = extra;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [u, w] of [[-2, -2], [L + 2, -2], [L + 2, D + 2], [-2, D + 2]]) { const p = W2(u, w); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  T.bb = [x0, z0, x1, z1];
  T.ymax = Math.max(T.He + T.rise + 3, ...ymaxA);
  return T;
}

// ---------- Malen ----------
export function fabVox(C, T) {
  const V = C.V, U = (m) => Math.round(m * V);
  bodyVox(C, T, V, U);
  for (const it of T.extra) extraVox(C, it, T.y, V, U);
  for (const p of T.props) propVox(C, p, V, U);
}

// Öffnungsoberkante bei Abstand ds von der Mitte (Segmentbogen als Ellipsenstück)
const archTop = (q, ds, grow = 0) => q.y1 + (q.ar + grow) * Math.sqrt(Math.max(0, 1 - (ds / (q.hw + grow)) ** 2));

function bodyVox(C, T, V, U) {
  const { o, tv: t, nv: n, D, ds, He, rise, op, sides } = T, y = T.y, yl = T.yl;
  const b0 = T.b0, Lb = T.b1 - T.b0, wc = D / 2, hall = T.t === 'halle', WT = hall ? T.WT : 9;
  const e = 1 / V, fine = V >= 16, wall = T.wall, base = T.base;
  const roofC = hall ? ROOFR : ROOFT, roofC2 = hall ? ROOFR2 : FRAME;
  const roofY = (w) => He + rise * (1 - Math.abs(w - wc) / (D / 2));
  const hid = T.id;
  const rib = Math.max(3, Math.round(0.25 * V));
  const pad = 1.6, cx = o[0] + t[0] * (b0 + Lb / 2) + n[0] * D / 2, cz = o[1] + t[1] * (b0 + Lb / 2) + n[1] * D / 2;
  // Lisene an Stelle s einer Seite?
  const isPil = (S, s) => s < CP || s > S.Ls - CP || S.pil.some((p) => Math.abs(s - p) < 0.3);
  // innere Binder / Pfeiler (Halle): Lisenen der Längsseiten
  const ub = sides[0].pil;
  const iw0 = SB + WT, iw1 = D - SB - WT, iu0 = SB + WT, iu1 = Lb - SB - WT;
  // Dachreiter / Oberlichter (Halle)
  const LU0 = 2.2, LU1 = Lb - 2.2, SK0 = 2.3, SK1 = 5.2, yR = He + rise, yLt = yR + 1.3;

  C.scan(rect(cx, cz, t[0], t[1], Lb / 2 + pad, D / 2 + pad), (k, px, pz) => {
    const u = (px - o[0]) * t[0] + (pz - o[1]) * t[1] - b0, bb = (px - o[0]) * n[0] + (pz - o[1]) * n[1];
    const w = ds ? D - bb : bb;
    const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
    const dS = [w, D - w, u, Lb - u];
    let side = 0; for (let i = 1; i < 4; i++) if (dS[i] < dS[side]) side = i;
    const d = dS[side], S = sides[side], s = side < 2 ? u : w;
    const inFoot = u >= 0 && u <= Lb && w >= 0 && w <= D;
    const yt = roofY(w);
    const ops = op[side];

    // ---- Wand / Körper ----
    if (inFoot) {
      const interior = hall && u > iu0 && u < iu1 && w > iw0 && w < iw1;
      if (d >= SB && !interior) {
        // Mauer (Werk: massiv; Halle: Wandstärke WT)
        add(yl, yt - 0.22, wall);
        if (d < SB + 0.3) add(yl, base, BRICKD);                                  // Sockel
        // Ortgang-Abdeckung über den Giebelwänden
        if (side >= 2 && d < SB + 0.5) add(yt - 0.22, yt + 0.2, STONE);
        // Öffnungen
        for (const q of ops) {
          if (q.k === 'ocu') {
            const dw = Math.abs(s - q.c); if (dw > q.r + 0.25) continue;
            const hr = Math.sqrt(Math.max(0, (q.r + 0.24) ** 2 - dw * dw));
            if (d < SB + 0.3) add(q.yc - hr, q.yc + hr, BRICKD);
            if (dw >= q.r) continue;
            const hv = Math.sqrt(q.r * q.r - dw * dw);
            if (d < SB + 0.22 || (hall && d >= SB + 0.22 + e * 1.01)) add(q.yc - hv, q.yc + hv, 0);
            else if (d < SB + 0.22 + e * 1.01) glaze(add, s - (q.c - q.r), 2 * q.r, q.yc - hv, q.yc + hv, q.brk || 0, side, hid, fine, e);
            continue;
          }
          const dd = Math.abs(s - q.c);
          if (dd > q.hw + 0.3) continue;
          // Sturz aus dunklen Ziegeln
          if (d < SB + 0.3 && dd < q.hw + 0.25) add(dd < q.hw ? archTop(q, dd) : q.y1, archTop(q, dd, 0.25) + 0.04, BRICKD);
          if (dd >= q.hw) continue;
          const top = archTop(q, dd), rev = 0.24;
          const through = hall || q.k === 'gate';
          if (q.k === 'gate') { add(0, top, 0); continue; }
          if (d < SB + rev) { add(q.y0, top, 0); if (q.k === 'win') add(q.y0 - 0.14, q.y0, STONE); continue; }
          if (d < SB + rev + e * 1.01) {
            if (q.k === 'door') {
              add(q.y0, top, DOORG);
              if (fine && (Math.abs(dd) < e * 0.6 || dd > q.hw - 0.08)) add(q.y0, top, FRAME);
              if (fine) for (const yy of [0.5, 1.4]) add(q.y0 + yy, q.y0 + yy + e, FRAME);
            } else glaze(add, s - (q.c - q.hw), 2 * q.hw, q.y0, top, q.brk || 0, side * 100 + Math.round(q.c), hid, fine, e, q.y0, !hall);
            continue;
          }
          if (through && d < SB + WT) add(q.y0, top, 0);
        }
      } else if (d < SB) {
        // vor der Wandfläche: Lisenen, Sockel, Gesims, Sohlbänke
        const inGate = ops.some((q) => q.k === 'gate' && Math.abs(s - q.c) < q.hw);
        const pil = isPil(S, s);
        if (!inGate) add(yl, base, BRICKD);
        if (pil && !inGate) add(base, He - 0.9, wall);
        if (d >= SB - 0.07) add(He - 0.95, He, wall);
        else if (d >= SB - 0.14) { add(He - 0.55, He, wall); if (fine && Math.floor(s * 4 + 100) % 2 === 0) add(He - 0.72, He - 0.55, wall); }
        else add(He - 0.36, He, BRICKD);
        if (!pil && d >= SB - 0.08) for (const q of ops) if (q.k === 'win' && Math.abs(s - q.c) < q.hw + 0.12) add(q.y0 - 0.14, q.y0, STONE);
        // Regenfallrohre an den Ecken der Längsseiten
        if (side < 2 && d < 0.14 && d > 0.0 && (Math.abs(s - 1.0) < 0.07 || Math.abs(s - (Lb - 1.0)) < 0.07)) add(0.1, He - 0.1, FRAME);
        // Ortgang über den Lisenen-Kanten der Giebel
        if (side >= 2 && d >= SB - 0.12) add(yt - 0.22, yt + 0.2, STONE);
      }
      if (interior) {
        add(-0.08, 0.02, FLOOR);
        // Pfeiler, Kranbahn, Stahlstützen an den Längswänden
        const dw = Math.min(w - iw0, iw1 - w);
        const nearUb = ub.reduce((m, p) => Math.min(m, Math.abs(u - p)), 9);
        if (dw < 0.8 && nearUb < 0.45) add(0, T.PH, wall);
        if (dw >= 0.1 && dw < 0.7) { add(T.PH, T.PH + 0.14, STEEL); add(T.PH + 0.6, T.PH + 0.74, STEEL); }
        if (dw >= 0.33 && dw < 0.47) add(T.PH + 0.14, T.PH + 0.6, STEEL);
        if (dw < 0.35 && nearUb < 0.15) add(T.PH + 0.74, He - 0.2, STEEL);
        // Binder (Stahlfachwerk) über jeder Lisenen-Achse
        const yr = yt - 0.2, lo = He - 0.9;
        if (nearUb < 0.1) {
          add(lo, lo + 0.2, STEEL);                                                  // Untergurt
          add(yr - 0.24, yr, STEEL);                                                 // Obergurt
          const PW = 1.6, x = w - iw0, j = Math.floor(x / PW), f = x / PW - j;
          const hi = yr - 0.24, l2 = lo + 0.2;
          if (f * PW < 0.1 || (1 - f) * PW < 0.1) add(l2, hi, STEEL);
          else {
            const sl = (hi - l2) / PW, yd = j % 2 === 0 ? l2 + (hi - l2) * f : hi - (hi - l2) * f, th = 0.07 * Math.sqrt(1 + sl * sl) + 0.5 * sl / V;
            add(Math.max(l2, yd - th), Math.min(hi, yd + th), STEEL);
          }
          // Hängelampe an jedem zweiten Binder
          if (fine && ub.indexOf(ub.find((p) => Math.abs(u - p) < 0.1)) % 2 === 0) {
            for (const lw of [D * 0.3, D * 0.7]) {
              const r = Math.hypot(w - lw, nearUb);
              if (r < 0.02 + e) add(lo - 1.6, lo, FRAME);
              if (r < 0.32) add(lo - 1.75, lo - 1.6, STEEL);
              if (r < 0.2) add(lo - 1.8, lo - 1.75, LH.LAMP);
            }
          }
        }
        // Pfetten
        if (fine && ((Math.abs(w - wc) + 0.5) % 2.0) < 0.13 && Math.abs(w - wc) > 1.5) add(yr - 0.18, yr, STEEL);
      }
    }

    // ---- Dach ----
    const inRoofU = u >= 0.02 && u <= Lb - 0.02, inRoofW = w >= -0.35 && w <= D + 0.35;
    if (inRoofU && inRoofW) {
      const aw = Math.abs(w - wc), over = w < 0 || w > D;
      const nearUb = ub.reduce((m, p) => Math.min(m, Math.abs(u - p)), 9);
      if (hall && u > LU0 && u < LU1 && aw < 1.85) {
        // Dachreiter: verglaste Seiten, flaches Satteldach darüber
        const yL = yLt + 0.3 * (1 - aw / 1.85);
        add(yL - 0.15, yL, roofC);
        if (aw >= 1.6) add(yt - 0.2, yt, roofC);
        else if (aw >= 1.45) {
          const pu = 0.7, xi = ((u % pu) + pu) % pu;
          add(yt - 0.2, yt + 0.12, STEEL); add(yLt - 0.12, yL - 0.15, STEEL);
          if (xi < 0.07 || !fine) add(yt + 0.12, yLt - 0.12, STEEL);
          else if (aw >= 1.53 && hsh(hid, Math.floor(u / pu), w > wc ? 7 : 8) >= T.decay) add(yt + 0.12, yLt - 0.12, GLASSK);
        }
        if (Math.abs(u - LU0) < 0.12 || Math.abs(u - LU1) < 0.12) add(yt - 0.2, yL - 0.15, roofC);   // Stirnseiten
      } else if (hall && !over && aw > SK0 && aw < SK1 && u > 1.2 && u < Lb - 1.2 && nearUb > 0.3) {
        // Oberlichtband: Sprossen und Scheiben, manche fehlen
        const pu = 0.75, pw = 0.97, xu = ((u % pu) + pu) % pu, xw = (aw - SK0) % pw;
        if (xu < 0.06 || xw < 0.06 || !fine) add(yt - 0.2, yt + 0.04, STEEL);
        else if (hsh(hid, Math.floor(u / pu) * 7 + Math.floor((aw - SK0) / pw), w > wc ? 3 : 4) >= T.decay * 1.3) add(yt - 0.06, yt, GLASSK);
      } else {
        let miss = false;
        if (hall && !over && aw > 0.4 && u > iu0 && u < iu1 && nearUb > 0.3) miss = hsh(hid, Math.floor(u / 1.5), Math.floor(w / 1.25) + 31) < T.decay * 0.22;
        if (!miss) {
          add(yt - (hall ? 0.2 : 0.25), yt, roofC);
          if (fine && Math.floor((u + 50) * V) % rib === 0) add(yt, yt + e, roofC2);   // Wellblech-Rippen bzw. Bahnenstöße
          if (aw < 0.2) add(yt, yt + 2 * e, hall ? STEEL : FRAME);                    // First
        }
      }
      if (w < -0.25 || w > D + 0.25) add(yt - 0.38, yt + e, FRAME);                   // Traufblende
    }
    // Vordach über der Tür (Werk)
    if (!hall && side === 0 && d < 0 && d > -1.45 && Math.abs(u - T.door) < 1.7 && u > 0 && u < Lb) {
      add(3.25, 3.38, FRAME);
      if (d < -1.33) add(3.12, 3.38, FRAME);
      if (fine && Math.abs(Math.abs(u - T.door) - 1.5) < 0.05) { const yb = 2.55 + (-d) / 1.35 * 0.7; add(yb - 0.05, yb + 0.05, FRAME); }
    }
    // Kaminstutzen auf dem Dach (Werk)
    if (!hall && Math.abs(u - T.stack.u) < 0.5 && Math.abs(w - T.stack.w) < 0.7) {
      add(He, yR + 1.6, wall);
      add(yR + 1.6, yR + 1.75, STONE);
      if (Math.abs(u - T.stack.u) < 0.3 && Math.abs(w - T.stack.w) < 0.45) add(yR + 1.2, yR + 1.75, 0);
    }
  });
}

// Fenster-/Oberlicht-Verglasung in einer Säule: x = Lage in der Öffnung (0..W), Sprossen im Raster, manche Scheiben fehlen
function glaze(add, x, W, y0, y1, brk, sid, hid, fine, e, yA = y0, dark = false) {
  const nc = Math.max(2, Math.round(W / 0.42)), pw = W / nc, ci = Math.min(nc - 1, Math.floor(x / pw)), xi = x - ci * pw;
  if (!fine) { add(y0, y1, GLASSF); return; }
  if (xi < 0.045 || pw - xi < 0.02 || x < 0.07 || W - x < 0.07) { add(y0, y1, FRAME); return; }
  const ph = 0.4;
  let r = 0;
  for (let yy = yA; yy < y1; yy += ph, r++) {
    const a = Math.max(yy, y0), b = Math.min(yy + ph, y1);
    if (b <= a) continue;
    add(a, Math.min(b, a + 0.045), FRAME);
    if (!(brk && hsh(hid, sid * 61 + ci, r + 17) < brk)) add(Math.min(b, a + 0.045), b, GLASSF);
    else if (dark) add(Math.min(b, a + 0.045), b, HOLE);
  }
  add(y1 - 0.05, y1, FRAME);
}

function extraVox(C, it, y, V, U) {
  const e = 1 / V, fine = V >= 16;
  if (it.t === 'chim') {
    const { H, r0, r1 } = it, B0 = 1.85, PB = 2.8;
    const rAt = (yy) => r0 - (r0 - r1) * Math.max(0, yy - PB) / (H - PB);
    C.scan(rect(it.x, it.z, it.ux, it.uz, B0 + 0.15, B0 + 0.15), (k, px, pz) => {
      const dx = px - it.x, dz = pz - it.z, a = Math.abs(dx * it.ux + dz * it.uz), b = Math.abs(-dx * it.uz + dz * it.ux), dd = Math.hypot(dx, dz);
      const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
      if (a < B0 && b < B0) { add(-0.6, PB, BRICKD); }
      if (a < B0 + 0.12 && b < B0 + 0.12) add(PB, PB + 0.22, STONE);
      if (dd < r0) {
        const ym = dd <= r1 ? H : PB + (r0 - dd) / (r0 - r1) * (H - PB);
        add(PB, ym, it.m);
        if (ym > H - 4) add(Math.max(PB, H - 4), ym, BRICKS);
      }
      for (let hb = PB + 6; hb < H - 3; hb += 7) if (dd < rAt(hb) + e * 1.01) add(hb, hb + 0.3, BRICKD);   // Ringbänder
      if (dd < r1 + 0.24) add(H - 1.3, H + 0.05, SOOT);                                                   // Kopf
      if (dd < r1 - 0.28) add(H - 3, H + 0.1, 0);                                                         // hohl
      if (fine && Math.abs(dd - (r1 + 0.05)) < 0.03 && Math.abs(Math.atan2(dz, dx)) < 0.04) add(H, H + 1.2, FRAME);   // Blitzableiter
    });
  } else if (it.t === 'tank') {
    const { R, H } = it, cap = R * 0.28;
    const lx = it.x + it.lx * (R + 0.2), lz = it.z + it.lz * (R + 0.2), qx = -it.lz, qz = it.lx;
    C.scan(rect(it.x, it.z, 1, 0, R + 0.45, R + 0.45), (k, px, pz) => {
      const dx = px - it.x, dz = pz - it.z, dd = Math.hypot(dx, dz);
      const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
      if (dd < R + 0.25) add(-0.3, 0.3, LH.CONC);                                       // Fundament
      if (dd < R) {
        add(0.3, H, it.m);
        add(H, H + cap * (1 - dd / R) + e, TANKC);                                       // Kegeldach
        if (fine && dd > R - e * 1.01) for (let yy = 1.5; yy < H - 0.3; yy += 1.2) add(yy, yy + e, TANKC);   // Schüsse
        if (dd > R - e * 1.01 && Math.floor(Math.atan2(dz, dx) * 7 + 50) % 9 === 0) add(0.3, H * 0.55, RUST[2]);   // Rostfahnen
      }
      // Geländer oben
      if (fine && dd > R - 0.1 && dd < R - 0.04) { add(H + 0.95, H + 1.0, FRAME); if ((((Math.atan2(dz, dx) + 4) * R) % 1.2) < 0.06) add(H, H + 1.0, FRAME); }
      // Steigleiter auf der Außenseite
      const la = (px - lx) * it.lx + (pz - lz) * it.lz, lq = (px - lx) * qx + (pz - lz) * qz;
      if (Math.abs(la) < 0.04 + e * 0.5) {
        if (Math.abs(Math.abs(lq) - 0.22) < 0.03 + e * 0.5) add(0.3, H + 1.0, FRAME);
        else if (fine && Math.abs(lq) < 0.22) for (let yy = 0.6; yy < H + 0.8; yy += 0.3) add(yy, yy + e, FRAME);
      }
    });
  } else if (it.t === 'pipe') {
    const dx = it.x1 - it.x0, dz = it.z1 - it.z0, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, r = it.r;
    C.scan(rect((it.x0 + it.x1) / 2, (it.z0 + it.z1) / 2, ux, uz, l / 2, r + 0.05), (k, px, pz) => {
      const a = (px - it.x0) * ux + (pz - it.z0) * uz, q = Math.abs(-(px - it.x0) * uz + (pz - it.z0) * ux);
      const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
      const fl = fine && (a < 0.12 || l - a < 0.12 || Math.abs(a - l / 2) < 0.06);
      const rr = fl ? r + 0.05 : r;
      if (q < rr) { const hv = Math.sqrt(rr * rr - q * q); add(it.y - hv, it.y + hv, fl ? STEEL : TANKC); }
      if (Math.abs(a - l / 2) < 0.07 && q < 0.06) add(0, it.y - r, STEEL);                 // Stütze
    });
  }
}

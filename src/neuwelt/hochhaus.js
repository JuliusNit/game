// Hochhäuser der neuen Welt (Julius, 2026-12-11): die dunkelgrünen Platzhalter-Blöcke (Höhe ≥ 26 m) werden echte
// Voxel-Hochhäuser mit 24 Voxeln/m (Regel 5), gröber nur als Detailstufe in der Ferne.
// Vorbilder: Shinjuku (weiße Lochfassaden, braunes Pfeilerraster, Dachaufbauten, rote Schilder, Gitterturm),
// Tokio (Grünglas mit waagrechten Bändern, runde Ecken, Rundkrone mit Hubschrauber-Landeplatz),
// Frankfurt (Dunkelglas-Raster mit Rücksprüngen und Mast, weiße Lamellen, schräge Kronen), Blauglas mit Steinkern.
//
// Fließende Übergänge statt Abwechseln: jeder Stil ist ein Zahlenvektor (Glasanteil, Bänder, Lamellen, Rippen,
// Steinkern, Diagonalgitter, Eckradius, Fase, Rücksprünge, Sockel, Farben, Kronen-Gewichte) mit einem Mittelpunkt
// in der Stadt. Jeder Turm mischt alle Stile nach Abstand (verzerrtes Feld, keine geraden Grenzen). Unten zählt der
// nächste Stil stärker, nach oben mischen sie sich mehr – im Übergang entstehen Mischformen (Steinsockel mit
// Grünglas-Bändern, Dunkelglas mit runden Ecken, Lamellen über Lochfassade …).
//
// planTower (Hauptthread, haeuser.js) rechnet alles Nötige als reine Zahlen aus (geht per postMessage an die Worker),
// towerVox malt die Türme spaltenweise in eine Kachel (wie bankhaus.js).
import { PALETTE, T as TX } from '../blocks.js';
import { midOps, midLOD } from './mittelhaus.js';
import { cafeOps, cafeLOD } from './cafeplatz.js';
import { gewVox } from './lagerhalle.js';
import { fabVox } from './fabrik.js';
import { kleinVox } from './kleinhaus.js';
import { ladenOps, dekoOps, ortLOD, downOps } from './orte.js';

const FL = 3.75, LOB = 5.0;
const CEN = [540, 600];
const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const lerp = (a, b, t) => a + (b - a) * t;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const ru = (a, b, r) => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));

// ---------- Farben (feste IDs 224–253, facadeId bleibt darunter) ----------
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const STONE_C = [0xeeebe4, 0xd8d7d2, 0xdcccaa, 0xc4ad86, 0xb58a7a, 0x8c6c5a, 0x9b9c99, 0x5c5e62];
const GLASS_C = [0x3e8c84, 0x5aa7a0, 0x8db4cc, 0x40709f, 0x24395a, 0x2e3d3b, 0x6d8593, 0x3d4f5e, 0xa8b7bf, 0x1f2428, 0x7aa3b8, 0x4d6a6a];
const FRAME_C = [0xc9cdd0, 0x2a2e33, 0xf3f3ee, 0x5b4634, 0x7a8086];
let nid = 224;
const reg = (cols, extra) => cols.map((c) => { const k = nid++; PALETTE[k] = { color: c, ...extra }; return k; });
const ID_S = reg(STONE_C, { tile: TX.CONCRETE }), ID_G = reg(GLASS_C, {}), ID_F = reg(FRAME_C, {});
// beleuchtete Fenster: gleiche Glasfarben, nachts selbstleuchtend (eigenes Mesh, welt.js winMat), feste IDs 128–139
const LIT = (() => { const s = nid; nid = 128; const ids = reg(GLASS_C, { group: 'win' }); nid = s; return new Map(ID_G.map((id, i) => [id, ids[i]])); })();
// Nachts leuchtet in Hochhäusern gut die Hälfte der Fenster, nie alle (Julius, 2026-12-11): je Haus eigene Grundrate,
// je Geschoss mehr oder weniger (ganze Büroetagen an/aus), dann je Fensterachse zufällig
function litT(T, key, f) {
  const p = Math.min(0.88, 0.4 + 0.35 * hsh(T.id, 5, 911) + (hsh(T.id, f, 913) - 0.5) * 0.7);
  return hsh(T.id, key, f * 31 + 917) < p;
}
const lit = (on, id) => (on ? LIT.get(id) ?? id : id);
const [ROOF, GEAR, PAD] = reg([0x8e9092, 0xb4b6b3, 0x3a3d40], { tile: TX.CONCRETE });
const [RED] = reg([0xc5202b], {});
const WHITE = ID_F[2];
const near = (cols, ids, c, skip = -1) => {
  let best = 0, bd = 1e18;
  for (let i = 0; i < cols.length; i++) {
    if (i === skip) continue; const r = rgb(cols[i]), d = (r[0] - c[0]) ** 2 + (r[1] - c[1]) ** 2 + (r[2] - c[2]) ** 2; if (d < bd) { bd = d; best = i; } }
  return ids[best];
};

// ---------- Stile ----------
const pol = (r, deg) => [CEN[0] + r * Math.cos(deg * Math.PI / 180), CEN[1] + r * Math.sin(deg * Math.PI / 180)];
// g Glasanteil, b waagrechte Bänder, fin Lamellen, rib Rippen-Vorsprung, spine Steinkern, dg Diagonalgitter,
// R Eckradius, C Fase, K Turmstufen, step Rücksprung je Stufe, pod Sockelbau, mix Anteil heller Scheiben, bw Achsbreite
const STYLES = [
  { name: 'Frankfurt Dunkelglas', at: pol(0, 0), sig: 95, stone: 0x5c5e62, glass: 0x2e3d3b, glass2: 0x4d6a6a, frame: 0x2a2e33,
    g: 0.93, b: 0.2, fin: 0, rib: 0.12, spine: 0, dg: 0, R: 0, C: 1.4, K: 3, step: 2.5, pod: 0.3, mix: 0.25, bw: 1.5, sign: 0, hMul: 1.15,
    crown: { mast: 3, slant: 2, gear: 1 } },
  { name: 'Blauglas Steinkern', at: pol(140, 0), sig: 85, stone: 0xdcccaa, glass: 0x24395a, glass2: 0x40709f, frame: 0x2a2e33,
    g: 0.95, b: 0.35, fin: 0, rib: 0.04, spine: 1, dg: 0, R: 0, C: 2.5, K: 1, step: 2, pod: 0, mix: 0.15, bw: 1.4, sign: 0, hMul: 1,
    crown: { gear: 1, slant: 1, frame: 1 } },
  { name: 'Frankfurt Lamellen', at: pol(135, 70), sig: 85, stone: 0xeeebe4, glass: 0x8db4cc, glass2: 0xa8b7bf, frame: 0xf3f3ee,
    g: 0.9, b: 0.4, fin: 1, rib: 0, spine: 0, dg: 0, R: 0, C: 0, K: 2, step: 2, pod: 0.1, mix: 0.2, bw: 1.25, sign: 0, hMul: 1.05,
    crown: { frame: 3, mast: 1 } },
  { name: 'Shinjuku Bronze', at: pol(140, 140), sig: 85, stone: 0x8c6c5a, glass: 0x1f2428, glass2: 0x3d4f5e, frame: 0x5b4634,
    g: 0.55, b: 0, fin: 0, rib: 0.16, spine: 0, dg: 0, R: 0, C: 0, K: 1, step: 2, pod: 0.5, mix: 0.05, bw: 1.5, sign: 0.15, hMul: 1.1,
    crown: { gear: 2, mast: 2 } },
  { name: 'Shinjuku Weiß', at: pol(150, 210), sig: 85, stone: 0xeeebe4, glass: 0x3d4f5e, glass2: 0x6d8593, frame: 0xc9cdd0,
    g: 0.42, b: 0, fin: 0, rib: 0.04, spine: 0, dg: 0, R: 0, C: 0, K: 2, step: 3, pod: 0.6, mix: 0.05, bw: 1.8, sign: 0.5, hMul: 0.9,
    crown: { gear: 4, frame: 1, heli: 1 } },
  { name: 'Gitterturm', at: [655, 418], sig: 50, stone: 0xd8d7d2, glass: 0x6d8593, glass2: 0xa8b7bf, frame: 0xf3f3ee,
    g: 0.97, b: 0.6, fin: 0, rib: 0, spine: 0, dg: 1, R: 0, C: 0, K: 1, step: 2, pod: 0, mix: 0.2, bw: 1.5, sign: 0, hMul: 1.2,
    crown: { ring: 3 } },
  { name: 'Tokio Grünglas', at: pol(140, 300), sig: 85, stone: 0xd8d7d2, glass: 0x3e8c84, glass2: 0x5aa7a0, frame: 0xc9cdd0,
    g: 0.97, b: 1, fin: 0, rib: 0.03, spine: 0, dg: 0, R: 0, C: 0, K: 2, step: 2, pod: 0.2, mix: 0.3, bw: 1.6, sign: 0, hMul: 1,
    crown: { ring: 3, heli: 3 } },
];
const NUM = ['g', 'b', 'fin', 'rib', 'spine', 'dg', 'R', 'C', 'K', 'step', 'pod', 'mix', 'bw', 'sign', 'hMul'];
const COLS = ['stone', 'glass', 'glass2', 'frame'];
for (const S of STYLES) S.rgb = Object.fromEntries(COLS.map((k) => [k, rgb(S[k])]));
const warp = (x, z) => [x + 38 * Math.sin(z * 0.012 + 1.3) + 18 * Math.sin((x + z) * 0.023), z + 38 * Math.sin(x * 0.011 + 0.4) + 18 * Math.cos((x - z) * 0.019)];
// Stilmischung an (x, z); pw > 1 schärfer (nächster Stil zählt mehr), < 1 weicher.
// Durchmischung (Julius, 2026-12-11): Viertel sind breiter (SPREAD) und jeder Turm würfelt je Stil einen eigenen
// Zuschlag (jit), so stehen auch nebeneinander verschiedene Stile; das Viertel gibt nur noch die Tendenz vor.
const SPREAD = 1.6, JIT = 4.5;
const towerJit = (id) => STYLES.map((S, i) => (S.name === 'Gitterturm' ? 0 : JIT * (hsh(id, i, 913) - 0.5) * 2));
export function styleAt(x, z, pw = 1, jit = null) {
  const [wx, wz] = warp(x, z);
  const lg = STYLES.map((S, i) => -pw * ((wx - S.at[0]) ** 2 + (wz - S.at[1]) ** 2) / (S.sig * S.sig * (S.name === 'Gitterturm' ? 1 : SPREAD * SPREAD)) + (jit ? jit[i] : 0));
  const mx = Math.max(...lg), w = lg.map((v) => Math.exp(v - mx)), sw = w.reduce((a, b) => a + b, 0);
  const o = { crown: {}, w: w.map((v) => v / sw) };
  for (const k of NUM) o[k] = 0;
  for (const k of COLS) o[k] = [0, 0, 0];
  STYLES.forEach((S, i) => {
    const f = w[i] / sw;
    for (const k of NUM) o[k] += S[k] * f;
    for (const k of COLS) for (let c = 0; c < 3; c++) o[k][c] += S.rgb[k][c] * f;
    for (const [c, v] of Object.entries(S.crown)) o.crown[c] = (o.crown[c] || 0) + v * f;
  });
  return o;
}
const mixStyle = (A, Bs, t) => {
  const o = {};
  for (const k of NUM) o[k] = lerp(A[k], Bs[k], t);
  for (const k of COLS) o[k] = A[k].map((v, c) => lerp(v, Bs[k][c], t));
  return o;
};

// ---------- Grundriss: Abstand zur Fassade einer Stufe (innen positiv), runde Ecken und Fasen ----------
const SH = { e: 0, s: 0 };
function shape(T, tr, x, z) {
  const E = T.E, n = E.length;
  let a = 1e9, b = 1e9, ia = 0, ib = 0;
  for (let i = 0; i < n; i++) {
    const e = E[i], v = (x - e.px) * e.nx + (z - e.pz) * e.nz - tr.ins;
    if (v < a) { b = a; ib = ia; a = v; ia = i; } else if (v < b) { b = v; ib = i; }
  }
  const e = E[ia];
  SH.e = ia; SH.s = (x - e.px) * e.tx + (z - e.pz) * e.tz;
  let v = a;
  if ((ib === (ia + 1) % n || ia === (ib + 1) % n) && e.open && E[ib].open) {
    if (tr.R > 0.3) v = Math.min(v, ru(a, b, tr.R));
    if (tr.C > 0.3) { const f = E[ib], m = Math.hypot(e.nx + f.nx, e.nz + f.nz); if (m > 0.3) v = Math.min(v, (a + b) / m - tr.C); }
  }
  return v;
}

// ---------- Planung (Hauptthread) ----------
// q: Viereck (Kante 0 = Straßenfront), yb Erdgeschossboden, yg tiefster Geländepunkt, ht Wunschhöhe,
// info[i] = { open, ct } je Kante (ct = Oberkante des Nachbarhauses, darunter keine Fenster)
export function planTower(q0, yb, yg, ht, hid, info) {
  const qi = [], inf = [];
  q0.forEach((p, i) => { const nx = q0[(i + 1) % q0.length]; if (Math.hypot(nx[0] - p[0], nx[1] - p[1]) > 0.05) { qi.push(p); inf.push(info ? info[i] : null); } });
  const n = qi.length;
  let cx = 0, cz = 0; for (const p of qi) { cx += p[0] / n; cz += p[1] / n; }
  const E = qi.map((a, i) => {
    const b = qi[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L;
    let nx = -tz, nz = tx; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    const I = inf[i];
    return { px: a[0], pz: a[1], tx, tz, nx, nz, L, open: I ? (I.open ? 1 : 0) : 1, ct: I && !I.open ? I.ct - yb : -1e9 };
  });
  let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9;
  for (const p of qi) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); }
  const T = { id: hid, yb, yg, cx, cz, E, tiers: [], bb: [bx0 - 1, bz0 - 1, bx1 + 1, bz1 + 1], t0: [E[0].tx, E[0].tz], n0: [E[0].nx, E[0].nz] };
  const flat = { ins: 0, R: 0, C: 0 };
  const inrad = (tr) => { let m = 0; for (let z = bz0; z <= bz1; z += 0.5) for (let x = bx0; x <= bx1; x += 0.5) m = Math.max(m, shape(T, tr, x, z)); return m; };
  const inr = inrad(flat);
  const J = towerJit(hid), Pb = styleAt(cx, cz, 2, J), Pt = styleAt(cx, cz, 0.6, J.map((v) => v * 0.6));
  T.wb = Pb.w; T.wt = Pt.w;
  const h = (k) => hsh(hid, k, 77);
  const nF = Math.max(6, Math.round((ht * lerp(Pb.hMul, Pt.hMul, 0.5) - LOB) / FL)), H = LOB + nF * FL;
  T.H = H;
  const snap = (y) => LOB + Math.max(2, Math.round((y - LOB) / FL)) * FL;
  // Stufen (Sockel + Turmstufen mit Rücksprüngen), oberste mindestens ~12 m breit
  const maxIns = Math.max(0, inr - 6);
  const defs = [];
  let ins = 0;
  if (Pb.pod > 0.35 && H > 45 && maxIns > 2.5) {
    defs.push({ ins: 0, top: LOB + Math.round(lerp(2, 4, Pb.pod)) * FL });
    ins = Math.min(lerp(1.5, 4, Pb.pod), maxIns * 0.5);
  }
  const K = cl(Math.round(lerp(Pb.K, Pt.K, 0.5) + (h(1) - 0.5) * 0.9), 1, 4);
  for (let j = 0; j < K; j++) {
    const ij = ins + j * Pb.step;
    if (j > 0 && ij > maxIns) break;
    defs.push({ ins: Math.min(ij, maxIns), top: j === K - 1 ? H : snap(H * lerp(0.58, 0.86, K > 1 ? j / (K - 1) : 1)) });
  }
  defs[defs.length - 1].top = H;
  const keep = [defs[defs.length - 1]];
  for (let j = defs.length - 2; j >= 0; j--) { const k = keep[0]; if (defs[j].top < k.top - FL && defs[j].ins < k.ins - 1.2) keep.unshift(defs[j]); }
  let bot = 0, p0 = 0;
  for (const d of keep) {
    const f = cl(((bot + d.top) / 2) / H, 0, 1), P = mixStyle(Pb, Pt, f);
    const bronze = lerp(Pb.w[3], Pt.w[3], f) > 0.35;   // Bronzerahmen nur im Bronze-Viertel (Mischfarben landen sonst dort)
    const tr = {
      ins: d.ins, bot, top: d.top, g: P.g, b: P.b, fin: P.fin, rib: P.rib, spine: P.spine, dg: P.dg, R: P.R, C: P.C, mix: P.mix, bw: P.bw,
      stone: near(STONE_C, ID_S, P.stone), glass: near(GLASS_C, ID_G, P.glass), glass2: near(GLASS_C, ID_G, P.glass2), frame: near(FRAME_C, ID_F, P.frame, bronze ? -1 : 3),
    };
    tr.glassy = tr.g > 0.72;
    tr.wall = tr.glassy ? (tr.b > 0.5 ? tr.glass2 : tr.frame) : tr.stone;
    tr.par = tr.glassy ? 1.5 : 1.0; tr.parMat = tr.glassy ? tr.glass : tr.stone;
    tr.ribMat = tr.glassy ? tr.frame : tr.stone;
    // gerade Fassadenstücke je Kante, Fensterachsen
    p0 = 0;
    tr.ed = E.map((e, i) => {
      let s0 = 1e9, s1 = -1e9;
      for (let s = -4; s <= e.L + 4; s += 0.05) {
        const x = e.px + e.tx * s + e.nx * (tr.ins + 0.02), z = e.pz + e.tz * s + e.nz * (tr.ins + 0.02), v = shape(T, tr, x, z);
        if (SH.e === i && Math.abs(v - 0.02) < 0.004) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
      }
      if (s1 - s0 < 2) return null;
      const L = s1 - s0, cm = tr.glassy ? 0.3 : 0.9, nb = Math.max(1, Math.round((L - 2 * cm) / tr.bw));
      const r = { s0, s1, L, mid: (s0 + s1) / 2, cm, nb, bw: (L - 2 * cm) / nb, p0, open: e.open, ct: e.ct };
      p0 += L + tr.R * 1.57 + tr.C * 1.41;
      return r;
    });
    T.tiers.push(tr);
    bot = d.top;
  }
  // Krone
  const top = T.tiers[T.tiers.length - 1], inT = inrad(top);
  const cw = Object.entries(Pt.crown).map(([k, v]) => [k, v ** 1.5]).filter(([k]) => (k !== 'heli' || inT >= 6.5) && (k !== 'ring' || inT >= 5.5));
  let tot = cw.reduce((a, c) => a + c[1], 0), pick = h(2) * tot, crown = 'gear';
  for (const [k, v] of cw) { pick -= v; if (pick <= 0) { crown = k; break; } }
  if (crown === 'mast' && h(97) >= 0.1) crown = 'gear';   // nur noch jeder zehnte Mast (Julius, 2026-12-16)
  T.crown = crown;
  let ymax = H + 2;
  if (crown === 'slant') {
    const dir = h(3) < 0.5 ? T.t0 : T.n0;
    let a0 = 1e9, a1 = -1e9; for (const p of qi) { const a = (p[0] - cx) * dir[0] + (p[1] - cz) * dir[1]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
    a0 += top.ins; a1 -= top.ins;
    T.slant = { dx: dir[0], dz: dir[1], a0, a1, drop: Math.min(14, H * 0.18, (a1 - a0) * 0.6) };
  } else if (crown === 'ring') {
    T.ring = { r: Math.min(inT - 2, 9), h: 6 };
    if (T.ring.r >= 6.5 && h(4) < 0.6) T.heli = { r: T.ring.r - 0.3, y: H + 6 };
    ymax = H + 10;
  } else if (crown === 'heli') { T.heli = { r: Math.min(inT - 1.2, 10), y: H }; ymax = H + 3; }
  else if (crown === 'mast') { T.mast = lerp(12, 28, h(4)); ymax = H + T.mast + 6; }
  else if (crown === 'frame') { T.fc = lerp(3.5, 7, h(4)); ymax = H + T.fc + 1; }
  if (crown === 'gear' || crown === 'heli' || crown === 'mast') {
    // Dachaufbauten (Lüftung, Technik) als Kisten, nicht über dem Landeplatz
    const loc = (a, b) => [cx + T.t0[0] * a + T.n0[0] * b, cz + T.t0[1] * a + T.n0[1] * b];
    const gear = [], nG = crown === 'gear' ? 2 + Math.floor(h(5) * 3) : 1;
    for (let k = 0, tries = 0; k < nG && tries < 40; tries++) {
      const w = 2 + h(10 + tries) * 4, d = 2 + h(30 + tries) * 3, a = (h(50 + tries) - 0.5) * 2 * inT, b = (h(70 + tries) - 0.5) * 2 * inT;
      const g = [a - w / 2, a + w / 2, b - d / 2, b + d / 2, 1.4 + h(90 + tries) * 2];
      if (![[g[0], g[2]], [g[1], g[2]], [g[1], g[3]], [g[0], g[3]]].every(([u, v]) => shape(T, top, ...loc(u, v)) >= 1.2)) continue;
      if (T.heli && Math.max(Math.abs(a) - w / 2, Math.abs(b) - d / 2) < T.heli.r + 0.5) continue;
      if (T.mast && Math.abs(a) < w / 2 + 2 && Math.abs(b) < d / 2 + 2) continue;
      if (gear.some((o) => !(g[1] < o[0] - 1 || g[0] > o[1] + 1 || g[3] < o[2] - 1 || g[2] > o[3] + 1))) continue;
      gear.push(g); k++;
    }
    T.gear = gear;
    ymax = Math.max(ymax, H + 4);
  }
  if (h(6) < Pb.sign && crown !== 'slant' && top.ed[0] && top.ed[0].open && top.ed[0].L > 7) T.sign = 1;
  T.ymax = ymax + 0.5;   // relativ zu yb
  return T;
}

// ---------- Spannen einer Säule (m über yb); P(y0, y1, Material), spätere überschreiben, 0 = Luft ----------
let LW = 0;   // Mindestbreite dünner Teile (Detailstufe)
let GT = 0;   // Glasdicke
let RT = 0;   // Dachhaut
function facade(T, tr, v, e, s, ya, yb, isTop, P) {
  const ed = tr.ed[e], E = T.E[e];
  const open = E.open;
  const slantTop = isTop && T.slant;
  if (v >= 1.4) { P(ya, yb, tr.wall); P(yb - (slantTop ? 0.6 : RT), yb, slantTop ? tr.glass : ROOF); return; }
  // Lage in der Fassade: Ecke oder Fensterachse (u = Abstand zur Achsmitte, be = Abstand zur Achsgrenze)
  let corner = true, u = 0, be = 9, bay = 0;
  if (ed && s >= ed.s0 - 0.01 && s <= ed.s1 + 0.01) {
    const r = s - ed.s0;
    if (r >= ed.cm && r <= ed.L - ed.cm) { corner = false; const q = (r - ed.cm) / ed.bw; bay = Math.min(ed.nb - 1, Math.floor(q)); u = (q - bay - 0.5) * ed.bw; be = ed.bw / 2 - Math.abs(u); }
  }
  const bw = ed ? ed.bw : tr.bw;
  const ww = corner ? 0 : lerp(bw * lerp(0.42, 0.94, tr.g), bw + 1, tr.b);
  const inWin = corner ? tr.glassy : Math.abs(u) < ww / 2;
  const ct = open ? -1e9 : E.ct;
  const yF = Math.max(ya, LOB);
  // Wand, Dach, Brüstung bzw. Gitterkrone
  if (v >= 0) {
    P(ya, yb, tr.wall);
    P(yb - (slantTop ? 0.6 : RT), yb, slantTop ? tr.glass : ROOF);
    if (!slantTop && v < 0.35) {
      if (isTop && T.fc && open) {
        const fh = T.fc;
        P(yb, yb + fh, tr.ribMat);
        if (!corner && Math.abs(u) < bw / 2 - Math.max(0.18, LW)) { P(yb + 0.3, yb + fh / 2 - 0.15, 0); P(yb + fh / 2 + 0.15, yb + fh - 0.4, 0); }
      } else P(yb, yb + tr.par, tr.parMat);
    }
  }
  // Steinkern (durchgehendes Steinband in der Fassadenmitte)
  if (!corner && ed && open && tr.spine > 0.2 && ed.L > 14 && Math.abs(s - ed.mid) < tr.spine * 0.16 * ed.L) {
    if (v >= -0.15) P(ya, yb + (slantTop ? 0 : tr.par + 0.6), tr.stone);
    return;
  }
  if (v < 0) {
    if (!open) return;
    if (tr.fin > 0.15 && !corner && be < Math.max(0.07, LW) && v >= -tr.fin * 0.45) P(yF, yb, tr.frame);
    if (tr.rib > 0.02 && !corner && be < Math.max(0.06, LW) && v >= -Math.max(tr.rib, LW)) P(yF, yb, tr.ribMat);
    if (tr.dg > 0.1 && v >= -0.4) {
      // Diagonalgitter vor der Glasfassade (Perimeter-Koordinate p läuft um die Ecken weiter)
      const p = ed ? ed.p0 + (s - ed.s0) : s, cw = 6, ch = 7.5, w = Math.max(0.5 * tr.dg, LW), hy = (w / 2) * ch * Math.hypot(1 / cw, 1 / ch);
      for (const sg of [-1, 1]) {
        const off = sg * p / cw, k0 = Math.floor(yF / ch + off) - 1, k1 = Math.ceil(yb / ch + off) + 1;
        for (let k = k0; k <= k1; k++) { const yc = (k - off) * ch, a = Math.max(yF, yc - hy), b = Math.min(yb, yc + hy); if (b > a) P(a, b, tr.ribMat); }
      }
    }
    if (T.sign && isTop && e === 0 && ed && v >= -0.22) {
      // rotes Schild mit weißem Feld und rotem Zeichen (Shinjuku)
      const ds = Math.abs(s - ed.mid), y0 = yb - 7;
      if (ds < 2.6) {
        P(y0, y0 + 4.6, RED);
        if (ds < 1.5) { P(y0 + 0.8, y0 + 3.8, WHITE); const yc = y0 + 2.3, hd = 1.05 - ds; if (hd > 0) P(yc - hd, yc + hd, RED); }
      }
    }
    return;
  }
  // ---------- Öffnungen ----------
  const rec = lerp(0.3, 0.06, tr.g);
  if (ya < LOB && open) {
    // Erdgeschoss: hohe Glasfront hinter Pfeilern (jede zweite Achsgrenze), Sturz oben
    const pair = u < 0 ? bay : bay + 1;
    const pier = corner || (be < 0.3 && pair % 2 === 0);
    if (!pier) {
      const yt = Math.min(LOB - 0.6, yb);
      if (v < 0.6) P(0, yt, 0);
      else if (v < 0.6 + GT) { P(0, yt, lit(hsh(T.id, pair * 5 + e, 919) < 0.75, tr.glass2)); if (be < Math.max(0.03, LW)) P(0, yt, tr.frame); P(2.9, 2.9 + Math.max(0.08, LW), tr.frame); }
    }
  }
  if (!inWin || v >= rec + GT) return;
  const wh = FL * lerp(0.5, 0.82, tr.g), sill = (FL - wh) * 0.55;
  const f0 = Math.max(0, Math.floor((yF - LOB) / FL)), f1 = Math.ceil((yb - LOB) / FL);
  for (let f = f0; f < f1; f++) {
    const y0 = Math.max(LOB + f * FL + sill, yF, ct + 0.5), y1 = Math.min(LOB + f * FL + sill + wh, yb - (slantTop ? 0 : 0.4));
    if (y1 <= y0) continue;
    if (v < rec) P(y0, y1, 0);
    else {
      P(y0, y1, lit(litT(T, bay * 7 + e, f), hsh(T.id, bay * 7 + e, f) < tr.mix ? tr.glass2 : tr.glass));
      if (!corner && be < Math.max(0.035, LW)) P(y0, y1, tr.frame);
    }
  }
}

function crownOps(T, x, z, P) {
  const H = T.H, a = (x - T.cx) * T.t0[0] + (z - T.cz) * T.t0[1], b = (x - T.cx) * T.n0[0] + (z - T.cz) * T.n0[1], r = Math.max(Math.abs(a), Math.abs(b));   // eckige Kronen (Quadrat statt Kreis)
  const top = T.tiers[T.tiers.length - 1];
  if (T.gear) for (const g of T.gear) if (a >= g[0] && a <= g[1] && b >= g[2] && b <= g[3]) {
    P(H, H + g[4], GEAR); P(H + g[4] - RT, H + g[4], ROOF);
    if (Math.abs(a - (g[0] + g[1]) / 2) < 0.6 && Math.abs(b - (g[2] + g[3]) / 2) < 0.6) P(H + g[4], H + g[4] + 0.5, top.frame);   // Lüfter
  }
  if (T.mast) {
    const m = Math.max(Math.abs(a), Math.abs(b));
    if (m < 1.6) P(H, H + 1.2, GEAR);
    if (m < 0.5) for (let y = 0; y < T.mast; y += 2.5) P(H + y, H + Math.min(T.mast, y + 2.5), Math.round(y / 2.5) % 2 ? WHITE : RED);
    if (m < Math.max(0.12, LW)) P(H + T.mast, H + T.mast + 5, ID_F[0]);
  }
  if (T.ring && r < T.ring.r) {
    const yt = H + T.ring.h;
    P(H, yt, top.glass2);
    for (let y = H + 1.2; y < yt - 0.5; y += 1.5) P(y, y + 0.35, top.frame);
    P(yt - RT, yt, ROOF);
  }
  if (T.heli && r < T.heli.r) {
    const y = T.heli.y;
    if (r < 3) P(y, y + 1.4, ID_F[1]);
    P(y + 1.4, y + 1.7, PAD);
    const ring = r > T.heli.r - 0.75 && r < T.heli.r - 0.4;
    const hm = (Math.abs(Math.abs(a) - 1.4) < 0.35 && Math.abs(b) < 2.2) || (Math.abs(a) < 1.4 && Math.abs(b) < 0.3);
    if (ring || hm) P(y + 1.6, y + 1.7, WHITE);
  }
}

export function towerOps(T, x, z, P) {
  const E = T.E;
  let dm = 1e9;
  for (const e of E) { const d = (x - e.px) * e.nx + (z - e.pz) * e.nz; if (d < dm) dm = d; }
  if (dm < -0.8) return;
  const tiers = T.tiers, nt = tiers.length;
  if (dm >= -0.02 && shape(T, tiers[0], x, z) >= -0.02) P(T.yg - T.yb - 0.6, 0, tiers[0].stone);   // Fundament bis unter das Gelände
  for (let j = 0; j < nt; j++) {
    const tr = tiers[j], v = shape(T, tr, x, z);
    if (v < -0.8) break;
    const e = SH.e, s = SH.s;
    let top = tr.top;
    if (j === nt - 1 && T.slant) { const S = T.slant, a = (x - T.cx) * S.dx + (z - T.cz) * S.dz; top -= S.drop * cl((a - S.a0) / (S.a1 - S.a0), 0, 1); }
    facade(T, tr, v, e, s, tr.bot, top, j === nt - 1, P);
  }
  if (shape(T, tiers[nt - 1], x, z) > 0.3) crownOps(T, x, z, P);
}

// ---------- in eine Kachel malen ----------
let COL = new Uint8Array(4096), PTS = new Int32Array(1024);
export function towerVox(C, list) {
  if (!list || !list.length) return;
  const V = C.V, ops = [];
  LW = 0.5 / V; GT = Math.max(2 / 24, 1.01 / V); RT = Math.max(0.1, 1.01 / V); midLOD(V); ortLOD(V); cafeLOD(V);
  const Pf = (a, b, m) => { ops.push(a, b, m); };
  const x0 = C.x0, z0 = C.z0, X1 = x0 + C.n / V, Z1 = z0 + C.n / V;
  for (const T of list) {
    const bb = T.bb;
    if (bb[2] < x0 || bb[0] > X1 || bb[3] < z0 || bb[1] > Z1) continue;
    if (T.fab) { fabVox(C, T); continue; }   // Backstein-Fabriken, Werkhallen (fabrik.js)
    if (T.gew) { gewVox(C, T); continue; }   // Lagerhallen, Requisiten, Zäune im Gewerbegebiet (lagerhalle.js)
    if (T.klein) { kleinVox(C, T); continue; }   // kleine Häuser (kleinhaus.js)
    const cut = !!T.deko;   // Deko (orte.js) schneidet auch in andere Bauten (offene Hausgarage)
    const y00 = Math.round((T.yg - 1.2) * V), NY = Math.ceil((T.yb + T.ymax - T.yg + 1.2) * V) + 2;
    if (COL.length < NY) COL = new Uint8Array(NY * 2);
    const col = COL;
    const Y = (m) => { const y = Math.round((T.yb + m) * V) - y00; return y < 0 ? 0 : y > NY ? NY : y; };
    C.scan([[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]], (k, x, z) => {
      ops.length = 0;
      if (T.deko) dekoOps(T, x, z, Pf);   // Garagen, Autos, offene Hausgaragen (orte.js)
      else if (T.mid) midOps(T, x, z, Pf); else towerOps(T, x, z, Pf);   // mittelhohe Häuser: mittelhaus.js
      if (T.laden) ladenOps(T.laden, x, z, Pf);   // Laden im Erdgeschoss (orte.js)
      if (T.cafe) cafeOps(T.cafe, x, z, Pf);   // Café am Café-Platz (cafeplatz.js)
      if (T.down) for (const d of T.down) downOps(d, x, z, Pf);   // Fassade bis zum tieferen Hof (orte.js)
      if (!ops.length) return;
      const no = ops.length / 3;
      if (PTS.length < no * 2 + 2) PTS = new Int32Array(no * 4 + 4);
      let lo = NY, hi = 0, np = 0;
      for (let i = 0; i < ops.length; i += 3) { const a = Y(ops[i]), b = Y(ops[i + 1]); ops[i] = a; ops[i + 1] = b; if (b > a) { if (a < lo) lo = a; if (b > hi) hi = b; PTS[np++] = a; PTS[np++] = b; } }
      if (hi <= lo) return;
      col.fill(255, lo, hi);
      for (let i = 0; i < ops.length; i += 3) if (ops[i + 1] > ops[i]) col.fill(ops[i + 2], ops[i], ops[i + 1]);
      const pts = PTS.subarray(0, np).sort();
      let runA = -1, runM = 255, prev = -1;
      for (let i = 0; i < np; i++) {
        const p = pts[i]; if (p === prev) continue; prev = p;
        if (p >= hi) break;
        const m = col[p];
        if (m !== runM) { if (runM !== 255 && (runM !== 0 || cut)) C.add(k, y00 + runA, y00 + p, runM); runA = p; runM = m; }
      }
      if (runM !== 255 && (runM !== 0 || cut)) C.add(k, y00 + runA, y00 + hi, runM);
    });
  }
}

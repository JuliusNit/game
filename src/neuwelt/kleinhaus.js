// Kleine Häuser der neuen Welt (Julius, 2026-12-16): die hellgrünen Platzhalter (< 11 m) werden echte Voxel-Häuser
// mit 24 Voxeln/m (Regel 5; gröber nur als Detailstufe in der Ferne). Ein- oder zweistöckig, mit oder ohne Garage.
// Drei Baustile nach Vorlagen, viertelweise gemischt (mit Ausreißern):
//  • 0 US-Siding: waagrechte Stülpschalung (Bretter stehen 1 Voxel vor), weiße Eckbretter und Fensterfaschen,
//    Schindel-Satteldach mit Traufe zur Straße, Garage als Giebelflügel nach vorn (zweistöckig mit Fenstergruppe),
//    weißes Sektionaltor mit Kassetten, Natursteinsockel an den Torpfeilern, Vordach über dem Tor,
//    überdachte Veranda mit weißen Säulen auf Steinsockeln.
//  • 1 UK-Klinker: unten roter, oben gelber Klinker mit dunklem Band, weiße Kunststofffenster mit Oberlicht,
//    Rollschicht über den Fenstern, Steinsimse, Zwerchgiebel zur Straße mit Erker (Bay Window, schräge Seiten,
//    Walmdächlein), Betondachsteine, Schornstein, Garage mit eigenem Giebel.
//  • 2 Putzhaus (Fertighaus): heller Putz, grauer Sockel, steiles anthrazites Ziegeldach mit breitem weißen Ortgang
//    und Traufkasten, Giebel zur Straße, Kniestock, bodentiefe Fenster mit französischen Balkonen im Giebel,
//    Dachfenster, Flachdach-Garage mit Attika.
// planKlein läuft im Hauptthread (haeuser.js), kleinVox malt in den Kachel-Workern (über towerVox).
import { PALETTE, T as TX } from '../blocks.js';

const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const frac = (x) => x - Math.floor(x);

// ---------- Farben: feste IDs 97–99, 112–119, 123–127, 144–145 (in der neuen Welt frei; 72–96 hat fabrik.js),
// beleuchtete Fenster 142–143 (nachts selbstleuchtend, welt.js winMat)
const FREE = [97, 98, 99, 112, 113, 114, 115, 116, 117, 118, 119, 123, 124, 125, 126, 127, 144, 145];
let fi = 0;
const reg = (cols, extra = {}) => cols.map((c) => { if (fi >= FREE.length) throw new Error('kleinhaus: Farb-IDs überlaufen'); const k = FREE[fi++]; PALETTE[k] = { color: c, ...extra }; return k; });
const [WHITE, GLS, GLS2, DARK, SILL] = reg([0xf1efe8, 0x2c3a44, 0x4f6474, 0x26282a, 0xd9d3c4]);
const [PLI, CONC] = reg([0x8f8c85, 0xb8b4aa], { tile: TX.CONCRETE });
const SID = reg([0xa9b0a6, 0xbdb6a2], { jitter: 0.015 });
const SHG = reg([0x56534e], { tile: TX.ROOF, jitter: 0.04 });
const [STONE] = reg([0x8c7a66], { tile: TX.ASHLAR, jitter: 0.06 });
const DRA = reg([0x7b2a25]);
const [BRR, BRY, BRD] = reg([0xa24b33, 0xd3b47c, 0x7a3525], { tile: TX.BRICK, jitter: 0.05 });
const [RFB] = reg([0x37393d], { tile: TX.ROOFTILE, jitter: 0.03 });
const PZ = reg([0xefe3c7, 0xf2eee5], { tile: TX.PLASTER, jitter: 0.02 });
const RFC = RFB, DRC = DARK;
const LIT = [142, 143];
for (const [i, c] of [[142, 0x2c3a44], [143, 0x4f6474]]) PALETTE[i] = { color: c, group: 'win' };

const FH = 2.7, P0 = 0.45, RT = 0.2;

// Stil: Viertel von ~70 m haben einen Grundstil, jedes vierte Haus weicht ab
export function kleinStyle(x, z, hid) {
  let s = Math.floor(hsh(Math.floor(x / 70), Math.floor(z / 70), 71) * 3);
  if (hsh(hid, 3, 72) < 0.25) s = Math.floor(hsh(hid, 4, 72) * 3);
  return s;
}

// q: Rechteck [[x,z]×4], fe: Index der Straßenkante (q[fe]→q[fe+1]); yb Bodenhöhe (höchster Punkt), yg tiefster Punkt
export function planKlein(q, fe, yb, yg, ht, hid) {
  const h = (k) => hsh(hid, k, 517);
  // größtes Rechteck an der Straßenkante, das ins (evtl. schiefe) Viereck passt
  const p0 = q[fe], q1 = q[(fe + 1) % 4], q2 = q[(fe + 2) % 4], q3 = q[(fe + 3) % 4];
  const L0 = Math.hypot(q1[0] - p0[0], q1[1] - p0[1]), tv = [(q1[0] - p0[0]) / L0, (q1[1] - p0[1]) / L0];
  let nv = [-tv[1], tv[0]];
  if ((q3[0] - p0[0]) * nv[0] + (q3[1] - p0[1]) * nv[1] < 0) nv = [-nv[0], -nv[1]];
  const pr = (p, a) => (p[0] - p0[0]) * a[0] + (p[1] - p0[1]) * a[1];
  const ua = Math.max(0, pr(q3, tv)), ub = Math.min(L0, pr(q2, tv));
  const L = ub - ua, D = Math.min(pr(q2, nv), pr(q3, nv));
  const o = [p0[0] + tv[0] * ua, p0[1] + tv[1] * ua];
  const st = kleinStyle(o[0], o[1], hid), nst = ht > 5 ? 2 : 1;
  const M = st === 0
    ? { wall: SID[Math.floor(h(10) * SID.length)], roof: SHG[Math.floor(h(11) * SHG.length)], pli: CONC, door: DRA[Math.floor(h(12) * DRA.length)] }
    : st === 1 ? { wall: BRR, wall2: BRY, band: BRD, roof: RFB, pli: BRD, door: DARK }
      : { wall: PZ[Math.floor(h(10) * PZ.length)], roof: RFC, pli: PLI, door: DRC };

  const vols = [];
  const vol = (p) => { const v = { op: [[], [], [], []], body: true, ov: 0.3, og: 0.3, fl: P0, ...p }; vols.push(v); return v; };
  let wi = 0;
  const op = (v, side, c, w, y0, y1, k = 'win') => { wi++; v.op[side].push({ s0: c - w / 2, s1: c + w / 2, y0, y1, k, lit: h(300 + wi) < 0.3 ? 1 : 0, g: h(400 + wi) < 0.5 ? 0 : 1 }); };
  const slots = (a, b, m) => { const len = b - a, k = Math.max(1, Math.floor((len - 0.4) / m)); return Array.from({ length: k }, (_, i) => a + (i + 0.5) * len / k); };

  // ---------- Garage ----------
  let gw = 0;
  const gl = h(1) < 0.5;
  if (L >= 10 && h(2) < [0.7, 0.45, 0.5][st]) gw = st === 0 && L >= 12.4 && h(5) < 0.6 ? 5.8 : 3.5;
  if (L - gw < 6.2) gw = 0;
  const wF = st === 0 ? 1.7 : st === 1 ? 1.0 : 0.4;
  const mu0 = gw && gl ? gw : 0, mu1 = gw && !gl ? L - gw : L, Wm = mu1 - mu0, mc = (mu0 + mu1) / 2;
  const gu0 = gl ? 0 : L - gw, gu1 = gl ? gw : L;
  const gd = Math.min(D, st === 0 ? 7.5 : 6.5);

  // ---------- Hauptkörper ----------
  const cWide = st === 2 && Wm > 11;
  const He = st === 2 && nst === 2 && !cWide ? P0 + FH + 1.0 : P0 + nst * FH;
  const tp = st === 0 ? 0.53 : st === 1 ? 0.7 : cWide || nst === 1 ? 0.58 : Math.min(1.0, 8.5 / Wm);
  const main = vol({ role: 'main', u0: mu0, u1: mu1, w0: wF, w1: D, He, rk: st === 2 && !cWide ? 'w' : 'u', tp, ov: [0.35, 0.25, 0.5][st], og: [0.3, 0.15, 0.45][st] });
  const yU = P0 + FH;   // Obergeschoss-Fußboden

  let gar = null;
  if (gw) {
    if (st === 0) gar = vol({ role: 'gar', u0: gu0, u1: gu1, w0: 0, w1: gd, He: nst === 2 ? He : 2.8, rk: 'w', tp: 0.75, fl: 0.1 });
    else if (st === 1) gar = vol({ role: 'gar', u0: gu0, u1: gu1, w0: 0, w1: gd, He: 2.7, rk: 'w', tp: 0.7, ov: 0.2, og: 0.15, fl: 0.1 });
    else gar = vol({ role: 'gar', u0: gu0, u1: gu1, w0: 0, w1: gd, He: 2.75, rk: 'flat', fl: 0.1 });
    op(gar, 0, (gu0 + gu1) / 2, gw > 5 ? 4.9 : 2.6, 0.1, 2.25, 'gar');
    if (st === 0) vols.push({ role: 'pent', body: false, op: [[], [], [], []], u0: gu0 + 0.15, u1: gu1 - 0.15, w0: -0.55, w1: 0, He: 2.6, rk: 'shed', tp: 0.45 });
    if (st === 0 && nst === 2) {
      const c = (gu0 + gu1) / 2, n3 = gw > 5 ? 3 : 2;
      for (let i = 0; i < n3; i++) op(gar, 0, c + (i - (n3 - 1) / 2) * 0.95, 0.8, yU + 0.8, yU + 2.05);
      op(gar, gl ? 2 : 3, gd / 2, 0.9, yU + 0.8, yU + 2.05);
    }
    if (st === 2) op(gar, gl ? 2 : 3, gd - 1.3, 0.9, 0.1, 2.1, 'door');
  }

  // ---------- Vorderseite ----------
  const T = { klein: 1, id: hid, o, tv, nv, L, D, y: yb, yl: yg - yb - 0.4, st, nst, M, vols, posts: [], pf: null, bay: null, ch: null };
  if (gw) T.gar = { u0: gu0, u1: gu1, d: gd, dw: gw > 5 ? 4.9 : 2.6 };   // für offene Garagen (orte.js)
  const front = slots(mu0, mu1, st === 1 ? 2.4 : 2.3);
  let di = gw ? (gl ? 0 : front.length - 1) : Math.floor(h(6) * front.length);
  if (st === 1 && front.length > 1) di = gw ? (gl ? front.length - 1 : 0) : (h(6) < 0.5 ? 0 : front.length - 1);
  const dc = front[di];
  if (st === 0) {
    // Veranda: über der Tür oder über die ganze Front
    const full = h(7) < 0.35 && !gw;
    const p0 = full ? mu0 + 0.1 : Math.max(mu0 + 0.1, dc - 1.3), p1 = full ? mu1 - 0.1 : Math.min(mu1 - 0.1, dc + 1.3);
    vols.push({ role: 'porch', body: false, op: [[], [], [], []], u0: p0, u1: p1, w0: -0.1, w1: wF, He: 2.55, rk: 'shed', tp: 0.22 });
    T.pf = [p0, p1, 0, wF, P0 - 0.05];
    const np = Math.max(2, Math.round((p1 - p0) / 2.6) + 1);
    for (let i = 0; i < np; i++) T.posts.push([p0 + 0.15 + i * (p1 - p0 - 0.3) / (np - 1), 0.15]);
  }
  let gab = null;
  if (st === 1 && front.length > 1) {
    const bi = di === 0 ? front.length - 1 : 0, c = front[bi];
    gab = vol({ role: 'gab', u0: Math.max(mu0, c - 1.7), u1: Math.min(mu1, c + 1.7), w0: wF - 0.35, w1: wF + 3.2, He, rk: 'w', tp: 0.75, ov: 0.25, og: 0.2 });
    T.bay = { c, wf: wF - 0.35, half: 1.25, dep: 0.6, y0: P0, y1: P0 + 2.3 };
    if (nst === 2) op(gab, 0, c, 1.3, yU + 0.85, yU + 2.1);
  }
  const gwIn = (c) => gab && c > gab.u0 && c < gab.u1;
  front.forEach((c, i) => {
    if (i === di) { op(main, 0, c, 1.0, P0, P0 + 2.1, 'door'); return; }
    if (gwIn(c)) return;   // Erker
    op(main, 0, c, st === 1 ? 1.3 : 1.05, P0 + 0.85, P0 + 2.25);
  });
  if (nst === 2) {
    if (st === 2 && !cWide) {
      if (Wm >= 5.6) for (const s of [-0.95, 0.95]) op(main, 0, mc + s, 0.85, yU + 0.1, yU + 2.0, 'fr');
      else op(main, 0, mc, 0.85, yU + 0.1, yU + 2.0, 'fr');
    } else front.forEach((c, i) => { if (!gwIn(c)) op(main, 0, c, i === di ? 0.7 : st === 1 ? 1.2 : 1.0, yU + 0.85, yU + 2.15, st === 2 ? 'fr' : 'win'); });
  }
  // ---------- Rückseite ----------
  const back = slots(mu0, mu1, 2.4), pi = Math.floor(back.length / 2);
  back.forEach((c, i) => {
    if (i === pi) op(main, 1, c, Math.min(1.9, 2.3), P0, P0 + 2.2, 'pat');
    else op(main, 1, c, 1.05, P0 + 0.85, P0 + 2.2);
  });
  if (nst === 2) {
    if (st === 2 && !cWide) { if (Wm >= 5.6) for (const s of [-0.95, 0.95]) op(main, 1, mc + s, 0.85, yU + 0.4, yU + 1.9); }
    else back.forEach((c) => op(main, 1, c, 1.0, yU + 0.85, yU + 2.15));
  }
  // ---------- Seiten ----------
  for (const side of [2, 3]) {
    const adj = gw && ((side === 2 && gl) || (side === 3 && !gl));
    const a0 = adj ? Math.max(wF, gd) + 0.4 : wF + 0.4, a1 = D - 0.4;
    const gable = main.rk === 'u';
    if (a1 - a0 >= 1.3) {
      if (gable) op(main, side, (a0 + a1) / 2, 1.0, P0 + 0.85, P0 + 2.2);
      else for (const c of slots(a0, a1, 2.6)) op(main, side, c, 1.1, P0 + 0.85, P0 + 2.2);
    }
    if (nst === 2 && gable) {
      const b0 = adj && gar && gar.He > yU ? a0 : wF + 0.4;
      if (a1 - b0 >= 1.3) op(main, side, (b0 + a1) / 2, 0.95, yU + 0.85, yU + 2.1);
    }
  }
  // Dachfenster (Putzhaus mit Giebel zur Straße)
  if (st === 2 && main.rk === 'w' && nst === 2) main.rw = [{ a0: (wF + D) / 2 - 0.45, a1: (wF + D) / 2 + 0.45, s0: Wm / 2 - 2.1, s1: Wm / 2 - 0.9 }];
  // Schornstein (Klinker immer wieder, Siding selten)
  if (main.rk === 'u' && h(8) < (st === 1 ? 0.65 : st === 0 ? 0.2 : 0)) {
    const cu = gw ? (gl ? mu1 - 1.1 : mu0 + 1.1) : (h(9) < 0.5 ? mu0 + 1.1 : mu1 - 1.1), cw = (wF + D) / 2;
    T.ch = { u0: cu - 0.3, u1: cu + 0.3, w0: cw - 0.45, w1: cw + 0.45, top: He + tp * (D - wF) / 2 + 0.9 };
  }

  let ymax = 0;
  for (const v of vols) if (v.rk === 'u' || v.rk === 'w') ymax = Math.max(ymax, v.He + v.tp * ((v.rk === 'u' ? v.w1 - v.w0 : v.u1 - v.u0) / 2));
  else ymax = Math.max(ymax, v.He + 0.4);
  if (T.ch) ymax = Math.max(ymax, T.ch.top + 0.2);
  T.ymax = ymax + 0.2;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [u, w] of [[-1.2, -1.2], [L + 1.2, -1.2], [L + 1.2, D + 1.2], [-1.2, D + 1.2]]) {
    const x = o[0] + tv[0] * u + nv[0] * w, z = o[1] + tv[1] * u + nv[1] * w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  T.bb = [x0, z0, x1, z1];
  return T;
}

// ---------- Malen ----------
const rect = (cx, cz, ux, uz, A, O) => {
  const nx = -uz, nz = ux;
  return [[cx - ux * A - nx * O, cz - uz * A - nz * O], [cx + ux * A - nx * O, cz + uz * A - nz * O], [cx + ux * A + nx * O, cz + uz * A + nz * O], [cx - ux * A + nx * O, cz - uz * A + nz * O]];
};
const inB = (v, u, w) => u >= v.u0 && u <= v.u1 && w >= v.w0 && w <= v.w1;
function roofY(v, u, w) {
  if (v.rk === 'flat') return u < v.u0 - 0.05 || u > v.u1 + 0.05 || w < v.w0 - 0.05 || w > v.w1 + 0.05 ? null : v.He + RT;
  if (v.rk === 'shed') return u < v.u0 || u > v.u1 || w < v.w0 || w > v.w1 ? null : v.He + v.tp * (w - v.w0);
  const al = v.rk === 'u', a = al ? u : w, b = al ? w : u;
  const a0 = al ? v.u0 : v.w0, a1 = al ? v.u1 : v.w1, b0 = al ? v.w0 : v.u0, b1 = al ? v.w1 : v.u1;
  if (a < a0 - v.og || a > a1 + v.og || b < b0 - v.ov || b > b1 + v.ov) return null;
  return v.He + v.tp * ((b1 - b0) / 2 - Math.abs(b - (b0 + b1) / 2));
}

export function kleinVox(C, T) {
  const V = C.V, e = 1 / V, e1 = e * 1.01, fine = V >= 16, U = (m) => Math.round(m * V);
  const { o, tv: t, nv: n, L, D, vols, y, yl, st, M } = T;
  const bodies = vols.filter((v) => v.body);
  const anyB = (u, w) => { for (const v of bodies) if (inB(v, u, w)) return true; return false; };
  const hw = Math.max(0.025, 0.5 * (Math.abs(t[0]) + Math.abs(t[1])) / V + 1e-4);   // halbe Breite dünner Stäbe
  const gls = (q) => (q.lit ? LIT[q.g] : q.g ? GLS2 : GLS);
  const cx = o[0] + t[0] * L / 2 + n[0] * D / 2, cz = o[1] + t[1] * L / 2 + n[1] * D / 2;
  C.scan(rect(cx, cz, t[0], t[1], L / 2 + 1.1, D / 2 + 1.1), (k, px, pz) => {
    const dx = px - o[0], dz = pz - o[1], u = dx * t[0] + dz * t[1], w = dx * n[0] + dz * n[1];
    const add = (a, b, m) => C.add(k, U(y + a), U(y + b), m);
    // ---- Körper: Wandhöhe, nächste Außenfläche ----
    let wt = -1e9, fl = 0, inside = false, side = -1, d = 9, d2 = 9, fv = null;
    for (const v of bodies) if (inB(v, u, w)) {
      inside = true; wt = Math.max(wt, roofY(v, u, w)); fl = Math.max(fl, v.fl);
      const ds = [w - v.w0, v.w1 - w, u - v.u0, v.u1 - u];
      for (let i = 0; i < 4; i++) {
        const dd = ds[i] + 0.06;
        if (anyB(i === 2 ? u - dd : i === 3 ? u + dd : u, i === 0 ? w - dd : i === 1 ? w + dd : w)) continue;
        if (ds[i] < d) { d2 = d; d = ds[i]; side = i; fv = v; } else if (ds[i] < d2) d2 = ds[i];
      }
    }
    if (!inside) {   // außen: nächste Wand bis 0,7 m (Simse, Geländer, Stufen, Steinpfeiler)
      let od = 0.7;
      for (const v of bodies) {
        const c4 = [[v.w0 - w, u, v.u0, v.u1], [w - v.w1, u, v.u0, v.u1], [v.u0 - u, w, v.w0, v.w1], [u - v.u1, w, v.w0, v.w1]];
        for (let i = 0; i < 4; i++) { const [dd, s, a0, a1] = c4[i]; if (dd > 0 && dd < od && s >= a0 && s <= a1) { od = dd; side = i; fv = v; } }
      }
      d = -od;
    }
    const s = side < 2 ? u : w;
    if (inside) {
      add(yl, fl, M.pli);
      if (st === 1 && fv && fv.role !== 'gar') {
        add(fl, Math.min(wt, P0 + FH), M.wall); if (wt > P0 + FH) add(P0 + FH, wt, M.wall2);
        if (T.nst === 2 && d < e1) add(P0 + FH - 0.22, P0 + FH, M.band);
      } else add(fl, wt, M.wall);
      if (st === 0 && fv) {
        if (fine && d < e1 && d2 > 0.13) for (let yy = fl + 0.1; yy < wt; yy += 0.2) add(yy + 0.1, Math.min(wt, yy + 0.2), 0);   // Stülpschalung
        if (d2 < 0.13) add(fl, wt, WHITE);                                                                                         // Eckbretter
        if (fv.role === 'gar' && side === 0 && d < 0.12) add(fl, 1.0, STONE);                                                       // Steinpfeiler
      }
    } else if (fv && d > -0.7) {
      const od = -d;
      if (st === 0 && fv.role === 'gar' && side === 0 && od < e1) {
        const q = fv.op[0][0];
        if (!q || s < q.s0 - 0.13 || s > q.s1 + 0.13) { add(yl, 1.0, STONE); add(1.0, 1.06, CONC); }
      }
      if (st === 1 && T.nst === 2 && fv.role !== 'gar' && od < e1) add(P0 + FH - 0.22, P0 + FH - 0.05, M.band);
    }
    // ---- Öffnungen ----
    if (fv) for (const q of fv.op[side]) {
      if (s < q.s0 - 0.2 || s > q.s1 + 0.2) continue;
      const kd = q.k, win = kd === 'win' || kd === 'fr' || kd === 'pat';
      const inS = s >= q.s0 && s <= q.s1, ed = Math.min(s - q.s0, q.s1 - s), mid = (q.s0 + q.s1) / 2;
      const rec = kd === 'gar' ? 0.2 : kd === 'door' ? 0.16 : 0.12;
      if (d >= 0) {
        if (!inS) {
          if (d < e1 && ed > -0.12 && st === 0) add(q.y0 - (win ? 0.08 : 0), q.y1 + 0.12, WHITE);              // Fasche
          continue;
        }
        if (d < e1) { if (st === 0) add(q.y1, q.y1 + 0.12, WHITE); else if (st === 1) add(q.y1, q.y1 + 0.16, M.band); }
        if (d < rec - e) { add(q.y0, q.y1, 0); continue; }
        if (d < rec) {   // Rahmen / Kassetten (stehen vor dem Glas bzw. Torblatt)
          add(q.y0, q.y1, 0);
          if (kd === 'gar') {
            if (!fine) continue;
            const hp = (q.y1 - q.y0) / 4;
            if (st === 0 && ed > 0.1 && frac((s - q.s0) / 0.82) < 0.08) continue;
            for (let i = 0; i < 4; i++) add(q.y0 + i * hp + (i ? e : 0), q.y0 + (i + 1) * hp, WHITE);
            continue;
          }
          if (kd === 'door') { if (ed < 0.08) add(q.y0, q.y1, WHITE); else add(q.y1 - 0.08, q.y1, WHITE); continue; }
          const fc = WHITE;
          if (ed < 0.07) { add(q.y0, q.y1, fc); continue; }
          add(q.y0, q.y0 + 0.07, fc); add(q.y1 - 0.07, q.y1, fc);
          if ((st !== 0 || kd !== 'win') && (q.s1 - q.s0) > 0.95 && Math.abs(s - mid) < hw + 0.025) add(q.y0, q.y1, fc);   // Mittelpfosten
          if (st === 0 && kd === 'win') add((q.y0 + q.y1) / 2 - 0.035, (q.y0 + q.y1) / 2 + 0.035, fc);               // Schiebefenster
          if (st === 1 && kd === 'win') add(q.y1 - 0.5, q.y1 - 0.44, fc);                                           // Oberlicht
          continue;
        }
        if (d < rec + e1) {
          if (kd === 'gar') add(q.y0, q.y1, WHITE);
          else if (kd === 'door') {
            add(q.y0, q.y1, M.door);
            if (Math.abs(s - mid) < 0.16) add(q.y0 + 1.25, q.y0 + 1.85, gls(q));
            if (fine && Math.abs(s - (q.s1 - 0.14)) < hw + 0.01) add(q.y0 + 0.95, q.y0 + 1.05, SILL);
          } else add(q.y0, q.y1, gls(q));
        }
      } else {
        const od = -d;
        if (win && od < 0.07 && s >= q.s0 - 0.05 && s <= q.s1 + 0.05 && kd !== 'pat' && kd !== 'fr') add(q.y0 - 0.07, q.y0, st === 0 ? WHITE : SILL);   // Sims
        if (st === 0 && od < e1 && s >= q.s0 - 0.12 && s <= q.s1 + 0.12) { if (inS) add(q.y1, q.y1 + 0.12, WHITE); else add(q.y0 - (win ? 0.08 : 0), q.y1 + 0.12, WHITE); }
        if (kd === 'fr' && inS && od > 0.08 && od < 0.08 + Math.max(e1, 0.045)) {   // französischer Balkon
          if (frac((s - q.s0) / 0.12) * 0.12 < Math.max(e1, hw) || ed < 2 * hw) add(q.y0 + 0.05, q.y0 + 1.0, DARK);
          else { add(q.y0 + 0.94, q.y0 + 1.0, DARK); add(q.y0 + 0.1, q.y0 + 0.15, DARK); }
        }
        if (kd === 'door' && q.y0 > 0.2 && od < 0.6 && s >= q.s0 - 0.3 && s <= q.s1 + 0.3) add(yl, q.y0 - 0.05, CONC);   // Stufe
        if (kd === 'door' && st !== 0 && od < 0.14 && Math.abs(s - (q.s1 + 0.3)) < 0.07) { add(q.y0 + 1.65, q.y0 + 1.95, DARK); add(q.y0 + 1.7, q.y0 + 1.9, SILL); }   // Wandleuchte
      }
    }
    // ---- Dächer ----
    for (const v of vols) {
      if (!v.rk) continue;
      const r = roofY(v, u, w);
      if (r == null) continue;
      let hid = false;
      for (const b of bodies) if (b !== v && inB(b, u, w) && roofY(b, u, w) > r + 0.05) { hid = true; break; }
      if (hid) continue;
      if (v.rk === 'flat') {
        add(r - RT, r, PLI);
        if (Math.min(u - v.u0, v.u1 - u, w - v.w0, v.w1 - w) < 0.14) add(r - 0.25, r + 0.12, DARK);   // Attika
        continue;
      }
      if (v.rk === 'shed') {
        add(r - 0.12, r, M.roof);
        if (w < v.w0 + 0.06 || u < v.u0 + 0.05 || u > v.u1 - 0.05) add(r - 0.22, r + e, WHITE);
        continue;
      }
      const al = v.rk === 'u', a = al ? u : w, b = al ? w : u;
      const a0 = al ? v.u0 : v.w0, a1 = al ? v.u1 : v.w1, b0 = al ? v.w0 : v.u0, b1 = al ? v.w1 : v.u1;
      const half = (b1 - b0) / 2, sd = Math.abs(b - (b0 + b1) / 2);
      add(r - RT, r, M.roof);
      if (fine && frac((half + v.ov - sd) / (st === 0 ? 0.2 : 0.33)) < 0.3) add(r, r + e, M.roof);    // Ziegel-/Schindelreihen
      if (sd < 0.11) add(r - RT, r + 2 * e, M.roof);                                                  // First
      if (b < b0 || b > b1) { if (a >= a0 && a <= a1) add(r - RT - 0.06, r - RT, WHITE); }            // Traufkasten
      if (half + v.ov - sd < 0.06) add(r - 0.26, r + e, WHITE);                                        // Traufbrett
      const eA = Math.min(a - (a0 - v.og), a1 + v.og - a);
      if (eA < (st === 2 ? 0.08 : 0.06)) add(r - (st === 2 ? 0.34 : 0.26), r + 2 * e, WHITE);         // Ortgang
      if (v.rw) for (const f of v.rw) if (a >= f.a0 && a <= f.a1 && sd >= f.s0 && sd <= f.s1) {       // Dachfenster
        const edg = Math.min(a - f.a0, f.a1 - a, sd - f.s0, f.s1 - sd);
        add(r - RT, r + 2 * e, edg < 0.07 ? DARK : GLS);
      }
    }
    // ---- Veranda, Erker, Schornstein ----
    if (T.pf) {
      const [p0, p1, w0, w1, yy] = T.pf;
      if (u >= p0 && u <= p1 && w >= w0 && w <= w1 && !inside) add(yl, yy, CONC);
      for (const [pu, pw] of T.posts) {
        const m = Math.max(Math.abs(u - pu), Math.abs(w - pw));
        if (m < 0.17) add(yl, 0.95, STONE);
        if (m < 0.09) add(0.95, 2.6, WHITE);
      }
    }
    if (T.bay && !inside) {
      const B = T.bay, sb = Math.abs(u - B.c), od = B.wf - w;
      if (od > 0 && od <= B.dep && sb <= B.half - od) {
        const outer = Math.min(B.dep - od, (B.half - od - sb) * 0.7071);
        add(yl, B.y0 + 0.55, M.wall);
        add(B.y0 + 0.55, B.y0 + 0.62, SILL);
        if (outer < e1 * 1.5) {
          const fr = Math.abs(sb - (B.half - B.dep)) < 0.06 || B.half - sb < 0.06 || sb < hw + 0.03;
          add(B.y0 + 0.62, B.y1, fr ? WHITE : T.id % 3 === 0 ? LIT[0] : GLS);
          add(B.y0 + 0.62, B.y0 + 0.7, WHITE); add(B.y1 - 0.5, B.y1 - 0.44, WHITE);
        } else add(B.y0 + 0.62, B.y1, WHITE);
        add(B.y1, B.y1 + 0.12, WHITE);
        add(B.y1 + 0.12, B.y1 + 0.12 + Math.min(0.45, outer * 0.75) + e, M.roof);
      }
    }
    if (T.ch) {
      const c = T.ch;
      if (u >= c.u0 && u <= c.u1 && w >= c.w0 && w <= c.w1) add(1, c.top, st === 1 ? BRR : STONE);
      if (u >= c.u0 - 0.06 && u <= c.u1 + 0.06 && w >= c.w0 - 0.06 && w <= c.w1 + 0.06) add(c.top, c.top + 0.12, CONC);
    }
  });
}

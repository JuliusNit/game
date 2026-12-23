// Lagerhallen im Gewerbegebiet der neuen Welt (Julius, 2026-12-11), nach Vorlage einer Stahlhalle mit Laderampe,
// alles echte Voxel (24/m, Regel 5; gröber nur als Detailstufe in der Ferne):
// – Halle: Wände aus senkrechtem Trapezblech (Rippen), dunkle Eckleisten, flaches Satteldach mit Stehfalzen,
//   Dachüberstand mit dunkler Blende und First, Betonsockel.
// – Laderampe (1,2 m hoch) an einer Längsseite, ganz im Grundriss der Halle (die 12-m-Gassen bleiben frei):
//   Rolltore mit Lamellen, gelben Führungsschienen und Wickelkasten, Überladebleche mit gelber Kante,
//   schwarze Rammpuffer, Lampen über den Toren, Stahltür mit Fenster, Treppe mit gelbem Geländer.
// – Giebelseite: großes Sektionaltor ebenerdig mit Fensterreihe, Rückseite mit Fenstern.
// – Requisiten dicht an der Halle (höchstens 1,6 m vor der Wand, damit man gut fahren kann): Holzkisten auf
//   Paletten, Reifenstapel, Ölfässer, Kanister, Arbeiter mit Warnweste und Helm.
// – Zaun (Doppelstabmatten wie am Hafen) um einen Teil der Gewerbehöfe, offen an den Zufahrten zur Straße.
// planHall/planFence laufen im Hauptthread (haeuser.js), gewVox malt in den Kachel-Workern (über towerVox).
import { PALETTE, T as TX } from '../blocks.js';
import { hafenVox } from './hafen.js';

const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- Farben: feste IDs 146–183 (überschneiden sich mit facadeId der alten Welt, die nie zusammen mit der neuen läuft) ----------
let nid = 146;
const reg = (cols, extra = {}) => cols.map((c) => { const k = nid++; PALETTE[k] = { color: c, ...extra }; return k; });
const CLAD = reg([0xc6c1b1, 0xbcbfbe, 0xa9b3b8, 0xd8d4c8, 0xb9ae98], { jitter: 0.015 });
const [TRIM, ROOF, SEAM, DOOR, DOORL, YEL, RUB, MDOOR, GLASS, STEELP, LAMP] =
  reg([0x3d4043, 0x9b9a92, 0xa9a89f, 0xc9cbcb, 0x8e9295, 0xe2a91d, 0x1c1c1d, 0x7b8385, 0x2a3238, 0x8d9091, 0xf4efcf]);
const [CONC, PLINTH] = reg([0xbab6ab, 0x9a978f], { tile: TX.CONCRETE });
const [WOOD, WOODD, PAL] = reg([0xa27a4b, 0x6d5032, 0xb79262], { jitter: 0.04 });
const BARREL = reg([0x1f4f9a, 0xb3261e, 0xd9a91a, 0x2f6b34, 0x5b5f63]);
const [TIRE, VESTO, VESTY, PANTS, SKIN, HELW, HELY, BOOT, REFL, SHIRT] =
  reg([0x1f1f21, 0xf26b1d, 0xcfe01c, 0x2a3550, 0xd5a07a, 0xeeeeea, 0xf0c419, 0x2a2420, 0xdcdcd4, 0x3b4a66]);
if (nid > 184) throw new Error('lagerhalle: Farb-IDs überlaufen');
// für die Backstein-Fabriken (fabrik.js)
export const LH = { TRIM, GLASS, CONC, STEELP, LAMP, YEL, RUB, BARREL, VESTO, VESTY, HELW, HELY, WOOD, WOODD };

const DD = 3.6, HD = 1.2, SL = 1.4, OV = 0.35;   // Rampentiefe, Rampenhöhe, Treppenlänge, Dachüberstand

// o: Ecke des Grundrisses, t: Längsrichtung, n: Querrichtung (Rampe bei ds = 0 auf der Seite v = 0), L × D Meter
export function planHall(o, t, n, L, D, yP, yLow, hid, ds) {
  const h = (k) => hsh(hid, k, 913);
  const BW = D - DD, He = 6 + Math.round(h(1) * 3) * 0.75, rise = BW * 0.065;
  const T = { gew: 1, t: 'hall', id: hid, o, tv: t, nv: n, L, D, ds, y: yP, yl: yLow - yP, BW, He, rise, wc: DD + BW / 2, clad: CLAD[Math.floor(h(2) * CLAD.length)] };
  // Öffnungen je Seite: 0 Rampenwand (w = DD, s = u), 1 Rückwand (w = D), 2 Giebel u = 0, 3 Giebel u = L (s = w)
  const op = [[], [], [], []];
  const pitch = 5.2 + h(3) * 1.2, a0 = SL + 2.8, a1 = L - 1.2, nd = Math.max(1, Math.floor((a1 - a0) / pitch));
  const cs = [];
  for (let i = 0; i < nd; i++) cs.push(a0 + (a1 - a0 - nd * pitch) / 2 + (i + 0.5) * pitch);
  for (const c of cs) op[0].push({ s0: c - 1.5, s1: c + 1.5, y0: HD, y1: HD + 3.4, k: 'roll', lamp: 1 });
  op[0].push({ s0: SL + 0.7, s1: SL + 1.7, y0: HD, y1: HD + 2.2, k: 'door', lamp: 1 });
  const nw = Math.max(1, Math.floor(L / 11));
  for (let i = 0; i < nw; i++) { const c = (i + 0.5) * L / nw; op[1].push({ s0: c - 0.9, s1: c + 0.9, y0: 2.6, y1: 3.6, k: 'win' }); }
  const bigC = T.wc + (h(4) - 0.5) * Math.max(0, BW - 9);
  op[3].push({ s0: bigC - 2.2, s1: bigC + 2.2, y0: 0, y1: 4.6, k: 'big', lamp: 1 });
  if (h(5) < 0.4) op[2].push({ s0: bigC - 2.2, s1: bigC + 2.2, y0: 0, y1: 4.6, k: 'big', lamp: 1 });
  else op[2].push({ s0: D - 3.4, s1: D - 2.0, y0: 2.4, y1: 3.4, k: 'win' });
  if (h(6) < 0.6) { const c = L * (0.3 + h(7) * 0.4); op[1].push({ s0: c - 0.5, s1: c + 0.5, y0: 0, y1: 2.2, k: 'door', lamp: 1 }); }
  T.op = op; T.cs = cs;

  // ---------- Requisiten ----------
  const props = [];
  const W2 = (u, w) => { const v = ds ? D - w : w; return [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]; };
  const dir = (du, dw) => { const s = ds ? -1 : 1, x = t[0] * du + n[0] * dw * s, z = t[1] * du + n[1] * dw * s, l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  let pk = 0;
  const rnd = () => h(100 + pk++);
  const ax = dir(1, 0);
  // Gruppe an (u, w) auf Höhe y; along/across = Richtung der freien Fläche (Wand im Rücken bei -across)
  const group = (u, w, y, kind, back) => {
    const p = (du, dw) => W2(u + du, w + dw * back);
    if (kind === 0) {          // Palette mit Kisten
      const [x, z] = p(0, 0.45);
      props.push({ t: 'pal', x, z, ux: ax[0], uz: ax[1], y });
      const nc = 1 + Math.floor(rnd() * 2.6);
      let yy = y + 0.14;
      for (let i = 0; i < nc; i++) {
        const s = 0.42 + rnd() * 0.12, H = 0.6 + rnd() * 0.35, j = (rnd() - 0.5) * 0.12;
        const [cx, cz] = p(j, 0.45 + j * 0.5);
        props.push({ t: 'crate', x: cx, z: cz, ux: ax[0], uz: ax[1], A: Math.min(0.6, s + 0.1), O: Math.min(0.4, s - 0.02), H, y: yy });
        yy += H; if (yy > y + 2.2) break;
      }
      if (rnd() < 0.5) { const [cx, cz] = p(0.95, 0.35); props.push({ t: 'crate', x: cx, z: cz, ux: ax[0], uz: ax[1], A: 0.3, O: 0.3, H: 0.55, y }); }
    } else if (kind === 1) {   // Ölfässer
      const m = BARREL[Math.floor(rnd() * BARREL.length)], nb = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < nb; i++) {
        const [x, z] = p((i % 2) * 0.62 - 0.3 + (i >= 2 ? 0.31 : 0), 0.33 + (i >= 2 ? 0.56 : 0));
        props.push({ t: 'bar', x, z, y, m: rnd() < 0.75 ? m : BARREL[Math.floor(rnd() * BARREL.length)] });
      }
    } else if (kind === 2) {   // Reifenstapel
      const ns = 1 + Math.floor(rnd() * 2.4);
      for (let i = 0; i < ns; i++) { const [x, z] = p(i * 0.74 - (ns - 1) * 0.37, 0.4 + (i % 2) * 0.12); props.push({ t: 'tire', x, z, y, n: 2 + Math.floor(rnd() * 4) }); }
      if (rnd() < 0.5) { const [x, z] = p(ns * 0.37 + 0.3, 0.95); props.push({ t: 'tire', x, z, y, n: 1 }); }
    } else {                   // Kanister und ein Fass
      const [x, z] = p(-0.35, 0.33); props.push({ t: 'bar', x, z, y, m: BARREL[Math.floor(rnd() * BARREL.length)] });
      const nc = 2 + Math.floor(rnd() * 3), m = rnd() < 0.5 ? BARREL[1] : BARREL[3];
      for (let i = 0; i < nc; i++) { const [cx, cz] = p(0.15 + i * 0.22, 0.2); props.push({ t: 'can', x: cx, z: cz, ux: dir(0, 1)[0], uz: dir(0, 1)[1], y, m }); }
    }
  };
  const man = (u, w, y, fu, fw, k) => {
    const [x, z] = W2(u, w), f = dir(fu, fw);
    props.push({ t: 'man', x, z, ux: f[0], uz: f[1], y, vest: rnd() < 0.6 ? VESTO : VESTY, hel: rnd() < 0.5 ? HELW : HELY, k });
  };
  // auf der Rampe zwischen den Toren (an der Wand)
  const gaps = [];
  for (let i = 0; i < cs.length; i++) { const lo = i ? cs[i - 1] + 1.75 : SL + 2.0, hi = cs[i] - 1.75; if (hi - lo > 1.3) gaps.push((lo + hi) / 2); }
  if (L - 0.9 - (cs[cs.length - 1] + 1.75) > 1.3) gaps.push((cs[cs.length - 1] + 1.75 + L - 0.9) / 2);
  for (const g of gaps) if (rnd() < 0.8) group(g, DD - 0.12, yP + HD, Math.floor(rnd() * 4), -1);
  // vor Rück- und Giebelwänden auf dem Hof (Tür- und Torbereiche frei)
  const busy = (side, s0, s1) => op[side].some((q) => (q.k === 'door' || q.k === 'big') && s1 > q.s0 - 1.2 && s0 < q.s1 + 1.2);
  for (let u = 2.5; u < L - 2.5; u += 4.5 + rnd() * 3) if (rnd() < 0.45 && !busy(1, u - 1, u + 1)) group(u, D + 0.12, yP, Math.floor(rnd() * 4), 1);
  for (const [side, uu, bk] of [[2, -0.12, -1], [3, L + 0.12, 1]]) {
    for (let w = DD + 1.5; w < D - 1.5; w += 3.5) {
      if (rnd() >= 0.5 || busy(side, w - 1, w + 1)) continue;
      const [x, z] = W2(uu + bk * 0.45, w), k = Math.floor(rnd() * 3);
      // an der Giebelwand: Gruppe quer gedreht – einfach als kleine Gruppe in Weltkoordinaten
      if (k === 0) { props.push({ t: 'pal', x, z, ux: dir(0, 1)[0], uz: dir(0, 1)[1], y: yP }); props.push({ t: 'crate', x, z, ux: dir(0, 1)[0], uz: dir(0, 1)[1], A: 0.5, O: 0.36, H: 0.7 + rnd() * 0.3, y: yP + 0.14 }); }
      else if (k === 1) for (let i = 0; i < 2; i++) { const [bx, bz] = W2(uu + bk * 0.35, w + i * 0.62 - 0.31); props.push({ t: 'bar', x: bx, z: bz, y: yP, m: BARREL[Math.floor(rnd() * BARREL.length)] }); }
      else props.push({ t: 'tire', x, z, y: yP, n: 2 + Math.floor(rnd() * 4) });
    }
  }
  // Arbeiter: auf der Rampe vor einem Tor, am großen Tor
  const nm = 1 + Math.floor(h(8) * 2.4);
  for (let i = 0; i < nm; i++) {
    const c = cs[Math.floor(rnd() * cs.length)] + (rnd() - 0.5) * 1.6;
    man(c, 1.0 + rnd() * 1.3, yP + HD, rnd() - 0.5, rnd() < 0.5 ? 1 : -1, rnd() < 0.35 ? 1 : 0);
  }
  if (h(9) < 0.6) man(L + 1.1, bigC + 2.9, yP, -1, rnd() - 0.5, rnd() < 0.3 ? 1 : 0);
  T.props = props;

  // Hüllrechteck (Kachel-Zuordnung)
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [u, w] of [[-2, -1], [L + 2, -1], [L + 2, D + 2], [-2, D + 2]]) { const p = W2(u, w); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  T.bb = [x0, z0, x1, z1];
  T.ymax = He + rise + 1;
  return T;
}

// Laderampe zu Fuß (Julius, 2026-12-23): Höhe der Fläche an (x, z) – Treppe, Rampe, Geländer, Kisten und Leute darauf.
// null = nicht auf der Rampe, NaN = freier Boden dicht davor (das grobe Wandraster ragt dort bis 0,5 m heraus)
export function hallStep(T, x, z) {
  const dx = x - T.o[0], dz = z - T.o[1], u = dx * T.tv[0] + dz * T.tv[1], b = dx * T.nv[0] + dz * T.nv[1], w = T.ds ? T.D - b : b;
  if (w >= DD || u < -0.5 || u > T.L + 0.5 || w < -0.5) return null;
  if (w < 0 || u < 0 || u > T.L) return NaN;
  const stair = u < SL && w < 1.4, top = T.y + (stair ? HD * (Math.floor(u / (SL / 4)) + 1) / 5 : HD);
  if ((w < 0.25 && u < SL + 1.6) || (u > T.L - 0.25 && w < DD - 0.15)) return top + 1.2;   // Geländer
  for (const p of T.props) {
    if (p.y < T.y + HD - 0.1) continue;
    const ex = x - p.x, ez = z - p.z;
    if (p.ux !== undefined && p.t !== 'man' && p.t !== 'can') {
      const A = p.A ?? 0.6, O = p.O ?? 0.4;
      if (Math.abs(ex * p.ux + ez * p.uz) < A && Math.abs(ex * p.uz - ez * p.ux) < O) return top + 1.2;
    } else if (Math.hypot(ex, ez) < (p.t === 'can' ? 0.15 : p.t === 'man' ? 0.25 : 0.33)) return top + 1.2;
  }
  return top;
}

// Zaun entlang eines geschlossenen Vielecks Y (Hofrand), um inset nach innen versetzt; gap(x, z) = Lücke (Zufahrt)
export function planFence(Y, yP, inset, insideY, gap) {
  const m = Y.length, out = [], step = 0.25;
  // Innenseite je Kante, Versatz an den Ecken per Gehrung
  const nr = Y.map((p, i) => {
    const q = Y[(i + 1) % m], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
    let nx = -dz / l, nz = dx / l;
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    if (!insideY(mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
    return [nx, nz];
  });
  const P = Y.map((p, i) => {
    const a = nr[(i + m - 1) % m], b = nr[i], d = 1 + a[0] * b[0] + a[1] * b[1];
    if (d < 0.3) return [p[0] + b[0] * inset, p[1] + b[1] * inset];
    return [p[0] + (a[0] + b[0]) / d * inset, p[1] + (a[1] + b[1]) / d * inset];
  });
  for (let i = 0; i < m; i++) {
    const A = P[i], Bq = P[(i + 1) % m], len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
    if (len < 0.5) continue;
    const np = Math.max(1, Math.ceil(len / 10));
    for (let k = 0; k < np; k++) {
      const f0 = k / np, f1 = (k + 1) / np;
      const x0 = A[0] + (Bq[0] - A[0]) * f0, z0 = A[1] + (Bq[1] - A[1]) * f0, x1 = A[0] + (Bq[0] - A[0]) * f1, z1 = A[1] + (Bq[1] - A[1]) * f1;
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l / step));
      const ok = new Uint8Array(n), ys = new Float32Array(n).fill(yP);
      for (let s = 0; s < n; s++) { const u = (s + 0.5) / n; ok[s] = gap(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u) ? 0 : 1; }
      if (!ok.some((v) => v)) continue;
      out.push({ gew: 1, t: 'fence', x0, z0, x1, z1, len: l, ok, ys, step: l / n, bb: [Math.min(x0, x1) - 0.3, Math.min(z0, z1) - 0.3, Math.max(x0, x1) + 0.3, Math.max(z0, z1) + 0.3] });
    }
  }
  // ganz kurze Reststücke (< 2 m) an den Lücken weglassen
  for (const it of out) { const ok = it.ok, n = ok.length; for (let s = 0; s < n;) { let e = s; while (e < n && ok[e] === ok[s]) e++; if (ok[s] && e - s < 8 && (s > 0 || e < n)) ok.fill(0, s, e); s = e; } }
  return out;
}

// ---------- Malen ----------
const rect = (cx, cz, ux, uz, A, O) => {
  const nx = -uz, nz = ux;
  return [[cx - ux * A - nx * O, cz - uz * A - nz * O], [cx + ux * A - nx * O, cz + uz * A - nz * O], [cx + ux * A + nx * O, cz + uz * A + nz * O], [cx - ux * A + nx * O, cz - uz * A + nz * O]];
};

export function gewVox(C, T) {
  const V = C.V, U = (m) => Math.round(m * V);
  if (T.t === 'fence') { hafenVox(C, [T], U); return; }
  if (T.t === 'hall') { hallVox(C, T, V, U); for (const p of T.props) propVox(C, p, V, U); }
}

function hallVox(C, T, V, U) {
  const { o, tv: t, nv: n, L, D, ds, He, rise, wc, BW, op, cs } = T, y = T.y, yl = T.yl;
  const e = 1 / V, fine = V >= 16;
  const hw = Math.max(0.025, 0.5 * (Math.abs(t[0]) + Math.abs(t[1])) / V + 1e-4);   // halbe Breite dünner Stäbe (lückenlos auch schräg)
  const rp = Math.max(3, Math.round(0.3 * V)), sp = Math.max(4, Math.round(0.6 * V));
  const roofY = (w) => He + rise * (1 - Math.abs(w - wc) / (BW / 2));
  const stairH = (u) => HD * (Math.floor(u / (SL / 4)) + 1) / 5;
  const pad = 0.7, cx = o[0] + t[0] * L / 2 + n[0] * D / 2, cz = o[1] + t[1] * L / 2 + n[1] * D / 2;
  C.scan(rect(cx, cz, t[0], t[1], L / 2 + pad, D / 2 + pad), (k, px, pz) => {
    const a = (px - o[0]) * t[0] + (pz - o[1]) * t[1], b = (px - o[0]) * n[0] + (pz - o[1]) * n[1];
    const u = a, w = ds ? D - b : b;
    const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
    const inU = u >= 0 && u <= L;
    // ---- Rampe ----
    if (inU && w >= 0 && w < DD) {
      const stair = u < SL && w < 1.4;
      if (stair) add(yl, stairH(u), CONC);
      else {
        add(yl, HD, CONC);
        for (const c of cs) if (Math.abs(u - c) < 1.05) {
          if (w < 2.3) add(HD - e, HD, STEELP);
          if (w < 0.12) add(HD - 0.18, HD, YEL);
        }
      }
      // Geländer: vorne über Treppe und 1,6 m Rampe, am Rampenende quer
      const top = u < SL && w < 1.4 ? stairH(u) : HD;
      const rail = (along, cross, from, to, sp2) => {
        if (Math.abs(cross) > hw || along < from || along > to) return;
        const pst = ((along - from) % sp2) < 2 * hw || to - along < 2 * hw;
        if (pst) add(top, top + 1.05, YEL);
        else { add(top + 1.0, top + 1.05 + e * 0.5, YEL); add(top + 0.5, top + 0.55, YEL); }
      };
      rail(u, w - 0.07, 0.04, SL + 1.6, 1.2);
      if (u > L - 0.2) rail(w, u - (L - 0.07), 0.07, DD - 0.15, 1.2);
    }
    // Rammpuffer vor der Rampenkante
    if (inU && w < 0 && w > -0.15) for (const c of cs) for (const s of [-1, 1]) if (Math.abs(u - (c + s * 1.05)) < 0.13) add(HD - 0.8, HD - 0.1, RUB);
    // ---- Halle ----
    const inRoof = u >= -OV && u <= L + OV && w >= DD - OV && w <= D + OV;
    if (!inRoof && !(inU && w > DD - 0.5 && w < D + 0.5) && !(w > DD && w < D && u > -0.5 && u < L + 0.5)) return;
    const yt = roofY(Math.max(DD - OV, Math.min(D + OV, w)));
    const inBody = inU && w >= DD && w <= D;
    // Seite und Abstand zur Wand (positiv innen, negativ außen)
    let side, d;
    {
      const dS = [w - DD, D - w, u, L - u];
      if (inBody) { side = 0; for (let i = 1; i < 4; i++) if (dS[i] < dS[side]) side = i; d = dS[side]; }
      else if (inU) { side = w < DD ? 0 : 1; d = dS[side]; }
      else if (w > DD && w < D) { side = u < 0 ? 2 : 3; d = dS[side]; }
      else { side = -1; d = -9; }
    }
    const s = side < 2 ? u : w;
    if (inBody) {
      const dS = [w - DD, D - w, u, L - u].sort((p, q) => p - q), corner = dS[1] < 0.2;
      add(yl, 0.3, PLINTH);
      add(0.3, yt - 0.2, corner ? TRIM : T.clad);
      if (!corner && d < e * 1.01 && fine && (Math.floor((s + 50) * V) % rp) >= 2) add(0.3, yt - 0.25, 0);   // Trapezblech: Rippen stehen 1 Voxel vor
    }
    if (inRoof) {
      add(yt - 0.2, yt, ROOF);
      if (fine && Math.floor((u + 50) * V) % sp === 0) add(yt, yt + e, SEAM);                 // Stehfalze
      if (Math.abs(w - wc) < 0.18) add(yt, yt + 2 * e, TRIM);                                   // First
      const de = Math.min(u + OV, L + OV - u, w - (DD - OV), D + OV - w);
      if (de < 0.1) add(yt - 0.42, yt + e, TRIM);                                              // Blende
    }
    if (side < 0 || d > 0.3 + e || d < -0.35) return;
    // ---- Öffnungen ----
    for (const q of op[side]) {
      if (s < q.s0 - 0.16 || s > q.s1 + 0.16) continue;
      const big = q.k === 'big', roll = q.k === 'roll';
      if (d >= 0) {
        if (s < q.s0 || s > q.s1) {   // Zarge
          if (d < e * 1.01) add(q.y0, q.y1 + 0.14, roll ? YEL : TRIM);
          continue;
        }
        if (d < e * 1.01 && (roll || big)) add(q.y1, q.y1 + 0.14, TRIM);
        const rec = q.k === 'win' ? 0.12 : 0.18;
        if (d < rec) { add(q.y0, q.y1, 0); continue; }
        if (d >= rec + e * 1.01) continue;
        if (roll || big) {
          add(q.y0, q.y1, DOOR);
          if (fine) for (let yy = q.y0 + 0.17; yy < q.y1 - 0.05; yy += roll ? 0.17 : 0.55) add(yy, yy + e, DOORL);
          if (big) for (let k2 = 0; k2 < 5; k2++) { const c = q.s0 + (k2 + 0.5) * (q.s1 - q.s0) / 5; if (Math.abs(s - c) < 0.28) add(q.y0 + 2.35, q.y0 + 2.62, GLASS); }
          if (roll) add(q.y0, q.y0 + 0.08, RUB);
        } else if (q.k === 'door') {
          add(q.y0, q.y1, MDOOR);
          if (Math.abs(s - (q.s0 + q.s1) / 2) < 0.16) add(q.y0 + 1.3, q.y0 + 1.9, GLASS);
        } else {
          const ed = Math.min(s - q.s0, q.s1 - s) < 0.06;
          add(q.y0, q.y1, ed ? TRIM : GLASS);
          if (Math.abs(s - (q.s0 + q.s1) / 2) < 0.03) add(q.y0, q.y1, TRIM);
          add(q.y0, q.y0 + 0.06, TRIM);
        }
      } else if (q.lamp || roll || big) {
        const od = -d;
        if ((roll || big) && od < 0.3 && s >= q.s0 - 0.15 && s <= q.s1 + 0.15) add(q.y1 + 0.14, q.y1 + 0.52, TRIM);   // Wickelkasten
        if (q.lamp && od < 0.22 && Math.abs(s - (q.s0 + q.s1) / 2) < 0.14) {
          const yb = q.y1 + ((roll || big) ? 0.7 : 0.3);
          add(yb, yb + 0.22, TRIM); add(yb, yb + e, LAMP);
        }
      }
    }
  });
}

export function propVox(C, p, V, U) {
  const e = 1 / V, fine = V >= 16;
  if (!fine && (p.t === 'man' || p.t === 'can' || p.t === 'tire')) { if (V < 8) return; }
  const y = p.y;
  if (p.t === 'bar' || p.t === 'tire') {
    const R = p.t === 'bar' ? 0.29 : 0.34;
    C.scan(rect(p.x, p.z, 1, 0, R + e + 0.02, R + e + 0.02), (k, px, pz) => {
      const dx = px - p.x, dz = pz - p.z, dd = Math.hypot(dx, dz), add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
      if (p.t === 'bar') {
        const H = 0.88, m = p.m;
        if (dd < R) {
          add(0, H, m);
          if (dd > R - 0.04) add(H, H + 0.03, m);
          if (Math.hypot(dx - 0.15, dz) < 0.04) add(H, H + 0.025, TRIM);
        } else if (dd < R + e * 1.01) { add(0, 0.03, m); add(0.28, 0.32, m); add(0.56, 0.6, m); add(H - 0.03, H, m); }
      } else {
        if (dd >= R || dd < 0.19) return;
        const hh = 0.24, pr = dd > R - 0.05 || dd < 0.22 ? 0.035 : 0;
        const tread = fine && dd > R - e * 1.01 && Math.floor((Math.atan2(dz, dx) + 4) * 18) % 2 === 0;
        for (let j = 0; j < p.n; j++) add(j * hh + pr, (j + 1) * hh - pr - (tread ? 0 : 0), TIRE);
        if (tread) for (let j = 0; j < p.n; j++) add(j * hh + hh * 0.45, j * hh + hh * 0.55, 0);
      }
    });
    return;
  }
  const ext = p.t === 'man' ? [0.6, 0.6] : p.t === 'pal' ? [0.6, 0.4] : p.t === 'can' ? [0.2, 0.1] : [p.A, p.O];
  C.scan(rect(p.x, p.z, p.ux, p.uz, ext[0] + 0.02, ext[1] + 0.02), (k, px, pz) => {
    const a = (px - p.x) * p.ux + (pz - p.z) * p.uz, o = -(px - p.x) * p.uz + (pz - p.z) * p.ux;
    const add = (y0, y1, m) => C.add(k, U(y + y0), U(y + y1), m);
    if (p.t === 'crate') {
      const { A, O, H } = p, ea = A - Math.abs(a), eo = O - Math.abs(o), fr = 0.07;
      if (ea < 0 || eo < 0) return;
      add(0, H, WOOD);
      if (ea < fr && eo < fr) { add(0, H, WOODD); return; }
      if (ea < fr || eo < fr) add(H - fr, H, WOODD);
      if (fine && (ea < e * 1.01 || eo < e * 1.01)) {
        add(0, fr, WOODD);
        for (let yy = fr + 0.2; yy < H - fr - 0.05; yy += 0.2) add(yy, yy + e, WOODD);
      }
    } else if (p.t === 'pal') {
      if (Math.abs(a) > 0.6 || Math.abs(o) > 0.4) return;
      if (((a + 0.6) % 0.2) < 0.13 || Math.abs(a) > 0.55) add(0.1, 0.14, PAL);
      for (const oi of [-0.35, 0, 0.35]) if (Math.abs(o - oi) < 0.05) add(0, 0.1, PAL);
    } else if (p.t === 'can') {
      if (Math.abs(a) > 0.18 || Math.abs(o) > 0.085) return;
      add(0, 0.38, p.m);
      if (Math.abs(a) < 0.13 && Math.abs(o) < 0.03) add(0.38, 0.46, p.m);   // Griff
      if (a > 0.12 && a < 0.17 && Math.abs(o) < 0.03) add(0.38, 0.44, TRIM);
    } else if (p.t === 'man') {
      const P = (a0, a1, o0, o1, y0, y1, m) => { if (a >= a0 && a <= a1 && o >= o0 && o <= o1) add(y0, y1, m); };
      const S = (a0, a1, o0, o1, y0, y1, m) => { P(a0, a1, o0, o1, y0, y1, m); P(a0, a1, -o1, -o0, y0, y1, m); };
      S(-0.1, 0.16, 0.03, 0.17, 0, 0.1, BOOT);
      S(-0.08, 0.08, 0.03, 0.17, 0.1, 0.86, PANTS);
      P(-0.1, 0.1, -0.19, 0.19, 0.8, 0.96, PANTS);
      P(-0.11, 0.11, -0.2, 0.2, 0.95, 1.44, SHIRT);
      P(-0.13, 0.13, -0.21, 0.21, 0.93, 1.4, p.vest);
      P(-0.135, 0.135, -0.215, 0.215, 1.06, 1.1, REFL); P(-0.135, 0.135, -0.215, 0.215, 1.22, 1.26, REFL);
      if (p.k === 1) {   // trägt eine Kiste vor dem Bauch
        S(-0.06, 0.06, 0.21, 0.3, 1.18, 1.42, SHIRT);
        S(0.0, 0.3, 0.2, 0.29, 1.12, 1.24, SHIRT);
        P(0.18, 0.54, -0.22, 0.22, 1.0, 1.34, WOOD);
        P(0.18, 0.54, -0.22, 0.22, 1.0, 1.04, WOODD); P(0.18, 0.54, -0.22, 0.22, 1.3, 1.34, WOODD);
      } else {
        S(-0.06, 0.06, 0.21, 0.31, 0.92, 1.42, SHIRT);
        S(-0.05, 0.05, 0.215, 0.3, 0.82, 0.92, SKIN);
      }
      P(-0.05, 0.05, -0.05, 0.05, 1.44, 1.5, SKIN);
      P(-0.1, 0.11, -0.095, 0.095, 1.5, 1.72, SKIN);
      S(0.105, 0.12, 0.03, 0.065, 1.6, 1.63, BOOT);
      P(-0.12, 0.13, -0.115, 0.115, 1.68, 1.79, p.hel);
      P(0.13, 0.19, -0.1, 0.1, 1.68, 1.71, p.hel);
      P(-0.08, 0.09, -0.08, 0.08, 1.79, 1.83, p.hel);
    }
  });
}

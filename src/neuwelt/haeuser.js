// Platzhalter-Häuser für die neue Welt (Julius, 2026-12-11): keine Voxel-Häuser, sondern glatte grüne
// Blöcke, die sich genau der Form des Baublocks anpassen (Eckhäuser eckig, an schrägen Straßen auch
// dreieckig). Farbe nach Höhe: dunkelgrün hoch, mittelgrün mittel, hellgrün klein.
// Zonen: Mitte hoch, außen mittel/niedrig, neben dem Highway niedrig, auf dem Land Höfe mit Scheune und Windmühle.
//
// Ablauf: Abstandsfeld zur Straßenkante (je Zelle 1 m) → Baublöcke (zusammenhängende Flächen) →
// Kontur per Marching Squares → Ecken erkennen → Eckhaus als Viereck in der Ecke, dazwischen rechteckige
// Häuser entlang der Kante (alles Vierecke, Julius 2026-12-11). Innenflächen locker bebauter Blöcke:
// stadtnah Wohngassen mit kleinen Häusern, außen/an der Autobahn Gewerbehöfe (Asphalt, Hallen mit 12 m Gassen, Zufahrten).
import * as THREE from 'three';
import * as L from './layout.js';
import { B } from '../blocks.js';
import { BLOCKNUMMERN, NEU_ID, NEU_HAUS, HW_HAUS } from './blocknummern.js';
import { planTower } from './hochhaus.js';
import { planMid } from './mittelhaus.js';
import { planCafe, HAUS_WEG, HAUS_CAFE } from './cafeplatz.js';
import { planHall, planFence } from './lagerhalle.js';
import { planFab } from './fabrik.js';
import { planKlein } from './kleinhaus.js';
import { planLaden, LADEN_MIN, planGarage, makeCar, finishDeko, downSpec } from './orte.js';
import { GAR_TYPES, CAR_Z, garFrame, pickLiftDoor } from '../garagenTypen.js';

// Raum einer Garagen-Halle (orte.js garOps) für die Garagen-Ansicht: Wände 0,25 m, Decke H − 0,22 (garagenTypen.js)
function garRoom(size, o, t, n, L, D, H, Hd, doors, liftI, y, wIn = 0.25) {
  const F = garFrame(o, t, n, (doors[liftI].s0 + doors[liftI].s1) / 2, wIn), xa = F.X(wIn), xb = F.X(L - wIn);
  const R = { size, ...GAR_TYPES[size], cx: F.cx, cz: F.cz, nx: F.nx, nz: F.nz, y, X0: Math.min(xa, xb), X1: Math.max(xa, xb), Z0: F.Z(wIn), Z1: F.Z(D - wIn), H: H - 0.22,
    doors: doors.map((d, i) => { const a = F.X(d.s0), b = F.X(d.s1); return { x0: Math.min(a, b), x1: Math.max(a, b), h: Hd, lift: i === liftI }; }),
    slots: [{ x: 0, z: CAR_Z, rot: 0 }], obst: [], wins: [] };
  doors.forEach((d, i) => { if (i !== liftI) R.slots.push({ x: F.X((d.s0 + d.s1) / 2), z: CAR_Z, rot: 0 }); });
  return [R, F];
}

const N = L.SIZE, G = L.G;
export const HCOL = { high: 0x1f5a2c, mid: 0x3f9b4a, low: 0x9edc8e };
const colOf = (h) => (h >= 26 ? HCOL.high : h >= 11 ? HCOL.mid : HCOL.low);
const CENTER = [540, 600];
// Zonen: Tiefe des Randstreifens D, Grundstücksbreite W, Abstand zur Gehwegkante, Lücke zwischen Häusern
const ZONE = {
  high: { D: 16, W: 17, set: 0.4, gap: 0.3 },
  mid: { D: 14, W: 16, set: 0.4, gap: 0.3 },
  low: { D: 10, W: 11, set: 3, gap: 2.5 },   // kleine Häuser dichter (Julius, 2026-12-17; vorher set 4, gap 5)
};
// Breiter Gehweg (Julius, 2026-12-23): Häuserzeilen rücken bis zu INSET m von der Gehwegkante in den Block, der Innenhof wird
// entsprechend kleiner. Nur so weit, dass in der Mitte mindestens 2 × HOF_MIN m Hof bleiben.
const INSET = 3, HOF_MIN = 4;
const HAUS_GARAGEN = [[1051, 585], [139, 1039]];   // feste Plätze der kaufbaren Häuser mit Garage
const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ru = (a, b, r) => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));

// zweiseitige Abstands-Relaxation (Chamfer 1 / √2), nur nach unten
function chamfer(d, w, h) {
  const s = Math.SQRT2;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const c = x + w * z; let v = d[c];
    if (x) v = Math.min(v, d[c - 1] + 1);
    if (z) { v = Math.min(v, d[c - w] + 1); if (x) v = Math.min(v, d[c - w - 1] + s); if (x < w - 1) v = Math.min(v, d[c - w + 1] + s); }
    d[c] = v;
  }
  for (let z = h - 1; z >= 0; z--) for (let x = w - 1; x >= 0; x--) {
    const c = x + w * z; let v = d[c];
    if (x < w - 1) v = Math.min(v, d[c + 1] + 1);
    if (z < h - 1) { v = Math.min(v, d[c + w] + 1); if (x < w - 1) v = Math.min(v, d[c + w + 1] + s); if (x) v = Math.min(v, d[c + w - 1] + s); }
    d[c] = v;
  }
}

// Marching Squares: val[w*h] am Gitter (i, j) = Welt (ox+i+0.5, oz+j+0.5); Rand muss ≤ 0 sein. Liefert Schleifen [[x,z]…].
function march(val, w, h, ox, oz) {
  const pts = new Map(), segs = [];
  const P = (id) => {
    let p = pts.get(id); if (p) return id;
    const k = id >> 1, i = k % w, j = (k / w) | 0;
    const a = val[k], b = id & 1 ? val[k + w] : val[k + 1], t = a / (a - b);
    p = id & 1 ? [ox + i + 0.5, oz + j + 0.5 + t] : [ox + i + 0.5 + t, oz + j + 0.5];
    pts.set(id, p); return id;
  };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const k = i + w * j, a = val[k], b = val[k + 1], c = val[k + 1 + w], d = val[k + w];
    const cs = (a > 0) | ((b > 0) << 1) | ((c > 0) << 2) | ((d > 0) << 3);
    if (cs === 0 || cs === 15) continue;
    const e0 = 2 * k, e1 = 2 * (k + 1) + 1, e2 = 2 * (k + w), e3 = 2 * k + 1;
    const ctr = a + b + c + d > 0;
    const S = (p, q) => segs.push([P(p), P(q)]);
    switch (cs) {
      case 1: case 14: S(e3, e0); break;
      case 2: case 13: S(e0, e1); break;
      case 3: case 12: S(e3, e1); break;
      case 4: case 11: S(e1, e2); break;
      case 6: case 9: S(e0, e2); break;
      case 7: case 8: S(e3, e2); break;
      case 5: if (ctr) { S(e0, e1); S(e2, e3); } else { S(e3, e0); S(e1, e2); } break;
      case 10: if (ctr) { S(e3, e0); S(e1, e2); } else { S(e0, e1); S(e2, e3); } break;
    }
  }
  const adj = new Map();
  segs.forEach((s, n) => { for (const e of s) { const l = adj.get(e); if (l) l.push(n); else adj.set(e, [n]); } });
  const used = new Uint8Array(segs.length), loops = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    const loop = []; let s = s0, from = segs[s0][0];
    while (!used[s]) {
      used[s] = 1; loop.push(pts.get(from));
      const to = segs[s][0] === from ? segs[s][1] : segs[s][0];
      from = to; const nx = adj.get(to).find((q) => !used[q]);
      if (nx == null) break; s = nx;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };
function inside(p, x, z) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
// Douglas-Peucker für geschlossene Schleifen (gerade Kanten aus vielen Punkten → wenige Ecken)
function simplify(p, eps) {
  if (p.length < 5) return p;
  let far = 0, fd = 0;
  for (let i = 1; i < p.length; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const keep = new Uint8Array(p.length); keep[0] = keep[far] = 1;
  const rec = (a, b) => {
    const A = p[a], Bp = p[b % p.length], dx = Bp[0] - A[0], dz = Bp[1] - A[1], l = Math.hypot(dx, dz) || 1e-9;
    let m = -1, md = eps;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - A[0]) * dz - (p[i][1] - A[1]) * dx) / l; if (d > md) { md = d; m = i; } }
    if (m >= 0) { keep[m] = 1; rec(a, m); rec(m, b); }
  };
  rec(0, far); rec(far, p.length);
  return p.filter((_, i) => keep[i]);
}

// Geometrie-Puffer je Kachel
class GBuf {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.c = new THREE.Color(); }
  tri(a, b, c, n, col) {
    // Umlaufsinn passend zur Normale (Vorderseite)
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) { const t = b; b = c; c = t; }
    this.c.setHex(col); for (const v of [a, b, c]) { this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(this.c.r, this.c.g, this.c.b); } }
  // Prisma aus Grundriss (Außenring + Löcher) von y0 bis y1, optional Satteldach (ridge: Richtung [dx,dz], Höhe)
  // flache Fläche (Asphalt) auf Höhe y
  flat(outer, holes, y, col) {
    const v2 = (r) => r.map((p) => new THREE.Vector2(p[0], p[1])), all = [outer, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const [a, b, c] = t.map((k) => all[k]);
      this.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [0, 1, 0], col);
    }
  }
  prism(outer, holes, y0, y1, col) {
    const roofC = new THREE.Color(col).multiplyScalar(1.12).getHex(), wallC = col;
    for (const ring of [outer, ...holes]) {
      // Außenseite: beim Außenring nach außen, beim Loch ins Loch hinein
      let sg = 1;
      {
        const a = ring[0], b = ring[1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        const inn = inside(ring, (a[0] + b[0]) / 2 + dz / l * 0.02, (a[1] + b[1]) / 2 - dx / l * 0.02);
        if ((ring === outer) === inn) sg = -1;
      }
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1e-4) continue;
        const n = [sg * dz / l, 0, -sg * dx / l];
        const A0 = [a[0], y0, a[1]], B0 = [b[0], y0, b[1]], A1 = [a[0], y1, a[1]], B1 = [b[0], y1, b[1]];
        this.tri(A0, B0, B1, n, wallC); this.tri(A0, B1, A1, n, wallC);
      }
    }
    const v2 = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));
    const all = [outer, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const [a, b, c] = t.map((k) => all[k]);
      this.tri([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [0, 1, 0], roofC);
    }
  }
  // gedrehter Quader (Mitte x,z; Länge entlang t, Breite quer)
  box(x, z, t, len, wid, y0, y1, col) {
    const [tx, tz] = t, nx = -tz, nz = tx, a = len / 2, b = wid / 2;
    const ring = [[x - tx * a - nx * b, z - tz * a - nz * b], [x + tx * a - nx * b, z + tz * a - nz * b], [x + tx * a + nx * b, z + tz * a + nz * b], [x - tx * a + nx * b, z - tz * a + nz * b]];
    if (area(ring) > 0) ring.reverse();
    this.prism(ring, [], y0, y1, col);
  }
  // Satteldach über einem Quader: Giebel quer zu t
  gable(x, z, t, len, wid, y0, ridge, col) {
    const [tx, tz] = t, nx = -tz, nz = tx, a = len / 2, b = wid / 2, c = new THREE.Color(col).multiplyScalar(1.12).getHex();
    const P = (s, q, y) => [x + tx * s + nx * q, y, z + tz * s + nz * q];
    const ctr = [x, y0 + ridge / 3, z];
    const f = (p, q, r) => {
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l);
      if ((p[0] - ctr[0]) * n[0] + (p[1] - ctr[1]) * n[1] + (p[2] - ctr[2]) * n[2] < 0) n = n.map((k) => -k);
      this.tri(p, q, r, n, c);
    };
    const yr = y0 + ridge;
    f(P(-a, -b, y0), P(a, -b, y0), P(a, 0, yr)); f(P(-a, -b, y0), P(a, 0, yr), P(-a, 0, yr));
    f(P(-a, b, y0), P(a, 0, yr), P(a, b, y0)); f(P(-a, b, y0), P(-a, 0, yr), P(a, 0, yr));
    f(P(-a, -b, y0), P(-a, 0, yr), P(-a, b, y0)); f(P(a, -b, y0), P(a, b, y0), P(a, 0, yr));
  }
}

export function buildHouses(W) {
  const t0 = performance.now(), NN = N * N;
  // 1) Abstand zur Straßen-Außenkante (Gehweg), die zwei nächsten Straßen getrennt (für runde Ecken)
  const dA = new Float32Array(NN).fill(99), dB = new Float32Array(NN).fill(99), iA = new Int16Array(NN).fill(-1);
  const dH = new Float32Array(NN).fill(999);   // Abstand zum Highway / zu Rampen (Zonen)
  const hT = new Float32Array(NN * 2);           // Richtung der nächsten Highway-/Rampen-Stelle (Parkplätze darunter)
  const MAXD = 44;
  // an Knick-Stößen angeschlossene Straßen zählen als eine (sonst rundet ru() die Blockkante an der Naht ein)
  const grp = W.roads.map((_, i) => i);
  for (const R of W.roads) for (const e of [0, 1]) {
    if (!(e ? R.jB : R.jA)) continue;
    const k = e ? R.n - 1 : 0;
    for (const Q of W.roads) if (Q !== R && (Q.jA || Q.jB) && [0, Q.n - 1].some((q) => Math.hypot(Q.x[q] - R.x[k], Q.z[q] - R.z[k]) < 1.5)) { const g = Math.min(grp[R.idx], grp[Q.idx]); grp[R.idx] = grp[Q.idx] = g; }
  }
  for (const R of W.roads) {
    const hw = R.spec.cls === 'highway' || R.spec.cls === 'ramp';
    const Wd = R.half + R.walk + (R.type && R.spec.cls !== 'ring' ? 0 : 0);
    for (let i = 0; i < R.n; i++) {
      // überdeckte Tunnelstücke: darüber darf gebaut werden; offene Einschnitte zählen wie Straße (sonst schweben Häuser über dem Loch)
      if (R.type[i] === -1 && (!R.cov || R.cov[i])) continue;
      const elev = R.type[i] === 1 && !R.flat?.[i];
      const Wi = Wd + (elev ? 2 : 0) + (R.type[i] === -1 ? 1.6 : 0), nx = -R.tz[i], nz = R.tx[i], lim = Wi + MAXD;   // offener Einschnitt: Block erst hinter der Mauer
      for (let off = -lim; off <= lim; off += 0.5) {
        const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z, d = Math.abs(off) - Wi;
        if (hw && Math.abs(off) < dH[c]) { dH[c] = Math.abs(off); hT[2 * c] = R.tx[i]; hT[2 * c + 1] = R.tz[i]; }
        if (iA[c] >= 0 && grp[iA[c]] === grp[R.idx]) { if (d < dA[c]) { dA[c] = d; iA[c] = R.idx; } }
        else if (d < dA[c]) { dB[c] = dA[c]; dA[c] = d; iA[c] = R.idx; }
        else if (d < dB[c]) dB[c] = d;
      }
    }
    // Knick-Stöße (welt.js R.jA/R.jB): runde Kappe wie die Fahrbahn, sonst bleibt außen im Knick ein Keil „ohne Straße“
    for (const e of [0, 1]) {
      if (!(e ? R.jB : R.jA)) continue;
      const k = e ? R.n - 1 : 0, ex = R.x[k], ez = R.z[k], Wi = R.half + R.walk, lim = Wi + MAXD;
      for (let z = Math.floor(ez - lim); z <= ez + lim; z++) for (let x = Math.floor(ex - lim); x <= ex + lim; x++) {
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z, d = Math.hypot(x + 0.5 - ex, z + 0.5 - ez) - Wi;
        if (iA[c] >= 0 && grp[iA[c]] === grp[R.idx]) { if (d < dA[c]) { dA[c] = d; iA[c] = R.idx; } }
        else if (d < dA[c]) { dB[c] = dA[c]; dA[c] = d; iA[c] = R.idx; }
        else if (d < dB[c]) dB[c] = d;
      }
    }
  }
  chamfer(dA, N, N); chamfer(dH, N, N);
  // 2) nicht bebaubar: Wasser, Hafengelände (Container), Kai, Strand, unter Brücken/Hochstraßen, Böschungen, Kreisel-Inseln, Kartenrand
  const bad = new Float32Array(NN);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const c = x + N * z;
    let b = W.wat[c] || W.quay[c] || W.surf[c] === B.SAND || W.dyLo[c] < 1e8 || W.foot[c] || W.th[c] < G - 1.2 || L.inHarbor(x + 0.5, z + 0.5) || L.inRiverwalk(x + 0.5, z + 0.5) || x < 3 || z < 3 || x > N - 4 || z > N - 4;
    if (!b && x > 0 && z > 0 && x < N - 1 && z < N - 1) b = Math.abs(W.th[c + 1] - W.th[c - 1]) + Math.abs(W.th[c + N] - W.th[c - N]) > 1.4;
    bad[c] = b ? 0 : 999;
  }
  for (const k of L.RINGS) for (let z = Math.floor(k.z - k.r); z <= k.z + k.r; z++) for (let x = Math.floor(k.x - k.r); x <= k.x + k.r; x++) if (Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r) bad[x + N * z] = 0;
  chamfer(bad, N, N);
  // Feld F: > 0 bebaubar; Ecken an Kreuzungen rund (Radius 4)
  const F = new Float32Array(NN);
  for (let c = 0; c < NN; c++) {
    const r = dA[c] < 0 ? dA[c] : ru(dA[c], dB[c], 4);
    F[c] = Math.min(r, bad[c] - 0.7, dH[c] < 30 ? dH[c] - 30 : 99);   // Highway/Rampen: 30 m frei (Anschlussstellen)
  }
  const F0 = F.slice();   // Feld ohne Einrücken der Häuserzeilen (INSET): Zufahrten laufen auch durch Nachbarblöcke
  // 3) Baublöcke = zusammenhängende Flächen F > 0
  const lab = new Int32Array(NN).fill(-1), blocks = [], stack = [];
  for (let s = 0; s < NN; s++) {
    if (lab[s] >= 0 || F[s] <= 0) continue;
    const zv = L.zoneAt(s % N + 0.5, ((s / N) | 0) + 0.5);   // feste Zone: Block endet an deren Grenze
    const id = blocks.length, bl = { id, x0: N, z0: N, x1: 0, z1: 0, n: 0, sx: 0, sz: 0, maxF: 0, farm: 0, hw: 999, prom: 0, zv };
    lab[s] = id; stack.push(s);
    while (stack.length) {
      const c = stack.pop(), x = c % N, z = (c / N) | 0;
      bl.n++; bl.sx += x; bl.sz += z; bl.maxF = Math.max(bl.maxF, F[c]); bl.hw = Math.min(bl.hw, dH[c]);
      if (dA[c] < 3 && iA[c] >= 0 && W.roads[iA[c]].spec.cls === 'promenade') bl.prom = 1;
      if (x + 0.5 - L.coastX(z + 0.5) < 24) bl.strand = 1;   // grenzt an den Strand (Sand reicht 20 m landeinwärts)
      if (L.inFarm(x, z)) bl.farm++;
      if (x < bl.x0) bl.x0 = x; if (x > bl.x1) bl.x1 = x; if (z < bl.z0) bl.z0 = z; if (z > bl.z1) bl.z1 = z;
      for (const n of [c - 1, c + 1, c - N, c + N]) if (n >= 0 && n < NN && lab[n] < 0 && F[n] > 0 && L.zoneAt(n % N + 0.5, ((n / N) | 0) + 0.5) === zv) { lab[n] = id; stack.push(n); }
    }
    blocks.push(bl);
  }
  // feste Block- und Hausnummern (blocknummern.js): neue Blöcke verschieben die alten nicht
  let hno = 0;   // laufende Hausnummer (Zufallswerte je Haus)
  {
    const alt = new Map(), neu = new Int32Array(blocks.length);
    for (const [x, z, n, id, h0] of BLOCKNUMMERN) { const l = lab[x + N * z]; if (l >= 0 && !alt.has(l) && (Math.abs(blocks[l].n - n) < n * 0.2 || L.inFuzo(x, z))) alt.set(l, [id, h0]); }
    let k = NEU_ID;
    for (const bl of blocks) {
      bl.neu = L.inNeuSuedost(bl.sx / bl.n, bl.sz / bl.n);
      const a = !bl.neu && alt.get(bl.id);
      if (a) bl.h0 = a[1];
      neu[bl.id] = a ? a[0] : k++;
    }
    for (let c = 0; c < NN; c++) if (lab[c] >= 0) lab[c] = neu[lab[c]];
    for (const bl of blocks) bl.id = neu[bl.id];
    blocks.sort((a, b) => a.id - b.id);
  }
  // Kacheln à 128 m (Sichtbarkeit)
  const T = 128, NT = N / T, tiles = new Map();
  const buf = (x, z) => { const k = Math.max(0, Math.min(NT - 1, Math.floor(x / T))) + NT * Math.max(0, Math.min(NT - 1, Math.floor(z / T))); let b = tiles.get(k); if (!b) tiles.set(k, (b = new GBuf())); return b; };
  const mask = new Uint8Array(NN);   // Minikarte: 1 klein, 2 mittel, 3 hoch, 4 Asphalt (Gassen, Höfe)
  const footprints = [];   // Grundrisse [Viereck, Wert] für die Kollision im Spiel (spiel.js)

  // Feld-Ausschnitt eines Blocks (Rand 2 Zellen); winField: F − thr im Block, außen negativ
  const win = (bl) => ({ ox: bl.x0 - 2, oz: bl.z0 - 2, w: bl.x1 - bl.x0 + 5, h: bl.z1 - bl.z0 + 5 });
  const winField = (bl, ox, oz, w, h, thr) => {
    const fv = new Float32Array(w * h).fill(-1);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const x = ox + i, z = oz + j; if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const c = x + N * z; fv[i + w * j] = lab[c] === bl.id ? F[c] - thr : Math.min(-0.01, F0[c] - thr);
    }
    return fv;
  };
  const grad = (x, z) => {
    const c = W.c(x, z);
    const gx = F[Math.min(NN - 1, c + 1)] - F[Math.max(0, c - 1)], gz = F[Math.min(NN - 1, c + N)] - F[Math.max(0, c - N)], l = Math.hypot(gx, gz) || 1;
    return [gx / l, gz / l];
  };

  const stats = { blocks: 0, houses: 0, high: 0, mid: 0, low: 0, klein: [0, 0, 0], farms: 0, gew: 0, wohn: 0, hallen: 0, werke: 0, werkhallen: 0, zaun: 0 };
  const thAt = (x, z) => W.th[W.c(x, z)];
  // F bilinear an Weltpunkten
  const Fs = (x, z) => {
    const fx = x - 0.5, fz = z - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -1;
    const c = i + N * j;
    return (F[c] * (1 - u) + F[c + 1] * u) * (1 - v) + (F[c + N] * (1 - u) + F[c + N + 1] * u) * v;
  };
  const labAt = (x, z) => lab[W.c(x, z)];
  // Viereck rastern (Minikarte)
  const markPoly = (q, v) => {
    footprints.push([q, v]);
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let z = Math.max(0, Math.floor(z0)); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(N - 1, x1); x++) if (inside(q, x + 0.5, z + 0.5)) mask[x + N * z] = v;
  };
  // Trennachsen-Test für konvexe Vierecke (Berühren erlaubt)
  const sepAxis = (A, Bq) => {
    for (const P of [A, Bq]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ax = -(b[1] - a[1]), az = b[0] - a[0];
      let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18;
      for (const p of A) { const d = p[0] * ax + p[1] * az; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const p of Bq) { const d = p[0] * ax + p[1] * az; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      const l = Math.hypot(ax, az) || 1;
      if (a1 <= b0 + 0.05 * l || b1 <= a0 + 0.05 * l) return true;
    }
    return false;
  };
  const bbOf = (q) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0, z0, x1, z1]; };
  const free = (placed, q) => {
    const b = bbOf(q);
    for (const o of placed) if (!(o.b[2] < b[0] || o.b[0] > b[2] || o.b[3] < b[1] || o.b[1] > b[3]) && !sepAxis(o.q, q)) return false;
    return true;
  };
  // Prüfpunkte eines Vierecks (Ecken, Kantenmitten, Mitte)
  const samples = (q) => {
    const s = q.slice(), m = [0, 0];
    const n = q.length;
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; s.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); m[0] += a[0] / n; m[1] += a[1] / n; }
    s.push(m); return s;
  };
  // Tunnelmünder freihalten (Julius, 2026-12-18): kein Gebäude näher als 16 m an einem Portal (sonst fährt man in ein Hallentor)
  const portals = [];
  for (const Rd of W.roads) if (Rd.cov) for (let i = 0; i + 1 < Rd.n; i++) if (Rd.type[i] === -1 && Rd.type[i + 1] === -1 && Rd.cov[i] !== Rd.cov[i + 1]) portals.push([Rd.x[i], Rd.z[i]]);
  const polyDist = (q, x, z) => {
    if (inside(q, x, z)) return 0;
    let d = 1e9;
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dz = b[1] - a[1], f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f)); }
    return d;
  };
  const noPortal = (q) => portals.every((p) => polyDist(q, p[0], p[1]) > 16);
  // Tunnelrampen (Fahrbahn unter Gelände, offen): dort mündet keine Gasse (sonst schräger Asphaltfleck neben dem Mauerbeginn)
  const rampS = [];
  for (const R of W.roads) if (R.spec.tunnel) for (let i = 0; i < R.n; i += 2) {
    if (R.type[i] === -1 && R.cov && R.cov[i]) continue;
    const c = Math.floor(R.x[i]) + N * Math.floor(R.z[i]);
    if (R.y[i] < W.land[c] - 0.3) rampS.push([R.x[i], R.z[i], R.half + R.walk + 4]);
  }
  // Knick-Stöße: Gasse träfe die runde Außenecke statt einer geraden Bordkante
  for (const R of W.roads) for (const e of [0, 1]) if (e ? R.jB : R.jA) { const k = e ? R.n - 1 : 0; rampS.push([R.x[k], R.z[k], R.half + R.walk + 6]); }
  const offRamp = (q) => rampS.every((p) => polyDist(q, p[0], p[1]) > p[2]);
  const okIn = (q, id, minF) => noPortal(q) && samples(q).every((p) => labAt(p[0], p[1]) === id && Fs(p[0], p[1]) >= minF);
  const rect = (o, t, n, u0, u1, v0, v1) => [0, 1, 2, 3].map((k) => { const u = k === 0 || k === 3 ? u0 : u1, v = k < 2 ? v0 : v1; return [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]; });
  const heightOf = (zone, id, s, p, hwNear) => {
    const u = hsh(id, s, 9), rr = Math.hypot(p[0] - CENTER[0], p[1] - CENTER[1]);
    if (zone === 'high') return 30 + Math.round((u * u * 24 + Math.max(0, 1 - rr / 210) * 21) / 3) * 3;   // Hochhäuser 30–75 m (hochhaus.js)
    if (zone === 'mid') return 11 + Math.round(u * 4) * 3.2;
    return 11 + Math.round(u) * 3.2;   // Häuser an Wohngassen im Blockinneren: 3–4 Geschosse (keine kleinen Häuser mehr, Julius 2026-12-25)
  };
  // konvexe Hülle (kleine Reststücke mit dem Nachbarhaus verschmelzen)
  const hull = (P) => {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const c of l) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0.02) h.pop(); else break; } h.push(c); } h.pop(); return h; };
    return [...half(p), ...half(p.reverse())];
  };
  // ---- geschlossene Häuserzeile um Kurven und Ecken (Julius, 2026-12-23) ----
  // konvexes Vieleck an einer Geraden abschneiden (behalten wird die Seite, in die n zeigt)
  const clipHalf = (q, px, pz, nx, nz) => {
    const o = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], da = (a[0] - px) * nx + (a[1] - pz) * nz, db = (b[0] - px) * nx + (b[1] - pz) * nz;
      if (da >= 0) o.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return o.filter((a, i) => { const b = o[(i + 1) % o.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.08; });
  };
  // Haus auf die freie Fläche zuschneiden: Blockkante (segs mit Innennormale) und Nachbarhäuser; die Mitte der Front (f) muss bleiben
  const fitHouse = (q, placed, segs, f, t, n) => {
    const keep = (c) => c.length >= 3 && inside(c, f[0], f[1]);
    for (const g of segs) {
      let u0 = 0, u1 = 1;   // Stück der Blockkante im Haus
      const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], sg = area(q) > 0 ? 1 : -1;
      for (let i = 0; i < q.length && u0 < u1; i++) {
        const a = q[i], b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = -(b[1] - a[1]) / l * sg, ez = (b[0] - a[0]) / l * sg;
        const d0 = (g.a[0] - a[0]) * ex + (g.a[1] - a[1]) * ez - 0.15, dd = dx * ex + dz * ez;
        if (Math.abs(dd) < 1e-9) { if (d0 < 0) u1 = -1; } else if (dd > 0) u0 = Math.max(u0, -d0 / dd); else u1 = Math.min(u1, -d0 / dd);
      }
      if ((u1 - u0) * Math.hypot(dx, dz) < 0.4) continue;
      // Kante fast auf der Front (Kontur schwankt bis 1 m): Front bleibt gerade
      const wA = (g.a[0] - f[0]) * n[0] + (g.a[1] - f[1]) * n[1], wB = (g.b[0] - f[0]) * n[0] + (g.b[1] - f[1]) * n[1];
      if (Math.abs(dx * t[0] + dz * t[1]) > 0.93 * Math.hypot(dx, dz) && Math.max(wA, wB) < 1) continue;
      const c = clipHalf(q, g.a[0], g.a[1], g.n[0], g.n[1]);
      if (keep(c)) q = c;
    }
    const b = bbOf(q);
    for (const o of placed) {
      if (o.b[2] < b[0] || o.b[0] > b[2] || o.b[3] < b[1] || o.b[1] > b[3] || sepAxis(o.q, q)) continue;
      const sg = area(o.q) > 0 ? 1 : -1;
      let best = null, bv = 0;
      for (let i = 0; i < o.q.length; i++) {
        const a = o.q[i], c = o.q[(i + 1) % o.q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 0.1) continue;
        const k = clipHalf(q, a[0], a[1], (c[1] - a[1]) / l * sg, -(c[0] - a[0]) / l * sg);
        if (keep(k) && Math.abs(area(k)) > bv) { bv = Math.abs(area(k)); best = k; }
      }
      if (!best) return null;
      q = best;
    }
    return frontFirst(q, f, n);
  };
  // Kante 0 = Straßenfront
  const frontFirst = (q, f, n) => {
    let i0 = 0, v0 = 1e9;
    q.forEach((a, i) => { const c = q[(i + 1) % q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]), w = ((a[0] + c[0]) / 2 - f[0]) * n[0] + ((a[1] + c[1]) / 2 - f[1]) * n[1] - l * 0.05; if (w < v0) { v0 = w; i0 = i; } });
    return [...q.slice(i0), ...q.slice(0, i0)];
  };
  const hb = new Set(); let curBl = -1;   // Blöcke mit mindestens einem Haus: Boden wird Gehweg (welt.js setTowers)
  const house = (q, ht, placed, fe = 0) => {
    hb.add(curBl);
    let y0 = 1e9, y1 = -1e9;
    for (const p of samples(q)) { const t = thAt(p[0], p[1]); y0 = Math.min(y0, t); y1 = Math.max(y1, t); }
    let top = y1 + ht;
    if (ht >= 11) pend.push({ q, yb: y1, yg: y0, ht, id: hno + 1 });   // Hochhaus (hochhaus.js) bzw. mittelhohes Haus (mittelhaus.js) aus Voxeln
    else { const T = planKlein(q, fe, y1, y0, ht, hno + 1); towers.push(T); top = y1 + T.ymax; stats.klein[T.st]++; }   // kleines Haus aus Voxeln (kleinhaus.js), fe = Kante zur Straße
    placed.push({ q, b: bbOf(q), top });
    markPoly(q, ht >= 26 ? 3 : ht >= 11 ? 2 : 1);
    stats.houses++; hno++; stats[ht >= 26 ? 'high' : ht >= 11 ? 'mid' : 'low']++;
  };
  // Lagerhalle (lagerhalle.js) im Gewerbehof: Grundriss q = rect(o, t, n, 0..len, 0..dep), Boden auf Hofhöhe yP
  const hall = (q, o, t, n, len, dep, yP, ds, placed) => {
    hb.add(curBl);
    let y0 = yP; for (const p of samples(q)) y0 = Math.min(y0, thAt(p[0], p[1]));
    const T = planHall(o, t, n, len, dep, yP, y0 - 0.4, hno + 1, ds);
    towers.push(T);
    placed.push({ q, b: bbOf(q), top: yP + T.ymax });
    markPoly(q, 1);
    stats.houses++; hno++; stats.low++;
  };
  // Backstein-Fabrik bzw. Werkhalle (fabrik.js), Grundriss wie hall()
  let lagerGar = 0;
  const fab = (q, o, t, n, len, dep, yP, kind, ds, placed, gdir = 0) => {
    hb.add(curBl);
    let y0 = yP; for (const p of samples(q)) y0 = Math.min(y0, thAt(p[0], p[1]));
    const T = planFab(o, t, n, len, dep, yP, y0 - 0.4, hno + 1, kind, ds, !!gdir);
    towers.push(T);
    if (gdir) lagerRoom(T, o, t, n, len, dep, yP, ds, gdir);
    placed.push({ q, b: bbOf(q), top: yP + T.ymax });
    markPoly(q, kind === 'werk' ? 2 : 1);
    stats.houses++; hno++; stats.low++;
  };
  // Alte Lagerhalle als Garage (Julius, 2026-12-20): eine Backstein-Werkhalle (fabrik.js 'halle'), Einfahrt durchs Giebeltor
  // am Vorplatz. Arbeitsplatz hinter dem Tor, Stellplätze zwischen den Pfeilern an beiden Längswänden (Nase zur Wand).
  const lagerRoom = (T, o, t, n, L, D, yP, ds, gdir) => {
    const wIn = 0.2 + T.WT, o2 = gdir < 0 ? o : [o[0] + t[0] * L, o[1] + t[1] * L], n2 = gdir < 0 ? t : [-t[0], -t[1]];
    const F = garFrame(o2, n, n2, D / 2, wIn), dep = (u) => (gdir < 0 ? u : L - u), Xb = (bb) => F.X(bb);
    const R = { size: 'lager', ...GAR_TYPES.lager, cx: F.cx, cz: F.cz, nx: F.nx, nz: F.nz, y: yP + 0.02, X0: -(D / 2 - wIn), X1: D / 2 - wIn, Z0: F.Z(wIn), Z1: F.Z(L - wIn), H: T.He - 0.9,
      doors: [{ x0: -4.2, x1: 4.2, h: 5.9, lift: true }], slots: [{ x: 0, z: CAR_Z, rot: 0 }], obst: [], wins: [], hebebuehnen: 4 };
    // Pfeiler an den Längswänden (0,8 m tief, 0,9 m breit)
    const pd = T.sides[0].pil.map(dep).sort((a, b) => a - b);
    for (const p of pd) { const z = F.Z(p); R.obst.push([R.X0, z - 0.45, R.X0 + 0.8, z + 0.45], [R.X1 - 0.8, z - 0.45, R.X1, z + 0.45]); }
    // Fenster (für Poster): Längswände (Seite 0 bei w = 0 → bb = ds ? D : 0), Giebel
    const wb = (w) => (ds ? D - w : w);
    for (const s of [0, 1]) { const x = Xb(wb(s ? D : 0)), wall = x > 0 ? 'R' : 'L'; for (const q of T.op[s]) if (q.k === 'win') { const za = F.Z(dep(q.c - q.hw)), zb = F.Z(dep(q.c + q.hw)); R.wins.push({ wall, a0: Math.min(za, zb), a1: Math.max(za, zb), y0: q.y0, y1: q.y1 + q.ar }); } }
    for (const s of [2, 3]) { const wall = (s === 2) === (gdir < 0) ? 'G' : 'B'; for (const q of T.op[s]) if (q.k !== 'ocu') { const xa = Xb(wb(q.c - q.hw)), xb2 = Xb(wb(q.c + q.hw)); R.wins.push({ wall, a0: Math.min(xa, xb2), a1: Math.max(xa, xb2), y0: q.y0, y1: q.y1 + q.ar }); } }
    // Stellplätze: je Feld zwischen zwei Pfeilern einer pro Seite, erst hinter dem Kamera-Bereich vor dem Arbeitsplatz
    const ends = [wIn, ...pd, L - wIn];
    const xs = D / 2 - wIn - 0.35 - 2.45;
    for (let i = 0; i + 1 < ends.length && R.slots.length < 16; i++) {
      if (ends[i + 1] - ends[i] < 3.2) continue;
      const z = F.Z((ends[i] + ends[i + 1]) / 2); if (z < CAR_Z + 8.5 || z > R.Z1 - 1.6) continue;
      R.slots.push({ x: -xs, z, rot: -Math.PI / 2 }); if (R.slots.length < 16) R.slots.push({ x: xs, z, rot: Math.PI / 2 });
    }
    R.plaetze = R.slots.length;
    const m = [o2[0] - n2[0] * 5 + n[0] * D / 2, o2[1] - n2[1] * 5 + n[1] * D / 2];
    orte.push({ type: 'garage', size: 'lager', name: 'Alte Lagerhalle', x: m[0], z: m[1], y: yP + 0.15, plaetze: R.plaetze, hebebuehnen: 4, room: R });
  };
  // Große Garage im Gewerbe an der Autobahn (Julius, 2026-12-17): statt einer Lagerhalle, offene Tore, Autos drin
  const bigGar = [];
  const bigGarage = (q, o, t, n, len, dep, yP, placed) => {
    hb.add(curBl);
    let y0 = yP; for (const p of samples(q)) y0 = Math.min(y0, thAt(p[0], p[1]));
    const L2 = Math.min(len, 36), D2 = Math.min(dep, 16), H = 5.8, Hd = 4.3, id = hno + 1;
    const oo = [o[0] + t[0] * (len - L2) / 2, o[1] + t[1] * (len - L2) / 2];
    const nd = Math.max(2, Math.floor((L2 - 1) / 6)), pitch = (L2 - 1) / nd, cs = [];
    const at = (u, w) => [oo[0] + t[0] * u + n[0] * w, oo[1] + t[1] * u + n[1] * w];
    for (let k = 0; k < nd; k++) cs.push(0.5 + (k + 0.5) * pitch);
    const li = pickLiftDoor(t, n, cs), doors = cs.map((c, k) => ({ s0: c - 2.1, s1: c + 2.1, open: k === li }));
    const G = planGarage(oo, t, n, L2, D2, H, Hd, doors, { lit: 1, seed: id, sign: 'GARAGE' });
    towers.push(finishDeko({ deko: 1, yb: yP, yg: y0 - 0.4, gar: [G], cars: [] }));
    placed.push({ q, b: bbOf(q), top: yP + H });
    markPoly(q, 1);
    const r = at(cs[li], -3);
    bigGar.push({ x: r[0], z: r[1] });
    // Stellplätze: vorn an jedem Tor, hinten eine Reihe an der Rückwand (nicht hinter dem Arbeitsplatz, dort steht die Kamera)
    const [R, F] = garRoom('halle', oo, t, n, L2, D2, H, Hd, doors, li, yP);
    const zb = F.Z(D2 - 3.05), xr0 = R.X0 + 1.6, xr1 = -3.5, nb = Math.max(0, Math.min(12 - R.slots.length, Math.floor((xr1 - xr0) / 3) + 1));
    for (let k = 0; k < nb; k++) R.slots.push({ x: nb > 1 ? xr0 + (xr1 - xr0) * k / (nb - 1) : xr0, z: zb, rot: 0 });
    R.plaetze = R.slots.length; R.hebebuehnen = 3;
    orte.push({ type: 'garage', size: 'halle', name: 'Große Garage', x: r[0], z: r[1], y: yP, plaetze: R.plaetze, hebebuehnen: 3, room: R });
    stats.houses++; hno++;
  };
  // Hinterhof eben (Julius, 2026-12-17): Häuser und Gelände dürfen schräg sein, der Hof dahinter liegt flach auf der
  // Höhe der Einfahrt (größte Lücke zur Straße). Weitere Lücken bekommen Rampen (welt.js yardH). Liefert den Hof
  // (Kernzellen ohne Rand für Garagen und Treffen) oder null.
  const flatYard = (bl, Z) => {
    const x0 = bl.x0, z0 = bl.z0, wd = bl.x1 - x0 + 1, ht = bl.z1 - z0 + 1, NB = wd * ht;
    const st = new Uint8Array(NB), dc = Z.set + Z.D + 0.5, q = [];
    for (let z = z0; z <= bl.z1; z++) for (let x = x0; x <= bl.x1; x++) {
      const c = x + N * z; if (lab[c] !== bl.id || mask[c]) continue;
      const k = x - x0 + wd * (z - z0); st[k] = F[c] >= dc ? 2 : 1; if (st[k] === 2) q.push(k);
    }
    const nCore = q.length; if (nCore < 40) return null;
    const seen = new Uint8Array(NB); for (const k of q) seen[k] = 1;
    for (let h = 0; h < q.length; h++) {   // vom Hof nach außen, Gehweg-Streifen vor den Häusern nicht weiterverfolgen
      const k = q[h], x = k % wd, z = (k / wd) | 0;
      if (F[x0 + x + N * (z0 + z)] < Z.set + 1) continue;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + ax, Zz = z + az; if (X < 0 || Zz < 0 || X >= wd || Zz >= ht) continue;
        const nk = X + wd * Zz; if (st[nk] && !seen[nk]) { seen[nk] = 1; q.push(nk); }
      }
    }
    const em = new Uint8Array(NB), ent = [];
    for (const k of q) if (F[x0 + (k % wd) + N * (z0 + ((k / wd) | 0))] < Z.set + 1.5) { em[k] = 1; ent.push(k); }
    let best = null;
    const gapY = [];   // mittlere Höhe je Einfahrt
    for (const k0 of ent) {
      if (em[k0] !== 1) continue;
      const cl = [k0]; em[k0] = 2;
      for (let h = 0; h < cl.length; h++) {
        const x = cl[h] % wd, z = (cl[h] / wd) | 0;
        for (let az = -1; az <= 1; az++) for (let ax = -1; ax <= 1; ax++) { const X = x + ax, Zz = z + az; if (X < 0 || Zz < 0 || X >= wd || Zz >= ht) continue; const nk = X + wd * Zz; if (em[nk] === 1) { em[nk] = 2; cl.push(nk); } }
      }
      if (cl.length >= 3) { let m = 0; for (const k of cl) m += thAt(x0 + (k % wd) + 0.5, z0 + ((k / wd) | 0) + 0.5); gapY.push(m / cl.length); }
      if (!best || cl.length > best.length) best = cl;
    }
    const wc = (k) => [x0 + (k % wd) + 0.5, z0 + ((k / wd) | 0) + 0.5];
    let y, ex = 0, ez = 0;
    if (best) { y = 0; for (const k of best) { const [x, z] = wc(k); y += thAt(x, z); ex += x; ez += z; } y /= best.length; ex /= best.length; ez /= best.length; }
    // Hang (Julius, 2026-12-18): mehrere Einfahrten auf verschiedenen Höhen → Hof in die Mitte, damit keine Rampe steil wird
    if (gapY.length > 1) y = (Math.min(...gapY) + Math.max(...gapY)) / 2;
    else if (!best) { const ys = q.slice(0, nCore).map((k) => { const [x, z] = wc(k); return thAt(x, z); }).sort((a, b) => a - b); y = ys[ys.length >> 1]; }
    for (let z = z0; z <= bl.z1; z++) for (let x = x0; x <= bl.x1; x++) {
      const c = x + N * z; if (lab[c] !== bl.id) continue;
      pv.yy[c] = y; pv.yw[c] = F[c] >= dc ? 1 : Math.max(0, Math.min(1, (F[c] - Z.set - 0.3) / (Z.D + 0.2)));
    }
    // Kern ohne Randzellen (für Garagen, Autos)
    const core = [];
    let sx = 0, sz = 0;
    for (let i = 0; i < nCore; i++) {
      const k = q[i], x = k % wd, z = (k / wd) | 0;
      if (x < 1 || z < 1 || x >= wd - 1 || z >= ht - 1) continue;
      let ok = true; for (let az = -1; az <= 1 && ok; az++) for (let ax = -1; ax <= 1; ax++) if (st[x + ax + wd * (z + az)] !== 2) { ok = false; break; }
      if (!ok) continue;
      core.push(x0 + x + N * (z0 + z)); sx += x0 + x + 0.5; sz += z0 + z + 0.5;
    }
    if (!core.length) return { id: bl.id, y, core, n: 0 };
    return { id: bl.id, y, core, n: core.length, cx: sx / core.length, cz: sz / core.length, ent: best ? [ex, ez] : null, t: curT };
  };
  let curT = [1, 0];
  // Häuserfronten zum Hof bis zum Boden (Julius, 2026-12-18): liegt der Hof tiefer als das Erdgeschoss, geht die Fassade
  // mit Fensterreihen bis zum Hofboden hinunter statt eines Steinsockels
  const downFacade = (T, p, info) => {
    const n = p.q.length; let cx = 0, cz = 0; for (const a of p.q) { cx += a[0] / n; cz += a[1] / n; }
    p.q.forEach((a, i) => {
      const I = info[i]; if (!I || !I.open || isNaN(I.yard) || I.yard > p.yb - 0.6) return;
      const b = p.q[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 2) return;
      const tx = dx / L, tz = dz / L; let nx = -tz, nz = tx; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
      (T.down || (T.down = [])).push(downSpec(T, { px: a[0], pz: a[1], tx, tz, nx, nz, L, y: I.yard - p.yb }));
    });
  };
  const ASPH = 0x4d4f54;
  // Asphaltflächen (Gewerbehöfe, Gassen, Zufahrten): der Boden selbst wird Asphalt-Voxel auf Höhe y (welt.js terrainVox),
  // nicht mehr eine Fläche darüber – sonst deckt der angehobene Gehweg der Blöcke sie zu (Julius, 2026-12-12).
  // pv.full: Zelle ganz in einer Fläche → Höhe; pv.part: Randzellen → Liste der Flächen (Punkt-im-Vieleck je Säule)
  // pv.ln: weiße Linien auf dem Asphalt (Parkplätze): Zelle → Liste von Vierecken
  const pv = { polys: [], full: new Float32Array(NN).fill(NaN), part: new Map(), yy: new Float32Array(NN).fill(NaN), yw: new Float32Array(NN), wide: new Uint8Array(NN), lanes: [], ln: new Map() };
  // Gassen/Zufahrten bis auf die Fahrbahn (Julius, 2026-12-18): Stück vom Gassenende (uR, Richtung dir zur Straße) quer durch
  // den Gehweg; welt.js fields() macht dort aus dem Gehweg Fahrbahn (Bordstein an den Seiten wie an einer Einfahrt)
  const outQ = (a, t, n, uR, dir, v0, v1) => rect(a, t, n, Math.min(uR - dir * 2, uR + dir * 6), Math.max(uR - dir * 2, uR + dir * 6), v0, v1);
  const laneOut = (a, t, n, uR, dir, v0, v1) => { const q = outQ(a, t, n, uR, dir, v0, v1); if (offRamp(q)) pv.lanes.push(q); };
  const pave = (q, y) => {
    const id = pv.polys.length; pv.polys.push({ q: q.map((p) => [p[0], p[1]]), y });
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let z = Math.max(0, Math.floor(z0)); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(N - 1, x1); x++) {
      const c = x + N * z, k = inside(q, x, z) + inside(q, x + 1, z) + inside(q, x, z + 1) + inside(q, x + 1, z + 1) + inside(q, x + 0.5, z + 0.5);
      if (k === 5) pv.full[c] = y;
      else if (k > 0 || inside(q, x + 0.5, z) || inside(q, x, z + 0.5) || inside(q, x + 1, z + 0.5) || inside(q, x + 0.5, z + 1)) { let a = pv.part.get(c); if (!a) pv.part.set(c, (a = [])); a.push(id); }
    }
    markPoly(q, 4);
  };

  // ---- Unter und neben dem Highway (Julius, 2026-12-18): die Rasenflächen unter der Hochstraße, an den Rampen und in den
  // Anschluss-Schleifen werden genutzt – Asphalt, daneben neues Backstein-Gewerbe (fabrik.js), darunter Parkreihen mit
  // weißen Linien und geparkten Autos entlang der Fahrbahn. Nur Flächen mit Zufahrt zu einer Straße und ≥ 4,5 m Durchfahrtshöhe.
  const hwCell = new Uint8Array(NN);
  const hwPark = () => {
    curBl = -1; hno = HW_HAUS; const tP = performance.now();
    const STREET = new Set(['boulevard', 'avenue', 'street', 'lane', 'country', 'ring']);
    const dS = new Float32Array(NN).fill(999), dO = new Float32Array(NN).fill(999), pier = new Uint8Array(NN);
    for (const R of W.roads) {
      const st = STREET.has(R.spec.cls), d = st ? dS : dO, Wd = R.half + R.walk;
      for (let i = 0; i < R.n; i++) {
        if (R.type[i] !== 0 && !R.flat?.[i]) continue;
        const nx = -R.tz[i], nz = R.tx[i];
        for (let off = -Wd; off <= Wd; off += 0.5) { const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off); if (x >= 0 && z >= 0 && x < N && z < N) d[x + N * z] = 0; }
      }
      // Knick-Stöße: runde Außenecke mit Gehweg gehört zur Straße (sonst reicht der Parkplatz-Asphalt bis an die Fahrbahn)
      for (const e of [0, 1]) if (e ? R.jB : R.jA) {
        const k = e ? R.n - 1 : 0;
        for (let z = Math.floor(R.z[k] - Wd); z <= R.z[k] + Wd; z++) for (let x = Math.floor(R.x[k] - Wd); x <= R.x[k] + Wd; x++)
          if (x >= 0 && z >= 0 && x < N && z < N && Math.hypot(x + 0.5 - R.x[k], z + 0.5 - R.z[k]) <= Wd) d[x + N * z] = 0;
      }
    }
    chamfer(dS, N, N); chamfer(dO, N, N);
    for (const p of W.piers) {   // Pfeiler: quer über die ganze Brückenbreite, ±(w/2 + 0,8) m längs
      const R = p.R, k = p.k, tx = R.tx[k], tz = R.tz[k], Wd = Math.max(R.half + R.walk + 1, ...(p.cols || []).map((o) => Math.abs(o) + 2));
      for (let a = -(p.w / 2 + 0.8); a <= p.w / 2 + 0.8; a += 0.5) for (let off = -Wd; off <= Wd; off += 0.5) {
        const x = Math.floor(R.x[k] + tx * a - tz * off), z = Math.floor(R.z[k] + tz * a + tx * off);
        if (x >= 0 && z >= 0 && x < N && z < N) pier[x + N * z] = 1;
      }
    }
    const hwDeck = (c) => { const id = W.dyLoId[c]; if (!id) return false; const cl = W.roads[id - 1].spec.cls; return cl === 'highway' || cl === 'ramp'; };
    // Feld f > 0: nutzbar; glatte Ränder an Straßen (dS), Rampen/Highway am Boden (dO) und Baublöcken (−F)
    const f = new Float32Array(NN).fill(-1);
    for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) {
      const c = x + N * z;
      if (F[c] > 0 || lab[c] >= 0 || mask[c]) continue;
      const deck = W.dyLo[c] < 1e8;
      if (deck ? !hwDeck(c) : dH[c] > 45) continue;
      if (W.wat[c] || W.quay[c] || W.surf[c] === B.SAND || W.th[c] < G - 1.2 || L.inHarbor(x + 0.5, z + 0.5) || L.inRiverwalk(x + 0.5, z + 0.5) || L.inFarm(x, z)) continue;
      if (Math.abs(W.th[c + 1] - W.th[c - 1]) + Math.abs(W.th[c + N] - W.th[c - N]) > 1.4) continue;
      if (L.RINGS.some((k) => Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r + 2)) continue;
      const clr = deck ? W.dyLo[c] - W.th[c] - 6 : 9;   // Deck-Oberkante − 1,5 m Platte − 4,5 m frei
      f[c] = Math.min(2, dS[c] - 0.3, dO[c] - 1.5, -F[c], clr);
    }
    // zusammenhängende Flächen
    const rl = new Int32Array(NN), st = [];
    let regs;
    const label = () => {
      rl.fill(-1); regs = [];
      for (let s = 0; s < NN; s++) {
        if (rl[s] >= 0 || f[s] <= 0) continue;
        const g = { id: regs.length, x0: N, z0: N, x1: 0, z1: 0, n: 0, acc: 0, y0: 1e9, y1: -1e9, ys: 0, hist: new Map() };
        rl[s] = g.id; st.push(s);
        while (st.length) {
          const c = st.pop(), x = c % N, z = (c / N) | 0, y = W.th[c];
          g.n++; g.ys += y; g.y0 = Math.min(g.y0, y); g.y1 = Math.max(g.y1, y); if (dS[c] < 1.2) g.acc++;
          const hk = Math.round(y * 4); g.hist.set(hk, (g.hist.get(hk) || 0) + 1);
          if (x < g.x0) g.x0 = x; if (x > g.x1) g.x1 = x; if (z < g.z0) g.z0 = z; if (z > g.z1) g.z1 = z;
          for (const nb of [c - 1, c + 1, c - N, c + N]) if (rl[nb] < 0 && f[nb] > 0) { rl[nb] = g.id; st.push(nb); }
        }
        regs.push(g);
      }
    };
    label();
    // schräge Teile (Böschungen an den Rampen-Enden) abschneiden: nur ±0,5 m um die häufigste Höhe der Fläche
    const mode = regs.map((g) => { let b = 0, k = 0; for (const [hk, cnt] of g.hist) if (cnt > b) { b = cnt; k = hk; } return k / 4; });
    let cut = 0;
    for (let c = 0; c < NN; c++) if (rl[c] >= 0) { const d = (0.5 - Math.abs(W.th[c] - mode[rl[c]])) * 6; if (d < f[c]) { f[c] = d; if (d <= 0) cut++; } }
    if (cut) label();
    const ok = regs.filter((g) => g.n >= 250 && g.acc >= 4 && g.y1 - g.y0 <= 1.2 && !L.UFER_FREI.some((q) => g.x0 >= q.x0 && g.x1 < q.x1 && g.z0 >= q.z0 && g.z1 < q.z1));
    const use = new Uint8Array(regs.length); for (const g of ok) use[g.id] = 1;
    for (let c = 0; c < NN; c++) if (rl[c] >= 0 && use[rl[c]]) hwCell[c] = 1;   // Rand zum Gehweg befestigt statt Rasenstreifen (walk)
    const fs = (x, z) => {   // f bilinear, nur in genutzten Flächen
      const fx = x - 0.5, fz = z - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -1;
      const c = i + N * j, g = (k) => (rl[k] >= 0 && use[rl[k]] ? f[k] : Math.min(f[k], -0.01));
      return (g(c) * (1 - u) + g(c + 1) * u) * (1 - v) + (g(c + N) * (1 - u) + g(c + N + 1) * u) * v;
    };
    const regAt = (x, z) => { const c = W.c(x, z); return rl[c] >= 0 && use[rl[c]] ? rl[c] : -1; };
    // Rechteck im Rahmen (o, t, n): alle Prüfpunkte (Raster ≤ step m) erfüllen pred
    const rectAll = (o, t, n, u0, u1, v0, v1, step, pred) => {
      const nu = Math.max(1, Math.ceil((u1 - u0) / step)), nv = Math.max(1, Math.ceil((v1 - v0) / step));
      for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
        const u = u0 + (u1 - u0) * a / nu, v = v0 + (v1 - v0) * b / nv;
        if (!pred(o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v)) return false;
      }
      return true;
    };
    for (const g of ok) g.y = g.ys / g.n + 0.06;
    const yOf = (gid) => regs[gid].y;
    // 1) Asphalt: Umriss je Fläche (mit Löchern)
    for (const g of ok) {
      const ox = g.x0 - 2, oz = g.z0 - 2, w = g.x1 - g.x0 + 5, h = g.z1 - g.z0 + 5, fv = new Float32Array(w * h).fill(-1);
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const c = ox + i + N * (oz + j); fv[i + w * j] = rl[c] === g.id ? f[c] : Math.min(-0.01, f[c]); }
      const loops = march(fv, w, h, ox, oz).map((l) => simplify(l, 0.35)).filter((l) => l.length >= 3 && Math.abs(area(l)) > 4);
      if (!loops.length) continue;
      // eine Fläche aus allen Umrissen (gerade/ungerade = Löcher), Innenzellen direkt aus dem Raster, nur Randzellen mit Vieleck-Test
      const id = pv.polys.length; pv.polys.push({ q: loops[0], y: g.y, h: loops.slice(1) });
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
        const k = i + w * j, c = ox + i + N * (oz + j);
        let pos = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (fv[k + a + w * b] > 0) pos++;
        if (pos === 9 && fv[k] > 0.8) { pv.full[c] = g.y; mask[c] = 4; }
        else if (pos > 0) { let a = pv.part.get(c); if (!a) pv.part.set(c, (a = [])); a.push(id); if (fv[k] > 0) mask[c] = 4; }
      }
    }
    stats.hwFlaechen = ok.length;
    // 2) Gewerbe neben der Fahrbahn (nicht unter dem Deck, 3 m zum Deck-Rand): nur neu aussehende
    // Stahlhallen (lagerhalle.js: Trapezblech, Rolltore, Laderampe), keine alten Backstein-Fabriken (Julius, 2026-12-18)
    const infl = [];   // Gebäude + 7 m Fahrgasse rundum
    const noDeck = (x, z) => { const c = W.c(x, z); return W.dyLo[c] > 1e8 && W.dyLo[W.c(x + 3, z)] > 1e8 && W.dyLo[W.c(x - 3, z)] > 1e8 && W.dyLo[W.c(x, z + 3)] > 1e8 && W.dyLo[W.c(x, z - 3)] > 1e8; };
    for (const g of ok) for (let z = g.z0 + 6; z <= g.z1 - 6; z += 3) for (let x = g.x0 + 6; x <= g.x1 - 6; x += 3) {
      const c = x + N * z; if (rl[c] !== g.id || f[c] < 1.5 || W.dyLo[c] < 1e8) continue;
      let tx = hT[2 * c], tz = hT[2 * c + 1]; const l = Math.hypot(tx, tz); if (l < 0.5) continue; tx /= l; tz /= l;
      const t = [tx, tz], n = [-tz, tx], k = hsh(x, z, 71);
      for (const [len, dep] of k < 0.5 ? [[48, 23], [42, 20], [36, 20], [30, 20], [22, 16]] : [[36, 23], [42, 20], [30, 20], [24, 17], [22, 16]]) {
        const o = [x + 0.5 - t[0] * len / 2 - n[0] * dep / 2, z + 0.5 - t[1] * len / 2 - n[1] * dep / 2];
        const q = rect(o, t, n, 0, len, 0, dep);
        if (!free(infl, q) || !rectAll(o, t, n, -2, len + 2, -2, dep + 2, 2, (px, pz) => regAt(px, pz) === g.id && fs(px, pz) > 0.3 && noDeck(px, pz))) continue;
        // Front zur Fahrbahn (Parkplatz davor): Highway auf der Seite −n → ds 0, sonst 1
        const hx = o[0] + n[0] * dep / 2 + t[0] * len / 2, hz = o[1] + n[1] * dep / 2 + t[1] * len / 2;
        const ds = dH[W.c(hx - n[0] * 12, hz - n[1] * 12)] < dH[W.c(hx + n[0] * 12, hz + n[1] * 12)] ? 0 : 1;
        hall(q, o, t, n, len, dep, g.y, ds, infl);
        infl[infl.length - 1] = { q: rect(o, t, n, -7, len + 7, -7, dep + 7) }; infl[infl.length - 1].b = bbOf(infl[infl.length - 1].q);
        stats.hwGewerbe = (stats.hwGewerbe || 0) + 1;
        break;
      }
    }
    // 3) Parkreihen längs Highway und Rampen: Stellplätze 2,6 × 5 m, Fahrgasse 6,5 m; Module 0,5–5,5 | Gasse | 12–17 …
    const HS = 4, hash = new Map(), hkey = (x, z) => Math.floor(x / HS) + 4096 * Math.floor(z / HS);
    const near = (x, z, r, typ) => {
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = hash.get(hkey(x + i * HS, z + j * HS)); if (a) for (const p of a) if ((typ < 0 || p[2] === typ) && Math.hypot(p[0] - x, p[1] - z) < r) return true; }
      return false;
    };
    const put = (x, z, typ) => { const k = hkey(x, z); let a = hash.get(k); if (!a) hash.set(k, (a = [])); a.push([x, z, typ]); };
    const line = (q) => {
      const id = pv.lq ? pv.lq.length : (pv.lq = [], 0); pv.lq.push(q);
      const b = bbOf(q);
      for (let z = Math.floor(b[1]); z <= b[3]; z++) for (let x = Math.floor(b[0]); x <= b[2]; x++) { const c = x + N * z; let a = pv.ln.get(c); if (!a) pv.ln.set(c, (a = [])); a.push(id); }
    };
    const carT = new Map();
    const bands = []; for (let m = 0; m < 6; m++) { const b = 0.5 + 16.5 * m; bands.push([b, b + 5, 1], [b + 11.5, b + 16.5, -1]); }   // [v0, v1, Richtung zur Gasse]
    const roadsP = W.roads.filter((R) => R.spec.cls === 'highway' || R.spec.cls === 'ramp').sort((a, b) => (a.spec.cls === 'highway' ? 0 : 1) - (b.spec.cls === 'highway' ? 0 : 1));
    let nStall = 0, nCar = 0;
    const stl = [];   // belegte Stellplätze samt Gasse: keine Überschneidungen
    for (const R of roadsP) for (const sg of [1, -1]) for (const [b0, b1, fd] of bands) {
      if (b0 > R.half + 80) continue;
      const vc = (b0 + b1) / 2;
      let acc = 0, px = null, pz = null, prev = null, close = null;   // Linien: zwischen Nachbarn nur eine, am Reihenende schließen
      for (let i = 0; i < R.n; i++) {
        const nx = -R.tz[i] * sg, nz = R.tx[i] * sg, x = R.x[i] + nx * vc, z = R.z[i] + nz * vc;
        if (px !== null) acc += Math.hypot(x - px, z - pz);
        px = x; pz = z;
        if (acc < 2.6) continue;
        const t = [R.tx[i], R.tz[i]], n = [nx, nz], o = [R.x[i], R.z[i]];
        // enge Kurven (Rampen-Schleifen): Reihen weit außen fächern auf und kreuzen sich – dort keine Stellplätze
        const i0 = Math.max(0, i - 4), i1 = Math.min(R.n - 1, i + 4), ds = R.s[i1] - R.s[i0] || 1;
        const kap = Math.abs(Math.atan2(R.tx[i0] * R.tz[i1] - R.tz[i0] * R.tx[i1], R.tx[i0] * R.tx[i1] + R.tz[i0] * R.tz[i1])) / ds;
        if (kap * b1 > 0.12) continue;
        const gid = regAt(x, z); if (gid < 0) continue;
        const ins = (qx, qz) => regAt(qx, qz) === gid && fs(qx, qz) > 0.15 && !pier[W.c(qx, qz)];
        if (!rectAll(o, t, n, -1.3, 1.3, b0, b1, 1.3, ins)) continue;
        const av = fd > 0 ? b1 + 3.25 : b0 - 3.25, ax = o[0] + n[0] * av, az = o[1] + n[1] * av;   // Mitte der Fahrgasse davor
        if (!rectAll(o, t, n, -1.3, 1.3, Math.min(av, fd > 0 ? b1 : b0) - (fd > 0 ? 0 : 3.25), Math.max(av, fd > 0 ? b1 : b0) + (fd > 0 ? 3.25 : 0), 1.6, (qx, qz) => regAt(qx, qz) === gid && fs(qx, qz) > 0)) continue;
        if (near(x, z, 2.5, 0) || near(x, z, 4.6, 1) || near(ax, az, 4.2, 0)) continue;
        const sq = rect(o, t, n, -1.3, 1.3, Math.min(b0, av), Math.max(b1, av));
        if (!free(infl, sq) || !free(stl, rect(o, t, n, -1.2, 1.2, b0 + 0.1, b1 - 0.1))) continue;
        stl.push({ q: rect(o, t, n, -1.25, 1.25, b0, b1), b: bbOf(rect(o, t, n, -1.25, 1.25, b0, b1)) });
        put(x, z, 0); put(ax, az, 1); acc = 0; nStall++;
        // Linien (12 cm) zwischen den Stellplätzen, am Gassen-Ende offen
        if (close && Math.hypot(x - prev[0], z - prev[1]) > 3.3) line(close);
        line(rect(o, t, n, -1.36, -1.24, b0 + 0.2, b1 - 0.1));
        prev = [x, z]; close = rect(o, t, n, 1.24, 1.36, b0 + 0.2, b1 - 0.1);
        const k = hsh(Math.round(x * 2), Math.round(z * 2), 93);
        if (k < 0.38) {
          const dv = fd > 0 ? -1 : 1;   // vorwärts eingeparkt: Front zum Stellplatz-Ende
          const cp = [o[0] + n[0] * (vc + 0.1 * dv), o[1] + n[1] * (vc + 0.1 * dv)];
          const key = gid + ':' + Math.floor(cp[0] / 64) + ':' + Math.floor(cp[1] / 64);
          let T = carT.get(key); if (!T) carT.set(key, (T = { deko: 1, yb: yOf(gid), yg: yOf(gid) - 0.4, cars: [] }));
          T.cars.push(makeCar(cp[0], cp[1], n[0] * dv, n[1] * dv, 0, Math.round(x * 7 + z * 13), k < 0.05)); nCar++;
        }
      }
      if (close) line(close);
    }
    for (const T of carT.values()) towers.push(finishDeko(T));
    stats.hwStell = nStall; stats.hwAutos = nCar; stats.hwMs = Math.round(performance.now() - tP);
  };

  let bankLoops = null;
  const towers = [], pend = [], shopCand = [], kleinGar = [], yards = [], orte = [];
  // Kanten der Hochhäuser, an denen ein Nachbarhaus anliegt: keine Vorsprünge, Fenster erst über dem Nachbarn
  const planPend = (placed, pend, set) => {
    for (const p of pend) {
      const n = p.q.length;
      let cx = 0, cz = 0; for (const a of p.q) { cx += a[0] / n; cz += a[1] / n; }
      const info = p.q.map((a, i) => {
        const b = p.q[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        let nx = dz / l, nz = -dx / l; if ((cx - a[0]) * nx + (cz - a[1]) * nz > 0) { nx = -nx; nz = -nz; }
        let hits = 0, ct = -1e9;
        for (const f of [0.2, 0.5, 0.8]) {
          const x = a[0] + dx * f + nx * 0.9, z = a[1] + dz * f + nz * 0.9;
          const o = placed.find((o) => o.q !== p.q && o.top !== undefined && inside(o.q, x, z));
          if (o) { hits++; ct = Math.max(ct, o.top); }
        }
        const street = [0.25, 0.5, 0.75].filter((f) => dA[W.c(a[0] + dx * f + nx * 1.2, a[1] + dz * f + nz * 1.2)] < set + 1.2).length >= 2;
        let yard = NaN;   // Kante zum tieferen Hof: Fassade bis zum Hofboden (orte.js downOps)
        if (hits < 2 && !street) { const c = W.c(a[0] + dx * 0.5 + nx * 1.5, a[1] + dz * 0.5 + nz * 1.5); if (!isNaN(pv.yy[c]) && pv.yw[c] > 0.8) yard = pv.yy[c] + 0.12; }
        return hits >= 2 ? { open: false, ct } : { open: true, street, yard };
      });
      const T = p.ht >= 26 ? planTower(p.q, p.yb, p.yg, p.ht, p.id, info) : planMid(p.q, p.yb, p.yg, p.ht, p.id, info);
      towers.push(T);
      downFacade(T, p, info);
      if (T.mid) T.E.forEach((e, i) => {   // Straßenkanten der Mittelhäuser: mögliche Läden im Erdgeschoss (orte.js)
        if (!e.street || !e.open || e.L < 8.5) return;
        let dep = 0; for (const f of T.E) dep = Math.max(dep, (f.px - e.px) * e.nx + (f.pz - e.pz) * e.nz);
        shopCand.push({ T, ei: i, neu: curBl >= NEU_ID, L: e.L, dep, x: e.px + e.tx * e.L / 2, z: e.pz + e.tz * e.L / 2, style: T.style });
      });
    }
  };
  const rows = [];   // Häuserzeilen je Block {bl, Z, placed, pend, Y}; geplant wird erst, wenn die Hofeinfahrten feststehen
  let hNeu = NEU_HAUS;
  for (const bl of blocks) {
    curBl = -1; hNeu = Math.max(hNeu, hno); hno = bl.h0 ?? hNeu;
    if (bl.n < 80 || bl.farm > bl.n * 0.5) {
      if (bl.n >= 80) {
        const { ox, oz, w, h } = win(bl), fv = winField(bl, ox, oz, w, h, 0);
        farm(bl, march(fv, w, h, ox, oz).filter((l) => Math.abs(area(l)) > 20));
      }
      continue;
    }
    if (labAt(L.BANKHAUS.at[0], L.BANKHAUS.at[1]) === bl.id) {   // ganzer Block = Bankhaus (Voxel, welt.js)
      const { ox, oz, w, h } = win(bl);
      bankLoops = march(winField(bl, ox, oz, w, h, 0), w, h, ox, oz).map((l) => simplify(l, 0.35));
      for (let z = bl.z0; z <= bl.z1; z++) for (let x = bl.x0; x <= bl.x1; x++) if (lab[x + N * z] === bl.id) mask[x + N * z] = 3;
      continue;
    }
    if (bl.strand) {   // Küstenstreifen zwischen Strand und Küstenstraße: keine Häuser, Palmen (Julius, 2026-12-17)
      for (let gz = bl.z0 + 4; gz <= bl.z1; gz += 10) for (let gx = bl.x0 + 4; gx <= bl.x1; gx += 10) {
        const x = gx + (hsh(gx, gz, 21) - 0.5) * 5, z = gz + (hsh(gx, gz, 22) - 0.5) * 5, c = W.c(x, z);
        if (lab[c] !== bl.id || F[c] < 3) continue;
        W.lamps.push({ x, z, y: thAt(x, z), rot: hsh(gx, gz, 23) * 6.283, k: hsh(gx, gz, 24) < 0.5 ? 1 : 2 });
        stats.palmen = (stats.palmen || 0) + 1;
      }
      continue;
    }
    if (L.inFuzo(bl.sx / bl.n, bl.sz / bl.n)) { hb.add(bl.id); continue; }   // Fußgängerzone (fussgaengerzone.js): nur befestigter Boden
    stats.blocks++; curBl = bl.id;
    const cx = bl.sx / bl.n, cz = bl.sz / bl.n;
    const r = Math.hypot(cx - CENTER[0], cz - CENTER[1]) + (hsh(bl.id, 3) - 0.5) * 90;
    let zone = r < 210 ? 'high' : r < 430 ? 'mid' : 'low';
    if (bl.hw < 70) zone = 'low';
    else if (bl.hw < 140 && zone === 'high') zone = 'mid';
    if (L.inMidZone(cx, cz)) zone = 'mid';   // Wohnviertel mit mittelgroßen Häusern statt Gewerbe (Julius, 2026-12-17)
    // Julius, 2026-12-25: alle Gebiete mit kleinen Häusern werden Mittelhaus-Zeilen; Gewerbehöfe und Wohngassen im Inneren bleiben
    const warLow = zone === 'low' && !bl.prom;
    if (zone === 'low') zone = 'mid';
    const fz = bl.zv >= 0 ? L.ZONEN[bl.zv].zone : null, gStr = fz === 'gewStr';   // feste Zone (layout.js ZONEN)
    if (fz) zone = gStr ? 'low' : fz;
    if (gStr) hb.add(bl.id);   // Rand zwischen Zaun und Gehweg befestigt statt Gras
    const hwNear = bl.hw < 70;
    // Strandpromenade hat schon 8 m Gehweg, lockere Zeilen haben Vorgärten: dort nicht einrücken
    let ins = zone === 'low' || bl.prom ? 0 : Math.min(INSET, bl.maxF - ZONE[zone].D - ZONE[zone].set - HOF_MIN);
    if (ins < 0.75) ins = 0;
    const Z = ZONE[zone];
    bl.zone = zone; bl.ins = ins;
    // nur zur Straße hin einrücken (nicht an Böschungen, Tunneln oder Zonengrenzen, sonst beult die Häuserlinie aus)
    if (ins) for (let z = bl.z0; z <= bl.z1; z++) for (let x = bl.x0; x <= bl.x1; x++) {
      const c = x + N * z; if (lab[c] !== bl.id) continue;
      if (F0[c] <= ins + 0.6 && dA[c] <= ins + 2) pv.wide[c] = 1;   // Streifen vor den Häusern: glatter Gehweg (welt.js strip)
      F[c] = Math.min(ru(dA[c], dB[c], 4) - ins, bad[c] - 0.7, dH[c] < 30 ? dH[c] - 30 : 99);
    }
    // an der Küste kein Gewerbe (Julius, 2026-12-17)
    const kueste = warLow && cx - L.coastX(cz) < 150, hz = zone;
    const { ox, oz, w, h } = win(bl);
    const placed = [], later = [];
    // an der Grenze einer festen Zone (layout.js ZONEN) zählt die Blockkante wie eine Straße: Häuserzeile schließt den Block
    const zEdge = (x, z) => bl.zv >= 0 && [[3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]].some(([dx, dz]) => L.zoneAt(x + dx, z + dz) !== bl.zv && F0[W.c(x + dx, z + dz)] > 0);
    const atRoad = (x, z) => dA[W.c(x, z)] <= Z.set + ins + 3.5 || zEdge(x, z);   // +3,5 statt +2: dA ist je 1 m-Zelle gerundet, die geglättete Kante liegt bis 1 m daneben (vorher fielen Fronten direkt an der Straße weg)
    // Eckhaus: Fronten entlang beider Straßen (Länge pa / pb), Seitenwände rechtwinklig zur jeweiligen Straße,
    // hinten treffen sie sich – bei 90° ein Rechteck, an schrägen Ecken ein Viereck, das beiden Straßen folgt (keine Raute)
    const cornerQ = (k, push) => {
      const c = [k.C[0] + k.bis[0] * push, k.C[1] + k.bis[1] * push], { a, b, pa, pb, na, nb } = k;
      const B1 = [c[0] + b[0] * pb, c[1] + b[1] * pb], A1 = [c[0] - a[0] * pa, c[1] - a[1] * pa];
      // B1 + nb·s = A1 + na·r
      const den = nb[0] * -na[1] - nb[1] * -na[0], dx = A1[0] - B1[0], dz = A1[1] - B1[1];
      const sP = Math.abs(den) < 1e-3 ? Z.D : (dx * -na[1] - dz * -na[0]) / den;
      if (k.trap) {
        // spitze Ecke: Keil-Haus – Front an Straße b, Rückwand parallel dazu (Tiefe D), Seite an Straße a
        const sa = k.dep / Math.sin(k.alpha);
        return [c, B1, [B1[0] + nb[0] * k.dep, B1[1] + nb[1] * k.dep], [c[0] - a[0] * sa, c[1] - a[1] * sa]];
      }
      return [c, B1, [B1[0] + nb[0] * sP, B1[1] + nb[1] * sP], A1];
    };
    const slim = (k, q) => { const f = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]), g = Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]); return !k.trap && (Math.max(f, g) > Z.D * 1.95 || (k.alpha > 1.95 && Math.min(f, g) < 0.6 * Math.max(f, g))); };   // ungleich lange Fronten an stumpfen Ecken: hinten kein langer Keil
    const cornerOk = (k, push) => !slim(k, cornerQ(k, push)) && noPortal(cornerQ(k, push)) && samples(cornerQ(k, push)).every((s) => Fs(s[0], s[1]) >= Z.set - 0.15 && labAt(s[0], s[1]) === bl.id);

    // ---- Innenflächen locker bebauter Blöcke: stadtnah Wohngassen mit kleinen Häusern, außen/an der Autobahn Gewerbe ----
    const fv = winField(bl, ox, oz, w, h, Z.set);
    const loops = march(fv, w, h, ox, oz).map((l) => simplify(l, 0.35)).filter((l) => l.length >= 3 && Math.abs(area(l)) > 30);
    // Hauptrichtung des Blocks = längste Kante an einer Straße (Gassen und Hallen parallel zur Straße)
    let tDom = [1, 0], lDom = 0;
    for (const lp of loops) for (let i = 0; i < lp.length; i++) { const p0 = lp[i], p1 = lp[(i + 1) % lp.length], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (l > lDom && atRoad((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)) { lDom = l; tDom = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]; } }
    curT = tDom;
    const gassen = zone === 'mid' && (L.inGassenZone(cx, cz) || (warLow && !fz && bl.maxF >= 30));   // große Blöcke: Wohngassen bzw. Gewerbehof statt leerem Hof
    if (zone === 'low' || gassen) {
      const yardT = gStr ? 0.3 : Z.D + Z.set;   // Gewerbe bis an die Straße: Hof reicht bis an den Gehweg
      const yv = winField(bl, ox, oz, w, h, yardT);
      const yl = march(yv, w, h, ox, oz).map((l) => simplify(l, gStr ? 1.2 : 0.4)).filter((l) => l.length >= 3);   // gerade Kanten statt Treppen

      for (const Y of yl) {
        const A = area(Y); if (Math.abs(A) < (gStr ? 150 : 500)) continue;
        // große Innenflächen außen / an der Autobahn: Gewerbe; sonst (stadtnah, kleinere Flächen) Wohngassen
        const kind = gStr || (warLow && !L.inGassenZone(cx, cz) && Math.abs(A) >= 2300 && (hwNear || r > 560) && !kueste) ? 'gew' : 'wohn';
        if (yl.some((o) => o !== Y && inside(o, Y[0][0], Y[0][1]))) continue;   // Loch, kein Hof
        const a = Y[0], t = tDom, n = [-t[1], t[0]];
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (const p of Y) { const u = (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1], v = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        const P = (u, v) => [a[0] + t[0] * u + n[0] * v, a[1] + t[1] * u + n[1] * v];
        let ymean = 0, ymin = 1e9, ymax = -1e9, cnt = 0;
        for (let u = u0; u <= u1; u += 4) for (let v = v0; v <= v1; v += 4) { const p = P(u, v); if (inside(Y, p[0], p[1])) { const y = thAt(p[0], p[1]); ymean += y; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); cnt++; } }
        if (!cnt || ymax - ymin > 0.8) continue;
        ymean /= cnt;
        const gew = kind === 'gew', laneW = gew ? 10 : 7;
        const yP = ymean + 0.06;
        const ext = (u, v, dir) => {       // Zufahrt bis zur Straße (höchstens 45 m)
          for (let d = 0; d < 45; d += 0.5) {
            const p = P(u + dir * d, v), c = W.c(p[0], p[1]);
            if (F0[c] <= 0.3) return dA[c] < 2 ? d + 1 : -1;
          }
          return -1;
        };
        const inY = (u, v, m) => { const p = P(u, v); return labAt(p[0], p[1]) === bl.id && Fs(p[0], p[1]) > yardT + m; };
        let s = 0;
        if (gew) {
          // Gewerbehof: ganz asphaltiert, Hallen im Raster mit 12 m Gassen (rundum befahrbar), Zufahrten zur Straße
          pave(Y.slice(), yP); stats.gew++;
          const lanes = [];
          // Dichter bebaut (Julius, 2026-12-16): 4 m Abstand zum Hofrand, 10 m Gassen; Zufahrten zuerst freihalten
          const M = gStr ? 2 : 4;   // Hof bis an die Straße: Bauten bis 2 m an den Zaun (Platz nutzen)
          const uc = (u0 + u1) / 2, acc = [];
          const vc = [];
          for (let v = v0 + 4; v <= v1 - 4; v += 2) vc.push(v);
          vc.sort((x, y) => Math.abs(x - (v0 + v1) / 2) - Math.abs(y - (v0 + v1) / 2));
          for (const va of vc) {
            if (acc.length >= 2 || acc.some((w) => Math.abs(w - va) < 24)) continue;
            for (const dir of [-1, 1]) {
              let ue = null;
              for (let u = u0; u <= u1; u += 1) if (inY(u, va, 0) && (ue == null || (dir > 0 ? u > ue : u < ue))) ue = u;
              if (ue == null) continue;
              const e = ext(ue, va, dir);
              if (e < 0 || !offRamp(outQ(a, t, n, ue + dir * e, dir, va - laneW / 2, va + laneW / 2))) continue;
              const q = rect(a, t, n, Math.min(ue - dir * 3, ue + dir * e), Math.max(ue - dir * 3, ue + dir * e), va - laneW / 2, va + laneW / 2);
              pave(q, yP); placed.push({ q, b: bbOf(q) }); acc.push(va); lanes.push(q); laneOut(a, t, n, ue + dir * e, dir, va - laneW / 2, va + laneW / 2); break;
            }
          }
          // Gebäude gierig im Raster: je Gebäude rundum laneW/2 frei (aufgeblähtes Rechteck); Zufahrten (Mitte ±1,5 m) bleiben frei
          const infl = acc.map((va) => { const q = rect(a, t, n, u0 - 50, u1 + 50, va - 1.5, va + 1.5); return { q, b: bbOf(q) }; });
          const bq = [];                     // Gebäude dieses Hofs
          // Vorplatz vor einem Giebeltor der Werkhalle (Julius, 2026-12-16): 12 m breit bis zur Straße, ohne Häuser und Zaun
          const court = (u, len, vc) => {
            for (const dir of [-1, 1]) {
              const ub = dir < 0 ? u : u + len;
              let ue = ub; while (inY(ue + dir, vc, 0) && Math.abs(ue - ub) < 80) ue += dir;
              const e = ext(ue, vc, dir); if (e < 0) continue;
              const uf = ue + dir * e, cq = rect(a, t, n, Math.min(ub, uf), Math.max(ub, uf), vc - 6, vc + 6);
              if (free(bq, cq)) { cq.out = [uf, dir, vc]; return cq; }
            }
            return null;
          };
          for (let v = v0 + M; v < v1 - M - 12; v += 2) for (let u = u0 + M; u < u1 - M - 12; u += 2) {
            const k = hsh(bl.id, Math.round(u / 8), Math.round(v / 8)), pick = hsh(bl.id, Math.round(u / 8) + 71, Math.round(v / 8) + 5);
            // überwiegend die neuen Backstein-Bauten (fabrik.js): Werkhallen, Fabriken mit Schornstein/Tanks, dazu Lagerhallen
            const HAL = [['halle', 48 + Math.round(k * 3) * 6, 22 + Math.round(k * 2) * 2], ['halle', 42, 20], ['halle', 36, 18]];
            const WRK = [['werk', 35 + Math.round(k * 2) * 5, 16 + Math.round(k * 2) * 2], ['werk', 33, 15]];
            const LAG = [['lager', 30 + Math.round(k * 4) * 6, 20 + Math.round(k * 3) * 3], ['lager', 30, 20]];
            // mehr neue statt alter Bauten (Julius, 2026-12-18): Lagerhallen nur selten zuerst, als Lückenfüller erst nach den Werken
            const opts = [...(pick < 0.5 ? [...HAL, ...WRK] : pick < 0.92 ? [...WRK, ...HAL] : [...LAG, ...WRK]), ['werk', 27, 13], ['lager', 22, 16]];
            for (const [kd, len, dep] of opts) {
              const q = rect(a, t, n, u, u + len, v, v + dep), qi = rect(a, t, n, u - laneW / 2, u + len + laneW / 2, v - laneW / 2, v + dep + laneW / 2);
              if (free(infl, qi) && free(placed, q) && okIn(q, bl.id, yardT + M - 1)) {
                let cq = null;
                if (kd === 'halle' && !(cq = court(u, len, v + dep / 2))) continue;   // Werkhalle nur mit Vorplatz zur Straße
                if ((kd === 'lager' || kd === 'werk') && hwNear && bigGar.length < 2 && bigGar.every((g) => Math.hypot(g.x - P(u, v)[0], g.z - P(u, v)[1]) > 350)) bigGarage(q, P(u, v), t, n, len, dep, yP, placed);
                else if (kd === 'lager') { hall(q, P(u, v), t, n, len, dep, yP, k < 0.5 ? 0 : 1, placed); stats.hallen++; }
                else { const gd = kd === 'halle' && cq && !lagerGar ? cq.out[1] : 0; if (gd) lagerGar = 1; fab(q, P(u, v), t, n, len, dep, yP, kd, k < 0.5 ? 0 : 1, placed, gd); stats[kd === 'werk' ? 'werke' : 'werkhallen']++; }
                infl.push({ q: qi, b: bbOf(qi) }); bq.push({ q, b: bbOf(q) });
                if (cq) { laneOut(a, t, n, cq.out[0], cq.out[1], cq.out[2] - 6, cq.out[2] + 6); pave(cq, yP); placed.push({ q: cq, b: bbOf(cq) }); infl.push({ q: cq, b: bbOf(cq) }); lanes.push(cq); stats.vorplatz = (stats.vorplatz || 0) + 1; }
                break;
              }
            }
          }
          // zweiter Durchgang: Lücken mit kleineren Bauten füllen (8 m Gassen untereinander, 9 m zu den großen)
          for (let v = v0 + M; v < v1 - M - 10; v += 1.5) for (let u = u0 + M; u < u1 - M - 10; u += 1.5) {
            const k = hsh(bl.id, Math.round(u / 6) + 13, Math.round(v / 6) + 29);
            for (const [kd, len, dep] of k < 0.88 ? [['werk', 24, 13], ['werk', 21, 12], ['werk', 18, 11], ['lager', 16, 12]] : [['lager', 18, 14], ['werk', 21, 12], ['lager', 16, 12]]) {
              const q = rect(a, t, n, u, u + len, v, v + dep), qi = rect(a, t, n, u - 4, u + len + 4, v - 4, v + dep + 4);
              if (free(infl, qi) && free(placed, q) && okIn(q, bl.id, yardT + M - 1)) {
                if (kd === 'lager') { hall(q, P(u, v), t, n, len, dep, yP, k < 0.3 ? 0 : 1, placed); stats.hallen++; }
                else { fab(q, P(u, v), t, n, len, dep, yP, kd, k < 0.3 ? 0 : 1, placed); stats.werke++; }
                infl.push({ q: qi, b: bbOf(qi) }); bq.push({ q, b: bbOf(q) }); break;
              }
            }
          }
          // Hof bis an die Straße (Julius, 2026-12-17: möglichst viel Platz nutzen): Reste mit kleinen Bauten füllen, 6 m Gassen
          if (gStr) for (let v = v0 + M; v < v1 - M - 8; v += 1) for (let u = u0 + M; u < u1 - M - 8; u += 1) {
            const k = hsh(bl.id, Math.round(u / 5) + 37, Math.round(v / 5) + 41);
            for (const [kd, len, dep] of k < 0.2 ? [['lager', 18, 12], ['werk', 15, 10], ['lager', 12, 9]] : [['werk', 18, 11], ['werk', 15, 10], ['lager', 14, 10], ['lager', 12, 9]]) {
              const q = rect(a, t, n, u, u + len, v, v + dep), qi = rect(a, t, n, u - 3, u + len + 3, v - 3, v + dep + 3);
              if (free(infl, qi) && free(placed, q) && okIn(q, bl.id, yardT + M - 1)) {
                if (kd === 'lager') { hall(q, P(u, v), t, n, len, dep, yP, k < 0.25 ? 0 : 1, placed); stats.hallen++; }
                else { fab(q, P(u, v), t, n, len, dep, yP, kd, k < 0.75 ? 0 : 1, placed); stats.werke++; }
                infl.push({ q: qi, b: bbOf(qi) }); bq.push({ q, b: bbOf(q) }); break;
              }
            }
          }
          // Zaun um einen Teil der Höfe (Julius, 2026-12-11), offen an den Zufahrten zur Straße
          if (gStr || hsh(bl.id, 51) < 0.7) {
            const nearQ = (q, x, z) => { for (let i = 0; i < 4; i++) { const p0 = q[i], p1 = q[(i + 1) % 4], dx = p1[0] - p0[0], dz = p1[1] - p0[1], f = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - p0[0] - dx * f, z - p0[1] - dz * f) < 0.6) return true; } return false; };
            const gap = (x, z) => labAt(x, z) !== bl.id || lanes.some((q) => inside(q, x, z) || nearQ(q, x, z));
            for (const f of planFence(Y, yP, 0.6, (x, z) => inside(Y, x, z), gap)) towers.push(f);
            stats.zaun++;
          }
        } else {
          // Wohngassen (8 m) mit kleinen Häusern beidseitig, Gassen bis zur Straße verlängert
          stats.wohn++;
          const pitch = laneW + 2 * (2.5 + 9);
          const K = Math.max(1, Math.floor((v1 - v0 + 6) / pitch)), vStart = (v0 + v1) / 2 - (K - 1) * pitch / 2;
          for (let kk = 0; kk < K; kk++) {
            const v = vStart + kk * pitch;
            let ls = null, le = null;
            for (let u = u0 - 2; u <= u1 + 2; u += 1) if (inY(u, v, -1)) { if (ls == null) ls = u; le = u; }
            if (ls == null || le - ls < 18) continue;
            const e0 = ext(ls, v, -1), e1 = ext(le, v, 1);
            if (e0 < 0 && e1 < 0) continue;
            const q = rect(a, t, n, e0 >= 0 ? ls - e0 : ls, e1 >= 0 ? le + e1 : le, v - laneW / 2, v + laneW / 2);
            pave(q, yP); placed.push({ q, b: bbOf(q) });
            if (e0 >= 0) laneOut(a, t, n, ls - e0, -1, v - laneW / 2, v + laneW / 2);
            if (e1 >= 0) laneOut(a, t, n, le + e1, 1, v - laneW / 2, v + laneW / 2);
            later.push(() => { for (const side of [-1, 1]) {
              let u = ls + 3;
              while (u < le - 6) {
                const k = hsh(bl.id, Math.round(u), Math.round(v * side)), len = 9 + Math.round(k * 3), dep = 8 + Math.round(k * 2);
                const vA = v + side * (laneW / 2 + 2.5), vB = v + side * (laneW / 2 + 2.5 + dep);
                const q2 = rect(a, t, n, u, u + len, Math.min(vA, vB), Math.max(vA, vB));
                if (okIn(q2, bl.id, Z.set + 1) && free(placed, q2)) { house(q2, heightOf('gasse', bl.id, s++, q2[0], false), placed, side > 0 ? 0 : 2); u += len + 2; }   // 2 m statt 4 m Abstand (dichter)
                else u += 2;
              }
            } });
          }
        }
      }
    }

    if (gStr) continue;   // Gewerbehof bis an die Straße: kein Häuserstreifen

    // ---- Geschlossene Zeile (nur mittelhohe Häuser, nicht Hochhäuser, Julius 2026-12-23): Nachbarn teilen sich immer dieselbe Seitenwand.
    // Rechtwinklige Ecken bekommen ein Eckhaus; an Kurven, Kreiseln, stumpfen, spitzen und einspringenden Ecken steht die
    // gemeinsame Wand auf der Winkelhalbierenden, die Häuser werden Trapeze und füllen den Streifen ohne Lücke.
    const segsAll = [];
    const denseLoop = (lp, E, m, corners, nrm) => {
      for (const k of corners) {
        k.ok = k.convex && !k.rund && k.alpha < 1.85 && k.alpha > 1.3; k.p0 = Math.max(Z.D * 0.6, Math.min(Z.D * 1.6, Z.D / Math.tan(k.alpha / 2)));
        const bis = [k.b[0] - k.a[0], k.b[1] - k.a[1]], l = Math.hypot(...bis) || 1; k.bis = [bis[0] / l, bis[1] / l]; k.push = -1; k.pa = k.pb = k.p0;
        if (k.ok && (!atRoad(k.C[0] - k.a[0] * 4, k.C[1] - k.a[1] * 4) || !atRoad(k.C[0] + k.b[0] * 4, k.C[1] + k.b[1] * 4))) k.ok = false;
        if (k.ok) { for (let push = 0; push <= 4; push += 0.25) if (cornerOk(k, push)) { k.push = push; break; } if (k.push < 0) k.ok = false; }
      }
      // Eckpunkte der Kante: Knick-Gruppen als ein Punkt (Schnittpunkt der langen Nachbarkanten)
      const inG = new Int16Array(m).fill(-1);
      corners.forEach((k, c) => { for (let i = k.i; ; i = (i + 1) % m) { inG[i] = c; if (i === k.j) break; } });
      const V = [];
      for (let i = 0; i < m; i++) { if (inG[i] < 0 || corners[inG[i]].rund) V.push({ p: lp[i] }); else if (corners[inG[i]].i === i) V.push({ p: corners[inG[i]].C, k: corners[inG[i]] }); }
      const ext = (k, side) => (side === 'b' ? k.pb + k.push * (k.bis[0] * k.b[0] + k.bis[1] * k.b[1]) : k.pa - k.push * (k.bis[0] * k.a[0] + k.bis[1] * k.a[1])) + 0.02;
      let runs;
      for (let pass = 0; pass < 6; pass++) {
        for (const k of corners) k.pa = k.pb = k.p0;
        runs = [];
        const ci = V.map((v, i) => (v.k && v.k.ok ? i : -1)).filter((i) => i >= 0);
        if (!ci.length) runs.push({ v: V, A: null, B: null });
        else ci.forEach((a, q) => { const b = ci[(q + 1) % ci.length], v = [V[a]]; for (let i = (a + 1) % V.length; ; i = (i + 1) % V.length) { v.push(V[i]); if (i === b) break; } runs.push({ v, A: V[a].k, B: V[b].k }); });
        for (const R of runs) {
          if (!R.A) continue;
          let Lr = 0; for (let i = 1; i < R.v.length; i++) Lr += dist2(R.v[i].p, R.v[i - 1].p);
          const rest = Lr - ext(R.A, 'b') - ext(R.B, 'a');
          if (rest < 0) {
            const cA = Math.max(0, R.A.pb - Z.D * 0.45), cB = Math.max(0, R.B.pa - Z.D * 0.45), need = -rest;
            if (cA + cB >= need) { R.A.pb -= need * cA / (cA + cB); R.B.pa -= need * cB / (cA + cB); }
          } else if (rest < Z.W * 0.55 && R.v.length === 2) { R.A.pb += rest / 2; R.B.pa += rest / 2; }
        }
        let bad = false;
        for (const k of corners) if (k.ok) {
          k.q = cornerQ(k, k.push);
          if (!cornerOk(k, k.push) || !free(placed, k.q) || corners.some((o) => o !== k && o.ok && o.q && !bad && corners.indexOf(o) < corners.indexOf(k) && !sepAxis(o.q, k.q))) { k.ok = false; bad = true; break; }
        }
        if (!bad) break;
      }
      for (const k of corners) if (k.ok) house(k.q, heightOf(hz, bl.id, sId++, k.q[0], hwNear), placed);
      const front = [];
      for (const R of runs) {
        const closed = !R.A; let P = R.v.map((v) => v.p);
        if (!closed) {   // Anfang und Ende hinter die Eckhäuser
          const trim = (Q, d) => { while (Q.length > 1) { const l = dist2(Q[0], Q[1]); if (l > d + 0.01) { const f = d / l; Q[0] = [Q[0][0] + (Q[1][0] - Q[0][0]) * f, Q[0][1] + (Q[1][1] - Q[0][1]) * f]; return true; } d -= l; Q.shift(); } return false; };
          if (!trim(P, ext(R.A, 'b'))) continue;
          P.reverse(); if (!trim(P, ext(R.B, 'a'))) continue; P.reverse();
        }
        // kurze Stücke (< 7 m) auflösen: Nachbarkanten bis zum Schnittpunkt verlängern
        const fest = new Set();
        for (let g = 0; g < 160; g++) {
          const ns = closed ? P.length : P.length - 1; if (ns <= (closed ? 3 : 1)) break;
          let bi = -1, bl2 = 7; for (let i = 0; i < ns; i++) { const l = dist2(P[i], P[(i + 1) % P.length]); if (l < bl2 && !fest.has(P[i])) { bl2 = l; bi = i; } }
          if (bi < 0) break;
          const n = P.length, i1 = (bi + 1) % n;
          if (!closed && (bi === 0 || i1 === n - 1)) { if (bl2 < 3) P.splice(bi === 0 ? 1 : bi, 1); else fest.add(P[bi]); continue; }
          const a0 = P[(bi - 1 + n) % n], a = P[bi], b = P[i1], b1 = P[(i1 + 1) % n], ux = a[0] - a0[0], uz = a[1] - a0[1], wx = b[0] - b1[0], wz = b[1] - b1[1], den = ux * wz - uz * wx;
          const la = Math.hypot(ux, uz), lb = Math.hypot(wx, wz);   // neben einer langen Kante bleibt deren Ende stehen (Mittelpunkt würde die ganze Front schief ziehen)
          let X = bl2 < 3 ? (Math.max(la, lb) > 20 ? (la > lb ? a : b).slice() : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) : null;
          if (Math.abs(den) > 0.12 * Math.hypot(ux, uz) * Math.hypot(wx, wz)) { const f = ((b[0] - a[0]) * wz - (b[1] - a[1]) * wx) / den, Y = [a[0] + ux * f, a[1] + uz * f]; if (f > 0 && dist2(Y, a) < 6 && dist2(Y, b) < 6) X = Y; }
          if (!X) { fest.add(a); continue; }   // kurze Kante bleibt (schmales Haus) statt die Fronten schief zu ziehen
          P[bi] = X; P.splice(i1, 1);
        }
        const n = P.length, ns = closed ? n : n - 1, S = [];
        for (let i = 0; i < ns; i++) {
          const a = P[i], b = P[(i + 1) % n], l = dist2(a, b); if (l < 0.5) continue;
          const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nn = nrm(t);
          // Front nicht in den Gehweg (Kreisel wölben sich in den Block): Kante nach innen schieben; an der Zonengrenze 0,7 m
          const fv = [], e0 = Math.min(3, l * 0.3); for (let f = e0; f <= l - e0; f += 1) fv.push(Fs(a[0] + t[0] * f, a[1] + t[1] * f));
          // lange Kante: eine Engstelle an einem Ende (Tunnelportal, Rampe) rückt nicht die ganze Front ein, dort wird nur das einzelne Haus zugeschnitten
          fv.sort((p, q) => p - q); const mn = fv.length ? (l > 30 && fv[0] < Z.set - 1 ? fv[Math.floor(fv.length * 0.2)] : fv[0]) : 1e9;
          const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
          const sh = Math.min(4, Math.max(0, Z.set - mn + 0.05)) + (labAt(mx + nn[0] * 0.05, mz + nn[1] * 0.05) !== bl.id ? 0.7 : 0);
          S.push({ a: [a[0] + nn[0] * sh, a[1] + nn[1] * sh], b: [b[0] + nn[0] * sh, b[1] + nn[1] * sh], t, n: nn, l, road: atRoad(mx, mz) });
        }
        for (const g of S) { g.wa = g.n; g.wb = g.n; }
        // Stöße: Schnittpunkt der (verschobenen) Fronten, gemeinsame Wand auf der Winkelhalbierenden (w · n = 1)
        for (let i = 0; i < S.length - (closed ? 0 : 1); i++) {
          const g = S[i], h2 = S[(i + 1) % S.length]; if (g === h2) continue;
          const den = g.t[0] * h2.t[1] - g.t[1] * h2.t[0], dt = g.n[0] * h2.n[0] + g.n[1] * h2.n[1];
          let X = [(g.b[0] + h2.a[0]) / 2, (g.b[1] + h2.a[1]) / 2];
          if (Math.abs(den) > 0.1) { const f = ((h2.a[0] - g.a[0]) * h2.t[1] - (h2.a[1] - g.a[1]) * h2.t[0]) / den, Y = [g.a[0] + g.t[0] * f, g.a[1] + g.t[1] * f]; if (dist2(Y, X) < 8) X = Y; }
          g.b = X; h2.a = X;
          if (g.road && h2.road && dt > -0.8) g.wb = h2.wa = [(g.n[0] + h2.n[0]) / (1 + dt), (g.n[1] + h2.n[1]) / (1 + dt)];
        }
        for (const g of S) {
          const l = dist2(g.a, g.b); if (l < 1.5) continue;
          const t = [(g.b[0] - g.a[0]) / l, (g.b[1] - g.a[1]) / l], nn = nrm(t), wT = Z.W * (0.85 + hsh(bl.id, front.length, 5) * 0.35), k = Math.max(1, Math.round(l / wT));
          for (let i = 0; i < k; i++) {
            const at = (f) => [g.a[0] + (g.b[0] - g.a[0]) * f, g.a[1] + (g.b[1] - g.a[1]) * f];
            front.push({ p0: at(i / k), p1: at((i + 1) / k), w0: i ? nn : g.wa, w1: i < k - 1 ? nn : g.wb, t, n: nn, l: l / k });
          }
        }
      }
      let H = [];
      if (W.hausTest) (W.hausFront ||= []).push(...front.map((h) => [h.p0, h.p1, [h.p0[0] + h.w0[0] * 5, h.p0[1] + h.w0[1] * 5]]));

      for (let pass = 0; pass < 4; pass++) {
        for (const h of front) h.ok = denseHouse(h, H, 24);
        // fehlt am Knick das Nachbarhaus (Hang, Tunnelrampe), steht die Seitenwand gerade statt schräg ins Leere
        let neu = false;
        for (const a of front) for (const b of front) if (a.w1 === b.w0 && a !== b && a.w1 !== a.n && a.ok !== b.ok) { a.w1 = a.n; b.w0 = b.n; neu = true; }
        if (!neu || pass === 3) break;
        for (const h of H) placed.splice(placed.indexOf(h.o), 1);
        H = [];
      }
      // Reststücke der Front füllen: was zwischen den Häusern frei blieb, wird ein eigenes (Keil-)Haus oder Teil des Nachbarn
      for (let it = 0; it < 2; it++) for (const h of front) {
        const ns = Math.max(2, Math.ceil(h.l / 0.5)), at = (s) => [h.p0[0] + h.t[0] * s, h.p0[1] + h.t[1] * s];
        let s0 = -1;
        for (let i = 0; i <= ns; i++) {
          const s = (i + 0.5) / ns * h.l, a = at(s), x = a[0] + h.n[0] * 0.8, z = a[1] + h.n[1] * 0.8, fr = i < ns && !placed.some((o) => x >= o.b[0] && x <= o.b[2] && z >= o.b[1] && z <= o.b[3] && inside(o.q, x, z));
          if (fr) { if (s0 < 0) s0 = s; continue; }
          if (s0 >= 0) { const s1 = (i - 0.5) / ns * h.l; denseHouse({ p0: at(s0 - 3), p1: at(s1 + 3), mid: at((s0 + s1) / 2), w0: h.n, w1: h.n, t: h.t, n: h.n, l: s1 - s0 + 6 }, H, 3); }
          s0 = -1;
        }
      }
      // kleine Stücke (< 60 m² oder Front < 5 m) an das Nachbarhaus anschließen, wenn die gemeinsame Form konvex bleibt
      for (const h of H.slice().sort((a, b) => Math.abs(area(a.q)) - Math.abs(area(b.q)))) {
        const A = Math.abs(area(h.q)); if (A >= 60 && dist2(h.q[0], h.q[1]) >= 5) continue;
        let best = null, bv = 0.12;
        for (const o of H) {
          if (o === h || o.dead) continue;
          const u = hull([...h.q, ...o.q]), Ao = Math.abs(area(o.q)), ex = Math.abs(area(u)) - A - Ao, v = ex / (A + Ao);
          if (v > bv || Ao + A > 420 || !inBlock(u) || placed.some((w) => w !== h.o && w !== o.o && !sepAxis(w.q, u))) continue;
          bv = v; best = { o, u };
        }
        if (best) { const { o, u } = best; h.dead = true; placed.splice(placed.indexOf(h.o), 1); o.q = o.o.q = frontFirst(u, o.f, o.n); o.o.b = bbOf(u); }
        else if (A < 12) { h.dead = true; placed.splice(placed.indexOf(h.o), 1); }
      }
      for (const h of H) if (!h.dead) { placed.splice(placed.indexOf(h.o), 1); house(h.q, heightOf(hz, bl.id, sId++, h.q[0], hwNear), placed); }
    };
    const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    // liegt das Haus im Block (Ecken 4 % eingezogen, die Kontur schwankt an der Zellgrenze)?
    const inBlock = (q) => {
      const c = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]);
      return noPortal(q) && samples(q.map((a) => [a[0] + (c[0] - a[0]) * 0.04, a[1] + (c[1] - a[1]) * 0.04])).every((a) => labAt(a[0], a[1]) === bl.id && Fs(a[0], a[1]) >= -0.05);
    };
    // freie Blocktiefe hinter der Frontmitte
    const depthAt = (h) => { const m = h.mid || [(h.p0[0] + h.p1[0]) / 2, (h.p0[1] + h.p1[1]) / 2]; let dp = 1; while (dp < 2 * Z.D + 2) { const x = m[0] + h.n[0] * dp, z = m[1] + h.n[1] * dp; if (labAt(x, z) !== bl.id || Fs(x, z) < Z.set - 0.1) break; dp += 0.5; } return dp; };
    const denseHouse = (h, H, Amin) => {
      const { p0, p1, w0, w1, t, n } = h, mid = h.mid || [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      if (!atRoad(mid[0], mid[1])) return;   // Front nur zur Straße
      const f = [mid[0] + n[0] * 0.6, mid[1] + n[1] * 0.6];
      if (placed.some((o) => inside(o.q, f[0], f[1]))) return;
      // Blocktiefe: schmale Blöcke füllt ein Haus von Straße zu Straße, mitteltiefe teilen sich zwei Zeilen
      const dp = depthAt(h);
      const d0 = dp < Z.D + 5 ? dp + 0.5 : dp < 2 * Z.D ? dp / 2 : Z.D;
      for (const dk of [1, 0.85, 0.7, 0.55, 0.42, 0.3]) {
        let d = d0 * dk; if (d < (Amin < 24 ? 3 : 5.5)) break;
        // enge Kurve nach außen: Seitenwände schneiden sich → Dreieck
        const bw = h.l + ((w1[0] - w0[0]) * t[0] + (w1[1] - w0[1]) * t[1]) * d; if (bw < 0.2) d *= (h.l - 0.2) / (h.l - bw);
        let q = [p0, p1, [p1[0] + w1[0] * d, p1[1] + w1[1] * d], [p0[0] + w0[0] * d, p0[1] + w0[1] * d]];
        q = fitHouse(q, placed, segsAll, f, t, n);
        if (!q || Math.abs(area(q)) < Amin || !inBlock(q)) continue;
        const o = { q, b: bbOf(q), top: 0 }; placed.push(o); H.push({ q, o, f, n });
        return true;
      }
    };

    // ---- Häuser an der Straße: Vierecke entlang der Blockkante, Eckhäuser als Viereck in der Ecke ----
    let sId = 0;
    // Straßenkanten glätten (Julius, 2026-12-11): an schrägen Straßen ist die Kontur eine Treppe aus ~1 m-Stufen;
    // jede Stufe galt als Ecke, die Kante zerfiel in 2–11 m-Stücke ohne Platz für ein Haus
    const sloops = loops.map((l) => simplify(l, 1.0)).filter((l) => l.length >= 3);
    if (zone === 'mid') for (const l of loops) for (let i = 0; i < l.length; i++) {   // Blockkanten mit Innennormale (Zuschnitt)
      const a = l[i], b = l[(i + 1) % l.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.3) continue;
      let n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (Fs(mx + n[0] * 0.7, mz + n[1] * 0.7) < Fs(mx - n[0] * 0.7, mz - n[1] * 0.7)) n = [-n[0], -n[1]];
      segsAll.push({ a, b, n });
    }
    for (const lp of sloops) {
      const m = lp.length;
      const E = lp.map((p, i) => { const q = lp[(i + 1) % m], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1e-6; return { t: [dx / l, dz / l], l }; });
      // Innenseite
      // Innenseite: Mehrheit über alle Kanten
      let vote = 0;
      for (let i = 0; i < m; i++) {
        if (E[i].l < 1.5) continue;
        const q = lp[(i + 1) % m], md = [(lp[i][0] + q[0]) / 2, (lp[i][1] + q[1]) / 2], tn = [-E[i].t[1], E[i].t[0]];
        vote += (Fs(md[0] + tn[0] * 1.2, md[1] + tn[1] * 1.2) > Fs(md[0] - tn[0] * 1.2, md[1] - tn[1] * 1.2) ? 1 : -1) * E[i].l;
      }
      const sg = vote >= 0 ? 1 : -1;
      const nrm = (t) => [-t[1] * sg, t[0] * sg];
      // Abknickwinkel je Ecke (positiv = nach innen = konvexe Blockecke)
      const turn = lp.map((_, i) => {
        const a = E[(i - 1 + m) % m].t, b = E[i].t, crs = a[0] * b[1] - a[1] * b[0], dt = a[0] * b[0] + a[1] * b[1];
        return Math.atan2(crs, dt) * sg;
      });
      // Ecken: zusammenhängende Knicke auf kurzer Strecke (runde Kreuzungsecken) zusammenfassen
      const corners = [];
      const used = new Uint8Array(m);
      for (let i = 0; i < m; i++) {
        if (used[i] || Math.abs(turn[i]) < 0.14) continue;
        let j = i, sum = turn[i];
        while (true) {
          const nx = (j + 1) % m;
          if (nx === i || used[nx] || Math.abs(turn[nx]) < 0.14 || Math.sign(turn[nx]) !== Math.sign(turn[i]) || E[j].l > 7) break;
          j = nx; sum += turn[nx];
        }
        // auch rückwärts nicht doppelt: Gruppe markieren
        for (let k = i; ; k = (k + 1) % m) { used[k] = 1; if (k === j) break; }
        if (Math.abs(sum) < 0.35) continue;   // ab 20° Knick: Häuser je Kante ausrichten (Eckhaus nur bis ~110°)
        // Richtung der langen Nachbarkanten, nicht der kurzen Stücke in der abgerundeten Ecke (sonst sitzt der Eckpunkt bis 1,5 m daneben und die Häuser daneben stehen schief)
        let ia = (i - 1 + m) % m, jb = j, pa = lp[i], pb = lp[(j + 1) % m];
        for (let s = 0; s < 3 && E[ia].l < 4; s++) ia = (ia - 1 + m) % m;
        for (let s = 0; s < 3 && E[jb].l < 4; s++) jb = (jb + 1) % m;
        if (E[ia].l >= 4) pa = lp[(ia + 1) % m]; else ia = (i - 1 + m) % m;
        if (E[jb].l >= 4) pb = lp[jb]; else jb = j;
        const a = E[ia].t, b = E[jb].t;
        const den = a[0] * b[1] - a[1] * b[0];
        let C, rund = false;   // rund: Schnittpunkt zu weit weg (weiter Bogen, schräge Kappe) – alle Punkte behalten, kein Eckhaus
        if (Math.abs(den) > 0.25) { const tt = ((pb[0] - pa[0]) * b[1] - (pb[1] - pa[1]) * b[0]) / den; C = [pa[0] + a[0] * tt, pa[1] + a[1] * tt]; }
        if (!C || Math.hypot(C[0] - pa[0], C[1] - pa[1]) > 9 || Math.hypot(C[0] - pb[0], C[1] - pb[1]) > 9) { rund = i !== j; C = lp[(i + Math.floor(((j - i + m) % m) / 2)) % m]; }
        corners.push({ i, j, C, rund, a, b, na: nrm(a), nb: nrm(b), convex: sum > 0, alpha: Math.PI - Math.abs(sum) });
      }
      corners.sort((x, y) => x.i - y.i);
      if (zone === 'mid') { if (bl.maxF >= 7) denseLoop(lp, E, m, corners, nrm); continue; }
      // Eckhäuser: Viereck in der Ecke (Seiten pa entlang der ankommenden, pb entlang der abgehenden Kante)
      for (const k of corners) {
        k.ok = k.convex && k.alpha < 2.62;   // bis ~150° (stumpfe Ecken an schrägen Straßen: Eckhaus folgt beiden Straßen, sonst blieb dort eine Lücke)
        k.pa = k.pb = 0; k.push = 0; k.ea = 0; k.eb = 0;
        if (!k.ok) continue;
        // Frontlänge so, dass das Eckhaus hinten etwa so tief ist wie die Nachbarn (Tiefe = p·tan(α/2))
        const p = Math.max(Z.D * (k.alpha > 1.95 ? 0.45 : 0.6), Math.min(Z.D * (zone === 'low' ? 1.3 : 1.6), Z.D / Math.tan(k.alpha / 2)));
        k.pa = k.pb = p;
        // nur an echten Straßen (nicht am Highway-Abstand oder an der Böschung)
        if (!atRoad(k.C[0] - k.a[0] * 4, k.C[1] - k.a[1] * 4) || !atRoad(k.C[0] + k.b[0] * 4, k.C[1] + k.b[1] * 4)) { k.ok = false; continue; }
        // spitze Ecke an einer Zonengrenze (keine Straße): kein Keilhaus (Julius, 2026-12-18: am Tunnelportal unschön)
        if (k.alpha < 1.22 && (zEdge(k.C[0] - k.a[0] * 4, k.C[1] - k.a[1] * 4) || zEdge(k.C[0] + k.b[0] * 4, k.C[1] + k.b[1] * 4))) { k.ok = false; continue; }
        if (k.alpha < 1.22) {               // unter 70°: Keil statt Raute
          k.trap = true; k.dep = Z.D * (zone === 'low' ? 0.9 : 1);
          k.pa = k.dep / Math.sin(k.alpha); k.pb = Math.max(p, k.dep / Math.tan(k.alpha) + Z.W * 0.5);
          if (k.pa > Z.D * 3) { k.ok = false; continue; }
        }
        const { a, b } = k;
        let bis = [b[0] - a[0], b[1] - a[1]]; const bl2 = Math.hypot(...bis) || 1; k.bis = [bis[0] / bl2, bis[1] / bl2];
        // runde Kreuzungsecke: Eckpunkt entlang der Winkelhalbierenden nach innen schieben, bis das Haus im Block liegt
        k.push = -1;
        for (let push = 0; push <= 4; push += 0.25) if (cornerOk(k, push)) { k.push = push; break; }
        if (k.push < 0) { k.ok = false; continue; }
      }
      const extB = (k) => (k.ok ? k.pb + k.push * (k.bis[0] * k.b[0] + k.bis[1] * k.b[1]) + 0.1 : 2) + (zone === 'low' ? Z.gap : 0);
      const extA = (k) => (k.ok ? k.pa - k.push * (k.bis[0] * k.a[0] + k.bis[1] * k.a[1]) + 0.1 : 2) + (zone === 'low' ? Z.gap : 0);
      // Läufe zwischen den Ecken; in dichten Zonen kurze Reste den Eckhäusern zuschlagen (keine schmalen Lücken)
      const runs = [];
      if (!corners.length) runs.push({ pts: [...lp, lp[0]], A: null, B: null });
      else for (let c = 0; c < corners.length; c++) {
        const A = corners[c], Bc = corners[(c + 1) % corners.length], pts = [A.C];
        for (let k = (A.j + 1) % m; k !== Bc.i; k = (k + 1) % m) pts.push(lp[k]);
        pts.push(Bc.C);
        runs.push({ pts, A, B: Bc });
      }
      for (const R of runs) {
        let Lr = 0; for (let i = 1; i < R.pts.length; i++) Lr += Math.hypot(R.pts[i][0] - R.pts[i - 1][0], R.pts[i][1] - R.pts[i - 1][1]);
        R.Lr = Lr;
        if (zone === 'low' || !R.A) continue;
        const rest = Lr - extB(R.A) - extA(R.B);
        if (rest < 0) {
          // Eckhäuser beider Enden überschneiden sich (kurze Kante, z. B. Keil an spitzer Ecke): beide kürzen statt eines verwerfen
          const minF = (k, side) => (k.trap ? (side === 'b' ? k.dep / Math.tan(k.alpha) + 1 : k.pa) : Z.D * 0.45);   // Keil: Seite a liegt fest
          let need = -rest + 0.2;
          const cutA = R.A.ok ? Math.max(0, R.A.pb - minF(R.A, 'b')) : 0, cutB = R.B.ok && R.B !== R.A ? Math.max(0, R.B.pa - minF(R.B, 'a')) : 0;
          if (cutA + cutB >= need) {
            const fa = cutA / (cutA + cutB);
            R.A.pb -= need * fa; R.B.pa -= need * (1 - fa);
          }
        } else if (rest > 0 && rest < Z.W * 0.55) {
          if (R.A.ok && R.B.ok) { R.A.pb += rest / 2; R.B.pa += rest / 2; }
          else if (R.A.ok) R.A.pb += rest; else if (R.B.ok) R.B.pa += rest;
        }
      }
      for (const k of corners) {
        if (!k.ok) continue;
        if (!cornerOk(k, k.push)) { k.pa = k.pb = Math.min(k.pa, k.pb); if (!cornerOk(k, k.push)) { k.ok = false; continue; } }
        const q = cornerQ(k, k.push);
        if (free(placed, q)) house(q, heightOf(hz, bl.id, sId++, q[0], hwNear), placed); else k.ok = false;
      }
      for (const R of runs) { R.s0 = R.A ? extB(R.A) : 0; R.s1 = R.B ? extA(R.B) : 0; }

      for (const R of runs) {
        const pts = R.pts, cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const Lr = cum[cum.length - 1];
        const at = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
        const sA = R.s0, sB = Lr - R.s1, len = sB - sA;
        if (len < 5) continue;
        const wT = Z.W * (0.8 + hsh(bl.id, sId, 5) * 0.4);
        let list = [];
        if (zone === 'low') {
          const k = Math.max(0, Math.floor((len + Z.gap) / (wT + Z.gap)));
          const st = sA + (len - (k * wT + (k - 1) * Z.gap)) / 2;
          for (let i = 0; i < k; i++) list.push([st + i * (wT + Z.gap), st + i * (wT + Z.gap) + wT]);
        } else {
          const k = Math.max(1, Math.round(len / wT)), wv = len / k;
          if (wv < 6) continue;
          for (let i = 0; i < k; i++) list.push([sA + i * wv, sA + (i + 1) * wv]);
        }
        for (const [ua, ub] of list) {
          // erst volle Breite/Tiefe, dann schmaler (Überschneidung mit Eckhaus/Kurve), dann flacher
          let done = false;
          const hu = hsh(bl.id, Math.round(ua), 11);
          for (const [ta, tb] of [[0, 0], [1, 0], [0, 1], [1.5, 1.5], [3, 0], [0, 3], [3, 3], [5, 5]]) {
            const u0 = ua + ta, u1 = ub - tb;
            if (u1 - u0 < 6) break;
            const P0 = at(u0), P1 = at(u1), dx = P1[0] - P0[0], dz = P1[1] - P0[1], l = Math.hypot(dx, dz);
            if (!atRoad((P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2)) break;   // Front nur zur Straße
            const t = [dx / l, dz / l], n = nrm(t);
            // vordere Kante nicht in den Gehweg (konkave Kurven): nach innen schieben
            let mn = 1e9;
            for (let f = 0; f <= 1; f += 0.25) mn = Math.min(mn, Fs(P0[0] + dx * f, P0[1] + dz * f));
            // an einer Zonengrenze liegt die Kontur bis 0,5 m im Nachbarblock: Front 0,7 m nach innen
            const sh = Math.max(0, Z.set - mn + 0.05) + (labAt((P0[0] + P1[0]) / 2 + n[0] * 0.05, (P0[1] + P1[1]) / 2 + n[1] * 0.05) !== bl.id ? 0.7 : 0);
            if (sh > 3) continue;
            for (const dk of [1, 0.8, 0.62, 0.45]) {
              const d = (zone === 'low' ? Z.D - 2 + hu * 2 : Z.D) * dk;
              if (d < 6) break;
              const q = [[P0[0] + n[0] * sh, P0[1] + n[1] * sh], [P1[0] + n[0] * sh, P1[1] + n[1] * sh], [P1[0] + n[0] * (sh + d), P1[1] + n[1] * (sh + d)], [P0[0] + n[0] * (sh + d), P0[1] + n[1] * (sh + d)]];
              if (okIn(q, bl.id, -0.05) && free(placed, q)) { house(q, heightOf(hz, bl.id, sId++, P0, hwNear), placed); done = true; break; }
            }
            if (done) break;
          }
        }
      }
    }
    for (const f of later) f();
    if (zone !== 'low') {
      const Yd = flatYard(bl, Z); if (Yd) yards.push(Yd);
      rows.push({ bl, Z, ins, placed, pend: pend.splice(0), Y: Yd, t: curT });
    } else planPend(placed, pend.splice(0), Z.set + ins);
  }


  // Bauernhöfe: Scheune, Wohnhaus, manchmal Windmühle – nahe der Straße, Abstand ~220 m
  function farm(bl, loops) {
    for (const lp of loops) {
      let acc = 110 + hsh(bl.id, 1) * 120;
      for (let i = 0; i < lp.length; i++) {
        const a = lp[i], b = lp[(i + 1) % lp.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        acc -= l; if (acc > 0) continue;
        acc = 200 + hsh(bl.id, i) * 120;
        const t = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)], g = grad(a[0], a[1]);
        const at = (along, depth) => [a[0] + t[0] * along + g[0] * depth, a[1] + t[1] * along + g[1] * depth];
        const ok = (q, need) => { const c = W.c(q[0], q[1]); return lab[c] === bl.id && F[c] > need; };
        const barn = at(0, 16), house = at(20, 11), mill = at(-24, 14);
        if (!ok(barn, 9) || !ok(house, 6)) { acc = 20; continue; }
        const gb = buf(barn[0], barn[1]), k = hsh(bl.id, i, 2);
        const yb = thAt(barn[0], barn[1]) - 0.3;
        gb.box(barn[0], barn[1], t, 20, 12, yb, yb + 6, HCOL.low); gb.gable(barn[0], barn[1], t, 20, 12, yb + 6, 3.5, HCOL.low);
        const yh = thAt(house[0], house[1]) - 0.3;
        gb.box(house[0], house[1], t, 10, 8, yh, yh + 5, HCOL.low); gb.gable(house[0], house[1], t, 10, 8, yh + 5, 2.5, HCOL.low);
        for (const q of [barn, house]) { const c = W.c(q[0], q[1]); mask[c] = 1; }
        stats.farms++; stats.houses += 2; hno += 2; stats.low += 2;
        if (k < 0.6 && ok(mill, 6)) {
          // Windmühle: achteckiger Turm, Kappe, vier Flügel zur Straße hin
          const ym = thAt(mill[0], mill[1]) - 0.3, oct = [];
          for (let q = 0; q < 8; q++) { const an = -(q + 0.5) / 8 * Math.PI * 2; oct.push([mill[0] + Math.cos(an) * 3.6, mill[1] + Math.sin(an) * 3.6]); }
          if (area(oct) > 0) oct.reverse();
          gb.prism(oct, [], ym, ym + 13, HCOL.mid);
          gb.box(mill[0], mill[1], t, 6, 6, ym + 13, ym + 15, HCOL.mid);
          const hx = mill[0] - g[0] * 3.6, hz = mill[1] - g[1] * 3.6, hy = ym + 13.5, rot = hsh(bl.id, i, 7) * Math.PI;
          for (let q = 0; q < 4; q++) {
            const an = rot + q * Math.PI / 2, cx = Math.cos(an), cy = Math.sin(an);
            // Flügel: flacher Quader in der Ebene quer zur Blickrichtung g
            const mx = hx + t[0] * cx * 5.5, mz = hz + t[1] * cx * 5.5, my = hy + cy * 5.5;
            const P = (s, v) => [mx + t[0] * (cx * s - cy * v), my + (cy * s + cx * v), mz + t[1] * (cx * s - cy * v)];
            const n = [-g[0], 0, -g[1]], c1 = HCOL.mid;
            const A = P(-5, -0.9), Bq = P(5, -0.9), C = P(5, 0.9), D = P(-5, 0.9);
            const m = n.map((v) => -v); gb.tri(A, Bq, C, n, c1); gb.tri(A, C, D, n, c1); gb.tri(A, Bq, C, m, c1); gb.tri(A, C, D, m, c1);
          }
          mask[W.c(mill[0], mill[1])] = 2; stats.houses++; hno++; stats.mid++;
        }
      }
    }
  }

  // ---- Läden und Garagen (orte.js, Julius 2026-12-17) ----
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // Garagen in Hinterhöfen: Startgarage (klein), Hof-Garage (mittel), Tuning-Treffen, Reihengaragen (Optik)
  const coreMap = new Int32Array(NN).fill(-1), occ = new Uint8Array(NN);
  for (const Y of yards) for (const c of Y.core) coreMap[c] = Y.id;
  const freeQ = (Y, q) => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, n = 0;
    for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let z = Math.floor(z0); z <= z1; z++) for (let x = Math.floor(x0); x <= x1; x++) {
      if (!inside(q, x + 0.5, z + 0.5)) continue;
      if (x < 0 || z < 0 || x >= N || z >= N) return false;
      const c = x + N * z; if (coreMap[c] !== Y.id || occ[c]) return false; n++;
    }
    return n > 0;
  };
  const takeQ = (q) => markCells(q, (c) => { occ[c] = 1; });
  const markCells = (q, fn) => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let z = Math.max(0, Math.floor(z0)); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(N - 1, x1); x++) if (inside(q, x + 0.5, z + 0.5)) fn(x + N * z);
  };
  // Bau im hinteren Drittel des Hofs: Rückwand an der Hofseite gegenüber der Einfahrt, Front zur Einfahrt
  const fitBox = (Y, L, D) => { if (!findBox(Y, L, D)) return null; openYard(Y); const B = findBox(Y, L, D); if (B) takeQ(B.q); return B; };
  const findBox = (Y, L, D) => {
    const e = Y.ent || [Y.cx, Y.cz];
    let dx = Y.cx - e[0], dz = Y.cz - e[1]; const l = Math.hypot(dx, dz);
    if (l < 1) { dx = -Y.t[1]; dz = Y.t[0]; } else { dx /= l; dz /= l; }
    let n = null, bd = -2;
    for (const c of [[-Y.t[1], Y.t[0]], [Y.t[1], -Y.t[0]], Y.t, [-Y.t[0], -Y.t[1]]]) { const d = c[0] * dx + c[1] * dz; if (d > bd) { bd = d; n = c; } }
    const t = [n[1], -n[0]];
    let wmax = -1e9, u0 = 1e9, u1 = -1e9;
    for (const c of Y.core) { const x = (c % N) + 0.5 - e[0], z = ((c / N) | 0) + 0.5 - e[1], w = x * n[0] + z * n[1], u = x * t[0] + z * t[1]; wmax = Math.max(wmax, w); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    for (let wb = wmax; wb > wmax - 14; wb -= 0.5) for (let du = 0; du <= (u1 - u0) / 2; du += 0.5) for (const sg of [1, -1]) {
      const uc = (u0 + u1) / 2 + sg * du, o = [e[0] + t[0] * (uc - L / 2) + n[0] * (wb - D), e[1] + t[1] * (uc - L / 2) + n[1] * (wb - D)];
      const q = rect(o, t, n, -0.6, L + 0.6, -0.6, D + 0.6);
      if (freeQ(Y, q)) return { o, t, n, q };
      if (!du) break;
    }
    return null;
  };
  // Garage im geschlossenen Hof (Julius, 2026-12-23): ein Haus der Zeile weglassen, durch die Lücke fährt man in den Hof.
  // Prüft, ob ein Auto (2 × GR m Platz) vom Hof bis zur Straße kommt; wenn nicht, fällt das am besten passende Haus weg.
  const GR = 1.9;
  const driveIn = (Q, skip) => {
    const { bl, placed, Y } = Q, w = 2 * (bl.x1 - bl.x0 + 3), h = 2 * (bl.z1 - bl.z0 + 3), g = new Uint8Array(w * h), st = [];
    for (const o of placed) if (o !== skip) for (let j = Math.max(0, Math.floor((o.b[1] - GR - bl.z0 + 1) * 2)); j < Math.min(h, (o.b[3] + GR - bl.z0 + 1) * 2); j++) for (let i = Math.max(0, Math.floor((o.b[0] - GR - bl.x0 + 1) * 2)); i < Math.min(w, (o.b[2] + GR - bl.x0 + 1) * 2); i++)
      if (!g[i + w * j] && polyDist(o.q, bl.x0 - 1 + (i + 0.5) / 2, bl.z0 - 1 + (j + 0.5) / 2) < GR) g[i + w * j] = 1;
    for (const c of Y.core) { const k = 2 * (c % N - bl.x0 + 1) + w * 2 * (((c / N) | 0) - bl.z0 + 1); if (!g[k]) { g[k] = 2; st.push(k); } }
    while (st.length) {
      const k = st.pop(), i = k % w, j = (k / w) | 0, x = bl.x0 - 1 + (i + 0.5) / 2, z = bl.z0 - 1 + (j + 0.5) / 2, c = W.c(x, z);
      if (F[c] < 1.2 && dA[c] < 1.7 && offRamp([[x - 1, z - 1], [x + 1, z - 1], [x + 1, z + 1], [x - 1, z + 1]])) return true;
      if (lab[c] !== bl.id) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= w || J >= h || g[I + w * J]) continue; g[I + w * J] = 2; st.push(I + w * J); }
    }
    return false;
  };
  let removed = 0;
  const openYard = (Y) => {
    const Q = rows.find((r) => r.Y === Y); if (!Q || driveIn(Q)) return;
    const cand = [];
    for (const p of Q.pend) {
      // Häuser mit genau einer Straßenfront (keine Eckhäuser); schmal und auf Höhe des Hofs zuerst
      const fr = p.q.map((a, i) => { const b = p.q[(i + 1) % p.q.length]; return { l: Math.hypot(b[0] - a[0], b[1] - a[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; }).filter((e) => Fs(e.m[0], e.m[1]) < Q.Z.set + 1.2 && dA[W.c(e.m[0], e.m[1])] < Q.Z.set + Q.ins + 2);
      if (fr.length !== 1 || fr[0].l < 7) continue;
      // Trapeze stehen in einer Kurve: dort soll keine Lücke entstehen, nur wenn es nicht anders geht
      const schief = p.q.length !== 4 || p.q.some((a, i) => { const b = p.q[(i + 1) % 4], c = p.q[(i + 2) % 4], u = [b[0] - a[0], b[1] - a[1]], w = [c[0] - b[0], c[1] - b[1]]; return Math.abs(u[0] * w[0] + u[1] * w[1]) > 0.09 * Math.hypot(...u) * Math.hypot(...w); });
      cand.push({ p, v: (schief ? 100 : 0) + Math.abs(thAt(fr[0].m[0], fr[0].m[1]) - Y.y) * 8 + Math.abs(fr[0].l - 10) });
    }
    cand.sort((a, b) => a.v - b.v);
    for (const { p } of cand) {
      const o = Q.placed.find((k) => k.q === p.q); if (!driveIn(Q, o)) continue;
      Q.pend.splice(Q.pend.indexOf(p), 1); Q.placed.splice(Q.placed.indexOf(o), 1);
      const fi = footprints.findIndex((f) => f[0] === p.q); footprints.splice(fi, 1);
      markCells(p.q, (c) => { mask[c] = 0; });
      for (const [q, v] of footprints) { const b = bbOf(q); if (!(b[2] < o.b[0] - 1 || b[0] > o.b[2] + 1 || b[3] < o.b[1] - 1 || b[1] > o.b[3] + 1)) markCells(q, (c) => { const x = c % N, z = (c / N) | 0; if (x >= o.b[0] - 1 && x <= o.b[2] + 1 && z >= o.b[1] - 1 && z <= o.b[3] + 1) mask[c] = v; }); }   // nur an der Lücke neu malen (sonst deckt der Hof-Asphalt die Hallen zu)
      stats[p.ht >= 26 ? 'high' : 'mid']--; removed++;
      for (const c of Y.core) coreMap[c] = -1;
      curT = Q.t; Object.assign(Y, flatYard(Q.bl, Q.Z));   // Hof mit neuer Einfahrt: Höhe und Lage neu
      for (const c of Y.core) coreMap[c] = Y.id;
      return;
    }
  };
  const carSpot = (Y, x, z, hx, hz) => {
    const q = rect([x - hx * 2.4 + hz * 1.15, z - hz * 2.4 - hx * 1.15], [hx, hz], [-hz, hx], 0, 4.8, 0, 2.3);
    if (!freeQ(Y, q)) return false;
    takeQ(q); return true;
  };
  const yardDeko = (Y) => ({ deko: 1, yb: Y.y + 0.12, yg: Y.y - 0.3, gar: [], cars: [] });
  const garsAt = [], nOrte = orte.length;
  // Startgarage: im Hof hinter der Blockecke am Bild (Julius, 2026-12-17), klein mit einem offenen Tor
  const START = [454, 285];
  const usable = yards.filter((Y) => Y.n > 0 && Y.id < NEU_ID).sort((a, b) => Math.hypot(a.cx - START[0], a.cz - START[1]) - Math.hypot(b.cx - START[0], b.cz - START[1]));
  for (const Y of usable) {
    // Doppelgarage 8,5 × 9 m, 4 m hoch (Hebebühne passt), zwei Tore; das rechte (von innen) ist der Arbeitsplatz (Julius, 2026-12-20)
    const L1 = 8.5, D1 = 9, B = fitBox(Y, L1, D1); if (!B) continue;
    const T = yardDeko(Y), at = (u, w) => [B.o[0] + B.t[0] * u + B.n[0] * w, B.o[1] + B.t[1] * u + B.n[1] * w];
    const cs = [2.3, 6.2], li = pickLiftDoor(B.t, B.n, cs), doors = cs.map((c, i) => ({ s0: c - 1.4, s1: c + 1.4, open: i === li }));
    T.gar.push(planGarage(B.o, B.t, B.n, L1, D1, 4.0, 2.6, doors, { lit: 1, seed: 1, band: 1 }));
    towers.push(finishDeko(T)); Y.used = 1;
    const r = at(cs[li], -3);
    garsAt.push({ x: r[0], z: r[1] });
    const [R] = garRoom('start', B.o, B.t, B.n, L1, D1, 4.0, 2.6, doors, li, T.yb);
    R.plaetze = 2; R.hebebuehnen = 2;
    orte.push({ type: 'garage', size: 'start', start: true, name: 'Startgarage', x: r[0], z: r[1], y: Y.y + 0.14, plaetze: 2, hebebuehnen: 2, room: R });
    break;
  }
  // Hof-Garage: großer Hof, einstöckiger Bau mit vier offenen Toren hinten, davor geparkte Autos (Tuner und normale)
  for (const Y of yards.filter((Y) => !Y.used && Y.id < NEU_ID && Y.n >= 500).sort((a, b) => b.n - a.n)) {
    if (garsAt.some((g) => Math.hypot(g.x - Y.cx, g.z - Y.cz) < 250) || Math.hypot(Y.cx - CENTER[0], Y.cz - CENTER[1]) > 470) continue;
    // sechs Tore im 4-m-Raster (jedes Tor ein Stellplatz mit Platz für eine Hebebühne), 4 m hoch
    const L2 = 24.5, D2 = 7.5, B = fitBox(Y, L2, D2); if (!B) continue;
    const T = yardDeko(Y), at = (u, w) => [B.o[0] + B.t[0] * u + B.n[0] * w, B.o[1] + B.t[1] * u + B.n[1] * w];
    const cs = [0, 1, 2, 3, 4, 5].map((k) => 2.25 + 4 * k), li = pickLiftDoor(B.t, B.n, cs);
    const doors = cs.map((c, k) => ({ s0: c - 1.5, s1: c + 1.5, open: k === li }));
    T.gar.push(planGarage(B.o, B.t, B.n, L2, D2, 4.0, 2.6, doors, { lit: 1, seed: 2 }));
    [2.5, 7.5, 13.5, 19.5].forEach((u, k) => { if (Math.abs(u - cs[li]) < 4.5) return; const p = at(u, -3.4); if (carSpot(Y, p[0], p[1], B.n[0], B.n[1])) T.cars.push(makeCar(p[0], p[1], B.n[0], B.n[1], 0, 50 + k, k !== 1)); });
    towers.push(finishDeko(T)); Y.used = 1;
    const r = at(cs[li], -3);
    garsAt.push({ x: r[0], z: r[1] });
    const [R] = garRoom('hof', B.o, B.t, B.n, L2, D2, 4.0, 2.6, doors, li, T.yb);
    R.plaetze = 6; R.hebebuehnen = 2;
    orte.push({ type: 'garage', size: 'hof', name: 'Hof-Garage', x: r[0], z: r[1], y: Y.y + 0.14, plaetze: 6, hebebuehnen: 2, room: R });
    break;
  }
  // Tuning-Treffen: zwei Reihen Tuner gegenüber, Gasse dazwischen
  let treffen = 0;
  for (const Y of yards.filter((Y) => !Y.used && Y.id < NEU_ID && Y.n >= 450).sort((a, b) => hsh(a.id, 5) - hsh(b.id, 5))) {
    if (treffen >= 2) break;
    if (garsAt.some((g) => Math.hypot(g.x - Y.cx, g.z - Y.cz) < 200)) continue;
    openYard(Y);
    const T = yardDeko(Y), t = Y.t, n = [-t[1], t[0]];
    for (const sg of [-1, 1]) for (let k = -3; k <= 3; k++) {
      const x = Y.cx + t[0] * k * 2.8 + n[0] * sg * 4.2, z = Y.cz + t[1] * k * 2.8 + n[1] * sg * 4.2;
      if (carSpot(Y, x, z, -n[0] * sg, -n[1] * sg)) T.cars.push(makeCar(x, z, -n[0] * sg, -n[1] * sg, 0, Y.id * 13 + k * 2 + sg, hsh(Y.id, k + 9, sg + 2) < 0.85));
    }
    if (T.cars.length < 5) continue;
    towers.push(finishDeko(T)); Y.used = 1; treffen++;
    garsAt.push({ x: Y.cx, z: Y.cz });
    orte.push({ type: 'treffen', name: 'Tuning-Treffen', x: Y.cx, z: Y.cz, y: Y.y + 0.14, karte: false });
  }
  // Reihengaragen (Optik): Zeile mit 3–6 Toren, meist zu, manchmal eins offen mit Auto
  let reihen = 0;
  for (const Y of yards.filter((Y) => !Y.used && Y.n >= 150).sort((a, b) => (a.id >= NEU_ID) - (b.id >= NEU_ID) || hsh(a.id, 6) - hsh(b.id, 6))) {
    if (reihen >= 10) break;
    if (garsAt.some((g) => Math.hypot(g.x - Y.cx, g.z - Y.cz) < 90)) continue;
    for (let k = 6; k >= 3; k--) {
      const L2 = k * 3 + 0.5, B = fitBox(Y, L2, 6); if (!B) continue;
      const T = yardDeko(Y), at = (u, w) => [B.o[0] + B.t[0] * u + B.n[0] * w, B.o[1] + B.t[1] * u + B.n[1] * w];
      const op = Math.floor(hsh(Y.id, 8) * k * 1.6);
      const doors = Array.from({ length: k }, (_, i) => ({ s0: 0.25 + i * 3 + 0.3, s1: 0.25 + (i + 1) * 3 - 0.3, open: i === op }));
      T.gar.push(planGarage(B.o, B.t, B.n, L2, 6, 2.7, 2.2, doors, { part: 1 }));
      if (op < k) { const p = at(0.25 + op * 3 + 1.5, 3.1); T.cars.push(makeCar(p[0], p[1], B.n[0], B.n[1], 0, Y.id * 3, hsh(Y.id, 9) < 0.5)); }
      towers.push(finishDeko(T)); Y.used = 1; reihen++;
      garsAt.push({ x: Y.cx, z: Y.cz });
      break;
    }
  }
  // Die zwei kaufbaren „Häuser mit Garage“ (Immobilien) bleiben als einzige kleine Häuser stehen: das nächste passende Haus der Zeile
  for (const [fx, fz] of HAUS_GARAGEN) {
    const cand = rows.flatMap((Q) => Q.pend.map((p) => ({ Q, p, d: Math.hypot((p.q[0][0] + p.q[1][0]) / 2 - fx, (p.q[0][1] + p.q[1][1]) / 2 - fz) }))).filter((c) => c.d < 60 && c.p.ht < 26 && c.p.q.length === 4).sort((a, b) => a.d - b.d);
    for (const { Q, p } of cand) {
      const T = planKlein(p.q, 0, p.yb, p.yg, 6.5, p.id);
      if (!T.gar || T.gar.dw > 3) continue;
      Q.pend.splice(Q.pend.indexOf(p), 1); towers.push(T); kleinGar.push(T); stats.klein[T.st]++; stats.mid--; stats.low++;
      Q.placed.find((o) => o.q === p.q).top = p.yb + T.ymax; footprints.find((f) => f[0] === p.q)[1] = 1; markCells(p.q, (c) => { mask[c] = 1; });
      break;
    }
  }
  // Café-Platz (cafeplatz.js; Julius, 2026-12-25): das orange Eckhaus fällt weg; alle Hausnummern und Höfe bleiben
  for (const Q of rows) {
    const p = Q.pend.find((p) => inside(p.q, ...HAUS_WEG)); if (!p) continue;
    Q.pend.splice(Q.pend.indexOf(p), 1); Q.placed.splice(Q.placed.findIndex((k) => k.q === p.q), 1);
    footprints.splice(footprints.findIndex((f) => f[0] === p.q), 1); markCells(p.q, (c) => { mask[c] = 0; });
    stats.mid--; stats.houses--; break;
  }
  // Jetzt stehen die Hofeinfahrten fest: Häuserzeilen planen (Fenster und Vorsprünge auch zur neuen Lücke hin)
  for (const Q of rows) { curBl = Q.bl.id; if (Q.Y) for (const p of Q.pend) p.yg = Math.min(p.yg, Q.Y.y - 0.15); planPend(Q.placed, Q.pend, Q.Z.set + Q.ins); }
  const cafeHaus = towers.find((T) => T.mid && inside(T.E.map((e) => [e.px, e.pz]), ...HAUS_CAFE));
  if (cafeHaus) cafeHaus.cafe = planCafe(cafeHaus);
  const shopOrte = [];
  // Läden im Erdgeschoss bestehender Mittelhäuser, gut über die Stadt verteilt, Stile gemischt
  {
    const picks = [], used = new Set();
    // feste Plätze (2026-12-23): sonst springen die Läden bei jeder Straßenänderung; das nächste passende Haus (≤ 40 m)
    // gewinnt, nur ohne eines entscheidet wieder die Verteilung über die Stadt
    for (const [kind, fx, fz] of [['autohaus', 543, 431], ['tuning', 160, 783], ['makler', 737, 801], ['tuning', 248, 251], ['autohaus', 448, 882], ['makler', 713, 197], ['tuning', 289, 547]]) {
      let best = null, bv = -1e9;
      for (const c of shopCand) {
        if (used.has(c.T) || c.L < LADEN_MIN[kind] || c.dep < 8) continue;
        const rr = Math.hypot(c.x - CENTER[0], c.z - CENTER[1]); if (rr > 460) continue;
        let v = picks.length ? Math.min(...picks.map((p) => dist(p, c))) : 300 - rr;
        if (picks.some((p) => p.style === c.style)) v -= 40;
        v += hsh(c.T.id, c.ei, 77) * 10;
        const df = Math.hypot(c.x - fx, c.z - fz); if (df < 40) v = 1e4 - df; else if (c.neu) continue;   // neue Blöcke nur für die festen Plätze
        if (v > bv) { bv = v; best = c; }
      }
      if (!best) continue;
      used.add(best.T);
      const S = planLaden(best.T, best.ei, kind, best.T.id);
      best.T.laden = S;
      picks.push({ x: best.x, z: best.z, style: best.style });
      shopOrte.push({ type: kind, name: { autohaus: 'Autohaus', tuning: 'Tuning', makler: 'Immobilienmakler' }[kind], x: S.ring.x, z: S.ring.z, y: thAt(S.ring.x, S.ring.z) + 0.15, stil: best.style });
    }
  }
  orte.splice(nOrte, 0, ...shopOrte);   // Reihenfolge wie bisher: Läden vor den Hofgaragen
  // Einfamilienhäuser mit offener Garage (Immobilie): Tor auf, Auto drin
  // feste Plätze wie bei den Läden: zuerst die Häuser an den bisherigen Stellen, sonst irgendeines
  const fest = (K) => Math.min(...HAUS_GARAGEN.map(([x, z]) => Math.hypot(K.o[0] - x, K.o[1] - z)));
  const rang = (K) => { const d = fest(K); return d < 40 ? d - 100 : hsh(K.id, 3); };
  for (const K of kleinGar.slice().sort((a, b) => rang(a) - rang(b))) {
    if (orte.filter((o) => o.size === 'haus').length >= 2) break;
    const g = K.gar, dc = (g.u0 + g.u1) / 2, at = (u, w) => [K.o[0] + K.tv[0] * u + K.nv[0] * w, K.o[1] + K.tv[1] * u + K.nv[1] * w];
    const r = at(dc, -1.8), rr = Math.hypot(r[0] - CENTER[0], r[1] - CENTER[1]);
    if (g.dw > 3 || rr > 600 || garsAt.some((o) => Math.hypot(o.x - r[0], o.z - r[1]) < 250) || orte.some((o) => o.size === 'haus' && Math.hypot(o.x - r[0], o.z - r[1]) < 300)) continue;
    // Einzelgarage (3,5 m breit, 2,3 m hoch): ein Stellplatz, keine Hebebühne (passt nicht unter die Decke)
    const T = { deko: 1, yb: K.y, yg: K.y + K.yl, rooms: [{ o: K.o, t: K.tv, n: K.nv, u0: g.u0, u1: g.u1, d: g.d, dc, dw: g.dw }], cars: [] };
    towers.push(finishDeko(T));
    const F = garFrame(K.o, K.tv, K.nv, dc, 0.25), xa = F.X(g.u0 + 0.25), xb = F.X(g.u1 - 0.25);
    const R = { size: 'haus', ...GAR_TYPES.haus, cx: F.cx, cz: F.cz, nx: F.nx, nz: F.nz, y: K.y + 0.1, X0: Math.min(xa, xb), X1: Math.max(xa, xb), Z0: F.Z(0.25), Z1: F.Z(g.d - 0.25), H: 2.2,
      doors: [{ x0: -g.dw / 2, x1: g.dw / 2, h: 2.15, lift: true }], slots: [{ x: 0, z: CAR_Z, rot: 0 }], obst: [], wins: [], plaetze: 1, hebebuehnen: 0 };
    orte.push({ type: 'garage', size: 'haus', name: 'Haus mit Garage', x: r[0], z: r[1], y: thAt(r[0], r[1]) + 0.15, plaetze: 1, hebebuehnen: 0, room: R });
  }
  stats.einfahrten = removed;
  stats.orte = orte.length; stats.hoefe = yards.length; stats.reihengaragen = reihen; stats.treffen = treffen;

  hwPark();

  // Boden der Häuserblöcke (außer Bankhaus und Bauernhöfen): Gehweg statt Rasen (Julius, 2026-12-11)
  const walk = new Uint8Array(NN);
  for (let c = 0; c < NN; c++) if ((lab[c] >= 0 && hb.has(lab[c])) || hwCell[c]) walk[c] = 1;
  // 3 m nach außen unter den Gehweg erweitern (bleibt unter der glatten Fläche), damit kein Rasenstreifen/keine Stufen am Rand bleiben
  for (let it = 1; it <= 3; it++) for (let c = N; c < NN - N; c++) if (!walk[c] && lab[c] < 0 && (walk[c - 1] === it || walk[c + 1] === it || walk[c - N] === it || walk[c + N] === it)) walk[c] = it + 1;
  // Tunnel-Einschnitte und Tunnel: Rand zwischen Mauer und Block (und das Ende am Portal) Gehweg statt Rasen
  for (const Rd of W.roads) if (Rd.cov) for (let i = 0; i < Rd.n; i++) {
    if (Rd.type[i] !== -1) continue;   // auch über dem überdeckten Teil (Portal-Oberseite)
    const Wo = Rd.half + Rd.walk + 1;
    for (let off = -Wo; off <= Wo; off += 0.5) for (const along of [-1, 0, 1]) {
      const x = Math.floor(Rd.x[i] - Rd.tz[i] * off + Rd.tx[i] * along), z = Math.floor(Rd.z[i] + Rd.tx[i] * off + Rd.tz[i] * along);
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const c = x + N * z; if (!walk[c] && !W.wat[c]) walk[c] = 2;
    }
  }
  // Restflächen zwischen Block und Straße (z. B. neben Tunnelrampen, wo der Hang den Block abschneidet) bis 10 m weiter
  // füllen, damit dort kein Rasen durch den Gehweg schaut (Julius, 2026-12-18); nicht über die Fahrbahn, nicht in Senken
  // (im Straßenbereich nur oben neben einem Einschnitt: dort liegt die Fahrbahn tiefer und deckt den Boden nicht ab)
  const ditch = (c) => { for (let d = 1; d <= 10; d++) for (const o of [d, d * N]) for (const q of [c + o, c - o]) if (q >= 0 && q < NN && W.th[q] < G - 1.2 && !W.wat[q]) return true; return false; };
  for (let it = 4; it <= 10; it++) for (let c = 10 * N; c < NN - 10 * N; c++) if (!walk[c] && lab[c] < 0 && !W.wat[c] && !W.quay[c] && W.surf[c] !== B.SAND && W.th[c] >= G - 0.5 && dA[c] < 8 && (dA[c] > -0.5 || ditch(c)) && (walk[c - 1] === it || walk[c + 1] === it || walk[c - N] === it || walk[c + N] === it)) walk[c] = it + 1;
  // Randzellen zwischen Block und Gehweg (halb Gehweg, halb Block) gehören zum breiten Gehweg dazu
  for (let it = 1; it <= 2; it++) for (let c = N; c < NN - N; c++) if (!pv.wide[c] && lab[c] < 0 && dA[c] < 1.5 && !W.wat[c] && !W.gcnt[c] && [c - 1, c + 1, c - N, c + N, c - N - 1, c - N + 1, c + N - 1, c + N + 1].some((q) => pv.wide[q] === it)) pv.wide[c] = it + 1;
  // Meshes
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const group = new THREE.Group(); group.name = 'haeuser';
  for (const [, b] of tiles) {
    if (!b.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  stats.ms = Math.round(performance.now() - t0);
  if (W.hausTest) W.hausTest = { F, lab, blocks, dA, yards, ZONE };   // Prüfskript tools/hauscheck.mjs
  stats.towers = towers.length; stats.houses -= removed;
  return { group, mask, stats, bankLoops, towers, walk, pave: pv, orte, footprints, cafe: cafeHaus?.cafe };
}

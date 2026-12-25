// Absperrung der Straßenrennen (Julius, 2026-12-23): steht nur während des Rennens und nur in den Kurven.
// Seit 2026-12-25 nur noch am äußeren Kurvenrand (innen offen), dafür von Hauswand zu Hauswand:
//   Bande      rot-weiße Leitwand am äußeren Rand der Kurve, auch quer vor Seitenstraßen
//   Abschluss  an beiden Enden bis an Haus, Mauer oder Geländer (abschluss()), dazwischen ein großer glatter Bogen (spannen())
//   Pfeile     leuchtende Winkel (nur die zwei Striche, kein Schaft) auf der Bande, in Fahrtrichtung
//   Reifen     Stapel hinter der Bande überall dort, wo die Straße weiterginge
// Der Rand der Strecke ist ein Schlauch um die Fahrbahn-Mitte der Rennlinie (rennlinie.js): links al[i], rechts ar[i] Meter.
// Kollision rechnet mit den Banden-Elementen selbst (collide, kein Durchtunneln). Kreuzt sich die Strecke selbst, gilt für
// jedes Auto nur das Stück um seine eigene Position; angezeigt wird das Stück des Spielers.
import * as THREE from 'three';
import { VoxGrid, MATERIALS } from './voxel.js';
import { carBody, writeCar, knock, resolve } from './physics.js';
import { ampelPlaetze } from './worldfx.js';

const VOX = 1 / 16;
const FAR = 60;          // ab so vielen Metern Abstand auf der Strecke zählt ein Stück als eigener Durchgang
const CHUNK = 40;        // Meter Strecke je Mesh
const SEE = [70, 260];   // sichtbar: Meter hinter und vor dem Spieler
const MOD = 2;           // Länge eines Banden-Elements
const WEICH = 0.35;      // so viel der Drehung aus einem Stoß bleibt übrig
const INNEN = 1.5;       // Meter, um die die Bande an engen Innenecken zurücksteht
const MAST = 0.65;       // Abstand Streckengrenze–Mast (Bande steht dazwischen)
const PUSH = 0.25;       // Mitte der Bande hinter der Streckengrenze
const ECKEN = [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [0.5, 1], [0.5, -1], [-0.5, 1], [-0.5, -1], [1, 0], [-1, 0]];
const VOR = 14, NACH = 24;   // Verlängerung vor dem Start und hinter dem Ziel
const KURVE = [10, 8];   // so viele Meter vor und nach der Kurve steht die Bande schon bzw. noch
const DICK = 0.25, REIF = 1.45; // halbe Dicke der Bande bzw. Außenseite der Reifen, ab Mitte der Bande
const SUCH = 45;         // so viele Meter darf die Bande länger werden, bis neben ihr ein Haus zum Anschließen steht
const FREI = 10;         // Länge des Abschlusses, wo weit und breit kein Haus steht
const RAUM = 5;          // so viele Meter Auslauf bleiben in der Kurve hinter dem Streckenrand
const WEIT = 8;          // so weit darf sie dabei höchstens hinter dem Streckenrand stehen
const QUER = 110;        // längster Abschluss von der Strecke bis zur Hauswand

// Streckengrenze quer zur Mitte: Bordstein bis Bordstein (Mittelstreifen bis 3 m zählt mit, feste Wände nicht);
// Einmündungen bis 26 m Breite werden übergangen, dort läuft die Grenze gerade weiter
const fahrbahn = (w, x, z, y) => w.isRoad(x, z, y) && !w.deckGehweg?.(x, z, y);
export function trackLimits(mid, world) {
  const reach = (m, sg) => {
    let e = 0.5;
    for (let t = 0.5, gap = 0; t <= 17; t += 0.25) {
      const x = m.x - m.dz * t * sg, z = m.z + m.dx * t * sg;
      if (Math.abs(world.topAt(x, z, m.y + 0.5) - m.y) > 0.6) break;
      if (fahrbahn(world, x, z, m.y + 0.3)) { e = t; gap = 0; } else if ((gap += 0.25) > 3) break;
    }
    return e;
  };
  // danach Sprünge abflachen (höchstens 30 cm je Meter), damit die Bande auch am Übergang breit/schmal durchläuft
  const M = masten(world);
  const lim = (sg) => {
    const o = avg(win(win(mid.map((m) => reach(m, sg)), 15, Math.min), 15, Math.max), 3).map((v) => Math.max(2.2, v));
    // steht ein Mast knapp innerhalb (Grenze kürzt eine Gehwegecke ab), rückt die Grenze davor
    mid.forEach((m, i) => { for (const p of M) { const d = mastAb(m, p, sg); if (d < o[i] && d > Math.max(2.8, o[i] - 2.5)) o[i] = d; } });
    for (let i = 1; i < o.length; i++) o[i] = Math.min(o[i], o[i - 1] + 0.3);
    for (let i = o.length - 2; i >= 0; i--) o[i] = Math.min(o[i], o[i + 1] + 0.3);
    return o;
  };
  const n = mid.length, bl = lim(-1), br = lim(1), al = bl.slice(), ar = br.slice();
  // Auslauf: in engen Kurven rückt die Bande außen bis 3,5 m weiter in die Kreuzung hinein, soweit dort Fahrbahn ist
  for (let i = 0; i < n; i++) {
    const a = mid[Math.max(0, i - 7)], b = mid[Math.min(n - 1, i + 7)], ang = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz);
    if (Math.abs(ang) < 0.6) continue;
    const o = ang > 0 ? al : ar, base = ang > 0 ? bl : br, room = reach(mid[i], ang > 0 ? -1 : 1) - 0.4;
    const eng = Math.min(1, (Math.abs(ang) - 0.5) / 0.6);
    o[i] = Math.max(base[i], Math.min(room, base[i] + 3.5 * eng));
    // Innenecke: ein Stück auf den Gehweg zurückgesetzt, wenn dort Platz ist (die Nase hängt im Drift nach innen)
    const inn = ang > 0 ? ar : al, ib = ang > 0 ? br : bl, sg = ang > 0 ? 1 : -1, m = mid[i];
    let frei = true; for (const q of [0.5, 1, 1.5, 2]) if (Math.abs(world.topAt(m.x - m.dz * (ib[i] + q) * sg, m.z + m.dx * (ib[i] + q) * sg, m.y + 0.5) - m.y) > 0.4) frei = false;
    if (frei) inn[i] = ib[i] + INNEN * eng;
  }
  // Laternen, Bäume und Ampelmasten bleiben auch im Auslauf hinter der Bande
  const soft = (o, base, sg) => {
    o = avg(o, 3);
    for (let i = 0; i < n; i++) {
      const m = mid[i];
      if (o[i] > base[i] + 0.02) for (const p of M) o[i] = Math.min(o[i], mastAb(m, p, sg));
      o[i] = Math.max(o[i], base[i]);
    }
    for (let i = 1; i < n; i++) o[i] = Math.max(base[i], Math.min(o[i], o[i - 1] + 0.5));
    for (let i = n - 2; i >= 0; i--) o[i] = Math.max(base[i], Math.min(o[i], o[i + 1] + 0.5));
    return o;
  };
  return { bl, br, al: soft(al, bl, -1), ar: soft(ar, br, 1) };   // bl/br für die Ideallinie, al/ar = Bande
}
export const masten = (world) => (world.masten ||= [...world.lamps.map((l) => ({ x: l.x, z: l.z, y: l.by ?? l.y })), ...(world.W?.lamps || []).filter((l) => l.k), ...ampelPlaetze(world)]);
// Platz bis vor den Mast p von Streckenpunkt m aus (Infinity: andere Seite oder weit weg)
const mastAb = (m, p, sg) => {
  const dx = p.x - m.x, dz = p.z - m.z; if (dx > 22 || dx < -22 || dz > 22 || dz < -22 || Math.abs(p.y - m.y) > 3 || (dz * m.dx - dx * m.dz) * sg < 0) return Infinity;
  return Math.hypot(dx, dz) - MAST;
};
const win = (a, r, f) => a.map((_, i) => { let m = a[i]; for (let j = Math.max(0, i - r); j <= Math.min(a.length - 1, i + r); j++) m = f(m, a[j]); return m; });
const avg = (a, r) => a.map((_, i) => { const w = Math.min(r, i, a.length - 1 - i); let s = 0; for (let j = i - w; j <= i + w; j++) s += a[j]; return s / (2 * w + 1); });

export class Rennbarriere {
  constructor(line, world) {
    this.world = world;
    this.extend(line);
    // Streckenmeter mit Absperrung, je Seite (Bit 1 links, 2 rechts): nur der äußere Rand der Kurven
    const n = this.M.length; this.zu = new Uint8Array(n); this.zonen = [];
    for (const sg of [-1, 1]) {
      let z = null;
      for (const t of this.turns()) {
        if (t.sg === sg) continue;   // Rechtskurve: außen links
        const a = Math.max(0, t.i0 - KURVE[0]), b = Math.min(n - 1, t.i1 + KURVE[1]);
        if (z && a - z.b < 12) z.b = b; else this.zonen.push(z = { sg, a, b });   // Kurve direkt an Kurve: kein Loch dazwischen
      }
    }
    const plan = this.plan();
    this.stats = { bande: plan.wall.length, pfeile: plan.arrow.length, reifen: plan.tire.length + plan.tireH.length };
    this.items = plan;
    this.quer = plan.wall.filter((w) => w.quer);
  }
  // Strecke vorn und hinten gerade verlängern, solange dort Fahrbahn ist
  extend(line) {
    const { mid, al: bl, ar: br } = line, W = this.world, M = [], l = [], r = [];
    const run = (m, sg, max) => {
      const o = []; let y = m.y;
      for (let s = 1; s <= max; s++) {
        const x = m.x + m.dx * s * sg, z = m.z + m.dz * s * sg, t = W.topAt(x, z, y + 0.5);
        if (Math.abs(t - y) > 0.4 || ![-1.2, 0, 1.2].every((q) => W.isRoad(x - m.dz * q, z + m.dx * q, t + 0.3))) break;
        y = t; o.push({ x, z, y, dx: m.dx, dz: m.dz });
      }
      return o;
    };
    const a = run(mid[0], -1, VOR).reverse(), b = run(mid[mid.length - 1], 1, NACH), n = mid.length;
    const eng = (q, o, sg) => { for (const p of masten(W)) { const d = mastAb(q, p, sg); if (d < o && d > 2.5) o = d; } return o; };
    for (const q of a) { M.push(q); l.push(eng(q, bl[0], -1)); r.push(eng(q, br[0], 1)); }
    for (let i = 0; i < n; i++) { M.push(mid[i]); l.push(bl[i]); r.push(br[i]); }
    for (const q of b) { M.push(q); l.push(eng(q, bl[n - 1], -1)); r.push(eng(q, br[n - 1], 1)); }
    this.E = a.length; this.M = M; this.l = l; this.r = r;
  }
  // Abstand eines Punkts zur Grenze (> 0 = draußen) über die Streckenpunkte a…b; this.j = maßgeblicher Punkt
  dist(x, z, a, b, y) {
    const { M, l, r } = this; let best = 1e9; this.j = -1;
    // weit weg: so viele Punkte überspringen, wie die Strecke mindestens braucht, um in die Nähe zu kommen
    if (!this.schritt) { this.schritt = 0.5; for (let j = 1; j < M.length; j++) this.schritt = Math.max(this.schritt, Math.hypot(M[j].x - M[j - 1].x, M[j].z - M[j - 1].z)); }
    for (let j = Math.max(0, a); j <= Math.min(M.length - 1, b); j++) {
      const m = M[j]; if (y !== undefined && Math.abs(m.y - y) > 3) continue;
      const dx = x - m.x, dz = z - m.z;
      const weg = Math.max(Math.abs(dx), Math.abs(dz)) - 24; if (weg > 0) { j += Math.max(0, Math.ceil(weg / this.schritt) - 1); continue; }
      const d = Math.hypot(dx, dz) - (dz * m.dx - dx * m.dz > 0 ? r[j] : l[j]);
      if (d < best) { best = d; this.j = j; }
    }
    return best;
  }
  // liegt (x, z) in irgendeinem Durchgang auf der Strecke? (1-m-Raster, einmal gefüllt)
  aufStrecke(x, z, y) {
    if (!this.raster) {
      this.raster = new Map();
      this.M.forEach((m, j) => {
        const R = Math.max(this.l[j], this.r[j]) + 0.7;
        for (let a = Math.floor(m.x - R); a <= m.x + R; a++) for (let b = Math.floor(m.z - R); b <= m.z + R; b++) {
          const dx = a + 0.5 - m.x, dz = b + 0.5 - m.z; if (Math.hypot(dx, dz) > (dz * m.dx - dx * m.dz > 0 ? this.r[j] : this.l[j])) continue;
          const k = a * 8192 + b, o = this.raster.get(k); if (!o) this.raster.set(k, [m.y]); else if (o.every((q) => Math.abs(q - m.y) > 2)) o.push(m.y);
        }
      });
    }
    return !!this.raster.get(Math.floor(x) * 8192 + Math.floor(z))?.some((q) => Math.abs(q - y) < 3);
  }
  // andere Durchgänge derselben Stelle: Streckenmeter, an denen (x, z) auf oder direkt an der Strecke liegt
  others(x, z, y, i, pad) {
    const out = [], { M, l, r } = this;
    for (let j = 0; j < M.length; j++) {
      if (Math.abs(j - i) < FAR) continue;
      const m = M[j], dx = x - m.x, dz = z - m.z;
      if (dx > 20 || dx < -20 || dz > 20 || dz < -20 || Math.abs(m.y - y) > 3) continue;
      const d = Math.hypot(dx, dz) - (dz * m.dx - dx * m.dz > 0 ? r[j] : l[j]);
      if (d > pad) continue;
      const q = out[out.length - 1];
      if (q && j - q.b < FAR) { q.b = j; if (d < q.d) { q.d = d; q.j = j; } } else out.push({ j, d, b: j });
    }
    return out.map((q) => q.j);
  }

  // ---------------------------------------------------------------- Aufstellung
  plan() {
    const { M, l, r, world: W } = this, n = M.length, ketten = [], wall = [], arrow = [], tire = [];
    const grid = new Map(), cell = (x, z) => Math.floor(x) * 8192 + Math.floor(z);
    const freeSpot = (x, z, i) => {   // Reifenstapel mit Abstand (nur gegen Stapel desselben Durchgangs)
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of grid.get(cell(x + a, z + b)) || []) if (Math.abs(t.i - i) < FAR && Math.hypot(t.x - x, t.z - z) < 0.7) return false;
      return true;
    };
    const base = (x, z, y) => { const t = W.topAt(x, z, y + 0.5); return Math.abs(t - y) < 0.6 ? t : y; };
    const turns = this.turns();
    // eine Kette von Randpunkten { x, z, y, i, nx, nz (nach außen) } bestücken
    const dress = (P, sg) => {
      if (P.length < 2) return;
      const kette = ketten.push(P);
      // glätten (Enden bleiben), Weg aufsummieren
      P = P.map((p, k) => { const w = Math.min(6, k, P.length - 1 - k); let x = 0, z = 0, y = 0; for (let q = k - w; q <= k + w; q++) { x += P[q].x; z += P[q].z; y += P[q].y; } const c = 2 * w + 1; return { ...p, x: x / c, z: z / c, y: y / c }; });
      // Außenseite aus dem Verlauf: die Kette läuft in Fahrtrichtung, außen liegt auf Seite sg
      P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(b.x - a.x, b.z - a.z); if (L > 1e-3) { p.nx = -(b.z - a.z) / L * sg; p.nz = (b.x - a.x) / L * sg; } });
      const cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z));
      const total = cum[cum.length - 1]; if (total < 0.4) return;
      let h = 1;
      const at = (s) => {
        while (h > 1 && cum[h - 1] > s) h--; while (h < P.length - 1 && cum[h] < s) h++;
        const a = P[h - 1], b = P[h], t = Math.max(0, Math.min(1, (s - cum[h - 1]) / Math.max(1e-6, cum[h] - cum[h - 1]))), f = (k) => a[k] + (b[k] - a[k]) * t;
        const L = Math.hypot(f('nx'), f('nz')) || 1;
        return { x: f('x'), z: f('z'), y: f('y'), i: t < 0.5 ? a.i : b.i, quer: !!(a.quer && b.quer), nx: f('nx') / L, nz: f('nz') / L };
      };
      const N = Math.max(1, Math.round(total / MOD));
      let a = at(0); const w0 = wall.length;
      for (let k = 1; k <= N; k++) {
        const b = at(total * k / N), c = at(total * (k - 0.5) / N);
        wall.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, dx: b.x - a.x, dy: b.y - a.y, dz: b.z - a.z, i: c.i, nx: -(b.z - a.z) * sg, nz: (b.x - a.x) * sg, quer: c.quer, kette, alt: this.others(c.x, c.z, c.y, c.i, 0.6) });
        a = b;
      }
      // Reifen: zwei Reihen hinter der Bande, wo dort Fahrbahn weitergeht
      // (weit genug offen, schmale Reste neben der Bande bleiben leer; Lücken bis 9 m dazwischen werden gefüllt)
      const offen = []; for (let s = 0.35; s < total; s += 0.1) { const p = at(s); offen.push(fahrbahn(W, p.x + p.nx * 2.2, p.z + p.nz * 2.2, p.y + 0.3)); }
      for (let k = 0, z = -1; k < offen.length; k++) if (offen[k]) { if (z >= 0 && k - z < 90) offen.fill(true, z, k); z = k; }
      for (let k = 0; k < N; k++) wall[w0 + k].reif = !!offen[Math.min(offen.length - 1, Math.round((total * (k + 0.5) / N - 0.35) * 10))];
      for (const back of [0.62, 1.34]) for (let k = 0; k < offen.length; k++) {
        if (!offen[k]) continue;
        const s = 0.35 + k * 0.1, p = at(s), x = p.x + p.nx * back, z = p.z + p.nz * back;
        if (!freeSpot(x, z, p.i) || !fahrbahn(W, x, z, p.y + 0.3)) continue;
        const y = W.topAt(x, z, p.y + 0.5); if (Math.abs(y - p.y) > 0.6) continue;
        if (this.dist(x, z, p.i - FAR, p.i + FAR, y) < 0.4) continue;
        const t = { x, y, z, i: p.i, hoch: back > 1, alt: this.others(x, z, y, p.i, 0.6) }, c = cell(x, z);
        if (!grid.has(c)) grid.set(c, []); grid.get(c).push(t); tire.push(t);
      }
      // Pfeile am Außenrand der Kurven
      for (const t of turns) {
        if (t.sg === sg) continue;   // sg: Seite der Kette (+ rechts); Rechtskurve = außen links
        let s0 = -1, s1 = -1;
        for (let k = 0; k < P.length; k++) if (P[k].i >= t.i0 - 3 && P[k].i <= t.i1 + 3) { if (s0 < 0) s0 = cum[k]; s1 = cum[k]; }
        if (s0 < 0 || s1 - s0 < 1.5) continue;
        const c = Math.max(1, Math.round((s1 - s0) / Math.min(5, Math.max(2.8, (s1 - s0) / 8))));
        for (let k = 0; k < c; k++) {
          const s = s0 + (s1 - s0) * (k + 0.5) / c, p = at(s), a = { ...at(Math.max(0, s - 0.8)) }, b = at(Math.min(total, s + 0.8));
          arrow.push({ x: p.x, y: p.y, z: p.z, dx: b.x - a.x, dy: 0, dz: b.z - a.z, i: p.i, alt: this.others(p.x, p.z, p.y, p.i, 0.6) });
        }
      }
    };
    this.offen = []; this.enden = [];   // Enden ohne festen Anschluss, alle Enden (Messskript)
    const teile = [];
    for (const zone of this.zonen) {
      const { sg } = zone, off = sg < 0 ? l : r, von = Math.max(0, zone.a - SUCH), bis = Math.min(n - 1, zone.b + SUCH), chains = [[]];
      for (let u = von * 4; u <= bis * 4; u++) {   // Viertelmeter, damit enge Außenkurven keine Sprünge haben
        const i = u >> 2, e = M[Math.min(n - 1, i + 1)], a = M[i], f = (u & 3) / 4, mix = (p, q) => p + (q - p) * f;
        const m = { x: mix(a.x, e.x), y: mix(a.y, e.y), z: mix(a.z, e.z), dx: mix(a.dx, e.dx), dz: mix(a.dz, e.dz) }, D = Math.hypot(m.dx, m.dz) || 1;
        const nx = -m.dz / D * sg, nz = m.dx / D * sg, o0 = mix(off[i], off[Math.min(n - 1, i + 1)]); let o = o0, d;
        // bis auf den Umriss hinausschieben (außen in Kurven weit); Kurveninnenseite: liegt schon auf der Strecke
        const p0 = M[Math.max(0, i - 8)], q0 = M[Math.min(n - 1, i + 8)], far = (p0.dx * q0.dz - p0.dz * q0.dx) * sg < -0.2 ? 6 : 1.5;
        for (let k = 0; k < 10 && (d = this.dist(m.x + nx * o, m.z + nz * o, i - FAR + 1, i + FAR - 1)) < -0.05 && d > -far; k++) o -= d;
        if (d < -0.12 || o > o0 + far) continue;
        const x = m.x + nx * o, z = m.z + nz * o;
        let chain = chains[chains.length - 1]; const q = chain[chain.length - 1];
        const p = { x: x + nx * PUSH, z: z + nz * PUSH, y: base(m.x + nx * (o - 0.3), m.z + nz * (o - 0.3), m.y), i, nx, nz };
        // neue Kette nur, wo wirklich Strecke dazwischen liegt (sonst durchziehen)
        if (q && Math.hypot(q.x - p.x, q.z - p.z) > 3.5 && [0.25, 0.5, 0.75].some((t) => this.dist(q.x + (p.x - q.x) * t, q.z + (p.z - q.z) * t, i - FAR + 1, i + FAR - 1) < -0.8)) chains.push(chain = []);
        chain.push(p);
      }
      // nur die Ketten, die in der Kurve liegen; an beiden Enden bis zur Hauswand schließen
      for (const c of chains.filter((c) => c.some((p) => p.i >= zone.a && p.i <= zone.b))) {
        teile.push({ sg, c, zone, A: this.abschluss(c, zone.a, -1), B: this.abschluss(c, zone.b, 1) });
      }
    }
    for (const T of teile) T.bogen = this.winkel(T.zone, T.sg);
    // Kreisverkehr: zwei einzelne Bögen nur, wenn sie zusammen dicht sind; sonst quer über die Insel
    const solide = (x, z, y) => { const t = W.topAt(x, z, y + 0.5); return t > y + 1.1 || t < y - 1.2; };
    for (let t = 0; t + 1 < teile.length; t++) {
      const A = teile[t], N = teile[t + 1]; if (!A.bogen || !N.bogen || A.sg !== N.sg || !this.insel(A, N)) continue;
      const c = { x: 1e5, z: 1e5, A: { pts: A.bogen }, B: { pts: N.bogen } };
      if ([A, N].some((T) => this.umfahrbar(c, M[(T.zone.a + T.zone.b) >> 1], 0, 0, solide, new Map(), this.strassen(T.zone, T.sg)))) A.bogen = N.bogen = null;
    }
    for (let t = 0; t < teile.length; t++) {
      if (teile[t].bogen && !(teile[t + 1] && !teile[t + 1].bogen && teile[t + 1].sg === teile[t].sg && this.insel(teile[t], teile[t + 1]))) {
        const { sg, zone: z } = teile[t], P = this.anKante(teile[t].bogen, sg, z, z, 0.97); this.boegen = (this.boegen || 0) + 1;
        this.enden.push({ ...P[0], len: 0 }, { ...P[P.length - 1], len: 0 });
        for (const p of P) if (!p.quer) this.zu[p.i] |= sg < 0 ? 1 : 2;
        dress(P, sg); continue;
      }
      const T = teile[t], { sg } = T; let P = [...T.A.weg.reverse(), ...T.c.slice(T.A.k)], B = T.B, C = T.c;
      if (!T.A.fest) this.offen.push(P[0]);
      this.enden.push({ ...P[0], len: T.A.weg.length / 2 });
      const kappen = (i) => { while (P.length && !P[P.length - 1].quer && P[P.length - 1].i > i) P.pop(); };
      // Kreisverkehr: die nächste Bande derselben Seite steht auf derselben Insel → quer über die Insel verbinden
      for (let N, q; (N = teile[t + 1]) && N.sg === sg && (q = this.insel(teile[t], N)); t++) { kappen(teile[t].zone.b); C = N.c; B = N.B; P.push(...q, ...C.slice(C.findIndex((p) => p.i >= N.zone.a))); }
      const ende = C[B.k]; while (P.length > 1 && P[P.length - 1] !== ende) P.pop();
      P.push(...B.weg);
      if (!B.fest) this.offen.push(P[P.length - 1]);
      this.enden.push({ ...P[P.length - 1], len: B.weg.length / 2 });
      P = this.spannen(this.anKante(P, sg, T.zone, teile[t].zone), sg);
      for (const p of P) if (!p.quer) this.zu[p.i] |= sg < 0 ? 1 : 2;
      dress(P, sg);
    }
    return { wall, arrow, tire: tire.filter((t) => !t.hoch), tireH: tire.filter((t) => t.hoch) };
  }
  // Uferböschung: Boden schon unter Straßenhöhe y und Wasser höchstens 12 m weiter. Dort endet die Bande (nur befahrbarer Grund).
  ufer(x, z, y) {
    const W = this.world, t = W.topAt(x, z, y + 0.5); if (!W.isWater || t > y - 0.4 || t < y - 9 || W.isRoad(x, z, t + 0.3)) return false;
    for (let k = 0; k < 8; k++) for (const d of [0, 4, 8, 12]) if (W.isWater(x + Math.cos(k * Math.PI / 4) * d, z + Math.sin(k * Math.PI / 4) * d)) return true;
    return false;
  }
  // Normale Ecke (Julius, 2026-12-25: „eine perfekte Kurve“): ein Kreisbogen mit einem einzigen Radius, der an beiden Seiten
  // tangential (gerade, ohne Knick) weiterläuft, bis Hauswand oder Uferkante kommt. Probiert Radius, Auslauf und Öffnung durch;
  // am besten ein voller Viertelkreis (dreht so weit wie die Straße) mit wenig Gerade. null = geht hier nicht.
  winkel(zone, sg) {
    const { M, world: W } = this, a = M[zone.a], b = M[zone.b], im = (zone.a + zone.b) >> 1;
    const dreh = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz) * -sg;   // > 0: Kurve von der Bande weg
    if (dreh < 0.35 || dreh > 2.8) return null;
    const solide = (x, z, y) => { const t = W.topAt(x, z, y + 0.5); return t > y + 1.1 || t < y - 1.2; };
    const rand = (x, z, y) => this.dist(x, z, im - FAR + 1, im + FAR - 1, y);
    let nx = a.dx - b.dx, nz = a.dz - b.dz, N = Math.hypot(nx, nz) || 1; nx /= N; nz /= N;   // nach außen
    let tx = a.dx + b.dx, tz = a.dz + b.dz; N = Math.hypot(tx, tz) || 1; tx /= N; tz /= N;      // in Fahrtrichtung
    // vom Scheitel aus zur Seite se (1 Ausfahrt, -1 Zufahrt): Bogen bis zum Winkel phi, dann gerade
    const lauf = (x0, z0, y, R, phi, se, max) => {
      const cx = x0 - nx * R, cz = z0 - nz * R, B = R * phi, c1 = Math.cos(phi), s1 = Math.sin(phi) * se, gx = (-nx * Math.sin(phi)) + tx * se * c1, gz = (-nz * Math.sin(phi)) + tz * se * c1;
      const ort = (l) => { if (l <= B) { const c = Math.cos(l / R), q = Math.sin(l / R) * se; return [cx + (nx * c + tx * q) * R, cz + (nz * c + tz * q) * R]; } return [cx + (nx * c1 + tx * s1) * R + gx * (l - B), cz + (nz * c1 + tz * s1) * R + gz * (l - B)]; };
      for (const l of [B * 0.5, B, B + 6]) { const [x, z] = ort(l); if (this.aufStrecke(x, z, y)) return null; }   // schnell verwerfen
      let hoehe = y, strafe = 0; const pts = [];
      for (let l = 0.5; l <= max; l += 0.5) {
        const [x, z] = ort(l); let da = this.ufer(x, z, y);
        if (!da && solide(x, z, hoehe)) {
          const [x2, z2] = ort(l + 0.5), hx = (x2 - x) * 2, hz = (z2 - z) * 2;
          let voll = 0; for (const v of [1, 3, 5]) for (const q of [-2, 0, 2]) if (solide(x + hx * v - hz * q, z + hz * v + hx * q, hoehe)) voll++;
          if (voll >= 6) { pts.push({ x, z, y: hoehe }); da = true; } else strafe += 3;   // sonst Kiosk, Baum, Kübel im Weg
        } else if (!da) { const t = W.topAt(x, z, hoehe + 0.5); if (Math.abs(t - hoehe) < 1.1) hoehe = t; }
        if (da) {
          // Ende möglichst neben der Zufahrt bzw. Ausfahrt; ob es wirklich dicht ist, prüft umfahrbar()
          const e = pts[pts.length - 1]; if (!e) return null; rand(e.x, e.z, y); const i = this.j;
          let eck = 12; for (const k of K.ecken) eck = Math.min(eck, Math.hypot(k.x - x, k.z - z));   // lieber an einer Kante enden als mitten in der Wand
          return { pts, preis: Math.max(0, eck - 0.8) * 2.5 + (se > 0 ? i < zone.b - 5 : i > zone.a + 5 || i < 0) * 4 + l * 0.1 + Math.max(0, l - B) * 0.7 + Math.max(0, dreh / 2 - Math.min(l / R, phi)) * 60 + strafe };
        }
        if (this.aufStrecke(x, z, hoehe) || (l % 2 === 0 && rand(x, z, hoehe) < PUSH)) return null;
        pts.push({ x, z, y: hoehe });
      }
      return null;
    };
    const K = this.kanten(im), feld = new Map(), ziele = this.strassen(zone, sg), dicht = (c) => !this.umfahrbar(c, M[im], nx, nz, solide, feld, ziele);
    let best = this.vonKante(im, dreh, sg, nx, nz, tx, tz, solide, dicht);
    const wahl = [];
    if (!best && dreh >= 0.5 && dreh <= 2.3) {
    for (const di of [0, -4, 4]) for (const o of [RAUM, RAUM - 1, RAUM - 2, RAUM + 1, RAUM + 2, RAUM + 3, RAUM + 4, 1.5]) {
      const k = Math.max(zone.a, Math.min(zone.b, im + di)), m = M[k], w = sg < 0 ? this.l[k] : this.r[k];
      const x = m.x + nx * (w + o), z = m.z + nz * (w + o), y = W.topAt(x, z, m.y + 0.5);
      if (Math.abs(y - m.y) > 0.8 || this.ufer(x, z, m.y) || rand(x, z, m.y) < 1) continue;
      const grund = Math.abs(o - RAUM) * 1.5 + Math.abs(di) * 0.5;
      for (let R = 44; R >= 8; R -= 3) {
        const seite = (se) => { const bb = []; for (const g of [0, 10, 20, 30, 45]) { const phi = dreh / 2 - g * Math.PI / 180; if (phi < 0.1) break; const S = lauf(x, z, y, R, phi, se, QUER); if (S) bb.push({ pts: S.pts, preis: S.preis }); } return bb; };
        const AA = seite(-1), BB = AA.length ? seite(1) : [];
        for (const A of AA) for (const B of BB) wahl.push({ preis: grund + A.preis + B.preis + Math.max(0, 17 - R) * 2, A, B, x, z, y, R });
      }
    }
    wahl.sort((p, q) => p.preis - q.preis);
    best = wahl.slice(0, 150).find(dicht);
    // Ende mitten in der Wand: Kreis neu spannen, von der Hausecke zum anderen Ende
    if (best) { const E = [best.A, best.B].map((S) => S.pts[S.pts.length - 1]).map((p) => p && { x: p.x, z: p.z, ux: 0, uz: 0 }); if (E[0] && E[1]) best = this.vonKante(im, dreh, sg, nx, nz, tx, tz, solide, dicht, E) || best; }
    }
    if (!best) return null;
    // Streckenposition: mehr als 24 m neben der Strecke gilt die des nächsten Punkts, der eine hat
    let i = -1; const kette = [...best.A.pts.reverse(), best, ...best.B.pts].map((p) => {
      this.dist(p.x, p.z, Math.max(i, im - FAR + 1), im + FAR - 1, best.y); if (this.j >= 0) i = this.j;
      const t = W.topAt(p.x, p.z, p.y + 0.5);
      return { x: p.x, z: p.z, y: Math.abs(t - p.y) < 0.6 ? t : p.y, i, nx: 0, nz: 0 };
    });
    const erst = kette.find((p) => p.i >= 0)?.i ?? im;
    for (const p of kette) { if (p.i < 0) p.i = erst; p.quer = p.i < zone.a || p.i > zone.b; }
    return kette;
  }
  // Straßen, die außen aus der Kurve herausführen (Zellen 14 bis 19 m hinter dem Streckenrand): dahin darf kein Auto kommen
  strassen(zone, sg) {
    const { M, world: W } = this, im = (zone.a + zone.b) >> 1, m = M[im], o = new Set();
    for (let x = Math.floor(m.x) - 38; x <= m.x + 38; x++) for (let z = Math.floor(m.z) - 38; z <= m.z + 38; z++) {
      let d = 1e9, j = -1; for (let i = Math.max(0, im - FAR); i <= Math.min(M.length - 1, im + FAR); i += 2) { const e = (M[i].x - x - 0.5) ** 2 + (M[i].z - z - 0.5) ** 2; if (e < d) { d = e; j = i; } }
      if (j < zone.a + 2 || j > zone.b - 2) continue;
      const q = M[j], seite = (z + 0.5 - q.z) * q.dx - (x + 0.5 - q.x) * q.dz > 0 ? 1 : -1, rand = Math.sqrt(d) - (sg < 0 ? this.l[j] : this.r[j]);
      if (seite !== sg || rand < 14 || rand > 19) continue;
      const t = Math.max(...[0.5, 2.5, 4.5].map((h) => W.topAt(x + 0.5, z + 0.5, q.y + h)).filter((t) => Math.abs(t - q.y) < 4), -1e9);   // auch Rampen
      if (t > -1e9 && W.isRoad(x + 0.5, z + 0.5, t + 0.3) && !this.aufStrecke(x + 0.5, z + 0.5, q.y)) o.add(x * 8192 + z);
    }
    return o;
  }
  // Haus- und Uferkanten rund um Streckenpunkt im: ecken (vorspringende Kanten) und wand (Punkte auf glatter Wand, u = von der Wand weg)
  kanten(im) {
    const c = (this.kantenFeld ??= new Map()).get(im); if (c) return c;
    const { M, world: W } = this, m = M[im], R = 46, n = 2 * R + 1, x0 = Math.floor(m.x) - R, z0 = Math.floor(m.z) - R, F = new Uint8Array(n * n);
    const nah = []; for (let j = Math.max(0, im - FAR); j <= Math.min(M.length - 1, im + FAR); j += 4) nah.push(M[j]);
    const hoehe = (x, z) => { let h = m.y, d = 1e9; for (const q of nah) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; h = q.y; } } return h; };
    const fest = (x, z) => {
      let h = m.y, d = 1e9; for (const q of nah) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; h = q.y; } }
      const t = W.topAt(x, z, h + 0.5); return t > h + 1.1 || t < h - 1.2 || (t < h - 0.4 && this.ufer(x, z, h));
    };
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) F[b * n + a] = fest(x0 + a + 0.5, z0 + b + 0.5) ? 1 : 0;
    // Kleinkram (Kiosk, Baum, Kübel) zählt nicht als Haus
    const gross = new Uint8Array(n * n), war = new Uint8Array(n * n);
    for (let k = 0; k < n * n; k++) {
      if (!F[k] || war[k]) continue;
      const L = [k]; war[k] = 1;
      for (let q = 0; q < L.length; q++) { const a = L[q] % n, b = (L[q] / n) | 0; for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + e, B = b + f, j = B * n + A; if (A >= 0 && B >= 0 && A < n && B < n && F[j] && !war[j]) { war[j] = 1; L.push(j); } } }
      if (L.length >= 30) for (const q of L) gross[q] = 1;
    }
    const scheibe = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 12.3) scheibe.push([a, b]);
    const roh = [], anteil = new Float32Array(n * n).fill(1);
    for (let b = 4; b < n - 4; b++) for (let a = 4; a < n - 4; a++) {
      const k = b * n + a; if (!gross[k] || (gross[k - 1] && gross[k + 1] && gross[k - n] && gross[k + n])) continue;
      let z = 0, sa = 0, sb = 0; for (const [e, f] of scheibe) if (gross[k + f * n + e]) { z++; sa += e; sb += f; }
      const L = Math.hypot(sa, sb) || 1; anteil[k] = z / scheibe.length; roh.push({ k, a, b, ux: -sa / L, uz: -sb / L, f: anteil[k] });
    }
    const ecken = [], wand = [];
    for (const p of roh) {
      if (p.f > 0.5) { if ((p.a + p.b) % 3 === 0) wand.push({ x: x0 + p.a + 0.5, z: z0 + p.b + 0.5, ux: p.ux, uz: p.uz }); continue; }
      if (scheibe.some(([e, f]) => { const j = p.k + f * n + e; return anteil[j] < p.f || (anteil[j] === p.f && j < p.k); })) continue;
      // Spitze auf Viertelmeter genau
      let bx = x0 + p.a + 0.5, bz = z0 + p.b + 0.5, w = -1e9; const cx = bx, cz = bz;
      for (let e = -1.5; e <= 1.5; e += 0.25) for (let f = -1.5; f <= 1.5; f += 0.25) { const v = e * p.ux + f * p.uz; if (v > w && fest(cx + e, cz + f)) { w = v; bx = cx + e; bz = cz + f; } }
      ecken.push({ x: bx - p.ux * 0.2, z: bz - p.uz * 0.2, ux: p.ux, uz: p.uz, ecke: true });
    }
    const zelle = (x, z) => { const a = Math.floor(x) - x0, b = Math.floor(z) - z0; return a < 0 || b < 0 || a >= n || b >= n ? -1 : b * n + a; };
    // hängen zwei Punkte über höchstens 30 m Wand zusammen?
    const gleich = (p, q) => {
      const los = (v) => { for (const [e, f] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = zelle(v.x + e, v.z + f); if (k >= 0 && gross[k]) return k; } return -1; };
      const A = los(p), B = los(q); if (A < 0 || B < 0) return false; let L = [A]; const w = new Set(L);
      for (let t = 0; t < 30 && L.length; t++) { const N = []; for (const k of L) { if (k === B) return true; for (const j of [k - 1, k + 1, k - n, k + n]) if (gross[j] && !w.has(j)) { w.add(j); N.push(j); } } L = N; }
      return false;
    };
    // Böschung am Wasser, auch ihr flacher Rand neben dem Gehweg (der liegt 12 cm höher): Ecken davon zählen als Kante (weich)
    const nass = (x, z) => { for (let k = 0; k < 8; k++) for (const d of [4, 9, 14]) if (W.isWater(x + Math.cos(k * Math.PI / 4) * d, z + Math.sin(k * Math.PI / 4) * d)) return true; return false; };
    const U = new Uint8Array(n * n); let ufer = 0;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const x = x0 + a + 0.5, z = z0 + b + 0.5, k = b * n + a; if (!W.isWater(x, z) && !nass(x, z)) continue;
      const h = hoehe(x, z), t = W.topAt(x, z, h + 0.5); if (t < h + 0.07 && t > h - 9 && !W.isRoad(x, z, t + 0.3)) { U[k] = 1; ufer++; }
    }
    if (ufer > 40) {
      const an = new Float32Array(n * n).fill(1), kand = [];
      for (let b = 4; b < n - 4; b++) for (let a = 4; a < n - 4; a++) {
        const k = b * n + a; if (!U[k]) continue;
        let c = 0, sa = 0, sb = 0; for (const [e, f] of scheibe) { const j = k + f * n + e; if (U[j] || gross[j]) { c++; sa += e; sb += f; } }
        an[k] = c / scheibe.length; if (an[k] <= 0.5 && an[k] > 0.2) kand.push({ k, a, b, L: Math.hypot(sa, sb) || 1, sa, sb });
      }
      for (const p of kand) if (!scheibe.some(([e, f]) => { const j = p.k + f * n + e; return an[j] < an[p.k] || (an[j] === an[p.k] && j < p.k); })) ecken.push({ x: x0 + p.a + 0.5, z: z0 + p.b + 0.5, ux: -p.sa / p.L, uz: -p.sb / p.L, ecke: true, weich: true });
    }
    const weich = (x, z) => { const k = zelle(x, z); return k >= 0 && !!U[k]; };
    const haus = (x, z) => { const k = zelle(x, z); return k >= 0 && !!gross[k]; };
    const o = { ecken, wand, gleich, haus, weich }; this.kantenFeld.set(im, o); return o;
  }
  // „von Kante zu Kante, nicht in eine Wand“ (Julius, 2026-12-25): Kreisbogen genau von einer Hausecke (oder Uferecke) zur anderen.
  // Gibt es auf einer Seite keine Ecke (Fassade läuft durch), darf dort ein Punkt der Fassade ran, möglichst flach.
  vonKante(im, dreh, sg, nx, nz, tx, tz, solide, dicht, E) {
    const { M } = this, m = M[im], w = sg < 0 ? this.l[im] : this.r[im], K = this.kanten(im), W = this.world;
    const quer = (p) => (p.x - m.x) * tx + (p.z - m.z) * tz, teil = (L) => [L.filter((p) => quer(p) < -3), L.filter((p) => quer(p) > 3)];
    const [eA, eB] = teil(K.ecken), [wA, wB] = teil(K.wand);
    for (const [LA, LB] of E ? [[eA, [E[1]]], [[E[0]], eB]] : [[eA, eB], [eA, wB], [wA, eB], [wA, wB]]) {
      const wahl = [];
      for (const a of LA) for (const b of LB) {
        const c = Math.hypot(b.x - a.x, b.z - a.z); if (c < 10 || c > 75) continue;
        let px = -(b.z - a.z) / c, pz = (b.x - a.x) / c; if (px * nx + pz * nz < 0) { px = -px; pz = -pz; }
        if (px * nx + pz * nz < 0.5) continue;   // Sehne steht zu schief zur Kurve
        const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, ex = (b.x - a.x) / c, ez = (b.z - a.z) / c;
        for (const f of [1.5, 1.3, 1.15, 1, 0.85, 0.7, 0.55, 0.4, 0.25]) {
          const phi = Math.min(2.7, dreh * f), R = c / 2 / Math.sin(phi / 2), D = R * Math.cos(phi / 2);
          const ort = (v) => { const q = v * phi / 2, e = Math.sin(q) * R, h = Math.cos(q) * R - D; return [mx + ex * e + px * h, mz + ez * e + pz * h]; };
          // Scheitel hinter der Strecke?
          const [sx, sz] = ort(0), o = (sx - m.x) * nx + (sz - m.z) * nz - w; if (o < 0.5 || o > 13) continue;
          const len = R * phi, N = Math.ceil(len / 2); let gut = true;
          for (let k = 1; k < N && gut; k++) { const [x, z] = ort(k / N * 2 - 1); if (this.aufStrecke(x, z, m.y)) gut = false; }
          if (!gut) continue;
          const winkel = (p, v) => { if (p.ecke) return 0; const q = v * phi / 2, dx = ex * Math.cos(q) - px * Math.sin(q), dz = ez * Math.cos(q) - pz * Math.sin(q); return 8 + Math.abs(dx * p.ux + dz * p.uz) * 14; };
          wahl.push({ preis: len * 0.35 + Math.abs(dreh - phi) * 14 + Math.max(0, 14 - R) * 2 + Math.abs(o - RAUM) * 0.5 + winkel(a, -1) + winkel(b, 1) + [a, b].reduce((s, e) => s + (!e.weich && K.ecken.some((q) => q.weich && Math.hypot(q.x - e.x, q.z - e.z) < 12) ? 10 : 0), 0), ort, len, a, b, x: sx, z: sz, R });
        }
      }
      wahl.sort((p, q) => p.preis - q.preis);
      let probe = 0;
      for (const c of wahl) {
        const N = Math.ceil(c.len / 0.5), P = []; let h = m.y, gut = true, klein = 0;
        // Höhe vom Scheitel zu beiden Enden mitnehmen
        const halb = N >> 1, lauf = (se) => {
          const L = []; let y = m.y;
          for (let k = 1; k <= (se < 0 ? halb : N - halb) && gut; k++) {
            const i = halb + se * k, [x, z] = c.ort(i / N * 2 - 1), rest = (se < 0 ? i : N - i) * 0.5, t = W.topAt(x, z, y + 0.5);
            if (this.dist(x, z, im - FAR + 1, im + FAR - 1, y) < PUSH) { gut = false; break; }
            if (rest > 2.2 && ((se < 0 ? c.a : c.b).weich && K.weich(x, z) || K.haus(x, z) || this.ufer(x, z, y))) gut = false;
            else if (Math.abs(t - y) < 1.1) y = t;
            else if (rest > 2.2 && ++klein > 8) gut = false;
            L.push({ x, z, y });
          }
          return L;
        };
        const A = lauf(-1), B = gut ? lauf(1) : []; if (!gut) continue;
        const [x, z] = c.ort(halb / N * 2 - 1); h = W.topAt(x, z, m.y + 0.5);
        const q = { ...c, x, z, y: Math.abs(h - m.y) < 1.1 ? h : m.y, A: { pts: A }, B: { pts: B } };
        if (dicht(q)) return q;
        // Bogen endet an der Böschung: ihr flacher Rand bleibt befahrbar, also am Rand entlang bis zur nächsten Mauer oder Kante schließen
        for (const [e, S] of [[c.a, A], [c.b, B]]) {
          if (!e.weich) continue;
          const L = [...K.ecken.filter((p) => !p.weich), ...K.wand].map((p) => ({ p, d: Math.hypot(p.x - e.x, p.z - e.z) })).filter((v) => v.d > 1 && v.d < 14).sort((v, w) => v.d - (v.p.ecke ? 2 : 0) - w.d + (w.p.ecke ? 2 : 0)).slice(0, 8), n0 = S.length, y = S[n0 - 1]?.y ?? m.y; let zu = false;
          for (const { p, d } of L) {
            let frei = true;
            for (let l = 0.5; l <= d; l += 0.5) { const X = e.x + (p.x - e.x) * l / d, Z = e.z + (p.z - e.z) * l / d; if (this.aufStrecke(X, Z, y) || this.dist(X, Z, im - FAR + 1, im + FAR - 1, y) < PUSH) { frei = false; break; } const t = W.topAt(X, Z, y + 0.5); S.push({ x: X, z: Z, y: Math.abs(t - y) < 1.1 ? t : y }); }
            if (frei && dicht(q)) { zu = true; break; }
            S.length = n0;
          }
          if (zu) return q;
        }
        if (++probe > 60) break;
      }
    }
    return null;
  }
  // Bande ohne Kreisbogen: Ende an derselben Wand entlang bis zur Hauskante ziehen, die der Strecke am nächsten liegt
  anKante(P, sg, zA, zB, knick = 0.35) {
    const W = this.world, solide = (x, z, y) => { const t = W.topAt(x, z, y + 0.5); return t > y + 1.1 || t < y - 1.2; };
    const offen = (Q, z) => this.umfahrbar({ x: 1e5, z: 1e5, kette: true, A: { pts: Q }, B: { pts: [] } }, this.M[(z.a + z.b) >> 1], 0, 0, solide, z.feld ??= new Map(), z.ziele ??= this.strassen(z, sg));
    for (const [z, um] of [[zA, false], [zB, true]]) {
      if (um) P = P.slice().reverse();
      const e = P[0], K = this.kanten((z.a + z.b) >> 1), schon = K.ecken.some((k) => Math.hypot(k.x - e.x, k.z - e.z) < 1.2), v0 = Math.max(P.findIndex((p) => !p.quer), Math.min(16, P.length >> 2)), im = (z.a + z.b) >> 1;
      let haken = false;   // knickt die Bande kurz vor der Wand scharf ab?
      for (let q = 2; q < Math.min(P.length - 13, v0 + 24) && !haken; q += 2) { const a = P[q], b = P[q + 6], c = P[q + 12]; haken = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z) < 0.4 * Math.hypot(b.x - a.x, b.z - a.z) * Math.hypot(c.x - b.x, c.z - b.z); }
      if ((!schon || haken) && v0 > 1 && Math.hypot(P[v0].x - e.x, P[v0].z - e.z) < 60) {
        const wahl = [];
        for (let v = Math.max(1, v0 - 90); v < Math.min(P.length - 13, v0 + 90); v += 4) for (const k of K.ecken) {
          const s = P[v], w = P[v + 12];
          if ((s.x - k.x) * (w.x - s.x) + (s.z - k.z) * (w.z - s.z) < knick * Math.hypot(s.x - k.x, s.z - k.z) * Math.hypot(w.x - s.x, w.z - s.z)) continue;   // kein Zacken
          const d = Math.hypot(k.x - e.x, k.z - e.z), L = Math.hypot(k.x - s.x, k.z - s.z); if ((d < 0.6 && !haken) || d > 22 || L < 2 || L > 45) continue;
          let frei = true;
          for (let l = 0.5; l < L - 1.5 && frei; l += 0.5) { const x = s.x + (k.x - s.x) * l / L, zz = s.z + (k.z - s.z) * l / L, t = this.world.topAt(x, zz, s.y + 0.5); if (Math.abs(t - s.y) > 1.1 || this.aufStrecke(x, zz, s.y) || this.dist(x, zz, im - FAR + 1, im + FAR - 1, s.y) < PUSH - 0.05) frei = false; }
          const cos = ((s.x - k.x) * (w.x - s.x) + (s.z - k.z) * (w.z - s.z)) / (L * Math.hypot(w.x - s.x, w.z - s.z));
          if (frei && K.gleich(e, k)) wahl.push({ preis: L * 0.6 + d * 0.5 + (1 - cos) * 40, k, L, s, v });
        }
        wahl.sort((p, q) => p.preis - q.preis);
        const vorher = wahl.length && offen(P, z);
        for (const best of wahl.slice(0, 12)) {
          const { k, L, s, v } = best, n = Math.max(2, Math.ceil(L / 0.5)), neu = [];
          for (let j = 0; j < n; j++) { const x = k.x + (s.x - k.x) * j / n, zz = k.z + (s.z - k.z) * j / n, t = this.world.topAt(x, zz, s.y + 0.5); neu.push({ ...s, x, z: zz, y: Math.abs(t - s.y) < 1.1 ? t : s.y, quer: true }); }
          const Q = [...neu, ...P.slice(v)]; if (!vorher && offen(Q, z)) continue;
          P = Q; break;
        }
      }
      if (um) P.reverse();
    }
    return P;
  }
  // Kommt ein Auto von der Strecke bei m hinter den Bogen c, ohne mehr als 90 m Weg (längs + quer gezählt)?
  umfahrbar(c, m, nx, nz, solide, feld, ziele) {
    const W = this.world, zelle = (x, z) => Math.floor(x) * 8192 + Math.floor(z), wand = new Set();
    // die äußersten Punkte zählen nicht mit: das Ende muss an der Wand dicht sein, nicht knapp davor
    for (const p of [...c.A.pts.slice(c.kette ? 1 : 0, -1), c, ...c.B.pts.slice(0, -1)]) for (const d of [0, -0.5, 0.5]) { wand.add(zelle(p.x + d, p.z)); wand.add(zelle(p.x, p.z + d)); }
    const zx = Math.floor(c.x + nx * 3), zz = Math.floor(c.z + nz * 3), sx = Math.floor(m.x), sz = Math.floor(m.z), war = new Set([zelle(sx, sz)]);
    let rand = [[sx, sz, m.y]];
    for (let weg = 0; weg < 100 && rand.length; weg++) {
      const neu = [];
      for (const [x, z, y] of rand) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const px = x + a, pz = z + b, k = px * 8192 + pz; if (war.has(k)) continue; war.add(k); if (wand.has(k)) continue;
        let h = feld.get(k);
        if (h === undefined) {
          const X = px + 0.5, Z = pz + 0.5, t = W.topAt(X, Z, y + 0.5);
          h = Math.abs(t - y) > 1.1 || this.ufer(X, Z, y) || [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]].some(([e, f]) => solide(X + e, Z + f, t)) ? null : t;   // Auto ist gut 1,6 m breit; bei 1-m-Raster etwas vorsichtiger
          feld.set(k, h);
        }
        if (h === null) continue;
        if (Math.abs(px - zx) + Math.abs(pz - zz) <= 1 || ziele.has(k)) return true;
        neu.push([px, pz, h]);
      }
      rand = neu;
    }
    return false;
  }
  // Kette P als glattes Band spannen (Julius, 2026-12-25): Enden bleiben an der Hauswand, dazwischen zieht sie sich straff und
  // läuft gerade; rund ist sie nur in der Kurve selbst, dort RAUM Meter hinter dem Streckenrand. Sie weicht nur Häusern (Abstand 0,8 m) und der Strecke aus.
  spannen(P, sg) {
    const W = this.world, H = 2, cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z));
    const total = cum[cum.length - 1], n = Math.round(total / H); if (n < 4) return P;
    const Q = []; for (let k = 0, h = 1; k <= n; k++) { const t = total * k / n; while (h < P.length - 1 && cum[h] < t) h++; const f = Math.max(0, Math.min(1, (t - cum[h - 1]) / Math.max(1e-6, cum[h] - cum[h - 1]))), a = P[h - 1], b = P[h]; Q.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, i: a.i + (b.i - a.i) * f, quer: !!(a.quer && b.quer) }); }
    // fest = Haus, Mauer, Abgrund, Wasser oder ein anderer Durchgang der Strecke; je Halbmeterfeld gemerkt
    const merk = new Map(), fest = (x, z, y) => {
      const k = Math.floor(x * 2) * 16384 + Math.floor(z * 2); let v = merk.get(k);
      if (v === undefined) { const t = W.topAt(x, z, y + 0.5); v = this.ufer(x, z, y) || t > y + 1.1 || t < y - 1.2 || !!(W.isWater?.(x, z) && t < y + 0.5 && !W.isRoad(x, z, y + 0.3)); merk.set(k, v); }
      return v;
    };
    const eng = (x, z, y) => fest(x, z, y) || fest(x + 0.8, z, y) || fest(x - 0.8, z, y) || fest(x, z + 0.8, y) || fest(x, z - 0.8, y);
    const rand = (q, x, z) => this.dist(x, z, Math.round(q.i) - FAR + 1, Math.round(q.i) + FAR - 1, q.y);
    // Auslauf: voll in der Kurve, zu den Abschlüssen hin auf null
    let erste = Q.findIndex((q) => !q.quer), letzte = Q.findLastIndex((q) => !q.quer); if (erste < 0) { erste = n; letzte = 0; }   // davor und danach: Abschlüsse, dazwischen quer: Insel
    for (const q of Q) { q.frei = !eng(q.x, q.z, q.y); q.drin = this.aufStrecke(q.x, q.z, q.y); q.max = Math.max(WEIT, rand(q, q.x, q.z)); }
    Q.forEach((q, k) => { q.ab = PUSH + Math.max(0, Math.min(RAUM, (Math.min(k - erste, letzte - k) * H - 4) * 0.35)); });
    // Kreisverkehr (Verbindung tief über die Insel): dort bleibt die Bande, wo sie ist, sonst rutscht sie von der Insel herunter
    if (Q.some((q, k) => k > erste && k < letzte && q.quer && rand(q, q.x, q.z) > 2.5)) for (let k = erste; k <= letzte; k++) Q[k].insel = true;
    for (let it = 0; it < 700; it++) {
      for (let k = 1; k < n; k++) {
        if (Q[k].insel) continue;
        const a = Q[k - 1], q = Q[k], b = Q[k + 1], ab = q.ab;
        let x = q.x + ((a.x + b.x) / 2 - q.x) * 0.9, z = q.z + ((a.z + b.z) / 2 - q.z) * 0.9;
        const o = rand(q, x, z);
        if (o < ab) {   // zurück an den Streckenrand
          const m = this.M[this.j], w = Math.hypot(x - m.x, z - m.z) || 1; x += (x - m.x) / w * Math.min(0.5, ab - o); z += (z - m.z) / w * Math.min(0.5, ab - o);
        } else if (o > q.max && o < 40) {   // zu weit draußen
          const m = this.M[this.j], w = Math.hypot(x - m.x, z - m.z) || 1; x -= (x - m.x) / w * (o - q.max); z -= (z - m.z) / w * (o - q.max);
        }
        if (!q.drin && this.aufStrecke(x, z, q.y) && rand(q, x, z) > PUSH + 0.5) continue;   // anderer Durchgang
        if (k < 3 || k > n - 3 ? fest(x, z, q.y) : eng(x, z, q.y)) { if (q.frei) continue; } else q.frei = true;
        const t = W.topAt(x, z, q.y + 0.5); if (Math.abs(t - q.y) < 1.1) q.y = t;
        q.x = x; q.z = z;
      }
    }
    // fein abtasten (Catmull-Rom), damit die Bande rund läuft
    const out = [], c = (p, q, r, s, t) => q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
    for (let k = 0; k < n; k++) for (let u = 0; u < 8; u++) {
      const a = Q[Math.max(0, k - 1)], b = Q[k], d = Q[k + 1], e = Q[Math.min(n, k + 2)], t = u / 8, x = c(a.x, b.x, d.x, e.x, t), z = c(a.z, b.z, d.z, e.z, t), y0 = b.y + (d.y - b.y) * t, y = W.topAt(x, z, y0 + 0.5);
      out.push({ x, z, y: Math.abs(y - y0) < 0.6 ? y : y0, i: Math.round(b.i + (d.i - b.i) * t), quer: b.quer && d.quer, nx: 0, nz: 0 });
    }
    out.push({ ...Q[n], i: Math.round(Q[n].i), nx: 0, nz: 0 });
    return out;
  }
  // gerade Verbindung vom Ende der Bande A zum Anfang der Bande B (über die Insel eines Kreisverkehrs oder an einer kurzen Geraden
  // entlang), wenn sie die Strecke nicht schneidet und kürzer ist als zwei Abschlüsse; sonst null
  insel(A, B) {
    const p = A.c[A.c.findLastIndex((q) => q.i <= A.zone.b)], q = B.c[B.c.findIndex((o) => o.i >= B.zone.a)]; if (!p || !q || B.zone.a <= A.zone.b) return null;
    const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(L * 4), W = this.world, weg = [];
    if (L > 130 || Math.abs(p.y - q.y) > 1 + L * 0.06 || (A.B.fest && B.A.fest && A.B.preis + B.A.preis < L + 12)) return null;
    for (let k = 1; k < n; k++) {
      const x = p.x + (q.x - p.x) * k / n, z = p.z + (q.z - p.z) * k / n, y0 = p.y + (q.y - p.y) * k / n, t = W.topAt(x, z, y0 + 0.5);
      if (k > 4 && k < n - 4 && this.dist(x, z, p.i - FAR + 1, q.i + FAR - 1, y0) < -0.1) return null;
      weg.push({ x, z, y: Math.abs(t - y0) < 0.8 ? t : y0, i: Math.round(p.i + (q.i - p.i) * k / n), quer: true, nx: p.nx, nz: p.nz });
    }
    return weg;
  }
  // Ende der Kette c schließen (dir −1 = Anfang, 1 = Ende): im Bogen nach außen, bis ein Haus, eine Mauer oder ein Abgrund kommt.
  // Findet sich dort nichts, läuft die Bande erst bis zu SUCH Meter weiter an der Strecke entlang. Der kürzeste Weg gewinnt.
  abschluss(c, grenze, dir) {
    const W = this.world, zu = (x, z, y) => { const t = W.topAt(x, z, y + 0.5); return t > y + 1.1 || t < y - 1.2 || (W.isWater?.(x, z) && t < y + 0.5 && !W.isRoad(x, z, y + 0.3)); };
    const nahe = masten(W).filter((m) => Math.abs(m.x - c[0].x) < 200 && Math.abs(m.z - c[0].z) < 200);
    let k0 = dir < 0 ? c.findIndex((p) => p.i >= grenze) : c.findLastIndex((p) => p.i <= grenze); if (k0 < 0) k0 = dir < 0 ? 0 : c.length - 1;
    let best = null, not = null;
    for (let k = k0; k >= 0 && k < c.length; k += dir * 4) {
      const p = c[k], v = c[Math.max(0, Math.min(c.length - 1, k - dir * 6))], L = Math.hypot(p.x - v.x, p.z - v.z), extra = Math.abs(k - k0) / 4;
      if (L < 0.3) continue;
      if (best && extra > best.preis) break;
      const m0 = this.M[c[k0].i], m1 = this.M[p.i]; if (k !== k0 && m0.dx * m1.dx + m0.dz * m1.dz < 0.8) break;   // nicht bis in die nächste Ecke hinein
      const tx = (p.x - v.x) / L, tz = (p.z - v.z) / L; if (k !== k0 && (tx * m0.dx + tz * m0.dz) * dir < 0.8) break;
      const s = tx * p.nz - tz * p.nx > 0 ? 1 : -1, ox = -tz * s, oz = tx * s;   // längs und quer nach außen
      const tief = this.others(p.x, p.z, p.y, p.i, -1).length > 0;   // Ende liegt mitten in einem anderen Durchgang
      for (const grad of [50, 65, 80, 35, 100]) {
        const weg = []; let x = p.x, z = p.z, y = p.y, fest = false, frei = !tief, preis = extra + (grad === 50 ? 0 : grad > 90 ? 4 : 1);
        for (let len = 0.5; len <= QUER; len += 0.5) {
          const w = Math.min(1, len / 3) * grad * Math.PI / 180, hx = tx * Math.cos(w) + ox * Math.sin(w), hz = tz * Math.cos(w) + oz * Math.sin(w);
          if (best && preis + len > best.preis) break;
          x += hx * 0.5; z += hz * 0.5;
          const drin = this.aufStrecke(x, z, y); if (!drin) frei = true; else if (frei && len > 2) break;   // käme (wieder) auf die Strecke, egal in welchem Durchgang
          const q = { x, z, y, i: p.i, quer: true, nx: p.nx, nz: p.nz };
          if (this.ufer(x, z, p.y)) { fest = true; preis += len; break; }
          if (zu(x, z, y)) {
            // Haus oder nur Kiosk, Baum, Kübel? 1 bis 9 m dahinter muss das meiste fest sein
            let voll = 0; for (const v of [1, 3, 5, 7, 9]) for (const q of [-5, 0, 5]) if (zu(x + hx * v - hz * q, z + hz * v + hx * q, y)) voll++;
            if (voll >= 10) { weg.push(q); fest = true; preis += len; break; }
            preis += 1.5;   // einzelnes Hindernis: lieber daneben vorbei
          } else { const t = W.topAt(x, z, y + 0.5); if (Math.abs(t - y) < 1.1) y = q.y = t; }
          weg.push(q);
        }
        if (fest) for (const m of nahe) if (Math.abs(m.y - p.y) < 3 && weg.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < 0.55)) preis += 4;
        if (fest) { if (!best || preis < best.preis) best = { k, weg, fest, preis }; }
        else if (k === k0 && (!not || weg.length > not.weg.length)) not = { k, weg, fest };
      }
    }
    if (!best && not) not.weg.length = Math.min(not.weg.length, FREI * 2);
    return best || not || { k: k0, weg: [], fest: false };
  }
  // Kurven der Fahrbahn-Mitte: Stücke mit Radius unter 40 m und mindestens 30° Richtungsänderung (sg + = rechts)
  turns() {
    const { M } = this, n = M.length, out = []; let t = null;
    const end = () => { if (t && Math.abs(t.ang) > 0.52) out.push(t); t = null; };
    for (let i = 1; i < n; i++) {
      const a = M[Math.max(0, i - 4)], b = M[Math.min(n - 1, i + 4)], k = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz) / 8;
      if (Math.abs(k) < 1 / 40 || (t && Math.sign(k) !== t.sg)) end();
      if (Math.abs(k) >= 1 / 40) { t ||= { i0: i, sg: Math.sign(k), ang: 0 }; t.i1 = i; t.ang += k; }
    }
    end();
    return out;
  }

  // ---------------------------------------------------------------- Anzeige
  build(scene) {
    this.group = new THREE.Group(); this.parts = [];
    const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), mat = new THREE.Matrix4(), col = new THREE.Color();
    for (const [kind, list] of Object.entries(this.items)) {
      const groups = new Map();
      for (const it of list) {
        const key = [Math.floor(it.i / CHUNK), ...it.alt.map((j) => Math.round(j / 8))].join('_');
        if (!groups.has(key)) groups.set(key, []); groups.get(key).push(it);
      }
      const geos = models()[kind];
      for (const g of groups.values()) {
        const mean = (f) => g.reduce((s, it) => s + f(it), 0) / g.length;
        const part = { i: mean((it) => it.i), alt: g[0].alt.map((_, k) => mean((it) => it.alt[k] ?? 1e6)), mesh: new THREE.Group() };
        for (const [mk, geo] of Object.entries(geos)) {
          const im = new THREE.InstancedMesh(geo, MATERIALS[mk], g.length);
          g.forEach((it, k) => {
            if (kind !== 'wall' && kind !== 'arrow') {
              mat.makeRotationY((Math.floor(it.x * 7 + it.z * 13) % 4) * Math.PI / 2).setPosition(it.x, it.y, it.z);
              const c = (Math.floor(it.x * 1.43) + Math.floor(it.z * 1.43)) % 4; im.setColorAt(k, col.setHex(c === 0 ? 0xd9d6cf : c === 2 ? 0xb3261c : 0x26262a));
            } else {
              const L = Math.hypot(it.dx, it.dy, it.dz) || 1;
              X.set(it.dx / L, it.dy / L, it.dz / L); Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X);
              mat.makeBasis(X.clone().multiplyScalar(kind === 'wall' ? L / MOD : 1), Y, Z).setPosition(it.x, it.y, it.z);
            }
            im.setMatrixAt(k, mat);
          });
          im.castShadow = mk === 'solid'; im.receiveShadow = mk === 'solid';
          im.computeBoundingSphere();
          part.mesh.add(im);
        }
        part.mesh.visible = false; this.group.add(part.mesh); this.parts.push(part);
      }
    }
    scene.add(this.group); this.scene = scene;
    return this;
  }
  // idx = Streckenmeter des Spielers: nur die Umgebung zeigen, an Kreuzungen der Strecke mit sich selbst nur diesen Durchgang
  show(idx) {
    const i = idx + this.E;
    if (Math.abs(i - (this.shown ?? -99)) < 2) return; this.shown = i;
    for (const p of this.parts) {
      const d = p.i - i, a = Math.abs(d);
      p.mesh.visible = d > -SEE[0] && d < SEE[1] && p.alt.every((j) => Math.abs(j - i) >= a);
    }
  }
  // Fußgänger: steht (x, z) an einem Abschluss über den Gehweg?
  nah(x, z, idx) {
    const i = idx + this.E;
    return this.quer.some((w) => w.i > i - 80 && w.i < i + 260 && Math.abs(w.x - x) < 1.6 && Math.abs(w.z - z) < 1.6);
  }
  // Auto an der Bande halten; idx = sein Streckenmeter. Glatte Bande: man rutscht daran entlang.
  // Gerechnet wird mit den Elementen selbst. Die Seite kommt aus der Lage beim letzten Aufruf, darum kein Durchtunneln.
  collide(car, idx) {
    const i = idx + this.E, near = [];
    for (const w of this.items.wall) {
      const d = w.i - i, weit = w.quer ? 110 : 45; if (d < -weit || d > weit || Math.abs(w.x - car.x) > 9 || Math.abs(w.z - car.z) > 9 || Math.abs(w.y - car.y) > 4) continue;
      if (w.alt.length && !w.alt.every((j) => Math.abs(j - i) >= Math.abs(d))) continue;   // gehört gerade zu einem anderen Durchgang
      near.push(w);
    }
    // neu aufgestellt (Sprung über 5 m): Seite aus der jetzigen Lage
    const alt = car.bandeVor, vor = alt && Math.hypot(alt.x - car.x, alt.z - car.z) < 5 ? alt : { x: car.x, z: car.z };
    const merken = () => { car.bandeVor = { x: car.x, z: car.z }; };
    if (!near.length) { merken(); return 0; }
    // nächstes Element je Kette: { w, off (> 0 = hinter der Bande), t }
    const naechstes = (x, z) => {
      const o = new Map();
      for (const w of near) {
        const L = (w.len ||= Math.hypot(w.dx, w.dz) || 1), ux = w.dx / L, uz = w.dz / L, px = x - w.x, pz = z - w.z, t = px * ux + pz * uz;
        const q = -uz * w.nx + ux * w.nz > 0 ? 1 : -1, off = (-uz * px + ux * pz) * q, d = Math.hypot(Math.max(0, Math.abs(t) - L / 2), off), b = o.get(w.kette);
        if (!b || d < b.d - 1e-6) o.set(w.kette, { w, off, d, t: Math.abs(t) - L / 2, nx: -uz * q, nz: ux * q });
      }
      return o;
    };
    const seite = naechstes(vor.x, vor.z);
    let hit = 0;
    for (let it = 0; it < 3; it++) {
      const B = carBody(car), s = Math.sin(B.h), c = Math.cos(B.h); let best = null;
      for (const [f, q] of ECKEN) {
        const px = B.x + s * B.hl * f + c * B.hw * q, pz = B.z + c * B.hl * f - s * B.hw * q;
        for (const [kette, e] of naechstes(px, pz)) {
          if (e.t > 0.5) continue;   // neben dem Ende der Bande
          const aus = seite.get(kette).off > 0, depth = aus ? (e.w.reif ? REIF : DICK) - e.off : e.off + DICK, r = aus ? 1 : -1;
          if (depth > 0 && depth < 4 && (!best || depth > best.depth)) best = { depth, nx: e.nx * r, nz: e.nz * r, px, pz };
        }
      }
      if (!best) break;
      const v0x = B.vx, v0z = B.vz, w0 = B.w;
      // steckt das Auto schon halb in der Bande, wird es sanft zur Seite geschoben statt versetzt
      const weg = Math.min(best.depth + 0.002, 0.12 + Math.max(0, -(v0x * best.nx + v0z * best.nz)) * 0.06);
      resolve({ x: 0, z: 0, m: Infinity, I: Infinity, vx: 0, vz: 0, w: 0 }, B, { ...best, depth: 0 }, 0.15, 0.08, false);
      B.w = w0 + (B.w - w0) * WEICH;   // Bande gibt nach: der Stoß verdreht das Auto nur wenig
      B.x += best.nx * weg; B.z += best.nz * weg;
      writeCar(car, B);
      hit = Math.max(hit, Math.hypot(B.vx - v0x, B.vz - v0z));
    }
    merken();
    if (hit > 0.5) knock(car, hit);
    return hit;
  }
  dispose() {
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse((o) => o.isInstancedMesh && o.dispose());   // Formen bleiben für das nächste Rennen
    this.group = null; this.parts = [];
  }
}

// ---------------------------------------------------------------- Formen (16 Voxel/m), lokal x = Fahrtrichtung
let MODELS = null;
function models() {
  if (MODELS) return MODELS;
  // Bande: 2 m lang, 94 cm hoch, unten breit; je 1 m rot und weiß, unten Öffnungen für den Stapler
  const w = new VoxGrid(32, 16, 8);
  for (let x = 0; x < 32; x++) for (let y = 0; y < 16; y++) for (let z = 0; z < 8; z++) {
    const in_ = y < 4 ? 0 : y < 6 ? 1 : 2; if (z < in_ || z > 7 - in_) continue;
    if (y > 0 && y < 3 && ((x > 5 && x < 11) || (x > 20 && x < 26))) continue;
    w.set(x, y, z, y === 15 ? (x % 16 === 7 || x % 16 === 8 ? 4 : 3) : x < 16 ? 1 : 2);   // oben je Meter ein leuchtender Reflektor
  }
  // Pfeil: Winkel ohne Schaft, 2,2 m hoch, leuchtet; dunkler Rand und zwei Stützen bis auf die Bande
  const A = 36, a = new VoxGrid(30, A + 15, 4);
  const arm = (x, y, pad) => { const h = Math.abs(y - (A - 1) / 2), e = 27.5 - h; return x >= e - 8 - pad && x <= e + pad; };
  for (let y = 0; y < A; y++) for (let x = 0; x < 30; x++) {
    if (arm(x, y, 0)) { a.set(x, y + 15, 0, 1); a.set(x, y + 15, 3, 1); a.set(x, y + 15, 1, 1); a.set(x, y + 15, 2, 1); }
    else if (arm(x, y, 1)) { a.set(x, y + 15, 1, 2); a.set(x, y + 15, 2, 2); }
  }
  for (const x of [5, 6]) for (let y = 13; y < 18 && !a.get(x, y, 1); y++) for (const z of [1, 2]) a.set(x, y, z, 2);                          // Stütze unterer Strich
  for (const x of [15, 16]) for (let y = 13; y < 15 + A && !a.get(x, y, 1); y++) for (const z of [1, 2]) a.set(x, y, z, 2);
  // Reifenstapel: vorn fünf, hinten sieben Reifen (über die Bande hinaus zu sehen), Schultern gerundet, oben offen
  const stapel = (n) => {
  const H = n * 4, t = new VoxGrid(11, H, 11);
  for (let y = 0; y < H; y++) for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) {
    const d = Math.hypot(x - 5, z - 5), q = y % 4;
    if (d <= (q === 0 || q === 3 ? 4.6 : 5.4) && !(y > H - 5 && d < 2.6)) t.set(x, y, z, 1);
  }
  return t.greedy([, { color: 0xffffff, jitter: 0.12 }], VOX, [-5.5 * VOX, 0, -5.5 * VOX]);
  };
  const RED = { color: 0xd0281c }, WHITE = { color: 0xf0eee8 };
  return (MODELS = {
    wall: w.greedy([, RED, WHITE, { color: 0x3a3a3e }, { color: 0xffa01e, group: 'lamp', jitter: 0 }], VOX, [-1, -0.06, -4 * VOX]),
    arrow: a.greedy([, { color: 0xff6a00, group: 'lamp', jitter: 0 }, { color: 0x202024 }], VOX, [-15 * VOX, -0.06, -2 * VOX]),
    tire: stapel(5), tireH: stapel(7),
  });
}

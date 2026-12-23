// Absperrung der Straßenrennen (Julius, 2026-12-23): steht nur während des Rennens
// und nur in den Kurven (zu[i]); Geraden sind an den Seiten offen, dort gibt es auch keine Kollision.
//   Bande     rot-weiße Leitwand an beiden Rändern der Kurve, auch quer vor Seitenstraßen in der Kurve
//   Pfeile    leuchtende Winkel (nur die zwei Striche, kein Schaft) auf der Bande am äußeren Kurvenrand, in Fahrtrichtung
//   Reifen    Stapel hinter der Bande überall dort, wo die Straße weiterginge
// Die Grenze ist ein Schlauch um die Fahrbahn-Mitte der Rennlinie (rennlinie.js): links al[i], rechts ar[i] Meter.
// Kollision rechnet mit demselben Schlauch (kein Durchtunneln). Kreuzt sich die Strecke selbst, gilt für jedes Auto
// nur das Stück um seine eigene Position; angezeigt wird das Stück des Spielers.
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
const VOR = 14, NACH = 24;   // Verlängerung vor dem Start und hinter dem Ziel
const KURVE = [10, 8];   // so viele Meter vor und nach der Kurve steht die Bande schon bzw. noch
const DICK = 0.5, REIF = 1.7;   // Außenseite der Bande bzw. der Reifen hinter der Streckengrenze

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
    // Streckenmeter mit Absperrung: nur die Kurven
    this.zu = new Uint8Array(this.M.length);
    for (const t of this.turns()) this.zu.fill(1, Math.max(0, t.i0 - KURVE[0]), t.i1 + KURVE[1] + 1);
    for (let i = 0, z = -99; i < this.zu.length; i++) if (this.zu[i]) { if (i - z < 12) this.zu.fill(1, z, i); z = i; }   // Kurve direkt an Kurve: kein Loch dazwischen
    this.reif = new Uint8Array(this.M.length);   // Bit 1/2: hinter der linken/rechten Bande stehen Reifen
    const plan = this.plan();
    this.stats = { bande: plan.wall.length, pfeile: plan.arrow.length, reifen: plan.tire.length + plan.tireH.length };
    this.items = plan;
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
    for (let j = Math.max(0, a); j <= Math.min(M.length - 1, b); j++) {
      const m = M[j]; if (y !== undefined && Math.abs(m.y - y) > 3) continue;
      const dx = x - m.x, dz = z - m.z;
      if (dx > 24 || dx < -24 || dz > 24 || dz < -24) continue;
      const d = Math.hypot(dx, dz) - (dz * m.dx - dx * m.dz > 0 ? r[j] : l[j]);
      if (d < best) { best = d; this.j = j; }
    }
    return best;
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
    const { M, l, r, world: W } = this, n = M.length, wall = [], arrow = [], tire = [];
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
      // glätten (Enden bleiben), Weg aufsummieren
      P = P.map((p, k) => { const w = Math.min(6, k, P.length - 1 - k); let x = 0, z = 0, y = 0; for (let q = k - w; q <= k + w; q++) { x += P[q].x; z += P[q].z; y += P[q].y; } const c = 2 * w + 1; return { ...p, x: x / c, z: z / c, y: y / c }; });
      const cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z));
      const total = cum[cum.length - 1]; if (total < 0.4) return;
      let h = 1;
      const at = (s) => {
        while (h > 1 && cum[h - 1] > s) h--; while (h < P.length - 1 && cum[h] < s) h++;
        const a = P[h - 1], b = P[h], t = Math.max(0, Math.min(1, (s - cum[h - 1]) / Math.max(1e-6, cum[h] - cum[h - 1]))), f = (k) => a[k] + (b[k] - a[k]) * t;
        const L = Math.hypot(f('nx'), f('nz')) || 1;
        return { x: f('x'), z: f('z'), y: f('y'), i: t < 0.5 ? a.i : b.i, nx: f('nx') / L, nz: f('nz') / L };
      };
      const N = Math.max(1, Math.round(total / MOD));
      let a = at(0);
      for (let k = 1; k <= N; k++) {
        const b = at(total * k / N), c = at(total * (k - 0.5) / N);
        wall.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, dx: b.x - a.x, dy: b.y - a.y, dz: b.z - a.z, i: c.i, alt: this.others(c.x, c.z, c.y, c.i, 0.6) });
        a = b;
      }
      // Reifen: zwei Reihen hinter der Bande, wo dort Fahrbahn weitergeht
      // (weit genug offen, schmale Reste neben der Bande bleiben leer; Lücken bis 9 m dazwischen werden gefüllt)
      const offen = []; for (let s = 0.35; s < total; s += 0.1) { const p = at(s); offen.push(fahrbahn(W, p.x + p.nx * 2.2, p.z + p.nz * 2.2, p.y + 0.3)); }
      for (let k = 0, z = -1; k < offen.length; k++) if (offen[k]) { if (z >= 0 && k - z < 90) offen.fill(true, z, k); z = k; }
      for (const back of [0.62, 1.34]) for (let k = 0; k < offen.length; k++) {
        if (!offen[k]) continue;
        const s = 0.35 + k * 0.1, p = at(s), x = p.x + p.nx * back, z = p.z + p.nz * back;
        if (!freeSpot(x, z, p.i) || !fahrbahn(W, x, z, p.y + 0.3)) continue;
        const y = W.topAt(x, z, p.y + 0.5); if (Math.abs(y - p.y) > 0.6) continue;
        if (this.dist(x, z, p.i - FAR, p.i + FAR, y) < 0.4) continue;
        const t = { x, y, z, i: p.i, hoch: back > 1, alt: this.others(x, z, y, p.i, 0.6) }, c = cell(x, z);
        if (!grid.has(c)) grid.set(c, []); grid.get(c).push(t); tire.push(t); this.reif[p.i] |= sg < 0 ? 1 : 2;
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
    for (const sg of [-1, 1]) {
      const off = sg < 0 ? l : r; let chain = [];
      for (let u = 0; u <= (n - 1) * 4; u++) {   // Viertelmeter, damit enge Außenkurven keine Sprünge haben
        const i = u >> 2;
        if (!this.zu[i]) { if (chain.length) { dress(chain, sg); chain = []; } continue; }   // Gerade: offen
        const e = M[Math.min(n - 1, i + 1)], a = M[i], f = (u & 3) / 4, mix = (p, q) => p + (q - p) * f;
        const m = { x: mix(a.x, e.x), y: mix(a.y, e.y), z: mix(a.z, e.z), dx: mix(a.dx, e.dx), dz: mix(a.dz, e.dz) }, D = Math.hypot(m.dx, m.dz) || 1;
        const nx = -m.dz / D * sg, nz = m.dx / D * sg, o0 = mix(off[i], off[Math.min(n - 1, i + 1)]); let o = o0, d;
        // bis auf den Umriss hinausschieben (außen in Kurven weit); Kurveninnenseite: liegt schon auf der Strecke
        const p0 = M[Math.max(0, i - 8)], q0 = M[Math.min(n - 1, i + 8)], far = (p0.dx * q0.dz - p0.dz * q0.dx) * sg < -0.2 ? 6 : 1.5;
        for (let k = 0; k < 10 && (d = this.dist(m.x + nx * o, m.z + nz * o, i - FAR + 1, i + FAR - 1)) < -0.05 && d > -far; k++) o -= d;
        if (d < -0.12 || o > o0 + far) continue;
        const x = m.x + nx * o, z = m.z + nz * o;
        const q = chain[chain.length - 1];
        const p = { x: x + nx * PUSH, z: z + nz * PUSH, y: base(m.x + nx * (o - 0.3), m.z + nz * (o - 0.3), m.y), i, nx, nz };
        // neue Kette nur, wo wirklich Strecke dazwischen liegt (sonst durchziehen)
        const D2 = q ? Math.hypot(q.x - p.x, q.z - p.z) : 0;
        if (D2 > 9 || (D2 > 3.5 && [0.25, 0.5, 0.75].some((t) => this.dist(q.x + (p.x - q.x) * t, q.z + (p.z - q.z) * t, i - FAR + 1, i + FAR - 1) < -0.8))) { dress(chain, sg); chain = []; }
        chain.push(p);
      }
      dress(chain, sg);
    }
    return { wall, arrow, tire: tire.filter((t) => !t.hoch), tireH: tire.filter((t) => t.hoch) };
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
  // Auto an der Bande halten; idx = sein Streckenmeter. Glatte Bande: man rutscht daran entlang.
  // Auf Geraden darf man seitlich hinaus; wer draußen ist (car.bandeAus), stößt in der Kurve von außen an die Bande.
  collide(car, idx) {
    const { M, zu } = this, i = idx + this.E, a = i - 14, b = i + 30;
    if (Math.abs(M[Math.max(0, Math.min(M.length - 1, i))].y - car.y) > 4) return 0;
    const mitte = this.dist(car.x, car.z, a, b), jm = this.j;
    // Seite wechselt nur, wo offen ist (kein Durchtunneln); neu aufgestellt oder weit weg: Lage übernehmen
    if (jm < 0 || !zu[jm] || mitte > 4 || mitte < -2) car.bandeAus = mitte > 0;
    const aus = car.bandeAus, sg = aus ? -1 : 1;
    let hit = 0;
    for (let it = 0; it < 3; it++) {
      const B = carBody(car), s = Math.sin(B.h), c = Math.cos(B.h); let best = null;
      for (const [f, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) {
        const px = B.x + s * B.hl * f + c * B.hw * q, pz = B.z + c * B.hl * f - s * B.hw * q;
        let d = this.dist(px, pz, a, b); const j = this.j;
        if (j < 0 || !zu[j]) continue;
        const m = M[j], ox = px - m.x, oz = pz - m.z;
        if (j === M.length - 1 && ox * m.dx + oz * m.dz > 0.3) continue;   // hinter dem Ziel offen
        if (aus) d = (this.reif[j] & (oz * m.dx - ox * m.dz > 0 ? 2 : 1) ? REIF : DICK) - d;
        const L = Math.hypot(ox, oz) || 1;
        if (d > 0 && d < 4 && (!best || d > best.depth)) best = { depth: d, nx: -ox / L * sg, nz: -oz / L * sg, px, pz };
      }
      if (!best) break;
      const v0x = B.vx, v0z = B.vz, w0 = B.w;
      // steht das Auto am Anfang der Bande schon halb darüber, wird es sanft zur Seite geschoben statt versetzt
      const weg = Math.min(best.depth + 0.002, 0.12 + Math.max(0, -(v0x * best.nx + v0z * best.nz)) * 0.06);
      resolve({ x: 0, z: 0, m: Infinity, I: Infinity, vx: 0, vz: 0, w: 0 }, B, { ...best, depth: 0 }, 0.15, 0.08, false);
      B.w = w0 + (B.w - w0) * WEICH;   // Bande gibt nach: der Stoß verdreht das Auto nur wenig
      B.x += best.nx * weg; B.z += best.nz * weg;
      writeCar(car, B);
      hit = Math.max(hit, Math.hypot(B.vx - v0x, B.vz - v0z));
    }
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

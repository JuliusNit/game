// Navi: kürzeste Route über das Straßennetz (A* auf einem 2-m-Raster) mit zwei Ebenen:
// Ebene 0 = Straßen am Boden, Ebene 1 = Stelzen-Highway und Rampen. Gewechselt wird nur
// dort, wo eine Rampe den Boden erreicht.
import { N as N_ALT, GROUND } from './geo.js';

const C = 2;
let N = N_ALT, M = N / C, MM = M * M;

export class Nav {
  constructor(world) {
    this.world = world;
    N = world.N || N_ALT; M = N / C; MM = M * M;
    // Bodenhöhe je Zelle (neue Welt: Gelände ist nicht überall auf Stadtniveau)
    this.gy = new Float32Array(MM).fill(GROUND);
    if (world.gnd) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) this.gy[i + M * j] = world.gnd[i * C + N * j * C];
    this.ok = new Uint8Array(MM * 2);
    this.hgt = new Float32Array(MM);   // Deckhöhe je Zelle (Ebene 1)
    this.sy = new Float32Array(MM).fill(NaN);   // Fahrfläche am Boden (für Brückenköpfe, wird bei Bedarf gefüllt)
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      let r = 0, d = 0, h = 0;
      for (let dz = 0; dz < C; dz++) for (let dx = 0; dx < C; dx++) {
        const c = i * C + dx + N * (j * C + dz);
        if (world.road[c] && !world.water[c]) r++;
        if (world.deckF[c] >= 0 && !world.deckRail[c]) { d++; h += world.deckF[c]; }
      }
      this.ok[i + M * j] = r >= 4 ? 1 : 0;
      // Deck-Ebene: ganz Deck, oder halb Deck und halb Straße (Brückenkopf, die Zelle schließt die Lücke)
      if (d >= 3 || (d >= 2 && d + r >= 4)) { this.ok[MM + i + M * j] = 1; this.hgt[i + M * j] = h / d; }
    }
    // Kosten: Ränder teurer, damit die Route in der Straßenmitte bleibt
    this.cost = new Float32Array(MM * 2).fill(1);
    for (let L = 0; L < 2; L++) for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) {
      if (!this.ok[L * MM + i + M * j]) continue;
      let e = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= M || b >= M || !this.ok[L * MM + a + M * b]) e = Math.max(e, 3 - Math.max(Math.abs(di), Math.abs(dj))); }
      this.cost[L * MM + i + M * j] = (1 + e * 0.8) * (L ? 0.8 : 1); // Highway etwas „billiger“ (schneller)
    }
    this.g = new Float32Array(MM * 2);
    this.from = new Int32Array(MM * 2);
    this.stamp = new Uint32Array(MM * 2);
    this.closed = new Uint32Array(MM * 2);
    this.gen = 0;
  }
  // Nächster Rasterpunkt; y wählt die Ebene (über dem Deck → Ebene 1)
  nearest(x, z, y) {
    const ci = Math.floor(x / C), cj = Math.floor(z / C);
    const ii = Math.min(M - 1, Math.max(0, ci)), jj = Math.min(M - 1, Math.max(0, cj));
    let layer = 0;
    if (y !== undefined && this.ok[MM + ii + M * jj] && y > this.hgt[ii + M * jj] - 1.5 && y > this.gy[ii + M * jj] + 1.5) layer = 1;
    for (let r = 0; r < 40; r++) {
      let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= M || j >= M || !this.ok[layer * MM + i + M * j]) continue;
        const d = di * di + dj * dj; if (d < bd) { bd = d; best = i + M * j; }
      }
      if (best >= 0) return best + layer * MM;
    }
    return -1;
  }
  // Liefert Liste von Weltpunkten {x,z,y} vom Start zum Ziel (oder null)
  route(sx, sz, tx, tz, sy, ty) {
    const s = this.nearest(sx, sz, sy), t = this.nearest(tx, tz, ty);
    if (s < 0 || t < 0) return null;
    const gen = ++this.gen;
    const tc = t % MM, ti = tc % M, tj = (tc / M) | 0;
    const h = (n) => { const c = n % MM; const dx = Math.abs((c % M) - ti), dz = Math.abs(((c / M) | 0) - tj); return ((dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz)) * 0.8; };
    // Binärer Heap
    const heap = [], pri = [];
    const push = (n, p) => { heap.push(n); pri.push(p); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (pri[q] <= pri[i]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; [pri[q], pri[i]] = [pri[i], pri[q]]; i = q; } };
    const pop = () => { const top = heap[0]; const ln = heap.pop(), lp = pri.pop(); if (heap.length) { heap[0] = ln; pri[0] = lp; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && pri[l] < pri[m]) m = l; if (r < heap.length && pri[r] < pri[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [pri[m], pri[i]] = [pri[i], pri[m]]; i = m; } } return top; };
    this.g[s] = 0; this.stamp[s] = gen; this.from[s] = -1;
    push(s, h(s));
    let found = false, iter = 0;
    const low = (c) => Math.abs(this.hgt[c] - this.gy[c]) < 0.9; // Rampenfuß (Deck bzw. Tunnel auf Bodenhöhe)
    // Brückenkopf (neue Welt): das Deck beginnt erst, wo das Gelände schon zur Böschung abfällt; Wechsel geht,
    // wenn das Deck stufenlos an die Fahrfläche der Nachbarzelle (Boden oder flaches Deck darauf) anschließt
    const surf = (c) => { if (isNaN(this.sy[c])) this.sy[c] = this.world.topAt((c % M) * C + C / 2, ((c / M) | 0) * C + C / 2, this.gy[c] + 1); return this.sy[c]; };
    const joins = (dc, gc) => low(dc) || Math.abs(this.hgt[dc] - surf(gc)) < 0.9;
    while (heap.length && iter++ < 200000) {
      const n = pop();
      if (this.closed[n] === gen) continue;
      this.closed[n] = gen;
      if (n === t) { found = true; break; }
      const L = n >= MM ? 1 : 0, c = n % MM;
      const i = c % M, j = (c / M) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= M || b >= M) continue;
        const mc = a + M * b;
        for (let L2 = 0; L2 < 2; L2++) {
          if (!di && !dj && L2 === L) continue;
          const m = L2 * MM + mc;
          if (!this.ok[m] || this.closed[m] === gen) continue;
          if (L2 !== L && !(L ? joins(c, mc) : joins(mc, c))) continue;   // Ebenenwechsel nur am Rampenfuß/Brückenkopf
          if (L && L2 && Math.abs(this.hgt[c] - this.hgt[mc]) > 1.2) continue; // keine Sprünge zwischen Deckteilen
          if (L2 === L && di && dj && (!this.ok[L * MM + i + di + M * j] || !this.ok[L * MM + i + M * (j + dj)])) continue;
          const ng = this.g[n] + (di && dj ? Math.SQRT2 : 1) * this.cost[m];
          if (this.stamp[m] !== gen || ng < this.g[m]) { this.stamp[m] = gen; this.g[m] = ng; this.from[m] = n; push(m, ng + h(m) * 1.05); }
        }
      }
    }
    if (!found) return null;
    const out = [];
    for (let n = t; n >= 0; n = this.from[n]) {
      const c = n % MM;
      const x = (c % M) * C + C / 2, z = ((c / M) | 0) * C + C / 2;
      out.push({ x, z, y: n >= MM ? this.hgt[c] : NaN, L: n >= MM });
      if (n === s) break;
    }
    out.reverse();
    // Bodenebene: Höhe läuft stetig vom vorigen Punkt weiter (neue Welt: Straße über Galerie/Tunnel, sonst
    // landete die Route auf der untersten Fläche); am Start die Fläche nahe sy, ohne sy die unterste
    let py = sy;
    for (const p of out) {
      if (!p.L) p.y = this.world.topAt(p.x, p.z, py === undefined ? -100 : py + 1);
      py = p.y; delete p.L;
    }
    out.push({ x: tx, z: tz, y: ty ?? out[out.length - 1].y });
    return out;
  }
}

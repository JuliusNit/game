// Navi: kürzeste Route über das Straßennetz (A* auf einem 2-m-Raster der Straßenzellen).
import { N } from './world.js';

const C = 2, M = N / C;

export class Nav {
  constructor(world) {
    this.world = world;
    this.ok = new Uint8Array(M * M);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      let r = 0;
      for (let dz = 0; dz < C; dz++) for (let dx = 0; dx < C; dx++) if (world.road[i * C + dx + N * (j * C + dz)] && !world.water[i * C + dx + N * (j * C + dz)]) r++;
      this.ok[i + M * j] = r >= 4 ? 1 : 0;
    }
    // Kosten: Ränder teurer, damit die Route in der Straßenmitte bleibt
    this.cost = new Float32Array(M * M).fill(1);
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) {
      if (!this.ok[i + M * j]) continue;
      let e = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= M || b >= M || !this.ok[a + M * b]) e = Math.max(e, 3 - Math.max(Math.abs(di), Math.abs(dj))); }
      this.cost[i + M * j] = 1 + e * 0.8;
    }
    this.g = new Float32Array(M * M);
    this.from = new Int32Array(M * M);
    this.stamp = new Uint32Array(M * M);
    this.closed = new Uint32Array(M * M);
    this.gen = 0;
  }
  nearest(x, z) {
    const ci = Math.floor(x / C), cj = Math.floor(z / C);
    for (let r = 0; r < 40; r++) {
      let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= M || j >= M || !this.ok[i + M * j]) continue;
        const d = di * di + dj * dj; if (d < bd) { bd = d; best = i + M * j; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  // Liefert Liste von Weltpunkten {x,z} vom Start zum Ziel (oder null)
  route(sx, sz, tx, tz) {
    const s = this.nearest(sx, sz), t = this.nearest(tx, tz);
    if (s < 0 || t < 0) return null;
    const gen = ++this.gen;
    const ti = t % M, tj = (t / M) | 0;
    const h = (n) => { const dx = Math.abs((n % M) - ti), dz = Math.abs(((n / M) | 0) - tj); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz); };
    // Binärer Heap
    const heap = [], pri = [];
    const push = (n, p) => { heap.push(n); pri.push(p); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (pri[q] <= pri[i]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; [pri[q], pri[i]] = [pri[i], pri[q]]; i = q; } };
    const pop = () => { const top = heap[0]; const ln = heap.pop(), lp = pri.pop(); if (heap.length) { heap[0] = ln; pri[0] = lp; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && pri[l] < pri[m]) m = l; if (r < heap.length && pri[r] < pri[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [pri[m], pri[i]] = [pri[i], pri[m]]; i = m; } } return top; };
    this.g[s] = 0; this.stamp[s] = gen; this.from[s] = -1;
    push(s, h(s));
    let found = false, iter = 0;
    while (heap.length && iter++ < 120000) {
      const n = pop();
      if (this.closed[n] === gen) continue;
      this.closed[n] = gen;
      if (n === t) { found = true; break; }
      const i = n % M, j = (n / M) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= M || b >= M) continue;
        const m = a + M * b;
        if (!this.ok[m] || this.closed[m] === gen) continue;
        if (di && dj && (!this.ok[i + di + M * j] || !this.ok[i + M * (j + dj)])) continue;
        const ng = this.g[n] + (di && dj ? Math.SQRT2 : 1) * this.cost[m];
        if (this.stamp[m] !== gen || ng < this.g[m]) { this.stamp[m] = gen; this.g[m] = ng; this.from[m] = n; push(m, ng + h(m) * 1.05); }
      }
    }
    if (!found) return null;
    const out = [];
    for (let n = t; n >= 0; n = this.from[n]) { out.push({ x: (n % M) * C + C / 2, z: ((n / M) | 0) * C + C / 2 }); if (n === s) break; }
    out.reverse();
    out.push({ x: tx, z: tz });
    return out;
  }
}

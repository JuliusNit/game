// Säulen-Voxel für die neue Welt: V Säulen pro Meter, Höhen in 1/V m (echte Würfel mit V = 24).
// Jede Säule besteht aus Gelände (Schichten: Oberfläche, Erde, Stein) und Bauwerks-Spannen [y0, y1, Material],
// die nacheinander darübergemalt werden (Material 0 = Luft, schneidet aus). Gemesht wird mit Zusammenfassen:
// waagrechte Flächen gleicher Höhe und Farbe zu Rechtecken, senkrechte entlang der Kante zu Streifen.
import { B, PALETTE } from '../blocks.js';
const isNeon = (m) => PALETTE[m]?.group === 'neon';
const isWin = (m) => PALETTE[m]?.group === 'win';
const isTun = (m) => PALETTE[m]?.group === 'tun';
const isGlas = (m) => PALETTE[m]?.group === 'glas';

const NONE = -30000, OFF = 4096, YS = 16384;

export class Cols {
  // x0, z0: Weltposition der Säule 0 (mit einer Randsäule rundum), n × n Säulen
  constructor(x0, z0, n, V) {
    this.x0 = x0; this.z0 = z0; this.n = n; this.V = V;
    const NN = n * n;
    this.top = new Int16Array(NN).fill(NONE);
    this.surf = new Uint8Array(NN);
    this.D = Math.round(3 * V);
    // Bauwerks-Spannen je Säule als verkettete Liste (Reihenfolge = Malreihenfolge)
    this.head = new Int32Array(NN).fill(-1); this.tail = new Int32Array(NN).fill(-1);
    this.cap = 1 << 15; this.e = new Int32Array(this.cap * 4); this.ne = 0;
  }
  add(k, y0, y1, mat) {
    if (y1 <= y0) return;
    if (this.ne >= this.cap) { this.cap *= 2; const e = new Int32Array(this.cap * 4); e.set(this.e); this.e = e; }
    const q = this.ne++, e = this.e;
    e[q * 4] = y0; e[q * 4 + 1] = y1; e[q * 4 + 2] = mat; e[q * 4 + 3] = -1;
    if (this.head[k] < 0) this.head[k] = q; else e[this.tail[k] * 4 + 3] = q;
    this.tail[k] = q;
  }
  // alle Säulen in einem konvexen Vieleck [[x, z], …] (Mittelpunkt innen): fn(k, px, pz)
  scan(poly, fn) {
    const { x0, z0, n, V } = this;
    let zmin = 1e9, zmax = -1e9;
    for (const p of poly) { if (p[1] < zmin) zmin = p[1]; if (p[1] > zmax) zmax = p[1]; }
    const j0 = Math.max(0, Math.ceil((zmin - z0) * V - 0.5)), j1 = Math.min(n - 1, Math.floor((zmax - z0) * V - 0.5));
    for (let j = j0; j <= j1; j++) {
      const pz = z0 + (j + 0.5) / V;
      let xa = 1e9, xb = -1e9;
      for (let q = 0; q < poly.length; q++) {
        const a = poly[q], b = poly[(q + 1) % poly.length];
        if ((a[1] <= pz && b[1] >= pz) || (b[1] <= pz && a[1] >= pz)) {
          if (a[1] === b[1]) { xa = Math.min(xa, a[0], b[0]); xb = Math.max(xb, a[0], b[0]); continue; }
          const x = a[0] + (b[0] - a[0]) * (pz - a[1]) / (b[1] - a[1]);
          if (x < xa) xa = x; if (x > xb) xb = x;
        }
      }
      if (xb < xa) continue;
      const i0 = Math.max(0, Math.ceil((xa - x0) * V - 0.5)), i1 = Math.min(n - 1, Math.floor((xb - x0) * V - 0.5));
      for (let i = i0; i <= i1; i++) fn(i + n * j, x0 + (i + 0.5) / V, pz);
    }
  }
  // Geländeschichten einer Säule in out ab Stelle 0; gibt die Länge zurück
  layers(k, out) {
    const t = this.top[k]; if (t === NONE) return 0;
    const s = this.surf[k], D = this.D;
    let m = 0;
    const put = (y0, y1, id) => { if (y0 < 0) y0 = 0; if (y1 > y0) { out[m++] = y0; out[m++] = y1; out[m++] = id; } };
    if (s === B.QUAY) put(0, t, s);
    else if (s === B.SAND) { put(0, t - D, B.STONE); put(t - D, t, s); }
    else if (s === B.PLAZA || s === B.CONCRETE || s === B.SIDEWALK) { put(0, t - 1, B.STONE); put(t - 1, t, s); }
    else { put(0, t - D, B.STONE); put(t - D, t - 1, B.DIRT); put(t - 1, t, s); }
    return m;
  }

  // nb: eigener Puffer für Leuchtfarben (Neon-Schilder), wb: nachts beleuchtete Fenster, lmp: Tunnellampen, gl: Glas (durchsichtig), sonst alles in buf
  mesh(buf, nb = buf, wb = buf, lmp = buf, gl = buf) {
    const { n, V, x0, z0 } = this, inv = 1 / V, NN = n * n, E = this.e;
    // Säulen mit Bauwerken einmal fertig zusammenrechnen (Pool), einfache Säulen bei Bedarf
    const cOff = new Int32Array(NN).fill(-1), cLen = new Uint16Array(NN);
    let pool = new Int32Array(1 << 16), pn = 0;
    let A = new Int32Array(192), Bt = new Int32Array(192);
    for (let k = 0; k < NN; k++) {
      let q = this.head[k]; if (q < 0) continue;
      let m = this.layers(k, A);
      for (; q >= 0; q = E[q * 4 + 3]) {
        const y0 = E[q * 4], y1 = E[q * 4 + 1], mat = E[q * 4 + 2];
        let m2 = 0, ins = false;
        if (m + 6 > Bt.length) { const t = new Int32Array(Bt.length * 2); t.set(Bt); Bt = t; }
        for (let r = 0; r < m; r += 3) {
          const a = A[r], b = A[r + 1], mt = A[r + 2];
          if (b <= y0) { Bt[m2++] = a; Bt[m2++] = b; Bt[m2++] = mt; continue; }
          if (a < y0) { Bt[m2++] = a; Bt[m2++] = y0; Bt[m2++] = mt; }
          if (!ins && mat) { Bt[m2++] = y0; Bt[m2++] = y1; Bt[m2++] = mat; ins = true; }
          if (b > y1) { Bt[m2++] = Math.max(a, y1); Bt[m2++] = b; Bt[m2++] = mt; }
        }
        if (!ins && mat) { Bt[m2++] = y0; Bt[m2++] = y1; Bt[m2++] = mat; }
        const t = A; A = Bt; Bt = t; m = m2;
        if (A.length < Bt.length) { const g = new Int32Array(Bt.length); g.set(A.subarray(0, m)); A = g; }
      }
      if (pn + m > pool.length) { const p = new Int32Array(Math.max(pool.length * 2, pn + m)); p.set(pool); pool = p; }
      pool.set(A.subarray(0, m), pn); cOff[k] = pn; cLen[k] = m; pn += m;
    }
    const sA = new Int32Array(12), sB = new Int32Array(12);
    // liefert [Feld, Start, Länge] ohne neue Objekte
    let gArr, gOff, gLen;
    const get = (k, scratch) => {
      if (cOff[k] < 0) { gArr = scratch; gOff = 0; gLen = this.layers(k, scratch); }
      else { gArr = pool; gOff = cOff[k]; gLen = cLen[k]; }
    };
    // waagrechte Flächen: Schlüssel (Richtung, Material, Höhe) → Säulen
    const Hm = new Map();
    const pushH = (up, mat, y, k) => { const key = ((up * 256 + mat) * YS) + y + OFF; let a = Hm.get(key); if (!a) Hm.set(key, (a = [])); a.push(k); };
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = i + n * j; get(k, sA);
      const S = gArr, o = gOff, m = gLen;
      for (let q = 0; q < m; q += 3) {
        const y0 = S[o + q], y1 = S[o + q + 1];
        if (q + 3 >= m || S[o + q + 3] > y1) pushH(1, S[o + q + 2], y1, k);
        if (y0 > 0 && (q === 0 || S[o + q - 2] < y0)) pushH(0, S[o + q + 2], y0, k);
      }
    }
    for (const [key, ks] of Hm) {
      const y = (key % YS) - OFF, rest = Math.floor(key / YS), mat = rest % 256, up = rest >= 256;
      const yy = y * inv, nrm = up ? [0, 1, 0] : [0, -1, 0], sh = up ? 1 : 0.8;
      const emit = (r) => {
        const xa = x0 + r[0] * inv, xb = x0 + (r[1] + 1) * inv, za = z0 + r[2] * inv, zb = z0 + (r[3] + 1) * inv;
        (isNeon(mat) ? nb : isWin(mat) ? wb : isTun(mat) ? lmp : isGlas(mat) ? gl : buf).quad([[xa, yy, za], [xb, yy, za], [xb, yy, zb], [xa, yy, zb]], nrm, mat, sh);
      };
      let open = new Map(), next = new Map(), row = -1;
      const flushRow = () => { for (const r of open.values()) emit(r); open = next; next = new Map(); };
      let q = 0;
      while (q < ks.length) {
        const k0 = ks[q], j = Math.floor(k0 / n), ia = k0 - j * n;
        let ib = ia; q++;
        while (q < ks.length && ks[q] === k0 + (ib - ia) + 1 && ib + 1 < n - 1) { ib++; q++; }
        if (j !== row) { if (row >= 0) { flushRow(); if (j !== row + 1) flushRow(); } row = j; }
        const rk = ia * 4096 + ib, r = open.get(rk);
        if (r) { open.delete(rk); r[3] = j; next.set(rk, r); } else next.set(rk, [ia, ib, j, j]);
      }
      flushRow(); flushRow();
    }
    // senkrechte Flächen: sichtbarer Teil von A gegen den Nachbarn B, entlang der Kante zusammengefasst
    let line = 0, dirX = true;
    const faceV = (ta, tb, key, sgn) => {
      const e = (key % 8192) - 512, y0 = (Math.floor(key / 8192) % 8192) - 512, mat = Math.floor(key / 67108864);   // Schlüssel als Zahl: Hochhäuser bis 320 m, Material bis 255
      const ya = y0 * inv, yb = e * inv, L = line * inv, a = ta * inv, b = (tb + 1) * inv;
      const bq = isNeon(mat) ? nb : isWin(mat) ? wb : isTun(mat) ? lmp : isGlas(mat) ? gl : buf;
      if (dirX) bq.quad([[x0 + L, ya, z0 + a], [x0 + L, ya, z0 + b], [x0 + L, yb, z0 + b], [x0 + L, yb, z0 + a]], [sgn, 0, 0], mat, 0.92);
      else bq.quad([[x0 + a, ya, z0 + L], [x0 + b, ya, z0 + L], [x0 + b, yb, z0 + L], [x0 + a, yb, z0 + L]], [0, 0, sgn], mat, 0.92);
    };
    const side = (ka, kb, t, sgn, open) => {
      get(ka, sA); const SA = gArr, oa = gOff, ma = gLen;
      if (!ma) return;
      get(kb, sB); const SB = gArr, ob = gOff, mb = gLen;
      let r = 0;
      for (let q = 0; q < ma; q += 3) {
        let y0 = SA[oa + q]; const y1 = SA[oa + q + 1], mat = SA[oa + q + 2];
        while (r < mb && SB[ob + r + 1] <= y0) r += 3;
        let rr = r;
        while (y0 < y1) {
          if (rr < mb && SB[ob + rr] <= y0) { if (SB[ob + rr + 1] > y0) y0 = SB[ob + rr + 1]; rr += 3; continue; }
          const e = rr < mb ? Math.min(y1, SB[ob + rr]) : y1;
          if (e > y0) {
            const key = mat * 67108864 + (y0 + 512) * 8192 + (e + 512), o = open.get(key);
            if (o && o[1] === t - 1) o[1] = t; else { if (o) faceV(o[0], o[1], key, sgn); open.set(key, [t, t]); }
          }
          y0 = e;
        }
      }
    };
    const flush = (open, sgn, t) => { if (!open.size) return; for (const [key, o] of open) if (o[1] < t) { faceV(o[0], o[1], key, sgn); open.delete(key); } };
    const top = this.top;
    for (const dx of [true, false]) {
      dirX = dx;
      for (let e = 0; e < n - 1; e++) {          // Kante zwischen Säule e und e+1
        line = e + 1;
        const oP = new Map(), oN = new Map();
        for (let t = 1; t < n - 1; t++) {
          const ka = dx ? e + n * t : t + n * e, kb = dx ? ka + 1 : ka + n;
          // häufigster Fall: zwei einfache Säulen gleicher Höhe → nichts sichtbar
          if (!(cOff[ka] < 0 && cOff[kb] < 0 && top[ka] === top[kb])) {
            if (e >= 1) side(ka, kb, t, 1, oP);
            if (e + 1 <= n - 2) side(kb, ka, t, -1, oN);
          }
          flush(oP, 1, t); flush(oN, -1, t);
        }
        flush(oP, 1, n); flush(oN, -1, n);
      }
    }
  }
}

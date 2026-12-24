// Garagen-Raster (Julius, 2026-12-23): Boden in Kacheln von 1 × 1 m, Wände in Kacheln von 0,5 × 0,5 m.
// Reine Rechnung (kein Three.js): einrasten, Belegung prüfen, freien Platz suchen, Fahrweg vom Tor auf die Bühne.
// Aufgestelltes Objekt (Boden): { id, x, z, r } – Mitte in m, r = Vierteldrehungen (0: Rücken zur Torwand).
// Aufgestelltes Objekt (Wand):  { id, wall: 'G'|'B'|'L'|'R', a, y } – Mitte entlang der Wand, Unterkante.
import { itemById, WAND } from './garagenKatalog.js';
import { CAR_Z } from './garagenTypen.js';

const E = 0.02;
export const WAENDE = {
  G: { n: [0, 1], at: (R, a) => [a, R.Z0], lo: (R) => R.X0, hi: (R) => R.X1 },
  L: { n: [1, 0], at: (R, a) => [R.X0, a], lo: (R) => R.Z0, hi: (R) => R.Z1 },
  B: { n: [0, -1], at: (R, a) => [a, R.Z1], lo: (R) => R.X0, hi: (R) => R.X1 },
  R: { n: [-1, 0], at: (R, a) => [R.X1, a], lo: (R) => R.Z0, hi: (R) => R.Z1 },
};
export const hit = (a, b) => a[0] < b[2] - E && a[2] > b[0] + E && a[1] < b[3] - E && a[3] > b[1] + E;
export const wandHoehe = (R) => Math.floor(Math.min(R.H, 4.5) / WAND + 0.05) * WAND;
export const masse = (it, r) => (r & 1 ? [it.d, it.w] : [it.w, it.d]);
export function rechteck(p) { const [w, d] = masse(itemById(p.id), p.r); return [p.x - w / 2, p.z - d / 2, p.x + w / 2, p.z + d / 2]; }
const slotRect = (s, m = 0.15) => { const q = Math.abs(Math.sin(s.rot)) > 0.5, hl = 2.7 + m, hw = 1.2 + m; return q ? [s.x - hl, s.z - hw, s.x + hl, s.z + hw] : [s.x - hw, s.z - hl, s.x + hw, s.z + hl]; };

// Linien des Rasters: linke Hälfte ab der einen Wand, rechte ab der anderen, damit Möbel an jeder Wand bündig stehen
export function linien(lo, hi, st = 1) {
  const mid = (lo + hi) / 2, out = [];
  for (let v = lo; v <= mid + E; v += st) out.push(v);
  const b = []; for (let v = hi; v >= mid - E; v -= st) b.push(v);
  for (const v of b.reverse()) if (v - out[out.length - 1] > E) out.push(v);
  return out;
}
// untere Kante einrasten
function rast(v, size, lo, hi, st = 1) {
  if (size > hi - lo + E) return (lo + hi - size) / 2;
  const left = v + size / 2 <= (lo + hi) / 2, n = left ? Math.round((v - lo) / st) : Math.round((hi - size - v) / st);
  return Math.max(lo, Math.min(hi - size, left ? lo + n * st : hi - size - n * st));
}

export class Raster {
  // slots: Ausbau der gekauften Stellplätze (state.garages[..].slots)
  constructor(R, items, slots = [0]) { this.R = R; this.items = items; this.slots = slots; this.pfadCache = null; }

  get buehne() { return this.items.find((p) => itemById(p.id)?.kind === 'buehne'); }
  // Platz des Autos: auf der Bühne, sonst direkt hinter dem Tor
  stand(list = this.items) { const b = list.find((p) => itemById(p.id)?.kind === 'buehne'); return b ? { x: b.x, z: b.z, r: b.r } : { x: 0, z: CAR_Z, r: 0 }; }
  stellplaetze() {
    const out = [];
    this.R.slots.forEach((s, i) => { if (!i || i >= this.slots.length) return; const r = slotRect(s); out.push(r); if (!s.rot && s.z - 2.7 > this.R.Z0 && this.R.doors.some((d) => !d.lift && s.x > d.x0 && s.x < d.x1)) out.push([r[0], this.R.Z0, r[2], r[1]]); });
    return out;
  }
  // vor dem Tor des Arbeitsplatzes: nur eine Bühne oder nichts. Nebentore sperren erst mit gekauftem Stellplatz (Einfahrt in stellplaetze)
  torzonen() { return this.R.doors.filter((d, i, a) => d.lift || a.length === 1).map((d) => [d.x0, this.R.Z0, d.x1, this.R.Z0 + 3]); }

  // Fahrweg vom Tor auf den Stand: Liste von { x, z, h (Blickrichtung), s (Weg), rev }
  weg(st = this.stand()) {
    const key = [st.x, st.z, st.r, this.slots.length].join();
    if (this.pfadCache?.key === key) return this.pfadCache.p;
    const R = this.R, th = st.r * Math.PI / 2, dx = Math.sin(th), dz = Math.cos(th);
    const rev = st.r === 2 || (st.r === 1 && st.x < -0.3) || (st.r === 3 && st.x > 0.3);   // rückwärts hineinrangieren
    const tx = rev ? -dx : dx, tz = rev ? -dz : dz, h0 = rev ? Math.PI : 0, z0 = R.Z0 - 6;
    const bau = (art) => {
      const zs = Math.min(R.Z0 + (art === 'bogen' ? 0.6 : 0), st.z - 0.1), P = [];
      for (let i = 0; i <= 14; i++) P.push([0, z0 + (zs - z0) * i / 14, h0]);
      const D = Math.hypot(st.x, st.z - zs), k = D * 1.1;
      let dh = th - h0; while (dh > Math.PI + 1e-6) dh -= 2 * Math.PI; while (dh < -Math.PI - 1e-6) dh += 2 * Math.PI;
      for (let i = 1; i <= 40; i++) {
        const u = i / 40, e = u * u * (3 - 2 * u);
        if (art === 'bogen') {
          const a = u ** 3 - 2 * u * u + u, b = -2 * u ** 3 + 3 * u * u, c = u ** 3 - u * u;
          const vx = b * st.x + c * k * tx, vz = zs + a * k + b * (st.z - zs) + c * k * tz;
          const da = 3 * u * u - 4 * u + 1, db = -6 * u * u + 6 * u, dc = 3 * u * u - 2 * u;
          const hx = db * st.x + dc * k * tx, hz = da * k + db * (st.z - zs) + dc * k * tz;
          P.push([vx, vz, Math.atan2(hx, hz) + (rev ? Math.PI : 0)]);
        } else P.push([st.x * e, zs + (st.z - zs) * u, h0 + dh * e]);
      }
      let s = 0; const out = P.map(([x, z, h], i) => { if (i) s += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); return { x, z, h, s, rev }; });
      const last = out[out.length - 1]; last.h = th; last.x = st.x; last.z = st.z;
      for (let i = 1; i < out.length; i++) { while (out[i].h - out[i - 1].h > Math.PI) out[i].h -= 2 * Math.PI; while (out[i].h - out[i - 1].h < -Math.PI) out[i].h += 2 * Math.PI; }
      return out;
    };
    const B = 9, fest = [[R.X0 - B, R.Z0 - 1, R.X0, R.Z1 + B], [R.X1, R.Z0 - 1, R.X1 + B, R.Z1 + B], [R.X0, R.Z1, R.X1, R.Z1 + B], ...R.obst, ...this.stellplaetze()];
    const tor = R.doors.find((d) => d.lift) || R.doors[0]; fest.push([R.X0 - B, R.Z0 - 0.3, tor.x0, R.Z0], [tor.x1, R.Z0 - 0.3, R.X1 + B, R.Z0]);
    const zahl = (p) => p.reduce((n, q) => n + fest.filter((f) => autoHit(q, f, 2.4, 0.9)).length, 0);
    const a = bau('bogen'), na = zahl(a); let p = a;
    if (na) { const b = bau('schraeg'); if (zahl(b) < na) p = b; }
    this.pfadCache = { key, p };
    return p;
  }
  wegFrei(rect, st) { return !this.weg(st).some((q) => autoHit(q, rect, 2.6, 1.0)); }

  // null = passt, sonst der Grund. p darf noch nicht in items stehen (ohne = Liste der anderen Objekte)
  pruefe(p, ohne = this.items) {
    const it = itemById(p.id), R = this.R; if (!it) return 'Unbekannt';
    if (it.kind === 'wand') return this.pruefeWand(p, it, ohne);
    const r = rechteck(p);
    if (r[0] < R.X0 - E || r[1] < R.Z0 - E || r[2] > R.X1 + E || r[3] > R.Z1 + E) return 'Zu groß für diese Stelle';
    if (R.obst.some((o) => hit(o, r))) return 'Da steht ein Pfeiler';
    const boden = ohne.filter((q) => ['boden', 'buehne'].includes(itemById(q.id)?.kind));
    if (it.kind === 'teppich') return ohne.some((q) => itemById(q.id)?.kind === 'teppich' && hit(rechteck(q), r)) ? 'Da liegt schon ein Teppich' : null;
    if (this.stellplaetze().some((s) => hit(s, r))) return 'Da ist ein Stellplatz';
    if (it.kind === 'buehne') {
      if (R.H < it.raum || ((R.hebebuehnen ?? 1) <= 0 && it.stufe > 1)) return 'Decke zu niedrig';
      if (boden.some((q) => itemById(q.id).kind !== 'buehne' && hit(rechteck(q), r))) return 'Da steht schon etwas';
      const im = boden.find((q) => itemById(q.id).kind !== 'buehne' && !this.wegFrei(rechteck(q), p));
      if (im) return `${itemById(im.id).name} steht im Fahrweg`;
      return null;
    }
    if (boden.some((q) => hit(rechteck(q), r))) return 'Da steht schon etwas';
    if (this.torzonen().some((s) => hit(s, r))) return 'Vor dem Tor nur Hebebühne';
    const st = this.stand(ohne);
    if (!boden.some((q) => itemById(q.id).kind === 'buehne') && hit([st.x - 1.5, st.z - 2.9, st.x + 1.5, st.z + 2.85], r)) return 'Da steht das Auto';
    if (!this.wegFrei(r, st)) return 'Da fährt das Auto lang';
    if (ohne.some((q) => itemById(q.id)?.kind === 'wand' && this.wandTrifft(q, r, it.h))) return 'Da hängt etwas an der Wand';
    return null;
  }
  // Boden-Objekt (Rechteck r, Höhe h) verdeckt das Wand-Objekt q?
  wandTrifft(q, r, h) {
    const it = itemById(q.id), w = it.w * WAND / 2, W = WAENDE[q.wall], [x, z] = W.at(this.R, q.a), n = W.n;
    const b = n[0] ? [Math.min(x, x + n[0] * 0.2), q.a - w, Math.max(x, x + n[0] * 0.2), q.a + w] : [q.a - w, Math.min(z, z + n[1] * 0.2), q.a + w, Math.max(z, z + n[1] * 0.2)];
    return h > q.y + E && hit(b, r);
  }
  pruefeWand(p, it, ohne) {
    const R = this.R, W = WAENDE[p.wall], w = it.w * WAND, h = it.h * WAND, a0 = p.a - w / 2, a1 = p.a + w / 2, y1 = p.y + h;
    if (a0 < W.lo(R) - E || a1 > W.hi(R) + E || p.y < -E || y1 > wandHoehe(R) + E) return 'Passt nicht an die Wand';
    if (p.wall === 'G' && R.doors.some((d) => a1 > d.x0 - 0.13 && a0 < d.x1 + 0.13 && p.y < d.h + 0.34)) return 'Da ist das Tor';
    if (R.wins.some((f) => f.wall === p.wall && a1 > f.a0 + E && a0 < f.a1 - E && y1 > f.y0 + E && p.y < f.y1 - E)) return 'Da ist ein Fenster';
    if ((p.wall === 'L' || p.wall === 'R') && R.obst.some((o) => (p.wall === 'L' ? o[0] <= R.X0 + E : o[2] >= R.X1 - E) && a1 > o[1] + E && a0 < o[3] - E)) return 'Da ist ein Pfeiler';
    for (const q of ohne) {
      const o = itemById(q.id); if (!o) continue;
      if (o.kind === 'wand') { const ow = o.w * WAND / 2, oh = o.h * WAND; if (q.wall === p.wall && a1 > q.a - ow + E && a0 < q.a + ow - E && y1 > q.y + E && p.y < q.y + oh - E) return 'Da hängt schon etwas'; }
      else if (o.kind === 'boden' && this.wandTrifft(p, rechteck(q), o.h)) return `${o.name} steht davor`;
    }
    return null;
  }

  // Wunsch-Mitte (x, z) einrasten
  raste(id, x, z, r, ohne = this.items) {
    const it = itemById(id), R = this.R, [w, d] = masse(it, r);
    let x0 = rast(x - w / 2, w, R.X0, R.X1), z0 = rast(z - d / 2, d, R.Z0, R.Z1);
    if (it.kind === 'buehne' && !(r & 1)) {   // gerade vor dem Tor: mittig zum Tor
      if (Math.abs(x) < 0.55) { x0 = -w / 2; if (Math.abs(z - CAR_Z) < 0.75) { z0 = R.Z1 - d - Math.round(R.Z1 - d / 2 - CAR_Z); if (z0 < R.Z0 + 0.35) z0 = Math.min(CAR_Z - d / 2, R.Z1 - d); } }
    }
    if (it.sofa) for (const q of ohne) {      // Sofateile kleben aneinander, auch über die Naht in der Raummitte
      if (!itemById(q.id)?.sofa) continue;
      const o = rechteck(q);
      if (Math.min(o[3], z0 + d) - Math.max(o[1], z0) > 0.5) for (const c of [o[2], o[0] - w]) if (Math.abs(c - (x - w / 2)) < 0.5) x0 = c;
      if (Math.min(o[2], x0 + w) - Math.max(o[0], x0) > 0.5) for (const c of [o[3], o[1] - d]) if (Math.abs(c - (z - d / 2)) < 0.5) z0 = c;
    }
    x0 = Math.max(R.X0, Math.min(R.X1 - w, x0)); z0 = Math.max(R.Z0, Math.min(R.Z1 - d, z0));
    return { id, x: x0 + w / 2, z: z0 + d / 2, r };
  }
  rasteWand(id, wall, a, y) {
    const it = itemById(id), W = WAENDE[wall], w = it.w * WAND, h = it.h * WAND, H = wandHoehe(this.R);
    return { id, wall, a: rast(a - w / 2, w, W.lo(this.R), W.hi(this.R), WAND) + w / 2, y: Math.max(0, Math.min(H - h, Math.round((y - h / 2) / WAND) * WAND)) };
  }

  // freien Platz suchen: Möbel mit dem Rücken zur Wand, möglichst nah am Auto; Bühne vor dem Tor
  // sicht(p): nur Plätze nehmen, die gerade im Bild sind (die Bühne steht immer vor dem Tor)
  suche(id, nah = null, ohne = this.items, sicht = null) {
    const it = itemById(id), R = this.R, st = this.stand(ohne), c = nah || [st.x - 0.5, st.z + 0.5];
    let best = null;
    const nimm = (p, k) => { if ((!best || k < best.k) && (!sicht || it.kind === 'buehne' || sicht(p)) && !this.pruefe(p, ohne)) best = { p, k }; };
    if (it.kind === 'wand') {
      const y = it.stufe ? 1 : Math.min(it.h >= 3 ? 1 : 1.5, wandHoehe(R) - it.h * WAND);
      for (const wall of ['L', 'G', 'B', 'R']) for (let a = WAENDE[wall].lo(R); a <= WAENDE[wall].hi(R); a += WAND) for (const dy of sicht ? [0, WAND, -WAND, 2 * WAND, -2 * WAND, -3 * WAND] : [0, WAND]) {
        const p = this.rasteWand(id, wall, a, y + dy + it.h * WAND / 2), q = WAENDE[wall].at(R, p.a);
        nimm(p, Math.hypot(q[0] - c[0], q[1] - c[1]) + Math.abs(dy) * 3 + (wall === 'R' ? 2 : 0));
      }
      return best?.p || null;
    }
    if (it.kind === 'buehne') { const p = this.raste(id, 0, CAR_Z, 0, ohne); if (!this.pruefe(p, ohne)) return p; }
    for (let r = 0; r < 4; r++) for (let x = R.X0; x <= R.X1; x += 1) for (let z = R.Z0; z <= R.Z1; z += 1) {
      const p = this.raste(id, x, z, r, ohne), q = rechteck(p);
      const an = [q[1] <= R.Z0 + E, q[0] <= R.X0 + E, q[3] >= R.Z1 - E, q[2] >= R.X1 - E][r];
      nimm(p, Math.hypot(p.x - c[0], p.z - c[1]) + (an || it.kind === 'teppich' ? 0 : 6) + r * 0.01 - (it.sofa && ohne.some((o) => itemById(o.id)?.sofa && o.r === r && Math.hypot(o.x - p.x, o.z - p.z) < 1.05) ? 1.5 : 0));
    }
    return best?.p || null;
  }
}

// Auto (Mitte q, Blickrichtung q.h, halbe Länge l, halbe Breite b) gegen achsparalleles Rechteck
export function autoHit(q, r, l, b) {
  const s = Math.sin(q.h), c = Math.cos(q.h), cx = (r[0] + r[2]) / 2 - q.x, cz = (r[1] + r[3]) / 2 - q.z, hx = (r[2] - r[0]) / 2 - E, hz = (r[3] - r[1]) / 2 - E;
  if (hx <= 0 || hz <= 0) return false;
  const as = Math.abs(s), ac = Math.abs(c);
  return Math.abs(cx) < hx + l * as + b * ac && Math.abs(cz) < hz + l * ac + b * as
    && Math.abs(cx * s + cz * c) < l + hx * as + hz * ac && Math.abs(cx * c - cz * s) < b + hx * ac + hz * as;
}

// Große Karte: Verlauf aller Rennen als farbige Linien (Julius, 2026-12-25). Jedes Rennen hat seine eigene Farbe; Rennen auf
// derselben Straße liegen nebeneinander wie in einem U-Bahn-Plan. Straßenrennen durchgezogen, Drift gestrichelt, Drag gepunktet.
import { closedSpline } from './driftcourse.js';

const STEP = 4, NAH = 11, CELL = 12;   // Punktabstand, „gleiche Straße“ bis zu diesem Abstand, Suchraster (Meter)
const GAP = 3.7, BREIT = 2.9;          // Abstand der Linien und Strichbreite (Meter)
const DASH = { street: [], drift: [9, 3.5], drag: [3, 2.4] };

// Punkte gleichmäßig alle STEP Meter, mit Fahrtrichtung
function gleich(pts) {
  const P = [{ x: pts[0].x, z: pts[0].z }];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z);
    let t = STEP - acc;
    for (; t <= d; t += STEP) P.push({ x: a.x + (b.x - a.x) * t / d, z: a.z + (b.z - a.z) * t / d });
    acc = d - (t - STEP);
  }
  const e = pts[pts.length - 1]; P.push({ x: e.x, z: e.z });
  P.forEach((q, i) => {
    const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    q.tx = (b.x - a.x) / L; q.tz = (b.z - a.z) / L;
  });
  return P;
}

export class RennLinien {
  constructor(pool) {
    this.farbe = new Map(); this.punkte = new Map(); this.linien = []; this.key = null;
    for (const kind of ['street', 'drag', 'drift']) {
      const L = pool.filter((p) => p.kind === kind), n = L.length, k = n % 7 ? 7 : 5;   // benachbarte Nummern weit auseinander im Farbkreis
      L.forEach((p, i) => this.farbe.set(p, `hsl(${Math.round((i * k % n) * 360 / n + (kind === 'drift' ? 9 : 0)) % 360}, ${i % 2 ? '95%, 72%' : '100%, 56%'})`));
    }
  }
  // Verlauf eines Rennens (eine Runde); Kreisel und Parcours haben keine Navi-Route
  verlauf(m) {
    const p = m.spot;
    if (this.punkte.has(p)) return this.punkte.get(p);
    let r = m.preview, zu = p.laps > 1;
    if (!r) { zu = true; r = p.rb ? p.rb.path.pts : p.def ? closedSpline(p.def.pts.map(([x, z]) => ({ x, z }))) : null; }
    const v = r && r.length > 1 ? { P: gleich(zu ? [...r, r[0]] : r), zu } : null;
    this.punkte.set(p, v);
    return v;
  }
  // Linien für die sichtbaren Rennen; rechnet nur neu, wenn sich die Auswahl ändert (geduldig: höchstens zweimal je Sekunde)
  setze(marker, geduldig) {
    const key = marker.map((m) => m.spot.id).sort().join();
    if (key === this.key || (geduldig && performance.now() - this.t < 500)) return;
    this.key = key; this.t = performance.now();
    const L = marker.map((m) => ({ m, v: this.verlauf(m) })).filter((l) => l.v).sort((a, b) => (a.m.spot.id < b.m.spot.id ? -1 : 1));
    const grid = new Map(), zelle = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
    L.forEach((l, k) => { for (const q of l.v.P) { const c = zelle(q.x, q.z), g = grid.get(c); if (g) g.push(k, q); else grid.set(c, [k, q]); } });
    const bd = new Float64Array(L.length), bo = new Array(L.length);
    this.linien = L.map((l, k) => {
      const P = l.v.P, ox = [], oz = [];
      for (const q of P) {
        bd.fill(NAH * NAH);
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
          const g = grid.get(zelle(q.x + i * CELL, q.z + j * CELL)); if (!g) continue;
          for (let h = 0; h < g.length; h += 2) {
            const o = g[h + 1], d = (o.x - q.x) ** 2 + (o.z - q.z) ** 2;
            if (d < bd[g[h]] && Math.abs(o.tx * q.tx + o.tz * q.tz) > 0.85) { bd[g[h]] = d; bo[g[h]] = o; }
          }
        }
        bd[k] = 0; bo[k] = q;
        // Querrichtung unabhängig von der Fahrtrichtung, damit alle dieselbe Reihenfolge haben
        const sg = q.tx * 0.92 + q.tz * 0.39 > 0 ? 1 : -1, nx = -q.tz * sg, nz = q.tx * sg;
        let n = 0, rang = 0, mitte = 0;
        for (let h = 0; h < L.length; h++) if (bd[h] < NAH * NAH) { if (h < k) rang++; n++; mitte += (bo[h].x - q.x) * nx + (bo[h].z - q.z) * nz; }
        const off = mitte / n + (rang - (n - 1) / 2) * GAP;
        ox.push(nx * off); oz.push(nz * off);
      }
      const path = new Path2D(), W = 4;   // Versatz über ±16 m glätten
      for (let i = 0; i < P.length; i++) {
        let a = 0, b = 0, c = 0;
        for (let h = Math.max(0, i - W); h <= Math.min(P.length - 1, i + W); h++) { a += ox[h]; b += oz[h]; c++; }
        path[i ? 'lineTo' : 'moveTo'](P[i].x + a / c, P[i].z + b / c);
      }
      if (l.v.zu) path.closePath();
      return { m: l.m, path, farbe: this.farbe.get(l.m.spot) || '#fff', dash: DASH[l.m.kind] || [] };
    });
  }
  // s = Pixel je Meter, (x0, z0) = Weltpunkt oben links; sel = angetipptes Rennen: kräftig, alle anderen blass
  zeichne(ctx, s, x0, z0, sel) {
    const hat = sel && this.linien.some((l) => l.m === sel), px = 1 / s, w = Math.max(BREIT, 1.6 * px);
    if (this.linien.length) { ctx.fillStyle = 'rgba(8,10,16,0.45)'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }   // Karte abdunkeln, damit die Farben leuchten
    ctx.save(); ctx.scale(s, s); ctx.translate(-x0, -z0); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    const strich = (l, breit, farbe, dash) => { ctx.lineWidth = breit; ctx.strokeStyle = farbe; ctx.setLineDash(dash); ctx.stroke(l.path); };
    ctx.globalAlpha = hat ? 0.35 : 1;
    if (!hat) for (const l of this.linien) if (l.m !== sel) strich(l, w + 1.6, '#000', []);
    for (const l of this.linien) if (l.m !== sel) strich(l, w, l.farbe, l.dash);
    ctx.globalAlpha = 1;
    const l = hat && this.linien.find((q) => q.m === sel), b = Math.max(5, 5 * px);
    if (l) { strich(l, b + 5 * px, '#000', []); strich(l, b + 2.5 * px, '#fff', []); strich(l, b, '#000', []); strich(l, b, l.farbe, l.dash); }
    ctx.restore();
  }
}

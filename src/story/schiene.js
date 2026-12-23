// Schiene fürs Intro: Strecke als glatte Linie in Fahrbahnmitte (1-m-Raster). Autos im Intro fahren darauf mit
// Streckenmeter s und seitlichem Versatz lat (+ = rechts), damit jede Szene immer gleich und gut sichtbar abläuft.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const weich = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Schiene {
  constructor(route, races, world) {
    this.world = world;
    let P = [], acc = 0;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      while (acc <= L && L > 0) { const f = acc / L; P.push({ x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), y: lerp(a.y ?? 14, b.y ?? 14, f) }); acc += 1; }
      acc -= L;
    }
    const glatt = (Q, w, keys) => Q.map((q, i) => { const o = { ...q }; const r = Math.min(w, i, Q.length - 1 - i); for (const k of keys) { let s = 0; for (let j = -r; j <= r; j++) s += Q[i + j][k]; o[k] = s / (2 * r + 1); } return o; });
    P = glatt(P, 7, ['x', 'z']);
    const n = P.length;
    // Versatz Navi-Linie → Fahrbahnmitte (Kreuzungen sind zu breit und zählen nicht)
    let last = 0;
    for (let i = 0; i < n; i++) { if (i % 4 === 0) { const g = races.gateAt(P, i, false); if (g.wl + g.wr < 13 && g.wl + g.wr > 7) last = (g.wr - g.wl) / 2; } P[i].off = last; }
    P = glatt(P, 18, ['off']);
    const tan = (Q) => { for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 2)], b = Q[Math.min(n - 1, i + 2)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1; Q[i].tx = (b.x - a.x) / L; Q[i].tz = (b.z - a.z) / L; } };
    tan(P);
    P = glatt(P.map((p) => ({ ...p, x: p.x - p.tz * p.off, z: p.z + p.tx * p.off })), 4, ['x', 'z']);
    tan(P);
    this.P = P; this.n = n; this.len = n - 1;
  }
  at(s, lat = 0) {
    const f = clamp(s, 0, this.n - 1.001), i = Math.floor(f), t = f - i, a = this.P[i], b = this.P[i + 1];
    let tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t); const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
    const x = lerp(a.x, b.x, t) - tz * lat, z = lerp(a.z, b.z, t) + tx * lat;
    return { x, z, y: this.world.topAt(x, z, a.y + 0.8), h: Math.atan2(tx, tz), tx, tz, rx: -tz, rz: tx };
  }
  // Lage eines Punkts: Streckenmeter (Suche ab s0) und seitlicher Versatz
  find(x, z, s0, win = 60) {
    let bi = 0, bd = 1e9;
    for (let i = Math.max(0, Math.floor(s0) - 25); i < Math.min(this.n, s0 + win); i++) { const d = (this.P[i].x - x) ** 2 + (this.P[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const p = this.P[bi];
    return { s: bi + (x - p.x) * p.tx + (z - p.z) * p.tz, lat: -(x - p.x) * p.tz + (z - p.z) * p.tx, d: Math.sqrt(bd) };
  }
  // nächste feste Hauswand links der Straße ab s (mindestens 4 m lang, höchstens weit m neben der Mitte): { s, lat }
  wand(s, bis, weit = 14) {
    const w = this.world;
    const lat = (q) => { const c = this.at(q); for (let l = 5; l < weit; l += 0.25) { const x = c.x - c.rx * l, z = c.z - c.rz * l; if (w.topAt(x, z, c.y + 2) > c.y + 2.2) return l; } return null; };
    for (let q = Math.ceil(s); q < bis; q += 2) { const a = lat(q - 3), b = lat(q), c = lat(q + 3); if (a && b && c && Math.abs(a - b) < 0.6 && Math.abs(c - b) < 0.6) return { s: q, lat: -b }; }
    return null;
  }
}

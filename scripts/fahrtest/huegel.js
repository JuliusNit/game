// Hügel-Test: in der Browser-Konsole des laufenden Spiels (npm run dev) einfügen, danach  huegelTest()  aufrufen.
// Fährt alle Straßenstücke mit Steigung (> 4 %) in beide Richtungen mit festem Tempo auf der rechten Spur ab und zählt, wo das Auto anstößt,
// obwohl es mit 20 km/h frei durchkommt („unsichtbare Wand“). hoch/tief = größte Abweichung Autohöhe − Straße (m).
window.huegelTest = ({ tempi = [72, 150, 220, 300], fps = [60, 25] } = {}) => {
  const g = window.__game, w = g.world(), P = g.player, t0 = performance.now();
  // Straßenstücke mit Steigung, je 60 m Anlauf und Auslauf; rechts neben der Mitte (Mittelstreifen)
  const lines = [], both = []; let steil = 0;
  for (const R of w.W.roads) {
    const n = R.x.length, st = (i) => Math.abs(R.y[Math.min(n - 1, i + 8)] - R.y[i]) / Math.max(1, R.s[Math.min(n - 1, i + 8)] - R.s[i]);
    for (let i = 0; i < n;) {
      if (st(i) < 0.04) { i++; continue; }
      let j = i, l = i; while (j < n && R.s[j] - R.s[l] < 60) { const q = st(j); steil = Math.max(steil, q); if (q >= 0.04) l = j; j++; }
      let a = i; while (a > 0 && R.s[i] - R.s[a] < 60) a--;
      const mk = (sd) => { const o = []; for (let k = a; k < j; k++) { const off = sd * Math.min(3, R.half / 2); o.push({ x: R.x[k] - R.tz[k] * off, z: R.z[k] + R.tx[k] * off, y: R.y[k] }); } return o; };
      if (j - a > 30) { lines.push([R.idx, a]); both.push(mk(1), mk(-1).reverse()); }
      i = j;
    }
  }
  const run = (pts, v, dt) => {
    const c = new P.constructor(P.st, w), A = [0]; for (let i = 1; i < pts.length; i++) A.push(A[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const at = (s) => { while (k < A.length - 2 && A[k + 1] < s) k++; const a = pts[k], b = pts[k + 1], u = (s - A[k]) / (A[k + 1] - A[k] || 1); return [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, a.y + (b.y - a.y) * u, Math.atan2(b.x - a.x, b.z - a.z)]; };
    let k = 0; const hit = [], q0 = at(4); c.reset(q0[0], q0[1], q0[3], w.topAt(q0[0], q0[1], q0[2] + 0.3)); let hi = 0, lo = 0, air = 0, n = 0;
    for (let s = 4; s < A.at(-1) - 6 - v * dt; s += v * dt) {
      const [x, z, y, h] = at(s); c.x = x; c.z = z; c.heading = h; c.vx = v; c.vy = 0; c.w = 0;
      c.update(dt, {}); n++; if (c.airborne) air++;
      const d = c.y - w.topAt(x, z, y + 0.3); if (Math.abs(y - w.topAt(x, z, y + 0.3)) < 0.5) { hi = Math.max(hi, d); lo = Math.min(lo, d); }
      if (c.impact > 1) { hit.push(Math.round(s)); if (Math.abs(c.y - y) > 1) { c.y = y; c.vY = 0; } }
    }
    return { hit, hi, lo, air, n };
  };
  const free = both.map((p) => new Set(run(p, 20 / 3.6, 1 / 20).hit.flatMap((s) => { const o = []; for (let j = -8; j <= 8; j++) o.push(s + j); return o; })));
  const out = { hangstuecke: lines.length, steilste: +steil.toFixed(3) };
  for (const f of fps) for (const t of tempi) {
    let wand = 0, hi = 0, lo = 0, air = 0, n = 0; const wo = [];
    both.forEach((p, i) => { const r = run(p, t / 3.6, 1 / f), b = r.hit.filter((s) => !free[i].has(s)); if (b.length) { wand++; wo.push(i + '@' + b[0]); } hi = Math.max(hi, r.hi); lo = Math.min(lo, r.lo); air += r.air; n += r.n; });
    out[f + 'fps ' + t + 'km/h'] = `Wand auf ${wand} Fahrten, hoch ${hi.toFixed(2)}, tief ${lo.toFixed(2)}, Luft ${(100 * air / n).toFixed(1)}% ${wo.slice(0, 4)}`;
  }
  out.sekunden = (performance.now() - t0) / 1000; return out;
};

// Designs der Garagen-Objekte, die es in mehreren Größen und Farben gibt (24 Voxel/m, Julius, 2026-12-23).
// Jede Funktion bekommt das Objekt aus dem Katalog (w, d, h, stil …) und liefert (Palette) → Modell.
// Farben: A = gewählte Farbe, B = heller, C = dunkler (garagenModelle.js füllt sie je Objekt), Rest feste Palettennummern.
export const A = 240, B = 241, C = 242;
const V = 1 / 24, v = (n) => n / 24;

export function designs({ frei, teppich, rand, SCHRIFT }) {
  // ---------- Sofas ----------
  const STIL = {
    modern: { aw: 4, ah: 15, bh: 21, bd: 6, sitz: 9 },
    lounge: { aw: 6, ah: 12, bh: 17, bd: 7, sitz: 9, sockel: true },
    chester: { aw: 5, ah: 18, bh: 18, bd: 6, sitz: 9, knopf: true },
  };
  const sofa = (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, 0.95, it.d / 2], (P) => {
    // alles in Voxeln ab der linken hinteren Ecke
    const S = STIL[it.stil], N = it.w * 24, T = it.d * 24, b = (x0, y0, z0, x1, y1, z1, c) => P.mb(v(x0) - it.w / 2, v(y0), v(z0) - it.d / 2, v(x1) - it.w / 2, v(y1), v(z1) - it.d / 2, c);
    const art = it.art, H = art === 'hocker', E = art === 'ecke', fertig = art === 'fertig' || art === 'sessel', L = art === 'links' || fertig || art === 'liege' ? S.aw : 0, R = art === 'rechts' || fertig ? S.aw : 0;
    const u = S.sockel ? 2 : 3, vorn = H ? T : T - 1, Li = E ? S.bd : 0;
    if (S.sockel) b(L ? 1 : 0, 0, 1, N - (R ? 1 : 0), 2, vorn - 2, 12); else for (const x of [1, N - 3]) for (const z of [1, T - 4]) b(x, 0, z, x + 2, 3, z + 2, S.knopf ? 29 : 17);
    b(0, u, 0, N, S.sitz, vorn, A);
    if (S.knopf) for (let x = 2; x < N - 1; x += 4) b(x, S.sitz - 3, vorn - 1, x + 1, S.sitz - 2, vorn, C);
    // Sitzkissen: eins je Meter
    const k0 = L + Li, k1 = N - R, n = Math.max(1, Math.round((k1 - k0) / 21)), s = (k1 - k0) / n;
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(k0 + i * s) + (i || !(L + Li) ? 1 : 0), x1 = Math.round(k0 + (i + 1) * s) - (i === n - 1 && !R ? 1 : 0);
      b(x0, S.sitz, H ? 1 : S.bd, x1, S.sitz + 2, T - 1, B);
      if (!H && !S.knopf) b(x0, S.sitz + 2, S.bd, x1, S.bh - 2, S.bd + 2, B);
    }
    if (H) return;
    const lehne = (x0, z0, x1, z1) => { b(x0, S.sitz, z0, x1, S.bh, z1, A); if (S.knopf) b(x0, S.bh - 1, z0, x1, S.bh, z1, B); };
    lehne(0, 0, N, S.bd);
    if (S.knopf) for (let y = S.sitz + 3; y < S.bh - 2; y += 3) for (let x = 2 + ((y / 3) & 1) * 2; x < N - 1; x += 4) if (x >= L && x < N - R) b(x, y, S.bd - 1, x + 1, y + 1, S.bd, C);
    if (E) { lehne(0, 0, S.bd, T); b(0, u, T - 1, N - 1, S.sitz, T, A); if (!S.knopf) b(S.bd, S.sitz + 2, S.bd + 2, S.bd + 2, S.bh - 2, T - 1, B); else for (let z = S.bd + 2; z < T - 1; z += 4) for (let y = S.sitz + 3; y < S.bh - 2; y += 3) b(S.bd - 1, y, z, S.bd, y + 1, z + 1, C); }
    const arm = (x0, x1) => { b(x0, u, 0, x1, S.ah, art === 'liege' ? 22 : vorn, A); if (S.knopf) { b(x0, S.ah - 1, 0, x1, S.ah, art === 'liege' ? 22 : vorn, B); b(x0 + 1, S.ah - 4, vorn - 1, x1 - 1, S.ah - 2, vorn, C); } };
    if (L) arm(0, L); if (R) arm(N - R, N);
  });

  // ---------- Tische ----------
  const flaeche = (it) => [it.w - (it.w === 1 ? 6 * V : 8 * V), it.d - (it.d > 1 ? 8 * V : it.w > 1 ? 8 * V : 6 * V)];   // Platte, bleibt in den Kacheln
  const HT = (it) => (it.h > 1 ? 26 : it.h > 0.7 ? 18 : 10) * V;                                                   // Oberkante Platte
  const tasse = (P, x, y, z) => P.cylY(x, z, 0.05, y, y + v(2), 44);
  const runde = (P, x, z, r, y0, y1, c, rin) => P.cylY(x, z, r, y0, y1, c, rin);
  const T = {
    klassik: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const [w, d] = flaeche(it), h = HT(it), { mb } = P;
      for (const x of [-w / 2 + V, w / 2 - v(3)]) for (const z of [-d / 2 + V, d / 2 - v(3)]) mb(x, 0, z, x + v(2), h - V, z + v(2), C);
      mb(-w / 2 + V, h - v(3), -d / 2 + V, w / 2 - V, h - V, -d / 2 + v(2), C); mb(-w / 2 + V, h - v(3), d / 2 - v(2), w / 2 - V, h - V, d / 2 - V, C);
      mb(-w / 2, h - V, -d / 2, w / 2, h, d / 2, A);
      if (it.h < 0.7) { mb(-w / 2 + v(3), v(3), -d / 2 + v(3), w / 2 - v(3), v(4), d / 2 - v(3), C); mb(-w / 2 + v(4), h, 0, -w / 2 + v(9), h + V, v(6), 18); }
      tasse(P, w / 2 - 0.2, h, -d / 2 + 0.2);
    }),
    rundtisch: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const h = HT(it), r = it.w / 2 - (it.h > 1 ? v(5) : v(2));
      runde(P, 0, 0, r * 0.55, 0, V, 39); runde(P, 0, 0, it.w > 1 ? v(3) : v(1.5), V, h - v(2), 39); runde(P, 0, 0, r * 0.4, h - v(2), h - V, 39);
      runde(P, 0, 0, r, h - V, h, A); runde(P, 0, 0, r, h - V, h, C, r - V * 1.2); tasse(P, r * 0.45, h, -r * 0.3);
      if (it.w > 1) P.cylY(0, 0, v(3), h, h + V, B);
    }),
    industrie: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const [w, d] = flaeche(it), h = HT(it), { mb } = P;
      for (const x of [-w / 2 + v(2), w / 2 - v(4)]) { for (const z of [-d / 2, d / 2 - v(2)]) mb(x, 0, z, x + v(2), h - v(2), z + v(2), 12); mb(x, 0, -d / 2, x + v(2), v(2), d / 2, 12); mb(x, h - v(4), -d / 2, x + v(2), h - v(2), d / 2, 12); }
      if (it.h > 0.7) mb(-w / 2 + v(3), v(4), -V, w / 2 - v(3), v(6), V, 12);
      const n = Math.round(d * 24 / 4); for (let i = 0; i < n; i++) { const z = -d / 2 + i * d / n; mb(-w / 2, h - v(2), z, w / 2, h, z + d / n, i % 2 ? A : B); }
      for (const x of [-w / 2 + v(3), w / 2 - v(4)]) for (let i = 0; i < n; i++) mb(x, h - V, -d / 2 + (i + 0.5) * d / n, x + V, h, -d / 2 + (i + 0.5) * d / n + V, 39);
      tasse(P, w / 2 - 0.25, h, 0.05);
    }),
    glastisch: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const [w, d] = flaeche(it), h = HT(it), { mb } = P;
      for (const x of [-w / 2, w / 2 - V]) for (const z of [-d / 2, d / 2 - V]) mb(x, 0, z, x + V, h, z + V, A);
      for (const y of [v(2), h - V]) { mb(-w / 2 + V, y, -d / 2 + V, w / 2 - V, y + V, d / 2 - V, 58); for (const z of [-d / 2, d / 2 - V]) mb(-w / 2, y, z, w / 2, y + V, z + V, A); for (const x of [-w / 2, w / 2 - V]) mb(x, y, -d / 2, x + V, y + V, d / 2, A); }
      mb(-w / 2 + v(4), v(3), -v(3), -w / 2 + v(9), v(4), v(4), 33); mb(-w / 2 + v(5), v(4), -v(2), -w / 2 + v(9), v(5), v(3), 32); tasse(P, w / 2 - 0.2, h, 0.05);
    }),
    palette: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const [w, d] = flaeche(it), { mb } = P, n = Math.round(w * 24 / 4);
      for (const x of [-w / 2 + V, w / 2 - v(3)]) for (const z of [-d / 2 + V, d / 2 - v(3)]) mb(x, 0, z, x + v(2), v(2), z + v(2), 21);
      for (const y of [2, 6]) {
        for (const z of [-d / 2, -v(1.5), d / 2 - v(3)]) mb(-w / 2, v(y), z, w / 2, v(y + 1), z + v(3), C);
        for (let x = -w / 2; x < w / 2 - V; x += (w - v(4)) / Math.max(2, it.w * 2)) for (const z of [-d / 2, -v(1.5), d / 2 - v(3)]) mb(x, v(y + 1), z, x + v(4), v(y + 3), z + v(3), C);
        for (let i = 0; i < n; i++) mb(-w / 2 + i * w / n, v(y + 3), -d / 2, -w / 2 + (i + 1) * w / n - V, v(y + 4), d / 2, i % 3 ? A : B);
      }
      tasse(P, w / 2 - 0.2, v(10), 0);
    }),
    blocktisch: (it) => frei([-it.w / 2, 0, -it.d / 2, it.w / 2, it.h + 0.2, it.d / 2], (P) => {
      const [w, d] = flaeche(it), { mb } = P; mb(-w / 2 + V, 0, -d / 2 + V, w / 2 - V, V, d / 2 - V, 12); mb(-w / 2, V, -d / 2, w / 2, v(10), d / 2, A);
      const n = it.w; for (let i = 0; i < n; i++) { const x0 = -w / 2 + v(2) + i * (w - v(2)) / n, x1 = x0 + (w - v(2)) / n - v(2); mb(x0, v(3), -d / 2, x1, v(8), d / 2 + V, 0); mb(x0, v(2), -d / 2 + V, x1, v(3), d / 2 - V, C); mb(x0 + v(2), v(3), -v(3), x0 + v(4), v(7), v(3), 32 + i); mb(x0 + v(4), v(3), -v(3), x0 + v(5), v(6), v(3), 31); }
      tasse(P, w / 2 - 0.2, v(10), -0.1);
    }),
    stamm: () => frei([-0.5, 0, -0.5, 0.5, 0.65, 0.5], (P) => {
      for (let y = 0; y < 9; y++) for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const a = Math.atan2(j, i), r = Math.hypot(i, j), R = 8.6 + Math.sin(a * 5) * 0.5 + Math.sin(a * 3 + 1) * 0.6; if (r <= R) P.g.set(P.I(0, P.OX) + i, y, P.I(0, P.OZ) + j, r > R - 1.4 ? 29 : y === 8 && Math.floor(r) % 3 === 2 ? C : y === 8 ? B : A); }
      tasse(P, 0.12, v(9), 0.05);
    }),
    niere: () => frei([-1, 0, -0.5, 1, 0.65, 0.5], (P) => {
      for (const [x, z] of [[-0.55, -0.12], [0.55, -0.12], [0, 0.25]]) for (let y = 0; y < 9; y++) { const t = 1 + (8 - y) * 0.012; P.mb(x * t - V, v(y), z * t - V, x * t + V, v(y + 1), z * t + V, 29); }
      for (let i = -22; i <= 22; i++) for (let j = -11; j <= 11; j++) {
        const innen = (m) => { const x = Math.abs(i), rund = x <= 11 ? Math.abs(j - x * -0.05) <= 9 - m : Math.hypot((x - 11) / 1.05, j + 0.5) <= 9.4 - m; return rund && !(j < 0 && Math.hypot(i / 1.5, j + 13) < 7.5 + m); };
        if (innen(0)) { P.g.set(P.I(0, P.OX) + i, 9, P.I(0, P.OZ) + j, innen(1.3) ? A : 53); }
      }
      P.cylY(0.5, 0.05, 0.12, v(10), v(11), 58); P.cylY(0.5, 0.05, 0.06, v(11), v(12), 31);
    }),
  };

  // ---------- Stühle ----------
  const S = {
    ohrensessel: () => frei([-0.5, 0, -0.5, 0.5, 1.15, 0.5], ({ mb }) => {
      for (const x of [-9, 7]) for (const z of [-10, 7]) mb(v(x), 0, v(z), v(x + 2), v(4), v(z + 2), 29);
      mb(v(-10), v(4), v(-11), v(10), v(9), v(10), A); mb(v(-6), v(9), v(-5), v(6), v(11), v(10), B); mb(v(-8), v(9), v(-11), v(8), v(26), v(-6), A); mb(v(-6), v(11), v(-6), v(6), v(23), v(-4), B);
      for (const s of [-1, 1]) { mb(s * v(10), v(4), v(-11), s * v(6), v(15), v(10), A); mb(s * v(10), v(14), v(-11), s * v(6), v(15), v(10), B); mb(s * v(10), v(15), v(-11), s * v(7), v(25), v(-2), A); }
      for (const y of [14, 18]) for (const x of [-4, 0, 3]) mb(v(x), v(y), v(-4) - V, v(x + 1), v(y + 1), v(-4), C);
    }),
    sitzsack: () => frei([-0.5, 0, -0.5, 0.5, 0.9, 0.5], ({ g, I, OX, OZ }) => {
      const cx = I(0, OX), cz = I(0, OZ);
      for (let y = 0; y < 18; y++) for (let i = -12; i <= 11; i++) for (let j = -12; j <= 11; j++) {
        const hint = Math.max(0, y - 7), z0 = -hint * 0.45, R = y < 8 ? 10 + 1.4 * Math.sin((y + 1) / 9 * Math.PI) : 10.5 * Math.sqrt(Math.max(0, 1 - ((y - 7) / 11) ** 2)) * 0.95, dz = j + 0.5 - z0;
        const r = Math.hypot(i + 0.5, dz * (y > 7 && dz > 0 ? 1.7 : 1)); if (r <= R) g.set(cx + i, y, cz + j, Math.abs(Math.sin(Math.atan2(dz, i + 0.5) * 2.5)) < 0.1 ? C : y > 14 ? B : A);
      }
    }),
    rennsitz: () => frei([-0.5, 0, -0.5, 0.5, 1.2, 0.5], ({ mb }) => {
      mb(v(-9), 0, v(-9), v(-7), v(2), v(9), 12); mb(v(7), 0, v(-9), v(9), v(2), v(9), 12); for (const z of [-7, 5]) mb(v(-7), v(1), v(z), v(7), v(2), v(z + 2), 39); mb(v(-3), v(2), v(-4), v(3), v(6), v(3), 39);
      mb(v(-7), v(6), v(-7), v(7), v(9), v(9), 12); mb(v(-5), v(9), v(-5), v(5), v(10), v(9), A);
      for (const s of [-1, 1]) { mb(s * v(8), v(7), v(-7), s * v(5), v(12), v(9), 12); mb(s * v(8), v(11), v(-7), s * v(6), v(12), v(9), A); mb(s * v(8), v(12), v(-9), s * v(5), v(22), v(-4), 12); mb(s * v(8), v(12), v(-4), s * v(6), v(22), v(-3), A); }
      mb(v(-6), v(9), v(-9), v(6), v(27), v(-6), 12); mb(v(-5), v(10), v(-6), v(5), v(20), v(-5), A); mb(v(-4), v(23), v(-6), v(4), v(26), v(-5), A);
      for (const s of [-1, 1]) { mb(s * v(4), v(20), v(-9), s * v(2), v(22), v(-5), 0); mb(s * v(4), v(10), v(-5), s * v(2), v(20), v(-5) + V, 18); }
    }),
    buerostuhl: () => frei([-0.5, 0, -0.5, 0.5, 1.35, 0.5], ({ mb, cylY }) => {
      mb(v(-8), v(2), -V, v(8), v(3), V, 39); mb(-V, v(2), v(-8), V, v(3), v(8), 39); for (const [x, z] of [[-8, 0], [8, 0], [0, -8], [0, 8]]) mb(v(x - 1), 0, v(z - 1), v(x + 1), v(2), v(z + 1), 21);
      cylY(0, 0, v(1.5), v(3), v(10), 17); mb(v(-6), v(10), v(-6), v(6), v(12), v(7), 12); mb(v(-4), v(12), v(-5), v(4), v(13), v(7), A);
      mb(v(-6), v(12), v(-8), v(6), v(30), v(-6), 12); mb(v(-4), v(13), v(-6), v(4), v(25), v(-5), A); mb(v(-3), v(26), v(-6), v(3), v(29), v(-4), B);
      for (const s of [-1, 1]) { mb(s * v(7), v(14), v(-7), s * v(5), v(24), v(-4), 12); mb(s * v(9), v(17), v(-4), s * v(7), v(18), v(4), 12); mb(s * v(8), v(11), -V, s * v(7), v(17), V, 39); }
    }),
    stuhl: () => frei([-0.3, 0, -0.3, 0.3, 0.95, 0.3], ({ mb }) => {
      for (const x of [-5, 4]) { mb(v(x), 0, v(-5), v(x + 1), v(21), v(-4), C); mb(v(x), 0, v(4), v(x + 1), v(10), v(5), C); mb(v(x), v(4), v(-4), v(x + 1), v(5), v(4), C); }
      mb(v(-5), v(10), v(-5), v(5), v(11), v(5), A); for (const y of [13, 16, 19]) mb(v(-4), v(y), v(-5), v(4), v(y + 2), v(-4), A);
    }),
    stuhl_polster: () => frei([-0.3, 0, -0.3, 0.3, 0.95, 0.3], ({ mb }) => {
      for (const x of [-5, 4]) for (const z of [-5, 4]) mb(v(x), 0, v(z), v(x + 1), v(9), v(z + 1), 29);
      mb(v(-5), v(9), v(-5), v(5), v(12), v(5), A); mb(v(-5), v(12), v(-5), v(5), v(21), v(-3), A); mb(v(-4), v(12), v(-3), v(4), v(20), v(-2), B); for (const x of [-2, 1]) for (const y of [14, 17]) mb(v(x), v(y), v(-3), v(x + 1), v(y + 1), v(-2), C);
    }),
    barhocker: () => frei([-0.3, 0, -0.3, 0.3, 0.85, 0.3], ({ cylY }) => { cylY(0, 0, v(5.5), 0, V, 17); cylY(0, 0, v(1.2), V, v(16), 17); cylY(0, 0, v(4.5), v(6), v(7), 17, v(3.4)); cylY(0, 0, v(1.9), v(6), v(7), 17); cylY(0, 0, v(5), v(16), v(17), 17); cylY(0, 0, v(5), v(17), v(19), A); cylY(0, 0, v(3), v(19) - V, v(19), B); }),
    rollhocker: () => frei([-0.3, 0, -0.3, 0.3, 0.55, 0.3], ({ mb, cylY }) => { for (const x of [-5, 3]) for (const z of [-5, 3]) { mb(v(x), 0, v(z), v(x + 2), v(2), v(z + 2), 21); mb(v(x), v(2), v(z), v(x + 1), v(9), v(z + 1), 39); } mb(v(-5), v(3), v(-5), v(5), v(4), v(5), 39); mb(v(-4), v(4), v(-3), 0, v(5), v(2), 18); cylY(0, 0, v(6), v(9), v(11), A); cylY(0, 0, v(6), v(9), v(10), C, v(5)); }),
  };

  // ---------- Teppiche (i, j = Voxel) ----------
  const flach = (fn) => (it) => teppich(it.w, it.d, (i, j, nx, nz) => fn(i, j, nx, nz, it));
  const TEP = {
    perser: flach((i, j, nx, nz) => {
      const r = rand(i, j, nx, nz); if (i === 0 || i === nx - 1) return j % 2 ? 53 : 0; if (r < 3) return A; if (r < 4) return 53; if (r < 8) return (i + j) % 4 < 2 ? C : 53; if (r < 9) return 53;
      const u = (Math.abs(i - nx / 2 + 0.5) / 1.5 + Math.abs(j - nz / 2 + 0.5)) * 48 / nz; if (nz < 30) return u < 7 ? 53 : u < 13 ? C : A; return u < 5 ? 53 : u < 10 ? C : u < 11.5 ? 53 : (i % 8 === 4 && j % 8 === 4) ? 53 : A;
    }),
    rund: flach((i, j, nx, nz) => { const r = Math.hypot(i - nx / 2 + 0.5, j - nz / 2 + 0.5) / nx * 48; return r > 23.6 ? 0 : r > 21 ? 13 : r > 15 ? A : r > 13 ? 13 : r > 6 ? C : 13; }),
    flor: flach((i, j, nx, nz) => (rand(i, j, nx, nz) === 0 && (i + j) % 2 ? 0 : (i * 7 + j * 13 + ((i * j) % 5)) % 11 === 0 ? B : A)),
    streifen: flach((i, j, nx) => (i === 0 || i === nx - 1 ? (j % 2 ? 13 : 0) : [A, A, 13, C, C, 13, A, B][(i >> 1) % 8])),
    rauten: flach((i, j, nx, nz) => { if (rand(i, j, nx, nz) < 1) return A; const a = (i + j) % 16, b = (((i - j) % 16) + 16) % 16; return a < 1 || b < 1 ? 12 : a === 8 && b === 8 ? 12 : A; }),
    retro: flach((i, j, nx, nz) => { const q = i < nx / 2, r = Math.hypot(q ? i : nx - 1 - i, q ? nz - 1 - j : j); const k = Math.floor(r / 5); return k > 8 ? 53 : [A, 13, C, B, 53, A, 13, C, 53][k]; }),
    ziel: flach((i, j, nx) => (rand(i, 9, nx, 99) < 2 ? A : ((i - 2) >> 2) + (j >> 2) & 1 ? 12 : 13)),
    strasse: flach((i, j, nx, nz) => {
      const x = Math.abs(i - nx / 2 + 0.5), y = Math.abs(j - nz / 2 + 0.5), r = Math.hypot(Math.max(0, x - 13), y), m = Math.abs(r - 15);
      if (m < 0.6) return (x > 13 ? Math.floor(Math.atan2(y, x - 13) * 6) : i >> 2) % 2 ? 13 : 39; if (m < 5) return 39; if (m < 6) return 13;
      if (r < 9 && x < 9 && y < 4) return x > 7 || y > 2 ? 13 : 57; return (i * 5 + j * 11) % 17 === 0 ? 51 : 50;
    }),
    felge: flach((i, j, nx, nz) => { const x = i - nx / 2 + 0.5, y = j - nz / 2 + 0.5, r = Math.hypot(x, y); if (r > 23.6) return 0; if (r > 18.5) return Math.floor(r) === 21 ? 39 : 21; if (r > 16) return A; const a = ((Math.atan2(y, x) / Math.PI / 2 * 5) % 1 + 1) % 1; return r < 2.5 ? 18 : r < 5 || Math.abs(a - 0.5) * r < 2 ? A : 12; }),
    gummi: flach((i, j, nx, nz) => (rand(i, j, nx, nz) < 1 ? A : i % 3 === 1 && j % 3 === 1 ? 39 : 21)),
  };

  // ---------- Wand ----------
  // Motiv-Poster: W × Hh Voxel, a/b = 0..1 im Bild (b von unten)
  const MOTIV = {
    sonne: (a, b, x, y, W, H, s) => {
      const dx = (a - 0.5) * s, dy = b - 0.52, r = Math.hypot(dx, dy * 1.5);
      if (b < 0.32) { const m = Math.abs(a - 0.5) * s / (0.05 + (0.32 - b) * 1.7); return m < 0.12 && y % 4 < 2 ? 13 : m < 1 ? 12 : m < 1.15 ? 13 : C; }
      if (r < 0.36 && !(dy < 0.08 && y % 3 === 0)) return b > 0.55 ? 11 : 31; return b > 0.85 ? C : b > 0.6 ? A : B;
    },
    berg: (a, b, x, y, W, H, s) => {
      const g = 0.82 - Math.abs(a - 0.45) * s * 0.95, g2 = 0.62 - Math.abs(a - 0.85) * s * 0.9, weg = 0.5 + Math.sin(b * 20) * 0.22 * (0.62 - b) / 0.5;
      if (b < 0.55 && Math.abs(a - weg) * s < 0.03 + (0.6 - b) * 0.09) return 13; if (b < g) return b > 0.66 + (x % 3) * 0.02 ? 13 : a < 0.45 ? C : 39; if (b < g2) return C; return Math.hypot((a - 0.8) * s, b - 0.86) < 0.07 ? 13 : b > 0.7 ? A : B;
    },
    stadt: (a, b, x, y) => { const k = Math.floor(x / 4), h = 0.25 + ((k * 7919 + 13) % 17) / 17 * 0.42; if (b < h) return x % 4 !== 3 && y % 3 === 1 && (k * 31 + y * 17 + x) % 5 < 3 ? 11 : 12; return Math.hypot(a - 0.75, (b - 0.85) * 1.4) < 0.1 ? 13 : (x * 13 + y * 29) % 53 === 0 ? 13 : b > 0.72 ? C : A; },
    kolben: (a, b, x, y, W, H, s) => { const X = (a - 0.5) * s; if (b > 0.62 && b < 0.86 && Math.abs(X) < 0.22) return b > 0.8 && y % 2 ? 12 : 13; const st = Math.abs(X) < 0.05 + (0.62 - b) * 0.09; if (b > 0.28 && b <= 0.62 && st) return Math.hypot(X, b - 0.6) < 0.04 ? 12 : 17; const r = Math.hypot(X, (b - 0.24) * 1.35); if (r < 0.17) return r < 0.08 ? A : 13; return b < 0.08 || b > 0.94 ? C : A; },
    turbo: (a, b, x, y, W, H, s) => { const X = (a - 0.47) * s, Y = (b - 0.5) * 1.35, r = Math.hypot(X, Y), w = Math.atan2(Y, X); if (Y > 0.18 && Y < 0.36 && X > 0 && X < 0.42) return X > 0.37 ? 39 : 17; if (r < 0.36) { if (r < 0.05) return 11; if (r < 0.2) return Math.sin(w * 8 + r * 22) > 0 ? 13 : 39; return r < 0.225 ? 12 : 17; } return b < 0.1 ? 12 : (x + y) % 9 === 0 ? C : A; },
    spur: (a, b, x, y, W, H, s) => { for (const o of [0, 0.17]) { const m = 0.22 + o + 0.32 * Math.sin(b * 2.8); if (Math.abs(a - m) * s < 0.045) return y % 3 ? 12 : 39; } return Math.abs(a - 0.92) < 0.045 ? 13 : (x * 7 + y * 3) % 31 === 0 ? C : A; },
  };
  const motiv = (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.09], ({ g, I, OX }) => {
    const W = it.w * 12 - 4, H = it.h * 12 - 4, x0 = I(0, OX) - W / 2;
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const rnd = i === 0 || j === 0 || i === W - 1 || j === H - 1; g.set(x0 + i, 2 + j, 1, rnd ? 12 : MOTIV[it.motiv]((i + 0.5) / W, (j + 0.5) / H, i, j, W, H, W / H * 1.35)); }
  });
  const FL = {
    ziel: (a, b, i, j, k) => (Math.floor(i / k) + Math.floor(j / k) & 1 ? 12 : 13), de: (a, b) => (b > 0.667 ? 12 : b > 0.333 ? 30 : 11), it: (a) => (a < 0.333 ? 32 : a < 0.667 ? 13 : 30), fr: (a) => (a < 0.333 ? 33 : a < 0.667 ? 13 : 30),
    jp: (a, b) => (Math.hypot((a - 0.5) * 1.6, b - 0.5) < 0.3 ? 30 : 13), se: (a, b) => (Math.abs(a - 0.36) < 0.06 || Math.abs(b - 0.5) < 0.1 ? 11 : 33), es: (a, b) => (b > 0.75 || b < 0.25 ? 30 : 11), at: (a, b) => (b > 0.667 || b < 0.333 ? 30 : 13), pl: (a, b) => (b > 0.5 ? 13 : 30),
  };
  const flagge = (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.13], ({ mb, g, I, OX }) => {
    const W = it.w * 12 - 4, H = Math.round(W * 0.62), top = it.h * 12 - 2, x0 = I(0, OX) - W / 2; mb(-W / 48 - V, v(top), 0, W / 48 + V, v(top + 1), v(2), 17);
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) g.set(x0 + i, top - H + j, 1 + (Math.sin(i * 0.5) > 0.4 ? 1 : 0), FL[it.farbe]((i + 0.5) / W, (j + 0.5) / H, i, j, it.w > 3 ? 7 : 4));
  });
  const ZUSATZ = { A: ['###', '#.#', '###', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'], E: ['###', '#..', '##.', '#..', '###'], U: ['#.#', '#.#', '#.#', '#.#', '###'], B: ['##.', '#.#', '##.', '#.#', '##.'], O: ['###', '#.#', '#.#', '#.#', '###'], G: ['###', '#..', '#.#', '#.#', '###'], P: ['###', '#.#', '###', '#..', '#..'], N: ['#.#', '###', '###', '###', '#.#'] };
  const kontrast = (it) => (it.farbe === 'cyan' ? 60 : 59);
  const neon = (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.13], ({ g, I, OX }) => {
    const n = it.text.length, k = it.w > 5 ? 3 : 2, W = it.w * 12 - 4, H = it.h * 12 - 6, x0 = I(0, OX) - W / 2, y0 = 3, bw = (n * 4 - 1) * k, tx = I(0, OX) - Math.floor(bw / 2), ty = y0 + Math.floor((H + 5 * k) / 2);
    g.box(x0, y0, 1, x0 + W - 1, y0 + H - 1, 1, 45); const c = kontrast(it);
    g.box(x0 + 1, y0 + 1, 2, x0 + W - 2, y0 + 1, 2, c); g.box(x0 + 1, y0 + H - 2, 2, x0 + W - 2, y0 + H - 2, 2, c); g.box(x0 + 1, y0 + 1, 2, x0 + 1, y0 + H - 2, 2, c); g.box(x0 + W - 2, y0 + 1, 2, x0 + W - 2, y0 + H - 2, 2, c);
    [...it.text].forEach((ch, q) => (SCHRIFT[ch] || ZUSATZ[ch]).forEach((z, r) => [...z].forEach((p, s) => { if (p === '#') g.box(tx + (q * 4 + s) * k, ty - (r + 1) * k, 3, tx + (q * 4 + s) * k + k - 1, ty - r * k - 1, 3, A); })));
  });
  const FORM = {   // # = Leuchtstoff, je Zeichen 2 × 2 Voxel
    blitz: ['....###', '...###.', '..###..', '.###...', '######.', '...###.', '..###..', '.###...', '.##....', '##.....', '#......'],
    herz: ['.##.##.', '#..#..#', '#.....#', '#.....#', '.#...#.', '..#.#..', '...#...'],
    auto: ['......######........', '.....#..#...#.......', '....#...#....#......', '.####################', '#...................#', '#..###.........###..#', '.##...#########...##.', '..#...#.......#...#..', '...###.........###...'],
  };
  const neonform = (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.13], ({ g, I, OX }) => {
    const f = FORM[it.form], w = Math.max(...f.map((z) => z.length)), x0 = I(0, OX) - w, y1 = it.h * 6 + f.length;
    f.forEach((z, r) => [...z].forEach((p, s) => { if (p === '#') { g.box(x0 + s * 2, y1 - r * 2 - 2, 1, x0 + s * 2 + 1, y1 - r * 2 - 1, 1, 45); g.box(x0 + s * 2, y1 - r * 2 - 2, 2, x0 + s * 2 + 1, y1 - r * 2 - 1, 2, A); } }));
  });
  const scheibe = (P, fn) => { const cx = P.I(0, P.OX), cy = Math.round(P.ym * 24); for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) fn(cx + i, cy + j, i + 0.5, j + 0.5, Math.hypot(i + 0.5, j + 0.5)); };
  const uhr = (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.1], (P) => {
    const R = it.w * 6 - 0.6, k = it.w; P.ym = it.h / 4;
    scheibe(P, (i, j, x, y, r) => { if (r > R) return; P.g.set(i, j, 1, 12); const w = Math.atan2(y, x) / Math.PI * 6; P.g.set(i, j, 2, r > R - k * 0.9 ? A : k > 1 && r > R - 3.4 && Math.abs(w - Math.round(w)) < 0.16 ? 12 : 13); });
    const cx = P.I(0, P.OX), cy = it.h * 6; P.g.box(cx - (k > 1 ? 1 : 0), cy, 2, cx, cy + (k > 1 ? 7 : 3), 2, 12); P.g.box(cx, cy - (k > 1 ? 1 : 0), 2, cx + (k > 1 ? 5 : 2), cy, 2, 12); if (k > 1) P.g.box(cx - 5, cy - 2, 2, cx, cy - 2, 2, 18);
  });
  const felge5 = (it) => frei([-0.5, 0, 0, 0.5, 1, 0.3], (P) => {
    const n = it.arme ?? 5; P.ym = 0.5;
    scheibe(P, (i, j, x, y, r) => {
      if (r > 11) return; const z = (a, b, c) => { for (let q = a; q <= b; q++) P.g.set(i, j, q, c); };
      if (r > 9.2) { z(1, 5, A); if (r < 10) P.g.set(i, j, 5, C); return; } z(1, 1, 45);
      const a = Math.atan2(y, x) / Math.PI / 2;
      if (r < 1.3) z(2, 5, 18); else if (r < 2.6) z(2, 4, C);
      else if (!n) { const s = ((a * 20) % 1 + 1) % 1; z(3, 3, A); if (r > 5 && r < 8.2 && s < 0.4) z(2, 3, 45); }
      else if (n === 10) { const d1 = ((a * 10 + r * 0.055) % 1 + 1) % 1, d2 = ((a * 10 - r * 0.055 + 10) % 1 + 1) % 1; if (Math.abs(d1 - 0.5) * r < 0.95 || Math.abs(d2 - 0.5) * r < 0.95) z(3, 4, A); }
      else { const s = ((a * n + 0.25) % 1 + 1) % 1, q = Math.abs(s - 0.5) * r * 2 * Math.PI / n; if (q < 1.9 - r * 0.07) z(2, 4, q < 0.7 ? B : A); }
    });
  });
  const pokal = (P, x, y, z, c, k = 0) => { P.mb(x - V, y, z - V, x + V, y + V, z + V, 29); P.mb(x - V / 2, y + V, z - V / 2, x + V / 2, y + v(2), z + V / 2, c); P.cylY(x, z, v(1.6), y + v(2), y + v(4 + k), c); };
  const W = {
    motiv, flagge, neon, neonform, uhr, felge5,
    wandregal: (it) => frei([-it.w / 4, 0, 0, it.w / 4, 0.5, 0.3], (P) => { const w = it.w / 4 - V; P.mb(-w, v(2), 0, w, v(3), v(6), A); for (const s of [-1, 1]) P.mb(s * (w - v(2)), 0, 0, s * (w - v(3)), v(2), v(4), 12); const n = it.w * 2; for (let i = 0; i < n; i++) { const x = -w + v(3) + i * (2 * w - v(6)) / (n - 1); if (i % 3 === 2) P.mb(x - v(2), v(3), V, x + v(2), v(7), v(2), 30 + (i % 5)); else pokal(P, x, v(3), v(3), i % 3 ? 17 : 53, i % 2); } }),
    spiegel: () => frei([-0.25, 0, 0, 0.25, 1, 0.1], ({ mb }) => { mb(v(-5), v(1), 0, v(5), v(23), v(2), A); mb(v(-4), v(2), V, v(4), v(22), v(2), 58); for (let k = 0; k < 7; k++) mb(v(-3 + k), v(12 + k), V, v(-2 + k), v(14 + k), v(2), 13); }),
    wandroehre: (it) => frei([-it.w / 4, 0, 0, it.w / 4, 0.5, 0.15], ({ mb }) => { const w = it.w / 4 - v(1); mb(-w, v(5), 0, w, v(8), V, 17); for (const s of [-1, 1]) mb(s * w, v(5), V, s * (w - v(2)), v(8), v(3), 39); mb(-w + v(2), v(6), V, w - v(2), v(7), v(2), A); }),
    wandring: (it) => frei([-it.w / 4, 0, 0, it.w / 4, it.h / 2, 0.13], (P) => { P.ym = it.h / 4; const R = it.w * 6 - 1; scheibe(P, (i, j, x, y, r) => { if (r > R || r < R - 3) return; P.g.set(i, j, 1, 45); if (r < R - 0.8 && r > R - 2.3) P.g.set(i, j, 2, A); }); }),
    hangschrank: (it) => frei([-it.w / 4, 0, 0, it.w / 4, 0.5, 0.35], ({ mb }) => { const n = it.w / 2, w = it.w / 4 - V; mb(-w, V, 0, w, v(11), v(6), C); for (let i = 0; i < n * 2; i++) { const s = 2 * w / (n * 2), x = -w + i * s; mb(x + (i ? V / 2 : 0), V, v(6), x + s - V, v(11), v(7), A); mb(i % 2 ? x + V : x + s - v(3), v(4), v(7), i % 2 ? x + v(2) : x + s - v(2), v(7), v(8), 17); } }),
  };

  // ---------- Lampen ----------
  const L = {
    lampe_schirm: (it) => frei([-0.35, 0, -0.35, 0.35, 1.8, 0.35], ({ cylY }) => { const k = it.h > 1.2 ? 0 : 17; cylY(0, 0, 0.17, 0, V, 39); cylY(0, 0, 0.03, V, v(33 - k), 53); for (let q = 0; q < 8; q++) cylY(0, 0, 0.25 - q * 0.0125, v(31 - k + q), v(32 - k + q), q === 0 || q === 7 ? 53 : A, q === 7 ? -1 : 0.16); }),
    lampe_dreibein: () => frei([-0.45, 0, -0.45, 0.45, 1.65, 0.45], ({ g, I, OX, OZ, cylY }) => { for (const a of [0.5, 2.6, 4.7]) for (let y = 0; y < 26; y++) { const r = 0.36 * (1 - y / 27), x = I(Math.cos(a) * r, OX), z = I(Math.sin(a) * r, OZ); g.box(x - 1, y, z - 1, x, y, z, A); } cylY(0, 0, v(2), v(25), v(27), 39); for (let q = 0; q < 10; q++) cylY(0, 0, v(7), v(27 + q), v(28 + q), q === 0 || q === 9 ? 13 : 14, q === 9 ? -1 : v(5)); }),
    lampe_bogen: () => frei([-0.5, 0, -0.3, 0.5, 2.05, 0.3], ({ g, cylY, I, OX, OY, OZ }) => {
      cylY(-0.3, 0, 0.17, 0, v(2), 13); for (let i = 0; i <= 60; i++) { const t = i / 60, x = -0.3 + 0.62 * t * t, y = 0.08 + 1.85 * Math.sin(t * Math.PI * 0.62), a = I(x, OX), b = I(y, OY), c = I(0, OZ); g.box(a, b, c - 1, a, b, c, A); }
      for (let k = 0; k < 4; k++) cylY(0.32, 0, 0.09 + k * 0.025, 1.6667 - k * V, 1.7084 - k * V, A); cylY(0.32, 0, 0.12, 1.5, 1.5417, 14);
    }),
    lampe_kugel: (it) => frei([-0.45, 0, -0.45, 0.45, 0.95, 0.45], ({ g, cylY, I, OX, OZ }) => { const R = it.h > 0.6 ? 9.5 : 5.5; cylY(0, 0, v(R * 0.45), 0, V, 12); const cx = I(0, OX), cz = I(0, OZ); for (let x = -10; x < 10; x++) for (let z = -10; z < 10; z++) for (let y = 0; y < 20; y++) if (Math.hypot(x + 0.5, z + 0.5, y + 0.5 - R) <= R) g.set(cx + x, y + 1, cz + z, A); }),
    lampe_led: (it) => frei([-0.2, 0, -0.2, 0.2, 1.65, 0.2], ({ mb }) => { const h = it.h > 1.2 ? 38 : 21; mb(v(-4), 0, v(-4), v(4), V, v(4), 12); mb(v(-2), V, v(-2), v(2), v(h), v(2), 12); for (const s of [-1, 1]) mb(-V, v(2), s * v(2), V, v(h - 1), s * v(3), A); }),
    lampe_lava: () => frei([-0.3, 0, -0.3, 0.3, 1.25, 0.3], ({ cylY }) => { for (let y = 0; y < 7; y++) cylY(0, 0, v(5.2 - y * 0.35), v(y), v(y + 1), 17); for (let y = 7; y < 25; y++) { const R = 3.2 + 1.3 * Math.sin((y - 7) / 18 * Math.PI) - (y - 7) * 0.04; cylY(0, 0, v(R), v(y), v(y + 1), [9, 10, 11, 14, 15, 18, 19, 20, 23].includes(y) ? A : C); } for (let y = 25; y < 29; y++) cylY(0, 0, v(3 - (y - 25) * 0.5), v(y), v(y + 1), 17); }),
  };

  // ---------- Möbel, Spiele, Sport ----------
  const bildschirm = (mb, w, y0, y1, z) => { mb(-w - V, y0 - V, z - v(2), w + V, y1 + V, z, 12); mb(-w, y0, z, w, y1, z + V, 62); mb(-w, y0, z, w, y0 + (y1 - y0) * 0.35, z + V, 39); mb(-v(2), y0, z, v(2), y0 + v(2), z + V, 13); mb(-v(5), y0 + v(3), z, v(5), y0 + v(6), z + V, 18); mb(-v(3), y0 + v(6), z, v(3), y0 + v(8), z + V, 12); };
  const X = {
    schreibtisch: () => frei([-1, 0, -0.5, 1, 1.35, 0.5], (P) => {
      const { mb } = P; for (const x of [-21, 19]) mb(v(x), 0, v(-9), v(x + 2), v(17), v(9), C); mb(v(-22), v(17), v(-10), v(22), v(18), v(10), A); mb(v(8), v(5), v(-8), v(19), v(17), v(9), C); for (const y of [6, 10, 14]) { mb(v(9), v(y), v(9), v(18), v(y + 3), v(10), A); }
      mb(v(-3), v(18), v(-6), v(3), v(19), v(-2), 12); mb(-V, v(19), v(-5), V, v(22), v(-4), 12); mb(v(-10), v(21), v(-4), v(10), v(31), v(-3), 12); mb(v(-9), v(22), v(-3), v(9), v(30), v(-2), 62); mb(v(-9), v(22), v(-3), v(9), v(25), v(-2), 39); mb(v(-3), v(24), v(-3), v(3), v(26), v(-2), 18);
      mb(v(-7), v(18), v(3), v(4), v(19), v(7), 12); mb(v(-6), v(18), v(4), v(3), v(19) + V / 2, v(6), 39); mb(v(6), v(18), v(4), v(8), v(19), v(7), 12); mb(v(13), v(18), v(-7), v(18), v(28), v(5), 12); mb(v(14), v(20), v(5), v(17), v(27), v(5) + V, 60);
    }),
    theke: (it) => frei([-it.w / 2, 0, -0.5, it.w / 2, 1.35, 0.5], (P) => {
      const w = it.w / 2 - v(2), { mb } = P; mb(-w + V, 0, v(-6), w - V, v(2), v(4), 12); mb(-w, v(2), v(-7), w, v(24), v(5), C); const n = it.w * 3; for (let i = 0; i < n; i++) { const s = 2 * w / n; mb(-w + i * s + V, v(4), v(5), -w + (i + 1) * s - V, v(22), v(6), A); }
      mb(-w - V, v(24), v(-9), w + V, v(26), v(8), B); mb(-w, v(4), v(8), w, v(5), v(9), 53); for (let i = 0; i <= it.w; i++) mb(-w + i * (2 * w - V) / it.w, v(4), v(5), -w + i * (2 * w - V) / it.w + V, v(5), v(9), 53);
      mb(v(-3), v(26), v(-4), v(3), v(27), v(1), 39); mb(-V, v(27), v(-3), V, v(32), v(-1), 53); mb(-V, v(30), v(-1), V, v(31), v(1), 53); for (const x of [-w + v(5), -w + v(8), w - v(6)]) { P.cylY(x, 0, v(1.4), v(26), v(29), 11); P.cylY(x, 0, v(1.4), v(29), v(30), 13); }
    }),
    hantelregal: () => frei([-1, 0, -0.5, 1, 1, 0.5], (P) => { const { mb } = P; for (const s of [-1, 1]) { mb(s * v(20), 0, v(-9), s * v(18), v(20), v(-7), A); mb(s * v(20), 0, v(-9), s * v(18), v(2), v(7), A); } for (const [y, z] of [[6, -2], [15, -6]]) { mb(v(-20), v(y), v(z - 1), v(20), v(y + 1), v(z + 8), A); for (let i = 0; i < 6; i++) { const x = v(-17 + i * 6.4), r = v(2.6 - (i % 3) * 0.4); for (const dz of [0, 5]) P.mb(x, v(y + 1), v(z + dz), x + v(4), v(y + 1) + r * 1.7, v(z + dz + 2), 21); P.mb(x + V, v(y + 2), v(z + 2), x + v(3), v(y + 3), v(z + 5), 17); } } }),
    laufband: () => frei([-0.5, 0, -1, 0.5, 1.45, 1], ({ mb }) => { mb(v(-9), 0, v(-20), v(9), v(4), v(21), 39); mb(v(-7), v(3), v(-17), v(7), v(5), v(21), 21); for (const s of [-1, 1]) { mb(s * v(9), v(3), v(-17), s * v(7), v(5), v(21), A); mb(s * v(9), v(4), v(-19), s * v(7), v(30), v(-17), A); mb(s * v(9), v(23), v(-17), s * v(7), v(25), v(-6), 12); } mb(v(-9), v(3), v(-21), v(9), v(7), v(-15), A); mb(v(-9), v(27), v(-20), v(9), v(33), v(-17), 12); mb(v(-6), v(28), v(-17), v(6), v(32), v(-16), 62); mb(v(-4), v(29), v(-16), v(4), v(30), v(-16) + V / 2, 59); }),
    billard: () => frei([-1.5, 0, -1, 1.5, 1, 1], (P) => {
      const { mb } = P, X1 = 30, Z1 = 17; for (const x of [-26, 22]) for (const z of [-14, 10]) mb(v(x), 0, v(z), v(x + 4), v(14), v(z + 4), 29); mb(v(-X1 + 1), v(13), v(-Z1 + 1), v(X1 - 1), v(18), v(Z1 - 1), 29); mb(v(-X1), v(18), v(-Z1), v(X1), v(21), v(Z1), 16); mb(v(-X1 + 3), v(20), v(-Z1 + 3), v(X1 - 3), v(21), v(Z1 - 3), 0); mb(v(-X1 + 3), v(18), v(-Z1 + 3), v(X1 - 3), v(20), v(Z1 - 3), A);
      for (const x of [-X1 + 2, -2, X1 - 5]) for (const z of [-Z1 + 2, Z1 - 5]) mb(v(x), v(19), v(z), v(x + 3), v(21), v(z + 3), 12);
      let k = 0; for (let r = 0; r < 4; r++) for (let q = 0; q <= r; q++) mb(v(10 + r * 2), v(20), v(-r + q * 2), v(11 + r * 2), v(21), v(-r + q * 2 + 1), [11, 33, 30, 34, 31, 32, 12, 18, 36, 11][k++]); mb(v(-14), v(20), 0, v(-13), v(21), V, 13); mb(v(-28), v(21), v(4), v(-6), v(22), v(5), 53);
    }),
    kicker: () => frei([-1, 0, -0.5, 1, 1.05, 0.5], ({ mb }) => {
      for (const x of [-16, 13]) for (const z of [-8, 5]) mb(v(x), 0, v(z), v(x + 3), v(14), v(z + 3), 12); mb(v(-17), v(14), v(-9), v(17), v(22), v(9), A); mb(v(-15), v(17), v(-7), v(15), v(22), v(7), 0); mb(v(-15), v(16), v(-7), v(15), v(17), v(7), 50); mb(-V / 2, v(16), v(-7), V / 2, v(17), v(7), 13);
      for (let i = 0; i < 8; i++) { const x = v(-14 + i * 4), s = i % 2 ? 1 : -1; mb(x, v(20), v(-12), x + V, v(21), v(12), 17); mb(x, v(20), s * v(10), x + V, v(21), s * v(12), 12); for (const z of i === 0 || i === 7 ? [0] : [-4, 0, 4]) mb(x, v(18), v(z), x + V, v(21), v(z + 1), [0, 3, 5, 6].includes(i) ? 57 : 18); }
    }),
    musikbox: () => frei([-0.5, 0, -0.5, 0.5, 1.7, 0.5], ({ mb, g, I, OX, OZ }) => {
      const cx = I(0, OX), z0 = I(v(-9), OZ), z1 = I(v(3), OZ); for (let i = -9; i < 9; i++) for (let j = 1; j < 38; j++) { const r = j > 28 ? Math.hypot(i + 0.5, j - 28.5) : Math.abs(i + 0.5); if (r > 9) continue; g.box(cx + i, j, z0, cx + i, j, z1, A); if (r > 6.5 && r < 8.2 && j > 3) g.set(cx + i, j, z1 + 1, j % 12 < 4 ? 59 : j % 12 < 8 ? 60 : 14); else if (r <= 6.2) g.set(cx + i, j, z1 + 1, j > 22 ? (Math.hypot(i + 0.5, j - 28) < 4 ? (Math.hypot(i + 0.5, j - 28) < 1.5 ? 18 : 12) : 14) : j > 18 ? 13 : j > 4 ? ((i + j) % 3 ? 53 : 29) : 17); } mb(v(-9), 0, v(-9), v(9), V, v(5), 17);
    }),
    minibar: () => frei([-0.4, 0, -0.5, 0.4, 0.95, 0.4], ({ mb, cylY }) => { mb(v(-7), V, v(-10), v(7), v(20), v(3), A); mb(v(-7), v(2), v(3), v(7), v(19), v(4), A); mb(v(-5), v(5), v(4) - V, v(4), v(17), v(4), 62); for (const [x, y, c] of [[-4, 5, 32], [-2, 5, 31], [0, 5, 32], [2, 5, 30], [-4, 11, 33], [-2, 11, 30], [1, 11, 31]]) mb(v(x), v(y), v(4) - V, v(x + 1), v(y + 4), v(4), c); mb(v(5), v(8), v(4), v(6), v(15), v(5), 17); mb(v(-6), 0, v(-9), v(6), V, v(2), 12); cylY(v(-3), v(-3), v(1.2), v(20), v(24) - V, 32); }),
    kino: () => frei([-1.5, 0, -0.5, 1.5, 1.85, 0.4], ({ mb }) => { mb(v(-34), v(2), v(-11), v(34), v(10), v(1), C); for (let i = 0; i < 4; i++) mb(v(-33 + i * 17), v(3), v(1), v(-18 + i * 17), v(9), v(2), A); for (const x of [-32, 29]) mb(v(x), 0, v(-9), v(x + 3), v(2), v(-1), 12); mb(v(-6), v(10), v(-8), v(6), v(11), v(-3), 12); mb(v(-2), v(11), v(-7), v(2), v(14), v(-5), 12); bildschirm(mb, v(25), v(15), v(42), v(-4)); for (const s of [-1, 1]) { mb(s * v(33), v(10), v(-8), s * v(28), v(24), v(-3), 12); mb(s * v(32), v(12), v(-3), s * v(29), v(15), v(-2), 39); mb(s * v(32), v(18), v(-3), s * v(29), v(21), v(-2), 39); } }),
    regal: (it) => frei([-it.w / 2, 0, -0.5, it.w / 2, it.h + 0.25, 0.3], (P) => {
      const w = it.w / 2 - v(2), H = Math.round(it.h * 24) - (it.h < 1 ? 1 : 0), n = Math.round((H - 2) / 9), { mb } = P; mb(-w, V, v(-11), w, v(H), v(-10), C); for (const s of [-1, 1]) mb(s * w, 0, v(-11), s * (w - V), v(H), v(-2), A); if (it.w > 1) mb(-V / 2, 0, v(-11), V / 2, v(H), v(-2), A);
      for (let k = 0; k <= n; k++) mb(-w, v(1 + Math.round(k * (H - 2) / n)), v(-11), w, v(2 + Math.round(k * (H - 2) / n)), v(-2), A);
      for (let k = 0; k < n; k++) for (let q = 0; q < it.w; q++) { const y = v(2 + Math.round(k * (H - 2) / n)), a = -w + v(2) + q * v(23), t = (k * 2 + q * 3 + 1) % 4; if (t === 0) { let x = a; for (let i = 0; i < 7; i++) { mb(x, y, v(-9), x + v(2), y + v(5 + (i * 3) % 2), v(-4), 30 + (i * 3 + k) % 7); x += v(2); } } else if (t === 1) { pokal(P, a + v(3), y, v(-6), 53, 1); pokal(P, a + v(8), y, v(-6), 17); pokal(P, a + v(13), y, v(-6), 53); } else if (t === 2) { mb(a, y, v(-9), a + v(7), y + v(4), v(-3), 56); mb(a + v(2), y + V, v(-3), a + v(5), y + v(3), v(-3) + V / 2, 13); P.cylY(a + v(12), v(-6), v(1.7), y, y + v(5), 57); } else { mb(a + V, y + V, v(-8), a + v(13), y + v(3), v(-4), 18); mb(a + v(4), y + v(3), v(-8), a + v(10), y + v(5), v(-4), 12); for (const x of [3, 10]) mb(a + v(x), y, v(-8), a + v(x + 2), y + v(2), v(-3), 21); } }
    }),
    kaktus: () => frei([-0.45, 0, -0.45, 0.45, 1.35, 0.45], ({ cylY, mb }) => { for (let k = 0; k < 8; k++) cylY(0, 0, v(3.4 + k * 0.22), v(k), v(k + 1), A); cylY(0, 0, v(4.2), v(7), v(8), 29); cylY(0, 0, v(2.8), v(8), v(30), 50); cylY(0, 0, v(2), v(30), v(31), 51); cylY(0, 0, v(2.9), v(8), v(30), 51, v(2.45)); for (const [s, y, h] of [[-1, 15, 9], [1, 19, 7]]) { mb(s * v(2), v(y), v(-1.5), s * v(8), v(y + 3), v(1.5), 50); mb(s * v(5), v(y), v(-1.5), s * v(8), v(y + h), v(1.5), 50); mb(s * v(6), v(y + h), -V / 2, s * v(7), v(y + h + 1), V / 2, 60); } mb(-V, v(31), -V, V, v(32), V, 60); }),
    busch: () => frei([-0.45, 0, -0.45, 0.45, 1, 0.45], ({ cylY, g, I, OX, OZ }) => { for (let k = 0; k < 8; k++) cylY(0, 0, v(4 + k * 0.15), v(k), v(k + 1), A); cylY(0, 0, v(4.4), v(7), v(8), 29); const cx = I(0, OX), cz = I(0, OZ); for (let x = -9; x < 9; x++) for (let z = -9; z < 9; z++) for (let y = 8; y < 22; y++) { const r = Math.hypot(x + 0.5, z + 0.5, (y - 15) * 1.25), q = Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5) % 1; if (r < 6 || (r < 8.8 && q > 0.35)) g.set(cx + x, y, cz + z, q > 0.6 ? 51 : 50); } }),
    // ---------- Werkstatt, große Ausführungen ----------
    werkbank_l: () => frei([-1.5, 0, -0.5, 1.5, 1.15, 0.5], (P) => {
      const { mb } = P; mb(v(-34), v(2), v(-10), v(34), v(20), v(7), C); mb(v(-33), 0, v(-9), v(33), v(2), v(5), 12); mb(v(-35), v(20), v(-11), v(35), v(22), v(9), 16); mb(v(-10), v(2), v(-9), v(10), v(20), v(7), 0); mb(v(-10), v(4), v(-9), v(10), v(5), v(6), 39);
      for (const x of [-34, 11]) for (let k = 0; k < 4; k++) { mb(v(x + 1), v(3 + k * 4), v(7), v(x + 22), v(6 + k * 4) + V / 2, v(8), A); mb(v(x + 7), v(5 + k * 4), v(8), v(x + 16), v(6 + k * 4), v(9), 17); }
      mb(v(-29), v(22), v(1), v(-24), v(25), v(6), 39); mb(v(-28), v(23), v(6), v(-25), v(26), v(8), 57); mb(v(8), v(22), v(-6), v(20), v(27), v(-1), 18); mb(v(10), v(27), v(-4), v(18), v(28), v(-3), 17); mb(v(-12), v(22), v(-2), v(-4), v(23), v(-1), 17); mb(v(24), v(22), v(-6), v(27), v(26), v(-3), 11);
    }),
    wagen_l: () => frei([-1, 0, -0.5, 1, 1.1, 0.5], ({ mb }) => { mb(v(-18), v(3), v(-8), v(18), v(23), v(5), A); mb(v(-19), v(23), v(-9), v(19), v(24), v(6), 17); for (const [x0, x1] of [[-17, -1], [1, 17]]) for (let k = 0; k < 6; k++) { mb(v(x0), v(4 + k * 3), v(5), v(x1), v(6 + k * 3) + V / 2, v(6), B); mb(v(x0 + 4), v(5 + k * 3), v(6), v(x1 - 4), v(6 + k * 3), v(7), 17); } for (const x of [-17, 14]) for (const z of [-7, 2]) mb(v(x), 0, v(z), v(x + 3), v(3), v(z + 2), 21); mb(v(-21), v(17), v(-6), v(-20), v(23), v(4), 17); mb(v(-20), v(22), v(-6), v(-18), v(23), v(4), 17); mb(v(-12), v(24), v(-5), v(-4), v(25), 0, 12); mb(v(4), v(24), v(-3), v(12), v(25), v(-2), 17); }),
    kompressor_l: () => frei([-0.45, 0, -0.45, 0.45, 1.85, 0.45], ({ mb, cylY }) => { for (const [x, z] of [[-6, -6], [4, -6], [-6, 4], [4, 4]]) mb(v(x), 0, v(z), v(x + 2), v(4), v(z + 2), 39); cylY(0, 0, v(7), v(4), v(5), C); cylY(0, 0, v(8), v(5), v(28), A); cylY(0, 0, v(7), v(28), v(30), A); cylY(0, 0, v(8.3), v(12), v(13), C, v(7)); cylY(0, 0, v(8.3), v(21), v(22), C, v(7)); mb(v(-7), v(30), v(-5), v(7), v(31), v(5), 39); mb(v(-7), v(31), v(-4), 0, v(38), v(4), 12); for (let k = 0; k < 4; k++) mb(v(-7) - V / 2, v(32 + k * 2), v(-5), V, v(33 + k * 2), v(5), 39); mb(v(2), v(31), v(-3), v(7), v(36), v(3), 17); mb(v(-2), v(16), v(8), v(2), v(20), v(9), 13); mb(-V / 2, v(17), v(9), V / 2, v(19), v(9) + V / 2, 18); }),
    reifenregal: () => frei([-1, 0, -0.5, 1, 1.75, 0.5], (P) => { const { mb, cylX } = P; for (const s of [-1, 1]) for (const z of [-8, 6]) mb(s * v(22), 0, v(z), s * v(20), v(40), v(z + 2), A); for (const y of [3, 22]) { for (const z of [-7, 5]) mb(v(-21), v(y), v(z), v(21), v(y + 2), v(z + 2), A); for (let i = 0; i < 6; i++) { const x = v(-19 + i * 6.4); cylX(v(y + 8.5), 0, v(7.6), x + V, x + v(5), 21, v(4.6)); cylX(v(y + 8.5), 0, v(7), x, x + v(6), 21, v(4.8)); if (i > 3) cylX(v(y + 8.5), 0, v(4.7), x + v(2), x + v(4), 17, v(1.2)); } } }),
  };
  return { sofa, ...T, ...S, ...TEP, ...W, ...L, ...X };
}

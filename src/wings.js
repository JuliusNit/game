// Heckflügel nach Fotos (Julius, 2026-12-25), 24 Voxel/m: 'bogen' (geschwungenes Carbon-Blatt), 'alu' (Doppeldecker),
// 'rahmen' (Time-Attack-Flügel mit Gestänge am Rahmen) und 'clubsport' (breites Blatt mit Loch-Endplatten).
// Alle Maße in Voxeln: i = von der Mitte nach außen, j = über dem Kofferraumdeckel, k = von der Heckkante nach vorn.
const Q = 1 / 24;
const TAU = 1e-4;

// c: { put(x,y,z,id), at(x,y,z) → belegt?, deckTop, top(z) = Deckelhöhe, half = halbe Autobreite, z0 = Heckscheibe unten, wz = Versatz (Pickup), C }
// id(x,y,z) = Voxel-Farbe an der Stelle. Liefert die gesetzten Punkte zurück.
export function buildWing(kind, c) {
  const { C } = c, D = Math.round(c.deckTop / Q), K0 = Math.round(c.wz / Q), n = Math.floor((c.half - 0.02) / Q), out = [];
  const cx = (i) => (i + 0.5) * Q, cy = (j) => (D + j + 0.5) * Q, cz = (k) => (K0 + k + 0.5) * Q + TAU;
  const set = (i, j, k, id) => { // beide Seiten, nur in freie Zellen
    for (const s of [1, -1]) { const x = s * cx(i), y = cy(j), z = cz(k); if (y < 0 || c.at(x, y, z)) continue; c.put(x, y, z, id); out.push([x, y, z]); }
  };
  const twill = (i, j, k) => (((i + k + j) % 4) + 4) % 4 < 2 ? C.CARBON : C.CARBON2;   // Köperbindung: schräge Streifen
  const trim = () => C.TRIM;
  // Blatt: h(i, k) = Höhe; Stufen werden nach unten geschlossen, damit nirgends Voxel nur an Kanten hängen
  const blade = (i1, kr, kf, h, col) => {
    for (let i = 0; i <= i1; i++) for (let k = kr(i); k <= kf(i); k++) {
      const a = h(i, k); let lo = a;
      for (const [p, q] of [[i + 1, k], [i - 1, k], [i, k - 1], [i, k + 1]]) if (p >= 0 && p <= i1 && q >= kr(p) && q <= kf(p)) lo = Math.min(lo, h(p, q));
      for (let j = Math.min(a, lo); j <= a; j++) set(i, j, k, col(i, j, k));
    }
  };
  // Platte in der Seitenansicht: Vieleck [k, j], Löcher per hole(k, j)
  const plate = (i, poly, col, hole) => {
    const ks = poly.map((p) => p[0]), js = poly.map((p) => p[1]);
    for (let k = Math.min(...ks); k <= Math.max(...ks); k++) for (let j = Math.min(...js); j <= Math.max(...js); j++) {
      let ins = true;
      for (let e = 0; e < poly.length; e++) { const [a, b] = poly[e], [p, q] = poly[(e + 1) % poly.length]; if ((p - a) * (j - b) - (q - b) * (k - a) < -1e-6) { ins = false; break; } }
      if (ins && !hole?.(k, j)) set(i, j, k, col(i, j, k));
    }
  };
  // Stab: Zellen von a nach b, immer mit gemeinsamer Fläche (keine Lücken an den Ecken)
  const rod = (a, b, id) => {
    const p = [...a], d = a.map((v, x) => b[x] - v), N = d.map(Math.abs), t = [0, 0, 0], S = N[0] + N[1] + N[2];
    set(...p, id);
    for (let s = 0; s < S; s++) { let m = -1, best = 9; for (let x = 0; x < 3; x++) if (t[x] < N[x] && (t[x] + 0.5) / N[x] < best) { best = (t[x] + 0.5) / N[x]; m = x; } p[m] += Math.sign(d[m]); t[m]++; set(...p, id); }
  };
  const body = (i, k) => { for (let j = 5; j > -9; j--) if (c.at(cx(i), cy(j), cz(k))) return j; return null; };
  const kMax = Math.max(5, Math.min(10, Math.floor((c.z0 - 0.12) / Q) - 1));    // Füße enden vor der Heckscheibe
  // Platz für einen 3 Voxel breiten Fuß suchen: [i, k hinten, k vorn], überall Blech darunter, möglichst nah an der Wunschstelle
  // (hinten abgerundetes Heck: Fuß beginnt weiter vorn; Pickup: Bordwand statt Ladefläche)
  const seat = (want) => {
    let best = [want, 2, kMax], bl = 0;
    for (let d = 0; d < 16 && bl < 6; d++) for (const i of d ? [want - d, want + d] : [want]) {
      if (i < 4 || i > n - 1 || bl >= 6) continue;
      const t = []; for (let k = 0; k <= kMax; k++) t.push(Math.min(...[i - 1, i, i + 1].map((q) => body(q, k) ?? -99)));
      const ref = Math.max(...t); if (ref < -5) continue;
      for (let k = 0, k0 = 0; k <= kMax; k++) { if (t[k] < ref - 4) { k0 = k + 1; continue; } if (k - k0 + 1 > bl) { bl = k - k0 + 1; best = [i, k0, k]; } }
    }
    return best;
  };
  const foot = (i, k, j0, id) => { const b = body(i, k); for (let j = j0; j > (b ?? j0 - 1); j--) set(i, j, k, id); };  // bis aufs Blech

  if (kind === 'bogen') {
    // Blatt: Mitte hoch, Enden tiefer; Vorderkante springt außen vor und nach unten, Hinterkante hochgezogen
    const arch = (i) => 9 - Math.round(3 * (i / n) ** 2), wide = (i) => Math.max(0, Math.min(3, i - Math.round(n * 0.62)));
    const kf = (i) => 6 + wide(i);
    blade(n, () => -2, kf, (i, k) => arch(i) + [3, 2, 1, 1, 0, 0, 0][k + 2 > 6 ? 6 : k + 2] - (k > 6 ? 1 : 0), twill);
    const e = arch(n);
    plate(n + 1, [[-3, e], [9, e - 4], [11, e - 4], [11, e], [-1, e + 6], [-3, e + 6]], twill);
    const [i0, kr, kv] = seat(9);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let k = kr; k <= kv; k++) foot(i, k, 0, C.CARBON);   // Fußplatte
    for (let j = 1; j < arch(i0); j++) { set(i0, j, kr + 1, C.CARBON); set(i0, j, kr + 2, C.CARBON); }         // senkrechte Stütze
    rod([i0, arch(i0) - 2, kr + 3], [i0, 1, kv], C.CARBON); rod([i0, arch(i0) - 3, kr + 3], [i0, 1, kv - 1], C.CARBON);   // Strebe nach vorn
    set(i0 + 1, arch(i0) - 2, kr + 2, C.CHROME); set(i0 - 1, arch(i0) - 2, kr + 2, C.CHROME);                   // Schraube
  } else if (kind === 'alu') {
    const J = 8, low = [2, 2, 1, 1, 0, 0, 0, 0, 0], up = [3, 2, 1, 1, 0];
    blade(n, () => 0, () => 8, (i, k) => J + low[k], trim);                                                // Hauptblatt, hinten hochgezogen
    blade(n, () => -6, () => -2, (i, k) => J + 4 + up[k + 6], trim);                                       // zweites Blatt dahinter und höher, mit Spalt
    plate(n + 1, [[-7, J + 1], [7, J - 3], [10, J - 3], [10, J + 1], [-4, J + 9], [-7, J + 9]], trim);
    for (const [k, j] of [[-5, J + 6], [-3, J + 4], [2, J + 1], [7, J]]) set(n + 2, j, k, C.CHROME);        // Schrauben außen
    const [i0, kr, kv] = seat(10), t = J - 1;
    for (const k of [kr, kr + 1, kv - 1, kv]) for (let i = i0 - 1; i <= i0 + 1; i++) foot(i, k, i === i0 ? 1 : 0, C.TRIM);   // zwei Klemmfüße
    for (let k = 2; k <= 6; k++) set(i0, t, k, C.TRIM);                                                    // Kopf unter dem Blatt
    const km = Math.round((kr + kv) / 2) - 1;
    rod([i0, t - 1, 2], [i0, 1, kr], C.TRIM); rod([i0, t - 1, 3], [i0, 1, km], C.TRIM); rod([i0, t - 1, 5], [i0, 1, kv], C.TRIM); rod([i0, t - 1, 6], [i0, 2, kv], C.TRIM);
    for (let k = kr; k <= kv; k++) set(i0, 1, k, C.TRIM);                                                  // Steg unten
    for (const k of [kr, kv]) set(i0 + 1, 1, k, C.CHROME);
    set(i0 + 1, t, 4, C.CHROME);
  } else if (kind === 'clubsport') {
    const J = 11;
    blade(n, () => -4, () => 5, (i, k) => J + (k < -3 ? 2 : k < -1 ? 1 : 0), twill);
    plate(n + 1, [[-5, J - 5], [7, J - 5], [7, J + 1], [5, J + 3], [-5, J + 3]], twill, (k, j) => j === J - 3 && k > -4 && k < 6 && (k + 4) % 3 !== 0);   // Langlöcher
    const [i0, , kv] = seat(9);
    for (let k = kv - 4; k <= kv; k++) for (let i = i0 - 1; i <= i0 + 1; i++) foot(i, k, i === i0 ? 1 : 0, C.TRIM);
    // Schwert-Stützen: unten vorn auf dem Deckel, nach hinten oben unters Blatt gezogen
    for (let j = 1; j < J; j++) { const k = Math.round(kv - 3 - (kv - 3) * j / (J - 1)); for (let q = 0; q < 4; q++) set(i0, j, k + q, C.TRIM); }
  } else if (kind === 'rahmen') {
    // Hinterkante der Karosserie je Höhe suchen: Platten stehen direkt dahinter
    // Querplatte unter dem Kennzeichen, damit es frei bleibt
    let lo = Math.round(0.125 / Q) - D; const iP = 9;
    for (let j = -D + 1; j < 0; j++) for (let k = -7 - K0; k < 4; k++) if (c.id(cx(2), cy(j), cz(k)) === C.PLATE || c.id(cx(1), cy(j), cz(k)) === C.PLATE) { lo = Math.max(-D + 1, Math.min(lo, j - 3)); j = 0; break; }
    let kB = 6; for (let j = lo; j <= 0; j++) for (let i = 0; i <= iP + 2; i++) for (let k = -7 - K0; k < 6; k++) if (c.at(cx(i), cy(j), cz(k))) { kB = Math.min(kB, k); break; }
    const kP = Math.max(-7 - K0, kB - 1), J = 14, arch = (i) => J - Math.round(2 * (i / n) ** 2);
    for (let j = lo; j <= 1; j++) { const w = j < -4 ? 1 : 0; for (let i = iP; i <= iP + 1 + w; i++) if (!(i === iP + 1 && w && (j - lo) % 3 === 1)) set(i, j, kP, C.HUB); }   // Lochplatten hoch bis zum Deckel
    for (let i = 0; i < iP; i++) for (let j = lo; j <= lo + 2; j++) if (!(j === lo + 1 && i % 3 === 1)) set(i, j, kP, C.HUB);   // Querplatte mit Löchern
    for (const j of [lo, lo + 1, lo + 2]) for (let k = kP + 1; k < kP + 9 && !c.at(cx(iP), cy(j), cz(k)); k++) set(iP, j, k, C.HUB);   // Halter in den Stoßfänger
    for (let i = 0; i <= iP + 1; i++) set(i, 2, kP, C.CHROME);                                              // Querrohr
    const kt = kP + 2;
    blade(n, () => kP - (kP > -6 - K0 ? 1 : 0), () => kP + 8, (i, k) => arch(i) + (k < kP + 1 ? 2 : k < kP + 3 ? 1 : 0), twill);
    const e = arch(n);
    plate(n + 1, [[kP - 1, e - 2], [kP + 9, e - 2], [kP + 9, e], [kP + 1, e + 4], [kP - 1, e + 4]].map(([k, j]) => [Math.max(k, -8 - K0), j]), twill);
    const b = arch(iP) - 1;
    for (let k = kP + 1; k <= kP + 6; k++) for (let j = b - 1; j <= b; j++) set(iP, j, k, C.TRIM);          // Halter unterm Blatt
    rod([iP, b - 2, kt - 1], [iP + 1, 3, kP], C.CHROME); rod([iP, b - 2, kP + 5], [iP, 3, kP], C.CHROME);     // zwei Stäbe je Seite
    rod([-iP, 3, kP], [iP - 1, b - 2, kP], C.CHROME);                                                       // Kreuz: Stab von Seite zu Seite, gespiegelt
    // Schräge Streben nach vorn außen auf den hinteren Kotflügel
    const kv = Math.max(8, kMax); let iv = n - 1; while (iv > 6 && (body(iv, kv) ?? -99) < -4) iv--;
    const bv = body(iv, kv);
    if (bv != null) rod([iP + 1, b - 1, kP + 5], [iv, bv + 1, kv], C.CHROME);
  }
  return out;
}

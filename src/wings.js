// Heckflügel nach Fotos (Julius, 2026-12-25), 24 Voxel/m: 'bogen' (geschwungenes Carbon-Blatt), 'alu' (Doppeldecker),
// 'rahmen' (Time-Attack-Flügel mit Gestänge am Rahmen) und 'clubsport' (breites Blatt mit Loch-Endplatten).
// Alle Maße in Voxeln: i = von der Mitte nach außen, j = über dem Kofferraumdeckel, k = von der Heckkante nach vorn.
const Q = 1 / 24;
const TAU = 1e-4;

// c: { put(x,y,z,id), at(x,y,z) → belegt?, deckTop, top(z) = Deckelhöhe, half = halbe Autobreite, z0 = Heckscheibe unten, wz = Versatz (Pickup), C, pad = freier Platz hinter dem Auto }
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
  const body = (i, k) => { for (let j = c.bed ? -4 : 5; j > (c.bed ? -D : -9); j--) if (c.at(cx(i), cy(j), cz(k))) return j; return null; };
  const kMax = Math.max(5, Math.min(10, Math.floor((c.z0 - 0.12) / Q) - 1));    // Füße enden vor der Heckscheibe
  // Platz für einen 3 Voxel breiten Fuß suchen: [i, k hinten, k vorn], überall Blech darunter, möglichst nah an der Wunschstelle
  // (hinten abgerundetes Heck: Fuß beginnt weiter vorn; Pickup: Boden der Ladefläche hinter der Heckklappe)
  const seat = (want) => {
    let best = [want, 2, kMax, 0], bl = 0;   // letzte Zahl: Höhe der Fußplatte (0 = auf dem Deckel, Pickup: Boden der Ladefläche)
    for (let d = 0; d < 16 && bl < 6; d++) for (const i of d ? [want - d, want + d] : [want]) {
      if (i < 4 || i > n - 1 || bl >= 6) continue;
      const t = []; for (let k = 0; k <= kMax; k++) t.push(Math.min(...[i - 1, i, i + 1].map((q) => body(q, k) ?? -99)));
      const ref = Math.max(...t); if (ref < (c.bed ? -90 : -5)) continue;
      for (let k = 0, k0 = 0; k <= kMax; k++) { if (t[k] < ref - 4) { k0 = k + 1; continue; } if (k - k0 + 1 > bl) { bl = k - k0 + 1; best = [i, k0, k, c.bed ? ref + 1 : 0]; } }
    }
    return best;
  };
  const foot = (i, k, j0, id) => { const b = body(i, k); for (let j = j0; j > (b ?? j0 - 1); j--) set(i, j, k, id); };  // bis aufs Blech

  if (LACK_WINGS.includes(kind)) lackWing(kind, c, set, cx, cy, cz, n);
  else if (kind === 'bogen') {
    // Blatt: Mitte hoch, Enden tiefer; Vorderkante springt außen vor und nach unten, Hinterkante hochgezogen
    const arch = (i) => 9 - Math.round(3 * (i / n) ** 2), wide = (i) => Math.max(0, Math.min(3, i - Math.round(n * 0.62)));
    const kf = (i) => 6 + wide(i);
    blade(n, () => -2, kf, (i, k) => arch(i) + [3, 2, 1, 1, 0, 0, 0][k + 2 > 6 ? 6 : k + 2] - (k > 6 ? 1 : 0), twill);
    const e = arch(n);
    plate(n + 1, [[-3, e], [9, e - 4], [11, e - 4], [11, e], [-1, e + 6], [-3, e + 6]], twill);
    const [i0, kr, kv, f] = seat(9);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let k = kr; k <= kv; k++) foot(i, k, f, C.CARBON);   // Fußplatte
    for (let j = f + 1; j < arch(i0); j++) { set(i0, j, kr + 1, C.CARBON); set(i0, j, kr + 2, C.CARBON); }         // senkrechte Stütze
    rod([i0, arch(i0) - 2, kr + 3], [i0, f + 1, kv], C.CARBON); rod([i0, arch(i0) - 3, kr + 3], [i0, f + 1, kv - 1], C.CARBON);   // Strebe nach vorn
    set(i0 + 1, arch(i0) - 2, kr + 2, C.CHROME); set(i0 - 1, arch(i0) - 2, kr + 2, C.CHROME);                   // Schraube
  } else if (kind === 'alu') {
    const J = 8, low = [2, 2, 1, 1, 0, 0, 0, 0, 0], up = [3, 2, 1, 1, 0];
    blade(n, () => 0, () => 8, (i, k) => J + low[k], trim);                                                // Hauptblatt, hinten hochgezogen
    blade(n, () => -6, () => -2, (i, k) => J + 4 + up[k + 6], trim);                                       // zweites Blatt dahinter und höher, mit Spalt
    plate(n + 1, [[-7, J + 1], [7, J - 3], [10, J - 3], [10, J + 1], [-4, J + 9], [-7, J + 9]], trim);
    for (const [k, j] of [[-5, J + 6], [-3, J + 4], [2, J + 1], [7, J]]) set(n + 2, j, k, C.CHROME);        // Schrauben außen
    const [i0, kr, kv, f] = seat(10), t = J - 1;
    for (const k of [kr, kr + 1, kv - 1, kv]) for (let i = i0 - 1; i <= i0 + 1; i++) foot(i, k, f + (i === i0 ? 1 : 0), C.TRIM);   // zwei Klemmfüße
    for (let k = 2; k <= 6; k++) set(i0, t, k, C.TRIM);                                                    // Kopf unter dem Blatt
    const km = Math.round((kr + kv) / 2) - 1;
    rod([i0, t - 1, 2], [i0, f + 1, kr], C.TRIM); rod([i0, t - 1, 3], [i0, f + 1, km], C.TRIM); rod([i0, t - 1, 5], [i0, f + 1, kv], C.TRIM); rod([i0, t - 1, 6], [i0, f + 2, kv], C.TRIM);
    for (let k = kr; k <= kv; k++) set(i0, f + 1, k, C.TRIM);                                                  // Steg unten
    for (const k of [kr, kv]) set(i0 + 1, f + 1, k, C.CHROME);
    set(i0 + 1, t, 4, C.CHROME);
  } else if (kind === 'clubsport') {
    const J = 11;
    blade(n, () => -4, () => 5, (i, k) => J + (k < -3 ? 2 : k < -1 ? 1 : 0), twill);
    plate(n + 1, [[-5, J - 5], [7, J - 5], [7, J + 1], [5, J + 3], [-5, J + 3]], twill, (k, j) => j === J - 3 && k > -4 && k < 6 && (k + 4) % 3 !== 0);   // Langlöcher
    const [i0, , kv, f] = seat(9);
    for (let k = kv - 4; k <= kv; k++) for (let i = i0 - 1; i <= i0 + 1; i++) foot(i, k, f + (i === i0 ? 1 : 0), C.TRIM);
    // Schwert-Stützen: unten vorn auf dem Deckel, nach hinten oben unters Blatt gezogen
    for (let j = f + 1; j < J; j++) { const k = Math.round(kv - 3 - (kv - 3) * (j - f) / (J - 1 - f)); for (let q = 0; q < 4; q++) set(i0, j, k + q, C.TRIM); }
  } else if (kind === 'rahmen') {
    // Nach Skizze (Julius, 2026-12-25): zwei Lochplatten längs zum Auto. Sie kommen hinten aus der Stoßstange, biegen sich als
    // Haken nach hinten und oben und tragen das Blatt; die Löcher gehen quer durch, man sieht sie von der Seite.
    const iP = 9, J = 11, kEnd = -Math.floor(c.pad / Q) - K0, y0 = Math.round(D * 0.42) - D;
    let kB = 4; for (let j = y0 - 2; j <= y0 + 2; j++) for (let k = kEnd; k < kB; k++) if (c.at(cx(iP), cy(j), cz(k))) { kB = k; break; }
    const arch = (i) => J + 1 - Math.round(2 * (i / n) ** 2), yT = arch(iP) - 1, tief = Math.min(9.5, kB - kEnd - 2), sk = tief / 9.5, sy = (yT - y0) / 19;
    // Mittellinie aus der Skizze: [nach hinten, nach oben] ab der Stoßstange
    const P = [[1, 0], [-3, 0], [-6.6, 1.2], [-8.9, 4], [-9.5, 7.5], [-8.6, 11], [-6.6, 15], [-4, 19]].map(([k, j]) => [kB + k * sk, y0 + j * sy]);
    const path = []; for (let q = 0; q < P.length - 1; q++) { // glatte Kurve durch die Punkte
      const [A, B, C2, E] = [P[Math.max(0, q - 1)], P[q], P[q + 1], P[Math.min(P.length - 1, q + 2)]];
      for (let t = 0; t < 1; t += 0.05) path.push([0, 1].map((x) => 0.5 * (2 * B[x] + (C2[x] - A[x]) * t + (2 * A[x] - 5 * B[x] + 4 * C2[x] - E[x]) * t * t + (3 * B[x] - A[x] - 3 * C2[x] + E[x]) * t ** 3)));
    }
    path.push(P.at(-1));
    const near = (k, j, L) => Math.min(...L.map(([a, b]) => Math.hypot(a - k, b - j)));
    const len = [0]; for (let q = 1; q < path.length; q++) len.push(len[q - 1] + Math.hypot(path[q][0] - path[q - 1][0], path[q][1] - path[q - 1][1]));
    const at = (l) => path[Math.max(0, len.findIndex((x) => x >= l))], holes = [0.2, 0.36, 0.52, 0.68].map((f) => at(f * len.at(-1)).map((v) => Math.round(v - 0.5) + 0.5));   // je 2 × 2 Voxel, im Bogen
    const inPl = (k, j) => near(k, j, path) <= 2.15 && k >= kEnd;
    for (let k = kEnd; k <= kB + 1; k++) for (let j = y0 - 3; j <= yT; j++) if (inPl(k, j) && near(k, j, holes) > 0.8) set(iP, j, k, C.HUB);
    for (let j = y0 - 1; j <= y0 + 1; j++) for (let k = Math.floor(kB); k < kB + 9 && !c.at(cx(iP), cy(j), cz(k)); k++) set(iP, j, k, C.HUB);   // bis ins Blech
    // Blatt: hinten hoch, vorn tief, sitzt mittig auf den Platten
    const kT = Math.round(P.at(-1)[0]), kr = Math.max(kEnd + 1, kT - 5), rise = [4, 3, 2, 2, 1, 1, 0, 0, 0, 0];
    blade(n, () => kr, () => kr + 9, (i, k) => arch(i) + rise[k - kr], twill);
    const e = arch(n);
    plate(n + 1, [[kr - 1, e + 1], [kr + 10, e - 4], [kr + 10, e], [kr + 1, e + 6], [kr - 1, e + 6]], twill);
    for (let k = kT - 2; k <= kT + 2; k++) for (let j = yT - 1; j < arch(iP) + rise[Math.max(0, Math.min(9, k - kr))]; j++) set(iP, j, k, C.HUB);     // Kopf unterm Blatt
    // Silberne Stangen: Kreuz und zwei Querrohre zwischen den Platten, Streben nach vorn auf die hinteren Kotflügel
    const R = (f) => at(f * len.at(-1)).map(Math.round), [ku, ju] = R(0.6), [ko, jo] = R(0.95), [kq, jq] = R(0.28);   // zwischen den Löchern
    for (let i = 0; i < iP; i++) { set(i, ju, ku, C.CHROME); set(i, jq, kq, C.CHROME); }
    rod([-iP, ju, ku], [iP - 1, jo, ko], C.CHROME);
    const kv = Math.max(6, kMax - 2); let iv = n - 1; while (iv > 6 && (body(iv, kv) ?? -99) < -4) iv--;
    const bv = body(iv, kv);
    if (bv != null) rod([iP, yT - 1, kT + 2], [iv, bv + 1, kv], C.CHROME);
  }
  return out;
}

// Spoiler in Wagenfarbe, nach Fotos (Julius, 2026-12-25): 'duck' = Ducktail (GT86, Cayman, E36), 'touring' = Tourenwagen-Flügel
// (E36 GT Klasse II), 'heck' = flacher Bogenspoiler (E36 M3). Sie wachsen aus dem Blech: jede Spalte reicht bis auf die Karosserie.
export const LACK_WINGS = ['duck', 'touring', 'heck'];
function lackWing(kind, c, set0, cx, cy, cz0, n) {
  const P = c.paint, { C } = c, memo = new Map(); let k0 = 0;   // k0 = hintere Blechkante, alle k zählen ab dort
  const cz = (k) => cz0(k + k0), LAMPE = new Set([C.TAIL, C.TAIL2, C.TLENS, C.BLENS, C.BLINK, C.REVERSE, C.LENS, C.LENSG, C.LED, C.PLATE]);
  const frei = (i, j, k) => { for (let q = 1; q < 14; q++) if (c.at(cx(i), cy(j), cz(k + q)) && !eigen.has([i, j, k + q].join())) return !LAMPE.has(c.id(cx(i), cy(j), cz(k + q))); return true; };   // sitzt dahinter keine Leuchte / kein Kennzeichen?
  const eigen = new Set(), set = (i, j, k, id) => { if (!frei(i, j, k)) return; eigen.add([i, j, k].join()); set0(i, j, k + k0, id); };
  const surf = (i, k) => { const q = i * 100 + k; if (!memo.has(q)) { let j = 9; while (j > -15 && !c.at(cx(i), cy(j), cz(k))) j--; memo.set(q, j > -15 ? j : null); } return memo.get(q); };   // oberstes Blech
  const mid = (k) => { const v = [3, 5, 7].map((i) => surf(i, k) ?? -99).sort((a, b) => a - b)[1]; return v > -99 ? v : null; };   // Blechhöhe in der Heckmitte, neben dem Emblem
  const S6 = [0, 1, 2, 3, 4, 5].map((k) => mid(k) ?? -99); k0 = Math.max(0, S6.findIndex((s) => s >= Math.max(...S6) - 3)); memo.clear();
  const kf = Math.min(9, c.kf - k0); let F = 0; while (F < kf && mid(F + 1) != null && Math.abs(mid(F + 1) - mid(F)) <= 2) F++;   // so weit reicht das Deckelblech nach vorn
  const k4 = Math.min(4, F); let m = n; while (m > 8 && (surf(m, k4) ?? -99) < mid(k4) - 4) m--;        // so breit trägt das Heck
  let B = -99; for (let k = 0; k <= k4; k++) B = Math.max(B, mid(k) ?? -99);
  // Spalten [unten, oben] sammeln; Stufen zu Nachbarn nach unten schließen, damit alles Fläche an Fläche hängt
  const cols = new Map(), key = (i, k) => i + ',' + k;
  const add = (i, k, hi, thick, solid = true) => { const s = surf(i, k); let lo = hi - thick + 1; if (solid && k >= 0 && s != null && hi - s <= (c.steep ? 9 : 5)) lo = s + 1;   // nie über Leuchten und Kennzeichen am Heck herunter
    if (hi >= lo) cols.set(key(i, k), [lo, hi]); };
  const flush = (col = () => P) => {
    for (const [q, [lo, hi]] of cols) { const [i, k] = q.split(',').map(Number); let l = lo;
      for (const [a, b] of [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]]) { const v = cols.get(key(a, b)); if (v && v[1] < l) l = Math.max(v[1], l - 6); }
      for (let j = l; j <= hi; j++) set(i, j, k, col(i, j, k)); }
    cols.clear();
  };
  if (kind === 'duck') {
    // Läuft vorn bündig aus dem Deckel, steigt nach hinten immer steiler zur scharfen Kante; Unterseite hinten hohl, Enden laufen rund in die Kotflügel
    const R = -3, H = Math.max(2, 4 - Math.max(0, mid(F) - mid(0) - 2));
    for (let i = 0; i <= m; i++) {
      const ok = (k) => (surf(i, k) ?? -99) >= mid(k) - 3; let ke = 0; while (ke < F && !ok(ke)) ke++;   // Blechkante dieser Spalte: der Bürzel folgt den runden Ecken und hängt nicht vor den Leuchten
      if (!ok(ke)) continue;
      const kr = Math.max(R + Math.round(3 * (i / m) ** 5), ke ? ke - 1 : R);
      for (let k = kr; k <= F; k++) {
        const u = (F - k) / (F - R), s = surf(i, Math.max(k, ke)), w = Math.max(0, (i - (m - 5)) / 5) ** 2;
        const hi = Math.round((mid(F) + H * u ** 1.7) * (1 - w) + (s + 1) * w);
        if (k >= ke) add(i, k, hi, 2); else add(i, k, hi, k - kr === 0 ? 1 : k === ke - 1 ? 3 : 2, false);
      } }
    flush();
  } else if (kind === 'heck') {
    // Flacher Bügel: Mitte schwebt drei Voxel über dem Deckel, die Enden schwingen herunter und laufen nach vorn flach aus
    const fall = [0, 0, 0, 0, 0, 1, 1, 2, 3], e0 = m - 8;
    const lang = Math.min(kf, 9), ks = lang < 7 ? 0 : 2;   // ks = Beginn der Schräge; wenig Platz (NSX vor dem Motordeckel): weiter hinten, Blatt kürzer
    for (let i = 0; i <= m; i++) { const q = i - e0, d = q >= 0 ? fall[q] : 0, fuss = q >= 2, kv = fuss ? lang : ks + 2;
      for (let k = i > m - 2 ? 0 : -1; k <= kv; k++) {
        const s = surf(i, k), top = B + 5 - d;
        if (!fuss) { add(i, k, Math.round(top - Math.max(0, k - 2) * 0.5), (k > 2 ? 1 : 2) + (q === 1 ? 1 : 0), false); continue; }
        // Seitenansicht: ab der Blattvorderkante gerade Schräge nach vorn hinunter bis bündig aufs Blech
        const hi = Math.round(top - Math.max(0, k - ks) * (top - B - 1) / (lang - ks));
        if (s == null ? k < 3 : hi > s || k < 3) add(i, k, Math.max(hi, (s ?? -99) + 1), 2);
      } }
    flush((i, j, k) => (i <= 5 && k === -1 && j === B + 4 ? C.TAIL : P));   // dritte Bremsleuchte in der Hinterkante
  } else {
    // Tourenwagen-Flügel: Grundplatte auf dem Deckel, breite geschwungene Seitenteile, oben ein Blatt mit runden Ecken
    const J = B + 10;
    for (let i = 0; i <= m; i++) for (let k = i > m - 2 ? -1 : -2; k <= (i >= m - 2 ? 7 : c.pickup ? Math.min(7, F + 1) : 7); k++) { if (k > kf) continue; add(i, k, Math.max(B + (k < 0 ? 2 : 1), (surf(i, k) ?? -99) + (k > 5 ? 0 : 1)), 2); }   // vorn bündig
    flush();
    for (let j = B + 1; j < J; j++) { const t = (j - B - 1) / (J - B - 2), kr = Math.round(-1 + 2.4 * Math.sin(Math.PI * t) - 2.6 * t * t), kv = Math.min(kf, Math.round(8 - 9 * t + 6 * t * t));   // Seitenansicht: unten lang, in der Mitte schmal, oben nach hinten gezogen
      for (let i = m - 2; i <= m; i++) for (let k = kr; k <= kv; k++) set(i, j, k, P); }
    for (let i = 0; i <= m; i++) { const r = i === m ? 2 : i === m - 1 ? 1 : 0, dick = i === m - 3 ? 2 : i === m - 4 ? 1 : 0;
      for (let k = -4 + (i === m ? 1 : 0); k <= 5; k++) add(i, k, J + (k <= -3 ? 1 : k > 3 ? -1 : 0) - r, (k > 3 || k === -4 ? 1 : 2) + dick, false); }
    flush();
  }
}

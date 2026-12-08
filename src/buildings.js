// Bebauung: Baublöcke (Flächen zwischen den Gehwegen) werden in Parzellen geteilt und
// je nach Stadtviertel bebaut – Altbau mit hohen Fenstern und Gesims, Bürotürme mit
// Glasfassade, Plattenbau mit Balkonen, Ziegel-Lofts mit Rolltor, Reihenhäuser mit
// Satteldach und Vorgarten, Ladenzeilen mit Markisen. Jedes Haus hat eine Tür zur Straße.
// Dazu Parks, Innenhöfe, Läden (Garage, Bank …), Denkmäler, Aussichtsturm, Hängebrücke, Bahnhof.
import * as THREE from 'three';
import { hash3 } from './voxel.js';
import { N, GROUND, WATER_Y, BED_Y, CMIN, CMAX, riverX, inFlat } from './geo.js';
import { B, PALETTE, WALLS, facadeId } from './blocks.js';

const SIDES = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
const ANG = { N: Math.PI, S: 0, W: -Math.PI / 2, E: Math.PI / 2 };

export function placeCity(W, ctx) {
  const NN = N * N;
  // Schaufenster/Schilder, die schon vorher gebaut wurden (Drag-Strecke, Baumarkt), bleiben erhalten
  const det = W.details = { cornice: [], balcony: [], awning: [], canopy: [], tank: [], antenna: [], sign: [], storefront: (W.details && W.details.storefront) || [] };
  // ---------- freie Flächen ----------
  const nearDeck = new Uint8Array(NN);
  for (let c = 0; c < NN; c++) if (ctx.deckF[c] >= 0) {
    const x = c % N, z = (c / N) | 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, zz = z + dz; if (xx >= 0 && zz >= 0 && xx < N && zz < N) nearDeck[xx + N * zz] = 1; }
  }
  const free = new Uint8Array(NN);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const c = x + N * z;
    if (!inFlat(x, z)) continue;
    if (W.road[c] || W.water[c] || W.sidewalk[c] || ctx.island[c] || ctx.kind[c] === 5 || ctx.median[c]) continue;
    if (W.top[c] !== GROUND || W.get(x, GROUND, z)) continue;
    if (nearDeck[c]) { W.set(x, GROUND - 1, z, B.PARKING); continue; }
    free[c] = 1;
  }
  // ---------- Baublöcke (zusammenhängende Flächen) ----------
  const compId = new Int32Array(NN).fill(-1);
  const comps = [];
  const q = new Int32Array(NN);
  for (let c0 = 0; c0 < NN; c0++) {
    if (!free[c0] || compId[c0] >= 0) continue;
    const id = comps.length, comp = { id, cells: [], x0: 1e9, z0: 1e9, x1: -1, z1: -1 };
    let qh = 0, qt = 0; q[qt++] = c0; compId[c0] = id;
    while (qh < qt) {
      const c = q[qh++], x = c % N, z = (c / N) | 0;
      comp.cells.push(c);
      comp.x0 = Math.min(comp.x0, x); comp.z0 = Math.min(comp.z0, z); comp.x1 = Math.max(comp.x1, x + 1); comp.z1 = Math.max(comp.z1, z + 1);
      for (const n of [c - 1, c + 1, c - N, c + N]) if (n >= 0 && n < NN && free[n] && compId[n] < 0 && Math.abs((n % N) - x) <= 1) { compId[n] = id; q[qt++] = n; }
    }
    comps.push(comp);
  }
  W.blocks = comps.map((k) => ({ x0: k.x0, z0: k.z0, x1: k.x1, z1: k.z1, area: k.cells.length }));
  const inComp = (x, z, id) => x >= 0 && z >= 0 && x < N && z < N && compId[x + N * z] === id;

  // Sonderflächen: Parks
  const parkAt = [[395, 305], [178, 205], [455, 470]];
  const parks = new Set();
  for (const [px, pz] of parkAt) { const id = compId[px + N * pz]; if (id >= 0) parks.add(id); }
  comps.forEach((k) => { if (k.cells.length < 70) parks.add(k.id); });

  // ---------- Parzellen ----------
  const lots = [];
  for (const k of comps) {
    if (parks.has(k.id)) continue;
    const rnd = mkRnd(k.x0 * 31 + k.z0);
    const raw = [];
    split(k.x0, k.z0, k.x1, k.z1, rnd, raw);
    for (const L of raw) {
      const r = shrinkToMask(L, (x, z) => inComp(x, z, k.id));
      if (!r || r.x1 - r.x0 < 6 || r.z1 - r.z0 < 6) continue;
      const fronts = {};
      let best = 0;
      for (const S of Object.keys(SIDES)) {
        const [dx, dz] = SIDES[S];
        let n = 0, len = 0, rk = 0;
        const cells = sideCells(r, S);
        for (const [x, z] of cells) {
          len++;
          const xx = x + dx, zz = z + dz, c = xx + N * zz;
          if (xx < 0 || zz < 0 || xx >= N || zz >= N) continue;
          if (W.sidewalk[c] === 1 || W.road[c]) {
            n++;
            for (let s = 2; s < 9; s++) { const c2 = (x + dx * s) + N * (z + dz * s); if (c2 >= 0 && c2 < NN && ctx.rank[c2]) { rk = Math.max(rk, ctx.rank[c2]); break; } }
          }
        }
        if (n >= len * 0.45) { fronts[S] = rk || 2; best = Math.max(best, rk); }
      }
      lots.push({ ...r, comp: k.id, fronts, rank: best, nf: Object.keys(fronts).length });
    }
  }

  // ---------- Läden / Garage / Bank (Spielorte) ----------
  const specials = [
    { type: 'garage', at: [232, 210] }, { type: 'bank', at: [395, 250] }, { type: 'tuning', at: [455, 445] },
    { type: 'moebel', at: [440, 205] }, { type: 'autohaus', at: [468, 360] }, { type: 'bank', at: [180, 420] }, { type: 'tuning', at: [232, 330] },
    { type: 'waffen', at: [300, 250] },
  ];
  const places = [];
  for (const sp of specials) {
    let best = null, bd = 1e9;
    for (const L of lots) {
      if (L.used || !(L.fronts.N || L.fronts.S) || L.x1 - L.x0 < 13 || L.z1 - L.z0 < 11) continue;
      const d = Math.hypot((L.x0 + L.x1) / 2 - sp.at[0], (L.z0 + L.z1) / 2 - sp.at[1]);
      if (d < bd) { bd = d; best = L; }
    }
    if (!best) continue;
    best.used = true;
    const pl = buildSpecial(W, sp.type, best);
    if (pl) places.push(pl);
  }

  // ---------- Häuser ----------
  const occ = new Uint8Array(NN);
  for (const L of lots) {
    if (L.used) continue;
    if (!L.nf) { courtyard(W, L, ctx); continue; }
    const zone = zoneOf((L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2);
    const s = L.x0 * 131 + L.z0 * 17;
    const type = pickType(zone, L, hash3(s, 1, 9));
    if (type === 'house') { rowHouses(W, L, s, occ); continue; }
    if (type === 'parking') { parking(W, L); continue; }
    // Tiefe von der Hauptfront aus begrenzen → Innenhof dahinter
    let r = { ...L };
    const fr = Object.keys(L.fronts);
    if (fr.length === 1) {
      const maxD = type === 'office' ? 20 : 12 + Math.floor(hash3(s, 2, 9) * 6);
      if (fr[0] === 'N') r.z1 = Math.min(r.z1, r.z0 + maxD);
      if (fr[0] === 'S') r.z0 = Math.max(r.z0, r.z1 - maxD);
      if (fr[0] === 'W') r.x1 = Math.min(r.x1, r.x0 + maxD);
      if (fr[0] === 'E') r.x0 = Math.max(r.x0, r.x1 - maxD);
    }
    building(W, r, L.fronts, type, s, L.rank, occ);
    // Rest der Parzelle: Hof
    courtyard(W, L, ctx, true);
  }

  // ---------- Denkmäler, Turm, Parks, Brücke, Bahnhof ----------
  for (const rb of W.rounds) monument(W, rb);
  observationTower(W, 395, 305);
  for (const id of parks) park(W, comps[id], (x, z) => inComp(x, z, id), id);
  bigBridge(W);
  station(W);
  return { places };
}

// ---------- Hilfen ----------
function mkRnd(s) { let v = (Math.abs(s | 0) % 2147483646) + 1; return () => ((v = (v * 16807) % 2147483647) / 2147483647); }
function split(x0, z0, x1, z1, rnd, out) {
  const w = x1 - x0, d = z1 - z0, maxS = 22;
  if (w <= maxS && d <= maxS) { out.push({ x0, z0, x1, z1 }); return; }
  if (w >= d) { const m = x0 + Math.round(w * (0.36 + rnd() * 0.28)); split(x0, z0, m, z1, rnd, out); split(m, z0, x1, z1, rnd, out); }
  else { const m = z0 + Math.round(d * (0.36 + rnd() * 0.28)); split(x0, z0, x1, m, rnd, out); split(x0, m, x1, z1, rnd, out); }
}
// Rechteck verkleinern, bis alle Zellen im Block liegen
function shrinkToMask(r, ok) {
  let { x0, z0, x1, z1 } = r;
  for (let it = 0; it < 60 && x1 - x0 >= 6 && z1 - z0 >= 6; it++) {
    const bad = { N: 0, S: 0, W: 0, E: 0 };
    let any = false;
    for (let x = x0; x < x1; x++) { if (!ok(x, z0)) { bad.N++; any = true; } if (!ok(x, z1 - 1)) { bad.S++; any = true; } }
    for (let z = z0; z < z1; z++) { if (!ok(x0, z)) { bad.W++; any = true; } if (!ok(x1 - 1, z)) { bad.E++; any = true; } }
    if (!any) {
      // Innen prüfen (Löcher)
      let hole = false;
      for (let z = z0; z < z1 && !hole; z++) for (let x = x0; x < x1; x++) if (!ok(x, z)) { hole = true; break; }
      if (!hole) return { x0, z0, x1, z1 };
      bad.N += 0.1; bad.S += 0.1;
    }
    const k = Object.keys(bad).reduce((a, b) => (bad[a] / ((a === 'N' || a === 'S') ? x1 - x0 : z1 - z0) >= bad[b] / ((b === 'N' || b === 'S') ? x1 - x0 : z1 - z0) ? a : b));
    if (k === 'N') z0++; else if (k === 'S') z1--; else if (k === 'W') x0++; else x1--;
  }
  return null;
}
function sideCells(r, S) {
  const out = [];
  if (S === 'N') for (let x = r.x0; x < r.x1; x++) out.push([x, r.z0]);
  if (S === 'S') for (let x = r.x0; x < r.x1; x++) out.push([x, r.z1 - 1]);
  if (S === 'W') for (let z = r.z0; z < r.z1; z++) out.push([r.x0, z]);
  if (S === 'E') for (let z = r.z0; z < r.z1; z++) out.push([r.x1 - 1, z]);
  return out;
}
function zoneOf(x, z) {
  const west = x < riverX(z);
  const edge = Math.min(x - CMIN, CMAX - x, z - CMIN, CMAX - z);
  if (!west && Math.hypot(x - 395, z - 385) < 80) return 'city';
  if (edge < 26) return 'rand';
  if (!west && z < 262) return 'gewerbe';
  if (west) return 'altstadt';
  return 'mix';
}
function pickType(zone, L, r) {
  const w = L.x1 - L.x0, d = L.z1 - L.z0;
  const table = {
    city: [['office', 0.5], ['altbau', 0.25], ['platte', 0.15], ['shop', 0.1]],
    altstadt: [['altbau', 0.66], ['shop', 0.1], ['loft', 0.08], ['house', 0.1], ['parking', 0.06]],
    gewerbe: [['loft', 0.45], ['platte', 0.25], ['shop', 0.1], ['altbau', 0.12], ['parking', 0.08]],
    rand: [['house', 0.45], ['platte', 0.2], ['loft', 0.15], ['shop', 0.12], ['parking', 0.08]],
    mix: [['altbau', 0.38], ['platte', 0.24], ['office', 0.12], ['shop', 0.12], ['house', 0.14]],
  }[zone];
  let acc = 0;
  for (const [t, p] of table) { acc += p; if (r < acc) { if (t === 'office' && (w < 12 || d < 12)) return 'altbau'; return t; } }
  return table[0][0];
}

// ---------- Haus bauen ----------
// r: Grundfläche, fronts: Seiten zur Straße, type: Bauart
function building(W, r, fronts, type, s, rank, occ) {
  const det = W.details;
  const h1 = (k) => hash3(s, k, 3);
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  if (w < 5 || d < 5) return;
  let wall, F, fh, roof = 'flat', shop = false;
  const pick = (arr) => arr[Math.floor(h1(4) * arr.length)];
  if (type === 'altbau') { wall = pick([0, 1, 2, 3, 4, 5, 10, 15, 13]); F = 4 + Math.floor(h1(5) * 3); fh = 4; roof = h1(6) < 0.45 ? 'gable' : 'flat'; shop = rank >= 3 || h1(7) < 0.35; }
  else if (type === 'office') { wall = pick([11, 14, 12, 9, 11]); F = 7 + Math.floor(h1(5) * 7 + Math.max(0, 1 - Math.hypot(r.x0 - 395, r.z0 - 385) / 80) * 3); fh = 4; shop = true; }
  else if (type === 'platte') { wall = pick([9, 13, 3, 5, 4]); F = 5 + Math.floor(h1(5) * 4); fh = 3; }
  else if (type === 'loft') { wall = pick([6, 7, 8, 6]); F = 2 + Math.floor(h1(5) * 2); fh = 5; roof = h1(6) < 0.3 ? 'gable' : 'flat'; }
  else if (type === 'shop') { wall = pick([4, 0, 9, 13, 2]); F = 1 + Math.floor(h1(5) * 2); fh = 4; shop = true; }
  else { wall = pick([0, 1, 2, 4]); F = 2; fh = 3; roof = 'gable'; }
  const Hh = F * fh + (roof === 'flat' ? 1 : 0);
  const fr = Object.keys(fronts);
  const mainF = fr.sort((a, b) => fronts[b] - fronts[a])[0] || 'S';
  const lenOf = (S) => (S === 'N' || S === 'S') ? w : d;
  const doorA = Math.max(1, Math.min(lenOf(mainF) - 3, Math.floor(lenOf(mainF) / 2) - 1 + Math.floor(h1(8) * 3) - 1));
  const lit = (a, fl, S) => hash3(s + a * 7, fl, S.charCodeAt(0)) < 0.42;
  const E = (yy, a, len, S) => {
    const front = !!fronts[S];
    const fl = Math.floor(yy / fh), rr = yy % fh;
    if (yy >= F * fh) return 'band';
    const isDoor = S === mainF && (a === doorA || a === doorA + 1) && fl === 0;
    if (type === 'altbau') {
      const bay = a % 2 === 1 && a < len - 1;
      if (fl === 0) {
        if (isDoor) return rr === 0 ? 'doorLo' : rr === 1 ? 'doorHi' : rr === 2 ? 'archHi' : 'band';
        if (front && shop) { if (a % 6 === 0) return rr === 3 ? 'band' : 'wall'; return rr === 0 ? (lit(a, 0, S) ? 'shop' : 'shopD') : rr === 1 ? 'shopHi' : rr === 2 ? 'band' : 'wall'; }
        if (rr === 3) return 'band';
        if (!bay || rr === 0) return 'wall';
        return rr === 1 ? (lit(a, fl, S) ? 'tallLo' : 'tallLoD') : (lit(a, fl, S) ? 'tallHi' : 'tallHiD');
      }
      if (rr === 3) return fl === 1 || fl === F - 1 ? 'band' : 'wall';
      if (!bay || rr === 0) return 'wall';
      return rr === 1 ? (lit(a, fl, S) ? 'tallLo' : 'tallLoD') : (lit(a, fl, S) ? 'tallHi' : 'tallHiD');
    }
    if (type === 'office') {
      if (fl === 0) {
        if (isDoor) return rr === 0 ? 'doorLo' : rr === 1 ? 'shopHi' : 'band';
        if (front || rank >= 3) return a === 0 || a === len - 1 ? 'wall' : rr === 0 ? 'shop' : rr === 1 ? 'shopHi' : 'band';
        return rr === 1 && a % 2 ? 'win' : 'wall';
      }
      if (a === 0 || a === len - 1) return 'wall';
      if (WALLS[wall].tile === 24) return lit(a >> 1, fl, S) ? 'curtain' : 'curtainD';
      return rr === 1 || rr === 2 ? (lit(a >> 1, fl, S) ? 'ribbon' : 'ribbonD') : 'wall';
    }
    if (type === 'platte') {
      if (isDoor) return rr === 0 ? 'doorLo' : rr === 1 ? 'doorHi' : 'wall';
      return rr === 1 && a % 3 !== 0 && a < len - 1 ? (lit(a, fl, S) ? 'win' : 'winD') : 'wall';
    }
    if (type === 'loft') {
      if (fl === 0 && S === mainF && a >= 2 && a <= 4 && rr < 3 && len > 9) return 'garage';
      if (isDoor && a > 4) return rr === 0 ? 'doorLo' : rr === 1 ? 'doorHi' : rr === 2 ? 'archHi' : 'wall';
      if (rr === 0 || rr === 4) return 'wall';
      return (a % 4 === 1 || a % 4 === 2) && a < len - 1 ? (lit(a >> 2, fl, S) ? 'loft' : 'loftD') : 'wall';
    }
    if (type === 'shop') {
      if (fl === 0) {
        if (isDoor) return rr === 0 ? 'doorLo' : rr === 1 ? 'shopHi' : rr === 2 ? 'band' : 'wall';
        if (front) return a === 0 || a === len - 1 ? 'wall' : rr === 0 ? (lit(a, 0, S) ? 'shop' : 'shopD') : rr === 1 ? 'shopHi' : rr === 2 ? 'band' : 'wall';
        return 'wall';
      }
      return rr === 1 && a % 2 === 1 && a < len - 1 ? (lit(a, fl, S) ? 'win' : 'winD') : 'wall';
    }
    // Haus
    if (isDoor && a === doorA) return rr === 0 ? 'doorLo' : rr === 1 ? 'doorHi' : 'wall';
    return rr === 1 && a % 3 === 1 && a < len - 1 ? (lit(a, fl, S) ? 'house' : 'houseD') : 'wall';
  };
  writeBox(W, r, Hh, wall, E, occ);
  const top = GROUND + Hh;
  // Dach
  if (roof === 'gable') {
    const alongX = w >= d;
    const span = alongX ? d : w;
    W.roofs.push({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, y: top, alongX, rise: Math.min(7, span * (type === 'house' ? 0.45 : 0.38)), roofColor: [0xa4543a, 0x5d6470, 0x8a4a34, 0x6b6f76][Math.floor(h1(11) * 4)], wall });
  } else {
    for (let x = r.x0; x < r.x1; x++) for (let z = r.z0; z < r.z1; z++) {
      const edge = x === r.x0 || z === r.z0 || x === r.x1 - 1 || z === r.z1 - 1;
      W.set(x, top - 1, z, edge ? facadeId(wall, 'band') : B.ROOF);
      if (edge && type !== 'shop') W.set(x, top, z, facadeId(wall, 'wall')); // Attika
    }
  }
  const pb = { ox: r.x0, oz: r.z0, w, d, h: Hh + (roof === 'flat' && type !== 'shop' ? 1 : 0), s, type, fh, F, flatRoof: roof === 'flat' };
  W.buildings.push(pb);
  // Feine Fassadendetails
  for (const S of ['N', 'S', 'W', 'E']) {
    const len = lenOf(S);
    const exposed = (a) => { const [cx, cz] = cellOf(r, S, a), [dx, dz] = SIDES[S]; const xx = cx + dx, zz = cz + dz; return xx >= 0 && zz >= 0 && xx < N && zz < N && !occ2(W, xx, zz); };
    for (let a = 1; a < len - 1; a++) {
      if (!exposed(a)) continue;
      const p = facePoint(r, S, a);
      if ((type === 'altbau' || type === 'office') && roof === 'flat') det.cornice.push({ x: p.x, y: top + 1, z: p.z, ang: ANG[S], k: type === 'office' ? 1 : 0 });
      if (type === 'altbau' && fronts[S] && a % 2 === 1 && h1(20 + a) < 0.28) for (let fl = 2; fl < F; fl += 1 + (h1(a) < 0.5 ? 1 : 0)) det.balcony.push({ x: p.x, y: GROUND + fl * fh, z: p.z, ang: ANG[S], k: 0 });
      if (type === 'platte' && (fronts[S] || h1(30) < 0.5) && a % 6 === 2) for (let fl = 1; fl < F; fl++) det.balcony.push({ x: p.x + (S === 'N' || S === 'S' ? 0.5 : 0), y: GROUND + fl * fh, z: p.z + (S === 'W' || S === 'E' ? 0.5 : 0), ang: ANG[S], k: 1 });
      if (shop && fronts[S] && (type === 'altbau' || type === 'shop') && a % 3 === 1 && !(S === mainF && Math.abs(a - doorA) < 2)) det.awning.push({ x: p.x + (S === 'N' || S === 'S' ? 0.5 : 0), y: GROUND + 2.95, z: p.z + (S === 'W' || S === 'E' ? 0.5 : 0), ang: ANG[S], k: Math.floor(hash3(s, a, 40) * 5) });
    }
  }
  // Vordach über der Haustür
  { const p = facePoint(r, mainF, doorA); det.canopy.push({ x: p.x + (mainF === 'N' || mainF === 'S' ? 0.5 : 0), y: GROUND + (type === 'altbau' || type === 'loft' ? 3 : 2), z: p.z + (mainF === 'W' || mainF === 'E' ? 0.5 : 0), ang: ANG[mainF], k: type === 'office' ? 1 : 0 }); }
  // Dachaufbauten
  if (roof === 'flat') {
    if (type === 'loft' || (type === 'altbau' && h1(12) < 0.3)) det.tank.push({ x: r.x0 + w * 0.3, y: top, z: r.z0 + d * 0.6 });
    if (type === 'office' && h1(13) < 0.7) det.antenna.push({ x: r.x0 + w * 0.5, y: top, z: r.z0 + d * 0.5, h: 6 + h1(14) * 8 });
    if (type === 'shop' && fronts[mainF]) { const p = facePoint(r, mainF, Math.floor(lenOf(mainF) / 2)); det.sign.push({ x: p.x, y: top - 0.2, z: p.z, ang: ANG[mainF], k: Math.floor(h1(15) * 5) }); }
  }
}
function occ2(W, x, z) { const t = W.get(x, GROUND + 1, z); return t !== 0 && t !== B.POLE && t !== B.LAMP && t !== B.WOOD && t !== B.INVIS; }
function cellOf(r, S, a) {
  if (S === 'N') return [r.x0 + a, r.z0]; if (S === 'S') return [r.x0 + a, r.z1 - 1];
  if (S === 'W') return [r.x0, r.z0 + a]; return [r.x1 - 1, r.z0 + a];
}
// Punkt auf der Fassadenebene vor Zelle a (Mitte der Zelle)
function facePoint(r, S, a) {
  if (S === 'N') return { x: r.x0 + a, z: r.z0 }; if (S === 'S') return { x: r.x0 + a, z: r.z1 };
  if (S === 'W') return { x: r.x0, z: r.z0 + a }; return { x: r.x1, z: r.z0 + a };
}
export function writeBox(W, r, Hh, wall, E, occ) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const wid = facadeId(wall, 'wall');
  for (let x = r.x0; x < r.x1; x++) for (let z = r.z0; z < r.z1; z++) {
    const onN = z === r.z0, onS = z === r.z1 - 1, onW = x === r.x0, onE = x === r.x1 - 1;
    const corner = (onN || onS) && (onW || onE);
    const perim = onN || onS || onW || onE;
    occ[x + N * z] = 1;
    W.set(x, GROUND - 1, z, B.CONCRETE);
    for (let yy = 0; yy < Hh; yy++) {
      let id = wid;
      if (perim && !corner) {
        const S = onN ? 'N' : onS ? 'S' : onW ? 'W' : 'E';
        const a = (S === 'N' || S === 'S') ? x - r.x0 : z - r.z0;
        const len = (S === 'N' || S === 'S') ? w : d;
        id = facadeId(wall, E(yy, a, len, S));
      } else if (perim && E(yy, 0, 2, 'N') === 'band') id = facadeId(wall, 'band');
      W.set(x, GROUND + yy, z, id);
    }
  }
}

// Reihenhäuser: Parzelle entlang der Hauptfront in 6–9 m breite Häuser teilen, Vorgarten
function rowHouses(W, L, s, occ) {
  const fr = Object.keys(L.fronts);
  const S = fr.sort((a, b) => L.fronts[b] - L.fronts[a])[0];
  const alongX = S === 'N' || S === 'S';
  const len = alongX ? L.x1 - L.x0 : L.z1 - L.z0;
  const depth = Math.min(alongX ? L.z1 - L.z0 : L.x1 - L.x0, 11);
  let a = 0, i = 0;
  while (a < len - 5) {
    const wid = Math.min(len - a, 6 + Math.floor(hash3(s, i, 50) * 4));
    if (len - a - wid < 5) { /* Rest anhängen */ }
    const ww = len - a - wid < 5 ? len - a : wid;
    let r;
    const g = 2; // Vorgarten
    if (S === 'N') r = { x0: L.x0 + a, x1: L.x0 + a + ww, z0: L.z0 + g, z1: L.z0 + g + depth - g };
    if (S === 'S') r = { x0: L.x0 + a, x1: L.x0 + a + ww, z1: L.z1 - g, z0: L.z1 - g - depth + g };
    if (S === 'W') r = { z0: L.z0 + a, z1: L.z0 + a + ww, x0: L.x0 + g, x1: L.x0 + g + depth - g };
    if (S === 'E') r = { z0: L.z0 + a, z1: L.z0 + a + ww, x1: L.x1 - g, x0: L.x1 - g - depth + g };
    // Vorgarten: Rasen + Hecke an der Gehwegkante, Lücke an der Tür
    for (let k = 0; k < ww; k++) for (let gg = 0; gg < g; gg++) {
      let x, z;
      if (S === 'N') { x = L.x0 + a + k; z = L.z0 + gg; } if (S === 'S') { x = L.x0 + a + k; z = L.z1 - 1 - gg; }
      if (S === 'W') { z = L.z0 + a + k; x = L.x0 + gg; } if (S === 'E') { z = L.z0 + a + k; x = L.x1 - 1 - gg; }
      const doorGap = k === Math.floor(ww / 2) - 1 || k === Math.floor(ww / 2);
      W.set(x, GROUND - 1, z, doorGap ? B.PLAZA : B.GRASS);
      if (gg === 0 && !doorGap && k > 0) W.set(x, GROUND, z, B.HEDGE);
    }
    building(W, r, { [S]: 2 }, 'house', s + i * 977, 2, occ);
    a += ww; i++;
  }
}
function parking(W, L) {
  for (let x = L.x0; x < L.x1; x++) for (let z = L.z0; z < L.z1; z++) W.set(x, GROUND - 1, z, B.PARKING);
  W.parkings = W.parkings || [];
  W.parkings.push({ ...L });
}
// Hof: Rasen, ab und zu ein Baum
// Grünfläche beleben: je nach Größe Springbrunnen mit Café und Kiosk, kleiner Brunnen mit
// Tischen oder Spielplatz. Nur auf freiem Rasen; Wasserbecken und Kiosk sind feste Hindernisse.
function furnish(W, cx, cz, n, ok, seed, big = true) {
  const free = (x0, z0, r) => {
    for (let z = Math.floor(z0 - r); z <= z0 + r; z++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) {
      if (!ok(x, z) || W.get(x, GROUND, z) || W.road[x + N * z]) return false;
    }
    return true;
  };
  const pave = (x0, z0, r) => { for (let z = Math.floor(z0 - r); z <= z0 + r; z++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) if (Math.hypot(x + 0.5 - x0, z + 0.5 - z0) <= r) W.set(x, GROUND - 1, z, B.PLAZA); };
  const block = (x0, z0, r) => { for (let z = Math.floor(z0 - r); z <= z0 + r; z++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) if (Math.hypot(x + 0.5 - x0, z + 0.5 - z0) <= r) W.set(x, GROUND, z, B.INVIS); };
  const spot = (x, z, kind, rot = 0, k = 0) => W.parkSpots.push({ x, z, kind, rot, k });
  const h = (a) => hash3(seed, a, 77);
  const x0 = Math.floor(cx) + 0.5, z0 = Math.floor(cz) + 0.5;
  // Abstand zu anderen belebten Plätzen (keine Reihen gleicher Spielplätze), Arten abwechseln
  const near = (W.furnished = W.furnished || []).filter((f) => Math.hypot(f.x - x0, f.z - z0) < (big ? 40 : 32));
  if (near.length) return;
  if (big && n >= 260 && free(x0, z0, 7.5)) {
    W.furnished.push({ x: x0, z: z0 });
    pave(x0, z0, 7.5); spot(x0, z0, 'fountain'); block(x0, z0, 2.4);
    const k = Math.floor(h(1) * 4);
    for (const [dx, dz] of [[5, 5], [-5, 5], [5, -5], [-5, -5]]) spot(x0 + dx, z0 + dz, 'cafe', 0, k);
    if (free(x0 + 9.5, z0, 1.6)) { pave(x0 + 8.5, z0, 2.5); spot(x0 + 9.5, z0, 'kiosk', -Math.PI / 2); W.set(Math.floor(x0 + 9.5), GROUND, Math.floor(z0), B.INVIS); }
    return;
  }
  if (n >= 90 && free(x0, z0, 4)) {
    W.furnished.push({ x: x0, z: z0 });
    const kind = (W.furnished.length + Math.floor(h(2) * 2)) % 3;
    if (kind === 0) { pave(x0, z0, 4); spot(x0, z0, 'fountainS'); block(x0, z0, 1.1); spot(x0 + 2.8, z0 + 2.8, 'cafe', 0, Math.floor(h(3) * 4)); spot(x0 - 2.8, z0 - 2.8, 'cafe', 0, Math.floor(h(4) * 4)); }
    else if (kind === 1) { for (let z = z0 - 4; z <= z0 + 4; z++) for (let x = x0 - 4; x <= x0 + 4; x++) W.set(Math.floor(x), GROUND - 1, Math.floor(z), B.SAND); spot(x0, z0 - 2, 'swing'); spot(x0 + 1, z0 + 2, 'slide', Math.PI / 2); }
    else { pave(x0, z0, 3); spot(x0 + 1.5, z0, 'cafe', 0, Math.floor(h(5) * 4)); spot(x0 - 1.5, z0 + 1.5, 'cafe', 0, Math.floor(h(6) * 4)); }
  }
}
function courtyard(W, L, ctx, rest = false) {
  let n = 0;
  for (let x = L.x0; x < L.x1; x++) for (let z = L.z0; z < L.z1; z++) {
    if (W.get(x, GROUND, z)) continue;
    W.set(x, GROUND - 1, z, B.GRASS);
    n++;
  }
  // größere Höfe beleben (Mitte des freien Teils)
  if (n >= 90) {
    let sx = 0, sz = 0;
    for (let x = L.x0; x < L.x1; x++) for (let z = L.z0; z < L.z1; z++) if (!W.get(x, GROUND, z)) { sx += x + 0.5; sz += z + 0.5; }
    const inL = (x, z) => x >= L.x0 && x < L.x1 && z >= L.z0 && z < L.z1;
    furnish(W, sx / n, sz / n, n, inL, L.x0 * 13 + L.z0, hash3(L.x0, 71, L.z0) < 0.35);
    if (W.get(Math.floor(sx / n), GROUND - 1, Math.floor(sz / n)) !== B.GRASS) return;
  }
  if (n > 30) {
    const x = Math.floor((L.x0 + L.x1) / 2), z = Math.floor((L.z0 + L.z1) / 2);
    if (!W.get(x, GROUND, z) && !W.get(x + 1, GROUND, z) && !W.get(x - 1, GROUND, z) && !W.get(x, GROUND, z + 1) && !W.get(x, GROUND, z - 1)) W.tree(x, z, x * 3 + z * 7, 'park');
  }
}
function park(W, k, ok, id) {
  W.parks.push({ x0: k.x0, z0: k.z0, x1: k.x1, z1: k.z1 });
  const cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
  for (const c of k.cells) {
    const x = c % N, z = (c / N) | 0;
    // Wege: Kreuz durch die Mitte + Rundweg
    const path = Math.abs(x + 0.5 - cx) < 1.1 || Math.abs(z + 0.5 - cz) < 1.1 || Math.abs(Math.hypot((x - cx) / (k.x1 - k.x0), (z - cz) / (k.z1 - k.z0)) - 0.32) < 0.025;
    W.set(x, GROUND - 1, z, path && k.cells.length > 120 ? B.GRAVELPATH : B.GRASS);
  }
  // Platz in der Mitte großer Parks: Springbrunnen, Café-Tische, Kiosk; mittlere Parks: Spielplatz
  furnish(W, cx, cz, k.cells.length, ok, id);
  const rnd = mkRnd(id * 97 + 5);
  const n = Math.min(40, Math.floor(k.cells.length / 45));
  for (let i = 0; i < n; i++) {
    const c = k.cells[Math.floor(rnd() * k.cells.length)], x = c % N, z = (c / N) | 0;
    if (W.get(x, GROUND - 1, z) !== B.GRASS) continue;
    let clear = true;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (!ok(x + dx, z + dz) || W.get(x + dx, GROUND, z + dz)) clear = false;
    if (clear) W.tree(x, z, id * 31 + i, 'park');
  }
  for (let i = 0; i < n * 2; i++) {
    const c = k.cells[Math.floor(rnd() * k.cells.length)], x = c % N, z = (c / N) | 0;
    if (W.get(x, GROUND - 1, z) === B.GRASS && !W.get(x, GROUND, z)) W.parkSpots.push({ x: x + 0.5, z: z + 0.5, kind: rnd() < 0.55 ? 'bush' : 'flower', rot: rnd() * 6 });
  }
  // Bänke am Weg
  for (const c of k.cells) {
    const x = c % N, z = (c / N) | 0;
    if (W.get(x, GROUND - 1, z) !== B.GRAVELPATH || hash3(x, 61, z) > 0.04) continue;
    for (const [dx, dz, rot] of [[1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [0, -1, 0]]) {
      if (ok(x + dx, z + dz) && W.get(x + dx, GROUND - 1, z + dz) === B.GRASS && !W.get(x + dx, GROUND, z + dz)) { W.parkSpots.push({ x: x + dx + 0.5, z: z + dz + 0.5, kind: 'bench', rot }); break; }
    }
  }
}

// ---------- Läden ----------
const SIGN_COLORS = { garage: 0xf39c12, bank: 0x27ae60, tuning: 0xe74c3c, moebel: 0x3498db, autohaus: 0x9b59b6, waffen: 0x9acd32 };
function buildSpecial(W, type, L) {
  const cfg = {
    garage: { wall: 6, sign: B.SIGN_GARAGE, h: 6, w: 12, d: 11, name: 'Deine Garage', label: 'GARAGE' },
    bank: { wall: 10, sign: B.SIGN_BANK, h: 12, w: 14, d: 12, name: 'Bank', label: '€ BANK' },
    tuning: { wall: 7, sign: B.SIGN_SHOP, h: 7, w: 14, d: 12, name: 'Tuning-Shop', label: 'TUNING SHOP' },
    moebel: { wall: 3, sign: B.SIGN_DECO, h: 8, w: 14, d: 12, name: 'Möbelhaus', label: 'MÖBELHAUS' },
    autohaus: { wall: 4, sign: B.SIGN_CAR, h: 7, w: 16, d: 12, name: 'Autohaus', label: 'AUTOHAUS' },
    waffen: { wall: 8, sign: B.SIGN_GUN, h: 6, w: 13, d: 11, name: 'Waffenladen', label: 'WAFFEN' },
  }[type];
  const doorSouth = !!L.fronts.S && (!L.fronts.N || L.fronts.S >= L.fronts.N);
  const w = Math.min(cfg.w, L.x1 - L.x0), d = Math.min(cfg.d, L.z1 - L.z0);
  const ox = L.x0 + Math.floor((L.x1 - L.x0 - w) / 2);
  const oz = doorSouth ? L.z1 - d : L.z0;
  const fz = doorSouth ? oz + d - 1 : oz;
  const dir = doorSouth ? 1 : -1;
  const doorW = type === 'garage' ? 6 : 4;
  const dx0 = ox + Math.floor((w - doorW) / 2);
  const E = (yy, a, len, S) => {
    const front = (S === 'S') === doorSouth && (S === 'S' || S === 'N');
    const x = ox + a;
    if (front) {
      if (x >= dx0 && x < dx0 + doorW) {
        if (type === 'garage') return yy < 4 ? 'garage' : 'wall';
        return yy === 0 ? 'shop' : yy === 1 ? 'shopHi' : yy === 2 ? 'archHi' : yy === cfg.h - 1 ? 'band' : 'wall';
      }
      if (type !== 'garage' && a > 0 && a < len - 1) {
        if (type === 'autohaus' && yy < 4) return yy === 3 ? 'shopHi' : 'shop';
        if (yy === 0) return 'shop';
        if (yy === 1) return 'shopHi';
      }
      if (type === 'bank' && yy > 3 && yy % 4 !== 0 && a % 2 === 1) return yy % 4 === 1 ? 'tallLo' : yy % 4 === 2 ? 'tallHi' : 'wall';
    } else if (yy % 4 === 1 && a % 3 === 1 && a < len - 1) return 'winD';
    if (yy === cfg.h - 1) return 'band';
    return 'wall';
  };
  const r = { x0: ox, z0: oz, x1: ox + w, z1: oz + d };
  writeBox(W, r, cfg.h, cfg.wall, E, new Uint8Array(N * N));
  for (let x = ox; x < ox + w; x++) for (let z = oz; z < oz + d; z++) W.set(x, GROUND + cfg.h, z, B.ROOF);
  // Schild und Schaufensterrahmen als feine 3D-Modelle (16 Voxel/m, siehe props.js)
  const plane = doorSouth ? fz + 1 : fz, FRONT = doorSouth ? 'S' : 'N';
  const cells = [];
  for (let a = 0; a < w; a++) for (let yy = 0; yy < cfg.h; yy++) { const k = E(yy, a, w, FRONT); if (k !== 'wall' && k !== 'band') cells.push([a, yy, k]); }
  W.details.storefront.push({ x0: ox, w, z: plane, dir, y: GROUND, cells, door: [dx0 - ox, doorW], type,
    sign: { a0: 1, a1: w - 1, y: GROUND + cfg.h - 2, text: cfg.label, color: SIGN_COLORS[type] } });
  W.buildings.push({ ox, oz, w, d, h: cfg.h, s: ox * 7 + oz, type: 'special', flatRoof: true });
  // Vorplatz vor dem Tor bis zum Gehweg pflastern
  for (let z = fz + dir; Math.abs(z - fz) < 8; z += dir) {
    let hit = false;
    for (let x = dx0 - 1; x < dx0 + doorW + 1; x++) { const c = x + N * z; if (W.road[c] || W.sidewalk[c]) hit = true; else if (!W.get(x, GROUND, z)) W.set(x, GROUND - 1, z, B.PLAZA); }
    if (hit) break;
  }
  // Marker auf der Straße vor dem Tor (rechte Spur)
  const doorX = dx0 + doorW / 2;
  let mz = fz + dir;
  for (let i = 0; i < 20 && !W.road[Math.floor(doorX) + N * mz]; i++) mz += dir;
  mz += dir * 2.6;
  if (!W.road[Math.floor(doorX) + N * Math.floor(mz)]) mz -= dir * 1.5;
  return { type, name: cfg.name, x: doorX, z: mz, door: { x: doorX, z: fz + (doorSouth ? 1 : 0) } };
}

// ---------- Denkmäler auf den Kreisverkehr-Inseln ----------
function monument(W, rb) {
  const { x: cx, z: cz } = rb;
  const ix = Math.floor(cx), iz = Math.floor(cz);
  // Blumenring
  for (let z = iz - rb.rIn; z <= iz + rb.rIn; z++) for (let x = ix - rb.rIn; x <= ix + rb.rIn; x++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d < rb.rIn - 0.5 && d > rb.rIn - 2.2) W.set(x, GROUND, z, B.HEDGE);
    else if (d < rb.rIn - 2.2 && d > rb.rIn - 3.2 && hash3(x, 5, z) < 0.5) W.parkSpots.push({ x: x + 0.5, z: z + 0.5, kind: 'flower', rot: hash3(x, 6, z) * 6 });
    else if (d < rb.rIn - 3.2) W.set(x, GROUND - 1, z, B.PLAZA);
  }
  if (rb.monument === 'obelisk') {
    for (let y = 0; y < 22; y++) {
      const r = y < 2 ? 3 : y < 3 ? 2 : y < 15 ? 1 : y < 20 ? 1 : 0;
      for (let z = iz - r; z <= iz + r - (y >= 15 && y < 20 ? 1 : 0); z++) for (let x = ix - r; x <= ix + r - (y >= 15 && y < 20 ? 1 : 0); x++) {
        if (y >= 20 && (x !== ix || z !== iz)) continue;
        W.set(x, GROUND + y, z, y < 3 ? B.STONE : B.SANDSTONE);
      }
    }
    W.monuments.push({ type: 'obelisk', x: cx, z: cz, y: GROUND });
  } else if (rb.monument === 'statue') {
    for (let y = 0; y < 4; y++) for (let z = iz - 2; z <= iz + 2; z++) for (let x = ix - 2; x <= ix + 2; x++) {
      const inner = Math.abs(x - ix) <= 1 && Math.abs(z - iz) <= 1;
      if (y === 0 || inner || y === 3) W.set(x, GROUND + y, z, y === 3 ? B.SANDSTONE : facadeId(12, 'wall'));
    }
    W.monuments.push({ type: 'statue', x: ix + 0.5, z: iz + 0.5, y: GROUND + 4 });
  } else {
    // Brunnen: Becken mit Wasser, Säule in der Mitte
    for (let z = iz - 4; z <= iz + 4; z++) for (let x = ix - 4; x <= ix + 4; x++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (d < 4.2 && d >= 3.2) W.set(x, GROUND, z, B.QUAY);
      else if (d < 3.2) { W.set(x, GROUND - 1, z, B.QUAY); W.set(x, GROUND, z, B.WATER); }
    }
    for (let y = 0; y < 3; y++) W.set(ix, GROUND + y, iz, B.SANDSTONE);
    W.monuments.push({ type: 'fountain', x: ix + 0.5, z: iz + 0.5, y: GROUND + 3 });
  }
}

// Aussichtsturm im Stadtpark: Schaft, Kanzel mit Glas, Antenne
function observationTower(W, tx, tz) {
  const glass = facadeId(11, 'curtain');
  const T0 = GROUND, HT = 38;
  for (let z = tz - 6; z <= tz + 6; z++) for (let x = tx - 6; x <= tx + 6; x++) {
    const d = Math.hypot(x + 0.5 - tx - 0.5, z + 0.5 - tz - 0.5);
    if (d < 4) W.set(x, GROUND - 1, z, B.PLAZA);
    for (let y = 0; y < HT + 6; y++) {
      const yy = T0 + y;
      if (y < HT && d < 1.8) W.set(x, yy, z, B.TOWER);
      if (y < 2 && d < 2.8) W.set(x, yy, z, B.TOWER);
      if (y === HT - 1 && d < 5.5) W.set(x, yy, z, B.TOWER);
      if (y >= HT && y < HT + 3 && d < 5.5) W.set(x, yy, z, d > 4.6 ? glass : B.TOWER);
      if (y === HT + 3 && d < 6) W.set(x, yy, z, B.TOWER);
      if (y === HT + 4 && d < 3) W.set(x, yy, z, B.TOWER);
    }
  }
  for (let y = HT + 5; y < HT + 18; y++) W.set(tx, T0 + y, tz, B.STEEL);
  W.monuments.push({ type: 'tower', x: tx + 0.5, z: tz + 0.5, y: T0 + HT + 18 });
}

// Hängebrücke über das Flussbecken (Hafenboulevard, z = 395)
function bigBridge(W) {
  const zc = 395, rx = riverX(zc + 0.5);
  const top = GROUND + 40;
  const towers = [Math.round(rx - 27), Math.round(rx + 27)];
  for (const tx of towers) {
    for (const lz of [zc - 14, zc + 12]) { // Beine außerhalb der Fahrbahn (halbe Breite 10 + Geländer)
      for (let x = tx - 1; x <= tx; x++) for (let z = lz; z < lz + 2; z++) {
        for (let y = BED_Y; y < top; y++) W.set(x, y, z, y < GROUND ? B.QUAY : B.TOWER);
        W.water[x + N * z] = 0; W.top[x + N * z] = top;
      }
    }
    // Querriegel über der Fahrbahn
    for (const yb of [GROUND + 13, GROUND + 26, top - 2]) for (let x = tx - 1; x <= tx; x++) for (let z = zc - 14; z < zc + 14; z++) for (let y = yb; y < yb + 2; y++) W.set(x, y, z, B.TOWER);
    // Pfeilerkopf im Wasser unter der Fahrbahn
    for (let x = tx - 2; x <= tx + 1; x++) for (let z = zc - 15; z < zc + 15; z++) for (let y = BED_Y; y < GROUND - 3; y++) W.set(x, y, z, B.QUAY);
  }
  W.bigBridge = { z: zc, towers, top, deck: GROUND, rx, legZ: [zc - 13, zc + 13] };
}

// Bahnhof: Empfangsgebäude mit Rundbogenfenstern und Uhrturm
function station(W) {
  const r = { x0: 186, z0: 52, x1: 226, z1: 64 };
  const E = (yy, a, len, S) => {
    if (S === 'S' && a >= 18 && a <= 21) return yy === 0 ? 'doorLo' : yy === 1 ? 'doorHi' : yy === 2 ? 'archHi' : yy === 7 ? 'band' : 'wall';
    if (yy === 3 || yy === 7) return 'band';
    if (a % 3 === 1 && a < len - 1) return yy === 1 ? 'tallLo' : yy === 2 ? 'tallHi' : yy === 5 ? 'tallLo' : yy === 6 ? 'tallHi' : 'wall';
    return 'wall';
  };
  writeBox(W, r, 8, 10, E, new Uint8Array(N * N));
  for (let x = r.x0; x < r.x1; x++) for (let z = r.z0; z < r.z1; z++) W.road[x + N * z] = 0;
  W.roofs.push({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, y: GROUND + 8, alongX: true, rise: 5, roofColor: 0x5d6470, wall: 10 });
  W.buildings.push({ ox: r.x0, oz: r.z0, w: 40, d: 12, h: 8, s: 4711, type: 'special' });
  // Uhrturm
  for (let y = 8; y < 22; y++) for (let x = 203; x < 208; x++) for (let z = 55; z < 60; z++) {
    const edge = x === 203 || x === 207 || z === 55 || z === 59;
    if (y < 21 || !edge) W.set(x, GROUND + y, z, y === 17 && edge && (x === 205 || z === 57) ? facadeId(10, 'archHi') : facadeId(10, y % 5 === 0 ? 'band' : 'wall'));
  }
  W.monuments.push({ type: 'clock', x: 205.5, z: 60, y: GROUND + 17 });
}

// ---------- Satteldächer (glattes Mesh) ----------
export function buildRoofMesh(roofs) {
  if (!roofs.length) return null;
  const pos = [], nor = [], colr = [], tile = [], idx = [];
  const col = new THREE.Color();
  const push = (v, n, color, t) => {
    const base = pos.length / 3;
    col.setHex(color);
    for (const p of v) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); colr.push(col.r, col.g, col.b); tile.push(t); }
    if (v.length === 4) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 1, base + 2);
  };
  for (const R of roofs) {
    const o = 0.35; // Dachüberstand
    const { y, rise } = R;
    const wallC = WALLS[R.wall].color, wallT = WALLS[R.wall].tile;
    const tl = 28; // Dachziegel
    if (R.alongX) {
      const zm = (R.z0 + R.z1) / 2, x0 = R.x0 - o, x1 = R.x1 + o, z0 = R.z0 - o, z1 = R.z1 + o;
      const yo = y - rise * o / ((R.z1 - R.z0) / 2);
      const n1 = norm(0, (R.z1 - R.z0) / 2, -rise), n2 = norm(0, (R.z1 - R.z0) / 2, rise);
      push([[x0, yo, z0], [x0, y + rise, zm], [x1, y + rise, zm], [x1, yo, z0]], n1, R.roofColor, tl);
      push([[x1, yo, z1], [x1, y + rise, zm], [x0, y + rise, zm], [x0, yo, z1]], n2, R.roofColor, tl);
      push([[R.x0, y, R.z1], [R.x0, y + rise, zm], [R.x0, y, R.z0]], [-1, 0, 0], wallC, wallT);
      push([[R.x1, y, R.z0], [R.x1, y + rise, zm], [R.x1, y, R.z1]], [1, 0, 0], wallC, wallT);
      // Unterseite Überstand
      push([[x0, yo - 0.05, z0], [x1, yo - 0.05, z0], [x1, y - 0.05, R.z0], [x0, y - 0.05, R.z0]], [0, -1, 0], 0x4a3a30, 0);
      push([[x0, yo - 0.05, z1], [x0, y - 0.05, R.z1], [x1, y - 0.05, R.z1], [x1, yo - 0.05, z1]], [0, -1, 0], 0x4a3a30, 0);
    } else {
      const xm = (R.x0 + R.x1) / 2, x0 = R.x0 - o, x1 = R.x1 + o, z0 = R.z0 - o, z1 = R.z1 + o;
      const yo = y - rise * o / ((R.x1 - R.x0) / 2);
      const n1 = norm(-rise, (R.x1 - R.x0) / 2, 0), n2 = norm(rise, (R.x1 - R.x0) / 2, 0);
      push([[x0, yo, z1], [xm, y + rise, z1], [xm, y + rise, z0], [x0, yo, z0]], n1, R.roofColor, tl);
      push([[x1, yo, z0], [xm, y + rise, z0], [xm, y + rise, z1], [x1, yo, z1]], n2, R.roofColor, tl);
      push([[R.x0, y, R.z0], [xm, y + rise, R.z0], [R.x1, y, R.z0]], [0, 0, -1], wallC, wallT);
      push([[R.x1, y, R.z1], [xm, y + rise, R.z1], [R.x0, y, R.z1]], [0, 0, 1], wallC, wallT);
      push([[x0, yo - 0.05, z1], [x0, yo - 0.05, z0], [R.x0, y - 0.05, z0], [R.x0, y - 0.05, z1]], [0, -1, 0], 0x4a3a30, 0);
      push([[x1, yo - 0.05, z0], [x1, yo - 0.05, z1], [R.x1, y - 0.05, z1], [R.x1, y - 0.05, z0]], [0, -1, 0], 0x4a3a30, 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  geo.setAttribute('tile', new THREE.Float32BufferAttribute(tile, 1));
  geo.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}
function norm(x, y, z) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

// Straßennetz der Stadt als Graph: Straßenhierarchie (Boulevard > Allee > Straße > Gasse),
// Kreisverkehre, Diagonale, Uferstraßen am Fluss, Ring um die Stadt, Landstraßen in die Wüste.
// Dazu der Stelzen-Highway (schneidet die Nordost-Ecke ab, läuft außen um die halbe Stadt
// und verschwindet an beiden Enden in der Felswand) mit seinen Abfahrten.
import { CLS, GROUND, HWY, CMIN, CMAX, buildPath, finishPath, pathAt, quayX, riverX, riverHalf, QUAY_GAP, lerp } from './geo.js';

const P = (x, z, y) => ({ x, z, y: y ?? GROUND });

// Gerade aus Punkten (stückweise linear)
function poly(pts) { const c = pts.map((p) => P(p[0], p[1], p[2])); c.straight = true; return buildPath(c, false, 0.5); }
function curve(pts) { return buildPath(pts.map((p) => P(p[0], p[1], p[2])), false, 0.5); }

// Ring um die Stadt mit runden Ecken (offen, Start/Ende auf der Westachse)
function ringPath(x0, z0, x1, z1, r, startX) {
  const pts = [];
  const seg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L * 2); for (let i = 0; i < k; i++) pts.push(P(lerp(ax, bx, i / k), lerp(az, bz, i / k))); };
  const arc = (cx, cz, a0, a1) => { const k = Math.ceil(Math.abs(a1 - a0) * r * 2); for (let i = 0; i < k; i++) { const a = lerp(a0, a1, i / k); pts.push(P(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); } };
  seg(startX, z0, x1 - r, z0); arc(x1 - r, z0 + r, -Math.PI / 2, 0);
  seg(x1, z0 + r, x1, z1 - r); arc(x1 - r, z1 - r, 0, Math.PI / 2);
  seg(x1 - r, z1, x0 + r, z1); arc(x0 + r, z1 - r, Math.PI / 2, Math.PI);
  seg(x0, z1 - r, x0, z0 + r); arc(x0 + r, z0 + r, Math.PI, Math.PI * 1.5);
  seg(x0 + r, z0, startX, z0); pts.push(P(startX, z0));
  return finishPath(pts, false);
}

// Nord-Süd-Straße, die vor dem Fluss endet: Stücke mit mind. 14 m Abstand zur Uferstraße.
// Ein Stück endet immer an einer Querstraße (keine spitzen Einmündungen in die Uferstraße).
function vertPieces(x, z0, z1, side, stops) {
  const ok = (z) => side < 0 ? x < quayX(z, -1) - 14 : x > quayX(z, 1) + 14;
  const raw = []; let a = null;
  for (let z = z0; z <= z1 + 0.01; z += 0.5) {
    if (ok(z)) { if (a === null) a = z; }
    else if (a !== null) { raw.push([a, z - 0.5]); a = null; }
  }
  if (a !== null) raw.push([a, z1]);
  const out = [];
  for (let [za, zb] of raw) {
    if (za > z0 + 0.1) za = Math.min(...stops.filter((t) => t >= za - 0.01), 1e9);
    if (zb < z1 - 0.1) zb = Math.max(...stops.filter((t) => t <= zb + 0.01), -1e9);
    if (zb - za > 12) out.push([za, zb]);
  }
  return out;
}

// Highway-Zubringer: Rampenfuß → kurze Straße, die als normale Einmündung auf die Stadtstraße trifft
export const FEEDERS = [
  { name: 'Zubringer Ost', pts: [[514, 371], [514, 395]] },      // auf den Hafenboulevard
  { name: 'Zubringer Süd', pts: [[372, 509], [372, CMAX]] },     // auf den Ring (gegenüber EV372)
  { name: 'Zubringer Südwest', pts: [[248, 509], [248, CMAX]] }, // auf den Ring (gegenüber WV248)
];

export function cityLayout() {
  const roads = [];
  const add = (name, cls, path, extra = {}) => roads.push({ name, cls, half: CLS[cls].half, path, ...extra });
  const qW = (z) => quayX(z, -1), qE = (z) => quayX(z, 1);

  // Ring (Allee) – Start/Ende an der Westachse
  add('Ring', 'avenue', ringPath(CMIN, CMIN, CMAX, CMAX, 30, 205));
  // Hauptachsen
  add('Westachse', 'boulevard', poly([[205, 80], [205, CMAX]]));
  add('Hafenboulevard', 'boulevard', poly([[CMIN, 395], [556, 395]]), { bigBridge: true });
  add('Ostachse', 'avenue', poly([[420, CMIN], [420, CMAX]]));
  add('Brückenallee', 'avenue', poly([[CMIN, 230], [CMAX, 230]]));
  // Diagonale: rechtwinklig vom Ring, schräg durch den Sternplatz, biegt nach Norden und
  // mündet rechtwinklig in die Brückenallee (keine spitzen Einmündungen)
  add('Diagonale', 'avenue', curve([[CMIN, 345], [166, 343], [205, 300], [222, 283], [232, 262], [232, CMIN + 80]]));
  add('Wüstenallee', 'avenue', poly([[96, 300], [qW(300) + 1, 300]]));
  // Uferstraßen beidseits des Flusses (folgen dem Becken)
  for (const side of [-1, 1]) {
    const pts = [];
    for (let z = CMIN - 1; z <= CMAX + 1; z += 4) pts.push(P(quayX(z, side), z));
    add(side < 0 ? 'Westufer' : 'Ostufer', 'street', buildPath(pts, false, 0.5), { quay: side });
  }
  // Wohnstraßen West
  // W345 beginnt erst an der Westachse (westlich davon läuft die Diagonale zum Ring)
  for (const [z, cls, x0] of [[190, 'street', CMIN], [265, 'lane', CMIN], [345, 'street', 205], [440, 'street', CMIN]]) add('W' + z, cls, poly([[x0, z], [qW(z) + 1, z]]));
  for (const [za, zb] of vertPieces(248, CMIN, CMAX, -1, [CMIN, 190, 230, 265, 345, 395, 440, CMAX])) add('WV248', 'street', poly([[248, za], [248, zb]]));
  add('WV172', 'lane', poly([[172, 230], [172, 300]])); // Gasse im Nordwesten
  // Wohnstraßen Ost
  for (const [z, cls] of [[190, 'street'], [275, 'street'], [335, 'lane'], [440, 'street']]) add('E' + z, cls, poly([[qE(z) - 1, z], [CMAX, z]]));
  for (const [x, cls] of [[372, 'street'], [460, 'street']]) for (const [za, zb] of vertPieces(x, CMIN, CMAX, 1, [CMIN, 190, 230, 275, 335, 395, 440, CMAX])) add('EV' + x, cls, poly([[x, za], [x, zb]]));
  for (const f of FEEDERS) add(f.name, 'street', poly(f.pts));
  return roads;
}

// Kreisverkehre (Mittelinsel mit Denkmal)
export const ROUNDABOUTS = [
  { x: 205, z: 300, rIn: 11, rOut: 19, monument: 'obelisk', name: 'Sternplatz' },
  { x: 420, z: 395, rIn: 10, rOut: 18, monument: 'statue', name: 'Hafenplatz' },
  { x: 460, z: 275, rIn: 5, rOut: 12, monument: 'fountain', name: 'Brunnenkreisel' },
];

// Landstraßen außerhalb (Berg, Wüste)
export const SUMMIT = GROUND + 30;
export function countryRoads() {
  const out = [];
  const withHeights = (pts, y0, y1) => {
    let tot = 0; for (let i = 1; i < pts.length; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let acc = 0; return pts.map((p, i) => { if (i) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return P(p[0], p[1], lerp(y0, y1, acc / tot)); });
  };
  out.push({ name: 'Serpentine', cls: 'country', mark: 'serp', guard: true, path: buildPath(withHeights([[556, 395], [566, 384], [563, 356], [571, 334], [584, 340], [588, 362], [600, 352], [597, 322], [585, 302], [592, 283], [600, 268], [600, 262]], GROUND, SUMMIT), false, 0.5) });
  out.push({ name: 'Touge', cls: 'country', mark: 'serp', guard: true, path: buildPath(withHeights([[600, 262], [612, 266], [622, 292], [614, 330], [624, 368], [612, 408], [620, 446], [602, 478], [578, 484], [562, 466], [560, 436], [551, 412], [548, 398], [548, 393]], SUMMIT, GROUND), false, 0.5) });
  out.push({ name: 'Wüstenpiste', cls: 'country', mark: 'serp', path: curve([[46, 470], [44, 440], [58, 400], [66, 360], [70, 336]]) });
  return out;
}
export const PADS = [
  { name: 'Driftplatz', x0: 30, z0: 262, x1: 112, z1: 338, y: GROUND, drift: true },
  { name: 'Gipfel', x0: 584, z0: 244, x1: 616, z1: 276, y: SUMMIT, circle: true },
  { name: 'Bahnhof', x0: 178, z0: 48, x1: 234, z1: 85, y: GROUND, station: true },
];

// ---------- Graph ----------
function segX(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz;
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [t, u];
}
function nearestOn(path, x, z) {
  let best = 1e9, bs = 0;
  const pts = path.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / l2));
    const d = Math.hypot(a.x + vx * t - x, a.z + vz * t - z);
    if (d < best) { best = d; bs = a.s + (b.s - a.s) * t; }
  }
  return { d: best, s: bs };
}

export function buildGraph(roads, rounds) {
  const J = [];
  const bb = roads.map((r) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of r.path.pts) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); } return { x0, z0, x1, z1 }; });
  // Kreuzungen
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
    const A = bb[i], Bb = bb[j];
    if (A.x1 < Bb.x0 - 1 || Bb.x1 < A.x0 - 1 || A.z1 < Bb.z0 - 1 || Bb.z1 < A.z0 - 1) continue;
    const pa = roads[i].path.pts, pb = roads[j].path.pts;
    for (let a = 0; a < pa.length - 1; a += 2) {
      const a2 = Math.min(pa.length - 1, a + 2), p1 = pa[a], p2 = pa[a2];
      for (let b = 0; b < pb.length - 1; b += 2) {
        const b2 = Math.min(pb.length - 1, b + 2), q1 = pb[b], q2 = pb[b2];
        if (Math.max(p1.x, p2.x) < Math.min(q1.x, q2.x) || Math.max(q1.x, q2.x) < Math.min(p1.x, p2.x)) continue;
        if (Math.max(p1.z, p2.z) < Math.min(q1.z, q2.z) || Math.max(q1.z, q2.z) < Math.min(p1.z, p2.z)) continue;
        const r = segX(p1.x, p1.z, p2.x, p2.z, q1.x, q1.z, q2.x, q2.z);
        if (!r) continue;
        J.push({ x: lerp(p1.x, p2.x, r[0]), z: lerp(p1.z, p2.z, r[0]), refs: [{ r: i, s: lerp(p1.s, p2.s, r[0]) }, { r: j, s: lerp(q1.s, q2.s, r[1]) }] });
      }
    }
  }
  // Einmündungen: Straßenenden, die auf einer anderen Straße liegen
  roads.forEach((R, i) => {
    for (const s of [0, R.path.len]) {
      const p = pathAt(R.path, s);
      roads.forEach((Q, j) => {
        if (j === i) return;
        const n = nearestOn(Q.path, p.x, p.z);
        if (n.d < 3.5) J.push({ x: p.x, z: p.z, refs: [{ r: i, s }, { r: j, s: n.s }] });
      });
    }
  });
  // Bündeln zu Knoten (Kreisverkehre zuerst)
  const nodes = rounds.map((rb) => ({ x: rb.x, z: rb.z, type: 'round', round: rb, refs: [] }));
  for (const j of J) {
    const rb = nodes.find((n) => n.type === 'round' && Math.hypot(n.x - j.x, n.z - j.z) < n.round.rOut + 3);
    if (rb) { rb.refs.push(...j.refs); continue; }
    let nd = nodes.find((n) => n.type !== 'round' && Math.hypot(n.x / n.k - j.x, n.z / n.k - j.z) < 9);
    if (!nd) { nd = { x: 0, z: 0, k: 0, type: 'cross', refs: [] }; nodes.push(nd); }
    nd.x += j.x; nd.z += j.z; nd.k++; nd.refs.push(...j.refs);
  }
  for (const n of nodes) if (n.k) { n.x /= n.k; n.z /= n.k; delete n.k; }
  nodes.forEach((n, i) => (n.id = i));
  // Kanten je Straße
  const edges = [];
  roads.forEach((R, ri) => {
    const list = [];
    for (const n of nodes) {
      // Positionen derselben Straße an diesem Knoten bündeln – getrennt, falls die Straße
      // den Knoten zweimal berührt (Ring: Anfang und Ende am selben Platz)
      const ss = n.refs.filter((f) => f.r === ri).map((f) => f.s).sort((a, b) => a - b);
      let grp = [];
      const flush = () => { if (grp.length) list.push({ s: grp.reduce((a, b) => a + b, 0) / grp.length, n }); grp = []; };
      for (const s of ss) { if (grp.length && s - grp[grp.length - 1] > 25) flush(); grp.push(s); }
      flush();
    }
    list.sort((a, b) => a.s - b.s);
    if (!list.length || list[0].s > 3) { const p = pathAt(R.path, 0); const n = { id: nodes.length, x: p.x, z: p.z, type: 'end', refs: [] }; nodes.push(n); list.unshift({ s: 0, n }); }
    if (list[list.length - 1].s < R.path.len - 3) { const p = pathAt(R.path, R.path.len); const n = { id: nodes.length, x: p.x, z: p.z, type: 'end', refs: [] }; nodes.push(n); list.push({ s: R.path.len, n }); }
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i], b = list[i + 1];
      if (a.n === b.n || b.s - a.s < 1) continue;
      edges.push({ road: R, cls: R.cls, half: R.half, a: a.n, b: b.n, s0: a.s, s1: b.s, len: b.s - a.s });
    }
  });
  // Stummel (kurze Sackgassen durch Überlappen) entfernen
  for (let pass = 0; pass < 3; pass++) {
    const deg = new Map();
    for (const e of edges) { deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1); }
    for (let i = edges.length - 1; i >= 0; i--) {
      const e = edges[i];
      if (e.len < 14 && ((deg.get(e.a) === 1 && e.a.type === 'end') || (deg.get(e.b) === 1 && e.b.type === 'end'))) edges.splice(i, 1);
    }
  }
  const used = new Set(); for (const e of edges) { used.add(e.a); used.add(e.b); }
  const live = nodes.filter((n) => used.has(n));
  live.forEach((n, i) => { n.id = i; n.edges = []; });
  edges.forEach((e, i) => {
    e.id = i;
    e.a.edges.push({ e, end: 0 }); e.b.edges.push({ e, end: 1 });
  });
  for (const n of live) {
    n.rank = Math.max(...n.edges.map((x) => CLS[x.e.cls].rank));
    if (n.type === 'round') n.clear = n.round.rOut + 1.5;
    else n.clear = n.edges.length < 2 ? 0 : Math.max(...n.edges.map((x) => x.e.half)) + 2;
    // Ampeln: Kreuzungen mit mind. 3 Armen und einer Allee/Boulevard, oder 4 Arme
    n.lights = n.type === 'cross' && ((n.edges.length >= 3 && n.rank >= 3) || n.edges.length >= 4);
  }
  return { nodes: live, edges };
}

// ---------- Highway ----------
export function highwayLayout() {
  const ctrl = [[395, -24], [395, 6], [398, 58], [410, 104], [440, 140], [470, 172], [500, 206], [522, 246], [530, 300], [531, 380], [527, 450], [512, 505], [480, 535], [420, 546], [330, 550], [240, 548], [170, 542], [110, 540], [50, 548], [8, 552], [-24, 553]];
  const hw = buildPath(ctrl.map(([x, z]) => P(x, z, HWY)), false, 0.5);
  const at = (s) => pathAt(hw, s);
  const sNear = (x, z) => { let b = 0, bd = 1e9; for (const p of hw.pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p.s; } } return b; };
  // Abfahrt: zweispurige Rampe, löst sich auf der Stadtseite (rechts) vom Highway,
  // läuft ein Stück parallel und geht dann sanft auf die Straße am Boden über.
  const ramp = (sx, sz, along, touch) => {
    const s0 = sNear(sx, sz);
    const c = [];
    for (const [ds, off] of [[0, 5], [26, 11.5], [56, 15.5]]) { const p = at(s0 + along * ds); c.push(P(p.x + p.nx * off, p.z + p.nz * off, HWY)); }
    for (const t of touch) c.push(P(t[0], t[1], GROUND));
    // Höhen: erst auf Highway-Niveau, dann gleichmäßig bis auf den Boden
    let tot = 0; const acc = [0];
    for (let i = 1; i < c.length; i++) { tot += Math.hypot(c[i].x - c[i - 1].x, c[i].z - c[i - 1].z); acc.push(tot); }
    const flatEnd = acc[1] * 0.6, groundAt = acc[c.length - 2];
    c.forEach((p, i) => { const t = Math.min(1, Math.max(0, (acc[i] - flatEnd) / (groundAt - flatEnd))); p.y = HWY - (HWY - GROUND) * (t * t * (3 - 2 * t) * 0.5 + t * 0.5); });
    return buildPath(c, false, 0.5);
  };
  const ramps = [
    // Rampen enden in der Achse ihres Zubringers (FEEDERS) und gehen dort auf den Boden über
    ramp(523, 252, 1, [[515, 335], [514, 371], [514, 386]]),
    ramp(452, 543, 1, [[385, 527], [374, 518], [372, 509], [372, 500]]),
    ramp(150, 541, -1, [[235, 527], [246, 518], [248, 509], [248, 500]]),
    ramp(120, 540, 1, [[52, 520], [46, 496], [46, 470]]),
  ];
  return { hw, ramps };
}

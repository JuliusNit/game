// Straßennetz der Stadt als Graph: Straßenhierarchie (Boulevard > Allee > Straße > Gasse),
// Kreisverkehre, Diagonale, Uferstraßen am Fluss, Ring um die Stadt, Landstraßen in die Wüste.
// Dazu der Stelzen-Highway (kommt im Westen aus der Felswand, läuft außen um die Südstadt und
// kommt im Osten herunter, wo er ebenerdig in den Hafenboulevard mündet) mit seinen Abfahrten.
import { CLS, GROUND, HWY, CMIN, CMAX, DRAG, BAUMARKT, buildPath, finishPath, pathAt, quayX, riverX, riverHalf, QUAY_GAP, lerp, smooth } from './geo.js';

// Ostende des Highways: hier ist er wieder ebenerdig und geht in den Highway-Anschluss über
export const HW_END = { x: 531, z: 428 };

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
  { name: 'Zubringer Süd', pts: [[372, CMAX], [372, 588]] },         // unterquert den Highway bis zur Kleeblatt-Schleife
  { name: 'Anschluss Süd', pts: [[398, 528], [372, 528]] },
  { name: 'Zubringer Südwest', pts: [[248, CMAX], [248, 588]] },     // unterquert den Highway bis zur Trompete
  { name: 'Anschluss Südwest', pts: [[248, 528], [232, 528]] },
];

export function cityLayout() {
  const roads = [];
  const add = (name, cls, path, extra = {}) => roads.push({ name, cls, half: CLS[cls].half, path, ...extra });
  const qW = (z) => quayX(z, -1), qE = (z) => quayX(z, 1);

  // Ring (Allee) – Start/Ende an der Westachse
  add('Ring', 'avenue', ringPath(CMIN, CMIN, CMAX, CMAX, 30, 205));
  // Hauptachsen
  add('Westachse', 'boulevard', poly([[205, 80], [205, CMAX]]));
  add('Hafenboulevard', 'boulevard', poly([[CMIN, 395], [604, 395]]), { bigBridge: true });
  // Der Highway kommt von Süden herunter und mündet hier ebenerdig in den Hafenboulevard
  add('Highway-Anschluss', 'boulevard', poly([[HW_END.x, 395], [HW_END.x, HW_END.z]]));
  add('Ostachse', 'avenue', poly([[420, CMIN], [420, CMAX]]));
  add('Brückenallee', 'avenue', poly([[CMIN, 230], [CMAX, 230]]));
  // Diagonale: rechtwinklig vom Ring schräg zum Sternplatz, von dort gerade nach Nordosten bis zur
  // Brückenallee am Fluss. Im Feld zwischen Westachse, Brückenallee, Ufer und Wüstenallee gibt es
  // keine weiteren Straßen: die Diagonale teilt es in zwei dreieckige Blöcke.
  add('Diagonale', 'avenue', curve([[CMIN, 345], [166, 343], [205, 300]]));
  add('Diagonale Nord', 'avenue', poly([[205, 300], [qW(230) + 0.5, 230]]));
  add('Wüstenallee', 'avenue', poly([[96, 300], [qW(300) + 1, 300]]));
  // Uferstraßen beidseits des Flusses (folgen dem Becken)
  for (const side of [-1, 1]) {
    const pts = [];
    for (let z = CMIN - 1; z <= CMAX + 1; z += 4) pts.push(P(quayX(z, side), z));
    add(side < 0 ? 'Westufer' : 'Ostufer', 'street', buildPath(pts, false, 0.5), { quay: side });
  }
  // Wohnstraßen West
  // W345 beginnt erst an der Westachse (westlich davon läuft die Diagonale zum Ring),
  // W265 endet an der Westachse (östlich davon liegt das Diagonalen-Feld)
  for (const [z, cls, x0, x1] of [[190, 'street', CMIN], [265, 'lane', CMIN, 205], [345, 'street', 205], [440, 'street', CMIN]]) add('W' + z, cls, poly([[x0, z], [x1 ?? qW(z) + 1, z]]));
  for (const [za, zb] of vertPieces(248, CMIN, CMAX, -1, [CMIN, 190, 230, 265, 345, 395, 440, CMAX])) {
    // nicht durch das Diagonalen-Feld (230–300)
    for (const [a, b] of [[za, Math.min(zb, 230)], [Math.max(za, 300), zb]]) if (b - a > 12) add('WV248', 'street', poly([[248, a], [248, b]]));
  }
  add('WV172', 'lane', poly([[172, 230], [172, 300]])); // Gasse im Nordwesten
  // Wohnstraßen Ost
  for (const [z, cls] of [[190, 'street'], [275, 'street'], [335, 'lane'], [440, 'street']]) add('E' + z, cls, poly([[qE(z) - 1, z], [CMAX, z]]));
  for (const [x, cls] of [[372, 'street'], [460, 'street']]) for (const [za, zb] of vertPieces(x, CMIN, CMAX, 1, [CMIN, 190, 230, 275, 335, 395, 440, CMAX])) add('EV' + x, cls, poly([[x, za], [x, zb]]));
  for (const f of FEEDERS) add(f.name, 'street', f.curve ? curve(f.pts) : poly(f.pts));
  // Ostviertel (früher der Berg): Zufahrt zur Drag-Strecke, Wege zu Tribünen-Parkplatz und Auslauf,
  // Straßen südlich des Hafenboulevards
  add('Dragzufahrt', 'street', poly([[460, CMIN], [460, 100]]));
  add('Tribünenweg', 'lane', poly([[598, 395], [598, 338]]));
  add('Kesselweg', 'lane', poly([[572, 395], [572, 352]]));
  add('Ostviertel', 'street', poly([[576, 395], [576, 488]]));
  add('O450', 'lane', poly([[548, 450], [610, 450]]));
  // Baumarkt (C8): Verlängerung des Hafenboulevards nach Westen
  add('Baumarktstraße', 'street', poly([[CMIN, 395], [BAUMARKT.x0 - 3, 395]]));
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
  out.push({ name: 'Wüstenpiste', cls: 'country', mark: 'serp', path: curve([[46, 470], [44, 440], [58, 400], [66, 360], [70, 336]]) });
  return out;
}
export const PADS = [
  { name: 'Driftplatz', x0: 30, z0: 262, x1: 112, z1: 338, y: GROUND, drift: true },
  // Drag-Strecke mit Fahrerlager (Tuner-Treff vor der Eingangshalle) und Zuschauerparkplatz
  { name: 'Drag-Strecke', x0: DRAG.x0, z0: DRAG.z0, x1: DRAG.x1, z1: DRAG.z1, y: GROUND, drag: true },
  { name: 'Fahrerlager', x0: 448, z0: 74, x1: DRAG.x0, z1: 106, y: GROUND },
  { name: 'Fahrerlager Nord', x0: 500, z0: 44, x1: DRAG.x0, z1: 74, y: GROUND },
  { name: 'Zuschauerparkplatz', x0: 588, z0: 44, x1: 611, z1: 340, y: GROUND, lot: true },
  { name: 'Baumarkt-Parkplatz', x0: BAUMARKT.x0 - 3, z0: BAUMARKT.z1 + 2, x1: BAUMARKT.x1 + 3, z1: 391, y: GROUND, lot: true },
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
        if (Math.abs((p1.y ?? 0) - (q1.y ?? 0)) > 2.5) continue;   // Brücke über / Tunnel unter einer Straße: keine Kreuzung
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
  // Beginnt im Osten ebenerdig am Highway-Anschluss (Hafenboulevard), steigt nach Süden auf
  // Stelzenhöhe, läuft um die Südstadt und verschwindet im Westen in der Felswand.
  const ctrl = [[HW_END.x, HW_END.z - 14], [HW_END.x, HW_END.z], [530, 450], [524, 478], [512, 505], [480, 535], [420, 546], [330, 550], [240, 548], [170, 542], [110, 540], [50, 548], [8, 552], [-24, 553]];
  const hw = buildPath(ctrl.map(([x, z]) => P(x, z, HWY)), false, 0.5);
  { // Höhe: ebenerdig bis zum Ende des Anschlusses, dann 9 m Anstieg auf 110 m (≈ 8 %)
    const s0 = hw.pts.find((p) => p.z >= HW_END.z - 0.01).s, s1 = s0 + 110;
    for (const p of hw.pts) p.y = GROUND + (HWY - GROUND) * smooth(s0, s1, p.s);
    hw.sGround = s0; hw.sTop = s1;
  }
  const at = (s) => pathAt(hw, s);
  const sNear = (x, z) => { let b = 0, bd = 1e9; for (const p of hw.pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p.s; } } return b; };
  const A = (s, off) => { const p = at(s); return { x: p.x + p.nx * off, z: p.z + p.nz * off }; };
  const S = sNear;
  // Einspurige Rampe aus Kontrollpunkten; Höhen über Schlüsselpunkte [Index, y] (weich interpoliert)
  const mk = (ctrl, keys, meta) => {
    const path = buildPath(ctrl.map((c) => P(c.x, c.z, HWY)), false, 0.5);
    const sc = ctrl.map((c) => { let b = 0, bd = 1e9; for (const p of path.pts) { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < bd) { bd = d; b = p.s; } } return b; });
    const ks = keys.map(([i, y]) => [sc[i], y]);
    for (const p of path.pts) {
      let y = ks[0][1];
      for (let k = 0; k < ks.length - 1; k++) {
        const [s0, y0] = ks[k], [s1, y1] = ks[k + 1];
        if (p.s > s1) { y = y1; continue; }
        if (p.s >= s0) { const t = (p.s - s0) / Math.max(1e-6, s1 - s0); y = y0 + (y1 - y0) * (t * t * (3 - 2 * t) * 0.3 + t * 0.7); }
        break;
      }
      p.y = y;
    }
    return Object.assign(path, meta, { half: 3.5, sGoreArc: sc[meta.iG] });
  };
  // Rampen liegen rechts der Fahrtrichtung: dir = +1 fährt in +s (rechts = +n), dir = -1 in -s (rechts = -n).
  // Ausfahrt: Verzögerungsstreifen (Keil 7,3 → 11 m, dann parallel), Trenninsel bei 14,5 m, dann eigene Trasse.
  const exitRamp = (sG, dir, rest, groundIdx, par = 40, taper = 22) => {
    const ctrl = [];
    if (taper > 0) ctrl.push(A(sG - dir * (par + taper), dir * 7.3));
    ctrl.push(A(sG - dir * par, dir * 11), A(sG - dir * 12, dir * 11), A(sG, dir * 14.5), ...rest);
    const iG = ctrl.length - rest.length - 1;
    return mk(ctrl, [[0, HWY], [iG, HWY], [iG + 1 + groundIdx, GROUND], [ctrl.length - 1, GROUND]],
      { exit: true, dir, iG, hwA: sG - dir * (par + taper), hwG: sG });
  };
  // Auffahrt: eigene Trasse, Trenninsel, Beschleunigungsstreifen, Keil zurück auf 7,3 m
  const entryRamp = (sG, dir, rest, groundIdx, par = 40, taper = 22) => {
    const ctrl = [...rest, A(sG, dir * 14.5), A(sG + dir * 12, dir * 11), A(sG + dir * par, dir * 11)];
    if (taper > 0) ctrl.push(A(sG + dir * (par + taper), dir * 7.3));
    const iG = rest.length;
    return mk(ctrl, [[0, GROUND], [groundIdx, GROUND], [iG, HWY], [ctrl.length - 1, HWY]],
      { exit: false, dir, iG, hwA: sG + dir * (par + taper), hwG: sG });
  };
  const pt = (x, z) => ({ x, z });
  // Trompete Südwest: Schleife (Stamm → Ost) und Bogenrampe (Ost-Richtung → Stamm) südlich des Highways
  // Kreisbogen um (cx, cz) von a0 bis a1 Grad (Winkel wie Math.cos/sin in x/z)
  const arc = (cx, cz, r, a0, a1, step) => { const out = []; for (let a = a0; step > 0 ? a <= a1 + 1e-6 : a >= a1 - 1e-6; a += step) out.push(pt(cx + r * Math.cos(a * Math.PI / 180), cz + r * Math.sin(a * Math.PI / 180))); return out; };
  const LC = { x: 230, z: 580.3, r: 16 };
  const loopPts = [];
  for (let a = 0; a <= 270; a += 45) loopPts.push(pt(LC.x + LC.r * Math.cos(a * Math.PI / 180), LC.z + LC.r * Math.sin(a * Math.PI / 180)));
  const sSuedA = S(470, 538);
  const sSwE = S(150, 541), sWestA = S(100, 541);
  const ramps = [
    // Süd: Ausfahrt (Stadtseite) und Auffahrt (Außenseite, Stamm unterquert den Highway)
    exitRamp(sSuedA, 1, [A(sSuedA + 16, 18.5), A(S(420, 546), 20), pt(382, 528), pt(377, 528)], 2, 30, 0),
    // Kleeblatt-Schleife: Ausfahrt der Ostrichtung dreht 270° nach rechts und unterquert dann den Highway Richtung Stadt
    exitRamp(S(375, 548), -1, [...arc(388, 581, 16, -90, 180, 45), pt(372, 572)], 6),
    // Südwest: Auffahrt Richtung Westen, Streifen läuft weiter bis zur Ausfahrt West
    entryRamp(sSwE, 1, [pt(244, 528), pt(236, 528), A(S(205, 546), 19)], 1, sWestA - sSwE - 14, 0),
    // Südwest Trompete: Schleife (Stamm → Ostrichtung)
    entryRamp(S(252, 548), -1, [pt(246, 570), ...loopPts], 1, 45, 20),
    // Südwest Trompete: Bogenrampe (Ostrichtung → Stamm), läuft außen um die Schleife
    exitRamp(S(180, 543), -1, [A(S(180, 543) - 14, -18.5), pt(203, 582), pt(212, 603), pt(232, 611), pt(249, 603), pt(251, 591), pt(250, 580)], 5),
    // West: Ausfahrt zur Wüstenpiste
    exitRamp(sWestA, 1, [A(sWestA + 14, 18.5), pt(56, 524), pt(47, 502), pt(46, 480), pt(46, 468)], 3, 40, 0),
  ];
  return { hw, ramps };
}

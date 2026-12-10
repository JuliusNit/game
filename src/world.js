// Prozedurale Voxel-Welt (640 × 640 m):
// Flache Stadt in der Mitte, durch die ein tief eingeschnittener Fluss mit Kaimauern läuft
// (im Süden ein breites Becken mit großer Hängebrücke). Straßennetz mit Hierarchie
// (Boulevards mit Mittelstreifen, Alleen, Straßen, Gassen), Diagonale, Kreisverkehre mit
// Denkmälern. Ein Highway auf Stelzen schneidet die Nordost-Ecke ab, läuft außen um die
// halbe Stadt und verschwindet an beiden Enden in der Felswand am Weltrand. Rundherum Wüste
// mit Dünen und Tafelbergen, im Osten ein Felsberg mit Serpentinen, im Norden die Bahn.
//
// Zwei Ebenen: das Voxel-Gitter (Boden, Häuser, Brücken, Pfeiler) und darüber die
// „Deck“-Ebene (Highway + Rampen), die als eigenes glattes Mesh gezeichnet wird.
// topAt(x, z, y) liefert die Fahrbahn unter einem Auto in Höhe y (oben oder unten).
import * as THREE from 'three';
import { hash3, meshVoxels, geometriesToGroup } from './voxel.js';
import { N, H, GROUND, WATER_Y, BED_Y, HWY, CMIN, CMAX, CX, EDGE, CLS, vnoise, fbm, smooth, lerp, riverX, riverHalf, railZ, buildPath, pathAt, slicePath, finishPath, inFlat, flatDist, railLayout, RAIL_EL } from './geo.js';
import { buildDragStrip, buildBaumarkt } from './dragstrip.js';
import { B, PALETTE } from './blocks.js';
import { cityLayout, ROUNDABOUTS, countryRoads, PADS, buildGraph, highwayLayout } from './citygen.js';
import { placeCity, buildRoofMesh } from './buildings.js';

export { N, H, GROUND, WATER_Y, HWY, CMIN, CMAX, CX, B, PALETTE, buildPath, riverX, railZ, pathAt };
export const HW_Y = HWY;

const edgeDist = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);

const CHUNK = 32;   // Kantenlänge einer Mesh-Kachel in m

export class World {
  constructor() {
    this.d = new Uint8Array(N * H * N);
    this.top = new Int16Array(N * N);      // Oberkante Boden-Ebene
    this.hi = new Int16Array(N * N);       // höchster gesetzter Block je Spalte + 1 (fürs Mesh, inkl. Portale über der Fahrbahn)
    this.water = new Uint8Array(N * N);    // 1 = Wassersäule
    this.road = new Uint8Array(N * N);     // 1 = Straße (Boden)
    this.places = [];
    this.lamps = []; this.barriers = []; this.trees = []; this.cacti = []; this.buildings = [];
    this.parks = []; this.parkSpots = []; this.blocks = []; this.details = {}; this.roofs = []; this.monuments = [];
    this.generate();
  }
  idx(x, y, z) { return x + N * (y + H * z); }
  get(x, y, z) {
    if (x < 0 || z < 0 || x >= N || z >= N || y < 0 || y >= H) return 0;
    return this.d[x + N * (y + H * z)];
  }
  set(x, y, z, v) {
    if (x < 0 || z < 0 || x >= N || z >= N || y < 0 || y >= H) return;
    this.d[x + N * (y + H * z)] = v;
    if (v && y >= this.hi[x + N * z]) this.hi[x + N * z] = y + 1;
  }
  column(x, z, h, topId, subId = B.DIRT) {
    for (let y = 0; y < h; y++) this.set(x, y, z, y === h - 1 ? topId : y > h - 4 ? subId : B.STONE);
  }

  // Gelände ohne Straßen: Wüste mit Dünen und Tafelbergen (der Felsberg im Osten ist dem
  // Ostviertel mit der Drag-Strecke gewichen)
  baseHeight(x, z, keep) {
    const dCity = flatDist(x, z);
    const f = fbm(x, z);
    const dune = Math.abs(Math.sin(x * 0.07 + z * 0.028 + vnoise(x / 30, z / 30, 8) * 4)) * vnoise(x / 26, z / 26, 9) * 4.5 + f * 2;
    const mesaN = vnoise(x / 44, z / 44, 11) * 0.8 + vnoise(x / 13, z / 13, 12) * 0.2;
    const mesa = 17 * smooth(0.66, 0.69, mesaN) * smooth(26, 44, keep) * smooth(40, 70, dCity);
    const desert = GROUND + dune + mesa;
    return lerp(GROUND, desert, smooth(2, 30, dCity));
  }

  generate() {
    const NN = N * N;
    const rng = (a, b, c) => hash3(a, b, c);

    // ---------- Straßen stempeln (Boden-Ebene) ----------
    const kind = new Uint8Array(NN);        // 0 nichts, 1 Straße, 4 Platz, 5 Bahn
    const roadY = new Int16Array(NN);
    const roadF = new Float32Array(NN); this.roadF = roadF;
    const lat = new Float32Array(NN), along = new Float32Array(NN).fill(99);
    const pid = new Uint16Array(NN);
    const blendT = new Float32Array(NN).fill(9), blendY = new Float32Array(NN);
    const edgeY = new Int16Array(NN).fill(-1), edgeG = new Uint8Array(NN), edgeA = new Float32Array(NN);
    const railSide = new Uint8Array(NN);  // Böschung des Bahndamms
    const paths = []; this.paths = paths;
    const stamp = (path, o) => {
      const id = paths.length + 1;
      const P = { ...o, path, id }; paths.push(P);
      const { half, blend = 8, k = 1, guard = 0 } = o;
      for (const p of path.pts) {
        for (let off = -(half + blend); off <= half + blend; off += 0.5) {
          const cx = Math.floor(p.x + p.nx * off), cz = Math.floor(p.z + p.nz * off);
          if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
          const c = cx + N * cz;
          const a = Math.abs(off);
          if (a <= half) {
            const ex = cx + 0.5 - p.x, ez = cz + 0.5 - p.z;
            const al = Math.abs(ex * p.tx + ez * p.tz);
            if (kind[c] === 5 && k !== 5) { kind[c] = k; roadY[c] = Math.round(p.y); roadF[c] = p.y; pid[c] = id; lat[c] = ex * p.nx + ez * p.nz; along[c] = al; }
            else if (kind[c] && pid[c] !== id && pid[c] !== 65535) { if (k !== 5) pid[c] = 65535; }
            else if (!kind[c] || al < along[c]) {
              kind[c] = k; roadY[c] = Math.round(p.y); roadF[c] = p.y; pid[c] = id;
              lat[c] = ex * p.nx + ez * p.nz; along[c] = al;
            }
            blendT[c] = 0; blendY[c] = p.y;
          } else {
            const t = (a - half) / blend;
            if (k === 5) railSide[c] = 1;
            if (a <= half + 1.25 && guard) { const yy = Math.round(p.y); if (yy > edgeY[c]) { edgeY[c] = yy; edgeG[c] = guard; const sg = off > 0 ? -1 : 1; edgeA[c] = Math.atan2(sg * p.nx, sg * p.nz); } }
            if (t < blendT[c]) { blendT[c] = t; blendY[c] = p.y; }
          }
        }
      }
      return P;
    };

    // Bahn zuerst (Straßen überschreiben den Schotter an Bahnübergängen). Gestempelt wird nur
    // der Teil am Boden bzw. auf dem Damm; das Viadukt wird später als Bauwerk gesetzt.
    const rail = railLayout();
    this.railPath = rail;
    stamp({ pts: rail.pts.filter((p) => p.s < rail.sV0) }, { half: 2.5, blend: 14, k: 5 });

    // Stadtstraßen + Landstraßen → Graph
    const roads = [...cityLayout(), ...countryRoads().map((r) => ({ ...r, half: CLS[r.cls].half }))];
    this.roads = roads;
    for (const r of roads) {
      const out = !r.path.pts.every((p) => inFlat(p.x, p.z));
      r.stamp = stamp(r.path, { half: r.half, blend: out ? 10 : 4, k: 1, cls: r.cls, mark: r.mark || r.cls, guard: r.guard ? 1 : 0, road: r });
    }
    // Kreisverkehre: Ring stempeln, Insel freiräumen
    const island = new Uint8Array(NN);
    this.rounds = ROUNDABOUTS;
    for (const rb of ROUNDABOUTS) {
      const rm = (rb.rIn + rb.rOut) / 2, ctrl = [];
      for (let i = 0; i < 32; i++) { const a = -i / 32 * Math.PI * 2; ctrl.push({ x: rb.x + Math.cos(a) * rm, z: rb.z + Math.sin(a) * rm, y: GROUND }); }
      rb.path = buildPath(ctrl, true, 0.5);
      rb.stamp = stamp(rb.path, { half: (rb.rOut - rb.rIn) / 2 + 0.6, blend: 3, k: 1, cls: 'ring', mark: 'ring' });
      for (let z = Math.floor(rb.z - rb.rIn); z <= rb.z + rb.rIn; z++) for (let x = Math.floor(rb.x - rb.rIn); x <= rb.x + rb.rIn; x++) {
        if (Math.hypot(x + 0.5 - rb.x, z + 0.5 - rb.z) < rb.rIn) { const c = x + N * z; kind[c] = 0; island[c] = 1; }
      }
    }
    // Plätze: Driftplatz (Wüste), Gipfel, Bahnhof
    const pads = [];
    const pad = (P) => {
      const { x0, z0, x1, z1, y, circle } = P;
      pads.push(P);
      if (P.lot) (this.parkings = this.parkings || []).push({ x0: P.x0, z0: P.z0, x1: P.x1, z1: P.z1 });
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let z = Math.floor(z0) - 12; z < z1 + 12; z++) for (let x = Math.floor(x0) - 12; x < x1 + 12; x++) {
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z;
        let dist;
        if (circle) dist = Math.max(0, Math.hypot(x + 0.5 - cx, z + 0.5 - cz) - (x1 - x0) / 2);
        else dist = Math.hypot(Math.max(x0 - x - 0.5, 0, x + 0.5 - x1), Math.max(z0 - z - 0.5, 0, z + 0.5 - z1));
        if (dist === 0) { if (kind[c] !== 1) { kind[c] = 4; roadY[c] = y; roadF[c] = y; pid[c] = 0; } blendT[c] = 0; blendY[c] = y; }
        else { const t = dist / 12; if (t < blendT[c]) { blendT[c] = t; blendY[c] = y; } }
      }
    };
    PADS.forEach(pad);
    this.pads = pads;
    this.driftPad = { x: 71, z: 300 };
    this.summit = null;

    // Graph (für Verkehr, Ampeln, Markierungen)
    const graph = buildGraph(roads, ROUNDABOUTS);
    this.graph = graph;
    for (const e of graph.edges) { e.path = slicePath(e.road.path, e.s0, e.s1); }
    // Ampelphasen: Arme in ähnlicher Richtung teilen sich eine Grünphase
    for (const n of graph.nodes) {
      for (const x of n.edges) {
        const P = x.e.path, p = x.end === 0 ? pathAt(P, Math.min(P.len, n.clear + 2)) : pathAt(P, Math.max(0, P.len - n.clear - 2));
        x.ang = Math.atan2(p.x - n.x, p.z - n.z);
      }
      // Spitzwinklige Einmündungen: Knotenfläche so groß, dass sich die Fahrbahnen außerhalb nicht mehr überlappen
      if (n.type !== 'round') for (let i = 0; i < n.edges.length; i++) for (let j = i + 1; j < n.edges.length; j++) {
        let d = Math.abs(n.edges[i].ang - n.edges[j].ang) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < 0.15 || d >= Math.PI / 2) continue;
        n.clear = Math.max(n.clear, Math.min(24, (n.edges[i].e.half + n.edges[j].e.half) / Math.sin(d) + 1));
      }
      const a0 = n.edges.length ? n.edges[0].ang : 0;
      for (const x of n.edges) x.phase = Math.abs(Math.cos(x.ang - a0)) > 0.7 ? 0 : 1;
      n.off = hash3(Math.floor(n.x), 5, Math.floor(n.z)) * 18;
    }
    // Kreuzungsbereiche (dort kein Mittelstreifen, keine Laternen/Bäume)
    const junction = new Uint8Array(NN);
    for (const n of graph.nodes) {
      const r = n.type === 'round' ? n.round.rOut + 3 : n.clear + 1;
      for (let z = Math.floor(n.z - r); z <= n.z + r; z++) for (let x = Math.floor(n.x - r); x <= n.x + r; x++) {
        if (x >= 0 && z >= 0 && x < N && z < N && Math.hypot(x + 0.5 - n.x, z + 0.5 - n.z) < r) junction[x + N * z] = 1;
      }
    }
    // Mittelstreifen der Boulevards (Grün mit Bäumen)
    const median = new Uint8Array(NN);
    for (let c = 0; c < NN; c++) {
      if (kind[c] !== 1 || pid[c] === 65535 || !pid[c] || junction[c]) continue;
      const Pp = paths[pid[c] - 1];
      if (Pp && Pp.cls === 'boulevard' && Math.abs(lat[c]) < CLS.boulevard.median) median[c] = 1;
    }

    // ---------- Deck-Ebene: Highway + Rampen ----------
    const deckF = new Float32Array(NN).fill(-1), deckAl = new Float32Array(NN).fill(99);
    const deckDrive = new Uint8Array(NN), deckRailC = new Uint8Array(NN), deckAng = new Float32Array(NN);
    const deckLat = new Float32Array(NN), deckPid = new Uint8Array(NN);
    const { hw, ramps } = highwayLayout();
    this.hwPath = hw; this.ramps = ramps;
    // Rampenfuß ebenerdig an die Straße anbinden: Solange die Rampe noch über dem Boden schwebt,
    // darf sie keine Straße überdecken (sonst beginnt sie als Kante über der Fahrbahn). Die Steigung
    // wird so gestaucht, dass die Rampe dort den Boden erreicht, wo sie zum ersten Mal Straße berührt.
    for (const r of ramps) {
      const pts = r.pts, n = pts.length;
      const fromGround = r.exit ? (i) => pts[n - 1 - i] : (i) => pts[i];
      const sOf = (p) => (r.exit ? pts[n - 1].s - p.s : p.s); // Abstand vom Fußende entlang der Rampe
      let sTop = 0, sG = 0, sB = 0;
      for (let i = 0; i < n; i++) { const p = fromGround(i); if (p.y <= GROUND + 0.01) sG = sOf(p); if (p.y >= HWY - 0.01) { sTop = sOf(p); break; } }
      for (let i = 0; i < n; i++) {
        const p = fromGround(i), d = sOf(p);
        if (d >= sTop || p.y > GROUND + 4.5) break;
        for (let off = -(r.half + 1); off <= r.half + 1; off += 0.5) {
          const c = Math.floor(p.x + p.nx * off) + N * Math.floor(p.z + p.nz * off);
          if (kind[c] === 1) { sB = d; break; }
        }
      }
      if (sB <= sG + 0.01) continue;
      const k = (sTop - sG) / (sTop - sB), old = { pts: pts.map((p) => ({ ...p })) };
      const yAt = (d) => pathAt(old, r.exit ? pts[n - 1].s - d : d).y; // alte Höhe am Abstand d vom Fuß
      for (const p of pts) { const d = sOf(p); if (d < sTop) p.y = d <= sB ? GROUND : yAt(sG + (d - sB) * k); }
    }
    this.deckPaths = [{ path: hw, half: 9, id: 1, hw: true }, ...ramps.map((r, i) => ({ path: r, half: r.half || 4, id: i + 2 }))];
    for (const D of this.deckPaths) {
      const { path, half, id } = D;
      for (const p of path.pts) {
        for (let off = -(half + 1); off <= half + 1; off += 0.5) {
          const cx = Math.floor(p.x + p.nx * off), cz = Math.floor(p.z + p.nz * off);
          if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
          const c = cx + N * cz;
          const ex = cx + 0.5 - p.x, ez = cz + 0.5 - p.z;
          const al = Math.abs(ex * p.tx + ez * p.tz);
          if (Math.abs(off) <= half) {
            deckDrive[c] = 1;
            if (deckF[c] < 0 || (deckPid[c] === id ? al < deckAl[c] : p.y > deckF[c])) { deckF[c] = p.y; deckAl[c] = al; deckPid[c] = id; deckLat[c] = ex * p.nx + ez * p.nz; }
          } else {
            if (!deckDrive[c]) { deckRailC[c] = 1; deckAng[c] = Math.atan2(-Math.sign(off) * p.nx, -Math.sign(off) * p.nz); }
            if (deckF[c] < 0 || (deckPid[c] === id && al < deckAl[c])) { deckF[c] = p.y; deckAl[c] = al; deckPid[c] = id; }
          }
        }
      }
    }
    const deckRail = new Uint8Array(NN);
    for (let c = 0; c < NN; c++) {
      if (deckF[c] < 0) continue;
      const x = c % N, z = (c / N) | 0;
      if (edgeDist(x, z) < 4) { deckF[c] = -1; continue; } // Tunnelende in der Felswand
      if (deckRailC[c] && !deckDrive[c]) deckRail[c] = 1;
      // Rampe ist unten angekommen: ab hier übernimmt die Straße am Boden
      if (deckF[c] < GROUND + 0.35 && kind[c] === 1) deckF[c] = -1;
      // am Rampenfuß keine Leitwand mehr (sonst stünde sie auf dem Zubringer)
      else if (deckRail[c] && deckF[c] < GROUND + 0.9) { deckF[c] = -1; deckRail[c] = 0; }
    }
    // Gerader Rand für Highway und Rampen: Jede Deck-Zelle merkt sich die Fahrbahnkante ihres Pfads
    // (Punkt + Richtung nach außen). Fahrbahn bis zur Kante, dahinter 0,75 m Betonwand, danach Schluss.
    // Zellen, die zu zwei Pfaden gehören (Auf-/Abfahrten), bleiben wie bisher (Raster).
    const EW = 0.75;
    const dEdge = new Float32Array(NN * 4), dEdgeOn = new Uint8Array(NN), dBestAl = new Float32Array(NN).fill(99), dBestId = new Uint8Array(NN), dMulti = new Uint8Array(NN), dBestY = new Float32Array(NN);
    for (const D of this.deckPaths) {
      const { path, half, id } = D, R = half + EW + 0.75;
      for (let s = 0; s <= path.len; s += 0.25) {
        const p = pathAt(path, s);
        for (let off = -R; off <= R; off += 0.25) {
          const cx = Math.floor(p.x + p.nx * off), cz = Math.floor(p.z + p.nz * off);
          if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
          const c = cx + N * cz;
          if (dBestId[c] && dBestId[c] !== id) { dMulti[c] = 1; continue; }
          const ex = cx + 0.5 - p.x, ez = cz + 0.5 - p.z, al = Math.abs(ex * p.tx + ez * p.tz);
          if (al >= dBestAl[c]) continue;
          dBestAl[c] = al; dBestId[c] = id; dBestY[c] = p.y;
          const sd = ex * p.nx + ez * p.nz >= 0 ? 1 : -1;
          dEdge[c * 4] = p.x + p.nx * sd * half; dEdge[c * 4 + 1] = p.z + p.nz * sd * half; dEdge[c * 4 + 2] = p.nx * sd; dEdge[c * 4 + 3] = p.nz * sd;
        }
      }
    }
    for (let c = 0; c < NN; c++) {
      if (!dBestId[c] || dMulti[c]) continue;
      const x = c % N, z = (c / N) | 0, o = c * 4;
      const ds = [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]].map(([a, b]) => (a - dEdge[o]) * dEdge[o + 2] + (b - dEdge[o + 1]) * dEdge[o + 3]);
      const dMin = Math.min(...ds);
      if (deckF[c] >= 0) { if (deckPid[c] === dBestId[c]) dEdgeOn[c] = 1; continue; }
      // Randzelle, die das Raster bisher verpasst hat (nur ein Eckchen innerhalb der Wand): ergänzen
      if (dMin >= EW - 0.02 || dBestY[c] < GROUND + 0.9 || edgeDist(x, z) < 4 || kind[c] === 1 && dBestY[c] < GROUND + 0.35) continue;
      deckF[c] = dBestY[c]; deckPid[c] = dBestId[c]; deckRail[c] = 1; dEdgeOn[c] = 1;
    }
    this.deckF = deckF; this.deckRail = deckRail; this.deckEdge = dEdge; this.deckEdgeOn = dEdgeOn; this.deckEW = EW;
    // Gelände unter und neben Highway/Rampen absenken (Dünen dürfen nicht durch die Fahrbahn ragen)
    const deckLim = new Float32Array(NN).fill(999);
    for (let c = 0; c < NN; c++) if (deckF[c] >= 0) deckLim[c] = deckF[c] - 2.2;
    relaxMin(deckLim, 0.3);
    // Zwickel zwischen zwei Rampenfüßen asphaltieren statt Sand
    const gore = new Uint8Array(NN);
    const lowSrc = (c) => (deckF[c] >= 0 && deckF[c] < GROUND + 1.6 ? deckPid[c] : 0);
    for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) {
      const c = x + N * z;
      if (deckF[c] >= 0 || kind[c]) continue;
      let a = 0, b = 0;
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dz * dz > 9) continue;
        const v = lowSrc(c + dx + N * dz);
        if (!v) continue;
        if (!a) a = v; else if (v !== a) b = v;
      }
      if (a && b && !inFlat(x, z)) gore[c] = 1;
    }

    // Abstand zu Straßen/Highway (keine Tafelberge auf der Fahrbahn)
    const keep = new Float32Array(NN).fill(60);
    for (let c = 0; c < NN; c++) if (kind[c] || deckF[c] >= 0) keep[c] = 0;
    chamfer(keep, 60);
    // Abstand zum Wasser (Kaimauer, Promenade)
    const isRiver = new Uint8Array(NN);
    for (let z = 0; z < N; z++) { const rx = riverX(z + 0.5), rh = riverHalf(z + 0.5); for (let x = 0; x < N; x++) if (Math.abs(x + 0.5 - rx) < rh) isRiver[x + N * z] = 1; }
    const wDist = new Float32Array(NN).fill(20);
    for (let c = 0; c < NN; c++) if (isRiver[c]) wDist[c] = 0;
    chamfer(wDist, 20);

    // ---------- Säulen schreiben ----------
    this.bridgeCells = new Uint8Array(NN);
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const c = x + N * z;
        let h = this.baseHeight(x, z, keep[c]);
        const rx = riverX(z + 0.5), rh = riverHalf(z + 0.5);
        const rdx = Math.abs(x + 0.5 - rx);
        const flat = inFlat(x, z);
        if (flat) h = GROUND;
        else h = lerp(WATER_Y - 1, h, smooth(rh, rh + 18, rdx)); // Canyon in der Wüste
        if (blendT[c] < 1) h = lerp(blendY[c], h, smooth(0, 1, blendT[c]));
        h = Math.min(h, Math.max(GROUND, deckLim[c]));
        const e = edgeDist(x, z);
        const cliffTop = GROUND + 30 + Math.floor(vnoise(x / 9, z / 9, 15) * 5);
        if (e < EDGE) h = Math.max(h, cliffTop);
        else if (e < EDGE + 10) h = Math.max(h, lerp(cliffTop, h, smooth(0, 1, (e - EDGE) / 10)) - (hash3(x, 3, z) < 0.3 ? 1 : 0));
        h = Math.max(1, Math.min(H - 6, Math.round(h)));
        const riverCell = isRiver[c] === 1;
        let k = kind[c];
        const riverBed = () => {
          const bed = flat ? BED_Y : BED_Y + 2;
          this.column(x, z, bed, B.SAND, B.SAND);
          for (let y = bed; y < WATER_Y; y++) this.set(x, y, z, B.WATER);
        };
        if (k && k !== 5) {
          const ry = roadY[c];
          this.road[c] = 1;
          if (riverCell || h < ry - 3) {
            // Brücke: Fahrbahnplatte über Wasser oder Schlucht, Pfeiler alle 12 m
            if (riverCell) riverBed(); else this.column(x, z, h, B.SAND, B.SAND);
            this.set(x, ry - 1, z, B.ASPHALT); this.set(x, ry - 2, z, B.BRIDGE); this.set(x, ry - 3, z, B.BRIDGE);
            this.bridgeCells[c] = 1;
            const Pp = pid[c] && pid[c] !== 65535 ? paths[pid[c] - 1] : null;
            const big = Pp && Pp.road && Pp.road.bigBridge;
            if (!big && ((x % 12 < 2 && z % 12 < 2) || (Math.abs(lat[c]) < 1.2 && (x + z) % 12 < 2))) {
              for (let y = riverCell ? BED_Y : h; y < ry - 3; y++) this.set(x, y, z, B.QUAY);
            }
            this.top[c] = ry;
            continue;
          }
          const topId = k === 4 ? B.ASPHALT : B.ASPHALT;
          this.column(x, z, ry, topId, ry > GROUND + 1 ? B.CONCRETE : B.DIRT);
          this.top[c] = ry;
          continue;
        }
        if (k === 5) {
          if (riverCell || h < roadY[c] - 3) { if (riverCell) riverBed(); else this.column(x, z, h, B.SAND, B.SAND); this.set(x, roadY[c] - 1, z, B.BRIDGE); this.set(x, roadY[c] - 2, z, B.STEEL); }
          else this.column(x, z, roadY[c], B.GRAVEL, B.GRAVEL);
          this.top[c] = roadY[c];
          continue;
        }
        if (riverCell) {
          riverBed(); this.water[c] = 1; this.top[c] = WATER_Y;
          // Fels-Bogen, wo der Fluss durch die Wand am Weltrand fließt
          if (e < EDGE + 2) for (let y = WATER_Y + 5; y < cliffTop; y++) this.set(x, y, z, B.REDROCK);
          continue;
        }
        if (island[c]) { this.column(x, z, GROUND, B.MEDIAN, B.DIRT); this.top[c] = GROUND; continue; }
        let top;
        if (flat) {
          top = B.GRASS;
          if (wDist[c] <= 1.5) { // Kaimauer
            this.column(x, z, h, B.QUAY, B.QUAY);
            for (let y = WATER_Y - 3; y < h - 1; y++) this.set(x, y, z, B.QUAY);
            this.set(x, h - 1, z, B.QUAY); this.top[c] = h; continue;
          }
        } else {
          const slope = Math.abs(this.baseHeight(x + 1, z, keep[c]) - this.baseHeight(x - 1, z, keep[c])) + Math.abs(this.baseHeight(x, z + 1, keep[c]) - this.baseHeight(x, z - 1, keep[c]));
          if (e < EDGE + 3) top = B.REDROCK;
          else if (rdx < rh + 3 && h <= WATER_Y + 1) top = B.SAND;
          else if (slope > 3.2 || h > GROUND + 12) top = (h + Math.floor(x / 7)) % 5 === 0 ? B.DARKROCK : B.REDROCK;
          else if (vnoise(x / 9, z / 9, 4) > 0.86 && hash3(x, 7, z) < 0.6) top = B.DRYGRASS;
          else top = B.SAND;
          if (gore[c] && h <= GROUND + 2) { h = GROUND; top = B.ASPHALT; }
          if (railSide[c] && e >= EDGE + 3 && blendY[c] > GROUND + 2.5 && h > GROUND + 1.5) top = hash3(x, 19, z) < 0.35 ? B.DRYGRASS : B.DIRT; // Dammböschung: Erde statt Fels
        }
        const sub = top === B.SAND ? B.SAND : top === B.REDROCK || top === B.DARKROCK ? B.REDROCK : B.DIRT;
        this.column(x, z, h, top, sub);
        // Tafelberge mit Schichtung
        if (top === B.REDROCK && h > GROUND + 6) for (let y = GROUND + 2; y < h - 1; y++) if (y % 4 === 0) this.set(x, y, z, B.DARKROCK);
        this.top[c] = h;
      }
    }
    this.kind = kind; this.island = island; this.median = median; this.junction = junction; this.pid = pid; this.paths = paths;
    // Rang der Straße je Zelle (für Läden an Hauptstraßen)
    const rank = new Uint8Array(NN);
    for (let c = 0; c < NN; c++) if (kind[c] === 1 && pid[c] && pid[c] !== 65535) { const Pp = paths[pid[c] - 1]; rank[c] = Pp && CLS[Pp.cls] ? CLS[Pp.cls].rank : 2; } else if (kind[c] === 1) rank[c] = 3;

    // Mittelstreifen: Bordstein + Rasen (gleiche Höhe, Bäume darauf)
    for (let c = 0; c < NN; c++) if (median[c] && !this.bridgeCells[c]) { const x = c % N, z = (c / N) | 0; this.set(x, GROUND - 1, z, B.MEDIAN); }

    // ---------- Gehwege, Promenade ----------
    const rd = new Float32Array(NN).fill(9);
    for (let c = 0; c < NN; c++) if (this.road[c] && kind[c] === 1) rd[c] = 0;
    chamfer(rd, 9);
    this.sidewalk = new Uint8Array(NN);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      if (!inFlat(x, z) || this.road[c] || this.water[c] || island[c] || kind[c] === 5) continue;
      if (this.get(x, GROUND - 1, z) === B.QUAY) { this.sidewalk[c] = 2; continue; }
      if (rd[c] <= 3.2 || wDist[c] <= 6) { this.set(x, GROUND - 1, z, wDist[c] <= 6 && rd[c] > 2.2 ? B.PLAZA : B.SIDEWALK); this.sidewalk[c] = 1; }
    }
    // Bahnsteig am Bahnhof
    for (let x = 182; x < 232; x++) {
      const rz = railZ(x + 0.5);
      for (let z = Math.floor(rz - 9); z < rz - 3.4; z++) { const c = x + N * z; if (this.road[c] && kind[c] === 1) continue; for (let y = GROUND - 1; y < GROUND + 1; y++) this.set(x, y, z, y === GROUND ? B.PLAZA : B.CONCRETE); this.sidewalk[c] = 3; }
    }

    // ---------- Leitplanken / Brückengeländer / Kaigeländer ----------
    const isRoadAt = (x, z) => x >= 0 && z >= 0 && x < N && z < N && this.road[x + N * z];
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const c = x + N * z;
      if (this.road[c] || kind[c] === 5) continue;
      let gy = -1, type = null;
      if (edgeY[c] >= 0 && (this.top[c] < edgeY[c] - 1.5)) { gy = edgeY[c]; type = 'beam'; }
      if (this.water[c] && gy < 0) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n2 = c + dx + N * dz; if (this.road[n2] && !this.water[n2]) { gy = Math.max(gy, this.top[n2]); type = 'bridge'; } }
      }
      // Kaigeländer auf der Promenade am Wasser
      if (gy < 0 && inFlat(x, z) && this.sidewalk[c] === 2) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.water[c + dx + N * dz]) { gy = GROUND; type = 'quay'; }
      }
      if (gy < 0) continue;
      if ((isRoadAt(x + 1, z) && isRoadAt(x - 1, z)) || (isRoadAt(x, z + 1) && isRoadAt(x, z - 1))) continue;
      const wasWater = this.water[c];
      if (wasWater) { this.water[c] = 0; this.set(x, gy - 1, z, B.BRIDGE); this.set(x, gy - 2, z, B.BRIDGE); this.bridgeCells[c] = 1; }
      else for (let y = this.top[c]; y < gy; y++) this.set(x, y, z, B.CONCRETE);
      this.set(x, gy, z, B.INVIS);
      this.set(x, gy + 1, z, B.INVIS);
      let ang = edgeA[c];
      if (type !== 'beam') {
        let rx = 0, rz = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!(dx || dz)) continue;
          const n2 = c + dx + N * dz;
          if (type === 'quay' ? !this.water[n2] && !isRiver[n2] : isRoadAt(x + dx, z + dz)) { rx += dx; rz += dz; }
        }
        ang = Math.atan2(rx, rz);
      }
      this.barriers.push({ x: x + 0.5, y: gy, z: z + 0.5, ang, type });
      this.top[c] = gy + 2;
    }
    // Deck-Geländer (Betonschutzwand) – nur Modell, Kollision über deckRail in topAt
    for (let c = 0; c < NN; c++) {
      if (!deckRail[c] || deckF[c] < 0 || this.deckEdgeOn[c]) continue;
      const x = c % N, z = (c / N) | 0;
      this.barriers.push({ x: x + 0.5, y: deckF[c], z: z + 0.5, ang: deckAng[c], type: 'wall', deck: true });
    }
    // Wandglieder Stück an Stück entlang der Kante: jedes Glied reicht genau bis zum nächsten
    for (const D of this.deckPaths) {
      const w = D.half + this.deckEW / 2;
      for (const sd of [1, -1]) {
        for (let s = 0; s + 0.5 < D.path.len; s += 1) {
          const a = pathAt(D.path, s), b = pathAt(D.path, Math.min(D.path.len, s + 1));
          const ax = a.x + a.nx * sd * w, az = a.z + a.nz * sd * w, bx = b.x + b.nx * sd * w, bz = b.z + b.nz * sd * w;
          const mx = (ax + bx) / 2, mz = (az + bz) / 2, cx = Math.floor(mx), cz = Math.floor(mz);
          if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
          const c = cx + N * cz;
          if (deckF[c] < 0 || !this.deckEdgeOn[c] || deckPid[c] !== D.id) continue;
          const len = Math.hypot(bx - ax, bz - az);
          // Modell: Länge entlang x, Straßenseite +z → um y drehen, bis +z nach innen zeigt
          const ix = -(a.nx + b.nx) * sd, iz = -(a.nz + b.nz) * sd;
          this.barriers.push({ x: mx, y: (a.y + b.y) / 2, z: mz, ang: Math.atan2(ix, iz), type: 'wall', deck: true, len, surf: true });
        }
      }
    }

    // ---------- Pfeiler unter Highway und Rampen ----------
    this.piers = [];
    this.deckFill = new Uint8Array(NN);
    const pierOk = (x, z) => { const c = x + N * z; return x > 0 && z > 0 && x < N && z < N && !this.road[c] && kind[c] !== 5 && !isRoadAt(x, z) && this.top[c] < GROUND + 3; };
    for (const D of this.deckPaths) {
      const every = D.hw ? 26 : 18;
      for (let s = 8; s < D.path.len - 4; s += every) {
        let placed = false;
        for (const ds of [0, 4, -4, 8, -8, 12, -12]) {
          const p = pathAt(D.path, s + ds);
          if (p.y - GROUND < 3.6) break;
          const cx = Math.floor(p.x), cz = Math.floor(p.z);
          if (edgeDist(cx, cz) < EDGE + 4) break;
          if (!(pierOk(cx, cz) && pierOk(cx - 1, cz) && pierOk(cx, cz - 1) && pierOk(cx - 1, cz - 1))) continue;
          const yTop = Math.floor(p.y - 2.2);
          for (const [qx, qz] of [[cx, cz], [cx - 1, cz], [cx, cz - 1], [cx - 1, cz - 1]]) {
            const q = qx + N * qz;
            const y0 = this.water[q] ? BED_Y : Math.min(this.top[q], GROUND);
            for (let y = y0; y < yTop; y++) this.set(qx, y, qz, B.CONCRETE);
            this.water[q] = 0; this.top[q] = yTop;
          }
          this.piers.push({ x: cx, z: cz, y: yTop, top: p.y - 1, ang: Math.atan2(p.tx, p.tz), w: D.half * 2 + 1, hw: D.hw });
          placed = true; break;
        }
        if (!placed) continue;
      }
    }
    // Niedrige Rampenteile: Damm mit Stützmauer statt Hohlraum
    for (let c = 0; c < NN; c++) {
      if (deckF[c] < 0 || this.road[c]) continue;
      const x = c % N, z = (c / N) | 0;
      if (deckF[c] - GROUND < 3.4) {
        const yt = Math.max(GROUND, Math.floor(deckF[c] - 0.6));
        for (let y = this.top[c]; y < yt; y++) this.set(x, y, z, B.CONCRETE);
        if (yt > this.top[c]) this.top[c] = yt;
        this.deckFill[c] = 1;
      }
    }
    // Tunnel in der Felswand ausschneiden (Highway und Bahn)
    for (let c = 0; c < NN; c++) {
      const x = c % N, z = (c / N) | 0, e = edgeDist(x, z);
      if (e >= EDGE + 10) continue;
      if (deckF[c] >= 0) { for (let y = Math.floor(deckF[c] - 1); y < deckF[c] + 7.5; y++) this.set(x, y, z, 0); }
      else if (kind[c] === 5) { for (let y = roadY[c]; y < roadY[c] + 6; y++) this.set(x, y, z, 0); }
    }

    // ---------- Bahn-Viadukt: auf Stelzen durch die Stadt, über den Highway, in die Felswand ----------
    // Platte 6 m breit (Beton, Schotterbett, 1 m Brüstung), Pfeiler 2 × 2 m nur neben Straßen.
    // Darunter bleibt ein 9 m breiter Streifen frei (Pflaster), der die Häuserblocks teilt.
    this.viaduct = new Uint8Array(NN); // 1 = Platte darüber, 2 = Pfeiler
    const ry = Math.round(RAIL_EL), VH = 3;
    const latOf = (p, x, z) => (x + 0.5 - p.x) * p.nx + (z + 0.5 - p.z) * p.nz;
    for (const p of rail.pts) {
      if (p.s < rail.sV0 - 0.6) continue;
      for (let off = -5; off <= 5; off += 0.5) {
        const x = Math.floor(p.x + p.nx * off), z = Math.floor(p.z + p.nz * off);
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z, d = Math.abs(latOf(p, x, z));
        if (d <= 4.5 && inFlat(x, z) && !this.road[c] && !this.water[c] && kind[c] !== 5 && !island[c]) {
          if (!this.get(x, GROUND, z)) this.set(x, GROUND - 1, z, B.PLAZA);
          this.sidewalk[c] = 4;
        }
        if (d > VH) continue;
        const edge = d > VH - 0.8;
        this.viaduct[c] = 1;
        this.set(x, ry - 3, z, B.CONCRETE); this.set(x, ry - 2, z, B.CONCRETE); this.set(x, ry - 1, z, edge ? B.CONCRETE : B.GRAVEL);
        if (edge) this.set(x, ry, z, B.CONCRETE);
        if (edgeDist(x, z) < EDGE + 10) for (let y = ry + (edge ? 1 : 0); y < ry + 7; y++) this.set(x, y, z, 0); // Tunnel
      }
    }
    const pierFree = (x, z) => { const c = x + N * z; return !this.road[c] && !this.water[c] && kind[c] !== 5 && kind[c] !== 4 && deckF[c] < 0 && !this.deckFill[c] && !isRoadAt(x, z) && !this.get(x, GROUND, z); };
    for (let s = rail.sV0 + 6; s < rail.len; s += 15) {
      for (const ds of [0, 3, -3, 6, -6, 9, -9]) {
        const p = pathAt(rail, s + ds), cx = Math.floor(p.x), cz = Math.floor(p.z);
        if (edgeDist(cx, cz) < EDGE + 2) break;
        const cells = [[cx - 1, cz - 1], [cx, cz - 1], [cx - 1, cz], [cx, cz]];
        let ok = true;
        for (const [qx, qz] of cells) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!pierFree(qx + dx, qz + dz)) ok = false;
        if (!ok) continue;
        for (const [qx, qz] of cells) {
          const q = qx + N * qz;
          for (let y = Math.min(this.top[q], GROUND) - 1; y < ry - 3; y++) this.set(qx, y, qz, B.CONCRETE);
          this.top[q] = ry - 3; this.viaduct[q] = 2;
        }
        break;
      }
    }

    // ---------- Drag-Strecke (Tribünen, Eingangshalle, Startampel) und Baumarkt ----------
    buildDragStrip(this);
    buildBaumarkt(this);

    // ---------- Häuser, Parks, Läden ----------
    const res = placeCity(this, { kind, junction, median, island, deckF, wDist, rd, isRiver, rank });
    this.places = res.places;

    // ---------- Laternen ----------
    for (const e of graph.edges) {
      const P = e.path, half = e.half, every = e.cls === 'boulevard' ? 26 : 24;
      const clearA = e.a.clear + 4, clearB = e.b.clear + 4;
      for (let s = clearA; s < P.len - clearB; s += every) {
        const p = pathAt(P, s);
        const k2 = Math.floor(s / every) % 2;
        for (const side of e.cls === 'boulevard' || e.cls === 'avenue' ? [1, -1] : [k2 ? 1 : -1]) {
          const off = half + 1.2;
          const x = Math.floor(p.x + p.nx * off * side), z = Math.floor(p.z + p.nz * off * side);
          this.lamp(x, z, Math.atan2(-p.nx * side, -p.nz * side), true);
        }
      }
    }
    // Landstraßen
    for (const r of roads) {
      if (r.path.pts.every((p) => inFlat(p.x, p.z))) continue;
      let next = 12;
      for (const p of r.path.pts) {
        if (p.s < next || inFlat(p.x, p.z)) continue;
        next += 34;
        const side = Math.floor(p.s / 34) % 2 ? 1 : -1, off = r.half + 2.2;
        this.lamp(Math.floor(p.x + p.nx * off * side), Math.floor(p.z + p.nz * off * side), Math.atan2(-p.nx * side, -p.nz * side), false);
      }
    }
    // Highway: Laternen auf beiden Schutzwänden (ohne Blöcke, nur Modell)
    for (let s = 20; s < hw.len; s += 34) {
      const p = pathAt(hw, s);
      if (edgeDist(p.x, p.z) < EDGE + 4) continue;
      for (const side of [1, -1]) {
        const x = p.x + p.nx * 9.6 * side, z = p.z + p.nz * 9.6 * side;
        const rot = Math.atan2(-p.nx * side, -p.nz * side);
        this.lamps.push({ x, y: p.y + 5, by: p.y, z, rot, city: false, deck: true, hx: x + Math.sin(rot) * 1.3, hz: z + Math.cos(rot) * 1.3 });
      }
    }

    // ---------- Bäume: Alleen, Mittelstreifen, Wüste ----------
    for (const e of graph.edges) {
      const P = e.path;
      if (e.cls === 'boulevard') {
        for (let s = e.a.clear + 6; s < P.len - e.b.clear - 6; s += 9) { const p = pathAt(P, s); const x = Math.floor(p.x), z = Math.floor(p.z); if (median[x + N * z] && !this.bridgeCells[x + N * z]) this.tree(x, z, x * 7 + z, 'street'); }
      }
      if (e.cls === 'avenue' || e.cls === 'boulevard') {
        for (let s = e.a.clear + 10; s < P.len - e.b.clear - 8; s += 12) {
          const p = pathAt(P, s);
          for (const side of [1, -1]) {
            const off = e.half + 2.3;
            const x = Math.floor(p.x + p.nx * off * side), z = Math.floor(p.z + p.nz * off * side);
            const c = x + N * z;
            if (this.sidewalk[c] !== 1 || this.get(x, GROUND, z) || this.get(x + 1, GROUND, z) || this.get(x - 1, GROUND, z) || this.get(x, GROUND, z + 1) || this.get(x, GROUND, z - 1)) continue;
            this.tree(x, z, x * 13 + z, 'street');
          }
        }
      }
    }
    for (let i = 0; i < 7000; i++) {
      const x = 6 + Math.floor(rng(i, 5, 9) * (N - 12)), z = 6 + Math.floor(rng(i, 6, 3) * (N - 12));
      const c = x + N * z;
      if (inFlat(x, z) || this.road[c] || this.water[c] || kind[c] === 5 || deckF[c] >= 0 || keep[c] < 5 || edgeDist(x, z) < EDGE + 2) continue;
      const blk = this.get(x, this.top[c] - 1, z);
      if (blk === B.SAND || blk === B.DRYGRASS) { if (rng(i, 8, 8) < 0.1) this.cactus(x, z, i); }
      else if ((blk === B.REDROCK || blk === B.DARKROCK) && x > 540 && rng(i, 9, 9) < 0.05) this.tree(x, z, i, 'pine');
    }

    // Oberkanten neu berechnen (Boden-Ebene; Deck ist kein Voxel).
    // Auf Straßen zählt nur, was direkt auf der Fahrbahn steht: Bauteile mit mindestens 3 m
    // Durchfahrtshöhe (Querriegel der Hängebrücke, Portale) sind Dach, kein Boden.
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      if (this.water[c]) continue;
      // unter dem Bahn-Viadukt zählt die Platte nicht als Boden
      const yStart = this.road[c] ? Math.min(H - 1, this.top[c] + 2) : this.viaduct[c] === 1 ? Math.round(RAIL_EL) - 5 : H - 1;
      for (let y = yStart; y >= 0; y--) {
        const b = this.get(x, y, z);
        if (b && b !== B.WATER) { this.top[x + N * z] = y + 1; break; }
      }
    }
    // im Tunnel ist das Dach Fels – für die Boden-Ebene zählt der Fels, für Autos das Deck

    // ---------- Wegpunkte für Aufträge, Polizei, Zurücksetzen ----------
    this.roadPoints = [];
    for (const e of graph.edges) {
      const L = e.path.len;
      for (let s = e.a.clear + 6; s < L - e.b.clear - 6; s += 28) {
        const p = pathAt(e.path, s), o = CLS[e.cls].lanes[0];
        const q = { x: p.x + p.nx * o, z: p.z + p.nz * o, y: GROUND, h: Math.atan2(p.tx, p.tz) };
        if (inFlat(q.x, q.z) && this.isRoad(q.x, q.z) && !this.isWater(q.x, q.z) && !this.deckAt(q.x, q.z)) this.roadPoints.push(q);
      }
    }
    this.farPoints = [];
    for (let s = 60; s < hw.len - 60; s += 90) { const p = pathAt(hw, s); if (edgeDist(p.x, p.z) > EDGE + 10) this.farPoints.push({ x: p.x + p.nx * 3.5, z: p.z + p.nz * 3.5, y: p.y }); }
    this.farPoints.push({ x: 71, z: 300, y: GROUND }, { x: 555, z: 320, y: GROUND }, { x: 205, z: 76, y: GROUND });
    this.railCrossing = { x: 205, z: railZ(205.5) };
    this.buildRoadSlopes();
    this.buildDeckCorners();
  }

  // Schräge Fahrbahn statt 1-m-Stufen (Bergstraßen): Gitterecken = Mittel der angrenzenden
  // Straßenzellen, schräge Zellen werden als glatte Vierecke gezeichnet.
  buildRoadSlopes() {
    const N1 = N + 1;
    const cH = new Float32Array(N1 * N1);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      let sum = 0, n = 0;
      for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) {
        const x = i + dx, z = j + dz;
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z;
        if (this.road[c] || this.kind[c] === 5) { sum += this.roadF[c]; n++; }
      }
      cH[i + N1 * j] = n ? sum / n : -1;
    }
    this.cornerH = cH;
    this.slopeCell = new Uint8Array(N * N);
    this.slopeTop = new Uint8Array(N * N);
    this.slopeInfo = [];
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      const railC = this.kind[c] === 5 && !this.road[c];
      if (!this.road[c] && !railC) continue;
      const t = this.top[c];
      const h = [cH[x + N1 * z], cH[x + 1 + N1 * z], cH[x + N1 * (z + 1)], cH[x + 1 + N1 * (z + 1)]];
      if (h.every((v) => Math.abs(v - t) < 0.02)) continue;
      const topId = this.get(x, t - 1, z);
      if (railC ? topId !== B.GRAVEL && topId !== B.BRIDGE : topId !== B.ASPHALT && topId !== B.LINE && topId !== B.LINE_W) continue;
      const fl = Math.floor(Math.min(...h) - 0.001);
      for (let y = fl; y < t; y++) this.set(x, y, z, 0);
      const subId = this.get(x, fl - 1, z) || B.CONCRETE;
      this.slopeCell[c] = 1;
      this.slopeTop[c] = topId;
      this.slopeInfo.push({ x, z, h, fl, topId, subId });
    }
  }

  // Eckhöhen der Deck-Ebene (glatte Fahrbahn auf Highway und Rampen)
  buildDeckCorners() {
    const N1 = N + 1, dF = this.deckF;
    const cH = new Float32Array(N1 * N1);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      let sum = 0, n = 0;
      for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) {
        const x = i + dx, z = j + dz;
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const v = dF[x + N * z];
        if (v >= 0) { sum += v; n++; }
      }
      cH[i + N1 * j] = n ? sum / n : -1;
    }
    this.deckCorner = cH;
    this.deckBot = new Float32Array(N * N).fill(-1);
    for (let c = 0; c < N * N; c++) if (dF[c] >= 0) this.deckBot[c] = this.deckFill[c] ? Math.min(this.top[c], dF[c] - 0.4) : dF[c] - 1.0;
  }
  // Abstand hinter der Highway-Fahrbahnkante (≤ 0 = Fahrbahn, 0..EW = Wand); null = Rasterzelle ohne Kante
  deckEdgeDist(c, x, z) {
    if (!this.deckEdgeOn || !this.deckEdgeOn[c]) return null;
    const o = c * 4, e = this.deckEdge;
    return (x - e[o]) * e[o + 2] + (z - e[o + 1]) * e[o + 3];
  }
  deckAt(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    return this.deckF[xi + N * zi] >= 0;
  }
  deckSurface(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), N1 = N + 1, cH = this.deckCorner, u = x - xi, v = z - zi;
    const a = cH[xi + N1 * zi], b = cH[xi + 1 + N1 * zi], d = cH[xi + N1 * (zi + 1)], e = cH[xi + 1 + N1 * (zi + 1)];
    return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
  }

  // Bodenhöhe unter einem Auto. y = aktuelle Höhe des Autos (für Highway oben/Straße unten);
  // ohne y: oberste befahrbare Fläche.
  topAt(x, z, y) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return 999;
    const c = xi + N * zi;
    const dF = this.deckF[c];
    if (dF >= 0 && (y === undefined || y > this.deckBot[c] - 0.7)) {
      const d = this.deckEdgeDist(c, x, z);
      if (d === null) { const s = this.deckSurface(x, z); return this.deckRail[c] ? s + 1.3 : s; }
      if (d <= this.deckEW) { const s = this.deckSurface(x, z); return d > 0 ? s + 1.3 : s; }
      // hinter der Wand: keine Platte mehr, normaler Boden
    }
    if (this.slopeCell && this.slopeCell[c]) {
      const N1 = N + 1, cH = this.cornerH, u = x - xi, v = z - zi;
      const a = cH[xi + N1 * zi], b = cH[xi + 1 + N1 * zi], d = cH[xi + N1 * (zi + 1)], e = cH[xi + 1 + N1 * (zi + 1)];
      return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
    }
    return this.top[c];
  }
  isWater(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    return this.water[xi + N * zi] === 1;
  }
  isRoad(x, z, y) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    const c = xi + N * zi;
    if (this.deckF[c] >= 0 && (y === undefined || y > this.deckBot[c] - 0.7)) {
      const d = this.deckEdgeDist(c, x, z);
      if (d === null ? !this.deckRail[c] : d <= 0) return true;
    }
    return this.road[c] === 1;
  }

  lamp(x, z, rot, cityLamp) {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    const c = x + N * z;
    if (this.road[c] || this.water[c] || this.median[c] || this.deckF[c] >= 0) return;
    const by = this.top[c];
    if (cityLamp && by !== GROUND) return;
    const b = this.get(x, by - 1, z);
    if (b === B.GUARD || b === B.RAIL || b === B.INVIS || b === B.GRAVEL || b === B.QUAY) return;
    if (this.get(x, by, z)) return;
    for (let y = by; y < by + 5; y++) this.set(x, y, z, B.POLE);
    this.set(x, by + 5, z, B.LAMP);
    this.lamps.push({ x: x + 0.5, y: by + 5, by, z: z + 0.5, rot, city: cityLamp, hx: x + 0.5 + Math.sin(rot) * 1.3, hz: z + 0.5 + Math.cos(rot) * 1.3 });
  }
  tree(x, z, seed, kind = 'park') {
    const h0 = this.top[x + N * z];
    const th = 3 + Math.floor(hash3(seed, 1, 1) * 3);
    for (let y = 0; y < th + 2; y++) this.set(x, h0 + y, z, B.WOOD);
    this.trees.push({ x: x + 0.5, y: h0, z: z + 0.5, seed, scale: kind === 'street' ? 0.8 + hash3(seed, 3, 3) * 0.2 : 0.85 + hash3(seed, 3, 3) * 0.4, pine: kind === 'pine' });
  }
  cactus(x, z, seed) {
    const h0 = this.top[x + N * z];
    for (let y = 0; y < 3; y++) this.set(x, h0 + y, z, B.WOOD);
    this.cacti.push({ x: x + 0.5, y: h0, z: z + 0.5, seed });
  }

  // ---------- Meshes ----------
  buildSlopeMesh() {
    const M = new MeshBuf();
    for (const S of this.slopeInfo) {
      const { x, z, h, fl, topId, subId } = S;
      const [h00, h10, h01, h11] = h;
      M.surfaceQuad(x, z, h00, h10, h01, h11, topId, fl);
      const edges = [
        [1, 0, [[x + 1, h11, z + 1], [x + 1, h10, z]], [1, 0, 0]],
        [-1, 0, [[x, h00, z], [x, h01, z + 1]], [-1, 0, 0]],
        [0, 1, [[x, h01, z + 1], [x + 1, h11, z + 1]], [0, 0, 1]],
        [0, -1, [[x + 1, h10, z], [x, h00, z]], [0, 0, -1]],
      ];
      for (const [dx, dz, e, n] of edges) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < N && zz < N && this.slopeCell[xx + N * zz]) continue;
        if (Math.max(e[0][1], e[1][1]) <= fl + 0.01) continue;
        M.quad([[e[0][0], fl, e[0][2]], [e[1][0], fl, e[1][2]], e[1], e[0]], n, subId, x, fl, z);
      }
    }
    return M.geometry();
  }
  // Highway + Rampen: Fahrbahnplatte (oben Asphalt, unten Beton, Seitenkanten)
  buildDeckMesh() {
    const M = new MeshBuf(), dF = this.deckF, cH = this.deckCorner, N1 = N + 1;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      if (dF[c] < 0) continue;
      const h00 = cH[x + N1 * z], h10 = cH[x + 1 + N1 * z], h01 = cH[x + N1 * (z + 1)], h11 = cH[x + 1 + N1 * (z + 1)];
      const rail = this.deckRail[c];
      const bot = this.deckBot[c], th = dF[c] - bot;
      if (this.deckEdgeOn[c]) { this.deckCellClipped(M, c, x, z, h00, h10, h01, h11, bot, th); continue; }
      M.surfaceQuad(x, z, h00, h10, h01, h11, rail ? B.CONCRETE : B.ASPHALT, 0);
      if (!this.deckFill[c]) M.quad([[x, h00 - th, z], [x + 1, h10 - th, z], [x + 1, h11 - th, z + 1], [x, h01 - th, z + 1]], [0, -1, 0], B.CONCRETE, x, 0, z);
      const edges = [
        [1, 0, [[x + 1, h11, z + 1], [x + 1, h10, z]], [1, 0, 0]],
        [-1, 0, [[x, h00, z], [x, h01, z + 1]], [-1, 0, 0]],
        [0, 1, [[x, h01, z + 1], [x + 1, h11, z + 1]], [0, 0, 1]],
        [0, -1, [[x + 1, h10, z], [x, h00, z]], [0, 0, -1]],
      ];
      for (const [dx, dz, e, n] of edges) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < N && zz < N && dF[xx + N * zz] >= 0) continue;
        const b0 = this.deckFill[c] ? bot : e[0][1] - th, b1 = this.deckFill[c] ? bot : e[1][1] - th;
        M.quad([[e[0][0], b0, e[0][2]], [e[1][0], b1, e[1][2]], e[1], e[0]], n, B.CONCRETE, x, 1, z);
      }
    }
    return M.geometry();
  }

  // Deck-Zelle mit gerader Kante: Oberseite (Asphalt bis zur Kante, dahinter Beton unter der Wand),
  // Unterseite und Seitenflächen nur bis zur Außenkante der Wand
  deckCellClipped(M, c, x, z, h00, h10, h01, h11, bot, th) {
    const o = c * 4, e = this.deckEdge, EW = this.deckEW;
    const dist = (p) => (p[0] - e[o]) * e[o + 2] + (p[1] - e[o + 1]) * e[o + 3];
    const hAt = (p) => { const u = p[0] - x, v = p[1] - z; return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v; };
    const clip = (poly, lim, keepBelow) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const da = (dist(a) - lim) * (keepBelow ? 1 : -1), db = (dist(b) - lim) * (keepBelow ? 1 : -1);
        if (da <= 0) out.push(a);
        if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      return out;
    };
    const sq = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]];
    const P = clip(sq, EW, true);
    if (P.length < 3) return;
    // Normale wie surfaceQuad
    const ax = 1, ay = h11 - h00, az = 1, bx = 1, by = h10 - h01, bz = -1;
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1, n = [nx / l, ny / l, nz / l];
    const fan = (poly, y, id, flip, nn) => {
      for (let i = 1; i < poly.length - 1; i++) {
        const v = [poly[0], poly[i], poly[i + 1]].map((p) => [p[0], y(p), p[1]]);
        M.tri(flip ? [v[0], v[2], v[1]] : v, nn, id, x, flip ? 0 : 1, z);
      }
    };
    fan(clip(P, 0, true), hAt, B.ASPHALT, false, n);
    fan(clip(P, 0, false), hAt, B.CONCRETE, false, n);
    if (!this.deckFill[c]) fan(P, (p) => hAt(p) - th, B.CONCRETE, true, [0, -1, 0]);
    // Seiten: an der Außenkante immer, an Zellgrenzen nur zu Zellen ohne Deck
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const onCut = Math.abs(dist(a) - EW) < 1e-3 && Math.abs(dist(b) - EW) < 1e-3;
      let nn;
      if (onCut) nn = [e[o + 2], 0, e[o + 3]];
      else {
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        let dx = 0, dz = 0;
        if (Math.abs(mx - x) < 1e-3) dx = -1; else if (Math.abs(mx - x - 1) < 1e-3) dx = 1; else if (Math.abs(mz - z) < 1e-3) dz = -1; else if (Math.abs(mz - z - 1) < 1e-3) dz = 1; else continue;
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < N && zz < N && this.deckF[xx + N * zz] >= 0) continue;
        nn = [dx, 0, dz];
      }
      const ta = hAt(a), tb = hAt(b);
      const ba = this.deckFill[c] ? bot : ta - th, bb = this.deckFill[c] ? bot : tb - th;
      M.quad([[a[0], ba, a[1]], [b[0], bb, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]]], nn, B.CONCRETE, x, 1, z);
    }
  }

  // Welt-Mesh: feste Teile (Hänge, Fahrbahndecks, Bordsteine, Dächer) gleich, die Voxel-Kacheln
  // (32 × 32 m) per Streaming: nur im Umkreis der Kamera gebaut, weit entfernte wieder freigegeben.
  // So hängen Ladezeit und Grafikspeicher an der Sichtweite statt an der Kartengröße.
  buildMeshes() {
    const group = new THREE.Group();
    this.chunkGroup = new THREE.Group(); group.add(this.chunkGroup);
    this.chunks = new Map();
    const sg = this.buildSlopeMesh();
    if (sg) group.add(geometriesToGroup({ solid: sg }));
    const dg = this.buildDeckMesh();
    if (dg) group.add(geometriesToGroup({ solid: dg }));
    const cg = this.buildCurbMesh();
    if (cg) group.add(geometriesToGroup({ solid: cg }));
    const rg = buildRoofMesh(this.roofs);
    if (rg) group.add(geometriesToGroup({ solid: rg }));
    return group;
  }

  buildChunk(cx, cz) {
    const CH = CHUNK;
    let maxY = 0, minY = H;
    for (let z = Math.max(0, cz - 1); z < Math.min(N, cz + CH + 1); z++) for (let x = Math.max(0, cx - 1); x < Math.min(N, cx + CH + 1); x++) {
      const t = this.top[x + N * z];
      // Höhe nach dem höchsten echten Block: top ist die Boden-Ebene und lässt Bauteile über der
      // Fahrbahn (Start-/Zielbrücke, Portale) weg – die würden sonst abgeschnitten
      if (z >= cz && z < cz + CH && x >= cx && x < cx + CH) maxY = Math.max(maxY, t + 1, this.hi[x + N * z], this.viaduct[x + N * z] ? Math.round(RAIL_EL) + 7 : 0);
      minY = Math.min(minY, t);
    }
    const geos = meshVoxels({ x0: cx, y0: Math.max(0, Math.min(minY, WATER_Y) - 3), z0: cz, x1: cx + CH, y1: Math.min(H, maxY + 1), z1: cz + CH,
      get: (x, y, z) => this.get(x, y, z), palette: PALETTE });
    return geometriesToGroup(geos);
  }

  // Kacheln im Umkreis r um (x, z) bauen (nächste zuerst), Kacheln weiter als r + 48 m freigeben.
  // Nahe Kacheln (< 64 m) sofort, der Rest mit Zeitbudget je Bild, damit es nicht ruckelt.
  updateStreaming(x, z, r, budgetMs = 4) {
    const CH = CHUNK, keep = r + 48, need = [];
    const d = (cx, cz) => Math.hypot(Math.max(cx - x, 0, x - cx - CH), Math.max(cz - z, 0, z - cz - CH));
    for (const [k, c] of this.chunks) if (d(c.cx, c.cz) > keep) {
      this.chunkGroup.remove(c.g);
      c.g.traverse((o) => o.geometry && o.geometry.dispose());
      this.chunks.delete(k);
    }
    const i0 = Math.max(0, Math.floor((x - r) / CH)), i1 = Math.min(N / CH - 1, Math.floor((x + r) / CH));
    const j0 = Math.max(0, Math.floor((z - r) / CH)), j1 = Math.min(N / CH - 1, Math.floor((z + r) / CH));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = i * CH, cz = j * CH, dd = d(cx, cz);
      if (dd <= r && !this.chunks.has(i + ',' + j)) need.push([dd, i, j]);
    }
    if (!need.length) return 0;
    need.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); let n = 0;
    for (const [dd, i, j] of need) {
      if (dd > 64 && n && performance.now() - t0 > budgetMs) break;
      const g = this.buildChunk(i * CH, j * CH);
      this.chunkGroup.add(g); this.chunks.set(i + ',' + j, { cx: i * CH, cz: j * CH, g }); n++;
    }
    return n;
  }

  // Gerade Kante zwischen Fahrbahn und Gehweg (bzw. Mittelstreifen) auch an schrägen und gebogenen
  // Straßen: Die Welt besteht aus 1-m-Blöcken, deshalb wäre die Grenze dort eine Treppe. Jede Randzelle
  // bekommt eine hauchdünne Deckfläche, die genau an der echten Kante geteilt ist: zur Fahrbahn hin
  // Asphalt, nach außen Gehweg. Die Texturen laufen nach Weltposition (16 px/m), also ohne Naht.
  buildCurbMesh() {
    const M = new MeshBuf(), W = this, best = new Map();
    const lines = []; // { ex, ez, ox, oz, own, other: 'side'|'median' } je Abtastpunkt
    for (const e of this.graph.edges) {
      if (e.cls === 'country') continue;
      const P = e.path, L = P.len, h = e.half, own = e.road.stamp ? e.road.stamp.id : 0;
      const s0 = Math.max(0, e.a.clear - 0.5), s1 = Math.min(L, L - e.b.clear + 0.5);
      // Gehwegbreite je Seite an jeder Stelle messen (äußerste Gehwegzelle), dann über ±3 m den Median nehmen:
      // so liegt die äußere Kante genau auf der Mitte der bisherigen Treppe
      const ss = [];
      for (let s = s0; s <= s1; s += 0.25) ss.push(s);
      const wid = { 1: [], '-1': [] };
      for (const s of ss) {
        const p = pathAt(P, s);
        for (const sd of [1, -1]) {
          let last = -1, seen = false;
          for (let l = h - 0.5; l < h + 7; l += 0.25) {
            const xi = Math.floor(p.x + p.nx * sd * l), zi = Math.floor(p.z + p.nz * sd * l), cc = xi + N * zi;
            if (xi < 0 || zi < 0 || xi >= N || zi >= N) break;
            if (this.sidewalk[cc] === 1 && !this.road[cc]) { last = l; seen = true; } else if (seen && !this.road[cc]) break;
          }
          wid[sd].push(last);
        }
      }
      const medW = (sd, i) => { const a = wid[sd].slice(Math.max(0, i - 12), i + 13).filter((v) => v > 0).sort((u, v) => u - v); return a.length > 8 ? a[a.length >> 1] + 0.125 : -1; };
      ss.forEach((s, i) => {
        const p = pathAt(P, s);
        for (const sd of [1, -1]) {
          const ox = p.nx * sd, oz = p.nz * sd;
          lines.push({ ex: p.x + ox * h, ez: p.z + oz * h, ox, oz, own, other: 'side' });
          // äußere Gehwegkante (zu Rasen oder Platz)
          const vw = medW(sd, i);
          if (vw > h + 0.6) lines.push({ ex: p.x + ox * vw, ez: p.z + oz * vw, ox, oz, own, other: 'verge' });
          // Mittelstreifen der Boulevards: Kante bei ±median, „außen“ = zur Mitte hin
          if (e.cls === 'boulevard') { const md = CLS.boulevard.median; lines.push({ ex: p.x + ox * md, ez: p.z + oz * md, ox: -ox, oz: -oz, own, other: 'median' }); }
        }
      });
    }
    for (const ln of lines) {
      const fx = Math.floor(ln.ex), fz = Math.floor(ln.ez);
      for (let zi = fz - 1; zi <= fz + 1; zi++) for (let xi = fx - 1; xi <= fx + 1; xi++) {
        if (xi < 1 || zi < 1 || xi >= N - 1 || zi >= N - 1) continue;
        const d = Math.abs((xi + 0.5 - ln.ex) * ln.ox + (zi + 0.5 - ln.ez) * ln.oz); // Abstand Zellmitte – Kante
        const along = Math.abs((xi + 0.5 - ln.ex) * ln.oz - (zi + 0.5 - ln.ez) * ln.ox);
        if (d > 1.25 || along > 0.75) continue;
        const c = xi + N * zi, k = d + along * 0.01, o = best.get(c);
        if (!o || k < o.k) best.set(c, { k, ln });
      }
    }
    const Y = GROUND + 0.006;
    for (const [c, { ln }] of best) {
      const x = c % N, z = (c / N) | 0;
      if (this.top[c] !== GROUND || this.slopeCell[c] || (this.deckF[c] >= 0 && this.deckF[c] < GROUND + 3) || this.bridgeCells[c] || this.junction[c] || this.water[c]) continue;
      if (this.get(x, GROUND, z)) continue; // etwas steht drauf
      if (this.road[c] && this.pid[c] && this.pid[c] !== ln.own) continue; // fremde Straße
      // innen: Fahrbahn (bzw. Gehweg bei der Rasenkante); außen: Gehweg, Mittelstreifen oder Rasen
      const verge = ln.other === 'verge';
      const isIn = (cc) => verge ? this.sidewalk[cc] === 1 && !this.road[cc] : !!this.road[cc];
      const isOut = (cc) => ln.other === 'median' ? this.median[cc] : verge
        ? (!this.road[cc] || this.kind[cc] === 4) && !this.sidewalk[cc] && !this.median[cc] && !this.water[cc] && this.top[cc] === GROUND && !this.slopeCell[cc] && (this.deckF[cc] < 0 || this.deckF[cc] > GROUND + 3) && !this.get(cc % N, GROUND, (cc / N) | 0) && [B.GRASS, B.ASPHALT, B.PLAZA, B.DIRT, B.PARKING].includes(this.get(cc % N, GROUND - 1, (cc / N) | 0))
        : this.sidewalk[cc] === 1;
      const mx = Math.floor(x + 0.5 - ln.ox), mz = Math.floor(z + 0.5 - ln.oz), mc = mx + N * mz;
      const inC = isIn(c) ? c : isIn(mc) ? mc : -1;
      if (inC < 0) continue;
      const inId = verge ? this.get(inC % N, GROUND - 1, (inC / N) | 0) : B.ASPHALT;

      const nx = Math.floor(x + 0.5 + ln.ox), nz = Math.floor(z + 0.5 + ln.oz), nc = nx + N * nz;
      let outC = isOut(c) ? c : isOut(nc) ? nc : -1;
      if (outC < 0) continue;
      const outId = this.get(outC % N, GROUND - 1, (outC / N) | 0);
      if (!outId) continue;
      // Eckabstände zur Kante (positiv = außen)
      const sq = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]];
      const dist = sq.map(([a, b]) => (a - ln.ex) * ln.ox + (b - ln.ez) * ln.oz);
      const hasIn = dist.some((v) => v < -1e-4), hasOut = dist.some((v) => v > 1e-4);
      const cellOut = isOut(c), cellIn = isIn(c);
      // nur dort zeichnen, wo die Blockgrenze von der echten Kante abweicht
      if (!(cellOut && hasIn) && !(cellIn && hasOut)) continue;
      if (!cellOut && !cellIn) continue;
      if (!inId) continue;
      for (const [sign, id] of [[-1, inId], [1, outId]]) {
        // Viereck an der Kante abschneiden (Sutherland-Hodgman, eine Halbebene)
        const poly = [];
        for (let i = 0; i < 4; i++) {
          const a = sq[i], b = sq[(i + 1) % 4], da = dist[i] * sign, db = dist[(i + 1) % 4] * sign;
          if (da >= 0) poly.push(a);
          if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); poly.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        if (poly.length < 3) continue;
        for (let i = 1; i < poly.length - 1; i++) M.tri([[poly[0][0], Y, poly[0][1]], [poly[i][0], Y, poly[i][1]], [poly[i + 1][0], Y, poly[i + 1][1]]], [0, 1, 0], id, x, GROUND - 1, z);
      }
    }
    return M.geometry();
  }

  minimapCanvas() {
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const col = new THREE.Color();
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const k = x + N * z;
      const t = this.top[k];
      let id = 0;
      if (this.deckF[k] >= 0) id = this.deckRail[k] ? B.CONCRETE : B.ASPHALT;
      else if (this.water[k]) id = B.WATER;
      else if (this.slopeCell[k]) id = this.slopeTop[k];
      else for (let y = Math.min(H - 1, t); y >= 0 && !id; y--) { id = this.get(x, y, z); if (PALETTE[id]?.hidden) id = 0; }
      col.setHex(PALETTE[id]?.color ?? 0);
      let shade = this.water[k] ? 1 : 0.75 + Math.min(0.45, (t - GROUND) * 0.01);
      if (this.deckF[k] >= 0) shade = 1.25;
      const i = k * 4;
      img.data[i] = Math.min(255, col.r * 255 * shade); img.data[i + 1] = Math.min(255, col.g * 255 * shade); img.data[i + 2] = Math.min(255, col.b * 255 * shade); img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
}

// Abstandsfeld (Chamfer 3-4) in Metern, Startwerte 0 an den Quellen
function chamfer(d, max) {
  const a = 1, b = Math.SQRT2;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const c = x + N * z; let v = d[c];
    if (v === 0) continue;
    if (x > 0) v = Math.min(v, d[c - 1] + a);
    if (z > 0) { v = Math.min(v, d[c - N] + a); if (x > 0) v = Math.min(v, d[c - N - 1] + b); if (x < N - 1) v = Math.min(v, d[c - N + 1] + b); }
    d[c] = Math.min(v, max);
  }
  for (let z = N - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--) {
    const c = x + N * z; let v = d[c];
    if (v === 0) continue;
    if (x < N - 1) v = Math.min(v, d[c + 1] + a);
    if (z < N - 1) { v = Math.min(v, d[c + N] + a); if (x < N - 1) v = Math.min(v, d[c + N + 1] + b); if (x > 0) v = Math.min(v, d[c + N - 1] + b); }
    d[c] = v;
  }
}

// Obergrenzen-Feld: f[c] = min(f[c], f[Nachbar] + k·Abstand) (weicher Übergang um Quellen)
function relaxMin(f, k) {
  const a = k, b = k * Math.SQRT2;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const c = x + N * z; let v = f[c];
    if (x > 0) v = Math.min(v, f[c - 1] + a);
    if (z > 0) { v = Math.min(v, f[c - N] + a); if (x > 0) v = Math.min(v, f[c - N - 1] + b); if (x < N - 1) v = Math.min(v, f[c - N + 1] + b); }
    f[c] = v;
  }
  for (let z = N - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--) {
    const c = x + N * z; let v = f[c];
    if (x < N - 1) v = Math.min(v, f[c + 1] + a);
    if (z < N - 1) { v = Math.min(v, f[c + N] + a); if (x < N - 1) v = Math.min(v, f[c + N + 1] + b); if (x > 0) v = Math.min(v, f[c + N - 1] + b); }
    f[c] = v;
  }
}

// Kleiner Geometrie-Puffer mit denselben Attributen wie der Voxel-Mesher
export class MeshBuf {
  constructor() { this.pos = []; this.nor = []; this.colr = []; this.tile = []; this.idx = []; this.col = new THREE.Color(); }
  quad(v, n, id, x, y, z, colorOverride) {
    const p = PALETTE[id] || PALETTE[B.ASPHALT];
    const j = p.jitter ?? 0.07;
    const sh = 1 - j / 2 + hash3(x, y, z) * j;
    this.col.setHex(colorOverride ?? p.color);
    const base = this.pos.length / 3;
    for (const q of v) { this.pos.push(q[0], q[1], q[2]); this.nor.push(n[0], n[1], n[2]); this.colr.push(this.col.r * sh, this.col.g * sh, this.col.b * sh); this.tile.push(p.tile || 0); }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  tri(v, n, id, x, y, z, colorOverride) {
    const p = PALETTE[id] || PALETTE[B.ASPHALT];
    this.col.setHex(colorOverride ?? p.color);
    const sh = 1 - (p.jitter ?? 0.05) / 2 + hash3(x, y, z) * (p.jitter ?? 0.05);
    const base = this.pos.length / 3;
    for (const q of v) { this.pos.push(q[0], q[1], q[2]); this.nor.push(n[0], n[1], n[2]); this.colr.push(this.col.r * sh, this.col.g * sh, this.col.b * sh); this.tile.push(p.tile || 0); }
    this.idx.push(base, base + 1, base + 2);
  }
  // schräges Viereck auf Zelle (x,z) mit Eckhöhen, Normale aus den Diagonalen
  surfaceQuad(x, z, h00, h10, h01, h11, id, seed) {
    const ax = 1, ay = h11 - h00, az = 1, bx = 1, by = h10 - h01, bz = -1;
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1;
    this.quad([[x, h01, z + 1], [x + 1, h11, z + 1], [x + 1, h10, z], [x, h00, z]], [nx / l, ny / l, nz / l], id, x, seed, z);
  }
  geometry() {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colr, 3));
    geo.setAttribute('tile', new THREE.Float32BufferAttribute(this.tile, 1));
    geo.setIndex(new THREE.Uint32BufferAttribute(this.idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    return geo;
  }
}

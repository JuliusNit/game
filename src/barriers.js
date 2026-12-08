// Feine Brückengeländer und Leitplanken (0,125 m Voxel wie die Autos).
// Die Welt legt an diesen Stellen nur unsichtbare Kollisionsblöcke ab (world.barriers);
// hier wird je Meter ein Segment per Instancing gezeichnet, gedreht entlang der Straße.
import * as THREE from 'three';
import { VoxGrid, hash3 } from './voxel.js';
import { Instanced } from './props.js';

const F = 0.125;
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, ...extra });
pal(1, 0xb3b0a8, { jitter: 0.05 });  // Beton
pal(2, 0x8d8a83, { jitter: 0.06 });  // Beton dunkel / Schmutzkante
pal(3, 0x2f5d3a, { jitter: 0.04 });  // Stahl grün lackiert
pal(4, 0xd8c7a0, { jitter: 0.07 });  // Sandstein
pal(5, 0xc2b089, { jitter: 0.07 });  // Sandstein dunkler
pal(6, 0xb83a2e, { jitter: 0.04 });  // Stahl rot lackiert
pal(7, 0xc9cdd2, { jitter: 0.03 });  // verzinkter Stahl hell
pal(8, 0x8e9399, { jitter: 0.04 });  // verzinkter Stahl dunkel (Pfosten)
pal(9, 0xffb300, { group: 'lit', jitter: 0 }); // Rückstrahler
pal(10, 0x1f2326, { jitter: 0.04 }); // Gummi / Kappe

// Alle Modelle: 8 Voxel (1 m) entlang X, Straßenseite = +Z, Tiefe 6 Voxel.
const finish = (g) => g.greedy(PAL, F, [-4 * F, 0, -3 * F]);

// Brücke A: grünes Stahlgeländer mit Stäben auf Betonkante
function bridgeSteel() {
  const g = new VoxGrid(8, 10, 6);
  g.box(0, 0, 0, 7, 0, 5, 1);          // Betonkante
  g.box(0, 1, 2, 0, 8, 3, 3);          // Pfosten
  g.box(0, 8, 1, 7, 8, 4, 3);          // Handlauf
  g.box(0, 2, 2, 7, 2, 3, 3);          // Unterholm
  for (const x of [2, 4, 6]) g.box(x, 3, 2, x, 7, 2, 3); // Stäbe
  return finish(g);
}
// Brücke B: Steinbalustrade mit gebauchten Docken
function bridgeStone() {
  const g = new VoxGrid(8, 9, 6);
  g.box(0, 0, 0, 7, 1, 5, 5);          // Sockel
  g.box(0, 7, 0, 7, 8, 5, 4);          // Abdeckplatte
  g.box(0, 2, 1, 1, 6, 4, 5);          // Pfeilerstück
  for (const x of [3, 5]) {            // Docken: schmal – breit – schmal
    g.box(x, 2, 2, x + 1, 6, 3, 4);
    g.box(x, 3, 1, x + 1, 4, 4, 4);
  }
  return finish(g);
}
// Brücke C: rotes Fachwerk-Geländer (Andreaskreuze)
function bridgeTruss() {
  const g = new VoxGrid(8, 9, 6);
  g.box(0, 0, 0, 7, 0, 5, 1);
  g.box(0, 1, 2, 0, 8, 3, 6);          // Pfosten
  g.box(0, 8, 2, 7, 8, 3, 6);          // Obergurt
  g.box(0, 1, 2, 7, 1, 3, 6);          // Untergurt
  for (let x = 1; x < 8; x++) for (let y = 2; y < 8; y++) {
    if (x - 1 === y - 2 || x - 1 === 7 - y) g.set(x, y, 2, 6); // Diagonalen
  }
  return finish(g);
}
// Highway: Betonschutzwand mit Fußverbreiterung und Rückstrahler
function concreteWall() {
  const g = new VoxGrid(8, 7, 6);
  g.box(0, 0, 0, 7, 1, 5, 1);
  g.box(0, 0, 0, 7, 0, 5, 2);          // Schmutzkante unten
  g.box(0, 2, 1, 7, 2, 4, 1);
  g.box(0, 3, 2, 7, 6, 3, 1);
  g.set(0, 6, 2, 2); g.set(0, 6, 3, 2); // Fuge zwischen den Elementen
  g.set(4, 5, 4, 9);                   // Rückstrahler
  return finish(g);
}
// Bergstraße / Rampen: Stahlschutzplanke (W-Profil) auf Pfosten
function steelBeam() {
  const g = new VoxGrid(8, 7, 6);
  g.box(0, 0, 1, 0, 5, 2, 8);          // Pfosten
  g.set(0, 6, 1, 10); g.set(0, 6, 2, 10); // Kappe
  g.box(0, 3, 3, 0, 4, 3, 8);          // Abstandhalter
  g.box(0, 3, 5, 7, 3, 5, 7);          // W-Profil: Wulst unten
  g.box(0, 4, 4, 7, 4, 4, 7);          //           Mulde
  g.box(0, 5, 5, 7, 5, 5, 7);          //           Wulst oben
  g.set(0, 4, 5, 9);                   // Rückstrahler am Stoß
  return finish(g);
}

// Kaimauer: schlankes Stahlgeländer mit Kugelpfosten und Handlauf (Promenade)
function quayRail() {
  const g = new VoxGrid(8, 9, 6);
  g.box(0, 0, 0, 7, 0, 5, 2);          // Natursteinabdeckung
  g.box(0, 1, 3, 0, 7, 3, 10);         // Pfosten
  g.set(0, 8, 3, 8);                   // Kugelkopf
  g.box(0, 7, 2, 7, 7, 3, 8);          // Handlauf
  g.box(0, 3, 3, 7, 3, 3, 10);         // Knieholm
  for (const x of [2, 4, 6]) g.box(x, 1, 3, x, 2, 3, 10);
  return finish(g);
}

// Matrix mit Längsstreckung (Diagonalen schließen lückenlos an)
const tmpQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function segMatrix(b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  const len = Math.min(1.42, 1 / Math.max(Math.abs(c), Math.abs(s)));
  return new THREE.Matrix4().compose(new THREE.Vector3(b.x, b.y, b.z), tmpQ.setFromAxisAngle(UP, b.ang).clone(), new THREE.Vector3(len, 1, 1));
}

// Brückenzellen zu Brücken bündeln (beide Seiten einer Brücke = eine Bauart)
function clusterBridges(list) {
  const id = list.map((_, i) => i);
  const root = (i) => (id[i] === i ? i : (id[i] = root(id[i])));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    if (Math.abs(list[i].x - list[j].x) < 28 && Math.abs(list[i].z - list[j].z) < 28) id[root(i)] = root(j);
  }
  return list.map((_, i) => root(i));
}

// Laufrichtung aus den benachbarten Geländerzellen (Hauptachse im Umkreis von 2 m),
// dann so drehen, dass die Vorderseite (+Z) zur Straße zeigt.
function alignToRun(list) {
  const key = (x, z) => Math.floor(x) + ',' + Math.floor(z);
  const map = new Map(list.map((b) => [key(b.x, b.z), b]));
  for (const b of list) {
    let n = 0, sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      if (!map.has(key(b.x + dx, b.z + dz))) continue;
      n++; sx += dx; sz += dz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz;
    }
    if (n < 2) continue; // Einzelzelle: Richtung aus der Welt behalten
    const mx = sx / n, mz = sz / n;
    const line = 0.5 * Math.atan2(2 * (sxz / n - mx * mz), (sxx / n - mx * mx) - (szz / n - mz * mz));
    // Zellmitte auf die ausgeglichene Linie schieben (keine Sägezähne an Diagonalen)
    const nx = -Math.sin(line), nz = Math.cos(line), sh = mx * nx + mz * nz;
    b.x += sh * nx; b.z += sh * nz;
    let rot = -line; // lokales +X entlang der Linie
    if (Math.sin(rot) * Math.sin(b.ang) + Math.cos(rot) * Math.cos(b.ang) < 0) rot += Math.PI;
    b.ang = rot;
  }
}

export class Barriers {
  constructor(scene, world) {
    const all = (world.barriers || []).map((b) => ({ ...b }));
    // Fahrbahndeck und Boden getrennt ausrichten (Leitwände liegen über Bodengeländern)
    alignToRun(all.filter((b) => b.deck));
    alignToRun(all.filter((b) => !b.deck));
    const bridges = all.filter((b) => b.type === 'bridge');
    const groups = clusterBridges(bridges);
    const byVariant = [[], [], []];
    bridges.forEach((b, i) => {
      const g = bridges[groups[i]];
      byVariant[Math.floor(hash3(Math.floor(g.x), Math.floor(g.z), 77) * 3)].push(segMatrix(b));
    });
    [bridgeSteel(), bridgeStone(), bridgeTruss()].forEach((geo, v) => new Instanced(scene, geo, byVariant[v].length).set(byVariant[v]));
    const walls = all.filter((b) => b.type === 'wall').map(segMatrix);
    const beams = all.filter((b) => b.type === 'beam').map(segMatrix);
    new Instanced(scene, concreteWall(), walls.length).set(walls);
    new Instanced(scene, steelBeam(), beams.length).set(beams);
    const quays = all.filter((b) => b.type === 'quay').map(segMatrix);
    new Instanced(scene, quayRail(), quays.length).set(quays);
  }
}

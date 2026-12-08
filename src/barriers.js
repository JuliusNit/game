// Feine Brückengeländer und Leitplanken (16 Voxel/m = 0,0625 m wie das Spielerauto).
// Die Welt legt an diesen Stellen nur unsichtbare Kollisionsblöcke ab (world.barriers);
// hier wird je Meter ein Segment per Instancing gezeichnet, gedreht entlang der Straße.
import * as THREE from 'three';
import { VoxGrid, hash3 } from './voxel.js';
import { Instanced } from './props.js';

const F = 1 / 16;
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, ...extra });
pal(1, 0xb3b0a8, { jitter: 0.02 });  // Beton
pal(2, 0x8d8a83, { jitter: 0.06 });  // Beton dunkel / Schmutzkante
pal(3, 0x2f5d3a, { jitter: 0.04 });  // Stahl grün lackiert
pal(4, 0xd8c7a0, { jitter: 0.07 });  // Sandstein
pal(5, 0xc2b089, { jitter: 0.07 });  // Sandstein dunkler
pal(6, 0xb83a2e, { jitter: 0.04 });  // Stahl rot lackiert
pal(7, 0xc9cdd2, { jitter: 0.03 });  // verzinkter Stahl hell
pal(8, 0x8e9399, { jitter: 0.04 });  // verzinkter Stahl dunkel (Pfosten)
pal(9, 0xffb300, { group: 'lit', jitter: 0 }); // Rückstrahler
pal(10, 0x1f2326, { jitter: 0.04 }); // Gummi / Kappe

// Alle Modelle: 16 Voxel (1 m) entlang X, Straßenseite = +Z, Tiefe 12 Voxel (16 Voxel/m wie das Auto).
const finish = (g) => g.greedy(PAL, F, [-8 * F, 0, -6 * F]);
// runder Querschnitt in der y-z-Ebene, entlang x gezogen (Handläufe, Rohre)
const rodX = (g, cy, cz, r, x0, x1, id) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(y + 0.5 - cy, z + 0.5 - cz) <= r) g.box(x0, y, z, x1, y, z, id); };
const rodY = (g, cx, cz, r, y0, y1, id) => { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) g.box(x, y0, z, x, y1, z, id); };

// Brücke A: grünes Stahlgeländer mit Stäben auf Betonkante
function bridgeSteel() {
  const g = new VoxGrid(16, 19, 12);
  g.box(0, 0, 0, 15, 1, 11, 1); g.box(0, 0, 11, 15, 1, 11, 2); // Betonkante mit Schmutzkante
  g.box(0, 2, 4, 1, 16, 7, 3);                                   // Pfosten (Flachstahl)
  rodX(g, 17, 6, 1.6, 0, 15, 3);                                 // runder Handlauf
  g.box(0, 4, 5, 15, 5, 6, 3);                                   // Unterholm
  for (const x of [4, 7, 10, 13]) g.box(x, 6, 5, x, 15, 5, 3);  // Stäbe
  g.box(0, 2, 3, 1, 2, 8, 2);                                    // Fußplatte
  return finish(g);
}
// Brücke B: Steinbalustrade mit gedrechselten (runden, gebauchten) Docken
function bridgeStone() {
  const g = new VoxGrid(16, 18, 12);
  g.box(0, 0, 0, 15, 2, 11, 5); g.box(0, 3, 1, 15, 3, 10, 4);    // Sockel + Platte
  g.box(0, 14, 1, 15, 14, 10, 5); g.box(0, 15, 0, 15, 17, 11, 4); g.box(0, 15, 11, 15, 15, 11, 5); // Abdeckplatte mit Tropfkante
  g.box(0, 4, 2, 2, 13, 9, 5);                                    // Pfeilerstück
  for (const cx of [7.5, 12.5]) for (let y = 4; y <= 13; y++) {    // Docken: schmal – bauchig – schmal
    const t = (y - 4) / 9, r = 1.2 + Math.sin(t * Math.PI) ** 2 * 1.4 - (y === 12 ? 0.3 : 0);
    rodY(g, cx, 6, y === 4 || y === 13 ? 2.4 : r, y, y, 4);
  }
  return finish(g);
}
// Brücke C: rotes Fachwerk-Geländer (Andreaskreuze) mit Nieten
function bridgeTruss() {
  const g = new VoxGrid(16, 18, 12);
  g.box(0, 0, 0, 15, 1, 11, 1);
  g.box(0, 2, 4, 1, 17, 7, 6);                                   // Pfosten
  g.box(0, 16, 4, 15, 17, 7, 6); g.box(0, 2, 4, 15, 3, 7, 6);   // Ober- und Untergurt
  for (let x = 2; x < 16; x++) for (let y = 4; y < 16; y++) {
    const t = (x - 2) / 13, ya = 4 + t * 11.5, yb = 15.5 - t * 11.5;
    if (Math.abs(y + 0.5 - ya) < 1.1 || Math.abs(y + 0.5 - yb) < 1.1) g.box(x, y, 5, x, y, 6, 6); // Diagonalen 2 Voxel
  }
  for (const x of [0, 1]) for (const y of [3, 16]) g.set(x, y, 8, 8); // Nieten
  return finish(g);
}
// Highway: Betonschutzwand (New-Jersey-Profil) mit Fuge und Rückstrahler
function concreteWall() {
  const g = new VoxGrid(16, 13, 12);
  for (let y = 0; y < 13; y++) {
    const half = y < 2 ? 6 : y < 5 ? 6 - (y - 1) * 0.7 : Math.max(2, 3.9 - (y - 5) * 0.25);
    const z0 = Math.round(6 - half), z1 = Math.round(6 + half) - 1;
    g.box(0, y, z0, 15, y, z1, y === 0 ? 2 : 1);
  }
  g.box(0, 1, 0, 0, 12, 11, 2);                                  // Fuge zwischen den Elementen
  g.set(8, 10, 8, 9); g.set(8, 9, 8, 9);                         // Rückstrahler
  return finish(g);
}
// Bergstraße / Rampen: Stahlschutzplanke (W-Profil) auf Sigma-Pfosten, Abstandhalter, Schrauben
function steelBeam() {
  const g = new VoxGrid(16, 13, 12);
  g.box(0, 0, 2, 1, 10, 2, 8); g.box(0, 0, 2, 0, 10, 5, 8); g.box(1, 0, 5, 1, 10, 5, 8); // Pfosten (C-Profil)
  g.box(0, 11, 2, 1, 11, 5, 10);                                 // Kappe
  g.box(0, 6, 6, 1, 9, 8, 8);                                    // Abstandhalter
  for (let y = 5; y <= 11; y++) {                                // W-Profil: Wulst – Mulde – Wulst
    const z = y === 5 || y === 11 ? 9 : (y === 8 ? 9 : 10);
    g.box(0, y, z, 15, y, z, 7);
    if (y === 7 || y === 9) g.box(0, y, 9, 15, y, 9, 7);
  }
  g.set(1, 6, 11, 8); g.set(1, 10, 11, 8);                       // Schraubenköpfe
  g.set(0, 8, 10, 9);                                            // Rückstrahler am Stoß
  return finish(g);
}

// Kaimauer: schlankes Stahlgeländer mit Kugelpfosten und rundem Handlauf (Promenade)
function quayRail() {
  const g = new VoxGrid(16, 18, 12);
  g.box(0, 0, 0, 15, 1, 11, 2);                                  // Natursteinabdeckung
  rodY(g, 1, 7, 1.1, 2, 14, 10);                                 // Pfosten rund
  for (let y = 15; y <= 17; y++) rodY(g, 1, 7, y === 16 ? 1.6 : 1.1, y, y, 8); // Kugelkopf
  rodX(g, 14.5, 7, 1.1, 0, 15, 8);                               // Handlauf
  g.box(0, 6, 6, 15, 6, 6, 10);                                  // Knieholm
  for (const x of [5, 9, 13]) g.box(x, 2, 6, x, 5, 6, 10);
  return finish(g);
}

// Matrix mit Längsstreckung (Diagonalen schließen lückenlos an)
const tmpQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function segMatrix(b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  const len = b.len || Math.min(1.42, 1 / Math.max(Math.abs(c), Math.abs(s)));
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
    alignToRun(all.filter((b) => b.deck && !b.len));
    // Highway-Wandglieder entlang der Kante: Höhe genau auf die Fahrbahnplatte
    for (const b of all) if (b.surf) b.y = world.deckSurface(b.x, b.z);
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

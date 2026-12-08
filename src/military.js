// Einsatzfahrzeuge für hohe Fahndungsstufen, in Auto-Auflösung (16 Voxel/m):
// Polizei-Hubschrauber (3 Sterne), Militär-LKW mit Bord-MG und Kampfpanzer (5 Sterne).
// Eigene Entwürfe, kein bestimmtes Vorbild. Ursprung = Mitte der Grundfläche, vorwärts = +z.
// Der Panzer hat einen drehbaren Turm (turret) mit heb- und senkbarer Kanone (gun),
// der LKW ein drehbares MG auf dem Fahrerhaus (mg). Räder drehen wie bei den Autos (wheels[].spin).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';

const V = 1 / 16;
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, jitter: 0.04, ...extra });
pal(1, 0x4b5320);                     // Oliv
pal(2, 0x3a4019);                     // Oliv dunkel
pal(3, 0x5d6630);                     // Oliv hell (Kanten)
pal(4, 0x262624, { jitter: 0.06 });   // Kette / Gummi
pal(5, 0x3d3d3a, { jitter: 0.05 });   // Kettenglied-Kante, Laufrad
pal(6, 0x1b1c1e, { jitter: 0.03 });   // Rohr, schwarzes Metall
pal(7, 0x203040, { jitter: 0.03 });   // Glas
pal(8, 0x6b6a4a, { jitter: 0.07 });   // Plane (Sand-Oliv)
pal(9, 0x55543a, { jitter: 0.07 });   // Plane dunkel (Spriegel)
pal(10, 0xfff3d6, { group: 'lit', jitter: 0 }); // Scheinwerfer
pal(11, 0xd8261c, { group: 'lit', jitter: 0 }); // Rücklicht
pal(12, 0x1b2a4a);                    // Polizei-Blau
pal(13, 0xe9ecef, { jitter: 0.02 });  // Weiß
pal(14, 0x8a8f96, { jitter: 0.05 });  // Stahl hell (Kufen, Rotorkopf)
pal(15, 0x2a2c30, { jitter: 0.04 });  // Rotorblatt
pal(16, 0x3b7bff, { group: 'lit', jitter: 0 }); // Blaulicht
pal(17, 0xffe9a8, { group: 'lit', jitter: 0 }); // Suchscheinwerfer
pal(18, 0x66703a, { jitter: 0.05 });  // Tarnfleck hell
pal(19, 0x343a18, { jitter: 0.05 });  // Tarnfleck dunkel
pal(20, 0x111213, { jitter: 0.02 });  // Mündung innen

const mesh = (g, off) => geometriesToGroup(g.mesh(PAL, V, off));
const camo = (x, y, z) => { const n = Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.23 - y * 0.41 + x * 0.07); return n > 1.1 ? 18 : n < -1.15 ? 19 : 1; };

// Rad (Scheibe in der x-Ebene) als eigene drehbare Gruppe
function wheelGeo(r, w, tire = 4, hub = 5) {
  const n = r * 2 + 1;
  const g = new VoxGrid(w, n, n);
  for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
    const d = Math.hypot(y - r, z - r);
    if (d > r + 0.3) continue;
    for (let x = 0; x < w; x++) g.set(x, y, z, d > r - 2.2 ? tire : (x === 0 || x === w - 1) && d < 2 ? 6 : hub);
  }
  // Profilstollen außen
  for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; for (let x = 0; x < w; x += 2) g.set(x, Math.round(r + Math.sin(t) * r), Math.round(r + Math.cos(t) * r), 6); }
  return g.mesh(PAL, V, [-w / 2 * V, -r * V - V / 2, -r * V - V / 2]);
}

// ---------------------------------------------------------------- Panzer
export const TANK = { L: 7.0, W: 3.4, H: 2.6 };
export function buildTankModel() {
  const NX = 54, NY = 28, NZ = 112;
  const g = new VoxGrid(NX, NY, NZ);
  // Ketten: außen je 10 Voxel breit, vorn und hinten hochgezogen (Umlenkräder)
  for (const x0 of [0, NX - 10]) {
    for (let z = 2; z < NZ - 2; z++) {
      const ez = Math.min(z - 2, NZ - 3 - z);          // Abstand zum Ende
      const lift = ez < 10 ? Math.round((10 - ez) * 0.8) : 0; // Ende rund und angehoben
      for (let y = lift; y <= 17 - Math.max(0, lift - 6); y++) for (let x = x0; x < x0 + 10; x++) {
        const outer = x === x0 || x === x0 + 9;
        const shell = y === lift || y === 17 - Math.max(0, lift - 6) || ez < 1;
        g.set(x, y, z, shell ? (z % 3 === 0 ? 5 : 4) : outer ? 4 : 4);
      }
    }
    // Laufräder sichtbar auf der Außenseite (Kreise mit Nabe), darüber die Kettenschürze
    const xo = x0 === 0 ? 0 : NX - 1;
    for (let k = 0; k < 6; k++) {
      const cz = 18 + k * 15, cy = 7;
      for (let y = 1; y <= 13; y++) for (let z = cz - 6; z <= cz + 6; z++) {
        const d = Math.hypot(y - cy, z - cz);
        if (d <= 5.6) g.set(xo, y, z, d < 1.6 ? 6 : d > 4.6 ? 6 : 5);
      }
    }
    for (let z = 4; z < NZ - 4; z++) for (let y = 12; y <= 18; y++) g.set(xo, y, z, camo(xo, y, z));
    for (let z = 4; z < NZ - 4; z++) g.set(xo, 12, z, 2);
  }
  // Wanne zwischen und über den Ketten, Bug als Schräge (Glacis), Heck leicht schräg
  for (let z = 0; z < NZ; z++) {
    const front = z > 86 ? (z - 86) * 0.62 : 0;   // Glacis fällt nach vorn ab
    const rear = z < 6 ? (6 - z) * 0.8 : 0;
    const top = Math.round(26 - front - rear);
    const bot = z > 100 ? 6 + Math.round((z - 100) * 0.5) : z < 4 ? 6 : 4;
    for (let y = bot; y <= top; y++) for (let x = 6; x < NX - 6; x++) {
      const side = y >= 18 && (x === 6 || x === NX - 7);
      g.set(x, y, z, side ? 3 : camo(x, y, z));
    }
    // Kotflügel/Ablage über den Ketten
    if (z > 1 && z < NZ - 2) for (const x of [0, 1, 2, 3, 4, 5, NX - 6, NX - 5, NX - 4, NX - 3, NX - 2, NX - 1]) g.set(x, 18, z, camo(x, 18, z));
  }
  // Fahrerluke vorn, Lüftungsgitter hinten, Scheinwerfer, Rücklichter
  g.box(23, 22, 88, 30, 22, 94, 2); g.box(24, 22, 89, 29, 23, 93, 3);
  for (let z = 6; z < 26; z += 2) g.box(12, 26, z, NX - 13, 26, z, 6);
  g.box(8, 19, NZ - 3, 10, 21, NZ - 2, 10); g.box(NX - 11, 19, NZ - 3, NX - 9, 21, NZ - 2, 10);
  g.box(8, 20, 0, 10, 21, 0, 11); g.box(NX - 11, 20, 0, NX - 9, 21, 0, 11);
  // Abschleppösen und Werkzeug
  g.box(12, 10, NZ - 1, 14, 12, NZ - 1, 6); g.box(NX - 15, 10, NZ - 1, NX - 13, 12, NZ - 1, 6);
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.add(mesh(g, [-NX / 2 * V, 0, -NZ / 2 * V]));
  group.add(body);

  // Turm: flach, Seiten abgeschrägt, Kommandantenkuppel, MG
  const TX = 40, TY = 16, TZ = 52;
  const t = new VoxGrid(TX, TY, TZ);
  for (let z = 0; z < TZ; z++) for (let y = 0; y < 13; y++) {
    const fz = z > 38 ? (z - 38) * 0.9 : 0, bz = z < 4 ? (4 - z) * 1.2 : 0;
    const inset = Math.round(y * 0.35 + fz + bz);
    for (let x = inset; x < TX - inset; x++) {
      const edge = y === 12;
      t.set(x, y, z, edge ? 3 : camo(x + 7, y + 30, z + 40));
    }
  }
  // Kuppel links hinten, Luke rechts, MG auf der Kuppel, Nebelwerfer vorn an den Seiten
  for (let y = 12; y < 15; y++) for (let z = 14; z < 24; z++) for (let x = 6; x < 16; x++) if (Math.hypot(x - 10.5, z - 18.5) < 5) t.set(x, y, z, y === 14 ? 2 : 1);
  t.box(10, 15, 18, 10, 15, 30, 6); t.box(9, 14, 18, 11, 15, 20, 6);
  t.box(24, 13, 16, 32, 13, 24, 2);
  for (const x of [3, TX - 4]) for (let k = 0; k < 3; k++) t.box(x, 7 + k * 2, 36, x, 7 + k * 2, 38, 6);
  // Staukorb am Heck
  t.box(6, 3, 0, TX - 7, 3, 1, 6); t.box(6, 3, 0, 6, 8, 1, 6); t.box(TX - 7, 3, 0, TX - 7, 8, 1, 6);
  const turret = new THREE.Group();
  turret.position.set(0, 26 * V, -6 * V);
  turret.add(mesh(t, [-TX / 2 * V, 0, -TZ / 2 * V]));
  // Kanone: Blende + Rohr (5,6 m) mit Rauchabsauger und Mündung
  const GL = 92;
  const gn = new VoxGrid(10, 10, GL);
  gn.box(0, 0, 0, 9, 9, 8, 2);                         // Blende
  for (let z = 8; z < GL; z++) {
    const r = z > 40 && z < 52 ? 2.6 : 1.6;           // Rauchabsauger in der Mitte
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      const d = Math.hypot(x - 4.5, y - 4.5);
      if (d < r + 0.5) gn.set(x, y, z, z >= GL - 1 && d < 1.2 ? 20 : z > 40 && z < 52 ? 2 : 6);
    }
  }
  const gun = new THREE.Group();
  gun.position.set(0, 6 * V, 36 * V);
  gun.add(mesh(gn, [-5 * V, -5 * V, 0]));
  turret.add(gun);
  group.add(turret);
  return { group, body, turret, gun, wheels: [], muzzle: GL * V + 36 * V, dims: { L: TANK.L, W: TANK.W, H: TANK.H } };
}

// ---------------------------------------------------------------- Militär-LKW (6×6, Plane, MG-Ring auf dem Fahrerhaus)
export const ARMY = { L: 7.6, W: 2.5, H: 3.3 };
export function buildArmyTruckModel() {
  const NX = 40, NY = 54, NZ = 122;
  const WR = 9;
  const g = new VoxGrid(NX, NY, NZ);
  // Rahmen
  g.box(8, 9, 4, NX - 9, 12, NZ - 6, 6);
  // Fahrerhaus z 90..118, Motorhaube kurz vorn
  for (let z = 90; z < 119; z++) for (let y = 13; y < 45; y++) for (let x = 1; x < NX - 1; x++) {
    const hood = z > 106;
    if (hood && y > 30) continue;                       // Haube niedriger
    const roofBevel = !hood && y > 42 && (x < 3 || x > NX - 4);
    if (roofBevel) continue;
    let id = camo(x, y, z);
    if (!hood && y >= 31 && y <= 40 && z === 106) id = x > 2 && x < NX - 3 && x !== 20 ? 7 : 2;       // Frontscheibe (geteilt)
    if (!hood && y >= 31 && y <= 39 && (x === 1 || x === NX - 2) && z > 94 && z < 104) id = 7;        // Seitenfenster
    if (!hood && (x === 1 || x === NX - 2) && (z === 93 || z === 104) && y < 40) id = 2;              // Türfugen
    g.set(x, y, z, id);
  }
  // Kühlergrill, Stoßstange, Scheinwerfer, Spiegel, Tritt
  for (let x = 4; x < NX - 4; x++) for (let y = 16; y < 29; y++) g.set(x, y, 118, y % 2 ? 6 : 2);
  g.box(0, 11, 119, NX - 1, 14, 121, 6);
  g.box(3, 22, 118, 6, 25, 119, 10); g.box(NX - 7, 22, 118, NX - 4, 25, 119, 10);
  g.box(0, 34, 100, 0, 40, 101, 6); g.box(NX - 1, 34, 100, NX - 1, 40, 101, 6);
  g.box(1, 13, 95, 2, 14, 102, 6); g.box(NX - 3, 13, 95, NX - 2, 14, 102, 6);
  // Ladefläche z 4..88: Bordwände bis y 22, darüber Plane auf Spriegeln
  for (let z = 4; z < 88; z++) for (let x = 0; x < NX; x++) {
    for (let y = 13; y <= 22; y++) if (x === 0 || x === NX - 1 || z === 4 || z === 87 || y === 13) g.set(x, y, z, y === 22 ? 3 : camo(x, y, z));
    for (let y = 23; y <= 50; y++) {
      const top = 50 - (x < 3 ? 3 - x : x > NX - 4 ? x - (NX - 4) : 0);
      if (y > top) continue;
      const shell = x === 0 || x === NX - 1 || y === top || z === 4 || z === 87;
      if (!shell) continue;
      const rib = z % 14 === 6;
      g.set(x, y, z, rib ? 9 : (z === 4 && y < 44 && x > 4 && x < NX - 5) ? 9 : 8);
    }
  }
  // Rücklichter, Kotflügel über den Rädern
  g.box(1, 14, 3, 3, 16, 3, 11); g.box(NX - 4, 14, 3, NX - 2, 16, 3, 11);
  for (const az of [104, 36, 16]) for (const x of [0, 1, 2, NX - 3, NX - 2, NX - 1]) g.box(x, 19, az - 11, x, 19, az + 11, 2);
  // MG-Ring auf dem Fahrerhausdach
  for (let x = 10; x < 30; x++) for (let z = 88; z < 104; z++) { const d = Math.hypot(x - 19.5, z - 96); if (d < 7.5 && d > 5.5) g.set(x, 45, z, 6); }
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.add(mesh(g, [-NX / 2 * V, 0, -NZ / 2 * V]));
  group.add(body);
  // Räder (Einzelbereifung, groß)
  const wg = wheelGeo(WR, 6);
  const wheels = [];
  for (const az of [104, 36, 16]) for (const side of [1, -1]) {
    const spin = geometriesToGroup(wg, { receiveShadow: false });
    const pivot = new THREE.Group();
    pivot.position.set(side * (NX / 2 - 3) * V, (WR + 0.5) * V, (az - NZ / 2) * V);
    pivot.add(spin); body.add(pivot);
    wheels.push({ pivot, spin, front: az === 104 });
  }
  // Drehbares MG mit Schutzschild
  const m = new VoxGrid(12, 10, 30);
  m.box(0, 2, 8, 11, 8, 8, 2);                // Schild
  m.box(4, 3, 9, 7, 6, 14, 6);                // Gehäuse
  m.box(5, 4, 14, 6, 5, 29, 6);               // Lauf
  m.box(5, 0, 10, 6, 2, 11, 6);               // Lafette
  const mg = new THREE.Group();
  mg.position.set(0, 46 * V, (96 - NZ / 2) * V);
  mg.add(mesh(m, [-6 * V, 0, -10 * V]));
  body.add(mg);
  return { group, body, wheels, mg, gunnerPos: new THREE.Vector3(0, 46 * V - 1.05, (92 - NZ / 2) * V), dims: { L: ARMY.L, W: ARMY.W, H: ARMY.H } };
}

// ---------------------------------------------------------------- Polizei-Hubschrauber
export function buildHeliModel() {
  const NX = 30, NY = 36, NZ = 150;
  const g = new VoxGrid(NX, NY, NZ);
  // Rumpf: Kabine vorn (z 92..138) als abgerundeter Körper, Heckausleger dünn nach hinten
  const cx = NX / 2 - 0.5;
  for (let z = 60; z < 140; z++) {

    const hw = z > 126 ? 13 * Math.sqrt(Math.max(0, (140 - z) / 14)) : z < 80 ? 6 + (z - 60) * 0.35 : 13;
    const yTop = z > 120 ? 30 - (z - 120) * 0.55 : z < 80 ? 22 + (z - 60) * 0.4 : 30;
    const yBot = z > 128 ? 8 + (z - 128) * 0.6 : z < 80 ? 14 - (z - 60) * 0.3 : 8;
    for (let y = Math.round(yBot); y <= Math.round(yTop); y++) {
      const ry = (y - (yBot + yTop) / 2) / ((yTop - yBot) / 2 + 0.01);
      const w = hw * Math.sqrt(Math.max(0, 1 - ry * ry * 0.55));
      for (let x = 0; x < NX; x++) {
        if (Math.abs(x - cx) > w) continue;
        const shell = Math.abs(x - cx) > w - 1.2 || y === Math.round(yTop) || y === Math.round(yBot) || z === 139;
        if (!shell) continue;
        let id = y < 17 ? 12 : 13;                      // unten blau, oben weiß
        if (y >= 16 && y <= 17) id = 12;
        const glassFront = z > 118 && y > 15;          // Kanzel
        const glassSide = z > 100 && z < 117 && y > 18 && y < 27 && Math.abs(x - cx) > w - 1.2; // Seitenfenster
        if (glassFront || glassSide) id = 7;
        if (z === 108 && y > 9 && y < 28 && Math.abs(x - cx) > w - 1.2) id = 6; // Türfuge
        g.set(x, y, z, id);
      }
    }

  }
  // Heckausleger z 8..62, verjüngt
  for (let z = 6; z < 62; z++) {
    const r = 2.5 + (z - 6) * 0.05;
    for (let y = 18; y < 32; y++) for (let x = 0; x < NX; x++) if (Math.hypot(x - cx, y - 24 + (62 - z) * 0.03) < r) g.set(x, y, z, z > 30 ? 12 : 13);
  }
  // Seitenleitwerk, Höhenflosse, Heckrotor-Nabe
  g.box(14, 24, 4, 15, 34, 12, 12); g.box(14, 30, 2, 15, 35, 6, 12);
  g.box(6, 24, 24, 23, 24, 30, 12);
  g.box(16, 26, 6, 17, 28, 9, 14);
  // Triebwerk und Rotormast oben
  g.box(9, 31, 74, 20, 34, 100, 13); g.box(11, 34, 82, 18, 35, 96, 14);
  // Kufen
  for (const x of [3, NX - 4]) { g.box(x, 0, 84, x + 1, 1, 136, 14); g.box(x, 2, 138, x + 1, 2, 139, 14); g.set(x, 1, 137, 14); for (const z of [92, 124]) g.box(x, 2, z, x + 1, 9, z + 1, 14); }
  // Blaulichter, Suchscheinwerfer unter der Nase, Positionslichter
  g.box(13, 35, 98, 16, 35, 99, 16);
  for (let y = 4; y < 8; y++) for (let x = 12; x < 18; x++) for (let z = 124; z < 130; z++) if (Math.hypot(x - 14.5, z - 127, (y - 6) * 1.2) < 3.1) g.set(x, y, z, y === 4 ? 17 : 6);
  // Schriftfeld POLIZEI: weißer Balken am Ausleger
  g.box(11, 22, 36, 18, 23, 58, 13);
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.add(mesh(g, [-NX / 2 * V, 0, -NZ / 2 * V]));
  group.add(body);
  // Hauptrotor: 4 Blätter à 4,6 m
  const rg = new VoxGrid(150, 2, 150);
  for (let i = 0; i < 150; i++) for (let w = -1; w <= 1; w++) { rg.set(i, 0, 75 + w, 15); rg.set(75 + w, 0, i, 15); }
  rg.box(72, 0, 72, 78, 1, 78, 14);
  const rotor = new THREE.Group();
  rotor.position.set(0, 36 * V, (90 - NZ / 2) * V);
  rotor.add(geometriesToGroup(rg.mesh(PAL, V, [-75 * V, 0, -75 * V]), { receiveShadow: false }));
  body.add(rotor);
  // Heckrotor
  const tg = new VoxGrid(1, 22, 22);
  for (let i = 0; i < 22; i++) { tg.set(0, i, 11, 15); tg.set(0, 11, i, 15); }
  const tail = new THREE.Group();
  tail.position.set(-1.5 * V, 27 * V, (7 - NZ / 2) * V);
  tail.add(geometriesToGroup(tg.mesh(PAL, V, [0, -11 * V, -11 * V]), { receiveShadow: false }));
  body.add(tail);
  // Lichtkegel des Suchscheinwerfers (nur nachts sichtbar)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 1, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  cone.geometry.translate(0, -0.5, 0);
  cone.visible = false;
  group.add(cone);
  return { group, body, rotor, tail, cone, spot: new THREE.Vector3(0, 4 * V, (127 - NZ / 2) * V) };
}

// Aussehen der Einsatzkräfte (für buildPerson)
export const LOOKS = {
  police: { shirt: 0x2d4370, pants: 0x1d2433, cap: 0x1b2338, hair: 0x2a1d14 },
  swat: { shirt: 0x1d1f22, pants: 0x232428, cap: 0x141518, hair: 0x111111, shoes: 0x0e0e0f },
  army: { shirt: 0x55603a, pants: 0x4b5530, cap: 0x4b5320, hair: 0x3b2a1a, shoes: 0x2a2418 },
};

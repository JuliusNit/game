// Eigener Charakter (Julius, 2026-12-23): Aussehen, Kleidung und Accessoires der Spielfigur, Voxel in 24/m.
// Ein Aussehen („look“) besteht nur aus Zahlen (Index in den Listen unten bzw. Farbwert) und liegt im Spielstand (state.char).
// Teile legL/legR/armL/armR wie buildPerson (interiorRoom.js), Blick nach +z. Beine 3 Voxel kürzer (Julius: „bisschen kleiner in den Beinen“):
// Hüfte 0,625 m, Schulter 1,23 m, 1,71 m groß mit Haaren. Gezeichnet wird mit 18 Voxeln Beinhöhe, KURZ-Reihen fallen beim Zusammensetzen weg.
// Listen nur hinten erweitern: die Indizes stehen in Spielständen.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';

const E = 1 / 24;
const KURZ = [7, 13, 16];             // Beinreihen ohne Muster (Knie, Taschen, Risse, Schuhschaft bleiben ganz)
export const BEIN_AB = KURZ.length;   // so viele Voxel sitzt der Oberkörper tiefer
const dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

// ---------- frei wählbar ----------
export const HAUT = [0xf6d7bd, 0xf0c8a0, 0xe0ac7e, 0xc68a5e, 0xa8714a, 0x8d5a3b, 0x6b4129, 0x482a1b];
export const AUGEN = [0x4a2c17, 0x8a5a2b, 0x3f7d3a, 0x2f7fd0, 0x7fc4e8, 0x7d8790, 0xd9a520, 0x8e44ad];
export const HAARFARBEN = [0x17130f, 0x3b2a1a, 0x6b4a2b, 0xa8703a, 0xd9b36a, 0xefe0b0, 0xb5452a, 0x9a9a9a, 0xe84393, 0x2f7fd0, 0x35b56a];
export const FRISUREN = ['Kurz', 'Seitenscheitel', 'Locken', 'Irokese', 'Lang', 'Pferdeschwanz', 'Dutt', 'Bob', 'Stoppeln', 'Glatze'];
export const BAERTE = ['Kein Bart', 'Dreitagebart', 'Schnurrbart', 'Kinnbart', 'Vollbart'];

// ---------- Kleidung: die ersten drei (START) gibt es von Anfang an ----------
export const KLEIDUNG = {
  hat: [{ name: 'Ohne Helm', price: 0 }, { name: 'Weißer Rennhelm', price: 0 }, { name: 'Rote Cappy', price: 2000 }, { name: 'Cappy verkehrt herum', price: 2500 },
    { name: 'Beanie', price: 3000 }, { name: 'Fischerhut', price: 4000 }, { name: 'Kopfhörer', price: 7000 }, { name: 'Schwarzer Rennhelm', price: 10000 }],
  glasses: [{ name: 'Keine Brille', price: 0 }, { name: 'Sonnenbrille', price: 3000 }, { name: 'Pilotenbrille', price: 5000 }, { name: 'Brille', price: 2000 }, { name: 'Neon-Rennbrille', price: 6000 }],
  top: [{ name: 'Trainingsjacke', price: 0 }, { name: 'Kapuzenpulli', price: 0 }, { name: 'Jeansjacke', price: 0 }, { name: 'Lederjacke', price: 8000 }, { name: 'Bomberjacke', price: 5000 },
    { name: 'Rennjacke', price: 10000 }, { name: 'Sakko mit Krawatte', price: 15000 }, { name: 'Hawaiihemd', price: 2000 }, { name: 'Daunenjacke', price: 6500 }, { name: 'T-Shirt', price: 1000 }],
  legs: [{ name: 'Blaue Jeans', price: 0 }, { name: 'Cargohose', price: 0 }, { name: 'Jogginghose', price: 0 }, { name: 'Anzughose', price: 6000 }, { name: 'Zerrissene Jeans', price: 3000 },
    { name: 'Kurze Hose', price: 1500 }, { name: 'Rennhose', price: 8000 }, { name: 'Beige Chino', price: 2500 }],
  shoes: [{ name: 'Weiße Sneaker', price: 0 }, { name: 'Rote High-Tops', price: 0 }, { name: 'Laufschuhe', price: 0 }, { name: 'Skaterschuhe', price: 5000 }, { name: 'Anzugschuhe', price: 6500 },
    { name: 'Stiefel', price: 8000 }, { name: 'Rennschuhe', price: 12000 }, { name: 'Goldene Sneaker', price: 25000 }],
};
export const START = { hat: [0, 1], glasses: [0], top: [0, 1, 2], legs: [0, 1, 2], shoes: [0, 1, 2] };
export const defaultLook = () => ({ skin: HAUT[2], eyes: AUGEN[3], hairColor: HAARFARBEN[1], hair: 0, beard: 0, hat: 0, glasses: 0, top: 0, legs: 0, shoes: 0 });

// ---------- aktuelles Aussehen der Spielfigur (überall im Spiel) ----------
let current = defaultLook();
export function setLook(l) { current = { ...defaultLook(), ...(l || {}) }; }
export const lookKey = () => JSON.stringify(current);
export const buildSpieler = () => { const g = buildCharakter(current); g.userData.lookKey = lookKey(); return g; };

const VISIER = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.62, shininess: 90, specular: 0x9fb4c8 });

export function buildCharakter(look) {
  const L = { ...defaultLook(), ...look };
  const pal = [null], cache = {};
  const P = (color, jitter = 0.03) => (cache[color + '/' + jitter] ??= (pal.push({ color, jitter }), pal.length - 1));
  const SK = P(L.skin, 0.02), SKD = P(dark(L.skin, 0.84), 0.02), HA = P(L.hairColor, 0.09), HAD = P(dark(L.hairColor, 0.72), 0.05);
  const WH = P(0xf4f4f4, 0), BK = P(0x17181b, 0.03);

  // Rumpf + Kopf: x 0..9 (10 breit = 0,42 m), z 0..5 (6 tief = 0,25 m), Gesicht nach +z; Rand OX/OY für Hüte, Haare, dicke Jacken
  const OX = 6, OZ = 8, b = new VoxGrid(22, 52, 22);
  const box = (x0, y0, z0, x1, y1, z1, v) => b.box(x0 + OX, y0, z0 + OZ, x1 + OX, y1, z1 + OZ, v);
  const set = (x, y, z, v) => b.set(x + OX, y, z + OZ, v);
  const get = (x, y, z) => b.get(x + OX, y, z + OZ);
  // Bein: 4 breit, 5 tief, 18 hoch, Schuh 2 Voxel länger; Arm: 3 breit, 4 tief, 15 lang. s = 0 links (x−), 1 rechts; out(s) = Außenseite
  const legs = [0, 1].map(() => new VoxGrid(4, 18, 7)), arms = [0, 1].map(() => new VoxGrid(3, 15, 5));
  const outL = (s) => (s ? 3 : 0), outA = (s) => (s ? 2 : 0);

  hose(L.legs); schuhe(L.shoes); jacke(L.top); kopf();

  const g = new THREE.Group();
  g.add(geometriesToGroup(b.mesh(pal, E, [-(5 + OX) * E, -BEIN_AB * E, -(3 + OZ) * E])));
  if (L.hat === 1 || L.hat === 7) g.add(visier());
  const parts = {};
  const bein = legs.map((l) => {
    const k = new VoxGrid(4, 18 - BEIN_AB, 7); let n = 0;
    for (let y = 0; y < 18; y++) { if (KURZ.includes(y)) continue; for (let x = 0; x < 4; x++) for (let z = 0; z < 7; z++) k.set(x, n, z, l.get(x, y, z)); n++; }
    return k;
  }), H = 18 - BEIN_AB, S = 32.5 - BEIN_AB;
  for (const [name, grid, x, y, h] of [['legL', bein[0], -5, H, H], ['legR', bein[1], 1, H, H], ['armL', arms[0], -8, S, 15], ['armR', arms[1], 5, S, 15]]) {
    const p = new THREE.Group(); p.position.set(x * E, y * E, 0);
    p.add(geometriesToGroup(grid.mesh(pal, E, [0, -h * E, -3 * E])));
    g.add(p); parts[name] = p;
  }
  g.userData.parts = parts;
  return g;

  // ------------------------------------------------------------------ Hosen
  function hose(i) {
    const col = [0x2f5b94, 0x5c6440, 0x33363d, 0x262a38, 0x5f86b5, 0xc2a878, 0x1c1d22, 0xcbb389][i] ?? 0x2f5b94;
    const C = P(col, i === 0 || i === 4 ? 0.09 : 0.04), D = P(dark(col, 0.76), 0.03);
    box(0, 18, 0, 9, 20, 5, C);
    box(0, 21, 0, 9, 21, 5, i === 2 || i === 5 ? D : P(i === 3 ? 0x101013 : 0x4a2f1c, 0.02)); // Gürtel bzw. Bund
    if (i !== 2 && i !== 5) box(4, 21, 5, 5, 21, 5, P(0xd0b040, 0)); else { set(4, 20, 6, WH); set(5, 20, 6, WH); }     // Schnalle / Kordel
    set(4, 19, 5, D); set(4, 18, 5, D); set(4, 20, 5, D);                                                                // Hosenschlitz
    set(1, 20, 5, D); set(8, 20, 5, D); set(0, 19, 5, D); set(9, 19, 5, D);                                              // Taschen
    box(1, 18, 0, 3, 19, 0, D); box(6, 18, 0, 8, 19, 0, D);                                                              // Gesäßtaschen
    legs.forEach((l, s) => {
      const o = outL(s), low = i === 5 ? 9 : 3;
      if (i === 5) l.box(0, 3, 0, 3, 8, 4, SK);
      l.box(0, low, 0, 3, 17, 4, C); l.box(0, low, 0, 3, low, 4, D);          // Saum
      if (i === 0) { l.box(o, 4, 2, o, 17, 2, D); l.box(1, 10, 4, 2, 12, 4, P(0x4a78b2, 0.06)); }                        // Naht, helle Knie
      if (i === 1) { l.box(o, 9, 1, o, 12, 3, D); l.box(o, 12, 1, o, 12, 3, P(dark(col, 0.6), 0)); l.set(o, 11, 2, BK); l.box(0, 8, 4, 3, 8, 4, D); } // Beintasche mit Klappe
      if (i === 2) { l.box(o, 4, 2, o, 17, 2, WH); l.box(o, 4, 0, o, 17, 0, WH); l.box(0, 3, 0, 3, 4, 4, D); }           // Streifen, Bündchen
      if (i === 3) { l.box(s ? 1 : 2, 4, 4, s ? 1 : 2, 17, 4, P(0x363947, 0)); }                                         // Bügelfalte
      if (i === 4) { l.box(0, 9, 4, 3, 11, 4, P(0xdfe6ee, 0.08)); l.box(1, 10, 4, 2, 10, 4, SK); l.box(s, 14, 4, s + 1, 14, 4, P(0xdfe6ee, 0.08)); l.box(0, 6, 4, 2, 6, 4, P(0xdfe6ee, 0.08)); } // Risse
      if (i === 5) { l.box(o, 10, 1, o, 12, 3, D); }
      if (i === 6) { l.box(o, 3, 1, o, 17, 3, P(0xd3222a, 0.02)); l.box(o, 3, 2, o, 17, 2, WH); l.box(0, 9, 4, 3, 12, 4, P(0x3a3d45, 0)); l.box(0, 10, 4, 3, 10, 4, D); } // Leder mit Knieschützer
      if (i === 7) { l.box(0, 3, 0, 3, 4, 4, P(0xe3d2b0, 0.02)); }                                                       // umgekrempelt
    });
  }

  // ------------------------------------------------------------------ Schuhe
  function schuhe(i) {
    const [main, sole, acc, hoch] = [
      [0xf2f2f0, 0xd9d9d6, 0x9aa3ad, 3], [0xc62828, 0xf4f4f4, 0xf4f4f4, 6], [0x1fb5a8, 0xf4f4f4, 0xe8ff3a, 3], [0x1d1e22, 0xe9e2d0, 0xf4f4f4, 3],
      [0x3a2013, 0x140c08, 0x5a3520, 2], [0x8a5a2b, 0x2a1a10, 0xc9a227, 7], [0x1c3f9e, 0x111318, 0xf4f4f4, 6], [0xe2b32c, 0xf4f4f4, 0xfff0a8, 4],
    ][i] ?? [0xf2f2f0, 0xd9d9d6, 0x9aa3ad, 3];
    const M = P(main, 0.03), S = P(sole, 0.02), A = P(acc, 0);
    const kurz = L.legs === 5;                         // kurze Hose: Socken bzw. Schaft sichtbar
    legs.forEach((l, s) => {
      const o = outL(s);
      for (let y = 0; y < 3; y++) l.box(0, y, 0, 3, y, y === 2 ? 5 : 6, y ? M : S);
      if (hoch > 3) for (let y = 3; y < hoch; y++) l.box(0, y, 0, 3, y, 4, M);
      if (hoch === 2) l.box(0, 2, 0, 3, 2, 4, kurz ? P(0x23252e, 0) : M);
      if (kurz && hoch <= 4) l.box(0, Math.max(3, hoch), 0, 3, hoch + 1, 4, i === 4 ? P(0x23252e, 0) : WH);
      l.set(0, 1, 6, 0); l.set(3, 1, 6, 0);            // runde Schuhspitze
      if (i !== 4) { l.box(1, 2, 5, 2, 2, 5, A); if (hoch > 3) for (let y = 3; y < hoch; y += 2) l.box(1, y, 4, 2, y, 4, A); } // Schnürung
      if (i === 0) { l.box(o, 1, 2, o, 1, 3, A); l.set(o, 2, 1, A); l.box(0, 2, 0, 3, 2, 0, P(0x2f7f5a, 0)); }
      if (i === 1) { l.box(1, 1, 6, 2, 1, 6, WH); l.set(o, 4, 2, WH); l.set(o, 1, 3, WH); }
      if (i === 2) { l.set(o, 1, 1, A); l.set(o, 2, 2, A); l.set(o, 1, 3, A); l.box(0, 0, 0, 3, 0, 1, A); l.box(1, 1, 6, 2, 1, 6, P(dark(main, 0.75), 0)); }
      if (i === 3) { l.box(o, 1, 1, o, 1, 4, WH); l.set(o, 2, 1, WH); }
      if (i === 4) { l.box(1, 1, 6, 2, 1, 6, A); }
      if (i === 5) { l.box(0, hoch - 1, 0, 3, hoch - 1, 4, P(dark(main, 0.7), 0)); l.box(0, 1, 0, 3, 1, 0, P(dark(main, 0.6), 0)); }
      if (i === 6) { l.box(o, 1, 1, o, 5, 1, A); l.box(o, 1, 3, o, 2, 3, P(0xd3222a, 0)); l.box(0, 5, 0, 3, 5, 4, P(0xd3222a, 0)); }
      if (i === 7) { l.box(o, 1, 2, o, 2, 2, A); l.box(o, 1, 4, o, 1, 4, A); }
    });
  }

  // ------------------------------------------------------------------ Jacken / Oberteile
  function jacke(i) {
    const col = [0xc8262c, 0x7b828c, 0x4d79ad, 0x1b1b1f, 0x59633c, 0x1d4fb8, 0x23252e, 0x1f9aa6, 0xf0a81c, 0xf0f0ee][i] ?? 0xc8262c;
    const C = P(col, i === 2 ? 0.09 : 0.04), D = P(dark(col, 0.74), 0.03), T = P(i === 3 ? 0xf0f0ee : i === 4 ? 0x2b2d33 : 0xf0f0ee, 0.02);
    const dick = i === 8;
    box(0, 22, 0, 9, 32, 5, C);
    for (const x of [0, 9]) for (const z of [0, 5]) set(x, 32, z, 0);          // runde Schultern
    const arm = (f) => arms.forEach((a, s) => f(a, outA(s), s));
    // Ärmel: lang (Hand frei) oder kurz
    const kurz = i === 7 || i === 9;
    arm((a) => {
      a.box(0, 0, 0, 2, kurz ? 8 : 2, 2, SK); a.box(1, 1, 3, 1, 2, 3, SK); a.box(0, 0, 0, 2, 0, 2, SKD);
      a.box(0, kurz ? 9 : 3, 0, 2, 14, 3, C); a.box(0, kurz ? 9 : 3, 0, 2, kurz ? 9 : 3, 3, D);
    });
    // offene Jacke: T-Shirt darunter, Vorderkanten der Jacke stehen 1 Voxel vor
    const offen = (l, r, shirt) => { box(l, 22, 5, r, 32, 5, shirt); box(1, 22, 6, l - 1, 31, 6, C); box(r + 1, 22, 6, 8, 31, 6, C); };
    const hals = (v) => { box(3, 32, 5, 6, 32, 5, v); };
    const kragen = (v) => { box(2, 33, 0, 7, 33, 0, v); box(2, 33, 1, 2, 33, 5, v); box(7, 33, 1, 7, 33, 5, v); };
    if (i === 0) {                                                            // Trainingsjacke: weiße Streifen, Stehkragen, Reißverschluss
      kragen(C); box(3, 33, 5, 3, 33, 5, C); box(6, 33, 5, 6, 33, 5, C); hals(T);
      box(4, 22, 5, 5, 31, 5, D); box(4, 22, 5, 4, 31, 5, WH);
      box(0, 28, 5, 3, 28, 5, WH); box(6, 28, 5, 9, 28, 5, WH); box(0, 26, 5, 3, 26, 5, WH); box(6, 26, 5, 9, 26, 5, WH);
      box(0, 28, 0, 9, 28, 0, WH); box(0, 26, 0, 9, 26, 0, WH); box(0, 22, 0, 9, 22, 5, D);
      arm((a, o) => { a.box(o, 4, 0, o, 14, 0, WH); a.box(o, 4, 2, o, 14, 2, WH); });
    } else if (i === 1) {                                                     // Kapuzenpulli: Kapuze hinten, Bauchtasche, Kordeln
      box(1, 31, -2, 8, 33, -1, C); box(2, 33, -1, 7, 33, 0, C); box(3, 31, -2, 6, 32, -2, D); box(1, 32, 0, 1, 33, 3, C); box(8, 32, 0, 8, 33, 3, C);
      box(2, 32, 5, 7, 32, 5, D); hals(T); box(3, 28, 6, 3, 31, 6, WH); box(6, 29, 6, 6, 31, 6, WH);
      box(2, 23, 6, 7, 25, 6, C); box(3, 26, 6, 6, 26, 6, C); set(2, 25, 6, D); set(7, 25, 6, D); box(0, 22, 0, 9, 22, 5, D);
    } else if (i === 2) {                                                     // Jeansjacke, offen über weißem T-Shirt
      offen(4, 5, T); hals(T); const N = P(0xd9a441, 0);
      box(1, 29, 6, 3, 29, 6, D); box(6, 29, 6, 8, 29, 6, D); set(2, 28, 6, N); set(7, 28, 6, N); box(3, 22, 6, 3, 31, 6, D); box(6, 22, 6, 6, 31, 6, D);
      for (let y = 23; y < 31; y += 3) set(6, y, 6, N);
      kragen(P(0x6b97c9, 0.05)); box(2, 32, 6, 3, 32, 6, P(0x6b97c9, 0.05)); box(6, 32, 6, 7, 32, 6, P(0x6b97c9, 0.05));
      box(0, 29, 0, 9, 29, 0, D); box(0, 22, 0, 9, 22, 4, D);
    } else if (i === 3) {                                                     // Bikerjacke: Revers, schräger Reißverschluss, Schulterklappen
      offen(4, 5, T); hals(T); const Z = P(0xc4c9d0, 0), G = P(0x34353c, 0);
      box(1, 29, 6, 3, 31, 6, G); box(6, 29, 6, 8, 31, 6, G); set(3, 29, 6, C); set(6, 29, 6, C);
      for (let y = 23; y < 29; y++) set(6, y, 6, Z); box(1, 25, 6, 2, 25, 6, Z); box(7, 27, 6, 8, 27, 6, Z);
      box(0, 22, 0, 9, 22, 5, G); box(1, 22, 6, 3, 22, 6, G); box(6, 22, 6, 8, 22, 6, G); kragen(G);
      arm((a, o) => { a.box(0, 14, 1, 2, 14, 2, G); a.box(o, 4, 3, o, 6, 3, Z); a.box(0, 9, 0, 2, 9, 3, G); });
    } else if (i === 4) {                                                     // Bomberjacke: Strickbündchen, orange Futter
      offen(4, 5, T); hals(T); const O = P(0xe8761c, 0), R = P(0x3b4329, 0.08);
      box(3, 22, 6, 3, 31, 6, O); box(6, 22, 6, 6, 31, 6, O); box(0, 22, -1, 9, 23, -1, R); box(0, 22, 0, 0, 23, 5, R); box(9, 22, 0, 9, 23, 5, R); box(1, 22, 6, 2, 23, 6, R); box(7, 22, 6, 8, 23, 6, R);
      box(0, 24, -1, 9, 30, -1, C); kragen(R);
      arm((a, o) => { a.box(0, 3, 0, 2, 4, 3, R); a.box(o, 9, 1, o, 11, 2, D); a.set(o, 11, 1, O); });
    } else if (i === 5) {                                                     // Rennjacke: blau/weiß/rot, Karostreifen, Startnummer
      const RD = P(0xd3222a, 0); kragen(WH); hals(BK); box(0, 27, 0, 9, 29, 5, WH); box(0, 26, 0, 9, 26, 5, RD);
      for (let x = 0; x < 10; x++) for (const y of [23, 24]) for (const z of [0, 5]) set(x, y, z, (x + y) % 2 ? WH : BK);
      box(4, 22, 5, 4, 31, 5, BK); box(6, 28, 5, 8, 28, 5, P(0xf2c21a, 0)); box(1, 28, 5, 2, 28, 5, RD);
      box(4, 27, -0, 5, 30, 0, BK); set(4, 30, 0, BK);
      arm((a, o) => { a.box(0, 10, 0, 2, 11, 3, WH); a.box(0, 9, 0, 2, 9, 3, RD); a.box(o, 12, 1, o, 13, 2, P(0xf2c21a, 0)); });
    } else if (i === 6) {                                                     // Sakko: Revers, weißes Hemd, rote Krawatte, Einstecktuch
      const RV = P(0x343744, 0), K = P(0xa3182b, 0.02);
      box(3, 26, 5, 6, 32, 5, WH); box(4, 26, 6, 5, 31, 6, K); box(4, 32, 5, 5, 32, 5, K); set(3, 32, 6, WH); set(6, 32, 6, WH);
      box(1, 22, 6, 3, 25, 6, C); box(4, 22, 6, 8, 25, 6, C); box(1, 26, 6, 2, 31, 6, RV); box(7, 26, 6, 8, 31, 6, RV); set(3, 26, 6, RV); set(6, 26, 6, RV); set(2, 26, 6, C); set(7, 26, 6, C);
      set(5, 24, 6, P(0x0d0d10, 0)); box(7, 28, 6, 8, 28, 6, WH); box(1, 23, 6, 2, 23, 6, D); box(7, 23, 6, 8, 23, 6, D); kragen(RV); box(4, 18, 0, 5, 24, 0, D);
      box(0, 19, -1, 9, 25, -1, C); box(1, 20, 6, 3, 21, 6, C); box(5, 20, 6, 8, 21, 6, C);
      arm((a, o) => { a.box(0, 3, 0, 2, 3, 3, WH); a.set(o, 4, 3, BK); a.set(o, 6, 3, BK); });
    } else if (i === 7) {                                                     // Hawaiihemd: Blüten und Blätter
      const B = [P(0xf26a8d, 0), P(0xf7d046, 0), P(0x2c6e3a, 0), WH];
      const bunt = (x, y, z, k) => { const h = hash3(x * 3 + k, y * 5, z * 7); return h > 0.62 ? B[(h * 97 | 0) % 4] : C; };
      for (let y = 22; y <= 31; y++) for (let x = 0; x < 10; x++) for (let z = 0; z < 6; z++) set(x, y, z, bunt(x, y, z, 0));
      box(3, 30, 5, 6, 32, 5, SK); box(4, 29, 5, 5, 29, 5, SK); box(4, 22, 5, 4, 28, 5, D); box(2, 31, 6, 2, 32, 6, C); box(7, 31, 6, 7, 32, 6, C); kragen(C);
      arm((a, o, s) => { for (let y = 9; y < 15; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 4; z++) a.set(x, y, z, bunt(x, y, z, s + 5)); });
    } else if (dick) {                                                        // Daunenjacke: Wülste rundum
      for (let y = 22; y <= 31; y++) { const n = (y - 22) % 3 === 2; box(n ? 0 : 0, y, n ? 0 : -1, 9, y, n ? 5 : 6, n ? D : C); }
      box(1, 32, 0, 8, 33, 0, C); box(1, 32, 1, 2, 33, 5, C); box(7, 32, 1, 8, 33, 5, C); hals(BK); box(4, 22, 6, 5, 31, 6, BK); box(4, 22, 6, 4, 31, 6, D);
      arm((a) => { for (let y = 3; y < 15; y++) { const n = (y - 3) % 3 === 2; a.box(0, y, 0, 2, y, 3, n ? D : C); if (!n) a.box(0, y, 4, 2, y, 4, C); } });
    } else if (i === 9) {                                                     // T-Shirt mit Autobild
      hals(SK); const R = P(0xd3222a, 0); box(2, 26, 5, 7, 27, 5, R); box(3, 28, 5, 6, 28, 5, R); box(4, 28, 5, 5, 28, 5, P(0x8fd0ee, 0)); set(3, 25, 5, BK); set(6, 25, 5, BK);
    }
  }

  // ------------------------------------------------------------------ Kopf: 8 breit, 9 hoch, 8 tief (x 1..8, y 34..42, z −1..6)
  function kopf() {
    box(3, 33, 1, 6, 33, 4, SK);
    box(1, 34, -1, 8, 42, 6, SK);
    for (const x of [1, 8]) for (const z of [-1, 6]) { set(x, 34, z, 0); set(x, 42, z, 0); }
    box(0, 36, 2, 0, 38, 3, SKD); box(9, 36, 2, 9, 38, 3, SKD);              // Ohren
    const IR = P(L.eyes, 0), IRD = P(dark(L.eyes, 0.45), 0);
    for (const [w, i] of [[2, 3], [7, 6]]) { box(w, 38, 6, w, 39, 6, WH); set(i, 38, 6, IR); set(i, 39, 6, IRD); } // Augen: Weiß außen, Iris innen
    box(2, 40, 6, 3, 40, 6, HAD); box(6, 40, 6, 7, 40, 6, HAD);              // Brauen
    box(4, 37, 7, 5, 38, 7, SKD);                                            // Nase
    box(4, 35, 6, 5, 35, 6, P(mix(L.skin, 0xa8323a, 0.5), 0));               // Mund
    bart(L.beard); haare(L.hair); brille(L.glasses); hut(L.hat);
  }
  function bart(i) {
    if (i === 1) { const S = P(mix(L.skin, L.hairColor, 0.38), 0.12); box(1, 34, 3, 1, 36, 5, S); box(8, 34, 3, 8, 36, 5, S); box(2, 34, 6, 7, 34, 6, S); box(2, 35, 6, 3, 35, 6, S); box(6, 35, 6, 7, 35, 6, S); box(2, 36, 6, 7, 36, 6, S); box(1, 35, 6, 1, 36, 6, S); box(8, 35, 6, 8, 36, 6, S); }
    if (i === 2 || i === 3 || i === 4) { box(3, 36, 7, 6, 36, 7, HA); if (i === 2) { set(2, 36, 7, HA); set(7, 36, 7, HA); set(2, 35, 7, HA); set(7, 35, 7, HA); } }
    if (i === 3) { box(3, 34, 7, 6, 34, 7, HA); set(3, 35, 7, HA); set(6, 35, 7, HA); box(4, 33, 6, 5, 33, 7, HA); }
    if (i === 4) {
      box(1, 34, 1, 1, 38, 4, HA); box(8, 34, 1, 8, 38, 4, HA); box(1, 34, 5, 1, 36, 6, HA); box(8, 34, 5, 8, 36, 6, HA);
      box(2, 33, 4, 7, 34, 7, HA); box(2, 35, 6, 3, 36, 7, HA); box(6, 35, 6, 7, 36, 7, HA); box(3, 32, 6, 6, 32, 7, HA);
    }
  }
  function haare(i) {
    // unter Hut bzw. Helm nur das, was darunter herausschaut
    const h = L.hat, max = h === 1 || h === 7 ? 32 : h >= 2 && h <= 5 ? (h === 4 ? 39 : 41) : 99;
    const helm = max === 32;
    const H = (x0, y0, z0, x1, y1, z1, v = HA) => { for (let y = y0; y <= Math.min(y1, max); y++) box(x0, y, z0, x1, y, z1, v); };
    const kurz = (seite = 39) => {                                            // Grundform liegt am Kopf an
      if (helm) return;
      H(1, 43, -1, 8, 43, 6); H(1, 36, -1, 8, 42, -1); H(2, 35, -1, 7, 35, -1);
      H(1, seite, -1, 1, 42, 3); H(8, seite, -1, 8, 42, 3); H(1, 38, -1, 1, 38, 1); H(8, 38, -1, 8, 38, 1);
      H(1, 41, 4, 1, 42, 6); H(8, 41, 4, 8, 42, 6); H(2, 42, 6, 7, 42, 6);
    };
    if (i === 0) { kurz(); H(2, 44, 0, 7, 44, 5); H(2, 43, 7, 7, 43, 7); H(3, 42, 7, 5, 42, 7); H(1, 37, -2, 8, 42, -2); }
    if (i === 1) { kurz(); H(3, 44, -1, 8, 44, 6); H(4, 45, 1, 8, 45, 5); H(4, 42, 7, 8, 44, 7); H(6, 41, 7, 8, 41, 7); H(9, 40, 0, 9, 44, 5); H(1, 37, -2, 8, 43, -2); }
    if (i === 2) {                                                            // Locken: Kugel mit Löchern
      kurz();
      if (!helm) for (let y = 37; y <= Math.min(47, max); y++) for (let x = -2; x <= 11; x++) for (let z = -5; z <= 8; z++) {
        const r = Math.hypot((x - 4.5) / 6.3, (y - 41) / 6.2, (z - 1.6) / 6.6);
        if (r > 1 || (r > 0.86 && hash3(x, y, z) < 0.4) || (z > 5 && y < 42) || (z > 3 && y < 40) || get(x, y, z)) continue;
        set(x, y, z, hash3(z, x, y) < 0.25 ? HAD : HA);
      }
    }
    if (i === 3) {                                                            // Irokese: Seiten rasiert, Kamm in der Mitte
      const S = P(mix(L.skin, L.hairColor, 0.42), 0.1);
      if (!helm) { H(1, 38, -1, 1, 42, 3, S); H(8, 38, -1, 8, 42, 3, S); H(1, 36, -1, 8, 42, -1, S); H(2, 42, -1, 7, 42, 6, S); H(4, 37, -2, 5, 43, -1); H(4, 43, -2, 5, 45, 6); H(4, 46, -2, 5, 47, 4); H(4, 42, 7, 5, 45, 7); H(4, 40, -3, 5, 46, -3); }
    }
    if (i === 4) {                                                            // Lang: fällt über Schultern und Rücken
      kurz(); if (!helm) { H(1, 44, -1, 8, 44, 5); H(0, 33, -2, 0, 43, 1); H(9, 33, -2, 9, 43, 1); H(0, 40, 2, 0, 43, 5); H(9, 40, 2, 9, 43, 5); H(0, 33, 2, 0, 35, 3); H(9, 33, 2, 9, 35, 3); H(1, 42, 7, 3, 43, 7); H(6, 42, 7, 8, 43, 7); H(1, 41, 7, 1, 41, 7); H(8, 41, 7, 8, 41, 7); }
      H(0, 28, -3, 9, 43, -2); H(1, 26, -3, 8, 27, -2); H(1, 30, -4, 8, 41, -4, HAD);
    }
    if (i === 5) { kurz(); if (!helm) { H(1, 44, 0, 8, 44, 5); H(1, 37, -2, 8, 43, -2); } H(3, 39, -4, 6, 41, -3, HAD); H(3, 31, -6, 6, 40, -4); H(4, 28, -5, 5, 30, -4); }
    if (i === 6) { kurz(); H(1, 44, 0, 8, 44, 5); H(1, 37, -2, 8, 43, -2); H(3, 45, -1, 6, 47, 2); H(2, 45, 0, 7, 46, 1); H(4, 48, 0, 5, 48, 1); H(3, 45, -1, 6, 45, 2, HAD); }
    if (i === 7) { kurz(); if (!helm) { H(1, 44, -1, 8, 44, 5); H(0, 34, -2, 0, 43, 1); H(9, 34, -2, 9, 43, 1); H(0, 35, 2, 0, 43, 5); H(9, 35, 2, 9, 43, 5); H(1, 34, -2, 8, 43, -2); H(1, 41, 7, 8, 43, 7); H(1, 41, 6, 8, 42, 6); } }
    if (i === 8 && !helm) { const S = P(mix(L.skin, L.hairColor, 0.55), 0.14); H(1, 36, -1, 8, 42, -1, S); H(1, 39, -1, 1, 42, 3, S); H(8, 39, -1, 8, 42, 3, S); H(2, 42, 0, 7, 42, 6, S); H(1, 42, 0, 1, 42, 5, S); H(8, 42, 0, 8, 42, 5, S); }
  }
  function brille(i) {
    if (!i || L.hat === 1 || L.hat === 7) return;                             // unter dem Helm keine Brille
    const R = P([0, 0x111216, 0xd8b13a, 0x2a1a12, 0xf23fa0][i], 0), G = P([0, 0x1f2128, 0x4a5a3a, 0xbfe4f5, 0x33e0f0][i], 0);
    box(0, 39, 2, 0, 39, 7, R); box(9, 39, 2, 9, 39, 7, R);                   // Bügel über den Ohren
    if (i === 4) { box(1, 38, 7, 8, 40, 7, G); box(1, 40, 7, 8, 40, 7, R); box(4, 37, 8, 5, 37, 8, 0); return; }
    box(1, 39, 7, 8, 39, 7, R);
    for (const x of [1, 6]) {
      if (i === 1) { box(x, 38, 7, x + 2, 39, 7, G); box(x, 40, 7, x + 2, 40, 7, R); }
      if (i === 2) { box(x, 37, 7, x + 2, 39, 7, G); box(x, 40, 7, x + 2, 40, 7, R); set(x === 1 ? 1 : 8, 37, 7, 0); }
      if (i === 3) { box(x, 37, 7, x + 2, 40, 7, R); set(x + 1, 38, 7, 0); set(x + 1, 39, 7, 0); set(x === 1 ? 3 : 6, 38, 7, 0); set(x === 1 ? 3 : 6, 39, 7, 0); }
    }
    if (i === 3) { box(4, 37, 7, 5, 38, 7, SKD); }
  }
  // Helmschale: rundliche Form um den Kopf; in der Sichtöffnung bleibt das Gesicht frei (davor das Visier)
  function helmForm(x, y, z) { return y >= 33 && Math.abs((x - 4.5) / 6.1) ** 2.7 + Math.abs((y - 39.2) / 7) ** 2.7 + Math.abs((z - 2.6) / 6.7) ** 2.7 <= 1; }
  function sicht(x, y, z) { return y >= 37 && y <= 40 && z >= 4; }
  function hut(i) {
    if (i === 1 || i === 7) {
      const C = P(i === 1 ? 0xf6f6f4 : 0x1a1b1f, 0.01), S = P(i === 1 ? 0xd9dbdd : 0xd3222a, 0), R = P(0x17181b, 0);
      for (let y = 33; y <= 46; y++) for (let x = -2; x <= 11; x++) for (let z = -5; z <= 10; z++) {
        if (!helmForm(x, y, z)) continue;
        if (sicht(x, y, z)) { if (z >= 7 && !(x >= 4 && x <= 5 && z === 7 && y <= 38)) set(x, y, z, 0); continue; }
        const rand = z >= 4 && (y === 36 || y === 41);
        set(x, y, z, rand ? R : y === 33 ? R : i === 7 && x >= 4 && x <= 5 && y > 41 ? S : C);
      }
      for (const x of [-1, 10]) { box(x, 38, 3, x, 39, 3, P(0x8a9098, 0)); }  // Visierschrauben
      box(3, 34, 8, 6, 34, 8, R);                                             // Lüftung am Kinn
      if (i === 1) { box(4, 44, 6, 5, 44, 6, S); }
    }
    if (i === 2 || i === 3) {                                                 // Cappy: Schirm vorn bzw. hinten
      const C = P(i === 2 ? 0xd3222a : 0x24262c, 0.04), D = P(i === 2 ? 0x9c141b : 0x3a3d46, 0.02);
      box(0, 42, -1, 9, 43, 6, C); box(1, 42, -2, 8, 43, -2, C); box(1, 44, -1, 8, 44, 6, C); box(2, 45, 0, 7, 45, 5, C); set(4, 46, 2, D); set(5, 46, 2, D); set(4, 46, 3, D); set(5, 46, 3, D);
      box(1, 42, 7, 8, 43, 7, C);
      if (i === 2) { box(1, 42, 8, 8, 42, 10, D); box(2, 42, 11, 7, 42, 11, D); box(3, 43, 7, 6, 44, 7, WH); }
      else { box(1, 42, -5, 8, 42, -3, D); box(2, 42, -6, 7, 42, -6, D); box(3, 42, 7, 6, 43, 7, D); }
    }
    if (i === 4) {                                                            // Beanie mit Umschlag
      const C = P(0xd98a1f, 0.1), D = P(0xb36d12, 0.12);
      box(0, 40, -2, 9, 42, 6, D); box(1, 41, 7, 8, 42, 7, D); box(1, 40, -1, 8, 40, 5, D); box(0, 43, -1, 9, 44, 6, C); box(1, 45, -1, 8, 45, 5, C); box(2, 46, 0, 7, 46, 4, C); box(1, 43, 7, 8, 43, 7, C); box(1, 43, -2, 8, 44, -2, C);
      box(2, 40, 6, 7, 40, 6, D);
    }
    if (i === 5) {                                                            // Fischerhut: Krempe rundum
      const C = P(0xc9b98c, 0.05), D = P(0xa6966a, 0.03);
      box(0, 42, -2, 9, 45, 7, C); for (const x of [0, 9]) for (const z of [-2, 7]) box(x, 42, z, x, 45, z, 0); box(1, 46, -1, 8, 46, 6, C); box(0, 43, -1, 9, 43, 6, D); box(1, 43, 7, 8, 43, 7, D); box(1, 43, -2, 8, 43, -2, D);
      box(-2, 41, -3, 11, 41, -3, C); box(-2, 41, 8, 11, 41, 8, C); box(-2, 41, -3, -1, 41, 8, C); box(10, 41, -3, 11, 41, 8, C); box(-1, 42, -3, 10, 42, -3, C); box(-1, 42, 8, 10, 42, 8, C); box(-1, 42, -2, -1, 42, 7, C); box(10, 42, -2, 10, 42, 7, C);
      box(-1, 41, -4, 10, 41, -4, D); box(-1, 41, 9, 10, 41, 9, D); box(0, 41, -2, 0, 41, 7, C); box(9, 41, -2, 9, 41, 7, C); box(1, 41, 7, 8, 41, 7, C); box(1, 41, -2, 8, 41, -2, C);
    }
    if (i === 6) {                                                            // Kopfhörer: Bügel über die Haare, Muscheln auf den Ohren
      const C = P(0xe8e9ec, 0), D = P(0x23252b, 0), top = [44, 46, 47, 47, 45, 45, 48, 45, 43, 43][L.hair] ?? 45;
      box(-1, top, 2, 10, top, 3, D); box(-1, 39, 2, -1, top, 3, D); box(10, 39, 2, 10, top, 3, D);
      if (L.hair === 2) { box(-3, 39, 2, -2, top, 3, D); box(11, 39, 2, 12, top, 3, D); box(-3, top, 2, 12, top, 3, D); }
      const a = L.hair === 2 ? 2 : 0;
      box(-1 - a, 35, 1, 0, 39, 4, D); box(-2 - a, 36, 1, -2 - a, 38, 4, C); box(9, 35, 1, 10 + a, 39, 4, D); box(11 + a, 36, 1, 11 + a, 38, 4, C);
    }
  }
  function visier() {
    const v = new VoxGrid(22, 52, 22);
    for (let y = 37; y <= 40; y++) for (let x = -2; x <= 11; x++) for (let z = 4; z <= 10; z++)
      if (helmForm(x, y, z) && (!helmForm(x, y, z + 1) || !helmForm(x + (x > 4.5 ? 1 : -1), y, z)) && !get(x, y, z)) v.set(x + OX, y, z + OZ, 1);
    const geo = v.mesh([null, { color: 0x1a2430, jitter: 0 }], E, [-(5 + OX) * E, -BEIN_AB * E, -(3 + OZ) * E]).solid;
    const m = new THREE.Mesh(geo, VISIER); m.renderOrder = 2; return m;
  }
}

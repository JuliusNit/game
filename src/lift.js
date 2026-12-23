// Zwei-Säulen-Hebebühne in 24 Voxeln/m (wie die Garage): Säulen fest, Schlitten fährt hoch, vier Tragarme schwenken unter das Auto.
// setHeight(h): Oberkante der Gummiteller in m. setSwing(s): 0 = Arme eingeklappt (Auto kann durchfahren), 1 = unter dem Auto.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { FARBEN } from './garagenKatalog.js';

const V = 1 / 24;
const PAL = [, { color: 0x2f5d9e, jitter: 0.03 }, { color: 0x8d949b, jitter: 0.04 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0xd9b22b, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }];
const mesh = (g, off) => geometriesToGroup(g.mesh(PAL, V, off), { castShadow: true });

export function buildLift(W, { padZ = 1.0, height = 3.3 } = {}) {
  const group = new THREE.Group();
  const half = Math.ceil((W / 2 + 0.42) / V);               // Säulen-Innenkante in Voxeln von der Mitte
  const ny = Math.ceil(height / V);
  // Säulen (fest)
  const sg = new VoxGrid(half * 2 + 9, ny, 18), cz = 9;
  for (const sx of [-1, 1]) {
    const px0 = sx < 0 ? 0 : half * 2;
    sg.box(px0, 0, cz - 7, px0 + 8, 1, cz + 7, 3);              // Fußplatte 37 × 62 cm
    sg.box(px0 + 2, 2, cz - 3, px0 + 6, ny - 2, cz + 2, 1);      // Säule 21 × 25 cm
    sg.box(px0, ny - 1, cz - 4, px0 + 8, ny - 1, cz + 3, 1);     // Kopf
    sg.box(px0 + 3, 2, cz + 3, px0 + 5, ny - 2, cz + 3, 2);      // Führung (Stahl)
    sg.box(sx < 0 ? px0 + 8 : px0 - 1, 2, cz - 2, sx < 0 ? px0 + 9 : px0, 3, cz, 4); // gelbe Warnkante
  }
  group.add(mesh(sg, [-(half + 4.5) * V, 0, -cz * V]));
  // Schlitten + Arme je Seite (fahren hoch)
  const carriage = new THREE.Group(); group.add(carriage);
  const arms = [];
  const xs = (half - 3) * V;                                     // Drehpunkt der Arme an der Säulen-Innenseite
  for (const sx of [-1, 1]) {
    const cg = new VoxGrid(9, 6, 9);
    cg.box(0, 0, 0, 8, 5, 8, 2);
    const c = mesh(cg, [-4.5 * V, -6 * V, -4.5 * V]); c.position.x = sx * (half + 0.75) * V; carriage.add(c);
    for (const dz of [-1, 1]) {
      const tx = sx * (W / 2 - 0.22), tz = dz * padZ;            // Gummiteller unter dem Schweller
      const len = Math.hypot(tx - sx * xs, tz), n = Math.round(len / V);
      const ag = new VoxGrid(n + 2, 4, 5);
      ag.box(0, 0, 0, n + 1, 2, 4, 2);                           // Arm 12 × 21 cm
      ag.box(n - 2, 3, 0, n + 1, 3, 4, 5);                       // Gummiteller oben
      const pivot = new THREE.Group(); pivot.position.set(sx * xs, 0, 0);
      const m = mesh(ag, [-V, -4 * V, -2.5 * V]); pivot.add(m); carriage.add(pivot);
      const inYaw = Math.atan2(-tz, tx - sx * xs);               // Richtung zum Teller (lokale +x)
      const outYaw = Math.atan2(-dz, 0);                         // eingeklappt: parallel zum Auto, nach vorn/hinten
      arms.push({ pivot, inYaw, outYaw });
    }
  }
  const api = {
    group, W, fest: [-1, 1].map((q) => [q * (half * V + 0.19), 0, 0.19, 0.3]),   // Standfläche der Säulen [x, z, halbe Breite, halbe Tiefe]
    setHeight(h) { carriage.position.y = h; },
    setSwing(s) { for (const a of arms) a.pivot.rotation.y = a.outYaw + (a.inYaw - a.outYaw) * s; },
  };
  api.setHeight(0.15); api.setSwing(1);
  return api;
}

// ---------- Hebebühnen-Stufen 1–5 (garagenKatalog.js) ----------
// Alle liefern { group, W, id, max, wheels, setHeight(h), setSwing(s) }. wheels = Auto steht mit den Rädern auf Schienen (h = Schienenoberkante),
// sonst hält die Bühne die Karosserie an der Unterkante. Teile unter y = 0 stecken im Boden und sind nicht zu sehen.
const P2 = [, { color: 0xb92f2f, jitter: 0.03 }, { color: 0x8d949b, jitter: 0.04 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0xd9b22b, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }, { color: 0xc9d0d6, jitter: 0.02 }, { color: 0x2f5d9e, jitter: 0.03 }];
const vx = (m) => Math.max(1, Math.round(m / V));
// Quader-Liste [x0, y0, z0, x1, y1, z1, farbe] in m → Voxel-Gruppe
function teil(list) {
  const lo = [0, 1, 2].map((k) => Math.min(...list.map((b) => b[k]))), hi = [0, 1, 2].map((k) => Math.max(...list.map((b) => b[k + 3])));
  const g = new VoxGrid(vx(hi[0] - lo[0]) + 1, vx(hi[1] - lo[1]) + 1, vx(hi[2] - lo[2]) + 1), I = (v, k) => Math.round((v - lo[k]) / V);
  for (const b of list) g.box(I(b[0], 0), I(b[1], 1), I(b[2], 2), Math.max(I(b[0], 0), I(b[3], 0) - 1), Math.max(I(b[1], 1), I(b[4], 1) - 1), Math.max(I(b[2], 2), I(b[5], 2) - 1), b[6]);
  return geometriesToGroup(g.mesh(P2, V, lo), { castShadow: true });
}

export function buildStage(it, W, H = 4) {
  // Lackfarbe des Objekts (garagenKatalog.js) nur für diesen Aufbau in die Paletten setzen
  const a = PAL[1], b = P2[1], c = P2[7], f = FARBEN[it.farbe]; if (f) { PAL[1] = { ...a, color: f[1] }; P2[1] = { ...b, color: f[1] }; P2[7] = { ...c, color: f[1] }; }
  try { return buildStage0(it, W, H); } finally { PAL[1] = a; P2[1] = b; P2[7] = c; }
}
function buildStage0(it, W, H) {
  const group = new THREE.Group(), max = Math.min(it.hub, H - 1.75), auf = new THREE.Group();
  let api;
  if (it.stufe === 3) api = buildLift(W, { height: Math.min(3.3, H - 0.08) });
  else if (it.stufe === 1) {
    // Vier Unterstellböcke (Dreibein + Zahnstange, fährt aus) und ein roter Rangierwagenheber daneben
    const boecke = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const fuss = new THREE.Group(), x = sx * (W / 2 - 0.2), z = sz * 0.95;
      fuss.add(teil([[-0.15, 0, -0.15, 0.15, 0.04, 0.15, 3], [-0.09, 0.04, -0.09, 0.09, 0.09, 0.09, 1]]));
      const st = teil([[-0.045, -0.46, -0.045, 0.045, -0.04, 0.045, 2], [-0.09, -0.05, -0.05, 0.09, 0, 0.05, 1]]); st.userData.h = 1; fuss.add(st);
      const kegel = teil([[-0.13, 0, -0.13, 0.13, 0.08, 0.13, 1], [-0.09, 0.08, -0.09, 0.09, 0.2, 0.09, 1]]); fuss.add(kegel);
      fuss.position.set(x, 0, z); group.add(fuss); boecke.push({ fuss, st, kegel, x, sx });
    }
    const wh = teil([[-0.16, 0.04, -0.35, 0.16, 0.14, 0.35, 1], [-0.2, 0, -0.33, -0.12, 0.08, -0.25, 5], [0.12, 0, -0.33, 0.2, 0.08, -0.25, 5], [-0.2, 0, 0.25, -0.12, 0.08, 0.33, 5], [0.12, 0, 0.25, 0.2, 0.08, 0.33, 5], [-0.08, 0.14, -0.33, 0.08, 0.18, -0.17, 5], [-0.03, 0.14, 0.27, 0.03, 0.95, 0.33, 2], [-0.12, 0.93, 0.27, 0.12, 0.99, 0.33, 5]]);
    wh.position.set(-(W / 2 + 0.3), 0, 1.9); group.add(wh);
    let s0 = 1, h0 = 0.1; const lage = () => { for (const b of boecke) { b.fuss.position.x = b.x + b.sx * (1 - s0) * 0.42; b.st.position.y = Math.max(0.1, h0); b.kegel.visible = h0 > 0.24; } };
    api = { fest: [[-(W / 2 + 0.3), 1.9, 0.2, 0.35]], setHeight(h) { h0 = h; lage(); }, setSwing(s) { s0 = s; lage(); } };
  } else if (it.stufe === 2) {
    // Scherenbühne: zwei Plattformen unter den Schwellern, je zwei gekreuzte Scherenarme
    const L = 1.7, arme = [];
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 - 0.38);
      group.add(at(teil([[-0.24, 0, -0.95, 0.24, 0.04, 0.95, 3], [-0.24, 0.04, -0.95, -0.2, 0.06, 0.95, 4], [0.2, 0.04, -0.95, 0.24, 0.06, 0.95, 4]]), x, 0, 0));
      auf.add(at(teil([[-0.24, -0.08, -0.9, 0.24, -0.03, 0.9, 7], [-0.22, -0.04, -0.85, 0.22, 0, -0.6, 5], [-0.22, -0.04, 0.6, 0.22, 0, 0.85, 5]]), x, 0, 0));
      for (const q of [-1, 1]) { const a = teil([[-0.03, -0.035, -L / 2, 0.03, 0.035, L / 2, 2]]); a.position.x = x + q * 0.08; group.add(a); arme.push({ a, q }); }
    }
    group.add(teil([[-(W / 2 - 0.5), 0, 0.8, W / 2 - 0.5, 0.04, 0.88, 3]]));   // Verbindungsrohr
    group.add(auf);
    api = { setHeight(h) { auf.position.y = h; const u = Math.max(0, h - 0.12), w = Math.asin(Math.min(0.95, u / L)); for (const { a, q } of arme) { a.position.y = 0.05 + u / 2; a.rotation.x = q * w; a.visible = h > 0.16; } }, setSwing() {} };
  } else if (it.stufe === 4) {
    // Vier Säulen, zwei Querträger, zwei Fahrschienen mit Auffahrrampen; das Auto steht auf den Rädern
    const px = Math.min(1.72, W / 2 + 0.62), pz = 2.6, hoch = Math.min(2.3, H - 0.1), ein = px - 0.1, sp = W / 2 - 0.17;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) group.add(at(teil([[-0.15, 0, -0.15, 0.15, 0.04, 0.15, 3], [-0.08, 0.04, -0.08, 0.08, hoch, 0.08, 7], [-0.1, hoch - 0.05, -0.1, 0.1, hoch, 0.1, 4]]), sx * px, 0, sz * pz));
    for (const sz of [-1, 1]) auf.add(at(teil([[-ein, -0.13, -0.07, ein, -0.04, 0.07, 7]]), 0, 0, sz * pz));
    for (const sx of [-1, 1]) {
      auf.add(at(teil([[-0.25, -0.09, -2.7, 0.25, 0, 2.7, 2], [-0.25, 0, -2.7, -0.21, 0.04, 2.7, 4], [0.21, 0, -2.7, 0.25, 0.04, 2.7, 4], [-0.21, 0, 2.6, 0.21, 0.1, 2.7, 4]]), sx * sp, 0, 0));
      auf.add(at(teil([[-0.22, -0.09, -2.95, 0.22, -0.03, -2.7, 3], [-0.22, -0.12, -3, 0.22, -0.08, -2.85, 3]]), sx * sp, 0, 0));
    }
    group.add(auf);
    api = { wheels: true, fest: [[-px, -pz], [px, -pz], [-px, pz], [px, pz]].map(([x, z]) => [x, z, 0.15, 0.15]), setHeight(h) { auf.position.y = Math.max(0.13, h); }, setSwing() {} };
  } else {
    // Unterflur: zwei verchromte Stempel aus dem Boden, oben ein Träger mit vier Armen
    group.add(teil([[-1.05, 0, -0.35, 1.05, 0.03, 0.35, 3]]));
    for (const sx of [-1, 1]) {
      group.add(at(teil([[-0.18, 0.02, -0.18, 0.18, 0.045, 0.18, 4]]), sx * 0.55, 0, 0));
      auf.add(at(teil([[-0.1, -1.85, -0.1, 0.1, -0.12, 0.1, 6], [-0.12, -0.12, -0.75, 0.12, -0.05, 0.75, 7]]), sx * 0.55, 0, 0));
      for (const sz of [-1, 1]) auf.add(at(teil([[-0.3, -0.1, -0.09, 0.3, -0.04, 0.09, 2], [-0.1, -0.04, -0.09, 0.1, 0, 0.09, 5]]), sx * (W / 2 - 0.3), 0, sz * 0.75));
    }
    group.add(auf);
    api = { setHeight(h) { auf.position.y = h; }, setSwing() {} };
  }
  api = { group, W, wheels: false, ...api, id: it.id, max };
  api.setHeight(0.12); api.setSwing(1);
  return api;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }

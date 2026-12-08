// Innenräume (Bank, Tuning-Shop, Möbelhaus) mit fester Kamera + Spielfigur.
// Auflösung 0,25 m, Details (Figur, Auto) 0,125 m.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { WEAPONS, buildWeaponModel } from './weapons.js';

// Waffenladen: wo welche Waffe hängt bzw. liegt (Ursprung = Griff hinten unten, Lauf nach +x)
const GUN_SPOTS = {
  sniper: { p: [-4.3, 3.5, -4.68] }, rpg: { p: [-1.7, 3.4, -4.66] },
  sturm: { p: [-4.1, 2.55, -4.68] }, schrot: { p: [-2.6, 2.65, -4.68] }, mp: { p: [-0.9, 2.55, -4.68] },
  pistole: { p: [-2.85, 1.3, 0.15], tilt: true }, revolver: { p: [-1.85, 1.3, 0.15], tilt: true },
};

const S = 0.25, GX = 48, GY = 24, GZ = 40;
const OFF = [-GX / 2 * S, 0, -GZ / 2 * S];

// Spielfigur (0,125 m), für Innenräume und das Aussteigen in der Stadt
export function buildPerson({ shirt = 0x2e6fd8, pants = 0x2b2f36, hair = 0x3b2a1a, skin = 0xe0ac7e } = {}) {
  const pal = [];
  pal[1] = { color: skin, jitter: 0.03 }; pal[2] = { color: shirt, jitter: 0.05 }; pal[3] = { color: pants, jitter: 0.05 };
  pal[4] = { color: hair, jitter: 0.06 }; pal[5] = { color: 0x111111, jitter: 0 }; pal[6] = { color: 0xeeeeee, jitter: 0.02 };
  const body = new VoxGrid(6, 15, 4);
  body.box(1, 7, 0, 4, 11, 3, 2);     // Oberkörper
  body.box(1, 12, 0, 4, 14, 3, 1);    // Kopf
  body.box(1, 14, 0, 4, 14, 3, 4); body.box(1, 13, 0, 4, 13, 0, 4); // Haare
  body.set(2, 13, 3, 5); body.set(3, 13, 3, 5); // Augen
  const leg = new VoxGrid(2, 7, 2); leg.box(0, 1, 0, 1, 6, 1, 3); leg.box(0, 0, 0, 1, 0, 1, 6);
  const arm = new VoxGrid(1, 6, 2); arm.box(0, 1, 0, 0, 5, 1, 2); arm.box(0, 0, 0, 0, 0, 1, 1);
  const g = new THREE.Group();
  g.add(geometriesToGroup(body.mesh(pal, 0.125, [-3 * 0.125, 0, -2 * 0.125])));
  const parts = {};
  for (const [name, grid, x, y, piv] of [['legL', leg, -0.19, 0.875, [-1, -7, -1]], ['legR', leg, 0.06, 0.875, [-1, -7, -1]], ['armL', arm, -0.38, 1.4, [0, -6, -1]], ['armR', arm, 0.38 - 0.125, 1.4, [0, -6, -1]]]) {
    const p = new THREE.Group(); p.position.set(x + 0.0625, y, 0);
    p.add(geometriesToGroup(grid.mesh(pal, 0.125, [piv[0] * 0.125 + 0.0625 * (name.startsWith('leg') ? 1 : 0), piv[1] * 0.125, piv[2] * 0.125])));
    g.add(p); parts[name] = p;
  }
  g.userData.parts = parts;
  return g;
}
export function animatePerson(p, t, walking) {
  const a = walking ? Math.sin(t * 9) * 0.6 : 0;
  const P = p.userData.parts;
  P.legL.rotation.x = a; P.legR.rotation.x = -a; P.armL.rotation.x = -a * 0.8; P.armR.rotation.x = a * 0.8;
}

export class Interior {
  constructor(kind) {
    this.kind = kind;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0f12);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    this.camera.position.set(0, 4.4, 10.5);
    this.camera.lookAt(0, 1.3, -0.5);
    this.time = 0;
    this.build();
    this.person = buildPerson();
    this.person.position.set(...({ bank: [-1.2, 0, 1.6], tuning: [2.6, 0, 1.4], moebel: [2.4, 0, 1.8], autohaus: [3.2, 0, 1.8], waffen: [2.6, 0, 2.2] }[kind]));
    this.person.rotation.y = Math.PI;
    this.scene.add(this.person);
    this.camHome = { pos: this.camera.position.clone(), look: new THREE.Vector3(0, 1.3, -0.5) };
    this.camLook = this.camHome.look.clone();
    if (kind === 'waffen') {
      // näher an Tresen und Waffenwand
      this.camHome = { pos: new THREE.Vector3(-0.8, 3.5, 7.6), look: new THREE.Vector3(-0.8, 1.9, -1.5) };
      this.camera.position.copy(this.camHome.pos); this.camLook.copy(this.camHome.look); this.camera.lookAt(this.camLook);
      this.buildGunShop();
    }
    if (kind === 'tuning') this.buildLiftStage();
  }

  // ---------- Tuning-Shop: Auto steht frei auf einer hochgefahrenen Hebebühne, mit dem Finger drehbar ----------
  buildLiftStage() {
    this.room.visible = false;          // Auto steht frei, nicht im Raum
    this.person.visible = false;
    this.scene.background = new THREE.Color(0x15181c);
    // Hallenboden als Pixel-Textur (16 px/m): Beton mit Fugen und gelber Markierung um die Bühne
    const M = 24, PX = 16, cv = document.createElement('canvas'); cv.width = cv.height = M * PX;
    const cx = cv.getContext('2d');
    for (let y = 0; y < M * PX; y++) for (let x = 0; x < M * PX; x++) {
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0, v = 52 + (n % 9);
      cx.fillStyle = `rgb(${v},${v + 2},${v + 5})`; cx.fillRect(x, y, 1, 1);
    }
    cx.fillStyle = '#2a2d31';
    for (let i = 0; i <= M; i += 3) { cx.fillRect(i * PX, 0, 1, M * PX); cx.fillRect(0, i * PX, M * PX, 1); }
    cx.fillStyle = '#d9b22b';
    const h = M * PX / 2, bx = 2.2 * PX, bz = 3.4 * PX;
    for (let i = -bx; i <= bx; i++) if (((i + bx) >> 3) % 2 === 0) { cx.fillRect(h + i, h - bz, 1, 2); cx.fillRect(h + i, h + bz - 1, 1, 2); }
    for (let i = -bz; i <= bz; i++) if (((i + bz) >> 3) % 2 === 0) { cx.fillRect(h - bx, h + i, 2, 1); cx.fillRect(h + bx - 1, h + i, 2, 1); }
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(M, M), new THREE.MeshLambertMaterial({ map: tex }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.002, 0); floor.receiveShadow = true;
    this.scene.add(floor);
    // Licht von oben und schräg vorn, damit das Auto von allen Seiten gut aussieht
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-4, 9, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.8); rim.position.set(5, 6, -6); this.scene.add(rim);
    const under = new THREE.PointLight(0xffffff, 6, 6, 1.5); under.position.set(0, 0.4, 0); this.scene.add(under);
    this.lift = new THREE.Group(); this.scene.add(this.lift);
    this.LIFT_H = 1.75;                 // Oberkante der Tragarme (Unterkante Schweller)
    this.orbit = { yaw: -0.65, pitch: 0.28, dist: 6.2, target: new THREE.Vector3(0, this.LIFT_H + 0.45, 0) };
    this.idleT = 0;
  }

  // Zwei-Säulen-Hebebühne passend zur Wagenbreite, 16 Voxel/m
  buildLift(W, L) {
    this.lift.clear();
    const V = 0.0625, H = this.LIFT_H;
    const half = Math.ceil((W / 2 + 0.42) / V), nx = half * 2 + 6, ny = Math.ceil(3.3 / V), nz = 40;
    const g = new VoxGrid(nx, ny, nz);
    const pal = [, { color: 0x2f5d9e, jitter: 0.03 }, { color: 0x8d949b, jitter: 0.04 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0xd9b22b, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }];
    const cz = nz / 2, yA = Math.round(H / V);
    for (const sx of [-1, 1]) {
      const px0 = sx < 0 ? 0 : nx - 6;
      g.box(px0, 0, cz - 5, px0 + 5, 0, cz + 4, 3);                  // Fußplatte
      g.box(px0 + 1, 1, cz - 2, px0 + 4, ny - 2, cz + 1, 1);          // Säule
      g.box(px0, ny - 1, cz - 3, px0 + 5, ny - 1, cz + 2, 1);          // Kopf
      g.box(px0 + 2, 1, cz + 2, px0 + 3, ny - 2, cz + 2, 2);          // Führung (Stahl)
      g.box(px0, yA - 4, cz - 3, px0 + 5, yA - 1, cz + 2, 2);          // Schlitten, hochgefahren
      // zwei Tragarme je Seite vom Schlitten schräg nach vorn/hinten unter die Aufnahmepunkte am Schweller, Gummiteller oben
      const xs = sx < 0 ? px0 + 5 : px0, xp = Math.round(nx / 2 + sx * ((W / 2 - 0.22) / V));
      for (const dz of [-1, 1]) {
        const zp = cz + dz * 16, n = Math.max(Math.abs(xp - xs), Math.abs(zp - cz));
        for (let i = 0; i <= n; i++) { const x = Math.round(xs + (xp - xs) * i / n), z = Math.round(cz + (zp - cz) * i / n); g.box(x - 1, yA - 2, z - 1, x + 1, yA - 1, z + 1, 2); }
        g.box(xp - 1, yA, zp - 1, xp + 1, yA, zp + 1, 5);
      }
      g.box(sx < 0 ? px0 + 5 : px0 - 1, 1, cz - 1, sx < 0 ? px0 + 6 : px0, 2, cz, 4);  // gelbe Warnkante unten
    }
    const m = geometriesToGroup(g.mesh(pal, V, [-nx / 2 * V, 0, -cz * V]), { castShadow: true });
    this.lift.add(m);
  }

  // Finger/Maus: drehen (dx, dy in Pixeln), Zoom (Faktor)
  orbitBy(dx, dy) {
    const o = this.orbit; if (!o) return;
    o.yaw -= dx * 0.008; o.pitch = Math.max(-1.2, Math.min(1.45, o.pitch + dy * 0.006));
    this.idleT = 0;
  }
  zoomBy(f) { const o = this.orbit; if (!o) return; o.dist = Math.max(3.2, Math.min(12, o.dist * f)); this.idleT = 0; }
  updateOrbit(dt) {
    const o = this.orbit;
    this.idleT += dt;
    if (this.idleT > 6) o.yaw += dt * 0.12;                              // nach einer Weile langsam weiterdrehen
    // Kamera nie unter den Boden: Abstand passt sich beim Blick von unten an
    const sp = Math.sin(o.pitch), cp = Math.cos(o.pitch);
    let d = o.dist;
    if (sp < 0) d = Math.min(d, (o.target.y - 0.25) / -sp);
    this.camera.position.set(o.target.x + Math.sin(o.yaw) * cp * d, o.target.y + sp * d, o.target.z + Math.cos(o.yaw) * cp * d);
    this.camera.lookAt(o.target);
  }

  // ---------- Waffenladen: Verkäufer, Waffen an der Wand und im Tresen ----------
  buildGunShop() {
    this.seller = buildPerson({ shirt: 0x4a5530, pants: 0x2b2f36, hair: 0x1a1410, skin: 0xc68a5e });
    this.seller.position.set(0.4, 0, -1.3);
    this.scene.add(this.seller);
    // Ständer für die Kurzwaffen im Tresen (1/16 m)
    const st = new VoxGrid(6, 2, 3); st.box(0, 0, 0, 5, 0, 2, 1); st.box(1, 1, 1, 4, 1, 1, 1);
    const stGeo = st.mesh([, { color: 0x141517, jitter: 0.03 }], 1 / 16, [-0.5 / 16, -2 / 16, -1.5 / 16]);
    this.guns = [];
    for (const w of WEAPONS) {
      const sp = GUN_SPOTS[w.id];
      const holder = new THREE.Group();
      holder.position.set(...sp.p);
      const m = buildWeaponModel(w.id);
      holder.add(m);
      if (sp.tilt) { holder.rotation.x = -0.9; const s2 = geometriesToGroup(stGeo); s2.rotation.x = 0.9; holder.add(s2); }
      // unsichtbare, größere Klickfläche (kleine Waffen sind sonst schwer zu treffen)
      const hit = new THREE.Mesh(new THREE.BoxGeometry(m.userData.L + 0.2, m.userData.H + 0.25, 0.3), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      hit.position.set(m.userData.L / 2, m.userData.H / 2, 0);
      hit.userData.gunId = w.id;
      holder.add(hit);
      this.scene.add(holder);
      this.guns.push({ id: w.id, holder, model: m, hit, home: holder.position.clone(), homeRot: holder.rotation.clone(), L: m.userData.L, H: m.userData.H });
    }
    // Spot für die ausgewählte Waffe
    this.gunSpot = new THREE.SpotLight(0xfff4e0, 0, 6, 0.45, 0.5, 1);
    this.scene.add(this.gunSpot, this.gunSpot.target);
    this.focus = null;
    this.ray = new THREE.Raycaster();
  }

  // Klick in den Raum: welche Waffe? (ndc = -1..1)
  pick(nx, ny) {
    if (!this.guns) return null;
    this.ray.setFromCamera({ x: nx, y: ny }, this.camera);
    const hits = this.ray.intersectObjects(this.guns.map((g) => g.hit), false);
    return hits.length ? hits[0].object.userData.gunId : null;
  }

  // Waffe groß ansehen (Kamera fährt hin) oder null = zurück zur Totalen
  setFocus(id) {
    if (!this.guns) return;
    this.focus = this.guns.find((g) => g.id === id) || null;
  }

  build() {
    const k = this.kind;
    const pal = [];
    const set = (id, color, extra = {}) => (pal[id] = { color, ...extra });
    set(1, 0xe9e4d8, { jitter: 0.03 }); set(2, 0xb9b4a8, { jitter: 0.03 });     // Marmor hell/dunkel
    set(3, 0xe8dcc0, { jitter: 0.03 });                                           // Wand creme
    set(4, 0x6b4426, { jitter: 0.06 }); set(5, 0x8a5a34, { jitter: 0.06 });     // Holz dunkel/hell
    set(6, 0xa8d8ff, { jitter: 0.02, group: 'water' });                          // Glas
    set(7, 0x9da3a8, { jitter: 0.05 }); set(8, 0x5e6368, { jitter: 0.05 });     // Stahl hell/dunkel
    set(9, 0x27ae60, { group: 'glow', jitter: 0 });                              // grünes Logo
    set(10, 0xfff3d6, { group: 'glow', jitter: 0 });                             // Deckenlicht
    set(11, 0x3f8a2e, { jitter: 0.2 }); set(12, 0x8a4b2a, { jitter: 0.05 });    // Pflanze, Topf
    set(13, 0xc0392b, { jitter: 0.04 }); set(14, 0xd4af37, { jitter: 0.04 });   // rot, gold
    set(15, 0x23262b, { jitter: 0.03 }); set(16, 0xf1c40f, { jitter: 0.02 });   // Epoxid dunkel, gelb
    set(17, 0x3a3d42, { jitter: 0.03 }); set(18, 0xe74c3c, { group: 'glow', jitter: 0 }); // Paneel, Neon rot
    set(19, 0x151515, { jitter: 0.06 }); set(20, 0xc4c8ce, { jitter: 0.04 });   // Reifen, Chrom
    set(21, 0x2e6fd8, { jitter: 0.04 }); set(22, 0xe67e22, { jitter: 0.04 });   // blau, orange
    set(23, 0xb98a5a, { jitter: 0.08 }); set(24, 0xf4efe6, { jitter: 0.03 });   // Parkett, Wand warmweiß
    set(25, 0x7f8c8d, { jitter: 0.05 }); set(26, 0x8e44ad, { jitter: 0.04 });   // Sofa grau, lila
    set(27, 0x16a085, { jitter: 0.04 }); set(28, 0xfff1b8, { group: 'glow', jitter: 0 }); // petrol, Lampenschirm
    set(29, 0x6d4c8a, { jitter: 0.05 }); set(30, 0x2c3e50, { jitter: 0.05 });
    set(31, 0x4b4f45, { jitter: 0.04 }); set(32, 0x24261f, { jitter: 0.03 });   // Lochwand, Löcher
    set(33, 0x1f3a2a, { jitter: 0.05 }); set(34, 0x3c5a2a, { jitter: 0.06 });   // Filz, Munitionskisten
    set(35, 0xe8e2d0, { jitter: 0.03 }); set(36, 0x151515, { jitter: 0.02 });   // Zielscheibe hell/schwarz

    const g = new VoxGrid(GX, GY, GZ);
    const floor = (fn) => { for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) g.set(x, 0, z, fn(x, z)); };
    const walls = (fn) => {
      for (let y = 1; y < GY; y++) {
        for (let x = 0; x < GX; x++) g.set(x, y, 0, fn(x, y, 'b'));
        for (let z = 0; z < GZ; z++) { g.set(0, y, z, fn(z, y, 'l')); g.set(GX - 1, y, z, fn(z, y, 'r')); }
      }
      for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) g.set(x, GY - 1, z, 17);
    };
    const ceilingLights = (id) => { for (let x = 8; x < GX - 8; x += 10) for (const z of [8, 20, 32]) g.box(x, GY - 2, z, x + 3, GY - 2, z + 1, id); };
    const plant = (x, z) => { g.box(x, 1, z, x + 2, 3, z + 2, 12); for (let y = 4; y < 10; y++) for (let dx = -1; dx <= 3; dx++) for (let dz = -1; dz <= 3; dz++) if (hash3(x + dx, y, z + dz) < 0.55 - (y - 4) * 0.06) g.set(x + dx, y, z + dz, 11); };

    if (k === 'bank') {
      floor((x, z) => (((x >> 1) + (z >> 1)) % 2 ? 1 : 2));
      walls((a, y) => (y <= 4 ? (y === 4 ? 5 : 4) : 3));
      ceilingLights(10);
      // Schalter mit Glas
      g.box(4, 1, 14, 43, 4, 16, 4); g.box(4, 5, 14, 43, 5, 16, 1);
      for (let x = 4; x <= 43; x++) for (let y = 6; y <= 12; y++) g.set(x, y, 15, x % 8 === 4 ? 8 : 6);
      g.box(4, 13, 14, 43, 13, 16, 8);
      // Tresortür
      for (let x = 26; x < 46; x++) for (let y = 1; y < 20; y++) { const d = Math.hypot(x + 0.5 - 36, y + 0.5 - 10); if (d < 8) g.set(x, y, 1, d > 7 ? 8 : 7); }
      for (let i = -4; i <= 4; i++) { g.set(36 + i, 10, 2, 20); g.set(36, 10 + i, 2, 20); }
      g.box(35, 9, 2, 37, 11, 3, 14);
      // Logo
      for (let x = 6; x < 18; x++) for (let y = 13; y < 21; y++) { const e = (x === 7 || y === 13 || y === 20 || (y === 16 && x < 15) || (y === 17 && x < 15)); if (e) g.set(x, y, 1, 9); }
      // Geldautomat
      g.box(1, 1, 24, 3, 8, 28, 8); g.box(1, 5, 25, 1, 7, 27, 9);
      // Absperrung
      for (const x of [10, 18, 26]) { g.box(x, 1, 24, x, 4, 24, 14); }
      g.box(10, 4, 24, 26, 4, 24, 13);
      plant(2, 2); plant(43, 34); plant(2, 34);
    } else if (k === 'tuning') {
      floor((x, z) => (x === 2 || x === GX - 3 || z === 2 || z === 22) ? 16 : 15);
      walls((a, y) => (y === 9 ? 18 : y < 9 ? 17 : (a % 6 === 0 ? 17 : 8)));
      ceilingLights(10);
      // Regale an der Rückwand mit Reifen, Felgen, Auspuff, Turbos
      for (const sy of [1, 7, 13]) g.box(2, sy, 1, 45, sy, 5, 8);
      for (const x of [2, 15, 30, 45]) g.box(x, 1, 1, x, 18, 5, 7);
      for (let x = 4; x < 14; x += 3) { for (let y = 2; y < 6; y++) for (let z = 2; z < 5; z++) { const d = Math.hypot(y + 0.5 - 4, z + 0.5 - 3.5); g.set(x, y, z, d < 1.2 ? (x % 2 ? 14 : 20) : 19); g.set(x + 1, y, z, d < 1.2 ? 20 : 19); } }
      for (let x = 17; x < 29; x += 4) { g.box(x, 8, 2, x + 2, 10, 4, x % 8 === 1 ? 21 : 22); g.box(x + 1, 11, 3, x + 1, 11, 3, 20); }
      for (let y = 14; y < 18; y += 2) g.box(32, y, 3, 44, y, 3, 20);
      for (let x = 4; x < 14; x += 4) { g.box(x, 8, 2, x + 2, 10, 4, 20); g.set(x + 1, 9, 5, 19); }
      // Theke rechts
      g.box(36, 1, 24, 46, 4, 27, 17); g.box(36, 5, 24, 46, 5, 27, 13);
      g.box(40, 6, 25, 42, 8, 26, 15); // Kasse
      // Neon-Schriftzug
      for (let x = 18; x < 30; x++) if (x % 2 === 0) g.set(x, 20, 1, 18);
      // Hebebühne-Platte
      g.box(6, 1, 12, 26, 1, 30, 8);
      plant(44, 34);
    } else if (k === 'autohaus') {
      floor((x, z) => (Math.hypot(x + 0.5 - 18, z + 0.5 - 20) < 9.5 ? (Math.hypot(x + 0.5 - 18, z + 0.5 - 20) > 8.6 ? 20 : 15) : ((x >> 2) + (z >> 2)) % 2 ? 1 : 24));
      walls((a, y, side) => (side === 'b' ? (y < 15 && a > 2 && a < GX - 3 && a % 8 ? 30 : 24) : y === 1 ? 17 : 24));
      ceilingLights(10);
      // Drehteller in der Mitte (Plattform)
      for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) if (Math.hypot(x + 0.5 - 18, z + 0.5 - 20) < 8.6) g.set(x, 1, z, 17);
      // zwei kleine Podeste mit Pflanzen, Theke, Logo
      g.box(36, 1, 24, 46, 4, 28, 24); g.box(36, 5, 24, 46, 5, 28, 26);
      g.box(40, 6, 25, 42, 8, 26, 15);
      for (let x = 30; x < 44; x++) for (let y = 14; y < 20; y++) { const e = (y === 14 || y === 19 || x === 30 || x === 43); if (e && (x + y) % 2 === 0) g.set(x, y, 1, 18); }
      for (let x = 32; x < 42; x++) g.set(x, 17, 1, 26);
      // Reifenstapel + Ölfässer als Deko
      for (const [x, z] of [[40, 4], [43, 4]]) for (let y = 1; y < 7; y++) for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) g.set(x + dx, y, z + dz, y % 2 ? 19 : 20);
      plant(2, 34); plant(2, 4); plant(44, 34);
    } else if (k === 'waffen') {
      // dunkle Fliesen, Lochwand hinten, Betonwände mit rotem Streifen
      floor((x, z) => (((x >> 1) + (z >> 1)) % 2 ? 15 : 17));
      walls((a, y, side) => (side === 'b' ? (y > 18 ? 17 : y === 18 ? 18 : (a % 2 === 0 && y % 2 === 0 ? 32 : 31)) : y === 4 ? 13 : y < 4 ? 8 : 7));
      ceilingLights(10);
      // Tresen quer durch den Raum: Holz, oben grüner Filz, Kurzwaffen-Vitrine mit Stahlrahmen
      g.box(8, 1, 19, 35, 3, 22, 4); g.box(8, 4, 19, 35, 4, 22, 5);
      g.box(11, 4, 19, 22, 4, 22, 33);
      for (let x = 11; x <= 22; x++) { g.set(x, 4, 19, 8); g.set(x, 4, 22, 8); }
      for (const x of [11, 22]) for (let z = 19; z <= 22; z++) g.set(x, 4, z, 8);
      g.box(29, 5, 20, 31, 7, 21, 15); g.set(30, 7, 20, 9); // Kasse mit grüner Anzeige
      // Schießscheibe rechts an der Lochwand
      for (let x = 34; x < 44; x++) for (let y = 9; y < 19; y++) { const d = Math.hypot(x + 0.5 - 39, y + 0.5 - 14); g.set(x, y, 1, d < 1.2 ? 13 : d < 4.6 ? (Math.floor(d) % 2 ? 36 : 35) : 35); }
      // Munitionsregal links an der Seitenwand
      for (const sy of [2, 6, 10, 14]) g.box(1, sy, 6, 3, sy, 16, 8);
      for (const sy of [2, 6, 10]) for (let z = 6; z < 16; z += 2) g.box(1, sy + 1, z, 2, sy + 2, z + 1, (z + sy) % 4 ? 34 : 16);
      // Neon-Schriftzug „WAFFEN“ angedeutet (rote Striche) über der Wand
      for (let x = 12; x < 36; x++) if (x % 3) g.set(x, 20, 1, 18);
      // Fußmatte und Pflanze
      g.box(36, 1, 33, 44, 1, 38, 30);
      plant(44, 24);
    } else { // moebel
      floor((x, z) => ((x + (z >> 2) * 3) % 6 === 0 ? 4 : 23));
      walls((a, y) => (y === 1 ? 5 : 24));
      ceilingLights(10);
      // Teppich + Sofa grau + Couchtisch
      g.box(6, 1, 14, 22, 1, 26, 26);
      g.box(6, 1, 8, 22, 3, 11, 25); g.box(6, 4, 8, 22, 6, 9, 25); g.box(6, 4, 8, 7, 4, 11, 25); g.box(21, 4, 8, 22, 4, 11, 25);
      g.box(10, 2, 17, 18, 3, 21, 5);
      // Sessel petrol + Stehlampe
      g.box(26, 1, 10, 31, 3, 15, 27); g.box(26, 4, 10, 31, 7, 11, 27);
      g.box(34, 1, 10, 34, 12, 10, 8); g.box(32, 13, 8, 36, 15, 12, 28);
      // Regal mit Deko
      g.box(38, 1, 1, 46, 16, 4, 5);
      for (let y = 4; y < 16; y += 4) for (let x = 39; x < 46; x += 2) g.set(x, y + 1, 3, [13, 21, 16, 26][(x + y) % 4]);
      // Bett/zweites Sofa lila hinten
      g.box(4, 1, 1, 20, 3, 6, 29); g.box(4, 4, 1, 20, 7, 2, 29);
      // Preisschilder
      for (const [x, z] of [[14, 12], [28, 16], [12, 7]]) g.set(x, 4, z, 16);
      // Theke
      g.box(36, 1, 26, 46, 4, 29, 5); g.box(36, 5, 26, 46, 5, 29, 24);
      plant(2, 34); plant(26, 2);
    }
    const room = geometriesToGroup(g.mesh(pal, S, OFF), { castShadow: false });
    this.room = room;
    this.scene.add(room);
    const lightCol = k === 'tuning' ? 0xf2f7ff : 0xfff1dc;
    const p1 = new THREE.PointLight(lightCol, 30, 24, 1.2); p1.position.set(0, 5, 2); this.scene.add(p1);
    const p2 = new THREE.PointLight(lightCol, 14, 18, 1.2); p2.position.set(0, 5, -3); this.scene.add(p2);
    if (k === 'tuning' || k === 'waffen') { const n = new THREE.PointLight(0xff3030, 6, 10, 1.5); n.position.set(0, 4.5, -4); this.scene.add(n); }
    if (k === 'waffen') { const w = new THREE.PointLight(0xfff1dc, 14, 9, 1.2); w.position.set(-1, 3.5, -2.5); this.scene.add(w); }
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.6));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    if (k === 'autohaus') { const sp = new THREE.SpotLight(0xffffff, 60, 20, 0.6, 0.5, 1); sp.position.set(-1.5, 5.5, 3); sp.target.position.set(-1.5, 0, 0); this.scene.add(sp, sp.target); }
  }

  // Auto im Laden zeigen (Tuning: dein Auto auf der Bühne, Autohaus: Vorschau auf dem Drehteller)
  setCar(model) {
    if (this.showCar) this.scene.remove(this.showCar);
    this.showCar = model ? model.group : null;
    if (!model) return;
    model.headlight.visible = false;
    if (this.kind === 'autohaus') model.group.position.set(-1.5, 0.25, 0);
    else if (this.lift) {
      // auf der Hebebühne: Unterkante der Karosserie liegt auf den Tragarmen, Räder hängen frei
      const d = model.dims, rideH = model.body.position.y;
      model.group.position.set(0, this.LIFT_H - rideH, -(d.front + d.rear) / 2);
      if (this.liftW !== d.W) { this.liftW = d.W; this.buildLift(d.W, d.L); }
      this.orbit.target.set(0, this.LIFT_H + 0.45, 0);
    } else model.group.position.set(-2.0, 0.25, 1.0);
    this.scene.add(model.group);
  }

  // Tuning-Shop: das angetippte Teil als Voxel-Modell auf einem Ständer neben der Bühne
  setPart(model) {
    if (!this.stand) {
      this.stand = new THREE.Group();
      const g = new VoxGrid(6, 13, 6); g.box(0, 0, 0, 5, 0, 5, 1); g.box(2, 1, 2, 3, 11, 3, 2); g.box(0, 12, 0, 5, 12, 5, 1);
      this.stand.add(geometriesToGroup(g.mesh([, { color: 0x2b2e33, jitter: 0.04 }, { color: 0x9da3a8, jitter: 0.04 }], 0.0625, [-3 * 0.0625, 0, -3 * 0.0625])));
      this.stand.position.set(this.lift ? 2.6 : 0.6, 0, this.lift ? 2.4 : 3.4);
      this.scene.add(this.stand);
      this.standSpot = new THREE.SpotLight(0xffffff, 25, 8, 0.5, 0.5, 1);
      this.standSpot.position.set(this.lift ? 2.6 : 0.6, 3.5, this.lift ? 4.0 : 5.0); this.standSpot.target = this.stand;
      this.scene.add(this.standSpot);
    }
    if (this.part) this.stand.remove(this.part);
    this.part = model;
    this.stand.visible = !!model; this.standSpot.visible = !!model;
    if (model) { model.position.y = 0.8125; model.scale.setScalar(1.4); this.stand.add(model); }
  }

  update(dt) {
    this.time += dt;
    if (this.part) this.part.rotation.y = this.time * 0.6;
    if (this.showCar && this.kind === 'autohaus') this.showCar.rotation.y = this.time * 0.45;
    if (this.orbit) this.updateOrbit(dt);
    animatePerson(this.person, this.time, false);
    this.person.rotation.y = Math.PI + Math.sin(this.time * 0.5) * 0.15;
    if (this.guns) this.updateGunShop(dt);
  }

  updateGunShop(dt) {
    const f = this.focus, k = Math.min(1, dt * 4);
    // Kamera fährt vor die ausgewählte Waffe
    let pos = this.camHome.pos, look = this.camHome.look;
    if (f) {
      const c = new THREE.Vector3(f.L / 2, f.H / 2, 0).applyEuler(f.homeRot).add(f.home);
      const tilt = f.homeRot.x !== 0;
      look = c;
      pos = new THREE.Vector3(c.x, c.y + (tilt ? 0.55 : 0.12), c.z + (tilt ? 0.55 : 0.55 + f.L * 0.75));
    }
    this.camera.position.lerp(pos, k);
    this.camLook.lerp(look, k);
    this.camera.lookAt(this.camLook);
    // ausgewählte Waffe löst sich von der Wand und dreht sich langsam hin und her
    for (const g of this.guns) {
      const on = g === f;
      const tgt = g.home.clone(); if (on) tgt.z += g.homeRot.x !== 0 ? 0.05 : 0.18;
      g.holder.position.lerp(tgt, k);
      g.model.rotation.y += ((on ? Math.sin(this.time * 1.2) * 0.45 : 0) - g.model.rotation.y) * k;
    }
    this.gunSpot.intensity += ((f ? 7 : 0) - this.gunSpot.intensity) * k;
    if (f) { this.gunSpot.position.set(f.home.x + f.L / 2, f.home.y + 1.6, f.home.z + 1.6); this.gunSpot.target.position.copy(f.home).add(new THREE.Vector3(f.L / 2, 0, 0)); }
    // Verkäufer schaut zur ausgewählten Waffe (sonst zum Kunden), atmet leicht
    const s = this.seller;
    const tx = f ? f.home.x + f.L / 2 : this.person.position.x, tz = f ? f.home.z : this.person.position.z;
    const want = Math.atan2(tx - s.position.x, tz - s.position.z);
    let d = want - s.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    s.rotation.y += d * Math.min(1, dt * 3);
    animatePerson(s, this.time, false);
    s.userData.parts.armR.rotation.x = f ? -0.9 + Math.sin(this.time * 2) * 0.08 : 0; // zeigt auf die Waffe
  }
}

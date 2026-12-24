// Innenräume (Bank, Tuning-Shop, Autohaus, Waffenladen, Möbelhaus) mit fester Kamera + Spielfigur.
// Raum, Einrichtung und Figuren in 16 Voxel/m (Bau in src/interiorRoom.js).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { WEAPONS, buildWeaponModel } from './weapons.js';
import { buildRoom, buildPerson } from './interiorRoom.js';
import { buildSpieler, lookKey } from './charakter.js';
import { buildMaklerRoom, MK_TABLE } from './makler.js';
import { buildImmoModel, immoById, PART_NORMAL, ROOM } from './immobilien.js';

// Waffenladen: wo welche Waffe hängt bzw. liegt (Ursprung = Griff hinten unten, Lauf nach +x)
const GUN_SPOTS = {
  sniper: { p: [-4.3, 3.5, -4.68] }, rpg: { p: [-1.7, 3.4, -4.66] },
  sturm: { p: [-4.1, 2.55, -4.68] }, schrot: { p: [-2.6, 2.65, -4.68] }, mp: { p: [-0.9, 2.55, -4.68] },
  pistole: { p: [-2.85, 1.07, 0.15], tilt: true }, revolver: { p: [-1.85, 1.07, 0.15], tilt: true },
};

export { buildPerson };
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
    this.person = buildSpieler();
    this.person.position.set(...({ bank: [-1.2, 0, 1.6], tuning: [2.6, 0, 1.4], moebel: [2.4, 0, 1.8], autohaus: [2.2, 0, 2.4], waffen: [2.6, 0, 2.2], makler: [0, 0, 3] }[kind]));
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
    // Autohaus: Kamera mittig auf den Drehteller (keine Liste mehr rechts)
    if (kind === 'autohaus') { this.camHome = { pos: new THREE.Vector3(-1.5, 2.5, 7.2), look: new THREE.Vector3(-1.5, 0.75, 0) }; this.person.visible = false; this.camera.position.copy(this.camHome.pos); this.camLook.copy(this.camHome.look); this.camera.lookAt(this.camLook); }
    // Makler: Blick schräg von links oben auf den Modelltisch
    if (kind === 'makler') { this.camHome = { pos: new THREE.Vector3(-2.05, 2.95, 3.15), look: new THREE.Vector3(0.12, 0.98, 0.5) }; this.person.visible = false; this.camera.position.copy(this.camHome.pos); this.camLook.copy(this.camHome.look); this.camera.lookAt(this.camLook); }
    if (kind === 'tuning') { this.camHome = { pos: new THREE.Vector3(-1.9, 3.1, 3.9), look: new THREE.Vector3(-1.9, 0.95, -2.1) }; this.person.visible = false; this.camera.position.copy(this.camHome.pos); this.camLook.copy(this.camHome.look); this.camera.lookAt(this.camLook); }
  }

  // ---------- Tuning-Shop: Auto steht frei auf einer hochgefahrenen Hebebühne, mit dem Finger drehbar ----------
  buildLiftStage() {
    this.room.visible = false;          // Auto steht frei, nicht im Raum
    this.person.visible = false;
    for (const p of this.staff || []) p.visible = false;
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
    const T = 1.75 + 0.45;              // Drehpunkt = Wagenmitte auf der Bühne
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.002 - T, 0); floor.receiveShadow = true;
    // Kamera steht fest, gedreht wird die Bühne: tilt kippt alles (Boden einseitig, von unten unsichtbar), spin dreht Auto + Hebebühne
    this.tilt = new THREE.Group(); this.tilt.position.set(0, T, 0); this.scene.add(this.tilt);
    this.tilt.add(floor);
    this.spin = new THREE.Group(); this.spin.position.set(0, -T, 0); this.tilt.add(this.spin);
    // Licht von oben und schräg vorn, damit das Auto von allen Seiten gut aussieht
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-4, 9, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.8); rim.position.set(5, 6, -6); this.scene.add(rim);
    const under = new THREE.PointLight(0xffffff, 6, 6, 1.5); under.position.set(0, 0.4, 0); this.spin.add(under);
    this.lift = new THREE.Group(); this.spin.add(this.lift);
    this.LIFT_H = 1.75;                 // Oberkante der Tragarme (Unterkante Schweller)
    this.orbit = { yaw: -0.65, pitch: 0.28, dist: 6.2, target: new THREE.Vector3(0, this.LIFT_H + 0.45, 0) };
    this.idleT = 0;
  }

  // Zwei-Säulen-Hebebühne passend zur Wagenbreite, 16 Voxel/m
  buildLift(W, L) {
    this.lift.clear();
    const V = 0.0625, H = this.LIFT_H;
    const half = Math.ceil((W / 2 + 0.42) / V), nx = half * 2 + 6, ny = Math.ceil(3.3 / V), nz = 40;
    const g = new VoxGrid(nx, ny, nz), gm = new VoxGrid(nx, ny, nz); // g = fest (Säulen), gm = fährt hoch (Schlitten, Arme)
    const pal = [, { color: 0x2f5d9e, jitter: 0.03 }, { color: 0x8d949b, jitter: 0.04 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0xd9b22b, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }];
    const cz = nz / 2, yA = Math.round(H / V);
    for (const sx of [-1, 1]) {
      const px0 = sx < 0 ? 0 : nx - 6;
      g.box(px0, 0, cz - 5, px0 + 5, 0, cz + 4, 3);                  // Fußplatte
      g.box(px0 + 1, 1, cz - 2, px0 + 4, ny - 2, cz + 1, 1);          // Säule
      g.box(px0, ny - 1, cz - 3, px0 + 5, ny - 1, cz + 2, 1);          // Kopf
      g.box(px0 + 2, 1, cz + 2, px0 + 3, ny - 2, cz + 2, 2);          // Führung (Stahl)
      gm.box(px0, yA - 4, cz - 3, px0 + 5, yA - 1, cz + 2, 2);         // Schlitten (gebaut in Endhöhe)
      // zwei Tragarme je Seite vom Schlitten schräg nach vorn/hinten unter die Aufnahmepunkte am Schweller, Gummiteller oben
      const xs = sx < 0 ? px0 + 5 : px0, xp = Math.round(nx / 2 + sx * ((W / 2 - 0.22) / V));
      for (const dz of [-1, 1]) {
        const zp = cz + dz * 16, n = Math.max(Math.abs(xp - xs), Math.abs(zp - cz));
        for (let i = 0; i <= n; i++) { const x = Math.round(xs + (xp - xs) * i / n), z = Math.round(cz + (zp - cz) * i / n); gm.box(x - 1, yA - 2, z - 1, x + 1, yA - 1, z + 1, 2); }
        gm.box(xp - 1, yA, zp - 1, xp + 1, yA, zp + 1, 5);
      }
      g.box(sx < 0 ? px0 + 5 : px0 - 1, 1, cz - 1, sx < 0 ? px0 + 6 : px0, 2, cz, 4);  // gelbe Warnkante unten
    }
    const m = geometriesToGroup(g.mesh(pal, V, [-nx / 2 * V, 0, -cz * V]), { castShadow: true });
    this.lift.add(m);
    this.liftArms = geometriesToGroup(gm.mesh(pal, V, [-nx / 2 * V, 0, -cz * V]), { castShadow: true });
    this.lift.add(this.liftArms);
    this.placeLift();
  }

  // Hebebühne hochfahren (beim Betreten): Auto steht erst auf den Rädern, Arme fahren an den Schweller, dann hoch.
  // Geräusche kommen über onLift(ereignis, wert): start (Fahrdauer), latch (Raste), top (eingerastet).
  startLift() {
    if (!this.lift) return;
    // Start: Arme genau an der Schwellerhöhe, Auto steht noch auf den Rädern. Fahrt nach echter Zeit (nicht dt),
    // damit Bild und Pumpengeräusch auch bei ruckelnder Bildrate zusammen oben ankommen.
    const y0 = this.rideH ?? 0.15;
    this.liftRun = { y: y0, y0, v: 0.36, t0: performance.now(), notch: 0 };
    this.liftY = this.liftRun.y;
    this.liftRun.notch = Math.floor(this.liftY / 0.1);
    this.placeLift();
    this.onLift?.("start", (this.LIFT_H - this.liftY) / this.liftRun.v);
  }
  placeLift() {
    const y = this.liftY ?? this.LIFT_H;
    if (this.liftArms) this.liftArms.position.y = y - this.LIFT_H;
    if (this.showCar && this.rideH != null) this.showCar.position.y = Math.max(0, y - this.rideH);
  }
  updateLift(dt) {
    const r = this.liftRun; if (!r) return;
    r.y = Math.min(this.LIFT_H, r.y0 + r.v * (performance.now() - r.t0) / 1000);
    this.liftY = r.y;
    const n = Math.floor(r.y / 0.1);                                    // Sicherungsraste alle 10 cm
    if (n !== r.notch) { r.notch = n; this.onLift?.("latch"); }
    if (r.y >= this.LIFT_H) { this.liftRun = null; this.onLift?.("top"); }
    this.placeLift();
  }

  // Finger/Maus: Auto drehen (dx, dy in Pixeln), Zoom (Faktor). Die Kamera bleibt stehen.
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
    // Auto + Hebebühne drehen sich, Bühne kippt nach oben/unten; Kamera fest, leicht von oben
    const CAM = 0.28;
    this.spin.rotation.y = -o.yaw;
    this.tilt.rotation.x = o.pitch - CAM;
    this.camera.position.set(o.target.x, o.target.y + Math.sin(CAM) * o.dist, o.target.z + Math.cos(CAM) * o.dist);
    this.camera.lookAt(o.target);
  }

  // ---------- Tuning-Shop: Teile liegen auf dem Tisch / hängen an der Lochwand, antippen = Kamera fährt hin ----------
  // make(k) liefert das Voxel-Modell eines Teils (16 Voxel/m) für die Kategorie k
  buildPartShop(make) {
    if (this.shopGroup) { this.scene.remove(this.shopGroup); this.shopGroup.traverse((o) => o.geometry?.dispose()); }
    const grp = this.shopGroup = new THREE.Group(); this.scene.add(grp);
    const V = 1 / 16;
    // Möbel in 16 Voxel/m: Lochwand vor dem Regal, zwei Werkbänke, Felgen-/Reifenregal, Podest
    const pal = [, { color: 0x4b4f45, jitter: 0.04 }, { color: 0x24261f, jitter: 0.02 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0x8a5a34, jitter: 0.06 }, { color: 0x9da3a8, jitter: 0.04 }, { color: 0x2e6fd8, jitter: 0.04 }, { color: 0xe67e22, jitter: 0.04 }];
    const add = (g, at) => grp.add(geometriesToGroup(g.mesh(pal, V, at)));
    { // Lochwand 2,8 m breit
      const pg = new VoxGrid(45, 46, 3);
      for (let x = 0; x < 45; x++) for (let y = 14; y < 46; y++) pg.set(x, y, 1, (x % 3 === 1 && y % 3 === 1) ? 2 : 1);
      for (const x of [0, 44]) pg.box(x, 0, 0, x, 45, 2, 3);
      pg.box(0, 45, 0, 44, 45, 2, 3); pg.box(0, 14, 0, 44, 14, 2, 3);
      add(pg, [-5.2, 0, -3.75]);
    }
    const bench = (x0, z0) => { // Werkbank 2 m × 0,8 m, Platte 0,875 m hoch
      const tb = new VoxGrid(32, 14, 13);
      tb.box(0, 12, 0, 31, 13, 12, 4);
      for (const x of [1, 30]) for (const z of [1, 11]) tb.box(x, 0, z, x, 11, z, 5);
      tb.box(1, 3, 1, 30, 3, 11, 3);
      add(tb, [x0, 0, z0]);
    };
    bench(-5.1, -1.7); bench(-2.5, -1.7);
    { // Schwerlastregal für Räder: 1,8 m breit, drei Böden
      const rk = new VoxGrid(29, 36, 10);
      for (const x of [0, 28]) for (const z of [0, 9]) rk.box(x, 0, z, x, 35, z, 6);
      for (const y of [1, 12, 23, 35]) { rk.box(0, y, 0, 28, y, 0, 7); rk.box(0, y, 9, 28, y, 9, 7); for (let x = 1; x < 28; x++) for (let z = 1; z < 9; z++) if (x % 3 === 0 || z % 3 === 0) rk.set(x, y, z, 5); }
      add(rk, [0.2, 0, -3.35]);
    }
    { // Podest für die Motorhaube
      const pd = new VoxGrid(22, 4, 16); pd.box(0, 0, 0, 21, 3, 15, 3); pd.box(1, 3, 1, 20, 3, 14, 5);
      add(pd, [0.3, 0, -1.4]);
      // Palette für den neuen Motor
      const pl = new VoxGrid(18, 3, 14); for (const z of [0, 6, 12]) pl.box(0, 0, z, 17, 1, z + 1, 4); for (let x = 0; x < 18; x += 3) pl.box(x, 2, 0, x + 1, 2, 13, 4);
      add(pl, [-3.3, 0, -0.75]);
    }
    const TOP = 14 * V, R = (y) => (y + 1) * V;
    // [Kategorie, Platz, Drehung y, Größe (längste Kante in m), Optionen: wall = hängt an der Lochwand, rx/ry = Teil selbst drehen]
    const SPOTS = [
      // Werkbank links: Motor, Getriebe
      ['engine', [-4.55, TOP, -1.3], 0.45, 0.95], ['gearbox', [-3.55, TOP, -1.3], 0.35, 0.6],
      // Werkbank Mitte: Lader, Lack, Neon-Leiste
      ['turbo', [-2.05, TOP, -1.3], -0.3, 0.5], ['paint', [-1.4, TOP, -1.25], 0.3, 0.42], ['neon', [-0.85, TOP, -1.3], -0.5, 0.6],
      // Lochwand: Auspuff und Flügel oben, Fahrwerk und Licht unten
      ['exhaust', [-4.45, 2.2, -3.56], 0, 1.3, { wall: 1, ry: Math.PI / 2 }], ['wing', [-3.0, 2.25, -3.56], 0, 1.1, { wall: 1 }],
      ['suspension', [-4.5, 1.05, -3.56], 0, 0.8, { wall: 1 }], ['lights', [-3.1, 1.2, -3.56], 0, 0.45, { wall: 1 }],
      // Räderregal: Reifen unten, Felge Mitte
      ['tires', [1.1, R(1), -2.95], 0, 0.62, { ry: Math.PI }], ['rims', [1.1, R(12), -2.95], 0, 0.62, { ry: Math.PI }],
      // Podest: Motorhaube schräg ausgestellt
      ['hood', [1.0, 4 * V, -0.9], -0.3, 1.1, { rx: -0.35 }],
      // Palette vor den Werkbänken: neuer Motor (Tauschmotor)
      ['swap', [-3.3 + 9 * V, 3 * V, -0.75 + 7 * V], 0.45, 0.95],
    ];
    this.parts = [];
    for (const [k, p, ry, size, o = {}] of SPOTS) {
      const holder = new THREE.Group(); holder.position.set(...p); holder.rotation.y = ry; grp.add(holder);
      const part = { k, holder, size, o, home: holder.position.clone(), H: 0.3, W: 0.3 };
      this.parts.push(part);
      this.setPartModel(k, make(k));
    }
    this.ray = this.ray || new THREE.Raycaster();
    this.partFocus = null;
    this.partSpot = this.partSpot || new THREE.SpotLight(0xfff4e0, 0, 6, 0.5, 0.5, 1);
    this.scene.add(this.partSpot, this.partSpot.target);
  }
  // Modell eines Teils (neu) einsetzen: auf Größe bringen, mittig auf den Platz stellen, Trefferbox dazu
  setPartModel(k, m) {
    const part = this.parts?.find((p) => p.k === k); if (!part) return;
    if (part.model) part.holder.remove(part.model);
    if (part.hit) { part.holder.remove(part.hit); part.hit.geometry.dispose(); }
    part.model = null; part.hit = null;
    if (!m) return;
    if (part.o.rx || part.o.ry) { const w = new THREE.Group(); m.rotation.x += part.o.rx || 0; m.rotation.y += part.o.ry || 0; w.add(m); m = w; }
    const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3());
    m.scale.multiplyScalar(part.size / Math.max(sz.x, sz.y, sz.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3());
    m.position.x -= c.x; m.position.z -= part.o.wall ? b2.min.z : c.z; m.position.y -= b2.min.y;
    const spin = new THREE.Group(); spin.add(m); part.holder.add(spin); part.model = spin;
    const s2 = b2.getSize(new THREE.Vector3());
    const hit = new THREE.Mesh(new THREE.BoxGeometry(s2.x + 0.15, s2.y + 0.15, s2.z + 0.15), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hit.position.y = s2.y / 2; hit.userData.partK = k; part.holder.add(hit); part.hit = hit;
    part.H = s2.y; part.W = Math.max(s2.x, s2.z);
  }
  pickPart(nx, ny) {
    if (!this.parts) return null;
    this.ray.setFromCamera({ x: nx, y: ny }, this.camera);
    const hits = this.ray.intersectObjects(this.parts.map((p) => p.hit).filter(Boolean), false);
    return hits.length ? hits[0].object.userData.partK : null;
  }
  setPartFocus(k) { this.partFocus = this.parts?.find((p) => p.k === k) || null; }
  updatePartShop(dt) {
    const f = this.partFocus, k = Math.min(1, dt * 3.5);
    let pos = this.camHome.pos, look = this.camHome.look;
    if (f) { const d = 1.1 + Math.max(f.W, f.H) * 1.6; look = f.home.clone().add(new THREE.Vector3(d * 0.32, f.H / 2, 0)); pos = look.clone().add(new THREE.Vector3(0.15, 0.3 + f.H * 0.3, d)); }
    this.camera.position.lerp(pos, k); this.camLook.lerp(look, k); this.camera.lookAt(this.camLook);
    // Angetipptes Teil wird nur nach vorn (zur Kamera) gezogen, es dreht sich nicht – drehen tut nur das Hologramm
    for (const p of this.parts) {
      if (p.model) p.model.rotation.y += (0 - p.model.rotation.y) * k;
      const want = p === f ? p.home.clone().add(new THREE.Vector3(0, 0.04, 0.32)) : p.home;
      p.holder.position.lerp(want, k);
    }
    this.partSpot.intensity += ((f ? 6 : 0) - this.partSpot.intensity) * k;
    if (f) { this.partSpot.position.copy(f.home).add(new THREE.Vector3(0.3, 1.8, 1.4)); this.partSpot.target.position.copy(f.home); }
  }

  // ---------- Waffenladen: Verkäufer, Waffen an der Wand und im Tresen ----------
  buildGunShop() {
    this.seller = buildPerson({ shirt: 0x4a5530, pants: 0x2b2f36, hair: 0x1a1410, skin: 0xc68a5e, beard: 0x2a1d14, cap: 0x2b2f26 });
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
    const { room, staff } = k === 'makler' ? buildMaklerRoom() : buildRoom(k);
    this.room = room;
    this.scene.add(room);
    this.staff = staff.map((s) => { const p = buildPerson(s.look); p.position.set(...s.pos); p.rotation.y = s.rotY; this.scene.add(p); return p; });
    const lightCol = k === 'tuning' ? 0xf2f7ff : 0xfff1dc;
    const p1 = new THREE.PointLight(lightCol, 30, 24, 1.2); p1.position.set(0, 5, 2); this.scene.add(p1);
    const p2 = new THREE.PointLight(lightCol, 14, 18, 1.2); p2.position.set(0, 5, -3); this.scene.add(p2);
    if (k === 'tuning' || k === 'waffen') { const n = new THREE.PointLight(0xff3030, 6, 10, 1.5); n.position.set(0, 4.5, -4); this.scene.add(n); }
    if (k === 'waffen') { const w = new THREE.PointLight(0xfff1dc, 14, 9, 1.2); w.position.set(-1, 3.5, -2.5); this.scene.add(w); }
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.6));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    if (k === 'makler') { const sp = new THREE.SpotLight(0xffffff, 7, 12, 0.6, 0.6, 1); sp.position.set(-0.6, 3.1, 1.6); sp.target.position.set(0, 0.8, 0.6); this.scene.add(sp, sp.target); }
    if (k === 'autohaus') { const sp = new THREE.SpotLight(0xffffff, 60, 20, 0.6, 0.5, 1); sp.position.set(-1.5, 5.5, 3); sp.target.position.set(-1.5, 0, 0); this.scene.add(sp, sp.target); }
  }

  // Auto im Laden zeigen (Tuning: dein Auto auf der Bühne, Autohaus: Vorschau auf dem Drehteller)
  // dir (Autohaus): +1 = nächstes Auto kommt von rechts, altes fährt links raus; -1 umgekehrt; 0 = sofort
  setCar(model, dir = 0) {
    if (this.showCar) {
      if (this.kind === 'autohaus' && dir) (this.leaving ||= []).push({ g: this.showCar, v: -dir });
      else this.showCar.removeFromParent();
    }
    this.showCar = model ? model.group : null;
    if (!model) return;
    model.headlight.visible = false;
    if (this.kind === 'autohaus') {
      model.group.position.set(-1.5, 0.25, 0);
      this.slideX = dir * 7; this.dragX = 0; this.carRot = 0.6;
    }
    else if (this.lift) {
      // auf der Hebebühne: Unterkante der Karosserie liegt auf den Tragarmen, Räder hängen frei
      const d = model.dims, rideH = model.body.position.y;
      this.rideH = rideH;
      model.group.position.set(0, this.LIFT_H - rideH, -(d.front + d.rear) / 2);
      if (this.liftW !== d.W) { this.liftW = d.W; this.buildLift(d.W, d.L); }
      this.spin.add(model.group);
      this.placeLift();
      return;
    } else model.group.position.set(-2.0, 0, 1.0);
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

  // Autohaus: Auto dreht sich langsam, folgt beim Wischen dem Finger, Wechsel gleitet seitlich rein/raus
  updateShowroom(dt) {
    this.carRot = (this.carRot ?? 0.6) + dt * 0.3;
    this.slideX = (this.slideX || 0) * Math.exp(-dt * 7);
    if (this.showCar) { this.showCar.rotation.y = this.carRot; this.showCar.position.x = -1.5 + this.slideX + (this.dragX || 0); }
    if (this.leaving) this.leaving = this.leaving.filter((l) => {
      l.g.position.x += l.v * dt * 18; l.g.rotation.y += dt * 0.3;
      if (Math.abs(l.g.position.x + 1.5) < 9) return true;
      l.g.removeFromParent(); return false;
    });
  }

  // Makler: Modell der Immobilie auf dem Tisch (Maßstab 1:8). Drehen mit dem Finger; die beiden Wände,
  // die zur Kamera zeigen, fehlen immer (man sieht Boden und die zwei hinteren Wände).
  // src (Julius 2026-12-21): { group, room } = das echte Gebäude der Garage (Welt-Kacheln in Raumkoordinaten, garage.modelOf).
  // Es steht in einer eigenen Szene und wird mit Schnittebenen gezeichnet: kein Dach, nichts außerhalb des Gebäudes,
  // die zwei Wände zur Kamera weg (renderModel).
  setImmo(id, dir = 0, src = null) {
    if (this.immo) this.immo.removeFromParent();
    if (this.immoM) { this.immoM.removeFromParent(); this.immoM = null; }
    if (!this.immoPivot) { this.immoPivot = new THREE.Group(); this.immoPivot.position.set(MK_TABLE.x, MK_TABLE.y + 1 / 24, MK_TABLE.z); this.scene.add(this.immoPivot); this.immoYaw = this.immoYawT = 0;
      // schwarze Sockelplatte (1 Voxel dick), dreht mit dem Modell; Diagonale < Tischbreite
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1 / 24, 1.25), new THREE.MeshLambertMaterial({ color: 0x1b1c1f }));
      base.position.y = -0.5 / 24; this.immoPivot.add(base); this.immoBase = base;
    }
    if (src && src.room) {
      if (!this.mScene) {
        this.mScene = new THREE.Scene(); this.mPivot = new THREE.Group(); this.mScene.add(this.mPivot);
        this.mScene.add(new THREE.HemisphereLight(0xfff6e8, 0x6d6a62, 1.15));
        const sun = new THREE.DirectionalLight(0xffffff, 1.25); sun.position.set(2, 6, 3); this.mScene.add(sun);
        this.mClip = Array.from({ length: 6 }, () => new THREE.Plane());
      }
      const R = src.room, Wd = R.X1 - R.X0 + 1.2, Dp = R.Z1 - R.Z0 + 1.2, s = Math.min(1.7 / Math.max(Wd, Dp), 1.8 / Math.hypot(Wd, Dp)); // passt auch gedreht auf den Tisch (2 m)
      const m = new THREE.Group(); m.add(src.group); m.scale.setScalar(s);
      m.position.set(-(R.X0 + R.X1) / 2 * s, 0.3 * s, -(R.Z0 + R.Z1) / 2 * s);   // 30 cm Bodenplatte unter dem Hallenboden
      this.mPivot.add(m); this.immoM = m; this.immoR = R; this.immoParts = null;
      this.immoBase.scale.set((Wd * s + 0.06) / 1.42, 1, (Dp * s + 0.06) / 1.25);
      this.immoPop = dir ? 0 : 1; this.immoDir = dir;
      return;
    }
    this.immoBase.scale.set(1, 1, 1);
    const m = buildImmoModel(immoById(id).id);
    this.immo = m.group; this.immoParts = m.parts;
    const s = 1 / 9;                                      // Maßstab 1:9 (Modell 1,35 × 1,19 m)
    m.group.scale.setScalar(s);
    m.group.position.set(-(ROOM.x0 + ROOM.x1) / 2 * s, 2 / 24 * s, -(ROOM.z0 + ROOM.z1) / 2 * s);
    this.immoPivot.add(m.group);
    this.immoPop = dir ? 0 : 1; this.immoDir = dir;
  }
  // zweiter Durchgang: echtes Gebäude mit Schnittebenen (nach renderer.render(scene))
  renderModel(renderer) {
    if (this.kind !== 'makler' || !this.immoM) return;
    const m = this.immoM, R = this.immoR, M = 0.6;
    this.mScene.updateMatrixWorld(true);
    const ctr = new THREE.Vector3((R.X0 + R.X1) / 2, 0, (R.Z0 + R.Z1) / 2).applyMatrix4(m.matrixWorld);
    const toCam = this.camera.position.clone().sub(ctr);
    const faces = (nx, nz) => new THREE.Vector3(nx, 0, nz).transformDirection(m.matrixWorld).dot(toCam) > 0;
    // Ebene behält n·p + c ≥ 0 (in Raumkoordinaten), dann in Weltkoordinaten
    const set = (P, nx, ny, nz, c) => { P.normal.set(nx, ny, nz); P.constant = c; P.applyMatrix4(m.matrixWorld); };
    const [a, b, c, d, top, bot] = this.mClip;
    set(a, -1, 0, 0, faces(1, 0) ? R.X1 - 0.01 : R.X1 + M);
    set(b, 1, 0, 0, faces(-1, 0) ? -(R.X0 + 0.01) : -(R.X0 - M));
    set(c, 0, 0, -1, faces(0, 1) ? R.Z1 - 0.01 : R.Z1 + M);
    set(d, 0, 0, 1, faces(0, -1) ? -(R.Z0 + 0.01) : -(R.Z0 - M));
    set(top, 0, -1, 0, R.H - 0.02);
    set(bot, 0, 1, 0, 0.3);
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.clippingPlanes = this.mClip;
    renderer.render(this.mScene, this.camera);
    renderer.clippingPlanes = []; renderer.autoClear = ac;
  }
  rotateImmo(dx) { this.immoYawT = (this.immoYawT || 0) + dx; }
  updateImmo(dt) {
    if (!this.immoPivot) return;
    this.immoYaw += (this.immoYawT - this.immoYaw) * (1 - Math.exp(-dt * 12));
    this.immoPop = Math.min(1, (this.immoPop ?? 1) + dt * 3.5);
    const e = 1 - (1 - this.immoPop) ** 3;
    this.immoPivot.rotation.y = this.immoYaw + (1 - e) * (this.immoDir || 0) * 0.9;
    this.immoPivot.scale.setScalar(0.75 + 0.25 * e);
    if (this.immoM) { this.mPivot.position.copy(this.immoPivot.position); this.mPivot.rotation.copy(this.immoPivot.rotation); this.mPivot.scale.copy(this.immoPivot.scale); }
    if (!this.immoParts) return;
    // Wände zur Kamera ausblenden: Außen-Normale (gedreht) zeigt zur Kamera → weg
    const cx = this.camera.position.x - this.immoPivot.position.x, cz = this.camera.position.z - this.immoPivot.position.z;
    const co = Math.cos(this.immoPivot.rotation.y), si = Math.sin(this.immoPivot.rotation.y);
    for (const [k, [nx, nz]] of Object.entries(PART_NORMAL)) {
      const wx = nx * co + nz * si, wz = -nx * si + nz * co;
      this.immoParts[k].visible = wx * cx + wz * cz < 0;
    }
  }

  // Spielfigur neu bauen, wenn man sich inzwischen umgezogen hat
  zeigeSpieler() {
    const alt = this.person; if (alt.userData.lookKey === lookKey()) return;
    this.person = buildSpieler(); this.person.position.copy(alt.position); this.person.rotation.copy(alt.rotation); this.person.visible = alt.visible;
    this.scene.remove(alt); this.scene.add(this.person);
  }

  update(dt) {
    this.time += dt;
    if (this.kind === 'makler') this.updateImmo(dt);
    if (this.part) this.part.rotation.y = this.time * 0.6;
    if (this.kind === 'autohaus') this.updateShowroom(dt);
    if (this.liftRun) this.updateLift(dt);
    if (this.orbit) this.updateOrbit(dt);
    animatePerson(this.person, this.time, false);
    this.person.rotation.y = Math.PI + Math.sin(this.time * 0.5) * 0.15;
    if (this.guns) this.updateGunShop(dt);
    if (this.parts) this.updatePartShop(dt);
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

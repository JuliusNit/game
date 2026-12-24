// Startbildschirm (Julius 2026-12-21): eigene kleine 3D-Szene in der Abenddämmerung.
// Ein getunter S14 driftet ins Bild und bleibt quer stehen, zwei Streifenwagen mit Blaulicht kommen hinterher
// (einer dreht sich dabei einmal um sich selbst), dann gibt er Gas und alle sind weg. Dahinter die Skyline und
// ein Zug auf der Hochbahn. Läuft in einer Schleife, solange der Startbildschirm offen ist.
import * as THREE from 'three';
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState, withPart, PAINTS } from './tuning.js';
import { buildTrain } from './worldfx.js';
import { geometriesToGroup } from './voxel.js';
import { radialTexture } from './effects.js';

const CYCLE = 10; // Sekunden pro Durchgang

// Getunter Wagen fürs Titelbild: Overfender-Kit, GT-Flügel, Deep Dish, Luftfahrwerk, Neon, Flammen
function heroState() {
  let s = { ...defaultState(), car: 's14', cars: ['s14'], starterPending: false };
  for (const [k, i] of [['kit', 4], ['wing', 2], ['rims', 4], ['suspension', 6], ['lights', 3], ['hood', 4], ['exhaust', 3], ['turbo', 2]]) s = withPart(s, k, i);
  const orange = PAINTS.findIndex((p) => /orange/i.test(p.name));
  s.paint = orange >= 0 ? orange : 0; s.livery = 3; s.neon = 1; s.rimColor = 0;
  return s;
}

// Fassaden-Textur: Fensterraster, ein Teil der Fenster leuchtet
function facadeTexture(seed) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 64;
  const g = c.getContext('2d');
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const base = ['#1d1b2e', '#231f33', '#191c2a', '#2a2234'][seed % 4];
  g.fillStyle = base; g.fillRect(0, 0, 32, 64);
  for (let y = 2; y < 64; y += 4) for (let x = 1; x < 32; x += 3) {
    const v = rnd();
    g.fillStyle = v < 0.22 ? (v < 0.08 ? '#7fe3ff' : v < 0.16 ? '#ffd27a' : '#ffb04a') : '#0e0f18';
    g.fillRect(x, y, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#120c2e'); gr.addColorStop(0.45, '#3b1f5e'); gr.addColorStop(0.72, '#b04a6a'); gr.addColorStop(0.86, '#ff8a3d'); gr.addColorStop(1, '#ffcf7a');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');

export class TitleScene {
  constructor() {
    const scene = this.scene = new THREE.Scene();
    scene.background = skyTexture();
    scene.fog = new THREE.Fog(0x5a2f62, 70, 260);
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.3, 600);
    this.camera.position.set(0.5, 1.5, 17);
    this.camera.lookAt(1.8, 3.4, -10);

    scene.add(new THREE.HemisphereLight(0xa898f0, 0x4a3540, 2.2));
    const sun = new THREE.DirectionalLight(0xffa060, 1.6); sun.position.set(-30, 12, -60); scene.add(sun);
    const fill = new THREE.DirectionalLight(0x6a8cff, 0.5); fill.position.set(20, 15, 30); scene.add(fill);

    // Straße: Asphalt, Mittellinie gestrichelt, Bordstein und Gehweg hinten, Laternen
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), new THREE.MeshLambertMaterial({ color: 0x3a3940 }));
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(0, 0, 10); scene.add(asphalt);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xbfb8a0 });
    for (let x = -200; x < 200; x += 6) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.15), lineMat);
      l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, 1.2); scene.add(l);
    }
    const side = new THREE.Mesh(new THREE.BoxGeometry(400, 0.18, 5), new THREE.MeshLambertMaterial({ color: 0x55525a }));
    side.position.set(0, 0.09, -8.5); scene.add(side);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(400, 0.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x8a8790 }));
    curb.position.set(0, 0.1, -6); scene.add(curb);
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x2b2d33 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    for (let x = -60; x <= 60; x += 20) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7, 0.18), poleMat); p.position.set(x, 3.5, -7.2); scene.add(p);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.6), poleMat); arm.position.set(x, 7, -6.5); scene.add(arm);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), lampMat); lamp.position.set(x, 6.92, -5.8); scene.add(lamp);
      const pl = new THREE.PointLight(0xffc27a, 14, 16, 1.6); pl.position.set(x, 6.5, -5.6); scene.add(pl);
    }

    // Skyline: drei Reihen Hochhäuser mit leuchtenden Fenstern
    const mats = [0, 1, 2, 3, 4, 5].map((i) => facadeTexture(i + 1));
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [z0, hMin, hMax] of [[-62, 10, 26], [-105, 20, 46], [-170, 32, 72]]) {
      for (let x = -260; x < 260;) {
        const w = 8 + rnd() * 16, h = hMin + rnd() * (hMax - hMin), d = 10 + rnd() * 8;
        const tex = mats[Math.floor(rnd() * mats.length)].clone(); tex.needsUpdate = true;
        tex.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12)));
        tex.offset.set(rnd(), rnd());
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ map: tex, color: 0x9a90b8, fog: true }));
        b.position.set(x + w / 2, h / 2, z0 - rnd() * 6); scene.add(b);
        if (rnd() < 0.3) { // rotes Warnlicht auf dem Dach
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
          m.position.set(x + w / 2, h + 0.4, b.position.z); scene.add(m); (this.blinks ||= []).push(m);
        }
        x += w + 1 + rnd() * 3;
      }
    }

    // Hochbahn: Fahrbahnträger auf Pfeilern, Geländer; der Zug fährt darauf hin und her
    this.railY = 9.5; this.railZ = -24;
    const steel = new THREE.MeshLambertMaterial({ color: 0x4a4e58 }), conc = new THREE.MeshLambertMaterial({ color: 0x6d6870 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(400, 1.3, 5.5), conc); deck.position.set(0, this.railY - 0.65, this.railZ); scene.add(deck);
    for (const dz of [-2.6, 2.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(400, 0.9, 0.15), steel); r.position.set(0, this.railY + 0.45, this.railZ + dz); scene.add(r); }
    for (let x = -180; x <= 180; x += 18) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, this.railY - 1.3, 1.4), conc); p.position.set(x, (this.railY - 1.3) / 2, this.railZ); scene.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 6), conc); cap.position.set(x, this.railY - 1.5, this.railZ); scene.add(cap);
    }
    const tm = buildTrain();
    this.train = [];
    let off = 0;
    for (let i = 0; i < 5; i++) {
      const m = i === 0 ? tm.loco : tm.wagon;
      const g = geometriesToGroup(m.geo);
      const holder = new THREE.Group(); holder.add(g); scene.add(holder);
      this.train.push({ g: holder, len: m.len, off: off + m.len / 2 });
      off += m.len + 0.8;
    }
    this.trainLen = off;
    // leuchtende Fensterbänder, damit der Zug in der Dämmerung auffällt
    for (const c of this.train) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.5, c.len * 0.8), new THREE.MeshBasicMaterial({ color: 0xffe3a0 }));
      band.position.set(0, 2.3, 0); c.g.add(band);
    }

    // Autos
    const hs = computeStats(heroState());
    this.hero = buildCarModel(hs); this.hero.popup?.set(1); scene.add(this.hero.group);
    const ps = { ...computeStats(defaultState()), body: 'limo', wheelR: undefined, wb: undefined, exhaust: null, scoop: false };
    this.cops = [0, 1].map(() => { const m = buildCarModel(ps, { police: true, res: 1 / 16 }); scene.add(m.group); return m; });
    for (const m of [this.hero, ...this.cops]) {
      if (m.beam) m.beam.visible = false;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.renderOrder = 1; m.group.add(sh);
    }
    // Blaulicht färbt den Boden
    this.copLights = this.cops.map((m) => {
      const b = new THREE.PointLight(0x2a5cff, 0, 14, 1.5), r = new THREE.PointLight(0xff2a2a, 0, 14, 1.5);
      b.position.set(-0.4, 2.2, 0); r.position.set(0.4, 2.2, 0); m.group.add(b, r);
      return { b, r };
    });

    // Bahnen: [Startzeit, Kurve, Dauer, Art]
    this.paths = {
      hero: { in: curve([[-50, -4], [-25, -2], [-8, 3], [0, 6], [2.8, 7]]), out: curve([[2.8, 7], [14, 6], [35, 3], [80, 0.5]]) },
      // Streifenwagen halten nie an: eine durchgehende Bahn, gleichmäßig schnell, kommen an, wenn er losfährt
      cop1: { through: curve([[-58, -4], [-30, -2], [-12, 1.5], [-3, 3.6], [8, 2.8], [35, -0.8], [80, -2.8]]) },
      cop2: { through: curve([[-62, -5], [-34, -4], [-14, -1.5], [0.5, 0.2], [12, 1.5], [35, 1.5], [80, 0.5]]) },
    };

    // Reifenqualm
    const smokeTex = radialTexture();
    this.smoke = [];
    for (let i = 0; i < 90; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xd8d2e0, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false; scene.add(s); this.smoke.push({ s, life: 0, max: 1, vx: 0, vz: 0 });
    }
    this.smokeI = 0;
    this.t = 0; this.prevT = 0;
    this.onHorn = null;
    this.update(0);
  }

  puff(x, z, size = 1) {
    const p = this.smoke[this.smokeI++ % this.smoke.length];
    p.s.visible = true; p.s.position.set(x + (Math.random() - 0.5) * 0.4, 0.35, z + (Math.random() - 0.5) * 0.4);
    p.life = 0; p.max = 1.6 + Math.random() * 1.4; p.size = size;
    p.vx = (Math.random() - 0.5) * 0.8; p.vz = (Math.random() - 0.5) * 0.8;
  }

  // Lage eines Autos zur Zeit c im Durchgang: Einfahrt (driftend), Stand, Ausfahrt
  // Durchfahrt ohne Halt: konstantes Tempo, Driftwinkel in der Kurve, optional eine Drehung um sich selbst
  pass(m, path, c, { t0, dur, drift, spin = 0, s0 = 0.3, s1 = 0.5 }) {
    const u = (c - t0) / dur;
    if (u < 0 || u >= 1) { m.group.visible = false; return null; }
    const pos = path.getPointAt(u), dir = path.getTangentAt(u);
    const bend = Math.sin(Math.min(1, u / 0.6) * Math.PI);
    const ang = drift * bend + spin * Math.PI * 2 * smooth(s0, s1, u);
    m.group.visible = true;
    const h = Math.atan2(dir.x, dir.z) - ang;
    m.group.position.set(pos.x, 0, pos.z); m.group.rotation.y = h;
    for (const w of m.wheels) if (w.front) w.pivot.rotation.y = Math.max(-0.5, Math.min(0.5, drift * bend * 0.7));
    return { x: pos.x, z: pos.z, h, slide: bend * 0.8 + (spin && u > s0 && u < s1 ? 0.6 : 0), gas: 0, moving: true };
  }

  place(m, P, c, { t0, tin, hold, tout, drift, spin = 0 }) {
    let pos, dir, ang = 0, slide = 0, gas = 0;
    const tStop = t0 + tin, tGo = tStop + hold;
    if (c < t0) { m.group.visible = false; return null; }
    if (c < tStop) {
      const u = (c - t0) / tin, e = 1 - Math.pow(1 - u, 2.4);
      pos = P.in.getPointAt(e); dir = P.in.getTangentAt(e);
      ang = drift * (0.35 + 0.65 * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2)) * (1 - 0.25 * u) + spin * Math.PI * 2 * smooth(0.25, 1, u);
      slide = 1 - u * 0.7;
    } else if (c < tGo) {
      pos = P.in.getPointAt(1); dir = P.in.getTangentAt(1);
      ang = drift * 0.75 + spin * Math.PI * 2;
    } else {
      const u = Math.min(1, (c - tGo) / tout), e = u * u;
      if (u >= 1) { m.group.visible = false; return null; }
      pos = P.out.getPointAt(e); dir = P.out.getTangentAt(e);
      const k = smooth(0, 0.35, u);
      ang = (drift * 0.75 + spin * Math.PI * 2) * (1 - k);
      gas = 1 - u;
    }
    m.group.visible = true;
    const h = Math.atan2(dir.x, dir.z) - ang;
    m.group.position.set(pos.x, 0, pos.z);
    m.group.rotation.y = h;
    // Gegenlenken beim Driften
    for (const w of m.wheels) if (w.front) w.pivot.rotation.y = Math.max(-0.5, Math.min(0.5, ang * 0.7));
    return { x: pos.x, z: pos.z, h, slide, gas, moving: c < tStop || c >= tGo };
  }

  update(dt) {
    this.t += dt;
    const c = this.t % CYCLE, cp = this.prevT % CYCLE;
    this.prevT = this.t;
    const P = this.paths;
    const H = this.place(this.hero, P.hero, c, { t0: 0, tin: 2.8, hold: 2.0, tout: 2.2, drift: 1.15 });
    const A = this.pass(this.cops[0], P.cop1.through, c, { t0: 2.4, dur: 6.5, drift: 0.45 });
    const B = this.pass(this.cops[1], P.cop2.through, c, { t0: 2.9, dur: 6.8, drift: 0.3, spin: 1, s0: 0.3, s1: 0.48 });
    // Qualm: hinter den Hinterrädern, solange gedriftet wird; beim Losfahren durchdrehende Räder
    for (const [s, k] of [[H, 1], [A, 0.5], [B, 0.8]]) {
      if (!s || !s.moving) continue;
      const amt = (s.slide * k + s.gas * 0.6 * (k === 1 ? 1 : 0.3)) * dt * 40;
      for (let i = 0; i < amt; i++) for (const sd of [-0.8, 0.8]) {
        const bx = s.x - Math.sin(s.h) * 1.2 + Math.cos(s.h) * sd, bz = s.z - Math.cos(s.h) * 1.2 - Math.sin(s.h) * sd;
        if (Math.random() < 0.5) this.puff(bx, bz, 1 + s.slide);
      }
    }
    for (const p of this.smoke) {
      if (!p.s.visible) continue;
      p.life += dt;
      const u = p.life / p.max;
      if (u >= 1) { p.s.visible = false; continue; }
      p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += dt * 0.6;
      const sz = (0.8 + u * 3.2) * p.size;
      p.s.scale.set(sz, sz, 1);
      p.s.material.opacity = 0.5 * (1 - u) * smooth(0, 0.1, u);
    }
    // Blaulicht
    const on = Math.floor(this.t * 6) % 2 === 0;
    this.cops.forEach((m, i) => {
      const o = i ? !on : on;
      if (m.lightbar) { m.lightbar.blue.visible = o; m.lightbar.red.visible = !o; }
      this.copLights[i].b.intensity = m.group.visible && o ? 30 : 0;
      this.copLights[i].r.intensity = m.group.visible && !o ? 30 : 0;
    });
    if (this.blinks) for (const b of this.blinks) b.visible = Math.floor(this.t * 1.2) % 2 === 0;
    // Zug: fährt alle 16 s einmal durchs Bild, abwechselnd hin und zurück
    const TP = 16, run = Math.floor(this.t / TP), tt = this.t % TP, dir = run % 2 ? -1 : 1;
    const head = -130 + tt * 22;
    if (Math.floor(this.prevHornT ?? -1) !== run && tt > 2.5) { this.prevHornT = run; this.onHorn?.(); }
    for (const k of this.train) {
      const x = dir * (head - k.off);
      k.g.position.set(x, this.railY, this.railZ);
      k.g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    void cp;
  }

  render(renderer) {
    const w = renderer.domElement.clientWidth || innerWidth, h = renderer.domElement.clientHeight || innerHeight;
    const asp = w / Math.max(1, h);
    if (Math.abs(this.camera.aspect - asp) > 1e-3) {
      this.camera.aspect = asp;
      // schmale Bildschirme (Handy hochkant): weiter zurück, damit das Auto ganz drauf ist
      this.camera.fov = asp < 1.2 ? 62 : 42;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }
}

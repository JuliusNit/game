// Garage: feste Kamera in der echten Garage aus der Welt (Julius, 2026-12-20). Jede Garage sieht innen aus wie ihr
// Gebäude: Wände, Tore, Decke und die Umgebung kommen aus den Welt-Kacheln (24 Voxel/m, gleicher Code wie draußen),
// darüber die Einrichtung dieser Garage (Möbel, Boden, Wandverkleidung, Licht), Stellplätze, Hebebühnen und die Autos.
// Raum-Koordinaten (garagenTypen.js): x quer, z vom Tor ins Gebäude, Arbeitsplatz bei x = 0, z = CAR_Z.
// Die Kamera bleibt immer im Raum (keine Wand wird weggeschnitten); in kleinen Garagen rückt sie näher und nimmt mehr Weitwinkel.
// Möbel, Werkzeug und Hebebühne stehen im Raster (garagenRaster.js), wo der Spieler sie hinstellt (Julius, 2026-12-23).
// Das Auto fährt vom Tor auf die Bühne, egal wo und wie herum sie steht; Tuning-Ansichten drehen sich mit (carSlot).
import * as THREE from 'three';
import { laufSchritt } from './garagenLauf.js';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { NEONS, DECOR } from './tuning.js';
import { buildStage } from './lift.js';
import { Raster, WAENDE, masse, rechteck, linien, wandHoehe } from './garagenRaster.js';
import { itemById, WAND } from './garagenKatalog.js';
import { VPM, F, makePalette, voxBox, pixelTex, itemModell } from './garagenModelle.js';
import { CAR_Z } from './garagenTypen.js';

const WHEEL_YAW = 0.55;   // Felgen-Ansicht: Kamera so weit vor der Felgenachse (weiter links im Bild, man sieht auch die Front)

// Ersatz, falls die Garage keinen Raum aus der Welt hat (alte Welt): Raum wie früher, 12 × 10,75 × 4,5 m
const BUEHNE_RAD = new Set([4]);   // Stufen, bei denen das Auto auf Fahrschienen steht (lift.js wheels)
const FALLBACK = { size: 'start', X0: -6, X1: 6, Z0: -4, Z1: 6.5, H: 4.5, doors: [{ x0: -1.5, x1: 1.5, h: 2.75, lift: true }], slots: [{ x: 0, z: CAR_Z, rot: 0 }], obst: [], wins: [], hebebuehnen: 1, plaetze: 1 };

export class Garage {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0f12);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 160);
    this.camera.position.set(0, 4.6, 10.5);
    this.camera.lookAt(0, 1.2, 0);
    this.room = null;            // Einrichtung (wird bei jeder Änderung neu gebaut)
    this.worldG = null;          // Welt-Kacheln der Garage (nur beim Wechsel der Garage neu)
    this.tileCache = new Map();  // Garage → { g, todo } (vorgebaut beim Heranfahren)
    // Boden draußen, ohne Schnitt gezeichnet: wo das Puppenhaus Wände wegschneidet, sieht man Boden statt Himmel darunter
    this.bg = new THREE.Scene();
    this.bgGround = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7d7a72 }));
    this.bgGround.position.y = -0.06; this.bg.add(this.bgGround);
    this.R = FALLBACK;
    this.lights = new THREE.Group();
    this.scene.add(this.lights);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    this.carSlot = new THREE.Group();
    this.scene.add(this.carSlot);
    this.parked = new THREE.Group();
    this.scene.add(this.parked);
    this.time = 0;
    this.clip = []; this.bodenY = 0;
    this.raster = new Raster(FALLBACK, []);
    this.stand = { x: 0, z: CAR_Z, r: 0 };   // Platz des Autos (Bühne oder hinter dem Tor)
    this.objekte = new THREE.Group(); this.scene.add(this.objekte);
    this.edit = null;            // Objekt in der Hand: { p, id, mesh, grund }
    this.slotG = []; this.parkList = []; this.arbeitP = null;
    this.buehnenG = new THREE.Group(); this.scene.add(this.buehnenG);   // Bühnen ohne dein Auto
    this.model = null; this.lift = null; this.anim = null;
    this.fahrt = 1; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.hoodE = 0; this.hoodT = 0; this.trunkE = 0; this.trunkT = 0; this.gateE = 0; this.shiftE = 0; this.shiftT = 0; this.upE = 0; this.upT = 0; this.steerE = 1;
    this.view = 'home'; this.uYaw = this.uYawT = 0; this.uPitch = this.uPitchT = 0; this.uZoom = this.uZoomT = 1;
    const p0 = this.viewPose('home'); this.camPos = p0.pos.clone(); this.camLook = p0.look.clone();
    this.sky = new THREE.PointLight(0xffd6a0, 70, 18, 1.2); this.scene.add(this.sky);
    this.buildGate();
  }

  // Bühne des Arbeitsplatzes (Katalog-Eintrag) oder null; hub = Höhe der Auflage oben
  get buehne() { return this.arbeitP ? itemById(this.arbeitP.id) : null; }
  get hub() { return this.lift ? this.lift.max : 0; }

  // Garage wechseln: Raum aus der Welt holen (Kacheln in 24 Voxel/m, dieselben Gebäude wie draußen)
  // W: NeuWelt (welt.js) mit buildChunk; room: aus haeuser.js (garagenTypen.js)
  setPlace(key, room, W) {
    this.deko = null;
    if (this.placeKey === key && (this.worldG || !room)) return false;
    this.placeKey = key;
    if (this.worldG) { this.scene.remove(this.worldG); this.worldG = null; }
    this.R = room || FALLBACK;
    this.buildGate();
    if (!room || !W || !W.buildChunk) return true;
    const e = this.tiles(key, room, W, Infinity);
    this.worldG = e.g; this.scene.add(e.g);
    return true;
  }

  // Im Hintergrund vorbauen (eine Kachel pro Aufruf), wenn man sich einer Garage nähert
  prewarm(key, room, W) {
    if (!room || !W || !W.buildChunk) return;
    const e = this.tileCache.get(key);
    if (e && !e.todo.length) return;
    this.tiles(key, room, W, 0);
  }

  // Welt-Kacheln einer Garage (zwischengespeichert, max. 4 Garagen)
  tiles(key, room, W, budget) {
    let e = this.tileCache.get(key);
    if (!e) {
      e = this.newTiles(room);
      this.tileCache.set(key, e);
      for (const [k, o] of this.tileCache) {
        if (this.tileCache.size <= 4) break;
        if (k === key || o.g === this.worldG) continue;
        o.g.traverse((m) => m.geometry && !m.userData.shared && m.geometry.dispose()); this.tileCache.delete(k);
      }
    }
    // schon gebaute Welt-Kacheln in voller Auflösung einfach kopieren (Geometrie geteilt, kostet fast nichts)
    if (e.todo.length && W.chunks) {
      const have = new Map();
      for (const c of W.chunks.values()) if (c.g && c.V === VPM) have.set(c.cx + ',' + c.cz, c.g);
      e.todo = e.todo.filter(([i, j]) => {
        const src = have.get(i * 32 + ',' + j * 32); if (!src) return true;
        const c = W.kopie(src); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.userData.shared = true; }); e.g.add(c); return false;
      });
    }
    while (e.todo.length && budget-- > 0) {
      const [i, j] = e.todo.shift();
      try { const c = W.buildChunk(i, j, VPM); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); e.g.add(c); } catch (err) { console.warn('Garage: Kachel', i, j, err); }
    }
    return e;
  }

  // Makler-Modell: dasselbe Gebäude grob (8 Voxel/m, Detailstufe – im Modell 1:30 kleiner als ein Pixel), zwischengespeichert
  modelOf(key, room, W) {
    this.modelCache ||= new Map();
    let g = this.modelCache.get(key);
    if (!g) {
      const e = this.newTiles(room); g = e.g;
      const have = new Map();
      if (W.chunks) for (const c of W.chunks.values()) if (c.g && (c.V === 8 || c.V === VPM)) have.set(c.cx + ',' + c.cz, c.g);
      for (const [i, j] of e.todo) {
        const src = have.get(i * 32 + ',' + j * 32);
        try { const c = src ? W.kopie(src) : W.buildChunk(i, j, 8); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); g.add(c); } catch (err) { console.warn('Modell: Kachel', i, j, err); }
      }
      this.modelCache.set(key, g);
    }
    return g.clone();
  }

  newTiles(R) {
    const rx = R.nz, rz = -R.nx, nx = R.nx, nz = R.nz;
    // Welt → Raum: x = (P − C)·r, z = (P − C)·n + CAR_Z, y = P.y − Boden
    const M = new THREE.Matrix4().set(
      rx, 0, rz, -(R.cx * rx + R.cz * rz),
      0, 1, 0, -R.y,
      nx, 0, nz, -(R.cx * nx + R.cz * nz) + CAR_Z,
      0, 0, 0, 1);
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(M);
    // Kacheln über dem Raum, vor dem Tor 14 m mehr (Blick hinaus)
    const toW = (x, z) => [R.cx + x * rx + (z - CAR_Z) * nx, R.cz + x * rz + (z - CAR_Z) * nz];
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of [[R.X0 - 3, R.Z0 - 14], [R.X1 + 3, R.Z0 - 14], [R.X0 - 3, R.Z1 + 3], [R.X1 + 3, R.Z1 + 3]]) { const p = toW(x, z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const CH = 32, todo = [];
    for (let j = Math.floor(z0 / CH); j <= Math.floor(z1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) todo.push([i, j]);
    return { g, todo };
  }

  // Einrichtung dieser Garage (state.decor) und Stellplätze (opt.slots = Ausbaustufen) bauen
  build(state, opt = {}) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
    this.lights.clear();
    this.raster = new Raster(this.R, opt.items || [], opt.slots || [0], opt.orte);
    const R = this.R, d = state.decor, neon = NEONS[state.neon];
    const pal = makePalette(neon);
    const root = new THREE.Group(); this.room = root; this.scene.add(root);
    this.bg.background = new THREE.Color(opt.night ? 0x0b0e16 : 0x9cc3e4);
    this.scene.background = null;   // Himmel kommt aus this.bg (sonst löscht der zweite Durchgang den Boden wieder)
    this.bgGround.material.color.setHex(opt.night ? 0x1c1d22 : 0x7d7a72);
    const gs = opt.slots || [0];
    const W = R.X1 - R.X0, Dp = R.Z1 - R.Z0;

    const WALLS = Object.fromEntries(Object.entries(WAENDE).map(([k, w]) => [k, { n: w.n, at: (a) => w.at(R, a) }]));
    this.bodenY = d.floor >= 1 ? F : 0; this.wandHell = d.walls >= 1 && !['glatt', 'holz'].includes(DECOR.walls.items[d.walls]?.art); this.wandVor = d.walls >= 1 ? F * 1.05 : 0.004;   // Belag: eine Voxel-Lage
    this.setObjekte();

    // --- Boden (Stufe 0 = Boden des Gebäudes): eine Lage über dem Rohboden, 24 px/m ---
    if (d.floor >= 1) {
      const pw = Math.round(W * VPM), ph = Math.round(Dp * VPM);
      const tex = pixelTex(pw, ph, (i, j) => {
        const x = R.X0 + (i + 0.5) / VPM, z = R.Z0 + (j + 0.5) / VPM;
        const bl = DECOR.floor.items[d.floor];
        switch (bl?.art) {
          case 'glatt': return bl.a;
          case 'schach': return (Math.floor((x - R.X0) * 2) + Math.floor((z - R.Z0) * 2)) % 2 ? bl.a : bl.b;
          case 'fliesen': return i % 18 === 0 || j % 18 === 0 ? bl.b : bl.a;
          case 'dielen': { const k = Math.floor(i / 4); return i % 4 === 0 || (j + k * 17) % 48 === 0 ? bl.b : (k * 7) % 5 === 0 && j % 7 < 5 ? 16 : bl.a; }   // Dielen 17 cm × 2 m
          case 'riffel': { const u = i % 8, w = j % 8; return (u < 4 && w < 4 && u === w) || (u >= 4 && w >= 4 && u - 4 === 7 - w) ? bl.b : bl.a; }
        }
        if (d.floor === 1) return (i % 18 === 0 || j % 18 === 0) ? 9 : 8;                                  // Fliesen 75 cm mit Fuge
        if (d.floor === 2) return 10;                                                                    // Epoxid (gelbe Linien: platzModell)
        return (Math.floor((x - R.X0) * 2) + Math.floor((z - R.Z0) * 2)) % 2 ? 12 : 13;                    // Schachbrett 50 cm
      }, pal);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), new THREE.MeshLambertMaterial({ map: tex }));
      m.rotation.x = -Math.PI / 2; m.position.set((R.X0 + R.X1) / 2, F, (R.Z0 + R.Z1) / 2); root.add(m);
    }
    // --- Wandverkleidung (Stufe 0 = Wand des Gebäudes): eine Lage vor den Wänden, bis unter die Fenster, Tore frei ---
    if (d.walls >= 1) {
      const panel = (wk, len, a0) => {
        const wins = R.wins.filter((w) => w.wall === wk), hT = Math.min(R.H, wins.length ? Math.min(...wins.map((w) => w.y0)) - 0.05 : R.H);
        const pw = Math.round(len * VPM), ph = Math.round(hT * VPM);
        if (pw < 2 || ph < 2) return;
        const tex = pixelTex(pw, ph, (i, jj) => {
          const j = ph - 1 - jj, a = a0 + (i + 0.5) / VPM, h = (j + 0.5) / VPM;
          if (wk === 'G' && R.doors.some((dr) => a > dr.x0 && a < dr.x1 && h < dr.h + 0.05)) return 0;
          const wv = DECOR.walls.items[d.walls], st = wv?.art === 'streifen' ? wv.a : 5;
          switch (wv?.art) {
            case 'glatt': return h < 0.17 ? 20 : wv.a;
            case 'stein': { const r = Math.floor(j / 3); return j % 3 === 0 || (i + (r & 1) * 3) % 7 === 0 ? wv.b : wv.a; }
            case 'holz': return i % 5 === 0 ? wv.b : h < 0.17 ? 29 : wv.a;
            case 'blech': return h < 0.17 ? 39 : i % 4 < 2 ? wv.a : wv.b;
            case 'halb': return h < 0.17 ? 39 : h < 1.25 ? wv.a : h < 1.32 ? 20 : 4;
          }
          if (d.walls === 1) return hash3(i >> 1, j >> 1, 9) < 0.08 ? 7 : 3;                               // Putz mit Flecken
          if (h >= 1.6 && h < 1.85) return st;                                                              // Rennstreifen
          if ((h >= 1.5 && h < 1.55) || (h >= 1.9 && h < 1.95)) return 20;
          if (h < 0.17) return 39;                                                                          // Sockelleiste
          return 4;
        }, pal);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, hT), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 }));
        const Wl = WALLS[wk], p = Wl.at(a0 + len / 2);
        m.position.set(p[0] + Wl.n[0] * F, hT / 2, p[1] + Wl.n[1] * F);
        m.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]);
        if (wk === 'L' || wk === 'B') m.scale.x = -1;   // dort läuft die Bildbreite gegen die Wand-Richtung
        root.add(m);
      };
      panel('G', W, R.X0); panel('B', W, R.X0); panel('L', Dp, R.Z0); panel('R', Dp, R.Z0);
    }

    // --- Stellplätze: Ausgebaut = gelbe Linien + Radstopper; auf glattem Boden und Epoxid sind die Linien immer da ---
    this.slotG = []; this.pal = pal; this.markY = d.floor >= 1 ? 0.006 : 0;   // Linien 6 mm über dem Belag, sonst flackern beide Flächen
    const linie = d.floor === 2 || DECOR.floor.items[d.floor]?.art === 'glatt';
    for (const i of this.raster.platzListe()) {
      const s = this.raster.platz(i); if (!(gs[i] >= 1 || linie)) continue;
      const grp = this.platzModell(gs[i] >= 1 && !this.raster.buehnen.some((p) => this.raster.aufPlatz(p) === i));
      grp.rotation.y = s.rot; grp.position.set(s.x, this.markY, s.z); root.add(grp); this.slotG[i] = grp;
    }

    // --- Licht: Leuchten über dem Raum verteilt (in hohen Hallen an langen Seilen), Punktlichter am Arbeitsplatz ---
    const hang = Math.min(R.H, 4.4), low = hang < 3, cx = this.stand.x, cz = Math.max(R.Z0 + 0.6, Math.min(R.Z1 - 1.2, this.stand.z));
    const cable = (x, z, y) => { if (R.H - y > 0.02) { const vb = voxBox([x - 0.03, y, z - 0.03, x + 0.03, R.H, z + 0.03]); vb.mb(x - 0.02, y, z - 0.02, x + 0.02, R.H, z + 0.02, 45); root.add(vb.mesh(pal)); } };
    const big = W * Dp > 200, sp = big ? 6 : 3;
    const grid = (sx, sz) => { const out = [], nx = Math.max(1, Math.round(W / sx)), nz = Math.max(1, Math.round(Dp / sz)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push([R.X0 + (i + 0.5) * W / nx, R.Z0 + (k + 0.5) * Dp / nz]); return out; };
    if (d.light === 0) {                                                // nackte Glühbirnen an der Strippe
      const pts = big ? grid(8, 8) : [[cx - 1.2, cz + 0.7]];
      for (const [x, z] of pts) { const y = hang - (low ? 0.3 : 0.79), vb = voxBox([x - 0.07, y - 0.15, z - 0.07, x + 0.07, y + 0.1, z + 0.07]); vb.mb(x - 0.06, y, z - 0.06, x + 0.06, y + 0.08, z + 0.06, 39); vb.mb(x - 0.06, y - 0.12, z - 0.06, x + 0.06, y, z + 0.06, 14); root.add(vb.mesh(pal)); cable(x, z, y + 0.08); }
      const p = new THREE.PointLight(0xffd59a, big ? 30 : 14, big ? 30 : 18, 1.4); p.position.set(cx - 1.2, hang - 0.6, cz + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(0xffd59a, 6, 12, 1.4); p2.position.set(cx + 1.5, hang - 0.9, cz + 3.2); this.lights.add(p2);
    } else if (d.light === 1) {                                         // Leuchtstoff-Wannen 1,5 m an Seilen
      for (const [xc, z] of grid(sp + 0.2, sp)) {
        const x0 = xc - 0.75, y = hang - (low ? 0.12 : 0.4), vb = voxBox([x0, y - 0.06, z - 0.1, x0 + 1.5, y + 0.14, z + 0.1]);
        vb.mb(x0, y + 0.04, z - 0.08, x0 + 1.5, y + 0.12, z + 0.08, 17); vb.mb(x0 + 0.04, y, z - 0.04, x0 + 1.46, y + 0.04, z + 0.04, 14);
        root.add(vb.mesh(pal)); cable(x0 + 0.2, z, y + 0.12); cable(x0 + 1.28, z, y + 0.12);
      }
      const p = new THREE.PointLight(0xf2f7ff, big ? 40 : 26, big ? 30 : 22, 1.2); p.position.set(cx, hang - 0.3, cz + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(0xf2f7ff, 12, 18, 1.2); p2.position.set(cx, hang - 0.3, cz - 3.5); this.lights.add(p2);
    } else {                                                            // LED-Panels 62 × 62 cm + RGB-Streifen über dem Sockel
      for (const [x, z] of grid(sp - 0.5, sp)) {
        const y = hang, vb = voxBox([x - 0.32, y - 0.06, z - 0.32, x + 0.32, y, z + 0.32]);
        vb.mb(x - 0.31, y - 0.04, z - 0.31, x + 0.31, y, z + 0.31, 39); vb.mb(x - 0.27, y - 0.05, z - 0.27, x + 0.27, y - 0.04, z + 0.27, 14);
        root.add(vb.mesh(pal)); if (R.H > hang + 0.05) { cable(x - 0.25, z, y); cable(x + 0.25, z, y); }
      }
      const strip = (wk, len, a0) => { const Wl = WALLS[wk], m = new THREE.Mesh(new THREE.BoxGeometry(len, F, F), new THREE.MeshBasicMaterial({ color: neon })), p = Wl.at(a0 + len / 2); m.position.set(p[0] + Wl.n[0] * F * 1.5, 0.17 + F / 2, p[1] + Wl.n[1] * F * 1.5); m.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]); root.add(m); };
      strip('L', Dp, R.Z0); strip('R', Dp, R.Z0); strip('B', W, R.X0);
      const xs = [R.X0, ...R.doors.flatMap((dr) => [dr.x0, dr.x1]).sort((p, q) => p - q), R.X1];
      for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.1) strip('G', xs[i + 1] - xs[i], xs[i]);
      const p = new THREE.PointLight(0xffffff, big ? 50 : 34, big ? 34 : 24, 1.1); p.position.set(cx, hang - 0.2, cz + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(neon, 10, 12, 1.5); p2.position.set(cx, 0.6, cz - 2.3); this.lights.add(p2);
    }
    this.lights.add(new THREE.HemisphereLight(0xffffff, 0x444444, d.light === 0 ? 0.3 : 0.55));
    // Lampen als Objekte leuchten wirklich (höchstens 5 Lichter, sonst wird es am Handy zäh)
    for (const p of this.raster.items.filter((q) => itemById(q.id)?.licht).slice(0, 5)) {
      const it = itemById(p.id), l = new THREE.PointLight(it.licht, it.kind === 'wand' ? 4 : 6, 7, 1.5);
      if (it.kind === 'wand') { const w = WAENDE[p.wall], q = w.at(R, p.a); l.position.set(q[0] + w.n[0] * 0.45, p.y + 0.3, q[1] + w.n[1] * 0.45); } else l.position.set(p.x, it.h * 0.95, p.z);
      this.lights.add(l);
    }
    this.sky.position.set(0, 3.4, R.Z0 - 5); this.sky.intensity = opt.night ? 12 : 70;
  }

  // Markierung eines Stellplatzes: gelbe Seitenlinien, dazu Radstopper
  platzModell(stopper) {
    const vb = voxBox([-1.5, 0, -3.1, 1.5, 0.2, 3.1]);
    for (const sx of [-1.4, 1.32]) vb.mb(sx, 0, -3.0, sx + 0.08, F, 3.0, 11);                        // gelbe Seitenlinien 8 cm
    if (stopper) for (const sx of [-0.75, 0.45]) { vb.mb(sx, 0, 2.15, sx + 0.3, 0.1, 2.3, 21); vb.mb(sx + 0.04, 0.06, 2.15, sx + 0.12, 0.1, 2.3, 42); vb.mb(sx + 0.18, 0.06, 2.15, sx + 0.26, 0.1, 2.3, 42); } // Radstopper 30 cm
    return vb.mesh(this.pal);
  }

  // ---------- Objekte im Raster ----------
  // Lage eines Objekts auf sein Modell übertragen
  setLage(m, p) {
    const it = itemById(p.id);
    if (it.kind === 'wand') { const w = WAENDE[p.wall], q = w.at(this.R, p.a); m.position.set(q[0] + w.n[0] * this.wandVor, p.y, q[1] + w.n[1] * this.wandVor); m.rotation.y = Math.atan2(w.n[0], w.n[1]); }
    else { m.position.set(p.x, this.bodenY, p.z); m.rotation.y = p.r * Math.PI / 2; }
  }
  setObjekte() {
    this.objekte.clear();
    for (const p of this.raster.items) {
      if (itemById(p.id).kind === 'buehne') continue;
      const m = itemModell(p.id); m.userData.p = p; this.setLage(m, p); this.objekte.add(m);
    }
    this.setLift();
  }
  // Quader eines Objekts im Raum [min, max] (Greifen, Knöpfe, Kamera)
  box(p) {
    const it = itemById(p.id);
    if (it.kind !== 'wand') { const r = rechteck(p), h = it.kind === 'platz' ? (this.parkList.some((q) => q.slot === p.i) ? 1.2 : 0.12) : Math.max(it.kind === 'buehne' ? 0.4 : it.h, 0.12); return [new THREE.Vector3(r[0], 0, r[1]), new THREE.Vector3(r[2], h, r[3])]; }
    const w = WAENDE[p.wall], q = w.at(this.R, p.a), b = it.w * WAND / 2, ax = Math.abs(w.n[1]), az = Math.abs(w.n[0]);
    const x1 = q[0] + w.n[0] * 0.2, z1 = q[1] + w.n[1] * 0.2;
    return [new THREE.Vector3(Math.min(q[0], x1) - ax * b, p.y, Math.min(q[1], z1) - az * b), new THREE.Vector3(Math.max(q[0], x1) + ax * b, p.y + it.h * WAND, Math.max(q[1], z1) + az * b)];
  }
  // Objekt in die Hand nehmen (p = Startplatz). Es steht dabei nicht in raster.items
  // mit: Bühne, die auf dem Stellplatz in der Hand steht und mitwandert
  nimm(p, mit = null) {
    this.lege();
    const it = itemById(p.id), group = new THREE.Group(), e = { id: p.id, p: { ...p }, it, group };
    if (it.kind === 'buehne') { const L = buildStage(it, this.model?.dims.W || 1.8, this.R.H); L.setHeight(0.12); e.mesh = L.group; }
    else if (it.kind === 'platz') { e.mit = mit; e.mesh = this.platzModell(!mit); if (mit) { const L = buildStage(itemById(mit.id), 1.85, this.R.H); L.setHeight(0.1); L.setSwing(1); e.mesh.add(L.group); } this.raster.ohne = p.i; if (this.slotG[p.i]) this.slotG[p.i].visible = false; }
    else e.mesh = itemModell(p.id);
    group.add(e.mesh);
    e.feld = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x39d353, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); e.feld.renderOrder = 3; group.add(e.feld);
    this.edit = e; this.scene.add(group); this.zeigeRaster(it); this.bewege(p);
    if (it.kind === 'buehne') this.fahrt = 1;
    return e;
  }
  bewege(p) {
    const e = this.edit; if (!e) return;
    e.p = p; e.grund = this.raster.pruefe(p);
    if (e.mit && !e.grund) { const o = [...this.raster.orte]; o[p.i] = p; const q = new Raster(this.R, this.raster.items, this.raster.slots, o); e.grund = q.pruefe(q.raste(e.mit.id, p.x, p.z, p.r)); }   // die Bühne darauf braucht mehr Platz
    this.setLage(e.mesh, p);
    if (e.it.kind === 'buehne') this.setLift();   // auf der Arbeitsbühne steht das Auto beim Verschieben mit darauf
    if (e.it.kind === 'buehne' || e.it.kind === 'platz') this.parkLage();
    if (e.it.kind !== 'wand') e.mesh.position.y = e.it.kind === 'platz' ? this.markY : e.mesh.position.y + (e.it.kind === 'teppich' ? 0.02 : 0);
    const f = e.feld, b = this.box(p); f.material.color.setHex(e.grund ? 0xe74c3c : 0x39d353);
    if (e.it.kind === 'wand') { const w = WAENDE[p.wall], q = w.at(this.R, p.a); f.scale.set(e.it.w * WAND, e.it.h * WAND, 1); f.rotation.set(0, Math.atan2(w.n[0], w.n[1]), 0); f.position.set(q[0] + w.n[0] * 0.06, p.y + e.it.h * WAND / 2, q[1] + w.n[1] * 0.06); if (this.rasterWand !== p.wall) this.zeigeRaster(e.it, p.wall); }
    else { f.scale.set(b[1].x - b[0].x, b[1].z - b[0].z, 1); f.rotation.set(-Math.PI / 2, 0, 0); f.position.set(p.x, 0.075, p.z); }
  }
  drehe() {
    const e = this.edit; if (!e || e.it.kind === 'wand') return false;
    const r = (e.p.r + 1) % 4; this.bewege(this.raster.raste(e.id, e.p.x, e.p.z, r)); return true;
  }
  // Hand leeren (ohne zu platzieren)
  lege() {
    if (this.rasterG) { this.scene.remove(this.rasterG); this.rasterG.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.rasterG = null; }
    const e = this.edit; if (!e) return; this.edit = null;
    this.scene.remove(e.group); e.feld.geometry.dispose(); e.feld.material.dispose();
    if (e.it.kind === 'platz') { this.raster.ohne = 0; if (this.slotG[e.p.i]) this.slotG[e.p.i].visible = true; }
  }
  // Gepunktetes Raster: Boden 1 × 1 m oder die Wand 0,5 × 0,5 m, dazu gesperrte Flächen (rot: gekaufte Stellplätze, für Bühnen blau, weil sie dort einrasten; gelb: vor dem Tor)
  zeigeRaster(it, wand = null) {
    if (this.rasterG) { this.scene.remove(this.rasterG); this.rasterG.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    const R = this.R, g = this.rasterG = new THREE.Group(); this.scene.add(g); this.rasterWand = wand;
    const pts = [], q = 0.02, punkt = (u, v) => pts.push(u - q, v - q, u + q, v - q, u + q, v + q, u - q, v - q, u + q, v + q, u - q, v + q);
    const netz = (U, Vv, st) => { const du = U[U.length - 1] - U[0], dv = Vv[Vv.length - 1] - Vv[0]; for (const u of U) for (let k = 0, n = Math.round(dv / st); k <= n; k++) punkt(u, Vv[0] + dv * k / n); for (const v of Vv) for (let k = 0, n = Math.round(du / st); k <= n; k++) punkt(U[0] + du * k / n, v); };
    const flaeche = (r, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set((r[0] + r[2]) / 2, 0.055, (r[1] + r[3]) / 2); g.add(m); };
    const geo = new THREE.BufferGeometry(), pos = [];
    if (it.kind === 'wand') {
      if (!wand) return;
      const w = WAENDE[wand], H = wandHoehe(R), ys = []; for (let y = 0; y <= H + 0.01; y += WAND) ys.push(y);
      netz(linien(w.lo(R), w.hi(R), WAND), ys, 0.125);
      for (let i = 0; i < pts.length; i += 2) { const [x, z] = w.at(R, pts[i]); pos.push(x + w.n[0] * 0.07, pts[i + 1], z + w.n[1] * 0.07); }
    } else {
      netz(linien(R.X0, R.X1), linien(R.Z0, R.Z1), 0.2);
      for (let i = 0; i < pts.length; i += 2) pos.push(pts[i], 0.07, pts[i + 1]);
      if (it.kind !== 'teppich') { for (const r of this.raster.stellplaetze()) flaeche(r, it.kind === 'buehne' ? 0x3498db : 0xe74c3c); if (it.kind !== 'buehne') for (const r of this.raster.torzonen()) flaeche(r, 0xf1c40f); }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: it.kind === 'wand' && this.wandHell ? 0x30343a : 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })));
  }
  strahl(nx, ny) { this.camera.updateMatrixWorld(); this.ray ||= new THREE.Raycaster(); this.ray.setFromCamera({ x: nx, y: ny }, this.camera); return this.ray.ray; }
  // Objekt unter dem Finger (nx, ny: Bild −1…1): das in der Hand oder ein aufgestelltes
  trifft(nx, ny, nurHand = false) {
    const ray = this.strahl(nx, ny), b3 = new THREE.Box3(), v = new THREE.Vector3(); let best = null;
    for (const p of nurHand ? [this.edit?.p].filter(Boolean) : [...this.raster.items, ...this.raster.platzListe().map((i) => { const { x, z, r } = this.raster.platz(i); return { id: 'stellplatz', i, x, z, r }; })]) {
      const [a, b] = this.box(p), rand = nurHand ? 0.15 : 0; b3.set(a, b).expandByScalar(rand);
      if (!ray.intersectBox(b3, v)) continue;
      let d = v.distanceTo(ray.origin); if (itemById(p.id).kind === 'teppich') d += 0.5; if (itemById(p.id).kind === 'buehne') d += 0.3; if (p.id === 'stellplatz') d += 0.6;
      if (!best || d < best.d) best = { p, d };
    }
    // Stellplatz mit Bühne: Antippen greift die Bühne, den ganzen Platz verschiebt man über „Stellplätze → Verschieben“
    const p = best?.p; return p?.id === 'stellplatz' && !nurHand ? this.raster.buehnen.find((q) => this.raster.aufPlatz(q) === p.i) || p : p || null;
  }
  // Auto unter dem Finger: { model, id } (id fehlt beim eigenen Auto auf dem Arbeitsplatz). Möbel davor verdecken es, Bühnen und Teppiche nicht
  trifftAuto(nx, ny) {
    const ray = this.strahl(nx, ny).clone(), b3 = new THREE.Box3(), v = new THREE.Vector3(), inv = new THREE.Matrix4(); let best = null, d0 = Infinity;
    for (const c of [{ model: this.model }, ...this.parkList]) {
      if (!c.model) continue;
      const { group, dims } = c.model; group.updateWorldMatrix(true, false);
      b3.min.set(-dims.W / 2, 0, dims.rear); b3.max.set(dims.W / 2, 1.5, dims.front);
      if (!ray.clone().applyMatrix4(inv.copy(group.matrixWorld).invert()).intersectBox(b3, v)) continue;
      const d = v.applyMatrix4(group.matrixWorld).distanceTo(ray.origin);
      if (d < d0) { d0 = d; best = c; }
    }
    if (!best) return null;
    for (const p of this.raster.items) {
      if (['teppich', 'buehne'].includes(itemById(p.id).kind)) continue;
      b3.set(...this.box(p));
      if (!b3.containsPoint(ray.origin) && ray.intersectBox(b3, v) && v.distanceTo(ray.origin) < d0) return null;
    }
    return best;
  }
  // Finger auf Boden bzw. Wand: { x, z } oder { wall, a, y }
  zeiger(nx, ny, wand) {
    const ray = this.strahl(nx, ny), R = this.R, o = ray.origin, d = ray.direction;
    if (!wand) { if (d.y > -0.03) return null; const t = -o.y / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
    let best = null;
    for (const [wall, w] of Object.entries(WAENDE)) {
      const [px, pz] = w.at(R, 0), dn = d.x * w.n[0] + d.z * w.n[1]; if (dn > -1e-4) continue;
      const t = w.n[0] ? (px - o.x) / d.x : (pz - o.z) / d.z; if (t <= 0 || (best && t > best.t)) continue;
      best = { t, wall, a: w.n[0] ? o.z + d.z * t : o.x + d.x * t, y: o.y + d.y * t };
    }
    return best;
  }
  ziehe(z, dx = 0, dy = 0) {
    const e = this.edit; if (!e || !z) return;
    if (e.it.kind === 'wand') this.bewege(this.raster.rasteWand(e.id, z.wall, z.a + dx, z.y + dy)); else this.bewege(this.raster.raste(e.id, z.x + dx, z.z + dy, e.p.r));
  }
  // Ist die Mitte des Objekts (Startplatz p) gut im Bild?
  imBild(p) {
    const [a, b] = this.box(p), v = a.add(b).multiplyScalar(0.5); this.camera.updateMatrixWorld(); v.project(this.camera);
    return v.z < 1 && Math.abs(v.x) < 0.93 && v.y > -0.75 && v.y < 0.9;
  }
  // Startplatz ohne freie Stelle: dort, wo man gerade hinschaut
  mitteImBild(id) {
    const wand = itemById(id).kind === 'wand'; let erst = null;
    for (const y of [0, 0.2, -0.2, 0.4, -0.4, 0.6, 0.75]) for (const x of [0, -0.4, 0.4]) {
      const z = this.zeiger(x, y, wand); if (!z) continue;
      const p = wand ? this.raster.rasteWand(id, z.wall, z.a, z.y) : this.raster.raste(id, z.x, z.z, 0);
      if (this.imBild(p)) return p;
      erst ||= p;
    }
    return erst || (wand ? this.raster.rasteWand(id, 'L', (this.R.Z0 + this.R.Z1) / 2, 1.5) : this.raster.raste(id, this.stand.x, this.stand.z, 0));
  }
  // Kamera beim Einrichten: einmal beim Öffnen aus einer oberen Raumecke auf den Boden, danach dreht nur noch der Spieler
  dekoZiel() {
    const R = this.R;
    this.uYawT = this.uPitchT = 0; this.uZoomT = 1;
    const kl = (v, lo, hi, m) => (hi - lo < 2 * m ? (lo + hi) / 2 : Math.max(lo + m, Math.min(hi - m, v)));
    const e = this.eckPose(kl(this.stand.x, R.X0, R.X1, 3.6), kl(this.stand.z, R.Z0, R.Z1, 3.6), 0.2, 7.5, 5.2);
    this.deko = { pos: e.pos.toArray(), look: e.look.toArray(), want: e.want };
  }
  dekoPose() { if (!this.deko) this.dekoZiel(); const d = this.deko; return { pos: new THREE.Vector3(...d.pos), look: new THREE.Vector3(...d.look), want: d.want }; }
  // Blick auf (x, z) aus der Raumecke mit dem meisten Platz (bevorzugt hinten im Raum, mit Blick zum Tor)
  eckPose(x, z, y, want, up = 0) {
    const look = new THREE.Vector3(x, y, z); let best = null;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const pos = new THREE.Vector3(Math.max(this.R.X0 + 0.35, Math.min(this.R.X1 - 0.35, x + sx * 4.6)), Math.min(up || 2.6, this.R.H - 0.35), Math.max(this.R.Z0 + 0.35, Math.min(this.R.Z1 - 0.35, z + sz * 5.4)));
      const f = pos.distanceTo(look) + (sz > 0 ? 1 : 0) + (sx > 0 ? 0.2 : 0); if (!best || f > best.f) best = { f, pos };
    }
    return { raum: true, pos: best.pos, look, want };
  }
  // Möbel, in denen die Kamera steckt oder die das Auto verdecken, kurz ausblenden
  updateSicht() {
    const c = this.camPos, L = this.camLook, zu = this.view !== 'deko' && this.view !== 'home';
    for (const m of this.objekte.children) {
      const p = m.userData.p, it = itemById(p.id); if (it.kind === 'teppich') continue;
      const [a, b] = this.box(p), drin = (q, r) => q.x > a.x - r && q.x < b.x + r && q.z > a.z - r && q.z < b.z + r && q.y < b.y + r && q.y > a.y - r;
      let weg = drin(c, this.frei ? 0.1 : 0.25);
      if (zu && !weg && it.kind !== 'wand') for (let t = 0.1; t < 0.75 && !weg; t += 0.08) weg = drin({ x: c.x + (L.x - c.x) * t, y: c.y + (L.y - c.y) * t, z: c.z + (L.z - c.z) * t }, 0.05);
      m.visible = !weg;
    }
  }

  // geparkte Autos (Modelle aus main.js): list = [{ model, slot }]
  setParked(list) {
    for (const c of [...this.parked.children]) this.parked.remove(c);
    this.parkList = list.filter((q) => this.R.slots[q.slot]);
    for (const { model } of this.parkList) { model.body.rotation.set(0, 0, 0); if (model.hood) model.hood.set(0); this.parked.add(model.group); }
    this.parkLage();
  }
  // auf ihren Stellplatz stellen, auf einer Bühne mittig darauf; der Platz in der Hand nimmt sein Auto mit
  parkLage() {
    for (const { model, slot } of this.parkList) {
      const e = this.edit, hand = e?.it.kind === 'platz' && e.p.i === slot;
      const s = hand ? { x: e.p.x, z: e.p.z, rot: e.p.r * Math.PI / 2 } : this.raster.platz(slot);
      const L = [...this.raster.buehnen, ...(e?.it.kind === 'buehne' ? [e.p] : [])].find((p) => this.raster.aufPlatz(p) === slot) || (hand && e.mit);
      const x = L && !hand ? L.x : s.x, z = L && !hand ? L.z : s.z, stufe = L ? itemById(L.id).stufe : 0;
      const g = model.group, c = (model.dims.front + model.dims.rear) / 2;
      g.rotation.set(0, s.rot, 0);
      g.position.set(x - Math.sin(s.rot) * c, this.bodenY + (stufe && BUEHNE_RAD.has(stufe) ? 0.13 : 0), z - Math.cos(s.rot) * c);
      g.userData.stand = { x, z, rot: s.rot, W: model.dims.W, L: model.dims.L };   // Umriss für die Lauf-Kamera
    }
  }

  // ---------- Rolltor, Hebebühne, Auto, Kamera ----------
  buildGate() {
    // Rolltor im Arbeitsplatz-Tor (Größe des Tors), Lamellen 12,5 cm in 24 Voxeln/m, rollt nach oben in den Wickelkasten
    for (const o of [this.gate, this.gateFix]) if (o) { this.scene.remove(o); o.traverse((q) => q.geometry?.dispose()); }
    const R = this.R, dr = R.doors.find((q) => q.lift) || R.doors[0];
    const GW = dr.x1 - dr.x0, GH = dr.h, cx = (dr.x0 + dr.x1) / 2;
    const nx = Math.round(GW * VPM), ny = Math.round(GH * VPM), g = new VoxGrid(nx, ny, 5);
    const pal = [, { color: 0x4a4d52, jitter: 0.03 }, { color: 0x9da3a8, jitter: 0.05 }, { color: 0xe8a33a, jitter: 0.03 }, { color: 0x1a1a1a, jitter: 0.02 }, { color: 0x55595e, jitter: 0.04 }];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.set(x, y, 1, 1); g.set(x, y, 2, 1); if (y % 3 === 0) g.set(x, y, 3, 2); }
    const hc = nx >> 1;
    for (let x = hc - 4; x <= hc + 3; x++) g.set(x, 22, 3, 3); g.set(hc - 4, 21, 3, 3); g.set(hc + 3, 21, 3, 3); // Griff 33 cm auf 0,9 m
    g.set(hc + 6, 19, 3, 4); g.set(hc + 6, 20, 3, 2);                                                         // Schloss
    this.gate = new THREE.Group(); this.gate.position.set(cx, GH, 0);
    const m = geometriesToGroup(g.mesh(pal, F, [-GW / 2, 0, R.Z0 + F]), { castShadow: false }); m.position.y = -GH;
    this.gate.add(m);
    // Wickelkasten (25 × 30 cm) und Führungsschienen innen vor der Torwand
    const f = new VoxGrid(nx + 6, 8, 8);
    f.box(0, 0, 0, nx + 5, 7, 7, 5);
    const rails = new VoxGrid(nx + 6, ny, 2);
    rails.box(0, 0, 0, 1, ny - 1, 1, 5); rails.box(nx + 4, 0, 0, nx + 5, ny - 1, 1, 5);
    const fix = new THREE.Group();
    fix.add(geometriesToGroup(f.mesh(pal, F, [-GW / 2 - 3 * F, GH, R.Z0 + F]), { castShadow: false }), geometriesToGroup(rails.mesh(pal, F, [-GW / 2 - 3 * F, 0, R.Z0 + 4 * F]), { castShadow: false }));
    fix.position.x = cx;
    this.gateFix = fix;
    this.scene.add(this.gate, fix);
  }

  setCar(model) {
    if (this.model) this.model.group.removeFromParent();
    this.model = model;
    if (!model) return;
    this.carSlot.add(model.group);
    this.setLift();
    if (model.hood) model.hood.set(this.hoodE);
    if (model.trunk) model.trunk.set(this.trunkE);
    this.place();
  }

  // Bühne passend zu Stufe, Raum und Auto bauen
  setLift() {
    const held = this.edit?.it.kind === 'buehne' ? this.edit.p : null, alle = held ? [...this.raster.items, held] : this.raster.items, act = this.raster.arbeit(alle);
    this.stand = this.raster.stand(alle); this.arbeitP = act === held ? null : act;
    // die übrigen Bühnen stehen unten
    const rest = this.raster.buehnen.filter((p) => p !== act), key = JSON.stringify([rest, this.R.H, this.bodenY]);
    if (key !== this.buehnenKey) {
      this.buehnenKey = key; this.buehnenG.traverse((o) => o.geometry?.dispose()); this.buehnenG.clear();
      for (const p of rest) { const L = buildStage(itemById(p.id), 1.85, this.R.H); L.setHeight(0.1); L.setSwing(1); this.setLage(L.group, p); L.group.userData = { p, fest: L.fest }; this.buehnenG.add(L.group); }
    }
    const it = this.buehne, m = this.model;
    if (!it || !m) { if (this.lift) { this.lift.group.removeFromParent(); this.lift = null; } }
    else if (!this.lift || this.lift.id !== it.id || Math.abs(this.lift.W - m.dims.W) > 0.01 || this.lift.H !== this.R.H) {
      if (this.lift) this.lift.group.removeFromParent();
      this.lift = buildStage(it, m.dims.W, this.R.H); this.lift.H = this.R.H; this.lift.id = it.id;
      this.lift.group.position.z = CAR_Z; this.carSlot.add(this.lift.group);
    }
    // carSlot: Arbeitsplatz-Koordinaten (Auto bei x = 0, z = CAR_Z, Front +z) → Raum
    const s = this.stand, a = s.r * Math.PI / 2;
    this.carSlot.rotation.y = a; this.carSlot.position.set(s.x - Math.sin(a) * CAR_Z, 0, s.z - Math.cos(a) * CAR_Z); this.carSlot.updateMatrixWorld(true);
  }
  toRoom(v) { return this.carSlot.localToWorld(v); }
  toSlot(v) { return this.carSlot.worldToLocal(v); }
  // Höhe, um die das Auto auf der ganz ausgefahrenen Bühne steht
  hubAuto() { const m = this.model, L = this.lift; return L ? Math.max(0, L.max - (L.wheels || !m ? 0 : m.body.position.y)) : 0; }

  // Auto setzen: Fahrweg-Stelle this.fahrt (0 = draußen, 1 = auf dem Stand), Bühne hebt Karosserie oder Räder an
  place() {
    const m = this.model; if (!m) return;
    const L = this.lift, rideH = m.body.position.y, low = !L ? 0 : L.wheels ? 0.13 : Math.min(0.12, rideH - 0.02), h = L ? low + (L.max - low) * this.liftE : 0;
    if (L) { L.setHeight(h); L.setSwing(this.swingE); }
    const mid = (m.dims.front + m.dims.rear) / 2, by = this.bodenY;   // by: Dicke des Bodenbelags
    if (L) L.group.position.y = by;
    let y = by + (!L ? 0 : L.wheels ? h : Math.max(0, h - rideH));
    if (this.fahrt >= 1) { m.group.position.set(0, y, CAR_Z - mid); m.group.rotation.set(0, 0, 0); }
    else {
      const q = this.wegStelle(this.fahrt), p = this.toSlot(new THREE.Vector3(q.x, 0, q.z)), a = q.h - this.stand.r * Math.PI / 2;
      if (L && L.wheels) { const u = Math.max(0, Math.min(1, 1 - (this.weglaenge() * (1 - this.fahrt) - 0.4) / 2.6)); y = by + h * u; }
      m.group.position.set(p.x - Math.sin(a) * mid, y, p.z - Math.cos(a) * mid); m.group.rotation.set(0, a, 0);
    }
    m.body.rotation.set(0, 0, 0); // immer gerade (keine Neigung aus der Stadt)
  }
  weglaenge() { const w = this.raster.weg(this.stand); return w[w.length - 1].s; }
  wegStelle(u) {
    const w = this.raster.weg(this.stand), s = u * w[w.length - 1].s;
    let i = 1; while (i < w.length - 1 && w[i].s < s) i++;
    const a = w[i - 1], b = w[i], f = Math.max(0, Math.min(1, (s - a.s) / Math.max(1e-6, b.s - a.s)));
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + (b.h - a.h) * f, rev: b.rev };
  }

  // Kamera-Ansichten relativ zum Auto
  // focus: Kamera zielt auf das echte Teil im gebauten Auto ('wheel', 'nitro', 'exhaust'), sonst feste Ansicht
  setView(name, focus = null) { this.freiEnde(); if (name !== this.view || focus !== this.focus) { this.uYawT = 0; this.uPitchT = 0; this.uZoomT = 1; } this.view = name; this.focus = focus; }
  focusPose() {
    const m = this.model; if (!m || !this.focus) return null;
    this.carSlot.updateMatrixWorld(true);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (this.focus === 'wheel' || this.focus === 'fender') {
      const w = m.wheels.filter((x) => x.front).sort((a, b) => b.pivot.position.x - a.pivot.position.x)[0]; if (!w) return null;
      const c = this.toSlot(w.pivot.getWorldPosition(V3(0, 0, 0))), q = this.carSlot.quaternion.clone().invert().multiply(w.pivot.getWorldQuaternion(new THREE.Quaternion()));
      const n = V3(1, 0, 0).applyQuaternion(q); n.y = 0; n.normalize();
      const a = Math.atan2(n.z, n.x) + WHEEL_YAW, far = this.focus === 'fender' ? 2.3 : 1.45;
      return { pos: V3(c.x + Math.cos(a) * far, c.y + 0.16 * far, c.z + Math.sin(a) * far), look: c };
    }
    if (this.focus === 'nitro') {
      if (!m.nitroAt) return null;
      const c = this.toSlot(m.body.localToWorld(V3(...m.nitroAt))), back = Math.sign(c.z - CAR_Z) || -1;
      return { pos: V3(c.x + 0.9, c.y + 2.0, c.z + back * 1.25), look: c };
    }
    if (this.focus === 'tail') {   // Rückleuchten tönen: von schräg hinten, leicht von oben auf die Leuchten
      const l = m.tailLight?.lights?.[0]; if (!l) return null;
      const look = this.toSlot(m.body.localToWorld(V3(0, l.position.y, l.position.z))), back = Math.sign(look.z - CAR_Z) || -1;
      return { pos: V3(look.x + 1.2, look.y + 0.45, look.z + back * 2.3), look };
    }
    if (this.focus === 'exhaust') {
      const t = m.exOut; if (!t || !t.length) return null;
      const c = V3(0, 0, 0), d = V3(0, 0, 0);
      for (const [x, y, z, ux, uy, uz] of t) { c.add(V3(x, y, z)); d.add(V3(ux, uy, uz)); }
      c.multiplyScalar(1 / t.length); d.normalize();
      let spread = 0; for (const [x, y, z] of t) spread = Math.max(spread, c.distanceTo(V3(x, y, z)));
      const end = Math.sign(c.z) || -1, off = V3(d.x + 0.65, c.y > 0.7 ? 0.8 : 0.45, d.z * 0.6 + 0.8 * end).normalize();
      if (d.y > 0.6) c.y -= 0.25;
      const far = Math.min(3.4, 1.9 + spread * 1.2);
      const look = this.toSlot(m.group.localToWorld(c.clone()));
      return { pos: look.clone().addScaledVector(off, far), look };
    }
    return null;
  }
  // ---------- Frei umsehen und laufen (WASD, links wischen = laufen, rechts wischen = umschauen) ----------
  // this.frei = { yaw, pitch, … } solange man läuft; jede neue Ansicht (setView, Ein-/Ausfahrt) beendet es
  freiStart() {
    if (this.frei || this.anim) return this.frei;
    const d = this.camLook.clone().sub(this.camPos).normalize(), yaw = Math.atan2(d.x, d.z), pitch = Math.asin(d.y);
    this.uYaw = this.uYawT = this.uPitch = this.uPitchT = 0; this.uZoom = this.uZoomT = 1; this.cv = null;
    return (this.frei = { yaw, pitch, yawT: yaw, pitchT: pitch, vx: 0, vz: 0, fov: 62 });
  }
  freiEnde() { this.frei = null; this.lauf = null; }
  schauen(dx, dy) { const f = this.freiStart(); if (!f) return; f.yawT -= dx; f.pitchT = Math.max(-1.25, Math.min(1.25, f.pitchT - dy)); }
  // Hindernisse als gedrehte Rechtecke { x, z, rot, hx, hz }: Auto, Hebebühne, geparkte Autos, Möbel, Pfeiler
  hindernisse() {
    const out = [], s = this.stand, m = this.model, rot = s.r * Math.PI / 2, W = m ? m.dims.W : 1.8;
    const quader = (x0, z0, x1, z1) => out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, rot: 0, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 });
    if (m) out.push({ x: s.x, z: s.z, rot, hx: W / 2, hz: m.dims.L / 2 });
    const saeulen = (fest, q, a) => { for (const [x, z, hx, hz] of fest || []) out.push({ x: q.x + Math.cos(a) * x + Math.sin(a) * z, z: q.z - Math.sin(a) * x + Math.cos(a) * z, rot: a, hx, hz }); };
    saeulen(this.lift?.fest, s, rot); for (const g of this.buehnenG.children) saeulen(g.userData.fest, g.userData.p, g.userData.p.r * Math.PI / 2);
    for (const g of this.parked.children) { const q = g.userData.stand; if (q) out.push({ x: q.x, z: q.z, rot: q.rot, hx: q.W / 2, hz: q.L / 2 }); }
    for (const p of this.raster.items) { if (itemById(p.id).kind !== 'boden') continue; const [a, b] = this.box(p); quader(a.x, a.z, b.x, b.z); }
    for (const o of this.R.obst) quader(...o);
    return out;
  }
  updateFrei(dt) {
    const f = this.frei, R = this.R, l = this.lauf || { x: 0, y: 0 }, W = 0.35;   // W: Abstand zur Wand (davor hängen Poster und Regale)
    const e = 1 - Math.exp(-dt * 20); f.yaw += (f.yawT - f.yaw) * e; f.pitch += (f.pitchT - f.pitch) * e;
    // Stick vor/zurück und seitlich in Blickrichtung, weich anlaufen und abbremsen
    const n = Math.max(1, Math.hypot(l.x, l.y)), v = 2.8 / n, si = Math.sin(f.yaw), co = Math.cos(f.yaw), b = 1 - Math.exp(-dt * 10);
    f.vx += ((si * l.y - co * l.x) * v - f.vx) * b; f.vz += ((co * l.y + si * l.x) * v - f.vz) * b;
    const c = this.camPos, geht = Math.hypot(f.vx, f.vz) > 0.02;
    if (geht) {
      const q = laufSchritt(c.x, c.z, f.vx * dt, f.vz * dt, [R.X0 + W, R.Z0 + 0.6, R.X1 - W, R.Z1 - W], this.hindernisse());
      c.x = q[0]; c.z = q[1];
      c.y += (Math.min(1.65, R.H - 0.3) - c.y) * (1 - Math.exp(-dt * 3));   // von der Übersicht auf Augenhöhe
    }
    this.camLook.set(c.x + si * Math.cos(f.pitch) * 3, c.y + Math.sin(f.pitch) * 3, c.z + co * Math.cos(f.pitch) * 3);
  }
  orbitBy(dx, dy) { this.uYawT -= dx * 0.008; this.uPitchT = Math.max(-0.5, Math.min(0.9, this.uPitchT + dy * 0.005)); }
  zoomBy(f) { if (this.frei) { this.frei.fov = Math.max(30, Math.min(75, this.frei.fov * f)); return; } this.uZoomT = Math.max(0.45, Math.min(1.8, this.uZoomT * f)); }
  viewPose(name) {
    if (name === 'deko') return this.dekoPose();
    const p = this.slotPose(name);   // relativ zum Auto → Raum
    if (!p.raum) { this.toRoom(p.pos); this.toRoom(p.look); }
    return p;
  }
  slotPose(name) {
    const m = this.model, H = this.hubAuto() * this.liftE;
    const d = m ? m.dims : { L: 4.4, W: 1.8, front: 2.2, rear: -2.2 }, fz = CAR_Z + (d.front - d.rear) / 2, rz = CAR_Z - (d.front - d.rear) / 2;
    const rearEngine = m && m.hood && m.hood.dir > 0;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const fp = name === this.view && this.focusPose(); if (fp) return fp;
    switch (name) {
      // Übersicht aus der Ecke vor dem Auto (rechts, oben), in großen Hallen wie früher; want: Bildausschnitt wie aus 6,5 m
      case 'home': { const R = this.R, s = this.stand; if (s.r || Math.abs(s.x) > 0.6 || Math.abs(s.z - CAR_Z) > 0.9) return this.eckPose(s.x, s.z, 0.8, 6.5); return { raum: true, pos: V3(Math.min(3.4, R.X1 - 0.35), Math.min(2.6, R.H - 0.35), Math.min(7.2, R.Z1 - 0.35)), look: V3(-0.2, 0.8, CAR_Z), want: 6.5 }; }
      case 'over': return { pos: V3(3.7, H + 1.8, CAR_Z + 4.5), look: V3(0, H + 0.5, CAR_Z) };
      case 'engine': return rearEngine
        ? { pos: V3(0.9, H + 2.5, rz - 2.3), look: V3(0, H + 0.5, rz + 0.9) }
        : { pos: V3(0.9, H + 2.5, fz + 2.3), look: V3(0, H + 0.5, fz - 0.9) };
      case 'front': return { pos: V3(1.7, H + 1.3, fz + 3.4), look: V3(0, H + 0.5, fz - 0.3) };
      case 'wheel': return { pos: V3(d.W / 2 + 1.7, H + 0.55, fz + 0.55), look: V3(d.W / 2 - 0.1, H + 0.36, fz - 1.05) };
      case 'side': return { pos: V3(5.2, H + 0.7, CAR_Z), look: V3(0, H + 0.4, CAR_Z) };
      case 'under': return { pos: V3(3.1, 0.45, CAR_Z + 4.0), look: V3(0, H + 0.1, CAR_Z) };
      case 'trunk': return rearEngine
        ? { pos: V3(0.9, H + 2.4, fz + 1.4), look: V3(0, H + 0.7, fz - 0.7) }
        : { pos: V3(0.9, H + 2.4, rz - 1.4), look: V3(0, H + 0.7, rz + 0.7) };
      case 'rear': return { pos: V3(2.3, Math.max(0.5, H - 0.25), rz - 1.45), look: V3(0, H + 0.15, rz + 0.7) };
      default: return this.slotPose('home');
    }
  }

  // Kamerafahrt mit gedämpfter Feder (weich an, weich aus); Position läuft auf einem Bogen ums Auto, nie quer hindurch
  glide(p, dt) {
    if (!this.cv) this.cv = { a: 0, r: 0, y: 0, px: 0, py: 0, pz: 0 };
    const v = this.cv, T = 0.42, om = 2 / T, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const damp = (cur, tgt, key) => { const ch = cur - tgt, tmp = (v[key] + om * ch) * dt; v[key] = (v[key] - om * tmp) * ex; return tgt + (ch + tmp) * ex; };
    const cx = this.stand.x, cz = this.stand.z;
    if (this.view === 'deko' || this.dekoAus > 0) {   // Einrichten: gerade gleiten, nicht um das Auto herum
      this.dekoAus = this.view === 'deko' ? 0.8 : this.dekoAus - dt; v.a = v.r = 0;
      for (const c of ['x', 'y', 'z']) { this.camPos[c] = damp(this.camPos[c], p.pos[c], 'p' + c); }
      for (const c of ['x', 'y', 'z']) { const key = 'l' + c; v[key] = v[key] || 0; this.camLook[c] = damp(this.camLook[c], p.look[c], key); }
      v.y = 0; return;
    }
    const cyl = (q) => [Math.atan2(q.x - cx, q.z - cz), Math.hypot(q.x - cx, q.z - cz)];
    let [a0, r0] = cyl(this.camPos); const [a1, r1] = cyl(p.pos);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = damp(a0, a0 + da, 'a'), r = Math.max(1.2, damp(r0, r1, 'r')), y = damp(this.camPos.y, p.pos.y, 'y');
    this.camPos.set(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
    for (const c of ['x', 'y', 'z']) { const key = 'l' + c; v[key] = v[key] || 0; this.camLook[c] = damp(this.camLook[c], p.look[c], key); }
  }
  // Einfahren (Ladebild): Tor auf, Auto fährt vorwärts auf den Arbeitsplatz, Tor zu
  // Räder stehen dabei gerade (kein Einschlag); erst auf dem Stand schlagen sie zur Schau ein
  playEnter(done) { this.anim = { kind: 'enter', t: 0, done }; this.fahrt = 0; this.liftE = 0; this.liftT = 0; this.swingE = 0; this.gateE = 1; this.steerE = 0; this.view = 'home'; if (this.model) for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = 0; }
  // Ohne Animation direkt auf den Stand (Spielstart, Neustart nach Tod): nie draußen vor dem Tor stehen lassen
  parkNow() { this.anim = null; this.fahrt = 1; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.gateE = 0; this.steerE = 1; this.place(); }
  // Rausfahren: Arme weg, Tor auf, Auto rollt rückwärts raus
  playLeave(done) { this.anim = { kind: 'leave', t: 0, done }; this.liftT = 0; this.hoodT = 0; this.trunkT = 0; this.view = 'home'; }
  skipAnim() { if (!this.anim) return; this.anim.t = 99; }

  // Innenraum mit Abstand zu Wänden, Boden und Decke: [x0, y0, z0, x1, y1, z1]
  innerBox() {
    const R = this.R, m = 0.3;
    return [R.X0 + m, 0.25, R.Z0 + 0.6, R.X1 - m, Math.max(0.6, R.H - 0.3), R.Z1 - m];
  }
  // Kamera auf der Linie Blickpunkt → Kamera so weit heranholen, dass sie im Raum bleibt; liefert die neue Armlänge
  keepInside(look, pos) {
    const B = this.innerBox(), L = [look.x, look.y, look.z], P = [pos.x, pos.y, pos.z];
    for (let i = 0; i < 3; i++) L[i] = Math.max(B[i], Math.min(B[i + 3], L[i]));
    let t = 1;
    for (let i = 0; i < 3; i++) {
      const d = P[i] - L[i]; if (Math.abs(d) < 1e-6) continue;
      t = Math.min(t, Math.max(0, ((d > 0 ? B[i + 3] : B[i]) - L[i]) / d));
    }
    pos.set(L[0] + (P[0] - L[0]) * t, L[1] + (P[1] - L[1]) * t, L[2] + (P[2] - L[2]) * t);
    return pos.distanceTo(look);
  }
  // Früher Puppenhaus-Schnitt; die Kamera steht jetzt immer drinnen, also nichts wegschneiden
  updateClip() { this.clip.length = 0; return this.clip; }

  update(dt) {
    this.time += dt;
    if (!this.lift) this.liftT = 0;
    const k = 1 - Math.exp(-dt * 3.2), ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
    const a = this.anim, DF = Math.max(2.6, this.weglaenge() / 3.8);   // Fahrzeit: weite Wege dauern länger
    if (a) {
      a.t += dt;
      let roll = 0; const vor = this.fahrt;
      if (a.kind === 'enter') {
        const T = a.t;
        this.gateE = T < DF + 0.3 ? 1 : 1 - ease(cl((T - DF - 0.3) / 1.1));
        this.fahrt = ease(cl((T - 0.3) / DF));
        this.swingE = ease(cl((T - DF - 0.7) / 0.8));
        if (T > DF + 1.7) { this.fahrt = 1; this.anim = null; this.swingE = 1; this.gateE = 0; a.done && a.done(); }
      } else {
        const T = a.t;
        const down = this.liftE > 0.01;
        if (down) { this.liftE = Math.max(0, this.liftE - dt * 0.9); a.t = 0; }
        else {
          this.swingE = 1 - ease(cl(T / 0.7));
          this.gateE = ease(cl((T - 0.5) / 1.1));
          this.fahrt = 1 - ease(cl((T - 1.4) / DF));
          if (T > DF + 1.5) { this.anim = null; a.done && a.done(); }
        }
      }
      roll = (this.fahrt - vor) * this.weglaenge() * (this.wegStelle(this.fahrt).rev ? -1 : 1);
      if (this.model && roll) for (const w of this.model.wheels) w.spin.rotation.x += roll / 0.33;
      if (this.anim && this.anim.kind === 'leave') this.steerE = Math.max(0, this.steerE - dt * 2.5);
    } else {
      this.liftE += (this.liftT - this.liftE) * Math.min(1, dt * 0.9) + Math.sign(this.liftT - this.liftE) * Math.min(Math.abs(this.liftT - this.liftE), dt * 0.25);
    }
    // Lenkeinschlag der Vorderräder: beim Fahren gerade, erst auf dem Stand zur Schau eingeschlagen
    if (this.model) {
      if (!this.anim || (this.anim.kind === 'enter' && this.fahrt >= 1)) this.steerE = Math.min(1, this.steerE + dt * 1.2);
      this.stSign = (this.stSign ?? 1) + (((this.focus === 'wheel' || this.focus === 'fender') && this.view === 'wheel' ? -1 : 1) - (this.stSign ?? 1)) * Math.min(1, dt * 3);
      const st = Math.min(0.35, this.model.steerVis ?? 0.35) * ease(cl(this.steerE)) * this.stSign;
      for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = st;
    }
    this.hoodE += (this.hoodT - this.hoodE) * Math.min(1, dt * 2.5);
    if (this.model?.hood) this.model.hood.set(ease(cl(this.hoodE)));
    this.trunkE += (this.trunkT - this.trunkE) * Math.min(1, dt * 2.5);   // Kofferraum (Nitro)
    if (this.model?.trunk) this.model.trunk.set(ease(cl(this.trunkE)));
    if (this.gate) this.gate.scale.y = Math.max(0.02, 1 - this.gateE * 0.98);
    this.place();
    // Kamera gleitet weich zur gewünschten Ansicht, nie Sprünge
    if (this.anim) this.freiEnde();
    else if (this.lauf && (this.lauf.x || this.lauf.y)) this.freiStart();
    const p = this.viewPose(this.view);
    this.uYaw += (this.uYawT - this.uYaw) * k * 2; this.uPitch += (this.uPitchT - this.uPitch) * k * 2; this.uZoom += (this.uZoomT - this.uZoom) * k * 2;
    if (Math.abs(this.uYaw) > 1e-4 || Math.abs(this.uPitch) > 1e-4 || Math.abs(this.uZoom - 1) > 1e-4) {
      const v = p.pos.clone().sub(p.look), d = v.length() * this.uZoom;
      const yaw = Math.atan2(v.x, v.z) + this.uYaw, pit = Math.max(-0.35, Math.min(1.35, Math.asin(Math.max(-1, Math.min(1, v.y / v.length()))) + this.uPitch));
      p.pos.set(p.look.x + Math.sin(yaw) * Math.cos(pit) * d, Math.max(0.25, p.look.y + Math.sin(pit) * d), p.look.z + Math.cos(yaw) * Math.cos(pit) * d);
    }
    // Kamera bleibt im Raum (Julius, 2026-12-21): der Arm wird an der Wand kürzer, dafür mehr Weitwinkel
    // Ist auf dieser Seite zu wenig Platz (enge Garage), auf die gespiegelte Seite gehen (nicht bei Teile-Ansichten/Drehen)
    const want = p.want ?? p.pos.distanceTo(p.look);
    const orig = p.pos.clone(); let arm = this.keepInside(p.look, p.pos);
    if (!this.focus && this.view !== 'home' && this.view !== 'deko' && Math.abs(this.uYaw) < 0.05 && arm < want * 0.8) {
      const alt = this.toSlot(orig), lk = this.toSlot(p.look.clone()); alt.x = 2 * lk.x - alt.x; this.toRoom(alt);
      const arm2 = this.keepInside(p.look, alt);
      // nicht, wenn dort ein geparktes Auto zwischen Kamera und Auto steht
      const lo = Math.min(p.look.x, alt.x) + 0.3, hi = Math.max(p.look.x, alt.x) - 0.3;
      const blocked = this.parked.children.some((g) => g.position.x + 1.1 > lo && g.position.x - 1.1 < hi && Math.abs(g.position.z - p.look.z) < 3);
      if (arm2 > arm * 1.15 && !blocked) { p.pos.copy(alt); arm = arm2; }
    }
    if (this.frei) this.updateFrei(dt); else this.glide(p, dt);
    const B = this.innerBox();
    this.camPos.set(Math.max(B[0], Math.min(B[3], this.camPos.x)), Math.max(B[1], Math.min(B[4], this.camPos.y)), Math.max(B[2], Math.min(B[5], this.camPos.z)));
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    const fovT = this.frei ? this.frei.fov : Math.max(50, Math.min(78, 2 * Math.atan(Math.tan(25 * Math.PI / 180) * want / Math.max(0.5, arm)) * 180 / Math.PI));
    if (Math.abs(this.camera.fov - fovT) > 0.05) { this.camera.fov += (fovT - this.camera.fov) * Math.min(1, k * 2); this.camera.updateProjectionMatrix(); }
    // Bild nach rechts versetzen, damit das Auto links steht und rechts Platz fürs Hologramm ist
    this.shiftE += (this.shiftT - this.shiftE) * k;
    const W = this.vw || 1280, Hh = this.vh || 720;
    this.upE += (this.upT - this.upE) * k; // Startauto-Wahl: Leiste unten, Bild nach oben schieben
    if (this.shiftE > 0.002 || this.upE > 0.002) this.camera.setViewOffset(W, Hh, W * 0.17 * this.shiftE, Hh * 0.2 * this.upE, W, Hh); else this.camera.clearViewOffset();
    this.updateClip(); this.updateSicht();
  }
}

// Charakter-Editor (Julius, 2026-12-23): Figur steht drehbar vor einem, vier Bereiche (Kopf, Oberkörper, Beine, Schuhe) mit
// Pfeilen links und rechts, Bereich antippen = Kamera fährt heran. Beim Kopf dazu Haut, Augen, Haare, Bart und Brille.
// Neues Spiel: nach dem Intro, vor der Autowahl, nur START-Kleidung. Zu Hause (Garage → Kleidung): alles, was man besitzt; neue Sachen kosten Geld.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { buildCharakter, defaultLook, BEIN_AB, KLEIDUNG, START, HAUT, AUGEN, HAARFARBEN, FRISUREN, BAERTE } from './charakter.js';
import { icon } from './icons.js';

const E = 1 / 24, FOV = 28;
// Bereich → Höhe der Pfeile (m), Abstand der Pfeile von der Mitte (m)
const REIHEN = { hat: { y: 1.5, w: 0.5 }, top: { y: 1.04, w: 0.56 }, legs: { y: 0.46, w: 0.5 }, shoes: { y: 0.07, w: 0.5 } };
// Kamera je Ansicht: Blickhöhe und sichtbare Bildhöhe (m)
const SICHT = { all: { y: 0.77, h: 2.36 }, hat: { y: 1.455, h: 1.0 }, top: { y: 0.895, h: 1.3 }, legs: { y: 0.38, h: 1.25 }, shoes: { y: 0.12, h: 0.75 } };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export class CharakterEditor {
  // c: { audio, toast, fmt, frei(): alles gratis, zahle(preis): bool }
  constructor(c) {
    this.c = c; this.active = false; this.yaw = 0; this.pts = new Map();
    const el = this.el = document.createElement('div'); el.id = 'ce'; el.className = 'hidden';
    el.innerHTML = `<div id="ce-zug"></div><div id="ce-titel"></div><div id="ce-rows"></div><div id="ce-kopf"></div><button id="ce-back" class="pxbtn" aria-label="Zurück">${icon('back')}</button><button id="ce-save"></button>`;
    document.body.appendChild(el);
    this.q = (s) => el.querySelector(s);
    // ziehen = drehen, kurz tippen = Bereich wählen
    const z = this.q('#ce-zug');
    z.addEventListener('pointerdown', (e) => { c.audio.start(); this.zug = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId, weit: false }; try { z.setPointerCapture(e.pointerId); } catch (_) {} });
    z.addEventListener('pointermove', (e) => {
      const d = this.zug; if (!d || d.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8) d.weit = true;
      if (d.weit) { this.yaw += (e.clientX - d.x) * 0.011; this.dreh = (e.clientX - d.x) * 0.4; }
      d.x = e.clientX; d.y = e.clientY;
    });
    z.addEventListener('pointerup', (e) => { const d = this.zug; this.zug = null; if (d && !d.weit) this.tippe(e.clientX, e.clientY); });
    z.addEventListener('pointercancel', () => { this.zug = null; });
    this.q('#ce-rows').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      c.audio.start(); this.reihe = b.dataset.k; this.weiter(b.dataset.k, +b.dataset.d);
    });
    this.q('#ce-kopf').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      c.audio.start();
      if (b.dataset.f) { this.look[b.dataset.f] = +b.dataset.c; this.neu(); this.c.audio.beep(880, 0.04, 0.05, 'triangle'); }
      else this.weiter(b.dataset.k, +b.dataset.d);
    });
    this.q('#ce-kopf').addEventListener('input', (e) => { if (e.target.type !== 'color') return; this.look[e.target.dataset.f] = parseInt(e.target.value.slice(1), 16); this.baue(); });
    this.q('#ce-kopf').addEventListener('change', (e) => { if (e.target.type === 'color') this.neu(); });
    this.q('#ce-back').addEventListener('click', () => { c.audio.start(); this.zurueck(); });
    this.q('#ce-save').addEventListener('click', () => { c.audio.start(); this.speichern(); });
    // Tastatur: Pfeile wechseln Teil und Bereich, Enter speichert, Escape geht zurück. Fängt die Taste ab, damit die Garage nicht mitreagiert
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const k = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1, Enter: 1, Escape: 1, KeyE: 1 }[e.code];
      if (!k) return;
      e.preventDefault(); e.stopImmediatePropagation(); c.audio.start();
      const L = this.reihen(), i = Math.max(0, L.indexOf(this.reihe));
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.weiter(L[i], -1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.weiter(L[i], 1);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.reihe = L[(i + L.length - 1) % L.length]; this.ui(); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.reihe = L[(i + 1) % L.length]; this.ui(); }
      else if (e.repeat) return;
      else if (e.code === 'Escape') this.zurueck();
      else if (e.code === 'Enter') this.speichern();
    }, true);
  }

  // o: { look, owned, neu (neues Spiel), fertig(look|null, gekauft) } – null = abgebrochen
  open(o) {
    this.o = o; this.active = true; this.look = { ...defaultLook(), ...(o.look || {}) };
    this.fokus = 'all'; this.reihe = 'top'; this.yaw = 0; this.dreh = 0; this.t = 0;
    if (!this.scene) this.buehne();
    this.cam = { ...SICHT.all, sx: 0 };
    this.el.classList.remove('hidden'); this.neu();
  }
  close(look, gekauft) { this.active = false; this.el.classList.add('hidden'); const f = this.o.fertig; f(look, gekauft); }

  // ---------- Auswahl ----------
  hat(k, i) { return START[k].includes(i) || !!this.o.owned?.[k]?.includes(i) || (!this.o.neu && this.c.frei()); }
  liste(k) {
    if (k === 'hair') return FRISUREN.map((_, i) => i);
    if (k === 'beard') return BAERTE.map((_, i) => i);
    return this.o.neu ? START[k] : KLEIDUNG[k].map((_, i) => i);
  }
  weiter(k, d) {
    const L = this.liste(k), i = L.indexOf(this.look[k]);
    this.look[k] = L[(Math.max(0, i) + d + L.length) % L.length];
    if (k === 'glasses' && this.look.glasses && (this.look.hat === 1 || this.look.hat === 7)) this.look.hat = 0;   // Brille passt nicht unter den Helm
    if (k === 'hat' && (this.look.hat === 1 || this.look.hat === 7)) this.look.glasses = 0;
    this.c.audio.beep(d > 0 ? 990 : 880, 0.04, 0.06, 'triangle'); this.neu();
  }
  reihen() { return this.fokus === 'all' ? ['hat', 'top', 'legs', 'shoes'] : this.fokus === 'hat' ? ['hat', ...(this.liste('glasses').length > 1 ? ['glasses'] : []), 'hair', 'beard'] : [this.fokus]; }
  zeige(f) { this.fokus = f; this.reihe = f === 'all' ? this.reihe in REIHEN ? this.reihe : 'top' : f; this.dreh = 0; this.yaw = Math.round(this.yaw / (Math.PI * 2)) * Math.PI * 2; this.c.audio.beep(700, 0.05, 0.05, 'triangle'); this.neu(); }
  zurueck() { if (this.fokus !== 'all') this.zeige('all'); else if (!this.o.neu) this.close(null, []); }
  kauf() { return ['hat', 'glasses', 'top', 'legs', 'shoes'].filter((k) => !this.hat(k, this.look[k])).map((k) => [k, this.look[k], KLEIDUNG[k][this.look[k]].price]); }
  // Speichern in einem Bereich geht zurück zur ganzen Figur, dort ist man fertig
  speichern() {
    if (this.fokus !== 'all') { this.zeige('all'); return; }
    const K = this.kauf(), summe = K.reduce((a, k) => a + k[2], 0);
    if (summe && !this.c.zahle(summe)) { this.c.toast(`Dafür fehlt dir Geld (${this.c.fmt(summe)})`, '#e74c3c'); return; }
    if (summe) this.c.audio.cash(); else this.c.audio.beep(1180, 0.08, 0.08);
    this.close(this.look, K.map(([k, i]) => [k, i]));
  }

  // ---------- Bühne: Umkleide mit Holzboden, Ziegelwand, Kleiderstange, Spind ----------
  buehne() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x15171c);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
    s.add(new THREE.HemisphereLight(0xeaf0ff, 0x6b5a48, 1.5));
    const d = new THREE.DirectionalLight(0xffeedd, 2.5); d.position.set(1.6, 3.6, 4); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
    Object.assign(d.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2, near: 0.5, far: 12 }); d.shadow.bias = -0.0008; d.shadow.normalBias = 0.02; s.add(d);
    const rand = new THREE.DirectionalLight(0xff9a3c, 1.1); rand.position.set(-3, 2.5, -1); s.add(rand);
    // Pixel-Texturen 16 px/m
    const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 16; c.height = h * 16; const x = c.getContext('2d'); for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { x.fillStyle = f(i, j, ((i * 73856093) ^ (j * 19349663)) >>> 0); x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshLambertMaterial({ map: tex(14, 8, (i, j, n) => { const p = j / 4 | 0, f = j % 4 === 3 || (i + p * 13) % 32 === 0; const v = (p * 37 % 11) + n % 5; return f ? '#4a3322' : `rgb(${116 + v * 2},${80 + v * 2},${50 + v})`; }) }));
    boden.rotation.x = -Math.PI / 2; boden.position.set(0, -2 * E, 1.7); boden.receiveShadow = true; s.add(boden);
    const wand = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshLambertMaterial({ map: tex(14, 5, (i, j, n) => { const r = j / 4 | 0, f = j % 4 === 3 || (i + (r % 2) * 4) % 8 === 7; const v = (((i + (r % 2) * 4) / 8 | 0) * 17 + r * 29) % 13 + n % 4; return f ? '#2c2f36' : `rgb(${62 + v},${67 + v},${77 + v})`; }) }));
    wand.position.set(0, 2.5 - 2 * E, -1.9); wand.receiveShadow = true; s.add(wand);
    const vox = (g, pal, x, y, z) => { const m = geometriesToGroup(g.mesh([null, ...pal.map((p) => (typeof p === 'number' ? { color: p, jitter: 0.04 } : p))], E, [-g.sx / 2 * E, 0, -g.sz / 2 * E])); m.position.set(x, y, z); s.add(m); return m; };
    // Drehteller unter der Figur
    const t = new VoxGrid(30, 2, 30); for (let x = 0; x < 30; x++) for (let z = 0; z < 30; z++) { const r = Math.hypot(x - 14.5, z - 14.5); if (r < 15) t.box(x, 0, z, x, 1, z, r > 13.6 ? 2 : 1); }
    vox(t, [0x3a3e47, { color: 0xf39c12, jitter: 0 }], 0, -2 * E, 0);
    // Kleiderstange links: Rohrgestell, Bügel, sieben Teile
    const st = new VoxGrid(40, 42, 12);
    for (const x of [1, 38]) { st.box(x, 1, 5, x, 40, 6, 1); st.box(x, 0, 0, x, 0, 11, 1); } st.box(1, 40, 5, 38, 40, 6, 1); st.box(1, 5, 5, 38, 5, 5, 1);
    for (let i = 0; i < 7; i++) { const x = 4 + i * 5, c = 3 + i; st.box(x + 1, 38, 5, x + 1, 39, 6, 2); st.box(x, 20 + (i * 5) % 7, 1, x + 2, 36, 10, c); st.box(x, 37, 3, x + 2, 37, 8, c); st.box(x, 22 + (i * 5) % 7, 0, x + 2, 34, 0, c); st.box(x, 22 + (i * 5) % 7, 11, x + 2, 34, 11, c); }
    vox(st, [0x9aa1aa, 0xd0d4d8, 0xc8262c, 0x4d79ad, 0x23252e, 0xf0a81c, 0x59633c, 0xf0f0ee, 0x1f9aa6], -1.75, -2 * E, -1.2);
    // Spind rechts: drei Türen mit Lüftungsschlitzen, Helm obendrauf
    const sp = new VoxGrid(36, 46, 13); sp.box(0, 0, 0, 35, 45, 11, 1);
    for (let k = 0; k < 3; k++) { const x = k * 12; sp.box(x + 1, 2, 12, x + 10, 44, 12, 2); for (const y of [36, 38, 40]) sp.box(x + 3, y, 12, x + 8, y, 12, 3); sp.box(x + 9, 22, 12, x + 9, 25, 12, 4); }
    vox(sp, [0x2b4a63, 0x3f6d90, 0x1c2f3f, 0xd0d4d8], 1.75, -2 * E, -1.3);
    this.dreher = new THREE.Group(); s.add(this.dreher);
  }
  baue() {
    if (this.fig) { this.dreher.remove(this.fig); this.fig.traverse((o) => o.geometry?.dispose()); }
    this.fig = buildCharakter(this.look); this.dreher.add(this.fig); this.t0 = this.t;
  }
  neu() { this.baue(); this.ui(); }

  tippe(px, py) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), this.camera);
    const h = r.intersectObject(this.fig, true)[0];
    if (!h) { if (this.fokus !== 'all') this.zeige('all'); return; }
    const p = this.dreher.worldToLocal(h.point.clone()), arm = Math.abs(p.x) > 5.05 * E;
    const B = BEIN_AB, f = p.y > (33 - B) * E ? 'hat' : p.y > (21 - B) * E || (arm && p.y > (15 - B) * E) ? 'top' : p.y > 4 * E ? 'legs' : 'shoes';
    if (f !== this.fokus) this.zeige(f);
  }

  // ---------- Oberfläche ----------
  name(k) { return k === 'hair' ? FRISUREN[this.look.hair] : k === 'beard' ? BAERTE[this.look.beard] : KLEIDUNG[k][this.look[k]].name; }
  ui() {
    const { look, fokus, o } = this, kopf = fokus === 'hat';
    this.el.classList.toggle('kopf', kopf);
    this.q('#ce-titel').textContent = kopf ? 'KOPF' : fokus === 'top' ? 'OBERKÖRPER' : fokus === 'legs' ? 'BEINE' : fokus === 'shoes' ? 'SCHUHE' : o.neu ? 'DEIN CHARAKTER' : 'KLEIDUNG';
    this.q('#ce-back').classList.toggle('hidden', fokus === 'all' && o.neu);
    const pfeil = (k, d) => `<button class="pxbtn ce-pf" data-k="${k}" data-d="${d}" aria-label="${d < 0 ? 'Vorheriges' : 'Nächstes'}">${icon('back')}</button>`;
    const preis = (k) => (KLEIDUNG[k] && !this.hat(k, look[k]) ? `<i>${this.c.fmt(KLEIDUNG[k][look[k]].price)}</i>` : '');
    // Pfeile an der Figur
    this.q('#ce-rows').innerHTML = this.reihen().filter((k) => k in REIHEN || k === 'glasses').map((k) => {
      const L = this.liste(k);
      return `<div class="ce-row ${this.reihe === k ? 'an' : ''}" data-r="${k}">${pfeil(k, -1)}${pfeil(k, 1)}<div class="ce-nm"><b>${this.name(k)}</b><span>${L.indexOf(look[k]) + 1}/${L.length}</span>${preis(k)}</div></div>`;
    }).join('');
    // Kopf: Farben, Frisur, Bart
    const farben = (f, t, L) => `<div class="ce-f"><label>${t}</label><div class="ce-sw">${L.map((c) => `<button data-f="${f}" data-c="${c}" class="${look[f] === c ? 'on' : ''}" style="background:${hex(c)}" aria-label="${t} ${hex(c)}"></button>`).join('')}<span class="ce-frei ${L.includes(look[f]) ? '' : 'on'}"><input type="color" data-f="${f}" value="${hex(look[f])}" aria-label="${t} frei wählen"></span></div></div>`;
    const wahl = (k, t) => `<div class="ce-w ${this.reihe === k ? 'an' : ''}"><label>${t}</label>${pfeil(k, -1)}<b>${this.name(k)}</b>${pfeil(k, 1)}</div>`;
    const K = this.q('#ce-kopf'), y = K.scrollTop;
    K.innerHTML = kopf ? farben('skin', 'Haut', HAUT) + farben('eyes', 'Augen', AUGEN) + wahl('hair', 'Frisur') + farben('hairColor', 'Haarfarbe', HAARFARBEN) + wahl('beard', 'Bart') : '';
    K.scrollTop = y;
    const summe = this.kauf().reduce((a, k) => a + k[2], 0);
    this.q('#ce-save').textContent = summe && fokus === 'all' ? `Kaufen ${this.c.fmt(summe)}` : 'Speichern';
    this.rows = [...this.el.querySelectorAll('.ce-row')];
  }

  // ---------- Bildtakt ----------
  update(dt) {
    this.t += dt;
    const W = innerWidth, H = innerHeight, Z = SICHT[this.fokus], C = this.cam, k = 1 - Math.exp(-dt * 9);
    // beim Kopf sitzt rechts die Farbleiste: Figur rückt nach links
    const pw = this.fokus === 'hat' ? this.q('#ce-kopf').offsetWidth + 20 : 0;
    C.y += (Z.y - C.y) * k; C.h += (Math.max(Z.h, (1.7 * H) / Math.max(200, W - pw)) - C.h) * k; C.sx += (pw / 2 - C.sx) * k;
    const D = C.h / 2 / Math.tan(FOV * Math.PI / 360), cam = this.camera;
    cam.aspect = W / H; cam.setViewOffset(W, H, C.sx, 0, W, H); cam.position.set(0, C.y + D * 0.05, D); cam.lookAt(0, C.y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (!this.zug && Math.abs(this.dreh) > 0.01) { this.yaw += this.dreh * dt; this.dreh *= Math.exp(-dt * 4); }
    this.dreher.rotation.y += (this.yaw - this.dreher.rotation.y) * (1 - Math.exp(-dt * 16));
    // ruhiges Atmen: Arme pendeln leicht; kurzer Hopser beim Umziehen
    const P = this.fig.userData.parts, a = Math.sin(this.t * 1.8) * 0.035; P.armL.rotation.x = a; P.armR.rotation.x = -a;
    const u = (this.t - this.t0) / 0.18; this.fig.scale.y = u < 1 ? 1 + Math.sin(u * Math.PI) * 0.025 : 1;
    // Pfeile und Namen an die Figur heften
    const v = new THREE.Vector3(), px = (x, y) => { v.set(x, y, 0).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    for (const r of this.rows) {
      const id = r.dataset.r, kopf = this.fokus === 'hat', R = id === 'glasses' ? { y: 1.475, w: 0.46 } : kopf ? { y: this.liste('glasses').length > 1 ? 1.735 : 1.595, w: 0.46 } : REIHEN[id];
      const [xl, y] = px(-R.w, R.y), [xr] = px(R.w, R.y), [l, b, n] = r.children;
      const yy = Math.min(y, H - 40);
      l.style.transform = `translate(${xl - 24}px,${yy - 24}px)`; b.style.transform = `translate(${xr - 24}px,${yy - 24}px)`;
      n.style.transform = kopf ? `translate(16px,${id === 'hat' ? 46 : 92}px)` : `translate(${xr + 36}px,${yy}px) translate(0,-50%)`;
    }
  }
  render(r) { r.render(this.scene, this.camera); }
}

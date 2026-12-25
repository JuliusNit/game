// Flug-Ansicht der neuen Welt (Regel 6: aus allen Winkeln ansehen). Frei fliegen, Sprungpunkte, Minikarte.
import * as THREE from 'three';
import '../src/textures.js';
import { NeuWelt, NEON, DekoFeld } from '../src/neuwelt/welt.js';
import { VIEWS, SIZE } from '../src/neuwelt/layout.js';
import { buildHouses } from '../src/neuwelt/haeuser.js';
import WeltWorker from '../src/neuwelt/worker.js?worker&inline';

const touch = matchMedia('(pointer: coarse)').matches;
const cv = document.getElementById('v');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !touch, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const SKY = 0x9ccbea;
scene.background = new THREE.Color(SKY);
const FAR = touch ? 300 : 460;
scene.fog = new THREE.Fog(SKY, FAR * 0.45, FAR);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, FAR + 10);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a5a3a, 1.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008;
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 400 });
scene.add(sun, sun.target);
const group = new THREE.Group(); scene.add(group);

function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// Welt erzeugen (nach dem ersten Bild, damit "lädt" sichtbar ist)
let deko = null, welt = null;
const cam = { x: 640, y: 420, z: 1250, yaw: 0, pitch: -0.5, speed: 40 };
function look(v) {
  const [, x, y, z, tx, ty, tz] = v;
  Object.assign(cam, { x, y, z });
  cam.yaw = Math.atan2(-(tx - x), -(tz - z)); cam.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z));
}
look(VIEWS[0]);
const ui = document.getElementById('ui');
// Nacht (Julius, 2026-12-11): Himmel dunkel, Mondlicht, Neon-Schilder leuchten
window.setNight = (on) => {
  const c = on ? 0x0a0f22 : SKY;
  scene.background.setHex(c); scene.fog.color.setHex(c);
  hemi.intensity = on ? 0.22 : 1.2; hemi.color.setHex(on ? 0x8090c0 : 0xcfe8ff);
  scene.fog.near = FAR * (on ? 0.7 : 0.45);   // nachts klarere Sicht auf ferne Lichter
  sun.intensity = on ? 0.25 : 2.2; sun.color.setHex(on ? 0xa8b8ff : 0xfff2d6);
  NEON.value = on ? 1.0 : 0;
  nb.textContent = on ? 'Tag' : 'Nacht';
};
const nb = document.createElement('button'); nb.textContent = 'Nacht'; nb.onclick = () => setNight(NEON.value === 0); ui.appendChild(nb);
for (const v of VIEWS) { const b = document.createElement('button'); b.textContent = v[0]; b.onclick = () => look(v); ui.appendChild(b); }

// Läden und Garagen (orte.js): Farben wie in der alten Welt, Makler neu; Kreis auf dem Gehweg/vor dem Tor
let orte = [];
const ORT_COL = { garage: '#f39c12', tuning: '#e74c3c', autohaus: '#9b59b6', makler: '#16a085' };
const ORT_ICON = {
  autohaus: ['.....', '.###.', '#####', '#####', '.#.#.'],
  tuning: ['#.#..', '###..', '.##..', '..##.', '...##'],
  makler: ['..#..', '.###.', '#####', '.#.#.', '.###.'],
  garage: ['.###.', '#####', '#...#', '#####', '#...#'],
};
function addRings(list) {
  for (const o of list) {
    const col = ORT_COL[o.type]; if (!col) continue;
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 6, 24), new THREE.MeshBasicMaterial({ color: col }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.12;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 24, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 12;
    g.add(ring, beam); g.position.set(o.x, o.y, o.z); scene.add(g);
  }
}
// Minikarte
const mini = document.getElementById('mini'), mctx = mini.getContext('2d');
let miniImg = null;
function drawMini() {
  if (!miniImg) return;
  mctx.putImageData(miniImg, 0, 0);
  const s = mini.width / SIZE, x = cam.x * s, z = cam.z * s;
  for (const o of orte) {   // Läden und Garagen: kleine Symbole (Julius, 2026-12-17: viel kleiner als in der alten Welt)
    const g = ORT_ICON[o.type]; if (!g) continue;
    const cx = Math.round(o.x * s), cz = Math.round(o.z * s);
    mctx.fillStyle = '#000a'; mctx.beginPath(); mctx.arc(cx, cz, 9, 0, 7); mctx.fill();
    mctx.fillStyle = ORT_COL[o.type]; mctx.beginPath(); mctx.arc(cx, cz, 7.5, 0, 7); mctx.fill();
    if (o.start) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(cx, cz, 10.5, 0, 7); mctx.stroke(); }
    mctx.fillStyle = '#fff';
    g.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') mctx.fillRect(cx - 5 + i * 2, cz - 5 + j * 2, 2, 2); }));
  }
  mctx.strokeStyle = '#ff0'; mctx.lineWidth = 4; mctx.beginPath(); mctx.arc(x, z, 8, 0, 7); mctx.stroke();
  mctx.beginPath(); mctx.moveTo(x, z); mctx.lineTo(x - Math.sin(cam.yaw) * 30, z - Math.cos(cam.yaw) * 30); mctx.stroke();
}
mini.addEventListener('pointerdown', (e) => {
  const r = mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * SIZE, z = (e.clientY - r.top) / r.height * SIZE;
  cam.x = x; cam.z = z + 90; cam.y = Math.max(cam.y, 60); cam.yaw = 0; cam.pitch = -0.55; e.stopPropagation();
});

// Steuerung
const keys = new Set();
addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('wheel', (e) => { cam.speed = Math.min(300, Math.max(5, cam.speed * Math.exp(-e.deltaY * 0.001))); }, { passive: true });
const ptr = new Map();
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, move: touch && e.clientX < innerWidth / 2 }); });
cv.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId); if (!p) return;
  if (!p.move) { cam.yaw -= (e.clientX - p.x) * 0.004; cam.pitch = Math.max(-1.55, Math.min(1.55, cam.pitch - (e.clientY - p.y) * 0.004)); }
  p.x = e.clientX; p.y = e.clientY;
});
const up = (e) => ptr.delete(e.pointerId);
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
let padUp = 0;
for (const [id, v] of [['up', 1], ['dn', -1]]) { const b = document.getElementById(id); b.onpointerdown = () => (padUp = v); b.onpointerup = b.onpointerleave = () => (padUp = 0); }

const info = document.getElementById('info');
let last = performance.now(), fps = 60;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; fps = fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
  const k = (c) => keys.has(c);
  let f = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
  let s = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  let u = (k('Space') || k('KeyE') ? 1 : 0) - (k('KeyQ') || k('KeyC') ? 1 : 0) + padUp;
  for (const p of ptr.values()) if (p.move) { f -= (p.y - p.sy) / 60; s += (p.x - p.sx) / 60; }
  const v = cam.speed * (k('ShiftLeft') || k('ShiftRight') ? 4 : 1) * dt;
  const fx = -Math.sin(cam.yaw) * Math.cos(cam.pitch), fz = -Math.cos(cam.yaw) * Math.cos(cam.pitch), fy = Math.sin(cam.pitch);
  cam.x += (fx * f + Math.cos(cam.yaw) * s) * v; cam.z += (fz * f - Math.sin(cam.yaw) * s) * v; cam.y += (fy * f + u) * v;
  cam.y = Math.max(1.5, Math.min(800, cam.y));
  camera.position.set(cam.x, cam.y, cam.z);
  camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
  if (welt) {
    const todo = welt.updateStreaming(group, cam.x, cam.z, FAR + 20, 8);
    const ground = Math.max(0, cam.y - 14);
    sun.position.set(cam.x + 80, cam.y + 160, cam.z + 50); sun.target.position.set(cam.x - Math.sin(cam.yaw) * ground * 0.5, 14, cam.z - Math.cos(cam.yaw) * ground * 0.5);
    info.textContent = `x ${cam.x | 0}  y ${cam.y | 0}  z ${cam.z | 0}  ·  ${fps | 0} fps  ·  ${welt.chunks.size} Kacheln${todo ? ` (+${todo})` : ''}  ·  Tempo ${cam.speed | 0}`;
    drawMini();
  }
  if (welt) deko.sicht(welt.chunks, camera, true);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
setTimeout(() => {
  welt = new NeuWelt(); deko = new DekoFeld(scene, welt);
  welt.initWorkers(() => new WeltWorker(), Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)));
  const hs = buildHouses(welt); scene.add(hs.group); welt.house = hs.mask; window.haeuser = hs; welt.setTowers(hs.towers, hs.walk, hs.pave);
  console.log('Häuser', JSON.stringify(hs.stats));
  const m = welt.minimap(); miniImg = new ImageData(m.data, m.w, m.h);
  document.getElementById('load').remove();
  console.log('Neue Welt erzeugt in', welt.genMs, 'ms;', welt.roads.length, 'Straßen;', welt.warnings.length, 'Warnungen');
  for (const w of welt.warnings) console.warn(w);
  orte = hs.orte || []; addRings(orte); window.orte = orte;
  for (const o of orte) {   // Sprungpunkte zu Läden und Garagen
    if (!ORT_COL[o.type]) continue;
    const b = document.createElement('button'); b.textContent = o.name + (o.start ? ' ★' : '');
    b.style.borderBottom = '3px solid ' + ORT_COL[o.type];
    b.onclick = () => { Object.assign(cam, { x: o.x + 14, y: o.y + 9, z: o.z + 14 }); cam.yaw = Math.atan2(14, 14); cam.pitch = -0.38; };
    ui.appendChild(b);
  }
  window.welt = welt; window.cam = cam; window.look = look; window.VIEWS = VIEWS;
}, 30);
window.three = { renderer, scene, camera };

// Prüfhilfe (Regel 6/9): mehrere Ansichten [x,y,z, tx,ty,tz] in ein Raster rendern und als Overlay zeigen
window.shots = (list, cols = 2, w = 640, h = 400) => {
  const rows = Math.ceil(list.length / cols), out = document.createElement('canvas');
  out.width = cols * w; out.height = rows * h;
  const ctx = out.getContext('2d'), cam2 = new THREE.PerspectiveCamera(60, w / h, 0.3, FAR + 10);
  const old = renderer.getSize(new THREE.Vector2());
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  list.forEach((v, n) => {
    const [x, y, z, tx, ty, tz] = v;
    welt.updateStreaming(group, x, z, 180, 1e9);
    cam2.position.set(x, y, z); cam2.lookAt(tx, ty, tz);
    sun.position.set(x + 80, y + 160, z + 50); sun.target.position.set(tx, ty, tz);
    deko.sicht(welt.chunks, cam2, true);
    renderer.render(scene, cam2);
    ctx.drawImage(cv, (n % cols) * w, Math.floor(n / cols) * h);
    ctx.fillStyle = '#ff0'; ctx.font = '16px sans-serif'; ctx.fillText(v[6] || `${n}`, (n % cols) * w + 6, Math.floor(n / cols) * h + 18);
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(old.x, old.y, false);
  let ov = document.getElementById('shots');
  if (!ov) { ov = document.createElement('img'); ov.id = 'shots'; ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:99'; ov.onclick = () => ov.remove(); document.body.appendChild(ov); }
  ov.src = out.toDataURL('image/jpeg', 0.85);
  return 'ok';
};

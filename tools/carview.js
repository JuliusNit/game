// Prüfansicht für Automodelle (Regel 6: aus mehreren Winkeln prüfen).
// Aufruf: /tools/carview.html?car=s14&p={"exhaust":3,"fender":2}&show  (show = Kofferraum offen)
// In der Konsole: setCar('mx5', { wing: 3, tune: { camberF: -4 } }, true, 'front')  – zoom: 'front' | 'rear' | 'side' | null
import * as THREE from 'three';
import { buildCarModel } from '../src/carModel.js';
import { computeStats, defaultState } from '../src/tuning.js';

const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setScissorTest(true);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8a939c);
scene.add(new THREE.HemisphereLight(0xffffff, 0x50555c, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 5); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: 0x5c6168 }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
let model = null;
const VIEWS = [['vorne', 0], ['schräg vorne links', 0.7], ['schräg vorne rechts', -0.7], ['Seite', Math.PI / 2], ['oben', 'top'], ['schräg hinten', Math.PI - 0.6]];

window.setCar = (car = 's14', parts = {}, show = false, zoom = null, only = null) => {
  window.only = only;
  const s = defaultState(); s.car = car; s.cars = [car]; s.starterPending = false;
  for (const [k, v] of Object.entries(parts)) {
    if (k === 'tune') Object.assign(s.tune, v);
    else if (k in s.installed) s.installed[k] = v;
    else s[k] = v;
  }
  const st = computeStats(s);
  if (model) scene.remove(model.group);
  model = buildCarModel(st, { showcase: show });
  scene.add(model.group); window.model = model; window.redraw = draw;
  window.zoom = zoom;
  document.getElementById('info').textContent = `${st.carName}  ${JSON.stringify(parts)}${show ? '  (Kofferraum offen)' : ''}`;
  draw();
  return st;
};
function draw() {
  const L = model.dims.L, cols = window.only != null ? 1 : 3, rows = window.only != null ? 1 : 2, w = W / cols, h = H / rows;
  const z = window.zoom, focus = z === 'front' ? model.dims.front - 0.4 : z === 'rear' ? model.dims.rear + 0.4 : 0;
  const dist = z === 'low' ? L * 1.7 + 1.2 : z ? 3.2 : L * 1.9 + 1.6, camY = z === 'low' ? 0.28 : z ? 0.9 : 1.4, lookY = z === 'low' ? 0.3 : 0.55;
  VIEWS.forEach(([name, a0], i0) => {
    if (window.only != null && i0 !== window.only) return;
    const i = window.only != null ? 0 : i0;
    const a = a0 === 'top' ? a0 : z === 'rear' ? a0 + Math.PI : a0;
    const cam = new THREE.PerspectiveCamera(z ? 34 : 30, w / h, 0.05, 100);
    if (a === 'top') { cam.position.set(0, dist * 1.5, focus + 0.01); cam.lookAt(0, 0, focus); }
    else { cam.position.set(Math.sin(a) * dist, camY, focus + Math.cos(a) * dist); cam.lookAt(0, lookY, focus); }
    const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, cam);
  });
}
const q = new URLSearchParams(location.search);
window.setCar(q.get('car') || 's14', JSON.parse(q.get('p') || '{}'), q.has('show'));

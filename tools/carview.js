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
  model = buildCarModel(st, { showcase: show, rimRes: window.rimRes, hinge: window.hood != null });
  if (window.hood != null) model.hood?.set(window.hood);
  scene.add(model.group); window.model = model; window.redraw = draw;
  window.zoom = zoom;
  document.getElementById('info').textContent = `${st.carName}  ${JSON.stringify(parts)}${show ? '  (Kofferraum offen)' : ''}`;
  if (!window.noDraw) draw();
  return st;
};
function draw() {
  const L = model.dims.L, cols = window.only != null ? 1 : 3, rows = window.only != null ? 1 : 2, w = W / cols, h = H / rows;
  const z = window.zoom, focus = z === 'wheel' ? model.dims.front - 0.95 : z === 'front' ? model.dims.front - 0.4 : z === 'rear' ? model.dims.rear + 0.4 : 0;
  const dist = z === 'bay' ? 2.4 : z === 'part' ? 2.6 : z === 'wheel' ? 2.2 : z === 'low' ? L * 1.7 + 1.2 : z ? 3.2 : L * 1.9 + 1.6, camY = z === 'bay' ? 1.9 : z === 'part' ? 1.0 : z === 'wheel' ? 0.32 : z === 'low' ? 0.28 : z ? 0.9 : 1.4, lookY = z === 'bay' ? 0.45 : z === 'part' ? 0.5 : z === 'wheel' ? 0.3 : z === 'low' ? 0.3 : 0.55;
  VIEWS.forEach(([name, a0], i0) => {
    if (window.only != null && i0 !== window.only) return;
    const i = window.only != null ? 0 : i0;
    const a = a0 === 'top' ? a0 : z === 'rear' ? a0 + Math.PI : a0;
    const cam = new THREE.PerspectiveCamera(z === 'wheel' ? 34 : z ? 34 : 30, w / h, 0.05, 100);
    if (a === 'top') { cam.position.set(0, dist * 1.5, focus + 0.01); cam.lookAt(0, 0, focus); }
    else { cam.position.set(Math.sin(a) * dist, camY, focus + Math.cos(a) * dist); cam.lookAt(0, lookY, focus); }
    const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    renderer.render(scene, cam);
  });
}
const q = new URLSearchParams(location.search);
window.setCar(q.get('car') || 's14', JSON.parse(q.get('p') || '{}'), q.has('show'));

// Einzelteil aus allen Winkeln: showPart('exhaust', 2) – Teil steht in der Mitte, Kamera näher
import { buildPartModel } from '../src/partsModel.js';
import { PARTS } from '../src/tuning.js';
window.showPart = (kind, i, car = 's14') => {
  const s = defaultState(); s.car = car; s.cars = [car]; s.starterPending = false;
  const st = computeStats(s);
  if (model) scene.remove(model.group);
  const m = buildPartModel(kind, PARTS[kind].items[i], st);
  const group = new THREE.Group(); group.add(m); group.position.y = 0.3;
  model = { group, dims: { L: 0.9, front: 0.45, rear: -0.45 } };
  scene.add(group); window.zoom = 'part'; window.model = model;
  document.getElementById('info').textContent = `${PARTS[kind].name}: ${PARTS[kind].items[i].name}`;
  draw();
};

// Freie Kameras: shots([[winkel, höhe, abstand], …], fokusZ, fokusY) – z. B. Motorraum: shots([[0.6,1.2,2.2],[-0.6,1.2,2.2]], model.dims.front - 0.9)
window.shots = (views, fz = 0, fy = 0.5, cols = 3, fx = 0) => {
  const rows = Math.ceil(views.length / cols), w = W / cols, h = H / rows;
  renderer.setScissorTest(true); renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clear();
  views.forEach(([a, el, dist], i) => {
    const cam = new THREE.PerspectiveCamera(34, w / h, 0.05, 100);
    cam.position.set(fx + Math.sin(a) * dist * Math.cos(el), fy + Math.sin(el) * dist, fz + Math.cos(a) * dist * Math.cos(el));
    cam.lookAt(fx, fy, fz);
    const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w - 2, h - 2); renderer.setScissor(x, y, w - 2, h - 2); renderer.render(scene, cam);
  });
};

// Rad-Nahaufnahmen: wheelShots([{ tires: 2, brakes: 3 }, …], [Winkel…]) – Zeile je Aufbau, Spalte je Winkel
// (Winkel um die Radachse von außen gesehen, 0 = gerade drauf). spin = Raddrehung (Sattel muss stehen bleiben).
window.wheelShots = (list, angs = [0, 0.6, -0.6], car = 's14', spin = 0, dist = 1.5) => {
  const rows = list.length, cols = angs.length, w = W / cols, h = H / rows;
  renderer.setScissorTest(true);
  list.forEach(({ _spin = spin, ...parts }, ri) => {
    window.noDraw = true; window.setCar(car, parts, false, null); window.noDraw = false;
    const wh = model.wheels[0]; wh.spin.rotation.x = _spin;
    const p = new THREE.Vector3(); wh.pivot.getWorldPosition(p);
    angs.forEach((a, ci) => {
      const cam = new THREE.PerspectiveCamera(30, w / h, 0.05, 50);
      cam.position.set(p.x + Math.cos(a) * dist, p.y + dist * 0.1, p.z + Math.sin(a) * dist); cam.lookAt(p);
      const x = ci * w, y = H - (ri + 1) * h;
      renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam);
    });
  });
};

// Mehrere Teile nebeneinander (Hologramm-Modelle): grid([['turbo', 8], ['intake', 2]], Spalten, Abstand)
window.grid = (list, cols = 2, sp = 1.6) => {
  showPart(list[0][0], list[0][1]);
  const s = defaultState(); s.starterPending = false; const st = computeStats(s);
  model.group.clear();
  list.forEach(([k, i], n) => { const m = buildPartModel(k, PARTS[k].items[i], st); if (!m) return; const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); m.position.set((n % cols - (cols - 1) / 2) * sp - c.x, 0.3 - c.y + 0.3, -Math.floor(n / cols) * sp - c.z); model.group.add(m); });
};

// Verschiedene Autos/Teile in einem Raster: carShots([{ car, p: {exhaust: 5}, a, el, d, fz, fy, hinge, pop }], Spalten); pop = Klappscheinwerfer 0…1
// fz: 'front' | 'rear' | Zahl (Fokus längs), a/el/d wie bei shots(). hinge = Garagen-Modell (Klapphaube).
window.carShots = (list, cols = 3) => {
  const rows = Math.ceil(list.length / cols), w = W / cols, h = H / rows;
  renderer.setScissorTest(true); renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clear();
  list.forEach(({ car = 's14', p = {}, a = 0.8, el = 0.3, d = 3, fz = 0, fy = 0.4, hinge = false, hood = null, pop = null, fx = 0 }, i) => {
    const s = defaultState(); s.car = car; s.cars = [car]; s.starterPending = false;
    for (const [k, v] of Object.entries(p)) { if (k in s.installed) s.installed[k] = v; else s[k] = v; }
    if (model) scene.remove(model.group);
    model = buildCarModel(computeStats(s), { hinge, showcase: hinge }); if (hood != null) model.hood?.set(hood); if (pop != null) model.popup?.set(pop);
    scene.add(model.group); window.model = model;
    const z = fz === 'front' ? model.dims.front - 0.9 : fz === 'rear' ? model.dims.rear + 0.9 : fz === 'tail' ? model.dims.rear : fz;
    const cam = new THREE.PerspectiveCamera(34, w / h, 0.05, 100);
    cam.position.set(fx + Math.sin(a) * d * Math.cos(el), fy + Math.sin(el) * d, z + Math.cos(a) * d * Math.cos(el)); cam.lookAt(fx, fy, z);
    const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h;
    renderer.setViewport(x, y, w - 2, h - 2); renderer.setScissor(x, y, w - 2, h - 2); renderer.render(scene, cam);
  });
};

// Motorraum aller Autos in einem Raster (Haube/Deckel ausgeblendet): bay(Teil-Index, {kind: 'intake'}, [Autos])
window.bay = async (ii, kind = 'intake', list) => {
  const cars = await import('/src/cars.js'); const P = Math.PI; const imgs = []; const cv = renderer.domElement;
  document.getElementById('cmp')?.remove(); list = list || cars.CARS.map((c) => c.id); window.hood = 1;
  for (const car of list) {
    setCar(car, { [kind]: ii });
    const e = model.body.children.find((c) => c.children.length === 1 && c.position.y < 0.3 && c.position.y > -0.5 && Math.abs(c.position.z) > 0.3);
    if (!e) { imgs.push(null); continue; }
    for (const c of model.body.children) if (c !== e && c.position.y > 0.3 && c.children.length <= 2) c.visible = false;
    const back = e.position.z < 0, mid = Math.abs(Math.abs(e.rotation.y) - P / 2) < 0.1;
    shots([[back ? P - 0.9 : 0.9, 0.85, 1.6]], e.position.z + (back ? -0.15 : 0.15), 0.4, 1, mid ? 0 : back ? 0.28 : -0.28);
    imgs.push(cv.toDataURL('image/jpeg', 0.7));
  }
  const W = cv.width / 2, H = cv.height / 2, c2 = document.createElement('canvas'); c2.width = W * 4; c2.height = H * 3;
  const x = c2.getContext('2d'); x.fillStyle = '#fff'; x.font = '28px sans-serif';
  await Promise.all(imgs.map((s, i) => s && new Promise((r) => { const im = new Image(); im.onload = () => { x.drawImage(im, (i % 4) * W, Math.floor(i / 4) * H, W, H); x.fillText(list[i], (i % 4) * W + 8, Math.floor(i / 4) * H + 30); r(); }; im.src = s; })));
  const big = new Image(); big.src = c2.toDataURL('image/jpeg', 0.8); big.id = 'cmp';
  big.style = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99'; document.body.appendChild(big);
  return imgs.map((s, i) => (s ? '' : list[i])).join(' ');
};

// Schwebende Teile suchen: loseTeile() – zerlegt das aktuelle Modell (ohne Unterbodenlicht) in zusammenhängende Stücke
// (Lücken bis ~2 cm gelten als verbunden) und liefert alle außer dem größten: { n, min, max, farbe } in Metern.
window.loseTeile = (S = 96, root = model.group) => {
  root.updateMatrixWorld(true);
  const cell = new Map(), pts = [], key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    for (let q = m; q; q = q.parent) if (!q.visible) return;
    const mat = [].concat(m.material)[0]; if (mat.blending === THREE.AdditiveBlending) return;
    const g = m.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, col = g.attributes.color;
    for (let i = 0; i < n; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
      A.fromBufferAttribute(P, a).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(P, b).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(P, c).applyMatrix4(m.matrixWorld);
      const k = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(C), B.distanceTo(C)) * S * 1.2));
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) {
        const w = k - u - v, x = Math.floor((A.x * w + B.x * u + C.x * v) / k * S), y = Math.floor((A.y * w + B.y * u + C.y * v) / k * S), z = Math.floor((A.z * w + B.z * u + C.z * v) / k * S);
        const h = key(x, y, z); if (!cell.has(h)) { cell.set(h, pts.length); pts.push([x, y, z, col ? '#' + new THREE.Color(col.getX(a), col.getY(a), col.getZ(a)).getHexString() : '#' + (mat.color?.getHexString() || '?')]); }
      }
    }
  });
  const seen = new Uint8Array(pts.length), out = [];
  for (let i = 0; i < pts.length; i++) {
    if (seen[i]) continue; seen[i] = 1;
    const st = [i], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let n = 0;
    while (st.length) {
      const p = pts[st.pop()]; n++;
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k] + 1); }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const j = cell.get(key(p[0] + a, p[1] + b, p[2] + c)); if (j !== undefined && !seen[j]) { seen[j] = 1; st.push(j); } }
    }
    out.push({ n, min: lo.map((v) => +(v / S).toFixed(2)), max: hi.map((v) => +(v / S).toFixed(2)), farbe: pts[i][3] });
  }
  return out.sort((a, b) => b.n - a.n).slice(1);
};

// Heckflügel vergleichen: wingShots([5, 6], 's14', [[Winkel, Höhe, Abstand], …]) – Zeile je Flügel, Spalte je Blick (Winkel 0 = von vorn)
window.wingShots = (list, car = 's14', views = [[0.6, 0.5, 3], [2.6, 0.35, 3], [3.14, 0.12, 3], [1.571, 0.1, 2.6]], parts = {}) => {
  const rows = list.length, cols = views.length, w = W / cols, h = H / rows;
  renderer.setScissorTest(true);
  list.forEach((wing, ri) => {
    window.noDraw = true; window.setCar(car, { ...parts, wing }, false, null); window.noDraw = false;
    const fz = model.dims.rear + 0.25, fy = 0.95;
    views.forEach(([a, el, dist], ci) => {
      const cam = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
      cam.position.set(Math.sin(a) * dist * Math.cos(el), fy + Math.sin(el) * dist, fz + Math.cos(a) * dist * Math.cos(el)); cam.lookAt(0, fy, fz);
      const x = ci * w, y = H - (ri + 1) * h;
      renderer.setViewport(x, y, w - 2, h - 2); renderer.setScissor(x, y, w - 2, h - 2); renderer.render(scene, cam);
    });
  });
};

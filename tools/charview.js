// Prüfansicht Charakter: raster([[look, Winkel, Zoom?], …], Spalten) zeichnet alle Figuren in ein Bild (Zoom 1 = ganz, 2 = Kopf, 3 = Schuhe).
import * as THREE from 'three';
import { buildCharakter } from '../src/charakter.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
const s = new THREE.Scene(); s.background = new THREE.Color(0x59616b);
s.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 2)); const d = new THREE.DirectionalLight(0xfff2e0, 2.4); d.position.set(2, 4, 5); s.add(d);
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
window.raster = (list, cols = 8) => {
  const W = innerWidth, H = innerHeight, rows = Math.ceil(list.length / cols), w = W / cols, h = H / rows;
  r.setSize(W, H); r.setScissorTest(true);
  list.forEach(([look, a = 0, z = 1, hoch = 0.12], i) => {
    const g = buildCharakter(look); s.add(g);
    const [y, D] = z === 2 ? [1.62, 2.1] : z === 3 ? [0.15, 1.5] : [0.95, 4.6];
    cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(Math.sin(a) * D, y + D * hoch, Math.cos(a) * D); cam.lookAt(0, y, 0);
    d.position.copy(cam.position).add(new THREE.Vector3(1, 3, 0));
    const x = (i % cols) * w, yy = H - (Math.floor(i / cols) + 1) * h;
    r.setViewport(x, yy, w, h); r.setScissor(x, yy, w, h); r.render(s, cam); s.remove(g);
  });
};
// Alle Kleidungsstücke, je vorn / schräg links / hinten
window.alles = (k, n, basis = {}, z = 1, ab = 0) => raster(Array.from({ length: n * 3 }, (_, i) => [{ ...basis, [k]: ab + (i % n) }, [0, -0.8, Math.PI + 0.5][Math.floor(i / n)], z]), n);
window.raster([[{}, 0], [{}, -0.7], [{}, 0.7], [{}, 1.57], [{}, 3.14]], 5);

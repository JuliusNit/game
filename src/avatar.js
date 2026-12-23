// Kleine Porträts der Rennfahrer (Kopf und Schultern) für Karte und Renn-Dialoge: dieselbe Voxel-Figur wie der
// eigene Charakter (charakter.js), einmal mit dem Spiel-Renderer gezeichnet und als Bild gemerkt.
import * as THREE from 'three';
import { buildCharakter, HAUT, AUGEN, HAARFARBEN, FRISUREN, BAERTE, KLEIDUNG } from './charakter.js';

const G = 72;
// [Haut, Augen, Haarfarbe, Frisur, Bart, Kopfbedeckung, Brille, Oberteil] = Plätze in den Listen von charakter.js
const FAHRER_LOOK = {
  ben: [1, 3, 3, 0, 0, 2, 0, 1], mira: [2, 2, 1, 5, 0, 0, 0, 2], yuki: [1, 0, 8, 7, 0, 0, 0, 1], lars: [0, 4, 5, 1, 4, 0, 0, 3], nina: [1, 2, 6, 4, 0, 0, 1, 3],
  emre: [3, 0, 0, 0, 2, 3, 0, 4], kaya: [3, 1, 0, 2, 1, 0, 0, 7], jonas: [1, 5, 2, 1, 1, 0, 3, 0], tarek: [4, 0, 0, 8, 4, 0, 1, 3], zoe: [6, 1, 0, 2, 0, 6, 0, 8],
  rico: [3, 1, 1, 3, 3, 0, 0, 7], ilka: [0, 4, 7, 6, 0, 0, 3, 6], vik: [0, 5, 7, 9, 3, 0, 2, 3], jade: [5, 6, 10, 4, 0, 0, 4, 4], dante: [6, 1, 0, 3, 2, 0, 1, 5],
  suki: [1, 0, 9, 5, 0, 0, 0, 5], nyx: [2, 7, 0, 7, 0, 0, 4, 3], kenji: [2, 0, 7, 0, 3, 5, 2, 6],
};
const bilder = {};
let S = null;

function look(id) {
  let a = FAHRER_LOOK[id];
  if (!a) {   // Drag-Gegner: Aussehen fest aus dem Namen
    let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const z = (n) => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) % n; };
    a = [z(HAUT.length), z(AUGEN.length), z(HAARFARBEN.length), z(FRISUREN.length), z(3) ? 0 : z(BAERTE.length), z(2) ? 0 : 2 + z(5), z(3) ? 0 : z(4), z(KLEIDUNG.top.length)];
  }
  return { skin: HAUT[a[0]], eyes: AUGEN[a[1]], hairColor: HAARFARBEN[a[2]], hair: a[3], beard: a[4], hat: a[5], glasses: a[6], top: a[7] };
}

export function avatarURL(renderer, id) {
  if (bilder[id]) return bilder[id];
  if (!S) {
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.3, 0.3, 0.3, -0.3, 0.1, 10), sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(1.2, 1.6, 2.4); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a8496, 1.8));
    S = { scene, cam, rt: new THREE.WebGLRenderTarget(G * 2, G * 2) };
  }
  const { scene, cam, rt } = S, g = buildCharakter(look(id)), n = G * 2;
  scene.add(g);
  const top = new THREE.Box3().setFromObject(g).max.y;
  cam.position.set(0.9, top - 0.18, 3); cam.lookAt(0, top - 0.25, 0);
  const px = new Uint8Array(n * n * 4), alt = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, n, n, px);
  renderer.setRenderTarget(alt); renderer.setClearColor(col, al);
  scene.remove(g); g.traverse((o) => o.geometry?.dispose());
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x + n * (n - 1 - y)) * 4, b = (x + n * y) * 4;   // Grafikspeicher steht auf dem Kopf und ist linear
    for (let k = 0; k < 3; k++) img.data[b + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2);
    img.data[b + 3] = px[a + 3];
  }
  ctx.putImageData(img, 0, 0);
  return (bilder[id] = cv.toDataURL());
}

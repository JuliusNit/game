// Pixel-Texturen (8×8 Pixel pro Meter = gleiche Auflösung wie die Autos, 0,125 m).
// Die Welt bleibt aus 1-m-Blöcken (Kollision, Leistung), jede Fläche bekommt aber
// ein 8×8-Pixelmuster. Kacheln < 40 hellen/dunkeln die Blockfarbe ab, Kacheln ≥ 40
// bringen eigene Farben mit (z. B. Fenster mit Rahmen).
import * as THREE from 'three';
import { MATERIALS } from './voxel.js';

export const T = {
  GRASS: 1, DIRT: 2, COBBLE: 3, ASPHALT: 4, LINE: 5, SIDEWALK: 6, SAND: 8, BRICK: 9, PLASTER: 10,
  PANEL: 11, ROOF: 13, PLANKS: 14, LEAVES: 15, CONCRETE: 16, GDOOR: 17, ROCK: 18, SNOW: 19, STRIPES: 20,
  WINDOW: 40, WINDOW_DARK: 41, SHOPWIN: 42,
};
const TILES = 48, P = 8;

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function buildAtlas() {
  const data = new Uint8Array(TILES * P * P * 4);
  const put = (tile, x, y, r, g, b) => {
    const i = ((y * TILES * P) + tile * P + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  };
  // Grau-Kachel: m = Helligkeitsfaktor (1 = unverändert)
  const grey = (tile, fn) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const m = Math.max(0, Math.min(1.99, fn(x, y))); const v = Math.round(m * 127.5); put(tile, x, y, v, v, v); } };
  for (let t = 0; t < TILES; t++) grey(t, () => 1);
  seed = 11;
  grey(T.GRASS, (x, y) => 0.85 + rnd() * 0.3 + ((rnd() < 0.12) ? 0.25 : 0));
  grey(T.DIRT, () => 0.8 + rnd() * 0.4);
  grey(T.COBBLE, (x, y) => ((x % 4 === 0) || ((y + (x >> 2) * 2) % 4 === 0) ? 0.7 : 0.95 + rnd() * 0.15));
  grey(T.ASPHALT, () => 0.86 + rnd() * 0.2 + (rnd() < 0.05 ? 0.35 : 0));
  grey(T.LINE, () => 0.9 + rnd() * 0.15);
  grey(T.SIDEWALK, (x, y) => (x % 4 === 3 || y % 4 === 3) ? 0.78 : 0.98 + rnd() * 0.08);
  grey(T.SAND, () => 0.9 + rnd() * 0.2);
  grey(T.BRICK, (x, y) => (y % 2 === 1) || ((x + (y % 4 === 0 ? 0 : 2)) % 4 === 0) ? 0.72 : 0.95 + rnd() * 0.15);
  grey(T.PLASTER, () => 0.94 + rnd() * 0.1);
  grey(T.PANEL, (x, y) => (x === 0 || y === 0) ? 0.8 : 0.98 + rnd() * 0.06);
  grey(T.ROOF, () => 0.8 + rnd() * 0.35);
  grey(T.PLANKS, (x, y) => (x % 3 === 0 ? 0.75 : 0.95 + rnd() * 0.12));
  grey(T.LEAVES, () => 0.7 + rnd() * 0.55);
  grey(T.CONCRETE, (x, y) => (x === 0 ? 0.82 : 0.95 + rnd() * 0.08));
  grey(T.GDOOR, (x, y) => (y % 2 === 0 ? 0.78 : 1.05));
  grey(T.ROCK, () => 0.75 + rnd() * 0.45);
  grey(T.SNOW, () => 0.96 + rnd() * 0.06);
  grey(21, () => 0.65 + rnd() * 0.7);                       // Schotter
  grey(22, (x, y) => (y === 2 || y === 5) ? 0.72 : y === 0 ? 1.15 : 1.0); // Leitplanke
  grey(T.STRIPES, (x, y) => ((x + y) % 4 < 2 ? 1.25 : 0.7));
  // Fenster mit Rahmen und Kreuz (eigene Farben)
  const win = (tile, glassA, glassB) => {
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const frame = x === 0 || x === 7 || y === 0 || y === 7;
      const bar = x === 4 || y === 3;
      if (frame) { const s = y === 0 ? 150 : 200; put(tile, x, y, s, s, s - 6); continue; }
      if (bar) { put(tile, x, y, 170, 170, 165); continue; }
      const hl = (x + (7 - y)) === 8 || (x + (7 - y)) === 9; // Spiegelung
      const c = hl ? glassB : glassA;
      put(tile, x, y, c[0], c[1], c[2]);
    }
  };
  win(T.WINDOW, [70, 120, 170], [150, 195, 230]);
  win(T.WINDOW_DARK, [35, 55, 80], [80, 110, 140]);
  win(T.SHOPWIN, [90, 140, 170], [190, 220, 240]);
  const tex = new THREE.DataTexture(data, TILES * P, P);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const atlas = { value: null };

function patch(mat, isLit) {
  mat.onBeforeCompile = (sh) => {
    if (!atlas.value) atlas.value = buildAtlas();
    sh.uniforms.uAtlas = atlas;
    sh.vertexShader = 'attribute float tile;\nvarying float vTile;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTile = tile;
      vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vWN = normal;`);
    sh.fragmentShader = 'uniform sampler2D uAtlas;\nvarying float vTile;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float glassMask = 1.0;
      if (vTile > 0.5) {
        vec3 an = abs(vWN);
        vec3 p = vWP - vWN * 0.002;
        vec2 uv = an.y > 0.5 ? p.xz : (an.x > 0.5 ? vec2(p.z, p.y) : vec2(p.x, p.y));
        vec2 px = floor(fract(uv) * 8.0);
        if (an.y < 0.5) px.y = 7.0 - px.y; // Bildzeile 0 = oben
        vec3 tx = texture2D(uAtlas, vec2((vTile * 8.0 + px.x + 0.5) / ${TILES * P}.0, (px.y + 0.5) / 8.0)).rgb;
        if (vTile > 39.5) { diffuseColor.rgb = pow(tx, vec3(2.2)); glassMask = tx.b > tx.r + 0.1 ? 1.0 : 0.0; }
        else diffuseColor.rgb *= tx * 2.0;
      }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${isLit ? 'totalEmissiveRadiance *= glassMask;' : ''}`);
  };
  mat.needsUpdate = true;
}
patch(MATERIALS.solid, false);
patch(MATERIALS.lit, true);

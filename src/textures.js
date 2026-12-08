// Pixel-Texturen: 16 × 16 Pixel pro 1-m-Block = 0,0625 m pro Pixel, genau die Auflösung
// des Spielerautos. Die Welt bleibt aus 1-m-Blöcken (Kollision, Leistung), jede Fläche bekommt
// aber ein 16-px-Muster.
// Kachel = Grundmuster (< 64, hellt/dunkelt die Blockfarbe ab) + optional Overlay (·64):
// Fenster, Türen, Schaufenster, Gesimse. Overlay-Alpha: 0 = Wand bleibt, 100 = Wandfarbe
// getönt, 200 = Glas (eigene Farbe, leuchtet nachts), 255 = eigene Farbe.
import * as THREE from 'three';
import { MATERIALS } from './voxel.js';
import { SEASON } from './seasons.js';
import { T, O } from './blocks.js';

export { T };
const TILES = 96, P = 16, W = TILES * P;

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function buildAtlas() {
  const data = new Uint8Array(W * P * 4);
  const put = (tile, x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= P || y >= P) return;
    const i = ((y * W) + tile * P + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a;
  };
  // Grau-Kachel: m = Helligkeitsfaktor (1 = unverändert)
  const grey = (tile, fn) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const m = Math.max(0, Math.min(1.99, fn(x, y))); const v = Math.round(m * 127.5); put(tile, x, y, v, v, v); } };
  for (let t = 0; t < 64; t++) grey(t, () => 1);
  seed = 11;
  // Zellrauschen (für Steine, Platten)
  const cellTone = (cx, cy, k) => { const h = Math.sin(cx * 127.1 + cy * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); };
  grey(T.GRASS, () => 0.84 + rnd() * 0.28 + ((rnd() < 0.1) ? 0.24 : 0) - ((rnd() < 0.06) ? 0.2 : 0));
  grey(T.DIRT, () => 0.8 + rnd() * 0.4);
  grey(T.COBBLE, (x, y) => {
    const row = y >> 2, ox = (row & 1) * 2, cx = (x + ox) >> 2;
    if (y % 4 === 3 || (x + ox) % 4 === 3) return 0.62;
    return 0.88 + cellTone(cx, row, 1) * 0.22 + rnd() * 0.05;
  });
  grey(T.ASPHALT, () => { const r = rnd(); return 0.9 + rnd() * 0.12 + (r < 0.04 ? 0.3 : r > 0.97 ? -0.18 : 0); });
  grey(T.PARKING, () => { const r = rnd(); return 0.95 + rnd() * 0.1 + (r < 0.03 ? 0.25 : 0); });
  grey(T.LINE, () => 0.92 + rnd() * 0.12);
  // Gehwegplatten 50 × 50 cm mit Fugen
  grey(T.SIDEWALK, (x, y) => (x % 8 === 7 || y % 8 === 7) ? 0.76 : 0.94 + cellTone(x >> 3, y >> 3, 2) * 0.1 + rnd() * 0.04);
  grey(T.PLAZA, (x, y) => (y % 8 === 7 || (x + ((y >> 3) & 1) * 8) % 16 === 15) ? 0.8 : 0.95 + cellTone((x + ((y >> 3) & 1) * 8) >> 4, y >> 3, 3) * 0.1 + rnd() * 0.03);
  grey(T.SAND, () => 0.9 + rnd() * 0.2);
  grey(T.DUNE, (x, y) => 0.9 + rnd() * 0.14 + (((y + (x >> 2)) % 6 === 0) ? 0.08 : 0));
  // Ziegel: 3 px Lage (2 px Stein + 1 px Fuge), 6 px lang, versetzt
  const brick = (dark) => (x, y) => {
    const row = Math.floor(y / 3), ox = (row & 1) * 3;
    if (y % 3 === 2 || (x + ox) % 6 === 5) return dark ? 0.55 : 0.68;
    return 0.92 + cellTone((x + ox) / 6 | 0, row, dark ? 5 : 4) * (dark ? 0.3 : 0.2) + rnd() * 0.05;
  };
  grey(T.BRICK, brick(false));
  grey(T.BRICK2, brick(true));
  grey(T.PLASTER, () => 0.95 + rnd() * 0.08);
  grey(T.PANEL, (x, y) => (x === 0 || y === 0) ? 0.78 : (x === 1 || y === 1) ? 1.06 : 0.97 + rnd() * 0.05);
  grey(T.ROOF, () => 0.82 + rnd() * 0.3);
  grey(T.PLANKS, (x) => (x % 4 === 0 ? 0.72 : 0.95 + rnd() * 0.1));
  grey(T.LEAVES, () => 0.7 + rnd() * 0.55);
  grey(T.CONCRETE, (x, y) => (x === 0 ? 0.84 : 0.95 + rnd() * 0.07 + (rnd() < 0.02 ? -0.1 : 0)));
  grey(T.GDOOR, (x, y) => (y % 3 === 0 ? 0.76 : y % 3 === 1 ? 1.08 : 1.0));
  grey(T.ROCK, (x, y) => 0.78 + cellTone(x >> 2, y >> 1, 6) * 0.3 + rnd() * 0.12 - ((x + y * 3) % 11 === 0 ? 0.15 : 0));
  grey(T.SNOW, () => 0.96 + rnd() * 0.06);
  grey(T.GRAVEL, () => 0.62 + rnd() * 0.72);
  grey(T.GUARD, (x, y) => (y === 5 || y === 10) ? 0.72 : y === 0 ? 1.15 : 1.0);
  grey(T.STRIPES, (x, y) => ((x + y) % 8 < 4 ? 1.25 : 0.7));
  // Quaderstein 50 × 25 cm
  grey(T.ASHLAR, (x, y) => {
    const row = y >> 2, ox = (row & 1) * 4;
    if (y % 4 === 3 || (x + ox) % 8 === 7) return 0.74;
    return 0.93 + cellTone((x + ox) >> 3, row, 7) * 0.12 + rnd() * 0.04;
  });
  grey(T.QUAY, (x, y) => {
    const row = Math.floor(y / 5), ox = (row & 1) * 5;
    if (y % 5 === 4 || (x + ox) % 10 === 9) return 0.66;
    return 0.86 + cellTone((x + ox) / 10 | 0, row, 8) * 0.2 + rnd() * 0.08;
  });
  grey(T.GLASSPANEL, (x, y) => (x === 0 || x === 8) ? 0.55 : y === 0 ? 0.6 : 0.95 + (((x + (15 - y)) % 16 < 3) ? 0.3 : 0) + rnd() * 0.03);
  grey(T.STEEL, (x, y) => (x === 0 || y === 0) ? 0.7 : ((x === 2 || x === 13) && (y === 2 || y === 13)) ? 1.25 : 0.96 + rnd() * 0.06);
  grey(T.ROOFTILE, (x, y) => { const row = y >> 2, ox = (row & 1) * 2; if (y % 4 === 3) return 0.6; if ((x + ox) % 4 === 3) return 0.8; return 0.95 + cellTone((x + ox) >> 2, row, 9) * 0.15; });
  grey(T.SLATE, (x, y) => { const row = y >> 2, ox = (row & 1) * 3; if (y % 4 === 3) return 0.55; if ((x + ox) % 6 === 5) return 0.75; return 0.9 + cellTone((x + ox) / 6 | 0, row, 10) * 0.2; });

  // ---------- Overlays ----------
  const OV = (o) => 64 + o;
  const glass = (x, y, dark) => {
    const hl = ((x + (15 - y)) % 14) < 2;
    const c = dark ? (hl ? [70, 95, 120] : [30, 46, 66]) : (hl ? [165, 205, 235] : [78, 128, 176]);
    return c;
  };
  const draw = (o, fn) => {
    for (const dark of [false, true]) {
      const tile = OV(o + (dark ? O.DARK : 0));
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const r = fn(x, y, dark);
        if (!r) { put(tile, x, y, 128, 128, 128, 0); continue; }
        if (r === 'g') { const c = glass(x, y, dark); put(tile, x, y, c[0], c[1], c[2], 200); continue; }
        if (r[3] === 100) put(tile, x, y, r[0], r[0], r[0], 100);
        else put(tile, x, y, r[0], r[1], r[2], 255);
      }
    }
  };
  const FR = [232, 230, 222], FR2 = [205, 202, 194], DK = [52, 54, 58];
  const tint = (v) => [v, v, v, 100];
  // Normales Fenster (1 × 1 m Zelle): Sturz, Rahmen, Kreuz, Fensterbank
  draw(O.WIN, (x, y) => {
    if (y === 1 && x >= 3 && x <= 12) return tint(110);
    if (y === 13 && x >= 2 && x <= 13) return tint(165);
    if (y === 14 && x >= 2 && x <= 13) return tint(90);
    if (x < 3 || x > 12 || y < 2 || y > 12) return null;
    if (x === 3 || x === 12 || y === 2 || y === 12) return FR;
    if (x === 7 || x === 8 || y === 6) return FR2;
    return 'g';
  });
  // Hohes Altbaufenster, untere Hälfte (Brüstung + Flügel)
  draw(O.TALL_LO, (x, y) => {
    if (y === 13 && x >= 3 && x <= 12) return tint(170);
    if (y === 14 && x >= 3 && x <= 12) return tint(88);
    if (y > 12 || x < 4 || x > 11) return null;
    if (x === 4 || x === 11 || y === 12) return FR;
    if (x === 7 || x === 8) return FR2;
    return 'g';
  });
  // obere Hälfte mit Oberlicht und Verdachung
  draw(O.TALL_HI, (x, y) => {
    if (y === 0 && x >= 2 && x <= 13) return tint(172);
    if (y === 1 && x >= 3 && x <= 12) return tint(150);
    if (y === 2 && x >= 3 && x <= 12) return tint(92);
    if (y < 3 || x < 4 || x > 11) return null;
    if (x === 4 || x === 11 || y === 3 || y === 7) return FR;
    if ((x === 7 || x === 8) && y > 7) return FR2;
    return 'g';
  });
  // Haustür: Holz mit Kassetten, Klinke, Stufe
  const WOODC = [104, 66, 38], WOODD = [72, 44, 26], BRASS = [214, 176, 72], STEP = [150, 148, 140];
  draw(O.DOOR_LO, (x, y) => {
    if (y === 15 && x >= 1 && x <= 14) return STEP;
    if (x < 3 || x > 12) return null;
    if (x === 3 || x === 12) return DK;
    if (x === 10 && (y === 3 || y === 4)) return BRASS;
    if (x === 7 || x === 8) return WOODD;
    if ((y === 2 || y === 12) && x > 3 && x < 12) return WOODD;
    if ((x === 5 || x === 10) && y > 3 && y < 11) return [86, 54, 31];
    return WOODC;
  });
  draw(O.DOOR_HI, (x, y) => {
    if (y === 0 && x >= 2 && x <= 13) return tint(165);
    if (y === 1 && x >= 2 && x <= 13) return tint(95);
    if (x < 3 || x > 12 || y < 2) return null;
    if (x === 3 || x === 12 || y === 2 || y === 6) return DK;
    if (y < 6) return 'g';                 // Oberlicht
    if (x === 7 || x === 8) return WOODD;
    if (y > 7 && y < 14 && x > 4 && x < 11 && x !== 7 && x !== 8) return 'g'; // Glaseinsatz
    return WOODC;
  });
  // Schaufenster unten (Sockel, Glas, Auslage)
  draw(O.SHOP, (x, y, dark) => {
    if (x === 0 || x === 15) return [70, 72, 76];
    if (y >= 13) return y === 13 ? [92, 94, 98] : [60, 62, 66];
    if (!dark && y > 8 && y < 13 && ((x * 7 + y * 3) % 5 === 0)) return [[200, 80, 60], [230, 200, 90], [90, 150, 200], [220, 220, 215]][(x + y) % 4];
    return 'g';
  });
  // Schaufenster oben mit Kämpfer
  draw(O.SHOP_HI, (x, y) => {
    if (x === 0 || x === 15) return [70, 72, 76];
    if (y === 0 || y === 1) return [80, 82, 86];
    if (y === 6) return [70, 72, 76];
    return 'g';
  });
  // Glas-Vorhangfassade: Pfosten, Riegel, Brüstungsband
  draw(O.CURTAIN, (x, y) => {
    if (x === 0 || x === 8) return [92, 98, 106];
    if (y === 0 || y === 15) return [104, 110, 118];
    return 'g';
  });
  // Gesimsband
  draw(O.BAND, (x, y) => (y >= 12 ? tint(y === 12 ? 160 : 150) : y === 11 ? tint(92) : null));
  // Industriefenster (Stahlsprossen)
  draw(O.LOFT, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return [44, 46, 50];
    if (x % 5 === 0 || y % 5 === 0) return [44, 46, 50];
    return 'g';
  });
  // Wohnhausfenster mit Klappläden
  const SH = [58, 92, 64], SH2 = [44, 72, 50];
  draw(O.HOUSE, (x, y) => {
    if (y === 13 && x >= 3 && x <= 12) return tint(170);
    if (y < 3 || y > 12) return null;
    if (x === 1 || x === 2 || x === 13 || x === 14) return (y % 2) ? SH : SH2;
    if (x < 4 || x > 11) return null;
    if (x === 4 || x === 11 || y === 3 || y === 12) return FR;
    if (x === 7 || x === 8) return FR2;
    return 'g';
  });
  // Rolltor
  draw(O.GARAGE, (x, y) => (x === 0 || x === 15) ? [80, 82, 86] : (y % 3 === 0 ? [112, 115, 120] : [150, 153, 158]));
  // Fensterband (Büro)
  draw(O.RIBBON, (x, y) => {
    if (y < 2 || y > 13) return null;
    if (x === 0) return [84, 88, 94];
    if (y === 2 || y === 13) return [96, 100, 106];
    return 'g';
  });
  // Rundbogen über Tor/Fenster
  draw(O.ARCH_HI, (x, y) => {
    const d = Math.hypot(x - 7.5, y - 15.5);
    if (d < 6.5) return [70, 72, 76];
    if (d < 8) return tint(170);
    return null;
  });

  const tex = new THREE.DataTexture(data, W, P);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const atlas = { value: null };

// Jahreszeiten im Fragment-Shader: Gras färben, Laub färben/abwerfen, Blüten, Schnee auf Oberseiten.
const SEASON_GLSL = `
uniform float uSeasonOn; uniform vec3 uGrassTint; uniform float uFoliage; uniform float uAutumn;
uniform float uBlossom; uniform float uFlowers; uniform float uSnow;
float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// Wie stark Schnee auf einer Kachel liegen bleibt (Straßen sind geräumt, Sand kaum)
float snowCover(float t) {
  if (t == 1.0 || t == 13.0 || t == 30.0 || t == 31.0 || t == 28.0 || t == 35.0) return 1.0;
  if (t == 2.0 || t == 18.0 || t == 21.0 || t == 3.0) return 0.85;
  if (t == 6.0 || t == 16.0 || t == 14.0 || t == 26.0 || t == 25.0) return 0.6;
  if (t == 4.0 || t == 5.0 || t == 33.0) return 0.1;
  if (t == 0.0 || t == 8.0 || t == 29.0) return 0.0;
  return 0.5;
}
void seasonColor(inout vec3 col, float t, vec3 wp, vec3 wn) {
  vec3 cell = floor(wp * 16.0 - wn * 0.01);
  float h1 = sHash(cell), h2 = sHash(cell + 17.0), h3 = sHash(cell + 41.0);
  float lum = dot(col, vec3(0.3, 0.55, 0.15));
  if (t == 1.0) col *= uGrassTint;
  if (t == 30.0) {
    vec3 aut = h2 < 0.33 ? vec3(1.0, 0.42, 0.08) : (h2 < 0.66 ? vec3(0.95, 0.72, 0.12) : vec3(0.75, 0.16, 0.08));
    if (h3 < uAutumn * 1.1) col = aut * (0.35 + lum * 2.2);
    if (h3 > 1.0 - uBlossom * 0.45) col = h2 < 0.5 ? vec3(0.95, 0.62, 0.75) : vec3(0.95, 0.93, 0.9);
    if (h1 > uFoliage) { if (h1 > uFoliage + 0.22 || h2 > 0.45) discard; col = vec3(0.22, 0.16, 0.11); }
  }
  if (t == 31.0) col *= mix(vec3(1.0), vec3(0.8, 0.88, 0.85), uSnow);
  if (t == 32.0 && h1 > uFlowers * 1.05) discard;
  if (wn.y > 0.5 && uSnow > 0.0) {
    if (h3 < uSnow * snowCover(t) * 1.08) col = vec3(0.82, 0.86, 0.93) * (0.94 + 0.1 * h1);
  }
}
`;

function patch(mat, isLit) {
  mat.onBeforeCompile = (sh) => {
    if (!atlas.value) atlas.value = buildAtlas();
    sh.uniforms.uAtlas = atlas;
    sh.vertexShader = 'attribute float tile;\nvarying float vTile;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTile = tile;
      vec4 wpos = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wpos = instanceMatrix * wpos;
      #endif
      vWP = (modelMatrix * wpos).xyz;
      vWN = normal;`);
    Object.assign(sh.uniforms, SEASON);
    sh.fragmentShader = SEASON_GLSL + 'uniform sampler2D uAtlas;\nvarying float vTile;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float glassMask = 1.0;
      float ov = floor((vTile + 0.5) / 64.0);
      float bt = floor(vTile + 0.5) - ov * 64.0;
      if (vTile > 0.5) {
        vec3 an = abs(vWN);
        vec3 p = vWP - vWN * 0.002;
        vec2 uv = an.y > 0.5 ? p.xz : (an.x > 0.5 ? vec2(p.z, p.y) : vec2(p.x, p.y));
        // Seitenflächen: Pixelspalte so spiegeln, dass Muster von außen richtig herum stehen
        if (an.y < 0.5 && (vWN.x > 0.5 || vWN.z < -0.5)) uv.x = -uv.x;
        vec2 px = floor(fract(uv) * 16.0);
        if (an.y < 0.5) px.y = 15.0 - px.y; // Bildzeile 0 = oben
        vec3 tx = texture2D(uAtlas, vec2((bt * 16.0 + px.x + 0.5) / ${W}.0, (px.y + 0.5) / 16.0)).rgb;
        diffuseColor.rgb *= tx * 2.0;
        if (ov > 0.5 && an.y < 0.5) {
          vec4 o = texture2D(uAtlas, vec2(((64.0 + ov) * 16.0 + px.x + 0.5) / ${W}.0, (px.y + 0.5) / 16.0));
          glassMask = 0.0;
          if (o.a > 0.9) diffuseColor.rgb = pow(o.rgb, vec3(2.2));
          else if (o.a > 0.6) { diffuseColor.rgb = pow(o.rgb, vec3(2.2)); glassMask = 1.0; }
          else if (o.a > 0.25) diffuseColor.rgb *= o.rgb * 2.0;
        } else if (ov > 0.5) glassMask = 0.0;
      }
      if (uSeasonOn > 0.5) { vec3 sc = diffuseColor.rgb; seasonColor(sc, bt, vWP, vWN); diffuseColor.rgb = sc; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${isLit ? 'totalEmissiveRadiance *= glassMask;' : ''}`);
  };
  mat.needsUpdate = true;
}
patch(MATERIALS.solid, false);
patch(MATERIALS.lit, true);

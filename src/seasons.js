// Jahreszeiten: Shader-Werte (Gras, Laub, Blüten, Schnee), Wetter pro Tag und Niederschlag.
// Alle Werte laufen stetig über das Jahr, damit die Übergänge weich sind.
import * as THREE from 'three';
import { smoothstep, clamp01 } from './time.js';

// Gemeinsame Uniforms für die Welt-Materialien (siehe textures.js)
export const SEASON = {
  uSeasonOn: { value: 0 },                          // 1 = Stadt (draußen), 0 = Garage/Läden
  uGrassTint: { value: new THREE.Vector3(1, 1, 1) },
  uFoliage: { value: 1 },                           // Anteil Laub an Laubbäumen
  uAutumn: { value: 0 },                            // Herbstfärbung
  uBlossom: { value: 0 },                           // Baumblüte im Frühling
  uFlowers: { value: 1 },                           // Blumen in Parks
  uSnow: { value: 0 },                              // Schneedecke
};

// Farbfaktor fürs Gras über das Jahr: [Jahresanteil, r, g, b]
const GRASS = [
  [0.0, 1.12, 0.95, 0.78], [0.12, 0.95, 1.1, 0.85], [0.3, 1, 1, 1], [0.46, 1.05, 0.97, 0.82],
  [0.6, 1.45, 0.95, 0.5], [0.72, 1.25, 0.82, 0.55], [0.8, 1.15, 0.88, 0.72], [1.0, 1.12, 0.95, 0.78],
];
function grassTint(p) {
  for (let i = 0; i < GRASS.length - 1; i++) {
    const a = GRASS[i], b = GRASS[i + 1];
    if (p <= b[0]) { const t = (p - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); }
  }
  return GRASS[0].slice(1);
}

function rnd(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Wetter eines Spieltags, fest pro Tag (gleich nach dem Neuladen). */
export function weatherForDay(day, seasonIndex) {
  const r = rnd(day * 7919 + 13);
  const roll = r();
  const wet = [0.3, 0.18, 0.4, 0.5][seasonIndex];
  const cloudy = [0.3, 0.22, 0.3, 0.25][seasonIndex];
  if (roll < wet) {
    const snow = seasonIndex === 3;
    return { id: snow ? 'snow' : 'rain', name: snow ? 'Schneefall' : 'Regen', icon: snow ? '🌨️' : '🌧️', clouds: 0.9, precip: 0.45 + r() * 0.55 };
  }
  if (roll < wet + cloudy) return { id: 'cloudy', name: 'Bewölkt', icon: '☁️', clouds: 0.65, precip: 0 };
  return { id: 'clear', name: 'Klar', icon: '', clouds: 0.1 + r() * 0.2, precip: 0 };
}

/** Jahreszeiten-Werte für einen Zeitpunkt (snapshot aus GameClock). */
export function seasonState(s, daysPerSeason) {
  const p = s.yearProgress;
  const snow = p >= 0.75 ? smoothstep(0.76, 0.81, p) : 1 - smoothstep(0.0, 0.035, p);
  const foliage = p < 0.5 ? smoothstep(0.02, 0.18, p) : 1 - smoothstep(0.6, 0.73, p);
  const autumn = p < 0.75 ? smoothstep(0.47, 0.6, p) : 1;
  const blossom = smoothstep(0.04, 0.1, p) * (1 - smoothstep(0.16, 0.24, p));
  const flowers = smoothstep(0.05, 0.13, p) * (1 - smoothstep(0.62, 0.72, p));
  // fallendes Laub: solange die Bäume im Herbst kahler werden
  const leafFall = p > 0.5 && p < 0.75 ? smoothstep(0.52, 0.6, p) * (1 - smoothstep(0.7, 0.75, p)) : 0;

  // Wetter: in der ersten Stunde des Tages weich vom Vortag überblenden
  const today = weatherForDay(s.day, s.seasonIndex);
  const prevSeason = Math.floor((((s.day - 1) % (daysPerSeason * 4)) + daysPerSeason * 4) % (daysPerSeason * 4) / daysPerSeason);
  const yest = weatherForDay(s.day - 1, prevSeason);
  const k = smoothstep(0, 1, s.hour);
  const clouds = yest.clouds + (today.clouds - yest.clouds) * k;
  const precip = today.precip * k + (yest.id === today.id ? yest.precip * (1 - k) : 0);
  // Schnee fällt nur, wenn es kalt genug ist (Winter oder Schnee liegt noch)
  const precipType = snow > 0.3 || s.seasonIndex === 3 ? 'snow' : 'rain';

  return { snow, foliage, autumn, blossom, flowers, leafFall, grass: grassTint(p), weather: today, clouds: clamp01(clouds), precip: clamp01(precip), precipType };
}

export function applySeasonUniforms(st) {
  SEASON.uGrassTint.value.set(st.grass[0], st.grass[1], st.grass[2]);
  SEASON.uFoliage.value = st.foliage;
  SEASON.uAutumn.value = st.autumn;
  SEASON.uBlossom.value = st.blossom;
  SEASON.uFlowers.value = st.flowers;
  // Neuschnee bei Schneefall etwas stärker
  SEASON.uSnow.value = clamp01(st.snow * (0.85 + 0.15 * (st.precipType === 'snow' ? st.precip : 0)));
}

// ---------- Niederschlag (Regen, Schnee, fallendes Laub) als Pixel-Partikel um die Kamera ----------
const BOX = { x: 56, y: 30, z: 56 };
export class Weather {
  constructor(scene) {
    const mk = (geo, color, n, opacity) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: true }), n);
      m.frustumCulled = false; m.count = 0;
      scene.add(m);
      return m;
    };
    this.rain = mk(new THREE.BoxGeometry(0.035, 0.75, 0.035), 0xa9bcd6, 1400, 0.5);
    this.snow = mk(new THREE.BoxGeometry(0.11, 0.11, 0.11), 0xffffff, 1400, 0.95);
    this.leaves = mk(new THREE.BoxGeometry(0.14, 0.03, 0.14), 0xffffff, 160, 1);
    this.leaves.material.transparent = false;
    const leafCols = [0xd9822b, 0xc0392b, 0xe5b53a, 0x9c5a2a].map((c) => new THREE.Color(c));
    for (let i = 0; i < 160; i++) this.leaves.setColorAt(i, leafCols[i % leafCols.length]);
    const r = rnd(5);
    this.p = Array.from({ length: 1400 }, () => ({ x: r() * BOX.x, y: r() * BOX.y, z: r() * BOX.z, ph: r() * 6.28, s: 0.7 + r() * 0.6 }));
    this.d = new THREE.Object3D();
    this.t = 0;
  }

  /** cx/cz: Mittelpunkt (Spieler), cy: Bodenhöhe dort. */
  update(dt, cx, cy, cz, st, light) {
    this.t += dt;
    const rainN = st.precipType === 'rain' ? Math.round(st.precip * 1400) : 0;
    const snowN = st.precipType === 'snow' ? Math.round(st.precip * 1400) : 0;
    const leafN = Math.round(st.leafFall * 160);
    const dim = 0.35 + 0.65 * light; // nachts dunkler
    this.rain.material.color.setRGB(0.66 * dim, 0.74 * dim, 0.84 * dim);
    this.snow.material.color.setScalar(0.45 + 0.55 * dim);
    this.fill(this.rain, rainN, dt, cx, cy, cz, (q) => { q.y -= dt * 24 * q.s; q.x += dt * 3; }, (d) => d.rotation.set(0, 0, -0.12));
    this.fill(this.snow, snowN, dt, cx, cy, cz, (q) => { q.y -= dt * 1.8 * q.s; q.x += Math.sin(this.t * 1.3 + q.ph) * dt * 0.8 + dt * 0.6; q.z += Math.cos(this.t * 0.9 + q.ph) * dt * 0.5; });
    this.fill(this.leaves, leafN, dt, cx, cy, cz, (q) => { q.y -= dt * 1.4 * q.s; q.x += Math.sin(this.t * 1.7 + q.ph) * dt * 1.6 + dt * 0.8; }, (d, q) => d.rotation.set(Math.sin(this.t * 3 + q.ph), q.ph + this.t, Math.cos(this.t * 2.3 + q.ph)), 12);
  }

  fill(mesh, n, dt, cx, cy, cz, move, rot, height = BOX.y) {
    mesh.count = n;
    if (!n) return;
    const d = this.d;
    d.rotation.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const q = this.p[i];
      move(q);
      if (q.y < 0) q.y += height;
      // Partikel liegen in einem Kasten, der mit dem Spieler mitwandert (Umlauf statt Neu-Erzeugen)
      const x = cx - BOX.x / 2 + (((q.x - cx) % BOX.x) + BOX.x) % BOX.x;
      const z = cz - BOX.z / 2 + (((q.z - cz) % BOX.z) + BOX.z) % BOX.z;
      d.position.set(x, cy - 2 + (q.y % height), z);
      if (rot) rot(d, q);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

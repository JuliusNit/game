// Voxel Drift City – Prototyp
import * as THREE from 'three';
import { World, N, GROUND, CMIN, CMAX } from './world.js';
import { MATERIALS } from './voxel.js';
import { Sky, Clouds, SkidMarks, LampGlow, waterTime } from './effects.js';
import { GameClock, smoothstep } from './time.js';
import { SEASON, seasonState, applySeasonUniforms, Weather } from './seasons.js';
import { Traffic } from './traffic.js';
import { Railway, Train, TrafficLights, Cacti, Pedestrians } from './worldfx.js';
import { Nav } from './nav.js';
import './textures.js';
import { Props } from './props.js';
import { Barriers } from './barriers.js';
import { RoadMarks } from './roadmarks.js';
import { Landmarks } from './landmarks.js';
import { Interior, buildPerson, animatePerson } from './interior.js';
import { buildCarModel } from './carModel.js';
import { Car } from './car.js';
import { boxContact, resolve, carBody, writeCar, knock, rayBox } from './physics.js';
import { Explosions } from './explosion.js';
import { Controls } from './controls.js';
import { Garage } from './garage.js';
import { Audio } from './audio.js';
import { PARTS, PAINTS, NEONS, DECOR, CARS, ENGINES, carById, switchCar, loadState, saveState, computeStats, toolLevel, repTitle, defaultState, partPrice, carPrice, carRating, engineOf } from './tuning.js';
import { measure, BAR_SCALE } from './perf.js';
import { buildPartModel } from './partsModel.js';

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
// Handy-Layout wird auch am PC angezeigt (Maus + Tasten), per 📱-Knopf ausblendbar
const fmt = (n) => Math.round(n).toLocaleString('de-DE') + ' €';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------- Grundgerüst ----------
const state = loadState();
if (state.infinite === undefined) state.infinite = true; // Testmodus (Julius' Wunsch), abschaltbar unter „Werte“
const canAfford = (p) => state.infinite || state.money >= p;
const spend = (p) => { if (!canAfford(p)) return false; if (!state.infinite) state.money -= p; return true; };
const moneyText = () => (state.infinite ? '∞ €' : fmt(state.money));
if (!['pixel', 'sharp', 'fast'].includes(state.quality)) state.quality = 'pixel';
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const audio = new Audio();
const controls = new Controls();
let muted = false;

const QUALITY_NAMES = { pixel: 'Pixel-Look (Schatten an)', sharp: 'Scharf (Schatten an)', fast: 'Schnell (Schatten aus)' };
function pixelRatio() {
  if (state.quality === 'pixel') return Math.max(0.25, Math.min(window.devicePixelRatio, 420 / window.innerHeight));
  if (state.quality === 'sharp') return Math.min(window.devicePixelRatio, 2);
  return 1;
}
function applyQuality() {
  const sh = state.quality !== 'fast';
  renderer.shadowMap.enabled = sh;
  sun.castShadow = sh;
  $('game').style.imageRendering = state.quality === 'pixel' ? 'pixelated' : 'auto';
  $('b-quality').classList.toggle('off', state.quality === 'fast');
  // Materialien neu kompilieren
  for (const m of Object.values(MATERIALS)) m.needsUpdate = true;
  resize();
}

// ---------- Stadt-Szene ----------
const city = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 330);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a5a3a, 1.2);
city.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 200;
sun.shadow.bias = -0.0008;
city.add(sun, sun.target);

const garage = new Garage();
let spawnPool = [];
let world, worldMesh, minimapBg, lights, railway, train, cacti, peds, nav;
let mode = 'garage';
let stats = computeStats(state);
let player, playerModel;
const police = [];
let night = false;
let sky, clouds, skids, lampGlow, traffic, props, weather;
const SUN_DIR = new THREE.Vector3(55, 48, 30).normalize();

// ---------- Tageszeiten + Jahreszeiten ----------
// 1 Spieltag = 20 echte Minuten, 3 Tage je Jahreszeit. Uhrzeit wird im Spielstand gespeichert.
const clock = new GameClock({ minutes: state.time ?? 8 * 60, speed: 1.2, daysPerSeason: 3 });
let tod = clock.snapshot();
let seasonSt = seasonState(tod, clock.daysPerSeason);
let saveTimeT = 0, clockText = '';
clock.on('season', (s) => { if (mode === 'city') toast(`${s.season.icon} Der ${s.season.name} beginnt`, '#ffd34d'); });

// Farbverläufe über die Sonnenhöhe (-1 Mitternacht … 0 Horizont … 1 Mittag)
const ramp = (keys) => {
  const cols = keys.map(([x, h]) => [x, new THREE.Color(h)]);
  const out = new THREE.Color();
  return (x) => {
    if (x <= cols[0][0]) return out.copy(cols[0][1]);
    for (let i = 0; i < cols.length - 1; i++) if (x <= cols[i + 1][0]) return out.lerpColors(cols[i][1], cols[i + 1][1], (x - cols[i][0]) / (cols[i + 1][0] - cols[i][0]));
    return out.copy(cols[cols.length - 1][1]);
  };
};
const SKY_TOP = ramp([[-1, 0x050a1c], [-0.2, 0x0b1430], [0, 0x34437c], [0.15, 0x4f86cf], [0.4, 0x3d88dc]]);
const SKY_HOR = ramp([[-1, 0x141d40], [-0.2, 0x1f2a55], [0, 0xf08a5a], [0.12, 0xf6c08a], [0.35, 0xd6ecff]]);
const FOG = ramp([[-1, 0x0f1733], [-0.2, 0x1a2348], [0, 0xb7826e], [0.15, 0xd9c8b6], [0.4, 0xc9e4fb]]);
const SUN_COL = ramp([[0, 0xff4a1c], [0.08, 0xff7a30], [0.25, 0xffd48a], [0.5, 0xfff0b0]]);
const SUN_LIGHT = ramp([[0, 0xff5226], [0.1, 0xff8448], [0.3, 0xffd8a8], [0.6, 0xfff2d6]]);
const GLOW = ramp([[-0.3, 0x5a2a5a], [-0.08, 0xc8402a], [0, 0xff4e1e], [0.15, 0xff9a40], [0.4, 0xffc070]]);
const CLOUD_GLOW = ramp([[-0.25, 0x6a2058], [-0.06, 0xd02848], [0.04, 0xff2a1a], [0.25, 0xff6a30]]);
const VIS_DIR = new THREE.Vector3(), GLOW_DIR = new THREE.Vector3(), DUSK_HEMI = new THREE.Color(0xffa07a), tmpD = new THREE.Color();
const MOON = new THREE.Color(0xdfe8ff), GREY = new THREE.Color(0x8d939b), tmpA = new THREE.Color(), tmpB = new THREE.Color(), tmpC = new THREE.Color();
const CLOUD_NIGHT = new THREE.Color(0x283050), CLOUD_DAY = new THREE.Color(0xffffff), CLOUD_RAIN = new THREE.Color(0x8a9098);
const CLOUD_EM_NIGHT = new THREE.Color(0x0a0f1e), CLOUD_EM_DAY = new THREE.Color(0x9aa8b8);

function applyDaylight(s, st) {
  const h = s.sunHeight, L = s.light;
  const overcast = st.clouds * 0.7 + st.precip * 0.3; // 0 klar … 1 grau
  // Sonne (tags) bzw. Mond (nachts) wandert von Osten (+x) nach Westen (−x), leicht im Süden
  const a = Math.PI * s.arc;
  const elev = Math.sin(a) * (s.isDay ? s.sunElevation : 0.7);
  SUN_DIR.set(Math.cos(a), elev, 0.45).normalize();
  VIS_DIR.copy(SUN_DIR); // sichtbares Gestirn: darf unter den Horizont sinken
  // Abend-/Morgenrot hängt an der echten Sonne, auch wenn sie schon unter dem Horizont ist
  if (s.isDay) GLOW_DIR.copy(SUN_DIR); else GLOW_DIR.set(s.hour > 12 ? -1 : 1, 0, 0.45).normalize();
  const dusk = (1 - smoothstep(0.02, 0.42, Math.abs(h))) * (1 - overcast * 0.55);
  const glowCol = tmpD.copy(GLOW(h));
  // Himmel
  const grey = overcast * 0.55;
  tmpA.copy(SKY_TOP(h)).lerp(GREY, grey * L);
  tmpB.copy(SKY_HOR(h)).lerp(GREY, grey * L);
  tmpC.copy(s.isDay ? SUN_COL(h) : MOON).multiplyScalar(1 - overcast * 0.8);
  sky.setColors(tmpA, tmpB, tmpC, (1 - smoothstep(0, 0.5, L)) * (1 - st.clouds * 0.85), s.isDay ? 0 : 1, glowCol, dusk * 0.95);
  sky.uniforms.glowDir.value.copy(GLOW_DIR);
  // Nebel (bei Regen/Schnee dichter)
  const fogCol = FOG(h).lerp(GREY, grey * L).lerp(glowCol, dusk * 0.35);
  city.background.copy(fogCol);
  city.fog.color.copy(fogCol);
  city.fog.near = (25 + 35 * L) * (1 - st.precip * 0.4);
  city.fog.far = (150 + 90 * L) * (1 - st.precip * 0.35);
  // Licht: Sonne tags, schwaches Mondlicht nachts; Schatten fällt nie von unten
  // tief stehende Sonne: schon kräftig, aber rot – die Stadt wird rot angestrahlt
  const day = smoothstep(-0.02, 0.1, h) * (0.6 + 0.4 * smoothstep(0.1, 0.4, h));
  sun.intensity = (s.isDay ? 2.3 * day : 0.25 * smoothstep(0, 0.3, -h)) * (1 - overcast * 0.6) + 0.02;
  sun.color.copy(s.isDay ? SUN_LIGHT(h) : tmpA.set(0x8ea8ff));
  if (SUN_DIR.y < 0.1) { SUN_DIR.y = 0.1; SUN_DIR.normalize(); } // lange Abendschatten, aber nie von unten
  hemi.intensity = (0.28 + 0.92 * L) * (1 - overcast * 0.15) + st.snow * 0.15 * L; // Schnee hellt auf
  hemi.color.lerpColors(tmpA.set(0x6f84c4), tmpB.set(0xcfe8ff), L).lerp(DUSK_HEMI, dusk * 0.55);
  // Wolken: nachts dunkel, bei Regen grau, Deckkraft nach Bewölkung
  const cc = tmpA.lerpColors(CLOUD_NIGHT, CLOUD_DAY, L).lerp(CLOUD_RAIN, overcast * 0.6);
  const cGlow = CLOUD_GLOW(h);
  cc.lerp(cGlow, dusk * 0.6); // Abend-/Morgenrot färbt die Wolken
  clouds.setLook(cc, tmpB.lerpColors(CLOUD_EM_NIGHT, CLOUD_EM_DAY, L).multiplyScalar(1 - overcast * 0.4), 0.6 + 0.35 * st.clouds, GLOW_DIR, cGlow, dusk);
  // Wolken ziehen im Lauf des Tages auf und wieder ab (zusätzlich zum Wetter)
  const drift = 0.14 * Math.sin((s.day * 1440 + s.hour * 60) / 1440 * Math.PI * 2 * 3 + s.day * 1.7);
  clouds.setCover(Math.min(1, Math.max(0, 0.12 + 0.88 * st.clouds + drift)));
  // Fenster leuchten stufenlos auf
  MATERIALS.lit.emissiveIntensity = 0.9 * (1 - smoothstep(0.25, 0.65, L));
  // Laternen, Scheinwerfer usw. schalten bei Dämmerung (mit Abstand, damit nichts flackert)
  if (!night && L < 0.38) setNight(true);
  else if (night && L > 0.48) setNight(false);
}

function updateClockHud() {
  const s = tod;
  const icon = seasonSt.weather.icon || (s.light > 0.4 ? '☀️' : '🌙');
  const txt = `${icon} ${s.time} · ${s.season.name}, Tag ${s.dayOfSeason}`;
  if (txt !== clockText) { clockText = txt; $('clock').textContent = txt; $('clock').title = `${s.phase} · ${seasonSt.weather.name} · Jahr ${s.year}`; }
}
// Testen: N = Tag/Nacht vorspulen, J = nächste Jahreszeit (oder Uhr antippen)
function skipDayNight() {
  tod = clock.skipToHour(tod.light > 0.45 ? tod.sunset + 1.2 : tod.sunrise + 1.5);
  toast(`${tod.time} · ${tod.phase}`);
}
function skipSeason() {
  tod = clock.skipSeason();
}

// ---------- Rauch-Partikel ----------
const SMOKE_N = 320;
const smokeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshLambertMaterial({ color: 0xdddddd, transparent: true, opacity: 0.55, depthWrite: false }), SMOKE_N);
smokeMesh.frustumCulled = false;
const smoke = Array.from({ length: SMOKE_N }, () => ({ life: 0, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }));
let smokeIdx = 0;
const dummy = new THREE.Object3D();
city.add(smokeMesh);
function emitSmoke(x, y, z, vx, vz) {
  const p = smoke[smokeIdx = (smokeIdx + 1) % SMOKE_N];
  p.life = 1; p.x = x; p.y = y; p.z = z; p.vx = vx * 0.25 + (Math.random() - 0.5) * 1.5; p.vz = vz * 0.25 + (Math.random() - 0.5) * 1.5; p.vy = 0.5 + Math.random() * 0.7; p.s = 0.4 + Math.random() * 0.4;
}
function updateSmoke(dt) {
  for (let i = 0; i < SMOKE_N; i++) {
    const p = smoke[i];
    if (p.life > 0) {
      p.life -= dt * 0.55; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5;
      p.s += dt * 2.6;
    }
    const s = p.life > 0 ? p.s * Math.min(1, p.life * 2) : 0.0001;
    dummy.position.set(p.x, p.life > 0 ? p.y : -100, p.z);
    dummy.scale.setScalar(s);
    dummy.rotation.set(p.x, p.z, 0);
    dummy.updateMatrix();
    smokeMesh.setMatrixAt(i, dummy.matrix);
  }
  smokeMesh.instanceMatrix.needsUpdate = true;
}

// ---------- Explosionen + Schießen ----------
const fx = new Explosions(city);
// Druckwelle auf ein Fahrzeug (Spieler/Polizei): Stoß nach außen + nach oben, ~ 1/Masse
function blastCar(car, x, y, z, R = 24) {
  const dx = car.x - x, dz = car.z - z, d = Math.hypot(dx, dz);
  if (d > R || Math.abs(car.y - y) > 8) return 0;
  const k = 1 - d / R, dv = 22000 * k / car.m;
  const B = carBody(car);
  B.vx += (dx / (d || 1)) * dv; B.vz += (dz / (d || 1)) * dv; B.w += (Math.random() - 0.5) * dv * 0.35;
  writeCar(car, B);
  car.y += 0.15; car.vY = 2 + 7 * k; // hebt kurz ab
  knock(car, dv);
  return k;
}
function onTankerExplode(c) {
  const d = Math.hypot(c.x - player.x, c.z - player.z);
  fx.blast(c.x, c.y, c.z, 1);
  const vol = Math.max(0.08, 1 - d / 220);
  audio.burst(2.2, 70, 0.95 * vol); audio.burst(0.7, 320, 0.6 * vol); audio.burst(1.4, 1200, 0.25 * vol);
  camState.shake = Math.min(1, Math.max(camState.shake, 1.4 - d / 90));
  const k = game.walk ? 0 : blastCar(player, c.x, c.y, c.z);
  for (const p of police) blastCar(p.car, c.x, c.y, c.z);
  if (k > 0) endDrift(true);
  if (d < 120) {
    toast('💥 Tanklaster explodiert!', '#ff7a12');
    if (game.wanted < 3 && (c.byPlayer || c.hitBy === player)) { setWanted(game.wanted + 1); }
  }
}
const SHOT_RANGE = 150;
let shootCd = 0, policeShotWarned = false;
function updateShooting(dt) {
  shootCd -= dt;
  if (!controls.fire || game.walk || shootCd > 0) return;
  shootCd = 0.14;
  const s = Math.sin(player.heading), co = Math.cos(player.heading);
  const spread = (Math.random() - 0.5) * 0.012;
  const dx = Math.sin(player.heading + spread), dz = Math.cos(player.heading + spread);
  const x0 = player.x + s * 2.6, z0 = player.z + co * 2.6, y0 = player.y + 1.0;
  // Wand: Strahl in 0,25-m-Schritten
  let tHit = SHOT_RANGE, what = null;
  for (let t = 0; t < SHOT_RANGE; t += 0.25) if (world.topAt(x0 + dx * t, z0 + dz * t, y0 + 0.3) > y0) { tHit = t; what = 'wall'; break; }
  const tv = traffic.raycast(x0, y0, z0, dx, dz, tHit);
  if (tv) { tHit = tv.t; what = tv; }
  let cop = null;
  for (const p of police) {
    if (Math.abs(p.car.y - player.y) > 2) continue;
    const t = rayBox(x0, z0, dx, dz, tHit, p.car.x, p.car.z, p.car.heading, 2.3, 0.95);
    if (t < tHit) { tHit = t; cop = p; }
  }
  const hx = x0 + dx * tHit, hz = z0 + dz * tHit;
  fx.tracer(x0, y0, z0, hx, y0, hz);
  audio.burst(0.06, 2600, 0.3); audio.burst(0.12, 260, 0.35);
  if (cop) {
    fx.spark(hx, y0, hz);
    if (game.wanted < 3 && !policeShotWarned) { policeShotWarned = true; setWanted(game.wanted + 1); toast('Auf die Polizei geschossen! Fahndung erhöht', '#e74c3c'); setTimeout(() => (policeShotWarned = false), 4000); }
  } else if (what && what !== 'wall') {
    const c = what.c;
    fx.spark(hx, y0, hz, c.kind === 'tanker');
    if (c.kind === 'tanker' && !c.dead) { c.byPlayer = true; audio.beep(1900, 0.05, 0.08, 'triangle'); traffic.damage(c, 1); }
    else if (!c.dead) c.wait = Math.max(c.wait, 2); // Fahrer erschrickt und bremst
  } else if (what === 'wall') fx.spark(hx - dx * 0.1, y0, hz - dz * 0.1);
}

const flame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.5), new THREE.MeshBasicMaterial({ color: 0xffa21f }));
const flameCore = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }));
flame.add(flameCore); flame.visible = false;
city.add(flame);

// ---------- Marker (Läden, Jobs) ----------
const markers = [];
function makeBeacon(color) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 20;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.25, 4, 8), new THREE.MeshBasicMaterial({ color }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.3;
  g.add(beam, ring);
  return g;
}
function addMarker(m) {
  m.mesh = makeBeacon(m.color);
  if (m.y === undefined) m.y = world.topAt(m.x, m.z, -100);
  m.mesh.position.set(m.x, m.y, m.z);
  city.add(m.mesh);
  markers.push(m);
  return m;
}
function removeMarker(m) {
  city.remove(m.mesh);
  const i = markers.indexOf(m); if (i >= 0) markers.splice(i, 1);
}

// Zielpfeil über dem Auto
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4), new THREE.MeshBasicMaterial({ color: 0x2ecc71 }));
arrow.rotation.x = Math.PI / 2;
const arrowHolder = new THREE.Group(); arrowHolder.add(arrow); arrowHolder.visible = false;
city.add(arrowHolder);

// ---------- Spielzustand Stadt ----------
const game = {
  job: null, wanted: 0, escapeT: 0, bustT: 0,
  drift: 0, driftCombo: 1, driftIdle: 0, driftActive: false,
  lastSafe: null, overlay: null, toastT: 0, nearMarker: null,
};
const LEGAL = ['Pizza', 'Pakete', 'Blumen', 'Ersatzteile', 'Medikamente', 'Getränke'];
const CRIME = ['heiße Ware', 'gestohlene Felgen', 'einen Koffer ohne Fragen', 'Schmuggelware'];

function toast(text, color = '#fff') {
  const t = $('toast'); t.textContent = text; t.style.color = color; t.style.opacity = 1; game.toastT = 2.8;
}
function randomRoadPoint(awayFrom, minD = 0) {
  for (let i = 0; i < 50; i++) {
    const p = world.roadPoints[Math.floor(Math.random() * world.roadPoints.length)];
    if (!awayFrom || Math.hypot(p.x - awayFrom.x, p.z - awayFrom.z) > minD) return p;
  }
  return world.roadPoints[0];
}
// Auftragsziele: meist in der Stadt, manchmal draußen (Highway, Wüste, Berg, Bahnhof)
function randomJobTarget(m) {
  if (Math.random() < 0.3 && world.farPoints.length) return world.farPoints[Math.floor(Math.random() * world.farPoints.length)];
  return randomRoadPoint(m, 90);
}
function spawnJobMarkers() {
  for (const m of markers.filter((m) => m.kind === 'legal' || m.kind === 'crime')) removeMarker(m);
  for (let i = 0; i < 4; i++) { const p = randomRoadPoint(); addMarker({ kind: 'legal', x: p.x, z: p.z, y: p.y, color: 0xf1c40f }); }
  for (let i = 0; i < 2; i++) { const p = randomRoadPoint(); addMarker({ kind: 'crime', x: p.x, z: p.z, y: p.y, color: 0xe74c3c }); }
}

// ---------- Initialisierung ----------
function init() {
  world = new World();
  worldMesh = world.buildMeshes();
  city.add(worldMesh);
  sky = new Sky(city);
  clouds = new Clouds(city, N);
  weather = new Weather(city);
  city.background = new THREE.Color(0xc9e4fb);
  city.fog = new THREE.Fog(0xc9e4fb, 60, 240);
  skids = new SkidMarks(city);
  lampGlow = new LampGlow(city, world.lamps || []);
  lights = new TrafficLights(city, world);
  traffic = new Traffic(city, world, 30, 14, lights);
  traffic.onExplode = onTankerExplode;
  traffic.onHonk = (c) => audio.otherHorn(0.12 * Math.max(0, 1 - Math.hypot(c.x - player.x, c.z - player.z) / 40));
  props = new Props(city, world);
  new Barriers(city, world);
  new RoadMarks(city, world);
  new Landmarks(city, world);
  railway = new Railway(city, world);
  train = new Train(city, world);
  cacti = new Cacti(city, world);
  peds = new Pedestrians(city, world, 26);
  nav = new Nav(world);
  // Spawnpunkte für Polizei überall im Straßennetz
  spawnPool = [...world.roadPoints];
  for (const e of world.graph.edges) for (let s = 15; s < e.len - 15; s += 30) { const q = e.path.pts[Math.min(e.path.pts.length - 1, Math.round(s * 2))]; if (world.isRoad(q.x, q.z, q.y) && !world.isWater(q.x, q.z)) spawnPool.push({ x: q.x, z: q.z, y: world.topAt(q.x, q.z, q.y + 0.5) }); }
  minimapBg = world.minimapCanvas();
  for (const p of world.places) {
    const color = { garage: 0xf39c12, bank: 0x27ae60, tuning: 0xe74c3c, moebel: 0x3498db, autohaus: 0x9b59b6 }[p.type];
    addMarker({ kind: p.type, x: p.x, z: p.z, color, name: p.name });
  }
  spawnJobMarkers();
  player = new Car(stats, world);
  rebuildPlayerModel();
  garage.build(state);
  setNight(tod.light < 0.43);
  applySeasonUniforms(seasonSt);
  applyDaylight(tod, seasonSt);
  applyQuality();
  enterGarage(true);
  $('loading').classList.add('hidden');
}

function rebuildPlayerModel() {
  stats = computeStats(state);
  player.setStats(stats);
  if (playerModel) playerModel.group.parent?.remove(playerModel.group);
  playerModel = buildCarModel(stats);
  if (mode === 'garage') for (const w of playerModel.wheels) if (w.front) w.pivot.rotation.y = 0.35;
  playerModel.headlight.visible = night;
  playerModel.beam.visible = night && mode === 'city';
  if (mode === 'garage') garage.setCar(playerModel);
  else city.add(playerModel.group);
  playerModel.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}

// Schaltet alles, was nachts an ist (Scheinwerfer, Laternen, Fenster). Himmel, Licht und Nebel
// laufen stufenlos über applyDaylight() nach der Spieluhr.
function setNight(v) {
  night = v;
  MATERIALS.lit.emissive.set(0xffc766);
  if (playerModel) { playerModel.headlight.visible = v; playerModel.beam.visible = v && mode === 'city'; }
  for (const p of police) { p.model.headlight.visible = v; p.model.beam.visible = v; }
  $('b-night').textContent = v ? '☀️' : '🌙';
}

// ---------- Garage / Läden UI ----------
let uiTab = 'car';
let uiContext = 'garage'; // 'garage' | 'tuning' | 'moebel' | 'bank'

function enterGarage(first = false) {
  mode = 'garage';
  audio.horn(false);
  uiContext = 'garage';
  clearPolice();
  if (game.job) { failJob('Auftrag abgebrochen'); }
  rebuildPlayerModel(); // Haube auf: in der Garage sieht man den Motor
  playerModel.headlight.visible = true;
  playerModel.beam.visible = false;
  $('hud').classList.add('hidden');
  $('garage-ui').classList.remove('hidden');
  $('g-title').textContent = 'Deine Garage';
  $('b-drive').textContent = '🚗 Losfahren';
  if (!first) uiTab = 'car';
  renderUI();
  resize();
}

function leaveGarage(first = false) {
  mode = 'city';
  garage.setCar(null);
  rebuildPlayerModel();
  playerModel.headlight.visible = night;
  playerModel.beam.visible = night;
  const gp = world.places.find((p) => p.type === 'garage');
  player.reset(gp.x, gp.z + (gp.z > gp.door.z ? 0 : 0), Math.PI / 2);
  game.lastSafe = { x: gp.x, z: gp.z, y: player.y, h: Math.PI / 2 };
  game.ignoreMarker = markers.find((m) => m.kind === 'garage' && Math.hypot(m.x - gp.x, m.z - gp.z) < 1);
  $('hud').classList.remove('hidden');
  $('garage-ui').classList.add('hidden');
  camState.init = false;
  audio.start();
  resize();
  if (!first) startWalk('in', gp);
}

const interiors = {};
let interior = null;
function openShop(kind) {
  game.overlay = kind;
  mode = 'interior';
  interior = interiors[kind] ||= new Interior(kind);
  $('hud').classList.add('hidden');
  uiContext = kind;
  uiTab = kind === 'tuning' ? 'tuning' : kind === 'moebel' ? 'decor' : kind === 'autohaus' ? 'cars' : 'bank';
  $('garage-ui').classList.remove('hidden');
  $('g-title').textContent = { tuning: 'Tuning-Shop', moebel: 'Möbelhaus', bank: 'Bank', autohaus: 'Autohaus' }[kind];
  preview = null; showPreview();
  $('b-drive').textContent = '⬅ Zurück zum Auto';
  renderUI();
  resize();
}
function closeShop() {
  game.overlay = null;
  mode = 'city';
  $('garage-ui').classList.add('hidden');
  $('hud').classList.remove('hidden');
  startWalk('in', game.walkPlace);
  resize();
}

// ---------- Aussteigen / Einsteigen ----------
let walker = null;
function startWalk(dir, place) {
  if (!walker) { walker = buildPerson(); walker.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  city.add(walker);
  const s = Math.sin(player.heading), c = Math.cos(player.heading);
  // Fahrertür: links vom Auto
  const carSide = { x: player.x + c * 1.4, z: player.z - s * 1.4 };
  const door = { x: place.door.x, z: place.door.z + (place.door.z < place.z ? 0.6 : -0.6) };
  game.walk = { dir, place, t: 0, from: dir === 'out' ? carSide : door, to: dir === 'out' ? door : carSide };
  $('b-enter').classList.add('hidden');
}
function updateWalk(dt, t) {
  const w = game.walk;
  w.t += dt;
  const dist = Math.hypot(w.to.x - w.from.x, w.to.z - w.from.z);
  const dur = Math.max(0.8, dist / 3.2);
  const k = Math.min(1, w.t / dur);
  const x = w.from.x + (w.to.x - w.from.x) * k, z = w.from.z + (w.to.z - w.from.z) * k;
  walker.position.set(x, world.topAt(x, z, -100), z);
  walker.rotation.y = Math.atan2(w.to.x - w.from.x, w.to.z - w.from.z);
  animatePerson(walker, t, k < 1);
  if (k >= 1) {
    city.remove(walker);
    game.walk = null;
    if (w.dir === 'out') { game.walkPlace = w.place; if (w.place.type === 'garage') enterGarage(); else openShop(w.place.type); }
    else game.ignoreMarker = game.nearMarker;
  }
}
$('b-enter').addEventListener('click', () => {
  const m = game.nearMarker;
  if (!m || game.walk) return;
  if (game.wanted > 0) { toast('Erst die Polizei abhängen!', '#e74c3c'); return; }
  audio.start();
  const place = world.places.find((p) => p.type === m.kind && Math.hypot(p.x - m.x, p.z - m.z) < 1);
  startWalk('out', place);
});

$('b-drive').addEventListener('click', () => {
  audio.start();
  if (mode === 'garage') { if (state.starterPending) { toast('Wähle zuerst dein Startauto!', '#f39c12'); return; } leaveGarage(); } else if (mode === 'interior') closeShop();
});

function tabsFor(ctx) {
  if (ctx === 'garage') return state.starterPending ? [['starter', 'Startauto']] : [['car', 'Auto'], ['decor', 'Garage'], ['stats', 'Werte']];
  if (ctx === 'tuning') return [['tuning', 'Teile'], ['paint', 'Lack & Neon'], ['stats', 'Werte']];
  if (ctx === 'autohaus') return [['cars', 'Modelle'], ['stats', 'Dein Auto']];
  if (ctx === 'moebel') return [['decor', 'Einrichtung']];
  return [['bank', 'Konto']];
}

function itemButton(owned, installed, price, locked, lockText) {
  if (installed) return `<button class="cur" disabled>Aktiv</button>`;
  if (owned) return `<button class="own" data-act="install">Einbauen</button>`;
  if (locked) return `<button class="lock" disabled>🔒 ${lockText}</button>`;
  return `<button data-act="buy" ${!canAfford(price) ? 'disabled' : ''}>${fmt(price)}</button>`;
}

// ---------- Balkendiagramme ----------
// Werte kommen aus der echten Fahrphysik (perf.js). b = Vergleich (grau, z. B. dein jetziges Auto)
const BAR_ROWS = [['ps', 'Leistung', (v) => v + ' PS'], ['nm', 'Drehmoment', (v) => v + ' Nm'], ['top', 'Spitze', (v) => v + ' km/h'], ['t100', '0–100', (v) => v.toFixed(1).replace('.', ',') + ' s'], ['kg', 'Gewicht', (v) => v.toLocaleString('de-DE') + ' kg']];
function barFrac(k, v) { const [a, b] = BAR_SCALE[k]; return clamp((v - a) / (b - a), 0.02, 1); }
function bars(m, cmp, extra = []) {
  let h = '<div class="bars">';
  for (const [k, label, f] of BAR_ROWS) {
    const v = m[k], better = cmp ? (k === 't100' || k === 'kg' ? v < cmp[k] - 0.05 : v > cmp[k] + 0.5) : false, worse = cmp ? (k === 't100' || k === 'kg' ? v > cmp[k] + 0.05 : v < cmp[k] - 0.5) : false;
    h += `<div class="bar"><span class="bl">${label}</span><span class="bt">${cmp ? `<i style="width:${(barFrac(k, cmp[k]) * 100).toFixed(1)}%"></i>` : ''}<b class="${better ? 'up' : worse ? 'down' : ''}" style="width:${(barFrac(k, v) * 100).toFixed(1)}%"></b></span><span class="bv">${f(v)}</span></div>`;
  }
  for (const [label, frac, txt] of extra) h += `<div class="bar"><span class="bl">${label}</span><span class="bt"><b class="xtra" style="width:${(frac * 100).toFixed(1)}%"></b></span><span class="bv">${txt}</span></div>`;
  return h + (cmp ? '<div class="legend"><i></i> dein Auto jetzt <b class="up"></b> besser <b class="down"></b> schlechter</div>' : '') + '</div>';
}
const stockMeasure = (id) => measure(computeStats({ ...defaultState(), car: id, cars: [id] }));
const ownMeasure = () => measure(stats);
// Zusatzbalken für die Startautos: Ladefläche (Lieferlohn) und Robustheit (Polizei, Rammen)
const starterExtra = (c) => [['Lieferlohn', c.cargo ? 1 : 0.67, c.cargo ? '+50 %' : 'normal'], ['Robustheit', c.tough ? 1 : 0.55, c.tough ? 'sehr robust' : 'normal']];

function renderUI() {
  $('g-money').textContent = moneyText() + (state.bank ? `  ·  Bank ${fmt(state.bank)}` : '');
  $('g-rep').textContent = repTitle(state.rep) + ` · Werkzeug Stufe ${toolLevel(state)}`;
  const tabs = tabsFor(uiContext);
  if (!tabs.find((t) => t[0] === uiTab)) uiTab = tabs[0][0];
  $('tabs').innerHTML = tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === uiTab ? 'on' : ''}">${n}</button>`).join('');
  let h = '';
  const sel = (k, i) => (preview && preview.k === k && preview.i === i ? ' sel' : '');
  if (uiTab === 'car') {
    // Garage: nur eigene Autos und bereits gekaufte Teile wechseln
    h += `<div class="cat">Deine Autos</div>`;
    for (const c of CARS.filter((c) => state.cars.includes(c.id))) {
      const cur = state.car === c.id;
      h += `<div class="item ${cur ? 'inst' : ''}" data-kind="car" data-id="${c.id}"><div class="nm">${c.name}<div class="ds">${c.desc}</div></div>${cur ? '<button class="cur" disabled>Fährt</button>' : '<button class="own" data-act="drive">Nehmen</button>'}</div>`;
    }
    h += `<div class="note">Neue Teile, Lack und Felgen gibt es im <b style="color:#e74c3c">Tuning-Shop</b>, neue Autos im <b style="color:#b06bff">Autohaus</b>. Hier baust du nur ein, was du schon hast.</div>`;
    for (const [k, cat] of Object.entries(PARTS)) {
      const own = cat.items.map((it, i) => [it, i]).filter(([, i]) => state.owned[k].includes(i));
      h += `<div class="cat">${cat.name}</div>`;
      for (const [it, i] of own) {
        const inst = state.installed[k] === i;
        h += `<div class="item ${inst ? 'inst' : ''}" data-kind="part" data-k="${k}" data-i="${i}"><div class="nm">${it.name}<div class="ds">${it.desc || ''}</div></div>${inst ? '<button class="cur" disabled>Drin</button>' : '<button class="own" data-act="install">Einbauen</button>'}</div>`;
      }
    }
    h += `<div class="cat">Lack</div>`;
    PAINTS.forEach((p, i) => { if (!state.paintsOwned.includes(i)) return; const inst = state.paint === i; h += `<div class="item ${inst ? 'inst' : ''}" data-kind="paint" data-i="${i}"><div class="swatch" style="background:#${p.color.toString(16).padStart(6, '0')}"></div><div class="nm">${p.name}</div>${inst ? '<button class="cur" disabled>Drauf</button>' : '<button class="own" data-act="install">Lackieren</button>'}</div>`; });
  } else if (uiTab === 'starter') {
    h += `<div class="note"><b>Wähle dein Startauto.</b> Beide sind gleich gut, nur anders: Der Pickup ist stark, robust und verdient mehr bei Lieferungen, der Roadster ist leicht, schnell und driftet besser. Antippen = in der Garage ansehen.</div>`;
    for (const c of CARS.filter((c) => c.starter)) {
      const m = stockMeasure(c.id);
      h += `<div class="item ${state.car === c.id ? 'inst' : ''}" data-kind="starter" data-id="${c.id}"><div class="nm">${c.name} <span class="yr">${c.year}</span><div class="ds">${c.desc}<br>Motor: ${ENGINES[c.engine].name} ${ENGINES[c.engine].full}</div>${bars(m, null, starterExtra(c))}</div><button data-act="starter">Nehmen</button></div>`;
    }
  } else if (uiTab === 'cars') {
    // Autohaus: sortiert von insgesamt schwächstem bis stärkstem Auto, Datenblatt mit Balken
    const list = [...CARS].sort((a, b) => carRating(a.id) - carRating(b.id));
    const selId = preview && preview.k === 'car' ? preview.i : list.find((c) => !state.cars.includes(c.id))?.id || list[0].id;
    const sc = carById(selId), sm = stockMeasure(selId), eng = ENGINES[sc.engine];
    const sheet = `<div class="sheet"><div class="ds">${sc.desc}<br>Serienmotor: <b>${eng.name}</b> ${eng.full} · Gesamtwertung <b>${carRating(selId)}</b>/100</div>${bars(sm, state.cars.length ? ownMeasure() : null, sc.starter ? starterExtra(sc) : [])}</div>`;
    h += `<div class="note">Sortiert von schwach nach stark. Antippen = Datenblatt + Drehteller. Werte = Serienwerte, im Spiel nachgemessen.</div>`;
    for (const c of list) {
      const own = state.cars.includes(c.id), r = carRating(c.id);
      h += `<div class="item${sel('car', c.id)}${c.id === selId ? ' sel' : ''}" data-kind="carshop" data-id="${c.id}"><div class="nm">${c.name} <span class="yr">${c.year}</span><div class="ds">${ENGINES[c.engine].name} · ${c.real.ps} PS · ${c.real.t100.toFixed(1).replace('.', ',')} s</div><div class="mini"><b style="width:${r}%"></b></div>${c.id === selId ? sheet : ''}</div>${own ? '<button class="cur" disabled>In Garage</button>' : `<button data-act="buycar" ${!canAfford(carPrice(c.id)) ? 'disabled' : ''}>${fmt(carPrice(c.id))}</button>`}</div>`;
    }
  } else if (uiTab === 'tuning') {
    let partSheet = '';
    if (preview && PARTS[preview.k]) {
      const s2 = JSON.parse(JSON.stringify(state)); s2.installed[preview.k] = preview.i;
      partSheet = `<div class="sheet">${bars(measure(computeStats(s2)), ownMeasure())}</div>`;
    }
    h += `<div class="note">Teil antippen = Teil auf dem Ständer + Werte-Vergleich. Kaufen baut es direkt ein (alter Teil wird ausgetauscht). Preis richtet sich nach dem Leistungsgewinn an <b>deinem</b> Auto. Bessere Teile brauchen bessere Werkzeuge in deiner Garage.</div>`;
    for (const [k, cat] of Object.entries(PARTS)) {
      h += `<div class="cat">${cat.name}${k === 'engine' ? ' – drin: ' + engineOf(state).name : ''}</div>`;
      cat.items.forEach((it, i) => {
        const owned = state.owned[k].includes(i), inst = state.installed[k] === i;
        const same = it.swap && it.swap === carById(state.car).engine;
        const locked = same || it.tool > toolLevel(state);
        const nm = i === 0 && k === 'engine' ? `Serienmotor (${ENGINES[carById(state.car).engine].name})` : it.name;
        h += `<div class="item ${inst ? 'inst' : ''}${sel(k, i)}" data-kind="part" data-k="${k}" data-i="${i}"><div class="nm">${nm}<div class="ds">${it.desc || ''}</div>${preview && preview.k === k && preview.i === i ? partSheet : ''}</div>${itemButton(owned, inst, partPrice(state, k, i), locked, same ? 'Serie' : 'Werkzeug ' + it.tool)}</div>`;
      });
    }
  } else if (uiTab === 'paint') {
    h += `<div class="cat">Lackierung</div>`;
    PAINTS.forEach((p, i) => {
      const owned = state.paintsOwned.includes(i), inst = state.paint === i;
      h += `<div class="item ${inst ? 'inst' : ''}" data-kind="paint" data-i="${i}"><div class="swatch" style="background:#${p.color.toString(16).padStart(6, '0')}"></div><div class="nm">${p.name}</div>${itemButton(owned, inst, p.price, false)}</div>`;
    });
    h += `<div class="cat">Neon-Farbe (braucht LED + Unterboden-Neon)</div>`;
    NEONS.forEach((c, i) => {
      h += `<div class="item ${state.neon === i ? 'inst' : ''}" data-kind="neon" data-i="${i}"><div class="swatch" style="background:#${c.toString(16).padStart(6, '0')}"></div><div class="nm">Neon ${i + 1}</div>${state.neon === i ? '<button class="cur" disabled>Aktiv</button>' : '<button class="own" data-act="install">Wählen</button>'}</div>`;
    });
  } else if (uiTab === 'decor') {
    if (uiContext === 'garage') h += `<div class="note">Deine Garage fängt billig an. Werkzeug-Upgrades schalten bessere Tuningteile frei.</div>`;
    for (const [k, cat] of Object.entries(DECOR)) {
      h += `<div class="cat">${cat.name}</div>`;
      cat.items.forEach((it, i) => {
        const owned = state.decorOwned[k].includes(i), inst = state.decor[k] === i;
        // Werkzeug nur in Reihenfolge kaufbar
        const locked = k === 'tool' && i > Math.max(...state.decorOwned.tool) + 1;
        h += `<div class="item ${inst ? 'inst' : ''}" data-kind="decor" data-k="${k}" data-i="${i}"><div class="nm">${it.name}<div class="ds">${it.desc || ''}</div></div>${itemButton(owned, inst, it.price, locked, 'erst Stufe ' + i)}</div>`;
      });
    }
  } else if (uiTab === 'stats') {
    const c = carById(state.car), base = stockMeasure(state.car), eng = engineOf(state);
    h += `<div class="cat">Dein Auto: ${c.name} (${c.year})</div><div class="ds">Motor: <b>${eng.name}</b> ${eng.full} · grau = Serie</div>${bars(ownMeasure(), base)}`;
    h += `<div class="stat"><span>Grip vorne / hinten</span><b>${stats.muF.toFixed(2)} / ${stats.muR.toFixed(2)}</b></div><div class="stat"><span>Schaltzeit</span><b>${Math.round(stats.shiftTime * 1000)} ms</b></div><div class="stat"><span>Höchstdrehzahl</span><b>${stats.maxRpm} U/min</b></div>`;
    h += `<div class="cat">Eingebaut</div>`;
    for (const [k, cat] of Object.entries(PARTS)) h += `<div class="stat"><span>${cat.name}</span><span>${cat.items[state.installed[k]].name}</span></div>`;
    h += `<div class="cat">Testmodus</div><div class="item ${state.infinite ? 'inst' : ''}"><div class="nm">Unendlich Geld<div class="ds">Alles kaufen ohne zu bezahlen. Zum Testen.</div></div><button class="own" data-act="inf">${state.infinite ? 'An' : 'Aus'}</button></div>`;
    h += `<div class="cat">Spielstand</div><div class="item"><div class="nm">Neues Spiel<div class="ds">Löscht Geld, Teile und Garage.</div></div><button class="lock" data-act="reset" style="background:#c0392b;color:#fff">Zurücksetzen</button></div>`;
  } else if (uiTab === 'bank') {
    h += `<div class="bankbox"><div>Bargeld: <b>${fmt(state.money)}</b></div><div>Konto: <b>${fmt(state.bank)}</b></div>
      <div class="note">Geld auf dem Konto ist sicher: Wenn dich die Polizei schnappt, verlierst du nur Bargeld.</div>
      <div class="row"><button data-act="dep">Alles einzahlen</button><button class="alt" data-act="wd">Alles abheben</button></div>
      <div class="row"><button data-act="dep1">+ 1.000 einzahlen</button><button class="alt" data-act="wd1">− 1.000 abheben</button></div></div>`;
  }
  $('tab-body').innerHTML = h;
}

$('tabs').addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) { uiTab = t.dataset.tab; renderUI(); } });
$('tab-body').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) {
    // Zeile antippen = Vorschau im Laden
    const row = e.target.closest('.item');
    if (row && row.dataset.kind === 'starter' && state.starterPending) { state.car = row.dataset.id; state.paint = carById(state.car).paint; rebuildPlayerModel(); renderUI(); return; }
    if (!row || mode !== 'interior') return;
    if (row.dataset.kind === 'part') { preview = { k: row.dataset.k, i: +row.dataset.i }; showPreview(); }
    else if (row.dataset.kind === 'paint') { preview = { k: 'paint', i: +row.dataset.i }; showPreview(); }
    else if (row.dataset.kind === 'carshop') { preview = { k: 'car', i: row.dataset.id }; showPreview(); }
    renderUI();
    return;
  }
  const act = btn.dataset.act;
  const row = btn.closest('.item');
  if (act === 'reset') {
    if (btn.dataset.confirm) { Object.assign(state, defaultState()); state.quality = 'pixel'; saveState(state); rebuildPlayerModel(); garage.build(state); renderUI(); return; }
    btn.dataset.confirm = 1; btn.textContent = 'Wirklich?'; return;
  }
  if (act === 'inf') { state.infinite = !state.infinite; saveState(state); renderUI(); return; }
  if (act === 'dep' || act === 'wd' || act === 'dep1' || act === 'wd1') {
    if (act === 'dep') { state.bank += state.money; state.money = 0; }
    if (act === 'wd') { state.money += state.bank; state.bank = 0; }
    if (act === 'dep1') { const a = Math.min(1000, state.money); state.bank += a; state.money -= a; }
    if (act === 'wd1') { const a = Math.min(1000, state.bank); state.bank -= a; state.money += a; }
    saveState(state); audio.cash(); renderUI(); return;
  }
  const kind = row.dataset.kind, k = row.dataset.k, i = +row.dataset.i;
  if (act === 'starter') {
    const id = row.dataset.id;
    state.cars = [id]; state.starterPending = false; state.car = id; state.setups = {};
    for (const k of Object.keys(state.installed)) state.installed[k] = 0;
    state.paint = carById(id).paint; if (!state.paintsOwned.includes(state.paint)) state.paintsOwned.push(state.paint);
    saveState(state); rebuildPlayerModel(); uiTab = 'car'; audio.cash();
    toast(`${carById(id).name} ist jetzt dein Auto!`, '#f39c12'); renderUI(); return;
  }
  if (act === 'drive') { switchCar(state, row.dataset.id); saveState(state); rebuildPlayerModel(); renderUI(); return; }
  if (act === 'buycar') {
    const c = carById(row.dataset.id);
    if (!spend(carPrice(c.id))) return;
    state.cars.push(c.id); switchCar(state, c.id); saveState(state); rebuildPlayerModel(); audio.cash();
    toast(`${c.name} gekauft! Steht in deiner Garage.`, '#b06bff'); renderUI(); return;
  }
  if (kind === 'part') {
    const it = PARTS[k].items[i];
    if (act === 'buy') { if (!spend(partPrice(state, k, i))) return; state.owned[k].push(i); audio.cash(); }
    state.installed[k] = i;
    rebuildPlayerModel();
  } else if (kind === 'paint') {
    const p = PAINTS[i];
    if (act === 'buy') { if (!spend(p.price)) return; state.paintsOwned.push(i); audio.cash(); }
    state.paint = i; rebuildPlayerModel();
  } else if (kind === 'neon') {
    state.neon = i; rebuildPlayerModel(); garage.build(state);
  } else if (kind === 'decor') {
    const it = DECOR[k].items[i];
    if (act === 'buy') { if (!spend(it.price)) return; state.decorOwned[k].push(i); audio.cash(); }
    state.decor[k] = i;
    garage.build(state);
  }
  saveState(state);
  if (mode === 'garage') for (const w of playerModel.wheels) if (w.front) w.pivot.rotation.y = 0.35;
  if (mode === 'interior') { preview = null; showPreview(); }
  renderUI();
});

// Vorschau-Auto im Laden (Tuning: dein Auto mit dem angetippten Teil, Autohaus: das Modell)
let preview = null;
function showPreview() {
  if (!interior) return;
  if (interior.kind === 'tuning') {
    const s2 = JSON.parse(JSON.stringify(state));
    if (preview && preview.k === 'paint') s2.paint = preview.i;
    else if (preview) s2.installed[preview.k] = preview.i;
    const st2 = computeStats(s2);
    interior.setCar(buildCarModel(st2));
    // Teil selbst als Voxel-Modell auf dem Ausstellungsständer
    const pk = preview && PARTS[preview.k] ? preview.k : null;
    interior.setPart(pk ? buildPartModel(pk, PARTS[pk].items[preview.i], st2) : null);
  } else if (interior.kind === 'autohaus') {
    const id = preview ? preview.i : (CARS.find((c) => !state.cars.includes(c.id)) || CARS[0]).id;
    const s2 = { ...defaultState(), car: id, cars: [id], paint: carById(id).paint };
    interior.setCar(buildCarModel(computeStats(s2)));
    if (!preview) preview = { k: 'car', i: id };
  }
}

// ---------- Jobs ----------
function startJob(m) {
  const crime = m.kind === 'crime';
  const target = randomJobTarget(m);
  const dist = Math.hypot(target.x - m.x, target.z - m.z);
  const cargo = crime ? CRIME[Math.floor(Math.random() * CRIME.length)] : LEGAL[Math.floor(Math.random() * LEGAL.length)];
  const reward = crime ? 700 + dist * 6 : 120 + dist * 2.2;
  game.job = { crime, cargo, reward: Math.round(reward / 10) * 10, time: crime ? null : dist / 11 + 20, target };
  game.job.marker = addMarker({ kind: 'target', x: target.x, z: target.z, y: target.y, color: 0x2ecc71 });
  removeMarker(m);
  const p = randomRoadPoint(); addMarker({ kind: m.kind, x: p.x, z: p.z, color: m.color });
  if (crime) {
    toast('Mafia-Auftrag! Die Polizei ist dir auf den Fersen!', '#e74c3c');
    setWanted(2);
  } else toast(`Lieferung angenommen: ${cargo}`, '#f1c40f');
  audio.beep(660, 0.15);
}
function completeJob() {
  const j = game.job;
  removeMarker(j.marker);
  let pay = j.reward;
  if (!j.crime && j.time > 0) pay += Math.round(j.time * 3);
  if (!j.crime) pay = Math.round(pay * stats.cargo); // Pickup: Ladefläche bringt mehr Lohn
  state.money += pay;
  state.rep = clamp(state.rep + (j.crime ? -6 : 3), -100, 100);
  saveState(state);
  toast(`Geliefert! +${fmt(pay)}`, '#2ecc71');
  audio.cash();
  game.job = null;
}
function failJob(text) {
  if (!game.job) return;
  removeMarker(game.job.marker);
  if (!game.job.crime) state.rep = clamp(state.rep - 1, -100, 100);
  game.job = null;
  saveState(state);
  toast(text, '#e67e22');
}

// ---------- Polizei ----------
const policeStats = (() => {
  const s = computeStats({ ...defaultState() });
  return { ...s, body: 'limo', wheelR: undefined, wb: undefined, eff: 0.9, drag: 0.42, final: 3.9 * 1.17, mass: 1150, frontBias: 0.53, exhaust: null, scoop: false, torque: 270, maxRpm: 7000, muF: 1.12, muR: 1.1, ratios: [3.1, 2.1, 1.5, 1.15, 0.95], shiftTime: 0.15, rideHeight: 0.2, roll: 0.7 };
})();
function setWanted(n) {
  game.wanted = clamp(n, 0, 3);
  game.escapeT = 0;
  while (police.length < game.wanted) spawnPolice();
}
function spawnPolice() {
  // irgendwo hinter dem Spieler auf der Straße
  let p = null;
  for (let i = 0; i < 150; i++) {
    const c = spawnPool[Math.floor(Math.random() * spawnPool.length)];
    const d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d > 45 && d < 110) { p = c; break; }
  }
  if (!p) p = randomRoadPoint(player, 40);
  const car = new Car(policeStats, world);
  car.reset(p.x, p.z, Math.atan2(player.x - p.x, player.z - p.z), p.y);
  const model = buildCarModel(policeStats, { police: true });
  model.headlight.visible = night;
  model.beam.visible = night;
  city.add(model.group);
  police.push({ car, model, stuck: 0, rev: 0 });
}
function clearPolice() {
  for (const p of police) city.remove(p.model.group);
  police.length = 0;
  game.wanted = 0;
}
function updatePolice(dt, t) {
  for (const p of police) {
    const c = p.car;
    const lead = 0.5;
    const tx = player.x + (player.vx * Math.sin(player.heading) + player.vy * Math.cos(player.heading)) * lead;
    const tz = player.z + (player.vx * Math.cos(player.heading) - player.vy * Math.sin(player.heading)) * lead;
    const desired = Math.atan2(tx - c.x, tz - c.z);
    const diff = wrapAngle(desired - c.heading);
    const dist = Math.hypot(player.x - c.x, player.z - c.z);
    let inp = { throttle: 1, brake: 0, handbrake: false, steer: clamp(-diff * 2.2, -1, 1) };
    if (Math.abs(diff) > 1.8) inp.throttle = 0.6;
    if (Math.abs(diff) > 1.2 && c.speed > 18) inp.handbrake = true;
    if (dist < 10 && player.speed < 5) inp.throttle = 0.3;
    // feststecken -> zurücksetzen
    if (c.speed < 1.5 && p.rev <= 0) p.stuck += dt; else p.stuck = 0;
    if (p.stuck > 1.2) { p.rev = 1.2; p.stuck = 0; }
    if (p.rev > 0) { p.rev -= dt; inp = { throttle: 0, brake: 1, handbrake: false, steer: clamp(diff * 2, -1, 1) }; }
    c.update(dt, inp);
    if (dist > 150 || c.inWater) {
      const q = spawnPool.filter((r) => { const d = Math.hypot(r.x - player.x, r.z - player.z); return d > 50 && d < 100; });
      const r = q[Math.floor(Math.random() * q.length)] || randomRoadPoint();
      c.reset(r.x, r.z, Math.atan2(player.x - r.x, player.z - r.z));
    }
    c.syncModel(p.model);
    const on = Math.floor(t * 6) % 2 === 0;
    p.model.lightbar.blue.visible = on; p.model.lightbar.red.visible = !on;
  }
  // Fahndung
  if (game.wanted > 0) {
    const near = police.some((p) => Math.hypot(p.car.x - player.x, p.car.z - player.z) < 85);
    game.escapeT = near ? 0 : game.escapeT + dt;
    if (game.escapeT > 9) { clearPolice(); toast('Entkommen!', '#2ecc71'); state.rep = clamp(state.rep - 2, -100, 100); saveState(state); }
    const close = police.some((p) => Math.hypot(p.car.x - player.x, p.car.z - player.z) < 7);
    if (close && player.speed < 2.5) game.bustT += dt; else game.bustT = Math.max(0, game.bustT - dt);
    if (game.bustT > 2 * stats.tough) busted();
  }
}
function busted() {
  const fine = state.infinite ? 0 : Math.round(state.money * 0.3);
  state.money -= fine;
  state.rep = clamp(state.rep - 4, -100, 100);
  if (game.job) { removeMarker(game.job.marker); game.job = null; }
  clearPolice();
  game.bustT = 0;
  saveState(state);
  toast(`Festgenommen! Strafe ${fmt(fine)}`, '#e74c3c');
  audio.burst(0.6, 200, 0.4);
}
function worldVel(c) {
  const s = Math.sin(c.heading), co = Math.cos(c.heading);
  return { x: c.vx * s + c.vy * co, z: c.vx * co - c.vy * s };
}
function carCollisions() {
  const cars = [player, ...police.map((p) => p.car)];
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (Math.abs(b.x - a.x) > 6 || Math.abs(b.z - a.z) > 6 || Math.abs(b.y - a.y) > 2) continue;
    // Kästen statt Kreise, Stoß mit Massen + Drehimpuls (src/physics.js)
    const A = carBody(a), B = carBody(b);
    // robuste Autos (Pickup) zählen schwerer: schieben andere weg, werden selbst weniger versetzt
    for (const [c, Bd] of [[a, A], [b, B]]) if (c === player) { Bd.m *= stats.tough; Bd.I *= stats.tough; }
    const ct = boxContact(A, B);
    if (!ct) continue;
    const vax = A.vx, vaz = A.vz, vbx = B.vx, vbz = B.vz;
    const imp = resolve(A, B, ct, 0.3, 0.5);
    writeCar(a, A); writeCar(b, B);
    if (imp <= 0) continue;
    const dva = Math.hypot(A.vx - vax, A.vz - vaz), dvb = Math.hypot(B.vx - vbx, B.vz - vbz);
    knock(a, dva); knock(b, dvb);
    // Geschwindigkeitsänderung beider Autos = Heftigkeit des Aufpralls (Ton/Fahndung)
    const rel = dva + dvb;
    if (rel > 4) { audio.burst(0.25, 180, Math.min(0.5, rel * 0.04)); camState.shake = Math.min(1, rel * 0.06); }
    if (a === player || b === player) {
      endDrift(true);
      if (rel > 8 && police.length && game.wanted < 3 && (police.some((p) => p.car === a || p.car === b))) { setWanted(game.wanted + 1); toast('Polizei gerammt! Fahndungsstufe erhöht', '#e74c3c'); }
    }
  }
}

// ---------- Drift-Punkte ----------
function endDrift(lost = false) {
  if (game.drift < 50) { game.drift = 0; game.driftActive = false; $('drift').classList.add('hidden'); return; }
  if (lost) toast('Drift verloren!', '#e67e22');
  else {
    const pay = Math.floor(game.drift / 25);
    if (!state.infinite) state.money += pay;
    saveState(state);
    const sc = game.drift;
    const rating = sc > 12000 ? 'LEGENDÄR!' : sc > 6000 ? 'WAHNSINN!' : sc > 2500 ? 'STARK!' : sc > 900 ? 'SAUBER!' : 'NETT';
    toast(`${rating}  +${Math.floor(sc)} Punkte → +${fmt(pay)}`, '#f39c12');
    if (sc > 900) audio.cash();
  }
  game.drift = 0; game.driftCombo = 1; game.driftActive = false;
  $('drift').classList.add('hidden');
}
function updateDrift(dt) {
  if (player.drifting) {
    game.driftActive = true;
    game.driftIdle = 0;
    game.drift += player.speed * Math.abs(player.beta) * dt * 9 * game.driftCombo;
    game.driftCombo = Math.min(5, game.driftCombo + dt * 0.25);
    $('drift').classList.remove('hidden');
    const deg = Math.round(Math.abs(player.beta) * 57.3);
    const cells = Math.min(10, Math.round(deg / 6));
    $('drift').innerHTML = `${Math.floor(game.drift)}<small>DRIFT ×${game.driftCombo.toFixed(1)} · ${deg}°</small><div class="dmeter">${'<i class="on"></i>'.repeat(cells)}${'<i></i>'.repeat(10 - cells)}</div>`;
    $('drift').style.transform = `scale(${1 + Math.min(0.35, game.driftCombo * 0.06)})`;
  } else if (game.driftActive) {
    game.driftIdle += dt;
    if (game.driftIdle > 1.3) endDrift(false);
  }
  if (player.impact > 3 && game.driftActive) endDrift(true);
}

// ---------- Kamera ----------
const CAM_LEVELS = [{ d: 10.5, h: 7.2, n: 'Nah' }, { d: 13, h: 12, n: 'Hoch' }, { d: 16, h: 18, n: 'Sehr hoch' }];
const camState = { init: false, yaw: 0, pos: new THREE.Vector3(), shake: 0 };
function updateCamera(dt) {
  const vel = worldVel(player);
  const sp = Math.hypot(vel.x, vel.z);
  let yaw = player.heading;
  if (sp > 3 && player.vx > -1) {
    const vYaw = Math.atan2(vel.x, vel.z);
    yaw = player.heading + wrapAngle(vYaw - player.heading) * (player.driftMode ? 0.85 : 0.7);
  }
  if (player.vx < -2) yaw = player.heading;
  if (!camState.init) { camState.yaw = yaw; }
  camState.yaw += wrapAngle(yaw - camState.yaw) * Math.min(1, dt * 2.6);
  // höhere, etwas versetzte Verfolgerkamera (Blick schräg von oben)
  const z = CAM_LEVELS[state.cam ?? 1];
  camState.drift = (camState.drift || 0) + ((player.driftMode ? Math.min(1, Math.abs(player.beta) * 2) : 0) - (camState.drift || 0)) * Math.min(1, dt * 3);
  const dist = z.d + Math.min(4, sp * 0.07) + camState.drift * 1.0;
  const height = z.h + Math.min(2.5, sp * 0.04);
  const target = new THREE.Vector3(player.x - Math.sin(camState.yaw) * dist, player.y + height, player.z - Math.cos(camState.yaw) * dist);
  // Kamera nicht in Gebäude schieben: Sichtlinie prüfen und ggf. näher ran
  const base = new THREE.Vector3(player.x, player.y + 1.5, player.z);
  for (let k = 1; k <= 12; k++) {
    const f = k / 12;
    const px = base.x + (target.x - base.x) * f, pz = base.z + (target.z - base.z) * f;
    const py = base.y + (target.y - base.y) * f;
    if (world.topAt(px, pz, py) > py - 0.6) {
      const ff = Math.max(0.25, (k - 1.5) / 12);
      target.lerpVectors(base, target, ff);
      target.y = Math.max(target.y, base.y + 3);
      break;
    }
  }
  const top = world.topAt(target.x, target.z, target.y);
  if (top + 1.2 > target.y) target.y = top + 1.2;
  if (!camState.init) { camState.pos.copy(target); camState.init = true; }
  camState.pos.lerp(target, Math.min(1, dt * 7));
  camera.position.copy(camState.pos);
  if (camState.shake > 0) {
    camState.shake = Math.max(0, camState.shake - dt * 2.5);
    camera.position.x += (Math.random() - 0.5) * camState.shake * 0.6;
    camera.position.y += (Math.random() - 0.5) * camState.shake * 0.6;
  }
  camera.lookAt(player.x + Math.sin(camState.yaw) * 3.5, player.y + 0.6, player.z + Math.cos(camState.yaw) * 3.5);
  const fov = 58 + Math.min(14, sp * 0.25);
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  // Sonne folgt dem Spieler (Schattenbereich)
  sun.position.set(player.x + SUN_DIR.x * 90, player.y + SUN_DIR.y * 90, player.z + SUN_DIR.z * 90);
  sun.target.position.set(player.x, player.y, player.z);
  sky.follow(camera, VIS_DIR);
}

// ---------- Navi-Route ----------
// Ziel: gesetzter Wegpunkt, sonst aktueller Auftrag. Route wird regelmäßig neu berechnet.
const routeDots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.06, 0.75), new THREE.MeshBasicMaterial({ color: 0xb06bff, transparent: true, opacity: 0.9 }), 60);
routeDots.frustumCulled = false; routeDots.count = 0;
city.add(routeDots);
function updateRoute(dt, force = false) {
  const tgt = game.waypoint || (game.job && game.job.marker);
  if (!tgt) { game.route = null; routeDots.count = 0; return; }
  game.routeColor = game.waypoint ? '#b06bff' : game.job.crime ? '#ff4d4d' : '#2ecc71';
  game.routeT = (game.routeT || 0) - dt;
  // Abstand zur Route prüfen
  let off = 1e9, bi = 0;
  if (game.route) for (let i = 0; i < game.route.length; i++) { const p = game.route[i]; const d = (p.x - player.x) ** 2 + (p.z - player.z) ** 2; if (d < off) { off = d; bi = i; } }
  if (force || !game.route || game.routeFor !== tgt || game.routeT <= 0 || off > 14 * 14) {
    if (force || game.routeT <= 0 || game.routeFor !== tgt || off > 14 * 14) {
      game.route = nav.route(player.x, player.z, tgt.x, tgt.z, player.y, tgt.y);
      game.routeFor = tgt; game.routeT = 1.5; bi = 0;
    }
  }
  game.routeI = bi;
  // Pixel-Punkte auf der Straße vor dem Auto
  routeDots.material.color.set(game.routeColor);
  let n = 0;
  if (game.route) {
    const dm = new THREE.Matrix4();
    for (let i = bi + 1; i < game.route.length && n < 60; i += 1) {
      const p = game.route[i];
      if ((p.x - player.x) ** 2 + (p.z - player.z) ** 2 > 70 * 70) break;
      if (i % 2) continue;
      dm.makeTranslation(p.x, world.topAt(p.x, p.z, (p.y ?? player.y) + 0.5) + 0.05, p.z);
      routeDots.setMatrixAt(n++, dm);
    }
    routeDots.instanceMatrix.needsUpdate = true;
  }
  routeDots.count = n;
}

// ---------- Kartensymbole: weiße Pixel-Art auf farbigem Schild ----------
const ICON_ART = {
  garage: ['....####....', '..########..', '############', '#..........#', '#.########.#', '#..........#', '#.########.#', '#..........#', '#.########.#', '#..........#', '#.########.#', '############'],
  autohaus: ['............', '............', '...######...', '..#..#...#..', '.#...#....#.', '############', '############', '############', '.##......##.', '#..#....#..#', '.##......##.', '............'],
  bank: ['.....##.....', '...######...', '.##########.', '############', '............', '.##..##..##.', '.##..##..##.', '.##..##..##.', '.##..##..##.', '............', '############', '............'],
  tuning: ['.........##.', '........#..#', '.........#.#', '........##.#', '.......####.', '......###...', '.....###....', '....###.....', '...###......', '.####.......', '#..#........', '.##.........'],
  moebel: ['............', '............', '..########..', '.#........#.', '.#........#.', '##........##', '#.########.#', '#..........#', '############', '.#........#.', '............', '............'],
  legal: ['............', '..########..', '.#...##...#.', '############', '#....##....#', '#....##....#', '#....##....#', '#....##....#', '#....##....#', '#....##....#', '############', '............'],
  crime: ['............', '............', '............', '....####....', '...######...', '...######...', '...#....#...', '...######...', '############', '.##########.', '............', '............'],
  target: ['.#..........', '.#######....', '.########...', '.#######....', '.######.....', '.#..........', '.#..........', '.#..........', '.#..........', '.#..........', '###.........', '............'],
  waypoint: ['....####....', '...######...', '..###..###..', '..##....##..', '..###..###..', '...######...', '...######...', '....####....', '.....##.....', '.....##.....', '.....##.....', '............'],
};
const iconCache = {};
// Weißes Pixel-Symbol ohne Hintergrund: jedes Kunst-Pixel wird p×p groß und um p−1 nach rechts/unten
// verdickt (dicke Striche, Lücken bleiben 1 px); dazu eine schmale schwarze Kontur direkt am Symbol.
function iconSprite(kind, p) {
  const key = kind + ':' + p;
  if (iconCache[key]) return iconCache[key];
  const art = ICON_ART[kind] || ICON_ART.waypoint;
  const t = p - 1, o = p >= 3 ? 2 : 1, W = 12 * p + t + 2 * o;
  const m = new Uint8Array(W * W);
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    for (let dy = 0; dy < p + t; dy++) for (let dx = 0; dx < p + t; dx++) m[(o + y * p + dy) * W + o + x * p + dx] = 1;
  }));
  const c = document.createElement('canvas'); c.width = W; c.height = W;
  const g = c.getContext('2d'), img = g.createImageData(W, W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (m[y * W + x]) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = 255; continue; }
    let near = false;
    for (let dy = -o; dy <= o && !near; dy++) for (let dx = -o; dx <= o; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < W && m[yy * W + xx]) { near = true; break; } }
    if (near) img.data[i + 3] = 230; // schwarz
  }
  g.putImageData(img, 0, 0);
  return (iconCache[key] = c);
}
// Symbol mittig auf (x, y) in Canvas-Pixeln, p = Pixel je Kunst-Pixel
function drawIcon(ctx, kind, x, y, p) {
  const sp = iconSprite(kind, p);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sp, Math.round(x - sp.width / 2), Math.round(y - sp.height / 2));
}

// ---------- Minikarte ----------
const mm = $('minimap').getContext('2d');
function drawMinimap() {
  const S = 220, R = 70; // zeigt 140 m
  const k = S / (2 * R), rot = player.heading + Math.PI, cs = Math.cos(rot), sn = Math.sin(rot);
  mm.save();
  mm.clearRect(0, 0, S, S);
  mm.beginPath(); mm.rect(0, 0, S, S); mm.clip();
  mm.translate(S / 2, S / 2);
  mm.rotate(rot);
  mm.scale(k, k);
  mm.imageSmoothingEnabled = false;
  mm.drawImage(minimapBg, -player.x, -player.z);
  if (game.route) {
    // verpixelte Navi-Linie
    mm.fillStyle = '#000';
    for (let i = game.routeI || 0; i < game.route.length; i++) { const p = game.route[i]; if (Math.abs(p.x - player.x) > R * 1.5 || Math.abs(p.z - player.z) > R * 1.5) continue; mm.fillRect(p.x - player.x - 2.6, p.z - player.z - 2.6, 5.2, 5.2); }
    mm.fillStyle = game.routeColor || '#b06bff';
    for (let i = game.routeI || 0; i < game.route.length; i++) { const p = game.route[i]; if (Math.abs(p.x - player.x) > R * 1.5 || Math.abs(p.z - player.z) > R * 1.5) continue; mm.fillRect(p.x - player.x - 1.8, p.z - player.z - 1.8, 3.6, 3.6); }
  }
  mm.fillStyle = '#3b7bff';
  for (const p of police) { mm.beginPath(); mm.arc(p.car.x - player.x, p.car.z - player.z, 4, 0, Math.PI * 2); mm.fill(); }
  mm.restore();
  // Symbole aufrecht (nicht mitgedreht); entfernte am Rand
  for (const m of markers) {
    let x = m.x - player.x, z = m.z - player.z;
    const d = Math.hypot(x, z);
    if (d > R * 0.88) { x *= R * 0.88 / d; z *= R * 0.88 / d; }
    drawIcon(mm, m.kind, S / 2 + k * (cs * x - sn * z), S / 2 + k * (sn * x + cs * z), 2);
  }
  // Spielerpfeil
  mm.fillStyle = '#fff';
  mm.beginPath(); mm.moveTo(S / 2, S / 2 - 10); mm.lineTo(S / 2 + 7, S / 2 + 8); mm.lineTo(S / 2, S / 2 + 4); mm.lineTo(S / 2 - 7, S / 2 + 8); mm.closePath(); mm.fill();
}

// ---------- Große Karte: zoomen (Mausrad, zwei Finger, +/−), verschieben (ziehen), Ziel antippen ----------
const mapView = { cx: N / 2, cz: N / 2, zoom: 1 };
const MAP_ZMIN = 1, MAP_ZMAX = 8;
function mapScale() { return $('bigmap').width / N * mapView.zoom; }
function clampView() {
  mapView.zoom = Math.max(MAP_ZMIN, Math.min(MAP_ZMAX, mapView.zoom));
  const half = N / 2 / mapView.zoom;
  mapView.cx = Math.max(half, Math.min(N - half, mapView.cx));
  mapView.cz = Math.max(half, Math.min(N - half, mapView.cz));
}
const toScreen = (x, z) => { const s = mapScale(), S = $('bigmap').width; return [(x - mapView.cx) * s + S / 2, (z - mapView.cz) * s + S / 2]; };
const toWorld = (px, py) => { const s = mapScale(), S = $('bigmap').width; return [(px - S / 2) / s + mapView.cx, (py - S / 2) / s + mapView.cz]; };
function zoomMapAt(f, px, py) {
  const [wx, wz] = toWorld(px, py);
  mapView.zoom *= f; clampView();
  const [nx, nz] = toWorld(px, py);
  mapView.cx += wx - nx; mapView.cz += wz - nz; clampView();
  drawBigMap();
}
function drawBigMap() {
  const cv = $('bigmap'), ctx = cv.getContext('2d');
  const S = cv.width, s = mapScale(), half = N / 2 / mapView.zoom;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  ctx.drawImage(minimapBg, mapView.cx - half, mapView.cz - half, 2 * half, 2 * half, 0, 0, S, S);
  if (game.route) {
    const px = Math.max(3, Math.round(s * 2.4));
    for (const col of ['#000', game.routeColor || '#b06bff']) {
      ctx.fillStyle = col; const e = col === '#000' ? px + 2 : px;
      for (let i = game.routeI || 0; i < game.route.length; i++) { const [x, y] = toScreen(game.route[i].x, game.route[i].z); ctx.fillRect(Math.round(x - e / 2), Math.round(y - e / 2), e, e); }
    }
  }
  ctx.fillStyle = '#e74c3c';
  for (const b of train.boxes || []) { const [x, y] = toScreen(b.x, b.z); ctx.fillRect(x - 4, y - 4, 8, 8); }
  for (const p of police) { const [x, y] = toScreen(p.car.x, p.car.z); ctx.fillStyle = '#000'; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.fillStyle = '#3b7bff'; ctx.fillRect(x - 5, y - 5, 10, 10); }
  // ganze Gerätepixel je Kunst-Pixel, damit die Symbole scharf bleiben
  const dpr = S / (cv.clientWidth || S);
  const ip = Math.max(2, Math.round((mapView.zoom >= 2 ? 2.8 : 2.2) * dpr));
  for (const m of markers) { const [x, y] = toScreen(m.x, m.z); if (x < -30 || y < -30 || x > S + 30 || y > S + 30) continue; drawIcon(ctx, m.kind, x, y, ip); }
  // Spieler-Pfeil
  const [ppx, ppy] = toScreen(player.x, player.z);
  ctx.save(); ctx.translate(ppx, ppy); ctx.rotate(-player.heading + Math.PI);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 12); ctx.lineTo(0, 6); ctx.lineTo(-10, 12); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}
function openBigMap() {
  mapView.cx = player.x; mapView.cz = player.z; mapView.zoom = 2.5; clampView();
  $('bigmap-wrap').classList.remove('hidden');
  // Zeichenfläche = echte Gerätepixel (kein Skalieren beim Anzeigen)
  const cv = $('bigmap'), d = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
  if (d > 100 && cv.width !== d) { cv.width = d; cv.height = d; }
  drawBigMap();
}
function closeBigMap() { $('bigmap-wrap').classList.add('hidden'); }
// Ziel setzen oder entfernen (Weltkoordinaten)
function mapTap(x, z) {
  if (game.waypoint && Math.hypot(game.waypoint.x - x, game.waypoint.z - z) < 12 / Math.sqrt(mapView.zoom)) { removeMarker(game.waypoint); game.waypoint = null; game.route = null; toast('Wegpunkt gelöscht'); drawBigMap(); return; }
  const t2 = nav.nearest(x, z);
  if (t2 < 0) { toast('Da führt keine Straße hin'); return; }
  const M = N / 2, c = t2 % (M * M), wx = (c % M) * 2 + 1, wz = Math.floor(c / M) * 2 + 1;
  if (game.waypoint) removeMarker(game.waypoint);
  game.waypoint = addMarker({ kind: 'waypoint', x: wx, z: wz, color: 0xb06bff });
  game.routeT = 0;
  toast('Route gesetzt', '#b06bff');
  updateRoute(0, true);
  drawBigMap();
  setTimeout(closeBigMap, 450);
}
{
  const cv = $('bigmap'), ptrs = new Map();
  let moved = 0, pinch = 0;
  const local = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} ptrs.set(e.pointerId, local(e)); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const p = local(e), q = ptrs.get(e.pointerId);
    if (ptrs.size === 1) {
      const dx = p[0] - q[0], dy = p[1] - q[1];
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) { const s = mapScale(); mapView.cx -= dx / s; mapView.cz -= dy / s; clampView(); drawBigMap(); }
      ptrs.set(e.pointerId, p);
    } else if (ptrs.size === 2) {
      ptrs.set(e.pointerId, p); moved = 99;
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch > 0) zoomMapAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = d;
    }
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const p = local(e);
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0 && moved <= 8 && e.type === 'pointerup') { const [x, z] = toWorld(p[0], p[1]); mapTap(x, z); }
    if (ptrs.size < 2) pinch = 0;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('click', (e) => e.stopPropagation());
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = local(e); zoomMapAt(e.deltaY < 0 ? 1.25 : 0.8, x, y); }, { passive: false });
  $('map-in').addEventListener('click', (e) => { e.stopPropagation(); zoomMapAt(1.5, cv.width / 2, cv.height / 2); });
  $('map-out').addEventListener('click', (e) => { e.stopPropagation(); zoomMapAt(1 / 1.5, cv.width / 2, cv.height / 2); });
  $('map-close').addEventListener('click', (e) => { e.stopPropagation(); closeBigMap(); });
}

// ---------- Stadt-Update ----------
function updateCity(dt, t) {
  controls.update(dt, player);
  // beim Aus-/Einsteigen steht das Auto mit angezogener Handbremse (kein Rückwärtsrollen mehr)
  const inp = game.walk ? { throttle: 0, brake: 0, handbrake: true, steer: 0 } : controls.input();
  if (game.walk) updateWalk(dt, t);
  player.update(dt, inp);
  if (player.impact > 6) { camState.shake = Math.min(1, player.impact * 0.07); audio.burst(0.3, 150, Math.min(0.5, player.impact * 0.03)); }
  if (player.shifted) { audio.shift(player.shifted, stats); player.shifted = null; }
  audio.horn(controls.horn && !game.walk);
  if (train.boxes && train.boxes[0] && world.railCrossing) {
    const L0 = train.boxes[0], dc = Math.abs(L0.x - world.railCrossing.x);
    if (dc < 150 && !game.trainHorned) { game.trainHorned = true; audio.trainHorn(0.3 * Math.max(0, 1 - Math.hypot(L0.x - player.x, L0.z - player.z) / 260)); }
    if (dc > 220) game.trainHorned = false;
  }
  updatePolice(dt, t);
  updateShooting(dt);
  carCollisions();
  lights.update(dt);
  train.update(dt, t);
  if (train.collide(player, (imp) => { camState.shake = 1; audio.burst(0.5, 120, 0.6); })) endDrift(true);
  for (const p of police) train.collide(p.car);
  peds.update(dt, player, player.x > CMIN - 20 && player.x < CMAX + 20 && player.z > CMIN - 20 && player.z < CMAX + 20);
  updateRoute(dt);
  traffic.update(dt, player, night);
  traffic.collide(player, (imp) => {
    endDrift(true);
    if (imp > 3) { audio.burst(0.3, 160, Math.min(0.5, imp * 0.04)); camState.shake = Math.min(1, imp * 0.07); }
    if (imp > 7 && game.wanted > 0 && game.wanted < 3) { setWanted(game.wanted + 1); toast('Unfall mit Polizei im Nacken: mehr Fahndung!', '#e74c3c'); }
  }, stats.tough);
  for (const p of police) traffic.collide(p.car);
  clouds.update(dt);
  weather.update(dt, player.x, player.y, player.z, seasonSt, tod.light);
  waterTime.value = t;
  lampGlow.update(dt, player.x, player.z, night);
  props.update(dt, player.x, player.z);
  player.syncModel(playerModel);
  // Unterboden-Neon flackert leicht
  if (playerModel.underglow) { playerModel.underglow.light.intensity = night ? 10 : 3; playerModel.underglow.plane.material.opacity = (night ? 0.95 : 0.55) * (0.9 + Math.sin(t * 3) * 0.1); }

  // Rauch + durchgehende Reifenspuren an den Hinterrädern
  const sliding = (player.drifting || player.wheelspin || (controls.handbrake && player.speed > 4)) && !player.airborne;
  {
    const s = Math.sin(player.heading), c = Math.cos(player.heading);
    const v = worldVel(player);
    for (const side of [-1, 1]) {
      const wx = player.x - s * 1.3 + c * side * 0.86, wz = player.z - c * 1.3 - s * side * 0.86;
      skids.track(side, wx, player.y, wz, sliding);
      if (sliding) {
        const amount = Math.min(1, Math.abs(player.beta) * 1.6 + (player.wheelspin ? 0.6 : 0) + 0.2);
        for (let i = 0; i < 2; i++) if (Math.random() < amount) emitSmoke(wx, player.y + 0.25, wz, v.x, v.z);
      }
    }
    // Fehlzündung: Flamme aus dem Auspuff
    if (player.backfire > 0) {
      flame.visible = Math.random() < 0.8;
      const back = -playerModel.dims.rear + 0.12;
      flame.position.set(player.x - s * back + c * 0.5, player.y + player.st.rideHeight + 0.13, player.z - c * back - s * 0.5);
      flame.rotation.set(0, player.heading, 0);
      flame.scale.setScalar(0.7 + Math.random() * 0.8);
      if (!game.popT || game.popT <= 0) { audio.burst(0.06, 600, 0.35); game.popT = 0.07 + Math.random() * 0.06; }
    } else flame.visible = false;
    game.popT = (game.popT || 0) - dt;
  }
  for (const p of police) if (p.car.drifting && Math.random() < 0.3) emitSmoke(p.car.x, p.car.y + 0.3, p.car.z, 0, 0);
  updateSmoke(dt);
  fx.update(dt);

  // Wasser / sichere Position
  if (player.inWater) {
    toast('Platsch! Auto aus dem Fluss gezogen (−100 €)', '#3498db');
    state.money = Math.max(0, state.money - 100); saveState(state);
    resetToSafe();
  } else if (world.isRoad(player.x, player.z, player.y) && player.speed < 25 && !player.airborne) {
    game.lastSafe = { x: player.x, z: player.z, y: player.y, h: player.heading };
  }

  updateDrift(dt);

  // Marker
  game.nearMarker = null;
  for (const m of [...markers]) {
    m.mesh.children[1].rotation.z += dt;
    m.mesh.children[0].visible = Math.hypot(m.x - player.x, m.z - player.z) > 22;
    const d = Math.hypot(m.x - player.x, m.z - player.z) + (Math.abs((m.y ?? player.y) - player.y) > 3 ? 99 : 0);
    if (m.kind === 'target' && d < 4.6 && game.job && game.job.marker === m) { completeJob(); continue; }
    if (m.kind === 'waypoint' && d < 4.6) { removeMarker(m); game.waypoint = null; game.route = null; toast('Ziel erreicht!', '#b06bff'); audio.beep(880, 0.12); continue; }
    if (d < 4.2) {
      game.nearMarker = m;
      if (game.ignoreMarker === m) continue;
      if (player.speed > 9) continue;
      if (['garage', 'bank', 'tuning', 'moebel', 'autohaus'].includes(m.kind)) continue; // Knopf „Aussteigen“
      if ((m.kind === 'legal' || m.kind === 'crime') && !game.job) { startJob(m); continue; }
      if (m.kind === 'target' && game.job && game.job.marker === m) { completeJob(); continue; }
    }
  }
  if (game.ignoreMarker && (!game.nearMarker || game.nearMarker !== game.ignoreMarker)) game.ignoreMarker = null;
  // Aussteigen-Knopf nur im Kreis vor Garage/Laden/Bank und fast im Stand
  const nm = game.nearMarker;
  const canEnter = nm && ['garage', 'bank', 'tuning', 'moebel', 'autohaus'].includes(nm.kind) && player.speed < 2.5 && !game.walk;
  $('b-enter').classList.toggle('hidden', !canEnter);
  if (canEnter) $('b-enter').textContent = '🚶 Aussteigen: ' + ({ garage: 'Garage', bank: 'Bank', tuning: 'Tuning-Shop', moebel: 'Möbelhaus', autohaus: 'Autohaus' }[nm.kind]);

  // Job-Anzeige + Zielpfeil
  if (game.job) {
    const j = game.job;
    if (j.time !== null) { j.time -= dt; if (j.time <= 0) failJob('Zu spät! Lieferung verloren'); }
  }
  if (game.job) {
    const j = game.job;
    const d = Math.hypot(j.target.x - player.x, j.target.z - player.z);
    $('job').classList.remove('hidden');
    $('job').classList.toggle('crime', j.crime);
    $('job').innerHTML = `${j.crime ? '🕶️' : '📦'} ${j.cargo} · ${Math.round(d)} m · ${fmt(j.reward)}${j.time !== null ? ` · ⏱ ${Math.ceil(j.time)} s` : ''}`;
    arrowHolder.visible = true;
    arrowHolder.position.set(player.x, player.y + 3.2, player.z);
    arrowHolder.rotation.y = Math.atan2(j.target.x - player.x, j.target.z - player.z);
    arrow.material.color.set(j.crime ? 0xe74c3c : 0x2ecc71);
  } else {
    $('job').classList.add('hidden');
    arrowHolder.visible = false;
  }

  updateCamera(dt);
  audio.update(player, { siren: game.wanted > 0 ? 1 : 0, muted });

  // HUD
  $('spd').textContent = Math.round(player.kmh);
  $('gear').textContent = player.gearLabel;
  $('rpm').style.width = (player.rpm / stats.maxRpm * 100).toFixed(1) + '%';
  $('boostbar').style.display = stats.boost > 0 ? '' : 'none';
  $('boost').style.width = (player.boost / Math.max(0.01, stats.boost) * 100).toFixed(0) + '%';
  $('money').textContent = moneyText();
  $('rep-title').textContent = repTitle(state.rep);
  $('rep-fill').style.left = (50 + state.rep / 2) + '%';
  $('wanted').textContent = '★'.repeat(game.wanted);
  $('b-garage').classList.toggle('off', game.wanted > 0);
  if (game.toastT > 0) { game.toastT -= dt; if (game.toastT <= 0) $('toast').style.opacity = 0; }
  drawMinimap();
}

function resetToSafe() {
  const s = game.lastSafe || { x: world.roadPoints[0].x, z: world.roadPoints[0].z, h: 0 };
  player.reset(s.x, s.z, s.h, s.y);
  camState.init = false;
  endDrift(true);
}

// HUD-Knöpfe
$('b-night').addEventListener('click', skipDayNight);
$('clock').addEventListener('click', skipSeason);
$('b-cam').addEventListener('click', () => { state.cam = ((state.cam ?? 1) + 1) % CAM_LEVELS.length; saveState(state); toast('Kamera: ' + CAM_LEVELS[state.cam].n); });
// Minikarte antippen = große Karte
$('minimap').addEventListener('click', openBigMap);
$('bigmap-wrap').addEventListener('click', (e) => { if (e.target.id === 'bigmap-wrap') closeBigMap(); });
if (!isTouch) $('b-touch').classList.remove('hidden');
$('b-touch').addEventListener('click', () => {
  document.body.classList.toggle('desktop');
  $('b-touch').classList.toggle('off', document.body.classList.contains('desktop'));
});
$('b-sound').addEventListener('click', () => { muted = !muted; $('b-sound').textContent = muted ? '🔇' : '🔊'; audio.start(); });
$('b-quality').addEventListener('click', () => {
  const order = ['pixel', 'sharp', 'fast'];
  state.quality = order[(order.indexOf(state.quality) + 1) % 3]; saveState(state); applyQuality();
  toast('Grafik: ' + QUALITY_NAMES[state.quality]);
});
$('b-reset').addEventListener('click', () => {
  // nächster Straßenpunkt
  let best = null, bd = 1e9;
  for (const p of spawnPool) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
  game.lastSafe = { x: best.x, z: best.z, y: best.y, h: player.heading };
  resetToSafe();
});
$('b-garage').addEventListener('click', () => { if (game.wanted > 0) { toast('Erst die Polizei abhängen!', '#e74c3c'); return; } enterGarage(); });
window.addEventListener('pointerdown', () => audio.start(), { once: false, passive: true });
window.addEventListener('keydown', (e) => {
  audio.start();
  if (e.code === 'KeyN') skipDayNight();
  if (e.code === 'KeyJ') skipSeason();
  if (e.code === 'KeyR' && mode === 'city') $('b-reset').click();
  if (e.code === 'Enter' && mode === 'garage') leaveGarage();
});

// ---------- Größe ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  garage.camera.aspect = w / h;
  // Garage: Raum nach links schieben, damit das Panel rechts Platz hat
  const panelW = Math.min(w * 0.46, 460);
  for (const c of [garage.camera, ...Object.values(interiors).map((i) => i.camera)]) {
    c.aspect = w / h;
    c.setViewOffset(w, h, panelW / 2, 0, w, h);
    c.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 300));

// ---------- Hauptschleife ----------
let last = performance.now(), t = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const realDt = Math.min(1, (now - last) / 1000); // echte Zeit für die Spieluhr (auch bei Rucklern)
  const dt = Math.min(0.05, realDt);
  last = now; t += dt;
  if (!world) return;
  // Spieluhr läuft immer (auch in Garage und Läden)
  tod = clock.update(realDt);
  seasonSt = seasonState(tod, clock.daysPerSeason);
  saveTimeT -= dt;
  if (saveTimeT <= 0) { saveTimeT = 5; state.time = clock.minutes; saveState(state); }
  // Jahreszeiten-Effekte nur draußen (Garage und Läden teilen sich die Materialien)
  SEASON.uSeasonOn.value = mode === 'city' ? 1 : 0;
  if (mode === 'city') { applySeasonUniforms(seasonSt); applyDaylight(tod, seasonSt); updateClockHud(); }
  if (mode === 'garage') {
    garage.update(dt);
    player.rpm += ((900 + Math.max(0, Math.sin(t * 0.7)) * 0) - player.rpm) * dt * 3;
    player.throttle = 0; player.boost = 0;
    audio.update(player, { garage: true, muted });
    renderer.render(garage.scene, garage.camera);
  } else if (mode === 'interior') {
    interior.update(dt);
    renderer.render(interior.scene, interior.camera);
  } else {
    updateCity(dt, t);
    renderer.render(city, camera);
  }
}
requestAnimationFrame(frame);

// Welt nach dem ersten Bild bauen (damit der Ladebildschirm sichtbar ist)
setTimeout(() => {
  try { init(); } catch (e) { $('loading-text').textContent = 'Fehler: ' + e.message; console.error(e); }
}, 50);

// Debug-Zugriff für Tests
window.__game = { renderer, city, get clouds() { return clouds; }, get sky() { return sky; }, get player() { return player; }, get state() { return state; }, get mode() { return mode; }, leaveGarage, enterGarage, setNight, skipDayNight, skipSeason, clock, get tod() { return tod; }, get season() { return seasonSt; }, openShop, closeShop, rebuildPlayerModel, switchCar, get playerModel() { return playerModel; }, camera, world: () => world, game, police, get traffic() { return traffic; }, controls, fx };

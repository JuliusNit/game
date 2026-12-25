// Voxel Drift City – Prototyp
import * as THREE from 'three';
import { World, N as N_ALT, GROUND, CMIN, CMAX } from './world.js';
import { SpielWelt } from './neuwelt/spiel.js';
import { NEON } from './neuwelt/welt.js';
// Neue Welt (1280 m) ist die Spielwelt (Julius, 2026-12-18); die alte 640-m-Welt nur noch mit ?altwelt
const NEUWELT = !/[?&]altwelt/.test(location.search);
const N = NEUWELT ? 1280 : N_ALT;
import { MATERIALS } from './voxel.js';
import { Sky, Clouds, SkidMarks, LampGlow, waterTime } from './effects.js';
import { GameClock, smoothstep } from './time.js';
import { SEASON, seasonState, applySeasonUniforms, Weather } from './seasons.js';
import { Traffic } from './traffic.js';
import { CafeGaeste } from './neuwelt/cafegaeste.js';
import { Railway, Train, TrafficLights, Cacti, Pedestrians } from './worldfx.js';
import { Nav } from './nav.js';
import './textures.js';
import { Props } from './props.js';
import { DragProps } from './dragprops.js';
import { ParkProps } from './parkprops.js';
import { Barriers } from './barriers.js';
import { RoadMarks } from './roadmarks.js';
import { Landmarks } from './landmarks.js';
import { Interior, buildPerson, animatePerson } from './interior.js';
import { buildSpieler, setLook, defaultLook } from './charakter.js';
import { CharakterEditor } from './charakterEditor.js';
import { IMMO, immoBySize } from './immobilien.js';
import { buildCarModel, buildCarPartModel, buildCarLampModel, buildCarTintModel } from './carModel.js';
import { Car, RACE_AXLE, raceRamp } from './car.js';
import { boxContact, resolve, carBody, writeCar, knock, rayBox } from './physics.js';
import { Explosions } from './explosion.js';
import { Controls } from './controls.js';
import { Tacho } from './tacho.js';
import { Garage } from './garage.js';
import { Anpassen } from './anpassen.js';
import { ANPASSEN, familien, farbenVon, chipFarbe, itemById, bedarfText, buehnenStufe } from './garagenKatalog.js';
import { Audio } from './audio.js';
import { Music } from './music.js';
import { TitleScene } from './titel.js';
import { Funk } from './story/funk.js';
import { Intro } from './story/intro.js';
import { Begleiter } from './story/begleiter.js';
import { Lieferung } from './story/lieferung.js';
import { Schlaf } from './schlaf.js';
import { PARTS, RIM_COLORS, CALIPER_COLORS, TIRE_COLORS, TINTS, FILMS, TINT_KEYS, FINISHES, LIVERIES, tuneRanges, PAINTS, NEONS, NEON_NAMES, DECOR, CARS, ENGINES, carById, switchCar, loadState, saveState, computeStats, fehlt, lagerPlus, repTitle, defaultState, partPrice, carPrice, carRating, engineOf, grantKit, withPart, unlockAll } from './tuning.js';
import { switchGarage, carsIn, freeSlots, parkCar, unlockGarages, newGarage } from './tuning.js';
import { GAR_TYPES, slotPrice, SLOT_LEVELS } from './garagenTypen.js';
import { measure, BAR_SCALE } from './perf.js';
import { classOf, classBadge, perfBadge } from './klassen.js';
import { buildPartModel } from './partsModel.js';
import { Holo, buildHoloPart } from './holo.js';
import { icon, iconURL } from './icons.js';
import { WEAPONS, weaponById, buildWeaponModel } from './weapons.js';
import { DragRace } from './dragrace.js';
import { CARRIER_KICK } from './trucks.js';
import { StreetRaces } from './streetrace.js';
import { POOL as NEU_POOL } from './neuwelt/strecken.js';
import { buildMarkerIcon } from './markericon.js';
import { avatarURL } from './avatar.js';
import { KartenSeite } from './karteSeite.js';
import { RennLinien } from './kartenLinien.js';
import { Messung, initAbsturzSpur, phaseMerken } from './messung.js';
import { buildTankModel, buildArmyTruckModel, buildHeliModel, TANK, ARMY, LOOKS } from './military.js';

const $ = (id) => document.getElementById(id);
// Orte, die man betreten kann (Name auf dem Knopf)
const SHOPS = { garage: 'Garage', bank: 'Bank', tuning: 'Tuning-Shop', moebel: 'Möbelhaus', autohaus: 'Autohaus', waffen: 'Waffenladen', makler: 'Immobilienmakler' };
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
// Handy-Layout wird auch am PC angezeigt (Maus + Tasten), per 📱-Knopf ausblendbar
const fmt = (n) => Math.round(n).toLocaleString('de-DE') + ' €';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------- Grundgerüst ----------
const state = loadState();
if (state.infinite === undefined) state.infinite = true; // Testmodus (Julius' Wunsch), abschaltbar unter „Werte“
if (state.infinite) unlockAll(state); // Testmodus: alles freigeschaltet (Garagen: syncGarages, braucht die Welt)
const canAfford = (p) => state.infinite || state.money >= p;
const spend = (p) => { if (!canAfford(p)) return false; if (!state.infinite) state.money -= p; return true; };
const moneyText = () => (state.infinite ? '∞ €' : fmt(state.money));
// Handy: Schatten aus als Start (halbiert die Dreiecke pro Bild), einmalig auch für alte Spielstände; im Pausemenü umstellbar
if (isTouch && !state.qTouch) { state.quality = 'fast'; state.qTouch = 1; }
if (!['pixel', 'sharp', 'fast'].includes(state.quality)) state.quality = 'pixel';
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
// Absturzschutz: verliert das Handy die Grafik (Speicher, Hitze, App-Wechsel), nicht hängen
// bleiben, sondern auf die Rückgabe warten; Three.js baut dann alles neu auf.
// Kommt sie nicht wieder, Spielstand sichern und die Seite neu laden.
{
  const cv = $('game'); let lostT = 0;
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    try { saveState(state); } catch (_) {}
    clearTimeout(lostT); lostT = setTimeout(() => location.reload(), 4000);
  });
  cv.addEventListener('webglcontextrestored', () => clearTimeout(lostT));
}
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const audio = new Audio();
const mess = new Messung(renderer, () => audio.ctx);
initAbsturzSpur(renderer.domElement);
const music = new Music(audio); // 2000er-Rennspiel-Musik (src/music.js)
const funk = new Funk(audio, music); // Funkstimmen mit Untertitel (src/story/funk.js)
let intro = null, begleiter = null, lief = null, schlaf = null, storyCar = null, kofferraum = false;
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
// Handy: Schattenkarte im Auto kleiner (schnell unterwegs, Details fallen nicht auf),
// zu Fuß volle Größe. Wechsel nur beim Ein-/Aussteigen (neue Karte anlegen).
function setShadowRes(n) {
  if (sun.shadow.mapSize.x === n) return;
  sun.shadow.mapSize.set(n, n);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
}
const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 200;
sun.shadow.bias = -0.0008;
city.add(sun, sun.target);

const garage = new Garage();
let spawnPool = [];
let streamWarm = false, cityFrames = 0;
let world, worldMesh, minimapBg, lights, railway, train, cacti, peds, gaeste, nav, drag, races;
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

// Nur für Tests (window.__game): Tag/Nacht vorspulen, nächste Jahreszeit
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
  const fp = game.foot || player; // zu Fuß zählt der Abstand zur Figur
  const d = Math.hypot(c.x - fp.x, c.z - fp.z);
  fx.blast(c.x, c.y, c.z, 1);
  const vol = Math.max(0.08, 1 - d / 220);
  audio.burst(2.2, 70, 0.95 * vol); audio.burst(0.7, 320, 0.6 * vol); audio.burst(1.4, 1200, 0.25 * vol);
  camState.shake = Math.min(1, Math.max(camState.shake, 1.4 - d / 90));
  const k = game.walk ? 0 : blastCar(player, c.x, c.y, c.z);
  if (k > 0 && !game.foot) hurt(Math.round(20 + 60 * k), 'Explosion');
  for (const p of police.slice()) { const kp = blastCar(p.car, c.x, c.y, c.z); if (kp > 0) damageUnit(p, Math.ceil(40 * kp), c.byPlayer || c.hitBy === player); }
  footBlast(c.x, c.z, 20);
  if (k > 0) endDrift(true);
  if (d < 120) {
    toast('💥 Tanklaster explodiert!', '#ff7a12');
    if (game.wanted < MAX_STARS && (c.byPlayer || c.hitBy === player)) { setWanted(game.wanted + 1); }
  }
}
// Einsatzfahrzeug nimmt Schaden; bei 0 LP explodiert es (Crew in der Nähe stirbt mit)
function damageUnit(p, n, byPlayer) {
  if (!police.includes(p) || p.hp <= 0) return;
  p.hp -= n;
  if (p.hp > 0) return;
  const c = p.car, d = Math.hypot(c.x - (game.foot || player).x, c.z - (game.foot || player).z);
  fx.blast(c.x, c.y, c.z, p.kind === 'tank' || p.kind === 'army' ? 1 : 0.8);
  const vol = Math.max(0.08, 1 - d / 200);
  audio.burst(1.6, 70, 0.9 * vol); audio.burst(0.6, 340, 0.5 * vol);
  camState.shake = Math.min(1, Math.max(camState.shake, 1.2 - d / 70));
  police.splice(police.indexOf(p), 1);
  for (const o of p.crew.slice()) {
    if (!o.dead && Math.hypot(o.x - c.x, o.z - c.z) < 6) { o.dead = 0.001; continue; } // stirbt mit, bleibt kurz liegen
    if (!o.dead) { o.back = false; continue; } // läuft ohne Wagen weiter
  }
  city.remove(p.model.group);
  traffic.shockwave(c.x, c.y, c.z, 12, 15000, 6, null, true);
  const k = game.walk || game.foot ? 0 : blastCar(player, c.x, c.y, c.z, 12);
  if (k > 0) hurt(Math.round(10 + 40 * k), 'Explosion');
  for (const q of police) { const kq = blastCar(q.car, c.x, c.y, c.z, 12); if (kq > 0) damageUnit(q, Math.ceil(10 * kq), byPlayer); }
  footBlast(c.x, c.z, 10);
  toast('💥 Einsatzfahrzeug zerstört!', '#ff7a12');
  if (byPlayer && game.wanted < MAX_STARS) setWanted(game.wanted + 1);
}
let shootCd = 0, policeShotWarned = false;
function policeShot() {
  if (game.wanted < MAX_STARS && !policeShotWarned) { policeShotWarned = true; setWanted(game.wanted + 1); toast('Auf die Polizei geschossen! Fahndung erhöht', '#e74c3c'); setTimeout(() => (policeShotWarned = false), 4000); }
}
// Zielhilfe (Handy): nächstes Fahrzeug in einem schmalen Kegel vor der Figur
function aimAssist(x, z, h, range) {
  let best = null, ba = 0.28;
  const consider = (tx, tz, prio) => {
    const d = Math.hypot(tx - x, tz - z);
    if (d > range || d < 1) return;
    const a = Math.abs(wrapAngle(Math.atan2(tx - x, tz - z) - h)) - prio;
    if (a < ba) { ba = a; best = Math.atan2(tx - x, tz - z); }
  };
  for (const c of traffic.cars) if (!c.hidden && !c.dead && Math.abs(c.y - game.foot.y) < 3) consider(c.x, c.z, c.kind === 'tanker' ? 0.05 : 0);
  for (const p of police) if (Math.abs(p.car.y - game.foot.y) < 3) consider(p.car.x, p.car.z, 0.03);
  return best;
}
// Ein Schuss (bzw. ein Schrot) von (x0, y0, z0) in Richtung h
function fireRay(W, x0, y0, z0, h) {
  const a = h + (Math.random() - 0.5) * 2 * W.spread;
  const dx = Math.sin(a), dz = Math.cos(a);
  // Wand: Strahl in 0,25-m-Schritten
  let tHit = W.range, what = null;
  for (let t = 0; t < W.range; t += 0.25) if (fussAt(x0 + dx * t, z0 + dz * t, y0 + 0.3) > y0) { tHit = t; what = 'wall'; break; }
  const tv = traffic.raycast(x0, y0, z0, dx, dz, tHit);
  if (tv) { tHit = tv.t; what = tv; }
  let cop = null;
  for (const p of police) {
    if (Math.abs(p.car.y - game.foot.y) > 2) continue;
    const t = rayBox(x0, z0, dx, dz, tHit, p.car.x, p.car.z, p.car.heading, p.car.hl || 2.3, p.car.hw || 0.95);
    if (t < tHit) { tHit = t; cop = p; }
  }
  let off = null;
  for (const o of officers) {
    if (o.dead || Math.abs(o.y - game.foot.y) > 2) continue;
    const t = (o.x - x0) * dx + (o.z - z0) * dz;
    if (t < 0 || t > tHit) continue;
    if (Math.hypot(x0 + dx * t - o.x, z0 + dz * t - o.z) < 0.38) { tHit = t; off = o; cop = null; }
  }
  if (off) { fx.spark(off.x, y0, off.z); off.hp -= W.dmg; if (off.hp <= 0) officerDown(off); else policeShot(); }
  // Hubschrauber: Schuss in seine Richtung trifft (Zielen nach oben automatisch)
  if (heli && !off) {
    const t = (heli.x - x0) * dx + (heli.z - z0) * dz;
    if (t > 0 && t < W.range + 20 && Math.hypot(x0 + dx * t - heli.x, z0 + dz * t - heli.z) < 3 && t < tHit + 25) {
      fx.tracer(x0, y0, z0, heli.x, heli.y + 1, heli.z); fx.spark(heli.x, heli.y + 1, heli.z);
      heli.hp -= W.blast ? 99 : W.dmg; policeShot();
      if (heli.hp <= 0) removeHeli(true);
      return;
    }
  }
  // eigenes geparktes Auto
  if (Math.abs(player.y - game.foot.y) < 2) { const t = rayBox(x0, z0, dx, dz, tHit, player.x, player.z, player.heading, 2.3, 0.95); if (t < tHit) { tHit = t; what = 'own'; cop = null; } }
  const hx = x0 + dx * tHit, hz = z0 + dz * tHit;
  fx.tracer(x0, y0, z0, hx, y0, hz);
  if (W.blast) { rocketHit(hx - dx * 0.3, y0, hz - dz * 0.3, what && what.c, cop); return; }
  if (off) return;
  if (cop) { fx.spark(hx, y0, hz); policeShot(); damageUnit(cop, W.dmg, true); }
  else if (what && what.c) {
    const c = what.c;
    fx.spark(hx, y0, hz, c.kind === 'tanker');
    if (c.kind === 'tanker' && !c.dead) { c.byPlayer = true; audio.beep(1900, 0.05, 0.08, 'triangle'); traffic.damage(c, W.dmg); }
    else if (!c.dead) c.wait = Math.max(c.wait, 2); // Fahrer erschrickt und bremst
  } else if (what) fx.spark(hx - dx * 0.1, y0, hz - dz * 0.1);
}
// Rakete schlägt ein: kleine Explosion, Druckwelle, Tanklaster in der Nähe gehen hoch
function rocketHit(x, y, z, car, cop) {
  fx.blast(x, y - 1, z, 0.55);
  const d = Math.hypot(x - game.foot.x, z - game.foot.z);
  const vol = Math.max(0.1, 1 - d / 200);
  audio.burst(1.2, 90, 0.8 * vol); audio.burst(0.4, 500, 0.4 * vol);
  camState.shake = Math.min(1, Math.max(camState.shake, 1 - d / 60));
  if (car && car.kind === 'tanker' && !car.dead) { car.byPlayer = true; traffic.damage(car, 3); }
  traffic.shockwave(x, y, z, 12, 15000, 6, null, true);
  blastCar(player, x, y, z, 12);
  let copHit = !!cop;
  for (const p of police) if (blastCar(p.car, x, y, z, 12) > 0) copHit = true;
  for (const o of officers) if (!o.dead && Math.hypot(o.x - x, o.z - z) < 5) officerDown(o);
  for (const p of police.slice()) if (Math.hypot(p.car.x - x, p.car.z - z) <= (p.car.hl || 2.3) + 2) damageUnit(p, 12, true);
  if (copHit) policeShot();
  footBlast(x, z, 8);
}
// ---------- Munition: Magazin + Vorrat je Waffe ----------
function ammoOf(id) {
  const W = weaponById(id);
  if (state.mag[id] === undefined) { state.mag[id] = W.mag; state.ammo[id] = W.mag * 3; }
  return { mag: state.mag[id], res: state.ammo[id], W };
}
function startReload() {
  const f = game.foot, a = ammoOf(state.weapon);
  if (!f || f.reload > 0 || a.mag >= a.W.mag) return;
  if (a.res <= 0) { toast('Keine Munition mehr – Nachschub im Waffenladen', '#f39c12'); return; }
  f.reload = a.W.reload;
  audio.beep(420, 0.05, 0.08, 'square');
}
function updateReload(dt) {
  const f = game.foot;
  if (!f || !(f.reload > 0)) return;
  f.reload -= dt;
  if (f.reload <= 0) {
    const a = ammoOf(state.weapon), n = Math.min(a.W.mag - a.mag, a.res);
    state.mag[state.weapon] += n; state.ammo[state.weapon] -= n; f.reload = 0;
    audio.beep(760, 0.05, 0.08, 'square'); saveState(state);
  }
}
// Munition als ein Balken unter dem Schussknopf: geht mit jedem Schuss runter, füllt sich beim Nachladen
let ammoKey = '';
function weaponHud() {
  const f = game.foot;
  if (!f) return;
  const a = ammoOf(state.weapon);
  const fill = f.reload > 0 ? (a.mag + (Math.min(a.W.mag, a.mag + a.res) - a.mag) * (1 - f.reload / a.W.reload)) / a.W.mag : a.mag / a.W.mag;
  const cls = f.reload > 0 ? 'reload' : a.mag === 0 ? 'empty' : '';
  const key = fill.toFixed(3) + cls + a.W.mag;
  if (key === ammoKey) return;
  ammoKey = key;
  const el = $('ammo-fill');
  el.style.width = (Math.max(0, Math.min(1, fill)) * 100).toFixed(1) + '%';
  el.className = cls;
  // Trennstriche je Schuss (bei kleinen Magazinen)
  const seg = $('ammo-seg'), w = seg.clientWidth;
  seg.style.background = a.W.mag <= 30 && w > 0 ? `repeating-linear-gradient(90deg, transparent 0 ${w / a.W.mag - 2}px, #1c1f24 ${w / a.W.mag - 2}px ${w / a.W.mag}px)` : 'none';
  $('btn-scope').classList.toggle('hidden', !a.W.scope);
}
// ---------- Zielfernrohr (Sturmgewehr, Scharfschützengewehr) ----------
function openScope() {
  const f = game.foot, W = weaponById(state.weapon);
  if (!f || !W.scope || f.down > 0) return;
  game.scope = W.scope;
  camState.yaw = f.h; camState.scopePitch = 0;
  $('scope').classList.remove('hidden'); $('btn-scope').classList.add('on');
  document.body.classList.add('scoped');
  if (walker) walker.visible = false;
  audio.beep(1300, 0.03, 0.05, 'triangle');
}
function closeScope() {
  if (!game.scope) return;
  game.scope = 0;
  $('scope').classList.add('hidden'); $('btn-scope').classList.remove('on');
  document.body.classList.remove('scoped');
  if (walker) walker.visible = true;
  camState.pitch = 0.3;
}
{
  const sc = $('scope');
  let drag = null;
  sc.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; try { sc.setPointerCapture(e.pointerId); } catch {} });
  sc.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || !game.scope) return;
    const sens = 5.5 / Math.max(window.innerWidth, 400) / game.scope;
    camState.yaw -= (e.clientX - drag.x) * sens;
    camState.scopePitch = clamp(camState.scopePitch - (e.clientY - drag.y) * sens, -0.5, 0.5);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const up = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    // kurz außerhalb des Fadenkreuz-Kreises antippen = Zielfernrohr zu
    const r = sc.getBoundingClientRect(), R = Math.min(r.width, r.height) * 0.42;
    if (e.type === 'pointerup' && moved < 10 && Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) > R) closeScope();
    drag = null;
  };
  sc.addEventListener('pointerup', up); sc.addEventListener('pointercancel', up);
  $('btn-scope').addEventListener('pointerdown', (e) => { e.preventDefault(); audio.start(); if (game.scope) closeScope(); else openScope(); });
}
function updateShooting(dt) {
  shootCd -= dt;
  const f = game.foot;
  updateReload(dt);
  if (!f) return;
  // Zielfernrohr: die Figur schaut dorthin, wohin das Fernrohr zeigt
  if (game.scope) f.h = camState.yaw;
  if (!controls.fire || shootCd > 0 || f.down > 0 || f.reload > 0) return;
  const W = weaponById(state.weapon), am = ammoOf(W.id);
  if (am.mag <= 0) {
    shootCd = 0.35; audio.beep(180, 0.04, 0.06, 'square'); // Klick
    if (am.res > 0) startReload(); else toast('Keine Munition mehr – Nachschub im Waffenladen', '#f39c12');
    return;
  }
  state.mag[W.id]--;
  shootCd = W.rate;
  // geschossen wird in Laufrichtung der Figur (mit Zielhilfe), im Zielfernrohr genau dorthin, wo man hinschaut
  const aim = game.scope ? null : aimAssist(f.x, f.z, f.h, W.range);
  const h = aim !== null ? aim : f.h;
  f.recoil = 1;
  if (game.scope) camState.scopePitch = Math.min(0.5, camState.scopePitch + 0.012 * W.dmg); // Rückstoß
  const s = Math.sin(h), c = Math.cos(h);
  const x0 = f.x + s * 0.7 - c * 0.2, z0 = f.z + c * 0.7 + s * 0.2, y0 = f.y + 1.23;
  for (let i = 0; i < W.pellets; i++) fireRay(W, x0, y0, z0, h);
  fx.spark(x0 + s * 0.3, y0, z0 + c * 0.3);
  if (W.id === 'rpg') { audio.burst(0.5, 400, 0.4); audio.burst(0.3, 1500, 0.2); }
  else if (W.id === 'schrot') { audio.burst(0.18, 180, 0.55); audio.burst(0.08, 1800, 0.35); }
  else if (W.id === 'sniper') { audio.burst(0.25, 140, 0.55); audio.burst(0.06, 3200, 0.35); }
  else { audio.burst(0.05, W.dmg > 1 ? 1800 : 2600, 0.3); audio.burst(0.1, W.dmg > 1 ? 200 : 260, 0.35); }
}

// ---------- Leben: 100 Punkte. Tödlich nur bei Fahndung (killedInChase), sonst bleibt mindestens 1 übrig ----------
let hpRegenT = 0;
function hurt(n, why) {
  if (!(n > 0) || mode !== 'city') return;
  game.hp = Math.max(game.wanted > 0 ? 0 : 1, game.hp - n); hpRegenT = 7;
  const el = $('hurt');
  el.style.transition = 'none'; el.style.opacity = Math.min(1, 0.35 + n / 60).toFixed(2);
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'opacity 0.9s'; el.style.opacity = 0; }));
  if (game.hp <= 0) game.deathWhy = why; // erst nach dem Frame (Listen nicht mitten im Durchlauf leeren)
}
function updateHealth(dt) {
  hpRegenT -= dt;
  if (hpRegenT <= 0 && game.hp < 100) game.hp = Math.min(100, game.hp + 4 * dt); // erholt sich langsam
  $('hpbar').classList.toggle('hurt', game.hp < 100);
  const w = Math.ceil(game.hp) + '%';
  if ($('hp-fill').style.width !== w) { $('hp-fill').style.width = w; $('hp-fill').style.filter = game.hp < 30 ? 'brightness(1.4)' : ''; }
}

// ---------- Zu Fuß: aussteigen, laufen, einsteigen ----------
const WALK_V = 2.0, RUN_V = 5.5, FOOT_R = 0.3, JUMP_V = 6;
let footGun = null;
function footWalker() {
  if (!walker) { walker = buildSpieler(); walker.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  return walker;
}
// Waffe in die rechte Hand: Lauf zeigt im Arm-System nach −y (Arm nach vorn gestreckt = Lauf nach vorn)
const GRIP = { pistole: 0.05, revolver: 0.05, mp: 0.4, schrot: 0.4, sturm: 0.4, sniper: 0.45, rpg: 0.4 };
function equipFootGun() {
  const arm = footWalker().userData.parts.armR;
  if (footGun) arm.remove(footGun);
  footGun = buildWeaponModel(state.weapon);
  footGun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  footGun.position.set(0.06, -0.57 + footGun.userData.L * GRIP[state.weapon], -0.09); // Griff in der Faust (Figur in 24 Voxel/m, Hand wie vorher)
  footGun.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  arm.add(footGun);
  if (game.foot) game.foot.reload = 0;
  weaponHud();
}
// Boden für Figuren (mit Treppen und Laderampen)
const fussAt = (x, z, y) => (world.fussAt ? world.fussAt(x, z, y) : world.topAt(x, z, y));
function footBlocked(x, z, y) {
  for (const [ox, oz] of [[FOOT_R, 0], [-FOOT_R, 0], [0, FOOT_R], [0, -FOOT_R]]) {
    if (fussAt(x + ox, z + oz, y + 0.5) > y + 0.6) return true;
    if (world.isWater(x + ox, z + oz) && !world.deckAt(x + ox, z + oz)) return true;
  }
  return false;
}
function exitCar() {
  if (game.foot || game.walk || mode !== 'city') return;
  if (player.speed > 2.5) { toast('Erst anhalten!', '#f39c12'); return; }
  const s = Math.sin(player.heading), c = Math.cos(player.heading);
  // Fahrertür links, sonst rechts aussteigen
  let x = player.x + c * 1.5, z = player.z - s * 1.5;
  if (footBlocked(x, z, player.y)) { x = player.x - c * 1.5; z = player.z + s * 1.5; }
  if (footBlocked(x, z, player.y)) { toast('Hier kann man nicht aussteigen', '#f39c12'); return; }
  game.foot = { x, z, y: fussAt(x, z, player.y + 0.5), vy: 0, h: player.heading, down: 0, recoil: 0, kx: 0, kz: 0, reload: 0 };
  camState.pitch = 0.45; camState.dragT = 0;
  city.add(footWalker());
  equipFootGun();
  endDrift(true);
  document.body.classList.add('onfoot');
  ammoKey = ''; weaponHud();
}
function endFoot() {
  if (!game.foot) return;
  closeScope();
  game.foot = null;
  if (walker) { city.remove(walker); walker.rotation.set(0, 0, 0); }
  document.body.classList.remove('onfoot');
}
function enterCar() {
  const f = game.foot;
  if (!f) return;
  const d = Math.hypot(player.x - f.x, player.z - f.z);
  if (d > 3.6 || Math.abs(player.y - f.y) > 2) { toast(`Zum Auto laufen (${Math.round(d)} m)`, '#f39c12'); return; }
  endFoot();
  camState.yaw = player.heading;
}
// Druckwelle wirft die Figur um
function footBlast(x, z, R) {
  const f = game.foot;
  if (!f) return;
  const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
  if (d > R) return;
  const k = 1 - d / R;
  f.down = Math.max(f.down, 1 + 1.5 * k); f.kx = dx / (d || 1) * 9 * k; f.kz = dz / (d || 1) * 9 * k; f.vy = 4 * k;
  hurt(Math.round(15 + 85 * k), 'Explosion');
}
// Figur aus einem Fahrzeug-Kasten schieben; schnelle Fahrzeuge werfen sie um
function footPushBox(f, bx, bz, h, hl, hw, speed) {
  const dx = f.x - bx, dz = f.z - bz, s = Math.sin(h), c = Math.cos(h);
  const fwd = dx * s + dz * c, side = dx * c - dz * s;
  const pf = hl + FOOT_R - Math.abs(fwd), ps = hw + FOOT_R - Math.abs(side);
  if (pf <= 0 || ps <= 0) return;
  if (pf < ps) { const m = Math.sign(fwd) * pf; f.x += s * m; f.z += c * m; } else { const m = Math.sign(side) * ps; f.x += c * m; f.z -= s * m; }
  if (speed > 4 && f.down <= 0) {
    f.down = 1.6; const n = Math.hypot(dx, dz) || 1; f.kx = dx / n * speed * 0.6; f.kz = dz / n * speed * 0.6; f.vy = 3;
    // Schaden nach Tempo: 36 km/h ≈ 50
    const dmg = Math.round((speed - 3) * 7);
    audio.burst(0.2, 200, 0.4); toast(`Autsch! Angefahren (−${dmg})`, '#e74c3c');
    hurt(dmg, 'angefahren');
  }
}
function updateFoot(dt, t) {
  const f = game.foot, w = walker;
  const mv = controls.move;
  // Zielen: solange geschossen wird und kurz danach steht die Kamera fest hinter der Figur
  f.aimT = controls.fire && f.down <= 0 ? 0.8 : Math.max(0, (f.aimT || 0) - dt);
  const mag = Math.hypot(mv.x, mv.y);
  let moving = false;
  if (f.down > 0) {
    // umgeworfen: rutscht aus, liegt kurz, steht wieder auf
    f.down -= dt;
    const nx = f.x + f.kx * dt, nz = f.z + f.kz * dt;
    if (!footBlocked(nx, f.z, f.y)) f.x = nx; if (!footBlocked(f.x, nz, f.y)) f.z = nz;
    f.kx *= 1 - Math.min(1, dt * 3); f.kz *= 1 - Math.min(1, dt * 3);
  } else if (mag > 0.08 && !game.scope) {
    // Richtung relativ zur Kamera: oben = von der Kamera weg. Beim Zielen bleibt die Figur
    // in Blickrichtung und läuft seitlich/rückwärts (Kamera steht fest hinter ihr)
    const aiming = f.aimT > 0;
    const y = aiming ? f.h : camState.yaw, sy = Math.sin(y), cy = Math.cos(y);
    const dx = sy * mv.y - cy * mv.x, dz = cy * mv.y + sy * mv.x;
    const want = Math.atan2(dx, dz);
    if (!aiming) f.h += wrapAngle(want - f.h) * Math.min(1, dt * 14);
    const v = (mv.run && !aiming ? RUN_V : WALK_V) * Math.min(1, mag);
    const nx = f.x + dx / mag * Math.min(1, mag) * v * dt, nz = f.z + dz / mag * Math.min(1, mag) * v * dt;
    if (!footBlocked(nx, f.z, f.y)) f.x = nx;
    if (!footBlocked(f.x, nz, f.y)) f.z = nz;
    moving = true;
    // Kamera dreht langsam mit, wenn man nach vorn läuft
    if (camState.dragT <= 0 && !aiming) camState.yaw += wrapAngle(f.h - camState.yaw) * Math.min(1, dt * 1.6 * Math.max(0, mv.y));
    f.anim = (f.anim || 0) + dt * v * 2.2;
  }
  // Fahrzeuge schieben die Figur weg (Verkehr, Polizei, eigenes Auto)
  for (const c of traffic.cars) {
    if (c.hidden || Math.abs(c.x - f.x) > 8 || Math.abs(c.z - f.z) > 8 || Math.abs(c.y - f.y) > 2) continue;
    const d = c.model.dims || { W: 1.9, L: 4.5 };
    footPushBox(f, c.x, c.z, c.heading, d.L / 2, d.W / 2, c.dead ? 0 : c.knock ? Math.hypot(c.knock.vx, c.knock.vz) : c.speed);
  }
  for (const p of police) if (Math.abs(p.car.y - f.y) < 2) footPushBox(f, p.car.x, p.car.z, p.car.heading, p.car.hl || 2.3, p.car.hw || 0.95, p.car.speed);
  if (Math.abs(player.y - f.y) < 2) footPushBox(f, player.x, player.z, player.heading, 2.3, 0.95, player.speed);
  // Höhe: Stufen hoch, sonst fallen
  const ground = fussAt(f.x, f.z, f.y + 0.6);
  // Springen (Leertaste / Sprung-Knopf): nur vom Boden, einmal pro Druck, ca. 0,9 m hoch
  if (controls.jump && !f.jumpHeld && f.down <= 0 && !game.scope && f.y - ground < 0.06 && f.vy <= 0) {
    f.vy = JUMP_V; f.y = Math.max(f.y, ground); audio.burst(0.05, 300, 0.15);
  }
  f.jumpHeld = controls.jump;
  // Sturz: Aufprall schneller als 9 m/s (≈ 2 m Fallhöhe) tut weh
  const land = (vy) => { if (vy < -9) { hurt(Math.round((-vy - 9) * 10), 'Sturz'); audio.burst(0.15, 160, 0.35); } };
  if (ground >= f.y - 0.05 || ground > f.y - 0.3 && f.vy <= 0) { land(f.vy); f.y = ground; f.vy = Math.max(0, f.vy); }
  if (f.vy > 0 || f.y > ground) { f.vy -= 20 * dt; f.y = Math.max(ground, f.y + f.vy * dt); if (f.y === ground) { land(f.vy); f.vy = 0; } }

  // Figur stellen
  // Auf Treppen gleitet die Figur von Stufe zu Stufe, statt zu springen
  const dyS = f.y - (f.ys ?? f.y);
  f.ys = f.vy !== 0 || Math.abs(dyS) > 0.6 ? f.y : f.ys === undefined ? f.y : f.ys + dyS * Math.min(1, dt * 16);
  w.position.set(f.x, f.ys, f.z);
  w.rotation.set(f.down > 0.4 ? -Math.PI / 2 * Math.min(1, (f.down - 0.4) * 4) : 0, f.h, 0);
  if (f.down > 0.4) w.position.y += 0.15;
  const P = w.userData.parts;
  const air = f.y - fussAt(f.x, f.z, f.y + 0.6) > 0.15;
  const a = moving && !air ? Math.sin(f.anim) * 0.7 : 0;
  P.legL.rotation.x = air ? -0.6 : a; P.legR.rotation.x = air ? 0.3 : -a; // in der Luft: Beine angewinkelt
  f.recoil = Math.max(0, f.recoil - dt * 6);
  const two = !['pistole', 'revolver'].includes(state.weapon);
  P.armR.rotation.x = -Math.PI / 2 + 0.05 - f.recoil * 0.35;
  P.armL.rotation.x = two ? -1.25 : -a * 0.8;
  P.armL.rotation.z = two ? -0.35 : 0;
}
// Ersatz-„Spieler“ für Verkehr, Polizei und Karte, solange man zu Fuß ist
function footProxy() {
  const f = game.foot;
  return { x: f.x, y: f.y, z: f.z, heading: f.h, speed: 0, vx: 0, vy: 0, hl: 0.3 };
}

const flame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.5), new THREE.MeshBasicMaterial({ color: 0xffa21f }));
const flameCore = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }));
flame.add(flameCore); flame.visible = false;
city.add(flame);

// ---------- Marker (Läden, Jobs) ----------
const markers = [];
const floatIcons = {};
const FLOAT_ICON = { voss: 1, street: 1, drift: 1, drag: 1, finish: 1, checkpoint: 1 };
function makeBeacon(color, kind) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 20;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.25, 4, 8), new THREE.MeshBasicMaterial({ color }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.3;
  g.add(beam, ring);
  if (FLOAT_ICON[kind]) { const ic = (floatIcons[kind + color] ||= buildMarkerIcon(ICON_ART[kind === 'finish' || kind === 'checkpoint' ? 'street' : kind], color)).clone(); // gleiche Symbole teilen ihre Geometrie
    ic.position.y = 3.6; g.add(ic); g.userData.icon = ic; }
  return g;
}
function addMarker(m) {
  m.mesh = makeBeacon(m.color, m.kind);
  if (m.flagOnly) { m.mesh.children[0].visible = false; m.mesh.children[1].visible = false; }
  if (m.mapOnly) m.mesh.visible = false; // nur Kartensymbol (z. B. Checkpoint: 3D-Tor baut streetrace.js)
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
  job: null, wanted: 0, bustT: 0, seen: false, lostT: 0, lastSeen: null,
  drift: 0, driftCombo: 1, driftIdle: 0, driftActive: false,
  lastSafe: null, overlay: null, toastT: 0, nearMarker: null, hp: 100,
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
  phaseMerken('Welt erzeugen');
  world = NEUWELT ? new SpielWelt() : new World();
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
  traffic = new Traffic(city, world, NEUWELT ? 60 : 30, 14, lights);
  traffic.onExplode = onTankerExplode;
  traffic.onHonk = (c) => audio.otherHorn(0.12 * Math.max(0, 1 - Math.hypot(c.x - player.x, c.z - player.z) / 40));
  nav = new Nav(world);
  if (NEUWELT) {
    // Teile, die fest an die alte Karte gebunden sind (Dragstrip, Wüste), gibt es in der neuen Welt noch nicht; Rennen/Drift-Strecken siehe unten
    props = { update() {} };
    train = new Train(city, world);
    train.onHorn = (b) => audio.trainHorn(0.3 * Math.max(0, 1 - Math.hypot(b.x - player.x, b.z - player.z) / 260));
    traffic.zug = train;
    // Drag-Rennen auf geraden Straßen aus dem Strecken-Pool (kind 'drag', oranges Ampel-Symbol)
    drag = new DragRace({ city, world, traffic, get player() { return player; }, Car, buildCarModel, buildPerson, animatePerson, computeStats, defaultState, PARTS, PAINTS, audio, toast, fmt, state, saveState,
      setDialog: (v) => { game.dialog = v; }, playerStats: () => stats, wanted: () => game.wanted, resetCamera: () => { camState.init = false; }, melde: (n) => begleiter?.melde(n),
      avatar: (id) => avatarURL(renderer, id), street: true, onDone: (spot) => races.reroll(spot) });
  } else {
    props = new Props(city, world);
    new DragProps(city, world);
    new ParkProps(city, world);
    drag = new DragRace({ city, world, get player() { return player; }, Car, buildCarModel, buildPerson, animatePerson, computeStats, defaultState, PARTS, PAINTS, audio, toast, fmt, state, saveState,
      setDialog: (v) => { game.dialog = v; }, playerStats: () => stats, wanted: () => game.wanted, resetCamera: () => { camState.init = false; }, melde: (n) => begleiter?.melde(n),
      backAtCrew: () => { game.ignoreMarker = markers.find((m) => m.kind === 'drag'); endDrift(); endJump(true); } });
    addMarker({ kind: 'drag', x: drag.spot.x, z: drag.spot.z, color: 0xb06bff });
    new Barriers(city, world);
    new RoadMarks(city, world);
    new Landmarks(city, world);
    railway = new Railway(city, world);
    train = new Train(city, world);
    cacti = new Cacti(city, world);
  }
  // Straßenrennen und Drift-Strecken: alle Strecken aus dem Pool der jeweiligen Welt stehen auf der Karte
  // (alte Welt racepool.js, neue Welt neuwelt/strecken.js)
  // Stoß an Streckenbande oder Zielbogen: wackeln, rumpeln, bei hartem Einschlag Schaden (wie an jeder Wand)
  const stoss = (v) => { if (v > 4) { camState.shake = Math.max(camState.shake, Math.min(1, v * 0.07)); audio.burst(0.3, 150, Math.min(0.5, v * 0.03)); } if (v > 12) hurt(Math.round((v - 12) * 2.5), 'Unfall'); if (v > 3 && game.driftActive) endDrift(true); };
  drag.c.stoss = stoss;
  races = new StreetRaces({ city, world, nav, traffic, lights, get player() { return player; }, Car, buildCarModel, computeStats, defaultState, PARTS, PAINTS, audio, toast, fmt, state, saveState,
    setDialog: (v) => { game.dialog = v; }, playerStats: () => stats, wanted: () => game.wanted, resetCamera: () => { camState.init = false; }, addMarker, removeMarker, setWanted: (n) => setWanted(n), melde: (n) => begleiter?.melde(n),
    stoss,
    get flagArt() { return ICON_ART.street; },
    avatar: (id) => avatarURL(renderer, id), pool: NEUWELT ? NEU_POOL : undefined });
  races.initOffers();
  rennLinien = new RennLinien(races.pool);
  peds = new Pedestrians(city, world, NEUWELT ? 40 : 26);
  if (NEUWELT) peds.zug = train;
  if (world.gaeste) gaeste = new CafeGaeste(city, world.gaeste);
  // Spawnpunkte für Polizei überall im Straßennetz
  spawnPool = [...world.roadPoints];
  for (const e of world.graph.edges) for (let s = 15; s < e.len - 15; s += 30) { const q = e.path.pts[Math.min(e.path.pts.length - 1, Math.round(s * 2))]; if (world.isRoad(q.x, q.z, q.y) && !world.isWater(q.x, q.z)) spawnPool.push({ x: q.x, z: q.z, y: world.topAt(q.x, q.z, q.y + 0.5) }); }
  minimapBg = world.minimapCanvas();
  for (const p of world.places) {
    if (p.extra) continue; // weitere Garagen: syncGarages()
    const color = { garage: 0xf39c12, bank: 0x27ae60, tuning: 0xe74c3c, moebel: 0x3498db, autohaus: 0x9b59b6, waffen: 0x9acd32, makler: 0x16a085 }[p.type];
    addMarker({ kind: p.type, x: p.x, z: p.z, color, name: p.name });
  }
  spawnJobMarkers();
  syncGarages();
  player = new Car(stats, world);
  rebuildPlayerModel();
  setNight(tod.light < 0.43);
  applySeasonUniforms(seasonSt);
  applyDaylight(tod, seasonSt);
  applyQuality();
  initStory();
  enterGarage(true);
  $('loading').classList.add('hidden');
  // Startbildschirm, außer direkt nach „Neues Spiel“ (Seite wurde dafür neu geladen)
  if (sessionStorage.getItem('vdc-direkt')) { sessionStorage.removeItem('vdc-direkt'); if (state.starterPending) intro.start(); } else showTitle();
  phaseMerken('Garage');
}

// Garagen (Julius 2026-12-20): jede Garage ist ein eigener Ort mit eigener Einrichtung, eigenen Stellplätzen und Autos.
// Gekaufte Garagen orange auf der Karte, die übrigen grau „zu verkaufen“ (reinfahren = ansehen und kaufen).
// Mit „Unendlich Geld“ gehören alle dir; Garage auf der Karte antippen = hinteleportieren.
const homeGarage = () => world.places.find((p) => p.type === 'garage' && p.gid === 'start') || world.places.find((p) => p.type === 'garage');
const curGarage = () => game.curGarage || homeGarage();
const gidOf = (p) => p?.gid || 'start';
const ownsGar = (p) => !!state.garages[gidOf(p)];
const garInfo = (p) => ({ gid: gidOf(p) });
// Immobilienmakler verkauft je Art die erste Garage (Haus mit Garage → haus1, Alte Lagerhalle → lager1, Modernes Lagerhaus → halle1)
const immoGid = (im) => (im.id === 'start' ? 'start' : im.size + '1');
const ownsHome = (id) => { const im = IMMO.find((x) => x.id === id); return !!(im && state.garages[immoGid(im)]); };
const garName = (gid) => world.places.find((p) => p.type === 'garage' && gidOf(p) === gid)?.name || 'Garage';
function syncGarages() {
  if (state.infinite) unlockGarages(state, world.places.filter((p) => p.type === 'garage').map(garInfo));
  for (const p of world.places) {
    if (p.type !== 'garage' || !p.extra) continue;
    const key = ownsGar(p) ? 'own' : 'sale';
    if (p.marker && p.markerKey === key) continue;
    if (p.marker) removeMarker(p.marker);
    p.marker = addMarker({ kind: 'garage', x: p.x, z: p.z, color: key === 'own' ? 0xf39c12 : 0x8a8f96, name: key === 'own' ? p.name : p.name + ' – zu verkaufen' }); p.markerKey = key;
  }
}
// Garage betreten: Einrichtung dieser Garage laden, Auto hier einparken (wenn ein Platz frei ist), Raum aus der Welt bauen
function prepGarage(p) {
  const gid = gidOf(p), own = ownsGar(p);
  if (own && state.curGar !== gid) switchGarage(state, gid);
  if (own && !state.starterPending && state.carGar[state.car] !== gid && freeSlots(state, gid) > 0) {
    const was = state.carGar[state.car]; state.carGar[state.car] = gid;
    if (was) toast(`${carById(state.car).name} steht jetzt hier`, '#f39c12');
  }
  saveState(state);
  garage.lege(); garage.setPlace(gid, p.room, world.W);
  // passt etwas nicht mehr (z. B. neuer Stellplatz), kommt es ins Lager
  if (own && !state.garages[gid].neu) { const n = anpassen.auspacken(garage.R, state.garages[gid]); if (n) { toast(`${n} Sachen passten nicht mehr: jetzt im Lager`, '#f39c12'); saveState(state); } }
  buildGarageRoom();
}
function buildGarageRoom(probe = null) {
  const p = curGarage(), own = ownsGar(p), g = own ? state.garages[gidOf(p)] : null;
  if (g?.neu) { anpassen.auspacken(garage.R, g); saveState(state); }
  garage.build(own ? (probe ? { ...state, decor: { ...state.decor, ...probe } } : state) : { ...state, decor: newGarage().decor }, { night, slots: g ? g.slots : [0], orte: g?.orte, items: g ? g.items : [] });
  setParkedCars();
}
// die anderen Autos dieser Garage auf ihre Stellplätze (Modelle werden zwischengespeichert)
const parkedCache = new Map();
function setParkedCars() {
  const p = curGarage(), gid = gidOf(p);
  if (!ownsGar(p)) { garage.setParked([]); return; }
  const n = state.garages[gid].slots.length, list = [];
  for (const id of carsIn(state, gid)) {
    if (id === state.car || list.length + 1 >= n) continue;
    const key = JSON.stringify(state.setups[id] || {});
    let c = parkedCache.get(id);
    if (!c || c.key !== key) { c = { key, model: buildCarModel(ownStats(id), { showcase: true }) }; c.model.headlight.visible = false; c.model.beam.visible = false; parkedCache.set(id, c); }
    list.push({ id, model: c.model, slot: list.length + 1 });
  }
  garage.setParked(list);
}
// Auto wechseln. Beide tauschen in state.cars die Stelle: das alte Auto kommt auf den Platz des neuen, die übrigen bleiben stehen
function wechsleAuto(id) {
  if (id === state.car || !state.cars.includes(id)) return;
  const a = state.cars.indexOf(state.car), b = state.cars.indexOf(id);
  switchCar(state, id);
  if (a >= 0) [state.cars[a], state.cars[b]] = [state.cars[b], state.cars[a]];
  audio.partSwap('car'); saveState(state); rebuildPlayerModel();
  if (mode === 'garage') setParkedCars();
}
// Garage: Auto angetippt. Geparktes Auto = damit fahren, das eigene = Tuning
function tippeAuto(e) {
  if (game.paused || schlaf?.aktiv) return;
  const r = $('game').getBoundingClientRect(), c = garage.trifftAuto((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
  if (!c) return;
  audio.start();
  if (c.id) { wechsleAuto(c.id); toast(`${carById(c.id).name} ist jetzt dein Auto`, '#f39c12'); } else { setGv('tune'); garage.setView('over'); }
}
function teleportGarage(p) {
  if (game.wanted > 0) { toast('Erst die Polizei abhängen!', '#e74c3c'); return; }
  if ((drag && drag.active) || (races && races.active)) { toast('Erst das Rennen beenden', '#e74c3c'); return; }
  closeBigMap();
  game.curGarage = p; game.walkPlace = p;
  player.reset(p.x, p.z, Math.PI / 2);
  camState.init = false;
  toast(p.extra ? p.name : 'Startgarage', '#f39c12');
  enterGarage();
}

function rebuildPlayerModel() {
  stats = computeStats(storyCar || state); // im Intro fährt man den Benz, ohne ihn zu besitzen
  player.setStats(stats);
  if (playerModel) playerModel.group.parent?.remove(playerModel.group);
  playerModel = buildCarModel(stats, { hinge: mode === 'garage', showcase: mode === 'garage', kofferraum: kofferraum && mode === 'city' });
  if (mode === 'garage') for (const w of playerModel.wheels) if (w.front) w.pivot.rotation.y = Math.min(0.35, playerModel.steerVis ?? 0.35);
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
  NEON.value = v ? 1 : 0;   // Leuchtschilder und Fenster der neuen Welt
  MATERIALS.lit.emissive.set(0xffc766);
  if (playerModel) { playerModel.headlight.visible = v; playerModel.beam.visible = v && mode === 'city'; }
  for (const p of police) if (p.model.headlight) { p.model.headlight.visible = v; p.model.beam.visible = v; }
}

// ---------- Garage / Läden UI ----------
let uiTab = 'car';
const moebelFarbe = {};   // im Möbelhaus gewählte Farbe je Objekt
let uiContext = 'garage'; // 'garage' | 'tuning' | 'moebel' | 'bank'

function enterGarage(first = false) {
  lief?.abbruch(true); // läuft eine Lieferung noch: verloren
  mode = 'garage';
  audio.horn(false);
  uiContext = 'garage';
  endFoot();
  clearPolice();
  if (drag) drag.cleanup();
  if (races) races.cleanup();
  if (game.job) { failJob('Auftrag abgebrochen'); }
  rebuildPlayerModel(); // Klapphaube: zu, öffnet sich beim Motor-Tuning
  playerModel.headlight.visible = true;
  playerModel.beam.visible = false;
  $('hud').classList.add('hidden');
  prepGarage(curGarage());
  $('g-title').textContent = ownsGar(curGarage()) ? curGarage().name : curGarage().name + ' (zu verkaufen)';
  audio.workshopAmbience(0.16); // leise Werkstatt-Halle
  $('b-drive').textContent = '🚗 Losfahren';
  if (!first) uiTab = 'car';
  garage.liftT = 0; garage.hoodT = 0; garage.shiftT = 0; garage.setView('home');
  garage.parkNow(); // immer gerade auf dem Stand, auch ohne Einfahr-Animation
  if (state.starterPending) { $('garage-ui').classList.remove('hidden'); setGv('off'); renderUI(); }
  else if (first) { $('garage-ui').classList.add('hidden'); setGv('idle'); }
  else { $('garage-ui').classList.add('hidden'); setGv('anim'); garage.playEnter(() => { if (mode === 'garage') setGv('idle'); }); }
  resize();
}

function leaveGarage(first = false) {
  phaseMerken('Garage verlassen'); cityFrames = 0;
  mode = 'city';
  setGv('off');
  garage.setCar(null);
  rebuildPlayerModel();
  playerModel.headlight.visible = night;
  playerModel.beam.visible = night;
  const gp = curGarage();
  player.reset(gp.x, gp.z + (gp.z > gp.door.z ? 0 : 0), Math.PI / 2);
  game.lastSafe = { x: gp.x, z: gp.z, y: player.y, h: Math.PI / 2 };
  game.ignoreMarker = markers.find((m) => m.kind === 'garage' && Math.hypot(m.x - gp.x, m.z - gp.z) < 1);
  $('hud').classList.remove('hidden');
  $('garage-ui').classList.add('hidden');
  camState.init = false;
  audio.start();
  audio.workshopAmbience(0);
  resize();
  if (!first) startWalk('in', gp);
}

// ---------- Garage-Ansicht: Zurück-Knopf, drei Knöpfe, Tuning mit wischbarer Icon-Leiste ----------
// Unterkategorie: [Teil-Schlüssel, Name, Icon, Kamera-Ansicht]
const TUNE = [
  { id: 'perf', name: 'Leistung', icon: 'perf', subs: [['engine', 'Motorteile & Chip', 'chip', 'engine'], ['swap', 'Neuer Motor', 'engine', 'engine'], ['intake', 'Luftfilter', 'intake', 'engine'], ['turbo', 'Aufladung', 'boost', 'engine'], ['nitro', 'Nitro', 'nitro', 'trunk'], ['exhaust', 'Auspuff', 'exhaust', 'rear'], ['gearbox', 'Getriebe', 'gearbox', 'under']] },
  { id: 'chassis', name: 'Fahrwerk', icon: 'chassis', subs: [['suspension', 'Federung', 'suspension', 'side'], ['arms', 'Achse', 'arms', 'wheel'], ['tires', 'Reifen', 'tires', 'wheel'], ['tireColor', 'Reifenfarbe', 'tireColor', 'wheel'], ['rims', 'Felgen', 'rims', 'wheel'], ['rimColor', 'Felgenfarbe', 'rimColor', 'wheel'], ['brakes', 'Bremsen', 'brakes', 'wheel'], ['caliperColor', 'Sattelfarbe', 'caliperColor', 'wheel']] },
  { id: 'look', name: 'Optik', icon: 'look', subs: [['paint', 'Lack', 'paint', 'over'], ['finish', 'Lackart', 'finish', 'over'], ['livery', 'Folie', 'livery', 'over'], ['accent', 'Akzentfarbe', 'accent', 'over'], ['kit', 'Bodykit-Set', 'kit', 'over'], ['front', 'Front', 'front', 'front'], ['side', 'Schweller', 'side', 'side'], ['rear', 'Heck', 'rear', 'rear'], ['fender', 'Kotflügel', 'fender', 'wheel'], ['wing', 'Flügel', 'bodykit', 'rear'], ['hood', 'Motorhaube', 'hood', 'front'], ['lights', 'Licht', 'lights', 'front'], ['neon', 'Neon-Farbe', 'neon', 'under'],
    ['tint', 'Scheiben', 'tint', 'side'], ['leuchten', 'Leuchten', 'leuchten', 'front'], // 'leuchten' = Ordner, 5. Eintrag = liegt in diesem Ordner
    ['headTint', 'Scheinwerfer tönen', 'headTint', 'front', 'leuchten'], ['headFilm', 'Scheinwerfer-Folie', 'headFilm', 'front', 'leuchten'], ['tailTint', 'Rückleuchten tönen', 'tailTint', 'rear', 'leuchten']] },
];
const inOrdner = (s) => (s[4] || null) === (gv.ordner || null);
const gv = { state: 'off', cat: null, ordner: null, sub: null, sel: null };
const subOn = ([k]) => k !== 'tireColor' || PARTS.tires.items[state.installed.tires]?.look === 'semi'; // Reifenfarbe nur mit Semislicks
const COSMETIC = ['finish', 'livery', 'accent', 'rimColor', 'caliperColor', 'tireColor', ...TINT_KEYS]; // Lack-Einträge, die direkt im Spielstand stehen (nicht in installed)
// Was das Hologramm zeigt: Lack-Sachen als Sprühdose in Lack- bzw. Akzentfarbe
const holoOf = (k, i) => TINT_KEYS.includes(k) ? ['tint', null] : k === 'paint' || k === 'neon' ? [k, i] : k === 'accent' ? ['paint', i] : k === 'rimColor' ? ['rims', PARTS.rims.items[state.installed.rims]] : k === 'caliperColor' ? ['brakes', PARTS.brakes.items[state.installed.brakes]] : k === 'tireColor' ? ['tires', PARTS.tires.items[state.installed.tires]] : COSMETIC.includes(k) ? ['paint', state.paint] : [k, PARTS[k].items[i]];
const holo = new Holo();
// Karosserie-Teile im Hologramm: genau die Voxel, die das Teil am Auto ändert (gleiche Auflösung wie am Auto)
const BODY_PARTS = ['front', 'side', 'rear', 'fender', 'wing'];
// Garagen-Kamera zielt bei diesen Teilen auf die echte Stelle am Auto (Felgenmitte, Nitro-Flaschen, Endrohre – auch an der Haube)
const CAM_FOCUS = { rims: 'wheel', rimColor: 'wheel', tires: 'wheel', tireColor: 'wheel', brakes: 'wheel', caliperColor: 'wheel', arms: 'wheel', fender: 'fender', nitro: 'nitro', exhaust: 'exhaust', tailTint: 'tail' };
function holoModel(k, i, st2) {
  if (BODY_PARTS.includes(k)) return i ? buildCarPartModel(st2, computeStats(withPart(state, k, 0))) : null;
  if (k === 'lights') return buildCarLampModel(st2);
  if (TINT_KEYS.includes(k)) return buildCarTintModel(st2, k);
  return ['rims', 'tires', 'tireColor', 'brakes', 'caliperColor', 'hood', 'rimColor', 'kit'].includes(k) ? buildCarModel(st2, { hinge: true }) : null;
}
$('gv-back').innerHTML = icon('back');
$('gv-lock').style.background = `url(${iconURL('lock')}) center / contain no-repeat`;
$('gv-btns').innerHTML = [['tune', 'tune', 'Tuning'], ['look', 'kleidung', 'Kleidung'], ['deco', 'garage', 'Garage'], ['stats', 'stats', 'Werte']].map(([a, ic, n]) => `<button class="pxbtn" data-gv="${a}">${icon(ic)}${n}</button>`).join('');

const anpassen = new Anpassen({ garage, renderer, state, g: () => state.garages[gidOf(curGarage())], save: () => saveState(state), neuBauen: (probe) => buildGarageRoom(probe), spend, canAfford, fmt, toast, audio, render: () => renderGv(), panel: (tab) => { gv.ausGarage = true; uiTab = tab; setGv('panel'); } });
function setGv(st) {
  if (gv.state === 'gar' && st !== 'gar') anpassen.beenden();
  gv.state = st;
  const el = $('gv');
  el.classList.toggle('hidden', st === 'off');
  el.classList.toggle('panel', st === 'panel');
  el.classList.toggle('tune', st === 'tune' || st === 'shop' || st === 'gar');
  el.classList.toggle('shop', st === 'shop');
  el.classList.toggle('anim', st === 'anim');
  $('gv-load').classList.toggle('hidden', st !== 'anim');
  if (st === 'idle' || st === 'off') gv.ordner = null;
  if (st === 'idle') { gv.cat = gv.sub = gv.sel = null; garage.liftT = 0; garage.hoodT = 0; garage.trunkT = 0; garage.shiftT = 0; garage.setView('home'); }
  if (st === 'tune') garage.liftT = 1;
  if (st === 'gar') { garage.liftT = 0; garage.shiftT = 0; garage.setView('home'); }
  if (st === 'panel') { garage.shiftT = 1; $('garage-ui').classList.remove('hidden'); $('g-bottom').classList.add('hidden'); renderUI(); }
  else if ((mode === 'garage' && !state.starterPending) || st === 'shop') $('garage-ui').classList.add('hidden');
  renderGv();
}

// Einträge einer Unterkategorie
function gvItems(k) {
  const car = carById(state.car), ort = gv.state === 'shop' ? null : gidOf(curGarage());
  if (k === 'paint') return PAINTS.map((p, i) => ({ i, name: p.name, owned: state.paintsOwned.includes(i), inst: state.paint === i, price: p.price, swatch: p.color }));
  if (k === 'neon') return NEONS.map((c, i) => ({ i, name: NEON_NAMES[i], owned: true, inst: state.neon === i, price: 0, swatch: c }));
  if (k === 'rimColor') return RIM_COLORS.map((c, i) => ({ i, name: c.name, owned: true, inst: (state.rimColor || 0) === i, price: 0, swatch: c.color ?? undefined, desc: 'Farbe für die eingebaute Felge. Kostet nichts, wird in der Garage gewechselt.' }));
  if (k === 'tireColor') return TIRE_COLORS.map((c, i) => ({ i, name: c.name, owned: true, inst: (state.tireColor || 0) === i, price: 0, swatch: c.color, desc: 'Farbe der Flankenschrift auf den Semislicks. Kostet nichts, wird in der Garage gewechselt.' }));
  if (k === 'caliperColor') return CALIPER_COLORS.map((c, i) => ({ i, name: c.name, owned: true, inst: (state.caliperColor || 0) === i, price: 0, swatch: c.color ?? PARTS.brakes.items[state.installed.brakes].color, desc: 'Farbe für die eingebauten Bremssättel. Kostet nichts, wird in der Garage gewechselt.' }));
  if (k === 'headFilm') return FILMS.map((c, i) => ({ i, name: c.name, owned: true, inst: (state.headFilm || 0) === i, price: 0, swatch: c.color ?? undefined, desc: 'Farbige Folie auf den Scheinwerfern, färbt auch das Licht. Lässt sich zusätzlich tönen. Kostet nichts.' }));
  if (TINT_KEYS.includes(k)) return TINTS.map((c, i) => ({ i, name: c.name, owned: true, inst: (state[k] || 0) === i, price: 0, swatch: c.color, desc: k === 'tint' ? 'Tönung für alle Scheiben. Bei 100 % sieht man nicht mehr hinein. Kostet nichts.' : (k === 'headTint' ? 'Dunkle Folie auf den Scheinwerfern' : 'Dunkle Folie auf den Rückleuchten') + '. Je dunkler, desto schwächer das Licht. Kostet nichts.' }));
  if (k === 'accent') return PAINTS.map((p, i) => ({ i, name: p.name, owned: true, inst: state.accent === i, price: 0, swatch: p.color, desc: 'Zweite Farbe für Folien (Streifen, Flammen, zweifarbig, Tarnung).' }));
  if (k === 'finish' || k === 'livery') { const list = k === 'finish' ? FINISHES : LIVERIES, own = state[k === 'finish' ? 'finishesOwned' : 'liveriesOwned']; return list.map((f, i) => ({ i, name: f.name, desc: f.desc, owned: own.includes(i), inst: state[k] === i, price: f.price })); }
  return PARTS[k].items.map((it, i) => ({ i, it, name: i === 0 && k === 'swap' ? `Serie (${ENGINES[car.engine].name})` : it.name, desc: it.desc, owned: state.owned[k].includes(i), inst: state.installed[k] === i, price: partPrice(state, k, i), braucht: bedarfText(k, it), tool: fehlt(state, k, it, ort).join(' + ') })).sort((a, b) => (a.it.ord ?? a.i) - (b.it.ord ?? b.i)) // ord: Anzeige-Reihenfolge, Index bleibt (Spielstände)
    .filter((x) => !(x.it.swap && x.it.swap === car.engine));
}
function gvPreviewState() {
  const s2 = JSON.parse(JSON.stringify(state));
  if (gv.sub && gv.sel != null) {
    if (gv.sub === 'paint') s2.paint = gv.sel;
    else if (gv.sub === 'neon') { s2.neon = gv.sel; if (!PARTS.lights.items[s2.installed.lights].underglow) s2.installed.lights = 2; }
    else if (COSMETIC.includes(gv.sub)) s2[gv.sub] = gv.sel;
    else return withPart(s2, gv.sub, gv.sel);
  }
  return s2;
}
function gvShowCar() {
  const st2 = computeStats(gvPreviewState());
  const m = buildCarModel(st2, { hinge: true, showcase: true });
  for (const w of m.wheels) if (w.front) w.pivot.rotation.y = Math.min(0.35, m.steerVis ?? 0.35);
  m.headlight.visible = true; m.beam.visible = false;
  garage.setCar(m);
  return { st2, m };
}
// Segment-Balken: grün = jetzt, blau = besser, rot = schlechter
const SEG_ROWS = [['ps', 'LEISTUNG', (v) => v + ' PS', 1], ['nm', 'DREHMOMENT', (v) => v + ' Nm', 1], ['top', 'SPITZE', (v) => v + ' km/h', 1], ['t100', '0-100', (v) => v.toFixed(1).replace('.', ',') + ' s', -1], ['kg', 'GEWICHT', (v) => v.toLocaleString('de-DE') + ' kg', -1]];
function segBars(cur, nxt, gripC, gripN) {
  const N = 10;
  const row = (label, fa, fb, txt, d, up) => {
    const a = Math.round(clamp(fa, 0.05, 1) * N), b = Math.round(clamp(fb, 0.05, 1) * N);
    let seg = ''; for (let i = 0; i < N; i++) seg += `<span class="${i < Math.min(a, b) ? 'on' : i < b ? 'up' : i < a ? 'dn' : ''}"></span>`;
    return `<div class="sg"><div class="hd"><span>${label}</span><b>${txt}${d ? `<i class="${up ? '' : 'dn'}">${d}</i>` : ''}</b></div><div class="row">${seg}</div></div>`;
  };
  let h = '';
  for (const [k, label, f, dir] of SEG_ROWS) {
    const fa = dir > 0 ? barFrac(k, cur[k]) : 1 - barFrac(k, cur[k]), fb = dir > 0 ? barFrac(k, nxt[k]) : 1 - barFrac(k, nxt[k]);
    const dv = nxt[k] - cur[k], show = Math.abs(dv) > (k === 't100' ? 0.05 : 0.5);
    const dTxt = show ? (dv > 0 ? '+' : '−') + (k === 't100' ? Math.abs(dv).toFixed(1).replace('.', ',') : Math.round(Math.abs(dv)).toLocaleString('de-DE')) : '';
    h += row(label, fa, fb, f(nxt[k]), dTxt, dir > 0 ? dv > 0 : dv < 0);
  }
  const gd = gripN - gripC;
  h += row('GRIP', (gripC - 0.7) / 0.8, (gripN - 0.7) / 0.8, gripN.toFixed(2).replace('.', ','), Math.abs(gd) > 0.005 ? (gd > 0 ? '+' : '−') + Math.abs(gd).toFixed(2).replace('.', ',') : '', gd > 0);
  return h;
}

function renderGv() {
  $('gv-money').textContent = moneyText();
  $('gv').classList.toggle('hand', gv.state === 'gar' && !!anpassen.hand); $('gv').classList.toggle('stop', gv.state === 'gar' && !!anpassen.hand?.grund);
  if (gv.state === 'gar') { $('gv-title').textContent = anpassen.titel(); $('gv-bar').innerHTML = anpassen.leiste(); $('gv-bar').classList.remove('hidden'); $('gv-bar').classList.toggle('farben', !!anpassen.hand); $('gv-info').classList.add('hidden'); $('gv-holo').classList.add('hidden'); holo.set(null); return; }
  const inShop = gv.state === 'shop', inTune = gv.state === 'tune' || inShop;
  const cat = TUNE.find((c) => c.id === gv.cat);
  const sub = inShop ? (gv.sub && TUNE.flatMap((c) => c.subs).find((s) => s[0] === gv.sub)) : cat && cat.subs.find((s) => s[0] === gv.sub);
  $('gv-title').textContent = inShop ? (sub ? sub[1] : gv.ordner ? 'Leuchten' : 'Tuning-Shop') : !inTune ? (ownsGar(curGarage()) ? curGarage().name : curGarage().name + ' – zu verkaufen') : sub ? sub[1] : gv.ordner ? 'Leuchten' : cat ? cat.name : 'Tuning';
  let h = '';
  if (inShop && !sub) h = TUNE.flatMap((c) => c.subs).filter(subOn).filter(inOrdner).filter(([k]) => k !== 'setup' && k !== 'neon').map(([k, n, ic]) => `<button class="pxbtn tile" data-sub="${k}">${icon(ic)}${n}</button>`).join('');
  else if (inTune && !cat && !inShop) h = TUNE.map((c) => `<button class="pxbtn tile" data-cat="${c.id}">${icon(c.icon)}${c.name}</button>`).join('');
  else if (inTune && !sub && !inShop) h = cat.subs.filter(subOn).filter(inOrdner).filter(([k]) => !PARTS[k]?.buyOnly).map(([k, n, ic]) => `<button class="pxbtn tile" data-sub="${k}">${icon(ic)}${n}</button>`).join('')
    + (cat.id === 'chassis' ? `<button class="pxbtn tile" data-setup="1">${icon('setup')}Einstellen</button>` : '');
  else if (inTune) {
    for (const x of gvItems(gv.sub)) {
      const badge = x.inst ? '' : (!x.owned || (x.tool && !inShop)) ? `<img class="badge" src="${iconURL('lock')}">` : '';
      const sw = x.swatch != null ? `<div style="width:28px;height:14px;margin:0 auto;border:2px solid #000;background:#${x.swatch.toString(16).padStart(6, '0')}"></div>` : '';
      h += `<button class="pxbtn tile txt ${x.inst ? 'inst' : ''} ${gv.sel === x.i ? 'sel' : ''}" data-item="${x.i}">${badge}${sw}<span>${x.name}</span><span class="pr">${x.inst ? 'DRIN' : x.owned ? 'GEKAUFT' : x.price ? fmt(x.price) : 'GRATIS'}</span></button>`;
    }
  }
  $('gv-bar').innerHTML = h;
  $('gv-bar').classList.toggle('hidden', !h);
  // Info + Hologramm rechts
  const showInfo = inTune && sub && gv.sel != null;
  $('gv-info').classList.toggle('hidden', !showInfo);
  $('gv-holo').classList.toggle('hidden', !showInfo);
  if (!showInfo) { holo.set(null); return; }
  const x = gvItems(gv.sub).find((y) => y.i === gv.sel);
  if (!x) return;
  const curM = measure(stats), s2 = gvPreviewState(), st2 = computeStats(s2), nxtM = measure(st2);
  const grip = (st) => (st.muF * (1 + RACE_AXLE.f * raceRamp(st, 40)) + st.muR * (1 + RACE_AXLE.r * raceRamp(st, 40))) / 2 * (1 + ((st.dfF || 0) + (st.dfR || 0)) * 1600 / (st.mass * 9.81)); // Grip bei 144 km/h (mit Abtrieb)
  let btn;
  if (x.inst) btn = '<button class="act" disabled>EINGEBAUT</button>';
  else if (x.tool && !inShop && x.owned) btn = `<button class="act" disabled>FEHLT IN DER GARAGE: ${x.tool.toUpperCase()}</button>`;
  else if (inShop && x.owned) btn = `<button class="act" disabled>${gv.sub === 'kit' ? 'GEKAUFT · TEILE EINZELN EINBAUEN' : 'GEKAUFT · EINBAU IN DER GARAGE'}</button>`;
  else if (x.it?.fromKit && !x.owned) btn = `<button class="act" disabled>NUR IM BODYKIT-SET „${PARTS.kit.items[x.it.fromKit].name.toUpperCase()}“</button>`;
  else if (inShop) btn = `<button class="act" data-buy="1" ${canAfford(x.price) ? '' : 'disabled'}>KAUFEN · ${fmt(x.price)}</button>`;
  else if (!x.owned) btn = `<button class="act" disabled>IM TUNING-SHOP KAUFEN · ${fmt(x.price)}</button>`;
  else btn = '<button class="act" data-install="1">EINBAUEN</button>';
  const note = gv.sub === 'neon' && !PARTS.lights.items[state.installed.lights].underglow ? 'Leuchtet nur mit „LED + Unterboden-Neon“ (Licht).' : (x.desc || '');
  $('gv-info').innerHTML = `<div class="k-hd"><div class="nm">${x.name}</div>${perfBadge(st2)}</div><div class="ds">${note}</div>${x.braucht ? `<div class="need${x.tool ? ' fehlt' : ''}">EINBAU: ${x.braucht}</div>` : ''}${segBars(curM, nxtM, grip(stats), grip(st2))}${btn}`;
  $('gv-holo').classList.toggle('locked', !x.owned || (!!x.tool && !inShop));
  const ib = $('gv-info').getBoundingClientRect(); $('gv-holo').style.top = Math.round(ib.bottom + 6) + 'px';
}
function gvSelect(i) {
  gv.sel = i;
  if (gv.state === 'shop') {
    const st2 = computeStats(gvPreviewState());
    const m = holoModel(gv.sub, i, st2);
    const [hk, item] = holoOf(gv.sub, i);
    try { holo.set(buildHoloPart(hk, item, { ...st2, neonIdx: state.neon }, m), hk); } catch (e) { console.error(e); holo.set(null); }
    preview = gv.sub === 'neon' ? null : { k: gv.sub, i }; showPreview();
    renderGv(); return;
  }
  const { st2, m: m0 } = gvShowCar();
  const m = BODY_PARTS.includes(gv.sub) || gv.sub === 'lights' || TINT_KEYS.includes(gv.sub) ? holoModel(gv.sub, i, st2) : m0;
  const [hk, item] = holoOf(gv.sub, i);
  try { holo.set(buildHoloPart(hk, item, { ...st2, neonIdx: state.neon }, m), hk); } catch (e) { console.error(e); holo.set(null); }
  renderGv();
}
function gvOpenSub(k) {
  if (k === 'setup') { uiTab = 'setup'; setGv('panel'); return; }
  gv.sub = k;
  const sub = TUNE.find((c) => c.id === gv.cat).subs.find((s) => s[0] === k);
  garage.setView(sub[3], CAM_FOCUS[k] || null);
  garage.hoodT = sub[3] === 'engine' ? 1 : 0;
  garage.trunkT = k === 'nitro' ? 1 : 0;   // Nitro: Kofferraum geht auf, man sieht die Flaschen
  garage.shiftT = 1;
  const cur = gvItems(k).find((x) => x.inst);
  gvSelect(cur ? cur.i : gvItems(k)[0].i);
}
// Tuning-Shop: Teil im Raum angetippt → Leiste mit allen Teilen dieser Art, Hologramm, Kaufen
function gvShopOpen(k) {
  if (!k) { gv.sub = null; gv.sel = null; holo.set(null); preview = null; if (interior) { showPreview(); interior.setPartFocus(null); } renderGv(); return; }
  gv.sub = k;
  interior.setPartFocus(k);
  const items = gvItems(k), cur = items.find((x) => x.inst);
  gvSelect(cur ? cur.i : items[0].i);
}
function gvBack() {
  if (gv.state === 'shop') { if (gv.sub) gvShopOpen(null); else if (gv.ordner) { gv.ordner = null; renderGv(); } else closeShop(); return; }
  if (gv.state === 'anim') { garage.skipAnim(); return; }
  if (gv.state === 'panel') { if (gv.setupFromTune) { gv.setupFromTune = false; setGv('tune'); garage.setView('over'); } else if (gv.ausGarage) { gv.ausGarage = false; setGv('gar'); } else setGv('idle'); return; }
  if (gv.state === 'idle') { audio.start(); schlaf.raus(() => { setGv('anim'); $('gv-load').classList.add('hidden'); garage.playLeave(() => leaveGarage()); }); return; }
  if (gv.state === 'gar') {
    if (anpassen.abbrechen()) return;
    if (anpassen.wahl != null) { anpassen.wahl = null; anpassen.probe = false; buildGarageRoom(); renderGv(); return; }
    if (anpassen.sub) anpassen.sub = null; else if (anpassen.kat) anpassen.kat = null; else if (anpassen.offen) { anpassen.offen = false; garage.setView('home'); } else { setGv('idle'); return; }
    renderGv(); return;
  }
  if (gv.state !== 'tune') return;
  if (gv.sub) { gv.sub = null; gv.sel = null; garage.hoodT = 0; garage.trunkT = 0; garage.setView('over'); garage.shiftT = 0; gvShowCar(); holo.set(null); renderGv(); return; }
  if (gv.ordner) { gv.ordner = null; renderGv(); return; }
  if (gv.cat) { gv.cat = null; renderGv(); return; }
  setGv('idle');
}
$('gv-back').addEventListener('click', () => { audio.start(); gvBack(); });
$('gv-load').addEventListener('click', () => garage.skipAnim());
$('gv-btns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-gv]'); if (!b) return;
  audio.start();
  if (b.dataset.gv === 'tune') { setGv('tune'); garage.setView('over'); return; }
  if (b.dataset.gv === 'look') { umziehen(); return; }
  if (b.dataset.gv === 'deco' && ownsGar(curGarage())) { anpassen.start(); setGv('gar'); return; }
  uiTab = b.dataset.gv === 'deco' ? 'kauf' : 'stats';
  setGv('panel');
});
$('gv-bar').addEventListener('click', (e) => {
  if (gvDrag.moved) return;
  const t = e.target.closest('button'); if (!t) return;
  if (gv.state === 'gar') { audio.start(); anpassen.klick(t); return; }
  if (t.dataset.setup) { gv.setupFromTune = true; uiTab = 'setup'; setGv('panel'); return; }
  if (t.dataset.cat) { gv.cat = t.dataset.cat; renderGv(); }
  else if (t.dataset.sub === 'leuchten') { gv.ordner = 'leuchten'; renderGv(); }
  else if (t.dataset.sub) { if (gv.state === 'shop') gvShopOpen(t.dataset.sub); else gvOpenSub(t.dataset.sub); }
  else if (t.dataset.item != null) gvSelect(+t.dataset.item);
});
// Leiste mit der Maus ziehen (am Handy wischt man sie nativ)
const gvDrag = { down: false, x: 0, s: 0, moved: false };
$('gv-bar').addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; Object.assign(gvDrag, { down: true, x: e.clientX, s: $('gv-bar').scrollLeft, moved: false }); });
window.addEventListener('pointermove', (e) => { if (!gvDrag.down) return; const dx = e.clientX - gvDrag.x; if (Math.abs(dx) > 6) gvDrag.moved = true; $('gv-bar').scrollLeft = gvDrag.s - dx; });
window.addEventListener('pointerup', () => { gvDrag.down = false; setTimeout(() => (gvDrag.moved = false), 0); });
$('gv-info').addEventListener('click', (e) => {
  if (e.target.closest('[data-buy]')) {
    const k = gv.sub, i = gv.sel;
    if (k === 'paint') { if (!spend(PAINTS[i].price)) return; state.paintsOwned.push(i); }
    else if (k === 'finish' || k === 'livery') { if (!spend((k === 'finish' ? FINISHES : LIVERIES)[i].price)) return; state[k === 'finish' ? 'finishesOwned' : 'liveriesOwned'].push(i); }
    else { if (!spend(partPrice(state, k, i))) return; state.owned[k].push(i); if (k === 'kit') grantKit(state, i); }
    saveState(state); audio.cash(); toast('Gekauft! Einbauen in der Garage → Tuning', '#39d353');
    renderGv(); return;
  }
  if (!e.target.closest('[data-install]')) return;
  const k = gv.sub, i = gv.sel;
  if (k === 'paint') state.paint = i; else if (k === 'neon') state.neon = i; else if (COSMETIC.includes(k)) state[k] = i; else state.installed[k] = i;
  saveState(state); if (audio.partSwap) audio.partSwap(k); else audio.wrench();
  stats = computeStats(state); player.setStats(stats);
  if (k === 'neon') buildGarageRoom();
  toast('Eingebaut!', '#39d353');
  gvSelect(i);
});

const interiors = {};
let interior = null;
function openShop(kind) {
  if (typeof setGv === 'function' && gv.state !== 'off') { setGv('off'); garage.setCar(null); }
  game.overlay = kind;
  mode = 'interior';
  interior = interiors[kind] ||= new Interior(kind);
  interior.zeigeSpieler();
  $('hud').classList.add('hidden');
  uiContext = kind;
  uiTab = kind === 'tuning' ? 'tuning' : kind === 'moebel' ? 'm_interieur' : kind === 'autohaus' ? 'cars' : kind === 'waffen' ? 'waffen' : kind === 'makler' ? 'immo' : 'bank';
  $('garage-ui').classList.remove('hidden');
  $('g-title').textContent = SHOPS[kind];
  $('garage-ui').classList.toggle('ah', kind === 'autohaus' || kind === 'makler');
  $('garage-ui').classList.toggle('mk', kind === 'makler');
  if (kind === 'makler') { mkIdx = Math.max(0, IMMO.findIndex((x) => !ownsHome(x.id))); interior.setImmo(IMMO[mkIdx].id, 0, mkModel(IMMO[mkIdx])); }
  if (kind === 'autohaus') { const l = ahList(); ahIdx = Math.max(0, l.findIndex((c) => !state.cars.includes(c.id))); ahDir = 0; }
  preview = null; showPreview();
  // Tuning-Shop: Werkstatt-Halle, und die Hebebühne fährt mit deinem Auto hoch (Pumpe, Rasten, Einrasten)
  audio.workshopAmbience(kind === 'tuning' ? 0.3 : 0);
  if (kind === 'tuning') {
    interior.onLift = (ev, dur) => {
      if (ev === 'start') audio.liftPump(dur);
      else if (ev === 'latch') audio.liftLatch();
      else if (ev === 'top') audio.clank(1, 0.5);
    };
    shopCat = null; shopShown = null;
    interior.buildPartShop((k) => shopMake(k));
    gv.sub = null; gv.sel = null; holo.set(null);
    setGv('shop');
  }
  $('b-drive').textContent = game.foot ? '⬅ Raus auf die Straße' : '⬅ Zurück zum Auto';
  renderUI();
  resize();
}
function closeShop() {
  if (gv.state === 'shop') { gv.sub = null; holo.set(null); setGv('off'); }
  game.overlay = null;
  audio.workshopAmbience(0);
  mode = 'city';
  $('garage-ui').classList.add('hidden');
  $('garage-ui').classList.remove('ah', 'mk');
  $('hud').classList.remove('hidden');
  if (game.foot) {
    const pl = game.walkPlace, out = Math.sign(pl.z - pl.door.z) || 1;
    Object.assign(game.foot, { x: pl.door.x, z: pl.door.z + out * 1.3, h: out > 0 ? 0 : Math.PI, down: 0 });
    game.foot.y = world.topAt(game.foot.x, game.foot.z, game.foot.y + 0.6);
    camState.yaw = game.foot.h;
    equipFootGun();
  } else if (game.walkPlace) startWalk('in', game.walkPlace);
  resize();
}

// ---------- Eigener Charakter (charakter.js, charakterEditor.js) ----------
const charEd = new CharakterEditor({ audio, toast, fmt, frei: () => !!state.infinite, zahle: (p) => spend(p) });
setLook(state.char);
function charUebernehmen(look, gekauft = []) {
  state.char = { ...look };
  state.kleidung ||= {};
  for (const [k, i] of gekauft) (state.kleidung[k] ||= []).push(i);
  setLook(state.char); saveState(state);
  if (walker) { city.remove(walker); walker = null; footGun = null; } // Figur beim nächsten Aussteigen neu bauen
}
// Neues Spiel: nach dem Intro erst der Charakter, dann die Wahl des Startautos
function neuerCharakter() {
  setGv('off'); $('garage-ui').classList.add('hidden');
  charEd.open({ look: state.char || defaultLook(), neu: true, fertig: (look) => { charUebernehmen(look); $('garage-ui').classList.remove('hidden'); renderUI(); } });
}
// Zu Hause umziehen (Garage → Kleidung)
function umziehen() {
  setGv('off');
  charEd.open({ look: state.char, owned: state.kleidung, neu: false, fertig: (look, gekauft) => { if (look) { charUebernehmen(look, gekauft); toast('Gespeichert!', '#39d353'); } setGv('idle'); } });
}

// ---------- Aussteigen / Einsteigen ----------
let walker = null;
function startWalk(dir, place) {
  if (!walker) { walker = buildSpieler(); walker.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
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
    if (w.dir === 'out') { game.walkPlace = w.place; if (w.place.type === 'garage') { game.curGarage = w.place; enterGarage(); } else openShop(w.place.type); }
    else game.ignoreMarker = game.nearMarker;
  }
}
$('b-enter').addEventListener('click', () => {
  const act = game.enterAction;
  if (!act || game.walk) return;
  audio.start();
  if (act.type === 'car') { enterCar(); return; }
  if (act.type === 'exit') { exitCar(); return; }
  if (lief.faehrt) { toast('Erst die Lieferung abgeben!', '#ffb627'); return; }
  if (game.wanted > 0) {
    const toGarage = act.type === 'marker' ? act.marker.kind === 'garage' : act.place?.type === 'garage';
    if (!toGarage) { toast('Erst die Polizei abhängen!', '#e74c3c'); return; }
    if (game.seen) { toast('Die Polizei sieht dich! Erst aus der Sicht verschwinden', '#e74c3c'); return; }
    clearPolice(); toast('Unbemerkt in die Garage – Polizei abgeschüttelt!', '#2ecc71');
  }
  if (act.type === 'door') { game.walkPlace = act.place; openShop(act.place.type); return; }
  const m = act.marker;
  const place = world.places.find((p) => p.type === m.kind && Math.hypot(p.x - m.x, p.z - m.z) < 1);
  startWalk('out', place);
});
$('btn-reload').addEventListener('pointerdown', (e) => { e.preventDefault(); startReload(); });

$('b-drive').addEventListener('click', () => {
  audio.start();
  if (mode === 'garage') { if (state.starterPending) { toast('Wähle zuerst dein Startauto!', '#f39c12'); return; } schlaf.raus(() => leaveGarage()); } else if (mode === 'interior') closeShop();
});

function tabsFor(ctx) {
  if (ctx === 'garage') return state.starterPending ? [['starter', 'Startauto']] : (uiTab === 'setup' ? [['setup', 'Einstellungen']] : ownsGar(curGarage()) ? [['car', 'Autos'], ['platz', 'Stellplätze'], ['stats', 'Werte']] : [['kauf', 'Garage'], ['car', 'Autos'], ['stats', 'Werte']]);
  if (ctx === 'tuning') return [['tuning', 'Teile'], ['paint', 'Lack & Neon'], ['stats', 'Werte']];
  if (ctx === 'autohaus') return [['cars', 'Modelle'], ['stats', 'Dein Auto']];
  if (ctx === 'moebel') return ANPASSEN.map((k) => ['m_' + k.id, k.name]);
  if (ctx === 'waffen') return [['waffen', 'Waffen']];
  if (ctx === 'makler') return [['immo', 'Immobilien']];
  return [['bank', 'Konto']];
}

function itemButton(owned, installed, price, locked, lockText) {
  if (installed) return `<button class="cur" disabled>${uiContext === 'tuning' ? 'Drin' : 'Aktiv'}</button>`;
  if (owned && uiContext === 'tuning') return `<button class="cur" disabled>Gekauft</button>`;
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
// Leistungsklasse (D … S+) eines Autos in Serie, als Abzeichen
const stockBadge = (id) => perfBadge(computeStats({ ...defaultState(), car: id, cars: [id] }));
// Werte eines eigenen Autos mit seinen eingebauten Teilen (auch wenn gerade ein anderes gefahren wird)
// Autokauf braucht einen freien Stellplatz in einer eigenen Garage (Testmodus: notfalls ohne Platz)
function roomForCar() {
  if (state.infinite || Object.keys(state.garages).some((g) => freeSlots(state, g) > 0)) return true;
  toast('Kein freier Stellplatz! Schalte in deiner Garage einen Platz frei oder kauf eine Garage.', '#e74c3c'); return false;
}
// Garage → Stellplätze: Arbeitsplatz, gekaufte Plätze mit Ausbau (Ausgebaut → Hebebühne), nächster Platz zum Freischalten
function slotsUI() {
  const gp = curGarage(), gid = gidOf(gp), g = state.garages[gid]; if (!g) return '';
  const R = gp.room || { plaetze: 1, hebebuehnen: 1 }, lifts = garage.raster.buehnen.length, maxL = garage.raster.maxBuehnen;
  let h = `<div class="cat">Stellplätze · ${carsIn(state, gid).length} von ${g.slots.length} belegt · ${R.plaetze} möglich</div>`;
  h += `<div class="item inst"><div class="nm">Platz 1: Arbeitsplatz<div class="ds">Hier wird getunt. Hebebühnen: ${lifts} von ${maxL} aufgestellt. Weitere unter Anpassen → Werkstatt, auch auf Stellplätze</div></div><button class="cur" disabled>Frei</button></div>`;
  for (let i = 1; i < R.plaetze; i++) {
    if (i < g.slots.length) {
      const lv = g.slots[i], nx = SLOT_LEVELS[lv + 1];
      const weg = i === g.slots.length - 1 && freeSlots(state, gid) > 0 ? `<button class="lock" data-act="slotweg" data-slot="${i}">Auflösen</button>` : '';
      const btn = !nx ? '<button class="cur" disabled>Fertig</button>' : `<button data-act="slotup" data-slot="${i}" ${!canAfford(nx.price) ? 'disabled' : ''}>${nx.name} ${fmt(nx.price)}</button>`;
      h += `<div class="item ${lv ? 'inst' : ''}"><div class="nm">Platz ${i + 1}: ${SLOT_LEVELS[lv].name}<div class="ds">${SLOT_LEVELS[lv].desc}</div></div><div class="btncol">${btn}<button data-act="slotmove" data-slot="${i}">Verschieben</button>${weg}</div></div>`;
    } else if (i === g.slots.length) h += `<div class="item"><div class="nm">Platz ${i + 1}<div class="ds">Ein Auto mehr. Belegt danach Boden, bis dahin kannst du dort Sachen aufstellen</div></div><button data-act="slotbuy" data-slot="${i}" ${!canAfford(slotPrice(i)) ? 'disabled' : ''}>${fmt(slotPrice(i))}</button></div>`;
    else { h += `<div class="item"><div class="nm">Platz ${i + 1} bis ${R.plaetze}<div class="ds">erst Platz ${i} freischalten</div></div><button class="lock" disabled>🔒</button></div>`; break; }
  }
  return h;
}
// Autos, die in anderen Garagen (oder ohne Platz) stehen
const kannTauschen = (gid) => state.infinite && ownsGar(curGarage()) && state.carGar[state.car] === gid && freeSlots(state, gid) <= 0;
function awayCars(away, here, gp) {
  let h = '';
  const free = ownsGar(gp) ? freeSlots(state, here) : 0;
  const tausch = kannTauschen(here); // Testmodus, alles voll: gegen das aktuelle Auto tauschen
  for (const c of away) {
    const at = state.carGar[c.id] ? 'steht in: ' + garName(state.carGar[c.id]) : 'gehört dir, noch ohne Stellplatz';
    h += `<div class="item" data-kind="car" data-id="${c.id}"><div class="nm"><div class="k-hd"><span>${c.name}</span>${perfBadge(ownStats(c.id))}</div><div class="ds">${at}</div></div>${free > 0 ? '<button class="own" data-act="fetch">Herholen</button>' : tausch ? '<button class="own" data-act="tausch">Tauschen</button>' : '<button class="lock" disabled>kein Platz frei</button>'}</div>`;
  }
  return `<div class="cat">Deine anderen Autos</div><div class="note">${free <= 0 && tausch ? 'Hier ist alles voll. Tauschen = dieses Auto kommt auf den Platz von deinem aktuellen.' : 'Nehmen kannst du nur Autos, die hier stehen. Herholen braucht einen freien Platz.'}</div>` + h;
}
function ownStats(id) { if (id === state.car) return stats; const s2 = JSON.parse(JSON.stringify(state)); switchCar(s2, id); return computeStats(s2); }
const stockMeasure = (id) => measure(computeStats({ ...defaultState(), car: id, cars: [id] }));
const ownMeasure = () => measure(stats);
// Zusatzbalken für die Startautos: Ladefläche (Lieferlohn) und Robustheit (Polizei, Rammen)
const starterExtra = (c) => [['Lieferlohn', c.cargo ? 1 : 0.67, c.cargo ? '+50 %' : 'normal'], ['Robustheit', c.tough ? 1 : 0.55, c.tough ? 'sehr robust' : 'normal']];

function renderUI() {
  $('g-money').textContent = moneyText() + (state.bank ? `  ·  Bank ${fmt(state.bank)}` : '');
  $('g-rep').textContent = repTitle(state.rep) + ` · Hebebühne Stufe ${Math.max(...Object.values(state.garages).map(buehnenStufe))}`;
  if (uiContext === 'autohaus') { renderAh(); return; }
  if (uiContext === 'makler') { renderMk(); return; }
  const tabs = tabsFor(uiContext);
  if (!tabs.find((t) => t[0] === uiTab)) uiTab = tabs[0][0];
  $('garage-ui').classList.toggle('st', uiTab === 'starter'); garage.upT = uiTab === 'starter' ? 1 : 0; // Startauto-Wahl als Leiste unten
  $('tabs').innerHTML = tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === uiTab ? 'on' : ''}">${n}</button>`).join('');
  let h = '';
  const sel = (k, i) => (preview && preview.k === k && preview.i === i ? ' sel' : '');
  if (uiTab === 'car') {
    // Garage: nur eigene Autos und bereits gekaufte Teile wechseln
    // Autos in dieser Garage zuerst; die übrigen stehen woanders und lassen sich herholen, wenn hier ein Platz frei ist
    const gp = curGarage(), here = gidOf(gp), mine = CARS.filter((c) => state.cars.includes(c.id));
    const hereL = mine.filter((c) => state.carGar[c.id] === here || c.id === state.car), away = mine.filter((c) => !hereL.includes(c));
    h += `<div class="cat">Autos in dieser Garage</div>`;
    const awayH = away.length ? awayCars(away, here, gp) : '';
    for (const c of hereL) {
      const cur = state.car === c.id;
      h += `<div class="item ${cur ? 'inst' : ''}" data-kind="car" data-id="${c.id}"><div class="nm"><div class="k-hd"><span>${c.name}</span>${perfBadge(ownStats(c.id))}</div><div class="ds">${c.desc}</div></div>${cur ? '<button class="cur" disabled>Fährt</button>' : '<button class="own" data-act="drive">Nehmen</button>'}</div>`;
    }
    h += awayH;
    h += `<div class="note">Tunen: unten rechts auf <b>Tuning</b>. Neue Teile kaufst du im <b style="color:#e74c3c">Tuning-Shop</b>, eingebaut wird hier in der Garage. Neue Autos gibt es im <b style="color:#b06bff">Autohaus</b>.</div>`;
  } else if (uiTab === 'setup') {
    // Regler für Fahrwerk/Achse (je nach eingebautem Teil)
    const rng = tuneRanges(state);
    if (Object.keys(rng).length) {
      const cur = computeStats(state);
      const val = { height: cur.rideHeight - (carById(state.car).ride ?? 0.14), stiff: state.tune.stiff, camberF: state.tune.camberF, camberR: state.tune.camberR, track: state.tune.track, wb: state.tune.wb };
      h += `<div class="note">Regler loslassen = Auto wird umgebaut. Sturz bis etwa −3° vorn / −1,5° hinten gibt mehr Grip, mehr sieht nur gut aus.</div>`;
      for (const [k, d] of Object.entries(rng)) {
        const v = Math.max(d.min, Math.min(d.max, val[k] ?? 0));
        h += `<div class="tunerow"><span class="tl">${d.name}</span><input type="range" data-tune="${k}" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}"><span class="tv" id="tv-${k}">${d.show(v)}</span></div>`;
      }
    } else h += `<div class="note">Regler für Höhe, Härte, Sturz, Spur und Radstand gibt es mit Gewinde-/Luftfahrwerk und Sturzstreben bzw. Drift-Achse aus dem Tuning-Shop.</div>`;
  } else if (uiTab === 'starter') {
    h += `<div class="note"><b>Voss schenkt dir eins von beiden.</b> Beide sind gleich gut, nur anders: Der Pickup ist stark, robust und verdient mehr bei Lieferungen, der Roadster ist leicht, schnell und driftet besser. Antippen = in der Garage ansehen.</div>`;
    for (const c of CARS.filter((c) => c.starter)) {
      const m = stockMeasure(c.id);
      h += `<div class="item ${state.car === c.id ? 'inst' : ''}" data-kind="starter" data-id="${c.id}"><div class="nm">${c.name} <span class="yr">${c.year}</span><div class="ds">${c.desc}<br>Motor: ${ENGINES[c.engine].name} ${ENGINES[c.engine].full}</div>${bars(m, null, starterExtra(c))}</div><button data-act="starter">Nehmen</button></div>`;
    }
  } else if (uiTab === 'cars') {
    // Autohaus: sortiert von insgesamt schwächstem bis stärkstem Auto, Datenblatt mit Balken
    const list = [...CARS].sort((a, b) => carRating(a.id) - carRating(b.id));
    const selId = preview && preview.k === 'car' ? preview.i : list.find((c) => !state.cars.includes(c.id))?.id || list[0].id;
    const sc = carById(selId), sm = stockMeasure(selId), eng = ENGINES[sc.engine];
    const sheet = `<div class="sheet"><div class="ds">${sc.desc}<br>Serienmotor: <b>${eng.name}</b> ${eng.full} · Gesamtwertung <b>${carRating(selId)}</b>/100 · Klasse ${stockBadge(selId)}</div>${bars(sm, state.cars.length ? ownMeasure() : null, sc.starter ? starterExtra(sc) : [])}</div>`;
    h += `<div class="note">Sortiert von schwach nach stark. Antippen = Datenblatt + Drehteller. Werte = Serienwerte, im Spiel nachgemessen.</div>`;
    for (const c of list) {
      const own = state.cars.includes(c.id), r = carRating(c.id);
      h += `<div class="item${sel('car', c.id)}${c.id === selId ? ' sel' : ''}" data-kind="carshop" data-id="${c.id}"><div class="nm">${c.name} <span class="yr">${c.year}</span><div class="ds">${ENGINES[c.engine].name} · ${c.real.ps} PS · ${c.real.t100.toFixed(1).replace('.', ',')} s</div><div class="mini"><b style="width:${r}%"></b></div>${c.id === selId ? sheet : ''}</div>${own ? '<button class="cur" disabled>In Garage</button>' : `<button data-act="buycar" ${!canAfford(carPrice(c.id)) ? 'disabled' : ''}>${fmt(carPrice(c.id))}</button>`}</div>`;
    }
  } else if (uiTab === 'tuning') {
    let partSheet = '';
    if (preview && PARTS[preview.k]) {
      const s2 = withPart(state, preview.k, preview.i);
      partSheet = `<div class="sheet">${bars(measure(computeStats(s2)), ownMeasure())}</div>`;
    }
    h += `<div class="note">Teil im Laden antippen = nur diese Teile + Werte-Vergleich, daneben tippen = alle. Gekauft wird hier, <b>eingebaut in deiner Garage</b> (Tuning-Knopf). Sortiert von schwach nach stark, starke Teile kosten deutlich mehr. Bessere Teile brauchen bessere Werkzeuge in deiner Garage.</div>`;
    for (const [k, cat] of Object.entries(PARTS)) {
      if (shopCat && shopCat !== k) continue;
      h += `<div class="cat">${cat.name}${k === 'swap' ? ' – drin: ' + engineOf(state).name : ''}</div>`;
      cat.items.map((it, i) => [it, i]).sort((a, b) => (a[0].ord ?? a[1]) - (b[0].ord ?? b[1])).forEach(([it, i]) => {
        const owned = state.owned[k].includes(i), inst = state.installed[k] === i;
        const same = it.swap && it.swap === carById(state.car).engine;
        const locked = same, need = bedarfText(k, it);
        const nm = i === 0 && k === 'swap' ? `Serienmotor (${ENGINES[carById(state.car).engine].name})` : it.name;
        h += `<div class="item ${inst ? 'inst' : ''}${sel(k, i)}" data-kind="part" data-k="${k}" data-i="${i}"><div class="nm">${nm}<div class="ds">${it.desc || ''}${need ? `<br>Einbau braucht: ${need}` : ''}</div>${preview && preview.k === k && preview.i === i ? partSheet : ''}</div>${itemButton(owned, inst, partPrice(state, k, i), locked, 'Serie')}</div>`;
      });
    }
  } else if (uiTab === 'paint') {
    const sw = (c) => `<div class="swatch" style="background:#${c.toString(16).padStart(6, '0')}"></div>`;
    h += `<div class="cat">Lackfarbe</div>`;
    PAINTS.forEach((p, i) => {
      const owned = state.paintsOwned.includes(i), inst = state.paint === i;
      h += `<div class="item ${inst ? 'inst' : ''}" data-kind="paint" data-i="${i}">${sw(p.color)}<div class="nm">${p.name}</div>${itemButton(owned, inst, p.price, false)}</div>`;
    });
    h += `<div class="cat">Lackart</div>`;
    FINISHES.forEach((f, i) => {
      const owned = state.finishesOwned.includes(i), inst = state.finish === i;
      h += `<div class="item ${inst ? 'inst' : ''}${sel('finish', i)}" data-kind="finish" data-i="${i}"><div class="nm">${f.name}<div class="ds">${f.desc}</div></div>${itemButton(owned, inst, f.price, false)}</div>`;
    });
    h += `<div class="cat">Folie / Design</div>`;
    LIVERIES.forEach((f, i) => {
      const owned = state.liveriesOwned.includes(i), inst = state.livery === i;
      h += `<div class="item ${inst ? 'inst' : ''}${sel('livery', i)}" data-kind="livery" data-i="${i}"><div class="nm">${f.name}<div class="ds">${f.desc || 'Nur Lack.'}</div></div>${itemButton(owned, inst, f.price, false)}</div>`;
    });
    h += `<div class="cat">Akzentfarbe (für Folien, kostenlos)</div><div class="chips">${PAINTS.map((p, i) => `<button class="chip sw ${state.accent === i ? 'on' : ''}" data-act="accent" data-i="${i}" title="${p.name}" style="background:#${p.color.toString(16).padStart(6, '0')}"></button>`).join('')}</div>`;
    h += `<div class="cat">Neon-Farbe (braucht LED + Unterboden-Neon)</div>`;
    NEONS.forEach((c, i) => {
      h += `<div class="item ${state.neon === i ? 'inst' : ''}" data-kind="neon" data-i="${i}">${sw(c)}<div class="nm">${NEON_NAMES[i]}</div>${state.neon === i ? '<button class="cur" disabled>Aktiv</button>' : '<button class="own" data-act="install">Wählen</button>'}</div>`;
    });
  } else if (uiTab === 'kauf') {
    // Garage, die (noch) nicht dir gehört: ansehen und kaufen
    const gp = curGarage(), R = gp.room || {}, price = GAR_TYPES[R.size]?.price ?? 0;
    h += `<div class="cat">${gp.name}</div><div class="ds">${R.plaetze ?? 1} Stellplätze, ${R.hebebuehnen ? 'bis zu ' + R.hebebuehnen + ' Hebebühnen' : 'keine Hebebühne (Decke zu niedrig)'}. Beim Kauf ist der Arbeitsplatz frei (mit Wagenheber und Werkbank), weitere Plätze schaltest du hier frei und baust sie selbst aus. Jede Garage hat ihre eigene Einrichtung.</div>`;
    h += `<div class="item"><div class="nm">Garage kaufen<div class="ds">Danach steht dein Auto hier</div></div><button data-act="buygar" ${!canAfford(price) ? 'disabled' : ''}>${fmt(price)}</button></div>`;
  } else if (uiTab === 'platz') {
    h += slotsUI();
  } else if (uiTab.startsWith('m_')) {
    // Möbelhaus: Beläge gelten für die aktuelle Garage, Objekte kommen ins Lager und werden in der Garage aufgestellt
    const kat = ANPASSEN.find((c) => 'm_' + c.id === uiTab);
    h += `<div class="note">Gekauftes kommt ins <b>Lager</b>. Aufstellen in der Garage: <b>Garage → Anpassen</b>.</div>`;
    for (const [k, n, , art] of kat.subs) {
      h += `<div class="cat">${n}</div>`;
      if (art === 'deko') DECOR[k].items.forEach((it, i) => { const owned = state.decorOwned[k].includes(i), inst = state.decor[k] === i; h += `<div class="item ${inst ? 'inst' : ''}" data-kind="decor" data-k="${k}" data-i="${i}"><div class="nm">${it.name}<div class="ds">${it.desc || ''}</div></div>${itemButton(owned, inst, it.price, false, '')}</div>`; });
      else for (const f0 of familien(k)) {
        const alle = farbenVon(f0.id), it = alle.find((x) => x.id === moebelFarbe[f0.fam]) || f0, l = state.lager?.[it.id] || 0;
        const chips = alle.length < 2 ? '' : `<div class="chips">${alle.map((x) => `<button class="chip ${x === it ? 'sel' : ''}" data-act="objfarbe" data-id="${x.id}" title="${x.desc}" ${x.bildChip ? '' : `style="background:${chipFarbe(x)}"`}>${x.bildChip ? anpassen.img(x.id) : ''}</button>`).join('')}</div>`;
        h += `<div class="item" data-kind="objekt" data-id="${it.id}">${anpassen.img(it.id, 'obild')}<div class="nm">${it.stufe ? 'Stufe ' + it.stufe + ': ' : ''}${it.name}<div class="ds">${[it.desc, it.kind === 'wand' ? `Wand ${it.w / 2} × ${it.h / 2} m`.replaceAll('.', ',') : it.w + ' × ' + it.d + ' m', l ? l + '× im Lager' : ''].filter(Boolean).join(' · ')}</div>${chips}</div><button data-act="buyobj" ${!canAfford(it.price) ? 'disabled' : ''}>${fmt(it.price)}</button></div>`;
      }
    }
  } else if (uiTab === 'stats') {
    const c = carById(state.car), base = stockMeasure(state.car), eng = engineOf(state);
    h += `<div class="cat">Dein Auto: ${c.name} (${c.year})</div><div class="ds">Motor: <b>${eng.name}</b> ${eng.full} · Leistungsklasse ${perfBadge(stats)} · grau = Serie</div>${bars(ownMeasure(), base)}`;
    h += `<div class="stat"><span>Grip vorne / hinten</span><b>${stats.muF.toFixed(2)} / ${stats.muR.toFixed(2)}</b></div><div class="stat"><span>Schaltzeit</span><b>${Math.round(stats.shiftTime * 1000)} ms</b></div><div class="stat"><span>Höchstdrehzahl</span><b>${stats.maxRpm} U/min</b></div>`;
    h += `<div class="cat">Eingebaut</div>`;
    for (const [k, cat] of Object.entries(PARTS)) h += `<div class="stat"><span>${cat.name}</span><span>${cat.items[state.installed[k]].name}</span></div>`;
    h += `<div class="cat">Testmodus</div><div class="item ${state.infinite ? 'inst' : ''}"><div class="nm">Unendlich Geld<div class="ds">Alles kaufen ohne zu bezahlen, alle Teile freigeschaltet, Autos kostenlos im Autohaus. Zum Testen.</div></div><button class="own" data-act="inf">${state.infinite ? 'An' : 'Aus'}</button></div>`;
    h += `<div class="cat">Spielstand</div><div class="item"><div class="nm">Neues Spiel<div class="ds">Löscht Geld, Teile und Garage.</div></div><button class="lock" data-act="reset" style="background:#c0392b;color:#fff">Zurücksetzen</button></div>`;
  } else if (uiTab === 'waffen') {
    const selId = preview && preview.k === 'gun' ? preview.i : null;
    h += `<div class="note">Waffe an der Wand oder im Tresen <b>antippen</b> = genau ansehen. Schießen kannst du nur <b>zu Fuß</b> (🚶 Aussteigen). Tanklaster halten 3 Treffer aus.</div>`;
    const row = (label, frac, txt) => `<div class="bar"><span class="bl">${label}</span><span class="bt"><b class="xtra" style="width:${(clamp(frac, 0.03, 1) * 100).toFixed(1)}%"></b></span><span class="bv">${txt}</span></div>`;
    for (const W of WEAPONS) {
      const own = state.weapons.includes(W.id), cur = state.weapon === W.id;
      const sheet = W.id === selId ? `<div class="sheet"><div class="bars">${row('Schaden', W.dmg * W.pellets / 7, W.pellets > 1 ? W.pellets + ' × ' + W.dmg : W.blast ? 'Explosion' : W.dmg + (W.dmg === 3 ? ' (Tanklaster sofort)' : ''))}${row('Feuerrate', 1 / W.rate / 14, (1 / W.rate).toFixed(1).replace('.', ',') + ' /s')}${row('Reichweite', W.range / 320, W.range + ' m')}${row('Genauigkeit', 1 - W.spread / 0.14, Math.round((1 - W.spread / 0.14) * 100) + ' %')}</div></div>` : '';
      let btn = cur ? '<button class="cur" disabled>Dabei</button>' : own ? '<button class="own" data-act="equipgun">Nehmen</button>' : `<button data-act="buygun" ${!canAfford(W.price) ? 'disabled' : ''}>${fmt(W.price)}</button>`;
      let ammo = `<div class="ds">Magazin ${W.mag} · Nachladen ${W.reload.toFixed(1).replace('.', ',')} s</div>`;
      if (own) {
        const a = ammoOf(W.id);
        ammo = `<div class="ds">Munition: <b>${a.mag} / ${a.res}</b> · Magazin ${W.mag}</div>`;
        btn = `<div class="btncol">${btn}<button data-act="ammo" ${!canAfford(W.packPrice) ? 'disabled' : ''}>+${W.pack} Schuss · ${fmt(W.packPrice)}</button></div>`;
      }
      h += `<div class="item ${cur ? 'inst' : ''}${W.id === selId ? ' sel' : ''}" data-kind="gun" data-id="${W.id}"><div class="nm">${W.name}<div class="ds">${W.desc}</div>${ammo}${sheet}</div>${btn}</div>`;
    }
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
  audio.start(); // Klick = Nutzergeste, Ton darf starten
  const btn = e.target.closest('button[data-act]');
  if (!btn) {
    // Zeile antippen = Vorschau im Laden
    const row = e.target.closest('.item');
    if (row && row.dataset.kind === 'starter' && state.starterPending) { state.car = row.dataset.id; state.paint = carById(state.car).paint; rebuildPlayerModel(); renderUI(); return; }
    if (!row || mode !== 'interior') return;
    if (row.dataset.kind === 'part') { preview = { k: row.dataset.k, i: +row.dataset.i }; showPreview(); }
    else if (row.dataset.kind === 'paint' || row.dataset.kind === 'finish' || row.dataset.kind === 'livery') { preview = { k: row.dataset.kind, i: +row.dataset.i }; showPreview(); }
    else if (row.dataset.kind === 'carshop') { preview = { k: 'car', i: row.dataset.id }; showPreview(); }
    else if (row.dataset.kind === 'gun') { preview = preview && preview.k === 'gun' && preview.i === row.dataset.id ? null : { k: 'gun', i: row.dataset.id }; showPreview(); }
    renderUI();
    return;
  }
  const act = btn.dataset.act;
  if (act === 'accent') { state.accent = +btn.dataset.i; saveState(state); audio.partSwap('paint'); rebuildPlayerModel(); if (mode === 'interior') showPreview(); renderUI(); return; }
  const row = btn.closest('.item');
  if (act === 'reset') {
    if (btn.dataset.confirm) { Object.assign(state, defaultState()); state.quality = 'pixel'; schlaf.neu(); saveState(state); rebuildPlayerModel(); syncGarages(); game.curGarage = null; setLook(state.char); walker = null; if (mode === 'garage') prepGarage(curGarage()); renderUI(); if (mode === 'garage') neuerCharakter(); return; }
    btn.dataset.confirm = 1; btn.textContent = 'Wirklich?'; return;
  }
  if (act === 'inf') { state.infinite = !state.infinite; if (state.infinite) unlockAll(state); syncGarages(); saveState(state); if (mode === 'garage') prepGarage(curGarage()); renderUI(); return; }
  if (act === 'buygar') {
    const gp = curGarage(), gid = gidOf(gp);
    if (ownsGar(gp) || !spend(GAR_TYPES[gp.room?.size]?.price ?? 0)) return;
    switchGarage(state, gid); state.garages[gid].slots = [0];
    syncGarages(); audio.cash(); toast(`${gp.name} gehört jetzt dir!`, '#f39c12');
    prepGarage(gp); $('g-title').textContent = gp.name; uiTab = 'platz'; renderUI(); return;
  }
  if (act === 'objfarbe') { const x = itemById(btn.dataset.id); moebelFarbe[x.fam] = x.id; renderUI(); return; }
  if (act === 'buyobj') { const it = itemById(row.dataset.id); if (!spend(it.price)) return; lagerPlus(state, it.id); saveState(state); audio.cash(); toast(`${it.name} gekauft! Liegt im Lager`, '#39d353'); renderUI(); return; }
  if (act === 'slotmove') { setGv('gar'); anpassen.platzSchieben(+btn.dataset.slot); return; }
  if (act === 'slotweg') {   // Platz für Möbel: Freischaltung verfällt
    const gid = gidOf(curGarage()), g = state.garages[gid]; if (!g || g.slots.length < 2 || freeSlots(state, gid) <= 0) return;
    if (!btn.dataset.confirm) { btn.dataset.confirm = 1; btn.textContent = 'Wirklich?'; return; }
    g.slots.pop(); if (g.orte) g.orte.length = Math.min(g.orte.length, g.slots.length);
    const n = anpassen.auspacken(garage.R, g); if (n) toast(`${n} Sachen passten nicht mehr: jetzt im Lager`, '#f39c12');
    saveState(state); buildGarageRoom(); renderUI(); return;
  }
  if (act === 'slotbuy' || act === 'slotup') {
    const gid = gidOf(curGarage()), g = state.garages[gid], i = +btn.dataset.slot;
    if (!g) return;
    if (act === 'slotbuy') { if (i !== g.slots.length) return; const p = anpassen.neuerPlatz(garage.R, g); if (!p) { toast('Kein Platz frei: erst etwas wegräumen', '#e74c3c'); return; } if (!spend(slotPrice(i))) return; g.slots.push(0); (g.orte ||= [])[i] = { x: p.x, z: p.z, r: p.r }; toast(`Platz ${i + 1} freigeschaltet. Du kannst ihn verschieben`, '#39d353'); }
    else { const lv = g.slots[i] + 1; if (!SLOT_LEVELS[lv] || !spend(SLOT_LEVELS[lv].price)) return; g.slots[i] = lv; toast(`Platz ${i + 1}: ${SLOT_LEVELS[lv].name}`, '#39d353'); }
    audio.cash(); saveState(state); buildGarageRoom(); renderUI(); return;
  }
  if (act === 'fetch') {
    const gid = gidOf(curGarage()), id = row.dataset.id;
    if (!ownsGar(curGarage()) || freeSlots(state, gid) <= 0) return;
    state.carGar[id] = gid; saveState(state); audio.partSwap('car'); setParkedCars(); toast(`${carById(id).name} steht jetzt hier`, '#f39c12'); renderUI(); return;
  }
  if (act === 'tausch') {
    const gid = gidOf(curGarage()), id = row.dataset.id, alt = state.car, wo = state.carGar[id];
    if (!kannTauschen(gid) || !state.cars.includes(id)) return;
    state.carGar[id] = gid; if (wo) state.carGar[alt] = wo; else delete state.carGar[alt];
    audio.partSwap('car'); switchCar(state, id); saveState(state); rebuildPlayerModel(); setParkedCars(); toast(`${carById(id).name} steht jetzt hier`, '#f39c12'); renderUI(); return;
  }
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
    state.carGar = { [id]: 'start' };
    if (state.infinite) { unlockAll(state); syncGarages(); } // Testmodus: Teile, Deko und Garagen frei
    saveState(state); rebuildPlayerModel(); uiTab = 'car'; audio.cash();
    toast(`${carById(id).name} ist jetzt dein Auto!`, '#f39c12'); funk.say('v11'); renderUI(); $('g-bottom').classList.remove('hidden'); setGv('idle'); return;
  }
  if (act === 'drive') { wechsleAuto(row.dataset.id); renderUI(); return; }
  if (act === 'ammo') {
    const W = weaponById(row.dataset.id);
    if (!spend(W.packPrice)) return;
    ammoOf(W.id); state.ammo[W.id] += W.pack; saveState(state); audio.cash();
    toast(`+${W.pack} Schuss für ${W.name}`, '#9acd32'); renderUI(); return;
  }
  if (act === 'buygun' || act === 'equipgun') {
    const W = weaponById(row.dataset.id);
    if (act === 'buygun') { if (!spend(W.price)) return; state.weapons.push(W.id); ammoOf(W.id); audio.cash(); toast(`${W.name} gekauft! Mit ${W.mag * 4} Schuss`, '#9acd32'); }
    state.weapon = W.id; saveState(state);
    preview = { k: 'gun', i: W.id }; showPreview(); renderUI(); return;
  }
  if (act === 'buycar') {
    const c = carById(row.dataset.id);
    if (!roomForCar() || !spend(carPrice(c.id))) return;
    state.cars.push(c.id); const g = parkCar(state, c.id, 'start'); switchCar(state, c.id); saveState(state); rebuildPlayerModel(); audio.cash();
    toast(`${c.name} gekauft! Steht in: ${g ? garName(g) : 'ohne Stellplatz'}`, '#b06bff'); renderUI(); return;
  }
  if (kind === 'part') {
    // Im Laden nur kaufen, eingebaut wird in der Garage
    if (act === 'buy') { if (!spend(partPrice(state, k, i))) return; state.owned[k].push(i); if (k === 'kit') grantKit(state, i); audio.cash(); toast('Gekauft! Einbauen in der Garage → Tuning', '#39d353'); }
    else if (mode === 'garage') { state.installed[k] = i; rebuildPlayerModel(); }
  } else if (kind === 'paint') {
    const p = PAINTS[i];
    if (act === 'buy') { if (!spend(p.price)) return; state.paintsOwned.push(i); audio.cash(); toast('Lack gekauft! Lackieren in der Garage → Tuning', '#39d353'); }
    else if (mode === 'garage') { state.paint = i; rebuildPlayerModel(); }
  } else if (kind === 'finish' || kind === 'livery') {
    const list = kind === 'finish' ? FINISHES : LIVERIES, ownK = kind === 'finish' ? 'finishesOwned' : 'liveriesOwned';
    if (act === 'buy') { if (!spend(list[i].price)) return; state[ownK].push(i); audio.cash(); }
    if (state[kind] !== i) audio.partSwap('paint');
    state[kind] = i; rebuildPlayerModel();
  } else if (kind === 'neon') {
    if (state.neon !== i) audio.partSwap('neon');
    state.neon = i; rebuildPlayerModel(); if (mode === 'garage') buildGarageRoom();
  } else if (kind === 'decor') {
    const it = DECOR[k].items[i];
    if (act === 'buy') { if (!spend(it.price)) return; state.decorOwned[k].push(i); audio.cash(); }
    if (state.decor[k] !== i) audio.partSwap('decor');
    state.decor[k] = i;
    if (mode === 'garage') buildGarageRoom();
  }
  saveState(state);
  if (mode === 'garage') for (const w of playerModel.wheels) if (w.front) w.pivot.rotation.y = Math.min(0.35, playerModel.steerVis ?? 0.35);
  if (mode === 'interior') { preview = null; showPreview(); }
  renderUI();
});

// Regler in der Garage: beim Ziehen nur die Anzeige, beim Loslassen Auto umbauen
$('tab-body').addEventListener('input', (e) => { const el = e.target.closest('input[data-tune]'); if (!el) return; const d = tuneRanges(state)[el.dataset.tune]; if (d) $('tv-' + el.dataset.tune).textContent = d.show(+el.value); });
$('tab-body').addEventListener('change', (e) => {
  const el = e.target.closest('input[data-tune]'); if (!el) return;
  state.tune[el.dataset.tune] = +el.value; saveState(state); audio.partSwap('suspension'); rebuildPlayerModel();
  if (mode === 'garage') for (const w of playerModel.wheels) if (w.front) w.pivot.rotation.y = Math.min(0.35, playerModel.steerVis ?? 0.35);
});
// Kombiinstrument unten in der Mitte (Drehzahl, Gang, Tempo, Ladedruck, Nitro)
const tacho = new Tacho($('speedo'));

// Vorschau-Auto im Laden (Tuning: dein Auto mit dem angetippten Teil, Autohaus: das Modell)
let preview = null;
// Tuning-Shop: welche Teil-Gruppe gerade angetippt ist (Liste zeigt nur die), null = alles
let shopCat = null, shopShown = null;
const SHOP_ICON_ITEM = { swap: 5, paint: 3, neon: 1 };
// Ausstellungsstück je Kategorie: das beste Teil (bzw. ein ausgewähltes), passend zu deinem Auto
function shopMake(k, i) {
  if (k === 'paint' || k === 'neon') return buildHoloPart(k, i ?? SHOP_ICON_ITEM[k], computeStats(state));
  const items = PARTS[k]?.items; if (!items) return null;
  if (i == null) i = k === 'hood' ? 0 : items.length - 1;
  const st2 = computeStats(withPart(state, k, i));
  const model = holoModel(k, i, st2);
  return buildHoloPart(k, items[i], st2, model) || (k === 'hood' ? shopMake(k, 0) : null);
}
function showPreview() {
  if (!interior) return;
  if (interior.kind === 'tuning') {
    // kein Auto im Laden: das angetippte Teil wird an seinem Platz gezeigt, Kamera fährt hin
    const want = preview && (PARTS[preview.k] || preview.k === 'paint') ? preview.k + ':' + preview.i : null;
    if (shopShown !== want) {
      if (shopShown) interior.setPartModel(shopShown.split(':')[0], shopMake(shopShown.split(':')[0]));
      if (want) interior.setPartModel(preview.k, shopMake(preview.k, preview.i));
      shopShown = want;
    }
    interior.setPartFocus(preview ? preview.k : shopCat);
  } else if (interior.kind === 'autohaus') {
    const id = ahList()[ahIdx].id;
    const s2 = { ...defaultState(), car: id, cars: [id], paint: carById(id).paint };
    interior.setCar(buildCarModel(computeStats(s2)), ahDir);
    ahDir = 0;
    preview = { k: 'car', i: id };
  } else if (interior.kind === 'waffen') {
    interior.setFocus(preview && preview.k === 'gun' ? preview.i : null);
  }
}

// ---------- Autohaus: ein Auto auf dem Drehteller, wischen = nächstes, Datenblatt unten ----------
let ahIdx = 0, ahDir = 0;
// sortiert von insgesamt schwächstem bis stärkstem Auto
const ahList = () => [...CARS].sort((a, b) => carRating(a.id) - carRating(b.id));
function ahGo(d) {
  const n = ahList().length;
  ahIdx = (ahIdx + d + n) % n; ahDir = d;
  showPreview(); renderUI();
}
function renderAh() {
  const list = ahList(), c = list[ahIdx], eng = ENGINES[c.engine], own = state.cars.includes(c.id);
  const btn = own ? '<button class="cur" disabled>Gehört dir schon</button>' : `<button data-act="buycar" ${!canAfford(carPrice(c.id)) ? 'disabled' : ''}>Kaufen · ${fmt(carPrice(c.id))}</button>`;
  $('ah-bar').innerHTML = `<div class="ah-info"><div class="ah-nm">${c.name} <span class="yr">${c.year}</span></div><div class="ah-n">${ahIdx + 1} / ${list.length} · Gesamtwertung <b>${carRating(c.id)}</b>/100 · Klasse ${stockBadge(c.id)}</div><div class="ds">${c.desc}<br>Serienmotor: <b>${eng.name}</b> ${eng.full}</div>${btn}</div><div class="ah-bars">${bars(stockMeasure(c.id), state.cars.length ? ownMeasure() : null, c.starter ? starterExtra(c) : [])}</div>`;
}
$('ah-bar').addEventListener('click', (e) => {
  const bh = e.target.closest('button[data-act="buyhome"]');
  if (bh) {
    audio.start();
    const im = IMMO[mkIdx];
    if (ownsHome(im.id) || !spend(im.price)) return;
    (state.homes ||= ['start']).push(im.id); state.garages[immoGid(im)] = newGarage(); saveState(state); syncGarages(); audio.cash();
    toast(`${im.name} gehört dir! Steht jetzt als Garage auf der Karte.`, '#1abc9c'); renderUI(); return;
  }
  const b = e.target.closest('button[data-act="buycar"]'); if (!b) return;
  audio.start();
  const c = ahList()[ahIdx];
  if (!roomForCar() || !spend(carPrice(c.id))) return;
  state.cars.push(c.id); const g = parkCar(state, c.id, 'start'); switchCar(state, c.id); saveState(state); rebuildPlayerModel(); audio.cash();
  toast(`${c.name} gekauft! Steht in: ${g ? garName(g) : 'ohne Stellplatz'}`, '#b06bff'); renderUI();
});
$('ah-prev').addEventListener('click', () => (uiContext === 'makler' ? mkGo(-1) : ahGo(-1)));
$('ah-next').addEventListener('click', () => (uiContext === 'makler' ? mkGo(1) : ahGo(1)));
// Wischen: das Auto folgt dem Finger, loslassen über der Schwelle = nächstes/voriges Auto
(() => {
  const el = $('ah-swipe');
  let sx = null, id = null;
  let lx = 0;
  el.addEventListener('pointerdown', (e) => { sx = lx = e.clientX; id = e.pointerId; el.setPointerCapture?.(id); });
  el.addEventListener('pointermove', (e) => {
    if (sx == null || e.pointerId !== id || !interior) return;
    if (uiContext === 'makler') { interior.rotateImmo((e.clientX - lx) / window.innerWidth * 7); lx = e.clientX; return; } // Makler: Finger dreht das Modell
    interior.dragX = (e.clientX - sx) / window.innerWidth * 9;
  });
  const end = (e) => {
    if (sx == null || e.pointerId !== id) return;
    const dx = e.clientX - sx; sx = null;
    if (uiContext === 'makler') return;
    if (Math.abs(dx) > Math.min(70, window.innerWidth * 0.08)) ahGo(dx < 0 ? 1 : -1);
    else if (interior) interior.dragX = 0;
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  window.addEventListener('keydown', (e) => {
    if (mode !== 'interior' || (uiContext !== 'autohaus' && uiContext !== 'makler')) return;
    const go = uiContext === 'makler' ? mkGo : ahGo;
    if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
  });
})();

// ---------- Immobilienmakler: Modell auf dem Tisch, Pfeile = nächste Immobilie, Finger = drehen, Karte oben rechts ----------
let mkIdx = 0;
// Modell beim Makler = das echte Gebäude der Garage (Welt-Kacheln, grob, zwischengespeichert)
const mkModel = (im) => { const p = mkPlace(im); return p && p.room && NEUWELT && world.W ? { group: garage.modelOf(gidOf(p), p.room, world.W), room: p.room } : null; };
const mkPlace = (im) => world.places.find((p) => p.type === 'garage' && gidOf(p) === immoGid(im));
function mkGo(d) {
  mkIdx = (mkIdx + d + IMMO.length) % IMMO.length;
  interior.setImmo(IMMO[mkIdx].id, d, mkModel(IMMO[mkIdx])); audio.beep?.(520, 0.05);
  renderUI();
}
function renderMk() {
  const im = IMMO[mkIdx], own = ownsHome(im.id);
  const btn = own ? '<button class="cur" disabled>Gehört dir</button>' : `<button data-act="buyhome" ${!canAfford(im.price) ? 'disabled' : ''}>Kaufen · ${fmt(im.price)}</button>`;
  $('ah-bar').innerHTML = `<div class="ah-info"><div class="ah-nm">${im.name} <span class="yr">Baujahr ${im.year}</span></div><div class="ah-n">${mkIdx + 1} / ${IMMO.length} · ${im.area} · ${im.where}</div><div class="ds">${im.desc}</div>${btn}</div>`;
  drawMkMap(im);
}
// Stadtplan oben rechts: ungefähre Lage als Kreis
function drawMkMap(im) {
  const cv = $('mk-map'), p = mkPlace(im);
  const S = Math.max(64, Math.round((cv.clientWidth || 170) * (window.devicePixelRatio || 1)));
  if (cv.width !== S) { cv.width = S; cv.height = S; }
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(minimapBg, 0, 0, S, S);
  if (!p) return;
  const k = S / N, x = p.x * k, y = p.z * k, r = 70 * k + S * 0.04;
  ctx.fillStyle = 'rgba(26,188,156,0.45)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(2, S / 90); ctx.strokeStyle = '#000'; ctx.stroke();
  ctx.lineWidth = Math.max(1.5, S / 110); ctx.strokeStyle = '#48f0c8'; ctx.stroke();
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
  toast(`Geliefert! +${fmt(pay)}`, '#2ecc71'); begleiter.melde('geld');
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

// ---------- Polizei & Militär nach Sternen ----------
// 1 Stern: Streifenwagen. 2: dazu dicke Streifenwagen (Pickup). 3: dazu Hubschrauber.
// 4: SWAT-Transporter. 5: Militär (LKW mit Bord-MG, Kampfpanzer mit Kanone).
// Ab 2 Sternen steigen die Einsatzkräfte aus, sobald sie dich eingekesselt haben, und schießen.
// Stirbst du mit Fahndung, wachst du in der Garage auf: Bargeld weg, Bankgeld bleibt, Auto steht da.
const MAX_STARS = 5;
const policeStats = (() => {
  const s = computeStats({ ...defaultState() });
  return { ...s, body: 'limo', wheelR: undefined, wb: undefined, eff: 0.9, drag: 0.42, final: 3.9 * 1.17, mass: 1150, frontBias: 0.53, exhaust: null, scoop: false, torque: 270, maxRpm: 7000, muF: 1.12, muR: 1.1, ratios: [3.1, 2.1, 1.5, 1.15, 0.95], shiftTime: 0.15, rideHeight: 0.2, roll: 0.7 };
})();
const UNITS = {
  cop: { stats: policeStats, hp: 12, crew: 2, look: 'police', gun: 'pistole', dmg: 5, rate: 1.3, acc: 0.38, vmax: 99 },
  heavy: { stats: { ...policeStats, body: 'f150', mass: 2300, torque: 430, drag: 0.6 }, hp: 16, crew: 2, look: 'police', gun: 'schrot', dmg: 8, rate: 1.6, acc: 0.34, vmax: 99, hl: 2.5, hw: 1.0 },
  swat: { stats: { ...policeStats, body: 'van', mass: 3000, torque: 480, drag: 0.7 }, hp: 22, crew: 4, look: 'swat', gun: 'sturm', dmg: 6, rate: 0.55, acc: 0.42, vmax: 40, hl: 2.35, hw: 0.95 },
  army: { stats: { ...policeStats, mass: 9000, torque: 1500, drag: 1.2, muF: 1.25, muR: 1.25 }, hp: 30, crew: 2, look: 'army', gun: 'sturm', dmg: 7, rate: 0.6, acc: 0.42, vmax: 26, hl: ARMY.L / 2, hw: ARMY.W / 2 },
  tank: { stats: { ...policeStats, mass: 40000, torque: 7000, drag: 3, muF: 1.4, muR: 1.4 }, hp: 48, crew: 0, vmax: 15, hl: TANK.L / 2, hw: TANK.W / 2 },
};
const SQUAD = [[], ['cop'], ['cop', 'cop', 'heavy'], ['cop', 'cop', 'heavy'], ['cop', 'heavy', 'swat', 'swat'], ['heavy', 'swat', 'army', 'tank']];
let heli = null;
const officers = [];
const shells = [];
const shellGeo = new THREE.BoxGeometry(0.16, 0.16, 0.7), shellMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
// Figuren je Aussehen einmal bauen und dann klonen (Geometrie wird geteilt)
const lookCache = {};
function buildOfficer(look, gunId) {
  if (!lookCache[look]) lookCache[look] = buildPerson(LOOKS[look]);
  const g = lookCache[look].clone(true);
  const [, legL, legR, armL, armR] = g.children;
  g.userData = { parts: { legL, legR, armL, armR } };
  const gun = buildWeaponModel(gunId);
  gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  gun.position.set(0.06, -0.57 + gun.userData.L * (GRIP[gunId] ?? 0.3), -0.09);
  armR.add(gun);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function setWanted(n) {
  const before = game.wanted;
  game.wanted = clamp(n, 0, MAX_STARS);
  if (game.wanted > before) seenNow(); // wer die Polizei angreift, wird gesehen
  syncSquad();
  if (game.wanted > before && game.wanted >= 3) toast(['', '', '', '🚁 Polizei-Hubschrauber im Anflug!', '🛡 SWAT rückt aus!', '🪖 Militär im Einsatz!'][game.wanted], '#e74c3c');
}
function syncSquad() {
  const want = SQUAD[game.wanted] || [];
  const have = {};
  for (const p of police) have[p.kind] = (have[p.kind] || 0) + 1;
  const need = {};
  for (const k of want) need[k] = (need[k] || 0) + 1;
  for (const k of Object.keys(need)) for (let i = have[k] || 0; i < need[k]; i++) spawnUnit(k);
  // Einheiten, die auf dieser Stufe nicht mehr gebraucht werden, fahren weg (verschwinden außer Sicht)
  for (const p of police) if ((need[p.kind] || 0) <= 0) p.leaving = true;
  if (game.wanted >= 3 && !heli) spawnHeli();
}
function spawnPoint(minD = 45, maxD = 110, at = player) {
  for (let i = 0; i < 150; i++) {
    const c = spawnPool[Math.floor(Math.random() * spawnPool.length)];
    const d = Math.hypot(c.x - at.x, c.z - at.z);
    if (d > minD && d < maxD) return c;
  }
  return randomRoadPoint(at, 40);
}
// ---------- Sichtkontakt ----------
// Die Polizei kennt nur, was sie sieht: Gebäude, Gelände und Brücken unterbrechen die Sichtlinie,
// der Hubschrauber sieht nichts unter Autobahnauffahrten, Brücken und Tunneln. Ohne Sicht fährt sie
// zur letzten bekannten Position und sucht dort. Ganz nah (oder mit lautem Motor in der Nähe) merkt sie dich trotzdem.
const SIGHT_CAR = 110, SIGHT_FOOT = 60, SENSE_R = 14, HEAR_R = 45, HEAR_V = 10;
function sightLine(x0, y0, z0, x1, y1, z1) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2);
  for (let i = 1; i < n; i++) {
    const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = y0 + (y1 - y0) * k;
    if (fussAt(x, z, y + 0.3) > y) return false;
  }
  return true;
}
function seenNow() {
  const T = target();
  game.seen = true; game.lostT = 0;
  game.lastSeen = { x: T.x, z: T.z, y: targetY() };
}
// Suchradius um die letzte bekannte Position: wer unbemerkt rausfährt, ist entkommen
const searchR = () => 150 + 30 * game.wanted;
const loseT = () => 18 + 5 * game.wanted; // so lange ohne Sichtkontakt, dann gibt die Polizei auf
function updateSight(dt) {
  game.sightT = (game.sightT || 0) - dt;
  if (game.sightT > 0) { if (!game.seen) game.lostT += dt; return; }
  const step = 0.2 + game.sightT; game.sightT = 0.2;
  const T = target(), ty = targetY() + (game.foot ? 1.5 : 1.1);
  const v = Math.abs(T.speed || 0);
  const sees = (x, y, z, range) => {
    const d = Math.hypot(T.x - x, T.z - z);
    if (d < SENSE_R && Math.abs(ty - y) < 8) return true;
    if (d < HEAR_R && v > HEAR_V) return true;   // laut und schnell in der Nähe: Polizei hört/peilt dich
    return d < range && sightLine(x, y, z, T.x, ty, T.z);
  };
  let seen = !!(heli && heli.sees);
  for (const p of police) if (!seen && !p.leaving && sees(p.car.x, p.car.y + 1.5, p.car.z, SIGHT_CAR)) seen = true;
  for (const o of officers) if (!seen && !o.dead && sees(o.x, o.y + 1.6, o.z, SIGHT_FOOT)) seen = true;
  if (seen) seenNow(); else { game.seen = false; game.lostT += step; }
}
// Suchziel einer Einheit ohne Sichtkontakt: erst die letzte Position, dann Straßen ringsum abfahren
function searchTarget(p) {
  const L = game.lastSeen;
  if (!p.search || p.searchFrom !== L) { p.search = { x: L.x, z: L.z, ty: L.y, y: L.y, vx: 0, vy: 0, heading: 0, speed: 99 }; p.searchFrom = L; }
  if (Math.hypot(p.search.x - p.car.x, p.search.z - p.car.z) < 14) {
    const q = spawnPoint(15, 70, L);
    p.search = { x: q.x, z: q.z, ty: q.y, y: q.y, vx: 0, vy: 0, heading: 0, speed: 99 };
  }
  return p.search;
}
function spawnUnit(kind, ort = null) { // ort: genau dort einsetzen (Streife, die zum Verfolger wird)
  const U = UNITS[kind];
  const p = ort || spawnPoint(kind === 'tank' ? 60 : 45, kind === 'tank' ? 130 : 110);
  const car = new Car(U.stats, world);
  if (U.hl) { car.hl = U.hl; car.hw = U.hw; }
  car.reset(p.x, p.z, ort ? ort.heading : Math.atan2(player.x - p.x, player.z - p.z), p.y); if (ort) car.vx = ort.speed;
  let model;
  if (kind === 'tank') model = buildTankModel();
  else if (kind === 'army') model = buildArmyTruckModel();
  else model = buildCarModel(U.stats, { police: true, swat: kind === 'swat', res: 1 / 16 }); // nah: Auflösung wie das Spielerauto
  if (model.headlight) { model.headlight.visible = night; model.beam.visible = night; }
  city.add(model.group);
  const unit = { kind, U, car, model, hp: U.hp, hpMax: U.hp, stuck: 0, rev: 0, boxT: 0, fireT: 2 + Math.random() * 2, crew: [], out: false, gunner: null, mgT: 0, burst: 0 };
  if (kind === 'army') { // MG-Schütze schaut aus der Luke
    unit.gunner = buildOfficer('army', 'sturm');
    unit.gunner.position.copy(model.gunnerPos);
    model.body.add(unit.gunner);
  }
  police.push(unit);
  return unit;
}
function removeUnit(p) {
  city.remove(p.model.group);
  for (const o of p.crew) city.remove(o.mesh);
  p.crew.length = 0;
}
function spawnHeli() {
  const m = buildHeliModel();
  const a = Math.random() * Math.PI * 2;
  const x = player.x + Math.sin(a) * 180, z = player.z + Math.cos(a) * 180;
  heli = { m, x, z, y: GROUND + 45, h: a + Math.PI, vx: 0, vz: 0, fireT: 3, hp: 30, rot: 0, thumpT: 0, sees: false };
  m.group.position.set(x, heli.y, z);
  city.add(m.group);
}
function removeHeli(crash) {
  if (!heli) return;
  if (crash) {
    fx.blast(heli.x, heli.y - 2, heli.z, 0.7);
    audio.burst(1.6, 70, 0.8); audio.burst(0.6, 400, 0.5);
    toast('🚁 Hubschrauber abgeschossen!', '#ff7a12');
  }
  city.remove(heli.m.group);
  heli = null;
}
function clearPolice() {
  for (const p of police) removeUnit(p);
  police.length = 0;
  for (const o of officers) city.remove(o.mesh);
  officers.length = 0;
  for (const s of shells) city.remove(s.mesh);
  shells.length = 0;
  removeHeli(false);
  game.wanted = 0;
  game.seen = false; game.lostT = 0; game.lastSeen = null;
}
// Ziel der Einsatzkräfte: Figur zu Fuß oder das Auto
function target() { return game.foot ? footProxy() : player; }
function targetY() { return game.foot ? game.foot.y : player.y; }
// Sieht man den Spieler von oben? (Viadukt, Tunnel, Brücke darüber = Deckung vor dem Hubschrauber)
function coveredFromAbove(x, y, z) { return world.topAt(x, z, y + 40) > y + 3; }
// Schuss einer Einsatzkraft (oder des Hubschraubers / Bord-MGs) auf den Spieler
function enemyShot(x0, y0, z0, dmg, acc, vol = 1) {
  const T = target(), ty = targetY() + (game.foot ? 1.2 : 0.8);
  const d = Math.hypot(T.x - x0, T.z - z0);
  // Trefferchance sinkt mit Abstand und Tempo; im Auto schützt die Karosserie etwas
  const moving = game.foot ? 0 : Math.min(1, Math.abs(player.speed) / 30);
  const p = acc * clamp(1.25 - d / 40, 0.15, 1) * (1 - 0.6 * moving);
  const hit = Math.random() < p;
  const miss = hit ? 0 : 1.2 + Math.random() * 1.5;
  const ma = Math.random() * Math.PI * 2;
  fx.tracer(x0, y0, z0, T.x + Math.cos(ma) * miss, ty + (Math.random() - 0.5) * miss * 0.5, T.z + Math.sin(ma) * miss);
  const fp = game.foot || player;
  const v = Math.max(0, 1 - Math.hypot(x0 - fp.x, z0 - fp.z) / 120) * vol;
  audio.burst(0.05, 2400, 0.22 * v); audio.burst(0.1, 240, 0.28 * v);
  if (hit) {
    if (!game.foot) { fx.spark(T.x + (Math.random() - 0.5) * 1.5, ty, T.z + (Math.random() - 0.5) * 1.5); audio.beep(1600, 0.03, 0.06, 'square'); }
    hurt(Math.round(dmg * (game.foot ? 1 : 0.6)), 'erschossen');
  }
}
// Einsatzkräfte aussteigen lassen: links und rechts neben dem Fahrzeug
function deployCrew(p) {
  const c = p.car, s = Math.sin(c.heading), co = Math.cos(c.heading);
  for (let i = 0; i < p.U.crew; i++) {
    const side = i % 2 ? 1 : -1, back = Math.floor(i / 2) * 1.6 - 0.4;
    const x = c.x + co * side * ((p.U.hw || 0.95) + 0.6) - s * back, z = c.z - s * side * ((p.U.hw || 0.95) + 0.6) - co * back;
    if (footBlocked(x, z, c.y) || inVehicle(x, z, c.y)) continue;
    const mesh = buildOfficer(p.U.look, p.U.gun);
    const o = { unit: p, mesh, x, z, y: fussAt(x, z, c.y + 0.5), h: c.heading, hp: p.kind === 'swat' || p.kind === 'army' ? 4 : 2, fireT: 0.6 + Math.random() * 1.2, dead: 0, back: false, t: Math.random() * 5 };
    mesh.position.set(o.x, o.y, o.z);
    city.add(mesh);
    p.crew.push(o); officers.push(o);
  }
  p.out = p.crew.length > 0;
  if (p.out) audio.beep(300, 0.06, 0.05, 'square'); // Türen
}
// Steht dort ein Fahrzeug (Verkehr, Polizei, Spielerauto)? Einsatzkräfte laufen drumherum
function inVehicle(x, z, y) {
  const hit = (c, hl, hw) => {
    if (Math.abs(c.y - y) > 2.5 || Math.abs(c.x - x) > 6 || Math.abs(c.z - z) > 6) return false;
    const s = Math.sin(c.heading), co = Math.cos(c.heading), dx = x - c.x, dz = z - c.z;
    return Math.abs(dx * s + dz * co) < hl + 0.3 && Math.abs(dx * co - dz * s) < hw + 0.3;
  };
  if (!game.foot && hit(player, 2.3, 0.95)) return true;
  for (const q of police) if (hit(q.car, q.car.hl || 2.3, q.car.hw || 0.95)) return true;
  for (const c of traffic.cars) if (!c.hidden && hit(c, c.hl || (c.kind === 'tanker' || c.kind === 'truck' ? 4.8 : 2.3), c.hw || (c.kind === 'tanker' || c.kind === 'truck' ? 1.25 : 0.95))) return true;
  return false;
}
function officerDown(o) {
  if (o.dead) return;
  o.dead = 0.001;
  policeShot();
}
function updateOfficers(dt) {
  const T = target();
  for (let i = officers.length - 1; i >= 0; i--) {
    const o = officers[i], P = o.mesh.userData.parts;
    o.t += dt;
    if (o.dead) { // umfallen, liegen bleiben, verschwinden
      o.dead += dt;
      o.mesh.rotation.x = -Math.min(1, o.dead * 2.5) * Math.PI / 2;
      if (o.dead > 6) { city.remove(o.mesh); officers.splice(i, 1); const k = o.unit.crew.indexOf(o); if (k >= 0) o.unit.crew.splice(k, 1); }
      continue;
    }
    // überfahren?
    if (!game.foot && Math.abs(player.y - o.y) < 2 && Math.hypot(player.x - o.x, player.z - o.z) < 1.7 && Math.abs(player.speed) > 4) { officerDown(o); audio.burst(0.15, 160, 0.4); continue; }
    const c = o.unit.car;
    const dT = Math.hypot(T.x - o.x, T.z - o.z);
    let gx, gz, run = false;
    if (!game.seen && o.unit.U.crew) o.back = true;
    if (o.back) { gx = c.x; gz = c.z; run = true; }
    else if (dT > 11) { gx = T.x; gz = T.z; run = true; }          // näher ran
    else if (dT < 5) { gx = o.x + (o.x - T.x); gz = o.z + (o.z - T.z); } // Abstand halten
    let moving = false;
    if (gx !== undefined) {
      const a = Math.atan2(gx - o.x, gz - o.z), v = (run ? 4.2 : 2) * dt;
      const nx = o.x + Math.sin(a) * v, nz = o.z + Math.cos(a) * v;
      if (!footBlocked(nx, nz, o.y) && (o.back || !inVehicle(nx, nz, o.y))) { o.x = nx; o.z = nz; o.y = fussAt(nx, nz, o.y + 0.6); moving = true; }
      o.h = o.back ? a : Math.atan2(T.x - o.x, T.z - o.z);
    } else o.h = Math.atan2(T.x - o.x, T.z - o.z);
    if (o.back && Math.hypot(c.x - o.x, c.z - o.z) < 1.8) { // eingestiegen
      city.remove(o.mesh); officers.splice(i, 1); o.unit.crew.splice(o.unit.crew.indexOf(o), 1);
      continue;
    }
    o.mesh.position.set(o.x, o.y, o.z);
    o.mesh.rotation.set(0, o.h, 0);
    const a = moving ? Math.sin(o.t * (run ? 11 : 8)) * 0.6 : 0;
    P.legL.rotation.x = a; P.legR.rotation.x = -a;
    if (o.back || run) { P.armL.rotation.x = -a * 0.8; P.armR.rotation.x = a * 0.8; P.armL.rotation.z = 0; }
    else { // Anschlag: Waffe nach vorn
      const two = o.unit.U.gun !== 'pistole';
      P.armR.rotation.x = -1.45; P.armL.rotation.x = two ? -1.25 : -0.2; P.armL.rotation.z = two ? -0.35 : 0;
      o.fireT -= dt;
      if (o.fireT <= 0 && dT < 35 && game.wanted >= 2 && game.seen) {
        o.fireT = o.unit.U.rate * (0.8 + Math.random() * 0.5);
        const s = Math.sin(o.h), co = Math.cos(o.h);
        enemyShot(o.x + s * 0.75 + co * 0.2, o.y + 1.35, o.z + co * 0.75 - s * 0.2, o.unit.U.dmg, o.unit.U.acc);
      }
    }
  }
}
function updateHeli(dt, t) {
  if (!heli) return;
  const H = heli, T = target(), ty = targetY();
  // Schwebepunkt: schräg hinter dem Ziel, 22 m über dem höchsten Punkt darunter.
  // Ohne Sichtkontakt kreist er suchend in weitem Bogen um die letzte bekannte Position.
  const L = !game.seen && game.lastSeen ? game.lastSeen : T;
  const off = t * (L === T ? 0.25 : 0.18), rr = L === T ? 16 : 45;
  const hx = L.x + Math.sin(off) * rr, hz = L.z + Math.cos(off) * rr;
  const ground = Math.max(world.topAt(H.x, H.z, 200), world.topAt(hx, hz, 200), ty);
  const hy = ground + 22;
  const dx = hx - H.x, dz = hz - H.z, dist = Math.hypot(dx, dz);
  const vmax = 34, want = Math.min(vmax, dist * 0.9);
  const ax = dist > 0.1 ? dx / dist * want - H.vx : -H.vx, az = dist > 0.1 ? dz / dist * want - H.vz : -H.vz;
  const k = Math.min(1, dt * 1.6);
  H.vx += ax * k; H.vz += az * k;
  H.x += H.vx * dt; H.z += H.vz * dt;
  H.y += (hy - H.y) * Math.min(1, dt * 1.2);
  const face = L === T ? Math.atan2(T.x - H.x, T.z - H.z) : Math.atan2(H.vx, H.vz);
  H.h += wrapAngle(face - H.h) * Math.min(1, dt * 1.5);
  const m = H.m;
  m.group.position.set(H.x, H.y, H.z);
  m.group.rotation.set(0, H.h, 0);
  // Neigung in Flugrichtung
  const fwd = H.vx * Math.sin(H.h) + H.vz * Math.cos(H.h), side = H.vx * Math.cos(H.h) - H.vz * Math.sin(H.h);
  m.body.rotation.set(clamp(fwd * 0.012, -0.3, 0.3), 0, clamp(-side * 0.012, -0.25, 0.25));
  H.rot += dt * 42; m.rotor.rotation.y = H.rot; m.tail.rotation.x = H.rot * 1.7;
  // Sicht auf den Spieler
  const dT = Math.hypot(T.x - H.x, T.z - H.z);
  H.losT = (H.losT || 0) - dt;
  if (H.losT <= 0) { H.losT = 0.25; H.sees = dT < 140 && !coveredFromAbove(T.x, ty, T.z) && sightLine(H.x, H.y - 1, H.z, T.x, ty + 1, T.z); }
  // Suchscheinwerfer nachts (ohne Sicht: tastet den Boden unter sich ab)
  m.cone.visible = night;
  if (m.cone.visible) {
    const sp = new THREE.Vector3(H.x, H.y + 0.2, H.z);
    const tp = H.sees ? new THREE.Vector3(T.x, ty, T.z) : new THREE.Vector3(H.x + Math.sin(t * 0.9) * 10, world.topAt(H.x, H.z, H.y - 2), H.z + Math.cos(t * 1.3) * 10);
    const L = sp.distanceTo(tp);
    m.group.worldToLocal(sp); m.group.worldToLocal(tp);
    m.cone.position.copy(sp);
    m.cone.scale.set(L / 22, L, L / 22);
    m.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tp.sub(sp).normalize());
  }
  // Rotor-Wummern (leiser mit Abstand)
  const fp = game.foot || player;
  const v = Math.max(0, 1 - Math.hypot(H.x - fp.x, H.z - fp.z, H.y - fp.y) / 160);
  H.thumpT -= dt;
  if (H.thumpT <= 0 && v > 0.02) { H.thumpT = 0.085; audio.burst(0.07, 85, 0.22 * v); }
  // Schütze in der offenen Tür
  H.fireT -= dt;
  if (H.fireT <= 0 && H.sees && dT < 70 && game.wanted >= 3) {
    H.fireT = 1.8 + Math.random();
    enemyShot(H.x, H.y + 0.8, H.z, 4, 0.3, 0.8);
  }
}
// Panzergranate: fliegt gerade, explodiert an Wand, Boden, Fahrzeug oder neben dem Spieler
function fireShell(p) {
  const m = p.model, c = p.car;
  const yaw = c.heading + m.turret.rotation.y;
  const s = Math.sin(yaw), co = Math.cos(yaw);
  const mz = m.muzzle - 6 * VOXR;
  const y = c.y + 26 * VOXR + 6 * VOXR;
  const x = c.x + s * (mz - 6 * VOXR), z = c.z + co * (mz - 6 * VOXR);
  const mesh = new THREE.Mesh(shellGeo, shellMat);
  mesh.position.set(x, y, z); mesh.rotation.y = yaw;
  city.add(mesh);
  shells.push({ x, y, z, vx: s * 75, vz: co * 75, life: 1.8, mesh });
  fx.spark(x, y, z, true); fx.spark(x, y, z, true);
  const fp = game.foot || player;
  const v = Math.max(0.1, 1 - Math.hypot(x - fp.x, z - fp.z) / 220);
  audio.burst(0.9, 60, 0.9 * v); audio.burst(0.25, 900, 0.4 * v);
  camState.shake = Math.min(1, Math.max(camState.shake, 0.8 - Math.hypot(x - fp.x, z - fp.z) / 120));
  c.vx -= 0.5; // Rückstoß
}
function shellBoom(x, y, z) {
  fx.blast(x, y - 1, z, 0.45);
  fx.burning.pop(); // Granate: kein Dauerfeuer am Einschlag
  const fp = game.foot || player;
  const d = Math.hypot(x - fp.x, z - fp.z);
  const v = Math.max(0.1, 1 - d / 200);
  audio.burst(1.3, 75, 0.9 * v); audio.burst(0.4, 500, 0.45 * v);
  camState.shake = Math.min(1, Math.max(camState.shake, 1 - d / 50));
  traffic.shockwave(x, y, z, 10, 15000, 6, null, true);
  if (!game.foot) { const k = blastCar(player, x, y, z, 9); if (k > 0) { hurt(Math.round(15 + 55 * k), 'Panzergranate'); endDrift(true); } }
  footBlast(x, z, 7);
}
function updateShells(dt) {
  const T = target(), ty = targetY();
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i];
    const steps = 4;
    let boom = false;
    for (let k = 0; k < steps && !boom; k++) {
      s.x += s.vx * dt / steps; s.z += s.vz * dt / steps;
      if (world.topAt(s.x, s.z, s.y + 0.3) > s.y) boom = true;
      else if (Math.hypot(s.x - T.x, s.z - T.z) < 2.2 && Math.abs(ty - s.y) < 3) boom = true;
      else if (traffic.raycast(s.x, s.y, s.z, s.vx / 75, s.vz / 75, 0.6)) boom = true;
    }
    s.life -= dt;
    if (boom || s.life <= 0) { shellBoom(s.x, s.y, s.z); city.remove(s.mesh); shells.splice(i, 1); continue; }
    s.mesh.position.set(s.x, s.y, s.z);
  }
}
const VOXR = 1 / 16;
// Anhalten: Bremse nur in Fahrt (im Stand hieße Bremse „rückwärts“), dann Handbremse
function halt(c) { return c.speed > 0.8 ? { throttle: 0, brake: 1, handbrake: false, steer: 0 } : { throttle: 0, brake: 0, handbrake: true, steer: 0 }; }
function driveUnit(p, dt, T) {
  const c = p.car;
  const lead = 0.5;
  const tx = T.x + (T.vx * Math.sin(T.heading) + T.vy * Math.cos(T.heading)) * lead;
  const tz = T.z + (T.vx * Math.cos(T.heading) - T.vy * Math.sin(T.heading)) * lead;
  let dist = Math.hypot(T.x - c.x, T.z - c.z);
  // Weiter weg: über das Straßennetz fahren (Route jede Sekunde neu, Einheiten versetzt), nah: direkt drauf zu
  let gx = tx, gz = tz;
  if (!p.leaving && dist > 25) {
    p.navT = (p.navT ?? Math.random()) - dt;
    if (p.navT <= 0 || !p.route) { p.navT = 1 + Math.random() * 0.3; p.route = nav.route(c.x, c.z, T.x, T.z, c.y, T.ty ?? targetY()); p.ri = 0; }
    const R = p.route;
    if (R && R.length > 1) {
      while (p.ri < R.length - 1 && Math.hypot(R[p.ri].x - c.x, R[p.ri].z - c.z) < 9) p.ri++;
      gx = R[p.ri].x; gz = R[p.ri].z;
    }
  } else p.route = null;
  // Wer abzieht, fährt vom Spieler weg
  const desired = p.leaving ? Math.atan2(c.x - T.x, c.z - T.z) : Math.atan2(gx - c.x, gz - c.z);
  const diff = wrapAngle(desired - c.heading);
  let inp = { throttle: 1, brake: 0, handbrake: false, steer: clamp(-diff * 2.2, -1, 1) };
  if (Math.abs(diff) > 1.8) inp.throttle = 0.6;
  if (Math.abs(diff) > 1.2 && c.speed > 18 && p.kind !== 'tank' && p.kind !== 'army') inp.handbrake = true;
  if (!p.leaving && !T.ty && dist < 9 + c.speed * c.speed / 12 && Math.abs(T.speed || 0) < 5) inp = halt(c); // einkesseln: anhalten statt rammen
  if (!p.leaving && p.kind === 'tank' && dist < 28) inp = halt(c); // Panzer hält Abstand und schießt
  if (c.speed > p.U.vmax || (p.route && Math.abs(diff) > 0.5 && c.speed > 14)) inp.throttle = 0;
  // Verdacht (Lieferung): nur langsam mit Abstand hinterherfahren, nicht jagen
  if (p.folgt) { const soll = dist < 13 ? 0 : Math.min(38, Math.abs(T.speed || 0) + (dist - 20) * 0.3, Math.abs(diff) > 0.6 ? 6 : 99); inp.handbrake = false;
    p.wegT = (p.wegT || 0) + dt; if (p.wegT > 1.5) { p.wegT = 0; if (soll > 4 && p.wegP && p.rev <= 0 && Math.hypot(p.wegP[0] - c.x, p.wegP[1] - c.z) < 2) p.rev = 1.2; p.wegP = [c.x, c.z]; } // hängt fest
    if (c.speed > soll) { inp.throttle = 0; if (c.speed > soll + 2) inp.brake = 0.6; } if (dist < 13 && c.speed < 1) inp = halt(c); }
  if (p.out || p.crew.length) inp = halt(c);   // Besatzung draußen: Fahrzeug steht
  // feststecken -> zurücksetzen
  else {
    if (c.speed < 1.5 && p.rev <= 0 && !(p.folgt && dist < 20)) p.stuck += dt; else p.stuck = 0;
    if (p.stuck > 1.2) { p.rev = 1.2; p.stuck = 0; }
    if (p.rev > 0) { p.rev -= dt; inp = { throttle: 0, brake: 1, handbrake: false, steer: clamp(diff * 2, -1, 1) }; }
  }
  c.update(dt, inp);
  return dist;
}
function updatePolice(dt, t) {
  if (game.deathWhy) { const w = game.deathWhy; game.deathWhy = null; killedInChase(w); return; }
  const T = target();
  if (game.wanted > 0) updateSight(dt);
  for (let i = police.length - 1; i >= 0; i--) {
    const p = police[i], c = p.car;
    const G = game.seen || p.leaving || !game.lastSeen ? T : searchTarget(p); // ohne Sicht: suchen statt jagen
    const dist = driveUnit(p, dt, G);
    if (p.leaving && dist > 120) { removeUnit(p); police.splice(i, 1); continue; }
    if (!p.out && (dist > 150 || c.inWater)) {
      const r = spawnPoint(50, 100, G);
      c.reset(r.x, r.z, Math.atan2(G.x - r.x, G.z - r.z), r.y);
    }
    c.syncModel(p.model);
    if (p.model.lightbar) { const on = Math.floor(t * 6) % 2 === 0, ruhig = p.folgt || game.wanted === 0; p.model.lightbar.blue.visible = on || ruhig; p.model.lightbar.red.visible = !on || ruhig; }
    if (p.leaving) continue;
    // Einkesseln -> aussteigen (ab 2 Sternen; bei 1 Stern wird festgenommen)
    if (p.U.crew && game.wanted >= 2 && !p.out && game.seen) {
      const boxed = dist < 16 && Math.abs(c.speed) < 2.5 && Math.abs(T.speed || 0) < 4;
      p.boxT = boxed ? p.boxT + dt : 0;
      if (p.boxT > 0.7) deployCrew(p);
    }
    if (p.out) {
      if (dist > 30) for (const o of p.crew) o.back = true;          // Spieler weg: zurück ins Auto
      if (!p.crew.length) { p.out = false; p.boxT = 0; }
    }
    // Panzer: Turm dreht zum Ziel, feuert alle paar Sekunden
    if (p.kind === 'tank') {
      const m = p.model;
      const want = wrapAngle(Math.atan2(T.x - c.x, T.z - c.z) - c.heading);
      const d = wrapAngle(want - m.turret.rotation.y);
      m.turret.rotation.y += clamp(d, -0.9 * dt, 0.9 * dt);
      m.gun.rotation.x = -clamp((targetY() - c.y - 1.5) / Math.max(10, dist), -0.15, 0.3);
      p.fireT -= dt;
      if (p.fireT <= 0 && game.seen && Math.abs(d) < 0.06 && dist < 95 && dist > 9) { p.fireT = 5 + Math.random() * 2; fireShell(p); }
    }
    // Militär-LKW: Bord-MG schießt Feuerstöße
    if (p.kind === 'army') {
      const m = p.model;
      const want = wrapAngle(Math.atan2(T.x - c.x, T.z - c.z) - c.heading);
      m.mg.rotation.y += clamp(wrapAngle(want - m.mg.rotation.y), -2 * dt, 2 * dt);
      p.gunner.rotation.y = m.mg.rotation.y;
      animatePerson(p.gunner, t, false);
      p.gunner.userData.parts.armR.rotation.x = -1.4; p.gunner.userData.parts.armL.rotation.x = -1.4;
      p.mgT -= dt;
      if (p.mgT <= 0 && game.seen && dist < 60) {
        if (p.burst <= 0) p.burst = 8;
        p.burst--; p.mgT = p.burst > 0 ? 0.11 : 2.2;
        const yaw = c.heading + m.mg.rotation.y;
        enemyShot(c.x + Math.sin(yaw) * 1.5, c.y + 3.2, c.z + Math.cos(yaw) * 1.5 + 0, 3, 0.22, 1.1);
      }
    }
  }
  updateOfficers(dt);
  updateHeli(dt, t);
  updateShells(dt);
  // Fahndung: entkommen (aus dem Suchradius raus oder lange ungesehen), festnehmen.
  // Die Stufe steigt nur, wenn man die Polizei beschädigt – nicht mit der Zeit.
  if (game.wanted > 0) {
    const L = game.lastSeen;
    const out = !game.seen && L && Math.hypot(T.x - L.x, T.z - L.z) > searchR();
    if (out || (!game.seen && game.lostT > loseT())) {
      clearPolice(); begleiter.melde('entkommen'); lief.entkommen(); toast(out ? 'Entkommen! Aus dem Suchgebiet raus' : 'Abgehängt! Die Polizei gibt die Suche auf', '#2ecc71');
      state.rep = clamp(state.rep - 2, -100, 100); saveState(state); return;
    }
    if (game.wanted === 1) {
      const close = police.some((p) => Math.hypot(p.car.x - T.x, p.car.z - T.z) < 7);
      if (close && Math.abs(T.speed || 0) < 2.5) game.bustT += dt; else game.bustT = Math.max(0, game.bustT - dt);
      if (game.bustT > 2 * stats.tough) busted();
    } else game.bustT = 0;
  }
}
function playerCar() { return player; }
function busted() {
  const fine = state.infinite ? 0 : Math.round(state.money * 0.3);
  state.money -= fine;
  state.rep = clamp(state.rep - 4, -100, 100);
  if (game.job) { removeMarker(game.job.marker); game.job = null; }
  clearPolice();
  game.bustT = 0;
  saveState(state);
  begleiter.melde('verhaftet'); lief.geschnappt();
  toast(`Festgenommen! Strafe ${fmt(fine)}`, '#e74c3c');
  audio.burst(0.6, 200, 0.4);
}
// Tod während einer Fahndung: Neustart in der Garage, Bargeld weg (Bank bleibt), Auto steht in der Garage
function killedInChase(why) {
  const lost = state.infinite ? 0 : state.money;
  state.money -= lost;
  state.rep = clamp(state.rep - 3, -100, 100);
  if (game.job) { removeMarker(game.job.marker); game.job = null; }
  saveState(state);
  game.hp = 100;
  enterGarage(true);
  audio.burst(0.8, 90, 0.5);
  setTimeout(() => toast(`☠ ${why === 'erschossen' ? 'Erschossen' : 'Gestorben'}! Du wachst in der Garage auf. Bargeld verloren: ${fmt(lost)} (Bank sicher)`, '#e74c3c'), 60);
}
function worldVel(c) {
  const s = Math.sin(c.heading), co = Math.cos(c.heading);
  return { x: c.vx * s + c.vy * co, z: c.vx * co - c.vy * s };
}
function carCollisions() {
  const cars = [player, ...police.map((p) => p.car), ...(races ? races.cars() : [])];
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
      const pv = a === player ? vax * ct.nx + vaz * ct.nz : -(vbx * ct.nx + vbz * ct.nz); // Tempo des Spielers auf das andere Auto zu
    }
  }
}

// ---------- Autotransporter: Rampe hoch, vorn abspringen, Sprungpunkte ----------
// Auf dem Deck zählt die Fahrt relativ zum LKW (Auto wird mitgenommen). Beim Auffahren wird
// die LKW-Geschwindigkeit abgezogen, beim Verlassen wieder dazugegeben (Impuls bleibt).
// Vorn verlässt man die Schanze schräg nach oben. Punkte je nach Weite und Flugzeit.
const rideSurf = (x, z, y) => (traffic ? traffic.surfaceAt(x, z, y) : -Infinity);
function addWorldVel(c, wx, wz) {
  const s = Math.sin(c.heading), co = Math.cos(c.heading);
  c.vx += wx * s + wz * co; c.vy += wx * co - wz * s;
}
function updateRide(dt) {
  const T = !game.foot && player.onSurf ? traffic.surfHit : null;
  const was = game.onTruck;
  if (T === was) { if (game.jump && T) endJump(); return; }
  if (was && Math.hypot(player.x - was.x, player.z - was.z) > 12) { game.onTruck = player.onTruck = null; return; } // weggesetzt (Garage, Rennen)
  if (was) {
    const v = traffic.velOf(was);
    // Absprung vorn über die Schanze: Tempo entlang des LKW mal Steigung nach oben
    const { f } = traffic.local(was, player.x, player.z);
    const w = worldVel(player);
    const along = w.x * Math.sin(was.heading) + w.z * Math.cos(was.heading);
    if (f > 6.5 && along > 2) player.vY = Math.max(player.vY, along * CARRIER_KICK);
    addWorldVel(player, v.x, v.z);
    game.jump = { x: player.x, z: player.z, y: player.y, t: 0, ground: 0, maxH: 0, from: was };
  }
  if (T) {
    const v = traffic.velOf(T);
    addWorldVel(player, -v.x, -v.z);
    if (game.jump) endJump();
  }
  game.onTruck = T; player.onTruck = T;
}
function updateJump(dt) {
  const J = game.jump;
  if (!J) return;
  if (player.airborne) {
    J.t += dt; J.ground = 0;
    J.maxH = Math.max(J.maxH, player.y - world.topAt(player.x, player.z, player.y));
    if (J.t > 0.3 && !game.driftActive) {
      const d = Math.hypot(player.x - J.x, player.z - J.z);
      $('drift').classList.remove('hidden');
      $('drift').style.transform = '';
      $('drift').innerHTML = `${Math.round(d)} m<small>SPRUNG · ${J.t.toFixed(1).replace('.', ',')} s</small>`;
    }
  } else {
    J.ground += dt;
    if (J.t === 0 && J.ground > 0.4) { game.jump = null; return; } // nur runtergerollt
    if (J.t > 0 && J.ground > 0.12) endJump();
  }
}
function endJump(cancel = false) {
  const J = game.jump;
  game.jump = null;
  if (!J) return;
  if (!game.driftActive) $('drift').classList.add('hidden');
  if (cancel || J.t < 0.5) return;
  const dist = Math.hypot(player.x - J.x, player.z - J.z);
  if (player.impact > 14) { toast('Bruchlandung! Keine Sprungpunkte', '#e67e22'); return; }
  const pts = Math.round(dist * 10 + J.t * 120 + J.maxH * 15);
  const pay = Math.floor(pts / 5);
  if (!state.infinite) state.money += pay;
  state.bestJump = Math.max(state.bestJump || 0, Math.round(dist));
  saveState(state);
  const rating = pts > 1500 ? 'MONSTER-SPRUNG!' : pts > 900 ? 'RIESENSPRUNG!' : pts > 500 ? 'STARKER SPRUNG!' : 'SPRUNG!';
  toast(`${rating} ${Math.round(dist)} m · ${J.t.toFixed(1).replace('.', ',')} s  +${pts} Punkte → +${fmt(pay)}`, '#ffb627');
  if (pts > 500) audio.cash();
  if (pts > 700) begleiter.melde('sprung');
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
    if (sc > 4000) begleiter.melde('drift');
  }
  game.drift = 0; game.driftCombo = 1; game.driftActive = false;
  $('drift').classList.add('hidden');
}
function updateDrift(dt) {
  if (races && races.drifting) { if (game.driftActive) { game.drift = 0; endDrift(); } return; } // Drift-Wertung zählt selbst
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
// Autoansichten (Knopf links oben / Taste V): hinten nah, hinten hoch, Innen (Auto ausgeblendet), Seite links hinten
const CAR_VIEWS = [
  { n: 'Hinten nah', d: 6.2, h: 2.2, ahead: 5, ly: 1.0, fov: 62 },
  { n: 'Hinten hoch', d: 11, h: 7.5, ahead: 3.5, ly: 0.6, fov: 58 },
  { n: 'Innen', inside: true },
  { n: 'Seite', side: true },
];
function nextCarView() {
  state.carView = ((state.carView ?? 0) + 1) % CAR_VIEWS.length; saveState(state);
  toast('Kamera: ' + CAR_VIEWS[state.carView].n, '#9fd3ff');
}
// Auto für die Kamera ausblenden (Ebene 1 sieht die Kamera nicht; Lichter bleiben an)
function setCarHidden(h) {
  if (!playerModel || !!playerModel.camHidden === h) return;
  playerModel.camHidden = h;
  playerModel.group.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) o.layers.set(h ? 1 : 0); });
}
// Maße des Autos inkl. Bodykit (lokal, +z vorn, +x links), einmal pro Modell
function carBox() {
  if (!playerModel.camBox) {
    const g = playerModel.group, p = g.position.clone(), r = g.rotation.clone();
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    playerModel.camBox = new THREE.Box3().setFromObject(playerModel.body);
    g.position.copy(p); g.rotation.copy(r); g.updateMatrixWorld(true);
  }
  return playerModel.camBox;
}
const camState = { init: false, yaw: 0, pitch: 0.45, dragT: 0, pos: new THREE.Vector3(), shake: 0 };
// Kamera zu Fuß: kreist um die Figur. Wischen auf dem Bildschirm (oder Maus ziehen) dreht sie
// waagrecht (yaw) und senkrecht (pitch); Abstand nach Kamerastufe bzw. Mausrad
const FOOT_DIST = [4.8, 7, 11];
const PITCH_MIN = -0.25, PITCH_MAX = 1.35;
{
  const drags = new Map();
  $('game').addEventListener('pointerdown', (e) => {
    if (mode !== 'city' || !game.foot) return;
    drags.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { $('game').setPointerCapture(e.pointerId); } catch {}
  });
  $('game').addEventListener('pointermove', (e) => {
    const d = drags.get(e.pointerId);
    if (!d || !game.foot) return;
    const sens = 5.5 / Math.max(window.innerWidth, 400);
    camState.yaw -= (e.clientX - d.x) * sens;
    if (game.foot.aimT > 0 && !game.scope) game.foot.h -= (e.clientX - d.x) * sens; // beim Zielen dreht sich die Figur mit
    camState.pitch = clamp(camState.pitch + (e.clientY - d.y) * sens, PITCH_MIN, PITCH_MAX);
    d.x = e.clientX; d.y = e.clientY; camState.dragT = 4;
  });
  const up = (e) => drags.delete(e.pointerId);
  $('game').addEventListener('pointerup', up); $('game').addEventListener('pointercancel', up);
  $('game').addEventListener('wheel', (e) => { if (!game.foot) return; e.preventDefault(); camState.footDist = clamp((camState.footDist ?? FOOT_DIST[state.cam ?? 1]) * (e.deltaY > 0 ? 1.12 : 0.89), 2.5, 16); }, { passive: false });
}
function updateFootCamera(dt) {
  setCarHidden(false);
  const f = game.foot;
  if (game.scope) {
    const yw = camState.yaw, sp = camState.scopePitch || 0;
    const eye = new THREE.Vector3(f.x + Math.sin(yw) * 0.3, f.y + 1.6, f.z + Math.cos(yw) * 0.3);
    camState.pos.copy(eye); camera.position.copy(eye);
    camera.lookAt(eye.x + Math.sin(yw) * Math.cos(sp) * 10, eye.y + Math.sin(sp) * 10, eye.z + Math.cos(yw) * Math.cos(sp) * 10);
    const fov = 60 / game.scope;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    sun.position.set(f.x + SUN_DIR.x * 90, f.y + SUN_DIR.y * 90, f.z + SUN_DIR.z * 90);
    sun.target.position.set(f.x, f.y, f.z);
    return;
  }
  camState.dragT -= dt;
  if (f.aimT > 0) camState.yaw += wrapAngle(f.h - camState.yaw) * Math.min(1, dt * 14); // beim Zielen/Schießen fest von hinten
  const dist = camState.footDist ?? FOOT_DIST[state.cam ?? 1] ?? 7, p = camState.pitch;
  const head = f.y + 1.5;
  const target = new THREE.Vector3(f.x - Math.sin(camState.yaw) * Math.cos(p) * dist, head + Math.sin(p) * dist, f.z - Math.cos(camState.yaw) * Math.cos(p) * dist);
  if (world.kameraMax) target.y = Math.min(target.y, world.kameraMax(f.x, f.z));   // im Café: durch die Tür schauen statt über das Dach
  const base = new THREE.Vector3(f.x, head, f.z);
  for (let k = 1; k <= 12; k++) {
    const q = k / 12, px = base.x + (target.x - base.x) * q, pz = base.z + (target.z - base.z) * q, py = base.y + (target.y - base.y) * q;
    if (fussAt(px, pz, py) > py - 0.4) { target.lerpVectors(base, target, Math.max(0.15, (k - 1.5) / 12)); break; }
  }
  const gTop = fussAt(target.x, target.z, target.y);
  if (target.y < gTop + 0.3) target.y = gTop + 0.3; // nicht unter den Boden
  camState.pos.lerp(target, Math.min(1, dt * 12));
  camera.position.copy(camState.pos);
  if (camState.shake > 0) {
    camState.shake = Math.max(0, camState.shake - dt * 2.5);
    camera.position.x += (Math.random() - 0.5) * camState.shake * 0.6;
    camera.position.y += (Math.random() - 0.5) * camState.shake * 0.6;
  }
  // Blickpunkt etwas vor der Figur; beim Blick nach oben hebt er sich mit
  const ahead = 2.5 * Math.cos(p);
  camera.lookAt(f.x + Math.sin(camState.yaw) * ahead, head - 0.2 - Math.min(0, p) * 4, f.z + Math.cos(camState.yaw) * ahead);
  if (Math.abs(camera.fov - 60) > 0.1) { camera.fov += (60 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(f.x + SUN_DIR.x * 90, f.y + SUN_DIR.y * 90, f.z + SUN_DIR.z * 90);
  sun.target.position.set(f.x, f.y, f.z);
}
// Feste Kameras am Auto: Innen (vorn im Auto, Auto unsichtbar) und Seite (links hinten, Auto im rechten Drittel)
function fixedCarCamera(view, sp, dt) {
  const b = carBox();
  const h = player.heading, sn = Math.sin(h), cs = Math.cos(h);
  const toW = (lx, ly, lz) => new THREE.Vector3(player.x + lx * cs + lz * sn, player.y + ly, player.z - lx * sn + lz * cs);
  const L = b.max.z - b.min.z;
  let eye, look, fov;
  if (view.inside) {
    const ey = b.min.y + (b.max.y - b.min.y) * 0.8;
    eye = toW(0, ey, b.max.z - L * 0.3); look = toW(0, ey - 0.6, b.max.z + 30);
    fov = 70 + Math.min(14, sp * 0.25);
  } else {
    // links hinten neben dem Auto; breiteres Bodykit → Kamera weiter außen. Blick nach vorn, so gedreht,
    // dass die vordere linke Ecke bei einem Drittel vom rechten Rand liegt (Auto = rechtes Drittel)
    const x = b.max.x + 0.45, cz = b.min.z - 0.35;
    fov = 64 + Math.min(10, sp * 0.15);
    const th = Math.atan2(x - b.max.x, b.max.z - cz);
    const want = Math.atan(0.33 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
    const yo = th - want;                         // > 0: nach rechts zum Auto drehen
    eye = toW(x, 0.9, cz); look = toW(x - Math.sin(yo) * 30, 0.75, cz + Math.cos(yo) * 30);
  }
  camState.pos.copy(eye); camState.init = true; camState.low = 0;
  camera.position.copy(eye);
  if (camState.shake > 0) {
    camState.shake = Math.max(0, camState.shake - dt * 2.5);
    camera.position.x += (Math.random() - 0.5) * camState.shake * 0.25;
    camera.position.y += (Math.random() - 0.5) * camState.shake * 0.25;
  }
  camera.lookAt(look);
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(player.x + SUN_DIR.x * 90, player.y + SUN_DIR.y * 90, player.z + SUN_DIR.z * 90);
  sun.target.position.set(player.x, player.y, player.z);
  sky.follow(camera, VIS_DIR);
}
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
  const view = CAR_VIEWS[state.carView ?? 0] || CAR_VIEWS[0];
  setCarHidden(!!view.inside);
  if (view.inside || view.side) { fixedCarCamera(view, sp, dt); return; }
  const z = view;
  camState.drift = (camState.drift || 0) + ((player.driftMode ? Math.min(1, Math.abs(player.beta) * 2) : 0) - (camState.drift || 0)) * Math.min(1, dt * 3);
  // Drag-Rennen: tief hinter dem Auto, Startampel ganz im Bild; mit dem Tempo schwenkt sie hoch
  camState.low = (camState.low ?? 0) + ((drag ? drag.camLow : 0) - (camState.low ?? 0)) * Math.min(1, dt * (camState.init ? 2.5 : 100));
  const lo = camState.low;
  const dist = (z.d + Math.min(4, sp * 0.07) + camState.drift * 1.0) * (1 - lo) + 7.2 * lo;
  const height = (z.h + Math.min(2.5, sp * 0.04)) * (1 - lo) + 1.5 * lo;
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
  const ahead = z.ahead * (1 - lo) + 0.5 * lo;
  camera.lookAt(player.x + Math.sin(camState.yaw) * ahead, player.y + z.ly * (1 - lo) + 1.5 * lo, player.z + Math.cos(camState.yaw) * ahead);
  const fov = (z.fov + Math.min(14, sp * 0.25)) * (1 - lo) + 56 * lo;
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sunSky();
}
// Sonne folgt dem Spieler (Schattenbereich)
function sunSky() {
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
  const ml = races && races.mapLine();
  const tgt = lief?.ziel || game.waypoint || (game.job && game.job.marker);
  if (!tgt && !ml) { game.route = null; routeDots.count = 0; return; }
  game.routeColor = ml ? ml.color : lief?.ziel ? '#ffb627' : game.waypoint ? '#b06bff' : game.job.crime ? '#ff4d4d' : '#2ecc71';
  game.routeT = (game.routeT || 0) - dt;
  if (ml) {
    // Rennen: feste Strecke (grün) bzw. Rand der Drift-Zone (lila); keine Punkte auf der Straße bei der Zone
    game.route = ml.pts; game.routeI = ml.from; game.routeFor = null;
    if (ml.zone) { routeDots.count = 0; return; }
  }
  let off = 1e9, bi = 0;
  if (ml) bi = ml.from;
  else {
  // Abstand zur Route prüfen
  if (game.route) for (let i = 0; i < game.route.length; i++) { const p = game.route[i]; const d = (p.x - player.x) ** 2 + (p.z - player.z) ** 2; if (d < off) { off = d; bi = i; } }
  if (force || !game.route || game.routeFor !== tgt || game.routeT <= 0 || off > 14 * 14) {
    if (force || game.routeT <= 0 || game.routeFor !== tgt || off > 14 * 14) {
      game.route = nav.route(player.x, player.z, tgt.x, tgt.z, player.y, tgt.y);
      game.routeFor = tgt; game.routeT = 1.5; bi = 0;
    }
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
  // Immobilienmakler: Haus mit Schornstein, zwei Fenstern und Tür
  makler: ['................', '.......##..##...', '......####.##...', '.....########...', '....########....', '...##########...', '..############..', '.##############.', '...##########...', '...#..####..#...', '...#..####..#...', '...##########...', '...####..####...', '...####..####...', '...####..####...', '................'],
  waffen: ['................', '................', '................', '..#..........#..', '.##############.', '.##############.', '.#############..', '.####.##........', '.####.#.#.......', '.####..##.......', '.####...........', '.#####..........', '.#####..........', '.#####..........', '................', '................'],
  garage: ['.......##.......', '.....######.....', '...##########...', '.##############.', '################', '#..............#', '#.############.#', '#..............#', '#.############.#', '#..............#', '#.############.#', '#..............#', '#.############.#', '#..............#', '################', '................'],
  // Auto von der Seite: Dach mit Fenstern, Karosserie, zwei Räder in den Radläufen (Julius 2026-12-20)
  autohaus: ['................', '................', '................', '................', '....#######.....', '...#...#...#....', '..#....#....#...', '.##############.', '################', '################', '##....####....##', '...##......##...', '..####....####..', '..####....####..', '...##......##...', '................'],
  bank: ['.......##.......', '.....######.....', '...##########...', '.##############.', '################', '................', '.##..##..##..##.', '.##..##..##..##.', '.##..##..##..##.', '.##..##..##..##.', '.##..##..##..##.', '................', '.##############.', '################', '................', '................'],
  // Tuning: Schraubenschlüssel und Schraubendreher gekreuzt (Julius 2026-12-20: einzelner Schlüssel war unklar)
  tuning: ['..##............', '....#.........#.', '#...#........#..', '#...#.......#...', '.#####.....#....', '.....##...#.....', '......##.#......', '......###.......', '.......###......', '......##.##.....', '.....##...##....', '....##.....##...', '...##.......##..', '..##.........##.', '..............#.', '................'],
  moebel: ['................', '................', '................', '..############..', '.#............#.', '.#............#.', '.#............#.', '###..........###', '#.############.#', '#..............#', '#..............#', '################', '.##..........##.', '................', '................', '................'],
  // Lieferung für Voss: Paket mit Klebeband
  voss: ['................', '................', '..############..', '..#...####...#..', '.#....####....#.', '.##############.', '.#....####....#.', '.#....####....#.', '.#.....##.....#.', '.#............#.', '.#............#.', '.#.......####.#.', '.#............#.', '.##############.', '................', '................'],
  legal: ['................', '.....######.....', '.....#....#.....', '################', '#..............#', '#..............#', '#......##......#', '################', '#......##......#', '#..............#', '#..............#', '#..............#', '################', '................', '................', '................'],
  crime: ['................', '................', '....########....', '..############..', '.##############.', '.##############.', '.###...##...###.', '.###...##...###.', '.##############.', '.##############.', '..############..', '....###..###....', '.....######.....', '................', '................', '................'],
  target: ['................', '.#..............', '.##########.....', '.###########....', '.############...', '.###########....', '.##########.....', '.#..............', '.#..............', '.#..............', '.#..............', '.#..............', '.#..............', '.#..............', '###.............', '................'],
  drag: ['................', '.....######.....', '.....#....#.....', '.....######.....', '......#..#......', '.....##..##.....', '.....##..##.....', '.......##.......', '.....##..##.....', '.....##..##.....', '.......##.......', '.....##..##.....', '.....##..##.....', '.......##.......', '.....######.....', '................'],
  street: ['..#.............', '..#####....####.', '..#..######..##.', '..###....####...', '..###..##..##...', '..#..####....##.', '..#..##..##..##.', '..###....####...', '..#######..####.', '..#....####.....', '..#.............', '..#.............', '..#.............', '..#.............', '..#.............', '.###............'],
  drift: ['......##.##.....', '.......#####....', '........#####...', '.........##.##..', '.........##.##..', '........#####...', '.......#####....', '......##.##.....', '.....##.##......', '....#####.......', '...#####........', '..##.##.........', '..##.##.........', '...#####........', '....#####.......', '.....##.##......'],
  waypoint: ['................', '.....######.....', '....########....', '...###....###...', '...##......##...', '...##......##...', '...###....###...', '....########....', '.....######.....', '......####......', '......####......', '.......##.......', '.......##.......', '................', '................', '................'],
};
ICON_ART.finish = ICON_ART.checkpoint = ICON_ART.street;
const iconCache = {};
// Weißes Pixel-Symbol ohne Hintergrund: jedes Kunst-Pixel wird p×p groß und um p−1 nach rechts/unten
// verdickt (dicke Striche, Lücken bleiben 1 px); dazu eine schmale schwarze Kontur direkt am Symbol.
function iconSprite(kind, p) {
  const key = kind + ':' + p;
  if (iconCache[key]) return iconCache[key];
  const art = ICON_ART[kind] || ICON_ART.waypoint;
  const n = art.length, t = p - 1, o = p >= 3 ? 2 : 1, W = n * p + t + 2 * o;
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
// Symbol mittig auf (x, y) in Canvas-Pixeln, size = gewünschte Breite in Gerätepixeln.
// Gezeichnet mit ganzzahligem Kunst-Pixel p; weicht die Größe davon ab, wird sauber verkleinert.
function drawIcon(ctx, kind, x, y, size) {
  const p = Math.max(1, Math.round(size / 16)), sp = iconSprite(kind, p);
  const f = p === 1 ? 1 : Math.min(1, size / (16 * p + p - 1)); // 1 Kunst-Pixel = 1 Gerätepixel: nicht weiter verkleinern, sonst matschig
  const w = Math.round(sp.width * f), h = Math.round(sp.height * f);
  ctx.imageSmoothingEnabled = f < 0.95;
  ctx.drawImage(sp, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  ctx.imageSmoothingEnabled = false;
}

// ---------- Minikarte ----------
const mm = $('minimap').getContext('2d');
// Minikarte in echter Bildschirmauflösung (CSS-Größe × Pixeldichte), damit Symbole 1:1 scharf sind
function sizeMinimap() {
  const cv = $('minimap'), w = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
  if (w > 0 && cv.width !== w) { cv.width = w; cv.height = w; }
}
// Gegner im laufenden Rennen (Straßenrennen und Drag), für Minikarte und große Karte
const rennGegner = () => [...(races ? races.cars() : []), ...(drag && drag.race ? [drag.race.npc] : [])];
// Roter Pfeil in Fahrtrichtung; g = Größe in Pixeln, rot = Drehung im Bild
function gegnerPfeil(ctx, x, y, rot, g) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#ff3b3b'; ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(1.5, g * 0.3); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -g); ctx.lineTo(g * 0.75, g * 0.85); ctx.lineTo(0, g * 0.45); ctx.lineTo(-g * 0.75, g * 0.85); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}
function drawMinimap() {
  sizeMinimap();
  const S = $('minimap').width, R = 70; // zeigt 140 m
  const u = S / 150; // Maßstab für Pfeil und Symbole
  const k = S / (2 * R), rot = player.heading + Math.PI, cs = Math.cos(rot), sn = Math.sin(rot);
  mm.save();
  mm.clearRect(0, 0, S, S);
  mm.beginPath(); mm.rect(0, 0, S, S); mm.clip();
  mm.translate(S / 2, S / 2);
  mm.rotate(rot);
  mm.scale(k, k);
  mm.imageSmoothingEnabled = false;
  mm.imageSmoothingEnabled = true;
  mm.drawImage(minimapBg, -player.x, -player.z, N, N);
  mm.imageSmoothingEnabled = false;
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
  // Symbole aufrecht (nicht mitgedreht), nur was wirklich im Kartenausschnitt liegt
  const ip = 13 * u; // Symbolgröße (Julius 2026-12-20: etwas kleiner)
  for (const m of markers) {
    if (m.fremd) continue; // Rennen anderer Klassen nur auf der großen Karte (Julius 2026-12-25)
    const x = m.x - player.x, z = m.z - player.z;
    const sx = S / 2 + k * (cs * x - sn * z), sy = S / 2 + k * (sn * x + cs * z);
    if (sx < 0 || sy < 0 || sx > S || sy > S) continue;
    drawIcon(mm, m.kind, sx, sy, ip);
  }
  // Renngegner; wer weiter weg ist, klebt kleiner und blasser am Kartenrand
  for (const c of rennGegner()) {
    const x = c.x - player.x, z = c.z - player.z, dx = k * (cs * x - sn * z), dy = k * (sn * x + cs * z);
    const f = Math.min(1, (S / 2 - 6 * u) / Math.max(Math.abs(dx), Math.abs(dy), 1e-6));
    mm.globalAlpha = f < 1 ? 0.7 : 1;
    gegnerPfeil(mm, S / 2 + dx * f, S / 2 + dy * f, player.heading - c.heading, (f < 1 ? 4 : 5.5) * u);
  }
  mm.globalAlpha = 1;
  // Spielerpfeil
  mm.fillStyle = '#fff'; mm.strokeStyle = '#000'; mm.lineWidth = Math.max(1, u);
  mm.beginPath(); mm.moveTo(S / 2, S / 2 - 7 * u); mm.lineTo(S / 2 + 5 * u, S / 2 + 6 * u); mm.lineTo(S / 2, S / 2 + 3 * u); mm.lineTo(S / 2 - 5 * u, S / 2 + 6 * u); mm.closePath(); mm.stroke(); mm.fill();
}

// ---------- Große Karte: zoomen (Mausrad, zwei Finger, +/−), verschieben (ziehen), Ziel antippen ----------
let mapHits = [];   // gezeichnete Symbole { x, y, list } in Kartenpixeln, zum Antippen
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
let rennLinien;   // Verläufe aller Rennen auf der großen Karte
function drawBigMap() {
  const cv = $('bigmap'), ctx = cv.getContext('2d');
  const S = cv.width, s = mapScale(), half = N / 2 / mapView.zoom;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  const bp = minimapBg.width / N; // Kartenbild: Pixel je Meter
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(minimapBg, (mapView.cx - half) * bp, (mapView.cz - half) * bp, 2 * half * bp, 2 * half * bp, 0, 0, S, S);
  ctx.imageSmoothingEnabled = false;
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
  const ip = (mapView.zoom >= 2 ? 30 : 24) * dpr; // Symbolgröße in Gerätepixeln (Julius 2026-12-20: kleiner)
  // Verlauf aller sichtbaren Rennen (kartenLinien.js), der angetippte kräftig
  const sel = seite.m;
  if (!races.active && !(drag && drag.active)) {
    const an = seite.linien();
    rennLinien.setze(markers.filter((m) => m.spot && (an ? seite.sichtbar(m) : m === sel)), an && races.offen?.length > 0);
    rennLinien.zeichne(ctx, s, mapView.cx - half, mapView.cz - half, sel);
  }
  // Symbole; Rennen, die sich überdecken würden, teilen sich eins mit Anzahl (antippen = Liste)
  mapHits = [];
  const rennt = races.active || (drag && drag.active);
  for (const m of [...markers].sort((a, b) => (a.fremd ? 1 : 0) - (b.fremd ? 1 : 0))) {
    if ((m.spot && rennt) || !seite.sichtbar(m)) continue;
    const [x, y] = toScreen(m.x, m.z); if (x < -30 || y < -30 || x > S + 30 || y > S + 30) continue;
    const h = m.spot && mapHits.find((q) => q.list[0].spot && Math.hypot(q.x - x, q.y - y) < ip * 0.85);
    if (h) h.list.push(m); else mapHits.push({ x, y, list: [m] });
  }
  for (const h of [...mapHits].reverse()) {
    const m = h.list[0];
    if (h.list.includes(sel)) { ctx.fillStyle = 'rgba(255,211,77,0.9)'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(h.x, h.y, ip * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = m.fremd ? 0.6 : 1;
    drawIcon(ctx, m.kind, h.x, h.y, ip);
    ctx.globalAlpha = 1;
    if (h.list.length > 1) {
      const r = 7 * dpr, bx = h.x + ip * 0.5, by = h.y - ip * 0.45;
      ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = `bold ${10 * dpr}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(h.list.length, bx, by + 0.5 * dpr);
    }
  }
  // nur Symbole, keine Beschriftung (Julius 2026-12-18); Name/Länge/Geld stehen im Angebots-Dialog
  for (const c of rennGegner()) gegnerPfeil(ctx, ...toScreen(c.x, c.z), Math.PI - c.heading, 9 * dpr);
  // Spieler-Pfeil
  const [ppx, ppy] = toScreen(player.x, player.z);
  ctx.save(); ctx.translate(ppx, ppy); ctx.rotate(-player.heading + Math.PI);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 12); ctx.lineTo(0, 6); ctx.lineTo(-10, 12); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
  seite.platz();
}
function openBigMap() {
  // Julius 2026-12-20: beim Öffnen ganz rausgezoomt, ganze Karte sichtbar
  mapView.cx = N / 2; mapView.cz = N / 2; mapView.zoom = MAP_ZMIN; clampView();
  $('bigmap-wrap').classList.remove('hidden');
  // Zeichenfläche = echte Gerätepixel (kein Skalieren beim Anzeigen)
  const cv = $('bigmap'), d = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
  if (d > 100 && cv.width !== d) { cv.width = d; cv.height = d; }
  seite.waehle([]);   // zeichnet auch die Karte
}
function closeBigMap() { $('bigmap-wrap').classList.add('hidden'); }
// Ziel setzen oder entfernen (Weltkoordinaten)
// Wegpunkt mit Route setzen; false, wenn keine Straße in der Nähe ist
function setWaypoint(x, z, y) {
  const t2 = nav.nearest(x, z, y);
  if (t2 < 0) return false;
  const M = N / 2, c = t2 % (M * M), wx = (c % M) * 2 + 1, wz = Math.floor(c / M) * 2 + 1;
  if (game.waypoint) removeMarker(game.waypoint);
  game.waypoint = addMarker({ kind: 'waypoint', x: wx, z: wz, y, color: 0xb06bff });
  game.routeT = 0;
  updateRoute(0, true);
  return true;
}
function fahrHin(m, text) {
  if (!setWaypoint(m.x, m.z, m.y)) { toast('Da führt keine Straße hin'); return false; }
  toast(text, '#b06bff'); closeBigMap(); return true;
}
const garVon = (m) => world.places.find((p) => p.type === 'garage' && Math.hypot(p.x - m.x, p.z - m.z) < 1);
const symbolURL = {};
const seite = new KartenSeite({ el: $('map-seite'), box: $('map-box'), state,
  ort: (m) => { const cv = $('bigmap'), f = (cv.clientWidth || 1) / cv.width, h = mapHits.find((q) => q.list.includes(m)), [x, y] = h ? [h.x, h.y] : toScreen(m.x, m.z); return { x: cv.offsetLeft + cv.clientLeft + x * f, y: cv.offsetTop + cv.clientTop + y * f, r: 24 }; },
  save: () => saveState(state), fmt,
  farbe: (p) => rennLinien.farbe.get(p),
  symbol: (k) => (symbolURL[k] ||= iconSprite(k, 2).toDataURL()),
  rennen: (p) => (p.kind === 'drag' ? drag.karte(p) : races.karte(p)), markers: () => markers, geaendert: () => drawBigMap(), zu: () => closeBigMap(),
  hinfahren: (m) => fahrHin(m, 'Route gesetzt'), teleport: (m) => teleportGarage(garVon(m)),
  garage: (m) => { const p = garVon(m); return { besitz: !!p && ownsGar(p), preis: GAR_TYPES[p?.room?.size]?.price }; } });
// Karte angetippt (Kartenpixel): Symbol → Info in der Seitenleiste, Wegpunkt → löschen, sonst Ziel setzen
function mapTap(px, py) {
  const cv = $('bigmap'), r = 18 * cv.width / (cv.clientWidth || cv.width), [x, z] = toWorld(px, py);
  const hit = mapHits.filter((h) => h.list[0].kind !== 'target' && h.list[0].kind !== 'checkpoint').map((h) => ({ h, d: Math.hypot(h.x - px, h.y - py) })).filter((q) => q.d < r).sort((a, b) => a.d - b.d)[0]?.h;
  if (hit && hit.list[0].kind === 'waypoint') { removeMarker(game.waypoint); game.waypoint = null; game.route = null; toast('Wegpunkt gelöscht'); drawBigMap(); return; }
  if (hit) { seite.waehle(hit.list); return; }
  if (seite.liste.length) { seite.waehle([]); return; }   // daneben getippt: erst den Kasten schließen
  if (!setWaypoint(x, z)) { toast('Da führt keine Straße hin'); return; }
  toast('Route gesetzt', '#b06bff');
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
    if (ptrs.size === 0 && moved <= 8 && e.type === 'pointerup') mapTap(p[0], p[1]);
    if (ptrs.size < 2) pinch = 0;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('click', (e) => e.stopPropagation());
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = local(e); zoomMapAt(e.deltaY < 0 ? 1.25 : 0.8, x, y); }, { passive: false });
}

// ---------- Stadt-Update ----------
function updateCity(dt, t) {
  controls.update(dt, player);
  // beim Aus-/Einsteigen steht das Auto mit angezogener Handbremse (kein Rückwärtsrollen mehr)
  const inp0 = game.walk || game.foot || lief.szene ? { throttle: 0, brake: 0, handbrake: true, steer: 0 } : controls.input();
  if (intro.lenkt) Object.assign(inp0, { throttle: 0, brake: 0, handbrake: false, steer: 0 });
  let inp = drag && !game.foot ? drag.input(inp0) : inp0; // Drag-Rennen: vor Grün steht das Auto
  if (races && !game.foot) inp = races.input(inp);          // Straßenrennen/Drift: Countdown
  inp.nitro = !!(controls.keys.KeyN || controls.btn.nos) && !game.walk && !game.foot;
  if (game.walk) updateWalk(dt, t);
  if (game.foot) updateFoot(dt, t);
  // Garage in der Nähe (< 70 m): ihren Innenraum schon Kachel für Kachel vorbauen, damit Reinfahren nicht ruckelt
  if (NEUWELT && (t * 10 | 0) % 2 === 0) {
    const fx = game.foot ? footProxy() : player;
    for (const p of world.places) if (p.type === 'garage' && p.room && Math.hypot(p.x - fx.x, p.z - fx.z) < 70) { garage.prewarm(gidOf(p), p.room, world.W); break; }
  }
  const focus = game.foot ? footProxy() : player; // um wen herum Verkehr, Bäume, Wetter laufen
  player.surf = rideSurf; traffic.surfHit = null;
  if (!intro.bewege(dt)) player.update(dt, intro.gas(inp));
  if (intro.phase === 'halt') { player.vx = player.vy = player.w = 0; }
  updateRide(dt);
  if (player.impact > 6) { camState.shake = Math.min(1, player.impact * 0.07); audio.burst(0.3, 150, Math.min(0.5, player.impact * 0.03)); }
  if (player.impact > 6) lief.krach(player.impact);
  if (player.impact > 12 && !game.foot && !intro.active) hurt(Math.round((player.impact - 12) * 2.5), 'Unfall');
  updateHealth(dt);
  weaponHud();
  if (player.shifted) { audio.shift(player.shifted, stats); player.shifted = null; }
  audio.horn(controls.horn && !game.walk && !game.foot);
  if (train.boxes && train.boxes[0] && world.railCrossing) {
    const L0 = train.boxes[0], dc = Math.abs(L0.x - world.railCrossing.x);
    if (dc < 150 && !game.trainHorned) { game.trainHorned = true; audio.trainHorn(0.3 * Math.max(0, 1 - Math.hypot(L0.x - player.x, L0.z - player.z) / 260)); }
    if (dc > 220) game.trainHorned = false;
  }
  updatePolice(dt, t);
  if (drag) drag.update(dt, t);
  if (races) races.update(dt, night);
  updateShooting(dt);
  carCollisions();
  lights.update(dt);
  train.update(dt, t);
  if (train.collide(player, (imp) => { camState.shake = 1; audio.burst(0.5, 120, 0.6); })) endDrift(true);
  for (const p of police) train.collide(p.car);
  peds.update(dt, player, NEUWELT || player.x > CMIN - 20 && player.x < CMAX + 20 && player.z > CMIN - 20 && player.z < CMAX + 20);
  if (gaeste) gaeste.update(dt, player);
  intro.leute(peds.peds); lief.passanten(peds.peds);
  updateRoute(dt);
  const rideT = game.onTruck, ride0 = rideT && { x: rideT.x, z: rideT.z, y: rideT.y, h: rideT.heading };
  traffic.update(dt, focus, night);
  // Verfolgungsjagden driften: Reifenspuren und Rauch an den Hinterrädern (nur in der Nähe)
  for (const c of traffic.chases || []) for (const o of c.all) {
    const near = !o.hidden && Math.abs(o.x - focus.x) < 90 && Math.abs(o.z - focus.z) < 90;
    const h = o.heading + (o.slip || 0), sh = Math.sin(h), ch = Math.cos(h), on = near && o.sliding;
    for (const side of [-1, 1]) {
      const wx = o.x - sh * 1.3 + ch * side * 0.85, wz = o.z - ch * 1.3 - sh * side * 0.85;
      skids.track(o.uid + side, wx, o.y, wz, on);
      if (on && Math.random() < 0.6) emitSmoke(wx, o.y + 0.25, wz, Math.sin(o.heading) * o.speed, Math.cos(o.heading) * o.speed);
    }
  }
  // Gegner im Rennen (echte Fahrphysik): Spuren und Rauch, wenn sie driften oder durchdrehen
  if (races) for (const [k, o] of races.cars().entries()) {
    const near = Math.abs(o.x - focus.x) < 90 && Math.abs(o.z - focus.z) < 90, s = Math.sin(o.heading), c = Math.cos(o.heading);
    const on = near && !o.airborne && (o.drifting || (o.wheelspin && o.spinAmt > 0.5)), v = on && worldVel(o);
    for (const side of [-1, 1]) {
      const wx = o.x - s * 1.3 + c * side * 0.86, wz = o.z - c * 1.3 - s * side * 0.86;
      skids.track('r' + (o.rid ??= k) + side, wx, o.y, wz, on);
      if (on && Math.random() < 0.3) emitSmoke(wx, o.y + 0.25, wz, v.x, v.z);   // dünner als beim Spieler, damit man noch etwas sieht
    }
  }
  if (rideT && game.onTruck === rideT && !game.foot) {
    // auf dem Autotransporter: der LKW nimmt das Auto mit (Verschiebung + Drehung um seine Mitte)
    const dh = wrapAngle(rideT.heading - ride0.h), rx = player.x - ride0.x, rz = player.z - ride0.z;
    const cs = Math.cos(dh), sn = Math.sin(dh);
    player.x = rideT.x + rx * cs + rz * sn; player.z = rideT.z - rx * sn + rz * cs;
    player.y += rideT.y - ride0.y; player.heading += dh;
  }
  traffic.collide(player, (imp) => {
    endDrift(true); lief.krach(imp);
    if (imp > 3) { audio.burst(0.3, 160, Math.min(0.5, imp * 0.04)); camState.shake = Math.min(1, imp * 0.07); }
  }, stats.tough);
  for (const p of police) traffic.collide(p.car);
  clouds.update(dt);
  weather.update(dt, focus.x, focus.y, focus.z, seasonSt, tod.light);
  waterTime.value = t;
  lampGlow.update(dt, focus.x, focus.z, night);
  props.update(dt, focus.x, focus.z);
  if (mode === 'city') player.syncModel(playerModel); // nicht ans Garagen-Auto, falls enterGarage() in diesem Frame lief (sonst steht es schräg)
  // Bremslicht: Rücklicht-Schein hinten heller, solange man bremst
  const braking = !game.foot && controls.brake > 0 && player.speed > 0.5;
  if (playerModel.tailMat) playerModel.tailMat.opacity = (braking ? 1 : 0.55) * (playerModel.tailK ?? 1);
  if (playerModel.tailLight) playerModel.tailLight.intensity = braking ? 5 : 2.2;
  // Unterboden-Neon flackert leicht
  if (playerModel.underglow) { playerModel.underglow.light.intensity = night ? 10 : 3; playerModel.underglow.setGlow((night ? 0.95 : 0.55) * (0.9 + Math.sin(t * 3) * 0.1)); }

  // Rauch + durchgehende Reifenspuren an den Hinterrädern
  // Rauch nur bei kräftigem Durchdrehen (Burnout) oder im Drift; leichter Schlupf beim Anfahren raucht nicht (Julius, 2026-12-21)
  // Reifen „heizen“: erst nach ~0,5 s Durchdrehen Rauch, dann in ~1 s voll; Stärke = wie weit die Antriebskraft über der Haftung liegt
  game.spinHeat = player.wheelspin ? Math.min(1.5, (game.spinHeat || 0) + dt) : Math.max(0, (game.spinHeat || 0) - dt * 2);
  const spinS = player.wheelspin ? (player.spinAmt ?? 1) * (player.drifting ? 1 : clamp(game.spinHeat - 0.5, 0, 1)) : 0;
  const sliding = (player.drifting || spinS > 0.08 || (controls.handbrake && player.speed > 4)) && !player.airborne;
  {
    const s = Math.sin(player.heading), c = Math.cos(player.heading);
    const v = worldVel(player);
    for (const side of [-1, 1]) {
      const wx = player.x - s * 1.3 + c * side * 0.86, wz = player.z - c * 1.3 - s * side * 0.86;
      skids.track(side, wx, player.y, wz, sliding);
      if (sliding) {
        const amount = player.drifting || controls.handbrake ? Math.min(1, Math.abs(player.beta) * 1.6 + spinS * 0.6 + 0.2) : spinS;
        for (let i = 0; i < 2; i++) if (Math.random() < amount) emitSmoke(wx, player.y + 0.25, wz, v.x, v.z);
      }
    }
    // Fehlzündung: Flamme aus dem Auspuff
    // Nitro: blaue Flamme durchgehend; Spülventil bläst vorn eine weiße Wolke
    const exSide = { center: 0.075, cannon: 0.45, quad: 0.48 }[stats.exhaust] ?? 0.5;
    flame.material.color.set(player.nitroOn ? 0x3f7bff : 0xffa21f); flameCore.material.color.set(player.nitroOn ? 0xd6e6ff : 0xfff3a0);
    if (player.purge > 0) { const fr = playerModel.dims.front; for (let i = 0; i < 3; i++) emitSmoke(player.x + s * fr + c * (Math.random() - 0.5), player.y + 0.9, player.z + c * fr - s * (Math.random() - 0.5), v.x + s * 3, v.z + c * 3); }
    // Knall und Nitro-Rauschen macht audio.js; Serienauspuff: keine Fehlzündung
    if ((player.backfire > 0 && stats.exhaust) || player.nitroOn) {
      flame.visible = Math.random() < (player.nitroOn ? 0.95 : 0.8);
      // Flamme kommt aus einem echten Rohrende (Endrohr hinten, Seitenrohr, Hochrohre, Zoomies), zeigt in Rohrrichtung
      const outs = playerModel.exOut || [], o = outs[(Math.random() * outs.length) | 0];
      if (o) {
        playerModel.body.updateMatrixWorld(true);
        const pos = playerModel.body.localToWorld(new THREE.Vector3(o[0], o[1], o[2])), dir = new THREE.Vector3(o[3], o[4], o[5]).transformDirection(playerModel.body.matrixWorld);
        flame.position.copy(pos).addScaledVector(dir, 0.22); flame.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      } else {
        const back = -playerModel.dims.rear + 0.12;
        flame.position.set(player.x - s * back + c * exSide, player.y + player.st.rideHeight + 0.13, player.z - c * back - s * exSide);
        flame.rotation.set(0, player.heading, 0);
      }
      flame.scale.setScalar(0.7 + Math.random() * 0.8);
    } else flame.visible = false;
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
  updateJump(dt);

  // Marker
  game.nearMarker = null;
  if (intro.active) for (const m of markers) m.mesh.visible = false;   // auch Rennen, die erst im Intro dazukommen
  for (const m of intro.active ? [] : [...markers]) {
    if (m.mapOnly) continue;
    if (m.spot) { // Rennen-Kreise: nicht während eines Rennens, nicht jenseits des Nebels
      const da = !races.active && !(drag && drag.active) && Math.hypot(m.x - player.x, m.z - player.z) < 420;
      m.mesh.visible = da; if (!da) continue;
    }
    m.mesh.children[1].rotation.z += dt;
    const ic = m.mesh.userData.icon;
    if (ic) { ic.rotation.y = Math.atan2(camera.position.x - m.x, camera.position.z - m.z); ic.position.y = 3.6 + Math.sin(t * 2 + m.x) * 0.15; }
    m.mesh.children[0].visible = !m.flagOnly && Math.hypot(m.x - player.x, m.z - player.z) > 22;
    const d = Math.hypot(m.x - player.x, m.z - player.z) + (Math.abs((m.y ?? player.y) - player.y) > 3 ? 99 : 0);
    if (m.kind === 'target' && d < 4.6 && game.job && game.job.marker === m) { completeJob(); continue; }
    if (m.kind === 'waypoint' && d < 4.6) { removeMarker(m); game.waypoint = null; game.route = null; toast('Ziel erreicht!', '#b06bff'); audio.beep(880, 0.12); continue; }
    if (d < 4.2 && !game.foot) {
      game.nearMarker = m;
      if (game.ignoreMarker === m) continue;
      if (player.speed > 9) continue;
      if (SHOPS[m.kind]) continue; // Knopf „Aussteigen“
      if (m.kind === 'voss') continue; // Lieferung (story/lieferung.js)
      if (m.kind !== 'target' && (lief.faehrt || lief.szene || schlaf.muede)) { game.ignoreMarker = m; toast(schlaf.muede ? 'Zu müde! Erst in die Garage, dann beginnt ein neuer Tag' : 'Erst die Lieferung abgeben!', '#ffb627'); continue; }
      if ((m.kind === 'legal' || m.kind === 'crime') && !game.job) { startJob(m); continue; }
      if (m.kind === 'drag' && drag && !drag.active && !races.active) { game.ignoreMarker = m; drag.offer(m.spot); continue; }
      if ((m.kind === 'street' || m.kind === 'drift') && !races.active && !(drag && drag.active)) { game.ignoreMarker = m; races.offer(m); continue; }
      if (m.kind === 'target' && game.job && game.job.marker === m) { completeJob(); continue; }
    }
  }
  // während eines Rennens merken: wer am Start ins Ziel kommt (Rundkurs), wird nicht gleich wieder gefragt
  if (game.ignoreMarker && !races.active && !(drag && drag.active) && (!game.nearMarker || game.nearMarker !== game.ignoreMarker)) game.ignoreMarker = null;
  // Aussteigen-Knopf nur im Kreis vor Garage/Laden/Bank und fast im Stand
  // zu Fuß: Ladentür betreten oder ins Auto einsteigen
  const nm = game.nearMarker;
  let act = null;
  if (game.foot) {
    const f = game.foot;
    const door = world.places.find((p) => p.type !== 'garage' && Math.hypot(p.door.x - f.x, p.door.z + Math.sign(p.z - p.door.z) * 0.8 - f.z) < 2.4);
    if (door) act = { type: 'door', place: door, text: '🚪 Betreten: ' + SHOPS[door.type] };
    else if (Math.hypot(player.x - f.x, player.z - f.z) < 3.6) act = { type: 'car', text: '🚗 Einsteigen' };
  } else if (nm && SHOPS[nm.kind] && player.speed < 2.5 && !game.walk) act = { type: 'marker', marker: nm, text: '🚶 Aussteigen: ' + SHOPS[nm.kind] };
  else if (!game.walk && !(drag && drag.active) && !(races && races.active)) {
    game.stillT = player.speed < 0.6 ? (game.stillT || 0) + dt : 0;
    if (game.stillT > 1) act = { type: 'exit', text: '🚶 Aussteigen' };
  }
  if (lief.szene) act = null;
  game.enterAction = act;
  $('b-enter').classList.toggle('hidden', !act);
  if (act && $('b-enter').textContent !== act.text) $('b-enter').textContent = act.text;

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
    const lt = lief.text();
    $('job').classList.toggle('hidden', !lt); if (lief.platzFuer !== (funk.cur || lt && 1)) { lief.platzFuer = funk.cur || lt && 1; lief.platz($('job'), funk.cur && lt ? funk.el : null); } arrowHolder.visible = !!lt && !lief.szene;
    if (lt) {
      $('job').classList.remove('crime'); $('job').textContent = lt; const z = lief.ziel;
      arrowHolder.position.set(player.x, player.y + 3.2, player.z); arrowHolder.rotation.y = Math.atan2(z.x - player.x, z.z - player.z); arrow.material.color.set(0xffb627);
    }
  }

  if (intro.shot) { setCarHidden(false); intro.kamera(dt); camState.init = false; sunSky(); } else if (game.foot) updateFootCamera(dt); else updateCamera(dt);
  const ear = game.foot || player;
  const tunnel = world.tunnelAt ? world.tunnelAt(ear.x, ear.z, ear.y, player.heading) : 0;
  audio.update(player, { siren: Math.max(game.wanted > 0 ? 1 : 0, traffic.sirenNear(ear)), muted, tunnel });
  if (train.klang) {
    const z = train.klang(ear), r = z.near ? Math.atan2(z.near.x - ear.x, z.near.z - ear.z) - Math.atan2(ear.x - camera.position.x, ear.z - camera.position.z) : 0;
    audio.zug({ ...z, pan: -Math.sin(r) * 0.6 * (1 - z.vol) });
  }

  // HUD
  tacho.update({
    rpm: player.rpm, maxRpm: stats.maxRpm, kmh: Math.abs(player.kmh), gear: player.gearLabel,
    vmax: stats.maxRpm * 2 * Math.PI / 60 * player.wr / (stats.ratios[stats.ratios.length - 1] * stats.final) * 3.6,
    boost: stats.boost > 0 || stats.cBoost > 0 ? (player.boost + (player.cboostNow || 0)) / Math.max(0.01, stats.boost + (stats.cBoost || 0)) : null,
    nitro: stats.nitroCap > 0 ? player.nitroLeft / stats.nitroCap : null,
  });
  controls.setNos(stats.nitroCap > 0 && !game.walk, player.nitroLeft > 0.2);
  updateFlashHud(dt);
  $('wanted').textContent = '★'.repeat(game.wanted);
  $('wanted').classList.toggle('lost', game.wanted > 0 && !game.seen); // blinkt: Polizei sucht dich, sieht dich aber nicht
  if (game.toastT > 0) { game.toastT -= dt; if (game.toastT <= 0) $('toast').style.opacity = 0; }
  if (game.foot) { const car = player; player = footProxy(); drawMinimap(); player = car; } else drawMinimap();
}

// Geld erscheint nur kurz, wenn es sich ändert (zählt hoch), Ruf nur, wenn er steigt oder fällt
const flash = { money: null, shown: 0, moneyT: 0, rep: null, repT: 0, delta: 0 };
function updateFlashHud(dt) {
  if (flash.money === null) { flash.money = flash.shown = state.money; flash.rep = state.rep; }
  if (state.money !== flash.money) { flash.delta += state.money - flash.money; flash.money = state.money; flash.moneyT = 3.5; }
  if (state.rep !== flash.rep) { flash.rep = state.rep; flash.repT = 4; }
  flash.moneyT -= dt; flash.repT -= dt;
  if (flash.moneyT > 0) {
    const d = flash.money - flash.shown;
    flash.shown = Math.abs(d) < 1 ? flash.money : flash.shown + d * Math.min(1, dt * 4);
    const txt = state.infinite ? '∞ €' : fmt(flash.shown), D = $('money-d');
    if ($('money-k').textContent !== txt) $('money-k').textContent = txt;
    const dt2 = flash.delta ? (flash.delta > 0 ? '+' : '−') + fmt(Math.abs(flash.delta)) : '';
    if (D.textContent !== dt2) { // neuer Betrag: Feld springt neu auf
      D.textContent = dt2; D.className = flash.delta < 0 ? 'neg' : '';
      if (dt2) { void D.offsetWidth; D.classList.add('pop'); }
    }
  } else { flash.delta = 0; flash.shown = flash.money; }
  $('money').classList.toggle('show', flash.moneyT > 0);
  if (flash.repT > 0) { $('rep-title').textContent = repTitle(state.rep); $('rep-fill').style.left = (50 + state.rep / 2) + '%'; }
  $('rep').classList.toggle('show', flash.repT > 0);
}

function resetToSafe() {
  // im Rennen zurück auf die Strecke, wo man sie verlassen hat; Nitro füllt sich dabei nicht auf
  const r = races?.resetPos() || drag?.resetPos(), nitro = player.nitroLeft;
  if (r) game.lastSafe = r;
  const s = game.lastSafe || { x: world.roadPoints[0].x, z: world.roadPoints[0].z, h: 0 };
  player.reset(s.x, s.z, s.h, s.y);
  if (r) player.nitroLeft = nitro;
  camState.init = false;
  endDrift(true);
}

// HUD-Knöpfe
// Minikarte antippen = große Karte
$('minimap').addEventListener('click', openBigMap);
$('bigmap-wrap').addEventListener('click', (e) => { if (e.target.id === 'bigmap-wrap') closeBigMap(); });
music.onSong = (name, style) => { if (music.on) toast('♪ ' + name + ' – ' + style, '#7fd3ff'); };
function resetCar() {
  if (races?.active || drag?.active) { resetToSafe(); return; }
  // nächster Straßenpunkt
  let best = null, bd = 1e9;
  for (const p of spawnPool) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
  game.lastSafe = { x: best.x, z: best.z, y: best.y, h: player.heading };
  resetToSafe();
}
// ---------- Pause-Menü: Lautstärken, Grafik, Kamera, Steuerung ----------
state.vol = Object.assign({ all: 1, music: state.music === false ? 0 : 1, motor: 1, fx: 1, stimme: 1 }, state.vol || {});
function applyVolumes() {
  audio.setVolume({ all: state.vol.all, motor: state.vol.motor, fx: state.vol.fx });
  music.setVolume(state.vol.music);
  funk.setVolume(state.vol.stimme);
}
applyVolumes();
function renderPause() {
  $('p-cash').textContent = moneyText();
  $('p-bank').textContent = `Bank ${fmt(state.bank)}`; $('p-bank').classList.toggle('hidden', !state.bank);
  for (const el of document.querySelectorAll('#pause .vol')) {
    const k = el.dataset.k, v = Math.round(state.vol[k] * 10);
    el.innerHTML = '<button data-d="-1">−</button>' + Array.from({ length: 10 }, (_, i) => `<i data-i="${i + 1}" class="${i < v ? 'on' : ''}"></i>`).join('') + '<button data-d="1">+</button>';
  }
  $('p-perf').textContent = mess.on ? 'An' : 'Aus';
  $('p-quality').textContent = { pixel: 'Pixel', sharp: 'Scharf', fast: 'Schnell' }[state.quality] || 'Pixel';
  $('p-cam').textContent = CAR_VIEWS[state.carView ?? 0].n;
  $('p-touch').textContent = document.body.classList.contains('desktop') ? 'Tastatur' : 'Touch';
  $('p-touch-row').classList.toggle('hidden', isTouch);
  $('p-test').classList.toggle('hidden', !state.infinite || mode !== 'city');
}
function setPaused(p) {
  game.paused = p;
  $('pause').classList.toggle('hidden', !p);
  audio.setPaused(p); funk.setPaused(p);
  if (p) { controls.btn.fire = false; renderPause(); }
}
$('b-pause').addEventListener('click', () => { audio.start(); setPaused(true); });
$('p-resume').addEventListener('click', () => setPaused(false));
$('pause').addEventListener('click', (e) => {
  if (e.target.id === 'pause') { setPaused(false); return; }
  const vol = e.target.closest('.vol');
  if (!vol) return;
  const k = vol.dataset.k;
  let v = Math.round(state.vol[k] * 10);
  if (e.target.dataset.d) v += +e.target.dataset.d;
  else if (e.target.dataset.i) v = +e.target.dataset.i === v ? v - 1 : +e.target.dataset.i; // gleiches Kästchen nochmal = eins leiser
  state.vol[k] = clamp(v, 0, 10) / 10;
  saveState(state); applyVolumes(); renderPause();
  audio.beep(660, 0.04, 0.06 * state.vol.fx, 'square');
});
$('p-quality').addEventListener('click', () => {
  const order = ['pixel', 'sharp', 'fast'];
  state.quality = order[(order.indexOf(state.quality) + 1) % 3]; saveState(state); applyQuality(); renderPause();
});
$('p-perf').addEventListener('click', () => { mess.toggle(); renderPause(); });
$('p-cam').addEventListener('click', () => { nextCarView(); renderPause(); });
$('b-cam').addEventListener('click', (e) => { e.preventDefault(); if (mode === 'city' && !game.foot) nextCarView(); });
$('p-touch').addEventListener('click', () => { document.body.classList.toggle('desktop'); renderPause(); });
$('p-next').addEventListener('click', () => { audio.start(); if (music.on) music.next(); });
$('p-lief').addEventListener('click', () => { setPaused(false); if (mode !== 'city' || !lief) return; if (lief.aktiv) toast('Es läuft schon eine Lieferung', '#f39c12'); else lief.anruf(); });
$('p-muede').addEventListener('click', () => { setPaused(false); if (schlaf) state.schlaf = clock.minutes - 1440; });
$('p-reset').addEventListener('click', () => { setPaused(false); if (game.foot || lief?.szene) return; resetCar(); });
window.addEventListener('pointerdown', () => audio.start(), { once: false, passive: true });
window.addEventListener('keydown', (e) => {
  audio.start();
  if (e.code === 'Escape' && mode === 'city') { if (!$('bigmap-wrap').classList.contains('hidden')) closeBigMap(); else if (game.scope) closeScope(); else setPaused(!game.paused); return; }
  if (game.paused || intro?.lenkt || lief?.szene || schlaf?.aktiv) return;
  if (intro?.active && e.code === 'KeyE') return;
  if (e.code === 'KeyM' && music.on) music.next();
  if (e.code === 'KeyV' && mode === 'city' && !game.foot && !e.repeat) nextCarView();
  if (e.code === 'KeyQ' && mode === 'city' && game.foot && !e.repeat) { if (game.scope) closeScope(); else openScope(); }
  if (e.code === 'KeyR' && mode === 'city') { if (game.foot) startReload(); else resetCar(); }
  if (e.code === 'KeyE' && mode === 'city' && !e.repeat) { if (game.enterAction && game.enterAction.type !== 'marker') $('b-enter').click(); else if (game.foot) enterCar(); else exitCar(); }
  if (mode === 'garage' && gv.state === 'gar' && anpassen.taste(e.code)) { e.preventDefault(); return; }
  if (e.code === 'Enter' && mode === 'garage' && gv.state === 'idle') gvBack();
  if (e.code === 'Escape' && (mode === 'garage' || gv.state === 'shop')) gvBack();
});

// ---------- Größe ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  garage.camera.aspect = w / h; garage.camera.updateProjectionMatrix(); garage.vw = w; garage.vh = h;
  // Läden: Raum nach links schieben, damit das Panel rechts Platz hat (Garage verschiebt selbst weich)
  const panelW = Math.min(w * 0.46, 460);
  for (const it of Object.values(interiors)) {
    const c = it.camera;
    c.aspect = w / h;
    // Autohaus: kein Panel, Bild nach oben schieben, damit das Auto über dem Datenblatt steht
    if (it.kind === 'autohaus' || it.kind === 'makler') c.setViewOffset(w, h, 0, Math.min(h * 0.17, 120), w, h);
    else c.setViewOffset(w, h, it.kind === 'tuning' ? 0 : panelW / 2, 0, w, h);
    c.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
// Waffenladen: Waffe im Raum antippen = ansehen, daneben tippen = zurück
$('game').addEventListener('click', (e) => {
  if (mode === 'interior' && interior && interior.kind === 'tuning' && interior.parts) {
    const r = $('game').getBoundingClientRect();
    const k = interior.pickPart((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    if (k === gv.sub) return;
    gvShopOpen(k);
    if (k) audio.beep(990, 0.04, 0.06, 'triangle');
    return;
  }
  if (mode !== 'interior' || !interior || interior.kind !== 'waffen') return;
  const r = $('game').getBoundingClientRect();
  const id = interior.pick((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
  preview = id ? { k: 'gun', i: id } : null;
  showPreview(); renderUI();
  if (id) audio.beep(990, 0.04, 0.06, 'triangle');
});
window.addEventListener('orientationchange', () => setTimeout(resize, 300));
let garageLauf = () => {};   // WASD/Stick → garage.lauf (jedes Bild)
// Tuning-Shop: Auto auf der Hebebühne mit Finger/Maus in alle Richtungen drehen, zwei Finger/Mausrad = Zoom
{
  const cv = $('game'), pts = new Map();
  let pinch = 0, tipp = null; // tipp: kurzer Druck ohne Ziehen (Auto antippen)
  // Ziel: Tuning-Shop-Bühne oder Garage (dort Kamera um das Auto drehen und zoomen)
  const tgt = () => (mode === 'interior' && interior && interior.orbit) ? interior : (mode === 'garage' && (gv.state === 'idle' || gv.state === 'tune' || gv.state === 'gar')) ? garage : null;
  const gar = () => mode === 'garage' && gv.state === 'gar';
  const on = () => !!tgt();
  // Garage: frei umsehen. Finger links = laufen (Stick entsteht, wo man aufsetzt), rechts = umschauen; Maus ziehen = umschauen, WASD = laufen
  // auch beim Einrichten (Garage-Menü): antippen greift eine Sache, ziehen läuft oder schaut
  const frei = () => mode === 'garage' && (gv.state === 'idle' || gv.state === 'gar'), stick = { id: null, x: 0, y: 0 };
  garageLauf = () => {
    const k = controls.keys, an = (...c) => (c.some((q) => k[q]) ? 1 : 0);
    if (!frei()) { stick.id = null; stick.x = stick.y = 0; garage.lauf = null; return; }
    garage.lauf = { x: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft') + stick.x, y: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown') + stick.y };
  };
  cv.addEventListener('pointerdown', (e) => { if (!on()) return; if (gar() && !pts.size && anpassen.runter(e)) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} return; } pts.set(e.pointerId, [e.clientX, e.clientY]); tipp = pts.size === 1 && !e.button && mode === 'garage' && gv.state === 'idle' ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null; try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (frei()) { if (e.pointerType !== 'mouse' && stick.id == null && e.clientX < window.innerWidth / 2) Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); return; } if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', (e) => {
    if (gar() && anpassen.bewegt(e)) return;
    if (!on() || !pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), cur = [e.clientX, e.clientY];
    pts.set(e.pointerId, cur);
    if (tipp && Math.hypot(cur[0] - tipp.x, cur[1] - tipp.y) > 10) tipp = null;
    if (frei()) {
      if (e.pointerId === stick.id) {
        const r = Math.max(40, Math.min(window.innerWidth, window.innerHeight) * 0.16), dx = (cur[0] - stick.x0) / r, dy = (stick.y0 - cur[1]) / r, d = Math.hypot(dx, dy), g = d < 0.12 ? 0 : 1 / Math.max(1, d);
        stick.x = dx * g; stick.y = dy * g;
      } else if (!(gar() && anpassen.wackelt(e))) { const sens = 5.5 / Math.max(window.innerWidth, 400); garage.schauen((cur[0] - prev[0]) * sens, (cur[1] - prev[1]) * sens); }
      return;
    }
    if (pts.size === 1 && gar() && anpassen.wackelt(e)) return;
    if (pts.size === 1) tgt().orbitBy(cur[0] - prev[0], cur[1] - prev[1]);
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0) tgt().zoomBy(pinch / d); pinch = d; }
  });
  const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (gar() && (anpassen.zug || pts.size === 1) && e.type === 'pointerup') anpassen.hoch(e); anpassen.zug = null; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
    const tp = tipp; tipp = null;
    if (tp?.id === e.pointerId && e.type === 'pointerup' && performance.now() - tp.t < 500 && mode === 'garage' && gv.state === 'idle') tippeAuto(e); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { if (!on()) return; e.preventDefault(); tgt().zoomBy(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
}

// ---------- Hauptschleife ----------
let last = performance.now(), t = 0;
// Kartenbild (Dächer) und Strecken nach und nach fertigrechnen, wo ein Ruckler nicht stört: Startbildschirm, Garage,
// offene Karte. Beim Fahren nur die Strecken, je Bild höchstens eine
function nebenbei() {
  const karteOffen = !$('bigmap-wrap').classList.contains('hidden'), ruhig = titleScene || mode !== 'city';
  if (intro?.active) return;
  const neu = (karteOffen || ruhig) && world.karte?.schritt(karteOffen ? 30 : 8);
  const mehr = races.schritt(karteOffen ? 14 : 1);
  if (karteOffen && (neu || mehr)) { if (mehr) seite.zeige(); else drawBigMap(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const realDt = Math.min(1, (now - last) / 1000); // echte Zeit für die Spieluhr (auch bei Rucklern)
  const dt = Math.min(0.05, realDt);
  last = now; t += dt;
  mess.begin(now);
  if (!world) return;
  nebenbei();
  if (titleScene) { // Startbildschirm: eigene Szene, Musik läuft schon
    titleScene.update(dt); titleScene.render(renderer);
    music.update('drive', 0.8);
    mess.end(); return;
  }
  if ((game.paused || game.dialog) && mode === 'city') { renderer.render(city, camera); mess.end(); return; }
  intro.update(realDt); funk.update(realDt);
  if (mode === 'city') begleiter.update(realDt);
  lief.update(realDt); schlaf.update(realDt);
  // Spieluhr läuft immer (auch in Garage und Läden)
  tod = clock.update(realDt);
  seasonSt = seasonState(tod, clock.daysPerSeason);
  saveTimeT -= dt;
  if (saveTimeT <= 0) { saveTimeT = 5; state.time = clock.minutes; saveState(state); }
  // Jahreszeiten-Effekte nur draußen (Garage und Läden teilen sich die Materialien)
  SEASON.uSeasonOn.value = mode === 'city' ? 1 : 0;
  if (mode === 'city') { applySeasonUniforms(seasonSt); applyDaylight(tod, seasonSt); }
  // Musik: Garage/Läden ruhig, Fahren je nach Tempo, Polizeijagd hart
  music.update(mode !== 'city' ? 'garage' : game.wanted > 0 ? 'chase' : lief.faehrt || lief.szene ? 'liefer' : 'drive',
    mode !== 'city' ? 0.1 : game.wanted > 0 ? 1 : lief.faehrt ? lief.spannung : lief.szene ? 0.3 : game.foot ? 0.2 : clamp(player.speed / 30, 0, 1) * 0.85 + (player.driftMode ? 0.15 : 0));
  if (mode === 'garage' && charEd.active) {
    charEd.update(dt); charEd.render(renderer);
    audio.update(player, { garage: true, muted });
    if (NEUWELT && world.places.length) { const gp = curGarage(); world.preload(gp.x, gp.z); }
  } else if (mode === 'garage') {
    garageLauf(); garage.update(dt); anpassen.update();
    garage.model?.popup?.zu(dt, gv.sub === 'lights' || gv.sub === 'headTint' || gv.sub === 'headFilm'); // Klappscheinwerfer: eingefahren, im Menü „Licht“ zum Ansehen oben
    player.rpm += ((900 + Math.max(0, Math.sin(t * 0.7)) * 0) - player.rpm) * dt * 3;
    player.throttle = 0; player.boost = 0;
    audio.update(player, { garage: true, muted });
    // neue Welt: Kacheln rund um die Garage schon im Hintergrund bauen (Worker), damit beim Losfahren alles steht
    if (NEUWELT && world.places.length) { const gp = curGarage(); world.preload(gp.x, gp.z); }
    renderer.render(garage.bg, garage.camera); // Boden draußen (ungeschnitten)
    renderer.autoClear = false;
    renderer.clippingPlanes = garage.clip;   // Wände zwischen Kamera und Auto weggeschnitten (Puppenhaus)
    renderer.render(garage.scene, garage.camera);
    renderer.clippingPlanes = []; renderer.autoClear = true;
    if (gv.state === 'tune' && holo.obj && !$('gv-holo').classList.contains('hidden')) {
      holo.update(dt);
      const r = $('gv-holo').getBoundingClientRect();
      holo.render(renderer, r.left, window.innerHeight - r.bottom, r.width, r.height);
      renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    }
  } else if (mode === 'interior') {
    interior.update(dt);
    renderer.render(interior.scene, interior.camera);
    interior.renderModel(renderer); // Makler: echtes Gebäude als Modell (mit Schnittebenen)
    if (gv.state === 'shop' && holo.obj && !$('gv-holo').classList.contains('hidden')) {
      holo.update(dt);
      const r = $('gv-holo').getBoundingClientRect();
      holo.render(renderer, r.left, window.innerHeight - r.bottom, r.width, r.height);
      renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    }
  } else {
    mess.mark('Uhr/Musik');
    updateCity(dt * intro.zeit, t); // Zeitlupe beim Unfall im Intro
    mess.mark('Spiel');
    // Sichtweite nur so weit wie nötig: hinter dem Nebelende ist alles schon Nebelfarbe,
    // also dort aufhören zu zeichnen (spart die Stadtteile dahinter)
    const far = Math.ceil(city.fog.far + 6);
    if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); }
    // Welt-Kacheln nur im Umkreis der Sichtweite (Streaming); beim ersten Bild alles Sichtbare auf einmal
    world.updateStreaming(camera.position.x, camera.position.z, far + 16, streamWarm ? 4 : Infinity);
    if (!streamWarm) { streamWarm = true; phaseMerken('erstes Stadtbild'); cityFrames = 0; }
    if (++cityFrames === 120) phaseMerken('stadt-läuft');
    mess.mark('Welt');
    if (isTouch) setShadowRes(game.foot ? 2048 : 1024);
    lights.sicht(camera, renderer.shadowMap.enabled);
    world.sicht?.(camera, renderer.shadowMap.enabled);
    renderer.render(city, camera);
    mess.mark('Zeichnen');
  }
  mess.end();
}
requestAnimationFrame(frame);

// Welt nach dem ersten Bild bauen (damit der Ladebildschirm sichtbar ist)
setTimeout(() => {
  try { init(); } catch (e) { $('loading-text').textContent = 'Fehler: ' + e.message; console.error(e); }
}, 50);

// ---------- Story: Intro und Radio-Begleiter (src/story/) ----------
function initStory() {
  state.story ||= {};
  intro = new Intro({ city, world, nav, races, traffic, fx, audio, funk, clock, camera, controls, Car, buildCarModel, computeStats, defaultState,
    player: () => player, touch: () => !document.body.classList.contains('desktop'), carView: () => state.carView ?? 0,
    setCar: (s) => { storyCar = s; },
    enter: (p) => { leaveGarage(true); player.reset(p.x, p.z, p.h); for (const m of markers) m.mesh.visible = false; },
    warm: () => { streamWarm = false; }, camNeu: () => { camState.init = false; },
    smoke: (x, y, z) => emitSmoke(x, y, z, 0, 0),
    fertig: () => { for (const m of markers) m.mesh.visible = !m.mapOnly; game.hp = 100; flame.visible = false; if (state.cars.length === 0) state.starterPending = true; state.story.start = clock.minutes; schlaf.neu(); enterGarage(true); if (state.starterPending) neuerCharakter(); } });
  // Spielstand von vor der Story: Voss begrüßt niemanden als Neuling, die Stufe zählt ab dem jetzigen Ruf
  const altStand = !state.starterPending && !state.story.funk;
  begleiter = new Begleiter({ funk, state, save: () => saveState(state), races, fmt,
    ort: () => game.foot || player, arbeit: () => !!game.job || lief.aktiv || schlaf.muede, hatWegpunkt: () => !!game.waypoint, wegpunkt: setWaypoint,
    frei: () => mode === 'city' && !titleScene && !intro.active && !game.walk && !races.active && !(drag && drag.active) && !game.dialog && !lief.faehrt && !lief.szene && lief.phase !== 'anruf' && !schlaf.aktiv,
    lage: () => ({ wanted: game.wanted, foot: !!game.foot, nacht: night, wetter: seasonSt.precip > 0.3 ? (seasonSt.precipType === 'snow' ? 'schnee' : 'regen') : null }) });
  if (altStand) Object.assign(state.story, { funk: true, stufe: begleiter.stufe });
  // Lieferungen und Schlafen (Julius, 2026-12-23). Alte Spielstände: gewonnene Rennen zählen mit, gestartet vor höchstens 3 Tagen
  state.story.rennen ??= Object.values(state.raceWins || {}).reduce((a, b) => a + b, 0);
  state.story.start ??= state.story.rennen ? Math.max(0, clock.minutes - 3 * 1440) : clock.minutes;
  const ruhig = () => mode === 'city' && !titleScene && !intro.active && !game.walk && !races.active && !(drag && drag.active) && !game.dialog && !schlaf.aktiv;
  schlaf = new Schlaf({ state, clock, save: () => saveState(state), toast, funk, regie: intro, stadt: () => mode === 'city' && !titleScene, heil: () => { game.hp = 100; }, beschaeftigt: () => !!game.job || game.wanted > 0 || races.active || !!(drag && drag.active) || lief.aktiv,
    frei: () => ruhig() && !lief.faehrt && !lief.szene && lief.phase !== 'anruf' && game.wanted === 0, garage: () => enterGarage(true),
    wegpunkt: () => { if (!lief.ziel) { const g = curGarage(); setWaypoint(g.x, g.z); } } });
  lief = new Lieferung({ city, world, nav, traffic, funk, audio, clock, state, races, fmt, toast, camera, game, regie: intro, buildCarModel, computeStats, defaultState, buildPerson, animatePerson, addMarker, removeMarker,
    save: () => saveState(state), player: () => player, playerModel: () => playerModel, stats: () => stats, stadt: () => mode === 'city' && !titleScene,
    bereit: (egalMuede) => ruhig() && !game.foot && !game.job && (egalMuede || (state.story.funk && game.wanted === 0 && !schlaf.muede)),
    figur: footWalker, waffe: (an) => { if (footGun) footGun.visible = an; }, sicht: sightLine, einheit: spawnUnit, setWanted: (n) => setWanted(n),
    setCar: (s, ohneModell) => { storyCar = s; if (!ohneModell) rebuildPlayerModel(); }, modell: (offen) => { kofferraum = offen; rebuildPlayerModel(); player.syncModel(playerModel); return playerModel; },
    camNeu: () => { camState.init = false; }, stopp: () => { endDrift(true); player.vx = player.vy = player.w = 0; },
    wegpunktWeg: () => { if (game.waypoint) { removeMarker(game.waypoint); game.waypoint = null; } game.route = null; } });
}

// ---------- Startbildschirm (titel.js): Fortsetzen, Neues Spiel, Optionen; Musik ab dem ersten Tippen ----------
let titleScene = null;
function showTitle() {
  titleScene = new TitleScene(); window.__titel = titleScene;
  titleScene.onHorn = () => { if (audio.ctx) audio.trainHorn(0.08); };
  document.body.classList.add('titel');
  const hasSave = state.cars.length > 0 && !state.starterPending;
  $('t-cont').classList.toggle('hidden', !hasSave);
  $('title').classList.remove('hidden');
  if (audio.ctx && audio.ctx.state === 'running') titleWake();
}
function titleWake() {
  audio.start(); // erster Klick/Taste = Nutzergeste, ab jetzt läuft die Musik
  $('t-tap').classList.add('hidden'); $('t-menu').classList.remove('hidden');
}
function hideTitle() {
  if (!titleScene) return;
  titleScene.scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); }); });
  titleScene = null;
  document.body.classList.remove('titel');
  $('title').classList.add('hidden');
  resize();
}
$('title').addEventListener('pointerdown', () => { if (!$('t-tap').classList.contains('hidden')) titleWake(); });
window.addEventListener('keydown', (e) => {
  if (!titleScene || game.paused) return;
  if (!$('t-tap').classList.contains('hidden')) { titleWake(); return; }
  if (e.code === 'Enter' && !$('t-confirm').classList.contains('hidden')) $('t-yes').click();
  else if (e.code === 'Enter') ($('t-cont').classList.contains('hidden') ? $('t-new') : $('t-cont')).click();
});
$('t-cont').addEventListener('click', () => { audio.start(); hideTitle(); });
$('t-new').addEventListener('click', () => {
  audio.start();
  if ($('t-cont').classList.contains('hidden')) { hideTitle(); intro.start(); return; } // noch kein Spielstand: gleich ins Intro
  $('t-menu').classList.add('hidden'); $('t-confirm').classList.remove('hidden');
});
$('t-no').addEventListener('click', () => { $('t-confirm').classList.add('hidden'); $('t-menu').classList.remove('hidden'); });
$('t-yes').addEventListener('click', () => {
  // Spielstand neu, Einstellungen (Lautstärke, Grafik, Kamera, Unendlich Geld) bleiben
  const ns = defaultState();
  for (const k of ['vol', 'music', 'quality', 'qTouch', 'cam', 'infinite']) if (state[k] !== undefined) ns[k] = state[k];
  saveState(ns);
  sessionStorage.setItem('vdc-direkt', '1');
  location.reload();
});
$('t-opt').addEventListener('click', () => { audio.start(); setPaused(true); });

// Debug-Zugriff für Tests
window.__game = { anpassen, charEd, gv, gvBack, gotoGarage: (gid) => { const p = world.places.find((q) => q.type === 'garage' && (q.gid || 'start') === gid); if (p) teleportGarage(p); }, renderer, audio, city, garage, get clouds() { return clouds; }, get sky() { return sky; }, get player() { return player; }, get state() { return state; }, get mode() { return mode; }, leaveGarage, enterGarage, setNight, skipDayNight, skipSeason, clock, get tod() { return tod; }, get season() { return seasonSt; }, openShop, closeShop, rebuildPlayerModel, switchCar, get playerModel() { return playerModel; }, camera, world: () => world, game, police, setWanted, officers, damageUnit, fireRay, get heli() { return heli; }, get traffic() { return traffic; }, get lights() { return lights; }, get races() { return races; }, get drag() { return drag; }, get train() { return train; }, controls, fx, funk, get intro() { return intro; }, get begleiter() { return begleiter; }, get lief() { return lief; }, get schlaf() { return schlaf; }, exitCar, enterCar, get interior() { return interior; }, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { t += dt; updateCity(dt, t); } } };

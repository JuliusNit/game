// Bildraster der Strecken (CLAUDE.md Regel 6): je Strecke 5 Blickwinkel (vorne, schräg links, schräg rechts, Seite, oben).
// Dev-Server laufen lassen, dann: PW=<pfad zu playwright-core> URL=http://localhost:5174/ OUT=raster.png node scripts/strecken/raster.mjs
import { createRequire } from 'module';
const require = createRequire(process.env.PW + '/'); const { chromium } = require('playwright-core');
import fs from 'fs';
const exe = process.env.LOCALAPPDATA + '/ms-playwright/chromium-1234/chrome-win64/chrome.exe';
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 600 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(process.env.URL || 'http://localhost:5174/');
await p.waitForFunction(() => window.__game && __game.world && __game.world() && __game.races, null, { timeout: 180000 });
// Strecken: [Pool-id, Ausschnitt der Strecke von–bis (Anteil), Blickrichtung (Grad, 0 = +z)]
const SETS = JSON.parse(process.env.SETS || 'null') || [
  ['n-d-hafen', 0, 1, 180],
  ['n-d-trompete', 0, 0.5, 0],
  ['n-d-klee26', 0.62, 1, 90],
  ['n-d-k2', 0, 1, 0],
  ['n-d-tunnel', 0, 1, 45],
  ['n-d-galerie', 0, 1, 0],
];
const data = await p.evaluate(async (SETS) => {
  const g = __game, R = g.races, w = g.world(), city = g.city;
  if (g.mode !== 'city') g.leaveGarage(true);
  g.state.infinite = true; g.traffic.cars.length = 0;
  const T = await import('/node_modules/.vite/deps/three.js').catch(() => null) || window.THREE;
  const W = 320, H = 200, out = document.createElement('canvas'); out.width = W * 5; out.height = H * SETS.length;
  const ctx = out.getContext('2d'); ctx.font = 'bold 14px sans-serif';
  const cam = g.camera.clone(); cam.aspect = W / H; cam.fov = 55; cam.near = 0.5; cam.far = 2000; cam.updateProjectionMatrix();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fogN = city.fog.near, fogF = city.fog.far; city.fog.near = 5000; city.fog.far = 9000;
  for (const [row, [id, f0, f1, deg, extW]] of SETS.entries()) {
    const spot = R.pool.find((q) => q.id === id);
    if (spot.kind === 'drag') { R.prep(spot); g.drag.offer(spot); g.drag.el.querySelectorAll('.drag-opp')[2].click(); }
    else if (spot.kind === 'street') { R.offerStreet(spot); R.el.querySelectorAll('.drag-opp')[0].click(); } else { R.offerDrift(spot); R.el.querySelector('#drift-go').click(); }
    await sleep(1900);
    const C = spot.kind === 'drag' ? { route: spot.route, open: true } : R.drift ? R.drift.C : { route: R.race.route, open: true }, route = C.route;
    if (spot.kind === 'drag') for (let k = 0; k < 90; k++) g.step(1);   // Ampel an (Vorstufe/Stufe), Autos stehen an der Linie
    // Streckenlinie: sichtbar magenta (Tiefentest), verdeckte Teile halbdurchsichtig
    const seg = route.slice(Math.floor(f0 * route.length), Math.max(2, Math.ceil(f1 * route.length)));
    const vs = (C.open ? route : [...route, route[0]]).map((q) => new T.Vector3(q.x, w.topAt(q.x, q.z, (q.y ?? 14) + 0.5) + 0.35, q.z));
    const curve = new T.CatmullRomCurve3(vs), geo = new T.TubeGeometry(curve, vs.length * 2, 0.4, 6, false);
    const tube = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xff00ff }));
    const ghost = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0.35, depthTest: false }));
    if (!(spot.kind === 'drag' && extW)) city.add(tube, ghost);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ys = 0; for (const q of seg) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); ys += q.y ?? 14; }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = ys / seg.length, ext = extW || Math.max(x1 - x0, z1 - z0, 30);
    if (spot.kind !== 'drag') g.player.reset(cx, cz, 0, w.topAt(cx, cz, 60) + 0.3);   // Drag: Spieler steht an der Startlinie
    for (let k = 0; k < 400; k++) { const left = w.updateStreaming(cx, cz, ext + 120, 30); await sleep(60); if (!left && k > 10) break; }
    const h = deg * Math.PI / 180, fx = Math.sin(h), fz = Math.cos(h), d = ext * 0.75 + 12;
    const views = [['vorne', 0, 0.9], ['schräg links', -45, 1.0], ['schräg rechts', 45, 1.0], ['Seite', 90, 0.9], ['oben', null, 0]];
    for (const [k, [name, a, el]] of views.entries()) {
      if (a === null) { cam.position.set(cx + 0.01, cy + ext * 1.05 + 15, cz + 0.01); cam.up.set(fx, 0, fz); }
      else { const r = a * Math.PI / 180, vx = fx * Math.cos(r) - fz * Math.sin(r), vz = fx * Math.sin(r) + fz * Math.cos(r); cam.position.set(cx + vx * d, cy + d * el, cz + vz * d); cam.up.set(0, 1, 0); }
      cam.lookAt(cx, cy, cz); cam.updateMatrixWorld();
      g.renderer.setSize(W, H, false); g.renderer.render(city, cam);
      ctx.drawImage(g.renderer.domElement, k * W, row * H, W, H);
      ctx.fillStyle = '#000a'; ctx.fillRect(k * W, row * H, W, 20); ctx.fillStyle = '#fff'; ctx.fillText(spot.name + ' · ' + name, k * W + 6, row * H + 15);
    }
    city.remove(tube, ghost); geo.dispose();
    if (spot.kind === 'drag') { g.drag.hide(); g.drag.cleanup(true); }
    R.cleanup(); R.drift = null; R.race = null; R.hide(); g.game.dialog = false;
  }
  city.fog.near = fogN; city.fog.far = fogF;
  return out.toDataURL('image/png');
}, SETS);
fs.writeFileSync(process.env.OUT || 'raster.png', Buffer.from(data.split(',')[1], 'base64'));
await b.close(); console.log('ok');

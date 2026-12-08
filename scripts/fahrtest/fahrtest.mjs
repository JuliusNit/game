// Fahr- und Lauftest: npm run dev, dann  G=$(npm root -g) URL=http://localhost:5173/ node scripts/fahrtest/fahrtest.mjs scripts/fahrtest/bruecken.json
// (bzw. rampen.json). Fährt mit echter Fahrphysik/Figur-Kollision eine Strecke ab und meldet OK/FAIL.
import { createRequire } from 'module'; const require = createRequire(process.env.G+'/'); const { chromium } = require('playwright');
import fs from 'fs';
const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 500 } });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(process.env.URL || 'http://localhost:5173/');
await p.waitForFunction(() => window.__game && window.__game.world && window.__game.world(), null, { timeout: 120000 });
await p.evaluate(() => { __game.leaveGarage(true); __game.step(5);
  if (!window.__keepTraffic) __game.traffic.cars.length = 0; // Verkehr raus, damit nur die Strecke geprüft wird
  window.__drive = (pts, opts = {}) => { // pts: [[x,z],...] polyline, car follows with lookahead
    const g = __game, pl = g.player, w = g.world();
    const [x0, z0] = pts[0], [x1, z1] = pts[1];
    pl.reset(x0, z0, Math.atan2(x1 - x0, z1 - z0), opts.y);
    pl.vx = (opts.v0 || 0);
    let seg = 0, log = [], stuck = 0, maxStep = 0, lastY = pl.y;
    g.controls.keys.ArrowUp = true; if (opts.half) g.controls.keys.ShiftLeft = true;
    for (let i = 0; i < (opts.frames || 3000); i++) {
      // nearest segment progress
      while (seg < pts.length - 2) { const [ax, az] = pts[seg + 1]; const [bx, bz] = pts[seg]; const tx = ax - bx, tz = az - bz; if ((pl.x - ax) * tx + (pl.z - az) * tz > -4) seg++; else break; }
      const [ax, az] = pts[Math.min(seg + 1, pts.length - 1)];
      const want = Math.atan2(ax - pl.x, az - pl.z);
      let d = want - pl.heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      pl.heading += Math.max(-0.05, Math.min(0.05, d)); pl.w = 0; pl.vy *= 0.5;
      if (pl.kmh > (opts.vmax || 60)) g.controls.keys.ArrowUp = false; else g.controls.keys.ArrowUp = true;
      g.step(1);
      maxStep = Math.max(maxStep, pl.y - lastY); lastY = pl.y;
      if (i % 30 === 0) log.push([+pl.x.toFixed(1), +pl.z.toFixed(1), +pl.y.toFixed(2), +pl.kmh.toFixed(0)]);
      const [ex, ez] = pts[pts.length - 1];
      if (Math.hypot(pl.x - ex, pl.z - ez) < 4 && (opts.endY === undefined || Math.abs(pl.y - opts.endY) < 1.5)) { g.controls.keys.ArrowUp = false; return { ok: true, frames: i, y: pl.y, log }; }
      if (pl.kmh < 2 && i > 120) { if (++stuck > 90) break; } else stuck = 0;
      if (g.mode !== 'city') return { ok: false, why: 'mode ' + g.mode, log };
    }
    g.controls.keys.ArrowUp = false;
    return { ok: false, at: [pl.x, pl.z, pl.y], log };
  };
  window.__walk = (pts) => {
    const g = __game, pl = g.player, w = g.world();
    const [x0, z0] = pts[0];
    const [x1w,z1w]=pts[1]; const ang=Math.atan2(x1w-x0,z1w-z0); pl.reset(x0 - Math.sin(ang)*6, z0 - Math.cos(ang)*6, ang); pl.vx = 0; g.step(2);
    if (!g.game.foot) g.exitCar(); g.step(2);
    const f = g.game.foot; if (!f) return { ok: false, why: 'no foot' };
    f.x = x0; f.z = z0; f.y = w.topAt(x0, z0, pl.y + 0.5); f.down = 0;
    let seg = 0, stuck = 0, last = [f.x, f.z], log = [];
    for (let i = 0; i < 6000; i++) {
      while (seg < pts.length - 2) { const [ax, az] = pts[seg + 1]; const [bx, bz] = pts[seg]; if ((f.x - ax) * (ax - bx) + (f.z - az) * (az - bz) > -1.5) seg++; else break; }
      const [ax, az] = pts[Math.min(seg + 1, pts.length - 1)];
      const dx = ax - f.x, dz = az - f.z, n = Math.hypot(dx, dz) || 1;
      const v = new g.camera.position.constructor(); g.camera.getWorldDirection(v);
      const yaw = Math.atan2(v.x, v.z), sy = Math.sin(yaw), cy = Math.cos(yaw);
      // solve dx = sy*my - cy*mx, dz = cy*my + sy*mx
      const ux = dx / n, uz = dz / n;
      g.controls.stick.y = sy * ux + cy * uz; g.controls.stick.x = -cy * ux + sy * uz;
      g.step(1);
      if (i % 30 === 0) log.push([+f.x.toFixed(1), +f.z.toFixed(1), +f.y.toFixed(2)]);
      const [ex, ez] = pts[pts.length - 1];
      if (Math.hypot(f.x - ex, f.z - ez) < 1.5 && (pts.endY === undefined || Math.abs(f.y - pts.endY) < 1.5)) { g.controls.stick.x = g.controls.stick.y = 0; return { ok: true, frames: i, y: f.y, log }; }
      if (i % 60 === 59) { if (Math.hypot(f.x - last[0], f.z - last[1]) < 0.3) { if (++stuck > 2) break; } else stuck = 0; last = [f.x, f.z]; }
    }
    g.controls.stick.x = g.controls.stick.y = 0;
    return { ok: false, at: [f.x, f.z, f.y], log };
  };
});
const tests = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const t of tests) {
  const r = await p.evaluate(([kind, pts, o]) => {
    if (kind === 'walk') return __walk(pts);
    if (__game.game.foot) { const f = __game.game.foot; __game.player.reset(f.x, f.z, 0, f.y); __game.enterCar(); __game.step(30); }
    if (kind === 'ramp' || kind === 'rampwalk') { const r = __game.world().ramps[o.i]; const P = r.pts; const q = [];
      for (let j = 0; j < P.length; j += 8) q.push([P[j].x, P[j].z]); q.push([P.at(-1).x, P.at(-1).z]);
      const e = P.at(-1), s0 = P[0];
      if (r.exit) q.push([e.x + e.tx * 6, e.z + e.tz * 6]); else q.unshift([s0.x - s0.tx * 20, s0.z - s0.tz * 20]);
      if (kind === 'rampwalk') { const qq = r.exit ? q.slice().reverse() : q; qq.endY = 23; const r2 = __walk(qq); return r2; }
      return __drive(q, { y: r.exit ? 23 : undefined, vmax: 50, endY: r.exit ? P.at(-1).y : P.at(-1).y }); }
    if (kind === 'path' || kind === 'pathwalk') { const P0 = __game.world().paths[o.i]; const P = P0.pts ? P0 : P0.path; let A = P.pts.filter(p => p.s >= (o.s0||0) && p.s <= (o.s1||1e9) && p.z >= (o.z0??-1e9) && p.z <= (o.z1??1e9)); if (o.rev) A = A.slice().reverse(); const q = []; for (let j = 0; j < A.length; j += 8) q.push([A[j].x + (A[j].nx||0)*(o.off||0)*(o.rev?-1:1), A[j].z + (A[j].nz||0)*(o.off||0)*(o.rev?-1:1)]);
      if (kind === 'pathwalk') return __walk(q); return __drive(q, { vmax: 50 }); }
    return __drive(pts, o);
  }, [t.kind || 'drive', t.pts, t.o || {}]);
  console.log((r.ok ? 'OK  ' : 'FAIL') + ' ' + t.name + (r.ok ? ` frames=${r.frames} y=${r.y.toFixed(2)}` : ' at=' + JSON.stringify(r.at && r.at.map(v => +v.toFixed(2))) + ' ' + (r.why || '') + ' log=' + JSON.stringify(r.log.slice(-6))));
}
await b.close();

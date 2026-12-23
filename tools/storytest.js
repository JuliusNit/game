// Testhilfe: spielt das Intro im Zeitraffer durch (ohne Bildtakt) und klebt Bilder zu einem Bogen zusammen.
//   const T = await import('/tools/storytest.js'); await T.lauf(20, 2)   -> 20 s Spielzeit, alle 2 s ein Bild
export const log = [];
const G = () => window.__game;
let b = 0; let cv, cx, n = 0; const W = 300, H = 140, COL = 4;
export function neu(rows = 5) { cv?.remove(); cv = document.createElement('canvas'); cv.id = 'bogen'; cv.width = W * COL; cv.height = H * rows; cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:999;background:#222'; document.body.append(cv); cx = cv.getContext('2d'); n = 0; }
export function weg() { cv?.remove(); cv = null; }
export function bild(txt = '') {
  if (!cv) neu();
  const g = G(), cam = g.camera; g.world().updateStreaming(cam.position.x, cam.position.z, 300, Infinity);
  g.renderer.render(g.city, cam);
  const x = (n % COL) * W, y = Math.floor(n / COL) * H; n++;
  cx.drawImage(g.renderer.domElement, x, y, W, H);
  cx.fillStyle = '#000a'; cx.fillRect(x, y, W, 13); cx.fillStyle = '#ff0'; cx.font = '10px monospace'; cx.fillText(txt, x + 3, y + 10);
}
// Fahrer: folgt der Schiene rechts, macht auf Wunsch die Lernschritte
export const fahrer = { an: true, max: 27, extra: null };
function lenke() {
  const g = G(), I = g.intro, P = g.player, C = g.controls; if (I.phase !== 'frei' || !fahrer.an) return;
  const q = I.S.at(I.ich.s + 7 + P.speed * 0.45, 2), d = Math.atan2(q.x - P.x, q.z - P.z) - P.heading, w = Math.atan2(Math.sin(d), Math.cos(d));
  let k = 0; for (const a of [15, 30, 45]) { const p = I.S.at(I.ich.s + a), r = I.S.at(I.ich.s); k = Math.max(k, Math.abs(Math.atan2(Math.sin(p.h - r.h), Math.cos(p.h - r.h)))); }
  const v = k > 0.5 ? 10 : fahrer.max;
  if (!C.testLenk) { C.testLenk = true; C.update = () => {}; Object.defineProperty(C, 'steer', { value: 0, writable: true }); }
  C.steer = Math.max(-1, Math.min(1, -w * 2.4)); C.throttle = P.speed < v ? 1 : 0; C.brake = P.speed > v + 2 ? 0.8 : 0; C.handbrake = false;
  fahrer.extra?.(C, I, P);
}
export async function lauf(sek, je = 2, dt = 1 / 25) {
  const g = G(), I = g.intro; let t = 0, last = g.funk.cur?.id;
  while (t < sek) {
    t += dt; b += dt; I.update(dt); g.funk.update(dt);
    for (let i = 0; i < 12; i++) await null;
    if (fahrer.eil) { g.funk.next(); }
    lenke(); if (g.mode === 'city') g.step(1, dt * I.zeit); else break;
    const c = g.funk.cur?.id; if (c && c !== last) log.push(`${c}@${I.ich?.s.toFixed(0)}`); if (c) last = c;
    const o = I.milo; if (o && I.phase === 'frei') { const P = g.player; for (const q of [o, ...I.kr]) if (Math.abs(q.s - I.ich.s) < 4.2 && Math.abs(q.lat - I.ich.lat) < 1.7) log.push('KONTAKT'); }
    if (je && b >= je) { b = 0; bild(`${c || '-'} s${I.ich?.s.toFixed(0)} v${(I.ich?.v || 0).toFixed(0)} m${o ? (o.s - I.ich.s).toFixed(0) : ''} ${I.phase}`); }
  }
  return { log: log.splice(0).join(' '), phase: I.phase, s: I.ich?.s, mode: g.mode, W: I.W, black: I.ui.black };
}

// ganzer Durchlauf im Hintergrund, Stand in window.R; je Abschnitt ein Bogen in window.B (Canvas-Kopien)
export async function start(ab = null) {
  for (let i = 0; i < 200 && !(window.__game?.intro && window.__titel); i++) await new Promise((r) => setTimeout(r, 100));
  document.getElementById('title').dispatchEvent(new Event('pointerdown')); document.getElementById('t-new').click(); document.getElementById('st-radio').click();
  for (let i = 0; i < 100 && !G().intro.shot; i++) await new Promise((r) => setTimeout(r, 100)); neu(4);
  if (ab) { const I = G().intro; I.warte.length = 0; G().funk.clear(); I[ab](); for (let i = 0; i < 20; i++) await null; if (ab === 'aufstellung') I.zeige({ black: 0 }); }
}
export function hinten(sek, je, stop) { window.R = null; const t0 = performance.now(); (async () => { let r, L = '', t = 0; while (t < sek) { r = await lauf(2, je); L += ' ' + r.log; t += 2; await new Promise((k) => setTimeout(k, 0)); if (r.mode !== 'city' || (stop && stop(G().intro))) break; } window.R = { ...r, log: L, t, ms: Math.round(performance.now() - t0) }; })().catch((e) => { window.R = { fehler: e.stack }; }); }
// Fahrer, der alle Lernschritte mitmacht; bis an den Countdown vorspulen
export async function bisRennen() {
  await start('aufstellung');
  fahrer.extra = (C, I, P) => { const id = G().funk.cur?.id; if (id === 't_lenk') C.steer = Math.sin(I.ich.s / 6) * 0.5; if (id === 't_brems' && P.speed > 14) { C.throttle = 0; C.brake = 0.6; } if (id === 't_kamera') G().state.carView = 1; if (id === 't_drift' && P.speed > 9 && Math.floor(I.ich.s) % 9 === 0) C.handbrake = true; };
  fahrer.eil = true; for (let i = 0; i < 14 && G().intro.phase !== 'halt'; i++) await lauf(0.5, 0); fahrer.eil = false; neu(5);
}
// direkt zum Unfall springen (Brücke), danach T.hinten(...) laufen lassen
export async function bisUnfall() {
  await bisRennen(); const I = G().intro, P = G().player, s = I.M.bruecke + 12, p = I.S.at(s, 1.8);
  I.warte.length = 0; G().funk.clear(); I.shot = null; I.zahl(''); P.reset(p.x, p.z, p.h, p.y + 0.1); P.vx = 26; I.ich.s = s; I.phase = 'frei';
  Object.assign(I.milo, { s: s + 15, lat: -1.6, v: 26 }); I.kr.forEach((k, i) => Object.assign(k, { s: s - 15 - i * 8, v: 26 }));
  I.unfall();
}

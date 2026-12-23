// Prüfhilfe für die Garage (nur im Browser, Konsole): await import('/tools/garagentest.js')
// raster([{...}]) legt eine Bilderreihe als Vollbild über die Seite; los() startet vom Titelbild in die Garage.
const w = (ms) => new Promise((r) => setTimeout(r, ms)), q = (s) => document.querySelector(s);
export async function los() { q('#title').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await w(200); q('#t-cont').click(); await w(800); }
export function stelle(items, extra = {}) { const G = window.__game, g = G.state.garages.start; Object.assign(g, { items, slots: [0], selbst: true }, extra); G.garage.lege(); G.enterGarage(true); return g.items; }
function bild(cx, i, sp, bw, bh, text) {
  const G = window.__game, R = G.renderer, g = G.garage;
  R.render(g.bg, g.camera); R.autoClear = false; R.render(g.scene, g.camera); R.autoClear = true;
  cx.drawImage(R.domElement, (i % sp) * bw, Math.floor(i / sp) * bh, bw, bh); cx.fillStyle = '#ff0'; cx.font = '13px sans-serif'; cx.fillText(text, (i % sp) * bw + 6, Math.floor(i / sp) * bh + 15);
}
// tafel(3, 3, (i) => { … return 'Titel' }) : für jedes Feld Szene einstellen, dann fotografieren
export async function tafel(sp, ze, fn) {
  q('#tafel')?.remove(); const c = document.createElement('canvas'); c.id = 'tafel'; c.width = innerWidth; c.height = innerHeight; c.style.cssText = 'position:fixed;inset:0;z-index:9999'; document.body.append(c);
  const cx = c.getContext('2d'); for (let i = 0; i < sp * ze; i++) { const t = await fn(i); bild(cx, i, sp, innerWidth / sp, innerHeight / ze, String(t ?? i)); }
}
// Kamera frei setzen (nur fürs Bild)
export function kamera(pos, look, fov = 70) { const c = window.__game.garage.camera; c.clearViewOffset(); c.position.set(...pos); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(...look); c.updateMatrixWorld(); }
// Alle Objekte messen: Modell muss in seine Kacheln und seine Höhe passen, unten aufstehen. bogen('tische') = Vorschaubilder einer Liste
export async function messen() {
  const K = await import('/src/garagenKatalog.js'), M = await import('/src/garagenModelle.js'), T = await import('three'), out = [];
  for (const s of K.ANPASSEN.flatMap((k) => k.subs)) if (s[3] !== 'deko') for (const it of K.familien(s[0])) {
    if (it.kind === 'buehne') continue; if (!M.hatModell(it.id)) { out.push(it.id + ' KEIN MODELL'); continue; }
    const b = new T.Box3().setFromObject(M.itemModell(it.id)), wand = it.kind === 'wand', w = wand ? it.w / 2 : it.w, h = wand ? it.h / 2 : it.h, e = 0.022, f = [];
    if (b.isEmpty()) { out.push(it.id + ' LEER'); continue; }
    if (b.min.x < -w / 2 - e || b.max.x > w / 2 + e) f.push(`x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} statt ±${w / 2}`);
    if (!wand && (b.min.z < -it.d / 2 - e || b.max.z > it.d / 2 + e)) f.push(`z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)} statt ±${it.d / 2}`);
    if (b.max.y > h + 0.09 || (!wand && it.kind !== 'teppich' && b.max.y < h - 0.2)) f.push(`h ${b.max.y.toFixed(2)} statt ${h}`); if (Math.abs(b.min.y) > e && !wand) f.push('Fuß ' + b.min.y.toFixed(2));
    if (f.length) out.push(it.id + ' ' + f.join(', '));
  }
  return out;
}
export async function bogen(subs, sp = 14, px = 90) {
  const K = await import('/src/garagenKatalog.js'); q('#tafel')?.remove(); const c = document.createElement('canvas'); c.id = 'tafel'; c.width = 1280; c.height = 800; c.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#8a8f96'; document.body.append(c); const cx = c.getContext('2d'); cx.fillStyle = '#8a8f96'; cx.fillRect(0, 0, 1280, 800); let i = 0;
  for (const s of subs) for (const it of typeof s === 'string' ? K.familien(s) : [s]) { const im = new Image(); im.src = window.__game.anpassen.bild(it.id); await im.decode(); const x = (i % sp) * px, y = Math.floor(i / sp) * (px + 10); cx.drawImage(im, x, y, px, px); cx.fillStyle = '#000'; cx.font = '9px sans-serif'; cx.fillText(it.id.slice(0, 18), x + 2, y + px + 6); i++; }
}

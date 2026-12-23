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

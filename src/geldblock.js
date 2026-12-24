// Geld im Ergebnis-Fenster (Straßenrennen, Drag, Drift): großes Plus/Minus, woraus es besteht, darunter der
// Kontostand, der vom alten auf den neuen Wert läuft. geldBlock liefert das HTML, geldLauf startet das Hochzählen.
// teile: [[Name, Betrag], …] (nur bei Gewinn sinnvoll); gain 0 = Einsatz zurück
export function geldBlock(state, fmt, gain, teile = []) {
  const art = gain > 0 ? 'plus' : gain < 0 ? 'minus' : 'null';
  const t = teile.filter(([, b]) => b > 0);
  return `<div class="geld ${art}"><div class="geld-b">${gain ? `${gain > 0 ? '+' : '−'}${fmt(Math.abs(gain))}` : 'Einsatz zurück'}</div>
    ${t.length > 1 ? `<div class="geld-t">${t.map(([n, b]) => `<span>${n} <b>${fmt(b)}</b></span>`).join('')}</div>` : ''}
    <div class="geld-k">${state.infinite ? 'Testmodus: Geld bleibt gleich' : `Kontostand <b data-von="${state.money - gain}" data-bis="${state.money}">${fmt(state.money - gain)}</b>`}</div></div>`;
}
export function geldLauf(root, fmt) {
  const el = root.querySelector('.geld-k b');
  if (!el) return;
  const von = +el.dataset.von, bis = +el.dataset.bis, t0 = performance.now() + 450;
  const lauf = (t) => {
    if (!el.isConnected) return;
    const f = Math.max(0, Math.min(1, (t - t0) / 900)), k = 1 - (1 - f) ** 3;
    el.textContent = fmt(Math.round(von + (bis - von) * k));
    if (f < 1) requestAnimationFrame(lauf);
  };
  requestAnimationFrame(lauf);
}

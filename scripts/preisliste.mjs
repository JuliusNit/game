// Schreibt docs/preisliste.md aus den echten Preisen im Spiel: node scripts/preisliste.mjs
import { writeFileSync } from 'node:fs';
import * as T from '../src/tuning.js';
const eur = (n) => n.toLocaleString('de-DE') + ' €';
const zeigt = ['mx5', 's14', 'r34'];   // Beispielautos für Teile, deren Preis vom PS-Gewinn abhängt
const st = (id) => ({ ...T.defaultState(), car: id, cars: [id] });
const VAR = ['engine', 'intake', 'turbo', 'exhaust'], NAME = Object.fromEntries(T.CARS.map((c) => [c.id, c.name]));
let h = `# Preisliste\n\n_Erzeugt mit \`node scripts/preisliste.mjs\`, nicht von Hand ändern._\n\nMotorteile, Luftfilter, Aufladung und Auspuff kosten je nach PS-Gewinn an deinem Auto, darum drei Beispielautos im Serienzustand. Mit starkem neuem Motor werden sie teurer. Alles andere kostet bei jedem Auto gleich viel.\n`;
for (const [g, gn] of T.GROUPS) {
  h += `\n## ${gn}\n`;
  for (const [k, P] of Object.entries(T.PARTS)) {
    if (P.group !== g) continue;
    const L = P.items.map((it, i) => ({ it, i })).filter((x) => x.i && !x.it.fromKit).sort((a, b) => (a.it.ord ?? a.i) - (b.it.ord ?? b.i));
    h += `\n### ${P.name}\n\n`;
    if (VAR.includes(k)) h += `| Teil | ${zeigt.map((c) => NAME[c]).join(' | ')} |\n|---|${zeigt.map(() => '--:|').join('')}\n` + L.map(({ it, i }) => `| ${it.name} | ${zeigt.map((c) => eur(T.partPrice(st(c), k, i))).join(' | ')} |\n`).join('');
    else h += '| Teil | Preis |\n|---|--:|\n' + L.map(({ it, i }) => `| ${it.name} | ${eur(T.partPrice(st('mx5'), k, i))} |\n`).join('');
  }
}
const liste = (n, L) => `\n### ${n}\n\n| | Preis |\n|---|--:|\n` + L.map(([a, p]) => `| ${a} | ${p ? eur(p) : 'kostenlos'} |\n`).join('');
h += '\n## Lack und Folie\n' + liste('Lackfarben', T.PAINTS.map((p) => [p.name, p.price])) + liste('Lackarten', T.FINISHES.map((p) => [p.name, p.price])) + liste('Folien', T.LIVERIES.map((p) => [p.name, p.price]));
h += '\n## Autos\n' + liste('Autohaus', T.CARS.map((c) => [c.name, T.carPrice(c.id)]).sort((a, b) => a[1] - b[1]));
writeFileSync(new URL('../docs/preisliste.md', import.meta.url), h);

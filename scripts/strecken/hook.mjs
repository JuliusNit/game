// Node-Loader für Messskripte: Vite-Worker-Importe (?worker&inline) durch eine leere Klasse ersetzen
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(s, c, n) { if (s.includes('?worker')) return { url: 'data:text/javascript,export default class { postMessage() {} addEventListener() {} terminate() {} }', shortCircuit: true }; return n(s, c); }`));
// Browser-Abfragen, die die Welt beim Bauen braucht
globalThis.matchMedia ??= () => ({ matches: false });

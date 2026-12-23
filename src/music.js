// Prozedurale Musik im Stil der Rennspiele der 2000er, alles ohne Gesang und als eigene Stücke:
// Liquid Drum'n'Bass (ruhig, Garage), Liquid Rollers (mehr Energie, Fahren), harter DnB und
// instrumentaler Nu-Metal (Polizeijagd), ab und zu Big Beat mit Acid-Bass.
// Alles wird mit WebAudio synthetisiert und taktgenau vorausgeplant (Lookahead-Scheduler).
// Die Szene (garage / drive / chase) wählt das Stück, die Intensität (Tempo des Autos)
// schaltet Ebenen zu (Hi-Hats in 16teln, Reese-Bass, Melodie, Filter auf).

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const CH = {
  m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14], sus: [0, 5, 7, 10], add9: [0, 4, 7, 14], 7: [0, 4, 7, 10],
};
const PENTA = [0, 3, 5, 7, 10];

// ---------- Stücke ----------
// key = Grundton (MIDI, Oktave 2), prog = [Stufe in Halbtönen, Akkordtyp], bars = Takte je Akkord
export const SONGS = [
  { name: 'Nachtschicht', style: 'liquid', bpm: 172, key: 41, bars: 2, prog: [[0, 'm9'], [8, 'maj7'], [3, 'maj9'], [10, 'sus']], seed: 11 },
  { name: 'Regenasphalt', style: 'liquid', bpm: 174, key: 45, bars: 2, prog: [[0, 'm9'], [5, 'm7'], [10, 'maj7'], [8, 'maj9']], seed: 23 },
  { name: 'Uferlichter', style: 'liquid', bpm: 172, key: 38, bars: 2, prog: [[3, 'maj9'], [0, 'm9'], [8, 'maj7'], [7, 'm7']], seed: 37 },
  { name: 'Tunnelblick', style: 'rollers', bpm: 174, key: 43, bars: 2, prog: [[0, 'm9'], [0, 'm7'], [8, 'maj7'], [10, 'sus']], seed: 41 },
  { name: 'Ringstraße', style: 'rollers', bpm: 175, key: 40, bars: 2, prog: [[0, 'm9'], [10, 'add9'], [8, 'maj7'], [7, 'm7']], seed: 53 },
  { name: 'Hafenkante', style: 'rollers', bpm: 174, key: 42, bars: 1, prog: [[0, 'm9'], [8, 'maj9'], [3, 'maj7'], [10, 'sus']], seed: 59 },
  { name: 'Blaulicht', style: 'neuro', bpm: 174, key: 38, bars: 2, prog: [[0, 'm'], [1, 'M'], [0, 'm'], [6, 'm']], seed: 61 },
  { name: 'Fahndung', style: 'neuro', bpm: 176, key: 41, bars: 2, prog: [[0, 'm'], [0, 'm'], [8, 'M'], [7, 'm']], seed: 71 },
  { name: 'Stahlträger', style: 'metal', bpm: 100, key: 38, bars: 2, prog: [[0, 'm'], [0, 'm'], [1, 'M'], [0, 'm']], riff: 0, seed: 83 },
  { name: 'Kaltstart', style: 'metal', bpm: 96, key: 40, bars: 2, prog: [[0, 'm'], [3, 'M'], [0, 'm'], [6, 'm']], riff: 1, seed: 89 },
  { name: 'Rostlauf', style: 'metal', bpm: 104, key: 37, bars: 2, prog: [[0, 'm'], [0, 'm'], [5, 'm'], [1, 'M']], riff: 2, seed: 97 },
  { name: 'Säurebad', style: 'bigbeat', bpm: 132, key: 45, bars: 2, prog: [[0, 'm7'], [0, 'm7'], [5, 'm7'], [3, 'M']], seed: 101 },
  // --- Auskomponierte Stücke (2026-12-23): schneller, melodischer, ungewöhnlichere Harmonien ---
  // mel = 8 Takte Melodie, „Tonleiterstufe/Länge in 16teln“ (0 = Grundton, 7 = Oktave, # und b = Halbton, . = Pause)
  // arp = Arpeggio über den Akkord, dr/bass = eigene Muster, voice = Klang der Melodie, lift = Tonartwechsel im Schlussteil
  { name: 'Neonfieber', style: 'rollers', bpm: 178, key: 41, bars: 2, scale: 'dor', prog: [[0, 'm9'], [5, '7'], [10, 'maj7'], [8, 'maj7']], voice: 'super', lift: 2, seed: 103,
    arp: '0.2.1.3.0.2.3.1.', dr: { k: ['x.........x.....', 'x..x......x.....', 'x.........x..x..', 'x.x...x...x.....'] }, bass: ['r-.r..o-r-.r.-f-', 'r-.r..r-o-.f.-r-'],
    mel: ['4/3 7/3 8/2 9/4 8/2 7/2', '8/6 6/4 4/6', '5/3 7/3 9/2 10/4 9/2 7/2', '8/4 7/2 5/6 ./4', '6/3 8/3 10/2 12/4 10/2 8/2', '8/4 7/2 6/6 8/4', '9/3 7/3 9/2 11/4 9/2 7/2', '8/6 7/2 4/8'] },
  { name: 'Schwarzlicht', style: 'rollers', bpm: 180, key: 38, bars: 2, scale: 'harm', prog: [[0, 'm9'], [7, '7'], [8, 'maj7'], [5, 'm7']], voice: 'super', lift: 3, seed: 107,
    arp: '0123.123.0123.12', bass: ['r-.rr-.or-.rf-o-', 'r-.rr-.or-o-f-r-'],
    mel: ['0/2 2/2 4/2 7/6 6/2 7/2', '9/4 8/4 7/4 4/4', '8/2 6/2 4/2 10/6 9/2 8/2', '8/6 6/6 4/4', '5/2 7/2 9/2 11/6 10/2 9/2', '9/6 7/6 5/4', '10/2 9/2 7/2 10/6 9/2 7/2', '9/4 7/4 5/4 7/4'] },
  { name: 'Überholspur', style: 'rollers', bpm: 176, key: 40, bars: 1, scale: 'min', prog: [[0, 'm9'], [8, 'maj7'], [3, 'maj9'], [10, 'M'], [5, 'm7'], [0, 'm7'], [1, 'maj7'], [7, '7']], voice: 'super', lift: 1, seed: 109,
    arp: '3.2.0.1.3.2.1.0.', dr: { k: ['x.....x...x.....', 'x.........x..x..', 'x.....x...x.....', 'x.x.......x.....'] },
    mel: ['7/2 ./1 7/2 ./1 9/4 8/2 7/4', '9/6 7/4 5/6', '8/2 ./1 8/2 ./1 11/4 9/2 8/4', '10/6 8/4 6/6', '10/2 ./1 10/2 ./1 12/4 11/2 10/4', '11/6 9/4 7/6', '7/3 10/3 8b/2 7/8', '8/3 10/3 8/2 6#/8'] },
  { name: 'Polarlicht', style: 'rollers', bpm: 182, key: 45, oct: 12, bars: 2, scale: 'min', prog: [[8, 'maj7'], [10, 'add9'], [0, 'm9'], [3, 'maj9']], voice: 'super', lift: 2, seed: 113,
    arp: '0121323121012132', bass: ['r-..r-.rr-..o-.f', 'r-..r-.ro-..f-.r'],
    mel: ['7/6 9/6 11/4', '12/3 11/3 9/2 7/8', '8/6 10/6 13/4', '12/3 10/3 8/2 6/8', '11/6 9/6 7/4', '8/3 9/3 11/2 14/8', '13/6 11/6 9/4', '10/3 11/3 8/2 6/8'] },
  { name: 'Glasregen', style: 'liquid', bpm: 176, key: 43, oct: 12, bars: 2, scale: 'lyd', prog: [[0, 'maj9'], [2, 'M'], [9, 'm7'], [11, 'm7']], voice: 'bell', lift: 2, seed: 127,
    arp: '0..1..2..3..2.1.', dr: { k: ['x.....x...x.....', 'x.........x.....', 'x.....x...x.....', 'x.......x.x.....'], s: ['....x..g....x...', '....x..g.g..x...', '....x..g....x..g', '....x..g..g.x...'] },
    mel: ['4/3 6/3 8/4 6/2 4/4', '2/6 4/2 6/8', '5/3 8/3 10/4 8/2 5/4', '8/6 5/2 3/8', '7/3 9/3 11/4 9/2 7/4', '9/6 7/2 5/8', '8/3 10/3 12/4 10/2 8/4', '10/6 8/2 6/8'] },
  { name: 'Mitternachtsblau', style: 'liquid', bpm: 177, key: 40, bars: 2, scale: 'min', prog: [[0, 'm9'], [10, '7'], [8, 'maj9'], [7, '7']], voice: 'bell', lift: 3, seed: 131,
    arp: '..0.1..2..3.2..1', bass: ['r-----r---o-f---', 'r-----r---f-r-o-'],
    mel: ['11/4 9/2 8/2 7/4 ./2 4/2', '7/2 8/2 9/4 8/4 4/4', '10/4 8/2 7/2 6/4 ./2 5/2', '6/2 8/2 10/4 12/4 10/4', '9/4 7/2 6/2 5/4 ./2 4/2', '5/2 7/2 9/4 11/4 9/4', '8/4 6#/2 8/2 10/4 ./2 8/2', '11/4 10/4 8/4 6#/4'] },
  { name: 'Großalarm', style: 'neuro', bpm: 180, key: 40, bars: 2, scale: 'phd', prog: [[0, 'M'], [1, 'M'], [0, 'M'], [10, 'm']], voice: 'super', lift: 1, seed: 137,
    arp: '0.12.01.2.01.21.', bass: ['r--r--o-r--r-o-r', 'r--r--r-o--r-f-o'],
    mel: ['7/2 8/2 9/2 8/2 7/4 6/4', '7/6 4/2 7/8', '8/2 10/2 12/2 10/2 8/4 10/4', '10/6 8/2 5/8', '9/2 10/2 11/2 10/2 9/4 8/4', '9/6 8/2 7/8', '10/2 8/2 6/2 8/2 10/4 12/4', '10/4 8/4 6/4 8/4'] },
  { name: 'Hetzjagd', style: 'neuro', bpm: 184, key: 38, bars: 1, scale: 'harm', prog: [[0, 'm'], [8, 'M'], [5, 'm'], [7, 'M'], [0, 'm'], [3, 'M'], [1, 'M'], [7, 'M']], voice: 'super', lift: 2, seed: 139,
    arp: '012.012.012.0121', dr: { k: ['x.........x.....', 'x..x......x..x..', 'x.....x...x.....', 'x.x...x...x..x..'] },
    mel: ['7/1 7/1 9/2 7/2 ./2 11/4 9/4', '11/1 11/1 12/2 11/2 ./2 9/4 7/4', '10/1 10/1 12/2 10/2 ./2 9/2 7/2 5/4', '8/1 8/1 10/2 11/2 ./2 8/4 6/4', '7/1 7/1 9/2 11/2 ./2 14/4 11/4', '13b/4 11/4 9/4 8/4', '12/4 10/4 8b/8', '8/2 10/2 11/4 13/8'] },
  // Nur während einer Lieferung für Voss (nur: 'liefer'): tickt nervös, bleibt angespannt, ohne Jagd zu sein
  { name: 'Heiße Ware', style: 'neuro', nur: 'liefer', bpm: 172, key: 41, bars: 2, scale: 'harm', prog: [[0, 'm9'], [8, 'maj7'], [5, 'm7'], [7, '7']], voice: 'bell', lift: 1, seed: 167,
    arp: '0.0.1.0.2.0.1.0.', dr: { k: ['x.........x.....', 'x.........x..x..', 'x.........x.....', 'x..x......x.....'] }, bass: ['r-....r-..r-.f-.', 'r-....r-..o-.f-.'],
    mel: ['7/2 ./2 7/2 8/2 7/4 ./4', '4/2 ./2 4/2 5/2 4/8', '8/2 ./2 8/2 9/2 8/4 7/4', '5/6 4/2 2/8', '9/2 ./2 9/2 10/2 9/4 8/4', '11/6 9/2 8/8', '10/3 8/3 6/2 8/8', '7/4 6/4 4/8'] },
  { name: 'Kalter Schweiß', style: 'neuro', nur: 'liefer', bpm: 178, key: 38, bars: 2, scale: 'phr', prog: [[0, 'm7'], [1, 'maj7'], [10, 'm7'], [8, 'maj7']], voice: 'super', lift: 2, seed: 173,
    arp: '01.01.2.01.01.3.', bass: ['r-.r..r-.r..o-f-', 'r-.r..r-.r..f-o-'],
    mel: ['0/2 1/2 0/2 4/6 ./4', '0/2 1/2 0/2 5/6 4/4', '2/2 4/2 5/2 7/6 5/4', '4/4 1/4 0/8', '7/2 8/2 7/2 11/6 ./4', '10/2 8/2 7/2 8/6 4/4', '9/2 8/2 7/2 5/6 4/4', '5/4 4/4 1/8'] },
  { name: 'Wellenbrecher', style: 'metal', bpm: 138, key: 38, bars: 1, scale: 'min', prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], lift: 2, seed: 149,
    riffs: { a: 'x.xxx.xxx.xx0-3-x.xxx.xx5---3---', b: '0-----0-0---x.xx8-----8-8---x.xx3-----3-3---x.xxa-----a-a---x.xx' },
    mel: ['7/6 9/2 11/4 9/4', '12/6 11/2 9/8', '11/6 9/2 13/4 11/4', '10/6 8/2 10/8', '14/6 13/2 11/4 9/4', '12/4 11/2 9/2 7/8', '9/4 11/4 13/4 11/4', '10/4 8/4 6/8'] },
  // 7/8-Takt: 14 statt 16 Sechzehntel, stolpert absichtlich nach vorn
  { name: 'Schieflage', style: 'metal', bpm: 150, key: 40, bars: 1, steps: 14, scale: 'phr', prog: [[0, 'm'], [8, 'M'], [5, 'm'], [1, 'M']], lift: 1, seed: 151,
    riffs: { a: 'x.xx.x0-x.1---x.xx.x0-3---1-', b: '0-----x.0---x.8-----x.8---x.5-----x.5---x.1-----x.1---3-', down: '0-------------x.x...x.x.....' }, dr: { s: '....x.....x...', h: 'x.x.x.x.x.x.x.' },
    mel: ['7/4 9/4 11/6', '12/4 11/4 9/6', '10/4 12/4 10/6', '10/4 8/4 5/6', '11/4 9/4 7/6', '9/4 11/4 12/6', '14/4 12/4 10/6', '8/4 10/4 12/6'] },
  { name: 'Vollgasromantik', style: 'metal', bpm: 144, key: 37, bars: 1, scale: 'dor', prog: [[0, 'm'], [3, 'M'], [5, 'M'], [10, 'M']], lift: 3, seed: 157,
    riffs: { a: 'xxx.xxx.0---3---xxx.xxx.5---3-2-', b: '0---0-0-x.0-0---3---3-3-x.3-3---5---5-5-x.5-5---a---a-a-x.a-a---' },
    mel: ['4/2 7/2 9/4 8/2 7/6', '9/2 11/2 13/4 11/2 9/6', '10/2 12/2 14/4 12/2 10/6', '13/2 12/2 10/4 8/8', '11/2 9/2 7/4 9/2 11/6', '13/2 11/2 9/4 11/2 13/6', '14/4 12/4 10/4 12/4', '13/4 10/4 8/8'] },
  { name: 'Flipperkugel', style: 'bigbeat', bpm: 142, key: 43, oct: 12, bars: 2, scale: 'dor', prog: [[0, 'm7'], [5, '7'], [0, 'm7'], [10, 'M']], voice: 'super', lift: 2, seed: 163,
    arp: '0..2..1..3..2.0.',
    mel: ['7/2 ./1 7/1 9/2 7/2 ./2 6/2 4/4', '7/6 ./2 4/2 6/2 7/4', '10/2 ./1 10/1 12/2 10/2 ./2 9/2 7/4', '10/6 ./2 7/2 9/2 10/4', '11/2 ./1 11/1 9/2 7/2 ./2 9/2 11/4', '9/6 ./2 8/2 7/2 4/4', '13/2 ./1 13/1 12/2 10/2 ./2 8/2 10/4', '8/6 ./2 6/2 8/2 10/4'] },
];
const SCALES = {
  min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11],
  phr: [0, 1, 3, 5, 7, 8, 10], phd: [0, 1, 4, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11],
};
// Auskomponierte Melodie einlesen: je Takt eine Liste { st, len, n (Halbtöne über dem Grundton), h (zweite Stimme, Terz tiefer) }
export function parseMel(song) {
  const sc = SCALES[song.scale], at = (d) => sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  return song.mel.map((bar) => {
    let st = 0; const out = [];
    for (const tok of bar.split(' ')) {
      const [a, l] = tok.split('/'), len = +l;
      if (a !== '.') { const d = parseInt(a, 10), acc = a.endsWith('#') ? 1 : a.endsWith('b') ? -1 : 0; out.push({ st, len, n: at(d) + acc, h: acc ? null : at(d - 2) }); }
      st += len;
    }
    return out;
  });
}
const STYLE_NAME = { liquid: 'Liquid DnB', rollers: 'Liquid Rollers', neuro: 'Drum & Bass', metal: 'Nu-Metal', bigbeat: 'Big Beat' };
// Welche Stile in welcher Szene laufen (Gewichte)
const POOLS = {
  garage: { liquid: 1 },
  drive: { liquid: 3, rollers: 4, metal: 1.5, bigbeat: 1 },
  chase: { neuro: 3, metal: 2 },
  liefer: { neuro: 1 }, // nur die Stücke mit nur: 'liefer'
};

// ---------- Muster (16tel je Takt) ----------
// x = Schlag, X = Akzent, g = leiser Geisterschlag, o = offene Hi-Hat, . = Pause
const DR = {
  liquid: { k: ['x.........x.....', 'x.........x.....', 'x.........x.....', 'x.......x.x.....'], s: ['....x.......x...', '....x.......x...', '....x.......x..g', '....x..g....x...'],
    h: '..x...x...x...x.', h16: 'xgxgxgxgxgxgxgxg', ride: 'x...x...x...x...' },
  rollers: { k: ['x.........x.....', 'x.........x..x..', 'x.........x.....', 'x.x.......x.....'], s: ['....x..g.g..x...', '....x.......x..g', '....x..g.g..x...', '....x...g...x.gg'],
    h: '..x...x...x...x.', h16: 'xgxxxgxxxgxxxgxx', ride: 'x.x.x.x.x.x.x.x.' },
  neuro: { k: ['x.........x.....', 'x......x..x.....', 'x.........x.....', 'x.x.......x..x..'], s: ['....x.......x...', '....x.......x...', '....x.......x..g', '....x...g...x.x.'],
    h: 'x.x.x.x.x.x.x.x.', h16: 'xgxgXgxgxgxgXgxg', ride: '..o...o...o...o.' },
  bigbeat: { k: ['x.....x...x.....', 'x.....x...x..x..', 'x.....x...x.....', 'x..x..x...x.....'], s: ['....x.......x...', '....x..g....x...', '....x.......x..g', '....x..g.g..x.x.'],
    h: 'x.x.x.x.x.x.x.x.', h16: 'x.xox.xox.xox.xo', ride: '..o...o...o...o.' },
};
// Bass: r = Grundton, o = Oktave, f = Quinte, m = kleine Septime, - = halten, . = aus
const BASS = {
  liquid: ['r---------r---f-', 'r---------r-----'],
  rollers: ['r-.r-.r.r-.r-.o.', 'r-.r-.r.r--.o-f.'],
  neuro: ['r-------r---r-o-', 'r---r-------o-r-'],
  bigbeat: ['r.ro.r.mr.rf.ro.', 'r.r.o.rmr.fro.r.'],
};
// Nu-Metal-Riffs über 2 Takte (32 16tel): x = abgedämpfter Grundton-Chug,
// 0-9/a/b = offener Powerchord auf dieser Stufe (Halbtöne), - = klingen lassen, . = Pause
const RIFFS = [
  { a: 'x.x.xx.0--x.x.xx.x.x.xx.3---1---', b: '0-----x.x.0---x.1-----x.x.6-----' },
  { a: 'xx.xx.x.0---x.xxxx.xx.x.3--.1---', b: 'x.xx.x.x5---x.xx3---x.xx1---0---' },
  { a: 'x.xxx.xxx.x.0-1-x.xxx.xxx.x.6-5-', b: '0-------1-------0-------6---5---' },
];
const METAL_DR = { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' };

// ---------- Zufall mit Startwert (jedes Stück klingt jedes Mal gleich) ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Melodie-Motiv über 2 Takte aus der Moll-Pentatonik (Rhythmus aus einer Vorlage, Töne als Zufallsweg)
function makeMotif(song) {
  const r = rng(song.seed);
  const rhythms = {
    liquid: [[0, 6], [6, 4], [10, 6], [16, 3], [19, 3], [22, 10]],
    rollers: [[0, 3], [3, 3], [6, 4], [10, 2], [12, 4], [16, 6], [22, 2], [24, 8]],
    neuro: [[0, 2], [2, 2], [4, 4], [8, 8], [16, 2], [18, 2], [20, 4], [24, 8]],
    metal: [[0, 4], [4, 4], [8, 4], [12, 4], [16, 4], [20, 4], [24, 4], [28, 4]],
    bigbeat: [[0, 2], [3, 2], [6, 2], [8, 8], [16, 2], [19, 2], [22, 2], [24, 8]],
  }[song.style];
  let idx = 5 + Math.floor(r() * 3);
  return rhythms.map(([st, len], i) => {
    if (song.style === 'metal') return { st, len, n: i % 2 ? 1 : 0 }; // unheimlicher Halbtonschritt
    idx += Math.floor(r() * 5) - 2; idx = Math.max(3, Math.min(10, idx));
    const deg = PENTA[idx % 5] + 12 * Math.floor(idx / 5);
    return { st, len, n: deg };
  });
}

function voicing(key, deg, type) {
  let r = key + deg;
  while (r < 50) r += 12;
  while (r >= 62) r -= 12;
  return CH[type].map((i) => r + i);
}
function bassRoot(key, deg) { let r = key + deg; while (r < 28) r += 12; while (r >= 40) r -= 12; return r; }

export class Music {
  constructor(audio) {
    this.audio = audio;
    this.on = true; this.vol = 1;
    this.scene = 'garage';
    this.target = 0.1; this.inten = 0.1;
    this.song = null;
    this.onSong = null; // Rückmeldung „jetzt läuft …“
    this.history = [];
  }

  // Aufbau der Signalkette (einmal, sobald der AudioContext existiert)
  init(ctx = this.audio.ctx, dest = this.audio.master) {
    if (this.ctx || !ctx) return;
    this.ctx = ctx;
    this.out = ctx.createGain(); this.out.gain.value = this.on ? 0.42 * this.vol * (this.duckK ?? 1) : 0;
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 18000; this.tone.Q.value = 0.5;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    this.bus = ctx.createGain();
    this.bus.connect(this.tone); this.tone.connect(comp); comp.connect(this.out); this.out.connect(dest);
    // Hall (künstliche Impulsantwort aus abklingendem Rauschen, stereo)
    const len = Math.floor(ctx.sampleRate * 1.6);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    const r = rng(7);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * (1 - i / len) ** 3; }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    const vg = ctx.createGain(); vg.gain.value = 0.35; this.verb.connect(vg); vg.connect(this.bus);
    // Echo (punktierte Achtel, wird je Stück aufs Tempo gestellt)
    this.dly = ctx.createDelay(1.5); this.dlyFb = ctx.createGain(); this.dlyFb.gain.value = 0.38;
    const dlf = ctx.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2600;
    this.dly.connect(dlf); dlf.connect(this.dlyFb); this.dlyFb.connect(this.dly); dlf.connect(this.bus); dlf.connect(this.verb);
    // Rauschen für Schlagzeug
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
    this.noise = nb;
    // Verzerrung (Gitarre, Neuro-Bass, Acid)
    this.curves = {};
    for (const [k, amt] of [['hard', 18], ['mid', 5], ['soft', 2]]) {
      const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * amt) / Math.tanh(amt); } this.curves[k] = c;
    }
    this.nextT = ctx.currentTime + 0.1; this.step = 0; this.bar = 0;
  }

  // Wird bei jedem Bild aufgerufen: Szene und Intensität (0..1)
  update(scene, intensity) {
    if (!this.ctx) { if (this.audio.ctx) this.init(); else return; }
    if (scene !== this.scene) { this.pendingScene = scene; }
    this.target = Math.max(0, Math.min(1, intensity));
    this.tone.frequency.setTargetAtTime(this.on ? (scene === 'garage' ? 2600 : 2500 + this.inten * 16000) : 18000, this.ctx.currentTime, 0.4);
    if (!this.timer && this.on) this.timer = setInterval(() => this.pump(), 25);
    this.pump();
  }

  setOn(on) {
    this.lastPump = 0;
    this.on = on;
    if (!this.ctx) return;
    this.out.gain.setTargetAtTime(on ? 0.42 * this.vol * (this.duckK ?? 1) : 0, this.ctx.currentTime, 0.3);
    if (!on && this.timer) { clearInterval(this.timer); this.timer = null; }
    if (on) { this.nextT = this.ctx.currentTime + 0.1; this.step = 0; this.song = null; }
  }
  // Lautstärke 0..1; 0 = Musik aus
  setVolume(v) {
    this.vol = v;
    if (v <= 0) { if (this.on) this.setOn(false); return; }
    if (!this.on) this.setOn(true);
    else if (this.ctx) this.out.gain.setTargetAtTime(0.42 * v * (this.duckK ?? 1), this.ctx.currentTime, 0.1);
  }
  next() { this.forceNext = true; }
  // Musik leiser, solange jemand funkt (0..1)
  duck(k) { this.duckK = k; if (this.ctx && this.on) this.out.gain.setTargetAtTime(0.42 * this.vol * k, this.ctx.currentTime, 0.15); }

  // Plant alle Noten bis kurz in die Zukunft
  pump(horizon = 0.15) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    // Messung: Planer kam zu spät dran (Hauptthread hing) → Noten fallen aus oder kommen verspätet
    const w = performance.now();
    if (this.lastPump && w - this.lastPump > 140) window.__mess?.count('Musik-Lücke', w - this.lastPump);
    this.lastPump = w;
    if (this.nextT < now && this.song) window.__mess?.count('Note zu spät');
    if (this.nextT < now - 0.2) { this.nextT = now + 0.05; this.step = 0; } // Tab war im Hintergrund
    while (this.nextT < now + horizon) {
      if (this.step === 0) this.barStart();
      this.playStep(this.step, this.nextT);
      this.nextT += 60 / this.song.bpm / 4;
      this.step = (this.step + 1) % (this.song.steps || 16);
    }
  }

  pick(scene) {
    const pool = POOLS[scene] || POOLS.drive;
    // nicht dieselben Stücke kurz hintereinander; seltene Stile (Metal, Big Beat) nicht zweimal am Stück
    const last = this.song && this.song.style;
    const passt = (s) => pool[s.style] && (s.nur ? s.nur === scene : scene !== 'liefer');
    const cands = SONGS.filter((s) => passt(s) && !this.history.slice(-6).includes(s) && !(s.style === last && (last === 'metal' || last === 'bigbeat')));
    const list = cands.length ? cands : SONGS.filter((s) => passt(s) && s !== this.song);
    const w = (s) => pool[s.style] * (s.mel ? 1.6 : 1); // die melodischen Stücke kommen öfter
    let sum = 0; for (const s of list) sum += w(s);
    let x = Math.random() * sum;
    for (const s of list) { x -= w(s); if (x <= 0) return s; }
    return list[0];
  }

  startSong(song, skipIntro) {
    this.song = song; this.history.push(song); if (this.history.length > 8) this.history.shift();
    const metal = song.style === 'metal';
    this.introLen = metal || song.mel ? 4 : 8; // die neuen Stücke kommen schneller zur Sache
    this.cycleLen = metal ? 16 : 24;
    this.bar = skipIntro ? this.introLen : (this.scene === 'garage' ? 0 : this.introLen / 2);
    this.cycles = 0;
    this.maxCycles = metal ? 3 : 3 + Math.floor(Math.random() * 2);
    this.motif = song.mel ? null : makeMotif(song);
    this.mel = song.mel ? parseMel(song) : null;
    this.key = song.key;
    this.dly.delayTime.setValueAtTime(60 / song.bpm * 0.75, this.ctx.currentTime);
    this.dropNext = !!skipIntro;
    this.onSong && this.onSong(song.name, STYLE_NAME[song.style]);
  }

  barStart() {
    // Intensität nur am Taktanfang nachziehen (Ebenen wechseln musikalisch, nicht mitten im Takt)
    this.inten += (this.target - this.inten) * 0.5;
    const sceneChange = this.pendingScene && this.pendingScene !== this.scene;
    if (!this.song) { if (this.pendingScene) this.scene = this.pendingScene; this.pendingScene = null; this.startSong(this.pick(this.scene), false); }
    else {
      this.bar++;
      const c = this.bar - this.introLen;
      const phraseEnd = c >= 0 && c % 4 === 0;
      if (sceneChange && (this.pendingScene === 'chase' || phraseEnd || this.song.style === 'metal' || this.bar < this.introLen)) {
        // Jagd beginnt: sofort hartes Stück mit Einschlag. Sonst am Phrasenende wechseln.
        const urgent = this.pendingScene === 'chase';
        this.leaving = this.scene;
        this.scene = this.pendingScene; this.pendingScene = null;
        const pool = POOLS[this.scene];
        // Jagd vorbei -> immer ein neues Stück zum Durchatmen
        if (!pool[this.song.style] || (this.song.nur === 'liefer') !== (this.scene === 'liefer') || urgent || this.leaving === 'chase') this.startSong(this.pick(this.scene), urgent);
      } else if (this.forceNext || (c >= 0 && c % this.cycleLen === 0 && c > 0 && ++this.cycles >= this.maxCycles)) {
        this.forceNext = false;
        this.startSong(this.pick(this.scene), false);
      }
    }
    // Abschnitt bestimmen
    const s = this.song, c = this.bar - this.introLen;
    let sec;
    if (c < 0) sec = 'intro';
    else {
      const p = c % this.cycleLen;
      if (s.style === 'metal' && s.mel) sec = p < 4 ? 'A' : p < 12 ? 'B' : p < 14 ? 'down' : 'A';
      else if (s.style === 'metal') sec = p < 8 ? 'A' : p < 12 ? 'B' : p < 14 ? 'down' : 'A';
      else sec = p < 8 ? 'A' : p < 16 ? 'B' : p < 20 ? 'break' : 'build';
    }
    const p = c < 0 ? c + this.introLen : (c % this.cycleLen);
    this.sec = sec;
    this.secBar = s.style === 'metal' ? p : (sec === 'build' ? p - 20 : sec === 'break' ? p - 16 : p % 8);
    if (s.mel && s.style !== 'metal' && sec === 'intro') this.secBar = p + 4;
    // Takt innerhalb der Melodie/Akkordfolge, gezählt ab dem Drop; Schlussteil eine Tonart höher
    const pb = s.mel ? (((c - (s.style === 'metal' ? 4 : 0)) % 8) + 8) % 8 : this.bar;
    this.melBar = pb;
    this.key = s.key + (s.lift && this.cycles >= 2 ? s.lift : 0);
    this.fill = (s.style === 'metal' ? (p === 15 || (sec === 'intro' && p === this.introLen - 1)) : (sec === 'B' && p === 15) || (sec === 'A' && p === 7 && this.inten > 0.5));
    this.crash = (c >= 0 && p === 0) || this.dropNext;
    this.dropNext = false;
    const ci = Math.floor(Math.max(0, pb) / s.bars) % s.prog.length;
    this.chord = s.prog[ci];
    this.chordStart = pb % s.bars === 0;
  }

  // ---------- ein 16tel ----------
  playStep(i, t) {
    const s = this.song, st = s.style, I = s.mel && this.scene !== 'garage' ? Math.min(1, this.inten + 0.3) : this.inten, sec = this.sec;
    const garage = this.scene === 'garage';
    const sd = 60 / s.bpm / 4;
    const [deg, type] = this.chord;
    if (st === 'metal') return this.metalStep(i, t, sd);
    const d = s.dr ? { ...DR[st], ...s.dr } : DR[st];
    const v = (ch) => ch === 'X' ? 1.15 : ch === 'g' ? 0.3 : ch === 'o' ? 0.8 : ch === 'x' ? 1 : 0;
    const varIdx = (this.bar + (this.fill ? 3 : 0)) % 4;
    const drums = sec === 'A' || sec === 'B';
    const soft = garage || I < 0.25;

    if (i === 0 && this.crash) { this.cymbal(t, 0.22, 1.8); this.kick(t, 1); }
    // --- Schlagzeug ---
    if (drums) {
      const kc = d.k[varIdx][i];
      if (kc !== '.' && !(i === 0 && this.crash)) this.kick(t, (soft ? 0.6 : 0.95) * v(kc));
      const sc = this.fill && i >= 12 ? (i % 1 === 0 ? 'x' : '.') : d.s[varIdx][i];
      if (sc !== '.') this.snare(t, (soft ? 0.25 : 0.55) * v(sc), st, this.fill && i >= 12 ? 0.6 + (i - 12) * 0.1 : 1);
      const hc = (I > 0.55 && !soft ? d.h16 : d.h)[i];
      if (hc !== '.') this.hat(t, (soft ? 0.05 : 0.09) * v(hc), hc === 'o');
      if (d.ride[i] !== '.' && (sec === 'B' || st === 'liquid')) this.ride(t, soft ? 0.025 : 0.04, d.ride[i] === 'o');
    } else if (sec === 'intro') {
      if (this.secBar >= 4 && d.h[i] !== '.') this.hat(t, 0.05, false);
      if (this.secBar >= 4 && (i === 0 || i === 10)) this.kick(t, 0.35);
      if (this.secBar === 7 && i >= 8 && i % 2 === 0) this.snare(t, 0.15 + (i - 8) * 0.04, st, 1);
    } else if (sec === 'break') {
      if (st !== 'liquid' && i % 4 === 2) this.hat(t, 0.04, false);
    } else if (sec === 'build') {
      const div = [4, 4, 2, 1][this.secBar] || 1;
      if (i % div === 0) this.snare(t, 0.12 + (this.secBar * 16 + i) / 64 * 0.4, st, 1);
      if (this.secBar === 2 && i === 0) this.riser(t, sd * 16 * 2, 0.12);
    }

    // --- Bass ---
    if (sec !== 'break' && !(sec === 'intro' && this.secBar < 4)) {
      const bp = (s.bass || BASS[st])[this.bar % 2];
      const bc = bp[i];
      if (bc !== '.' && bc !== '-') {
        let len = 1; while (i + len < 16 && bp[i + len] === '-') len++;
        const root = bassRoot(this.key, deg);
        const n = root + (bc === 'o' ? 12 : bc === 'f' ? 7 : bc === 'm' ? 10 : 0);
        const dur = len * sd * 0.95;
        if (st === 'bigbeat') this.acid(t, n + 12, dur, 0.17, i % 4 === 0, sd);
        else {
          this.sub(t, n, dur, sec === 'intro' ? 0.25 : st === 'neuro' ? 0.3 : 0.42);
          const reese = st === 'neuro' || (st === 'rollers' && I > 0.35) || (st === 'liquid' && I > 0.75 && sec === 'B');
          if (reese && !garage) this.reese(t, n + 12, dur, st === 'neuro' ? 0.12 : 0.09, st === 'neuro', s.bpm);
        }
      }
    }

    // --- Akkorde ---
    if (i === 0 && this.chordStart) {
      const notes = voicing(this.key, deg, type);
      const barDur = sd * 16 * s.bars;
      if (st === 'neuro') { if (sec !== 'A') this.pad(t, notes, barDur, 0.05, 700); }
      else this.pad(t, notes, barDur, st === 'bigbeat' ? 0.035 : 0.06, st === 'liquid' ? 1400 : 1900);
    }
    // E-Piano (Liquid/Rollers) bzw. Stabs (Neuro/Big Beat)
    const notes = voicing(this.key, deg, type);
    if (st === 'liquid' || st === 'rollers') {
      const comp = st === 'liquid' ? '..x.......x...x.' : 'x.....x...x...x.';
      if (comp[i] === 'x' && sec !== 'build') for (const n of notes.slice(1)) this.epiano(t, n + 12, sd * 5, 0.045);
    } else if (st === 'neuro' && (sec === 'B' || sec === 'break') && (i === 0 || i === 6 || i === 10)) this.stab(t, notes, sd * 1.5, 0.05);
    else if (st === 'bigbeat' && sec === 'B' && (i === 0 || i === 3)) this.stab(t, notes, sd * 2, 0.04);

    // --- Melodie ---
    if (s.arp && sec !== 'break' && s.arp[i] !== '.') {
      const q = +s.arp[i];
      this.pluck(t, notes[q % notes.length] + 12 + (q >= notes.length ? 12 : 0), sd * 2, sec === 'B' ? 0.028 : 0.042, i % 4 < 2 ? -0.45 : 0.45);
    }
    if (this.mel) {
      // A: Motiv leise angezupft (zweite Hälfte), B und Break: volle Melodie, ab dem zweiten Durchgang zweistimmig
      const m = this.mel[this.melBar].find((q) => q.st === i);
      const full = sec === 'B' || sec === 'break';
      if (m && (full || (sec === 'A' && this.melBar >= 4))) {
        const base = this.key + (s.oct || 24), dur = m.len * sd;
        if (!full) this.pluck(t, base + m.n, dur, 0.07, 0);
        else {
          this.voice(s.voice, t, base + m.n, dur, 1);
          if (m.h !== null && this.cycles >= 1 && m.len >= 2) this.voice(s.voice, t, base + m.h, dur, 0.45);
        }
      }
      return;
    }
    const leadOn = (sec === 'B' && (I > 0.3 || garage)) || (sec === 'break' && st !== 'bigbeat');
    if (leadOn) {
      const pos = (this.bar % 2) * 16 + i;
      const m = this.motif.find((q) => q.st === pos);
      if (m) {
        let n = this.key + 24 + m.n;
        if (this.bar % 8 >= 6 && m === this.motif[this.motif.length - 1]) n += 2;
        this.lead(t, n, m.len * sd, st === 'liquid' ? 0.06 : 0.05, st);
      }
    }
  }

  metalStep(i, t, sd) {
    const s = this.song, sec = this.sec, riffs = s.riffs || RIFFS[s.riff || 0], steps = s.steps || 16;
    const dr = s.dr || METAL_DR;
    const m = this.mel && this.mel[this.melBar].find((q) => q.st === i);
    const root = this.key; // Gitarre tief gestimmt (Drop-D bzw. Drop-C#), Bass eine Oktave darunter
    if (i === 0 && this.crash) this.cymbal(t, 0.25, 2.2);
    if (sec === 'intro') {
      // Einstieg: hallender Akkord und das Lead-Motiv, im letzten Takt ein Trommelwirbel
      if (i === 0 && this.secBar === 0) this.guitar(t, [root, root + 7, root + 12], sd * 16 * 2, 0.22, false);
      if (this.secBar === 2 && i === 0) this.guitar(t, [root + this.chord[0], root + this.chord[0] + 7, root + this.chord[0] + 12], sd * 16 * 2, 0.22, false);
      if (this.mel) { if (m && this.secBar < 3) this.pluck(t, root + 24 + m.n, m.len * sd, 0.09, 0); }
      else if (this.secBar < 3 && i % 4 === 0) this.lead(t, root + 36 + (i % 8 ? 1 : 0), sd * 4, 0.04, 'metal');
      if (this.secBar === 3 && i % 2 === 0) { this.snare(t, 0.2 + i * 0.025, 'metal', 1); if (i % 4 === 0) this.kick(t, 0.8); }
      return;
    }
    const pat = sec === 'down' ? riffs.down || '0---------------x.x.....x.x.....' : sec === 'B' ? riffs.b : riffs.a;
    const pos = ((this.mel ? this.melBar : this.bar) % (pat.length / steps)) * steps + i;
    const ch = pat[pos];
    if (ch !== '.' && ch !== '-') {
      let len = 1; while (pos + len < pat.length && pat[pos + len] === '-') len++;
      if (ch === 'x') this.guitar(t, [root, root + 7], sd * 0.9, 0.3, true);
      else { const o = parseInt(ch, 16); const r = root + o; this.guitar(t, [r, r + 7, r + 12], len * sd * 0.98, 0.26, false); }
      if (ch === 'x' || sec !== 'down') this.kick(t, ch === 'x' ? 0.75 : 0.95);
      this.sub(t, root - 12 + (ch === 'x' ? 0 : parseInt(ch, 16)), (ch === 'x' ? 1 : len) * sd * 0.95, 0.22);
    }
    if (sec === 'down') { if (i === 8) this.snare(t, 0.6, 'metal', 1); if (i % 4 === 0) this.hat(t, 0.06, true); }
    else {
      if (this.fill && i >= 8) { if (i % 2 === 0) this.snare(t, 0.35 + (i - 8) * 0.04, 'metal', 1); }
      else if (dr.s[i] !== '.') this.snare(t, 0.6, 'metal', 1);
      if (dr.h[i] !== '.') this.hat(t, sec === 'B' ? 0.08 : 0.06, sec === 'B' && i % 4 === 2);
      if (sec === 'B' && (i === 0 || i === 8)) this.cymbal(t, 0.06, 0.8);
    }
    if (this.mel && sec === 'B' && m) {
      // Melodie auf der Leadgitarre, in der zweiten Hälfte zweistimmig
      this.voice('gtr', t, root + 24 + m.n, m.len * sd, 1);
      if (m.h !== null && this.melBar >= 4) this.voice('gtr', t, root + 24 + m.h, m.len * sd, 0.55);
    }
    if (!this.mel && sec === 'B' && i % 4 === 0) this.lead(t, root + 36 + this.chord[0] + ((pos / 4) % 2), sd * 4, 0.035, 'metal');
    if (sec === 'down' && i === 0 && this.secBar % 2 === 0) this.pad(t, voicing(this.key, 0, 'm'), sd * 32, 0.04, 600);
  }

  // ---------- Instrumente ----------
  noiseSrc(t, dur) {
    const n = this.ctx.createBufferSource(); n.buffer = this.noise; n.loop = true;
    n.start(t, Math.random() * 0.5); n.stop(t + dur);
    return n;
  }
  kick(t, v) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.09);
    g.gain.setValueAtTime(v * 0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.4);
    // Anschlag-Klick
    const n = this.noiseSrc(t, 0.02), f = c.createBiquadFilter(), g2 = c.createGain();
    f.type = 'highpass'; f.frequency.value = 2500; g2.gain.setValueAtTime(v * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    n.connect(f); f.connect(g2); g2.connect(this.bus);
  }
  snare(t, v, st, pitch = 1) {
    const c = this.ctx;
    const n = this.noiseSrc(t, 0.3), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = (st === 'metal' ? 2200 : 1800) * pitch; f.Q.value = 0.8;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + (st === 'liquid' ? 0.16 : 0.22));
    n.connect(f); f.connect(g); g.connect(this.bus);
    const o = c.createOscillator(), g2 = c.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(210 * pitch, t); o.frequency.exponentialRampToValueAtTime(160 * pitch, t + 0.06);
    g2.gain.setValueAtTime(v * 0.7, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g2); g2.connect(this.bus); o.start(t); o.stop(t + 0.12);
    const s = c.createGain(); s.gain.value = st === 'liquid' ? 0.5 : 0.25; g.connect(s); s.connect(this.verb);
  }
  hat(t, v, open) {
    const c = this.ctx, d = open ? 0.22 : 0.045;
    const n = this.noiseSrc(t, d + 0.02), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'highpass'; f.frequency.value = 7500;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(f); f.connect(g); g.connect(this.pan(0.25));
  }
  ride(t, v, open) {
    const c = this.ctx, n = this.noiseSrc(t, 0.5), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = open ? 8000 : 5200; f.Q.value = 2;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.3 : 0.45));
    n.connect(f); f.connect(g); g.connect(this.pan(-0.3));
  }
  cymbal(t, v, dur) {
    const c = this.ctx, n = this.noiseSrc(t, dur), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'highpass'; f.frequency.value = 4000;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.bus); g.connect(this.verb);
  }
  riser(t, dur, v) {
    const c = this.ctx, n = this.noiseSrc(t, dur), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur);
    n.connect(f); f.connect(g); g.connect(this.bus); g.connect(this.verb);
  }
  pan(x) {
    if (!this.ctx.createStereoPanner) return this.bus;
    this.pans ||= {};
    if (!this.pans[x]) { const p = this.ctx.createStereoPanner(); p.pan.value = x; p.connect(this.bus); this.pans[x] = p; }
    return this.pans[x];
  }
  sub(t, n, dur, v) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = mtof(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.setValueAtTime(v, t + dur - 0.03); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
    // Obertöne (sanft gesättigt), damit der Bass auch auf Handylautsprechern hörbar ist
    const h = c.createOscillator(), hs = c.createWaveShaper(), hf = c.createBiquadFilter(), hg = c.createGain();
    h.frequency.value = mtof(n) * 2; hs.curve = this.curves.mid; hf.type = 'lowpass'; hf.frequency.value = 900; hg.gain.value = 0.22;
    h.connect(hs); hs.connect(hf); hf.connect(hg); hg.connect(g); h.start(t); h.stop(t + dur + 0.02);
  }
  reese(t, n, dur, v, dirty, bpm) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.Q.value = dirty ? 6 : 2; f.frequency.value = dirty ? 500 : 900;
    for (const det of [-14, 14]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
    // Filter „wobbelt“ im Tempo (Achtel bzw. Viertel)
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = bpm / 60 * (dirty ? 2 : 1); lg.gain.value = dirty ? 450 : 250;
    l.connect(lg); lg.connect(f.frequency); l.start(t); l.stop(t + dur + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.setValueAtTime(v, t + dur - 0.03); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    if (dirty) { const sh = c.createWaveShaper(); sh.curve = this.curves.mid; f.connect(sh); sh.connect(g); } else f.connect(g);
    g.connect(this.bus);
  }
  acid(t, n, dur, v, accent, sd) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), sh = c.createWaveShaper(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = mtof(n);
    f.type = 'lowpass'; f.Q.value = 14;
    const top = 400 + this.inten * 2400 + (accent ? 1200 : 0);
    f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(180, t + sd * 1.5);
    sh.curve = this.curves.soft;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * (accent ? 1.3 : 1), t + 0.005);
    g.gain.setValueAtTime(v, t + dur - 0.02); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(sh); sh.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
  }
  pad(t, notes, dur, v, cut) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.7;
    notes.forEach((n, k) => {
      for (const det of [-9, 9]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det + (k - 2) * 2;
        const og = c.createGain(); og.gain.value = 1 / notes.length;
        o.connect(og);
        if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = det < 0 ? -0.5 : 0.5; og.connect(p); p.connect(f); } else og.connect(f);
        o.start(t); o.stop(t + dur + 1.2);
      }
    });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur * 0.3));
    g.gain.setValueAtTime(v, t + dur - 0.1); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.1);
    f.connect(g); g.connect(this.bus);
    const s = c.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(this.verb);
  }
  epiano(t, n, dur, v) {
    // E-Piano per FM: Modulator im Verhältnis 1:1, Modulationstiefe klingt schnell ab -> „Glocken-Anschlag“
    const c = this.ctx, f0 = mtof(n);
    const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f0; mod.frequency.value = f0;
    mg.gain.setValueAtTime(f0 * 1.6, t); mg.gain.exponentialRampToValueAtTime(f0 * 0.05, t + 0.35);
    mod.connect(mg); mg.connect(car.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.6);
    car.connect(g); g.connect(this.bus);
    const s = c.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(this.dly); s.connect(this.verb);
    car.start(t); mod.start(t); car.stop(t + dur + 0.7); mod.stop(t + dur + 0.7);
  }
  stab(t, notes, dur, v) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1;
    for (const n of notes) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = mtof(n + 12); o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    f.connect(g); g.connect(this.bus);
    const s = c.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(this.dly);
  }
  lead(t, n, dur, v, st) {
    const c = this.ctx, g = c.createGain();
    const o = c.createOscillator(); o.type = st === 'metal' ? 'sine' : st === 'neuro' ? 'square' : 'triangle'; o.frequency.value = mtof(n);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(n + 12);
    const g2 = c.createGain(); g2.gain.value = 0.3;
    // Vibrato
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = 0;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(mtof(n) * 0.01, t + Math.min(dur, 0.5));
    l.connect(lg); lg.connect(o.frequency);
    let src = o;
    if (st === 'neuro') { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; o.connect(f); src = f; }
    src.connect(g); o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03);
    g.gain.setValueAtTime(v * 0.8, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08);
    g.connect(this.bus);
    const s = c.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(this.dly); s.connect(this.verb);
    for (const x of [o, o2, l]) { x.start(t); x.stop(t + dur + 0.1); }
  }
  // Gezupfter Synth (Arpeggio, leises Motiv): ein Sägezahn, dessen Filter schnell zufällt
  pluck(t, n, dur, v, pan) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), len = Math.min(0.45, dur + 0.12);
    o.type = 'sawtooth'; o.frequency.value = mtof(n);
    f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(500, t + len * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(f); f.connect(g); g.connect(pan ? this.pan(pan) : this.bus);
    const s = c.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(this.dly);
    o.start(t); o.stop(t + len + 0.02);
  }
  // Melodiestimme: super = breite Sägezahn-Lead, bell = Glocke (FM), gtr = singende verzerrte Leadgitarre
  voice(kind, t, n, dur, k) {
    if (kind === 'bell') { this.epiano(t, n + 12, dur, 0.085 * k); this.lead(t, n, dur, 0.07 * k, 'liquid'); return; }
    const c = this.ctx, gtr = kind === 'gtr', f = c.createBiquadFilter(), g = c.createGain(), f0 = mtof(n), end = t + dur + 0.1;
    f.type = 'lowpass'; f.Q.value = gtr ? 1.2 : 0.8; f.frequency.value = gtr ? 3200 : 3000 + this.inten * 2500;
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.6;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(gtr ? 22 : 9, t + Math.min(dur, 0.4)); // Vibrato in Cent
    l.connect(lg); l.start(t); l.stop(end);
    const mix = c.createGain(); mix.gain.value = gtr ? 0.7 : 0.4;
    for (const det of gtr ? [-5, 5] : [-13, 0, 13]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f0; o.detune.value = det;
      if (gtr) { o.frequency.setValueAtTime(f0 * 0.944, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.045); } // Ton von unten anziehen
      lg.connect(o.detune); o.connect(mix); o.start(t); o.stop(end);
    }
    if (gtr) { const sh = c.createWaveShaper(); sh.curve = this.curves.mid; mix.connect(sh); sh.connect(f); } else mix.connect(f);
    const v = (gtr ? 0.1 : 0.2) * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.06);
    f.connect(g); g.connect(this.bus);
    const s = c.createGain(); s.gain.value = 0.4; g.connect(s); s.connect(this.dly); s.connect(this.verb);
  }
  guitar(t, notes, dur, v, mute) {
    // Verzerrte Gitarre: zwei verstimmte Sägezähne je Saite -> harte Verzerrung -> „Lautsprecher-Box“ (Filter)
    const c = this.ctx, pre = c.createGain(); pre.gain.value = 0.6;
    for (const n of notes) for (const det of [-7, 7]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det;
      o.connect(pre); o.start(t); o.stop(t + dur + 0.08);
    }
    const sh = c.createWaveShaper(); sh.curve = this.curves.hard; sh.oversample = '2x';
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = mute ? 160 : 800; pk.gain.value = mute ? 6 : -4; pk.Q.value = 1;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = mute ? 1100 : 3400; lp.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
    if (mute) g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    else { g.gain.setValueAtTime(v, t + dur - 0.04); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05); }
    pre.connect(sh); sh.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(g);
    // leicht in die Breite (zwei „Gitarren“ links/rechts)
    if (c.createStereoPanner) {
      const d = c.createDelay(0.05); d.delayTime.value = 0.012;
      const pl = c.createStereoPanner(), pr = c.createStereoPanner(); pl.pan.value = -0.6; pr.pan.value = 0.6;
      g.connect(pl); g.connect(d); d.connect(pr); pl.connect(this.bus); pr.connect(this.bus);
    } else g.connect(this.bus);
  }
}

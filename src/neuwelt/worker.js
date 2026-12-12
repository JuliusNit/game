// Hintergrund-Thread: baut Kacheln der neuen Welt (nur Zahlenfelder, siehe NeuWelt.chunkData)
import { NeuWelt } from './welt.js';
let W = null;
self.onmessage = (e) => {
  if (!W) W = new NeuWelt();
  if (e.data.towers) { W.setTowers(e.data.towers, e.data.walk, e.data.pave); return; }
  const { ci, cj, V } = e.data, d = W.chunkData(ci, cj, V), tr = [];
  for (const b of d.b) if (b) tr.push(b.pos.buffer, b.nor.buffer, b.col.buffer, b.tile.buffer, b.idx.buffer);
  self.postMessage(d, tr);
};

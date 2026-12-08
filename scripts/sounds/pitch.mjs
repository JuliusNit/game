// McLeod-style pitch on given segments: node seg.mjs dir file:start:end ...
import { MPEGDecoder } from 'mpg123-decoder';
import fs from 'fs'; import path from 'path';
const dir = process.argv[2]; const dec = new MPEGDecoder(); await dec.ready;
const cache = {};
function load(f){ if(cache[f]) return cache[f]; const r=dec.decode(fs.readFileSync(path.join(dir,f))); const ch=r.channelData,n=ch[0].length,m=new Float32Array(n); for(const c of ch) for(let i=0;i<n;i++) m[i]+=c[i]/ch.length; return cache[f]={x:m,sr:r.sampleRate}; }
function nsdf(y,s){ const n=y.length, maxL=Math.floor(s/20), minL=Math.floor(s/1200); const v=[]; for(let L=0;L<=maxL;L++){ let ac=0,m=0; for(let i=0;i+L<n;i++){ac+=y[i]*y[i+L]; m+=y[i]*y[i]+y[i+L]*y[i+L];} v.push(2*ac/(m||1)); }
  // peaks after first negative zero crossing
  let i=1; while(i<v.length && v[i]>0) i++; const peaks=[]; for(;i<v.length-1;i++) if(v[i]>v[i-1]&&v[i]>=v[i+1]&&v[i]>0&&i>=minL) peaks.push([i,v[i]]);
  if(!peaks.length) return [0,0]; const mx=Math.max(...peaks.map(p=>p[1])); const p=peaks.find(p=>p[1]>=0.85*mx); return [s/p[0], p[1]]; }
for (const a of process.argv.slice(3)) { const [f,st,en]=a.split(':'); await dec.reset(); const {x,sr}=load(f); const ds=2, s=sr/ds; const res=[];
  for(let t=+st;t+0.1<=+en;t+=0.1){ const a0=Math.floor(t*sr), n=Math.floor((+process.env.W||0.08)*s); const y=new Float32Array(n); for(let i=0;i<n;i++) y[i]=(x[a0+i*ds]+x[a0+i*ds+1])/2; const [hz,c]=nsdf(y,s); res.push(hz.toFixed(0)+(c<0.6?'?':'')); }
  console.log(a, res.join(' ')); }

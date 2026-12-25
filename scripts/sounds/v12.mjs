// Baut die V12-Schleifen v12_mid (2480 U/min) und v12_high (3900 U/min): Tonhöhe begradigen, Motortöne
// gleichmäßig laut machen, Restgeräusch zufällig mischen, 4 s lang -> kein Jaulen, kein Flattern beim Hochstimmen.
// v12_high = V8-Aufnahme (390 Hz) + 0,75 x Sechszylinder-Aufnahme (195 Hz je Bank, ein V12 = zwei R6).
// Aufruf: node scripts/sounds/v12.mjs <Ordner mit v12_mid, v8_high, i6_high> <Zielordner>
// Achtung: v12_mid muss die ALTE geschnittene Aufnahme sein (Commit 7a428a9 oder extract.mjs), nicht die Ausgabe hier.
import fs from 'fs';
const D=process.argv[2]+'/',OUT=process.argv[3]+'/',SR=44100;
function rd(f){const w=fs.readFileSync(D+f+'.wav');const sr=w.readUInt32LE(24);let o=12;while(w.toString('latin1',o,o+4)!='data')o+=8+w.readUInt32LE(o+4);const n=w.readUInt32LE(o+4)/2,x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=w.readInt16LE(o+8+2*i)/32768;return{x,sr}}
function wr(f,x){const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR/2,24);b.writeUInt32LE(SR,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);x.forEach((v,i)=>b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+2*i));fs.writeFileSync(f,b)}
function cub(x,p){const i=Math.floor(p),t=p-i,g=k=>x[Math.max(0,Math.min(x.length-1,k))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
// Tonhöhe verfolgen, Zeitachse so verbiegen, dass die Zündfrequenz konstant fT ist
function flat(f,f0,fT,cycMul,win=.03){const{x,sr}=rd(f),n=x.length,h=Math.round(win*sr/2);const ph=new Float64Array(n);let last=0,un=0;const step=16,pts=[];
for(let c=h;c<n-h;c+=step){let r=0,m=0;for(let k=-h;k<=h;k++){const w=.5+.5*Math.cos(Math.PI*k/h),a=2*Math.PI*f0*(c+k)/sr;r+=x[c+k]*w*Math.cos(a);m-=x[c+k]*w*Math.sin(a)}let p=Math.atan2(m,r);if(pts.length){let d=p-last;d-=2*Math.PI*Math.round(d/2/Math.PI);un+=d}else un=p;last=p;pts.push([c,(un+2*Math.PI*f0*c/sr)/2/Math.PI])}
const c0=pts[0][1],tot=pts.at(-1)[1]-c0;const fade=Math.max(cycMul,Math.round(.08*f0/cycMul)*cycMul);const N=Math.floor((tot-fade-1)/cycMul)*cycMul;
const per=SR/fT,L=Math.round(N*per),F=Math.round(fade*per),y=new Float64Array(L+F);let j=0;for(let i=0;i<y.length;i++){const q=c0+i*N/L;while(j<pts.length-2&&pts[j+1][1]<q)j++;const t=(q-pts[j][1])/(pts[j+1][1]-pts[j][1]);y[i]=cub(x,pts[j][0]+t*step)}
const E=Math.round(.05*SR),e2=new Float64Array(y.length+1);for(let i=0;i<y.length;i++)e2[i+1]=e2[i]+y[i]*y[i];const z=y.map((v,i)=>{const a=Math.max(0,i-E),b=Math.min(y.length,i+E);return v/Math.sqrt((e2[b]-e2[a])/(b-a)+1e-9)});
return z}
const nrm=(x,r=.13)=>{let e=0,p=0;for(const v of x)e+=v*v;const k=r/Math.sqrt(e/x.length);const y=Array.from(x,v=>v*k);for(const v of y)p=Math.max(p,Math.abs(v));if(p>.98)console.log('Spitze',p.toFixed(2));return y};

let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function steady(z,f0,sub,rest){const LEN=4*SR,W=Math.round(SR*12/f0)*2,out=new Float64Array(LEN),res=Float64Array.from(z),mids=z.length/2;
 const T=2*Math.PI/LEN,slow=(n,amp)=>{const c=Array.from({length:n},()=>[1+Math.floor(rnd()*14),rnd()*6.283]);return i=>{let v=0;for(const [k,p] of c)v+=Math.sin(T*k*i+p);return v*amp/Math.sqrt(n/2)}};
 const jit=slow(6,.05),J=Float64Array.from({length:LEN},(_,i)=>jit(i)),base=f0/sub,H=W>>1,st=128;
 for(let k=1;k*base<9000;k++){const q=k*base,R=[];for(let cc=0;cc<z.length+st;cc+=st){let r=0,m=0,ws=0;for(let i=-H;i<H;i++){const p=cc+i;if(p<0||p>=z.length)continue;const w=.5+.5*Math.cos(Math.PI*i/H),a=2*Math.PI*q*p/SR;r+=z[p]*w*Math.cos(a);m-=z[p]*w*Math.sin(a);ws+=w}R.push([2*r/ws,2*m/ws])}
  let e=0;for(const [r,m] of R)e+=r*r+m*m;const A=Math.sqrt(e/R.length),M=R[Math.floor(mids/st)],ph=Math.atan2(M[1],M[0]),am=slow(5,.03);
  for(let i=0;i<LEN;i++)out[i]+=A*(1+am(i))*Math.cos(2*Math.PI*q*i/SR+ph+J[i]*q/base);
  for(let i=0;i<z.length;i++){const p=Math.floor(i/st),t=i/st-p,a=2*Math.PI*q*i/SR;res[i]-=(R[p][0]*(1-t)+R[p+1][0]*t)*Math.cos(a)-(R[p][1]*(1-t)+R[p+1][1]*t)*Math.sin(a)}}
 let er=0,ez=0;for(let i=0;i<z.length;i++){er+=res[i]**2;ez+=z[i]**2}console.log('  Restgeräusch',(100*er/ez).toFixed(1)+'%');
 const G=Math.round(.06*SR/2)*2,n=Math.round(LEN/(G/2)),hop=LEN/n;for(let g=0;g<n;g++){const s=Math.floor(rnd()*(res.length-G)),o=Math.round(g*hop);for(let i=0;i<G;i++)out[(o+i)%LEN]+=rest*res[s+i]*Math.sin(Math.PI*i/G)}
 return out}
// auf 22050 Hz halbieren (Tiefpass 10 kHz, ringförmig, damit die Schleife nahtlos bleibt)
function half(x){const T=48,h=[];let sum=0;for(let i=-T;i<=T;i++){const w=.5+.5*Math.cos(Math.PI*i/(T+1)),a=2*Math.PI*10000/SR;const v=w*(i?Math.sin(a*i)/(Math.PI*i):a/Math.PI);h.push(v);sum+=v}
 return Float64Array.from({length:x.length>>1},(_,n)=>{let v=0;for(let i=-T;i<=T;i++)v+=x[(2*n+i+x.length)%x.length]*h[i+T];return v/sum})}
const mid=steady(flat('v12_mid',245,248,6),248,2,.8);wr(OUT+'v12_mid.wav',nrm(half(mid)));
const v8=steady(flat('v8_high',391,390,6),390,2,.8),six=steady(flat('i6_high',130,195,3,.04),195,2,.8);
wr(OUT+'v12_high.wav',nrm(half(v8.map((v,i)=>v+.75*six[i]))));

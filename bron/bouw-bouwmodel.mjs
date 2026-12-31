// Zet het CAD-model uit 3D Builds (bron/cad) om naar het bestand voor de website.
// Assen in de STL: x = links-rechts vanaf het midden, y = diepte, z = hoogte, in millimeters.
// Uitvoer: assets/bouwmodel.bin.gz      Gebruik: node bron/bouw-bouwmodel.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const HIER=path.dirname(fileURLToPath(import.meta.url)), UIT=path.join(HIER,'..','assets','bouwmodel.bin.gz');
const LAAG={tuin:1,bg:2,v1:3,v2:4,dak:5}, BLAD=12, FIJN=.6, STRALEN=32, VER=3.5;
const min=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], kruis=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}, half=(a,b)=>a.map((v,i)=>(v+b[i])/2);
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));

function leesStl(naam){
  const b=zlib.gunzipSync(fs.readFileSync(path.join(HIER,'cad','stl',naam+'.stl.gz'))), n=b.readUInt32LE(80), T=[];
  for(let i=0;i<n;i++){const o=84+i*50+12;T.push([0,1,2].map(k=>{const q=o+k*12;return [b.readFloatLE(q)/1000+2.585,b.readFloatLE(q+8)/1000,-b.readFloatLE(q+4)/1000];}));}
  return T.filter(t=>Math.hypot(...kruis(min(t[1],t[0]),min(t[2],t[0])))>1e-8);
}
// lange driehoeken opdelen, zodat het licht binnen een vlak kan verlopen
function deelOp(T){const uit=[],stapel=[...T];while(stapel.length){const t=stapel.pop(),L=[0,1,2].map(i=>Math.hypot(...min(t[i],t[(i+1)%3]))),m=Math.max(...L);
  if(m<=FIJN){uit.push(t);continue;}const i=L.indexOf(m),a=t[i],b=t[(i+1)%3],c=t[(i+2)%3],h=half(a,b);stapel.push([a,h,c],[h,b,c]);}return uit;}

// boom van dozen om stralen snel te laten zoeken
function boom(T){
  const n=T.length,vak=T.map(t=>[0,1,2].map(k=>Math.min(t[0][k],t[1][k],t[2][k])).concat([0,1,2].map(k=>Math.max(t[0][k],t[1][k],t[2][k]))));
  const maak=I=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const i of I)for(let k=0;k<3;k++){b[k]=Math.min(b[k],vak[i][k]);b[k+3]=Math.max(b[k+3],vak[i][k+3]);}
    if(I.length<=4)return{b,I};const s=[0,1,2].map(k=>b[k+3]-b[k]),k=s.indexOf(Math.max(...s));I.sort((x,y)=>vak[x][k]+vak[x][k+3]-vak[y][k]-vak[y][k+3]);const m=I.length>>1;return{b,l:maak(I.slice(0,m)),r:maak(I.slice(m))};};
  const K=T.map(t=>[t[0],min(t[1],t[0]),min(t[2],t[0])]),wortel=maak([...Array(n).keys()]);
  return (o,v,ver)=>{let d=ver;const iv=v.map(x=>1/(x||1e-9)),S=[wortel];
    while(S.length){const q=S.pop(),b=q.b;let a=0,e=d;for(let k=0;k<3;k++){let p=(b[k]-o[k])*iv[k],r=(b[k+3]-o[k])*iv[k];if(p>r)[p,r]=[r,p];if(p>a)a=p;if(r<e)e=r;}if(a>e)continue;
      if(!q.I){const m=Math.abs(v[0])>Math.abs(v[1])?(Math.abs(v[0])>Math.abs(v[2])?0:2):(Math.abs(v[1])>Math.abs(v[2])?1:2),links=(q.l.b[m]+q.l.b[m+3]<q.r.b[m]+q.r.b[m+3])===(v[m]>0);links?S.push(q.r,q.l):S.push(q.l,q.r);continue;}
      for(const i of q.I){const [A,E,F]=K[i],P=kruis(v,F),det=E[0]*P[0]+E[1]*P[1]+E[2]*P[2];if(Math.abs(det)<1e-10)continue;const f=1/det,s=min(o,A),u=f*(s[0]*P[0]+s[1]*P[1]+s[2]*P[2]);if(u<0||u>1)continue;const Q=kruis(s,E),w=f*(v[0]*Q[0]+v[1]*Q[1]+v[2]*Q[2]);if(w<0||u+w>1)continue;const t=f*(F[0]*Q[0]+F[1]*Q[1]+F[2]*Q[2]);if(t>1e-4&&t<d)d=t;}}
    return d;};
}
const RI=Array.from({length:STRALEN},(_,i)=>{const u=(i+.5)/STRALEN,p=i*2.399963,r=Math.sqrt(u);return[r*Math.cos(p),r*Math.sin(p),Math.sqrt(1-u)];});
function licht(p,n,schiet){const a=norm(kruis(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),b=kruis(n,a),o=p.map((v,k)=>v+n[k]*.015);let s=0;
  for(const r of RI){const t=schiet(o,[0,1,2].map(k=>a[k]*r[0]+b[k]*r[1]+n[k]*r[2]),VER);s+=t>=VER?1:.82*(1-Math.exp(-t*.95));}return s/STRALEN;}

const start=Date.now(), delen=JSON.parse(fs.readFileSync(path.join(HIER,'cad','onderdelen.json'),'utf8')).map(d=>({...d,g:LAAG[d.laag],T:leesStl(d.bestand)}));
const dicht=delen.filter(d=>d.patroon!=='glas');
if(!isMainThread){ // rekenhulp: licht in het dichte huis, en licht als de verdieping los hangt
  const alles=boom(dicht.flatMap(d=>d.T)),los={};for(const g of [2,3,4,5])los[g]=boom(dicht.filter(d=>d.g===g).flatMap(d=>d.T));
  parentPort.postMessage(workerData.map(([q,n,g])=>{const a=licht(q,n,alles);return[a,g===1?a:licht(q,n,los[g])];}));process.exit();
}

const punten=[],index={},naamlijst=[],glas={};
for(const d of delen.sort((a,b)=>a.g-b.g)){
  if(d.patroon==='glas'){for(const t of d.T){const n=norm(kruis(min(t[1],t[0]),min(t[2],t[0])));if(n[2]>.4)(glas[d.g]??=[]).push(...t.flatMap(p=>[...p,...n]));}continue;}
  const I=(index[d.g]??=[]), van=I.length, zacht=d.patroon===BLAD, S=new Map(), N=new Map(), sleutel=p=>p.map(v=>Math.round(v*1000)).join();
  const T=zacht?d.T:deelOp(d.T);
  if(zacht)for(const t of T){const n=kruis(min(t[1],t[0]),min(t[2],t[0]));for(const p of t){const k=sleutel(p),o=N.get(k)||[0,0,0];N.set(k,o.map((v,i)=>v+n[i]));}}
  for(const t of T){const vlak=norm(kruis(min(t[1],t[0]),min(t[2],t[0])));
    const vs=t.map(p=>{const n=zacht?norm(N.get(sleutel(p))):vlak,k=sleutel(p)+'|'+n.map(v=>Math.round(v*50)).join();let i=S.get(k);
      if(i===undefined){i=punten.length;S.set(k,i);const m=t[0].map((_,j)=>(t[0][j]+t[1][j]+t[2][j])/3),q=p.map((v,j)=>v+(m[j]-v)*.06);punten.push([p,n,d.patroon,rgb(d.kleur),q,0,d.g]);}return i;});
    I.push(...vs);}
  naamlijst.push([d.naam,d.stof,d.g,van,I.length-van]);
}
{const n=Math.max(1,os.availableParallelism()),taak=Array.from({length:n},()=>[]);punten.forEach((p,i)=>taak[i%n].push([p[4],p[1],p[6]]));
 const uit=await Promise.all(taak.map(t=>new Promise((j,f)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:t});w.on('message',j);w.on('error',f);})));
 punten.forEach((p,i)=>{[p[4],p[5]]=uit[i%n][i/n|0];});}
// lichte ondergrond waar het model op staat
{const s=punten.length,y=-.425;for(const [x,z] of [[-36,28],[39,28],[39,-39],[-36,-39]])punten.push([[x,y,z],[0,1,0],0,[146,156,165],1,1,0]);index[0]=[s,s+1,s+2,s,s+2,s+3];}

const buf=Buffer.alloc(punten.length*16);
punten.forEach(([p,n,m,k,a1,a2,g],i)=>{const o=i*16;p.forEach((v,j)=>buf.writeInt16LE(Math.round(v/40*32767),o+j*2));buf.writeUInt8(Math.round(a2*255),o+6);buf.writeUInt8(g,o+7);n.forEach((v,j)=>buf.writeInt8(Math.round(v*127),o+8+j));buf.writeUInt8(m,o+11);k.forEach((v,j)=>buf.writeUInt8(v,o+12+j));buf.writeUInt8(Math.round(a1*255),o+15);});
let ix=[];const ber={},gv=[],gb={};
for(const k of Object.keys(index)){ber[k]=[ix.length,index[k].length];for(const n of naamlijst)if(n[2]==k)n[3]+=ix.length;ix=ix.concat(index[k]);}
for(let k=0;k<7;k++){const L=glas[k]||[];gb[k]=[gv.length/6,L.length/6];for(const v of L)gv.push(v);}
const ib=Buffer.from(new Uint32Array(ix).buffer), gf=Buffer.from(new Float32Array(gv).buffer);
const tekst=Buffer.from(JSON.stringify({punten:buf.length,index:ib.length,glas:gf.length,ber,gb,delen:naamlijst})), kop=Buffer.concat([tekst,Buffer.alloc((4-(tekst.length+4)%4)%4,32)]);
const len=Buffer.alloc(4);len.writeUInt32LE(kop.length);
fs.writeFileSync(UIT,zlib.gzipSync(Buffer.concat([len,kop,buf,ib,gf]),{level:9}));
console.log({onderdelen:delen.length,punten:punten.length,driehoeken:ix.length/3,sec:(Date.now()-start)/1000,kb:fs.statSync(UIT).size/1024|0});

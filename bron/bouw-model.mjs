// Bouwt het 3D-model van Ab Degenplein 4 uit de maten op de plattegronden (meters).
// Assen: x = links-rechts gezien vanaf de straat, d = diepte vanaf de voorgevel, h = hoogte.
// Uitvoer: assets/model.js      Gebruik: node bron/bouw-model.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const UIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'model.js');

const G = {terrein:0, tuin:1, bg:2, v1:3, v2:4, dak:5, buren:6};
const M = {glad:0, steen:1, plank:2, pan:3, tegel:4, gras:5, wandtegel:6, tapijt:7, schutting:8, paneel:9, water:10, klinker:11, blad:12};
const WAND = 64; // vlag: snijvlak donker tekenen
let g = 0, cel = .4;
const faces = [];           // rasters van punten
const glas = [];
const occ = [];             // {b:[x0,x1,y0,y1,z0,z1], g} of {t:[a,b,c], g}
const K = {};
const rgb = c => K[c] ??= [1,3,5].map(i => parseInt(c.slice(i,i+2),16));

function quad(a,b,c,e,n,kleur,mat,o={}) { // a,b,c,e tegen de klok in gezien vanaf de buitenkant
  const L=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  const s=o.cel||cel, nu=Math.max(1,Math.ceil(L(a,b)/s)), nv=Math.max(1,Math.ceil(L(b,c)/s)), P=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;
    P.push([0,1,2].map(k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(e[k]*(1-u)+c[k]*u)*v));}
  const m=[0,1,2].map(k=>(a[k]+b[k]+c[k]+e[k])/4);
  faces.push({P,nu,nv,n,m,kleur:rgb(kleur),mat,g,ao:o.ao});
}
// kleuren per zijde: v=voor(straat) a=achter l=links r=rechts b=boven o=onder
function box(x0,x1,d0,d1,h0,h1,kleur,mat=0,z={}) {
  if(x1-x0<1e-4||d1-d0<1e-4||h1-h0<1e-4) return;
  const p=(x,d,h)=>[x,h,-d], k=s=>(z[s]&&z[s][0])||kleur, m=s=>(z[s]?(z[s][1]??mat):mat);
  quad(p(x0,d0,h0),p(x1,d0,h0),p(x1,d0,h1),p(x0,d0,h1),[0,0,1],k('v'),m('v'),z);
  quad(p(x1,d1,h0),p(x0,d1,h0),p(x0,d1,h1),p(x1,d1,h1),[0,0,-1],k('a'),m('a'),z);
  quad(p(x0,d1,h0),p(x0,d0,h0),p(x0,d0,h1),p(x0,d1,h1),[-1,0,0],k('l'),m('l'),z);
  quad(p(x1,d0,h0),p(x1,d1,h0),p(x1,d1,h1),p(x1,d0,h1),[1,0,0],k('r'),m('r'),z);
  quad(p(x0,d0,h1),p(x1,d0,h1),p(x1,d1,h1),p(x0,d1,h1),[0,1,0],k('b'),m('b'),z);
  quad(p(x0,d1,h0),p(x1,d1,h0),p(x1,d0,h0),p(x0,d0,h0),[0,-1,0],k('o'),m('o'),z);
  if(!z.geenOcc) occ.push({g,b:[x0,x1,h0,h1,-d1,-d0]});
}
const norm=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n);return n.map(v=>v/l)};
// bolle veelhoek [(d,h)...] uitgetrokken over x0..x1
function poly(x0,x1,pts,kleur,mat=0,z={}) {
  let A=0; pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];A+=p[0]*q[1]-q[0]*p[1]}); if(A<0) pts=[...pts].reverse();
  const P=(x,q)=>[x,q[1],-q[0]];
  for(let i=1;i<pts.length-1;i++){
    const [a,b,c]=[pts[0],pts[i],pts[i+1]];
    const kr=(z.r||[kleur,mat]), kl=(z.l||[kleur,mat]);
    quad(P(x1,a),P(x1,b),P(x1,c),P(x1,c),[1,0,0],kr[0],kr[1]??mat);
    quad(P(x0,a),P(x0,c),P(x0,b),P(x0,b),[-1,0,0],kl[0],kl[1]??mat);
    occ.push({g,t:[P(x1,a),P(x1,b),P(x1,c)]},{g,t:[P(x0,a),P(x0,c),P(x0,b)]});
  }
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];if(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-4)return;
    const a=P(x0,p),b=P(x0,q),c=P(x1,q),e=P(x1,p),n=norm(a,b,c);
    const kz=n[1]>.3?(z.b||[kleur,mat]):n[1]<-.3?(z.o||[kleur,mat]):(z.s||[kleur,mat]);
    quad(a,b,c,e,n,kz[0],kz[1]??mat); occ.push({g,t:[a,b,c]},{g,t:[a,c,e]});});
}
function cil(x,d,h0,h1,r0,r1,kleur,mat=0,n=20,occl=true){
  const p=(r,h,i)=>[x+Math.cos(i/n*6.28319)*r,h,-d+Math.sin(i/n*6.28319)*r];
  for(let i=0;i<n;i++){const a=(i+.5)/n*6.28319;
    quad(p(r0,h0,i+1),p(r0,h0,i),p(r1,h1,i),p(r1,h1,i+1),[Math.cos(a),0,Math.sin(a)],kleur,mat,{cel:1});
    quad([x,h1,-d],p(r1,h1,i+1),p(r1,h1,i),p(r1,h1,i),[0,1,0],kleur,mat,{cel:1});
    quad([x,h0,-d],p(r0,h0,i),p(r0,h0,i+1),p(r0,h0,i+1),[0,-1,0],kleur,mat,{cel:1});}
  if(occl){const r=Math.max(r0,r1)*.75;occ.push({g,b:[x-r,x+r,h0,h1,-d-r,-d+r]});}
}
let zaad=7; const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647;
const rnd2=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+zaad%97)*43758.5;return v-Math.floor(v)};
function struik(x,d,h,rx,rh,rd,kleur,ruw=.22){
  const N=14,Mv=22,pt=[];const f1=rnd()*9,f2=rnd()*9;
  for(let j=0;j<=N;j++)for(let i=0;i<=Mv;i++){const t=j/N*Math.PI,a=(i%Mv)/Mv*6.28319;
    const v=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];
    const r=1+.05*(rnd2(i%Mv,j)-.5)*2+ruw*(Math.sin(v[0]*5+f1)*Math.sin(v[1]*6+f2)*.8+Math.sin(v[2]*9+f1*2+v[0]*7)*.5);
    pt.push([x+v[0]*rx*r,Math.max(-.1,h+v[1]*rh*r),-d+v[2]*rd*r,v]);}
  for(let j=0;j<N;j++)for(let i=0;i<Mv;i++){const k=j*(Mv+1)+i,a=pt[k],b=pt[k+1],c=pt[k+Mv+2],e=pt[k+Mv+1];
    faces.push({P:[a,b,e,c].map(q=>q.slice(0,3)),nu:1,nv:1,n:null,N:[a,b,e,c].map(q=>q[3]),m:[x,h,-d],kleur:rgb(kleur),mat:M.blad,g,
      ao:[a,b,e,c].map(q=>.45+.5*Math.max(0,q[3][1]*.6+.4))});}
  occ.push({g,b:[x-rx*.6,x+rx*.6,Math.max(0,h-rh*.8),h+rh*.6,-d-rd*.6,-d+rd*.6]});
}
function ruit(x0,x1,d0,d1,h0,h1){ // dunne ruit
  const p=(x,d,h)=>[x,h,-d];
  if(Math.abs(d1-d0)<1e-6) glas.push({g,q:[p(x0,d0,h0),p(x1,d0,h0),p(x1,d0,h1),p(x0,d0,h1)],n:[0,0,1]});
  else glas.push({g,q:[p(x0,d0,h0),p(x0,d1,h0),p(x0,d1,h1),p(x0,d0,h1)],n:[1,0,0]});
}

// ---------- kleuren uit de foto's
const STEEN='#c0a99a', PLINT='#8b6d5e', WIT='#eeeeea', STUC='#f0eee9', KOZ='#f4f4f1', DEUR='#3f629f', PLAFOND='#f7f6f3',
  TEAL='#5f7a82', EIK='#c9b291', PVC='#a39383', LAMINAAT='#94897d', TAPIJT='#8b8987', KEUKEN='#e9e6df', BLAD='#3a3b3e',
  PANNEN='#55575a', BANK='#77736f', WENGE='#5c4a40', BEIGE='#cfc6ba', ANTR='#55514e', HOUTGRIJS='#9a9184', GROEN='#5e7a3e';

const B=5.17, DI=8.39, W=.3;
// wand langs x met openingen [x0,x1,onder,boven]
function wandX(x0,x1,d0,d1,h0,h1,op,kl,mat,z={}) {
  op=[...op].sort((a,b)=>a[0]-b[0]); let x=x0;
  for(const [a,b,s,t] of op){ box(x,a,d0,d1,h0,h1,kl,mat,z); box(a,b,d0,d1,h0,h0+s,kl,mat,z); box(a,b,d0,d1,h0+t,h1,kl,mat,z); x=b; }
  box(x,x1,d0,d1,h0,h1,kl,mat,z);
}
function wandD(x0,x1,d0,d1,h0,h1,op,kl,mat,z={}) {
  op=[...op].sort((a,b)=>a[0]-b[0]); let d=d0;
  for(const [a,b,s,t] of op){ box(x0,x1,d,a,h0,h1,kl,mat,z); box(x0,x1,a,b,h0,h0+s,kl,mat,z); box(x0,x1,a,b,h0+t,h1,kl,mat,z); d=b; }
  box(x0,x1,d,d1,h0,h1,kl,mat,z);
}
function raam(x0,x1,d,h0,h1,stijlen=[],kl=KOZ,f=.07){ // kozijn in gevelvlak
  const a=d-.04,b=d+.04;
  box(x0,x1,a,b,h0,h0+f,kl); box(x0,x1,a,b,h1-f,h1,kl);
  box(x0,x0+f,a,b,h0+f,h1-f,kl); box(x1-f,x1,a,b,h0+f,h1-f,kl);
  stijlen.forEach(s=>box(s-f/2,s+f/2,a,b,h0+f,h1-f,kl));
  ruit(x0+f,x1-f,d,d,h0+f,h1-f);
}
function binnendeurX(x0,x1,d,h,open=0,glasdeur=false){ // deur in wand langs x
  box(x0-.05,x0,d-.06,d+.06,h,h+2.1,KOZ); box(x1,x1+.05,d-.06,d+.06,h,h+2.1,KOZ); box(x0-.05,x1+.05,d-.06,d+.06,h+2.05,h+2.1,KOZ);
  if(open){ const s=open>0?x0:x1; box(s-.02,s+.02,d+.05,d+.05+(x1-x0),h+.01,h+2.05,KOZ);}
  else if(glasdeur){const w=x1-x0; box(x0,x1,d-.02,d+.02,h+.01,h+.75,KOZ);box(x0,x0+.12,d-.02,d+.02,h+.75,h+2.05,KOZ);box(x1-.12,x1,d-.02,d+.02,h+.75,h+2.05,KOZ);
    box(x0+.12,x1-.12,d-.02,d+.02,h+1.93,h+2.05,KOZ);box(x0+w/2-.02,x0+w/2+.02,d-.02,d+.02,h+.75,h+1.93,KOZ);[1.14,1.53].forEach(y=>box(x0+.12,x1-.12,d-.02,d+.02,h+y,h+y+.03,KOZ));ruit(x0+.12,x1-.12,d,d,h+.75,h+1.93);}
  else box(x0,x1,d-.02,d+.02,h+.01,h+2.05,KOZ);
}
function binnendeurD(d0,d1,x,h,open=0){
  box(x-.06,x+.06,d0-.05,d0,h,h+2.1,KOZ); box(x-.06,x+.06,d1,d1+.05,h,h+2.1,KOZ); box(x-.06,x+.06,d0-.05,d1+.05,h+2.05,h+2.1,KOZ);
  if(open){ const L=d1-d0,r=open>0; box(r?x+.06:x-.06-L,r?x+.06+L:x-.06,d1-.03,d1+.01,h+.01,h+2.05,KOZ);} else box(x-.02,x+.02,d0,d1,h+.01,h+2.05,KOZ);
}
function gevel(h0,h1,voor,achter,uit0=h0,uit1=h1){
  wandX(-W,B+W,-W,-.14,uit0,uit1,voor.map(([a,b,s,t])=>[a,b,s+h0-uit0,t+h0-uit0]),STEEN,M.steen|WAND);
  wandX(0,B,-.14,0,h0,h1,voor,STUC,WAND);
  wandX(-W,B+W,DI+.14,DI+W,uit0,uit1,achter.map(([a,b,s,t])=>[a,b,s+h0-uit0,t+h0-uit0]),STEEN,M.steen|WAND);
  wandX(0,B,DI,DI+.14,h0,h1,achter,STUC,WAND);
  // woningscheidende muren
  box(-W,0,-.14,DI+.14,uit0,uit1,STUC,WAND,{l:[STEEN,M.steen|WAND]}); box(B,B+W,-.14,DI+.14,uit0,uit1,STUC,WAND,{r:[STEEN,M.steen|WAND]});
}
function vloer(h,kl,mat,gat){ // plafond aan onderkant
  const z={o:[PLAFOND,0]}, h0=h-.25;
  if(!gat) return box(0,B,0,DI,h0,h,kl,mat,z);
  const [x0,x1,d0,d1]=gat;
  box(0,B,0,d0,h0,h,kl,mat,z); box(0,B,d1,DI,h0,h,kl,mat,z); box(x1,B,d0,d1,h0,h,kl,mat,z); if(x0>0) box(0,x0,d0,d1,h0,h,kl,mat,z);
}
function trap(x0,x1,d0,d1,h0,h1,n,kl,mat,dicht){
  const dh=(h1-h0)/n, dd=(d1-d0)/n;
  for(let i=0;i<n;i++){const h=h0+dh*(i+1); box(x0,x1,d0+dd*i,d0+dd*(i+1)+.03,dicht?Math.max(h0,h-dh-.12):h-.04,h,kl,mat);}
}
function plint(x0,x1,d0,d1,h){ box(x0,x1,d0,d1,h,h+.07,KOZ,0,{geenOcc:true}); }
function stoel(x,d,ri,kl=ANTR){ // ri: 1 = rugleuning rechts
  box(x-.23,x+.23,d-.23,d+.23,.4,.5,kl); const r=ri>0?x+.17:x-.23; box(r,r+.07,d-.23,d+.23,.5,1.02,kl);
  [[-.2,-.2],[.16,-.2],[-.2,.16],[.16,.16]].forEach(([a,b])=>box(x+a,x+a+.04,d+b,d+b+.04,0,.4,BLAD));
}

// =================== BEGANE GROND ===================
g=G.bg;
box(-W,B+W,-W,DI+W,-.3,-.005,PLINT,M.steen); 
box(0,B,0,DI,-.005,0,PVC,M.plank,{cel:.3});
gevel(0,2.5,[[1.05,2.25,.02,2.3],[3.11,4.30,.95,2.25]],[[.62,2.85,.55,2.3],[3.31,4.21,.02,2.3]],0,2.6);
// voordeur met zijlicht
box(1.05,1.12,-.24,-.16,.02,2.3,KOZ);box(2.18,2.25,-.24,-.16,.02,2.3,KOZ);box(1.05,2.25,-.24,-.16,2.22,2.3,KOZ);box(1.93,2.0,-.24,-.16,.02,2.22,KOZ);
box(1.12,1.93,-.22,-.17,.03,2.22,DEUR,M.schutting,{a:[KOZ,0]}); box(1.42,1.62,-.235,-.22,1.0,1.05,'#c8c8c4'); box(1.84,1.88,-.26,-.22,1.0,1.18,'#c8c8c4');
box(2.0,2.18,-.23,-.17,.03,.75,KOZ); ruit(2.0,2.18,-.2,-.2,.75,2.22);
raam(3.11,4.30,-.2,.95,2.25,[],KOZ); box(3.18,4.23,-.235,-.225,1.02,1.08,DEUR);box(3.18,4.23,-.235,-.225,2.1,2.18,DEUR);box(3.18,3.24,-.235,-.225,1.02,2.18,DEUR);box(4.17,4.23,-.235,-.225,1.02,2.18,DEUR);
box(3.06,4.35,-.42,-.3,2.25,2.42,KOZ); box(3.06,4.35,-.36,-.28,.88,.95,PLINT);
raam(.62,2.85,DI+.2,.55,2.3,[2.23],KOZ); box(.57,2.9,DI+.3,DI+.4,2.3,2.44,KOZ); box(.57,2.9,DI+.28,DI+.36,.48,.55,PLINT); box(.55,2.92,DI-.14,DI+.02,.5,.55,KOZ);
// achterdeur 2024
box(3.31,3.40,DI+.16,DI+.24,.02,2.3,DEUR);box(4.12,4.21,DI+.16,DI+.24,.02,2.3,DEUR);box(3.31,4.21,DI+.16,DI+.24,2.2,2.3,DEUR);box(3.40,4.12,DI+.16,DI+.24,.02,.18,DEUR);
ruit(3.4,4.12,DI+.2,DI+.2,.18,2.2);
box(.72,2.26,-1.02,-W,2.42,2.62,KOZ); // luifel
// binnenwanden
const bw=(...a)=>box(...a,STUC,WAND);
bw(0,.95,4.12,4.21,0,2.5); box(0,.95,4.21,4.225,0,2.5,TEAL); box(0,.9,4.225,4.24,1.55,2.3,KOZ);box(.04,.86,4.24,4.40,1.55,1.58,EIK);box(.04,.86,4.24,4.40,1.9,1.93,EIK);
wandD(.86,.95,3.02,4.12,0,2.5,[[3.2,4.0,.02,2.1]],STUC,WAND); binnendeurD(3.2,4.0,.905,0);
wandX(.86,2.36,2.93,3.02,0,2.5,[[1.02,1.85,.02,2.1]],STUC,WAND); binnendeurX(1.02,1.85,2.975,0,1);
bw(2.27,2.36,0,2.93,0,2.5);
wandD(.88,.97,0,2.03,0,2.5,[[.24,1.09,.02,2.1]],STUC,WAND); binnendeurD(.24,1.09,.925,0);
bw(0,.88,1.93,2.03,0,2.5); bw(0,.88,1.27,1.35,0,2.5); box(.1,.75,1.55,1.9,1.0,1.75,'#f3f3f3');
bw(1.9,2.27,1.75,2.03,0,2.5); wandD(1.88,1.94,2.03,2.93,0,2.5,[[2.1,2.85,.02,2.1]],STUC,WAND); binnendeurD(2.1,2.85,1.91,0);
// toilet
box(0,.88,0,1.27,0,.012,'#6d665e',M.plank); box(0,.012,0,1.27,0,1.2,ANTR,M.wandtegel); box(.02,.88,0,.16,0,1.2,BEIGE,M.wandtegel);
box(.27,.62,.16,.66,.22,.42,'#fbfbfa'); box(.0,.22,.8,1.15,.85,.95,'#fbfbfa');
// trap naar 1e
trap(0,.82,2.05,4.0,0,2.75,13,'#4b4d50',M.tapijt,true);
// hal
box(1.0,1.95,.05,.95,0,.015,'#5b5c5e',M.tapijt); box(2.0,2.27,.35,1.55,.35,1.25,'#54565a'); box(2.22,2.27,.3,1.6,1.75,1.95,EIK);
// keuken
const kk=(x0,x1,d0,d1,h0,h1)=>box(x0,x1,d0,d1,h0,h1,KEUKEN);
kk(2.36,2.96,.05,2.02,.12,.88); kk(2.96,B,.0,.6,.12,.88); box(2.4,2.9,.05,2.02,0,.12,'#d9d6cf');box(2.9,B,.05,.54,0,.12,'#d9d6cf');
box(2.36,2.99,0,2.02,.88,.92,BLAD); box(2.99,B,0,.63,.88,.92,BLAD);
kk(2.36,2.98,2.02,3.03,0,2.3); box(2.98,2.995,2.06,2.62,1.15,1.6,'#1c1d1f'); box(2.98,3.02,2.1,2.58,1.52,1.545,'#c9c9c7');
[[.8,2.1],[.8,2.65],[1.75,2.1]].forEach(([h,d])=>box(2.98,3.01,d,d+.3,h,h+.025,'#b9b9b7'));
box(2.98,2.985,2.63,2.64,.12,2.3,'#bdbab3');
[[.65],[1.35]].forEach(([d])=>box(2.96,2.965,d,d+.01,.12,.88,'#bdbab3')); [3.6,4.05,4.55].forEach(x=>box(x,x+.01,.6,.605,.12,.88,'#bdbab3'));
[3.2,3.72,4.2,4.7].forEach(x=>box(x,x+.28,.605,.63,.78,.805,'#b9b9b7')); [1.0,1.0].forEach((d,i)=>box(2.965,2.99,1.05,1.65,i?.78:.45,i?.805:.475,'#b9b9b7'));
box(2.43,2.9,.95,1.72,.92,.94,'#2a2b2d'); [[2.55,1.1],[2.78,1.1],[2.66,1.34],[2.55,1.57],[2.78,1.57]].forEach(([x,d])=>cil(x,d,.94,.965,.07,.07,'#141414'));
box(2.36,2.375,.62,2.02,.92,1.55,'#77797c'); box(2.36,2.86,.92,1.75,1.55,1.62,'#b4b4b1'); box(2.36,2.62,1.2,1.48,1.62,2.5,'#c0c0bd'); kk(2.36,2.7,.05,.6,1.4,2.1);
box(3.45,3.95,.12,.5,.921,.926,'#8c8c8a'); cil(3.7,.1,.92,1.2,.015,.015,'#b9b9b7'); 
box(4.36,5.15,0,.2,1.35,1.39,KOZ); box(4.36,5.15,0,.2,1.68,1.72,KOZ); [4.5,4.72,4.95].forEach((x,i)=>{cil(x,.1,1.39,1.54,.05,.05,['#c8b18a','#b98a52','#d8d2c4'][i]);cil(x,.1,1.72,1.88,.055,.055,'#c9ccca')});
box(4.75,5.1,.1,.5,.92,1.24,'#a9abad'); [[3.35],[3.62]].forEach(([x])=>{cil(x,.02,1.0,1.18,.04,.03,'#a7a49d');});
// eethoek
box(3.72,4.52,3.35,4.95,.7,.77,EIK); [[3.74,3.37],[4.41,3.37],[3.74,4.84],[4.41,4.84]].forEach(([x,d])=>box(x,x+.09,d,d+.09,0,.7,EIK));
stoel(3.5,3.75,-1);stoel(3.5,4.5,-1);stoel(4.74,3.75,1);stoel(4.74,4.5,1); cil(4.12,4.1,.77,1.0,.05,.06,'#cfe0dc'); struik(4.12,4.1,1.1,.13,.12,.13,'#c95a4a');
box(4.09,4.15,3.5,4.75,2.44,2.5,'#9c9c9a'); [3.75,4.45].forEach(d=>{cil(4.12,d,2.15,2.45,.01,.01,'#777777',0,6,false);cil(4.12,d,1.86,2.16,.24,.24,'#6f6864',0,20);});
// zithoek
box(0,.014,4.225,DI,.07,2.5,TEAL); plint(.0,.02,4.225,DI,0); plint(B-.02,B,0.65,DI,0);
box(1.0,3.35,4.95,7.25,0,.018,'#d9d3c7',M.tapijt);
box(.1,1.0,5.75,8.15,.12,.43,BANK,M.tapijt); box(1.0,3.0,7.25,8.15,.12,.43,BANK,M.tapijt); box(.1,.36,5.75,8.15,.43,.86,BANK,M.tapijt); box(.36,3.0,7.89,8.15,.43,.86,BANK,M.tapijt); box(.1,1.0,5.52,5.75,.08,.62,BANK,M.tapijt); box(3.0,3.22,7.25,8.15,.08,.62,BANK,M.tapijt);
box(.4,.55,5.85,6.3,.45,.82,'#d8cfbf',M.tapijt); box(1.75,2.25,7.75,7.88,.45,.84,'#e5dccb',M.tapijt);
[[1.75,6.35,.36,.42],[2.2,5.95,.3,.37],[2.5,5.6,.25,.32]].forEach(([x,d,r,h])=>{cil(x,d,h,h+.035,r,r,'#b8946b',0,18);[0,2.1,4.2].forEach(a=>cil(x+Math.cos(a)*r*.6,d+Math.sin(a)*r*.6,.0,h,.02,.025,BLAD,0,6,false));});
box(4.72,5.12,5.15,6.95,.08,.48,EIK); box(4.70,4.72,5.75,6.35,.14,.4,'#3b3733'); box(4.88,4.92,5.5,6.6,.58,1.2,'#121315'); box(4.8,4.98,5.9,6.2,.48,.58,'#1b1b1c');
box(4.72,5.12,7.15,8.0,.05,1.95,EIK); box(4.7,4.72,7.2,7.42,.75,1.85,'#4b4640');
box(.06,.42,4.45,5.45,.68,.8,'#222326'); box(.3,.42,4.5,5.4,.8,.805,'#efefec'); box(.1,.16,4.5,4.56,0,.68,'#222326');box(.1,.16,5.34,5.4,0,.68,'#222326');box(.5,.85,4.65,5.25,.42,.5,'#1d1d1f');[[.52,4.67],[.8,4.67],[.52,5.2],[.8,5.2]].forEach(([x,d])=>box(x,x+.03,d,d+.03,0,.42,'#1d1d1f'));
box(.014,.05,5.55,6.15,1.5,1.98,'#b98f66',M.plank); // houten wandlijst
for(let i=0;i<24;i++){const a=i/24*6.28319,b=(i+1)/24*6.28319,c=[.05,1.75,-4.95],r=.3;quad([c[0],c[1],c[2]],[c[0],c[1]+Math.sin(a)*r,c[2]+Math.cos(a)*-r],[c[0],c[1]+Math.sin(b)*r,c[2]+Math.cos(b)*-r],[c[0],c[1]+Math.sin(b)*r,c[2]+Math.cos(b)*-r],[1,0,0],'#bd9469',M.plank);}
box(.12,.5,8.2,8.34,.05,2.42,'#6a5c56',M.schutting); box(4.35,4.6,8.24,8.34,.05,2.42,'#6a5c56',M.schutting); box(0,B,8.05,DI,2.4,2.5,PLAFOND);

// =================== 1e VERDIEPING ===================
g=G.v1; let H=2.75;
vloer(H,TAPIJT,M.tapijt,[0,.86,2.03,4.02]);
gevel(H,H+2.49,[[.5,1.01,1.45,2.2],[2.66,3.78,.9,2.35]],[[.62,1.78,.85,2.3],[2.83,4.05,.85,2.3]],H-.15,H+2.6);
raam(.5,1.01,-.2,H+1.45,H+2.2);box(.45,1.06,-.42,-.3,H+2.2,H+2.5,KOZ);
raam(2.66,3.78,-.2,H+.9,H+2.35);box(2.6,3.84,-.44,-.3,H+2.35,H+2.6,KOZ);box(2.62,3.82,-.36,-.28,H+.83,H+.9,PLINT);
raam(.62,1.78,DI+.2,H+.85,H+2.3);raam(2.83,4.05,DI+.2,H+.85,H+2.3);[[.62,1.78],[2.83,4.05]].forEach(([a,b])=>{box(a-.05,b+.05,DI+.3,DI+.38,H+.78,H+.85,PLINT);box(a-.05,b+.05,DI+.3,DI+.38,H+2.3,H+2.4,KOZ);box(a-.05,b+.05,DI-.12,DI+.01,H+.8,H+.85,KOZ);});
box(2.6,3.84,-.01,.12,H+.85,H+.9,KOZ);
wandD(1.93,2.02,1.8,DI,H,H+2.49,[[2.09,2.93,.02,2.1],[4.36,5.22,.02,2.1]],STUC,WAND); binnendeurD(2.09,2.93,1.975,H,1); binnendeurD(4.36,5.22,1.975,H);
wandX(0,1.93,5.26,5.36,H,H+2.49,[[1.07,1.88,.02,2.1]],STUC,WAND); binnendeurX(1.07,1.88,5.31,H,1);
bw(2.02,B,3.58,3.67,H,H+2.49); wandX(0,2.58,1.71,1.8,H,H+2.49,[[.98,1.84,.02,2.1]],STUC,WAND); binnendeurX(.98,1.84,1.755,H);
bw(2.48,2.58,0,1.71,H,H+2.49);
bw(2.27,2.38,3.67,4.31,H,H+2.49); [[2.38,3.33],[3.31,4.26],[4.24,B]].forEach(([a,b],i)=>box(a,b,4.24+(i%2)*.03,4.27+(i%2)*.03,H,H+2.4,'#efece6')); box(2.38,B,4.22,4.32,H+2.4,H+2.49,KOZ);
// trap naar 2e
trap(0,.78,2.1,4.0,H,5.5,13,WIT,0,false); box(.78,.83,2.05,2.12,H,H+2.49,KOZ); box(.8,.84,3.2,4.0,H+.9,H+.96,KOZ); for(let d=3.22;d<4;d+=.12) box(.81,.83,d,d+.025,H,H+.9,KOZ); box(0,.84,4.0,4.05,H+.9,H+.96,KOZ);for(let x=.05;x<.8;x+=.12) box(x,x+.025,4.01,4.03,H,H+.9,KOZ);
// slaapkamer achter (master)
box(2.02,2.035,4.32,DI,H,H+2.49,'#a9b5a6'); box(4.98,5.12,5.55,7.25,H+.05,H+1.12,'#4b4c50',M.tapijt); box(3.0,4.98,5.6,7.2,H+.08,H+.42,'#4b4c50',M.tapijt); box(3.0,4.98,5.6,7.2,H+.42,H+.62,'#e8e6e2'); box(4.5,4.92,5.7,6.35,H+.62,H+.74,'#f5f4f1');box(4.5,4.92,6.45,7.1,H+.62,H+.74,'#f5f4f1');
[[4.72,5.02],[4.72,7.35]].forEach(([x,d])=>{box(x,x+.4,d,d+.42,H,H+.55,'#f1f0ec');cil(x+.2,d+.2,H+.55,H+.72,.05,.04,'#b9b3a7');cil(x+.2,d+.2,H+.72,H+.92,.11,.08,'#ece5d8');});
box(2.6,2.8,8.22,8.34,H+.05,H+2.4,'#5d5c63',M.schutting);box(4.08,4.3,8.22,8.34,H+.05,H+2.4,'#5d5c63',M.schutting);
box(3.95,4.6,4.4,4.95,H+.18,H+.42,'#9a9da1',M.tapijt);box(3.95,4.6,4.38,4.5,H+.42,H+.98,'#9a9da1',M.tapijt);
// slaapkamer voor
box(B-.015,B,0,3.58,H,H+2.49,'#c4938b'); box(4.2,5.1,1.55,3.35,H+.14,H+.4,'#f3f2ef');box(4.24,5.08,1.6,3.3,H+.4,H+.52,'#f0dfdd');box(4.2,5.1,3.35,3.42,H,H+.8,'#f3f2ef');box(4.2,5.1,1.5,1.56,H,H+.5,'#f3f2ef');
box(2.12,4.0,3.0,3.56,H,H+2.2,'#6f7074',0,{v:['#6f7074',0]}); [2.59,3.06,3.53].forEach(x=>box(x,x+.01,2.99,3.0,H,H+2.2,'#4e4f52'));
box(4.4,5.05,.35,.85,H+.45,H+.49,'#f5f4f1');[[4.42,.37],[4.99,.37],[4.42,.8],[4.99,.8]].forEach(([x,d])=>box(x,x+.04,d,d+.04,H,H+.45,'#f5f4f1'));box(4.93,5.15,1.9,2.9,H+1.45,H+1.5,EIK);
box(2.6,2.72,.04,.14,H+.6,H+2.35,'#e9e9ec',M.schutting);box(3.76,3.98,.04,.14,H+.6,H+2.35,'#e9e9ec',M.schutting);
cil(3.8,1.9,H+2.05,H+2.28,.26,.26,'#2f5a6b',0,20);
// werkkamer
box(0,.015,5.36,DI,H,H+1.2,'#5f6b76');box(1.915,1.93,5.36,DI,H,H+1.2,'#5f6b76'); box(.02,.42,5.4,6.9,H,H+1.05,'#8d867e');box(.02,.42,5.4,6.9,H+1.05,H+1.09,'#a59d94');box(.02,.42,5.4,5.43,H+1.09,H+2.0,'#8d867e');box(.02,.42,6.87,6.9,H+1.09,H+2.0,'#8d867e');box(.02,.42,5.4,6.9,H+1.5,H+1.53,'#8d867e');box(.02,.42,5.4,6.9,H+2.0,H+2.03,'#8d867e');
for(let i=0;i<14;i++){const k=['#3f6fa5','#e2c33d','#6fa04e','#e9e7e1','#a8323a','#22507c'][i%6];box(.12,.36,5.5+i*.09,5.57+i*.09,H+(i%3?1.09:1.53),H+(i%3?1.09:1.53)+.27+(i%4)*.02,k);}
box(1.2,1.9,6.6,8.0,H+.72,H+.75,'#f4f4f2');box(1.5,1.58,6.7,6.78,H,H+.72,KOZ);box(1.5,1.58,7.8,7.88,H,H+.72,KOZ);box(1.72,1.76,7.0,7.65,H+.9,H+1.3,'#17181a');box(1.68,1.8,7.25,7.4,H+.75,H+.9,'#17181a');
box(.72,1.12,7.1,7.55,H+.44,H+.52,'#222326');box(.72,.79,7.1,7.55,H+.55,H+1.15,'#222326');cil(.92,7.32,H+.05,H+.44,.03,.03,'#888888');cil(.92,7.32,H,H+.05,.26,.26,'#222326',0,5);
box(.42,.6,8.24,8.34,H+.1,H+2.4,'#3f6a78',M.schutting);box(1.75,1.9,8.24,8.34,H+.1,H+2.4,'#3f6a78',M.schutting);
// badkamer
box(0,2.48,0,1.71,H,H+.012,'#4d4a47',M.tegel); [[0,.012,0,1.71,'#6b625b'],[2.468,2.48,0,1.71,BEIGE]].forEach(([a,b,c,e,k])=>box(a,b,c,e,H,H+2.49,k,M.wandtegel));
wandX(.01,2.47,0,.012,H,H+2.49,[[.5,1.01,1.45,2.2]],BEIGE,M.wandtegel); wandX(0,2.48,1.698,1.71,H,H+2.49,[[.93,1.89,.02,2.12]],BEIGE,M.wandtegel);
box(0,1.03,.92,1.01,H,H+2.1,'#6b625b',M.wandtegel|WAND); ruit(1.03,1.03,.1,.9,H+.02,H+2.05); box(1.01,1.05,.02,.06,H,H+2.1,'#b9b9b7');
cil(.08,.46,H+.9,H+2.1,.012,.012,'#c9c9c7');box(.08,.35,.45,.47,H+2.08,H+2.1,'#c9c9c7');cil(.35,.46,H+2.04,H+2.08,.11,.11,'#c9c9c7');
box(0,.18,1.01,1.7,H,H+1.15,'#6b625b',M.wandtegel);box(.18,.68,1.18,1.54,H+.22,H+.42,'#fbfbfa');
box(2.0,2.46,.12,1.22,H+.42,H+.82,WENGE,M.plank);box(1.98,2.46,.1,1.24,H+.82,H+.9,'#fbfbfa');box(1.985,2.0,.25,1.1,H+.72,H+.735,'#c9c9c7');box(1.985,2.0,.25,1.1,H+.52,H+.535,'#c9c9c7');
box(2.32,2.46,.12,1.22,H+1.35,H+1.98,'#c8d3d6');box(2.12,2.46,1.28,1.66,H+.3,H+2.0,WENGE,M.plank);
box(-W-.0,B+W,-.62,-.3,5.22,5.5,KOZ); // voor-boeideel
box(-W,B+W,DI+.3,DI+.55,5.22,5.45,KOZ);

// =================== 2e VERDIEPING ===================
g=G.v2; H=5.5;
vloer(H,LAMINAAT,M.plank,[0,.86,2.03,4.02]);
box(-W,B+W,-W,0,H-.15,H,STEEN,M.steen|WAND); box(-W,B+W,DI,DI+W,H-.15,H,STEEN,M.steen|WAND);
const TAN=.7813, hi=d=>H+1.5+TAN*(Math.min(d,8.4-d)-2.06);
const top=(d,x)=> d>4.77?8.25:Math.min(8.25,hi(d));
const prof=(x0,x1,d0,d1,h0,kl,z={})=>{const bp=[d0,3.67,4.77,d1].filter(d=>d>=d0&&d<=d1);for(let i=0;i<bp.length-1;i++){const a=bp[i],b=bp[i+1];if(b-a<1e-3)continue;poly(x0,x1,[[a,h0],[b,h0],[b,top(b-1e-6)],[a,top(a+1e-6)]],kl,WAND,z);}};
// zijmuren (driehoekig)
for(const [a,b,z] of [[-W,0,{l:[STEEN,M.steen|WAND]}],[B,B+W,{r:[STEEN,M.steen|WAND]}]]) poly(a,b,[[0,H-.15],[8.4,H-.15],[8.4,hi(8.4)],[4.2,hi(4.2)],[0,hi(0)]],STUC,WAND,z);
const TS={l:[STUC],r:['#a5a29d',M.steen|WAND]};
prof(1.9,1.99,1.58,3.62,H,STUC,TS); prof(1.9,1.99,3.62,4.47,H+2.1,STUC); prof(1.9,1.99,4.47,4.73,H,STUC); prof(1.9,1.99,4.73,5.58,H+2.1,STUC); prof(1.9,1.99,5.58,7.62,H,STUC);
binnendeurD(3.62,4.47,1.945,H,1); binnendeurD(4.73,5.58,1.945,H);
box(1.99,B,4.55,4.64,H,8.25,STUC,WAND); box(0,B,1.5,1.58,H,hi(1.5)-.01,STUC,WAND);
// dakkapelgevel
box(0,.37,7.6,7.7,H,hi(7.7)-.02,STUC,WAND);box(4.76,B,7.6,7.7,H,hi(7.7)-.02,STUC,WAND);
wandX(.37,4.76,7.62,7.72,H,8.25,[[.5,1.85,.85,2.55],[2.06,4.62,.85,2.55]],STUC,WAND,{a:[KOZ,0]}); 
raam(.5,1.85,7.68,H+.85,H+2.55,[1.2]); raam(2.06,4.62,7.68,H+.85,H+2.55,[2.72,3.95]);
box(.45,1.87,7.5,7.64,H+.8,H+.85,KOZ);box(2.0,4.66,7.5,7.64,H+.8,H+.85,KOZ);
// trap/balustrade
box(.84,.88,1.95,4.02,H+.85,H+.92,KOZ);for(let d=2;d<3.3;d+=.12)box(.85,.87,d,d+.025,H,H+.85,KOZ);box(0,.88,4.02,4.06,H+.85,H+.92,KOZ);for(let x=.05;x<.86;x+=.12)box(x,x+.025,4.03,4.05,H,H+.85,KOZ);
// overloop: wasmachine en bureau
box(.95,1.55,1.6,2.15,H,H+.84,'#f4f4f3');{const c=[1.25,H+.45,-2.155];for(let i=0;i<20;i++){const a=i/20*6.28319,b=(i+1)/20*6.28319,r=.17;quad(c,[c[0]+Math.cos(b)*r,c[1]+Math.sin(b)*r,c[2]],[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r,c[2]],[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r,c[2]],[0,0,-1],'#3d4247',0);}}
box(.03,.75,4.6,6.2,H+.72,H+.75,'#7e756c');box(.1,.5,5.7,6.1,H+.05,H+.65,'#857d76');box(.35,.42,4.7,4.78,H,H+.72,BLAD);box(.35,.42,5.55,5.63,H,H+.72,BLAD);
box(.85,1.25,5.05,5.5,H+.44,H+.52,'#1f2022');box(1.2,1.26,5.05,5.5,H+.55,H+1.25,'#1f2022');cil(1.05,5.28,H,H+.44,.03,.03,'#333333');cil(1.05,5.28,H,H+.05,.26,.26,'#1f2022',0,5);
// slaapkamer achter: bed + bureau, behang groen
poly(B-.012,B,[[4.64,H],[7.6,H],[7.6,hi(7.6)-.02],[4.77,8.2],[4.64,8.2]],'#3f7d67',M.blad); box(4.15,5.1,4.75,6.75,H,H+.55,'#f3f2ef');box(4.18,5.08,4.78,6.72,H+.55,H+.7,'#e4e8e4');box(4.3,5.0,4.8,5.15,H+.7,H+.8,'#fbfbfa');
box(2.7,4.05,4.68,5.2,H+.72,H+.76,'#f5f4f1');box(2.7,3.1,4.7,5.18,H,H+.72,'#f5f4f1');box(4.0,4.04,4.7,5.18,H,H+.72,'#f5f4f1');box(3.4,3.8,5.3,5.7,H+.42,H+.5,'#b9babb');box(2.8,3.9,6.0,7.2,H,H+.015,'#a9abac',M.tapijt);
// slaapkamer voor: hoogslaper + bureau, blauwe wand
poly(B-.012,B,[[1.58,H],[4.55,H],[4.55,8.2],[3.6,8.2],[1.58,hi(1.58)-.02]],'#6b9bb0',0); box(3.1,5.12,3.6,4.52,H+1.55,H+1.68,'#f3f2ef');box(3.1,5.12,3.6,3.64,H+1.55,H+1.95,'#f3f2ef');box(3.1,3.14,3.6,4.52,H,H+1.95,'#f3f2ef');box(3.2,5.05,3.68,4.5,H+1.68,H+1.8,'#e6edf0');
box(3.2,5.1,3.75,4.5,H+.72,H+.76,'#f5f4f1');box(4.55,5.1,3.8,4.48,H,H+.72,'#dfe1e2');box(3.95,5.0,1.62,2.05,H,H+.45,'#f3f2ef');box(3.95,5.0,1.62,2.05,H+.45,H+.5,'#b4b3ae',M.tapijt);
box(2.2,3.3,1.64,2.05,H,H+.6,'#f3f2ef');

// =================== DAK ===================
g=G.dak;
const T=.24, DZ={b:[PANNEN,M.pan],o:[PLAFOND,0],s:[KOZ,0]};
const helling=(x0,x1,a,b)=>poly(x0,x1,[[a,hi(a)],[b,hi(b)],[b,hi(b)+T],[a,hi(a)+T]],KOZ,0,DZ);
const X0=-W,X1=B+W;
helling(X0,3.04,-.55,4.2);helling(4.02,X1,-.55,4.2);helling(3.04,4.02,-.55,1.97);helling(3.04,4.02,2.91,4.2);
const DK0=.25,DK1=4.88;
helling(X0,DK0,4.2,8.95);helling(DK1,X1,4.2,8.95);helling(DK0,DK1,4.2,4.77);helling(DK0,DK1,7.72,8.95);
box(X0,X1,4.1,4.3,hi(4.2)+T-.06,hi(4.2)+T+.07,'#4a4c4f'); // nok
box(0,B,3.66,4.8,8.25,8.3,PLAFOND);
// dakkapel: dak en wangen
box(DK0-.1,DK1+.1,4.4,7.95,8.25,8.5,KOZ,0,{b:['#6d7073',0],o:[PLAFOND,0]});
poly(DK0,.37,[[4.77,8.25],[7.72,8.25],[7.72,hi(7.72)]],STUC,0,{l:['#dfe0dd',M.schutting]});poly(4.76,DK1,[[4.77,8.25],[7.72,8.25],[7.72,hi(7.72)]],STUC,0,{r:['#dfe0dd',M.schutting]});
// Velux
{const p=(x,d,t)=>[x,hi(d)+t,-d];const f=(x0,x1,a,b)=>poly(x0,x1,[[a,hi(a)-.01],[b,hi(b)-.01],[b,hi(b)+T+.07],[a,hi(a)+T+.07]],'#8a8c8e',0,{o:[KOZ,0],s:[KOZ,0]});
 f(3.04,3.12,1.97,2.91);f(3.94,4.02,1.97,2.91);f(3.12,3.94,1.97,2.05);f(3.12,3.94,2.83,2.91);
 glas.push({g,q:[p(3.12,2.05,T),p(3.94,2.05,T),p(3.94,2.83,T),p(3.12,2.83,T)],n:[0,.79,.61]});}
// 8 zonnepanelen op het voordakvlak
const pan=(x,a,b)=>poly(x,x+1.02,[[a,hi(a)+T+.06],[b,hi(b)+T+.06],[b,hi(b)+T+.1],[a,hi(a)+T+.1]],'#1a2130',M.paneel);
for(let i=0;i<5;i++)pan(-.02+i*1.05,.12,1.5); for(let i=0;i<3;i++)pan(-.12+i*1.05,1.58,2.96);
cil(.2,3.75,hi(3.75)+.2,hi(3.75)+.95,.07,.07,'#a9adaf');cil(1.2,3.75,hi(3.75)+.2,hi(3.75)+.95,.09,.09,'#a9adaf');cil(1.2,3.75,hi(3.75)+.85,hi(3.75)+1.0,.13,.05,'#55585a');

// =================== TUIN ===================
g=G.tuin; const TL=-.16,TR=5.3,V=-.08;
box(TL,TR,DI+W,12.26,-.2,V,'#6f7072',M.tegel); box(2.07,TR,18.3,22.6,-.2,V,'#6f7072',M.tegel); box(3.2,4.4,12.26,18.3,-.2,V,'#857d77',M.klinker);
box(.52,3.2,12.26,17.4,-.2,V+.02,'#75835a',M.gras,{cel:.5}); box(.52,3.2,17.4,18.3,-.2,.1,'#5b4c3f'); box(TL,.52,10.7,18.3,-.2,.1,'#5b4c3f'); box(4.4,TR,12.26,18.3,-.2,.1,'#5b4c3f');
box(.48,.54,10.7,17.4,-.2,.14,'#77787a');box(.52,3.2,17.38,17.44,-.2,.14,'#77787a');box(4.38,4.44,12.26,18.3,-.2,.14,'#77787a');box(4.4,TR,12.2,12.26,-.2,.14,'#77787a');box(TL,.52,10.64,10.7,-.2,.14,'#77787a');
// schuttingen
const HK='#9a8f80'; box(TL-.06,TL,11.6,18.3,-.2,1.75,HK,M.schutting); box(TR,TR+.06,DI+W,22.6,-.2,1.8,HK,M.schutting); box(3.2,TR+.06,22.6,22.66,-.2,1.85,HK,M.schutting); box(2.07,2.2,22.55,22.66,-.2,1.9,HK); box(2.2,3.1,22.6,22.64,-.15,1.8,'#8b7f70',M.schutting); box(3.1,3.2,22.55,22.66,-.2,1.9,HK);
box(-.3,-.16,DI+W,11.6,-.2,2.75,STEEN,M.steen);box(-.36,-.1,DI+W,11.66,2.75,2.97,KOZ); // buurmuur bij het terras
// berging
{const s=[STEEN,M.steen|WAND]; const [a,b,c,e]=[TL,2.07,18.36,22.6];
 box(a,b,c,c+.1,-.2,2.28,'#d8d2ca',WAND,{v:s});box(a,b,e-.1,e,-.2,2.28,'#d8d2ca',WAND,{a:s});box(a,a+.1,c+.1,e-.1,-.2,2.28,'#d8d2ca',WAND,{l:s});
 wandD(b-.1,b,c+.1,e-.1,-.2,2.28,[[20.75,21.6,.15,2.25]],'#d8d2ca',WAND,{r:s}); box(b-.07,b-.02,20.75,21.6,-.05,2.05,'#3d4a57',M.schutting);
 box(a+.1,b-.1,c+.1,e-.1,-.2,-.04,'#b9b8b5'); box(a-.08,b+.08,c-.08,e+.08,2.28,2.44,KOZ); box(a+.02,b-.02,c+.02,e-.02,2.44,2.5,'#8c8a52',M.blad);
 box(a+.15,a+.55,c+.2,c+1.5,0,1.8,'#a89478');}
// beplanting
for(let i=0;i<9;i++) struik(.12+rnd()*.1,11.1+i*.85,.85+rnd()*.35,.38,.85+rnd()*.25,.55,['#4f6f39','#5d7c42','#46653a'][i%3]);
struik(.9,17.85,.6,.45,.6,.4,'#55753d');struik(1.8,17.9,.35,.4,.35,.35,'#6d8a48');struik(2.7,17.85,.8,.42,.8,.4,'#4c6d38');
[['#7e8f4a',.55],['#b07a3c',.45],['#5a783d',.5],['#a8693a',.42],['#87964c',.6],['#5f7f43',.45],['#b98a4c',.4],['#8b9a4e',.8]].forEach(([k,r],i)=>struik(4.85,12.65+i*.74,r*.9,.4,r,.42,k));
// tuinmeubelen
box(.75,1.6,9.35,11.15,.64,.68,'#a39c90',M.plank);[[.77,9.37],[1.52,9.37],[.77,11.07],[1.52,11.07]].forEach(([x,d])=>box(x,x+.07,d,d+.07,V,.64,'#4d5358'));
[[1.95,9.8,1],[1.95,10.7,1],[.4,9.8,-1],[.4,10.5,-1]].forEach(([x,d,r])=>{box(x-.22,x+.22,d-.24,d+.24,.34,.38,'#6d6a64');const q=r>0?x+.2:x-.24;box(q,q+.04,d-.24,d+.24,.38,1.0,'#6d6a64');box(x-.2,x-.17,d-.22,d-.19,V,.34,'#3d4043');box(x+.17,x+.2,d-.22,d-.19,V,.34,'#3d4043');box(x-.2,x-.17,d+.19,d+.22,V,.34,'#3d4043');box(x+.17,x+.2,d+.19,d+.22,V,.34,'#3d4043');});
[9.7,10.9].forEach(d=>{box(4.25,5.0,d-.36,d+.36,.18,.42,'#dedbd4',M.tapijt);box(4.9,5.06,d-.36,d+.36,.3,.85,'#dedbd4',M.tapijt);box(4.2,5.08,d-.42,d-.36,V,.6,'#3e4246');box(4.2,5.08,d+.36,d+.42,V,.6,'#3e4246');});
cil(4.95,11.65,V,2.5,.025,.025,'#6a6d70',0,8,false);cil(4.95,11.65,1.2,2.45,.16,.05,'#c8b59c',0,10);
cil(2.75,12.0,V,.95,.17,.3,'#bfb6a8',0,18);struik(2.75,12.0,1.1,.28,.3,.28,'#7b8558');
// voortuin
box(TL,TR,-3.1,-W,-.2,V,'#85807b',M.tegel); 
box(2.0,5.15,-3.1,-2.3,-.2,.32,'#85837f',M.klinker);box(2.12,5.03,-2.98,-2.42,.32,.35,'#5b4c3f');struik(2.75,-2.7,.72,.62,.62,.5,'#5f7440');struik(3.7,-2.7,.45,.55,.3,.35,'#6d8b45');struik(4.6,-2.7,.5,.55,.35,.35,'#58743c');
box(TL,.36,-3.1,-1.4,-.2,.25,'#85837f',M.klinker);struik(.1,-2.3,.45,.3,.35,.75,'#7a9148');
cil(.55,-.75,V,.82,.26,.26,'#2f3133',0,18);cil(.55,-.75,.2,.55,.31,.31,'#2f3133',0,18);
box(2.75,4.6,-1.0,-.4,.2,.42,'#d9d5cd',M.tapijt);box(2.75,4.6,-.5,-.36,.42,.78,'#d9d5cd',M.tapijt);box(2.68,2.75,-1.02,-.36,V,.6,'#3e4246');box(4.6,4.67,-1.02,-.36,V,.6,'#3e4246');
cil(4.98,-.7,V,.75,.2,.27,'#2b2d2f',0,18);struik(4.98,-.7,.95,.25,.25,.25,'#7d8a4c');

// =================== TERREIN ===================
g=G.terrein;
const TK={cel:1.5,geenOcc:true};
box(-22,27,-5.3,-3.1,-.5,-.1,'#8a857f',M.klinker,TK); box(-22,27,-8.4,-5.3,-.5,-.12,'#77855c',M.gras,TK); box(-22,27,-12.6,-8.4,-.9,-.55,'#5d7480',M.water,TK); box(-22,27,-15.5,-12.6,-.6,-.12,'#77855c',M.gras,TK);
box(-22,-.3,-3.1,22.66,-.5,-.12,'#7d8765',M.gras,TK);box(5.47,27,-3.1,22.66,-.5,-.12,'#7d8765',M.gras,TK);box(-22,27,22.66,29,-.5,-.12,'#8a857f',M.klinker,TK);box(-.3,5.47,-3.1,22.66,-.5,-.2,'#77736d',0,TK);
for(let i=0;i<420;i++){const x=-21+rnd()*47,d=-8.3-rnd()*.8,h=.7+rnd()*.9;if(x>1&&x<6&&rnd()<.75)continue;const k=['#c9b27c','#b89f68','#d6c392'][i%3],b=.035,t=(rnd()-.5)*.25,p=[[x-b,-.5,-d],[x+b,-.5,-d],[x+t,h,-d]],q=[[x,-.5,-d-b],[x,-.5,-d+b],[x+t,h,-d+t]];
  for(const r of [p,q]) faces.push({P:[r[0],r[1],r[2],r[2]],nu:1,nv:1,n:null,N:[0,0,0,0].map(()=>[0,.8,.6]),m:r[0],kleur:rgb(k),mat:0,g,ao:[.45,.45,1,1],plat:1});}
const boom=(x,d,k)=>{cil(x,d,-.2,2.1,.32,.26,'#6b5d50',M.blad,10);cil(x,d,2.0,2.5,.42,.36,'#6b5d50',M.blad,10);struik(x,d,3.9,1.5,1.7,1.5,k,.3);struik(x+.7,d+.3,3.4,1.0,1.1,1.0,k,.3);struik(x-.7,d-.3,3.5,1.0,1.1,1.0,k,.3);};
boom(-8,-6.8,'#a9a55c');boom(14,-6.6,'#b5a758');boom(23,-6.9,'#a3a35a');

// =================== BUREN (vereenvoudigd) ===================
g=G.buren;
const BR='#b9a396';
for(const [a,b] of [[-6.05,-.31],[5.48,11.2],[11.2,16.95],[-11.8,-6.05]]){
  poly(a,b,[[-W,-.2],[DI+W,-.2],[DI+W,hi(DI+W)],[4.2,hi(4.2)],[-W,hi(-W)]],BR,M.steen,{b:[PANNEN,M.pan]});
  for(const [p,q] of [[-.55,4.2],[4.2,8.95]]) poly(a,b,[[p,hi(p)],[q,hi(q)],[q,hi(q)+T],[p,hi(p)+T]],KOZ,0,DZ);
  box(a,b,-.62,-.3,5.22,5.5,KOZ);box(a,b,DI+.3,DI+.55,5.22,5.45,KOZ);
  const s=a<0&&a>-7?1:0, X=v=>s?b-(v+.3):a+(v+.3); const r=(u,v,d,h0,h1,k)=>{const p=Math.min(X(u),X(v)),q=Math.max(X(u),X(v));box(p,q,d<0?d:d-.03,d<0?d+.03:d,h0,h1,KOZ);box(p+.07,q-.07,d<0?d-.01:d-.0,d<0?d:d+.01,h0+.07,h1-.07,k);};
  r(1.05,2.25,-.33,0,2.3,'#34508a');r(3.11,4.3,-.33,.95,2.25,'#4a5963');r(.5,1.01,-.33,4.2,4.95,'#4a5963');r(2.66,3.78,-.33,3.65,5.1,'#4a5963');
  r(.62,2.85,DI+.33,.5,2.3,'#4a5963');r(3.3,4.2,DI+.33,0,2.3,'#4a5963');r(.62,1.78,DI+.33,3.6,5.05,'#4a5963');r(2.83,4.05,DI+.33,3.6,5.05,'#4a5963');
  {const p=Math.min(X(.72),X(2.4)),q=Math.max(X(.72),X(2.4));box(p,q,-1.0,-.3,2.42,2.62,KOZ);}
}

// =================== LICHTBAK ===================
const RAYS=[];{const n=48;for(let i=0;i<n;i++){const u=(i+.5)/n,p=i*2.399963,r=Math.sqrt(u);RAYS.push([r*Math.cos(p),r*Math.sin(p),Math.sqrt(1-u)]);}}
const boxen=occ.filter(o=>o.b), tris=occ.filter(o=>o.t);
function straal(o,v,bs,ts,maxT){let t=maxT;const ix=1/v[0],iy=1/v[1],iz=1/v[2];
  for(const c of bs){const b=c.b;let a=(b[0]-o[0])*ix,e=(b[1]-o[0])*ix;if(a>e){const q=a;a=e;e=q}let a2=(b[2]-o[1])*iy,e2=(b[3]-o[1])*iy;if(a2>e2){const q=a2;a2=e2;e2=q}if(a2>a)a=a2;if(e2<e)e=e2;if(a>e||e<0||a>=t)continue;a2=(b[4]-o[2])*iz;e2=(b[5]-o[2])*iz;if(a2>e2){const q=a2;a2=e2;e2=q}if(a2>a)a=a2;if(e2<e)e=e2;if(a>e||e<0||a>=t)continue;t=a<0?0:a;}
  for(const c of ts){const [A,Bq,C]=c.t;const e1x=Bq[0]-A[0],e1y=Bq[1]-A[1],e1z=Bq[2]-A[2],e2x=C[0]-A[0],e2y=C[1]-A[1],e2z=C[2]-A[2];const px=v[1]*e2z-v[2]*e2y,py=v[2]*e2x-v[0]*e2z,pz=v[0]*e2y-v[1]*e2x;const det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-9)continue;const f=1/det,sx=o[0]-A[0],sy=o[1]-A[1],sz=o[2]-A[2],u=f*(sx*px+sy*py+sz*pz);if(u<0||u>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,w=f*(v[0]*qx+v[1]*qy+v[2]*qz);if(w<0||u+w>1)continue;const tt=f*(e2x*qx+e2y*qy+e2z*qz);if(tt>1e-4&&tt<t)t=tt;}
  return t;}
const binnen=(o,bs)=>bs.some(c=>{const b=c.b,e=.001;return o[0]>b[0]+e&&o[0]<b[1]-e&&o[1]>b[2]+e&&o[1]<b[3]-e&&o[2]>b[4]+e&&o[2]<b[5]-e});
function ao(p,n,bs,ts){const up=Math.abs(n[1])>.9?[1,0,0]:[0,1,0];let a=[n[1]*up[2]-n[2]*up[1],n[2]*up[0]-n[0]*up[2],n[0]*up[1]-n[1]*up[0]];const l=Math.hypot(...a);a=a.map(v=>v/l);const b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];
  let s=0;for(const r of RAYS){const v=[0,1,2].map(k=>a[k]*r[0]+b[k]*r[1]+n[k]*r[2]+1e-7);const t=straal(p,v,bs,ts,5);s+=t>=5?1:.82*(1-Math.exp(-t*.95));}return s/RAYS.length;}
const verts=[],idx={}; let aantal=0; const start=Date.now();
const nabij=(L,f)=>L; 
for(const f of faces){
  if(!f.ao){
    const doe=(bs,ts)=>{const A=f.P.map(p=>{const q=p.map((v,k)=>v+(f.m[k]-v)*Math.min(.12,.02/Math.max(.02,Math.hypot(p[0]-f.m[0],p[1]-f.m[1],p[2]-f.m[2])))+f.n[k]*.012);return binnen(q,bs)?-1:ao(q,f.n,bs,ts)});
      for(let it=0;it<40&&A.includes(-1);it++){const C=[...A];C.forEach((v,i)=>{if(v>=0)return;const x=i%(f.nu+1),y=(i-x)/(f.nu+1);let s=0,c=0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const X=x+dx,Y=y+dy;if(X<0||Y<0||X>f.nu||Y>f.nv)return;const w=C[Y*(f.nu+1)+X];if(w>=0){s+=w;c++}});if(c)A[i]=s/c;});if(it===39||A.every(v=>v===-1)){A.forEach((v,i)=>{if(v<0)A[i]=.15});break;}}
      return A;};
    const lo=f.P.reduce((m,p)=>m.map((v,k)=>Math.min(v,p[k])),[99,99,99]),hiB=f.P.reduce((m,p)=>m.map((v,k)=>Math.max(v,p[k])),[-99,-99,-99]);
    const dichtB=c=>c.b[1]>lo[0]-5&&c.b[0]<hiB[0]+5&&c.b[3]>lo[1]-5&&c.b[2]<hiB[1]+5&&c.b[5]>lo[2]-5&&c.b[4]<hiB[2]+5;
    const bs=boxen.filter(dichtB);
    f.a1=doe(bs,tris); f.a2=(f.g>=2&&f.g<=4)?doe(bs.filter(o=>o.g===f.g),tris.filter(o=>o.g===f.g)):f.a1;
  } else f.a1=f.a2=f.ao;
  const s=aantal; f.P.forEach((p,i)=>{verts.push([p,f.N?f.N[i]:f.n,f.mat,f.kleur,f.a1[i],f.a2[i],f.g]);aantal++;});
  const I=(idx[f.g]??=[]); for(let j=0;j<f.nv;j++)for(let i=0;i<f.nu;i++){const a=s+j*(f.nu+1)+i,b=a+1,c=b+f.nu+1,e=a+f.nu+1;
    const deg=(p,q)=>p.every((v,k)=>Math.abs(v-q[k])<1e-5),P=k=>f.P[k-s]; 
    const v=(k,l)=>f.a1[k-s]+f.a1[l-s]; const T2=v(a,c)>v(b,e)?[[a,b,c],[a,c,e]]:[[a,b,e],[b,c,e]];
    for(const t of T2) if(!deg(P(t[0]),P(t[1]))&&!deg(P(t[1]),P(t[2]))&&!deg(P(t[0]),P(t[2]))) I.push(...t);}
}
const buf=Buffer.alloc(aantal*16); verts.forEach(([p,n,m,k,a1,a2,gr],i)=>{const o=i*16;p.forEach((v,j)=>buf.writeInt16LE(Math.round(v*1000),o+j*2));buf.writeUInt8(Math.round(Math.min(1,a2)*255),o+6);buf.writeUInt8(gr,o+7);n.forEach((v,j)=>buf.writeInt8(Math.round(v*127),o+8+j));buf.writeUInt8(m,o+11);k.forEach((v,j)=>buf.writeUInt8(v,o+12+j));buf.writeUInt8(Math.round(Math.min(1,a1)*255),o+15);});
let all=[];const ber={};for(const k of Object.keys(idx)){ber[k]=[all.length,idx[k].length];for(const v of idx[k])all.push(v);}
const ib=Buffer.alloc(all.length*4);all.forEach((v,i)=>ib.writeUInt32LE(v,i*4));
const gv=[];const gb={};for(let k=0;k<7;k++){const L=glas.filter(q=>q.g===k);gb[k]=[gv.length/6,L.length*6];for(const {q,n} of L)[0,1,2,0,2,3].forEach(i=>gv.push(...q[i],...n));}
fs.mkdirSync(path.dirname(UIT),{recursive:true});
fs.writeFileSync(UIT,`// Gemaakt door bron/bouw-model.mjs\nwindow.HUISMODEL=${JSON.stringify({v:buf.toString('base64'),i:ib.toString('base64'),ber,glas:gv.map(v=>+v.toFixed(3)),gb})};\n`);
console.log({vlakken:faces.length,punten:aantal,driehoeken:all.length/3,occ:occ.length,sec:(Date.now()-start)/1000,kb:fs.statSync(UIT).size/1024|0});

// Bouwmodel: het huis in losse onderdelen (gemaakt in 3D Builds, zie bron/cad).
(function(){
'use strict';
const $=q=>document.querySelector(q),V=$('#bouwviewer'),doek=$('#bouwdoek'),laden=$('#bouwladen'),schuif=$('#openen'),kaart=$('#onderdeel'),knoppen=[...V.querySelectorAll('.lagen button')];
const rustig=matchMedia('(prefers-reduced-motion:reduce)').matches, HOOG=[0,0,0,2.1,4.2,6.3,0]; // hoe ver elke laag omhoog kan
const ZICHT={straat:{t:[2.6,3.3,-3.6],r:20,y:-.62,p:.26},tuin:{t:[2.6,2.2,-11.5],r:20.5,y:2.74,p:.52},dak:{t:[2.6,6.2,-4.2],r:14,y:-.5,p:.72},boven:{t:[2.6,0,-9.8],r:33,y:-1.5708,p:1.5},deur:{t:[2.5,1.6,-.6],r:7.6,y:-.28,p:.1}};
const kopie=z=>({...z,t:[...z.t]}), zacht=t=>t*t*(3-2*t);
let H,M,cam=kopie(ZICHT.straat),bezig=false,zicht=false,anim=null;
const vraag=()=>{if(!bezig&&H&&zicht){bezig=true;requestAnimationFrame(teken);}};
const open=()=>schuif.value/100;
function teken(nu){bezig=false;
  if(anim){anim.s??=nu;const t=Math.min(1,(nu-anim.s)/anim.d);anim.f(zacht(t));if(t>=1)anim=null;else vraag();}
  const r=Math.min(devicePixelRatio||1,innerWidth<821?1.75:2),w=Math.round(doek.clientWidth*r),h=Math.round(doek.clientHeight*r);if(doek.width!==w||doek.height!==h){doek.width=w;doek.height=h;}
  const o=open(),R=cam.r*(w<h?1.12:1)*(1+o*.42),t=[cam.t[0],cam.t[1]+o*3,cam.t[2]];
  H.dy=HOOG.map(v=>v*o);H.open=Math.min(1,o*2);
  H.cam={e:[t[0]+Math.sin(cam.y)*Math.cos(cam.p)*R,Math.max(.3,t[1]+Math.sin(cam.p)*R),t[2]+Math.cos(cam.y)*Math.cos(cam.p)*R],t,f:.72};H.render();}
function naar(f,d){anim={f,d:rustig?1:d};vraag();}
function kies(k){const a=kopie(cam),b=ZICHT[k];let dy=b.y-a.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));knoppen.forEach(x=>x.setAttribute('aria-pressed',x.dataset.zicht===k));
  naar(t=>{cam={t:a.t.map((v,i)=>v+(b.t[i]-v)*t),r:a.r+(b.r-a.r)*t,y:a.y+dy*t,p:a.p+(b.p-a.p)*t};},1100);}
knoppen.forEach(b=>b.onclick=()=>kies(b.dataset.zicht));
schuif.oninput=()=>{kaart.hidden=true;vraag();};
const los=()=>{anim=null;knoppen.forEach(b=>b.setAttribute('aria-pressed',false));};
const draai=(dx,dy)=>{los();cam.y-=dx*.006;cam.p=Math.max(.03,Math.min(1.5,cam.p+dy*.005));vraag();};
const zoom=f=>{anim=null;cam.r=Math.max(4,Math.min(36,cam.r*f));vraag();};
$('#bouwin').onclick=()=>zoom(.8);$('#bouwuit').onclick=()=>zoom(1.25);

// welk onderdeel ligt onder de muis of vinger?
const min=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],kruis=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
function raak(px,py){const {e,t,f}=H.cam,W=doek.clientWidth,Hh=doek.clientHeight,k=nrm(min(t,e)),x=nrm(kruis(k,[0,1,0])),y=kruis(x,k),g=Math.tan(f*(W<Hh?Math.min(1.45,1+.35*(Hh/W-1)):1)/2),a=(px/W*2-1)*g*W/Hh,b=(1-py/Hh*2)*g,v=nrm(k.map((q,i)=>q+x[i]*a+y[i]*b));
  let best=1e9,wie=null;const P=i=>[M.p[i*8]*40/32767,M.p[i*8+1]*40/32767,M.p[i*8+2]*40/32767];
  for(const d of M.delen){const o=[e[0],e[1]-H.dy[d[2]],e[2]];for(let i=d[3];i<d[3]+d[4];i+=3){const A=P(M.ix[i]),E=min(P(M.ix[i+1]),A),F=min(P(M.ix[i+2]),A),Q=kruis(v,F),det=dot(E,Q);if(Math.abs(det)<1e-9)continue;const s=min(o,A),u=dot(s,Q)/det;if(u<0||u>1)continue;const R=kruis(s,E),w=dot(v,R)/det;if(w<0||u+w>1)continue;const l=dot(F,R)/det;if(l>.01&&l<best){best=l;wie=d;}}}
  return wie;}
function toon(d){kaart.hidden=!d;if(!d)return;const b=document.createElement('b');b.textContent=d[0];kaart.replaceChildren(b,d[1]);}

const vingers=new Map();let afstand=0,weg=0;
doek.addEventListener('pointerdown',e=>{doek.setPointerCapture(e.pointerId);vingers.set(e.pointerId,[e.clientX,e.clientY]);afstand=0;weg=vingers.size>1?99:0;});
doek.addEventListener('pointermove',e=>{const o=vingers.get(e.pointerId);if(!o)return;vingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(vingers.size===2){const [a,b]=[...vingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(afstand)zoom(afstand/d);afstand=d;return;}
  const dx=e.clientX-o[0],dy=e.clientY-o[1];weg+=Math.abs(dx)+Math.abs(dy);if(weg>4)draai(dx,dy);});
doek.addEventListener('pointerup',e=>{if(vingers.delete(e.pointerId)&&weg<=4&&H){const b=doek.getBoundingClientRect();toon(raak(e.clientX-b.left,e.clientY-b.top));}afstand=0;});
doek.addEventListener('pointercancel',e=>{vingers.delete(e.pointerId);afstand=0;});
doek.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoom(Math.exp(e.deltaY*.0012));},{passive:false});
doek.addEventListener('keydown',e=>{const k={ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(k){e.preventDefault();draai(...k);}if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18);});
new ResizeObserver(vraag).observe(doek);

let geladen=false;
new IntersectionObserver(async([e])=>{zicht=e.isIntersecting;if(!zicht)return;if(geladen)return vraag();geladen=true;
  try{if(!window.Huis)await new Promise((j,n)=>{const s=document.createElement('script');s.src='assets/viewer.js?v=3';s.onload=j;s.onerror=n;document.body.append(s);});
    M=await window.Huis.laad('assets/bouwmodel.bin.gz?v=1');M.p=new Int16Array(M.v.slice().buffer);M.ix=new Uint32Array(M.i.slice().buffer);
    H=new window.Huis(doek,{model:M});laden.hidden=true;vraag();}
  catch(x){console.error(x);laden.textContent='Het bouwmodel werkt niet in deze browser.';[...knoppen,schuif,$('#bouwin'),$('#bouwuit')].forEach(b=>b.disabled=true);}
},{rootMargin:'300px'}).observe(V);
})();

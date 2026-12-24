(function(){
'use strict';
const S=window.SITE,$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const rustig=matchMedia('(prefers-reduced-motion:reduce)').matches;
const bijschrift=n=>(S.fotos.find(f=>f[0]===n)||[0,0,'Foto'])[2];
const img=(src,alt)=>{const i=new Image();i.loading='lazy';i.decoding='async';i.referrerPolicy='no-referrer';i.alt=alt;i.src=src;return i;};
const fotoKnop=(n,lijst,cls)=>{const b=document.createElement('button');b.type='button';if(cls)b.className=cls;b.append(img(S.foto(n),bijschrift(n)));b.onclick=()=>open(lijst,lijst.findIndex(x=>x.n===n));return b;};
const alsLijst=ns=>ns.map(n=>({n,src:S.foto(n),t:bijschrift(n)}));
const alle=S.fotos.map(([n,,t])=>({n,src:S.foto(n),t}));

// eerste foto, met eigen beeld als reserve
const held=$('#held');held.onerror=()=>{held.onerror=null;held.src='assets/beeld/video.jpg';};held.src=S.foto(3);
$('.raam').onclick=()=>open(alle,0);

// ---- fotovenster
const D=$('#licht');let L=[],ix=0;
const toon=()=>{const f=L[ix],i=D.querySelector('img');i.src=f.src;i.alt=f.t;D.querySelector('p').textContent=`${f.t} (${ix+1} van ${L.length})`;if(L.length>1)new Image().src=L[(ix+1)%L.length].src;};
function open(l,i){L=l;ix=Math.max(0,i);toon();D.querySelectorAll('.vorige,.volgende').forEach(b=>b.hidden=l.length<2);D.showModal();}
const stap=s=>{ix=(ix+s+L.length)%L.length;toon();};
D.querySelector('.sluit').onclick=()=>D.close();D.querySelector('.vorige').onclick=()=>stap(-1);D.querySelector('.volgende').onclick=()=>stap(1);
D.onclick=e=>{if(e.target===D)D.close();};D.onkeydown=e=>{if(e.key==='ArrowLeft')stap(-1);if(e.key==='ArrowRight')stap(1);};
let tx=0;D.addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});D.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)stap(d>0?-1:1);});

// ---- fotoraster
let filter='alle',uitgeklapt=false;
function raster(){const R=$('#raster');R.replaceChildren();const plan=filter==='plan';R.classList.toggle('plan',plan);
  if(plan){const l=S.plattegronden.map(([n,t])=>({n,src:S.plattegrond(n),t}));l.forEach((f,i)=>{const b=document.createElement('button');b.type='button';const s=document.createElement('span');s.textContent=f.t;b.append(img(f.src,'Plattegrond '+f.t.toLowerCase()),s);b.onclick=()=>open(l,i);R.append(b);});$('#meer').hidden=true;return;}
  const l=alle.filter((f,i)=>filter==='alle'||S.fotos[i][1]===filter),max=filter==='alle'&&!uitgeklapt?10:99;
  const n=Math.min(l.length,max);
  l.slice(0,max).forEach((f,i)=>{const r=n%5,staart=i>=n-r;
    // rijen van 2 en 3 foto's, waarbij de laatste rij altijd gevuld is
    const groot=r===1&&i>=n-6?false:staart?r===2||r===4:i%5<2;const b=fotoKnop(f.n,l,groot?'groot':'');const s=document.createElement('span');s.textContent=f.t;b.append(s);R.append(b);});
  $('#meer').hidden=l.length<=max;$('#meer').textContent=`Toon alle ${l.length} foto's`;}
$$('.filter button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;$$('.filter button').forEach(x=>x.setAttribute('aria-pressed',x===b));raster();});
$('#meer').onclick=()=>{uitgeklapt=true;raster();};raster();
{const l=alsLijst([52,51,54,55,50]);l.forEach(f=>$('#buurtfotos').append(fotoKnop(f.n,l)));}

// ---- video
{const F=$('#film');if(S.youtube){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(S.youtube);f.title='Rondvlucht door Ab Degenplein 4';f.loading='lazy';f.allowFullscreen=true;f.allow='fullscreen; picture-in-picture';F.append(f);}
 else F.innerHTML='<video controls playsinline preload="none" poster="assets/beeld/video.jpg" src="assets/video/rondvlucht.mp4"></video>';}

// ---- 3D
const doek=$('#doek'),labels=$('#labels'),kaart=$('#kaart'),laden=$('#laden'),V=$('#viewer');
const AAN={huis:{a:[1,1,1,1,1,1,1],k:99},tuin:{a:[1,1,1,1,1,1,1],k:99},v2:{a:[1,1,1,1,1,0,0],k:6.95},v1:{a:[1,1,1,1,0,0,0],k:4.15},bg:{a:[1,1,1,0,0,0,0],k:1.38}};
const BEELD={huis:{t:[2.6,3.4,-4],r:19,y:-.5,p:.32},tuin:{t:[2.6,.6,-14],r:19,y:2.62,p:.62},v2:{t:[2.6,5.4,-4.3],r:12.5,y:-.35,p:.98},v1:{t:[2.6,2.8,-4.2],r:12.5,y:-.35,p:.98},bg:{t:[2.6,.2,-4.2],r:12.5,y:-.35,p:.98}};
let H,laag='huis',cam={...BEELD.huis,t:[...BEELD.huis.t]},binnen=null,oog=[0,0,0],kijk={y:0,p:0},anim=null,bezig=false,gekozen=null,zicht=false;
const vraag=()=>{if(!bezig&&H&&zicht){bezig=true;requestAnimationFrame(teken);}};
const mix=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t, zacht=t=>t*t*(3-2*t);
function maat(){const r=Math.min(devicePixelRatio||1,innerWidth<821?1.75:2),w=Math.round(doek.clientWidth*r),h=Math.round(doek.clientHeight*r);if(doek.width!==w||doek.height!==h){doek.width=w;doek.height=h;}}
function teken(nu){bezig=false;if(!H)return;maat();
  if(anim){anim.s??=nu;const t=Math.min(1,(nu-anim.s)/anim.d);anim.f(zacht(t));if(t>=1){const k=anim.klaar;anim=null;k&&k();}else vraag();}
  if(binnen){H.cam={e:oog,t:[oog[0]+Math.sin(kijk.y)*Math.cos(kijk.p),oog[1]+Math.sin(kijk.p),oog[2]-Math.cos(kijk.y)*Math.cos(kijk.p)],f:1.12};}
  else{const {t,r,y,p}=cam,R=r*(doek.width<doek.height?1.12:1);H.cam={e:[t[0]+Math.sin(y)*Math.cos(p)*R,Math.max(.4,t[1]+Math.sin(p)*R),t[2]+Math.cos(y)*Math.cos(p)*R],t,f:.72};}
  H.render();plaats();}
function plaats(){const w=doek.clientWidth,h=doek.clientHeight,bezet=[];for(const b of labels.children){const p=H.punt(b.P[0],b.P[1],-b.P[2]);const ok=p&&!binnen&&!anim&&p[0]>.02&&p[0]<.98&&p[1]>.03&&p[1]<.97;b.hidden=!ok;if(!ok)continue;
  const bw=b.offsetWidth,bh=b.offsetHeight;let x=Math.max(4,Math.min(w-bw-4,p[0]*w-bw/2)),y=p[1]*h-bh/2;for(const q of bezet)if(x<q[0]+q[2]&&x+bw>q[0]&&y<q[1]+q[3]&&y+bh>q[1])y=q[1]+q[3]+3;bezet.push([x,y,bw,bh]);b.style.transform=`translate(${x}px,${y}px)`;}}
function naar(f,d,klaar){anim={f,d:rustig?1:d,klaar};vraag();}
function zetLabels(){labels.replaceChildren();for(const [k,r] of Object.entries(S.ruimtes)){if(!(r.l===laag))continue;const b=document.createElement('button');b.type='button';b.textContent=r.n;b.P=r.p;b.setAttribute('aria-pressed',k===gekozen);b.onclick=()=>kies(k);labels.append(b);}}
function kies(k){gekozen=k;const r=S.ruimtes[k];[...labels.children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===r.n));
  kaart.replaceChildren();const h=document.createElement('h3');h.textContent=r.n;const m=document.createElement('p');m.className='maat';m.textContent=r.m;const t=document.createElement('p');t.textContent=r.t;
  const mini=document.createElement('div');mini.className='mini';const l=alsLijst(r.f);l.forEach(f=>mini.append(fotoKnop(f.n,l)));
  const x=document.createElement('button');x.className='dicht';x.textContent='×';x.setAttribute('aria-label','Sluiten');x.onclick=()=>{kaart.hidden=true;gekozen=null;zetLabels();vraag();};
  kaart.append(h,m,t,mini,x);
  if(!binnen){const b=document.createElement('button');b.className='knop';b.textContent=r.l==='tuin'||r.l==='huis'?'Ga hier staan':'Kijk binnen rond';b.onclick=()=>stapIn(k);kaart.append(b);}
  kaart.hidden=false;vraag();}
function stapIn(k){const r=S.ruimtes[k],[a,b]=r.k;binnen=k;anim=null;oog=[a[0],a[1],-a[2]];const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const y=Math.atan2(dx,dz),p=Math.atan2(dy,Math.hypot(dx,dz));
  Object.assign(H,{a:[1,1,1,1,1,1,1],dy:[0,0,0,0,0,0,0],klip:99,open:0,binnen:r.l==='tuin'||r.l==='huis'?0:1});kijk={y:y-.35,p};$('#terug').hidden=false;kies(k);naar(t=>{kijk.y=y-.35+.35*t;},1400);}
function stapUit(){binnen=null;H.binnen=0;$('#terug').hidden=true;kaart.hidden=true;gekozen=null;zet(laag,true);}
$('#terug').onclick=stapUit;
function zet(l,direct){if(binnen){binnen=null;H.binnen=0;$('#terug').hidden=true;}laag=l;gekozen=null;kaart.hidden=true;$$('.lagen button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.laag===l));zetLabels();if(!H)return;
  const D=AAN[l],B=BEELD[l],a0=[...H.a],d0=[...H.dy],k0=H.klip,o0=H.open,c0={...cam,t:[...cam.t]},dy1=D.a.map((v,i)=>v||i===6?0:(i-1)*1.1);let dy=B.y-c0.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
  const k1=D.k,kmax=9;
  naar(t=>{cam={t:mix(c0.t,B.t,t),r:mix(c0.r,B.r,t),y:c0.y+dy*t,p:mix(c0.p,B.p,t)};H.a=mix(a0,D.a,Math.min(1,t*1.25));H.dy=mix(d0,dy1,t);H.klip=t>=1?k1:mix(Math.min(k0,kmax),Math.min(k1,kmax),t);H.open=mix(o0,l==='huis'||l==='tuin'?0:1,t);},direct?500:1300);}
$$('.lagen button').forEach(b=>b.onclick=()=>zet(b.dataset.laag));
// bediening
const vast=()=>V.classList.contains('vast')||document.fullscreenElement===V;
const zoom=f=>{if(binnen)return;cam.r=Math.max(5,Math.min(32,cam.r*f));vraag();};
$('#in').onclick=()=>zoom(.8);$('#uit').onclick=()=>zoom(1.25);
$('#vol').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(V.requestFullscreen&&innerWidth>820)V.requestFullscreen();else{V.classList.toggle('vast');document.body.style.overflow=vast()?'hidden':'';}setTimeout(vraag,60);};
const P=new Map();let af=0;
const draai=(dx,dy)=>{anim=null;if(binnen){kijk.y-=dx*.0045;kijk.p=Math.max(-1.1,Math.min(1.1,kijk.p+dy*.004));}else{cam.y-=dx*.006;cam.p=Math.max(.05,Math.min(1.5,cam.p+dy*.005));}vraag();};
doek.addEventListener('pointerdown',e=>{doek.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);af=0;});
doek.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;if(P.size===2){P.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(af)zoom(af/d);af=d;return;}draai(e.clientX-o[0],e.clientY-o[1]);P.set(e.pointerId,[e.clientX,e.clientY]);});
['pointerup','pointercancel'].forEach(n=>doek.addEventListener(n,e=>{P.delete(e.pointerId);af=0;}));
doek.addEventListener('wheel',e=>{if(!e.ctrlKey&&!vast())return;e.preventDefault();zoom(Math.exp(e.deltaY*.0012));},{passive:false});
doek.addEventListener('keydown',e=>{const k={ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(k){e.preventDefault();draai(...k);}if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18);if(e.key==='Escape'&&binnen)stapUit();});
new ResizeObserver(vraag).observe(doek);
const script=s=>new Promise((j,n)=>{const e=document.createElement('script');e.src=s;e.onload=j;e.onerror=n;document.body.append(e);});
let geladen=false;
new IntersectionObserver(async([e])=>{zicht=e.isIntersecting;if(!zicht)return;if(geladen)return vraag();geladen=true;
  try{await Promise.all([script('assets/model.js'),script('assets/viewer.js')]);await new Promise(r=>setTimeout(r,30));H=new window.Huis(doek);window.HUISMODEL=null;laden.hidden=true;window.huis={H,zet,stapIn,kies};zetLabels();cam.y=-1.0;naar(t=>{cam.y=-1.0+.5*t;},1800);}
  catch(x){console.error(x);laden.textContent='Het 3D-model werkt niet in deze browser. Bekijk hieronder de video en de foto\'s.';$$('.lagen button,.bediening button').forEach(b=>b.disabled=true);}
},{rootMargin:'300px'}).observe(V);
})();

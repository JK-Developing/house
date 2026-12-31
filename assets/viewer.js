// Kleine WebGL2-viewer voor het 3D-model (geen externe bibliotheken nodig).
(function(){
'use strict';
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec4 nm; layout(location=2) in vec4 kl; layout(location=3) in vec2 ag;
uniform mat4 VP, SM; uniform float dy;
out vec3 w,n,c; out vec2 ao; out vec4 sp; flat out int mat;
void main(){ vec3 q=p*40.; w=q; n=nm.xyz; c=kl.rgb; ao=vec2(kl.a,ag.x); mat=int(nm.w*127.+.5);
 vec3 r=q+vec3(0,dy,0); sp=SM*vec4(r+normalize(nm.xyz)*.035,1); gl_Position=VP*vec4(r,1); }`;
const FS=`#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 w,n,c; in vec2 ao; in vec4 sp; flat in int mat;
uniform vec3 zon, oog; uniform float klip, alfa, dy, open, binnen; uniform sampler2DShadow SMAP; uniform int deel; out vec4 uit;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float lijn(float x,float b){float f=fwidth(x)+1e-5;float a=abs(fract(x-.5)-.5);return (1.-smoothstep(b,b+f,a))*min(1.,b*2./f+.0)*clamp(1.4-f*1.6,0.,1.);}
vec3 kleur(vec3 b,int m,vec3 N){
  vec3 a=abs(N); vec2 u= a.y>.6? w.xz : a.x>.6? vec2(w.z,w.y) : vec2(w.x,w.y);
  float ver=clamp(1.-fwidth(u.x)*6.,0.,1.);
  if(m==1){ vec2 q=u/vec2(.22,.0625); q.x+=.5*mod(floor(q.y),2.); float r=h1(floor(q)); b*=mix(1.,.8+.36*r,ver); b=mix(b,b*vec3(1.08,.93,.88),step(.72,r)*ver*.4);
    float v=max(lijn(q.x,.028),lijn(q.y,.085)); return mix(b,vec3(.62,.57,.52),v*.6*ver); }
  if(m==2){ vec2 q= a.y>.6? vec2(w.x/.19,w.z/1.35) : u.yx/vec2(.19,1.35); q.y+=h1(vec2(floor(q.x),3.))*7.; float r=h1(floor(q)); b*=.86+.24*r;
    b*=.93+.14*ns(vec2(q.x*9.,q.y*2.5+r*40.)); return b*(1.-.35*max(lijn(q.x,.012),lijn(q.y,.003))); }
  if(m==3){ vec2 q=vec2(w.x/.24,length(vec2(w.z,w.y))/.31); q=vec2(w.x/.24,w.y/.195); float x=fract(q.x); b*=.8+.35*sin(x*3.1416); b*=1.-.45*smoothstep(.86,1.,fract(q.y))*ver; return b*(.9+.2*h1(floor(q))*ver); }
  if(m==4){ vec2 q=u/.6; q.x+=.5*mod(floor(q.y),2.); b*=.9+.16*h1(floor(q)); b*=.9+.2*ns(u*7.); return b*(1.-.4*max(lijn(q.x,.012),lijn(q.y,.012))); }
  if(m==5){ return b*(.74+.3*ns(u*2.3)+.28*ns(u*19.)); }
  if(m==6){ vec2 q=u/vec2(.6,.6); b*=.95+.1*ns(u*8.); return b*(1.-.28*max(lijn(q.x,.006),lijn(q.y,.006))); }
  if(m==7){ return b*(.86+.26*mix(.5,ns(u*95.),ver)); }
  if(m==8){ float q=(a.x>.6?w.z:w.x)/.15; b*=.9+.18*h1(vec2(floor(q),2.)); return b*(1.-.5*lijn(q,.05)); }
  if(m==9){ vec2 q=vec2(w.x,w.y*1.62)/.17; return b*(1.+.9*max(lijn(q.x,.03),lijn(q.y,.03))); }
  if(m==10){ return b*(.8+.35*ns(u*vec2(.6,2.2))); }
  if(m==11){ vec2 q=u/vec2(.21,.105); q.x+=.5*mod(floor(q.y),2.); b*=.86+.26*h1(floor(q))*ver+.1*(1.-ver); return b*(1.-.35*max(lijn(q.x,.04),lijn(q.y,.07))); }
  if(m==12){ return b*(.6+.45*ns(u*9.+w.y*3.)+.35*ns(u*27.)); }
  if(m==13){ float x=fract(w.x/.24); return b*(.74+.42*sin(x*3.1416))*(.92+.16*h1(vec2(floor(w.x/.24),floor(w.y/.195)))); }
  if(m==14){ return b*(.88+.14*ns(u*3.)+.1*ns(u*23.)); }
  return b; }
float schaduw(vec3 N){ vec3 q=sp.xyz/sp.w*.5+.5; if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1)))) return 1.;
  float s=0.; float t=1./float(textureSize(SMAP,0).x); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture(SMAP,vec3(q.xy+vec2(i,j)*t*1.1,q.z-.0004)); return s/9.; }
void main(){
  if(w.y>klip) discard;
  if(alfa<.999){ ivec2 k=ivec2(gl_FragCoord.xy)&3; int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); if(alfa<=(float(B[k.y*4+k.x])+.5)/16.) discard; }
  int m=mat&63; bool wand=mat>63; if(deel==1&&!wand||deel==2&&wand) discard; vec3 N=normalize(n);
  if(!gl_FrontFacing && m!=12){ vec3 k=wand?vec3(.105,.15,.25):pow(c,vec3(2.2))*.62; uit=vec4(pow(k,vec3(1./2.2)),1); return; }
  vec3 b=pow(kleur(c,m,N),vec3(2.2));
  float A=mix(ao.x,ao.y,open); 
  float d=max(dot(N,zon),0.); float s=d>0.?schaduw(N):0.;
  vec3 lucht=mix(vec3(.62,.60,.58),vec3(.80,.90,1.06),N.y*.5+.5);
  if(binnen>.5) lucht=mix(lucht,vec3(1.02,.99,.95),.6);
  vec3 L=lucht*A*(binnen>.5?1.32:.84)+vec3(1.0,.93,.82)*1.9*d*s;
  vec3 k=b*L; vec3 V=normalize(oog-w-vec3(0,dy,0));
  if(m==9||m==10){ float f=pow(1.-max(dot(N,V),0.),3.); k+=vec3(.55,.68,.82)*(f*.6+.05); }
  float r=length(w.xz-vec2(2.5,-9.)); k=mix(k,vec3(.80,.87,.93),smoothstep(24.,41.,r)*(1.-binnen*.5));
  k*=1.12; k=k*(1.+k*.10)/(1.+k*.42); uit=vec4(pow(clamp(k,0.,1.),vec3(1./2.2)),1);
}`;
const GVS=`#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 VP; uniform float dy; out vec3 w; out vec3 N;
void main(){ w=p; N=n; gl_Position=VP*vec4(p+vec3(0,dy,0),1); }`;
const GFS=`#version 300 es
precision highp float; in vec3 w,N; uniform vec3 oog; uniform float klip,alfa,dy,binnen; out vec4 uit;
void main(){ if(w.y>klip) discard; vec3 V=normalize(oog-w-vec3(0,dy,0)); float f=pow(1.-abs(dot(normalize(N),V)),3.);
 vec3 R=reflect(-V,normalize(N)*sign(dot(N,V))); vec3 k=mix(vec3(.42,.5,.55),vec3(.82,.90,.97),smoothstep(-.1,.7,R.y)); uit=vec4(k,(binnen>.5?.05+.35*f:.30+.45*f)*alfa); }`;
const SVS=`#version 300 es
precision highp float; layout(location=0) in vec3 p; uniform mat4 SM; uniform float dy; out float y; void main(){vec3 q=p*40.; y=q.y; gl_Position=SM*vec4(q+vec3(0,dy,0),1);}`;
const SFS=`#version 300 es
precision highp float; in float y; uniform float klip; void main(){ if(y>klip) discard; }`;

const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}, krs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const kijk=(e,t)=>{const z=nrm(e.map((v,i)=>v-t[i]));let u=Math.abs(z[1])>.9995?[0,0,-1]:[0,1,0];const x=nrm(krs(u,z)),y=krs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]);};
const orto=(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);

class Huis{
  constructor(canvas,opt={}){
    this.c=canvas; const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:!!opt.bewaar,powerPreference:'high-performance'});
    if(!gl) throw new Error('geen webgl2');
    const M=opt.model; this.ber=M.ber; this.gb=M.gb;
    const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a);}return{p,u};};
    this.P=prog(VS,FS);this.GP=prog(GVS,GFS);this.SP=prog(SVS,SFS);
    this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,M.v,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,true,16,0);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,2,gl.UNSIGNED_BYTE,true,16,6);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,16,8);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,16,12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,M.i,gl.STATIC_DRAW);
    this.gv=gl.createVertexArray();gl.bindVertexArray(this.gv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,M.glas,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindVertexArray(null);
    const S=this.S=opt.schaduw||2048;this.st=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.st);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    this.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.st,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.zon=nrm([-.62,.92,.78]);
    // staat per groep: hoogteverschuiving en zichtbaarheid
    this.dy=[0,0,0,0,0,0,0];this.a=[1,1,1,1,1,1,1];this.klip=99;this.open=0;this.binnen=0;
    this.cam={e:[2.5,8,14],t:[2.5,3,-4],f:.7};this.vuil=true;
  }
  render(){
    const gl=this.gl,W=this.c.width,H=this.c.height;
    const t=[2.6,2,-9.5],z=this.zon,SM=mul(orto(23,1,90),kijk(t.map((v,i)=>v+z[i]*45),t));
    const teken=(P,glas)=>{for(let k=0;k<7;k++){if(this.a[k]<.02)continue;if(P===this.P&&k===0)gl.disable(gl.CULL_FACE);else if(P===this.P)gl.enable(gl.CULL_FACE);gl.uniform1f(P.u.dy,this.dy[k]);gl.uniform1f(P.u.klip,k>=2&&k<=4?this.klip:99);if(P.u.alfa)gl.uniform1f(P.u.alfa,this.a[k]);
      if(glas){const[o,n]=this.gb[k];if(n)gl.drawArrays(gl.TRIANGLES,o,n);}else if(this.ber[k]){const[o,n]=this.ber[k];gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,o*4);}}};
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
    const sl=[this.dy,this.a.map(v=>v>.4),this.klip].join();
    if(sl!==this.sl){this.sl=sl;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,this.S,this.S);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.SP.p);gl.uniformMatrix4fv(this.SP.u.SM,false,SM);gl.bindVertexArray(this.vao);
      const a=this.a;this.a=a.map(v=>v>.4?1:0);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);teken(this.SP);gl.disable(gl.POLYGON_OFFSET_FILL);this.a=a;gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
    const {e,t:d,f}=this.cam;const VP=this.VP=mul(persp(f*(W<H?Math.min(1.45,1+.35*(H/W-1)):1),W/H,.08,160),kijk(e,d));
    gl.viewport(0,0,W,H);gl.clearColor(.873,.912,.945,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const P of [this.P,this.GP]){gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.VP,false,VP);gl.uniform3fv(P.u.oog,e);gl.uniform1f(P.u.binnen,this.binnen);}
    gl.useProgram(this.P.p);gl.uniformMatrix4fv(this.P.u.SM,false,SM);gl.uniform3fv(this.P.u.zon,this.zon);gl.uniform1f(this.P.u.open,this.open);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.st);gl.uniform1i(this.P.u.SMAP,0);
    gl.bindVertexArray(this.vao);gl.uniform1i(this.P.u.deel,0);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);teken(this.P);
    if(this.klip<20){ // snijvlakken: achterkanten van doorgesneden wanden en meubels
      const a=this.a;this.a=a.map((v,k)=>k>=2&&k<=4?v:0);gl.cullFace(gl.FRONT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(0,-5);gl.uniform1i(this.P.u.deel,2);teken(this.P);
      gl.polygonOffset(-1,-6);gl.uniform1i(this.P.u.deel,1);teken(this.P);gl.disable(gl.POLYGON_OFFSET_FILL);this.a=a;}
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.GP.p);gl.bindVertexArray(this.gv);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);teken(this.GP,true);gl.depthMask(true);gl.bindVertexArray(null);
  }
  punt(x,y,z){const m=this.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];return w<=0?null:[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5,.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5];}
}
// model ophalen en uitpakken
Huis.laad=async url=>{const a=await fetch(url);if(!a.ok)throw new Error('model '+a.status);let b=await a.arrayBuffer();const k=new Uint8Array(b,0,2);
  if(k[0]===31&&k[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;
  const v=new Uint8Array(b,o,h.punten);o+=h.punten;const i=new Uint8Array(b,o,h.index);o+=h.index;return{v,i,glas:new Uint8Array(b,o,h.glas),ber:h.ber,gb:h.gb,delen:h.delen};};
window.Huis=Huis;
})();

(function () {
  'use strict';
  const GX = (window.GX = {});
  const Q = new URLSearchParams(location.search);
  GX.query = Q;
  GX.REF = { w: 2000, h: 1125 };
  GX.HORIZON = 742;                       // where the far edge of the sea lies

  let gl, canvas, using = null, hidden = false, W = 1, H = 1, stale = true;
  const layers = [];
  const T = {}, P = {};
  GX.time = 0;
  GX.view = { x: 0, y: 0, w: 2000, h: 1125, px: 1, restX: 0, restY: 0 };
  GX.fx = { x: 0, y: 0, hurt: 0, warm: 0, flash: 0, dim: 0 };
  GX.q = { level: 0, scale: 1 };
  const LEVELS = [{ most: 3.7e6, part: 1 }, { most: 2.2e6, part: 0.70 }, { most: 1.25e6, part: 0.45 }, { most: 0.70e6, part: 0.27 }, { most: 0.35e6, part: 0.16 }];
  GX.size = function (level, w, h, dpr) {
    const L = LEVELS[level], all = w * h * dpr * dpr, few = Math.min(all, 0.35e6, w * h * 0.8), n = Math.min(all, L.most, Math.max(few, all * L.part)), k = Math.sqrt(n / (w * h));
    return { w: Math.max(2, Math.round(w * k)), h: Math.max(2, Math.round(h * k)), scale: k / dpr };
  };

  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  const COMMON = `
  uniform float uTime;                    // seconds
  uniform vec4 uView;                     // x, y, w, h of the part of the picture on screen, in units
  uniform vec2 uRes;                      // the picture's size in pixels
  uniform vec4 uBlade;                    // the cut of light: from xy to zw, in units
  uniform vec4 uBladeK;                   // x: how bright, 0 to 1; y: where along it (0 to 1) it burns brightest; z: seconds since the cut
  uniform vec4 uOrb[8];                   // x, y, radius, seed
  uniform int uOrbN;
  uniform vec4 uFire[4];                  // the balls of heart fire: x, y, radius, how bright (0: none). An exploding one is brighter than 1
  uniform sampler2D uNoise;               // 512 x 512, repeats: r, g two broad smooth fields, b a finer one, a ridges (all about 0.5 in the middle)
  const float PI=3.14159265,TAU=6.2831853;
  float sq(float x){return x*x;}
  vec2 sq(vec2 x){return x*x;}
  vec3 lin(vec3 c){return mix(c/12.92,pow((max(c,vec3(0.))+.055)/1.055,vec3(2.4)),step(.04045,c));}      // sRGB (0 to 1) to linear light
  vec3 rgb(float r,float g,float b){return lin(vec3(r,g,b)/255.);}                                          // a colour read off the reference
  float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  float h11(float n){uint x=floatBitsToUint(n);x=(x^(x>>15u))*0x2c1b3c6du;x=(x^(x>>12u))*0x297a2d39u;x^=x>>15u;return float(x)/4294967295.;}
  float h21(vec2 p){uvec2 q=floatBitsToUint(p);uint x=q.x*1597334673u^q.y*3812015801u;x=(x^(x>>15u))*0x2c1b3c6du;x=(x^(x>>12u))*0x297a2d39u;x^=x>>15u;return float(x)/4294967295.;}
  vec2 h22(vec2 p){return vec2(h21(p),h21(p+vec2(17.31,-9.73)));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}      // smooth noise, 0 to 1
  float vn3(vec3 p){float z=floor(p.z),f=p.z-z;f=f*f*(3.-2.*f);return mix(vn(p.xy+z*vec2(37.1,17.7)),vn(p.xy+(z+1.)*vec2(37.1,17.7)),f);}
  float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return r/.96875;}
  float fbm3(vec3 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn3(p);p=p*2.03+5.1;a*=.5;}return r/.9375;}
  vec2 bladeAt(vec2 p){vec2 d=uBlade.zw-uBlade.xy;float L=max(length(d),1e-3);d/=L;vec2 v=p-uBlade.xy;return vec2(dot(v,d)/L,abs(v.x*d.y-v.y*d.x));}      // x: how far along (0 to 1), y: how far off it (units)
  float bladeHump(float t,float at,float before,float after){float k=(t-at)/(t<at?before:after);return exp(-k*k);}
  vec3 bladeAlong(float t){float p=uBladeK.y,a=bladeHump(t,p-.060,.060,.118),b=.86*bladeHump(t,p+.115,.050,.098),w=min(1.,bladeHump(t,p-.060,.05,.05)+bladeHump(t,p+.115,.03,.05));return max(a,b)*vec3(1.,.57+.20*w,.29+.29*w);}
  vec3 bladeLight(vec2 p){vec2 b=bladeAt(p);vec3 g=bladeAlong(b.x);return uBladeK.x*(g*exp(-pow(b.yyy/vec3(30.5,24.5,20.5),vec3(1.42)))+g.r*vec3(.054,.047,.041)*exp(-b.y/95.));}
  vec3 fireLight(vec2 p){vec3 s=vec3(0.);for(int i=0;i<4;i++){if(uFire[i].w<=0.)continue;float d=max(length(p-uFire[i].xy)/uFire[i].z-.8,0.);s+=vec3(1.,.40,.13)*uFire[i].w*exp(-d*.62)*.34;}return s;}
  `;
  GX.COMMON = COMMON;
  const LIGHT = `
  uniform vec4 uFireD;                              // the depth of each ball of fire
  const float EYE=1500.,HOR=735.,FALL=390.,CLOUDS=2.3;
  const vec3 GAP=vec3(.503,.323,.283),OVER=vec3(.102,.074,.061),HAZE=vec3(.119,.087,.069),NIGHT=vec3(.012,.0125,.012),LAMP=vec3(1.,.50,.19),FLAME=vec3(1.,.40,.13);
  vec3 place(vec2 ref,float d){return vec3((ref-vec2(1000.,HOR))*d,EYE*d);}
  const vec3 TOGAP=vec3(.045,-.256,.966);
  vec3 skyOn(vec3 N,float wrap){float up=.5-.5*N.y,g=clamp((dot(N,TOGAP)+.35+wrap*.5)/(1.35+wrap*.5),0.,1.);return mix(NIGHT,OVER,up*up*(3.-2.*up))+GAP*.62*g*g;}
  vec3 lampOn(vec3 P,vec3 N,float wrap,vec2 at,float k){vec3 v=vec3((at.x-1000.)*FALL/(at.y-HOR),FALL-6.,EYE*FALL/(at.y-HOR))-P;float d2=dot(v,v);return LAMP*k*max(dot(N,v)/sqrt(d2)+wrap,0.)/(1.+wrap)/(d2/2.5e5+.35);}
  vec3 lampsOn(vec3 P,vec3 N,float wrap){return lampOn(P,N,wrap,vec2(124.,894.),.085)+lampOn(P,N,wrap,vec2(668.,796.),.120)+lampOn(P,N,wrap,vec2(940.,762.),.300)+lampOn(P,N,wrap,vec2(1520.,776.),.110)+lampOn(P,N,wrap,vec2(1850.,972.),.075);}
  vec3 firesOn(vec3 P,vec3 N,float wrap){vec3 s=vec3(0.);for(int i=0;i<4;i++){if(uFire[i].w<=0.)continue;vec3 v=place(uFire[i].xy,uFireD[i])-P;float r=uFire[i].z*uFireD[i],d2=dot(v,v)+1.;s+=FLAME*min(uFire[i].w,2.6)*.65*max(dot(N,v)/sqrt(d2)+wrap,0.)/(1.+wrap)/(d2/(r*r)+.3);}return s;}
  vec3 bladeOn(vec3 P,vec3 N,float wrap){if(uBladeK.x<=.004)return vec3(0.);vec3 a=place(uBlade.xy,1.),b=place(uBlade.zw,1.),u=b-a;float t=clamp(dot(P-a,u)/max(dot(u,u),1.),0.,1.);vec3 v=a+u*t-P;float d=length(v)+1.;return uBladeK.x*(bladeAlong(t)+vec3(.05,.03,.02))*max(dot(N,v)/d+wrap,0.)/(1.+wrap)*exp(-d/110.);}
  vec3 lightOn(vec3 P,vec3 N,float wrap){return skyOn(N,wrap)+lampsOn(P,N,wrap)+firesOn(P,N,wrap)+bladeOn(P,N,wrap);}
  vec3 airAt(vec2 ref){return mix(OVER,HAZE,smoothstep(330.,720.,ref.y));}
  vec3 air(vec3 c,vec2 ref,float d){return mix(airAt(ref),c,exp(-.26*max(d-.92,0.)));}
  `;
  GX.LIGHT = LIGHT;
  GX.WET = LIGHT + `
  uniform sampler2D uMirror;uniform vec4 uWet;      // how much of all this, 0 to 1; how restless the skin is; the depth of the drop; how many dots of uMirror to a unit
  uniform float uWetR;uniform vec4 uLamp[6];uniform int uLampN;      // the lamps: x and z in the world, how bright, how far its embers lie about (as an angle); how many of them are looked for
  vec3 mirrorAt(vec2 s,float lod){vec2 q=(s-uView.xy)/uView.zw;q.x=1.-abs(1.-mod(q.x,2.));q.y=clamp(q.y,.004,.996);return textureLod(uMirror,vec2(q.x,1.-q.y),lod).rgb;}
  vec2 Few=vec2(0.);
  float grain2(float reach){return min(log2(max(Few.x*EYE*reach*uWet.w,1.)),5.);}
  vec3 world(vec3 P,vec3 D,float soft){
   vec3 B=P+D*(max(FALL-P.y,1.)/max(D.y,.004));float zb=EYE*1.03+abs(B.z-EYE*1.03);vec2 sb=vec2(1000.,HOR)+vec2(B.x,FALL)/zb*EYE;sb.y=max(sb.y,HOR+2.);
   vec3 lake=mirrorAt(sb,grain2(clamp(length(B-P)/zb,.25,1.)*1.6)+soft);
   vec3 A=P+D*max((EYE*CLOUDS-P.z)/max(D.z,.03),0.);vec2 sa=vec2(1000.,HOR)+A.xy/max(A.z,1.)*EYE;sa.y=min(sa.y,HOR-3.);
   vec3 far=mirrorAt(sa,grain2(1.)+soft);
   vec3 C=P+D*((-820.-P.y)/min(D.y,-.03));vec2 k=(C.xz-vec2(60.,EYE*.84))/vec2(330.,250.),k2=(C.xz-vec2(-1150.,EYE*.42))/vec2(300.,240.);      // (over the lake and not over the viewer: so its picture on a ball wanders far as the ball flies)
   vec2 n=texture(uNoise,k*.10+vec2(.13+uTime*.0021,.4)).rg-.5;float m=texture(uNoise,k*.31-vec2(uTime*.003,.2)).b-.5,q=length(k+n*1.3)+m*.55;
   float w=soft*.16,rift=smoothstep(1.5+w,.30-w,q),side=smoothstep(1.5,.2,length(k2+n*1.6)+m*.7);
   vec3 over=mix(NIGHT*.8,OVER*1.1,smoothstep(.10,-.95,D.y))*(1.+n.x*1.6+m*.7)+smoothstep(-.03,-.30,D.y)*(vec3(.26,.19,.20)*rift+vec3(.11,.082,.088)*side);      // (thin places in the overcast, no window: nothing up there dazzles)
   vec3 sky=mix(over,far,smoothstep(.0,.35,D.z));
   lake=mix(lake,mix(vec3(.020,.0165,.017),far*.6,smoothstep(0.,.35,D.z)),exp(-max(D.y,0.)*13.));      // mist where the lake ends
   return mix(sky,lake,smoothstep(-.10,.07,D.y));}
  vec3 lampSeen(vec3 P,vec3 D,vec3 a,vec3 b,float soft){
   vec3 U=normalize(vec3(D.z,1e-4,-D.x)),V=cross(D,U);float s=.0095+.016*soft,s2=s*s;vec2 A=vec2(dot(a,U),dot(a,V)),B=vec2(dot(b,U),dot(b,V));
   vec3 S=vec3(s2+.42*(A.x*A.x+B.x*B.x),.42*(A.x*A.y+B.x*B.y),s2+.42*(A.y*A.y+B.y*B.y)),c=vec3(0.);float dS=sqrt(max(S.x*S.z-S.y*S.y,1e-12)),amp=125.*pow(s2/dS,.55)/(1.+soft*soft*1.5);
   for(int i=0;i<uLampN;i++){vec4 l=uLamp[i];vec3 L=normalize(vec3(l.x,FALL-6.,l.y)-P)-D;float d2=dot(L,L);if(d2>.6)continue;
    vec2 e=vec2(dot(L,U),dot(L,V)),w=vec2(l.w,l.w*.24);vec3 T=S+vec3(w.x*w.x,0.,w.y*w.y);float dT=max(T.x*T.z-T.y*T.y,1e-12),q=(T.z*e.x*e.x-2.*T.y*e.x*e.y+T.x*e.y*e.y)/dT,fi=float(i),t=uTime*(1.3+fi*.21)+fi*2.4,x=e.x/w.x;
    float bits=(.5+.5*sin(x*2.3+fi*1.7+.5*sin(t)))*(.62+.38*sin(x*5.1-fi*2.9+t*.6)),seen=w.x*w.x/(w.x*w.x+S.x*.6);      // the embers, as far as one dot can tell them apart
    c+=l.z*(amp*pow(dS*dS/dT,.21)*(vec3(1.,.66,.42)*exp(-.5*min(q,60.))*mix(.62,.20+1.55*bits,seen)*(.90+.10*sin(t*1.9))+vec3(1.,.30,.11)*.060*exp(-.5*min(q*.15,60.)))+vec3(1.,.38,.15)*.40*exp(-sqrt(d2)*22.)+LAMP*.07*exp(-sqrt(d2)*7.));}
   return c;}
  vec3 flames(vec3 P,vec3 D){vec3 c=vec3(0.);
   for(int i=0;i<4;i++){if(uFire[i].w<=0.)continue;float d=uFireD[i];vec3 v=place(uFire[i].xy,d)-P;float r=max(uFire[i].z*d,1.),t=dot(v,D),on=smoothstep(-.15,.55,t/max(length(v),1.));if(on<=0.)continue;
    vec3 w=(v-D*max(t,0.))/r;vec2 g=vec2(w.x+.8*w.z,w.y);float up=smoothstep(.35,-1.2,g.y),lick=texture(uNoise,vec2(g.x*.30+.31*float(i),g.y*.10+uTime*.16)).b-.5;vec2 n=texture(uNoise,g*vec2(.34,.22)+vec2(.17*float(i),uTime*.06)).rb-.5;
    float b=min(max(t,1.)/r*Few.y,2.5),b2=b*b,h=length(w),h1=length(vec2(length(w.xz)*(1.+.30*up),g.y*(g.y<0.?.60:1.05)))+(lick*1.3+n.y*.5)*(.25+.95*up);
    float ring=.26/sqrt(.068+.35*b2)*exp(-sq(h1-.80)/(.090+.35*b2))*(.22+1.7*max(n.x+lick*1.3+.20,0.)),in1=smoothstep(1.02+b,.70-b,h1)/(1.+b2),heat=ring+in1*(.40+.95*smoothstep(-.10-b*.2,.18+b*.2,n.x+n.y*.8+lick*.4))+.50*up*smoothstep(1.55+b,.9-b,h1)*smoothstep(-.12-b*.2,.22+b*.2,lick+n.y*.6);
    c+=on*(vec3(8.2,3.6*heat,1.0*heat*heat)*heat+vec3(.60,.16,.034)*exp(-h*1.25)+vec3(.10,.033,.010)*exp(-h*.36))*min(uFire[i].w,2.2);}
   if(uBladeK.x>.004){float d=min(uWet.z,1.05)*.90;vec3 a=place(uBlade.xy,d),b=place(uBlade.zw,d),u=b-a;float L=max(length(u),1.);u/=L;
    vec3 w=P-a;float m=dot(D,u),den=max(1.-m*m,1e-3),t=max((m*dot(w,u)-dot(w,D))/den,0.),s=clamp(dot(w+D*t,u),0.,L);t=max(dot(a+u*s-P,D),0.);float h=length(P+D*t-a-u*s);
    vec3 g=bladeAlong(s/L);c+=uBladeK.x*(g*4.2*exp(-sq(h/9.))+vec3(1.,.40,.13)*(.18+g.r)*.55*exp(-h/46.));}
   return c;}
  float shine(float c){float k=1.-clamp(c,0.,1.),k2=k*k;return .022+.93*k2*k2*k;}
  vec3 wetInk(vec3 P,vec3 N,vec3 Na,vec3 Nb,float thick,float soft){
   vec3 I=normalize(P),X0=normalize(vec3(I.z,0.,-I.x)),Y0=cross(I,X0);mat3 M=mat3(X0,Y0,I);N=M*N;Na=M*Na;Nb=M*Nb;float c=max(-dot(I,N),.02);vec3 R=reflect(I,N),Ra=2.*(c*Na-dot(I,Na)*N),Rb=2.*(c*Nb-dot(I,Nb)*N);float F=shine(c);
   Few=vec2(sqrt(length(cross(Ra,Rb))+1e-9),max(length(Ra),length(Rb)));
   vec3 up=(world(P,R,soft)+flames(P,R)+lampSeen(P,R,Ra,Rb,soft))*F;if(thick>uWetR*1.2)return up;      // (through a ball there comes nothing)
   vec3 T=refract(I,N,.75);vec3 X=P+T*thick;vec3 T2=normalize(T+.62*(T-I));
   return up+(world(X,T2,soft+1.2)+flames(X,T2)*.6)*(1.-F)*INKED;}
  vec3 wetInk(vec3 P,vec3 N,float thick,float soft){return wetInk(P,N,dFdx(N),dFdy(N),thick,soft);}
  `.replace('INKED', 'exp(-thick/uWetR*vec3(3.3,4.2,4.9))');
  const VS_FULL = 'out vec2 uv;out vec2 ref;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;ref=uView.xy+vec2(p.x,1.-p.y)*uView.zw;gl_Position=vec4(p*2.-1.,0.,1.);}';
  const VS_BOX = 'uniform vec4 uBox;uniform float uTurn;out vec2 q;out vec2 ref;void main(){q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;ref=uBox.xy+rot(uTurn)*(q*uBox.zw);vec2 c=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}';
  GX.VS_FULL = VS_FULL; GX.VS_BOX = VS_BOX;

  function compile(type, src) { const s = gl.createShader(type); gl.shaderSource(s, HEAD + COMMON + src); gl.compileShader(s); return s; }
  const progs = []; let side = null, early = null, later = new Set(), owner = null, noisy = null;
  GX.prog = function (name, vs, fs, attribs) {
    let p = null, s; const o = { name, drawn: false, of: owner, get begun() { return !!p; } };
    const begin = () => {
      if (p) return p;
      p = gl.createProgram(); s = [compile(gl.VERTEX_SHADER, vs || VS_FULL), compile(gl.FRAGMENT_SHADER, fs)];
      s.forEach((k) => gl.attachShader(p, k));
      (attribs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.linkProgram(p); gl.flush();
      Object.defineProperty(o, 'p', { value: p, enumerable: true }); return p;
    };
    Object.defineProperty(o, 'p', { configurable: true, enumerable: true, get: begin });
    Object.defineProperty(o, 'u', { configurable: true, enumerable: true, get() {
      begin();
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        const log = [gl.getShaderInfoLog(s[0]), gl.getShaderInfoLog(s[1]), gl.getProgramInfoLog(p)].filter(Boolean).join(' | '); console.error('[shader ' + name + '] ' + log); throw new Error('shader ' + name + ': ' + log);
      }
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); }
      s.forEach((k) => gl.deleteShader(k));
      Object.defineProperty(o, 'u', { value: u, enumerable: true }); return u;
    } });
    if (!early || early.has(name)) begin();
    progs.push(o); return o;
  };
  const known = (o) => 'value' in Object.getOwnPropertyDescriptor(o, 'u');
  GX.linked = (o) => known(o) || (o.p && !side) || gl.isContextLost() || !!gl.getProgramParameter(o.p, side.COMPLETION_STATUS_KHR);
  const rest = (ms) => new Promise((r) => setTimeout(r, ms || 0));
  GX.ready = async (o) => { while (!GX.linked(o)) await rest(4); await noisy; return o; };              // (and the noise is there, which any of them may read)
  async function settled(list) {
    for (const o of list) while (!GX.linked(o)) await rest(6);                                   // first until the driver has nothing left to do, or the first question would wait for all of it
    let from = performance.now();
    for (const o of list) {
      if (!known(o)) o.u;                                                                       // looking is asking
      if (performance.now() - from > 10) { await rest(); from = performance.now(); }
    }
  }
  const HANDS = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) >> 1));
  async function give(list) {
    const out = []; let from = performance.now();
    for (const o of list) if (!o.begun) {
      while (out.length >= HANDS) { const i = out.findIndex(GX.linked); if (i < 0) await rest(3); else out.splice(i, 1); }
      o.p; out.push(o); if (performance.now() - from > 8) { await rest(); from = performance.now(); }
    }
  }
  const orbBuf = new Float32Array(32), deepBuf = new Float32Array(8), fireD = new Float32Array(4), fireBuf = new Float32Array(16); let near = [];
  const NOBLADE = { x0: 0, y0: 0, x1: 1, y1: 0, power: 0, peak: 0.45, age: 0 };
  GX.use = function (o) {
    const u = o.u; gl.useProgram(o.p); using = o; if (!hidden) o.drawn = true;
    const v = GX.view, S = GX.scene, b = S.blade || NOBLADE;
    if (u.uTime) gl.uniform1f(u.uTime, GX.time);
    if (u.uView) gl.uniform4f(u.uView, v.x, v.y, v.w, v.h);
    if (u.uRes) gl.uniform2f(u.uRes, W, H);
    if (u.uBlade) gl.uniform4f(u.uBlade, b.x0, b.y0, b.x1, b.y1);
    if (u.uBladeK) gl.uniform4f(u.uBladeK, b.power, b.peak, b.age, 0);
    if (u.uOrb) {
      near = S.orbs.filter((k) => !k.drop && k.x + k.r > v.x && k.x - k.r < v.x + v.w && k.y - k.r < v.y + v.h).sort((p, q) => q.y - p.y).slice(0, 8);      // those in sight, the lowest first: the water mirrors them
      orbBuf.fill(0); near.forEach((k, i) => orbBuf.set([k.x, k.y, k.r, k.seed], i * 4));
      gl.uniform4fv(u.uOrb, orbBuf);
      if (u.uOm) { deepBuf.fill(-1); near.forEach((k, i) => { if (k.z !== undefined) deepBuf[i] = Math.max(0, 2 * (735 + 390 / (1 - 0.5 * k.z)) - k.y - 742); }); gl.uniform1fv(u.uOm, deepBuf); }      // how far below the horizon each is mirrored, by its own waterline (js/rules.js SPACE); -1 for one whose depth is not told
    }
    if (u.uOrbN) gl.uniform1i(u.uOrbN, near.length);
    if (u.uFire) {
      fireBuf.fill(0); let n = 0;
      for (const b of S.embers || []) { const p = b.light !== undefined ? b.light : b.power === undefined ? 1 : b.power; if (p > 0 && n < 4) fireBuf.set([b.x, b.y, b.r, p], 4 * n++); }
      gl.uniform4fv(u.uFire, fireBuf);
    }
    if (u.uFireD) { let n = 0; fireD.fill(1); for (const b of S.embers || []) { const p = b.light !== undefined ? b.light : b.power === undefined ? 1 : b.power; if (p > 0 && n < 4) fireD[n++] = 1 - 0.5 * (b.z || 0); } gl.uniform4fv(u.uFireD, fireD); }
    if (u.uNoise) GX.tex(u.uNoise, 15, T.noise);
    return u;
  };
  GX.tex = function (loc, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t || t); gl.uniform1i(loc, unit); };
  GX.full = function () { gl.bindVertexArray(T.vao0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  GX.box = function (u, x, y, hw, hh, turn) {
    gl.uniform4f(u.uBox, x, y, hw, hh); gl.uniform1f(u.uTurn, turn || 0);
    gl.bindVertexArray(T.vao0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  GX.target = function (w, h, mips, plain) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, mips || 1, plain && thin ? gl.R11F_G11F_B10F : gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h, mips: mips || 1 };
  };
  let thin = false;
  const afresh = (o) => { GX.into(o); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [o ? gl.COLOR_ATTACHMENT0 : gl.COLOR]); };
  GX.free = function (o) { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };
  GX.into = function (o) { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : canvas.width, o ? o.h : canvas.height); };
  GX.intoScene = function () { GX.into(T.scene); GX.blend('over'); };
  GX.blend = function (m) {
    if (m === 'none') { gl.disable(gl.BLEND); return; }
    gl.enable(gl.BLEND);
    if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  GX.image = function (url, opt) {
    const o = { t: gl.createTexture(), w: 1, h: 1 };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 255]));
    const im = new Image();
    im.src = url;
    const done = im.decode().then(() => {
      o.w = im.naturalWidth; o.h = im.naturalHeight;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const wrap = opt && opt.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    });
    GX.waiting.push(done);
    return o;
  };
  GX.waiting = [];
  let copied = false, mirrored = false;
  GX.behind = function (x, y, hw, hh) {
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    if (hw !== undefined) {
      const v = GX.view, kx = W / v.w, ky = H / v.h;
      x0 = Math.max(0, Math.floor((x - hw - v.x) * kx)); x1 = Math.min(W, Math.ceil((x + hw - v.x) * kx)); y0 = Math.max(0, Math.floor(H - (y + hh - v.y) * ky)); y1 = Math.min(H, Math.ceil(H - (y - hh - v.y) * ky));
      if (x1 <= x0 || y1 <= y0) return T.copy;
    }
    if (!copied) { copied = true; afresh(T.copy); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.scene.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.copy.f);
    gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    GX.into(T.scene);
    return T.copy;                         // sampled with gl_FragCoord.xy / uRes
  };
  GX.layers = layers;
  GX.layer = function (order, o) { o.order = order; layers.push(o); layers.sort((a, b) => a.order - b.order); };

  const FS_NOISE = `in vec2 uv;out vec4 o;
  vec2 g2(ivec2 p,int per,int s){p=((p%per)+per)%per;uvec2 q=uvec2(p.x+s*131,p.y+s*57)*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;float a=float(n)*(TAU/4294967295.);return vec2(cos(a),sin(a));}
  float gn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
   return mix(mix(dot(g2(i,per,s),f),dot(g2(i+ivec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(g2(i+ivec2(0,1),per,s),f-vec2(0,1)),dot(g2(i+ivec2(1,1),per,s),f-vec2(1,1)),u.x),u.y);}
  float fb(vec2 p,int per,int s,int n){float a=.5,r=0.;for(int i=0;i<n;i++){r+=a*gn(p,per,s+i);p*=2.;per*=2;a*=.5;}return r;}
  float rd(vec2 p,int per,int s){float a=.5,r=0.;for(int i=0;i<4;i++){float v=1.-abs(gn(p,per,s+i)*2.);r+=a*v*v;p*=2.;per*=2;a*=.5;}return r;}
  void main(){o=vec4(fb(uv*4.,4,1,6)*.9+.5,fb(uv*4.,4,21,6)*.9+.5,fb(uv*11.,11,41,4)*.9+.5,rd(uv*5.,5,61));}`;
  const FS_DOWN = `in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform float first;
  vec3 g(vec2 d){vec3 c=min(texture(S,uv+d*px).rgb,vec3(14.));if(first<-.5)c*=1.+9.*min(max(c.r,max(c.g,c.b)),4.);if(first>.5){float l=max(c.r,max(c.g,c.b));float k=max(l-.80,0.);k=k*k/(k+.35);c*=k/max(l,1e-4);c/=1.+l*.05;}return c;}
  void main(){vec3 c=g(vec2(0))*.125;c+=(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125;c+=(g(vec2(0,-2))+g(vec2(0,2))+g(vec2(-2,0))+g(vec2(2,0)))*.0625;c+=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125;o=vec4(c,1.);}`;
  const FS_UP = `in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform float k;
  void main(){vec3 c=texture(S,uv).rgb*4.;c+=(texture(S,uv+px*vec2(1,0)).rgb+texture(S,uv-px*vec2(1,0)).rgb+texture(S,uv+px*vec2(0,1)).rgb+texture(S,uv-px*vec2(0,1)).rgb)*2.;
  c+=texture(S,uv+px).rgb+texture(S,uv-px).rgb+texture(S,uv+px*vec2(1,-1)).rgb+texture(S,uv+px*vec2(-1,1)).rgb;o=vec4(c/16.*k,1.);}`;
  const FS_FINISH = `in vec2 uv;in vec2 ref;out vec4 o;uniform sampler2D S,B,S0,S1;uniform vec4 look,fx;
  vec3 at(vec2 u){return texture(S,u).rgb;}
  vec3 shoulder(vec3 c){vec3 k=max(c-.70,0.);return min(c,vec3(.70))+.30*(1.-exp(-k/.30));}
  vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
  vec3 wide(vec2 u){vec2 p=1./vec2(textureSize(S1,0));vec3 c=texture(S1,u).rgb*.25;for(int i=0;i<4;i++){vec2 d=vec2(i<2?1.:0.,i<2?0.:1.)*(i%2==0?p:-p),e=vec2(i<2?1.:-1.,i%2==0?1.:-1.)*p;c+=texture(S1,u+d).rgb*.125+texture(S1,u+e).rgb*.0625;}return c;}
  void main(){
   vec2 d=(ref-vec2(1000.,562.))/1000.;float r2=dot(d,d);
   vec2 sh=d*min(r2*sqrt(r2),1.6)*look.x/uView.zw*vec2(1.,-1.);        // red leans toward the middle, by the fourth power of the distance; blue hardly
   vec3 c=vec3(at(uv+sh).r,at(uv).g,at(uv+sh*.15).b);
   float veil=fx.w*fx.w*(3.-2.*fx.w);
   if(veil>0.)c=veil<.4?mix(c,texture(S0,uv).rgb,veil/.4):mix(texture(S0,uv).rgb,wide(uv),veil/.6-.4/.6);
   c+=texture(B,uv).rgb*look.y;
   if(fx.x+fx.y+fx.z+fx.w>0.){
    vec2 e=min(uv,1.-uv)*uView.zw;float side=min(1.,uView.z/1500.);         // how far in from the edges, units; on a narrow screen everything keeps closer to them
    if(fx.x>0.){                                                           // blood in dark water: it comes in on soft uneven fronts, brightest where it is thin, and nearly black at the edge
     vec2 w=textureLod(uNoise,ref/2600.+uTime*vec2(.006,-.009),3.).rg-.5;float n=textureLod(uNoise,(ref+w*900.)/vec2(1900.,1500.)-uTime*vec2(.008,.012),2.5).g-.5,th=textureLod(uNoise,(ref+w*1100.)/vec2(1500.,1100.)+uTime*.01,2.).a-.42;
     float L=(40.+72.*fx.x)*side*(1.+.09*sin(uTime*5.2)),a=exp(-e.x/L)+exp(-e.y/(L*.70));a=max(0.,a*(1.+n*2.6)+th*.42*smoothstep(.02,.4,a));
     float m=(1.-exp(-a*1.9))*min(1.,fx.x*1.5),deep=smoothstep(.25,1.35,a);
     c*=1.-.14*fx.x*(1.-m);
     c=mix(c,c*vec3(.70,.10,.09)+mix(vec3(.066,.0022,.0020),vec3(.013,.0004,.0006),deep),m*.96);}
    if(fx.y>0.){                                                           // gold: light that seeps in along the edge, here more, there none, and runs. Never a line all the way round: that would be a frame
     float far=max(side,.36),r=smoothstep(.40,.66,textureLod(uNoise,ref/(vec2(2300.,1700.)*far)+uTime*vec2(-.12,.07),4.+log2(far)).r);
     float t1=exp(-e.x/(1.5+3.*r))+exp(-e.y/(1.5+3.*r)),t2=exp(-e.x/((26.+44.*r)*side))+exp(-e.y/((20.+30.*r)*side));
     c+=fx.y*((.008+r*r)*fx.y*vec3(1.,.47,.12)*min(t1,1.)*.50+(.06+r)*vec3(1.,.36,.07)*min(t2,1.)*.115);}
    if(fx.z>0.){vec2 q=(uv*2.-1.)*vec2(.8,.7);float k=fx.z*exp(-dot(q,q)*.45);c+=c*k*vec3(1.55,1.22,.95)*(.12+.88*smoothstep(.008,.085,lum(c)))+vec3(.009,.005,.0025)*k;}      // what is lit lights up; what is black stays black
    if(veil>0.){vec2 q=uv*2.-1.;c=mix(c,lum(c)*vec3(.90,1.,1.16),.38*veil)*(1.-veil*(.56+.10*dot(q,q)));}}
   c=shoulder(c);
   c=enc(c);
   float dot1=uView.w/uRes.y;vec2 g=floor(gl_FragCoord.xy*dot1/1.15);float f=fract(uTime*7.13)*91.7;
   float n=(h21(g+f)+h21(g*1.0+f+31.7)-1.);
   float l=lum(c);c+=n*look.z*min(1.,1.15/dot1)*(.35+1.6*l*(1.-l));
   c+=(h21(gl_FragCoord.xy+f)-.5)/255.;                                     // no steps in the dark gradients
   o=vec4(c,1.);}`;
  GX.look = { split: 1.4, bloom: 0.85, grain: 0.0055 };

  const RATES = [240, 165, 144, 120, 90, 75, 60, 50, 30];
  const snap = (ms) => { let to = ms, e = 0.06; for (const r of RATES) { const d = Math.abs(Math.log(ms * r / 1000)); if (d < e) { e = d; to = 1000 / r; } } return to; };
  const P0 = { window: 600, trial: 400, late: 1.10, drip: 1.05, patience: 5000, calm: 1.045, wait: 8000, again: 4000, more: 2.2, most: 240000, proof: 2500, flip: 30000, forget: 180000, stuck: 20000 };      // all in ms or as a share of the time a picture should take
  GX.makePace = function (o) {
    const work = o.work || ((l) => [1, 0.62, 0.38, 0.22, 0.13][l]), A = Object.assign({}, P0, o.tune);
    let tick = 1000 / 60, gears = [], g = 0, win = [], sum = 0, since = 0, settle = 0, streak = 0, drip = 0, calm = 0, fails = 0, rising = false, trial = null, chain = null, clock = 0, climbed = -1e9, dropped = 0, fixed = null, mean = 0;
    let run = 0, runAt = 0, sure = false, stuck = 0, stucks = 0; const recent = [];                                                 // sure: the screen's rate was seen, not supposed
    const row = (ms) => {
      const L = [], top = Math.max(1, Math.round(8 / ms)), fair = Math.max(top, Math.floor(17 / ms)), low = Math.max(ms < 25 ? fair + 1 : fair, Math.floor(34.5 / ms));
      if (top < fair) L.push([top, 0], [top, 1]);
      for (let l = 0; l < 5; l++) L.push([fair, l]);
      for (let n = fair + 1; n <= low; n++) L.push([n, 4]);
      return L;
    };
    const fresh = (pause) => { win = []; sum = 0; settle = Math.max(settle, pause); };
    const go = (to, pause) => { const was = gears[g]; g = Math.max(0, Math.min(gears.length - 1, to)); fresh(pause === undefined ? 250 : pause); streak = 0; drip = 0; calm = 0; if (o.changed && (!was || was[0] !== gears[g][0] || was[1] !== gears[g][1])) o.changed(gears[g][1], gears[g][0]); };
    const screen = (ms) => { const l = gears.length ? gears[g][1] : o.level || 0, first = !gears.length; tick = snap(ms); gears = row(tick); chain = null; trial = null; const at = gears.findIndex((k) => k[1] === l); if (first) g = at; else go(at); };
    screen(tick);

    const beat = (ms) => ms < 36 && RATES.some((r) => Math.abs(1000 / r - snap(ms)) < 1e-6) && snap(ms) > tick * 1.12;      // could this be the beat of a slower screen?
    function down(ms, much, even) {
      if (g === gears.length - 1) return;
      if (!chain) chain = { level: gears[g][1], g, ms };
      if (trial || clock - climbed < A.flip) { fails++; }
      rising = false; dropped = clock;
      if (trial) { const back = trial.from; trial = null; chain = null; go(back); return; }
      let to = g + 1; const w = work(gears[g][1]), end = gears.findIndex((k) => k[1] === 4);              // no further than the least level at full pace: only there does it show whether less work helps at all
      if (!sure && even && beat(ms) && g < end) to = end;                                                    // the least level tells at once; if it brings nothing, all is given back
      else if (much) while (to < end && ms * work(gears[to][1]) / w > gears[to][0] * tick * 0.97) to++;
      rising = to > g + 1;                                                                                   // a long way down at once may have been too far: look sooner whether one up holds
      go(to);
    }
    function judge() {
      const want = gears[g][0] * tick, s = win.slice().sort((a, b) => a - b), n = s.length, mid = s[n >> 1], keep = s.slice(0, n - Math.ceil(n * 0.1)), most = keep.reduce((a, b) => a + b, 0) / keep.length;
      const m = win.reduce((a, b) => a + Math.min(b, 4 * want), 0) / n, time = sum, even = (s[Math.floor(n * 0.9)] - s[Math.floor(n * 0.1)]) / mid < 0.15;      // one long picture among many counts, but not for more than it is
      mean = m; win = []; sum = 0;
      if (gears[g][0] === 1 && m < tick * 0.93) { screen(m); return; }                                       // faster than the screen was thought to be
      drip = m > want * A.drip ? drip + time : 0;                                                          // now and then one too late, but on and on
      const much = mid > want * 1.4, late = (m > want * A.late && most > want * 1.03) || drip > A.patience;
      if (trial) {
        if (much || m > want * 1.08) { down(most, much); return; }
        if ((trial.left -= time) <= 0) { trial = null; climbed = clock; rising = true; calm = 0; }
        return;
      }
      if (!late) { streak = 0; chain = null; calm = m < want * A.calm ? calm + time : 0; }
      else {
        calm = 0; streak++;
        if (chain && even && beat(most) && gears[g][1] === 4 && most > chain.ms * 0.95) {                    // the least of work, and nothing gained: the screen is slow, not the machine
          const l = chain.level; tick = snap(most); gears = row(tick); chain = null; go(gears.findIndex((k) => k[1] === l)); return;
        }
        if (chain && chain.g < g && gears[g][1] === 4 && most > chain.ms * 0.8) {      // the least of work, and next to nothing gained
          const back = chain.g; chain = null; stuck = clock + A.stuck * Math.pow(2, Math.min(4, stucks++)); go(back); return;
        }
        if (clock < stuck) { chain = null; return; }
        if (much || streak > 1 || drip > A.patience) down(most, much, even);
        return;
      }
      if (clock - dropped > A.forget && fails) { fails--; dropped = clock; }
      const wait = fails ? Math.min(A.most, A.wait * Math.pow(A.more, fails)) : rising ? A.again : A.wait;
      if (g > 0 && calm >= wait) { trial = { from: g, left: A.proof }; chain = null; go(g - 1); }
    }
    return {
      feed(ms) {
        if (!(ms > 0)) return true;
        if (ms > 3000) { fresh(500); since = 0; run = 0; return true; }                                      // nobody plays at that rate: the page was asleep
        clock += ms;
        if (run && Math.abs(ms / runAt - 1) < 0.14) { run++; runAt += (ms - runAt) / Math.min(run, 8); } else { run = 1; runAt = ms; }
        if (run >= 8 && runAt < tick * 0.85 && runAt > 3.5) { sure = true; screen(runAt); }
        recent.push(ms); if (recent.length > 60) recent.shift();
        since += ms;
        if (fixed !== null) { mean = recent.reduce((a, b) => a + b, 0) / recent.length; since = 0; return true; }
        if (since < gears[g][0] * tick - tick * 0.5) return false;
        const took = since; since = 0;
        if (settle > 0) { settle -= took; return true; }
        win.push(took); sum += took;
        const long = trial ? A.trial : A.window;
        if ((sum >= long && win.length >= 10) || (sum >= long * 1.5 && win.length >= 5) || (sum >= long * 3 && win.length >= 3)) judge();
        return true;
      },
      screen(ms) { sure = true; screen(ms); },                                                               // the screen's tick, measured while nothing was being painted, ms
      note(ms) { fresh(ms === undefined ? 400 : ms); },                                                      // what comes now is no measure (loading, the page was asleep)
      fix(level) { fixed = level === undefined ? null : level; if (fixed !== null) { g = gears.findIndex((k) => k[1] === fixed); if (o.changed) o.changed(fixed, 1); } },
      begin(level) { go(gears.findIndex((k) => k[1] === level), 0); },
      get state() { return { good: calm > 3000, level: gears[g][1], every: fixed !== null ? 1 : gears[g][0], tick, mean, gear: g, gears: gears.length, fails, trial: !!trial, fixed: fixed !== null }; },
    };
  };

  GX.mirror = function () {
    if (mirrored) return T.mirror; mirrored = true; const V = GX.view;
    if (!T.mirror) T.mirror = GX.target(V.w / 4, 1125 / 4, 6, true);
    GX.blend('none'); let src = T.scene; const u = GX.use(P.down);
    for (const to of T.bloom.length && T.bloom[0].w > T.mirror.w * 1.5 ? [T.bloom[0], T.mirror] : [T.mirror]) { afresh(to); GX.tex(u.S, 0, src); gl.uniform2f(u.px, 0.5 / to.w, 0.5 / to.h); gl.uniform1f(u.first, src === T.scene ? -1 : 0); GX.full(); src = to; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.mirror.t); gl.generateMipmap(gl.TEXTURE_2D); GX.intoScene();
    return T.mirror;
  };
  const LAMPS = new Float32Array([[124, 894, 0.95, 0.045], [668, 796, 0.42, 0.018], [940, 762, 0.85, 0.022], [1520, 776, 0.34, 0.012], [1850, 972, 0.95, 0.070], [-4300, 0, 2.6, 0.075, 760]].flatMap(([x, y, k, w, z]) => { const d = 390 / (y - 735); return y ? [(x - 1000) * d, 1500 * d, k, w] : [x, z, k, w]; }));
  GX.wet = function (u, k, rough, d, r) { if (!u.uWet) return; gl.uniform4f(u.uWet, k, rough, d, 281.25 / 1125); gl.uniform1f(u.uWetR, r * d); if (u.uLamp) { gl.uniform4fv(u.uLamp, LAMPS); gl.uniform1i(u.uLampN, 6); } GX.tex(u.uMirror, 6, k > 0 && T.mirror ? T.mirror : T.noise); };      // (GX.mirror has to be called before the shader is taken up: it uses one of its own)

  const UP = 0.62; let bloom0 = 0, cssW = 0, cssH = 0, ratio = 0, level = -1;
  const share = (l) => { const a = GX.size(l, cssW || 1600, cssH || 900, ratio || 1), b = GX.size(0, cssW || 1600, cssH || 900, ratio || 1); return 0.30 + 0.70 * a.w * a.h / (b.w * b.h); };
  function resize() {
    const dpr = Math.min(+(Q.get('dpr') || 0) || devicePixelRatio || 1, 2), V = GX.view;
    if (!stale && dpr === ratio && level === GX.q.level && T.scene) return;
    const same = level === GX.q.level;
    stale = false; ratio = dpr; level = GX.q.level; cssW = canvas.clientWidth || innerWidth; cssH = canvas.clientHeight || innerHeight;
    const n = GX.size(level, cssW, cssH, dpr); GX.q.scale = n.scale;
    V.h = 1125; V.w = 1125 * cssW / cssH; V.y = V.restY = 0; V.x = V.restX = 1000 - V.w / 2; V.px = n.h / 1125;      // from the page's shape, not the canvas's: the same at each level
    if (same && n.w === W && n.h === H && T.scene) return;
    W = n.w; H = n.h; if (canvas.width !== W) canvas.width = W; if (canvas.height !== H) canvas.height = H;
    GX.free(T.scene); GX.free(T.copy); GX.free(T.mirror); T.mirror = null; (T.bloom || []).forEach(GX.free); (T.soft || []).forEach(GX.free); T.soft = null;
    T.scene = GX.target(W, H, 1, true); T.copy = GX.target(W, H, 1, true);
    T.bloom = []; bloom0 = H < 750 || level > 1 ? 1 : 0;
    for (let i = bloom0; i < 7 && Math.min(V.w, 1125) / (2 << i) > 4; i++) T.bloom.push(GX.target(V.w / (2 << i), 1125 / (2 << i), 1, true));
    layers.forEach((l) => l.resize && l.resize(gl, W, H));
  }

  Object.defineProperty(GX, 'stale', { get: () => stale || Math.min(+(Q.get('dpr') || 0) || devicePixelRatio || 1, 2) !== ratio });

  async function setUp(list) {
    let from = performance.now(); const making = [];
    for (const l of list) if (!l.set && l.init) { l.set = true; owner = l; const p = l.init(gl); owner = null; if (p && p.then) making.push(p); if (performance.now() - from > 8) { await rest(); from = performance.now(); } }
    return { made: Promise.all(making.concat(GX.waiting)) };
  }
  GX.start = async function (c, opening, meanwhile) {
    canvas = c; if (opening) later = new Set(opening.moving); if (opening) early = new Set(['noise', 'down', 'up', 'finish'].concat(opening.programs, opening.moving));
    const ticks = []; let idle = true; { let l = 0; const tock = (ms) => { if (l) ticks.push(ms - l); l = ms; if (idle) requestAnimationFrame(tock); }; requestAnimationFrame(tock); }
    gl = GX.gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('t') });
    if (!gl) throw new Error('no WebGL2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); GX.lost = true; if (FIX === null && !document.hidden) try { localStorage.setItem('orb.q', Math.min(4, GX.q.level + 1)); } catch (x) {} if (GX.onlost) GX.onlost(); });
    c.addEventListener('webglcontextrestored', () => (GX.onback ? GX.onback() : location.reload()));
    gl.getExtension('OES_texture_float_linear'); side = gl.getExtension('KHR_parallel_shader_compile');
    const info = gl.getExtension('WEBGL_debug_renderer_info'); GX.card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    let kept = null; try { kept = localStorage.getItem('orb.q'); } catch (e) {}
    if (FIX !== null) pace.fix(FIX); else pace.begin(/^[0-4]$/.test(kept) ? +kept : guess(GX.card, navigator.userAgent, navigator.maxTouchPoints || 0));
    thin = Q.has('thin') ? Q.get('thin') !== '0' : FIX === null && (pace.state.level > 0 || /android|iphone|ipod|ipad|mobile/i.test(navigator.userAgent));
    if (thin) { const o = GX.target(4, 4, 1, true); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) thin = false; GX.free(o); }
    T.vao0 = gl.createVertexArray();
    P.noise = GX.prog('noise', null, FS_NOISE);
    P.down = GX.prog('down', null, FS_DOWN); P.up = GX.prog('up', null, FS_UP); P.finish = GX.prog('finish', null, FS_FINISH);
    T.noise = GX.target(512, 512, 10);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('float targets do not work');
    gl.bindTexture(gl.TEXTURE_2D, T.noise.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    noisy = (async () => { while (!GX.linked(P.noise)) await rest(4); GX.blend('none'); GX.into(T.noise); GX.use(P.noise); GX.full(); gl.bindTexture(gl.TEXTURE_2D, T.noise.t); gl.generateMipmap(gl.TEXTURE_2D); })();      // (the layers begin meanwhile)
    if (Q.has('bg')) T.ref = GX.image('ref/scene.webp');
    const only = Q.get('only');
    if (only) { const want = only.split(','); for (let i = layers.length; i--;) if (!want.includes(layers[i].name)) layers.splice(i, 1); }
    const list = opening ? layers.filter((l) => !l.init || opening.layers.includes(l.name)) : layers, { made } = await setUp(list), now = progs.filter((o) => o.begun && !later.has(o.name));
    const next = opening ? await setUp(layers.filter((l) => opening.first.layers.includes(l.name))) : null;
    if (meanwhile) meanwhile();
    await Promise.all([noisy, made]); await settled(opening ? now : progs); for (const l of list) l.up = true;
    GX.moving = Promise.all(progs.filter((o) => later.has(o.name)).map(GX.ready));
    if (opening) { GX.first = firstCut(opening.first, next); GX.first.catch(() => {}); }
    resize();
    addEventListener('resize', () => { stale = true; }); if (window.ResizeObserver) new ResizeObserver(() => { stale = true; }).observe(canvas);
    idle = false; ticks.sort((a, b) => a - b);
    if (ticks.length > 5) { const q = ticks[Math.floor(ticks.length * 0.2)], near = ticks.filter((k) => Math.abs(k / q - 1) < 0.12); if (near.length > 3) pace.screen(near.reduce((a, b) => a + b, 0) / near.length); }
    pace.note(600); if (Q.has('fps')) line();
  };

  const FIX = Q.has('q') ? Math.max(0, Math.min(4, Math.round(+Q.get('q')) || 0)) : Q.has('t') ? 0 : null;
  const pace = GX.makePace({ level: 0, work: share, changed(l) { GX.q.level = l; } });
  if (FIX === null) setInterval(() => { const s = pace.state; if (s.good && !document.hidden) try { localStorage.setItem('orb.q', s.level); } catch (e) {} }, 4000);
  function guess(card, ua, touch) {
    if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(card)) return 4;
    if (/smart-?tv|\btv\b|appletv|googletv|tizen|web0s|webos|bravia|hbbtv|\baft[a-z]/i.test(ua)) return 3;
    if (/intel/i.test(card)) return /\barc\b/i.test(card) ? 1 : 2;
    if (/android|iphone|ipod|ipad|mobile/i.test(ua) || (touch > 1 && /apple gpu/i.test(card))) return /apple|adreno[^0-9]*[78]\d\d|immortalis/i.test(card) ? 1 : /adreno[^0-9]*6[4-9]\d|mali-g[67]\d/i.test(card) ? 2 : 3;
    if (/mali|adreno|powervr|videocore/i.test(card)) return 3;
    return /radeon(\(tm\))? (graphics|vega|r\d)/i.test(card) ? 1 : 0;
  }
  let called = null, away = false; document.addEventListener('visibilitychange', () => { away = true; });
  GX.pace = {
    tick(ms) {
      const d = called === null ? 0 : ms - called; called = ms;
      if (away || d <= 0) { away = document.hidden; return pace.feed(1e4); }
      return pace.feed(d);
    },
    feed: pace.feed,                                                     // the same with the measured time given from outside, ms
    note: pace.note,                                                     // what comes in the next so many ms is no measure (a level is being laid out, the game stood still)
    fix: pace.fix,                                                       // holds a level; without one the choice is free again
    get state() { return pace.state; },
  };
  function line() {
    const p = document.createElement('div'); p.style.cssText = 'position:fixed;left:6px;bottom:4px;z-index:99;font:11px/1.3 monospace;color:#cbb;opacity:.8;pointer-events:none;white-space:pre'; document.body.appendChild(p);
    const card = GX.card.replace(/^ANGLE \([^,]*, */, '').replace(/ANGLE Metal Renderer: /, '').replace(/(, Unspecified Version)?\)$/, '').replace(/ Direct3D.*/, '').slice(0, 60);
    setInterval(() => { const s = pace.state; p.textContent = 'q' + s.level + (s.fixed ? ' held' : '') + '  ' + W + 'x' + H + '  ' + (s.mean ? s.mean.toFixed(1) + ' ms' : '-') + (s.every > 1 ? ' (one in ' + s.every + ')' : '') + '  screen ' + Math.round(1000 / s.tick) + ' Hz  ' + card; }, 500);
  }

  const stage = () => {
    const at = (x, y, more) => Object.assign({ x, y, r: 90, turn: 0.2, vx: 0, vy: 0, cut: 0 }, more);
    const orbs = []; for (let s = 1; s < 7; s++) orbs.push(at(300 * s, 300, { seed: s })); orbs.push(at(1000, 560, { seed: 3, cut: 1 }));
    const run = [], T = GX.trail && GX.trail.now || GX.time; for (let i = 0; i < 14; i++) run.push({ x: 500 + i * 60, y: 900 - i * 50, t: T - (13 - i) * 0.012 });
    return {
      orbs, vortex: [], embers: [{ x: 700, y: 500, r: 74, seed: 1, power: 1, wind: [0.2, 0.4] }, { x: 1300, y: 500, r: 74, seed: 2, power: 1, wind: [0, 0], boom: 0.25 }],
      splashes: [1, 2, 3].map((seed) => ({ x: 500 * seed, y: 500, r: 100, angle: -0.77, age: 0.35, seed })),
      blade: { x0: 622, y0: 924, x1: 1486, y1: 86, power: 1, peak: 0.45, age: 0.05 }, strokes: [{ pts: run, w: 30, heat: 1, live: true, id: -1 }],
    };
  };
  const HOW = { motes: 'add', 'trail flash': 'add', 'trail glint': 'add', 'lift lamp': 'add', 'rising embers': 'add', 'ember cloud': 'deep', 'warm water': 'deep' };
  const goOn = (name) => { const l = layers.find((k) => k.name === name); for (let i = 0; l && i < 3; i++) l.update(GX.time, 1 / 60); GX.intoScene(); };
  const LEND = {
    ink: { give() { GX.ink.past({ x: 1000, y: 560, r: 90, dx: 0.7, dy: -0.714 }, 3); GX.ink.drop(600, 1125, 80); goOn('ink'); }, clear: () => { GX.ink.clear(); GX.spray.clear(); } },
    trail: { give() { GX.trail.burst({ x: 1000, y: 560, dx: 0.7, dy: -0.714, n: 40, heat: 1, r: 90 }); goOn('trail'); }, clear: () => GX.trail.clear() },
  };
  LEND.inkwater = LEND.ink;
  let warming = null, small = null, deep = null, copy = null, set = null;
  const aside = (name, work, into) => {
    if (!small) { small = GX.target(96, 54, 1, true); copy = GX.target(96, 54, 1, true); deep = GX.target(96, 54); } set = stage();
    const keep = [T.scene, T.copy, W, H, GX.scene, GX.view.px]; T.scene = into || small; T.copy = copy; W = 96; H = 54; GX.scene = set; GX.view.px = H / 1125;
    hidden = true; try { GX.intoScene(); work(); } catch (e) { console.warn('[warm] ' + name + ': ' + (e && e.message || e)); } hidden = false;
    [T.scene, T.copy, W, H, GX.scene, GX.view.px] = keep; gl.bindVertexArray(null); gl.flush(); pace.note(500);
  };
  const one = (o) => aside(o.name, () => { GX.use(o); const m = HOW[o.name] || 'over'; GX.blend(m === 'deep' ? 'none' : m); gl.bindVertexArray(T.vao0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, HOW[o.name] === 'deep' ? deep : small);
  function part(l, lend) {
    let aim = null; const DRAWS = ['drawArrays', 'drawArraysInstanced', 'drawElements', 'drawElementsInstanced'];
    aside(l.name, () => {
      for (const k of DRAWS) gl[k] = function (...a) { if (!aim && !using.drawn) aim = using; if (using === aim) WebGL2RenderingContext.prototype[k].apply(gl, a); };
      try { const k = lend && LEND[l.name]; if (k) k.give(); if (l.warm) l.warm(gl); else l.draw(gl); if (k) k.clear(); } finally { for (const k of DRAWS) delete gl[k]; }
    });
    if (aim) aim.drawn = true; return !!aim;
  }
  async function drawOnce(some, list, lend, go) {
    const due = async () => { while (!GX.lost && !go()) await rest(30); return !GX.lost; }, every = progs.filter((o) => some.includes(o.of) || list.includes(o)), of = (l) => { const own = every.filter((o) => o.of === l); return own.length ? own : every; };
    for (some = some.slice(); some.length;) {                                                          // (a layer without shaders of its own draws with another's: it waits for all of these)
      const i = some.findIndex((l) => of(l).every((o) => o.begun && GX.linked(o))); if (i < 0) { if (GX.lost) return; await rest(4); continue; }
      const l = some.splice(i, 1)[0]; while (await due() && part(l, lend)) await worked();
    }
    for (const o of list) if (!o.drawn) { while (!o.begun && !GX.lost) await rest(4); await GX.ready(o); if (!await due()) return; one(o); o.drawn = true; await worked(); }
  }
  async function firstCut(need, next) {
    const some = need.layers.map((n) => layers.find((l) => l.name === n)).filter(Boolean), extra = () => progs.filter((o) => need.programs.includes(o.name)), all = () => progs.filter((o) => some.includes(o.of)).concat(extra());
    give(all()).then(() => give(progs));                                                               // (what comes after the first cut is made meanwhile)
    while (!painted) await rest(4); await GX.moving; await rest(4); await worked(); await next.made;
    await drawOnce(some, extra(), true, () => true);
    for (const l of some) l.up = true;
  }
  GX.calm = () => true;
  GX.warm = () => warming || (warming = (async () => {
    const fresh = !GX.first; if (GX.first) { await GX.first; await rest(50); } early = null;                 // (a press that was kept is answered first)
    await give(progs); await (await setUp(layers)).made; await give(progs);
    await drawOnce(layers, progs, fresh, fresh ? () => true : GX.calm);
    for (const l of layers) l.up = true; for (const o of [small, copy, deep]) GX.free(o); small = null; GX.warmed = true;
  })());
  const nap = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });      // the shortest rest there is: a timer's is four times as long
  const worked = (GX.worked = async function () {
    if (GX.lost) return; const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), from = performance.now(); gl.flush();
    while (!GX.lost && performance.now() - from < 3000) { await (performance.now() - from < 4 ? nap() : rest(2)); if (gl.clientWaitSync(f, 0, 0) !== gl.TIMEOUT_EXPIRED) break; }
    gl.deleteSync(f);
  });
  let painted = false;

  GX.frame = function (t, dt) {
    if (GX.lost) return;
    resize();
    GX.time = t;
    GX.view.x = GX.view.restX + GX.fx.x; GX.view.y = GX.view.restY + GX.fx.y;
    for (const l of layers) if (l.update && l.up) l.update(t, dt || 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    copied = mirrored = false; GX.into(T.scene); GX.blend('none'); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const l of layers) if (l.up) { GX.intoScene(); l.draw(gl); }
    GX.blend('none'); let src = T.scene;
    let u = GX.use(P.down);
    const down = (to, from, first) => { afresh(to); GX.tex(u.S, 0, from); gl.uniform2f(u.px, 0.5 / to.w, 0.5 / to.h); gl.uniform1f(u.first, first); GX.full(); };
    T.bloom.forEach((b, i) => { down(b, src, i === 0 ? 1 : 0); src = b; });
    const F = GX.fx;
    if (F.dim > 0) {                                                       // the picture out of focus, for what lies under a card
      if (!T.soft) T.soft = (bloom0 ? [1] : [0, 1]).map((i) => GX.target(GX.view.w / (2 << i), 1125 / (2 << i), 1, true));
      src = T.scene; for (const s of T.soft) { down(s, src, 0); src = s; }
    }
    const rest0 = bloom0 ? 1 + UP : 1, first = Math.pow(UP, bloom0 + 1);
    u = GX.use(P.up); GX.blend('add');
    for (let i = T.bloom.length - 1; i > 0; i--) { GX.into(T.bloom[i - 1]); GX.tex(u.S, 0, T.bloom[i]); gl.uniform2f(u.px, 1 / T.bloom[i].w, 1 / T.bloom[i].h); gl.uniform1f(u.k, i === 1 ? first / rest0 : UP); GX.full(); }
    GX.blend('none'); afresh(null); u = GX.use(P.finish);
    GX.tex(u.S, 0, T.scene); GX.tex(u.B, 1, T.bloom[0]); { const s = T.soft || [T.scene]; GX.tex(u.S0, 2, s.length > 1 ? s[0] : T.scene); GX.tex(u.S1, 3, s[s.length - 1]); }
    gl.uniform4f(u.look, GX.look.split, GX.look.bloom * rest0, GX.look.grain, 0); { const c = (v) => Math.max(0, Math.min(1, v || 0)); gl.uniform4f(u.fx, c(F.hurt), c(F.warm), c(F.flash), c(F.dim)); } GX.full();
    if (!painted) { painted = true; if (!Q.has('t')) setTimeout(GX.warm, 60); }      // (it waits for the first cut by itself)
  };

  if ((Q.get('only') || '').split(',').includes('plate')) {
    let p, t;
    GX.layer(9, { name: 'plate', init() { t = GX.image('assets/plate0.webp'); p = GX.prog('plate', null, 'in vec2 ref;out vec4 o;uniform sampler2D S;void main(){float x=ref.x/2000.;x=1.-abs(1.-abs(x));o=vec4(lin(texture(S,vec2(x,ref.y/1125.)).rgb),1.);}'); }, draw() { const u = GX.use(p); GX.tex(u.S, 0, t); GX.full(); } });
  }
  if (Q.get('bg') === 'ref') {
    let p;
    GX.layer(11, { name: 'bgref', init() { p = GX.prog('bgref', null, 'in vec2 ref;out vec4 o;uniform sampler2D S;void main(){o=vec4(lin(texture(S,vec2(ref.x/2000.,ref.y/1125.)).rgb),1.);}'); }, draw() { const u = GX.use(p); GX.tex(u.S, 0, T.ref); GX.full(); } });
  }
})();

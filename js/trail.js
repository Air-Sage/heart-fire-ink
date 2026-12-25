(function () {
  'use strict';
  const LIFE = 0.34;           // a stretch is wholly gone so many seconds after the hand; it has lost most of itself by 0.30
  const K = {
    step: 12,                  // the band is measured out in steps of so many units
    slow: [170, 620],          // units a second: below the first the hand leaves nothing, at the second a thin line,
    fast: [800, 2600],         //   from the first to the second of these the flame comes up
    short: [30, 260],          // the same for how long the stretch alight is, units: a short one is only a line
    wide: [13, 34, 52],        // half the width of the flame, units
    core: [1.0, 1.6, 2.6],    // half the width of the line of light
    rise: [16, 38, 54],        // how far the gas has climbed by the end, units
    stir: [22, 56, 78],        // how far the whirls have carried it
    glow: [0.20, 0.26, 0.32],  // light in the smoky air about it,
    reach: [30, 40, 50],       //   and how far that goes, units
    sparks: [0.009, 0.034, 0.075],      // shed on every unit of the way
    quick: [1500, 2300],       // units a second: below the first of these the hand shows none, from the second on it is all there
    long: 110, thick: 7.4,     // half its length, half its thickness, units
    lean: [0.15, 0.19, 0.23],  // how far it hangs back from the way it goes when it is swung, radians, by heat: clear of the light, which grows
    lag: 0.022,                // seconds until it has turned into a new way
    keep: 0.11,                // how long the eye keeps an image of it that is left behind, seconds
    fall: 760,                 // how fast sparks gather speed downward, units a second, each second
  };
  const f = (x) => { const s = String(+x); return /[.e]/.test(s) ? s : s + '.'; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const by = (T, h) => (h < 0.5 ? T[0] + (T[1] - T[0]) * h * 2 : T[1] + (T[2] - T[1]) * (h * 2 - 1));      // a table of three, read at heat h
  let dice = 20011; const rnd = () => (dice = (dice * 16807) % 2147483647) / 2147483647;                    // always the same row of numbers

  const FIRE = 'vec3 fire(float h){return vec3(1.,.128,.034)*h+vec3(.22,.50,.145)*max(h-.38,0.)+vec3(.04,.36,.48)*max(h-1.6,0.)*.6;}';
  const VS_BAND = `in vec4 a0;in vec4 a1;in vec4 a2;out vec4 vA;out vec4 vB;out vec2 vD;out vec2 ref;
  void main(){ref=a0.xy;vA=vec4(a0.zw,a1.x,a2.w);vB=vec4(a1.yzw,a2.z);vD=a2.xy;vec2 c=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}`;
  const FS_SOFT = `in vec2 uv;out vec4 o;
  vec2 g2(ivec2 p,int per,int s){p=((p%per)+per)%per;float a=h21(vec2(p)+vec2(float(s)*11.3,float(s)*7.9))*TAU;return vec2(cos(a),sin(a));}
  float gn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
   return mix(mix(dot(g2(i,per,s),f),dot(g2(i+ivec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(g2(i+ivec2(0,1),per,s),f-vec2(0,1)),dot(g2(i+ivec2(1,1),per,s),f-vec2(1,1)),u.x),u.y);}
  float n(int s){return .5+.78*(gn(uv*8.,8,s)+.30*gn(uv*16.+vec2(.37,.61),16,s+3));}
  void main(){o=vec4(n(5),n(19),n(31),n(47));}`;
  const HAIR = `float hair(float d,float w,float px){return clamp((max(w,.5*px)-d)/px+.5,0.,1.)*min(1.,w/(.5*px));}`;
  const FS_BAND = HAIR + `in vec4 vA;in vec4 vB;in vec2 vD;in vec2 ref;out vec4 o;
  uniform sampler2D uSoft;uniform vec4 uS,uG,uAt,uBar;uniform int uLevel;       // uS: heat, seed, rise, stir. uG: glow, reach, half the staff's length and thickness
  ` + FIRE + `
  vec2 fold(float a,float g){float q=fract(a),aa=max(g*1.1,.045),d=(q>.6?q-1.:q)/aa,k=1.-smoothstep(.22,.5,g);      // folds closer than the screen can show: only their average
   return vec2((d<0.?exp(-d*d*2.2):exp(-d/1.3))*k,mix(.32,max(exp(-q*3.2),d<0.?smoothstep(-1.4,0.,d):0.),k));}
  vec2 sheet(float S,float D,float up,float W,float a,float l,float sd,float lean,float T){
   float e=abs(D),x=S+e*lean;
   vec4 n1=textureLod(uSoft,vec2(x/(8.*l),sd+D/(7.*l)-T*.22),0.),n2=textureLod(uSoft,vec2(x/(2.9*l),sd*1.7+D/(5.*l)-T*.55),0.);
   float reach=W*(.10+.14*uS.x+1.50*smoothstep(.22,.82,n1.r)*(.50+.95*n2.g))*(1.+.45*up*a);
   float left=1.-e/max(reach,.5)-a*a*(1.75-1.5*n2.b)-.22*a;                       // what still burns here; eaten from the thin ends inward
   float lit=smoothstep(0.,.62,left);
   float n3=textureLod(uSoft,vec2(x/(13.*l),D/(4.2*l)+sd*2.3-T*.30),0.).a;
   float F=n3*(2.5-1.3*a)+D/max(W,8.)*1.15+n2.r*.45-a*.7;vec2 q=fold(F,fwidth(F));
   float hem=exp(-max(left,0.)*6.5)*.35,near=exp(-e/(W*.30+2.));
   float h=(.16+.62*near)*(.34+.95*q.y*q.y)*(.45+.9*n1.b)+.34*q.x*(.03+1.5*near+.9*smoothstep(.42,.75,n1.a))*smoothstep(.25,.70,n2.b+.25*near)+hem*(.08+.45*smoothstep(.45,.85,n2.a));
   return vec2(h*lit,lit*(.25+.75*min(1.,h*1.5)));
  }
  void main(){
   float A=vA.z,a=A/${f(LIFE)},str=vB.w,H=uS.x,sd=uS.y,px=uView.w/uRes.x;
   if(a>=1.||str<.003){o=vec4(0.);return;}
   vec2 dir=normalize(vD),nor=vec2(-dir.y,dir.x);
   float s=vA.x,d=vA.y,W=max(vB.x,.5);
   vec2 w1=textureLod(uSoft,ref/1250.+vec2(sd*.37,uTime*.30),0.).rg-.5,w2=textureLod(uSoft,ref/560.+vec2(.61+sd*.2,uTime*.62),0.).ba-.5;
   float go=a*(.40+.60*a)*min(length(vD),1.);
   vec2 off=(w1+w2*.42)*uS.w*go;off.y+=uS.z*go*(.7+1.2*(w1.x+.2));
   vec2 curl=(w2*.95+w1*.5)*min(abs(d),W*1.6)*(1.-a)*min(length(vD),1.);                                 // even a young tongue is never straight
   float S=s+dot(off+curl,dir),D=d+dot(off+curl,nor),up=-nor.y*sign(D);
   float edge=1.-smoothstep(.70,1.,abs(d)/vA.w),young=1.-smoothstep(0.,.80,a);
   vec2 f1=sheet(S,D,up,W*1.12,a,mix(84.,120.,H),sd*3.1,mix(2.6,1.7,H),uTime),f2=vec2(0.);
   if(uLevel<3)f2=sheet(S+31.,D,up,W*.62,a*.92,mix(60.,74.,H),sd*5.3+.4,mix(2.2,1.2,H),uTime*1.3);else f1.x*=1.55;
   float g1=f1.x*mix(.36,1.05,young),g2=f2.x*mix(.45,1.25,young);
   vec3 c=.72*(fire(g1)*vec3(1.,.86,.8)*(1.-.35*f2.y)+fire(g2));
   float clear=1.-smoothstep(.42,.86,a);                                                                 // the sheets are out before the line is: what is behind must be seen again
   if(uBar.x>0.){vec2 b=ref-uAt.xy;clear*=1.-.72*uBar.x*smoothstep(uG.w*1.7,uG.w*.7,abs(b.y*uAt.z-b.x*uAt.w))*smoothstep(uG.z*1.05,uG.z*.75,abs(dot(b,uAt.zw)));}      // the flame plays about the staff, only its thin licks over it
   c*=str*edge*clear;float al=(.17*f1.y+.15*f2.y)*str*edge*clear;
   float th=textureLod(uSoft,vec2(S/560.,sd+.13),0.).b,wc=vB.y*pow(1.-a,1.25)*(.62+.76*th);
   float dc=d+dot(off,nor)*.42,gone=smoothstep(.0,.16,th-(a*1.25-.45));
   float cover=hair(abs(dc),wc,px)*gone*(1.-uBar.x*(1.-smoothstep(uBar.y,uBar.z,vB.z)));
   vec3 line=mix(vec3(1.45,1.16,.82),vec3(1.15,.30,.055),smoothstep(.05,.62,a))*(1.+.7*H*young);
   c=mix(c,line*str,cover);
   float air=.55+.9*texture(uNoise,ref/310.+vec2(0.,uTime*.05)).r;
   float od=abs(d)/uG.y,ends=1.-exp(-sq(vB.z/150.));
   c+=(vec3(1.,.46,.17)*1.25*exp(-od*6.)+vec3(1.,.33,.085)*.42*exp(-od*1.7))*uG.x*str*air*sq(1.-a)*edge*ends;
   o=vec4(c,al*(1.-cover));
  }`;
  const VS_SPARK = `in vec4 a0;in vec4 a1;out vec2 k;flat out vec4 look;
  void main(){float px=uView.w/uRes.x;vec2 v=a0.zw;float sp=length(v);v=sp>1.?v/sp:vec2(1.,0.);
   look=vec4(a1.x,a1.w,a1.y,0.);
   vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.,b=vec2(a1.w+a1.x,a1.x)+1.2*px+1.2;k=q*b;
   vec2 p=a0.xy+v*k.x+vec2(-v.y,v.x)*k.y,g=(p-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`;
  const FS_SPARK = `in vec2 k;flat in vec4 look;out vec4 o;` + FIRE + `
  void main(){float px=uView.w/uRes.x,t=clamp((k.x+look.y)/max(2.*look.y,.01),0.,1.),w=look.x*mix(.35,1.,t),m=max(.5,.55*px);
   float d=length(vec2(max(abs(k.x)-look.y,0.),k.y)),a=smoothstep(m,-m,d-max(w,.4*px))*min(1.,w/(.5*px))*mix(1.,mix(.10,1.,t*t),smoothstep(.5,3.,look.y));
   o=vec4(fire(look.z)*a,0.);}`;
  const FS_FLASH = HAIR + `in vec2 q;in vec2 ref;out vec4 o;uniform vec4 uBox,uRun;
  void main(){float px=uView.w/uRes.x,x=q.x*uBox.z,y=q.y*uBox.w,b=uRun.x-x,w=uRun.z*smoothstep(0.,60.,b)*exp(-max(b,0.)/uRun.y);
   float c=hair(abs(y),w,px);
   vec3 g=vec3(1.,.42,.14)*.34*exp(-abs(y)/9.)*smoothstep(-6.,50.,b)*exp(-max(b,0.)/(uRun.y*.8))*smoothstep(1.,.6,abs(q.y));
   o=vec4((vec3(1.9,1.55,1.12)*c+g)*uRun.w*smoothstep(1.,.86,abs(q.x)),0.);}`;
  const FS_GLINT = HAIR + `in vec2 q;in vec2 ref;out vec4 o;uniform vec4 uBox,uRay;        // uRay: length along, length across, half width at the root, light
  float ray(float x,float y,float l,float w,float px){float t=clamp(1.-abs(x)/l,0.,1.);return hair(abs(y),w*t*t,px);}
  void main(){float px=uView.w/uRes.x;vec2 p=q*uBox.zw;
   float a=max(ray(p.x,p.y,uRay.x,uRay.z,px),ray(p.y,p.x,uRay.y,uRay.z*.9,px)),r=length(p);
   float g=exp(-r/5.)*.5+exp(-r/16.)*.10;
   vec3 c=mix(vec3(2.6,2.2,1.65),vec3(1.7,.86,.30),smoothstep(0.,uRay.x*.6,r))*a+vec3(1.,.50,.18)*g*smoothstep(1.,.5,length(q));
   o=vec4(c*uRay.w,0.);}`;

  const VS_STAFF = `in vec4 a0;in vec4 a1;in vec4 a2;out vec2 k;flat out vec4 A;flat out vec4 B;flat out float slant;
  void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;A=a1;B=a2;slant=a0.w;
   float lo=min(0.,min(a2.x,a2.y)),hi=max(0.,max(a2.x,a2.y)),e=a1.y*1.4+4.;k=vec2(q.x*(a1.x+6.+max(hi,-lo)*abs(slant)),q.y>0.?hi+e:lo-e);
   vec2 g=(a0.xy+rot(a0.z)*k-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`;
  const FS_STAFF = `in vec2 k;flat in vec4 A;flat in vec4 B;flat in float slant;out vec4 o;uniform sampler2D uSoft;uniform float uHeat;
  const float HOOP=26.;                                                                                  // how wide a hoop is, units
  vec3 gold(float v,float cut){float a=exp(-sq((v+.42)/.20)),b=exp(-sq((v-.55)/.16)),r=smoothstep(.72,1.,abs(v));
   return vec3(.30,.115,.022)*(1.-.45*cut)+vec3(1.25,.70,.22)*a*(1.-.55*cut)+vec3(.80,.33,.07)*b*(1.-.6*cut)+vec3(.45,.16,.03)*r;}
  void main(){
   float px=uView.w/uRes.x,L=A.x,R=A.y,x=k.x,y=k.y,e=L-abs(x),on=smoothstep(HOOP+.6*px,HOOP-.6*px,e);          // on: here is a hoop
   float rim=on*max(smoothstep(3.4,2.6,abs(e-1.8)),smoothstep(3.,2.2,abs(e-HOOP+1.8)));                      // its two raised edges
   float rr=R*mix(1.,1.24+.10*rim,on)*(1.-.35*sq(1.-clamp(e/3.,0.,1.)));
   float v=clamp(y/rr,-1.,1.),cov=clamp((rr-abs(y))/px+.5,0.,1.)*clamp(e/px+.5,0.,1.);
   vec4 n=textureLod(uSoft,vec2(x/900.+B.z,y/260.+B.z*3.),0.);
   vec3 c=vec3(.016,.0065,.0055)+vec3(1.,.33,.075)*(.62*pow(abs(v),5.)+.10*v*v)*(.55+.9*n.r)*(.7+.6*uHeat);
   c+=vec3(.79,.47,.26)*exp(-sq((v+.36)/.13))*smoothstep(.25,.75,n.g+.25*cos(x/L*2.2));
   float u=(asin(v)/PI+.5)*4.,w=(e-5.)/(HOOP-10.)*3.,line=max(smoothstep(.28,.12,abs(fract(w+step(.5,fract(u))*.5)-.5)),smoothstep(.80,.92,abs(fract(u)-.5)*2.)),cut=(1.-rim)*line*step(5.,e)*step(e,HOOP-5.);
   c=mix(c,gold(v,cut)*(1.+.5*rim)*(1.+.35*uHeat),on);
   c+=vec3(5.5,4.3,2.7)*exp(-sq((v+.42)/.22)-sq((e-HOOP*.5)/4.))*B.w*on;                                      // one hard glint
   float left=n.b*.9+.35*n.a-A.w*1.25;c+=vec3(1.5,.52,.12)*smoothstep(.30,0.,left)*smoothstep(0.,.12,A.w)*(.5+abs(v));
   cov*=smoothstep(-.02,.10,left)*A.z;o=vec4(c*cov,cov);
   float xs=x-y*slant,m=mix(B.y,B.x,clamp(xs/L*.5+.5,0.,1.)),far=abs(m);
   if(far>.5){float ys=y*sign(m),t=1.-clamp(ys/far,0.,1.),er=L-abs(xs),hr=smoothstep(HOOP+3.,HOOP-3.,er);
    float f=min(1.,max(0.,min(ys+R,far)-max(ys-R,0.))/(2.*R))*clamp(er/(px*sqrt(1.+slant*slant))+.5,0.,1.)*clamp((L-x)/px+.5,0.,1.)*A.z*(1.-A.w)*t*t;
    o+=vec4(mix(vec3(.13,.042,.014)*(.6+.8*n.r),vec3(1.7,.85,.24)*(.5+n.g),hr)*f,f*mix(.62,.40,hr))*(1.-cov);}
  }`;
  const VS_GOLD = `in vec4 a0;in vec4 a1;out vec4 k;out vec4 l;void main(){k=a0;l=a1;vec2 g=(a0.xy-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`;
  const FS_GOLD = HAIR + `in vec4 k;in vec4 l;out vec4 o;uniform sampler2D uSoft;
  void main(){float px=uView.w/uRes.x,b=max(1.-l.x,0.),c=hair(abs(k.z),k.w*(.25+.75*b)*(.7+.6*textureLod(uSoft,vec2(l.y/420.,.37),0.).r),px);
   o=vec4(mix(vec3(.85,.30,.06),vec3(2.6,1.75,.80),smoothstep(.25,1.,b))*b*b*l.z*(c+.10*exp(-abs(k.z)/5.)),c*.35*l.z*b);}`;

  const KEEP = 320, notes = [];
  function note(st) {
    let c = null, free = null;
    for (const n of notes) { if (n.id === st.id && n.used) { c = n; break; } if (!n.used) free = n; }
    if (!c) { c = free; if (!c) { c = { x: new Float32Array(KEEP), y: new Float32Array(KEEP), t: new Float64Array(KEEP), s: new Float32Array(KEEP), g: new Float32Array(KEEP) }; notes.push(c); } c.used = true; c.id = st.id; c.n = 0; c.first = 0; c.last = null; c.lastT = -1e9; c.owed = 0.5; c.speed = c.there = c.side = c.ax = c.ay = 0; c.mx = null; c.seed = (Math.abs(+st.id || 0) * 0.618 + 0.21) % 1; }
    c.seen = true; return c;
  }
  function take(c, st, now) {
    const P = st.pts, n = P.length; if (!n) return;
    if (!c.last) { c.sx = P[0].x; c.sy = P[0].y; }
    let i = n; while (i > 0 && P[i - 1] !== c.last && P[i - 1].t >= c.lastT) i--;
    for (; i < n; i++) {
      const p = P[i], j = c.n;
      if (j && Math.hypot(p.x - c.x[j - 1], p.y - c.y[j - 1]) < 5) continue;
      if (j === KEEP) { c.x.copyWithin(0, 64); c.y.copyWithin(0, 64); c.t.copyWithin(0, 64); c.s.copyWithin(0, 64); c.g.copyWithin(0, 64); c.n -= 64; }
      const m = c.n++; c.x[m] = p.x; c.y[m] = p.y; c.t[m] = p.t; c.g[m] = c.there; c.s[m] = m ? c.s[m - 1] + Math.hypot(p.x - c.x[m - 1], p.y - c.y[m - 1]) : 0;
    }
    c.last = P[n - 1]; c.lastT = c.last.t; c.tx = c.last.x; c.ty = c.last.y;
    let k = 0; while (k < c.n - 2 && now - c.t[k + 1] > LIFE + 0.05) k++;             // what has long burnt out is dropped
    if (k > 32) { c.x.copyWithin(0, k); c.y.copyWithin(0, k); c.t.copyWithin(0, k); c.s.copyWithin(0, k); c.g.copyWithin(0, k); c.n -= k; }
  }

  const MOST = 260, X = new Float32Array(MOST), Y = new Float32Array(MOST), T = new Float32Array(MOST), S_ = new Float32Array(MOST), V = new Float32Array(MOST), DX = new Float32Array(MOST), DY = new Float32Array(MOST), RL = new Float32Array(MOST), RR = new Float32Array(MOST), G_ = new Float32Array(MOST), QX = new Float32Array(MOST), QY = new Float32Array(MOST), tmp = new Float32Array(MOST);
  const before = { el: 0, er: 0, age: 0, W: 0, C: 0, back: 0, str: 0, room: 1 };
  const VERT = 12, ROOM = 2 * 1100, band = new Float32Array(ROOM * VERT);
  const PX = new Float64Array(KEEP + 2), PY = new Float64Array(KEEP + 2), PT = new Float64Array(KEEP + 2), PS = new Float64Array(KEEP + 2), PG = new Float64Array(KEEP + 2), SIDES = [RL, RR];
  let v = 0, vFirst = 0, rungs = 0;
  const mix = (a, b, u) => a + (b - a) * u;
  function put(x, y, dx, dy, s, d, age, W, C, behind, str, E, free) {
    if (v >= ROOM) return; const o = v++ * VERT, q = o - 2 * VERT; let ex = x - dy * d, ey = y + dx * d;
    if (v > vFirst + 2 && Math.abs(ex - band[q]) + Math.abs(ey - band[q + 1]) < 0.4) { ex = band[q]; ey = band[q + 1]; }
    band[o] = ex; band[o + 1] = ey; band[o + 2] = s; band[o + 3] = d; band[o + 4] = age; band[o + 5] = W; band[o + 6] = C; band[o + 7] = behind; band[o + 8] = dx * free; band[o + 9] = dy * free; band[o + 10] = str; band[o + 11] = E;
  }
  function lay(c, st, now, v0) {
    const heat = clamp(st.heat || 0, 0, 1), wf = clamp(st.w === undefined ? 1 : st.w, 0.3, 2);
    let m = c.n; if (m < 1) return 0;
    const gap = Math.hypot(c.tx - c.x[m - 1], c.ty - c.y[m - 1]), tip = gap > 0.5, end = c.s[m - 1] + (tip ? gap : 0);
    const N = m + (tip ? 1 : 0); if (N < 2) return 0;
    for (let i = 0; i < m; i++) { PX[i] = c.x[i]; PY[i] = c.y[i]; PT[i] = c.t[i]; PS[i] = c.s[i]; PG[i] = c.g[i]; }
    if (tip) { PX[m] = c.tx; PY[m] = c.ty; PT[m] = c.lastT; PS[m] = end; PG[m] = c.there; }
    let a = 0; while (a < N - 2 && now - PT[a + 1] > LIFE) a++;
    const from = PS[a], len = end - from; if (len < 3) return 0;
    let step = K.step; while (len / step > MOST - 6) step *= 2;
    let n = 0, i = a;
    for (let s = Math.ceil(from / step) * step; ; s += step) {
      const last = s >= end - step * 0.4, q = last ? end : s; while (i < N - 2 && PS[i + 1] < q) i++;
      const s0 = PS[i], s1 = PS[i + 1], w = s1 - s0 || 1, u = clamp((q - s0) / w, 0, 1), x0 = PX[i], y0 = PY[i], x1 = PX[i + 1], y1 = PY[i + 1];
      const wa = i > 0 ? s1 - PS[i - 1] : w, wb = i + 2 < N ? PS[i + 2] - s0 : w, xa = i > 0 ? PX[i - 1] : x0, ya = i > 0 ? PY[i - 1] : y0, xb = i + 2 < N ? PX[i + 2] : x1, yb = i + 2 < N ? PY[i + 2] : y1;
      const u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
      X[n] = h0 * x0 + h1 * (x1 - xa) / wa * w + h2 * x1 + h3 * (xb - x0) / wb * w; Y[n] = h0 * y0 + h1 * (y1 - ya) / wa * w + h2 * y1 + h3 * (yb - y0) / wb * w;
      T[n] = now - (PT[i] + (PT[i + 1] - PT[i]) * u); S_[n] = q; G_[n] = PG[i] + (PG[i + 1] - PG[i]) * u; n++;
      if (last || n >= MOST - 1) break;
    }
    if (n < 3) return 0;
    for (let r = 0; r < 8; r++) for (let j = 1, px = X[0], py = Y[0]; j < n - 1; j++) { const x = X[j], y = Y[j]; X[j] = x * 0.5 + (px + X[j + 1]) * 0.25; Y[j] = y * 0.5 + (py + Y[j + 1]) * 0.25; px = x; py = y; }
    const b = GX.scene.blade;
    if (b && b.power > 0) {
      const bl = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1, bx = (b.x1 - b.x0) / bl, by_ = (b.y1 - b.y0) / bl;
      for (let j = 0; j < n; j++) {
        const x = X[j] - b.x0, y = Y[j] - b.y0, s = (x * bx + y * by_) / bl, d = x * by_ - y * bx, k = ease(-0.10, 0.12, s) * ease(1.10, 0.88, s) * ease(260, 120, Math.abs(d)) * ease(0.20, 0.05, Math.abs(T[j] - b.age));
        tmp[j] = (d - Math.sign(d) * (Math.sqrt(d * d + 1600) - 40)) * k;
      }
      const r = Math.min(10, Math.round(110 / step));
      for (let e = 0; e < 3; e++) { let sum = 0, a = 0, z = -1; for (let j = 0; j < n; j++) { const p = Math.max(0, j - r), q = Math.min(n - 1, j + r); while (z < q) sum += tmp[++z]; while (a < p) sum -= tmp[a++]; QX[j] = sum / (q - p + 1); } tmp.set(QX); }
      for (let j = 0; j < n; j++) { X[j] -= by_ * tmp[j]; Y[j] += bx * tmp[j]; }
    }
    for (let j = 0; j < n; j++) {
      const p = Math.max(0, j - 1), q = Math.min(n - 1, j + 1); let dx = X[q] - X[p], dy = Y[q] - Y[p]; const l = Math.hypot(dx, dy) || 1; DX[j] = dx / l; DY[j] = dy / l;
      const e = Math.max(0, j - 4), g = Math.min(n - 1, j + 4); V[j] = Math.min(9000, (S_[g] - S_[e]) / Math.max(T[e] - T[g], 0.004));
    }
    for (let j = 0; j < n; j++) {
      const p = Math.max(0, j - 1), q = Math.min(n - 1, j + 1), turn = Math.atan2(DX[p] * DY[q] - DY[p] * DX[q], DX[p] * DX[q] + DY[p] * DY[q]), l = Math.hypot(X[q] - X[p], Y[q] - Y[p]), r = Math.abs(turn) > 0.004 ? l / Math.abs(turn) : 1e4;
      RL[j] = turn > 0 ? 1e4 : r; RR[j] = turn > 0 ? r : 1e4;                         // room on the left of the way (-) and on its right (+): the turn's own radius, on its inner side
    }
    for (let g = 0; g < 2; g++) { const R = SIDES[g];                                                      // the band draws in before a turn, not at it
      for (let j = 0; j < n; j++) { let r = R[j]; for (let k = 1; k <= 6; k++) { if (j >= k) r = Math.min(r, R[j - k] + k * step * 0.8); if (j + k < n) r = Math.min(r, R[j + k] + k * step * 0.8); } tmp[j] = r; }
      for (let j = 0; j < n; j++) R[j] = tmp[j];
    }
    const W0 = by(K.wide, heat) * wf, C0 = by(K.core, heat) * Math.sqrt(wf), rise = by(K.rise, heat), stir = by(K.stir, heat), long = ease(K.short[0], K.short[1], len);
    const from0 = c.first; v = vFirst = v0;
    for (let j = 0; j < n; j++) {
      const back = Math.min(end - S_[j], S_[j] - from0), line = ease(K.slow[0], K.slow[1], V[j]), full = ease(K.fast[0], K.fast[1], V[j]) * long, str = line * (0.22 + 0.78 * Math.max(full, 0.35 * long * line)), age = Math.max(T[j], 0), old = clamp(age / LIFE, 0, 1);
      const room = 0.04 + 0.96 * ease(6, 95, Math.min(RL[j], RR[j])), W = W0 * (0.30 + 0.70 * full) * (0.35 + 0.65 * room) * ease(0, 130 + 90 * heat, end - S_[j]) * ease(0, 150 + 150 * heat, S_[j] - from0) * (0.62 + 0.55 * Math.sqrt(old)), C = C0 * (0.35 + 0.65 * full) * ease(-6, 70, end - S_[j]) * ease(-12, 150, S_[j] - from0) * (1 - 0.35 * ease(90, 500, end - S_[j])), k = old * (0.45 + 0.55 * old);
      const e0 = W * 1.55 + stir * 0.34 * k + 14 + by(K.reach, heat) * 1.6, up = rise * 1.5 * k, el = Math.min(e0 + up * Math.max(DX[j], 0), RL[j] * 0.92), er = Math.min(e0 + up * Math.max(-DX[j], 0), RR[j] * 0.92);
      if (j) {
        const t = Math.atan2(DX[j - 1] * DY[j] - DY[j - 1] * DX[j], DX[j - 1] * DX[j] + DY[j - 1] * DY[j]), cut = Math.min(14, Math.floor(Math.abs(t) / 0.09));
        for (let q = 1; q <= cut; q++) {
          const u = q / (cut + 1), w = Math.atan2(DY[j - 1], DX[j - 1]) + t * u, cx = Math.cos(w), cy = Math.sin(w), P = before, x = mix(X[j - 1], X[j], u), y = mix(Y[j - 1], Y[j], u);
          put(x, y, cx, cy, mix(S_[j - 1], S_[j], u), -mix(P.el, el, u), mix(P.age, age, u), mix(P.W, W, u), mix(P.C, C, u), mix(P.back, back, u), mix(P.str, str, u), mix(P.el, el, u), mix(P.room, room, u));
          put(x, y, cx, cy, mix(S_[j - 1], S_[j], u), mix(P.er, er, u), mix(P.age, age, u), mix(P.W, W, u), mix(P.C, C, u), mix(P.back, back, u), mix(P.str, str, u), mix(P.er, er, u), mix(P.room, room, u));
        }
      }
      put(X[j], Y[j], DX[j], DY[j], S_[j], -el, age, W, C, back, str, el, room); put(X[j], Y[j], DX[j], DY[j], S_[j], er, age, W, C, back, str, er, room);
      const P = before; P.room = room; P.el = el; P.er = er; P.age = age; P.W = W; P.C = C; P.back = back; P.str = str;
    }
    rungs = n; return v - v0;
  }

  let usual = 1 / 60, was = null;
  function swing(c, st, dT) {
    const P = st.pts, m = P.length; if (!m) return; const x = P[m - 1].x, y = P[m - 1].y, dx = c.mx === null ? 0 : x - c.mx, dy = c.mx === null ? 0 : y - c.my, d = Math.hypot(dx, dy), dt = Math.max(dT, usual * 0.9); c.mx = x; c.my = y;
    c.speed += (d / dt - c.speed) * (1 - Math.exp(-dt / 0.018));
    const want = st.live === false ? 0 : ease(K.quick[0], K.quick[1], c.speed) * ease(60, 200, c.n ? c.s[c.n - 1] : 0), up = want > c.there;
    c.there += (want - c.there) * (1 - Math.exp(-(up ? dt : Math.max(dT, usual * 0.25)) / (up ? 0.012 : 0.03))); if (c.there < 0.01) c.there = 0;
    if (!(d > 4)) return;
    const k = c.side ? 1 - Math.exp(-dt / K.lag) : 1, to = clamp((dx + dy * (x > 1000 ? 0.5 : -0.5)) / d * 6, -1, 1) < 0 ? 1 : -1;
    c.ax += (dx / d - c.ax) * k; c.ay += (dy / d - c.ay) * k; c.side = c.side ? c.side + (to - c.side) * (1 - Math.exp(-dt / 0.05)) : to;
  }
  const BARS = 8, BAR = 12, bars = new Float32Array(BARS * BAR), GV = 8, golds = new Float32Array(4 * MOST * GV), runs = []; let nb = 0, ng = 0;
  const head = { x: 0, y: 0, cx: 1, cy: 0, L: 1, R: 1, from: 0, to: 1, there: 0 };
  function bar(x, y, a, L, R, there, burnt, slant, front, back, seed, glint) {
    if (nb >= BARS || there <= 0.01) return; const o = nb++ * BAR;
    bars[o] = x; bars[o + 1] = y; bars[o + 2] = a; bars[o + 3] = slant; bars[o + 4] = L; bars[o + 5] = R; bars[o + 6] = there; bars[o + 7] = burnt; bars[o + 8] = front; bars[o + 9] = back; bars[o + 10] = seed; bars[o + 11] = glint;
  }
  function atHead(c, lean, f, from, to) {
    const n = rungs, L = K.long * f, R = K.thick * f, a = Math.atan2(c.ay, c.ax) + lean, cx = Math.cos(a), cy = Math.sin(a), h = head;
    h.x = X[n - 1] - cx * (L - 13 * f); h.y = Y[n - 1] - cy * (L - 13 * f); h.cx = cx; h.cy = cy; h.L = L; h.R = R; h.from = from; h.to = to; h.there = c.there;
    const o = Math.max(0, n - 8), wx = X[n - 1] - X[o], wy = Y[n - 1] - Y[o], w = Math.hypot(wx, wy) || 1, along = (wx * cx + wy * cy) / w, across = (wx * -cy + wy * cx) / w, m = clamp(-across * c.speed / 38, -40, 40);
    bar(h.x, h.y, a, L, R, c.there, 0, Math.abs(across) > 0.1 ? clamp(along / across, -8, 8) : 0, m, m, c.seed, 1);
  }
  function thread(life, far, w, light) {
    const n = rungs, end = S_[n - 1], e = w + 7; let a = n - 1; while (a > 0 && T[a] < life && end - S_[a] < far) a--; if (n - a < 3) return;
    for (let j = a; j < n; j++) {
      const p = Math.max(a, j - 1), q = Math.min(n - 1, j + 1), dx = QX[q] - QX[p], dy = QY[q] - QY[p], l = Math.hypot(dx, dy) || 1, old = clamp(1 - (1 - T[j] / life) * (1 - (end - S_[j]) / far), 0, 1);
      for (let h = -1; h < 2; h += 2) { const o = ng++ * GV; golds[o] = QX[j] - dy / l * e * h; golds[o + 1] = QY[j] + dx / l * e * h; golds[o + 2] = e * h; golds[o + 3] = w; golds[o + 4] = old; golds[o + 5] = S_[j]; golds[o + 6] = light * G_[j]; golds[o + 7] = 0; }
    }
    runs.push(2 * (n - a));
  }
  const WAYS = [null,
    (c, heat, f) => {
      const n = rungs, end = S_[n - 1], L = K.long * f, every = L * 2.25;
      for (let q = Math.floor((end - L * 2) / every); q > 0; q--) {
        const s = q * every - L; let j = n - 1; while (j > 0 && S_[j] > s) j--; const old = T[j] / K.keep; if (old > 1 || s < L * 1.4) break;
        const a = (((q * 0.618 + c.seed) % 1) - 0.5) * 0.3, m = Math.sin(a) * L; bar(X[j], Y[j], Math.atan2(DY[j], DX[j]) + a, L, K.thick * f, G_[j] * 0.9 * (1 - old), 0.12 + 0.88 * old, 0, -m, m, (q * 0.37) % 1, 0);
      }
      atHead(c, 0, f, L * 0.75, L * 2.2);
    },
    (c, heat, f) => {
      const n = rungs, h = (19 + 9 * heat) * f;
      for (let g = -1; g < 2; g += 2) {
        for (let j = 0; j < n; j++) { const d = g * h * (0.4 + 0.6 * ease(0, 200, S_[j])) * (1 + 0.16 * Math.sin(S_[j] / 170 + c.seed * 6)); QX[j] = X[j] - DY[j] * d; QY[j] = Y[j] + DX[j] * d; }
        thread(0.13, 900, (1.3 + 0.4 * heat) * f, 1); bar(QX[n - 1], QY[n - 1], Math.atan2(DY[n - 1], DX[n - 1]) + Math.PI / 2, 6 * f, 5 * f, c.there, 0, 0, 0, 0, c.seed, 1);
      }
      head.there = 0;
    },
    (c, heat, f) => {
      const n = rungs, lean = by(K.lean, heat) * c.side; atHead(c, lean, f, 8, 44); const h = head, bx = h.x - h.cx * (h.L - 13 * f), by_ = h.y - h.cy * (h.L - 13 * f), back = 2 * (h.L - 13 * f), end = S_[n - 1];
      for (let j = 0; j < n; j++) { const a = Math.atan2(DY[j], DX[j]) + lean; QX[j] = X[j] - Math.cos(a) * back; QY[j] = Y[j] - Math.sin(a) * back; }
      const ox = bx - QX[n - 1], oy = by_ - QY[n - 1]; for (let j = 0; j < n; j++) { const u = ease(160, 0, end - S_[j]); QX[j] += ox * u; QY[j] += oy * u; }
      const same = c.ax * DX[n - 1] + c.ay * DY[n - 1]; thread(0.07, 300 * f, (1.2 + 0.4 * heat) * f, 0.7 * ease(0.90, 0.985, same));      // none while it whirls round into a new way
    }];
  function staffOf(c, st, heat) {
    const way = WAYS[GX.trail.staff]; nb = ng = runs.length = 0; head.there = 0; if (!way || !c.there && !(c.n && c.g[c.n - 1])) return;
    way(c, heat, 0.4 + 0.6 * clamp(st.w === undefined ? 1 : st.w, 0.3, 1)); if (!nb && !ng) return;
    GX.blend('over');
    if (ng) { const u = GX.use(pGold); GX.tex(u.uSoft, 0, soft); gl.bindVertexArray(vaoG); gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, golds, 0, ng * GV); for (let i = 0, a = 0; i < runs.length; a += runs[i++]) gl.drawArrays(gl.TRIANGLE_STRIP, a, runs[i]); }
    if (nb) { const u = GX.use(pStaff); GX.tex(u.uSoft, 0, soft); gl.uniform1f(u.uHeat, heat); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bars, 0, nb * BAR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nb); }
  }

  const CAP = 720, DOT = 8, dots = new Float32Array(CAP * DOT), age = new Float32Array(CAP), life = new Float32Array(CAP), heat0 = new Float32Array(CAP), drag = new Float32Array(CAP), wide = new Float32Array(CAP), wink = new Float32Array(CAP);
  let alive = 0;
  function spark(x, y, vx, vy, w, h, last, slow, wait) {
    if (alive >= CAP) return; const i = alive++, o = i * DOT;
    dots[o] = x; dots[o + 1] = y; dots[o + 2] = vx; dots[o + 3] = vy; age[i] = -wait; life[i] = last; heat0[i] = h; drag[i] = slow; wide[i] = w; wink[i] = 30 + 60 * rnd();
  }
  function fly(dt) {
    if (!(dt > 0)) return;
    for (let i = 0; i < alive; i++) {
      const o = i * DOT; age[i] += dt;
      if (age[i] >= life[i]) {                                                         // the last one takes its place
        const l = --alive; if (l !== i) { dots.copyWithin(o, l * DOT, l * DOT + DOT); age[i] = age[l]; life[i] = life[l]; heat0[i] = heat0[l]; drag[i] = drag[l]; wide[i] = wide[l]; wink[i] = wink[l]; }
        i--; continue;
      }
      if (age[i] <= 0) { dots[o + 5] = 0; continue; }
      const k = Math.exp(-drag[i] * dt); let vx = dots[o + 2] * k, vy = dots[o + 3] * k + K.fall * dt; dots[o] += vx * dt; dots[o + 1] += vy * dt; dots[o + 2] = vx; dots[o + 3] = vy;
      const u = age[i] / life[i], sp = Math.hypot(vx, vy), w = 0.5 + 0.5 * Math.sin(age[i] * wink[i] + i);
      dots[o + 4] = wide[i] * (1 - 0.45 * u); dots[o + 5] = heat0[i] * Math.pow(1 - u, 1.2) * (1 - ease(0.35, 0.8, u) * 0.75 * w * w); dots[o + 7] = Math.min(20, Math.max(0, sp - 90) * 0.0062);      // as long as its way in one picture of a film
    }
  }
  function shed(c, st, now) {
    const m = c.n, x = c.tx, y = c.ty; if (m < 1) return;
    const nx = x - c.sx, ny = y - c.sy, len = Math.hypot(nx, ny); if (!(len > 12)) return;
    let j = m - 1; while (j > 0 && now - c.t[j] < 0.03) j--;
    const v = Math.min(6000, (c.s[m - 1] + Math.hypot(x - c.x[m - 1], y - c.y[m - 1]) - c.s[j]) / Math.max(c.lastT - c.t[j], 0.008)), h = clamp(st.heat || 0, 0, 1), dx = nx / len, dy = ny / len;
    c.owed += len * by(K.sparks, h) * ease(K.fast[0], K.fast[1] * 0.8, v) * (GX.q.level > 2 ? 0.6 : 1);
    for (; c.owed >= 1; c.owed--) {
      const u = rnd(), a = rnd() * 6.28, r = 60 + (230 + 330 * h) * rnd() * rnd(), on = Math.min(900, v * (0.03 + 0.26 * rnd() * rnd())), off = (rnd() - 0.5) * (8 + 34 * h);
      spark(c.sx + nx * u - dy * off, c.sy + ny * u + dx * off, dx * on + Math.cos(a) * r, dy * on + Math.sin(a) * r - 60 - 170 * h * rnd(), 0.6 + 0.6 * rnd() * rnd(), 1.4 + 2.2 * rnd() + 0.6 * h, 0.17 + 0.29 * rnd(), 4 + 3 * rnd(), 0.03 * rnd());
    }
    c.sx = x; c.sy = y;
  }
  function burst(o) {
    const h = clamp(o.heat === undefined ? 0.4 : o.heat, 0, 1), r = o.r || 90, l = Math.hypot(o.dx || 0, o.dy || 0), dx = l > 1e-6 ? o.dx / l : 1, dy = l > 1e-6 ? o.dy / l : 0, base = Math.atan2(dy, dx);
    let n = 0.42 * (o.n === undefined ? Math.round(44 + 66 * h) : o.n); if (GX.q.level > 2) n *= 0.6;
    for (let i = 0; i < n; i++) {
      const p = rnd(), side = rnd() < 0.5 ? -1 : 1; let at = r * (1.9 * rnd() - 0.9), a, v;
      if (p < 0.55) { a = (rnd() + rnd() + rnd() - 1.5) * 0.46; v = 380 + (1500 + 700 * h) * Math.pow(rnd(), 1.5); at = r * (1.05 - 1.5 * rnd()); }
      else if (p < 0.88) { a = side * (0.30 + 1.2 * rnd()); v = 260 + (1300 + 500 * h) * rnd() * rnd(); }
      else { a = Math.PI + (rnd() - 0.5) * 1.1; v = 200 + 640 * rnd(); at = -r * (0.5 + 0.5 * rnd()); }
      const c = Math.cos(base + a), s = Math.sin(base + a), off = side * 5 * rnd(), big = rnd();
      spark(o.x + dx * at - dy * off, o.y + dy * at + dx * off, c * v, s * v - 60 * rnd(), 0.6 + 0.85 * big * big * big, 2.0 + 3.2 * rnd(), 0.24 + 0.52 * rnd() * rnd() + 0.14 * h, 3.4 + 2.8 * rnd(), 0.026 * rnd());
    }
  }

  const RUN = 0.15, POP = 0.17, stars = [0, 1, 2].map(() => ({ age: 9, n: 0, x: new Float32Array(8), y: new Float32Array(8), at: new Float32Array(8), ux: 1, uy: 0, len: 0, heat: 0 }));
  function star(points, heat) {
    const n = Math.min(8, points ? points.length : 0); if (!n) return;
    let s = stars[0]; for (const k of stars) if (k.age > s.age) s = k;
    const a = points[0], b = points[n - 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    s.age = 0; s.n = n; s.len = L; s.heat = clamp(heat === undefined ? 0.5 : heat, 0, 1); s.ux = L > 1 ? dx / L : 0.8; s.uy = L > 1 ? dy / L : -0.6;
    for (let i = 0; i < n; i++) { s.x[i] = points[i].x; s.y[i] = points[i].y; s.at[i] = L > 1 ? RUN * clamp(((points[i].x - a.x) * s.ux + (points[i].y - a.y) * s.uy) / L, 0, 1) : 0; }
  }

  let gl, soft, pBand, pSpark, pFlash, pGlint, pStaff, pGold, vaoB, bufB, vaoS, bufS, vaoF, bufF, vaoG, bufG;
  function lanes(data, floats, per) {
    const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < floats / 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, floats * 4, i * 16); gl.vertexAttribDivisor(i, per); }
    gl.bindVertexArray(null); return [v, b];
  }
  const clear = () => { alive = 0; for (const s of stars) s.age = 9; for (const n of notes) { n.used = false; n.id = null; } };
  const clock = (t) => (GX.trail.now === null ? t : GX.trail.now);
  GX.trail = { staff: 3, now: null, K, LIFE, burst, star, clear, get sparks() { return alive; } };
  GX.layer(62, {
    name: 'trail',
    init(g) {
      gl = g; if (!GX.scene.strokes) GX.scene.strokes = [];
      soft = GX.target(512, 512); gl.bindTexture(gl.TEXTURE_2D, soft.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      const p = GX.prog('trail soft', null, FS_SOFT);
      pBand = GX.prog('trail', VS_BAND, FS_BAND, ['a0', 'a1', 'a2']); pSpark = GX.prog('trail sparks', VS_SPARK, FS_SPARK, ['a0', 'a1']);
      pFlash = GX.prog('trail flash', GX.VS_BOX, FS_FLASH); pGlint = GX.prog('trail glint', GX.VS_BOX, FS_GLINT);
      pStaff = GX.prog('trail staff', VS_STAFF, FS_STAFF, ['a0', 'a1', 'a2']); pGold = GX.prog('trail gold', VS_GOLD, FS_GOLD, ['a0', 'a1']);
      [vaoF, bufF] = lanes(bars, BAR, 1); [vaoG, bufG] = lanes(golds, GV, 0); [vaoB, bufB] = lanes(band, VERT, 0); [vaoS, bufS] = lanes(dots, DOT, 1);
      return GX.ready(p).then(() => { GX.blend('none'); GX.into(soft); GX.use(p); GX.full(); });
    },
    warm() {
      const now = GX.trail.now; GX.trail.now = null;
      for (const st of GX.scene.strokes) { const c = note(st); take(c, st, GX.time); c.g.fill(1); c.there = c.ax = c.side = 1; }
      this.draw(); GX.trail.now = now;
    },
    update(t, dt) {
      const L = GX.scene.strokes || [], T0 = clock(t), dT = was === null ? 0 : clamp(T0 - was, 0, 0.05); was = T0; usual += (dT - usual) * (dT > usual ? 0.15 : 0.03);
      for (let i = 0; i < notes.length; i++) notes[i].seen = false;
      for (let i = 0; i < L.length; i++) { const c = note(L[i]); swing(c, L[i], dT); take(c, L[i], clock(t)); if (L[i].live !== false) shed(c, L[i], clock(t)); }
      for (let i = 0; i < notes.length; i++) if (!notes[i].seen) { notes[i].used = false; notes[i].id = null; }
      fly(dt); for (let i = 0; i < 3; i++) if (stars[i].age < 1) stars[i].age += dt;
    },
    draw() {
      const L = GX.scene.strokes || []; let u = null;
      for (let i = 0; i < L.length; i++) {
        const c = note(L[i]), n = lay(c, L[i], clock(GX.time), 0), h = clamp(L[i].heat || 0, 0, 1); if (n < 4) continue;
        staffOf(c, L[i], h);                                                             // under the flame: it is in the fire, not on it
        u = GX.use(pBand); gl.enable(gl.CULL_FACE);                                      // on the inner side of a corner some triangles turn over: they would lie there twice
        GX.blend('over'); gl.bindVertexArray(vaoB); gl.bindBuffer(gl.ARRAY_BUFFER, bufB); GX.tex(u.uSoft, 0, soft); gl.uniform1i(u.uLevel, GX.q.level);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, band, 0, n * VERT);
        gl.uniform4f(u.uS, h, c.seed, by(K.rise, h), by(K.stir, h)); gl.uniform4f(u.uG, by(K.glow, h), by(K.reach, h), head.L, head.R); gl.uniform4f(u.uAt, head.x, head.y, head.cx, head.cy); gl.uniform4f(u.uBar, head.there, head.from, head.to, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); gl.disable(gl.CULL_FACE);
      }
      gl.disable(gl.CULL_FACE);
      if (alive) {
        GX.use(pSpark); GX.blend('add'); gl.bindVertexArray(vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, alive * DOT);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, alive);
      }
      for (let i = 0; i < 3; i++) {
        const s = stars[i]; if (s.age > RUN + POP) continue;
        GX.blend('add'); const turn = Math.atan2(s.uy, s.ux);
        if (s.len > 1) {
          u = GX.use(pFlash); const hw = s.len / 2 + 130, run = -hw + 70 + (s.len + 260) * Math.min(1.25, s.age / RUN);
          gl.uniform4f(u.uRun, run, 110 + 0.10 * s.len, 1.7 + 1.1 * s.heat, 1 - ease(RUN, RUN + 0.09, s.age));
          GX.box(u, (s.x[0] + s.x[s.n - 1]) / 2, (s.y[0] + s.y[s.n - 1]) / 2, hw, 34, turn);
        }
        u = GX.use(pGlint);
        for (let j = 0; j < s.n; j++) {
          const a = s.age - s.at[j]; if (a <= 0 || a > POP) continue;
          const up = ease(0, 0.022, a), e = up * (1 - ease(0.035, POP, a)), k = (0.85 + 0.45 * s.heat) * (0.86 + 0.28 * ((j * 0.618) % 1));
          gl.uniform4f(u.uRay, (22 + 74 * e) * k, (12 + 38 * e) * k, (1.1 + 2.3 * e) * k, e); GX.box(u, s.x[j], s.y[j], 110 * k, 64 * k, turn);
        }
      }
      gl.bindVertexArray(null);
    },
  });
})();

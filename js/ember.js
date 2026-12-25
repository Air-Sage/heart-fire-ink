(function () {
  'use strict';
  const K = {
    core: 0.60,              // radius of the dark heart, and of the ring the flames leave from
    rise: 0.74,              // updraft
    lift: 0.30,              // how much faster it gets with height
    push: 0.56,              // off the surface, outward
    pinch: 0.36,             // how the flames draw together above the ball
    whirl: [0.85, 0.46],     // strength of the large and the small whirls,
    whirlAt: [0.17, 0.41],   //   how closely they are packed,
    whirlUp: [0.62, 0.95],   //   and how fast they climb
    life: 1.05,              // how far back in time gas is followed
    phase: 38.3,             // moves the whole fire along in time: picks the moment the still shows
    tongue: [0.53, 0.95],    // how long gas burns: at least, and how much longer in the best places
    reach: [1.20, 1.64, 1.02],   // where flames are made to end: to the side, above, below,
    hold: 1.5,               //   and how firmly
    veil: 4.7,               // light of a sheet seen flat on
    fray: 0.34,              // how much the fine turbulence frays the sheets,
    streak: 0.55,            //   and how much it streaks their light
    soft: 0.09,              // a crease is never harder than this (part of a fold), or it breaks into dots
    edge: 1.1,               // width of a crease seen edge-on, units,
    edgeLight: 1.0,          //   and its light
    soot: 1.0,               // how dark the burnt gas is
    vein: 1.0,               // light in its cracks
    mist: 1.30,              // light on the air
    sparks: 130,             // how many
    spark: 1.0,              // and their light
    gust: 3.7,               // the wind the flames feel, radii a second, for a wind of 1
    wake: 0.10,              // how much the whirls grow with it behind the ball
    tail: [1.00, 5.0, 0.88], // where the flames end at full speed: to the side, behind, ahead
    fan: 1.5,                // the draught on the coals: how much brighter the cracks glow on the side that meets the wind
    shed: 0.26,              // sparks lost for every unit of the way
    trail: 0.62,             // how long soot hangs in the air, seconds
    trailSoot: 0.66, trailHeat: 1.15,   // how dark it is, and how much of the heat is still in it
    draught: 0.85,           // how much hotter the young flame burns in the wind
  };
  const BOX = [0, 0.33, 1.62, 1.72];     // the part worked out for a resting ball, in radii: middle x, y, half width, half height
  const FIELD = [336, 358];              // its size in dots
  const ATLAS = [768, 400];              // the picture on the side: room for all balls beside each other
  const STEPS = 24;
  const SHED = 640;                      // sparks on their own way at most
  GX.BOOM_LIFE = 1.1;

  const f = (x) => { const s = String(+x); return /[.e]/.test(s) ? s : s + '.'; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  const NOISE = `in vec2 uv;out vec4 o;
  vec2 g2(ivec2 p,int per,int s){p=((p%per)+per)%per;float a=h21(vec2(p)+vec2(float(s)*13.7,float(s)*5.1))*TAU;return vec2(cos(a),sin(a));}
  float gn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
   return mix(mix(dot(g2(i,per,s),f),dot(g2(i+ivec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(g2(i+ivec2(0,1),per,s),f-vec2(0,1)),dot(g2(i+ivec2(1,1),per,s),f-vec2(1,1)),u.x),u.y);}`;
  const FS_FLOW = NOISE + `
  float psi(vec2 p,int s){return gn(p*5.,5,s)+gn(p*10.,10,s+7)*.36;}
  vec2 curl(vec2 p,int s){const float e=1./512.;return vec2(psi(p+vec2(0,e),s)-psi(p-vec2(0,e),s),psi(p-vec2(e,0),s)-psi(p+vec2(e,0),s))/(2.*e)*.22;}
  void main(){o=vec4(curl(uv,3),curl(uv,31));}`;
  const FS_SOFT = NOISE + `
  float n(int s){return .5+.72*(gn(uv*8.,8,s)+.42*gn(uv*16.+vec2(.37,.61),16,s+3)+.16*gn(uv*32.+vec2(.23,.71),32,s+5));}
  void main(){o=vec4(n(11),n(23),n(37),n(53));}`;
  const FS_PUFF = `in vec2 uv;out vec4 o;uniform float uZ;
  vec3 g3(ivec3 p,int per,int s){p=((p%per)+per)%per;vec2 q=vec2(p.xy)+vec2(float(p.z)*17.3+float(s)*13.7,float(p.z)*3.1+float(s)*5.1);float z=h21(q)*2.-1.,a=h21(q+vec2(7.7,91.3))*TAU,r=sqrt(max(1.-z*z,0.));return vec3(r*cos(a),r*sin(a),z);}
  float gn(vec3 p,int per,int s){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
   for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-u,u,vec3(c));r+=w.x*w.y*w.z*dot(g3(i+c,per,s),f-vec3(c));}return r;}
  void main(){vec3 p=vec3(uv,uZ);float r=gn(p*4.,4,1)+.45*gn(p*8.+.37,8,5),g=gn(p*4.+.31,4,11)+.45*gn(p*8.+.61,8,15),b=gn(p*4.+.63,4,21)+.45*gn(p*8.+.13,8,25),a=gn(p*11.,11,31)+.4*gn(p*22.+.4,22,35);
   o=vec4(vec3(r,g,b)*.75+.5,a*.8+.5);}`;

  const FS_FIELD = (fly) => `in vec2 uv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
  uniform sampler2D uFlow;uniform vec4 uAt,uFrame;uniform vec2 uDir;       // uAt: time, seed, steps, how coarse they are
  uniform vec2 uWind,uTurnW,uGone;uniform vec4 uReach;                    // the wind now, how it changes in a second, and how far it has blown so far; where the flames end (as in the body)
  const float A=${f(K.core)};
  vec2 vel(vec2 p,float t,float age,float s,float a,float round_){
   float r2=max(dot(p,p),a*a),r=sqrt(r2);vec2 n=p/r,up=vec2(0.,1.);
   ${fly ? `vec2 W=uWind-uTurnW*age;float w=length(W),al=dot(p,uDir);vec2 S=up*${f(K.rise)}*(1.+${f(K.lift)}*clamp(p.y,-.6,2.))*(1.-.5*smoothstep(.6,2.6,w))+W;
   vec2 v=S-round_*(1.-.55*smoothstep(0.,2.4,w))*(a*a/r2)*(2.*dot(n,S)*n-S);       // the faster it goes, the more of the flame is drawn into the space right behind the ball
   v+=n*${f(K.push)}*a/r;
   v-=(p-al*uDir)*${f(K.pinch)}*(1.+.95*w)*smoothstep(-.1,1.1,al);`
    : `vec2 v=up-round_*(a*a/r2)*(2.*n.y*n-up);
   v*=${f(K.rise)}*(1.+${f(K.lift)}*clamp(p.y,-.6,2.));
   v+=n*${f(K.push)}*a/r;
   v.x-=p.x*${f(K.pinch)}*smoothstep(.1,1.3,p.y);`}
   vec2 q=p+s*vec2(3.71,1.93)${fly ? '-(uGone-(uWind-.5*uTurnW*age)*age)*.72' : ''};
   vec2 c=texture(uFlow,q*${f(K.whirlAt[0])}-vec2(0.,t*${f(K.whirlUp[0] * K.whirlAt[0])})).rg*${f(K.whirl[0])}
         +texture(uFlow,q*${f(K.whirlAt[1])}+.37-vec2(0.,t*${f(K.whirlUp[1] * K.whirlAt[1])})).ba*${f(K.whirl[1])};
   return v+c*(.25+.75*smoothstep(a-.05,a+.55,r))${fly ? `*mix(1.,.62+${f(K.wake)}*w,smoothstep(0.,1.6,w))` : ''};
  }
  vec4 from(vec2 p,float s,vec2 at,float a,float round_){
   float t=uAt.x;vec4 m=vec4(0.);p-=at;float bend=.10*a/A;
   ${fly ? `// long steps out in the wake, short ones near the ring, where it counts
   float age=0.,h0=0.;int n=int(uAt.z);
   for(int i=0;i<n;i++){
    float R=length(p+bend*sin(p.yx*vec2(5.3,4.1)/a*.6+s*vec2(1.7,2.9)+(t-age)*vec2(.31,-.23)))-a,d=R/.10;if(d<-2.6||age>${f(K.life)})break;
    vec2 v=vel(p,t-age,age,s,a,round_);float L=min(.036+.46*max(abs(R)-.11,0.),.40)*uAt.w,h=min(L/(length(v)+.05),.085*uAt.w);
    m+=vec4(p+at,age,1.)*exp(-d*d)*(1.-.6*age/${f(K.life)})*(h0+h)*15.;p-=v*h;age+=h;h0=h;
   }` : `const float dt=${f(K.life / STEPS)};
   for(int i=0;i<${STEPS};i++){
    float age=float(i)*dt;float d=(length(p+bend*sin(p.yx*vec2(5.3,4.1)/a*.6+s*vec2(1.7,2.9)+(t-age)*vec2(.31,-.23)))-a)/.10,w=exp(-d*d)*(1.-.6*age/${f(K.life)});
    m+=vec4(p+at,age,1.)*w;p-=vel(p,t-age,age,s,a,round_)*dt;
   }`}
   return vec4(m.xyz/max(m.w,1e-3),min(m.w,4.));
  }
  void main(){
   vec2 l=uFrame.xy+(uv*2.-1.)*uFrame.zw,p=vec2(l.x*uDir.y+l.y*uDir.x,l.y*uDir.y-l.x*uDir.x);float s=uAt.y;
   ${fly ? `// where nothing can burn any more, nothing is worked out; the flame in front is not followed far
   vec2 fp=vec2(l.x-uReach.w*sq(max(l.y,0.)),l.y)/vec2(uReach.x,l.y>0.?uReach.y:uReach.z);float r=length(fp);o0=o1=o2=vec4(0.);if(r>1.32)return;
   o0=from(p,s+1.,vec2(0.),A,.70);if(length(l-vec2(0.,.45))<1.35)o2=from(p,s+9.1,vec2(-.04,-.10),A*.62,.25);`
    : 'o0=from(p,s+1.,vec2(0.),A,.70);o1=from(p,s+5.3,vec2(.03,.05),A*1.02,.6);o2=from(p,s+9.1,vec2(-.04,-.10),A*.62,.25);'}
  }`;

  const FIRE = `vec3 fire(float h){return vec3(1.,.128,.034)*h+vec3(.22,.50,.145)*max(h-.38,0.)+vec3(.04,.36,.48)*max(h-1.6,0.)*.6;}
  const vec3 SOOT=vec3(.0085,.0062,.0062);`;

  const FS_BODY = `in vec2 q;in vec2 ref;out vec4 o;
  uniform sampler2D uF0,uF1,uF2,uSoft;uniform vec4 uAt,uBall,uFrame,uSlot,uFan;uniform float uPx;uniform vec2 uDot,uDir;uniform vec3 uReach,uCrack,uLive;uniform float uGust;uniform int uSpots;
  uniform vec4 uAir;                                                 // how far off (0 to 1), how near (0 to 1), the height of the lake's face there, how flat a circle lies on it
  float dry(vec2 ref,vec3 b){if(uAir.z>5000.)return 1.;float c=clamp((b.y-uAir.z)/b.z,-1.,1.),x=(ref.x-b.x)/b.z,l=uAir.z+b.z*uAir.w*sqrt(max(1.-c*c-x*x,0.))+1.5*sin(ref.x*.11+uTime*5.);return smoothstep(l+1.2,l-1.2,ref.y);}
  const float A=${f(K.core)};const vec2 TX=vec2(${ATLAS.map((n) => f(1 / n)).join(',')});
  vec4 F4(sampler2D S,vec2 u){vec2 x=u/TX-.5,i=floor(x),f=x-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
   vec2 g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)*TX,h1=(i+1.5+w3/g1)*TX;
   return g0.y*(g0.x*texture(S,vec2(h0.x,h0.y))+g1.x*texture(S,vec2(h1.x,h0.y)))+g1.y*(g0.x*texture(S,vec2(h0.x,h1.y))+g1.x*texture(S,vec2(h1.x,h1.y)));}
  ${FIRE}
  vec2 fold(float a,float g,float calm){float f=fract(a),aa=max(g*max(uPx,1.)*(uSpots<3?1.8:1.),${f(K.soft)}),d=(f>.6?f-1.:f)/aa;float k=(1.-smoothstep(.055,.16,g))*calm;
   float side=mix(1.-f,exp(-f*4.),.6);if(d<0.)side=max(side,smoothstep(-1.3,0.,d));             // no jump anywhere, so where a fold only just starts it is no black hair line
   return vec2((.42+.58*smoothstep(.004,.034,g*uPx))*(d<0.?exp(-d*d*2.2):exp(-d/${f(K.edge)}))*k*k,mix(.30,side,k));}
  vec2 spot(int i){return uSpots<3?(i==0?vec2(-.21,-.25):vec2(.21,.25)):i==0?vec2(-.14,-.42):i==1?vec2(.42,-.14):i==2?vec2(.14,.42):vec2(-.42,.14);}
  vec3 flame(sampler2D S,vec2 ub,float far,float s,float many,float full,float shut){
   vec2 u=uSlot.xy+ub*uSlot.zw,dt=uDot*uSlot.zw;
   vec4 kc=F4(S,u);if(kc.w<.01)return vec3(0.);
   vec4 k4[4],n4[4],m4[4],t4[4];vec2 ab[4];
   vec4 Kx=F4(S,u+vec2(dt.x,0.))-kc,Ky=F4(S,u+vec2(0.,dt.y))-kc;vec3 kx=Kx.xyz,ky=Ky.xyz;
   for(int i=0;i<uSpots;i++){vec2 o=spot(i);k4[i]=kc+Kx*o.x+Ky*o.y;}
   vec2 q=TX*2.5;vec3 mid=kc.xyz,ex=max(abs(texture(S,u+vec2(q.x,0.)).xyz-mid),abs(texture(S,u-vec2(q.x,0.)).xyz-mid))*dt.x/q.x*1.5,
    ey=max(abs(texture(S,u+vec2(0.,q.y)).xyz-mid),abs(texture(S,u-vec2(0.,q.y)).xyz-mid))*dt.y/q.y*1.5;
   if(dot(kx,kx)<dot(ex,ex))kx=ex;if(dot(ky,ky)<dot(ey,ey))ky=ey;
   float gz=.42+uGust*.10;vec2 gx=kx.xy*.95+vec2(kx.z*.21,-kx.z*gz),gy=ky.xy*.95+vec2(ky.z*.21,-ky.z*gz);
   vec2 px=2.*uFrame.zw*uDot,pp=(ub*2.-1.)*uFrame.zw*vec2(1.,.74)-vec2(0.,uAt.x*.55+uAt.w*.6);float wide=1.-smoothstep(.35,1.1,(length(kx)+length(ky))/(px.x+px.y));
   for(int i=0;i<uSpots;i++){
    vec4 k=k4[i];float te=uAt.x-k.z,go=uAt.w-uGust*k.z;                                // when it left; the wind tears the fuel off in gusts, and they run down the tail
    vec4 fn=textureGrad(uNoise,k.xy*.95+vec2(s*.43-te*.21,te*.42+go*.10),gx,gy);
    if(wide>0.)fn=mix(fn,.5+(textureGrad(uNoise,(pp+spot(i)*px)*.62+s*.29,vec2(px.x*.62,0.),vec2(0.,px.y*.62))-.5)*1.7,wide);
    vec4 n1=texture(uSoft,k.xy*.21+vec2(s*.37,te*.17+go*.085)),n2=texture(uSoft,k.xy*.40*many+vec2(s*.71+te*.03,-te*.07-go*.070));
    n4[i]=n1;m4[i]=n2;t4[i]=fn;ab[i]=vec2(n2.g*3.8+n1.b*2.2+k.z*.8,n2.b*2.8-n1.a*2.6)+(fn.br-.5)*vec2(1.,.8)*${f(K.fray)};
   }
   vec2 gb0=vec2(ex.x+ex.y,ex.x+ex.y)*1.2+vec2(ey.x+ey.y,ey.x+ey.y)*1.2,gg;
   if(uSpots<3)gg=max(abs(ab[1]-ab[0])/.46,gb0);
   else{vec2 g1=(ab[2]-ab[0])/.885,g2=(ab[3]-ab[1])/.885;gg=max(max(sqrt(g1*g1+g2*g2),gb0),max(max(abs(ab[1]-ab[0]),abs(ab[2]-ab[1])),max(abs(ab[3]-ab[2]),abs(ab[0]-ab[3])))/.626);}
   float ga=gg.x,gb=gg.y;
   float calm=1.-smoothstep(.019,.052,max(length(kx),length(ky))*uBall.z*uPx/92.);
   float haze=1.-smoothstep(.016,.075,max(length(kx),length(ky))*uBall.z*uPx/92.);   // smoke pulled out to a thread is gone, or it looks drawn with a pen
   float thin=exp(-far*mix(9.,1.1,smoothstep(.50,.72,ub.y)));                      // smoke goes up, not down
   vec3 sum=vec3(0.);
   for(int i=0;i<uSpots;i++){
    vec4 k=k4[i],n1=n4[i],n2=m4[i],fn=t4[i];float a=ab[i].x,b=ab[i].y,fine=fn.b-.5;
    vec2 kd=vec2(k.x*uDir.y-k.y*uDir.x,dot(k.xy,uDir));
    float side=smoothstep(.45,.95,max(abs(kd.x),-kd.y)/A);                         // the flanks and the underside always get fuel
    float left=-far+full*(1.-.80*uLive.z)*(${f(K.tongue[0])}+${f(K.tongue[1])}*max(n1.r-.30,0.)-.22*abs(fract(b)-.5)+(.18+.25*wide)*fine+.15*side)-k.z;      // how long this bit still burns; ends in teeth
    float body=smoothstep(.10,.9,k.w),lit=smoothstep(0.,.19,left),spent=left+far*.2;
    float gate=smoothstep(.11+shut+.30*uLive.z,.29+shut+.30*uLive.z,n1.g+.14*n2.r+(.12+.16*wide)*fine+.15*side);                                  // where the ring gives fuel at all
    vec2 A_=fold(a,ga,calm),B_=fold(b,gb,calm);
    float strong=smoothstep(.50,.74,n1.a)*smoothstep(.35,.6,n2.a);                 // only a few creases are seen edge-on
    float young=1.-smoothstep(.02,.75+.35*uFan.z,k.z);
    float v_=${f(K.veil)}*(.62*A_.y*A_.y*(.30+1.*B_.y)+.10*B_.y)*(.06+1.65*smoothstep(.32,.68,n2.a));
    v_*=mix(1.,smoothstep(.30,.68,fn.b)*1.6+.12,${f(K.streak)}+.36*sq(uFan.z));                       // streaks along the stream: no part of a sheet is ever flat
    v_*=v_/(v_+.09);                                                              // the faintest sheets are clear, or they only grey the mist
    float h=2.3*(1.-exp(-v_/3.8))+(A_.x*(.10+3.0*strong)+B_.x*(.05+1.0*strong))*${f(K.edgeLight)};
    float skin=exp(-max(left,0.)*7.);h*=mix(.42+.75*skin,1.2,young);               // an old sheet is clear in the middle and shows by its hem
    h*=1.-.55*uLive.z;h+=.22*lit*(1.-smoothstep(.0,.16,left))*(.2+strong);                            // the tip of a tongue glows once more
    h*=1.+uFan.w*exp(-k.z*2.1)*(.35+1.3*n2.a);h*=1.-.78*wide;h*=h/(h+.085);h=2.6*(1.-exp(-h/2.2));                                     // wide deep red, less amber, little gold
    sum+=vec3(h*body*lit*gate,body*lit*gate,body*gate*(1.-lit)*smoothstep(-.70,-.22,spent)*smoothstep(.06,-.26,spent)*(.8+.3*B_.y)*thin*haze);
   }
   return sum/float(uSpots);
  }
  vec2 stir(vec2 p){vec3 n=vec3(p/(A*1.12),0.);n.z=sqrt(max(1.-dot(n.xy,n.xy),0.));vec2 m=n.xy/(1.+n.z);
   return m+(texture(uSoft,(m*.42+vec2(uAt.y*.21,-uAt.x*.022))*.6).rg-.5)*.55+(textureLod(uNoise,m*.80+vec2(uAt.y*.37,-uAt.x*.026),2.).rg-.5)*.17;}
  vec4 wide_(vec2 m){return texture(uSoft,m*.34+vec2(-uAt.x*.012,uAt.y*.4-uAt.x*.045));}
  vec4 fine_(vec2 m){return texture(uSoft,m*.62+vec2(uAt.y*.57+uAt.x*.010,-uAt.x*.040));}
  vec2 crack(vec3 v3,float thin){float v=v3.x,q=abs(v-.5)*2.,g=max(length(v3.yz-v)*2.,1e-4),gu=g*uPx,w=max(min(1./thin,gu*2.2),g*.9);
   return vec2(exp(-q*q/(w*w))*min(1.,gu*2.2/w)*smoothstep(.007,.022,gu),exp(-q*8.)*smoothstep(.002,.012,gu));}
  void main(){
   float R=uBall.z,dr=dry(ref,uBall.xyz);if(dr<=0.)discard;vec2 p=vec2(ref.x-uBall.x,uBall.y-ref.y)/R;p/=1.+uCrack.y;
   vec2 l=vec2(p.x*uDir.y-p.y*uDir.x,dot(p,uDir)),u=((l/(1.+uCrack.z)-uFrame.xy)/uFrame.zw)*.5+.5;
   float r=length(p),t=uAt.x,s=uAt.y;
   vec2 fp=vec2(l.x-uBall.w*sq(max(l.y,0.)),l.y)/vec2(uReach.x,l.y>0.?uReach.y:uReach.z);float far=${f(K.hold)}*sq(max(length(fp)-.72,0.))*3.;
   vec2 u1=u;if(uGust>0.){vec2 b=vec2(l.x*.89+.07*sin(l.y*2.6-t*2.9+s*1.7)*smoothstep(.2,1.4,l.y),l.y*.93-.02);u1=((b/(1.+uCrack.z)-uFrame.xy)/uFrame.zw)*.5+.5;}
   vec3 f0=flame(uF0,u,far,s,1.,1.,0.),f1=flame(uF1,u1,far,s+4.,.8,1.15,.04),f2=vec3(0.);if(uLive.x<1.)f2=flame(uF2,u,far,s+8.,1.1,1.05,.31)*(1.-uLive.x);      // one that flies has none in front: its heart must be seen
   vec3 col=vec3(0.);float al=0.;
   float so=.48*max(f1.z,f0.z*.8)*${f(K.soot)};col=SOOT*so;al=so;
   float k1=.60*f1.y*smoothstep(0.,.5,f1.x);al=al+k1*(1.-al);col=col*(1.-k1)+fire(f1.x*.62)*vec3(1.,.82,.7);
   float inb=0.,rag=0.,fly=uLive.x,out_=uLive.z;
   if(r<A*2.2){
   vec4 rg=texture(uNoise,p*.55+vec2(s*.3,-t*.09)),rs=texture(uSoft,p*.30+vec2(s*.3,-t*.07));
   float hug=.66*exp(-sq(max(r-A*.95,0.)/mix(.17,.30,fly)))*(1.-out_*out_)*${f(K.soot)};col=mix(col,vec3(.021,.0052,.0036)+vec3(.20,.021,.007)*smoothstep(.40,.72,rg.g)*(1.-.8*clamp(f0.y+f1.y,0.,1.))+fire(f1.x*.4),hug);al=mix(al,1.,hug);
   rag=(rg.r-.5)*.30+(rs.r-.5)*.34;rag=min(rag,.03+.35*rag);                 // never bitten through
   inb=smoothstep(A+mix(.09,.10,fly),A+mix(-.07,.02,fly),r+rag*(1.-.74*fly));
   if(inb>0.){
   vec2 dot_=vec2(1./(R*uPx),0.),mw=stir(p),mx=stir(p+dot_),my=stir(p+dot_.yx);
   vec4 cn=texture(uNoise,mw*.62+vec2(s*.13,-t*.030)),cs=wide_(mw);
   vec4 cf=fine_(mw);float where_=smoothstep(.36,.60,cs.g+.3*(cn.b-.5)),in_=1.-smoothstep(.80,1.02,r/A);
   float fan=uFan.z*smoothstep(-.35,.95,dot(p,uFan.xy)/A),burst=uCrack.x;where_=max(where_,min(1.,.30*fan+burst));
   vec2 c1=crack(vec3(cs.r,wide_(mx).r,wide_(my).r),mix(46.,17.,smoothstep(.35,.7,cs.a))/(1.+3.*burst)),c2=crack(vec3(cf.b,fine_(mx).b,fine_(my).b),44./(1.+3.*burst));                                     // wide cracks, and finer ones between them
   float vh=where_*(c1.x*1.4*smoothstep(.30,.56,cn.g)+c1.y*.20)+(c2.x*.34+c2.y*.05)*smoothstep(.46,.64,cf.r)*(.15+.85*where_);
   vh*=(.16+1.35*sq(smoothstep(.34,.72,cn.r)))*(.12+.88*in_);
   if(uAir.y>0.){vec2 e3=vec2(uAt.y*.77-uAt.x*.013,-uAt.x*.052);vec2 c3=crack(vec3(texture(uSoft,mw*1.28+e3).g,texture(uSoft,mx*1.28+e3).g,texture(uSoft,my*1.28+e3).g),40.);vh+=uAir.y*(c3.x*.55+c3.y*.07)*smoothstep(.40,.62,cs.a)*(.25+.75*where_)*in_;vh*=1.+.75*uAir.y;}
   vh*=1.+fan*${f(K.fan)};if(burst>0.)vh=max(vh,(c1.x*1.6+c1.y*.35+c2.x*.8+c2.y*.12)*burst)*(1.+1.5*burst);
   float near=smoothstep(.40,1.05,r/A);
   vec4 cm=texture(uNoise,mw*1.5+vec2(s*.41,-t*.034));float crust=smoothstep(.36,.66,cm.b*.6+cn.r*.4)*(.45+1.1*smoothstep(.30,.75,cm.a));
   vec3 cc=vec3(.0075,.0024,.0024)+vec3(.165,.0105,.0085)*smoothstep(.26,.68,cs.g)*(.16+1.25*crust*crust)*(.4+cn.g)*(1.+1.2*fan)+vec3(.075,.013,.005)*near*cn.r
     +fire(.12*smoothstep(.70,.95,cm.a)*smoothstep(.45,.7,cn.r)*in_)+fire(vh*${f(K.vein)})*mix(vec3(1.,.42,.4),vec3(1.,.76,.62),smoothstep(.1,.9,vh));
   if(fly>0.){
    float dome=sqrt(max(1.-sq(r/(A*1.06)),0.));
    vec3 deep=vec3(.105,.0040,.0046)*(.30+1.05*crust)*(.55+.45*dome)*(1.+1.2*uLive.y)+vec3(.15,.010,.006)*sq(1.-dome)*(.4+.8*cn.g)
     +fire(min(vh,1.6)*(.40+.34*uLive.y+.30*uAir.y))*mix(vec3(1.,.42,.36),vec3(1.,.62,.46),uAir.y);
    vec4 hn=texture(uNoise,mw*.50+p*.16+vec2(s*.23,-t*.075)),pl=texture(uSoft,mw*.60+vec2(s*.19+t*.006,-t*.026)),pk=texture(uSoft,(mw+p*.05)*.60+vec2(s*.19+t*.006,-t*.026));
    float tear=pl.g+.42*(cn.b-.5)+.20*(cm.b-.5),deepr=pk.g+.42*(cn.b-.5),gap=smoothstep(.575,.70,tear)*in_,lip=smoothstep(.52,.60,tear)*(1.-gap)*in_,heart=(.22+.90*dome*dome)*(.10+1.6*sq(smoothstep(.34,.68,hn.r*.55+hn.b*.45))+.25*smoothstep(.5,.75,cf.g))*smoothstep(.53,.72,deepr);
    deep=mix(deep*(.52+.70*smoothstep(-.035,.045,(pk.g-pl.g)*1.6+.03)),fire(heart*(.95+.45*uLive.y+.4*uAir.y))*vec3(1.,.74,.52)+vec3(.13,.008,.005),gap)+fire(.15*lip)*vec3(1.,.5,.4);
    cc=mix(cc,mix(deep,cc,burst),fly);
   }
   if(out_>0.){float ash=clamp((rg.r*.45+rs.r*.40+cm.b*.15-.30)/.40,0.,1.),k=out_*1.30-.25;cc=cc*(1.-.8*out_)+fire(1.7*(1.-out_)*sq(smoothstep(k+.30,k+.03,ash))*(.5+cm.a));inb*=smoothstep(k,k+.07,ash);}      // going out, it is eaten through like a burning leaf
   col=mix(col,cc,inb*.97);al=mix(al,1.,inb*.97);
   }}
   float over=smoothstep(A+mix(-.30,-.03,fly),A+mix(.02,.09,fly),r+rag*mix(1.3,.36,fly));
   float k0=.72*f0.y*over*smoothstep(0.,.5,f0.x);al=al+k0*(1.-al);col=col*(1.-k0)+fire(f0.x)*over;
   if(fly>0.&&r<A*2.2){
    float d=r+rag*.22-A*1.03,dp=max(d,0.);vec2 n_=normalize(p-uDir*dp*(.5+.9*uFan.z)),m_=vec2(-n_.y,n_.x);float meet=.5-.5*dot(n_,uDir);
    vec4 c1=texture(uNoise,n_*.40+vec2(s*.31,-t*.23)+n_*dp*.34+m_*dp*.10),c2=texture(uSoft,n_*.30+vec2(s*.53-t*.10,-t*.27)-n_*dp*.25),c3=texture(uNoise,n_*.95+vec2(s*.71+t*.13,-t*.55)-n_*dp*.8);
    float lump=c2.g*.55+c1.r*.45,w=.028+.21*sq(smoothstep(.34,.70,lump))*(1.2-.55*meet),k=smoothstep(.30,.66,c2.b*.5+c1.g*.5+.10*meet);
    float ring=(d>0.?exp(-d/w)*(1.-smoothstep(.45,.66,d)):exp(-sq(d/(.022+.05*c3.g))))*(.10+1.05*k*(.55+.75*meet))*mix(1.,smoothstep(.28,.68,c3.b)*1.5+.1,.55+.35*smoothstep(0.,.1,d));
    ring*=(1.+.35*uLive.y)*(1.+.40*uAir.y)*fly*sq(1.-out_)*(1.-out_)*(1.-uCrack.x*.6);
    al=al+.6*min(ring,1.)*(1.-al);col=col*(1.-.6*min(ring,1.))+fire(1.55*ring)*mix(vec3(1.,.8,.7),vec3(1.),min(ring*2.,1.));
   }
   al=al+.25*f2.y*(1.-al);col=col*(1.-.25*f2.y)+fire(f2.x*.9);
   vec2 e=abs(u*2.-1.);float fade=smoothstep(1.,.88,max(e.x,e.y));
   if(uAir.x>0.)col=mix(col*mix(vec3(1.),vec3(.74,.60,.56),uAir.x),vec3(.105,.062,.070)*al,.34*uAir.x);
   o=vec4(col,al)*(fade*uAt.z*dr);
  }`;

  const FS_LENS = `in vec2 q;in vec2 ref;out vec4 o;uniform sampler2D uBack;uniform vec4 uBall,uLens;uniform vec2 uUp;      // uBall: x, y, r. uLens: how wide a point is drawn (units), how much the heart is spared, how far the heat bends (units), looks. uUp: the way the flames go
  void main(){vec2 p=(ref-uBall.xy)/uBall.z,g=vec2(p.x*uUp.y+p.y*uUp.x,p.x*uUp.x-p.y*uUp.y);float r=length(p),t=uTime,far=length(g*vec2(1.,g.y>0.?.62:1.)),fade=smoothstep(1.95,1.15,far);if(fade<=0.)discard;
   vec2 n=(textureLod(uNoise,p*.30+vec2(t*.02,t*.62),1.).rb-.5)+.6*(textureLod(uNoise,p*.71+vec2(-t*.05,t*1.13),1.).gr-.5);
   vec2 k=vec2(1.,-1.)/uView.zw,at=gl_FragCoord.xy/uRes+n*k*uLens.z*fade*smoothstep(.50,.95,r);
   float w=uLens.x*fade*mix(1.,smoothstep(.30,.85,r),uLens.y);vec3 c=texture(uBack,at).rgb;float sum=1.;int N=int(uLens.w);
   if(w>.4)for(int i=0;i<N;i++){float a=float(i)*2.39996+fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*1.2,d=sqrt((float(i)+.6)/float(N));vec3 v=texture(uBack,at+vec2(cos(a),sin(a))*d*w*k).rgb;float h=1.+.6*min(dot(v,vec3(.3,.5,.2)),2.);c+=v*h;sum+=h;}
   o=vec4(c/sum,1.)*fade;}`;

  const FS_POOL = `in vec2 q;in vec2 ref;out vec4 o;uniform vec4 uAt;                 // strength
  ${GX.sea.water}
  void main(){float d=dot(q,q);if(d>=1.||ref.y<745.)discard;
   float D,t=uTime*${f(GX.sea.knobs.flow)};vec2 w=lake(ref,D);vec4 g=field(w,t);vec2 r=ripples(w,D,t);
   float some=smoothstep(.38,.66,textureLod(uNoise,w*vec2(.34,.90)+vec2(t*.005,t*.013),1.).g)*.7+.3*smoothstep(.40,.60,g.b),k=.80*r.x+.50*r.y-.10,glint=smoothstep(.10,.85,k);
   d=dot(q+vec2(r.x*.05,0.),q+vec2(r.x*.05,0.));      // (its rim is ragged, too)
   float l=uAt.x*sq(max(1.-d,0.))*exp(-3.4*d)*(.085+.10*g.r+glint*(.12+2.3*some)*(.55+.9*glint));o=vec4(vec3(1.,.30+.07*glint*some,.085+.03*glint*some)*l*smoothstep(745.,775.,ref.y),0.);}`;

  const FS_MIST = `in vec2 q;in vec2 ref;out vec4 o;uniform vec4 uAt;uniform vec4 uBall;
  void main(){float r=length(q*vec2(1.,.94)+vec2(0.,uAt.w<3.?.06:.03))*uAt.w;float t=uAt.x;
   float m=.55+.9*texture(uNoise,ref/900.+vec2(t*.004,-t*.006)).r;
   float l=uAt.w<3.?(.10*exp(-r*r)+.030*exp(-r*1.7))*smoothstep(1.,.55,length(q)):(.082*exp(-r*1.12)+.017*exp(-r*.42))*sq(max(1.-dot(q,q),0.));
   l*=1.+.10*sin(t*5.1+uAt.y)*sin(t*3.3);
   o=vec4(vec3(1.,.31,.10)*l*m*uAt.z*${f(K.mist)},0.);}`;

  const VS_SPARK = `uniform vec4 uAt;uniform vec4 uBall;out vec2 k;flat out vec4 look;
  vec2 path(float a,float v,float x,float w){float d=1.-exp(-x*1.9);vec2 u=vec2(cos(a),sin(a));
   return u*(.62+v*d)+vec2(sin(x*3.+w)*.05*x,.42*x*x*.6+.12*x);}
  void main(){
   float i=float(gl_InstanceID),s=uAt.y*7.13;float life=mix(.7,2.1,h11(i*1.31+s));float c=uAt.x/life+h11(i*2.77+s+5.),n=floor(c),x=fract(c);
   float z=i*3.17+n*11.3+s;float a=h11(z)*TAU,v=mix(.35,1.35,sq(h11(z+1.))),w=h11(z+2.)*TAU;a=mix(a,PI*.5,.28*h11(z+7.)*step(0.,sin(a)));
   float T=x*life;vec2 p=path(a,v,T,w),d=path(a,v,T+.02,w)-p;float sp=length(d)/.02;d/=max(length(d),1e-5);
   float big=h11(z+3.),soft=step(.90,h11(z+4.));
   float wid=mix(.32,.85,big*big*big),len=clamp(sp*mix(1.5,8.,sq(h11(z+5.))),.4,11.);
   if(soft>.5){wid=mix(3.,7.,big*big);len=0.;}
   float hot=pow(1.-x,1.4)*smoothstep(0.,.05,x);float tw=.7+.3*sin(uAt.x*(17.+20.*h11(z+6.))+w);
   look=vec4(wid,len,hot*tw*mix(.4,6.,pow(h11(z+8.),3.))*(soft>.5?.05:1.),soft);
   vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec2 half_=vec2(len+wid+1.5,wid+1.5);k=q*half_;
   vec2 o2=d*k.x+vec2(-d.y,d.x)*k.y;vec2 P=uBall.xy+vec2(p.x,-p.y)*uBall.z+vec2(o2.x,-o2.y);
   vec2 g=(P-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);
  }`;
  const FS_SPARK = `in vec2 k;flat in vec4 look;out vec4 o;uniform vec4 uAt;
  void main(){float d=length(vec2(max(abs(k.x)-look.y,0.),k.y));float a=look.w>.5?sq(max(1.-sq(d/(look.x+1.)),0.))*exp(-3.*sq(d/look.x)):smoothstep(look.x+.6,look.x-.5,d);
   a*=look.w>.5?1.:mix(.15,1.,smoothstep(-look.y-1.,look.y,k.x));
   float h=look.z;o=vec4((vec3(1.,.29,.055)*h+vec3(.25,.45,.17)*max(h-1.,0.))*a*uAt.z*${f(K.spark)},0.);}`;

  const FLY_OUT = `out vec2 k;flat out vec4 look;flat out vec2 turn_;uniform float uPx;
  void put(vec2 p,vec2 v,float x,float kind,float z,float hot,float size){                 // p, v: units, y down. x: 0 to 1 through its life
   float sp=length(v),px=max(1.,1./uPx);vec2 d=sp>1.?v/sp:vec2(1.,0.);float big=h11(z+3.);
   float wid=mix(.45,1.15,big*big)*size,len=clamp(sp*.026,.5,34.);
   if(kind>1.5){wid=mix(3.,9.,big*big)*size;len*=.12;d=sp>1.?v/sp:vec2(1.,0.);}
   else if(kind>.5){wid=mix(1.1,2.9,big*big)*size;len=0.;float a=h11(z+9.)*TAU+uAt.x*(h11(z+10.)-.5)*9.;d=vec2(cos(a),sin(a));}
   float w0=max(wid,.46*px);hot*=wid/w0;                                                     // never thinner than the screen can show; dimmer instead
   look=vec4(w0,len,hot,kind);turn_=vec2(z,uAt.x*(3.+5.*h11(z+11.))+z);
   vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;k=q*vec2(len+w0+1.5*px,w0+1.5*px);
   vec2 g=(p+d*k.x+vec2(-d.y,d.x)*k.y-uView.xy)/uView.zw*2.-1.;gl_Position=x>=0.&&x<1.?vec4(g.x,-g.y,0.,1.):vec4(2.,2.,0.,1.);
  }`;
  const VS_SHED = `in vec4 aA;in vec4 aB;uniform vec4 uAt;uniform vec4 uFront[6];` + FLY_OUT + `
  void main(){float a=uAt.x-aB.x,x=a/aB.y,z=aB.w;const float D=2.6;float e=exp(-D*a),size=abs(aB.z),flake=step(aB.z,0.),soft=step(10.,size);size-=10.*soft;float g=mix(230.,120.,flake)*size;
   vec2 p=aA.xy+aA.zw*(1.-e)/D+vec2(0.,g/D*(a-(1.-e)/D)),v=aA.zw*e+vec2(0.,g/D*(1.-e));
   p.x+=sin(a*(5.+4.*h11(z))+z)*(3.+9.*flake)*a;
   if(soft<.5)for(int i=0;i<6;i++)if(uFront[i].w>size*1.06&&length(p-uFront[i].xy)<uFront[i].z)x=-1.;
   float tw=.72+.28*sin(uAt.x*(17.+20.*h11(z+6.))+z);
   put(p,v,x,max(flake,2.*soft),z,pow(max(1.-x,0.),1.3)*smoothstep(0.,.04,x)*tw*mix(mix(.7,5.5,pow(h11(z+8.),2.4)),mix(.10,.34,h11(z+8.)),soft),size*(1.+soft*x*1.3));}`;
  const FS_SHED = `in vec2 k;flat in vec4 look;flat in vec2 turn_;out vec4 o;uniform vec4 uAt;uniform float uPx;
  void main(){float px=max(1.,1./uPx),h=look.z;
   if(look.w<.5){float d=length(vec2(max(abs(k.x)-look.y,0.),k.y)),a=smoothstep(look.x+.6*px,look.x-.5*px,d)*mix(.12,1.,smoothstep(-look.y-1.,look.y,k.x));
    o=vec4((vec3(1.,.29,.055)*h+vec3(.25,.45,.17)*max(h-1.,0.))*a*uAt.z,0.);return;}
   if(look.w>1.5){float d=length(vec2(max(abs(k.x)-look.y,0.),k.y))/look.x,a=smoothstep(1.,.80,d)*(.62+.38*smoothstep(.35,.88,d));o=vec4(vec3(1.,.33,.075)*h*a*uAt.z,0.);return;}
   float c=cos(turn_.y),w=look.x;vec2 q=vec2(k.x,k.y/max(abs(c),.28));float a=atan(q.y,q.x),R=w*(.78+.15*sin(a*2.+turn_.x)+.07*sin(a*3.+turn_.x*2.3)),d=length(q)-R;
   float in_=smoothstep(.5*px,-.5*px,d),rim=smoothstep(-.9*w,-.1*w,d+.5*w*sin(a+turn_.x*1.7));
   o=vec4((vec3(.012,.004,.003)+(vec3(1.,.20,.045)*h*(.12+1.2*rim)+vec3(.2,.42,.14)*max(h*rim-.8,0.))*(.55+.45*c))*in_,in_*.92)*uAt.z;}`;

  const VS_TRAIL = `in vec4 aP;in vec4 aQ;in float aR;out vec4 q;out vec2 ref;out float rr;
  void main(){q=aQ;rr=aR;ref=aP.xy+aP.zw*aQ.w;vec2 g=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`;
  const FS_TRAIL = `in vec4 q;in vec2 ref;in float rr;out vec4 o;uniform vec4 uAt;uniform sampler2D uSoft;
  ${FIRE}
  void main(){float x=q.x/${f(K.trail)},v=q.w;if(x>=1.)discard;
   vec2 w=ref/rr;w.y+=q.x*.7;                                                                // it hangs in the air, and rises a little
   vec2 st=(texture(uSoft,w*.16+uAt.y*.3).rg-.5)*(.5+1.3*x);w+=st;float side=v+st.x*1.1*x+st.y*.8*x;
   vec4 n=texture(uNoise,w*.23+uAt.y*.17),m=texture(uSoft,vec2(q.y/rr*.045,side*.30)+st*.10+uAt.y*.41),m2=texture(uNoise,vec2(q.y/rr*.075,side*.52)+st*.16+uAt.y*.23);
   float in_=exp(-side*side*2.6)*smoothstep(1.,.72,abs(v)),lump=smoothstep(.30+.30*x,.66+.22*x,n.r*.55+m.g*.45+.10*in_);
   float so=${f(K.trailSoot)}*in_*lump*smoothstep(0.,.16,x)*sq(1.-x)*q.z;
   float line=smoothstep(.46,.74,m2.r*.6+m.r*.4)*smoothstep(.40,.72,m2.b*.7+m.g*.3);
   float heat=${f(K.trailHeat)}*exp(-x*5.)*exp(-side*side*3.2)*(line*1.5+.10*lump)*smoothstep(0.,.10,x)*q.z;
   o=vec4(SOOT*so+fire(heat)*vec3(1.,.80,.7),so);}`;

  const FS_CLOUD = `in vec2 uv;out vec4 o;uniform highp sampler3D uPuff;
  uniform vec4 uB,uC,uX,uY,uZ,uGrow;uniform vec2 uHalf;uniform float uRound;uniform int uN;      // uB: seconds, seed, how far out the front is, how hot. uC: fuel left (as a threshold), soot, thickness of the shell, how flat
  float run(float x){float f=fract(x);return floor(x)+(1.-exp(-f*4.2))/.985;}
  void main(){
   vec2 p=(uv*2.-1.)*uHalf;float t=uB.x,R=uB.z;p.y-=2.4*t*t;float r2=dot(p,p),Z=1.30*R,zm=sqrt(max(Z*Z-r2,0.));if(zm<=0.){o=vec4(0.);return;}      // hot gas climbs
   int N=uN;float ds=2.*zm/float(N),z=zm,T=1.,D=1.,I=0.,H=0.,L=0.;vec3 sd=uB.y*vec3(.37,.71,.13);float F0=0.,S0=0.;
   float ca=cos(uB.y*2.4+.6),sa=sin(uB.y*2.4+.6);mat3 M=mat3(.749,.383,.541,-.121,.876,-.466,-.652,.283,.703)*mat3(ca,sa,0.,-sa,ca,0.,0.,0.,1.);
   float grow=.40+.60*smoothstep(0.,.26,t),turn=t*1.5*smoothstep(0.,.2,t);bool in_=false;
   for(int i=0;i<=N;i++,z-=ds){
    vec3 x=vec3(p,z)/R;float l=length(x);vec3 n=x/max(l,1e-3);
    vec4 k=max(uX*n.x+uY*n.y+uZ*n.z,0.);k*=k;float E=uRound+dot(k*k,uGrow);
    if(l>E*1.42){in_=false;continue;}                                                       // nothing out here
    vec3 y=M*(x*(mix(.62,.42,smoothstep(0.,.35,t))-t*.22/max(l,1e-3))+vec3(0.,turn*(l/E-.6)*.42,0.))+sd;y+=.075*sin(y.yzx*7.3+sd.zxy*9.);vec4 a=texture(uPuff,y);vec3 w=a.rgb-.5;
    vec4 b=texture(uPuff,y*2.05+w*(.30+.55*t)+vec3(.3,.1,.7)*t*.35);
    float g=l/E+(w.x*.72+w.y*.24)*grow+(b.r-.5)*.56*grow+(b.a-.5)*.10;                                  // how far out in the cloud, its shape taken into account: 1 is the front
    float F=g*3.4+b.g*2.6+w.z*1.8-t*3.1,S=run(F);
    if(in_){
     float shell=smoothstep(1.02,.90,g)*smoothstep(1.-uC.z*1.35,1.-uC.z*.55,g),flat_=sq(1.-uC.w*clamp(.42*sq(z/R)/max(l*l,.02)+(b.b-.5)*1.7+w.y*1.6+w.x*.9+.12,0.,1.));
     float fuel=smoothstep(uC.x-.10,uC.x+.12,b.b*.52+a.g*.48+.12*(g-.8)+.22*(E-.72)),hot=clamp(.50-1.5*(b.r-.5)-.9*w.x+.7*(b.b-.5)+.4*(g-.75),0.,1.);      // what stands out is hot, the creases between the billows are cooler
     float c=abs(S-S0)/max(abs(F-F0),.02);c=min(c,4.2)*.42;                                              // sheets crossed on the way, by how much of the way they take
     float e=shell*fuel*flat_*c*ds/R*4.4;
     float so=uC.y*mix(1.,flat_,.92)*smoothstep(1.10,.84,g)*smoothstep(1.-uC.z*2.3,1.-uC.z*.9,g)*smoothstep(.36,.62,b.r*.5+a.b*.5)*(1.-.75*fuel*min(uB.w,1.))*ds/R;
     I+=T*e;H+=T*e*hot;L+=T*so*fuel;T*=exp(-so*3.4-e*.95);D*=exp(-so*3.4);
    }
    F0=F;S0=S;in_=true;if(T<.02)break;
   }
   o=vec4(I,1.-D,H,L);}`;
  const FS_CLOUDS = `in vec2 q;in vec2 ref;out vec4 o;uniform sampler2D uVol;uniform vec4 uSlot,uB,uAt;uniform vec2 uTx,uHalf;
  ${FIRE}
  vec4 F4(sampler2D S,vec2 u){vec2 x=u/uTx-.5,i=floor(x),f=x-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
   vec2 g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)*uTx,h1=(i+1.5+w3/g1)*uTx;
   return g0.y*(g0.x*texture(S,vec2(h0.x,h0.y))+g1.x*texture(S,vec2(h1.x,h0.y)))+g1.y*(g0.x*texture(S,vec2(h0.x,h1.y))+g1.x*texture(S,vec2(h1.x,h1.y)));}
  void main(){
   vec2 p=vec2(q.x,-q.y);float t=uB.x,R=uB.z,r=length(p*uHalf);
   vec2 w=p*uHalf/R;vec4 n=texture(uNoise,w*.55/(1.+.5*t)+uB.y*.31-w*t*.35),m=texture(uNoise,w*1.25+n.rg*.22+uB.y*.17-w*t*.6);
   vec2 u=p+((n.rg-.5)*.16+(m.rg-.5)*.075)*R/uHalf;vec4 v=F4(uVol,uSlot.xy+(u*.5+.5)*uSlot.zw);
   float h=v.r*(.55+.9*smoothstep(.25,.75,m.b)),hot=clamp(v.b/max(v.r,1e-3),0.,1.);
   float pl=0.,rim=0.;if(t<.19){float k=abs(texture(uNoise,w*.36+uB.y*.43).g-.5)*2.+.5*abs(m.g-.5),a=mix(.15,.80,smoothstep(.045,.17,t));pl=smoothstep(a,a+.07,k)*smoothstep(.74,.52,length(w)+(n.r-.5)*.3)*smoothstep(.17,.10,t)*smoothstep(.04,.055,t)*.85;rim=1.-smoothstep(a+.06,a+.26,k);}
   h*=h/(h+.16);
   h*=uB.w*(.07+2.5*hot*hot);
   float top=mix(3.4,1.9,smoothstep(.06,.13,t));vec3 c=fire(top*(1.-exp(-h*1.25/top)));c*=mix(vec3(1.,.55,.42),vec3(1.),smoothstep(.05,1.1,h));
   float so=smoothstep(uAt.w,uAt.w+.62,v.g*(.50+1.*m.r))*(.70-.52*uAt.w)*uAt.z;                       // the soot goes in rags, it does not fade. It is never thick: black balls fly before it
   vec3 s=SOOT+vec3(.30,.036,.012)*v.a*uB.w*.55+vec3(.030,.010,.007)*uB.w*smoothstep(.4,.7,m.r);
   float al=clamp(so+.45*(1.-exp(-h*1.4)),0.,1.);
   o=mix(vec4(s*so+c*uAt.z,al),vec4(vec3(.012,.004,.003)+fire(1.25*rim*rim*(.5+m.g)),1.)*uAt.z,pl*.96);}`;

  const SEG = 14;
  const VS_STREAM = `uniform vec4 uAt,uBall,uB,uLobe;out vec3 q;flat out vec3 z_;
  vec2 way(float a,float v,float t){const float D=2.7;float e=exp(-D*t);return vec2(cos(a),sin(a))*(.35+v*(1.-e)/D)+vec2(0.,-3.6)*(t-(1.-e)/D)/D;}
  void main(){
   float i=mod(float(gl_InstanceID)*4.,11.),s=uB.y*5.7+i*3.31;int n=gl_VertexID>>1;float k=float(n)/${f(SEG - 1)},sd=float(gl_VertexID&1)*2.-1.;
   float c=h11(s+6.),big=pow(h11(s+3.),1.5),a=c<.72?uLobe[int(i)&3]+(h11(s)-.5)*1.3:h11(s)*TAU,v=mix(6.,37.,pow(h11(s+1.),1.5))*(c<.72?1.:.75);
   float t=uB.x-.05-.07*sq(h11(s+7.)),long_=mix(.06,.21,h11(s+2.)),tt=max(t-k*min(long_,t*.8),0.);
   vec2 p=way(a,v,tt),d=way(a,v,tt+.01)-p;d/=max(length(d),1e-4);
   float wob=sin(k*7.+s*2.+t*5.)*.05*k,w=mix(.075,.27,big)*(.55+.75*smoothstep(0.,.25,k))*(1.+k*(1.2+2.*t))*smoothstep(0.,.02,k+.012);
   if(t<=0.)w=0.;p+=vec2(-d.y,d.x)*(sd*w+wob*2.);q=vec3(k,sd,length(p));z_=vec3(s,t,h11(s+4.));
   vec2 P=uBall.xy+vec2(p.x,-p.y)*uBall.z,g=(P-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`;
  const FS_STREAM = `in vec3 q;flat in vec3 z_;out vec4 o;uniform vec4 uAt,uB;uniform sampler2D uSoft;
  ${FIRE}
  void main(){float t=z_.y,k=q.x,s=z_.x;vec4 n=texture(uSoft,vec2(k*.32-t*.9+s*.37,q.y*.13+s*.71)),m=texture(uNoise,vec2(k*.55-t*1.6+s*.17,q.y*.20+s*.31));
   float y=q.y+(n.r-.5)*1.5*k+(m.r-.5)*.8*k,in_=exp(-y*y*mix(2.2,3.6,k))*smoothstep(1.,.80,abs(q.y));
   float cool=smoothstep(.04,.24+.72*z_.z*z_.z,t),lit=smoothstep(.10+.75*cool+.9*k*(.4+cool),-.25+.75*cool,-(n.g*.8+m.b*.6-.62)+k*.5-.15);
   float h=in_*(.10+2.1*sq(smoothstep(.30,.74,m.b*.55+n.b*.45)))*(1.-smoothstep(.0,.9,k*(.75+1.4*cool)+.35*(m.g-.5)))*smoothstep(1.,.70,k)*2.7*sq(1.-cool);
   h+=exp(-k*9.)*in_*in_*1.9*(1.-smoothstep(.30,.90,t));
   float so=in_*smoothstep(.30,.62,n.g*.6+m.r*.5)*smoothstep(.0,.35,k)*.62*smoothstep(1.,.35,k)*(1.-smoothstep(.35,.85,t));
   o=vec4(SOOT*so+fire(h),clamp(so+.4*min(h,1.),0.,1.))*uAt.z;}`;

  const VS_THROW = `uniform vec4 uAt,uBall,uB,uLobe;` + FLY_OUT + `
  void main(){float i=float(gl_InstanceID),flake=step(uAt.y,i);i+=flake*(130.-uAt.y);float z=i*3.1737+uB.y*7.713+.4371,t=uB.x-.04-.06*h11(z+5.),life=mix(mix(.28,.95,h11(z+4.)),mix(.55,1.08,h11(z+4.)),flake);
   float c=h11(z+12.),a=c<.6?uLobe[int(i)&3]+(h11(z)-.5)*(.5+1.6*h11(z+13.)):h11(z)*TAU,up=h11(z+1.),out_=sqrt(1.-sq(h11(z+2.)*.93)),D=mix(4.4,3.2,flake),v=mix(mix(6.,36.,pow(up,1.35)),mix(4.,18.,up),flake)*out_;
   float e=exp(-D*t),g=mix(5.5,4.4,flake);vec2 d=vec2(cos(a),-sin(a));
   vec2 p=(h22(vec2(z,3.7))*2.-1.)*1.05+d*(.10+v*(1.-e)/D)+vec2(0.,g/D*(t-(1.-e)/D)),w=d*v*e+vec2(0.,g/D*(1.-e));
   p+=vec2(sin(t*(6.+5.*h11(z+7.))+z),cos(t*(5.+6.*h11(z+14.))+z*1.7))*.34*t*(1.+flake);
   float x=t/life,tw=.75+.25*sin(uAt.x*(19.+20.*h11(z+6.))+z);
   put(uBall.xy+p*uBall.z,w*uBall.z,x,flake,z,pow(max(1.-x,0.),1.2)*smoothstep(0.,mix(.25,.03,min(length(p)*.4,1.)),x)*tw*mix(1.2,8.,pow(h11(z+8.),2.)),mix(1.15,1.7,flake)*uBall.z/74.);}`;

  const FS_WAVE = `in vec2 q;in vec2 ref;out vec4 o;uniform sampler2D uBack;uniform vec4 uB,uAt;uniform float uBend;      // uB: seconds, seed, radius of the wave, half the box (radii)
  void main(){float r=length(q)*uB.w,a=atan(q.y,q.x);float n=texture(uNoise,vec2(a/TAU*2.,uB.y*.37+uB.x*.4)).r-.5,R=uB.z*(1.+.05*n),d=r-R;vec2 out_=q/max(length(q),1e-4);
   float fade=uAt.z;                                                                          // how much of it is left
   float push=(exp(-sq(d/.26))*step(d,0.)+exp(-sq(d/.07))*step(0.,d))*fade,line=exp(-sq(d/(.030+.16*uB.x)))*sq(smoothstep(.02,.30,n))*1.3;
   float hot=exp(-sq(max(-d,0.)/(.55*uB.z)))*step(d,0.)*fade;                                         // the hot air behind it shimmers
   vec2 sh=(texture(uNoise,ref/190.+vec2(0.,-uB.x*.9)).rg-.5)*hot;
   vec3 add=vec3(1.,.66,.40)*line*fade*uAt.w;
   if(uBend<=0.){o=vec4(add,0.);return;}
   float m=smoothstep(0.,.05,push+hot*.5);vec2 off=(-out_*push*uBend+sh*uBend*.9);off=vec2(off.x,-off.y)/uView.zw;vec2 c=gl_FragCoord.xy/uRes;
   vec3 b=vec3(texture(uBack,c+off*1.06).r,texture(uBack,c+off).g,texture(uBack,c+off*.94).b);
   o=vec4(b*m+add,m);}`;
  const FS_GLOW = `in vec2 q;in vec2 ref;out vec4 o;uniform vec4 uAt;
  void main(){float r=length(q),m=.55+.9*texture(uNoise,ref/900.+vec2(uAt.x*.004,-uAt.x*.006)).r;float l=(.45*exp(-r*r*14.)+.5*exp(-r*5.))*sq(max(1.-r*r,0.));o=vec4(vec3(1.,.34,.10)*l*m*uAt.z,0.);}`;

  let gl, P = {}, flow, soft, puff, field, cloud, vao, shedVao, shedBuf, trailVao, trailBuf;
  const tile = async (name, fs, n) => {
    const p = GX.prog(name, null, fs); await GX.ready(p); const t = GX.target(n, n);
    gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    GX.blend('none'); GX.into(t); GX.use(p); GX.full();
    return t;
  };
  const cube = async (name, fs, n) => {
    const p = GX.prog(name, null, fs); await GX.ready(p); const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, t);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, n, n, n); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT);
    GX.blend('none'); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, n, n); const u = GX.use(p);
    for (let z = 0; z < n; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z); gl.uniform1f(u.uZ, (z + 0.5) / n); GX.full(); }
    gl.deleteFramebuffer(fb); return { t, n };
  };

  let ahead = 0, staff = null;           // how far the fire's own clock is ahead of the picture's, see update()
  let balls = [], shed = new Float32Array(SHED * 8), shedAt = 0, shedFrom = SHED, shedTo = 0, shedLast = -1e9, luck = 1; const front = new Float32Array(24);
  const rnd = () => { luck = (luck * 16807) % 2147483647; return luck / 2147483647; };
  const know = (b) => balls.find((s) => s.b === b) || balls.find((s) => !s.seen && s.seed === (b.seed || 0) && Math.hypot(s.x - b.x, s.y - b.y) < 260);
  const zoom = (b) => 1 / (1 - 0.5 * (b.z || 0)), farOf = (b) => clamp(-(b.z || 0), 0, 1), nearOf = (b) => ease(0.1, 0.85, b.z || 0);
  const blast = (b) => 74 * Math.pow(b.r / 74, 0.6);
  const lose = (s, b, k, t, dt, dying) => {
    const a = rnd() * 6.2832, out = 50 + 260 * rnd() * rnd(), drag = 0.08 + 0.50 * rnd(), kind = rnd() < (dying ? 0.4 : 0.13) ? 1 : 0, x = b.x - s.vx * dt * k, y = b.y - s.vy * dt * k, R = b.r * (dying ? 0.62 * Math.sqrt(rnd()) : 0.60 + 0.30 * rnd());
    const S = zoom(b), past = !kind && !dying && b.z > 0.35 && rnd() < 0.20 * (b.z - 0.2), far_ = past ? 2.2 + 2.4 * rnd() : S;
    shed.set([x + Math.cos(a) * R, y + Math.sin(a) * R, s.vx * drag * (past ? 0.5 : 1) + Math.cos(a) * out * far_ + (past ? (b.x - 1000) * 0.6 : 0), s.vy * drag * (past ? 0.5 : 1) + (Math.sin(a) * out - 30) * far_, t - dt * k, kind ? 0.7 + 0.6 * rnd() : (0.30 + 0.75 * rnd() * rnd() + 0.1) * (past ? 0.75 : 1), past ? 10 + S : kind ? -S : S, rnd() * 911], shedAt * 8);
    shedFrom = Math.min(shedFrom, shedAt); shedTo = Math.max(shedTo, shedAt + 1); shedAt = (shedAt + 1) % SHED; shedLast = t;
  };
  function follow(t, dt, slow) {
    for (const s of balls) s.seen = false;
    for (const b of GX.scene.embers) {
      let s = know(b);
      if (!s) { s = { x: b.x, y: b.y, vx: 0, vy: 0, wx: null, wy: 0, ax: 0, ay: 0, gx: 0, gy: 0, gone: 0, fly: 0, power: 1, die: 0, way: 0, pts: [], due: 0, n: 0 }; balls.push(s); }
      if (Math.hypot(b.x - s.x, b.y - s.y) > 260 || t < s.t) { s.x = b.x; s.y = b.y; s.vx = s.vy = 0; s.wx = null; s.pts.length = 0; }
      s.b = b; s.seed = b.seed || 0; s.r = b.r; s.seen = true;
      if (dt > 1e-4) { s.vx = (b.x - s.x) / dt; s.vy = (b.y - s.y) / dt; }
      const moved = Math.hypot(b.x - s.x, b.y - s.y), speed = Math.hypot(s.vx, s.vy);
      let w = b.wind; if (!w) { const k = 1 / (b.r * 10), c = Math.min(1, 1.2 / Math.max(speed * k, 1e-6)); w = [-s.vx * k * c, -s.vy * k * c]; }
      const wx = w[0] * K.gust * (b.wind ? slow : 1), wy = -w[1] * K.gust * (b.wind ? slow : 1);                                     // from here on y is up
      if (s.wx === null) { s.wx = wx; s.wy = wy; } else if (dt > 1e-4) { const k = Math.min(1, dt * 14); s.ax += (clamp((wx - s.wx) / dt, -6, 6) - s.ax) * k; s.ay += (clamp((wy - s.wy) / dt, -6, 6) - s.ay) * k; s.wx = wx; s.wy = wy; }
      s.gx += wx * dt; s.gy += wy * dt; s.gone += Math.hypot(wx, wy) * dt; s.speed = speed; s.fly += Math.max(0, ease(50, 220, speed) - s.fly) * (s.n++ > 1 ? Math.min(1, dt * 7) : 1);      // once thrown, always thrown: at the top of its way it hangs still for an instant. One that hung still first (the opening's) flares up over a quarter of a second, not from one picture to the next
      s.way += moved; const fast = b.boom === undefined ? ease(120, 480, speed) * (b.power === undefined ? 1 : b.power) : 0, last = s.pts[0];
      if (b.boom === undefined && (!last || Math.hypot(last.x - b.x, last.y - b.y) > 9)) s.pts.unshift({ x: b.x, y: b.y, t, k: fast * (1 - 0.55 * farOf(b)), way: s.way, r: b.r });      // (each bit of it hangs at the depth where it was left)
      if (b.boom === undefined && moved > 0.2) { s.due += moved * K.shed + dt * 14; for (let n = Math.floor(s.due), i = 0; i < n && i < 24; i++) lose(s, b, (i + rnd()) / n, t, dt); s.due %= 1; }
      const power = b.power === undefined ? 1 : b.power; if (power < s.power && b.boom === undefined) { s.die += (s.power - power) * 70; for (; s.die >= 1; s.die--) lose(s, b, rnd(), t, dt, true); } s.power = power;
      s.x = b.x; s.y = b.y; s.t = t;
    }
    for (const s of balls) while (s.pts.length && t - s.pts[s.pts.length - 1].t > K.trail) s.pts.pop();
    balls = balls.filter((s) => s.seen || s.pts.length > 1);
    if (t < shedLast - 0.5) { for (let i = 0; i < SHED; i++) shed[i * 8 + 5] = 0.001; shedFrom = 0; shedTo = SHED; shedLast = t; }       // the clock was put back
  }

  const beatOf = (t, seed) => { const x = (t * 1.2 + seed * 0.37) % 1, b = (y) => (y < 0 ? 0 : ease(0, 0.06, y) * Math.exp(-Math.max(y - 0.06, 0) / 0.10)); return b(x) + 0.6 * b(x - 0.23); };

  const glowOf = (b, t) => { const s = know(b); return 1 + 0.32 * (s ? s.fly : 0) * beatOf(t, b.seed || 0); };

  function frameOf(b, s) {
    const lv = GX.q.level, o = {};
    const w = s && s.wx !== null ? Math.hypot(s.wx, s.wy) : 0; o.fly = w > 1e-3;
    if (!o.fly) { o.dir = [0, 1]; o.box = BOX; o.size = lv > 2 ? [168, 180] : lv > 0 ? [236, 252] : FIELD; o.reach = K.reach; o.bend = 0; o.m = 0; return o; }
    let x = s.wx, y = s.wy + K.rise * 1.15 * (1 - 0.5 * ease(0.6, 2.6, w)); const L = Math.max(Math.hypot(x, y), 0.02), m = clamp(w / 3.9, 0, 1);
    o.dir = [x / L, y / L]; o.m = m; o.reach = K.reach.map((v, i) => v + (K.tail[i] - v) * m);
    o.bend = -0.5 * (s.ax * o.dir[1] - s.ay * o.dir[0]) / Math.max(L * L, 2.2) * m;
    const back = -1.34 + 0.12 * m, end = 2.05 + (o.reach[1] * 1.10 - 1.8) * m, side = 1.62 - 0.22 * m + Math.min(0.7, Math.abs(o.bend) * end * end * 0.35);
    o.box = [0, (end + back) / 2, side, (end - back) / 2];
    const fine = b.r * GX.view.px * [0.40, 0.37, 0.33, 0.28, 0.24][lv], k = Math.min(1, 252 / (2 * side * fine), 396 / ((end - back) * fine));
    o.size = [Math.max(48, Math.round(2 * side * fine * k)), Math.max(48, Math.round((end - back) * fine * k))];
    return o;
  }
  const lobesOf = (seed) => {
    const h = (n) => { const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, side = h(0) < 0.5 ? 1 : -1, up = Math.PI / 2 + (h(1) - 0.5) * 1.5, first = Math.floor(h(17) * 3);      // never two alike, or it is a square
    const a = [up, up + side * (1.15 + 0.75 * h(2)), up - side * (1.35 + 0.9 * h(3)), up + Math.PI + (h(4) - 0.5) * 1.1], z = [0, 1, 2, 3].map((i) => (h(5 + i) - 0.5) * 1.2);
    return { a, x: a.map((v, i) => Math.cos(v) * Math.cos(z[i])), y: a.map((v, i) => Math.sin(v) * Math.cos(z[i])), z: z.map(Math.sin), far: [0.44 + 0.12 * h(9), ...[0.36, 0.17, 0.02].map((v, i, all) => all[(i + first) % 3] + 0.12 * h(10 + i))], tau: [0, 1, 2, 3].map((i) => 0.05 + 0.13 * h(13 + i)) };
  };
  const burstAt = (b) => {
    const t = b.boom, R = 0.66 + 4.35 * (1 - Math.exp(-Math.max(t - 0.042, 0) / 0.118)) + 0.6 * t, lobes = lobesOf(b.seed || 0);
    return { t, R, lobes, round: 0.50 + 0.46 * (1 - ease(0.05, 0.22, t)), grow: lobes.far.map((v, i) => v * (1 - Math.exp(-Math.max(t - 0.05, 0) / lobes.tau[i]))), hot: 2.5 * ease(0.036, 0.062, t) * Math.exp(-Math.max(t - 0.09, 0) / 0.19), fuel: 0.27 + 0.36 * ease(0.08, 0.50, t), soot: 1.75 * ease(0.07, 0.30, t), shell: 0.95 - 0.30 * ease(0.05, 0.30, t), flat: 0.95 * ease(0.10, 0.34, t), left: ease(0.20, 0.80, t) };
  };

  GX.layer(20, {
    name: 'embermist',                   // under the orbs: the trails and the light on the air
    draw() {
      const now = GX.time + ahead;
      let u;
      for (const s of balls) {
        const n = s.pts.length; if (n < 2 && !s.seen) continue;
        const live = s.b && s.seen && s.b.boom === undefined, pts = live ? [{ x: s.x, y: s.y, t: now, k: s.pts.length ? s.pts[0].k : 0, way: s.way, r: s.r }, ...s.pts] : s.pts; if (pts.length < 2 || !pts.some((p) => p.k > 0.02)) continue;
        const m = Math.min(pts.length, 96), a = new Float32Array(m * 2 * 9);
        for (let i = 0; i < m; i++) {
          const p = pts[i], q = pts[Math.max(0, i - 1)], e = pts[Math.min(m - 1, i + 1)], dx = q.x - e.x, dy = q.y - e.y, L = Math.max(Math.hypot(dx, dy), 1e-3), age = now - p.t, w = p.r * (0.62 + 0.75 * Math.sqrt(age));
          for (const k of [0, 1]) a.set([p.x, p.y, -dy / L * w, dx / L * w, age, p.way, p.k, k * 2 - 1, p.r], (i * 2 + k) * 9);
        }
        if (!u) { u = GX.use(P.trail); GX.tex(u.uSoft, 3, soft); }
        gl.uniform4f(u.uAt, now, s.seed, 1, 0); gl.bindVertexArray(trailVao); gl.bindBuffer(gl.ARRAY_BUFFER, trailBuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, m * 2);
      }
      for (const b of GX.scene.embers) {
        const power = b.power === undefined ? 1 : b.power; if (power <= 0) continue;
        if (b.boom === undefined || b.boom < 0.1) { const wide = b.z === undefined ? 2.6 : GX.q.level > 2 ? 4.6 : 6.4; u = GX.use(P.mist); gl.uniform4f(u.uAt, now + K.phase, b.seed || 0, power * power * (b.boom ? 1 - b.boom * 10 : 1) * glowOf(b, now) * (1 - 0.35 * farOf(b) + 0.45 * nearOf(b)), wide); const w = b.r * wide; GX.box(u, b.x, b.y, w, w); }
        if (b.boom === undefined && b.z !== undefined) {
          const S = zoom(b), y = 735 + 390 * S, w = (150 + 0.55 * Math.max(0, y - b.y)) * (0.6 + 0.4 * S) * 1.5, h = w * 1.3 * (y - 735) / 1010, up = Math.max(0, y - b.y) / (300 * S), a = 0.95 * power * power * glowOf(b, now) * S * (1 - 0.3 * farOf(b)) / (1 + up * up * 2.6);
          if (y - h < 1125 && a > 0.01) { u = GX.use(P.pool); gl.uniform4f(u.uAt, a, 0, 0, 0); GX.box(u, b.x, y, w, h); }
        }
        if (b.boom > 0 && b.boom < 0.6) { u = GX.use(P.glow); gl.uniform4f(u.uAt, now, 0, 0.34 * ease(0, 0.05, b.boom) * Math.exp(-Math.max(b.boom - 0.05, 0) / 0.13) * power, 0); GX.box(u, b.x, b.y, blast(b) * 9, blast(b) * 9); }
      }
      gl.bindVertexArray(null);
    },
  });

  GX.layer(38, {
    name: 'emberburst',                  // the cloud of a burst and its wave, under the orbs: they stand black before it and are never lost in it
    draw() {
      const lv = GX.q.level; let u;
      for (const b of GX.scene.embers) {
        const o = b.cloud, bt = b.boom, r = blast(b), power = b.power === undefined ? 1 : b.power, seed = b.seed || 0; if (!(bt > 0 && bt < GX.BOOM_LIFE) || power <= 0) continue;
        const wt = bt - 0.05, wave = wt > 0 ? Math.exp(-wt / 0.11) * (1 - ease(0.26, 0.40, wt)) : 0;
        if (wave > 0.01) {
          const R = 0.9 + 7.4 * (1 - Math.exp(-wt / 0.17)), h = R + 0.5, bend = lv < 2; let back; if (bend) back = GX.behind(b.x, b.y, h * r, h * r); GX.intoScene();
          u = GX.use(P.wave); gl.uniform4f(u.uB, wt, seed, R, h); gl.uniform4f(u.uAt, 0, 0, wave * power, 0.30); gl.uniform1f(u.uBend, bend ? 26 * r / 74 : 0); GX.tex(u.uBack, 0, bend ? back : soft); GX.box(u, b.x, b.y, h * r, h * r);
        }
        if (o) {
          u = GX.use(P.clouds); GX.tex(u.uVol, 0, cloud); gl.uniform4f(u.uSlot, ...o.slot); gl.uniform4f(u.uB, o.t, seed, o.R, o.hot); gl.uniform4f(u.uAt, 0, 0, power, o.left);
          gl.uniform2f(u.uTx, 1 / cloud.w, 1 / cloud.h); gl.uniform2f(u.uHalf, o.h, o.h); GX.box(u, b.x, b.y, o.h * r, o.h * r);
        }
      }
    },
  });

  function ball(b) {
        const now = GX.time + ahead, lv = GX.q.level, px = GX.view.px; let u; const power = b.power === undefined ? 1 : b.power, seed = b.seed || 0, s = know(b), o = s && s.view, bt = b.boom; if (power <= 0) return;
        if (o && (bt === undefined || bt < 0.062)) {
          const crack = bt === undefined ? 0 : ease(-0.004, 0.009, bt), gone = bt === undefined ? 1 : 1 - ease(0.044, 0.062, bt),      // (quickly: it lies over the cloud, and would stand in it like the middle of a target)
            open = bt === undefined ? 0 : ease(0.02, 0.12, bt);
          u = GX.use(P.body); field.forEach((t, i) => GX.tex(u['uF' + i], i, o.fly && i === 1 ? field[0] : t)); GX.tex(u.uSoft, 3, soft);
          gl.uniform4f(u.uAt, now + K.phase, seed, ease(0, 0.2, power) * gone, s.gone); gl.uniform4f(u.uBall, b.x, b.y, b.r, o.bend); gl.uniform4f(u.uFrame, ...o.box); gl.uniform4f(u.uSlot, ...o.slot); gl.uniform2f(u.uDir, ...o.dir); gl.uniform3f(u.uReach, ...o.reach);
          gl.uniform4f(u.uFan, -o.dir[0], -o.dir[1], o.m, K.draught * o.m); gl.uniform3f(u.uCrack, crack, 0.16 * open, 1.3 * open); gl.uniform3f(u.uLive, s.fly, beatOf(now, seed), 1 - power); gl.uniform1f(u.uGust, s.wx === null ? 0 : Math.hypot(s.wx, s.wy)); gl.uniform1i(u.uSpots, lv > 1 || o.m > 0.75 || bt > 0.03 || (s.fly && b.r * px > 92) ? 2 : 4);      // (a large one needs fewer looks at each dot)
          gl.uniform4f(u.uAir, farOf(b), nearOf(b), b.water ? b.water : 1e4, b.water ? (b.water - 735) / 1010 : 0);
          const grow = (1 + 0.16 * open) * (1 + 1.3 * open), R = b.r * grow, [cx, cy, hx, hy] = o.box, [dx, dy] = o.dir;
          gl.uniform1f(u.uPx, px); gl.uniform2f(u.uDot, 0.5 / (px * b.r * hx), 0.5 / (px * b.r * hy));
          GX.box(u, b.x + (cx * dy + cy * dx) * R, b.y - (cy * dy - cx * dx) * R, hx * R, hy * R, Math.atan2(dx, dy));
          const z = b.z || 0, wide = z > 0 ? 9 * ease(0.30, 0.95, z) : 2.2 * ease(0.25, 1, -z), heat = 9 * nearOf(b);
          if (bt === undefined && lv < 3 && (wide * px > 0.7 || heat > 1)) {
            const k = b.r * 2.05, mx = b.x + o.dir[0] * b.r * 0.6, my = b.y - o.dir[1] * b.r * 0.6, back = GX.behind(mx, my, k + 12, k + 12); GX.intoScene(); GX.blend('over'); u = GX.use(P.lens);
            GX.tex(u.uBack, 0, back); gl.uniform4f(u.uBall, b.x, b.y, b.r, 0); gl.uniform4f(u.uLens, wide, z > 0 ? 0.85 : 0, heat, lv > 1 ? 6 : z > 0 ? 16 : 7); gl.uniform2f(u.uUp, ...o.dir); GX.box(u, mx, my, k, k);
          }
          const calm = 1 - ease(60, 340, s.speed || 0);
          if (bt === undefined && calm > 0) { u = GX.use(P.spark); gl.uniform4f(u.uAt, now + K.phase, seed, power, 0); gl.uniform4f(u.uBall, b.x, b.y, b.r, 0); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(K.sparks * calm)); }
        }
  }

  GX.layer(39, {
    name: 'emberfar',                    // those that a nearer ball of ink stands before
    draw() { for (const b of GX.scene.embers || []) if (b.under) ball(b); if (gl) gl.bindVertexArray(null); },
  });

  GX.layer(64, {
    name: 'ember',                       // over the orbs, their ink, the blade and the staff's fire: what must not be touched is never hidden
    init(g) {
      gl = g;
      if (!GX.scene.embers) GX.scene.embers = [];
      P = { rest: GX.prog('ember field', null, FS_FIELD(false)), fly: GX.prog('ember stream', null, FS_FIELD(true)), body: GX.prog('ember body', GX.VS_BOX, FS_BODY),
        mist: GX.prog('ember mist', GX.VS_BOX, FS_MIST), spark: GX.prog('ember sparks', VS_SPARK, FS_SPARK), shed: GX.prog('ember shed', VS_SHED, FS_SHED, ['aA', 'aB']), trail: GX.prog('ember trail', VS_TRAIL, FS_TRAIL, ['aP', 'aQ', 'aR']),
        cloud: GX.prog('ember cloud', null, FS_CLOUD), clouds: GX.prog('ember burst', GX.VS_BOX, FS_CLOUDS), stream: GX.prog('ember streamers', VS_STREAM, FS_STREAM), thrown: GX.prog('ember thrown', VS_THROW, FS_SHED),
        lens: GX.prog('ember lens', GX.VS_BOX, FS_LENS), pool: GX.prog('ember pool', GX.VS_BOX, FS_POOL), wave: GX.prog('ember wave', GX.VS_BOX, FS_WAVE), glow: GX.prog('ember glow', GX.VS_BOX, FS_GLOW) };
      field = [0, 1, 2].map(() => GX.target(ATLAS[0], ATLAS[1])); cloud = GX.target(768, 384);
      gl.bindFramebuffer(gl.FRAMEBUFFER, field[0].f);
      field.forEach((o, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, o.t, 0));
      gl.drawBuffers(field.map((o, i) => gl.COLOR_ATTACHMENT0 + i));
      vao = gl.createVertexArray();
      const buf = (attrs, stride) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); attrs.forEach(([n, at, each], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); if (each) gl.vertexAttribDivisor(i, 1); }); return [v, b]; };
      [shedVao, shedBuf] = buf([[4, 0, 1], [4, 16, 1]], 32); gl.bufferData(gl.ARRAY_BUFFER, shed, gl.DYNAMIC_DRAW);
      [trailVao, trailBuf] = buf([[4, 0], [4, 16], [1, 32]], 36); gl.bindVertexArray(null);
      return Promise.all([tile('ember flow', FS_FLOW, 256), tile('ember soft', FS_SOFT, 512), cube('ember puff', FS_PUFF, 64)]).then((t) => { [flow, soft, puff] = t; });
    },
    update(t, dt) {
      const T = GX.trail && typeof GX.trail.now === 'number' ? GX.trail.now : null, on = T !== null && staff !== null ? T - staff : 0, own = on > 0 && on < 0.1 ? Math.max(dt, on * 0.5) : dt;
      staff = T; ahead += own - dt; t += ahead; follow(t, own, own > 1e-6 ? dt / own : 1);
      const lv = GX.q.level; let x = 0, cx = 0, u, was = null, any = false;
      for (const b of GX.scene.embers) {
        const power = b.power === undefined ? 1 : b.power, seed = b.seed || 0;
        b.light = b.boom === undefined ? power * power * glowOf(b, t) : power * (1 + 0.9 * ease(-0.003, 0.007, b.boom) + 2.7 * ease(0.01, 0.05, b.boom)) * Math.exp(-Math.max(b.boom - 0.08, 0) / 0.17) * (1 - ease(0.5, 0.8, b.boom));
        b.light *= b.boom === undefined ? 1 - 0.42 * farOf(b) + 0.40 * nearOf(b) : 1 - 0.25 * farOf(b) + 0.15 * nearOf(b);
        b.under = false; if (b.boom === undefined && b.z !== undefined) for (const o of GX.scene.orbs || []) if ((o.z || 0) > b.z + 0.12 && Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r * 2.4) { b.under = true; break; }
        if (power <= 0) continue;
        if (b.boom === undefined || b.boom < 0.085) {
          const s = know(b) || null, o = frameOf(b, s), p = o.fly ? P.fly : P.rest; s.view = null;
          if (x + o.size[0] > ATLAS[0]) { const k = (ATLAS[0] - x) / o.size[0]; if (k < 0.2) continue; o.size = [Math.floor(o.size[0] * k), Math.floor(o.size[1] * k)]; }
          if (!any) { GX.blend('none'); gl.bindFramebuffer(gl.FRAMEBUFFER, field[0].f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); any = true; }      // (cleared, so that a card that paints in tiles need not fetch the old picture)
          if (was !== p) { u = GX.use(p); GX.tex(u.uFlow, 0, flow); was = p; }
          gl.viewport(x, 0, o.size[0], o.size[1]);
          gl.uniform4f(u.uAt, t + K.phase, seed, [20, 18, 16, 13, 11][lv], [0.94, 1.04, 1.16, 1.35, 1.55][lv]); gl.uniform4f(u.uFrame, ...o.box); gl.uniform2f(u.uDir, ...o.dir);
          if (u.uWind) { gl.uniform2f(u.uWind, s.wx, s.wy); gl.uniform2f(u.uTurnW, s.ax, s.ay); gl.uniform2f(u.uGone, s.gx, s.gy); gl.uniform4f(u.uReach, ...o.reach, o.bend); }
          GX.full(); o.slot = [x / ATLAS[0], 0, o.size[0] / ATLAS[0], o.size[1] / ATLAS[1]]; x += o.size[0]; s.view = o;
        }
      }
      any = false; const bursts = (b) => b.boom > 0.015 && b.boom < GX.BOOM_LIFE, room = Math.floor(cloud.w / Math.max(2, GX.scene.embers.filter(bursts).length));      // room for two side by side; more of them share it
      for (const b of GX.scene.embers) {
        b.cloud = null; if (!bursts(b)) continue;
        const o = burstAt(b), h = o.R * 1.36 + 0.25, n = Math.min(room, Math.round(clamp(2 * h * blast(b) * GX.view.px * [0.46, 0.40, 0.34, 0.27, 0.22][lv], 72, [384, 336, 288, 216, 176][lv])));
        if (!any) { GX.blend('none'); gl.bindFramebuffer(gl.FRAMEBUFFER, cloud.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); u = GX.use(P.cloud); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, puff.t); gl.uniform1i(u.uPuff, 0); any = true; }
        gl.viewport(cx, 0, n, n); gl.uniform4f(u.uB, o.t, b.seed || 0, o.R, o.hot); gl.uniform4f(u.uC, o.fuel, o.soot, o.shell, o.flat); gl.uniform2f(u.uHalf, h, h); gl.uniform4f(u.uX, ...o.lobes.x); gl.uniform4f(u.uY, ...o.lobes.y); gl.uniform4f(u.uZ, ...o.lobes.z); gl.uniform4f(u.uGrow, ...o.grow); gl.uniform1f(u.uRound, o.round); gl.uniform1i(u.uN, Math.round([26, 22, 18, 14, 12][lv] * (o.t < 0.11 ? 0.8 : 1))); GX.full();
        o.h = h; o.slot = [cx / cloud.w, 0, n / cloud.w, n / cloud.h]; b.cloud = o; cx += room;
      }
    },
    draw() {
      const now = GX.time + ahead, lv = GX.q.level, px = GX.view.px; let u;
      for (const b of GX.scene.embers) if (!b.under) ball(b);
      if (now - shedLast < 1.4) {
        u = GX.use(P.shed); gl.uniform4f(u.uAt, now, 0, 1, 0); front.fill(0); let k = 0; for (const o of GX.scene.orbs || []) if (k < 6 && o.z > -0.8) front.set([o.x, o.y, o.r, zoom(o)], 4 * k++); gl.uniform4fv(u.uFront, front); gl.uniform1f(u.uPx, px); gl.bindVertexArray(shedVao);
        if (shedTo > shedFrom) { gl.bindBuffer(gl.ARRAY_BUFFER, shedBuf); gl.bufferSubData(gl.ARRAY_BUFFER, shedFrom * 32, shed, shedFrom * 8, (shedTo - shedFrom) * 8); shedFrom = SHED; shedTo = 0; }
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SHED);
      }
      for (const b of GX.scene.embers) {
        const bt = b.boom, power = b.power === undefined ? 1 : b.power, seed = b.seed || 0; if (!(bt > 0 && bt < GX.BOOM_LIFE) || power <= 0) continue;
        const lobes = lobesOf(seed).a, r = blast(b); gl.bindVertexArray(vao);
        if (bt > 0.03) { const n = lv > 2 ? 8 : 11; u = GX.use(P.stream); GX.tex(u.uSoft, 3, soft); gl.uniform4f(u.uAt, now, 0, power, 0); gl.uniform4f(u.uBall, b.x, b.y, r, 0); gl.uniform4f(u.uB, bt, seed, 0, 0); gl.uniform4f(u.uLobe, ...lobes); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SEG * 2, n); }
        const a = lv > 2 ? 72 : 130, c = lv > 2 ? 30 : 54; u = GX.use(P.thrown); gl.uniform4f(u.uAt, now, a, power, 0); gl.uniform4f(u.uBall, b.x, b.y, r, 0); gl.uniform4f(u.uB, bt, seed, 0, 0); gl.uniform4f(u.uLobe, ...lobes); gl.uniform1f(u.uPx, px); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a + c);
      }
      gl.bindVertexArray(null);
    },
  });
})();

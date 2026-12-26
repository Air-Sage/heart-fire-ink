(function () {
  'use strict';
  const K = {
    sail: [-120, 208, -38, 67], sailFar: [40, 151],
    roll: [24, 11.7, 46, 25.3],         // everything in them is carried round on two circles: radius (units) and seconds of each; neighbours lag behind one another
    stream: 150, streamTime: 13,        // what is seen inside a bank streams along: how far (units) before it is caught again, and in how many seconds
    eat: 1.0, gaps: 0.6,                // how much their edges are eaten and grown; how readily gaps open in them
    shine: 1.0, inner: 0.40,            // how much the light behind them comes and goes; the glow deep in the clouds (faint: the gap is the light here, there is no second one)
    wisps: 1.0,                         // the threads torn off them
    edge: 2.6, through: 1.2,            // the light of the gap: on the sides that look at it; shining through where a bank is thin
    lamps: 1.3,                         // the light of the small fires on the lake, on their undersides (more than this and the low banks turn brown)
    tone: 0.55,                         // how much the painter's own tone for each part of the sky has to say
    wake: 3.0,                          // how many seconds after the still picture all this is under way
    sway: [8.5, 16.7, 4.2, 11.3, 4.4, 13.1, 2.0, 9.2],      // the breath of the view: sideways units and seconds, twice, then up and down
    creep: 13, creepTime: 46,           // the haze on the horizon: how far each part of it moves before it is caught again (units), and in how many seconds
    mist: 0.16, mistSpeed: 5.0,         // how much the mist at the horizon swells and thins; its drift, units a second
    glass: 1.0, steep: [0.028, 0.068],  // how much the lake is a true mirror of the sky; how steeply the swell and the ripples lean (tangent)
    deep: 1.0,                          // what comes up out of the water itself: next to nothing
    ripple: 0.20,                       // contrast of the fine ripples
    flow: 1.0,                          // how quick all the waves are
    swell: 0.52, swellViolet: 1.3,      // the long swells: how much they shade the water, how much of the sky's violet lies on their backs
    wind: 1.0, windEvery: 23,           // a breath of wind over the lake: how strong, and every how many seconds
    violet: 1.0,                        // the sky's violet in the patches of PATCHES
    glint: 1.0, lean: -0.03, open: 0.40, // brightness of the strokes; how far the water must lean toward us before one lights, and how much further until it is wide open
    more: 2.8,                          // how many more of them there are, for each one read off the reference
    dance: 1.15, star: 1.0,             // the light on the moving water itself in the lit places (LIGHTS); the stars
    halo: 1.0,
    bladeMirror: 0.024, orbMirror: 0.16, // the blade and the orbs in the water
    orbImage: 0.85, fireImage: 1.15,    // a ball of ink and a ball of fire in the water, when it is known how far out they are
    stretch: 1.12,                      // reflections are this much longer than what they mirror
    fireMirror: 0.80, fireReach: 34,    // the fire in the water: how bright, and how far down from the horizon it runs (a third is left there, units)
    pool: 0.62, kindle: 1.0, glow: 0.22, under: 0.17, dusk: 0.13,
    flare: 1.0, flareGlint: 1.0, flareSky: 1.0, cross: 0.95, burn: 0.32,
  };
  const CLUSTERS = [
    [124, 894, 36, 23, .116], [250, 896, 110, 22, .001], [80, 746, 60, 12, .012], [66, 812, 70, 12, .010],
    [668, 796, 50, 22, .056], [940, 760, 42, 21, .082], [1520, 775, 26, 18, .018], [1590, 843, 60, 12, .008], [1850, 975, 140, 38, .027],
  ];
  const PATCHES = [
    [545, 1042, 120, 42, 1.0], [1010, 985, 260, 38, .75], [940, 890, 120, 34, .55], [1010, 1108, 170, 22, .8], [1560, 1006, 90, 56, .7], [1880, 1040, 170, 60, .7], [640, 940, 160, 30, .3], [170, 812, 280, 60, .8],
  ];
  const CALM = [
    [215, 1020, 330, 85, .85], [1320, 768, 170, 50, .75], [1130, 838, 420, 46, .55], [1720, 1085, 330, 50, .30],
  ];
  const LIGHTS = [
    [124, 892, 58, 11, 1.15], [40, 902, 120, 17, .42], [250, 893, 190, 22, .20], [50, 812, 100, 6, .30], [80, 747, 46, 5, .60], [40, 752, 120, 9, .18], [664, 795, 48, 6, .85], [610, 792, 70, 8, .22],
    [940, 760, 46, 8, .85], [980, 758, 110, 8, .20], [1519, 775, 22, 4, .85], [1610, 843, 130, 12, .20], [1845, 968, 120, 13, .75], [1930, 992, 95, 22, .70], [1705, 944, 50, 5, .30], [60, 1106, 90, 18, .12],
  ];
  GX.sea = { clusters: CLUSTERS, patches: PATCHES, calm: CALM, lights: LIGHTS, knobs: K };

  const SHORE = 737, EDGE = 44;
  const SKY_AT = [[1.25, 6, 1 / 30], [2.0, 7, 1 / 30], [2.8, 8, 1 / 30], [3.6, 10, 1 / 30], [4.6, 12, 1 / 20]];
  const PLATE = `
  uniform sampler2D S;
  uniform vec4 kA,kB,kC,kD,kE;           // creep, creepTime, wisps, mist | ripple, violet, halo, mist speed | blade, orbs, stretch, ripple speed | sail (units), shine, fire, its reach | time for the light behind the clouds
  const float HZ=742.;
  vec3 pick(vec2 p){float x=mod((p.x+400.)/2800.,2.);return textureGrad(S,vec2(1.-abs(1.-x),p.y/1125.),vec2(uView.z/uRes.x/2800.,0.),vec2(0.,uView.w/uRes.y/1125.)).rgb;}      // past its edges the plate goes on mirrored
  vec3 plate(vec2 p){float o=smoothstep(1310.,1580.,abs(p.x-1000.));vec3 c=o<1.?pick(p):vec3(0.);if(o>0.)c=mix(c,pick(p+vec2(p.x<1000.?2400.:-2400.,0.)),o);return lin(c);}
  vec4 nz(vec2 p,float l){return textureLod(uNoise,p,l);}
  vec3 creeping(vec2 q,vec2 f){float p1=fract((uTime-4.)/kA.y+.5),p2=fract(p1+.5);return mix(plate(q-f*(p2-.5)),plate(q-f*(p1-.5)),1.-abs(1.-2.*p1));}
  vec2 creep(vec2 p){return (nz(p/1500.+vec2(.13,.4),2.).rg-.5)*3.2*kA.x;}
  float mist(vec2 p){float m=exp(-sq((p.y-722.)/(p.y<722.?46.:26.)));vec2 g=vec2(p.x+uTime*kB.w,p.y);
    float n=nz(g*vec2(1./900.,1./230.),1.).r*.65+nz(vec2(p.x-uTime*kB.w*.6,p.y)*vec2(1./430.,1./90.)+.5,1.).g*.35;return 1.+m*kA.w*(n-.5)*3.2;}`;
  const HALO = 'uniform vec4 uC[9];uniform float uCk[9];float halo(vec2 p){float g=0.;for(int i=0;i<9;i++){vec2 k=abs(p-uC[i].xy)/uC[i].zw;float r=length(k);g+=uCk[i]*(exp(-r*r)+.35*exp(-r*1.1));}return g;}';
  const NEAR = [
    [250, 120, 520, 170, .80], [240, 390, 330, 170, .85], [1000, 40, 420, 90, .60], [1330, 360, 190, 190, .95], [1420, 90, 190, 110, .75], [1740, 60, 300, 100, .70], [1650, 400, 190, 80, .62], [1920, 400, 170, 170, .85],
    [560, 330, 130, 110, .35], [860, 400, 170, 60, .55],
  ];
  const MADE = { x: -800, w: 3600, h: 760 };
  const MAKE = `in vec2 ref;in vec2 uv;out vec4 o;${PLATE}uniform sampler2D uL,uA;uniform float uWhich;uniform vec4 uN[${NEAR.length}];uniform float uNk[${NEAR.length}];
  vec2 on(vec2 p){float x=mod((p.x+400.)/2800.,2.);return vec2(1.-abs(1.-x),p.y/760.);}
  vec4 two(sampler2D s,vec2 p){float k=smoothstep(1310.,1580.,abs(p.x-1000.));vec4 c=textureLod(s,on(p),0.);if(k>0.)c=mix(c,textureLod(s,on(p+vec2(p.x<1000.?2400.:-2400.,0.)),0.),k);return c;}
  vec3 hash3(ivec2 p,int per,int s){p=((p%per)+per)%per;uvec3 q=uvec3(p.x+s*131,p.y+s*57,p.x*7+p.y*13+s)*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;n^=n>>15u;uvec3 r=uvec3(n,n*2654435769u,n*3266489917u);r^=r>>13u;r*=1274126177u;return vec3(r>>8u)/16777215.;}
  float dome(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float m=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 h=hash3(i+ivec2(x,y),per,s);vec2 d=vec2(x,y)+h.xy-f;m+=exp(-13.*(dot(d,d)*(.85+.35*h.z)+.60*h.z*h.z));}return sqrt(clamp(1.+log(m+1e-6)/13.,0.,1.));}      // (round as a ball is, with a sharp fold where two meet)
  float heaped(vec2 p){vec2 w=textureLod(uNoise,p,3.).rg-.5,w2=textureLod(uNoise,p*3.+.2,2.).gr-.5;p+=w*.060+w2*.016;
   float a=dome(p*5.,5,1),b=dome(p*11.,11,2),c=dome(p*23.,23,3),e=dome(p*47.,47,4);
   float soft=textureLod(uNoise,p*2.+w*.4,2.).r-.5;return clamp((.44*a+(.35+.65*a)*(.28*b+(.35+.65*b)*(.17*c+.09*e))+soft*.24-.235)*1.5,0.,1.2);}      // (and drawn a little out of shape, or they would be fruit)
  float tall(vec2 p,float l){return textureLod(uA,p,l).r;}
  float lightOf(vec2 p,vec2 to,float h,vec3 n,float open){float o=0.;for(int i=0;i<11;i++){float s=.0016*exp2(float(i)*.52);o=max(o,(tall(p+to*s,.6+float(i)*.46)-h)*.105/s);}return (1.-.80*smoothstep(.05,1.45,o))*(.24+.76*clamp(.30+.70*dot(n,vec3(to*.86,.51)),0.,1.))*open;}
  void main(){
   if(uWhich>2.5){float e=1./float(textureSize(uA,0).x),h=tall(uv,0.);vec2 d=vec2(e*1.5,0.);vec3 n=normalize(vec3((tall(uv-d,1.6)-tall(uv+d,1.6))*.105/(3.*e),(tall(uv-d.yx,1.6)-tall(uv+d.yx,1.6))*.105/(3.*e),1.));float open=clamp(.66+(tall(uv,1.)-tall(uv,4.))*1.0+(h-tall(uv,6.))*.60,.2,1.);
    o=vec4(lightOf(uv,vec2(1.,0.),h,n,open),lightOf(uv,vec2(-1.,0.),h,n,open),lightOf(uv,vec2(0.,-1.),h,n,open),h);return;}
   if(uWhich>1.5){o=vec4(heaped(uv),0.,0.,1.);return;}
   vec3 l=lin(two(uL,ref).rgb);
   if(uWhich<.5){float a=clamp(two(uA,ref).g*1.02-.01,0.,1.);o=vec4(max(plate(ref)-(1.-a)*l,vec3(0.)),a);}      // the clouds: their colour times how much they cover, and that
   else{float s=.02,v=.02*.6;for(int i=0;i<${NEAR.length};i++){vec2 k=(ref-uN[i].xy)/uN[i].zw;float w=exp(-dot(k,k));s+=w;v+=w*uNk[i];}o=vec4(l,mix(v/s,1.,smoothstep(420.,600.,ref.y)));}}      // the light, and how near the clouds are
  `;
  const AIR = `
  uniform sampler2D uBank,uFar;           // the clouds and the light, as MAKE left them
  uniform vec4 uGo;                       // how far the clouds have sailed, and the light; seconds since the picture stood as in the reference; how far all is under way
  vec2 made(vec2 p){return vec2((p.x-(${MADE.x}.))/${MADE.w}.,1.-p.y/${MADE.h}.);}
  float over(float y){return (.24+.76*(1.-smoothstep(90.,600.,y)))*(1.-smoothstep(560.,706.,y));}      // what is overhead passes quickly, what is low is far away
  `;
  const FAR = `in vec2 ref;out vec4 o;${AIR}
  uniform float kS;uniform vec4 uIn[2];                 // the light's coming and going; the glow deep in the clouds: x, y, how wide, how bright
  void main(){
   float t=uGo.z,live=uGo.w,k=over(ref.y);vec2 g=ref+vec2(uGo.y*k,0.);
   vec2 d=(textureLod(uNoise,g/1500.+vec2(.0036,-.0027)*t,3.).rg-.5)*vec2(150.,90.)*k*live;
   vec4 c=textureLod(uFar,made(g+d),.5+4.2*live*(1.-smoothstep(150.,330.,ref.y)));float l=lum(c.rgb),lit=smoothstep(.055,.20,l);
   float b=textureLod(uNoise,g/1900.+vec2(.0058,-.0031)*t,3.).g-.5,e=textureLod(uNoise,g/830.+vec2(-.0092,.0043)*t+.4,2.).r-.5;
   float th=textureLod(uNoise,(g+d*1.5)/vec2(1500.,560.)+vec2(.0070,.0012)*t+.2,1.5).a-.42;      // thin cloud drawn across the light
   c.rgb*=1.+live*k*kS*(.55+.45*lit)*clamp(b*2.3+e*1.5-max(th,0.)*1.2*lit+.07,-.42,.50);
   vec2 bg=g+d*.9+vec2(0.,(g.x-1000.)*.05);float band=textureLod(uNoise,bg/vec2(2700.,430.)+vec2(.0040,.0009)*t,.6).r*.62+textureLod(uNoise,(bg+vec2(0.,b*70.))/vec2(1500.,230.)-vec2(.0025,.0013)*t+.3,.6).g*.38;c.rgb*=1.+live*kS*(.35+.65*lit)*clamp((band-.5)*2.6,-.26,.55);      // thin layers of cloud, one over the other, seen from the side
   c.rgb*=1.+live*kS*.42*smoothstep(.13,.32,l)*(1.+b*2.);                                   // where it is lightest it burns up most
   for(int i=0;i<2;i++){if(uIn[i].w<=0.)continue;vec2 q=(ref-uIn[i].xy)/uIn[i].z*vec2(.8,1.25);float r=dot(q,q);c.rgb+=uIn[i].w*(exp(-r*1.1)+.6*exp(-r*5.))*(.45+1.5*max(0.,.5+e*1.6-b))*vec3(.115,.066,.078);}
   o=vec4(c.rgb,textureLod(uFar,made(ref+vec2(uGo.x*k,0.)),0.).a);}`;
  const HEAP = `
  uniform sampler2D uHeap;uniform float uGrain;      // how many units a dot of the picture painted here takes, against a dot of the sheet when that covers one unit
  const mat2 TURN=mat2(.829,.559,-.559,.829),TWIST=mat2(.469,-.883,.883,.469);
  float lit(vec4 l,vec2 s){vec2 a=max(s,0.),b=max(-s,0.);return (l.r*a.x+l.g*b.x+l.b*b.y+max(.62*(l.r+l.g)+.16-l.b*.85,0.)*a.y)/(a.x+a.y+b.x+b.y+.001);}
  vec4 heap(vec2 p,float s,vec2 go,vec2 at){vec2 t=TURN*at,w=TWIST*at;
   vec4 a=textureLod(uHeap,(p-go)/s,log2(uGrain/s)),b=textureLod(uHeap,TURN*(p-go*1.5)/(s*.41)+.31,log2(uGrain/s/.41)),c=textureLod(uHeap,TWIST*(p-go*1.9)/(s*.15)+.67,log2(uGrain/s/.15));
   return vec4(a.a*.56+b.a*.29+c.a*.15,lit(a,at)*.50+lit(b,t)*.32+lit(c,w)*.18,lit(a,vec2(0.,-1.))*.50+lit(b,vec2(.559,-.829))*.32+lit(c,vec2(-.883,-.469))*.18,lit(a,vec2(0.,1.))*.5+lit(b,vec2(-.559,.829))*.5);}
  float heapAt(vec2 p,float s,vec2 go,float lod){return textureLod(uHeap,(p-go)/s,lod).a;}
  float grow(float h){h-=.50;return h<0.?h:.26*(1.-exp(-h/.26));}`;
  const SHORES = `
  float veil(vec2 p,float top,float high,vec2 s,vec2 go){float n=nz((p-go*uTime)/s,1.2).r*.62+nz((p-go*uTime*1.6)/(s*vec2(.42,.36))+.37,1.4).g*.38;return smoothstep(0.,1.,(p.y-top-(n-.5)*high*-3.6)/high);}
  vec3 warm(vec2 p,vec2 at,float k){float d=FALL/(at.y-HOR);return lampOn(place(p,d),vec3(0.,1.,0.),1.,at,k);}
  vec3 shore(vec2 p,float live){
   vec3 c=creeping(p,creep(p)*.15)*mist(p);if(live<.004)return c;
   vec3 w=warm(p,vec2(124.,894.),.085)+warm(p,vec2(668.,796.),.120)+warm(p,vec2(940.,762.),.300)+warm(p,vec2(1520.,776.),.110)+warm(p,vec2(1850.,972.),.075);
   w/=1.+w.r*5.;vec3 sky=vec3(.076,.0605,.0575);      // (the air about a fire glows, it does not become a second one)
   float a=veil(p,650.,56.,vec2(2600.,900.),vec2(5.,0.)),e=veil(p,704.,46.,vec2(1300.,700.),vec2(17.,.2));
   vec2 u=(p-vec2(-8.,.2)*uTime)*vec2(1.,1.7);vec4 h=textureLod(uHeap,u/1150.+.13,3.1),h2=textureLod(uHeap,TURN*u/520.+.4,2.9);float tall_=h.a*.62+h2.a*.38;
   float b=smoothstep(-.25,1.25,(p.y-704.-(nz(vec2(p.x/1500.-uTime*.004,.6),2.).r-.5)*-120.)/30.+(tall_-.5)*3.2);
   float back=lit(h,vec2(0.,-1.))*.6+lit(h2,vec2(.559,-.829))*.4;
   vec3 m=vec3(.030,.0285,.0265);w*=vec3(.36,.35,.38);m=mix(m,sky*.62+w*.60,a*.72);m=mix(m,sky*(.50+1.30*back*back)+w*(.55+.8*(1.-back)),b*.85);m=mix(m,sky*.84+w*1.05,e*.30);
   m=mix(m,c*mix(.80,.60+1.05*back*back+.20*tall_,b),.60);return mix(c,m,live);}`;      // (the reference has its own light in the mist, warm at the left: the rolls stand in it)
  const SKY = `in vec2 ref;out vec4 o;${PLATE}${HALO}${AIR}${GX.LIGHT}${HEAP}${SHORES}
  uniform vec4 uTurn;                     // cosine and sine of the two circles
  uniform vec4 kR;                        // their radii | streaming: how far, how long
  uniform vec4 kQ;                        // eat, gaps, (free), threads
  uniform vec4 kS;                        // the light of the gap on an edge, through an edge, that of the lamps, how much of the painter's own tone stays
  uniform float uFine;                    // how coarse a copy of the clouds is fine enough here; an edge is never harder than such dots can show
  vec4 painted(vec2 q,vec2 f,float ph,vec4 c0,vec4 wide){
   vec4 c1=textureLod(uBank,made(q-f*(ph-.5)),uFine),c2=textureLod(uBank,made(q-f*(fract(ph+.5)-.5)),uFine),c=mix(c2,c1,1.-abs(1.-2.*ph));
   vec4 hue=textureLod(uBank,made(q),7.);vec3 dark=hue.rgb*(lum(wide.rgb)/max(wide.a,.05)/max(lum(hue.rgb),1e-4)),n=mix(dark,c.rgb/max(c.a,.01),smoothstep(.10,.55,c.a));      // (where a cloud is thin its colour is not to be trusted)
   if(uGo.z==0.)n=c0.a>.01?c0.rgb/c0.a:dark;return vec4(n*c0.a,c0.a);}
  vec3 cloud(vec2 p,vec4 h,float T,float deep,float d,vec3 tone,vec3 glow,float through,vec3 low,vec3 near){
   vec3 k=mix(h.yzw,vec3(.34,.37,.30),1.-(1.-deep*.72)*mix(.62,1.,smoothstep(.015,.085,lum(glow))));      // (far from the open light all is soft)
   vec3 c=mix(NIGHT,OVER,k.y*(.50+1.35*k.y))*.60;c=mix(c,tone*clamp(lum(c)/.0255,.22,2.8),kS.w);
   c+=low*k.z+near*(.35+.65*k.y);
   c+=glow*through*(kS.x*k.x*k.x+kS.y*k.x*exp(-max(T,0.)*7.));      // (an edge that looks away from the light has none of it: a line all round would be a drawn one)
   return air(c,p,d);}
  void main(){
   float y=ref.y,t=uGo.z,live=uGo.w,k=over(y),up=1.-smoothstep(400.,560.,y);vec2 g=ref+vec2(uGo.x*k,0.);
   float a1=1.7*sin(g.x*.0027+.7+.8*sin(g.y*.0036+1.))+g.x*.0011-g.y*.0019,a2=1.6*sin(g.y*.0031-1.1+1.1*sin(g.x*.0019+2.))-g.x*.0015;
   vec2 e1=vec2(cos(a1),sin(a1)),e2=vec2(cos(a2),sin(a2));
   vec2 w=(kR.x*((uTurn.x-1.)*e1+uTurn.y*vec2(-e1.y,e1.x))+kR.y*((uTurn.z-1.)*e2-uTurn.w*vec2(-e2.y,e2.x)))*vec2(1.,.75)*k,q=g+w;
   vec4 c0=textureLod(uBank,made(q),uFine),wide=textureLod(uBank,made(q),5.),old=vec4(0.);
   if(live<.95){vec2 f=vec2(.70+.55*e2.x,.62*e1.y+.35*e2.y)*kR.z*k;float ph=fract(t/kR.w+.5+live*(nz(g/2600.+.17,4.).g-.5)*1.9);old=painted(q,f,ph,c0,wide);}
   vec4 v=vec4(0.);
   if(live>.004){
    vec4 far=textureLod(uFar,made(q),4.5);float o0=lum(far.rgb)*(1.-.8*wide.a),ox=lum(textureLod(uFar,made(q+vec2(150.,0.)),5.).rgb)*(1.-.8*textureLod(uBank,made(q+vec2(150.,0.)),5.).a),oy=lum(textureLod(uFar,made(q+vec2(0.,-130.)),5.).rgb)*(1.-.8*textureLod(uBank,made(q+vec2(0.,-130.)),5.).a),
     ol=lum(textureLod(uFar,made(q-vec2(150.,0.)),5.).rgb)*(1.-.8*textureLod(uBank,made(q-vec2(150.,0.)),5.).a);
    vec2 s=vec2(ox-ol,-(oy-o0)*1.6-.004);vec3 side=vec3(s/(length(s)+.012),max(max(ox,ol),max(oy,o0)));
    vec3 glow=mix(vec3(.80,.55,.52),far.rgb/max(lum(far.rgb),1e-3),.7)*side.z;float crisp=smoothstep(.02,.10,side.z);
    vec4 broad=textureLod(uBank,made(q),5.5);vec3 tone=broad.rgb/max(broad.a,.05);tone=mix(lum(tone)*mix(vec3(1.24,.945,.90),vec3(1.07,.985,.93),smoothstep(300.,520.,y)),tone,mix(.25,.45,smoothstep(200.,450.,y)));tone=max(tone-airAt(ref)*.24,tone*.30)/.76;
    vec3 low=lampsOn(place(ref,1.5),vec3(0.,.86,-.5),.6)*kS.z,near=firesOn(place(ref,1.4),vec3(0.,0.,-1.),1.);      // (a fire passes before the nearest of them)
    vec2 m=(g+w*.8)*vec2(1.,1.12);float slow=nz(g/2700.+vec2(.0023,-.0016)*t+.6,3.).g-.5;
    vec2 go=vec2(9.,-2.2)*t;vec4 h=heap(m,1500.,go,side.xy);float nearer=textureLod(uFar,made(q),3.).a;
    float cover=mix(textureLod(uBank,made(q+(h.x-.5)*vec2(side.x,-.6)*-60.),3.4).a,wide.a,.5);
    float F=(cover-.61)*2.8-kQ.y*4.*max(-.05-slow,0.),T=max(F+.05+grow(h.x)*3.8*kQ.x,F*2.6-1.75+(h.x-.50)*1.4);
    vec2 mt=m+vec2(0.,h.x*90.+(m.x-1000.)*.05);float th=nz(mt/vec2(3100.,620.)+vec2(.0052,.0007)*t,uFine+1.4).r*.66+nz(mt/vec2(1500.,270.)-vec2(.0031,.0011)*t+.4,uFine+1.4).g*.34;
    float a=smoothstep(0.,mix(.75,.11+.20*max(uFine,0.),crisp),T)*mix(.62,1.,smoothstep(40.,330.,y));      // (overhead we look up through a thin deck, not into a bank)
    float shade=heapAt(m+side.xy*80.,1500.,go,5.),through=exp(-max(F+(shade-.5)*1.4,0.)*1.5);
    vec3 c=cloud(ref,h,T,smoothstep(.6,2.2,T)*.8,2.0-.9*nearer,tone,glow,through,low,near);
    float sh=kQ.w*smoothstep(.46,.74,th)*(.26+.36*smoothstep(0.,.5,wide.a))*(1.-a);
    v=vec4(c*a+air(tone*.85+glow*.36,ref,1.9)*sh,a+sh);
    float lx=nz(vec2(g.x/3300.+t*.0016,.37),2.5).r-.5,sky1=500.-330.*lx;
    vec2 go1=vec2(-7.,-3.5)*t+vec2(311.,77.);float F1=(y-sky1)/75.+(wide.a-1.)*3.;
    if(F1>-2.4){vec4 h1=heap(m,1150.,go1,side.xy);float T1=max(F1+.05+grow(h1.x)*3.7,F1*2.6-1.1),a1_=smoothstep(0.,mix(.55,.13+.20*max(uFine,0.),crisp),T1);
     vec3 c1=cloud(ref,h1,T1,smoothstep(.2,2.6,F1),1.55,tone,glow,exp(-max(F1,0.)*1.1),low,near);v=mix(v,vec4(c1,1.),a1_*.96);}
    float ax=abs(ref.x-1040.)/1000.,ly=nz(vec2(g.x/2100.-t*.0030,.81),2.5).g-.5,sky2=700.-430.*smoothstep(.40,1.10,ax)-300.*ly;
    vec2 go2=vec2(13.,-5.)*t+vec2(77.,540.);float F2=(y-sky2)/95.;
    if(F2>-2.4){vec4 h2=heap(m,1350.,go2,side.xy);float T2=max(F2+.05+grow(h2.x)*3.7,F2*2.6-1.1),a2_=smoothstep(0.,mix(.40,.10+.20*max(uFine,0.),crisp),T2);
     vec3 c2=cloud(ref,h2,T2,smoothstep(.3,3.,F2),1.10+.45*smoothstep(sky2+60.,sky2+330.,y),tone*.70,glow,exp(-max(F2,0.)*1.1),low,near);v=mix(v,vec4(c2,1.),a2_*.96);}
   }
   v=mix(old,v,1.-(1.-live)*(1.-live));float a=v.a;vec3 vv=v.rgb;      // (the painted ones go first: two pictures of clouds one over the other are no clouds)
   float sho=smoothstep(mix(664.,600.,live),712.,y);vec3 low=sho>0.?shore(ref,live):vec3(0.);
   vv=mix(vv*mist(ref),low,sho);a=mix(a,1.,sho);
   o=vec4(vv+kB.z*halo(ref)*vec3(1.,.30,.12),a);}`;
  const WAKE = `
  uniform vec4 uW;                       // how far it is awake, how strong the flare is, seconds since that began, and above which x
  uniform vec4 uBr;                      // the breath of the lit places, which have three rhythms among them, and that of the horizon
  uniform vec4 uGain;                    // on the water: run, flare | on the strokes: run, flare
  uniform vec2 uRun;                     // how long the flare is under way, how long a place burns
  uniform sampler2D uPool;uniform vec4 uPoolAt;      // the warm water about the lit places, a colour for each rhythm
  float pool(vec2 p){p=(p-uPoolAt.xy)/uPoolAt.zw;return dot(textureLod(uPool,vec2(p.x,1.-p.y),0.).rgb,uBr.xyz);}
  float flare(vec2 p){float k=220./(max(p.y-742.,0.)+60.),d=length(vec2((p.x-uW.w)*sqrt(k),700.*(k-1.))),a=uW.z-uRun.x*pow(min(d/3600.,1.2),.85);
    return uW.y*(.42*smoothstep(-.03,.10,a)*exp(-max(a,0.)/uRun.y)+1.25*exp(-sq((a-.02)/(a<.02?.030:.065))));}`;
  const GLOW = `
  vec3 ember(vec3 c,float I){return c*(1.-min(I,.25)*vec3(.4,1.4,2.2))+I*vec3(1.,.27+.24*I,.085+.06*I);}      // laid on a colour: it reddens what it does not outshine, but only a little, for the grey and the violet of the mist must stay
  float glow(vec2 p,float h,float l,vec4 s,float near,out float n){
   vec2 g=vec2(p.x+uTime*3.,p.y);n=textureLod(uNoise,g*vec2(1./1500.,1./520.),1.5).r-.5;float m=textureLod(uNoise,g*vec2(1./620.,1./210.)+.37,1.).g-.5;
   float I=(s.x*exp(-h/(34.+50.*max(0.,.35+n*1.6)))*.124+s.w*near*exp(-h/80.)*.25)*sq(max(0.,.92+n*.9+m*.5))*(.40+l*18.);return I*1.18/(1.+1.7*I);}`;      // (it stays an ember's red gold, however strong)
  const LAY = `in vec2 ref;out vec4 o;uniform sampler2D uC,uF,uFar;uniform vec4 uAt;uniform vec4 uW;uniform vec4 uSky;uniform float uWide;      // uSky: the glow, the light from below, the dusk overhead, the flare on the clouds; 1/half its width
  uniform vec4 uSway;                    // the sway of the view | how far clouds and light have sailed on since they were painted
  uniform sampler2D uDr,uDm;uniform vec4 uDb;uniform vec4 uDk;      // the dragon's two pictures (js/dragon.js), the box they cover | how much of it there is, how far it is cloud again, how soft it is seen deep in a bank (levels), how far it has woken
  ${GLOW}
  vec2 on(vec2 p){p=(p-uAt.xy)/uAt.zw;return vec2(p.x,1.-p.y);}
  float over(float y){return (.24+.76*(1.-smoothstep(90.,600.,y)))*(1.-smoothstep(560.,706.,y));}
  vec4 bank(vec2 p){return texture(uC,p);}
  float seen(vec2 p){vec4 b=texture(uC,p);return lum(texture(uF,p).rgb)*(1.-b.a)+lum(b.rgb);}
  void main(){
   float k=over(ref.y);vec2 u=1./uAt.zw,pc=on(ref+(uSway.xy*.95+vec2(uSway.z,0.))*k),pf=on(ref+(uSway.xy*.22+vec2(uSway.w,0.))*k);
   vec4 b=bank(pc),f=texture(uF,pf);vec3 c;
   vec2 q=(ref+uSway.xy*.5*k-uDb.xy)/uDb.zw;
   if(uDk.x>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec2 at=vec2(q.x,1.-q.y);float left=uDk.x;if(uDk.y>0.){vec4 w=textureLod(uNoise,ref*.0021+.15,2.),v=textureLod(uNoise,ref*.0052+.6,2.);at+=((w.rg-.5)*vec2(120.,90.)+(v.rg-.5)*28.)*uDk.y/uDb.zw;left*=1.-smoothstep(0.,.96,uDk.y*(.55+.45*uDk.y)+(textureLod(uNoise,ref*.0011+.4,3.).b-.5)*2.*uDk.y*(1.-uDk.y));}
    vec4 d=textureLod(uDr,at,3.);vec2 m=textureLod(uDm,at,3.).rg,e=smoothstep(vec2(0.),vec2(.03),min(q,1.-q));float whole=left*e.x*e.y,deep=d.a>.004?m.r/d.a:.93,old=uDk.w<1.?textureLod(uDm,vec2(q.x,1.-q.y),0.).g*e.x*e.y*uDk.x:0.;
    float front=smoothstep(deep-.16,deep+.16,f.a),thick=b.a;
     if(d.a>.004&&thick>.01){float g=0.;for(int i=0;i<6;i++){float w=float(i)*1.0472+.4;g+=textureLod(uC,pc+vec2(cos(w),sin(w))*u*((i&1)==0?62.:30.),0.).a;}thick=min(thick,smoothstep(.22,1.,g/6.));}
     float af=thick*front,ab=(b.a-af)/max(1.-af,1e-3);vec3 n=b.rgb/max(b.a,1e-3);
    float soft=max(uDk.z*smoothstep(.10,.75,af),min(uDk.z+.6,4.)*smoothstep(0.,.62,uDk.y));      // (and as it gathers out of cloud, or goes back into it, it comes out of the soft into the sharp)
    if(soft>.02){vec2 w=exp2(soft)*.75/vec2(textureSize(uDr,0));d=.25*(textureLod(uDr,at+w,soft)+textureLod(uDr,at-w,soft)+textureLod(uDr,at+vec2(w.x,-w.y),soft)+textureLod(uDr,at+vec2(-w.x,w.y),soft));}else d=textureLod(uDr,at,0.);d*=whole;
    c=mix(f.rgb,n,ab);
    if(old>0.){vec3 near=textureLod(uFar,vec2((ref.x-(${MADE.x}.))/${MADE.w}.,1.-ref.y/${MADE.h}.),5.).rgb;c*=1.-.30*old*ab;c=mix(c,mix(mix(vec3(.0385,.0290,.0285),vec3(.0125,.0098,.0112),uDk.w),near*.62,mix(.10,.05,uDk.w)+.014),old);}
    c=c*(1.-d.a)+mix(d.rgb,vec3(.021,.0170,.0185)*d.a,max(.45*smoothstep(.05,.60,af),smoothstep(.05,.60,uDk.x-left)));      // awake it has its own light on it; what goes into a cloud, or becomes one, loses its lines first and is a dark shape, then that is gone too
    c=mix(c,n,min(af*1.12,1.));
   }else c=f.rgb*(1.-b.a)+b.rgb;
   if(uW.x+uW.y>0.){
    float h=max(742.-ref.y,0.),l=lum(c);
    float b=seen(pc+vec2(30.,-min(h,20.))*u)+seen(pc-vec2(30.,min(h,52.))*u);
    float belly=smoothstep(-.10,.50,(b*.5-l)/(l+.010));
    float x=(ref.x-uW.w)*uWide,near=exp(-x*x),n,I=glow(ref,h,mix(l,(l+b)/3.,smoothstep(0.,16.,h)),uSky,near,n);
    I+=(uSky.y*exp(-h/170.)*.150+uSky.w*near*.38*exp(-h/290.))*(1.-exp(-h/45.))*(.14+belly)*max(0.,1.+n*1.4)*(.45+l*9.);
    c=ember(c*(1.-uSky.z*smoothstep(260.,720.,h)),I);
   }
   o=vec4(c,1.);}`;
  const STILL = `in vec2 ref;out vec4 o;uniform vec4 uP[8];uniform float uPk[8];uniform vec4 uQ[4];uniform float uQk[4];uniform vec4 uL[16];uniform float uLk[16];${HALO}
  void main(){
   float v=0.;for(int i=0;i<8;i++){vec2 k=(ref-uP[i].xy)/uP[i].zw;v+=uPk[i]*exp(-dot(k,k));}
   float calm=1.;for(int i=0;i<4;i++){vec2 k=(ref-uQ[i].xy)/uQ[i].zw;calm*=1.-uQk[i]*exp(-dot(k,k)*dot(k,k));}
   float l=0.;for(int i=0;i<16;i++){vec2 k=(ref-uL[i].xy)/uL[i].zw;l+=uLk[i]*exp(-dot(k,k));}
   o=vec4(v,calm,halo(ref),l);}`;
  const POOL = `in vec2 ref;out vec4 o;uniform vec4 uC[9];uniform float uCk[9];
  void main(){vec3 s=vec3(0.);for(int i=0;i<9;i++){vec2 k=(ref-uC[i].xy)/(uC[i].zw*vec2(2.7,1.7)+vec2(40.,12.));float r=dot(k,k),a=sqrt(uCk[i])*(.65*exp(-r*1.6)+.35*exp(-sqrt(r)*1.5));if(i%3==0)s.r+=a;else if(i%3==1)s.g+=a;else s.b+=a;}o=vec4(s,1.);}`;
  const WATER = `
  uniform vec4 uSea;                     // how far everything has set out from the measured picture, 0 to 1 (0 at four seconds) | the wind | the same for what comes in place of the measured lights | how high the swell goes
  uniform vec4 uStir[4];uniform int uStirN;      // where a ball has just broken out of the lake or fallen into it: x, y, how far its first wave has run, how high that is
  vec2 lake(vec2 p,out float D){D=max(p.y-742.,0.)+5.;return vec2((p.x-1000.)/D,383./D);}
  vec3 swell(vec2 q,float D,float t,vec4 g){
   float far=D*D*.0164;vec3 s=vec3(0.);vec2 b=(g.rg-.5)*vec2(9.,1.);
   #define SWELL(X,Z,W,P,A) {float w=smoothstep(2.,7.,far/Z)*A,p=X*q.x+Z*q.y+W*t+P+b.x,e=exp(sin(p)-1.)*w;float c=cos(p)*e;s+=vec3(c*1.6,c*X/Z*4.,e-.45*w);}
   SWELL(1.2,5.8,.76,1.0,.55) SWELL(3.8,18.1,1.35,.6,.60) SWELL(-7.1,29.,1.72,2.9,.42) SWELL(12.5,51.5,2.32,4.4,.34) SWELL(-9.,104.4,3.21,1.7,.26)
   return s*(1.+b.y*1.3)*uSea.w;}
  vec3 stirred(vec2 p){vec3 s=vec3(0.);for(int i=0;i<4;i++){if(i>=uStirN)break;vec4 w=uStir[i];vec2 k=(p-w.xy)*vec2(1.,2.7);float d=length(k)+1.,x=(d-w.z)/(16.+.10*w.z),h=w.w*(exp(-x*x)-.8*exp(-sq(x+1.7))+.5*exp(-sq(x+3.4)));s+=h*vec3(k.y/d,k.x/d,1.);}return s;}
  vec4 field(vec2 q,float t){return textureLod(uNoise,q*vec2(.075,.17)+vec2(t*.0045,t*.0075),1.5);}
  float two(vec2 q,float l,float m,float lod){float v=exp2(l*.5);vec2 u=q*vec2(.036*v,.04545*v*v)+l*vec2(.37,.61);
   return (textureLod(uNoise,u+vec2(m*.30,m),lod).b+textureLod(uNoise,u*vec2(.83,1.07)+vec2(.31-m*.42,.47+m*.55),lod).b-1.)*2.6;}
  float finest(float D){return log2(D*D/383./max(1.9+.0115*D,2.1*uView.w/uRes.y));}
  vec2 ripples(vec2 q,float D,float t){
   float n=finest(D),l=floor(n),f=n-l,v=t*.0080*exp2(l*.5);
   float a=two(q,l,v,1.7),b=two(q,l+1.,v*1.414,2.2),c=two(q,l+2.,v*2.,3.);
   return vec2(mix(a,b,f)*(1.+.8*f*(1.-f)),mix(b,c,f)*(1.+.8*f*(1.-f)));}
  float wind(vec2 q,float t){return uSea.y>0.?uSea.y*smoothstep(.50,.64,textureLod(uNoise,q*vec2(.060,.085)+vec2(t*.022,t*.036),1.).r):0.;}
  float shiver(vec2 q,float D,float t){float n=finest(D)+.6,l=floor(n),f=n-l,m=t*.16;return mix(two(q+.13,l,m,2.),two(q+.13,l+1.,m,2.4),f)*(1.+.8*f*(1.-f));}
  vec3 spot(vec2 q,float D,float t){float l=floor(finest(D)+.5),v=t*.0080*exp2(l*.5);return vec3(two(q,l,v,1.7),two(q,l+1.,v*1.414,2.2),two(q+.13,l+1.,t*.16,2.));}
  float toward(vec3 sw,vec2 r,float s){return .24*sw.x+.36*r.x+.26*r.y+.60*s;}`;
  GX.sea.water = WATER;                    // js/ember.js lays the light of its balls on the same ripples
  const SEA = `in vec2 ref;out vec4 o;${PLATE}${GX.LIGHT}${HEAP}${SHORES}${WAKE}${WATER}uniform vec4 uSky;uniform float uWide;${GLOW}
  uniform vec3 kF;                       // how much the swell shades the water, how much of the sky's violet lies on its backs, the light that dances in the lit places
  uniform sampler2D uStill;uniform vec4 uAt;uniform vec4 uF[4];uniform float uFm[4];uniform float uOm[8];uniform int uFn;
  uniform sampler2D uGlass;uniform vec4 uGlassAt;uniform vec4 kM;      // the sky as it is now, small, and the place it covers | how far the lake is a mirror (0 in the still picture, 1), how steep the swell is, how steep the ripples, how deep the water is black      // uFm: how far below the horizon each is mirrored; -1 for one whose depth is not told
  vec3 image(vec4 b,float m,float ty,float tx,float D){float over=max((m-b.y+HZ)*.5,0.),foot=m-over,part=over/max(m,1.);
   vec2 k=vec2(ref.x+(3.*D+1500.)*tx*max(part,.45)-b.x,      // (sideways the ripples tear it even where it is near the water: a smooth side would look like a pillar)
    D+3000.*ty*part-m)/(b.z*vec2(1.,1.08));return vec3(length(k),smoothstep(foot-30.,foot+24.,D),part);}
  vec3 glassAt(float x,float e,float lod){vec2 p=(vec2(x,HZ-e)-uGlassAt.xy)/uGlassAt.zw;return textureLod(uGlass,vec2(p.x,1.-p.y),lod).rgb;}
  void main(){
   float t=uTime,T=t*kC.w,y=ref.y,d=y-HZ,sea=smoothstep(-5.,5.,d),D=max(d,0.),Dl;
   vec2 q=lake(ref,Dl);vec4 g=field(q,T);vec3 sw=swell(q,Dl,T,g);if(uStirN>0)sw+=stirred(ref);vec2 r=ripples(q+vec2(0.,sw.z*.012),Dl,T)*(1.+.35*sw.x);
   float gust=wind(q,T)*smoothstep(26.,8.,q.y),rip=r.x*(1.-.35*gust),glit=clamp(r.y*(1.+.35*gust),-1.,1.);
   float slow=min(1.,D/110.);vec2 sp=(ref+vec2(sw.y*30.,sw.z*9.)*slow-uAt.xy)/uAt.zw;vec4 st=texture(uStill,vec2(sp.x,1.-sp.y));
   float lines=max(smoothstep(.22,.72,rip),.7*smoothstep(.24,.72,glit));
   float rough=max(smoothstep(.36,.62,g.g),gust);                                                              // calm water here, ruffled there
   float fg=uFn>0?smoothstep(.05,.80,.75*rip+.45*glit+.35*sw.x):0.;
   float gap=mix(smoothstep(.36,.66,nz(q*vec2(.34,.90)+vec2(T*.005,T*.013),1.).g),1.,.6*gust);
   rip*=st.g*mix(mix(.45,.22,kM.x),mix(1.15,1.25,kM.x),gap);lines*=st.g*mix(.25,1.25,gap);
   vec2 p=ref+vec2(rip*22.+sw.y*16.,rip*4.+sw.x*3.)*smoothstep(0.,60.,D);
   vec3 c=sea<1.?creeping(p,creep(ref)*.15*(1.-sea)):plate(p);
   if(y<810.)c*=mist(ref);
   vec3 air_=c;if(y<HZ+90.&&kM.x>.004)air_=shore(vec2(ref.x,min(y,HZ+4.)),kM.x);if(sea<1.)c=air_;
   if(y<900.&&uW.x+uW.y>0.){float x=(ref.x-uW.w)*uWide,n;c=ember(c,glow(ref,D*2.4,lum(c),uSky,exp(-x*x),n));}
   float far=exp(-D/42.);
   float back=lines*(.35+.65*rough),melt=smoothstep(3.,34.,D);                                                      // (right under the horizon the mist lies on them: a row of dark dashes there would draw its edge)
   vec3 w=vec3(0.),old=vec3(0.);
   if(kM.x<.995){
   w=c*(1.+kB.x*((back-.12)*.6+rip*.5*(1.-.5*smoothstep(120.,330.,D)))*(1.-.35*far)*melt)+kB.x*back*melt*vec3(.0150,.0098,.0098);
   w+=kB.y*st.r*lines*vec3(.0100,.0062,.0070);
   float up=max(-sw.x,0.),down=max(sw.x,0.),wide=.45+.55*st.g;
   w*=1.+kF.x*wide*(up*.9-down*.75)-.34*gust;
   w+=kF.y*up*(.25+.75*lines+.35*max(rip,0.))*(.22+st.r)*wide*vec3(.0076,.0046,.0058);
   old=w;}
   float ty=kM.y*sw.x+kM.z*(rip*.66+glit*.34*st.g*mix(.25,1.2,gap))*mix(.22,1.,smoothstep(6.,150.,D)),tx=kM.y*sw.y+kM.z*.5*rip,cosi=clamp(D/1500.+ty,0.,1.),k1=1.-cosi,k2=k1*k1,F=.02+.98*k2*k2*k1;
   if(kM.x>.004){
    float e=D+3000.*ty;e=.5*(e+sqrt(e*e+900.));float x=ref.x+3.*D*tx;
    vec3 m=glassAt(x,e,1.2)*.62+glassAt(x,e*1.30+16.,2.4)*.22+glassAt(x,e*.66+4.,2.4)*.16;
    F*=mix(.70,1.,smoothstep(0.,130.,D))*(1.-.30*gust);      // (far out the waves hide each other's backs)
    float ml=lum(m);m*=mix(vec3(1.),mix(vec3(.50,.65,.64),vec3(.70,.62,.68),smoothstep(.050,.095,ml)),smoothstep(12.,170.,D))*mix(1.,clamp(ml/.062,.45,2.4),smoothstep(12.,120.,D));      // (close by the waves are steeper than they are drawn, and show the night overhead: only the open light comes through)
    vec3 deep=vec3(.0030,.0050,.0043)*kM.w;
    w=mix(old,mix(mix(deep*(1.-F)+m*F,c,.12),air_,exp(-D/15.)),kM.x);
   }
   if(uBladeK.x>0.){vec2 m=vec2(ref.x+rip*30.+sw.y*34.*slow,HZ-D/kC.z);w+=kC.x*vec3(1.,.84,.86)*bladeLight(m)*(.12+lines)*(.35+.65*exp(-D/160.));}
   float sh=0.;for(int i=0;i<8;i++){if(i>=uOrbN)break;vec4 b=uOrb[i];float h=HZ-b.y,at=uOm[i]>=0.?uOm[i]:h*kC.z;if(uOm[i]<0.&&h<0.)continue;
    if(uOm[i]>=0.){vec3 k=image(b,at,ty,tx,D);float in_=(1.-smoothstep(.86,1.12,k.x))*k.y;if(in_>0.)w=mix(w,F*(vec3(.0085,.0075,.0072)+vec3(.060,.034,.020)*smoothstep(.62,1.,k.x)*(.4+.6*lines))+vec3(.0015,.0022,.0020),in_*kD.x);continue;}
    vec2 k=vec2(ref.x+rip*34.+sw.y*42.*slow-b.x,D+sw.x*12.*slow-at)/vec2(b.z*.92,b.z*kC.z*1.05);sh=max(sh,1.-smoothstep(.55,1.15,length(k)));}
   w*=1.-kC.y*sh*(1.-.6*lines);
   for(int i=0;i<4;i++){if(i>=uFn)break;vec4 b=uF[i];float h=HZ-b.y;float m=uFm[i];bool over=m>=0.;if(b.w<=0.||(!over&&h<-20.))continue;h=over?max(h,0.):h;
    if(over){vec3 k=image(b,m,ty,tx,D);float fl=1.+.16*sin(t*2.3+b.x*.03)*sin(t*1.37+1.7)+.10*sin(t*5.1+D*.05+b.x),l=k.x;
     float I=b.w*fl*k.y*F*(1.35*exp(-sq((l-.92)/.24))+.40*exp(-1.5*max(l-.9,0.))+(.08+1.2*lines)*exp(-.55*max(l-.9,0.))*.35)*(.45+.35*fg+.9*lines),red=b.w*k.y*F*smoothstep(1.05,.5,l);
     w+=kD.y*(I*vec3(1.,.27+.34*min(I*1.6,1.),.07+.22*min(I*1.6,1.))+red*vec3(.30,.040,.015));continue;}
    float far=over?min(D/kD.w+(b.y>HZ?9.:.45),abs(D-m)/(kD.w*(D<m?1.5:.7))):D/kD.w,x=(ref.x+(rip*26.+glit*9.+sw.y*40.)*(.3+.7*min(1.,D/40.))-b.x)/(b.z*(.62+.10*far)+h*.06);
    float fl=1.+.16*sin(t*2.3+b.x*.03)*sin(t*1.37+1.7)+.10*sin(t*5.1+D*.05+b.x)+.08*sin(t*3.7-D*.09);
    float br=.07+fg+.25*lines;
    float I=b.w*fl*exp(-x*x*1.15)*exp(-far)*(.45+.55*smoothstep(0.,14.,D))*(over?1.35:smoothstep(-20.,40.,h))*exp(-max(h,0.)/900.);
    w+=kD.z*I*br*vec3(1.,.34+.24*br*I,.10+.16*br*I)+kD.z*.10*I*vec3(1.,.30,.12);}
   float lit=st.a*uSea.z*kF.z;
   if(lit>.012){float k=clamp((toward(sw,vec2(r.x,glit),shiver(q,Dl,T))-.33)/.70,0.,1.),I=lit*k*k*(.35+1.9*k);I/=1.+.5*I;w+=I*vec3(1.,.30+.42*min(I,1.),.10+.40*min(I*.8,1.));}
   if(uW.x+uW.y>0.){
    float li=pool(ref+vec2(rip*26.,rip*5.)),fl=uW.y>0.?flare(vec2(ref.x+rip*70.,y+rip*7.)):0.,q1=max(rip+.25*sw.x,0.),q2=max(glit*st.g*mix(1.,gap,.6)+.18*rip,0.),thin=q1*q1*q1*(.35+1.1*max(glit+.35,0.)),crest=q2*q2*q2;      // (peaked, not filled: a lit patch would look like a scrap of paper)
    float fine=smoothstep(.34,.66,nz(vec2(q.x*2.1-T*.02,q.y*7.+T*.05),0.).b),close=smoothstep(110.,300.,D);thin/=1.+1.4*thin;crest/=1.+2.2*crest;thin*=mix(1.,.25+.9*fine,close);crest*=mix(1.,.15+.75*fine,close);
    float I=uGain.x*li*(.11+5.2*thin+6.*crest)+uGain.y*fl*(.026+2.5*thin*(.45+.55*rough)+3.1*crest);
    w=w*(1.-min(I,.5)*vec3(0.,.5,.8))+I*vec3(1.,.24+.40*min(I,.8),.060+.26*min(I,.8));}
   o=vec4(mix(c,w,sea)+kB.z*st.b*vec3(1.,.30,.12),1.);}`;
  const VS = `in vec4 aA;in vec4 aB;in vec4 aC;in vec2 aD;out vec2 d;flat out vec4 A;flat out vec4 B;flat out vec4 C;flat out vec3 G;
  uniform vec4 kG;                       // brightness | how far it must lean before it lights | how much more until it is wide open | how strong the stars are
  ${WAKE}${WATER}
  vec2 place(vec2 p,float s,float kind,float faint,out float n,out float f){
   float life=kind>1.5?mix(.55,.95,h11(s*3.1)):mix(mix(1.2,2.6,h11(s*3.1+.7)),mix(3.4,6.2,h11(s*4.3+.2)),faint),c=(uTime-4.)/life+(kind<.5?.5:h11(s*5.7+1.3)),D=max(p.y-742.,3.);n=floor(c);f=c-n;
   if(kind>.5||n!=0.)p+=(h22(vec2(n*1.31+s,s*2.7-n))-.5)*vec2(26.+.28*D,.00034*D*D+1.)*(kind>1.5?.5:1.)*(1.+faint);
   D=max(p.y-742.,0.);return p+(f-.5)*life*vec2(-.010*D,.040*D*D/383.);}
  void main(){
   vec2 v=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;
   float s=aC.z,kind=aC.w,t=uTime-4.,faint=smoothstep(3.,8.,aA.z)*(1.-smoothstep(.05,.22,aB.w))*smoothstep(.28,.48,aD.y),n,f;
   A=aA;B=aB;C=aC;G=vec3(aD,1.);A.xy=place(aA.xy,s,kind,faint,n,f);d=vec2(0.);gl_Position=vec4(2.,2.,0.,1.);
   if(abs(A.x-uView.x-uView.z*.5)>uView.z*.5+140.)return;
   if(kind>1.5&&h11(n*3.7+s*1.9)>.10)return;                                                            // (stars are rare)
   float D,on;vec2 q=lake(A.xy,D);vec3 sw=swell(q,D,uTime,field(q,uTime)),r=spot(q,D,uTime);float near=min(D/383.,1.);A.y-=sw.z*6.*near*uSea.x;
   if(uStirN>0){vec3 h=stirred(A.xy);sw+=h*1.6;A.xy+=h.yx*vec2(26.,9.);}                                 // a wave pushes the lights before it, and more of them flash up on it
   float own=sin(t*(6.+9.*h11(s*2.3))+s*7.)*sin(t*(2.1+3.*h11(s*1.1+.4))+s*3.),strong=(1.+.5*max(r.y,0.))*(1.-wind(q,uTime)*mix(-.35,.7,faint));
   float open=smoothstep(kG.y,kG.y+kG.z,toward(sw,r.xy,r.z)+.22*own-.12*smoothstep(.2,.6,aB.w));
   if(kind>1.5){
    on=smoothstep(0.,.18,f)*sq(1.-smoothstep(.18,1.,f))*open*strong*uSea.x;A.z=(16.+46.*h11(s+n))*(.35+.65*near)*(.5+.5*aB.w);A.w=.95;B.w=kG.w*on*(1.5+1.5*aB.w);
   }else{
    on=smoothstep(0.,.16,f)*smoothstep(1.,.80,f)*mix(kind<.5?1.:0.,mix(open,.30+.85*open,faint)*strong,kind<.5?uSea.x:uSea.z);
    A.zw*=mix(vec2(1.),mix(vec2((.34+.70*open)*mix(1.,.78,smoothstep(8.,26.,aA.z)),.50+.42*open),vec2(1.),faint),uSea.x);
    A.zw=mix(A.zw,vec2(max(A.z*1.2,16.+66.*near*h11(s*9.1+n)),A.w*(.62+.28*open)),uSea.x*faint);
    B.xyz*=min(A.z/aA.z,1.6);
    float hot=smoothstep(.0,.75,on);G.xy*=mix(vec2(1.),mix(vec2(.52,.26),vec2(1.),hot),uSea.x*(1.-faint));on=mix(on,pow(on+1e-4,.6),uSea.x*(1.-faint));
    B.w*=on*kG.x*mix(1.,mix(1.3,.85,faint),uSea.x);
   }
   if(uW.x+uW.y>0.){float e=uGain.z*(pool(aA.xy)*17.+uW.x*.9)*(1.+.45*sin(t*(1.3+2.2*h11(s*7.7))+s))+uGain.w*15.*flare(aA.xy);e/=1.+.035*aA.z*aA.w;float k=e/(1.+e);      // (a broad stroke would become a lamp)
    B.w*=1.+e/(1.+1.3*B.w);G.xy=mix(G.xy,vec2(.50,.21),.72*k);A.zw*=1.+vec2(.30,.18)*k;}
   if(B.w<.002)return;
   float px=uView.w/uRes.y,thin=px*mix(.40,.56,smoothstep(1.,1.5,px));
   if(A.w<thin){G.z*=A.w/thin;A.w=thin;}
   if(A.z<2.&&A.z<thin){G.z*=A.z/thin;A.z=thin;}
   px=max(px,1.);vec2 h=kind>1.5?vec2(A.z,A.z*.62)+px:vec2(A.z<2.?A.z*2.+px:A.z*1.06+px,A.w*2.6+px+.5*abs(B.y)+.25*abs(B.z));
   d=v*h;if(kind<1.5&&A.z>=2.)d.y+=.5*B.y+(B.x+.75*B.z)*v.x;vec2 e=(A.xy+d-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(e.x,-e.y,0.,1.);}`;
  const FS = `in vec2 d;flat in vec4 A;flat in vec4 B;flat in vec4 C;flat in vec3 G;out vec4 o;
  void main(){
   float hl=A.z,hw=A.w,I;
   if(C.w>1.5){                                                                                      // a star: a grain of light with a fine cross
    vec2 k=abs(d);float x=max(1.-k.x/hl,0.),y=max(1.-k.y/(hl*.6),0.);
    I=exp(-dot(k,k)/(hw*hw*3.))*1.6+x*x*x*exp(-k.y*k.y/(hw*hw*.55))*.75+y*y*y*exp(-k.x*k.x/(hw*hw*.45))*.42;
   }else if(hl<2.){vec2 k=d/vec2(hl,hw);I=exp(-.693*dot(k,k));}                                        // a spark
   else{
    float v=clamp(d.x/hl,-1.,1.),q=d.x*TAU/mix(9.,34.,smoothstep(4.,30.,hl)),t=1.4+.75*(sin((uTime-4.)*.9+C.z)-sin(C.z));     // its edge stirs a little about the state it was fitted in
    float n=sin(q+C.z*7.+t)*.6+sin(q*1.73+C.z*13.-t*1.3)*.4,m=sin(q*.61+C.z*17.-t*.8)*.6+sin(q*1.21+C.z*5.+t)*.4;
    float line=(B.x+(B.y+B.z*v)*v)*v+n*min(hw,1.6)*.32;                                              // the bent line it lies along, never quite even
    float e=abs(d.y-line)/sqrt(1.+sq((B.x+(2.*B.y+3.*B.z*v)*v)/hl));
    float s=v>C.x?(v-C.x)/(1.-C.x):(v-C.x)/(1.+C.x),k=max(1.-s*s,0.);
    float w=hw*mix(.64+.40*pow(k,.30),.30+.74*pow(k,.6),smoothstep(.15,.6,C.y))*(1.+m*.22);
    I=exp(-.693*pow(e/w,mix(2.,2.6,smoothstep(1.3,2.8,hw))))*pow(k+.02,C.y)*(1.-smoothstep(.93,1.,abs(d.x)/(hl+1.)));
    I*=1.+m*n*.35;
   }
   vec3 c=vec3(1.,G.xy)*mix(vec3(1.),vec3(1.,pow(I+.001,.26),pow(I+.001,.50)),smoothstep(.15,.7,B.w));    // the bright ones burn out in the middle and are redder at the rim
   o=vec4(c*B.w*I*G.z,0.);}`;

  let pSky, pFar, pMake, pLay, pStill, pPool, pSea, pg, plate, vao, count = 0, first = 0, still = null, pools = null, poolAt = [0, 0, 1, 1], poolOld = true, at = [0, 0, 1, 1], low = [0, 0, 1, 1], seen = '';
  const pack = (a, n) => { const o = new Float32Array(n * 4), k = new Float32Array(n), all = () => { let is = 0; for (let i = 0; i < n; i++) { const r = a[i]; for (let j = 0; j < 4; j++) { if (o[i * 4 + j] !== Math.fround(r[j])) { o[i * 4 + j] = r[j]; is = 1; } } if (k[i] !== Math.fround(r[4])) { k[i] = r[4]; is = 1; } } return is; }; return { o, k, all }; };      // all(): takes the table over, says whether anything in it is new
  const C = pack(CLUSTERS, 9), Pv = pack(PATCHES, 8), Qv = pack(CALM, 4), Lv = pack(LIGHTS, 16), fire = new Float32Array(16), mirror = new Float32Array(4);
  const take = (gl, prog) => { const u = GX.use(prog); if (u.uTime) gl.uniform1f(u.uTime, GX.sky.time); return u; };      // (all here goes by the world's clock)
  const aside = (gl, o, prog, r) => { GX.into(o); const u = take(gl, prog); gl.uniform4f(u.uView, r[0], r[1], r[2], r[3]); if (u.uRes) gl.uniform2f(u.uRes, o.w, o.h); return u; };
  const knobs = (gl, u) => {
    gl.uniform4f(u.kA, K.creep, K.creepTime, 0, K.mist); gl.uniform4f(u.kB, K.ripple, K.violet, K.halo, K.mistSpeed); if (u.kC) gl.uniform4f(u.kC, K.bladeMirror, K.orbMirror, K.stretch, K.flow);
    gl.uniform4f(u.kD, K.orbImage, K.fireImage, K.fireMirror, K.fireReach);
  };
  const sway = (GX.sway = { x: 0, y: 0 }), A = (GX.sky = { near: NEAR, time: 4, live: 0 });
  let far = null, bank = null, light = null, heaps = null, clouds = null, gleam = null, whenC = -1e9, whenF = -1e9, ahead = 0, lastT = 4, lastN;
  const turn = (t, s) => (6.2832 * t) / s, hash = (n) => { n = Math.sin(n * 91.7 + 3.1) * 43758.5453; return n - Math.floor(n); }, NV = pack(NEAR, NEAR.length);
  const sailed = (t) => K.sail[0] * Math.sin(turn(t, K.sail[1])) + K.sail[2] * Math.sin(turn(t, K.sail[3])), sailedFar = (t) => K.sailFar[0] * Math.sin(turn(t, K.sailFar[1]));
  function air(t, dt) {
    const n = GX.trail && GX.trail.now; if (n !== undefined) { if (lastN !== undefined && n > lastN) ahead += Math.max(0, Math.min(0.1, n - lastN - Math.max(0, t - lastT))); lastN = n; } lastT = t;
    A.time = t + ahead; const s = A.time - 4, S = K.sway; A.live = 1 - Math.exp(-Math.abs(s) / K.wake);
    sway.x = S[0] * Math.sin(turn(s, S[1])) + S[2] * Math.sin(turn(s, S[3])); sway.y = S[4] * Math.sin(turn(s, S[5])) - S[6] * Math.sin(turn(s, S[7]));
  }
  function inner(t) {
    const o = [0, 0, 1, 0, 0, 0, 1, 0];
    [[12.7, 5.2], [19.3, 7.4]].forEach(([every, long], i) => {
      const n = Math.floor(t / every), r = (k) => hash(n * 7 + k + i * 131), from = n * every + r(0) * (every - long), at = (t - from) / long; if (from < 7 || at <= 0 || at >= 1) return;      // (none that would have begun in the still or just after it: it would be there all at once)
      const s = Math.sin(3.1416 * at); o.splice(i * 4, 4, 120 + 1760 * r(1), 120 + 260 * r(2), 170 + 190 * r(3), K.inner * s * s * (0.78 + 0.22 * Math.sin(at * 17 + n)) * (0.6 + 0.6 * r(4)));
    }); return o;
  }
  function sources() { far = GX.image('assets/far.webp'); bank = GX.image('assets/bank.webp'); }
  let grain = 2;
  function skies() { const S = SKY_AT[GX.q.level] || SKY_AT[0]; grain = Math.max(S[0], 0.9 * 1125 / GX.gl.canvas.height); GX.free(clouds); GX.free(gleam); GX.free(glass); glass = GX.target(at[2] / 6, at[3] / 6, 6, true); clouds = GX.target(at[2] / grain, at[3] / grain); gleam = GX.target(at[2] / S[1], at[3] / S[1]); whenC = whenF = -1e9; }
  const airs = (gl, u, t) => { gl.uniform4f(u.uGo, sailed(t), sailedFar(t), t, A.live); if (u.uBank) GX.tex(u.uBank, 1, clouds0); if (u.uFar) GX.tex(u.uFar, 2, light); };
  let clouds0 = null, glass = null; const mix = (a, b, k) => a + (b - a) * k;
  function paintSky(gl, news) {
    const S = SKY_AT[GX.q.level] || SKY_AT[0], t = A.time - 4; let u;
    if (!clouds0) {                                                         // once: the pictures brought into the form they are read in
      const mips = 8; clouds0 = GX.target(MADE.w / 2, MADE.h / 2, mips); light = GX.target(MADE.w / 5, MADE.h / 5, mips); const n = GX.q.level > 2 ? 512 : 1024; heaps = GX.target(n, n, 10); bank0(gl);
    }
    const due = (w) => news || Math.abs(t - w) >= S[2] - 0.002, c = due(whenC), f = due(whenF) && (news || !c || Math.abs(t - whenF) > S[2] * 1.7);      // by turns, so that no frame has to paint both
    if (c) {
      whenC = t; u = aside(gl, clouds, pSky, at); knobs(gl, u); airs(gl, u, t); GX.tex(u.S, 0, plate); gl.uniform4fv(u.uC, C.o); gl.uniform1fv(u.uCk, C.k);
      const a = turn(t, K.roll[1]), b = turn(t, K.roll[3]); gl.uniform4f(u.uTurn, Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)); gl.uniform4f(u.kR, K.roll[0], K.roll[2], K.stream, K.streamTime); gl.uniform4f(u.kQ, K.eat, K.gaps, 0, K.wisps); gl.uniform4f(u.kS, K.edge, K.through, K.lamps, K.tone); gl.uniform1f(u.uFine, Math.log2(grain / 2)); GX.tex(u.uHeap, 3, heaps); gl.uniform1f(u.uGrain, grain * heaps.w * 0.78); GX.full();
    }
    if (c || f) glassOld = true;
    if (f) { whenF = t; u = aside(gl, gleam, pFar, at); airs(gl, u, t); gl.uniform1f(u.kS, K.shine); gl.uniform4fv(u.uIn, inner(t)); GX.full(); }
  }
  let glassOld = true;
  function paintGlass(gl) {
    if (!glassOld) return; glassOld = false;
    const u = aside(gl, glass, pLay, at); wake(gl, u); laySky(gl, u); GX.box(u, at[0] + at[2] / 2, at[1] + at[3] / 2, at[2] / 2, at[3] / 2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glass.t); gl.generateMipmap(gl.TEXTURE_2D);
  }
  function bank0(gl) {
    const tall = GX.target(heaps.w, heaps.h, 10);                                // (the heights alone: the light on them is worked out from these)
    for (const [o, which] of [[clouds0, 0], [light, 1], [tall, 2], [heaps, 3]]) {
      const u = aside(gl, o, pMake, [MADE.x, 0, MADE.w, MADE.h]); if (u.S) GX.tex(u.S, 0, plate); GX.tex(u.uL, 1, far); GX.tex(u.uA, 2, which > 2 ? tall : bank); gl.uniform1f(u.uWhich, which); NV.all(); gl.uniform4fv(u.uN, NV.o); gl.uniform1fv(u.uNk, NV.k); GX.full();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, which > 1 ? gl.REPEAT : gl.MIRRORED_REPEAT); if (which > 1) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }
    GX.free(tall);
  }
  function laySky(gl, u) {
    const t = A.time - 4, D = GX.dragon, on = D && D.tex && D.on > 0 ? Math.min(1, D.on) : 0;
    GX.tex(u.uC, 0, clouds); GX.tex(u.uF, 1, gleam); GX.tex(u.uFar, 2, light); gl.uniform4f(u.uAt, at[0], at[1], at[2], at[3]);
    gl.uniform4f(u.uSway, sway.x, sway.y, sailed(t) - sailed(whenC), sailedFar(t) - sailedFar(whenF));
    GX.tex(u.uDr, 3, on ? D.tex : light); GX.tex(u.uDm, 4, on ? D.aux : light); if (on) gl.uniform4f(u.uDb, D.box[0], D.box[1], D.box[2], D.box[3]); else gl.uniform4f(u.uDb, 0, 0, 1, 1); gl.uniform4f(u.uDk, on, D && D.gone || 0, D && D.tex ? Math.max(0, Math.log2(11 * D.tex.w / D.box[2])) : 0, D && D.wake || 0);
  }
  const L = GX.sea.fire = { wake: 0, breath: [0, 0, 0, 0], flare: 0, age: 9, x: 1000, sky: 0, wide: 1, at(x, y) { const k = 220 / (Math.max(y - 742, 0) + 60); return K.cross * Math.pow(Math.min(Math.hypot((x - L.x) * Math.sqrt(k), 700 * (k - 1)) / 3600, 1.2), 0.85); } };
  const soft = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  let peak = 0, was = 0;
  function listen(t) {
    const F = GX.fx, h = Math.max(0, Math.min(1, F.heat || 0)), b = F.blaze || 0, S = GX.scene;
    L.wake = h < 0.004 ? 0 : 0.62 * h + 0.38 * h * h * h;                 // felt early, and the last stretch to forty in a row gives most
    [[0.90, 0.0], [1.13, 2.1], [0.74, 4.0], [0.52, 1.0]].forEach(([w, p], i) => { const s = Math.sin(t * w + p); L.breath[i] = i < 3 ? L.wake * (0.90 + 0.28 * s + 0.11 * Math.sin(t * w * 2.3 + p * 3)) : 0.93 + 0.13 * s + 0.05 * Math.sin(t * w * 2.3 + p * 3); });
    if (b > was + 0.05) { peak = b; const s = S.splashes && S.splashes[S.splashes.length - 1]; L.x = F.blazeX !== undefined ? F.blazeX : s ? s.x : 1000; }
    was = b; const more = Math.max(0, Math.min(1, peak - 1)); L.age = b > 0.01 ? Math.log(peak / b) / 1.1 / (1 + 0.25 * more) : 9;
    L.flare = Math.min(peak, 1) * (1 + 0.5 * more) * (1 - soft(1.25, 1.75, L.age));
    L.sky = L.flare * soft(0.02, 0.34, L.age) * Math.exp(-Math.max(0, L.age - 0.42) / 0.30); L.wide = 420 + 1500 * soft(0, 0.7, L.age);
  }
  const waves = [], stir4 = new Float32Array(16);
  GX.sea.wave = (x, y, r, high, wait) => { if (y > 1300 || y < 760) return; if (waves.length === 4) waves.splice(waves.reduce((a, w, i) => (w.high * (1 - w.age) < waves[a].high * (1 - waves[a].age) ? i : a), 0), 1); waves.push({ x, y, r, high, age: -(wait || 0) / 1.7 }); };
  function stir(dt) {
    for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].age += dt / 1.7) >= 1) waves.splice(i, 1);
    stir4.fill(0); waves.forEach((w, i) => { if (w.age <= 0) return; const k = 1 - w.age; stir4.set([w.x, w.y, w.r * 3.1 * (1.02 - 0.92 * k * k), 1.7 * w.high * Math.pow(k, 1.35) * Math.min(1, w.age * 12)], i * 4); });
  }
  const water = (gl, u) => {
    const t = A.time - 4, out = Math.abs(t);
    gl.uniform4f(u.uSea, soft(0, 0.8, out), K.wind * soft(0.1, 0.75, Math.sin(t * 6.2832 / K.windEvery - 1.3)), soft(0.25, 1.2, out), 0.15 + 0.85 * soft(0, 1.6, out));
    gl.uniform4fv(u.uStir, stir4); gl.uniform1i(u.uStirN, waves.length);
  };
  GX.sea.uniforms = water;
  const wake = (gl, u) => {
    gl.uniform4f(u.uW, L.wake, L.flare, L.age, L.x); if (!(L.wake + L.flare > 0)) { if (u.uPool) gl.uniform1i(u.uPool, 0); return; }      // (not in use it must still not point at the picture being painted)
    if (u.uSky) { const w = 1.2 * Math.pow(L.wake, 1.25) * L.breath[3]; gl.uniform4f(u.uSky, K.glow * w, K.under * w, K.dusk * L.wake, K.flareSky * L.sky); gl.uniform1f(u.uWide, 1 / L.wide); if (!u.uPool) return; }
    gl.uniform4fv(u.uBr, L.breath); gl.uniform4f(u.uGain, K.pool, K.flare, K.kindle, K.flareGlint); gl.uniform2f(u.uRun, K.cross, K.burn); GX.tex(u.uPool, 2, pools); gl.uniform4f(u.uPoolAt, poolAt[0], poolAt[1], poolAt[2], poolAt[3]);
  };

  GX.layer(10, { name: 'backdrop',
    update(t, dt) { air(t, dt); listen(A.time); stir(dt); },
    warm(gl) { this.draw(gl); GX.free(clouds0); GX.free(light); GX.free(heaps); clouds0 = light = heaps = null; seen = ''; },
    init(gl) {
      plate = GX.image('assets/plate.webp');
      pSea = GX.prog('sea', GX.VS_BOX, SEA); sources(); pSky = GX.prog('sky', null, SKY); pFar = GX.prog('far light', null, FAR); pMake = GX.prog('sky made ready', null, MAKE); pLay = GX.prog('sky laid', GX.VS_BOX, LAY); pStill = GX.prog('still water', null, STILL); pPool = GX.prog('warm water', null, POOL);
      pg = GX.prog('glints', VS, FS, ['aA', 'aB', 'aC', 'aD']);
      const rows = STROKES.trim().split(',').map((r) => r.trim().split(' ').map(Number)).filter((r) => r.length === 13);
      for (const r of SPARKS.trim().split(',')) { const [x, y, b] = r.trim().split(' ').map(Number); rows.push([x, y, 0.85, 70, 0, 0, 0, 0, 0, b, b < 30 ? 60 : b < 50 ? 67 : 75, b < 50 ? 53 : 57, 0]); }
      const more = [], hash = (v) => { v = Math.sin(v * 127.1) * 43758.5453; return v - Math.floor(v); };
      for (const r of rows) {
        if (r[2] > 3 && (r[0] - r[2] < 4 || r[0] + r[2] > 1996)) { const e = 5 + 0.5 * r[2] * (0.5 + hash(r[1])); r[0] += r[0] < 1000 ? -e : e; r[2] += e; }
        const [x, y, hl] = r;
        if (r[9] < 34 && x > 395 && x + hl < 793) more.push([x - 795, ...r.slice(1)]);
        if (r[9] < 34 && x - hl > 1207 && x < 1605) more.push([x + 795, ...r.slice(1)]);
        for (const far of [1590, 2385]) if (r[9] < 30 && hl > 3) { if (x > 395 && x + hl < 793) more.push([x - far - hash(y) * 60, y, ...r.slice(2)]); if (x - hl > 1207 && x < 1605) more.push([x + far + hash(y) * 60, y, ...r.slice(2)]); }
        const left = y > 800 && y < 940 && x < 78, right = y > 940 && y < 1035 && x > 1905; if ((!left && !right) || hl > 9 || r[9] > 80) continue;
        const d = Math.max(0, left ? x : 2000 - x), away = d * 1.5 + hl + 3 + hash(x + y) * 20, q = r.slice(); q[0] = left ? -away : 2000 + away; q[1] = y + (hash(x * 1.7 + y) - 0.5) * 24;
        q[4] = -r[4]; q[6] = -r[6]; q[7] = -r[7]; q[9] = r[9] * Math.sqrt(Math.max(0, 1 - away / 150)) * (0.6 + 0.4 * hash(y * 3.1 + x)); q[10] = Math.min(r[10], 66); q[11] = Math.min(r[11], 44); if (q[9] > 7) more.push(q);
      }
      const all = rows.concat(more), n = all.length, data = [], put = (r, seed, kind) => data.push(r[0], r[1], r[2], r[3] / 100, r[4] / 10, r[5] / 10, r[6] / 10, (r[9] / 100) ** 2, r[7] / 10, r[8] / 10, seed, kind, r[10] / 100, r[11] / 100);
      all.forEach((r, i) => put(r, r[12] || ((i * 0.618034) % 1) * 100, 0));
      all.forEach((r, i) => { if (r[9] > 58) put(r, ((i * 0.5698403) % 1) * 100 + 300, 2); });
      all.forEach((r, i) => { if (r[9] > 58 && r[1] < 800) put(r, ((i * 0.6823278) % 1) * 100 + 200, 1); });                               // (the far places have few lights: one of them must not go dark because three shut)
      for (let i = 0; i < n * K.more; i++) put(all[(i * 1619) % n], ((i * 0.7548777) % 1) * 100 + 100, 1);                                // last, and in no order: a weaker machine leaves out the end of them
      count = data.length / 14;
      first = n + all.reduce((k, r) => k + (r[9] > 58 ? r[1] < 800 ? 2 : 1 : 0), 0);
      vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      [[0, 4, 0], [1, 4, 16], [2, 4, 32], [3, 2, 48]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, at); gl.vertexAttribDivisor(i, 1); });
      gl.bindVertexArray(null);
    },
    draw(gl) {
      const V = GX.view, is = V.w + '|' + GX.q.level + '|' + gl.canvas.height; let news = C.all() + Pv.all() + Qv.all() + Lv.all(), u;
      GX.blend('none');
      if (is !== seen) {                                                    // another screen or another level
        GX.free(still); GX.free(pools); pools = null; seen = is; news = 1;
        at = [V.restX - EDGE, V.restY - EDGE, V.w + 2 * EDGE, SHORE + 8 + EDGE]; low = [at[0], SHORE - 6, at[2], 1125 - SHORE + 6 + EDGE];
        skies(); still = GX.target(low[2] / 3, low[3] / 3);
      }
      if (news) { u = aside(gl, still, pStill, low); gl.uniform4fv(u.uC, C.o); gl.uniform1fv(u.uCk, C.k); gl.uniform4fv(u.uP, Pv.o); gl.uniform1fv(u.uPk, Pv.k); gl.uniform4fv(u.uQ, Qv.o); gl.uniform1fv(u.uQk, Qv.k); gl.uniform4fv(u.uL, Lv.o); gl.uniform1fv(u.uLk, Lv.k); GX.full(); }
      if (news) poolOld = true;
      if (L.wake + L.flare > 0 && poolOld) {                                // (not before it is wanted: the opening does without it)
        poolOld = false;
        if (!pools) { poolAt = [at[0], 600, at[2], 1125 - 600 + EDGE]; pools = GX.target(poolAt[2] / 6, poolAt[3] / 6); }
        u = aside(gl, pools, pPool, poolAt); gl.uniform4fv(u.uC, C.o); gl.uniform1fv(u.uCk, C.k); GX.full();
      }
      paintSky(gl, news); paintGlass(gl);
      GX.intoScene(); GX.blend('none');
      const mid = V.x + V.w / 2, half = V.w / 2 + 2;
      u = take(gl, pLay); wake(gl, u); laySky(gl, u); GX.box(u, mid, (V.y + SHORE + 3) / 2 - 1, half, (SHORE + 3 - V.y) / 2 + 1);
      u = take(gl, pSea); knobs(gl, u); wake(gl, u); water(gl, u); gl.uniform3f(u.kF, K.swell, K.swellViolet, K.dance); gl.uniform4f(u.kM, K.glass * A.live, K.steep[0], K.steep[1], K.deep); GX.tex(u.uGlass, 3, glass); gl.uniform4f(u.uGlassAt, at[0], at[1], at[2], at[3]); GX.tex(u.uHeap, 4, heaps); GX.tex(u.S, 0, plate); GX.tex(u.uStill, 1, still); gl.uniform4f(u.uAt, low[0], low[1], low[2], low[3]);
      let n = 0; fire.fill(0); for (const b of GX.scene.embers || []) { const lit = b.light !== undefined ? Math.min(b.light, 2.6) : b.power === undefined ? 1 : b.power; if (n < 4 && lit > 0) { mirror[n] = b.z === undefined ? -1 : Math.max(0, 2 * (735 + 390 / (1 - 0.5 * b.z)) - b.y - 742); fire.set([b.x, b.y, b.r || 90, lit], 4 * n++); } }
      gl.uniform1fv(u.uFm, mirror); gl.uniform4fv(u.uF, fire); gl.uniform1i(u.uFn, n);
      const end = V.y + V.h + 2; GX.box(u, mid, (SHORE + end) / 2, half, (end - SHORE) / 2);
      const few = GX.q.level > 2 ? 0.5 : 1, much = Math.round(first + (count - first) * few);                                       // on a weaker machine only half of those that were added, each a little oftener
      u = take(gl, pg); wake(gl, u); water(gl, u); GX.blend('add'); gl.uniform4f(u.kG, K.glint, K.lean - (few < 1 ? 0.13 : 0), K.open, K.star);
      gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, much); gl.bindVertexArray(null);
      GX.blend('over');
    } });

  const SPARKS = `
1680.5 749.5 12,307.4 750.4 14,499.6 750.4 13,294.5 751.2 13,1369.5 752.5 12,1617.6 752.5 15,1629.7 753.5 13,991.8 756.8 12,1573.5 758.3 14,1562.3 758.5 20,
417.5 759.5 14,1501.9 760.5 12,681.4 767.7 16,1378.2 768.4 14,1355.4 768.6 12,1622.6 773.4 14,704.4 773.7 13,1808.5 773.8 13,525.6 774.5 15,643.6 775.4 12,
1655.5 777.5 14,295.8 777.7 13,435.7 778.3 12,360.6 778.6 13,379.7 778.6 17,1712.4 779.3 21,195.8 780.4 16,1420.1 780.4 14,69.5 780.5 17,1615.3 783.4 12,
302.6 783.5 18,1557.4 783.5 17,373.4 784.4 12,1572.5 785.9 12,106.5 786.5 16,117.5 787.5 16,1924.3 787.5 12,126.4 787.6 16,1899.6 787.6 14,940.3 788.3 13,
1932.4 788.6 17,670.8 788.7 25,385.4 791.5 16,1420.5 791.5 14,302.6 793.3 12,1433.5 795.4 15,1539.7 795.5 12,1478.4 796.4 17,1941.9 798.5 13,1920.4 798.6 13,
633.3 799.6 12,1958.3 803.6 16,1935.4 806.4 12,1955.3 808.4 12,1992.3 808.4 14,1951.1 811.4 14,155.4 812.5 14,118.7 812.6 15,1409.3 813.3 13,1423.9 813.5 13,
1859.6 816.5 13,221.6 817.4 13,1871.3 817.5 12,1187.4 818.2 12,335.3 818.5 16,320.7 819.4 12,1955.4 820.3 13,452.4 824.3 12,1816.5 824.5 12,915.7 824.7 13,
1891.5 825.6 17,1882.5 827.3 13,37.4 828.7 12,179.5 829.1 14,1936.6 829.3 22,1775.2 830.5 16,73.5 831.7 14,1654.3 832.2 14,65.6 832.5 13,24.7 835.6 18,
1738.4 836.6 13,375.1 837.4 12,41.5 841.6 19,20.5 843.3 24,259.8 844.4 15,278.8 846.7 12,1797.2 847.4 16,1996.2 848.5 16,383.6 850.4 12,1863.4 859.3 14,
1994.3 860.3 14,1809.1 862.5 12,1925.7 862.5 13,810.4 865.3 12,127.4 866.3 19,383.5 866.5 13,1844.5 866.6 16,377.4 868.7 13,373.5 869.4 14,830.5 869.4 12,
1914.5 870.2 14,1837.3 871.5 13,1809.2 875.3 17,35.9 876.3 14,265.7 878.5 18,1900.4 878.5 14,361.4 878.6 12,21.6 881.7 12,489.4 891.5 12,1871.7 893 12,
1243.5 895.3 12,1756.4 899.3 12,1971.3 900.5 17,1887.3 904.4 14,895.6 906.3 21,673.6 907.4 14,296.4 913.1 19,38.5 923.3 15,1961.6 925.6 14,621.5 931.2 18,
613.6 931.4 16,1813.1 934.4 17,1709.5 934.5 15,607.7 936.1 14,502.5 936.7 14,575.6 939.2 12,1971.7 945.7 12,1945.5 947.6 14,1067.4 951.5 16,268.5 953.5 13,
1813.6 962.2 12,1342.6 964.6 13,1584.4 968.4 15,1601.4 969.3 13,1605.5 970.4 12,8.5 970.5 12,1812.4 970.8 33,1944.4 971.5 22,82.5 979.4 15,1933.6 981.3 15,
1860.1 987.6 20,925.5 987.7 12,1881.7 999.8 28,1696.6 1003.2 12,701.6 1020.4 15,723.5 1031.4 12,747.3 1031.5 12,1629.2 1032.5 14,1205.3 1035.2 13,
462.6 1036.4 15,1708.3 1037.3 12,1952.4 1037.5 12,327.7 1039.5 12,1517.6 1041.5 15,763.6 1042.5 13,1911.6 1046.5 16,1680.5 1048.5 15,275.8 1052.3 13,
1553.9 1059.3 20,521.4 1063.3 12,699.6 1067.6 13,395.5 1069.3 16,207.6 1069.4 13,1355.5 1069.7 39,348.4 1070.3 12,593.6 1070.3 17,505.5 1070.5 32,
511.5 1070.5 31,601.5 1070.7 17,1372.7 1070.7 23,235.8 1074.4 12,365 1075.4 15,1975.6 1076.5 13,927.5 1100.4 13,98.6 1101.5 17,607.7 1102.4 13,843.5 1105.3 14,
1559.5 1105.3 12,152.8 1105.5 13,238.5 1111.5 14,1022.7 1114.3 12,708.6 1120.5 14,
848.7 723.2 21,844.8 729.1 18,580.9 732 18,82.3 743.6 66,75.8 744.7 82,72.7 745.1 39,78.1 745.3 66,82.5 745.7 54,86.3 746.4 34,78.7 747.1 39,981.7 750.2 21,963.3 751 42,
931.7 754.1 60,943.2 754.3 41,941 754.3 51,934.1 754.9 41,937.4 755.8 52,953.9 756 41,1006.8 756.1 42,941.4 756.6 50,929.2 756.6 50,985.1 756.9 25,935.9 757.1 62,947.6 757.1 52,
950.1 757.8 50,928.9 757.9 66,939.3 758.1 81,908.8 758.8 51,901.9 759.2 43,927.7 759.3 44,948.9 760.5 90,973.7 760.8 26,950.2 761 46,1012.1 761.2 20,944.3 761.2 53,959.9 761.3 31,
938.6 761.4 66,922.6 761.5 51,955.8 762 38,954.5 762.8 73,936.3 763.3 50,940.7 763.7 72,939.3 763.7 71,662.1 764.8 24,979.2 765.2 28,1550 765.9 30,974.5 767 30,607.8 768 18,
625.6 768 21,1014.9 769 18,406.7 769.2 18,592.3 769.3 19,1340.6 769.3 15,976 769.9 31,902.5 770 37,801.5 770.9 36,575.2 772 18,625.7 772.9 19,618 773 27,1587.5 773.1 16,
561.7 773.5 22,881.7 773.9 29,584 773.9 19,704.8 773.9 19,599.3 773.9 17,568 774.2 16,643.2 775.1 18,1522.2 775.4 48,1514.7 775.7 68,406.4 775.9 18,1529.4 776.3 48,697.1 776.9 20,
412.3 777.1 25,708 777.2 20,580.2 777.3 35,318.4 777.4 18,1523 777.6 40,1722.2 777.6 22,976.6 777.8 23,658.1 778.3 22,524.2 779.2 18,622.9 779.3 26,795.1 779.7 18,572.7 779.7 15,
658.4 779.9 29,650.7 780.1 34,1015.1 780.6 28,636.3 781 17,671.7 781.8 26,967.1 781.9 17,632.8 782.1 18,242.3 782.3 22,1369.8 782.3 31,711.6 783 21,1405.5 783.1 19,302.2 783.7 20,
1716.9 783.9 17,648.6 784 26,901.4 785 27,1472.2 785.8 16,686.1 785.9 35,1405.8 787.2 32,1443.6 787.2 22,549 788 39,681.9 788.1 24,622.8 788.1 27,670.7 788.2 53,648.5 788.3 22,
617.3 788.8 45,660.6 788.9 65,549.8 789 21,671.7 789.3 38,676.9 789.4 35,639.5 789.6 52,399.6 790 17,1399.1 790.1 15,358.3 790.7 20,621.6 790.7 24,696.6 791.5 23,684.6 791.9 43,
1620.2 792.1 16,652.9 792.1 26,1508.6 792.3 30,625.1 792.5 23,1438.4 792.7 23,373.9 793.2 18,1635.4 793.5 19,679.1 793.7 62,650.5 793.8 57,1646.5 793.8 25,314.2 793.9 16,
713.5 793.9 21,726 793.9 18,1560.5 794 17,669 794.1 47,579.6 794.1 18,873 794.7 24,414.6 795 25,696.5 795.4 19,807.6 796 22,629.7 796 18,682.8 796.1 44,676.1 796.5 56,
677.8 796.8 108,543.6 797 21,1526.7 797 23,388.3 797 25,620.9 797.1 27,643.4 797.3 24,1527.9 797.8 29,675.8 797.8 56,1451.9 798 19,475 798 23,386.9 798.1 26,673.5 798.3 101,
667.5 798.4 56,678 798.5 38,587.3 798.6 49,1942.6 799 14,613 799.1 29,702.9 799.4 20,693.3 799.4 53,695.7 799.6 44,604.9 799.8 45,381.9 799.8 19,633 799.8 22,601.8 799.9 48,
618.6 800.1 22,711.1 800.3 21,866.6 800.3 38,627.6 801 40,683.7 801.4 25,1855.8 802 22,409.3 802.7 34,1450.3 802.9 17,1424.8 803 16,148 804.1 20,1471.3 804.3 37,102.3 804.6 22,
1278 804.9 18,1118 804.9 18,82.8 805.4 19,881.8 805.5 25,684.7 805.5 30,1866.1 805.6 47,473.8 805.8 15,868.6 805.9 32,1547.6 806.1 37,1661.4 807.2 19,1451.1 808.1 16,
1477.8 808.4 32,1479.4 808.7 47,221.9 809.2 31,1535.9 809.3 33,1467.6 810.2 18,136.5 810.4 20,65.4 810.8 25,60.9 811.2 40,103.3 811.8 27,69.8 811.8 52,481.3 811.9 17,
1431.7 811.9 27,100.3 811.9 36,475.8 812 22,101.9 812.1 49,1660 812.2 35,137.1 812.2 26,65.3 812.3 58,598 812.4 17,1028.9 812.5 38,56.4 812.6 43,596.4 812.8 26,1353.6 812.8 23,
1524 812.9 18,594.2 812.9 18,1099.6 812.9 40,126.2 812.9 31,130.2 813 43,64.5 813.7 49,973.5 813.9 44,1013.4 814 32,1886.7 814 18,1018.1 814.6 28,59.4 814.8 36,1073.4 815.4 21,
1000.6 815.9 26,1915.1 816.1 18,1107.5 816.2 36,1687.3 816.4 29,1693.2 817 30,1058.1 817.3 30,373.9 817.6 20,368.2 817.7 22,1685 817.9 30,1663.5 818.5 31,1665.2 818.7 41,
477.7 819.2 23,1102.8 819.3 24,1129.5 820.5 25,690.3 820.9 28,1388.7 821.2 17,1109.5 821.6 36,1093.5 821.8 37,1578.6 822 22,971.8 822.1 46,1528.1 822.5 21,1446.7 822.8 24,
1419.7 823 21,993.8 823 26,1057.7 823.4 18,656.9 823.4 20,1555 823.6 35,1669.3 823.7 19,1113.8 824.1 36,1373.4 824.4 29,1477.3 824.9 18,1572.7 824.9 26,1151.2 825 41,961.7 825.3 24,
1382.3 825.4 17,954.1 825.5 34,994.3 825.5 24,854.8 825.8 45,1544.6 825.9 25,1448.1 825.9 16,1457.7 826 18,1080.1 826.1 24,1399.1 826.5 28,849.9 826.6 38,1869.8 826.7 14,
988.5 826.8 36,832.5 827 38,1757.9 827 15,1696.9 827.1 21,1132.3 827.4 22,596.6 827.4 19,938 827.6 51,1434.6 827.6 41,901.4 827.6 20,1432.6 827.8 19,1248.8 827.9 17,771.1 828.1 21,
588.5 828.4 29,1437.1 828.4 22,1420.8 828.4 40,1217.8 828.4 26,1124.2 828.5 21,1632.3 828.7 23,1356.7 828.8 31,1192.8 828.9 27,963.3 829 33,1045.9 829.3 34,1144.7 829.3 39,
829.4 829.4 24,907.1 829.7 24,1600.3 829.9 16,1177.1 829.9 43,1193.1 829.9 56,1479.6 830 26,1068.8 830.3 18,1470.3 830.3 37,782.6 830.9 31,1530.1 830.9 17,488.4 831 39,
1005 831.2 36,1688.8 831.8 25,636.3 831.8 26,1687.4 831.9 32,574.1 832.5 33,1694.1 832.6 17,1564 832.6 19,1518 833.8 15,1607.8 833.9 31,555.5 834 21,1503.7 834 19,1388.3 834.2 48,
1639.2 834.5 21,984.8 834.6 52,259.8 834.7 27,1162 835.1 16,1553.2 835.1 27,1554.5 835.3 33,1616.9 835.8 15,1555.4 836 25,23.6 836.1 16,1004.1 836.9 26,321.9 836.9 17,404.5 837 26,
1716.3 837 15,874 837 37,930.1 837.3 42,1543.9 837.3 20,1588.8 837.6 15,1002.2 837.7 48,1571.1 837.8 26,833.5 837.8 35,1428.6 838.8 32,788 839.4 41,1563.1 839.5 31,590 839.5 32,
1357 839.6 19,835.4 839.6 24,1058.2 839.7 35,843.5 839.8 43,1059.7 839.8 30,911.6 839.9 16,1553.3 839.9 50,1056.8 840 29,217.8 840 18,1595.1 840.3 41,1607.6 840.3 57,
1797.9 840.3 31,1589.7 840.4 49,1614.1 840.7 43,1417 840.7 33,1315.5 840.9 19,1646.6 841.2 16,1585.2 841.3 27,1471.5 841.5 34,1561.6 841.6 35,1460.8 842 21,1520.8 842.1 18,
1518.8 842.2 21,1589.1 842.6 63,666.4 842.9 35,1501.4 842.9 36,444.3 843.1 21,1569.6 843.1 53,1534.2 843.2 27,1571 843.3 88,690.6 843.3 22,1572.8 843.3 72,1093.4 843.4 17,
1243.1 843.4 31,1206.1 843.5 19,1495.2 843.5 19,871.3 843.5 32,1217.8 843.7 20,610 843.8 18,946.7 843.8 48,1105.4 843.9 22,1816.8 844.1 30,1146.8 844.4 43,817.6 844.5 38,
1849.5 844.6 37,1486.3 844.8 25,1417.3 844.9 21,1404.6 845 23,1117 845.3 21,1634.6 845.4 18,963.8 845.8 15,1217.9 846.1 17,1714.5 846.1 37,1649.4 846.2 53,1716 846.3 56,
1650.7 846.8 43,1614 847.1 29,1615.4 847.2 53,752.6 847.2 35,1548.7 847.3 19,1797.6 847.3 19,1448.1 847.5 43,1508.5 847.6 28,533.8 847.7 32,1526.8 847.8 16,1597 848 18,
1575.2 848.3 28,1631.2 848.3 23,1632.5 848.6 37,1601.1 848.8 15,1634 848.9 22,798.6 849.5 34,1106.1 850 21,1494.5 850.4 27,1007.2 851.2 26,1407.5 851.2 16,1655 851.3 26,
620.9 851.4 28,370.8 851.5 32,1838.6 851.9 15,1492.8 852 16,719.3 852 36,1783.1 852.4 31,1473.3 853.5 18,1266.7 853.9 24,1899.9 854 22,1721.8 854 20,1723.2 854.2 42,1734.9 854.4 23,
1571.3 854.5 31,1794.7 854.5 19,1738.8 854.6 22,1819.7 854.8 26,1826.1 854.9 28,1652 855.1 24,1796.5 855.2 16,757.4 855.5 19,1391.4 855.7 34,1572.6 855.9 23,1537.4 856.1 32,
1739.8 856.1 27,728 856.2 36,876.6 856.6 19,1534.6 856.6 35,979 856.8 29,951.1 856.8 39,1811.7 856.9 16,1401.4 856.9 15,1527.5 857 23,1516.7 857 29,850 857.1 15,42 857.4 20,
493 857.5 17,768.8 857.6 18,13.5 857.6 17,328.1 858 14,159.2 858.4 18,1253.7 858.9 27,1691.9 859 18,817.9 859 23,828.8 859.1 21,1100.7 859.1 25,1690 859.1 25,1677.7 859.3 28,
858.9 859.5 26,1551.6 859.8 18,830 859.9 40,410.9 860 23,1623.5 860.5 20,860.9 860.6 37,1822.1 861.5 43,1784.5 861.6 34,1823.6 861.7 52,1248 861.8 26,1786 861.9 60,1824.9 862 28,
1580.6 862 22,1787.6 862 42,1718.2 862.1 17,571.1 862.2 31,1894.4 862.2 19,895.3 862.3 38,1738.7 862.8 25,848 862.9 19,1590.1 862.9 17,1462.3 863.2 47,1661.6 863.5 43,
886.8 863.6 23,1662.7 863.9 24,711.4 864 24,874.3 864.3 48,1742.6 865 16,1515 865.2 25,1615 865.3 31,848.6 865.6 25,1634.4 865.9 17,1530.1 865.9 20,798.7 865.9 19,996.5 866.2 51,
1644.3 866.2 21,490.6 866.7 17,802.9 866.7 40,1958.6 867.3 16,1553.2 867.7 19,1293.7 868.1 22,1433.6 868.2 17,1418.5 868.2 33,213.3 868.3 17,1562.8 868.7 16,1585.9 868.9 18,
1734.8 869.3 43,1629.6 869.3 27,1630.9 869.3 41,648.3 869.7 26,1632 869.7 21,1655.2 869.8 20,730.5 869.9 17,1570.5 869.9 15,1618.3 870 98,864.7 870.3 31,1556.2 870.4 19,
439.7 870.5 18,1355.8 870.8 25,1563.9 871.2 21,1623 871.2 39,1550 871.2 27,720.6 871.5 21,393.1 871.6 22,1900.8 871.6 21,1574.8 871.8 34,1653.9 873 18,1591.2 873.1 43,
179.9 873.1 24,89 873.2 30,839.8 873.3 38,87.3 873.3 36,1683.8 873.7 20,85.5 873.8 25,1947.7 873.9 15,1727.6 874 17,209.6 874.8 31,208.2 875.2 35,219.6 875.4 23,1293.7 876.5 29,
142.1 876.7 18,158 877.1 22,1640.2 877.2 20,1827.6 877.7 22,1960.3 877.8 19,1977.9 878.3 18,810 878.5 29,371 878.6 19,1507 878.7 27,1505.7 878.8 36,1504.5 878.8 27,1901.6 879 14,
1281.6 879.1 32,1304.8 879.3 18,170.8 879.3 17,1718 879.4 42,342.3 879.9 16,1693.1 879.9 27,1694.8 880.1 22,1740.2 880.4 16,807.3 880.5 28,252.5 880.7 33,1611.7 880.7 17,
1300.2 880.7 17,251 880.7 21,1704.5 881 35,1938.8 881 19,1539 881.1 32,1702.7 881.2 20,242.2 881.2 21,1590.3 881.6 19,210.6 881.9 19,1714.1 882.2 18,1553.9 882.7 25,1566.1 882.7 18,
1865.1 883 14,1745.2 883.1 32,142 883.2 19,843 883.6 31,874 883.6 23,288.6 883.8 30,1750.9 883.8 25,1620.7 883.8 16,1800.8 884 23,296.4 884.3 23,1781 884.9 17,148.1 885 24,
275.3 885.2 17,1695.1 885.2 16,453.1 885.3 28,488.8 886 29,350.7 886 19,1213.9 886.1 32,872.3 886.3 33,1810.2 886.4 26,1673.7 886.6 21,462.1 886.6 16,451 886.7 19,1633.8 886.8 22,
1776.4 886.8 25,85.7 886.8 24,1811.6 886.9 24,94.1 887 30,730.8 887 30,969.7 887 32,1684.6 887.2 15,98.5 887.2 37,342.3 887.2 24,466.1 887.8 17,1788.4 888 18,235.7 888 18,
1817.3 888 27,874.1 888.1 29,517.4 888.2 35,176.5 888.2 26,373.8 888.2 21,605.7 888.4 33,359.1 888.4 17,171.8 888.5 30,758.2 889 26,158.4 889 27,573.9 889.2 15,151.4 889.3 37,
942.9 889.4 66,240.5 889.6 29,167.2 889.7 39,837 889.8 18,129.7 890 42,1737.1 890.2 14,535.9 890.3 19,406.7 890.6 21,1609.3 890.7 30,1302.5 890.8 17,180.5 890.9 28,147.8 891 79,
125.9 891 43,1298.6 891.2 18,102.9 891.2 37,1613.8 891.4 26,1408.3 891.4 22,20.7 891.5 41,176.3 891.5 28,144.8 891.5 57,1785.9 891.6 21,489.3 891.8 14,1618.5 891.9 22,
1401.7 891.9 28,1805 892.2 17,106.1 892.3 48,18.2 892.3 37,114.9 892.4 60,88.3 892.5 35,410.3 892.5 26,157.8 892.5 49,194.5 892.5 18,1861.6 892.6 18,1589.7 892.6 14,192.9 892.8 30,
500.5 892.8 29,148 892.9 40,80.1 892.9 31,1636.4 893 24,113.2 893.2 53,626.1 893.6 19,85.5 893.7 30,736.8 893.7 27,1847.2 893.9 26,1898.1 893.9 23,107.9 894 51,47.7 894.1 20,
1295 894.4 33,1844.4 894.6 31,1631.2 894.7 43,176.4 894.9 23,1850 895.1 18,215.1 895.5 18,1596.7 895.8 18,157.4 896.4 36,1623 896.7 22,127.2 896.7 40,115.5 897.2 96,1271.3 897.2 13,
1053.4 897.3 29,104.7 897.6 44,123.3 897.7 58,193 897.7 22,284.8 897.8 36,25.4 897.8 18,101.2 897.9 33,1043.5 898 45,1397 898 17,102.9 898.2 70,237.3 898.2 19,283.5 898.5 54,
161 898.6 52,282.1 898.7 31,1546.5 899 25,1924.8 899.6 15,292.1 899.7 52,106.6 899.8 47,1868.1 899.9 18,323.2 900.5 18,1553.7 900.5 25,96.5 901.8 35,1914.6 901.9 29,469.3 902.1 19,
578.5 902.1 37,95.8 902.1 21,1915.7 902.2 56,116 902.6 63,1585 902.7 16,1264.6 902.9 16,1917.1 903 29,991.2 903 50,1622.9 903.2 27,1639.1 903.3 18,1916.2 903.3 34,512.4 903.7 33,
531.8 903.8 27,111.4 903.9 51,105.3 903.9 72,215.6 904 45,1494.6 904 14,554.4 904.2 34,497.2 904.2 21,214 904.4 57,984.8 904.5 15,99.2 904.6 34,113.2 904.6 42,991.6 904.8 19,
485.4 904.8 43,308.1 904.9 19,42.3 905 17,214.9 905.4 19,487.6 905.4 43,1423.2 905.5 23,176.7 905.5 18,474.6 906.1 22,1290.6 906.2 19,159.5 906.5 38,157.8 906.6 60,276.3 906.8 20,
156.1 906.9 46,314.3 908.1 25,1285.2 908.2 26,748.5 908.6 24,281.6 908.7 18,1659.4 909 15,318 909 21,1678.5 909.4 17,127.4 909.7 29,23.5 910.1 23,229.8 910.1 15,8.8 910.2 42,
857.3 910.3 24,136.1 910.4 26,459.3 910.7 19,1105.2 911.9 14,174.3 912.2 23,1129 912.5 19,113.5 913.1 35,275.1 913.6 21,122.9 914.1 28,1980 914.7 21,151.1 915 19,575.6 915 16,
1981.4 915.2 30,46.9 915.2 57,203 915.5 15,42.3 915.8 16,1302.1 915.9 16,47.1 916.3 41,71.1 916.6 38,1612 916.8 13,1939.6 916.8 17,512.3 917 24,383.9 917.4 22,21.8 918.1 30,
62.9 918.9 21,14.3 920.1 21,647.5 922 19,285.5 922.1 19,283.9 922.7 22,181.7 924 31,1198.9 925 19,949.1 925.6 16,7.9 925.6 25,692.4 925.9 18,1962.8 926.2 14,933.4 926.6 16,
1973.7 928.1 25,1975.5 928.9 20,1258.1 928.9 14,511.7 930.3 15,709 931 15,941.8 931 27,867.7 932.9 17,916.5 933.2 56,1232.6 933.9 33,1262 934.3 18,1813.4 934.4 19,1798.1 935 19,
461.5 939.9 14,1314.1 941.2 17,422.6 942 21,936.7 942.2 17,830.4 942.7 19,1664.7 943.2 36,717.8 943.9 18,601.1 944 15,1681.4 944.1 23,1689.2 944.3 22,1725 944.6 20,1304.2 945 13,
586.1 945.1 15,1728.5 945.7 28,1634.6 945.7 18,1698.2 949 19,582.3 949.8 15,1204.6 950.3 25,1709.8 951 25,1996.3 951 17,1782.5 953 17,1666.2 953.3 15,99.9 953.9 17,117.8 954 15,
1632.3 954.3 38,1470.4 955.3 20,374.2 955.6 25,1767.1 955.8 51,1752.5 956.6 20,1393.6 957 14,1710 957 15,1877.1 957.8 19,1810.7 957.9 17,1771.3 958 42,111.3 958.1 14,
1755.2 958.3 30,1336.2 959.3 16,1755.9 959.5 25,1105.6 959.9 21,1760.6 959.9 29,1769.1 960.1 56,1775.7 960.2 98,451.5 960.2 17,264.3 960.3 20,1430.6 960.8 20,1784 961.1 16,
1776.2 961.9 107,1772.2 961.9 58,1252.2 962 15,1781.9 962.9 67,1793.9 963.5 27,1776.1 963.6 49,307.5 963.8 27,1219.2 963.9 14,1780.9 964 58,1367.1 964.1 13,1947.9 964.2 21,
1715.7 964.3 20,1911.9 964.9 16,1265.4 964.9 15,1826.4 965.5 28,1951 965.6 30,1787 965.8 29,1627.1 965.9 23,1593.3 966.9 20,1710.6 966.9 23,1666.2 967.5 26,1953.6 967.9 31,
1622 968 22,1831.3 968.1 17,1766.4 968.9 28,1754.1 968.9 47,1870.9 969.1 34,1527.2 969.4 26,1955 969.8 27,1757.2 970 29,1986.3 970 16,1721.8 970.3 24,1575.7 970.4 22,
1501.6 970.4 20,1914 970.4 35,1306.4 970.7 21,1812 971 26,1813.8 971.2 30,1751.5 971.3 51,1851.4 971.3 28,1445.4 971.6 34,1746.8 971.7 24,1946 971.8 22,1753.9 972 99,1937.7 972 17,
1755.7 972.1 57,1877.8 972.1 38,1550.9 972.2 18,1883.2 972.2 25,1831.1 972.7 23,1870.2 972.7 44,469.1 972.8 21,1762.3 972.8 21,1927 972.9 33,1879 972.9 45,1931.7 972.9 27,
1382.9 973.2 21,1450.4 973.6 16,1912.4 973.8 34,1880.5 973.8 27,1749.8 973.8 34,1797.7 973.9 34,883 974.1 23,1903.8 974.4 43,1330.8 974.5 26,1802.3 974.6 55,1796.4 974.9 70,
1761 975 52,1889.3 975.3 49,1890.9 975.3 44,1922.6 975.4 24,1800.4 975.5 86,1912.7 975.7 36,1402.7 976 17,1944.8 976.2 23,1882.6 976.3 29,1914.5 976.5 34,1973.2 976.5 26,
1852.2 976.7 38,1756.6 976.7 28,17.5 976.8 21,1846.1 976.8 37,1758.1 976.8 43,1766.8 976.9 67,1762.6 976.9 49,1902 977.6 45,1864.7 977.9 42,1940 978 32,1987 978 18,1270.2 978 15,
1758.9 978 23,1860.3 978 79,1810.2 978.2 33,1955.1 978.3 22,1831.3 978.4 20,1847.6 978.4 45,1866.1 978.5 37,1995.2 978.6 21,1768.1 978.6 40,1902.8 978.7 58,1853.6 978.7 34,
378.5 978.7 19,417.6 978.8 38,416.2 979.1 33,1251.2 979.5 16,1904.2 979.7 52,1958.2 980 25,1865.4 980.1 30,171.4 980.1 23,1287.7 980.2 18,1785 980.3 27,1849.5 980.9 38,
1251.3 980.9 22,1804.9 981 38,383.9 981 23,1788.9 981 49,1217.6 981.1 18,1623.8 981.4 26,1625 981.6 50,1841.7 981.6 63,1615.4 981.7 31,1617 981.8 50,1212.4 981.9 17,1618.4 982 32,
1600 982 18,1773.6 982.3 42,1626 982.6 23,1816 982.9 52,203.6 983 23,1126 983 14,1778.1 983.1 71,1829.4 983.3 25,1779.8 983.4 91,1885.7 983.8 20,1773.6 983.8 30,1874.8 983.8 38,
1768.7 984.2 31,1881 984.2 25,1879 984.2 40,899.1 984.3 43,202.4 984.3 19,1626.1 984.5 16,1820.6 984.6 21,1803.8 984.7 24,1780.8 984.7 49,1655 984.8 14,1792 984.8 24,
1777.1 985.3 30,1841.6 985.7 22,886.8 986.1 21,1893.6 986.1 40,1174 986.9 15,281 987.1 15,1919.1 987.1 17,1894.9 987.1 56,1993 987.5 19,1981.3 987.6 18,968.7 987.9 22,
1979.4 988.1 23,1431.5 988.4 21,968.7 988.7 43,1980.9 988.8 31,1982.8 989 23,1874.6 989.3 21,1269.6 990 22,1354.5 990.1 20,1769.6 990.2 21,1929.5 990.3 22,1773 990.5 43,
224.3 990.8 19,1905.1 991.2 48,1219.8 991.3 13,1916.8 991.6 17,1375.3 992 14,1940.8 992 21,222.9 992 15,1776.4 992 26,1883.3 992.3 35,1949.1 992.3 26,1902.9 992.8 34,
1884.9 992.9 72,1363.1 993.2 26,1873.3 993.4 26,1950.9 993.6 27,1877.7 993.8 26,1880.5 993.8 43,1871.1 993.8 37,993.4 993.9 28,1659.1 994 29,1891.7 994.2 75,1898.1 994.5 22,
1904.6 994.8 36,1925.9 994.8 21,1783.9 995.3 16,1877 995.3 20,1893 995.3 55,1322.9 996.2 13,1774.2 996.9 18,1439.1 997.3 22,1921.3 997.9 60,1977.1 998.2 23,1395.2 998.4 14,
1865.4 998.8 24,1168.1 998.9 21,317.6 999.1 14,1926.3 999.2 37,1867 999.3 27,1913.3 999.5 59,749.1 1001 16,1923.8 1001.1 30,1281.4 1001.8 18,1618.1 1001.9 19,1285.2 1002 17,
1918.7 1002.2 55,1681.9 1003 24,1929 1004 27,1932.2 1004.1 21,1210.2 1004.2 15,1664.3 1004.4 23,1926.2 1004.8 28,1409.9 1004.8 28,1495.9 1005.1 14,1978.2 1005.1 37,1276 1005.2 29,
1715.1 1005.2 31,1716.9 1005.6 39,1440.4 1005.8 25,1896.3 1005.9 45,1045.4 1006.9 19,1222.4 1007 16,1900.2 1007.1 21,1215.1 1007.1 32,1240.4 1007.2 23,1264.3 1007.4 14,1984 1008 36,
1922 1008.1 37,1940.2 1008.1 25,1366.2 1008.1 23,1788.3 1008.2 24,1218.8 1008.8 16,1920.2 1008.9 25,1802.3 1008.9 27,1243.4 1009.2 20,1803.8 1009.4 31,1256.8 1009.5 16,
1216.4 1009.5 29,1942.8 1009.8 35,1824.9 1009.8 25,1282 1009.9 21,1926.5 1010.2 28,1881.2 1010.2 18,1460.5 1011.2 14,1204.8 1011.2 22,1209.8 1012 14,1807.7 1012.2 20,1969 1012.3 18,
1180.9 1012.5 19,1217.4 1012.7 17,1243.5 1012.9 24,1222.4 1013 35,1143 1013.8 14,1404.4 1013.9 15,1217.9 1013.9 25,1945.7 1014 29,1934.7 1014.1 37,1222.4 1014.3 19,1266.1 1014.7 15,
1426.9 1015 15,1872.7 1015.4 22,1180.6 1016.1 18,1923.1 1016.2 33,1170.2 1016.2 13,1938.9 1016.5 31,1374 1016.7 14,1368.3 1016.9 30,1926.3 1017.3 32,1318.7 1017.8 14,1295.3 1018 17,
1504.4 1018.6 23,1299.1 1019 24,1295.8 1019.1 32,1505.2 1019.1 42,1296.3 1019.9 21,1505.7 1020.1 27,1185 1020.1 21,1191.6 1021 16,1472.4 1021.9 21,1727.3 1022.1 23,1352.8 1023.3 23,
1319.2 1024 22,1365.4 1024.4 20,1165.4 1024.9 31,1356.3 1025 24,1370 1025.2 25,1356.9 1026.2 19,1430.8 1027.8 14,1670.3 1027.9 19,1810 1028.1 29,1671.6 1028.4 29,1813.3 1028.5 15,
1806.5 1028.7 23,1254.7 1028.8 24,1184.1 1029 33,1366.2 1029 29,1810.2 1029.7 21,1174.2 1029.9 13,1776.1 1030 19,1171.2 1030 18,1397.5 1030 19,1366.5 1030.1 41,1419.1 1030.2 14,
1327.6 1030.9 14,1171.4 1031.3 41,1302.2 1031.8 13,1619.4 1032 35,1171.3 1032.4 25,1618.1 1032.8 42,1354.1 1033.7 20,1223.9 1033.7 17,1195.5 1034 32,1257 1035.8 26,1189.3 1036 24,
1185.7 1037.1 16,1300.1 1038.1 27,733.5 1038.1 20,1304.1 1038.1 29,1604.7 1038.5 18,1300.7 1039.3 53,1217.8 1039.3 21,737.5 1039.7 22,1408.2 1040.1 16,1300.8 1040.5 29,
1217.9 1041 35,1623.8 1041.3 24,1613 1041.5 24,1273.7 1042 20,1197.3 1042 36,1446.6 1042.1 17,1217.7 1042.4 14,1290.6 1043 22,1197.3 1043.4 27,1274.1 1043.4 15,1269.9 1043.9 15,
1663.8 1044.8 23,1278.5 1044.9 15,1494.2 1045 19,1243.4 1045.3 19,1259 1045.9 16,1345.1 1046 24,1393.3 1046.2 15,1446.8 1046.9 13,1504.3 1047 30,1216.1 1047.1 25,1505.9 1047.2 42,
1259.1 1047.2 30,1345.4 1047.5 18,1394.1 1047.8 19,795.8 1047.9 31,1234 1048 14,1507.1 1048.1 34,1504.8 1048.4 21,1490.5 1048.8 15,1225.7 1049.6 17,1340.8 1049.9 28,
1247.5 1050.1 23,295.7 1050.2 14,1370.4 1050.8 25,1341.3 1051 22,1407.1 1051 20,1875.1 1051.1 27,1247.7 1051.2 47,1266.5 1051.7 17,725.2 1054 22,1660.8 1054.1 14,1333.3 1054.9 18,
1361.1 1054.9 21,1271.6 1055 26,1210.5 1055.1 22,1500.6 1055.2 14,1374.5 1055.3 16,725.1 1055.4 15,1257.4 1056 17,1267.6 1056.1 19,1333.6 1056.1 32,1272.5 1056.3 19,1334 1057.4 19,
1262.4 1058.2 13,1370.8 1059.1 21,1354.3 1059.7 19,1233.3 1059.9 14,1262.8 1060 21,640.5 1060.1 14,1322 1061 16,1274.9 1061 25,1424.2 1062.1 18,1345.1 1062.2 15,1372.9 1065.7 15,
607 1066.2 22,163.2 1066.3 15,1289.1 1067 17,162.1 1067.7 23,1377.3 1068.2 15,1355.4 1068.6 26,219.6 1073.9 18,235.6 1074.3 14,329.6 1074.9 17,499 1079.9 17,1500.9 1080.1 21,
473.8 1081 27,413 1083.9 22,384.2 1091 21,312.8 1092.9 30,227.8 1093.1 13,1212.7 1093.8 18,1262.6 1094.2 14,311.3 1094.2 26,370 1095.2 15,428.6 1095.2 24,1259.2 1095.3 21,
1448.8 1095.6 15,1393.4 1097 22,302.2 1098.1 19,1466.1 1098.8 42,1266.2 1099.6 13,1467 1099.9 45,1369.4 1100.2 16,1358.3 1101.8 13,1320.1 1102.2 15,556.2 1102.9 15,1363 1103.2 15,
457.5 1103.4 24,1320.4 1103.9 20,1243.7 1104.1 18,1521.2 1104.1 14,638.1 1104.2 14,1363.6 1104.9 26,821 1105 17,51.4 1105.5 33,1849.1 1105.9 17,950.5 1106 17,56.1 1106 32,
522 1106 15,1276.5 1106.1 13,1364.1 1106.4 17,47.8 1107.9 21,574.6 1108.1 15,837.8 1108.7 17,48.9 1108.9 31,901.7 1109 17,722 1109.1 14,1327.7 1109.2 12,1294.5 1109.9 15,
1225.5 1110.1 13,586.3 1110.8 18,837.5 1112 20,617.8 1114.1 14,416.4 1115 20,415.5 1115.9 24,1116.5 1116.1 16,632 1119.4 14,699 1119.8 16,1372.3 1119.9 25,614.6 1119.9 15,
1366.8 1119.9 14,631.6 1121.1 18,614 1121.4 16,1378.3 1123 16`;
  const STROKES = `
1050.7 758.6 1.95 165 0 0 0 0 0 62 41 23 31,1053.4 758.4 1.95 160 0 0 0 0 0 62 43 26 47,1046.4 760.3 1.95 150 0 0 0 0 0 30 58 46 62,1043.4 759.2 1.9 110 0 0 0 0 0 20 58 48 12,
1023.2 765.2 1.95 130 0 0 0 0 0 41 44 33 17,1025.8 765.3 1.9 120 0 0 0 0 0 37 46 35 29,1018 767.6 1.9 120 0 0 0 0 0 18 55 44 53,1014.8 768.6 1.8 110 0 0 0 0 0 14 55 44 83,1045.2 778 1.95 110 0 0 0 0 0 22 74 64 9,1048.6 778.1 1.95 105 0 0 0 0 0 22 74 64 19,
648 738 84 520 -4 3 0 -1 5 10 60 48 24,
43.4 727.8 16.1 179 -1 -7 -8 1 5 19 42 38 21,283.8 733.5 16 103 -5 11 1 2 2 18 42 44 87,720.2 736.3 22.3 124 -32 10 2 0 1 15 58 45 15,633.7 736.5 30.8 254 7 -24 -22 8 1 14 48 45 60,
1816.4 737 12.7 274 -7 -2 12 -3 3 13 42 20 77,508.1 737.8 11.3 222 -6 -1 18 -1 2 11 45 20 92,579.9 737.9 9.1 250 -34 4 1 7 6 13 69 57 0,139.5 738.3 7.6 58 0 -1 -2 0 3 24 42 44 19,
763.5 738.9 30.8 105 -7 3 4 -6 4 21 53 55 30,94.7 739.2 9.5 99 -13 -4 0 1 6 22 79 64 14,669.2 739.2 2.7 83 -5 -2 3 -3 2 23 42 27 89,98.1 739.4 53.8 100 -3 10 -5 0 4 36 63 60 77,
79.1 739.4 6.1 183 -4 15 6 2 5 32 74 27 17,308.3 739.9 8.4 106 5 2 -1 3 6 28 43 42 72,683 739.9 19.8 139 -13 -1 5 -1 7 37 57 50 67,661.4 740.6 6.2 174 -25 3 2 3 6 19 52 41 77,
367.6 740.7 15.2 169 -12 6 -1 -2 2 17 47 42 41,128.5 740.7 10.7 50 -1 1 5 5 3 25 65 51 26,27.7 740.7 54.2 133 -16 -3 0 -2 10 18 42 49 13,
319.6 740.8 47.2 156 9 8 -4 -2 7 35 50 45 74,424.6 740.8 19.6 241 19 4 -19 3 11 15 53 20 98,322.3 740.9 7.3 116 -13 0 7 -5 9 21 47 49 78,
1629.4 742.1 17.3 120 3 7 -3 -3 4 15 68 34 36,85.5 743.7 2.3 100 10 6 0 -3 4 32 96 54 20,741 744.3 28.6 88 11 -1 -10 -1 2 15 55 60 23,79.6 745.1 7.1 156 -7 -6 7 1 9 119 54 28 4,
71.9 745.8 2.7 93 1 6 4 7 7 45 80 44 17,45.4 745.9 12.5 89 -2 -4 -5 -4 7 23 67 58 28,103.4 746.1 14.3 73 3 0 -4 -2 3 20 68 69 72,81.8 746.3 2.8 106 0 4 1 2 2 53 88 68 8,
938.8 746.6 8.3 232 12 16 -7 7 17 18 42 20 7,675.7 749 32.4 163 8 4 -12 5 5 14 56 46 38,127.9 749.7 16.2 113 -1 9 -4 3 4 14 48 39 81,101.2 750.5 11.2 114 -5 3 4 -7 1 25 73 75 34,
963.6 750.7 2.8 112 3 2 -6 -1 11 37 42 35 77,1575.1 751 15.8 154 -5 23 -7 6 3 12 42 20 70,45.2 751 3.3 51 -2 4 2 2 3 37 42 33 79,32.7 752.1 7 70 1 2 -5 0 2 27 44 54 28,
938.1 752.1 3.9 116 -6 8 -11 -6 2 30 50 20 97,1647.2 752.2 14 204 3 -2 -2 4 3 11 43 44 43,53.1 752.7 42 156 -26 -7 13 0 7 51 71 64 40,55.2 753.2 7.7 136 -5 -5 18 5 3 30 81 69 79,
266.3 753.6 18.8 203 -12 -7 7 6 4 13 42 20 25,6.2 753.7 8.3 109 0 1 -1 2 2 29 69 62 3,928.3 753.9 6.8 68 1 -1 1 -4 4 38 43 21 24,71.5 754.5 4.4 109 -7 2 3 0 4 23 96 92 17,
44.9 754.5 8.9 60 -10 2 6 3 5 24 96 80 29,17.8 754.6 4.1 78 2 4 -4 -5 5 28 63 59 35,927.4 754.8 4.2 102 -5 3 6 -6 3 73 42 20 84,114.9 755.1 11.1 96 2 5 -6 -5 6 25 72 67 45,
945.4 756 6.6 57 0 -1 8 -5 2 108 42 24 24,977.5 756.1 9.5 115 12 13 -3 1 1 22 46 28 6,944.7 756.3 9.3 67 -11 5 -7 -3 2 60 42 31 75,893.1 756.4 5.3 136 8 6 -11 -3 15 37 42 31 47,
939.1 756.4 15.6 141 -5 -10 19 0 4 87 53 31 97,902.1 756.8 2.4 57 -5 1 5 3 2 43 42 30 76,999.1 757.1 4.8 124 11 -3 -9 0 9 18 48 49 0,926.1 757.1 3.7 132 11 -9 1 -3 1 33 42 20 53,
910.9 757.5 4.4 56 -8 -7 4 3 5 25 42 20 60,217.6 757.5 40.3 109 -4 1 -13 -7 8 14 42 54 43,940.3 757.5 5.8 91 1 2 0 1 1 59 88 84 99,1007.8 757.8 3.2 120 9 -3 4 -7 5 30 42 23 47,
901.4 758 2.3 101 -3 2 6 8 7 69 49 34 21,944.6 758.8 4.1 58 1 10 4 -2 3 39 96 33 71,907.8 758.8 4.9 127 2 1 3 4 8 69 47 20 8,78.8 759.5 10.2 90 -3 3 0 4 4 20 59 49 61,
335.1 759.9 18.6 142 -7 -6 10 4 5 15 51 34 32,959.6 759.9 2.4 101 7 4 1 2 10 58 42 25 69,944.6 760 2.3 76 1 5 -4 -3 9 130 42 20 71,948.5 760 5.5 101 6 4 6 2 4 87 42 20 29,
923.8 760.1 4.1 115 -16 -7 0 7 6 64 42 20 50,127.9 760.1 14 108 1 0 -5 1 3 18 73 69 55,35.5 760.3 14.7 112 4 6 -1 4 12 23 51 42 72,954.3 760.4 2.4 70 10 -4 0 -5 7 50 44 20 60,
956.9 760.7 6 111 -7 -3 8 4 10 58 42 20 80,92.6 760.8 49.1 144 4 6 -22 -7 10 26 45 53 97,103 761.7 7.8 119 -2 1 9 -7 4 19 42 40 16,972.6 762 3.4 126 -1 -2 -3 1 9 70 49 31 86,
939.5 762.6 3.5 103 -8 -7 7 1 10 138 50 34 83,954.8 762.6 2.7 106 -7 2 4 -7 8 78 43 20 60,62 764.2 12.2 104 -20 -5 9 -1 1 16 70 90 22,939.8 765.3 4 110 15 5 2 -7 19 43 88 64 7,
1535.3 765.4 4.1 90 -4 -3 3 2 8 19 42 32 93,810.2 765.7 4.9 159 8 12 -2 -4 17 29 50 46 37,978.4 766.3 3.8 129 -7 9 8 1 13 72 43 27 18,830.9 766.8 3.8 134 2 1 -14 -2 5 26 42 20 83,
845.6 767.2 2.4 95 -6 -4 1 1 13 25 44 32 6,969.5 767.4 3.1 105 0 -5 4 2 1 27 52 33 74,893.4 767.9 3.2 104 1 -6 -3 -1 4 37 47 41 42,889.4 768 7.9 113 -2 7 3 6 13 54 44 28 34,
839.8 768.7 6.4 139 4 -12 -3 -1 10 53 45 28 64,883.9 768.8 3.6 104 2 3 -2 -7 3 36 43 25 69,835.8 769.9 2.6 52 7 -5 -2 -6 2 25 46 20 11,890.3 772 2.4 73 -5 -6 1 -4 13 27 60 51 60,
1525.7 773.6 11.7 181 26 7 -4 -6 8 35 42 20 72,1520.2 774.1 3.7 66 0 6 4 5 1 92 69 48 8,525.4 774.5 7.2 108 4 -10 -3 2 8 14 42 48 97,1506.9 774.7 2.5 91 -9 -6 -1 2 5 37 42 20 13,
1527.1 774.7 15.8 111 -11 10 6 6 12 27 48 28 86,1789.5 775 6.5 193 6 16 -22 1 7 19 42 23 81,1511.3 775.4 2.8 83 11 -5 -1 1 6 105 51 32 29,
1519.5 775.5 12.5 139 1 1 6 2 5 122 60 39 25,1516.5 775.6 6.4 119 -19 -1 3 2 6 48 88 77 89,1518.2 775.9 2.3 56 -1 3 0 -7 5 76 42 20 26,1497.4 776.1 5.5 95 1 -5 10 0 14 18 80 33 45,
1521.1 776.4 2.8 52 -4 3 7 2 5 86 42 23 38,1484.4 776.5 9.9 130 2 5 -39 -4 9 13 74 51 62,1528.6 777.2 2.3 94 -7 5 3 6 3 56 63 31 69,1724.1 777.3 5.7 165 -12 1 -5 5 7 27 42 29 8,
1739.5 777.8 9.6 176 -7 -6 3 4 3 13 42 44 78,1513.8 778.2 12.1 299 38 6 -2 5 5 21 42 20 2,396.8 778.7 3.3 123 14 8 0 -4 11 20 49 44 81,1701 779 30.1 173 1 8 -6 4 7 14 42 21 39,
714.1 779.5 3.8 133 4 6 1 -1 8 19 42 37 61,1759.9 779.5 20.1 161 -2 27 -13 -2 9 17 42 20 90,1780.3 779.7 3.6 128 6 -7 7 0 15 25 42 25 13,
1863.5 779.8 4.1 136 0 3 17 1 10 15 42 38 92,1471.1 780 4.1 121 9 -1 -8 -1 11 34 42 32 55,80.2 781 35.7 109 1 0 -10 -6 11 14 42 33 89,11.8 781.7 11.4 247 -8 7 26 -6 1 13 52 45 97,
625.4 781.8 3.8 134 -16 10 0 -2 11 19 43 20 17,17.4 783.3 4.3 139 -3 11 5 2 5 35 42 28 35,904.6 784.7 5.2 130 -7 8 1 0 3 16 42 32 15,225.1 786.2 26.9 127 -1 -3 -35 8 7 11 65 51 49,
171.3 786.5 36.2 168 -24 4 28 3 5 14 42 29 72,633.1 787 5.4 118 12 3 -3 -5 6 21 42 20 28,892.1 787.3 3.5 114 -4 0 6 -1 8 29 42 35 33,1455.1 788.2 6.8 105 0 3 0 7 9 16 66 29 70,
578.2 788.5 5.9 119 7 -5 -9 6 15 19 60 55 12,622.9 788.9 9 109 -6 2 -2 -4 10 41 46 33 6,676.4 788.9 4.3 107 -3 -5 2 -1 3 49 42 20 38,668.3 789 2.3 101 -7 2 3 6 3 45 42 20 58,
632.8 789.1 3.6 83 4 0 -7 4 3 29 47 31 28,648.2 789.1 5.2 110 2 -8 -1 3 2 24 42 20 83,566.8 789.2 2.5 106 2 -2 -3 5 2 21 42 24 59,639.2 789.3 5.6 92 2 -1 9 3 22 57 45 33 29,
661.7 789.4 6.6 118 7 3 -16 -4 21 70 42 30 27,621.6 789.4 2.5 61 -9 3 1 3 5 29 54 45 48,612.2 790.7 2.8 112 8 2 -3 0 15 25 69 44 82,10.6 790.7 12.4 143 -6 -7 -4 -4 6 25 55 48 82,
690 791.2 2.9 74 5 -5 -2 -4 10 33 42 38 54,686.7 791.5 4.2 121 -8 -6 -9 -6 22 60 42 24 32,1510.5 791.6 2.4 104 5 -1 -5 -1 4 22 49 20 6,680.2 791.9 2.3 78 10 6 0 4 10 104 42 33 97,
657.8 792.2 2.7 105 4 -7 -7 -2 5 27 96 80 72,563.5 792.3 4.9 103 -1 -10 -9 -2 21 27 51 36 28,1508.5 792.4 3.3 115 -8 -8 5 -3 8 31 45 46 61,
251.3 792.4 25.7 103 2 -5 -5 2 4 13 58 45 76,649 792.8 2.7 50 9 -1 2 1 7 57 49 32 59,568.3 792.9 2.6 108 3 7 6 -2 15 20 66 39 15,1599 793 26.5 124 20 10 -22 -3 7 10 42 64 73,
650 793.4 3.3 99 -6 -8 0 0 13 90 88 70 15,657.3 793.9 10.9 63 4 -5 0 -6 1 59 42 20 82,664.4 794.1 4.3 78 -9 6 -4 -3 5 69 57 54 70,598.6 794.2 2.3 101 6 -6 1 1 4 23 42 20 12,
712.1 794.3 7.1 100 0 -4 4 1 5 27 56 41 18,670.5 794.3 9.8 50 -11 -14 -4 5 1 71 47 32 20,658.6 794.4 3.2 100 1 -6 -2 -4 4 117 54 43 49,656.3 794.8 2.3 80 -1 5 4 6 6 54 88 92 82,
672.5 794.8 4.4 106 -16 5 -2 -3 7 111 51 34 11,668.9 795 14 163 14 -18 -21 5 2 89 88 68 13,591.1 795 5.2 133 -12 13 -10 -4 1 24 42 20 24,677.9 795.2 2.7 73 10 1 -1 -4 4 97 88 41 32,
678.4 795.4 2.4 97 -10 -6 -1 5 5 73 88 23 65,419.5 795.7 11.5 195 -12 19 3 -3 16 14 42 33 96,26.3 795.8 17.9 102 -3 -2 -3 -4 4 23 42 37 49,
196.9 795.8 33.7 126 18 11 -16 0 14 14 48 25 61,670.5 796.2 2.5 60 5 -4 5 2 4 77 42 20 94,604.4 796.4 6.4 141 -14 -11 13 -5 11 34 42 20 32,
594.2 797.3 4 138 -9 -1 -3 -1 1 35 42 20 84,602.2 797.4 3 52 -2 7 10 2 4 37 42 20 44,589.3 797.8 7 91 -8 0 7 -2 1 30 42 33 98,267.2 797.8 10.1 93 -2 3 4 0 4 16 77 43 69,
679.7 798 4 68 -2 1 -1 -2 5 66 55 41 49,667.8 798.3 2.7 94 -5 -7 0 1 22 107 55 38 56,1546.9 798.8 2.7 72 2 -4 -4 -2 7 22 51 40 77,688.3 799 3.8 56 -3 -2 0 5 3 36 96 92 45,
601.9 799 2.6 106 -2 6 1 -4 5 76 74 45 44,617.5 799 3.3 73 -7 -1 5 -3 4 48 54 40 53,609.7 799.1 2.5 91 0 1 0 -1 3 66 53 35 21,663.4 799.2 2.8 79 -3 -7 5 4 3 51 55 23 15,
586.4 799.4 6.7 86 9 -2 -3 7 9 24 42 20 31,609.5 799.4 11.4 96 -6 -6 14 0 2 62 46 28 56,678.5 799.6 10.8 60 11 10 -3 8 1 37 54 31 28,691 799.7 5.2 50 11 2 2 3 7 122 42 20 49,
691.2 800.1 5.1 98 6 0 -4 1 4 107 63 55 54,1562.9 800.2 20.5 127 -1 3 8 -1 3 15 53 35 41,661.8 800.3 2.3 98 2 0 7 1 20 117 55 41 27,688.2 800.4 2.4 50 -9 -5 -1 -3 7 52 81 74 35,
677.3 800.5 4.1 113 3 -1 5 -2 1 31 44 24 21,664.2 801 2.6 72 -5 -2 2 -7 4 38 61 41 66,693.4 801.4 2.3 50 1 -1 3 3 3 43 88 83 36,661.2 801.7 2.8 56 9 -6 2 -1 22 32 91 47 69,
646.5 801.8 9.5 80 0 0 2 -5 8 18 47 57 33,1726.8 801.9 12.7 111 -8 -1 16 -5 8 17 72 65 33,409.3 802.5 3.5 109 7 -5 -1 2 5 25 50 20 30,
1770.4 802.5 15.5 120 0 -11 -14 3 6 10 65 67 62,1866.3 802.6 4.3 125 0 9 -13 -5 8 23 42 20 93,430.5 803.5 4.6 140 -10 6 -1 0 14 18 44 37 6,
136.6 803.7 8.5 67 -2 -3 2 -3 4 24 42 25 49,182.4 804.6 43 120 -25 -28 24 -3 7 14 42 36 45,304.6 804.7 21.3 136 0 0 -2 -2 14 20 42 26 30,
493.4 804.8 6.3 139 -15 1 11 1 16 15 42 37 49,1866.4 805.2 3.5 119 5 9 -5 0 15 67 46 34 93,115.9 805.3 32.8 113 -18 4 14 -5 5 51 57 49 67,95.3 805.4 6.4 89 -5 -4 5 4 3 35 56 50 75,
1976 805.5 3.1 117 3 7 1 0 4 18 42 32 53,1508.7 805.5 7.9 219 -20 6 12 0 7 14 42 20 88,480.4 805.8 6.4 111 -7 -1 7 4 8 23 47 42 69,142.5 805.9 8.4 81 -1 -5 -6 3 3 28 42 33 4,
115 806.1 12.3 60 0 2 -3 8 4 24 79 60 46,94.8 806.2 2.4 56 -1 -4 -2 3 2 27 96 87 2,70.4 806.5 6.5 194 -10 16 -10 -4 4 16 42 21 50,83.3 806.6 5.4 58 11 4 -4 -3 5 20 65 45 9,
1871.6 806.7 3.7 131 13 -5 2 -7 6 20 42 20 45,1664.7 807.3 3.2 95 3 -2 5 -1 6 46 50 34 0,1510.3 807.5 3 87 0 7 2 -1 11 34 56 49 79,217 808.2 11.2 145 4 16 17 7 12 15 42 20 87,
1883.1 808.9 6 181 -7 15 18 0 15 16 42 22 33,864.6 809.3 11.8 147 -5 -9 10 1 4 14 56 34 99,221.6 809.8 3.3 109 -3 -1 1 1 8 38 42 25 23,574.4 809.9 16.3 103 4 9 -4 -1 13 15 66 54 83,
210.7 810.4 2.3 55 -2 -1 2 8 1 27 52 37 31,132.2 810.7 2.7 83 -9 0 -2 3 6 49 50 38 77,443.7 810.9 4.4 88 -4 -7 5 3 2 24 53 48 75,440 811 16.3 101 -5 1 -5 0 8 42 56 52 23,
1775.6 811.1 18 137 -6 -5 3 1 3 15 51 50 23,190.1 811.2 15.9 63 5 4 0 -4 1 21 42 62 22,306.5 811.4 10.2 106 -8 6 -2 0 4 12 42 43 33,424.4 811.5 5.6 85 -5 -3 -3 -3 3 24 47 44 64,
131.7 811.5 5 127 -6 10 3 0 13 80 63 33 77,200.6 811.5 24.9 97 -8 1 2 -4 5 42 59 47 15,5.2 811.6 7.9 224 2 -20 -2 -7 22 27 42 20 97,27.8 812.2 4.7 152 -14 10 2 -2 3 17 42 27 42,
15 812.4 21.7 156 0 22 -22 -7 21 28 42 28 55,59.8 812.7 6.1 176 -7 10 18 -1 10 96 63 31 17,275.5 812.8 27.5 144 -22 3 -5 -1 6 14 42 26 7,109.8 812.8 2.5 96 1 6 -5 0 3 29 42 24 20,
118.4 812.9 11.6 50 2 6 8 -6 1 14 90 92 25,93.1 812.9 3.7 60 -1 -3 -1 8 2 26 43 37 2,36.7 812.9 19.3 138 -13 0 0 4 1 20 42 20 42,101.4 812.9 8.6 115 -3 -1 1 -2 15 64 49 32 7,
1796.4 813 4.3 144 -7 2 7 0 17 20 42 38 25,1445.7 813 5.4 135 -13 12 5 -3 1 11 63 55 94,120.2 813.1 8.7 91 -7 -5 -4 8 2 24 42 20 52,52.8 813.1 2.4 103 8 3 -2 5 3 50 43 20 55,
140.6 813.1 8.3 87 -1 7 -5 -6 5 33 42 29 44,170.4 813.3 9.2 128 -13 0 23 4 22 20 49 42 67,1452.1 813.3 2.9 73 4 7 2 1 15 29 56 53 97,1989.7 813.3 4.1 140 6 -7 -1 0 10 16 42 34 75,
68.5 813.4 3.3 123 -3 -4 -5 -4 7 98 63 30 32,1974.6 813.8 10.1 115 -6 -8 10 -1 3 15 42 29 67,1.6 813.8 3.1 119 -2 -7 11 -2 3 59 49 26 45,55.3 814 7.3 79 -16 1 5 2 6 25 73 36 87,
99.2 814.1 2.7 89 2 -2 1 -7 2 35 47 22 48,75 814.2 4.2 142 12 -11 3 -5 3 34 42 20 89,139.2 814.4 11.9 97 21 -13 10 8 4 24 42 20 44,69.4 814.6 2.6 106 5 -6 -5 -7 2 38 58 20 44,
875.3 814.9 18.3 101 -1 -6 -14 -3 8 13 86 53 90,94.4 815.5 9.6 212 -19 13 7 7 9 22 45 25 19,1080.7 815.9 15.1 108 0 -4 -2 -3 5 16 63 57 40,78.5 816 3.5 54 0 -1 4 -1 2 25 42 23 4,
1904.3 816.2 7.2 174 3 -3 17 -3 1 13 42 20 41,1711 816.3 15.9 115 -3 9 -8 4 9 13 53 52 97,10.7 816.3 16.7 84 0 -19 14 -6 7 17 42 20 81,
1043.3 816.6 11.1 175 -19 -5 13 -5 7 15 46 35 84,1925.1 816.9 13.8 169 -4 4 12 -7 4 21 42 36 29,123.8 816.9 11.7 59 5 1 -5 -6 7 30 47 37 52,
1894.3 817 3.5 128 -1 -9 11 -1 12 26 42 24 40,1688.3 817 3.5 92 -7 -1 6 -2 10 62 42 30 26,1693.5 817.3 3.1 118 7 -7 7 -1 7 22 42 20 52,126.8 817.5 23.9 140 -5 0 3 -5 5 40 42 25 30,
1579.4 817.9 4.5 105 5 8 -4 -3 10 15 79 57 27,159.3 818.7 19.1 83 -7 1 -1 -6 5 18 45 39 88,1141.3 819 9.5 109 -5 7 33 -4 5 11 56 50 97,
1739.1 819.1 32.5 173 -21 -14 28 2 10 13 42 51 76,1597 819.3 4.7 119 -6 -11 7 5 9 14 79 72 49,1031 819.9 7.8 116 -4 0 -5 1 3 15 50 36 20,
1115.2 819.9 12.8 115 9 -19 -10 4 3 17 42 34 56,1974.3 820.8 10.3 139 -25 -12 17 -1 9 18 42 32 75,1454.3 821 3.5 50 -1 -1 1 0 4 31 63 47 84,
1311.1 821 3.8 75 1 -1 15 2 16 19 59 55 90,1195.2 821.6 4.2 143 13 4 -5 -3 19 16 61 60 55,1653.5 821.7 4.3 83 -2 -5 2 -1 3 39 51 47 31,252.9 822 15.4 138 7 10 -10 -1 7 23 42 35 10,
249 822 2.9 105 -7 -3 1 -7 2 20 53 41 58,1225.7 822.3 7.8 110 -1 -15 21 1 10 16 78 70 58,1178.9 823.6 11.9 153 1 -2 -28 -6 2 11 71 62 47,1507.3 824.2 4.5 83 -4 -4 4 1 5 22 67 44 59,
1616.3 824.3 5.3 102 2 3 4 -2 5 24 43 33 59,1832 824.6 4.3 145 -8 2 11 -2 12 14 50 37 14,1527.9 826.2 4.8 84 -3 4 4 2 9 50 58 45 24,1434.5 827.9 2.7 91 -8 4 -3 -2 18 62 49 29 16,
218.1 828.1 26.9 101 -6 5 6 -7 6 19 50 38 59,1422.7 828.2 2.3 65 -7 -5 2 -7 21 28 47 37 87,1994 828.5 7.6 171 -1 -16 14 6 11 14 47 52 66,
381.3 828.7 13.6 102 -22 0 13 6 7 10 81 69 3,40.1 829 24.5 99 -9 -2 4 -5 10 13 54 34 52,516.3 829.2 15.6 197 29 8 -36 2 5 15 63 42 11,472.5 829.7 15.6 125 -1 7 0 -5 11 22 52 48 78,
1730 829.9 18.1 148 8 -15 -4 4 6 15 49 57 55,1948.8 830.3 15.8 139 4 -1 20 -7 9 13 42 42 68,1499.6 830.4 6.4 73 0 -4 5 -5 8 15 80 65 46,
118.5 830.5 10.9 71 10 -1 -11 -6 4 15 96 73 40,125.6 830.8 27.1 113 -14 -7 6 4 3 26 53 42 73,1967 831.2 5.1 162 -2 -8 9 -1 13 15 42 29 47,403 831.2 6.7 108 -16 0 12 6 7 15 51 53 39,
91.1 831.3 9.4 109 -12 3 13 7 13 13 63 61 74,1592.3 832.1 2.5 105 4 -1 6 -1 12 20 59 43 71,1100.1 832.2 6.7 85 -3 -5 3 -5 8 21 71 57 48,447.1 832.8 3.1 119 -1 8 2 1 2 17 68 60 75,
43.3 832.8 44.2 105 -9 4 -15 4 7 12 61 53 11,423.7 833.5 3.9 108 6 9 -3 4 9 19 55 46 68,392.3 833.7 6.7 98 -3 -9 8 3 10 22 65 63 22,434.2 834.4 4.7 67 -1 5 3 4 2 17 74 55 74,
1872.9 834.6 6.3 111 -3 -2 5 5 5 14 42 49 83,1591.6 834.8 2.3 61 -3 6 3 2 6 21 47 33 50,502.6 834.9 9.3 193 -22 22 4 2 8 14 46 50 9,431.3 835 10.9 132 -16 -5 11 -6 5 23 49 40 6,
851.3 835 8.9 182 -2 6 7 0 4 14 47 71 1,3.3 835.4 4.4 124 -5 -4 -4 -7 2 18 54 58 15,1548 835.5 7.7 130 -15 2 14 -3 3 21 48 23 23,484.8 835.7 9.3 198 -7 15 2 -1 3 22 42 28 8,
1093 835.8 14.5 108 -6 7 7 0 5 14 69 69 34,89.3 837.1 24.2 110 -15 3 -8 5 13 23 45 40 52,1812.1 837.4 3.9 137 0 4 5 0 8 15 61 45 65,471.3 838 5 161 -7 -7 3 6 4 12 70 27 85,
1587 839.2 7.3 114 2 -13 21 6 15 25 42 20 95,1558.7 840.1 3.1 95 3 -8 6 0 19 23 42 30 29,914.5 840.1 10.3 97 0 0 -3 -1 9 17 62 39 2,1593.3 840.7 4.1 104 1 -9 -1 -2 11 65 49 36 41,
1562 841.1 3 95 -9 -4 2 1 14 61 51 33 70,74.5 841.1 19.7 167 2 11 -6 -5 7 17 59 29 34,1574.8 841.6 5.6 115 -4 -5 2 4 22 57 42 20 42,1113.7 841.7 2.8 72 9 0 2 6 3 17 77 69 87,
1578.6 841.7 2.5 55 0 0 1 -1 4 45 88 92 24,107.4 841.8 8.5 113 2 15 -5 3 8 17 42 47 52,1581.9 842.1 2.7 89 1 0 3 -2 3 78 63 40 90,1670.2 842.1 9.4 94 4 3 3 3 11 13 85 67 91,
1718.4 842.1 3.4 78 0 5 6 1 7 41 56 49 53,1588.5 842.2 3.4 121 -7 -6 3 8 22 61 46 21 76,1607.5 842.6 2.6 107 3 -4 7 0 22 67 61 39 21,1573.4 842.7 2.3 50 7 6 3 1 5 43 73 23 12,
1533.4 842.9 3.5 101 7 1 -5 2 5 22 42 21 12,23.4 843.2 28.6 129 -28 -7 31 -5 3 18 47 34 48,1590.2 843.3 7.5 176 0 -1 -16 4 1 16 42 20 53,
1615.8 843.4 3.5 120 11 -9 4 -4 4 17 42 20 4,1555.4 843.6 5.2 140 8 -1 -2 -6 2 15 42 20 52,1043.7 843.9 17.1 98 -2 -10 -16 2 7 20 58 54 2,
874.2 844.6 13.9 114 5 19 -8 -3 2 11 42 46 2,1622 844.7 4.2 143 -3 6 -3 2 14 28 45 28 18,1605.3 844.9 6.2 152 -3 9 2 8 4 19 42 20 46,837.7 845.6 25.2 112 -7 -5 9 8 3 17 50 47 67,
42.1 846.1 29 107 4 2 1 -3 6 15 69 48 55,1646.8 846.3 2.6 107 0 2 -9 8 15 33 42 32 17,1614.4 846.5 4.2 142 16 -6 2 -1 12 53 42 20 91,909.5 846.6 22.3 86 -12 -4 16 2 3 17 68 55 32,
1566.8 846.6 9.6 260 -9 -20 -31 8 22 17 42 20 22,1630.2 847.1 9 157 -5 9 16 1 3 14 42 20 86,1065.6 847.9 20.6 68 1 3 2 2 4 16 48 57 70,1122.2 848.1 14.9 127 -3 -8 8 -2 2 8 86 74 7,
85.1 848.4 14.2 113 -9 -3 -1 0 10 22 61 37 13,1034.9 848.5 13 110 -9 0 4 -7 4 13 74 75 77,1618.7 848.5 3.2 87 9 -4 2 -7 7 47 46 41 20,931.9 849.4 11.1 73 -10 3 10 -3 9 16 65 63 59,
1059.8 850.1 43.9 169 11 -7 -1 6 3 11 44 35 16,839.8 850.1 6 78 1 -2 -1 2 4 14 76 74 64,1073.7 850.6 25 59 -2 -1 2 4 5 13 92 68 43,119.3 850.6 20.2 91 -16 -1 19 -2 7 14 62 48 25,
1756 850.6 3.9 135 -6 9 7 5 2 15 42 20 41,1502 850.8 4 137 10 -3 2 0 7 16 42 44 17,741.3 850.9 20.9 214 -2 20 -8 1 11 13 42 57 78,66.7 851.3 8.4 111 -16 1 12 -1 2 16 42 37 77,
408.4 851.7 4.4 147 -8 -10 -6 3 8 13 52 49 55,185.9 851.7 10.9 107 0 6 0 -3 9 22 42 29 90,1831 851.8 7 197 -5 17 0 -2 1 12 42 40 14,365.7 851.8 3.1 119 4 -3 -1 -3 2 15 42 39 12,
1748.4 852.5 17.8 214 21 34 -15 -1 11 16 42 29 85,1779.7 852.6 6.4 190 -14 15 9 3 3 19 42 24 13,161.5 852.6 8.8 139 -1 -13 4 2 8 19 42 21 32,
935.6 852.8 8.6 159 3 3 -1 -6 9 13 46 51 70,157.1 852.9 2.7 70 -4 -5 3 0 7 23 56 63 58,1680.6 853.1 16.5 70 2 5 0 -7 11 15 48 56 81,392.4 853.3 5.9 72 -1 -5 -2 0 11 23 53 63 22,
1767.2 853.5 8.1 174 12 -20 -22 -1 11 16 42 40 79,1890.5 853.7 4.3 101 -4 10 6 -1 4 14 59 60 79,1814.9 853.7 2.3 101 1 0 2 -1 1 17 66 65 27,
28.1 853.8 4.2 91 -9 -7 8 -2 22 18 50 30 16,1710.9 853.9 27.1 151 -10 -14 4 4 13 20 44 35 75,1631.5 853.9 22.7 104 -7 13 24 -3 2 18 45 38 36,
319.1 854.2 4.4 104 -11 11 2 4 18 14 74 66 87,1738.1 854.7 4.1 107 10 -3 3 -1 8 53 42 25 74,161.4 854.8 28.1 161 -18 12 20 -1 4 27 42 36 7,
1849.7 854.9 11.5 185 0 -8 1 8 9 10 50 57 31,1790.4 854.9 4.6 88 5 -3 1 -1 8 43 43 34 66,1900 855.1 2.6 107 1 -7 10 -7 7 18 67 58 61,
1666.9 855.1 16.1 161 -6 -5 13 -6 14 18 42 20 49,1678.3 855.3 8.4 187 -20 5 9 -7 7 12 45 28 84,162.1 855.3 6 62 -10 3 4 6 4 21 64 63 25,1658.6 855.5 2.5 75 -9 4 1 -7 3 20 66 69 4,
183.7 855.8 8.5 50 0 1 -1 -5 5 20 76 57 80,951.3 856.4 2.3 50 -4 -6 6 0 22 33 96 91 65,1535.5 856.5 3.4 71 0 -2 3 -1 15 74 78 63 93,154.9 856.9 6.8 84 3 4 -2 7 1 20 44 37 89,
1535.5 857.3 3.2 86 1 3 -3 7 3 23 42 20 52,647.2 858.4 9.6 107 -6 -2 7 4 2 12 42 52 33,1908 859.5 3.1 117 1 -4 0 0 10 19 42 45 16,1696 860.1 12.3 139 8 0 10 3 5 11 50 22 58,
667.8 860.1 13.4 100 -2 -12 -14 7 5 14 42 43 56,431.9 861.5 27.1 122 -20 -13 21 3 3 11 56 64 50,1966.4 861.7 9.5 170 -5 0 0 -3 11 13 42 35 47,
1981.5 861.9 6.5 112 2 -4 7 -2 9 16 42 36 78,1735.2 862.2 3.1 118 2 -3 6 0 22 85 67 51 61,957.2 862.4 11 81 -6 -3 2 4 3 16 71 49 93,1761.6 862.6 5.7 92 5 2 -9 -2 9 22 72 64 99,
978.3 863.2 22.2 181 -11 13 -2 0 4 16 54 51 18,1082.9 863.2 20.6 202 -9 29 3 -6 7 10 66 66 64,1733.8 863.4 2.5 88 9 -6 2 -5 7 28 45 32 75,177.1 863.8 26 99 -7 4 3 1 7 12 65 52 49,
1750.1 863.9 4.9 87 0 10 7 -1 4 15 61 72 36,247.3 863.9 19.9 200 0 -12 -10 1 3 16 42 28 74,1473.2 864 3.3 80 3 1 2 1 19 60 61 44 97,1472.5 864.6 2.9 54 5 0 -1 8 7 27 93 71 21,
799.6 865.1 2.3 50 -8 6 1 3 14 38 75 62 5,1043.8 865.3 40.9 142 0 -6 22 -1 5 17 67 58 50,579.1 865.7 29.7 119 -24 -3 6 4 3 13 64 65 36,131.3 866.2 10.8 111 -5 5 -7 -4 8 17 48 33 54,
111.8 866.5 10.6 120 -6 9 -12 1 10 22 44 43 3,44.9 866.8 6.7 118 -28 -7 0 -4 11 14 47 20 95,431.1 867.4 6.9 188 10 -11 -10 -5 7 11 54 51 6,
612.7 867.6 13.9 122 -11 -5 5 6 2 11 52 51 69,1981.6 867.8 2.5 105 -6 3 2 1 8 30 42 28 78,1531.7 868.3 7.9 123 4 -6 -4 6 14 13 42 33 31,
346.9 868.8 48.5 213 16 21 -58 -3 9 11 42 47 84,1618.3 868.9 2.5 95 0 6 -2 1 7 51 42 20 28,1938 869.1 3 116 -2 -6 -2 -2 15 23 42 31 66,1229.5 869.6 8.6 73 -1 -1 -3 1 3 12 76 78 56,
1951.2 869.6 10.1 155 -4 -18 0 6 3 14 42 20 42,941 869.9 10.9 115 -2 -4 5 -5 6 13 52 62 7,531.7 869.9 14.9 166 -30 -2 15 3 13 12 63 66 67,1925.8 870 4.9 97 3 -5 2 -1 5 31 46 40 58,
184.6 870.2 5.5 118 7 2 -4 4 7 23 42 23 72,1906.4 870.4 5.6 113 -11 3 1 -7 16 23 42 23 76,25.4 870.5 11.4 110 -5 -15 -2 2 4 13 49 45 40,1659.3 870.9 4.6 94 -4 -5 9 2 11 39 42 28 77,
164.7 871 4.2 135 -6 8 7 -6 5 21 42 26 88,695 871.4 10.1 166 4 13 -5 4 4 13 46 50 28,69.8 871.4 23.9 180 22 27 -18 8 11 13 42 39 44,1622.6 871.5 4.5 79 1 -3 7 1 17 64 62 38 51,
1618.9 871.6 2.8 61 9 1 2 -2 5 44 47 20 81,146.7 871.8 15.5 143 3 -1 -13 4 6 38 46 34 48,875.4 871.9 9.8 246 -3 -14 -1 -1 10 14 47 52 65,155.1 872.2 3.7 82 -5 3 -2 4 3 28 71 51 24,
174.1 872.5 2.9 89 -2 -6 5 2 6 30 42 26 84,191.9 872.5 2.8 109 -6 -2 -1 -4 2 20 42 24 56,268.9 872.8 23.6 88 -23 16 -1 5 5 10 80 70 56,179.2 872.9 11.4 105 -4 2 -1 -3 8 42 42 22 74,
1942.9 873.2 4.4 106 2 3 1 -3 12 27 42 31 67,483.5 873.6 16.6 92 -12 0 -3 -3 3 11 62 50 3,197.5 874 3.7 103 -6 9 2 0 13 28 53 38 79,505.3 875.5 18.1 130 -14 15 12 -1 6 12 57 63 17,
284.5 876.3 26.7 180 3 18 -47 6 4 12 46 41 35,952 876.4 10.9 185 20 -13 15 -2 6 12 63 58 57,885.2 876.9 27.8 165 19 -11 -4 2 8 14 45 51 47,136.6 877 6.4 59 -1 6 2 6 12 20 55 37 49,
934.3 877.3 9 215 -14 -12 -2 2 4 18 42 51 28,1722.2 877.6 8.9 133 7 -12 6 6 14 15 63 43 73,1973.4 877.9 7.4 99 8 -4 3 -3 1 12 53 33 19,179.2 878.5 3.8 80 -7 -5 3 1 9 33 44 40 74,
1968.5 878.8 2.4 73 2 -2 7 2 9 44 66 48 39,1124.5 878.8 36.6 117 -5 8 21 5 8 11 55 56 0,111.4 879 15.9 113 -10 -6 3 7 7 14 68 25 93,1165.5 879.1 15 194 -3 -3 26 6 4 8 63 65 87,
937.6 879.5 4.2 142 -2 -10 -2 -2 3 12 92 62 97,67.7 879.5 9.3 94 -6 -3 -2 4 4 18 71 51 38,616.3 879.9 23.4 165 -9 -2 -4 1 2 13 42 48 53,255.8 880.6 3.1 79 -5 -1 4 -5 9 24 55 49 22,
241.4 880.9 3.6 117 0 -2 3 0 6 25 49 33 20,946.9 881.1 5.8 90 -9 7 16 -7 7 26 55 58 16,1757.9 881.2 9.6 99 8 10 -17 2 5 21 52 49 90,1704.7 881.3 2.4 96 1 -1 7 0 22 63 60 60 96,
823.2 881.3 10.3 173 0 1 19 4 6 9 78 75 59,219.3 881.7 3.6 103 -5 -9 1 -3 7 18 44 39 75,120 881.9 4.9 56 -1 -3 -3 -3 4 32 52 55 2,890.8 882.2 24 126 -27 20 1 2 7 15 61 67 52,
102.1 882.4 2.5 89 -6 2 3 7 6 34 65 44 7,229.2 882.4 13.4 146 -6 4 -7 3 5 14 42 26 52,1772 882.9 6.1 101 2 -9 11 6 6 15 42 23 86,92.1 883.2 3.4 50 5 0 9 8 7 29 42 31 74,
135.6 883.5 4.4 93 8 -4 -4 2 2 28 42 20 56,109.2 883.6 14.9 113 0 -2 -10 -7 6 58 42 22 64,180 883.6 11.6 83 1 6 -2 3 5 20 70 55 97,346.1 883.9 3 94 0 3 2 1 6 43 42 20 54,
149.2 884 3.1 88 0 1 8 -7 22 29 42 25 71,83 884.2 2.6 58 1 -6 -1 1 8 41 58 39 27,76.5 884.2 3.9 136 -4 10 -1 -1 15 31 49 26 89,92.8 884.4 3.9 60 10 1 -6 2 2 55 42 29 2,
1769.3 884.4 3.3 123 9 8 5 -2 6 19 42 40 62,1801.2 884.6 3.5 127 -4 -9 0 -6 2 20 42 32 95,1741.8 884.7 5.4 140 -11 -11 7 3 2 20 42 20 92,
1776.7 884.8 4.7 152 -13 -2 -3 -1 16 27 42 28 60,1790.1 885 9.9 168 4 -24 9 1 20 20 42 32 66,988.2 885.5 22.7 178 2 7 3 1 5 8 78 67 37,83.7 885.7 4.2 125 -5 -8 -3 -1 2 44 47 24 9,
102.5 885.8 2.4 104 7 -6 -3 3 11 41 47 32 16,504.4 885.9 6.4 110 0 13 -2 -6 7 17 67 44 53,953 885.9 16.7 83 2 4 10 6 3 15 68 47 74,131.4 885.9 16.2 81 -10 -3 1 8 6 52 54 36 89,
60.6 885.9 13.7 132 -17 9 21 -1 1 13 43 52 17,112.2 886 32.5 94 -12 -9 13 0 8 66 61 36 53,136.7 886.1 5.3 50 1 4 -2 -5 4 34 42 20 80,346.4 886.3 3.6 51 1 4 4 -4 4 41 88 83 54,
861.2 886.3 11 102 -2 3 9 7 5 11 65 59 29,346.5 886.5 4.5 99 0 1 4 -1 10 64 46 24 90,79.9 886.5 2.5 81 1 -4 -2 1 1 24 50 20 61,537.6 886.7 13.1 127 -14 14 2 -4 6 11 79 43 33,
1813.8 886.8 6.7 153 13 -6 -7 6 2 18 42 24 21,115.1 887 7.3 59 -6 -3 7 3 7 50 88 42 67,102.4 887.1 6.3 91 -7 0 6 -1 2 60 65 39 7,428.7 887.3 5.2 134 9 5 -13 -4 20 14 73 62 82,
89.3 887.4 7.4 50 9 -12 -9 -6 8 27 96 46 12,228.6 887.6 2.5 63 -2 -1 0 0 4 31 42 20 26,93.5 887.9 4.2 55 3 2 -5 1 3 48 42 20 52,26.2 887.9 7.7 119 -29 3 3 -7 14 18 42 20 48,
382.9 888.1 7.8 154 -12 13 -5 -1 12 13 69 49 16,400 888.1 15.3 167 -8 -6 -14 -2 6 8 77 53 57,245.9 888.6 3.8 58 1 -1 1 4 2 36 45 27 94,165.3 888.8 3.1 110 -7 5 -6 -2 10 48 65 47 45,
172.5 888.8 3.6 107 -6 1 -1 -2 10 47 49 22 27,244.6 889.1 6.2 58 -17 0 3 -7 3 30 42 23 62,228 889.2 6.9 113 -8 9 -5 7 4 48 42 20 52,154 889.6 6.7 82 -8 9 -3 -7 8 73 73 42 89,
548.2 889.8 4.4 110 9 5 -5 2 14 20 74 58 81,232.8 889.8 3.5 63 1 4 -7 -2 5 35 42 27 71,134.8 889.9 3.6 50 0 -5 1 -5 4 41 88 85 49,1830.5 890 4.5 115 -4 -3 2 2 9 26 42 22 18,
156.1 890.3 3.5 62 -5 4 6 8 4 57 42 22 94,1844.6 890.3 7.4 174 18 17 5 7 1 13 42 20 74,986 890.4 3.8 133 -4 2 4 -3 2 19 65 71 95,132.6 890.5 5.6 66 8 4 -9 4 3 61 44 28 96,
1619 890.8 14.3 203 -4 6 -12 -3 22 20 42 22 20,140.2 890.8 2.5 76 3 5 -5 1 12 58 42 20 44,165.2 890.9 2.5 51 -2 -2 4 7 4 55 76 46 45,806.7 890.9 16.3 135 -10 13 23 -7 3 8 96 61 15,
122.7 891 2.3 77 2 6 3 1 2 71 84 50 10,478.5 891 3.8 110 6 2 1 -2 13 23 45 47 25,135.1 891.4 17.3 50 -21 -1 5 8 6 44 48 26 83,226.3 891.4 25.8 119 -62 28 34 1 5 34 42 20 49,
80.8 891.5 4.4 94 -9 2 0 -2 5 34 42 20 66,162.8 891.6 3.8 134 -11 -6 -3 3 3 73 65 48 51,147.7 891.6 2.3 85 5 -6 -4 1 3 68 42 20 84,189.4 891.7 2.4 101 3 6 7 5 5 18 72 57 13,
112 891.8 2.7 50 1 -1 -4 -7 5 56 88 79 4,444.1 891.8 3 117 12 -8 0 -2 15 18 47 50 75,1873 892.1 9.7 218 12 -21 -20 -4 3 9 55 39 83,89.1 892.1 5.7 86 11 -7 -11 -6 3 37 77 24 92,
97.4 892.1 3.4 62 -2 -4 -4 -3 2 52 88 81 5,176.6 892.1 3.6 129 -5 3 -10 -1 7 51 42 23 38,19.2 892.2 4.7 95 -5 -2 0 1 17 71 88 44 32,139.7 892.3 7.7 111 -10 9 0 3 3 72 75 36 19,
17 892.3 3.3 74 5 4 -8 -2 3 36 72 20 43,246.3 892.3 3.4 90 2 -3 -3 -5 2 24 42 20 18,218.9 892.3 2.9 60 -10 2 2 0 3 37 50 38 36,161 892.5 6 59 -16 7 7 -7 6 93 42 20 88,
1860.8 892.6 4.3 107 2 -6 0 -2 3 29 42 36 30,1616.8 892.6 3.1 74 2 1 0 0 4 51 68 47 92,171.8 892.7 4 84 -10 -7 6 -1 8 46 42 20 80,9.8 892.7 5.9 124 -7 12 16 -7 19 23 42 20 17,
109.4 892.7 2.3 84 1 5 -3 -4 2 108 58 42 94,127.3 892.8 10.9 153 -7 14 -1 -2 5 66 88 60 0,946.7 892.9 37.8 195 -12 -13 12 -1 1 15 48 46 6,95.8 892.9 14.7 137 9 4 -3 2 4 78 88 58 78,
236 892.9 15.2 60 -21 2 9 -3 3 36 74 48 60,113.3 892.9 2.5 83 4 5 6 -1 3 100 62 34 3,98.2 893 2.6 99 -2 4 7 2 2 55 88 27 5,1831.5 893 8.5 160 10 0 3 -6 8 29 42 22 14,
1214.7 893.1 20.8 93 -8 16 2 -4 4 12 62 64 87,21.5 893.2 2.4 73 -5 -5 -3 2 3 33 42 20 66,1011.3 893.3 27 69 -12 15 8 -2 4 13 66 59 19,233.9 893.3 4.8 95 -10 -5 -1 -4 2 30 42 20 93,
142.7 893.5 2.9 85 -4 -7 -6 3 3 62 80 41 75,1817.5 893.6 3.4 105 -2 0 7 3 8 26 42 43 92,1828.9 893.6 3.2 57 1 -2 9 6 4 20 72 66 38,1838.4 893.6 3.9 89 2 -3 3 6 1 17 68 71 75,
127.6 893.7 8.5 60 -8 3 0 -1 3 63 88 47 26,162.1 893.8 2.4 60 -2 2 3 -2 5 83 58 40 7,92 893.9 5.7 84 6 -4 -1 -4 2 54 88 29 74,104.2 893.9 3.5 92 -12 -5 -1 8 7 71 74 57 49,
153.7 894 6 57 2 8 0 -2 4 67 51 36 71,5.2 894.2 5.9 58 -7 -4 12 7 1 39 96 75 22,156.7 894.3 13.2 207 -27 -33 18 6 8 79 61 25 25,137.1 894.4 9 50 1 -3 -3 -7 3 37 96 46 14,
1845.7 894.4 4.7 102 0 -4 -1 0 9 51 42 25 32,5.5 894.6 6.7 105 9 11 -4 2 6 68 55 21 62,898.1 894.8 16.2 180 -20 -9 -4 -3 8 17 65 52 0,167.7 894.8 2.3 77 -6 2 1 -3 5 40 42 20 50,
37.1 894.9 5 50 5 -1 -14 1 7 30 96 54 28,1634.3 894.9 2.4 76 1 1 -6 -7 9 23 53 42 49,108.6 894.9 6.7 70 3 -7 5 7 12 62 88 54 71,221.2 895 5.9 76 2 0 -3 -4 1 29 42 20 1,
166.1 895 9.2 157 -25 19 11 -7 16 68 43 20 74,41 895.1 6.7 120 -4 0 -2 -2 7 35 45 23 95,7.8 895.7 2.5 106 7 -3 -4 -3 4 61 42 20 32,171.6 895.8 3.2 85 -2 0 -1 -1 3 48 50 32 27,
161.7 895.8 2.3 73 -7 0 -1 1 12 57 72 25 7,210.4 895.8 2.5 69 -4 0 3 -4 4 22 96 92 31,122.3 896 4.2 66 14 0 1 7 4 52 88 57 22,1621.9 896.1 3.1 68 5 -1 -2 -4 2 25 62 55 1,
869.5 896.4 14.9 112 -13 -12 14 -7 4 9 65 55 57,1643.6 896.4 3.5 80 -2 3 -1 -3 7 27 55 58 70,203.9 896.4 5.1 77 -5 -3 -2 4 3 30 82 63 21,
1060.4 896.9 17.7 131 1 4 -15 -7 11 15 81 70 64,1626.1 897 4.2 68 -3 2 2 4 13 52 49 35 94,157.7 897.2 6.1 99 3 5 5 7 5 44 88 45 52,194.4 897.3 5.3 78 -6 3 2 1 5 31 49 39 31,
327.6 897.4 2.5 91 -3 0 0 -3 13 22 79 71 3,827.4 897.4 7.4 127 -7 8 -8 0 4 12 72 87 38,111.9 897.5 2.7 90 -2 -7 4 3 2 65 88 29 4,155.1 897.5 3.7 83 -1 5 0 5 2 46 80 34 24,
1146.4 897.5 7.4 128 -4 11 3 2 2 12 61 61 70,111.3 897.5 15.5 142 -16 12 15 2 4 97 88 62 64,1038.9 897.8 12.7 99 -5 -2 11 7 1 11 78 55 67,
945.2 897.9 23.9 50 -9 18 7 5 6 14 59 58 59,825.9 898.1 32.4 145 -28 10 9 -5 3 13 61 59 7,1211.7 898.2 16 114 2 -10 -11 4 12 10 84 56 55,779.5 898.2 15.9 172 4 29 3 3 4 9 65 58 36,
295.6 898.3 3.1 68 -4 7 -3 6 6 39 42 32 4,121.1 898.4 6.4 104 -4 -4 1 6 2 82 66 35 76,94.2 898.6 2.4 82 -6 4 0 6 5 58 75 40 78,108.1 898.6 2.8 74 -10 0 2 -1 7 73 88 31 94,
297.8 898.7 10.6 50 3 -3 6 1 9 26 42 29 75,180.4 898.8 4.4 50 3 -3 -3 -4 5 25 42 20 46,119.5 899.1 3.6 74 9 -9 -5 1 7 65 88 69 40,313 899.4 4.7 80 -6 -6 7 -2 3 32 57 47 6,
183.6 899.5 2.3 50 -4 2 1 -3 3 26 42 20 66,103.1 899.6 3.9 89 -15 -8 1 -3 3 98 52 25 16,1952.2 899.6 4.1 138 13 -1 4 -1 17 15 42 47 45,102.3 899.7 2.3 101 1 1 -2 -1 11 55 42 34 7,
961.7 899.8 39.4 79 -47 -1 22 2 5 14 65 64 58,174.8 899.8 14.4 50 -18 6 0 -1 2 48 66 42 63,299.2 899.9 2.8 76 -6 1 2 3 5 39 96 82 87,10.4 899.9 2.7 105 -2 5 1 1 8 33 61 32 81,
888.1 899.9 16 96 19 -10 -17 8 8 11 93 76 60,181 900 4.7 50 -4 1 1 -3 6 33 42 20 48,293.5 900.2 8.5 142 -4 5 -10 3 10 94 49 23 72,1122 900.3 30 106 -1 5 -15 3 8 17 59 59 2,
1893.7 900.5 7.1 139 9 7 -2 8 14 16 42 25 64,1880.4 900.7 2.7 104 1 3 4 0 7 20 44 50 4,166.1 900.8 3 53 -1 -3 7 -4 9 41 42 21 72,1909.2 900.8 12.2 130 11 23 22 7 10 16 57 33 52,
99.4 901 3.1 54 2 -1 -3 -5 5 56 42 20 96,155.6 901.1 2.8 71 -10 0 -2 0 16 34 69 38 80,287.8 901.5 3.3 73 -9 5 -5 6 6 45 88 68 23,1915.8 901.6 2.7 69 0 6 3 1 7 41 49 34 49,
294.5 901.7 2.4 79 0 -5 -1 -2 3 65 75 35 30,126.1 901.7 2.8 62 -9 -4 -3 -6 13 34 96 60 30,286.7 901.9 2.6 89 -7 -2 1 -3 3 62 81 42 33,166.5 902 4.3 51 -5 2 1 -1 3 41 42 20 45,
982.2 902.1 17 109 -32 -12 7 7 16 12 96 87 83,110.5 902.9 2.3 82 2 -1 -2 5 1 58 88 53 64,998.5 903.3 5.1 133 2 3 10 -6 7 16 57 66 87,198.4 903.4 4.2 80 -9 2 -1 -7 2 35 42 24 15,
530.2 903.6 5 65 -4 2 -3 -1 9 29 68 64 9,115.8 903.8 4.5 67 0 4 -2 2 2 81 42 20 53,110.2 903.8 11.1 121 -7 -3 -9 5 6 83 88 50 52,102.5 904.3 5.5 93 -6 2 9 -1 4 56 88 51 7,
211 904.3 2.8 101 3 7 3 8 18 34 42 20 21,104.5 904.4 3 96 3 -7 -4 1 2 39 96 23 10,175.8 904.5 7.5 66 14 7 -5 7 1 18 83 55 80,193.6 904.5 15.3 77 -27 13 22 -2 4 44 52 33 97,
205.8 904.6 4.4 54 -9 -1 7 3 5 31 96 72 66,47.5 904.7 4.7 98 2 -1 -5 1 8 29 55 49 55,489.5 904.9 2.3 68 -8 6 2 0 3 41 46 43 75,1849.7 905 5.3 103 1 0 10 0 7 18 47 47 19,
1893.2 905 8.6 151 -13 -20 5 7 1 11 52 45 5,487.3 905.3 3.9 79 -2 2 4 -4 11 78 78 54 30,203 905.3 4.5 102 1 -8 9 -1 2 34 42 20 86,298.5 905.4 3.2 106 4 0 -3 -5 10 22 44 40 11,
1924.5 906.1 3.2 50 5 -3 -2 -7 1 34 63 74 29,1054 906.1 25.6 76 -6 12 7 -1 5 12 64 70 9,182.6 906.5 6.2 73 -5 -3 5 -5 7 23 96 78 66,184.7 906.7 3.3 82 -3 0 -4 3 1 30 44 22 8,
921.2 907 38.9 110 3 -1 16 -7 6 14 45 60 75,238.1 907.3 2.9 87 -4 0 2 4 5 36 64 57 62,348.9 907.4 5.5 148 -4 -10 -4 0 15 21 42 35 48,61 907.5 3.2 99 -3 3 -3 4 10 27 63 53 8,
1970.1 907.5 3 116 9 6 0 -1 8 18 42 31 37,281.2 907.5 7.1 117 -3 -12 -7 0 6 28 44 28 11,1933.3 907.6 3.2 120 2 -8 3 -7 5 24 42 24 58,1925.4 907.6 5.6 169 8 -1 -11 0 12 42 42 20 19,
203.3 907.7 3.4 82 -3 1 0 0 9 37 76 45 40,88.9 907.7 3.2 121 8 -8 0 1 6 21 51 38 88,141.2 907.7 3.1 63 -6 1 -2 4 5 45 88 64 76,939.8 907.9 9.7 80 -3 2 1 -6 2 12 86 51 83,
439.5 907.9 3.5 95 -8 -4 -1 1 6 43 51 34 32,132.1 907.9 2.7 50 -5 2 1 1 5 33 96 75 46,1906 908.1 7 178 20 -1 -2 -6 6 24 42 20 91,316.3 908.2 4.5 90 2 10 -4 -6 5 20 42 35 9,
133 908.3 4.8 50 11 4 3 -1 1 38 96 56 96,450.9 908.4 3 52 -4 -2 3 -5 2 23 61 68 4,123.8 908.5 3.3 74 10 1 2 -4 5 42 86 41 0,218.6 908.6 4.4 76 -4 -2 -2 -5 7 29 42 29 19,
397.5 908.8 4.2 100 -4 -2 3 -7 1 18 42 39 74,32.8 908.8 3.5 92 -4 -3 -1 0 9 48 76 48 41,134.5 908.9 11.9 99 -3 -14 7 4 5 78 83 39 56,1849.3 908.9 3.6 117 0 4 0 -2 14 16 42 31 26,
1916.1 909 6.5 111 -5 13 1 -5 6 19 42 20 80,144.3 909.2 2.6 50 -3 -4 4 5 3 47 42 20 27,453.1 909.2 4 134 -4 -6 2 -3 4 25 42 32 46,135.8 909.4 2.7 53 -11 -7 0 -7 7 41 55 20 83,
23.3 909.4 5.7 98 2 -1 -12 -3 19 52 57 29 13,445.9 909.4 3.4 113 4 2 4 5 4 24 53 40 82,31.6 909.4 6.2 105 4 -10 -2 8 7 32 42 20 29,101.2 909.5 4 92 -6 -1 -1 -2 8 21 42 20 13,
688.1 909.6 30.8 279 -1 -60 11 -5 4 8 64 58 9,5.1 909.6 8.8 163 3 15 -18 7 18 19 42 20 16,388 909.7 4.1 98 -8 -2 5 -6 5 25 53 51 65,1928.3 909.7 2.3 64 4 -1 -4 -2 4 24 42 20 9,
1942.6 909.7 4.3 130 -3 8 -3 1 11 19 42 26 25,424.6 909.9 8.3 144 -2 -11 -3 -3 7 25 50 41 64,826.9 910 35.1 197 -32 16 16 -3 8 14 55 59 38,266 910.2 4.2 54 -12 9 6 6 3 21 96 92 1,
409.7 910.3 8.8 117 -5 5 -3 -7 5 13 82 75 30,469.7 910.7 4.2 55 4 0 0 3 2 18 42 43 29,461.3 911 10.8 95 7 9 -16 -1 7 24 48 45 10,378.2 911 6.3 113 -7 -3 1 8 2 27 42 37 97,
265 911 4 92 -7 2 5 1 8 43 58 34 48,1552.2 911 19.5 139 -5 11 -5 1 7 12 66 67 54,439.6 911.1 3.4 95 -5 -8 -9 -1 11 29 65 49 32,453.6 911.2 4.2 65 -1 8 2 6 2 18 96 67 69,
7.6 911.3 4.1 71 -15 -6 2 6 5 25 96 60 16,330.8 911.5 14.9 144 4 -13 -42 -3 4 10 43 50 38,73.3 911.7 2.6 91 1 5 1 3 3 33 92 49 10,140.6 912 4.8 82 -8 -8 -10 -4 11 21 96 43 21,
113.1 912.2 3.4 125 -9 -9 -6 4 4 27 42 20 49,893.6 912.3 11.8 107 12 3 4 -3 11 12 48 65 52,974.2 912.6 4.6 152 6 -1 -5 3 6 16 63 65 98,
303.1 912.7 13.3 107 -10 -1 -2 5 3 18 46 39 59,929.9 912.8 15.2 96 13 -4 -11 4 2 18 57 59 49,2.8 912.9 2.3 101 1 -1 6 0 5 21 42 20 55,89.5 913 3.2 100 2 6 -10 -2 5 29 47 38 81,
1660.2 913.1 21.2 152 7 3 -34 -1 10 15 51 59 73,354.3 913.3 2.3 94 -1 2 -4 4 3 20 42 35 35,80.4 913.4 2.3 68 -9 -2 -1 -3 3 47 88 54 33,391.5 913.5 4.3 59 -6 2 1 3 3 17 84 84 9,
80.5 913.6 9.2 99 -8 -10 30 -1 17 49 42 20 33,165.5 913.9 4.3 88 -1 -4 -1 7 6 18 79 56 72,370.6 913.9 6.5 88 -1 12 2 8 5 16 60 42 46,131.4 914 4.1 122 -12 -8 -1 -6 3 19 42 20 77,
377.7 914.2 25.7 192 -8 -10 -16 0 7 24 42 26 33,119.4 914.5 8.8 92 18 4 3 -1 2 24 42 20 25,283.4 914.6 6.4 104 -7 2 2 -2 8 23 43 35 17,147.3 914.8 4.7 84 -11 6 -8 -1 11 31 42 21 60,
174.6 915.1 2.3 101 4 -6 0 1 10 25 58 32 84,362.1 915.1 14.3 75 1 2 2 2 3 16 82 66 79,1983.5 915.6 2.4 103 -3 -5 -7 -3 9 23 60 20 43,1953.5 915.7 3.6 95 3 -3 -5 1 9 31 42 27 84,
136.9 915.7 3.6 129 -2 9 3 -1 13 30 42 20 49,1749.9 915.8 11.9 146 -3 11 -3 1 2 14 42 56 61,93.5 916 9.1 108 -2 5 -11 3 6 20 58 43 73,46.9 916.3 4.3 145 -6 -1 6 0 19 69 59 29 51,
1928 916.3 8.4 101 8 -2 -6 -2 8 23 42 37 56,313.7 916.4 31.9 114 -34 7 6 1 15 14 45 44 72,913.5 916.6 6.5 110 -8 2 2 1 6 15 42 58 56,44.7 916.7 2.7 83 -5 3 2 1 9 44 42 20 79,
53 916.9 3.3 109 8 -2 2 8 3 40 42 20 55,942.4 916.9 3.3 116 -9 -4 -5 -1 10 19 58 61 60,394.8 916.9 9.9 71 -4 1 5 -4 3 29 58 40 15,38.5 917 3.2 90 -4 2 1 1 5 31 42 25 73,
28.5 917.1 2.8 51 2 2 -4 -4 5 27 96 79 54,68 917.1 6.9 118 -2 -9 2 8 3 31 45 31 32,233.7 917.2 8.5 97 -14 -10 0 2 4 20 42 41 23,1943.5 917.2 3.6 103 -1 -1 0 -1 13 47 46 27 67,
1995 917.3 5 159 18 -10 3 -1 9 15 42 37 6,375 917.4 2.8 112 1 -1 -10 -2 6 25 67 35 91,933.4 918.1 11.2 147 -30 -10 11 -5 12 28 57 54 67,
1953.2 918.1 7.6 128 -12 -18 -7 -3 2 12 42 20 29,57.9 918.3 6.6 186 -13 -8 -11 -2 14 60 42 23 30,22 918.5 9.1 100 -10 0 4 -1 16 60 47 20 66,
18.6 918.9 2.4 57 -5 -4 -2 4 4 45 88 55 32,142 919 3.7 128 -7 -3 7 4 8 56 50 28 76,281 919.2 8.1 102 2 -11 -11 -7 10 17 46 61 11,176.8 919.4 11.4 133 -9 -7 1 -2 9 17 46 35 28,
786.7 919.5 20.8 180 1 13 -21 -3 12 10 67 64 44,124.7 919.8 3.4 91 -6 -8 4 1 12 33 55 36 73,930.4 920 3.1 118 -8 -1 -6 3 3 19 82 75 21,1965.3 920 6.6 126 7 8 7 -5 3 18 42 24 17,
56.4 920 3.3 57 3 -3 -5 4 7 36 96 69 56,200.9 920.1 20.4 85 -16 6 -4 6 5 13 62 42 12,263 920.3 20.6 100 -9 0 -5 -2 7 23 57 50 48,254.4 920.4 6.1 86 2 -1 -1 -2 3 21 60 53 4,
161 920.4 3.8 91 -9 3 2 -2 3 35 42 32 54,297.1 920.9 3.4 90 -4 -2 7 -1 8 22 55 53 3,228.3 922.1 9.4 94 -1 17 12 -5 2 18 56 49 83,932.2 922.1 4.1 128 -7 3 4 -6 9 15 85 60 59,
19.4 923.6 9.8 66 -17 -4 10 8 4 18 42 31 32,42.1 923.9 17.8 77 -1 3 -4 -2 6 14 62 53 95,148.1 923.9 11.3 78 -9 -4 7 -6 2 21 86 65 84,22 924.1 4.8 99 -9 2 -2 2 7 54 54 30 42,
56.7 924.2 3.8 76 -9 1 4 3 4 19 42 20 56,19.3 924.5 3.9 58 -2 3 0 -1 4 28 96 46 32,2.8 924.6 2.4 67 -6 2 2 -6 4 35 96 78 55,78.4 924.7 8.7 77 -9 4 1 2 4 24 42 35 18,
211.1 925 10.4 190 -15 -12 -6 -2 10 28 43 34 21,125.4 925 13.2 83 -15 1 3 6 22 20 42 38 97,73.6 925.1 15.9 59 -11 -4 -4 -7 5 18 52 40 59,116.3 925.4 7.5 97 -11 4 2 4 3 27 42 24 53,
194.2 925.4 9.8 84 -6 -5 -4 2 4 17 72 50 31,171.2 925.6 16 138 -37 29 19 3 14 27 42 25 27,1483.3 925.7 24.5 139 14 -19 -30 -6 9 8 51 59 99,
1015.5 925.7 9.7 126 -3 10 -12 2 1 9 63 55 91,110.9 925.9 56.7 100 -26 -18 2 -3 4 24 54 35 4,4.6 926.2 6.3 119 1 -7 -1 -1 12 47 64 24 25,5.8 926.7 2.4 56 0 4 -4 3 9 56 88 63 62,
208.3 926.8 2.4 74 1 -2 -6 -4 4 23 68 35 94,168.3 927 3.1 67 -8 -5 -2 8 4 23 86 73 50,594.4 927.7 14.7 137 -8 -2 -14 5 4 9 46 64 84,91.5 928 9.6 79 -2 -13 -8 4 3 20 63 44 14,
31.1 928.4 3 107 -4 2 -3 1 4 23 52 36 72,60.5 928.4 4.3 89 -4 4 -4 -5 2 18 73 45 8,646.4 928.6 26.4 132 -49 0 32 -6 11 14 49 54 33,119 928.6 15.2 104 -10 6 0 -5 4 25 75 56 99,
1079.5 928.6 16.7 128 -6 -8 -1 -4 6 11 53 62 23,49 928.9 9.3 118 -4 -4 -10 -4 15 28 52 45 30,974.9 928.9 40.2 148 16 17 -28 3 8 11 79 78 18,
1214.8 929.5 9.6 109 0 -8 5 -7 4 10 96 92 30,1289.1 929.6 11.5 115 5 8 2 -1 8 12 96 92 61,143.5 930.1 4.4 109 -1 2 -4 3 9 25 48 47 8,489 930.3 20.6 106 -13 -2 2 -7 6 8 51 67 75,
87.9 930.3 5 104 -8 12 6 1 8 26 68 47 35,78.6 930.5 3.4 122 -4 6 9 2 3 21 50 33 18,936.8 930.5 13.9 148 0 -3 -6 0 8 18 53 59 11,910.6 930.8 6.3 94 6 -4 1 3 4 15 56 50 60,
1805 930.8 3.8 98 -2 -4 4 -1 9 18 42 36 59,15.9 931.8 4.2 115 -13 -7 5 -1 15 20 42 31 92,560.8 932 20.8 117 -18 -4 -10 -7 3 16 42 43 9,1735.4 932.4 4.5 116 -1 -4 2 -3 3 15 57 70 5,
542.7 932.9 3.6 76 -3 -4 -3 0 1 16 42 41 92,975.2 933.3 15.9 105 -8 5 3 4 4 12 60 68 71,1232.1 933.4 12.4 114 2 0 -6 3 4 18 51 47 11,69.4 933.7 3.4 122 -12 -9 -2 2 5 18 42 31 32,
891.7 933.9 22.7 102 -7 2 7 3 4 12 50 58 98,529.1 934.1 13.8 190 -14 -3 4 -5 6 11 42 34 92,1205.5 934.1 6.3 117 1 -7 4 0 8 12 66 65 4,1717 934.9 20 132 -7 11 -17 -2 12 10 42 68 7,
1800.1 935.9 7.7 135 -10 -2 6 -1 12 20 58 62 98,1677.7 936.3 29.8 135 -2 14 -5 -3 9 12 58 68 87,539.5 936.4 18.2 117 -23 14 26 -5 6 19 74 56 33,
561.8 936.5 7.8 104 -4 -15 2 0 3 11 67 61 66,1784.8 936.7 8.1 138 -9 -2 10 0 14 29 66 57 21,530.4 937 7.8 61 3 4 0 -6 2 13 81 83 9,1763.5 937.8 16.2 155 6 7 -10 -2 6 18 67 70 99,
820.1 938.3 7.9 223 24 20 9 2 3 12 56 54 61,887.2 938.7 25.6 226 -19 2 -8 -7 2 8 82 42 88,1061.8 940.9 25.4 150 -10 -2 -23 -1 11 10 49 41 63,
772.1 941.4 35.2 174 -25 7 -8 -5 10 11 51 50 3,1664.7 941.4 3.4 85 2 2 -6 -5 2 23 42 20 22,1709.4 942.3 6.6 91 6 4 -11 4 12 59 58 36 66,1702.2 942.5 2.5 81 1 0 -8 7 12 26 43 39 97,
1685 942.5 2.8 58 5 -2 -1 -2 3 50 88 63 64,1711 942.8 3.8 62 -6 -4 1 -3 1 28 42 20 99,1666.2 942.9 3.5 59 -6 -3 3 0 2 47 88 60 23,1676 943 14.9 84 0 4 -2 -3 5 79 75 43 5,
1683.6 943 4.2 107 5 3 2 6 1 55 60 28 79,1671.6 943.4 3.4 89 -6 5 6 7 3 42 42 20 45,1694.1 943.9 2.5 78 5 6 6 0 18 29 58 47 52,1666.1 944 4.1 72 -14 -10 -1 1 3 38 42 20 23,
715.3 944.6 12.7 149 -4 -5 13 3 6 12 52 69 51,217.4 944.6 11.5 98 6 -7 -9 3 1 14 70 73 28,198.9 945.1 27.3 103 -4 -1 -8 -1 3 21 61 57 58,186.7 945.1 10 95 2 7 -3 -5 1 17 60 59 90,
1725.7 945.8 8 50 -3 0 5 -1 4 37 62 52 73,1637.2 945.8 2.7 73 1 5 -4 -1 5 53 62 47 19,1729.1 946 4 121 3 4 0 -7 10 61 42 21 58,286 946.2 16.3 95 -16 -4 8 3 3 17 88 82 68,
133.3 946.2 22.2 92 -11 10 -5 3 17 27 64 55 46,1712.4 946.3 3 71 6 2 -3 -1 3 37 78 67 58,272.8 946.4 31.7 112 -22 1 0 4 4 21 56 50 28,1720.9 946.4 3.8 56 9 5 3 -7 1 37 42 25 89,
1692.5 946.8 2.3 101 -2 -6 -2 1 12 27 55 35 4,1717.1 946.9 9.1 129 -13 -11 25 -2 10 61 42 20 7,1705.6 947.1 2.7 91 3 5 -4 -1 3 33 42 32 9,
445.5 947.1 34.6 131 -5 11 -9 1 10 9 42 54 90,1713.7 947.6 3.9 74 13 -2 0 2 6 53 42 26 97,1252.9 947.6 10.2 158 -5 0 -8 5 12 10 65 71 55,1729.2 948.1 2.8 85 0 4 3 -1 4 39 69 30 93,
104.6 948.6 16.2 139 -8 2 -5 8 4 15 54 39 72,1718.1 949.7 3.2 66 4 -1 3 0 6 26 58 26 71,286.9 949.8 3.7 131 -7 1 8 3 4 15 44 53 92,951.9 950.4 15.6 166 -9 -12 7 0 3 10 56 62 75,
224.6 950.8 29.4 189 -30 -16 6 -5 3 12 42 52 36,1052.4 952 58 191 -19 -22 15 -6 6 9 67 56 40,1711.8 952.2 2.6 107 6 1 0 -1 4 21 42 25 58,
1976.7 952.2 12.6 161 16 -21 -5 -3 6 11 42 37 62,1736.3 952.3 5.7 55 0 2 1 -7 4 15 96 92 60,1174.9 952.4 7 122 -4 -8 -4 -5 12 14 76 62 23,
974.3 952.5 13.4 120 -4 -6 -1 0 7 16 85 79 98,1740.4 952.5 2.3 64 -7 4 3 1 2 26 42 47 94,1740.2 953 8.5 127 -3 -7 -5 5 5 30 42 23 78,264.5 953 9.4 125 19 2 -16 -5 5 11 75 54 99,
99.7 953.3 4.1 135 -10 4 1 1 10 21 42 20 96,153.1 953.7 8 112 -2 1 1 3 9 17 52 41 52,1545.6 954 30.4 313 31 -3 -2 0 8 9 59 38 99,854.5 955.1 18.3 137 -10 -9 13 3 11 10 42 47 48,
1749.9 955.5 5.7 69 5 -4 -6 -5 3 38 42 23 36,1725 956.1 3.9 64 4 4 0 -4 4 51 79 66 36,1768.7 956.1 5.2 109 11 9 6 5 4 75 59 40 82,1747.8 956.2 7.1 131 -17 15 9 -3 7 51 42 23 54,
730 956.2 38.7 168 11 4 -1 -2 14 15 42 39 18,1728.7 956.8 2.3 79 4 6 -6 0 9 27 45 20 97,1724.5 957 3.7 80 -3 -3 6 4 11 34 42 20 73,1776.7 957.1 3.5 66 14 5 1 -7 1 25 42 20 98,
1772.3 957.6 3.9 81 5 2 5 -4 2 54 42 20 66,985.8 958.1 18.3 143 3 -17 -12 1 5 17 55 57 42,1760.3 958.2 3.5 98 2 9 7 -1 11 34 73 24 17,516.2 958.2 20.2 213 -16 -5 6 -7 6 9 66 47 88,
1744.5 958.3 2.4 102 2 6 -6 4 6 44 67 36 99,1759.1 958.9 4.2 104 14 7 2 1 13 71 58 44 28,1160.7 958.9 21.3 97 -12 0 3 -7 3 12 57 55 51,1739.2 958.9 2.4 87 -1 -1 9 3 6 25 42 22 94,
1768.5 959.2 2.3 68 2 -5 -7 6 11 57 77 51 44,280.2 959.5 10 125 -9 4 7 3 7 10 69 50 38,173 960.1 21.1 140 -15 -9 0 -3 5 14 42 38 7,126.2 960.2 17.2 121 -5 -1 -9 -2 10 18 49 44 20,
1884.5 960.2 7.5 118 -1 -12 28 4 5 33 42 20 17,1004.8 960.5 11.1 120 -23 0 3 -4 7 16 67 73 24,1129.4 960.5 5.1 119 -7 2 -1 4 4 15 42 42 97,
1136.3 960.6 4.4 140 -8 0 -9 -3 2 18 42 44 58,1772 960.6 3.6 129 2 3 4 5 3 101 88 47 74,251.1 961.4 7.9 99 -8 -4 7 -2 4 12 66 68 32,1772.8 961.6 2.6 105 9 3 -2 -5 2 66 77 36 86,
1996 962.1 3.2 95 -3 -2 6 0 15 18 42 23 6,1781.4 962.5 2.5 99 -1 4 1 2 6 45 88 54 83,1788.1 962.6 3 57 9 7 1 7 1 26 42 21 23,173.2 962.8 7 107 -3 -1 4 -3 4 18 53 55 80,
1950.3 962.8 2.4 100 6 -3 -4 4 2 30 42 51 42,1769.8 962.9 3.3 84 11 -4 3 7 2 26 42 20 62,1106 963.1 17 117 -6 -2 -7 1 3 9 72 48 11,1782.6 963.2 6.4 133 10 3 17 -7 14 73 66 33 78,
1797.1 963.4 6.8 79 15 15 -8 -5 6 37 42 20 25,1954.7 963.6 5.3 166 20 13 1 -7 6 24 42 20 34,1829.9 963.7 7.2 57 -12 2 3 8 2 28 42 38 21,1964.3 963.8 2.7 107 8 5 2 5 7 23 42 25 79,
1878.3 963.8 2.5 105 -10 6 0 4 3 23 42 20 94,1796.3 963.8 7.7 101 0 -1 4 4 3 66 57 30 45,154.6 963.9 20.2 109 -1 3 -1 -6 12 24 53 43 80,148.3 964.1 5.3 80 -3 2 -5 5 1 15 85 64 97,
1895.5 964.1 3.6 112 4 3 1 1 8 25 56 29 24,1951.4 964.2 3.5 126 9 -1 -2 1 13 54 49 20 73,1834 964.4 2.9 50 1 0 1 1 2 30 42 24 1,1787.3 964.6 2.7 91 2 3 0 -3 12 49 42 26 56,
932.3 965 15.6 202 -10 -18 -22 1 8 17 60 65 82,771.5 965.1 23.6 138 -26 -9 26 1 3 9 42 20 60,1858.9 965.3 10.1 101 -1 12 -10 8 4 21 44 32 39,
186.1 965.8 6.1 173 5 -15 10 4 4 11 42 34 72,230.1 966 20.5 115 -1 -5 -4 -6 4 19 58 52 39,1950.1 966.1 2.6 87 5 2 -1 7 4 44 42 20 77,1129.8 966.1 27.8 218 -75 29 36 4 5 17 49 55 61,
1851 966.2 3.8 103 3 -4 11 2 4 38 48 22 8,1839.2 966.2 16.1 148 -4 -33 21 1 9 54 42 20 84,1835.4 966.7 2.8 59 -8 1 3 -6 5 29 80 61 78,1844.4 966.9 3.5 54 -2 -2 6 -2 1 31 96 20 30,
1838.6 967.1 5.5 79 -4 3 0 -3 4 51 42 20 47,1969.2 967.2 4.2 139 9 -11 -5 0 21 38 42 20 39,890.2 967.3 14.7 272 -22 -7 -20 6 9 7 70 60 33,
1175.1 967.5 29.5 158 -9 35 -23 3 6 13 57 44 38,1962.1 967.6 2.6 106 -1 -6 -1 0 5 21 96 66 44,1883.7 967.7 7.1 98 8 -3 -2 2 4 57 42 22 13,1883 968 3 96 8 -2 5 -7 2 34 42 20 61,
778.4 968.4 52.3 175 22 -6 -54 -4 4 15 46 52 62,1891.8 968.6 2.3 85 -1 5 3 -7 3 46 42 20 53,1981.7 968.9 4.5 112 13 -11 5 0 8 32 42 32 26,
1745.4 968.9 3.7 132 1 8 12 7 9 25 42 20 99,1861.3 969.2 3.2 50 4 -3 -4 -3 9 47 42 27 30,1948.7 969.3 2.9 100 -8 7 1 5 6 22 89 26 34,1961.1 969.3 9.3 147 1 6 12 -6 4 46 42 25 44,
1876.5 969.3 3.3 64 -3 1 9 -4 4 50 42 20 14,1926.2 969.4 3.7 72 0 5 -11 5 2 33 42 20 74,1866.3 969.5 2.5 98 0 -1 4 2 2 47 42 27 10,1900.7 969.5 9.4 50 -10 -4 -1 5 1 19 96 39 11,
1767 969.6 2.4 102 -7 -4 3 2 12 27 42 20 79,1595.2 969.7 12.6 216 -8 -5 15 -2 1 9 53 36 91,787 969.7 23.9 91 1 -6 -1 -5 2 11 96 86 46,1961.7 969.8 2.3 101 -1 -5 -1 -4 7 45 42 23 44,
1003.5 969.8 8.4 124 -4 1 6 0 11 21 69 79 76,1837.2 970 5.3 88 20 -3 2 -2 2 30 42 20 32,1936.8 970.1 2.6 82 10 2 -1 -1 4 28 42 20 52,1905 970.2 11.5 65 -12 -12 14 2 3 39 96 63 23,
1920.1 970.3 4.2 112 1 -3 2 6 3 52 42 20 87,1750.4 970.3 2.3 69 5 6 -5 -3 5 39 96 92 36,1968.8 970.4 2.8 76 4 1 6 -4 7 48 59 29 39,1821.6 970.5 3.7 86 6 6 0 -2 7 27 42 26 79,
1884 970.6 3 54 -1 -3 -4 1 7 32 96 42 33,1899.4 970.7 20.6 105 0 13 -4 7 9 82 51 20 97,1842.1 970.7 2.7 50 -2 0 2 -2 3 27 60 56 72,1898.1 970.7 11.3 50 9 2 -1 8 4 31 96 20 80,
1752.9 971 3.3 121 -4 -2 -10 -3 3 76 65 35 22,1877.9 971 2.3 51 6 1 4 -3 6 42 57 20 94,986.4 971.1 34.8 101 -34 -1 12 2 11 20 56 57 60,1836.8 971.1 2.3 50 0 -1 2 1 3 34 42 28 32,
1802.2 971.2 4.6 55 2 6 1 5 5 31 42 20 70,1863.2 971.3 19.6 134 -8 4 13 5 7 69 42 20 30,1854.6 971.4 2.3 90 1 -5 -1 2 3 62 50 39 43,1930.3 971.8 7.3 176 -13 9 16 -7 8 68 42 20 70,
1915 971.9 5 95 11 4 2 2 3 77 42 20 49,1750.9 971.9 2.6 107 2 -5 -8 2 3 110 53 36 61,1845.9 972.1 4.2 53 4 -1 3 -5 3 46 45 39 47,1869.9 972.1 3.9 58 6 3 0 1 3 55 88 56 12,
579.2 972.1 21.9 338 25 -9 -31 1 9 10 75 55 99,1889.1 972.2 3.9 80 2 -2 -4 2 2 56 42 20 39,1859.8 972.3 4.3 60 -6 0 4 -7 3 45 42 26 57,726.1 972.3 11.9 120 1 -6 -1 5 4 10 66 63 4,
1929.3 972.6 5.6 62 -8 12 -1 8 6 37 90 25 9,645.4 972.7 7.4 162 -20 -4 11 -1 7 11 42 46 50,1946.1 972.9 2.3 64 6 -6 4 5 2 25 42 20 10,1795.7 972.9 2.3 102 0 1 4 1 3 50 42 20 51,
1875.5 973 2.6 54 5 5 4 0 6 46 88 36 45,1918 973 2.5 50 -5 -3 1 -7 4 47 88 89 41,1803 973.2 2.3 68 3 -2 -5 -5 10 67 76 52 70,1180.2 973.3 19.1 133 -8 21 -5 1 11 12 62 49 25,
961.7 973.8 9.6 130 -11 1 4 -3 5 17 66 62 96,1055 973.9 22.2 137 3 17 -35 -1 2 17 56 58 63,904.6 974 14.6 86 -18 3 3 1 6 22 61 75 53,1758.6 974.7 7.1 105 17 8 -12 1 3 98 68 39 90,
1767.8 974.9 4.4 105 12 -2 5 0 3 42 42 20 82,1904.8 975.1 6.2 122 -13 -1 6 -2 4 46 42 20 10,1917.9 975.1 5.8 177 -17 -12 7 -2 18 100 85 37 41,
1897.1 975.2 2.5 50 -4 -1 0 -6 2 46 88 64 21,1925.2 975.2 2.3 79 4 1 5 0 3 56 65 25 19,1792.2 975.5 2.5 73 9 -1 -1 6 8 66 88 89 84,1798 975.6 7 133 -12 -10 15 3 5 112 88 40 11,
1796.2 975.6 2.8 104 3 -2 -5 7 5 79 42 20 51,127 975.7 20 134 -28 16 14 -3 3 13 57 48 0,1755.2 975.9 3 53 1 -4 -6 5 1 57 42 20 39,895.5 976.1 5.3 84 -10 1 3 7 3 14 96 92 34,
1889.3 976.1 4 84 -15 -7 2 -5 4 44 88 38 93,1897.7 976.2 5.5 115 -7 6 6 3 3 102 42 20 44,1801.8 976.4 2.9 72 1 1 0 -1 4 52 88 36 61,1790.3 976.5 4 99 4 2 -3 -5 1 22 42 20 77,
914.6 976.5 17.6 107 -14 20 3 -5 18 13 78 90 45,1725.4 976.6 16.3 156 2 10 -7 -1 6 15 50 57 36,1125.6 976.7 36.6 144 -51 15 18 5 3 16 58 58 80,
1765.9 976.7 4.8 94 19 6 0 1 7 82 47 27 18,1917.4 976.7 2.6 96 -4 -4 2 3 6 61 67 20 67,1767.5 977 4.2 142 -8 1 -6 -4 6 79 88 44 69,1959.2 977.1 2.9 51 5 0 -6 -3 2 30 42 28 66,
1989.5 977.2 5.7 69 5 -5 2 -6 2 16 42 39 72,1850.3 977.4 4.5 90 0 0 -5 3 4 79 74 62 86,1882.5 977.6 6.2 101 -11 5 14 -1 8 61 58 33 94,1901.1 977.6 13 131 39 23 -11 -6 7 88 74 30 97,
1799.8 977.6 2.3 58 0 3 -5 -2 5 30 88 20 85,100.8 977.7 4.2 92 -5 5 -6 -1 18 19 56 44 26,418 977.9 2.3 101 2 6 -5 3 8 27 42 33 52,1895.6 978 3.5 50 -5 5 2 2 6 34 46 20 36,
1861.5 978 3.1 95 2 3 4 -4 5 81 42 20 10,1816.4 978.1 6.4 125 -11 16 3 -7 8 69 42 24 69,1964.8 978.2 3.3 109 -8 2 -3 -5 1 21 42 26 6,1879.9 978.3 2.9 111 4 -7 3 2 5 47 42 20 4,
1851.1 978.4 6.4 57 -18 2 -4 -6 4 49 42 26 91,1972.2 978.4 3.4 124 3 -7 -7 -2 4 50 55 33 88,1944.9 978.4 2.7 109 -3 0 9 5 5 32 96 20 91,1943.2 978.4 3.7 101 4 0 2 1 13 81 73 54 67,
936.4 978.5 18 150 -40 -8 17 0 6 19 65 65 65,975.1 978.8 32.8 110 -51 17 6 -1 8 13 52 59 42,1909.1 979 2.3 66 10 -5 0 -4 12 37 42 20 88,1819.8 979 2.3 63 5 -2 3 -1 3 48 88 92 73,
1980 979 4 97 7 3 4 1 9 26 74 22 20,1958.6 979.2 3.4 123 -3 -3 -1 2 7 44 61 20 75,1942.5 979.2 2.4 71 -5 6 6 -5 3 35 42 20 65,1763.9 979.2 2.9 89 9 -1 -1 5 3 29 42 20 22,
1973.7 979.4 3 74 4 -5 7 6 8 30 42 20 19,1805.7 979.5 2.3 76 -4 -2 1 4 10 38 42 32 40,1012.8 979.6 13.2 127 -25 7 7 1 8 15 52 58 70,1861.6 980 4.3 138 17 1 1 -1 8 93 73 37 10,
1854.5 980.2 3.4 60 -3 -4 -11 -3 4 24 96 20 61,1820.8 980.2 2.3 101 1 5 -2 -6 6 86 58 35 0,1578.1 980.3 18 116 -14 2 9 -1 9 12 49 57 66,
1905.7 980.5 4.8 80 11 -5 -1 -3 3 72 88 42 66,830.9 980.6 38.2 224 -84 -19 42 2 3 14 46 51 86,1778.1 980.6 4 77 7 1 0 -3 1 21 42 20 5,1832.2 980.8 5.2 106 -1 -9 -4 3 7 39 42 20 69,
1842.2 980.9 4 101 1 -2 10 -5 3 56 56 30 30,1843.3 980.9 17.4 129 -39 -22 15 2 6 94 68 28 39,1911.4 980.9 3.5 54 6 2 -3 6 6 47 88 58 49,1861.2 981.1 4 125 5 -3 12 -7 7 57 63 38 30,
1812.5 981.1 3.3 118 -2 7 -3 7 6 84 42 20 56,1846 981.1 3.2 115 -7 4 6 0 13 81 63 20 32,1789.4 981.3 3.4 64 4 -5 0 2 5 66 88 62 66,1830.3 981.4 2.7 51 -3 -2 8 2 3 39 96 92 18,
1803.9 981.5 7.6 114 8 0 -3 -6 5 35 42 45 70,1863.2 981.7 3.5 54 0 -1 4 8 4 51 88 54 86,1543.9 981.8 18.3 118 12 -4 -15 -6 2 8 47 54 5,
1812.5 981.9 11.5 206 -4 -6 0 1 4 109 72 30 78,1829.1 982 6 113 17 9 -7 2 4 32 91 42 72,1789 982 4.4 147 0 -5 9 0 12 80 82 32 23,384.1 982.1 2.5 86 -1 -6 -1 -5 2 17 74 52 12,
1788.6 982.4 5.9 134 -3 -3 0 -6 5 45 42 20 99,1806 982.8 3.4 112 2 -6 2 -1 4 93 42 24 40,629.3 983 12 218 -27 -14 2 1 9 11 42 29 82,52 983 47.8 168 -40 2 -23 7 5 9 42 40 87,
1917 983.1 2.8 106 8 1 -1 -2 3 57 42 29 67,845 983.5 17.4 99 1 -6 -1 -2 10 13 59 68 6,1810.6 983.5 2.7 79 -7 3 2 -2 7 38 96 32 29,395.9 983.5 5.1 102 0 -4 4 1 8 15 62 47 46,
1876.1 983.6 5.3 95 -8 1 12 1 10 65 88 51 77,1818.1 983.7 2.6 107 2 -1 -8 0 3 64 88 37 55,717.4 984 17.4 145 -1 -12 -7 1 4 10 48 44 57,1787.8 984 4.5 103 -3 2 -1 4 8 53 86 28 7,
1874.9 984.1 3.9 85 -11 -7 -5 6 5 38 49 20 70,1779.2 984.2 5.5 131 6 0 3 -3 5 94 76 44 79,1780.1 984.7 5 55 10 -2 -1 -7 8 66 42 20 83,1780.8 984.9 2.8 62 11 2 -1 -2 2 44 78 20 38,
1923 985 2.5 53 10 -2 0 -5 4 20 80 55 97,1680 985.1 4 135 -8 9 7 1 7 21 69 58 96,1915.9 985.5 3.1 89 5 7 2 -4 5 39 48 30 80,1784.4 986 3.6 54 -5 0 -3 -7 3 32 45 20 21,
1975.2 986.3 2.7 89 10 5 1 -1 2 18 42 31 99,1844.1 986.8 4.9 106 2 -3 1 0 6 42 42 22 30,899.1 986.8 15.7 188 -7 -1 -1 -2 5 19 60 64 10,
521.2 987.6 32.4 257 10 5 -30 -5 7 13 42 30 43,981 987.7 12.9 148 -17 -6 14 -6 1 20 67 63 6,785.4 988 23.7 115 -17 10 -4 3 6 27 44 57 44,1923.4 988 3.7 126 15 6 0 1 12 27 55 25 29,
960.1 988.1 7.8 108 -7 15 8 -1 4 14 42 44 28,1992.5 988.1 3.5 127 -1 1 9 2 8 32 42 25 18,1858.9 988.2 4.5 97 -9 6 10 2 3 19 42 43 61,801 988.8 10 98 4 1 -1 7 5 18 92 84 43,
1896.5 988.9 4.3 80 18 -4 0 -7 5 35 42 20 3,775.7 989.2 41.6 178 -18 15 -7 3 5 25 52 65 22,760.1 989.6 9.7 83 -16 1 15 -1 7 23 58 76 96,1797 989.8 2.9 114 3 -2 6 -2 9 37 42 20 45,
1878.5 989.8 4.2 91 -4 7 0 -3 3 38 42 20 50,965.9 989.9 3.7 106 -10 5 5 6 7 14 96 92 2,1970.8 990.1 7 121 -3 17 -9 1 7 24 42 20 88,1811.6 990.2 5.8 108 -1 -2 1 2 2 55 42 20 56,
1813.3 990.3 2.7 73 -8 3 3 -1 3 30 74 20 9,867.5 990.4 18.6 144 -5 2 -10 0 3 16 69 64 99,1898.2 990.7 2.6 52 -3 1 3 4 2 30 96 81 21,1955.4 990.9 5.7 101 1 -10 -2 1 2 31 42 20 3,
1935 991 5.6 138 3 -4 4 -4 9 43 42 20 12,1773 991 4.2 101 8 10 -1 1 17 64 67 35 51,1842.1 991.5 6.3 98 -3 3 -3 2 8 21 42 20 47,826.7 991.7 16.5 111 11 -16 -6 -2 10 19 79 73 4,
1881.4 991.8 7.9 92 -21 7 -4 8 5 34 42 24 51,1902.7 991.8 6.4 122 4 0 -5 2 15 80 42 21 58,1772.7 992.1 2.8 58 -6 -6 6 4 4 34 42 20 66,783.1 992.2 37.8 124 -37 8 5 -1 10 15 96 86 76,
943.5 992.5 23.6 148 -33 9 -24 2 3 20 53 58 83,952.8 992.5 10.1 109 -15 -4 1 3 1 14 96 75 74,1921.5 992.6 4.6 117 11 4 -2 1 13 41 42 28 17,
1042.2 992.7 36.6 165 -26 2 11 -1 3 14 60 52 42,1568.2 992.7 8.8 131 -1 3 -1 2 3 16 42 38 15,749.4 993.6 8.9 136 -3 5 -5 -7 3 19 78 82 29,
1894 993.6 4.9 86 15 -12 1 -6 2 38 42 20 36,1959.5 993.7 10.5 145 -9 -16 22 5 6 64 42 21 66,1886.4 993.9 8.6 147 5 17 3 0 5 90 70 32 11,733.1 994 2.5 104 0 0 1 0 4 19 45 69 24,
911.4 994 4.4 94 -5 4 1 0 3 17 42 45 80,1872.5 994 5 109 6 -7 4 0 8 52 42 22 93,1967.9 994.1 3.2 77 13 -3 0 -6 5 34 93 30 19,1883.8 994.1 3.5 86 -4 6 -2 -6 4 92 42 20 33,
1956.1 994.3 2.7 78 1 -2 0 -2 3 61 43 29 5,1887.2 994.3 2.6 93 8 4 0 2 5 59 42 20 48,1838.1 994.5 4.1 101 1 4 5 1 11 27 63 39 7,1961.6 994.8 3.9 54 2 4 -8 4 3 32 67 20 11,
732.6 994.9 8.5 123 -2 -4 3 8 4 21 71 76 51,1059.6 995 5.5 116 -8 9 6 7 2 13 66 69 97,1866.7 995.1 2.3 101 4 1 2 1 7 22 42 21 57,1946.3 995.2 3.1 87 -3 -1 9 -7 15 24 42 20 94,
1280.8 995.9 24.2 283 -46 18 56 -3 10 11 42 39 9,1130.8 995.9 39.5 275 14 46 -1 2 11 17 52 53 18,1904.1 996 4.8 119 4 -3 3 4 3 76 70 39 66,
1913.5 996.1 2.7 53 7 0 -1 0 3 45 88 92 36,1879.7 996.2 4.5 76 12 9 7 2 7 30 47 20 89,1897.2 996.2 2.7 96 2 6 2 6 8 35 96 43 21,841.9 996.2 4.8 91 -9 2 1 1 1 12 48 84 32,
891.3 996.4 24.3 116 -5 8 -9 1 9 22 56 58 35,1906 996.5 2.7 68 -7 -6 4 5 4 54 66 20 91,1910 996.8 4.2 88 3 4 15 5 12 111 42 23 62,899.2 996.8 8.9 99 15 -5 -6 0 4 14 77 62 2,
1568.1 996.9 36.1 378 -4 12 -20 0 14 16 42 43 96,1946.3 997.1 3.7 110 15 9 0 5 6 24 42 20 10,1911.3 997.2 10 212 27 1 -10 8 11 89 85 46 52,
1919.4 997.5 2.4 84 -6 -3 0 1 3 42 88 20 98,875.3 997.8 10.5 90 -5 3 4 -2 4 14 96 84 7,1211.7 998.3 11.7 140 -1 7 -7 2 9 10 78 46 87,823.4 998.3 6.3 126 -17 0 4 0 3 14 82 61 34,
1915.1 998.7 4.4 124 -3 -5 9 3 4 91 50 27 1,1925.7 998.7 2.3 101 8 2 2 0 2 56 61 21 26,1979.9 998.8 2.7 95 11 -2 0 0 8 41 42 26 20,621 999.3 15.2 126 -8 -8 -2 0 4 15 60 64 90,
1976.5 999.5 8.4 133 -8 -1 28 5 9 42 42 20 15,1970.4 999.6 3.3 109 0 1 9 0 3 35 42 20 18,1945.7 999.6 2.4 69 8 -3 -2 5 3 33 42 20 91,859.6 999.8 7.1 79 -7 -2 2 5 3 12 87 80 63,
1883.4 999.8 3.1 82 10 8 3 -2 7 31 93 31 51,804.4 1000 33.6 117 -31 -4 -7 4 3 22 57 62 19,1602.4 1000 3.4 105 1 2 -1 0 6 15 56 73 9,471.1 1000.3 10.3 126 -6 -1 1 3 8 12 62 69 85,
1882.5 1000.3 2.6 108 4 -2 1 1 8 60 53 32 61,1924.1 1000.4 3.7 89 11 -1 4 -7 5 29 96 62 19,748.5 1000.7 12.3 113 -7 1 -2 2 8 21 59 67 29,1982.3 1000.8 2.3 55 -1 1 1 2 5 37 96 32 62,
709.8 1000.9 6.2 100 2 5 2 0 4 20 42 47 96,1993.8 1001.2 6.3 107 3 -5 11 3 6 32 42 20 5,1914.5 1001.4 3.6 128 1 -7 -1 3 4 108 88 43 57,1440.2 1001.5 6.7 94 7 -3 0 2 6 23 62 49 73,
1945.6 1001.9 5.5 139 -1 -11 22 -1 9 56 42 20 62,1926.7 1001.9 2.5 106 7 -3 3 -7 10 76 65 20 74,1951.2 1001.9 2.5 102 -2 2 1 0 9 42 42 20 73,
1908.7 1002.1 3.1 100 4 2 4 6 10 80 68 38 20,788.1 1002.1 15.8 86 -21 0 1 7 2 13 96 92 39,1942.9 1002.2 2.7 57 5 1 6 -4 6 34 96 73 25,941.4 1002.4 23.7 135 -19 4 3 3 8 11 62 67 52,
699.2 1002.4 25.8 142 -6 1 -2 3 5 22 72 73 58,1549.4 1002.8 25.1 197 -8 -9 -5 0 16 21 42 46 1,1914 1003.3 2.9 71 -5 0 6 -7 3 50 88 27 67,1549 1003.4 5.9 134 5 1 -4 -4 2 13 96 92 99,
1687.6 1003.5 5.7 117 -1 4 -2 -7 5 19 42 34 26,1925.6 1003.5 2.6 105 6 -6 5 -3 4 48 42 23 58,1972 1003.5 3.4 111 -6 -9 -6 5 3 29 42 20 88,
259 1003.8 2.9 105 -4 -4 -1 -1 4 25 50 56 32,1914.9 1004 8 87 24 -3 8 0 2 29 49 27 18,1560.7 1004.3 19.1 111 -8 -13 -5 6 4 12 81 92 64,765 1004.3 8.3 111 -15 -2 2 5 6 14 42 62 25,
728.9 1004.4 16.9 177 -36 -8 -12 8 5 9 79 63 65,594.7 1004.6 16.3 220 -28 -6 3 7 3 9 46 38 99,482.5 1004.6 15.5 142 -2 -6 -13 5 11 12 42 60 90,
1893.8 1004.6 5.3 59 9 12 8 -2 3 29 96 57 34,1978.5 1004.7 4.4 121 16 10 0 -6 6 50 50 33 51,664.7 1005 15.1 142 -26 -10 -7 4 5 11 65 57 57,
542.3 1005.3 23.3 202 -8 -22 -8 -5 10 11 45 52 55,1929.3 1005.4 2.3 101 6 -5 1 -2 3 53 60 20 57,1894.7 1006 6.1 110 4 -3 -5 -2 12 67 45 20 40,
1724.7 1006.7 7.5 96 8 5 0 4 1 14 63 59 36,1611.2 1006.7 4.2 142 -3 -10 15 2 8 14 54 47 58,862 1006.8 20.5 126 -5 -8 -9 4 11 10 65 68 29,
639.9 1007.2 14.6 109 5 10 -17 -3 14 12 69 69 12,1836.7 1007.8 7.4 119 6 15 8 -4 10 18 42 30 32,1915.2 1007.8 2.3 87 9 -2 0 2 7 33 42 20 1,
1920.5 1007.9 5.5 136 4 14 15 1 13 59 51 20 45,1878.4 1008.3 3.2 90 -5 1 5 6 3 25 42 26 1,1215.4 1008.5 2.3 73 8 5 -2 0 13 26 74 67 38,
1996.4 1008.7 5.5 113 -3 -14 -4 5 3 38 42 28 15,1943.1 1009.2 3.8 121 7 3 1 0 6 63 55 25 3,1847.9 1009.7 3.6 92 -3 -8 9 -1 13 25 58 34 59,
832.4 1009.8 17 167 -11 -8 12 -1 10 8 75 92 21,1869.7 1010.5 14.9 121 -12 -8 5 -2 7 39 42 23 15,566.8 1010.6 15.5 139 -20 5 2 3 9 10 77 54 71,
1276 1010.7 3.5 126 5 -9 6 4 7 13 71 60 12,677.7 1011.2 15.5 145 -13 6 -5 3 7 14 64 66 28,1863.8 1011.3 5.6 79 -3 8 2 -7 2 22 42 20 86,1958 1011.6 2.7 94 3 0 3 -2 4 30 42 25 38,
1932.9 1012.1 6 102 14 5 -3 5 13 35 42 20 70,614 1012.2 12.2 120 -9 -7 -7 0 4 10 42 35 5,1367.5 1013.2 5.4 116 6 -4 -1 -4 4 22 50 42 47,
1972.9 1013.4 5.8 86 22 0 -2 -4 3 35 42 21 19,1966.9 1013.4 13.7 112 -7 -2 26 2 4 48 42 20 77,1792.7 1013.7 20.8 111 3 -4 0 2 4 31 42 31 37,1964.1 1014.2 3 85 0 7 5 1 6 42 42 20 79,
1773.2 1014.2 10 157 4 -5 7 7 6 15 42 21 51,1954.3 1014.2 3.6 109 11 -6 -1 2 8 26 42 20 29,1921.6 1014.9 2.5 62 0 1 2 7 4 37 42 44 17,1937.4 1015 2.7 110 3 2 -2 -3 12 67 59 25 66,
1949.9 1015.4 6.7 108 15 -17 13 -7 7 19 45 20 73,1872.5 1015.5 3.1 103 5 5 4 -3 8 25 42 41 83,1286.8 1015.6 14.5 177 -11 17 36 -7 9 9 71 50 61,
523.9 1015.8 19.6 193 -4 -3 2 -2 6 18 48 54 85,1706.5 1016 14.7 227 -10 8 8 0 4 20 42 44 85,1930.3 1016.1 5.5 131 -8 12 5 -5 5 58 42 20 70,
1874.4 1016.1 2.3 97 3 6 -1 -4 5 23 42 20 70,790.3 1016.4 13.9 163 1 9 -5 1 9 13 68 65 98,1922.6 1016.5 3.3 123 3 -6 -1 6 11 67 55 29 17,1921.2 1016.7 3.1 98 2 -6 7 6 5 32 42 28 87,
1719 1016.9 2.8 112 11 1 0 -5 6 19 61 66 71,1684.1 1017.4 8.2 231 9 -10 -11 7 3 11 42 30 20,1733.5 1017.5 5.9 172 -11 15 5 -3 10 12 42 44 16,
1567.4 1017.8 39.9 167 8 -3 -9 -3 12 18 49 56 29,1523.3 1017.8 15.8 232 5 5 4 1 5 9 77 66 38,1592.4 1017.8 5.4 111 1 3 -1 -6 4 12 88 83 71,575 1018 9.8 102 -6 -4 4 1 6 11 55 61 50,
1564.7 1018.2 8.3 124 14 -8 -4 4 3 14 69 92 29,735.1 1018.6 17.5 205 -31 -24 20 -7 1 8 57 48 84,1704 1018.7 7.8 118 -4 -3 2 5 4 13 96 76 96,
691.6 1020.2 28.3 242 34 0 -55 3 6 10 61 57 54,1727.4 1021 2.4 65 7 6 -3 2 3 21 42 42 5,1114.9 1021.9 21.9 234 12 -19 -18 -4 8 9 54 49 99,
1278.2 1022 6.2 147 -15 1 8 3 9 11 62 57 14,1295.9 1022.5 2.3 85 6 4 1 3 20 19 95 62 25,820.8 1022.8 15.3 191 -4 8 11 -1 8 10 64 77 96,1603 1022.9 14.6 133 -2 2 5 -2 4 20 42 32 42,
1611.2 1023 3.3 98 5 -6 0 3 2 26 49 49 58,1602.1 1023.1 2.3 98 3 -6 3 -2 4 25 95 81 13,629.9 1023.9 40.7 279 -5 17 -24 -5 15 12 42 41 63,
1616.4 1024.1 11.2 131 27 2 -10 -4 15 11 96 32 81,1202.6 1024.7 18.2 145 -26 1 4 -4 4 16 53 64 83,689 1025.1 15.5 156 -6 -12 -4 7 5 10 54 65 32,
1597.6 1025.7 3.3 88 2 -5 5 4 3 14 85 55 30,1780.6 1026 9.4 256 -17 15 8 -5 4 15 42 50 1,270.8 1027.2 15.5 187 2 9 9 -2 8 8 67 53 25,811.4 1027.3 12.5 133 -7 9 10 -1 8 15 61 69 35,
512.1 1027.7 21.3 190 -21 15 -8 3 8 18 42 53 63,485.9 1027.8 5.1 142 -14 -11 7 1 10 18 51 45 75,1810.2 1028.6 3.5 92 8 3 1 -3 11 37 92 54 29,
1862.5 1029 3.3 112 12 3 1 0 11 17 42 43 39,1671.4 1029.4 2.8 67 3 -7 0 -5 4 22 44 30 71,861.6 1029.7 17.4 238 -12 28 -15 -1 10 11 42 48 44,
521.7 1029.8 6.2 95 -5 3 -6 4 4 15 73 62 86,1617.6 1029.9 4.6 100 2 4 4 -7 8 18 42 26 92,567.3 1030 16.8 394 8 0 10 -4 8 11 46 46 99,1619.3 1031.8 5.6 173 6 7 -14 -3 22 37 45 26 64,
534.5 1032.1 8.1 89 0 -9 1 -7 4 19 60 73 67,1730.4 1032.5 13 178 7 21 -23 -2 12 10 42 40 89,1572.9 1032.7 16.8 110 10 6 7 4 13 10 42 20 90,
540.4 1032.8 15.4 282 -4 -8 10 1 11 20 44 60 35,157.7 1033.2 17 149 -11 -9 8 3 6 8 42 54 33,1594.1 1033.4 15.3 122 13 10 -5 5 10 22 42 39 1,
1930.9 1035.5 28.7 420 -1 34 11 -6 5 10 42 55 89,1869.7 1035.7 21.2 129 -6 2 15 -3 11 9 42 40 16,475.5 1035.9 21.5 117 -24 -8 9 7 7 13 49 54 57,
527.4 1036.2 12.7 100 4 0 4 6 6 18 67 81 10,301.9 1036.5 3.8 134 -2 -9 3 0 12 14 54 43 89,1605.2 1038.2 4.3 145 10 9 8 -1 10 20 72 51 46,
733.1 1039.7 2.3 101 -9 0 0 2 11 20 42 45 24,819.9 1040.2 17.3 288 -16 -3 29 2 12 13 53 52 96,1258 1040.9 5.6 118 7 5 1 3 2 13 66 41 81,1613.2 1041 4.6 141 3 4 5 -2 13 54 42 23 45,
493.4 1041.2 27.1 129 -7 9 -11 4 9 18 48 66 57,523.8 1041.3 5.8 85 -1 2 2 -2 4 16 71 88 86,736.4 1041.3 3 116 -7 1 -6 -1 3 16 42 40 92,1980 1041.4 16.3 171 5 -5 0 5 11 17 67 71 55,
1624.4 1041.4 4.3 111 -1 3 6 -3 8 30 47 30 25,632.1 1041.4 2.7 110 3 -7 3 -1 9 25 67 45 99,706.3 1041.5 26.8 229 -3 22 8 4 1 9 45 47 76,786.7 1042.3 4.9 130 -7 1 1 -2 3 12 50 67 69,
1618.4 1042.5 3.3 123 -2 8 0 1 3 16 74 22 28,1958.2 1042.9 11.9 176 -8 -8 -5 -1 5 10 56 44 60,1598.7 1043.1 10.6 226 6 -9 -5 -7 1 14 42 28 49,
1544.2 1043.2 38.8 287 -13 -45 37 6 11 11 45 43 77,1608.2 1043.5 3.5 128 6 2 -2 2 2 13 70 30 23,1843.5 1043.8 24.9 127 3 -1 -9 -1 7 9 42 38 30,
774.8 1043.9 24.9 390 20 11 10 -2 2 11 42 45 8,1662.3 1043.9 3.6 102 0 9 2 1 10 28 53 35 9,501.8 1044.3 9.3 196 6 8 5 6 6 13 42 51 48,740.6 1044.6 14.6 226 -2 12 29 3 5 11 52 55 79,
572.3 1045 20.3 186 36 0 -30 -1 4 12 42 50 26,477.1 1046 9.3 171 -4 -11 4 3 6 26 44 61 66,487.4 1046.2 3.3 114 0 8 6 -2 3 19 42 50 47,530.2 1046.6 5 67 -13 1 8 -7 1 13 96 85 9,
446.9 1046.6 9.9 178 -10 5 19 -2 14 13 67 77 82,1252.7 1047.1 4 110 3 4 -13 7 8 17 42 34 96,515.9 1047.4 30.6 114 -12 -25 12 -5 6 16 42 62 82,
1685.3 1048.1 27.9 412 -18 -14 31 -2 9 10 54 54 74,463.5 1048.3 7.1 108 -7 -2 2 5 2 14 42 69 36,1260.1 1048.7 2.8 112 -9 -7 3 0 2 14 86 55 21,
1958.9 1049.1 16 130 11 -4 -1 1 5 9 42 64 75,1538.9 1049.2 17.2 175 4 26 11 3 9 14 50 49 17,1511.1 1049.7 13.8 197 34 -1 0 -7 21 14 47 27 36,
1873.7 1050.3 2.4 102 -1 -6 6 -1 11 20 44 53 83,474 1050.6 15.7 225 -7 -5 -9 1 7 26 48 66 48,568.5 1051.3 20.4 160 -8 -17 11 -3 4 21 42 58 15,
477.2 1051.5 10 112 -13 -6 3 -7 4 17 96 83 57,582.2 1052.2 6 87 -4 -2 2 -3 3 13 94 80 30,446.2 1052.2 14.4 209 -10 6 2 6 4 17 62 75 82,561.5 1052.8 9.3 101 -1 -9 2 8 4 14 96 92 40,
807.6 1053.3 11.5 136 -7 -1 3 3 10 11 43 43 69,736 1053.5 27.7 135 -26 -12 11 7 3 10 42 40 31,526.4 1054.3 23.4 158 -11 13 22 -5 11 21 42 57 50,
1818.6 1054.9 26.8 250 -6 -1 -4 2 13 9 42 43 52,1740.4 1055 34.1 178 11 -30 31 -5 13 8 46 38 5,332.4 1057.3 3.5 126 -11 -5 -1 -1 7 20 58 55 76,
702.3 1057.6 29.8 205 8 11 28 3 13 13 64 69 2,552.5 1058 13.2 240 9 -21 26 -7 7 10 42 36 37,495.4 1058.5 16.7 136 32 17 -37 6 3 12 42 58 29,
1527.3 1059 17.2 285 2 28 7 -4 13 11 42 53 54,934.1 1059.5 6.9 182 -5 -9 4 -2 4 11 78 73 67,615.4 1060.6 15.7 155 -12 -10 13 0 7 16 60 73 5,
1574.9 1060.8 29.6 313 -24 -2 42 -6 6 10 50 41 90,473.7 1061.3 5.6 127 -14 -3 2 -2 5 17 51 60 94,659.8 1064 12.3 317 -16 17 35 0 8 9 59 47 49,
1544.5 1064.1 19.3 180 -1 14 6 -3 10 12 42 38 61,859.3 1064.7 14.3 344 9 -8 -12 4 13 10 48 41 44,417.1 1065 17.9 137 -7 -4 -18 2 8 11 57 65 64,
599.9 1065.8 8.7 126 1 10 8 -6 8 13 96 92 36,315.6 1066 9.1 134 -11 -8 9 1 22 11 72 50 87,611.7 1066.4 7.4 181 -6 -1 -6 -4 3 13 56 67 82,
1762.2 1066.5 32.6 219 -18 -18 36 -4 15 7 92 78 41,1003.6 1067.1 10.7 214 -9 -1 8 -2 4 8 43 40 27,581.7 1067.4 12.6 194 -7 8 11 2 10 17 53 64 27,
1267.6 1067.8 5.5 171 -4 -12 19 5 11 14 51 44 43,956.9 1067.8 18.1 126 1 -1 4 -2 8 19 42 55 93,464 1068.3 8.1 122 -4 8 -1 -2 2 14 42 59 89,
564.3 1068.4 7.9 61 1 -2 -6 -4 6 19 50 70 19,510.3 1068.5 11.3 58 -1 0 2 -5 10 17 42 47 78,162.4 1068.8 2.3 101 -7 -6 -3 -1 3 21 42 22 51,
99.5 1069.3 3.3 121 -13 3 0 2 14 17 57 44 96,418.1 1071.2 38.2 299 13 -16 2 8 4 10 51 64 76,278.9 1071.5 2.7 109 -10 7 -1 -1 10 20 53 43 25,
486.9 1072 13.6 153 -7 -12 6 -6 2 24 42 51 30,471.4 1072.7 33.9 213 15 -18 -1 3 9 15 96 92 79,1530.8 1072.9 10.4 163 3 -13 5 4 8 10 77 78 83,
1794.7 1077.7 31.8 302 2 45 25 -2 14 11 52 69 37,1503.1 1078.3 3.6 129 -4 -4 -2 -5 2 17 42 43 7,1941.8 1079 68.9 237 -26 -3 11 7 3 9 42 42 71,
1845.6 1080.3 29.8 406 -19 -14 34 1 3 8 42 20 32,470.5 1081.2 3.5 110 5 6 5 1 14 63 64 43 98,470.4 1081.7 3.1 105 -2 -7 -8 -5 2 28 42 20 29,
1982.1 1084.1 5.1 136 8 13 -10 0 10 16 42 20 26,475.5 1084.3 27.3 185 -35 -8 5 -7 4 10 64 60 80,412.4 1085.4 2.7 110 2 -7 -9 1 2 17 68 55 22,
385.5 1092.4 3.8 134 -2 -10 2 -1 9 44 46 25 13,155 1092.7 4.5 150 -9 7 6 -1 13 14 42 36 89,383.9 1093.8 3.4 106 -1 -9 13 4 8 17 93 23 12,
397.1 1094 5.1 141 -7 -3 2 -3 11 14 57 54 67,429.8 1094 2.4 102 2 -1 -5 0 8 19 50 51 78,1190 1094.3 21.3 191 -8 4 10 -3 3 16 54 68 85,
1010.2 1094.4 14.1 230 -34 15 16 -1 7 10 42 50 88,55.4 1094.7 4.1 139 -7 -3 -1 0 11 19 49 27 48,1226.4 1094.9 12.9 209 27 0 -23 4 6 12 53 66 44,
359.5 1095 4.2 137 -6 6 -9 -1 10 24 44 36 25,969.8 1095.3 32.7 219 -13 -9 14 2 7 16 44 48 86,1097.9 1095.3 13.6 248 11 -13 -9 -1 5 13 52 59 80,
365.8 1095.6 6 104 -20 -3 4 6 13 16 42 26 98,1526.8 1096 20.1 299 -14 -14 28 2 1 6 45 49 38,1431.4 1097.2 11.8 266 -14 2 16 5 11 14 42 30 69,
1393.4 1098 2.3 101 10 -6 0 -1 13 27 62 55 52,1409.5 1099 12.9 316 -10 27 6 5 1 8 50 37 70,1621.1 1100.1 9.6 144 -6 -2 4 -2 4 13 52 36 50,785 1100.4 3 99 -5 2 -4 1 20 20 71 65 49,
766.4 1100.4 5 140 2 6 -7 0 3 16 57 33 26,1466.8 1100.8 2.3 101 5 -6 -5 4 7 26 63 45 57,1038.8 1101.4 16.4 289 -10 2 9 -1 8 16 64 77 24,
1136.3 1101.8 19.8 213 -44 -23 6 5 5 10 85 89 18,94.6 1102.3 9.3 132 12 -11 -24 3 13 12 42 41 2,1797.5 1102.4 31.9 286 -64 -17 43 -7 10 8 56 57 77,
900.8 1103.4 6.4 192 6 -9 -21 0 11 19 51 43 37,1830.4 1103.8 26.4 385 -1 -5 -5 5 10 9 57 55 33,1849.3 1104.4 2.9 114 -1 -3 7 0 5 29 42 27 31,
1872.6 1104.6 26.4 374 19 22 2 -6 4 9 60 64 45,1661.7 1105 12.2 255 -7 -7 10 -7 7 7 96 74 67,457.7 1105.1 2.9 114 -11 -3 -2 2 10 37 53 39 25,
1651.6 1105.3 3.3 123 1 -5 8 -1 12 17 69 49 16,1158.4 1105.3 29.7 239 -40 34 0 2 7 13 56 57 4,1990.8 1105.7 4.7 154 7 5 -1 1 8 13 51 45 26,
168.8 1106.3 2.9 114 -10 3 -2 -1 13 27 52 32 67,981.8 1106.5 11.3 257 -6 4 3 -3 4 9 56 65 60,820.7 1106.5 5 160 -10 4 4 -1 8 33 43 33 61,
140 1106.7 5.1 159 -3 7 19 -3 15 13 48 48 49,52.2 1107 4 139 -5 2 12 -2 8 69 42 20 81,829.6 1107.2 7.5 170 -2 9 -23 -2 3 11 56 46 72,1713.5 1107.2 40.2 297 27 48 -7 4 4 8 67 57 35,
857.8 1107.6 23.4 340 -17 -37 15 -7 10 10 42 35 16,1633.7 1107.7 19.2 250 5 -7 3 6 3 8 52 50 71,1098 1110.1 26.1 289 -39 -14 -1 2 9 13 72 90 91,
838.1 1110.6 2.3 101 8 4 1 -2 22 23 59 61 84,44 1110.7 5.1 161 -14 0 -5 6 2 19 42 20 21,371.3 1110.8 4 137 0 4 -12 1 8 16 43 43 53,703.7 1110.9 3.6 129 -12 9 3 -2 19 22 42 32 76,
1052.5 1111.4 20.7 275 -46 39 39 4 17 12 63 69 54,41.9 1112.2 2.4 104 -2 5 5 0 8 25 42 22 45,676.8 1112.2 24.1 277 33 -13 -27 3 4 8 59 71 36,
218.8 1113 3.9 135 -4 10 0 -1 9 39 48 24 19,1013.1 1114.2 19.8 316 15 2 10 0 5 8 72 70 29,1417.1 1114.2 3.2 121 13 -8 -1 -1 9 16 50 47 86,
742.1 1115 27.4 246 -13 -14 -8 3 5 8 42 55 59,907.9 1115.5 21.9 334 -31 0 8 -4 12 13 42 58 10,137.6 1116.3 3.8 135 -16 -4 0 2 13 18 42 34 76,
1510.2 1116.4 4.1 140 17 -8 0 -2 8 14 45 41 79,415.6 1117 2.3 101 -4 -5 -6 -7 8 16 80 65 34,1265.5 1117.1 2.3 101 9 3 0 5 12 23 69 52 29,608.9 1117.3 4 137 -9 -1 6 1 17 13 62 83 56,
121.1 1118.2 9.7 177 -13 -3 -12 7 9 13 42 24 18,212.1 1118.9 3.6 129 -15 -9 0 2 4 16 50 45 81,561.7 1119 2.3 101 -10 3 0 2 19 19 76 55 34,
1534.4 1120.2 16.7 191 5 11 26 -5 5 14 55 54 83,196.7 1120.5 4.1 140 2 6 0 1 4 27 42 20 79,193.8 1121.7 2.8 111 0 7 -11 1 3 54 42 20 97,
1430.4 1122 4.5 136 19 -5 0 -2 13 19 49 51 84,654.6 1123.4 34.1 305 10 27 -18 -7 5 7 87 92 76,1272.4 1123.9 12.9 187 -46 -16 8 0 9 10 42 39 98,
1375.5 1124.4 18 363 30 -1 -41 0 5 6 96 92 4,849.9 1124.9 39.5 273 -45 -43 -1 1 5 12 42 49 9`;
})();

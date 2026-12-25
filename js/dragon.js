(function () {
  'use strict';
  const K = {
    speed: 104,                // units a second along the way
    long: 1880,                // the body from the back of the head to the root of the tuft, units where it is at its middle distance
    thick: 57,                 // half its thickness where it is thickest
    head: 240,                 // from the back of the skull to the nose
    leg: 178,                  // a leg stretched out
    wave: 30, waves: 610, beat: 1.25,   // the waves that run down it: how high, how long, how quick
    yaw: 0.30,                 // how far it turns its face to us
    near: [0.74, 1.02],        // how near it is among the clouds, where it dives and where it shows itself (theirs: .35 to .95)
    neck: 420,                 // where the neck ends and the body begins
    wind: 0.80,                // how much more the hair of the head goes with the wind of its flight than with the neck
    jaw: 0.40,                 // how wide the mouth stands open, radians
    away: 2.15, deep: 0.60,    // its middle distance in the depth of the place (GX.LIGHT: the balls fly at 1, the clouds hang at 2.3), and how much of its coming and going counts there: what the air takes goes by it
    scales: 18,                // so many scales round the body
    gap: 3.4, over: 2.2, lamps: 36, fire: 11.0, blade: 9.0,      // how much it takes of each light. The lake's fires count for all the light on the water, not only for the five that are named; the fire of the balls and the blade are reckoned from FRONT
    front: 0.09,               // for the light of a ball or of the blade it hangs only so far behind it, or none would ever reach it
    air: 0.54,                 // how much of the air between it and us is let count: all of it would make a pale paper dragon
  };
  const WAY = [
    [958, 226, 1.00, .66], [1175, 268, 1.02, .66], [1370, 385, 1.00, .56], [1550, 425, .93, .57], [1700, 370, .86, .60], [1772, 262, .80, .62], [1738, 176, .735, .62], [1620, 138, .68, .62], [1470, 142, .63, .60],
    [1335, 178, .60, .60], [1210, 240, .58, .60], [1080, 308, .565, .60], [945, 300, .57, .60], [835, 218, .595, .60], [725, 162, .64, .58], [590, 165, .70, .55], [430, 285, .80, .47], [260, 330, .92, .48], [110, 380, 1.06, .56],
    [90, 500, 1.18, .60], [230, 575, 1.24, .59], [410, 520, 1.22, .60], [560, 540, 1.14, .62], [655, 448, 1.07, .62], [622, 322, 1.02, .62], [700, 214, 1.00, .64], [828, 178, 1.00, .66],
  ];
  const GAPS = [[1070, 330, 330, 1.0], [535, 318, 240, .55], [1650, 290, 320, .60], [-10, 330, 240, .45], [2230, 330, 260, .4]];
  const EYE = 1500, MX = 1000, MY = 420;      // the viewer: how far from the picture, and before which point of it
  const N = 900;
  const FINE = [[1.1, 4, 1, 1, 0], [1.25, 4, 1, 1, 0], [1.6, 4, .8, .8, 0], [2.2, 4, .5, .4, 1], [3.0, 4, .4, .3, 1]];
  const LEGS = [[330, 1, 0], [372, -1, 2.4], [1010, 1, 1.3], [1062, -1, 3.9]];      // where along the body, on which side, its place in the beat

  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  let dice = 4711; const rnd = () => (dice = (dice * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();        // always the same row of numbers
  const rad = (s) => { const L = K.long, k = clamp((s - 0.36 * L) / (0.64 * L), 0, 1); return K.thick * mix(0.77, 1, soft(-40, 0.26 * L, s)) * mix(0.76, 1, soft(0, 120, s)) * (1 - 0.90 * Math.pow(k, 1.25)); };      // half its thickness, s units behind the head

  const way = { p: [], t: [], n: [], long: 1, P: new Float32Array(N * 4), B: new Float32Array(N * 4), U: new Float32Array(N * 4) };
  function lay() {
    const P = WAY.map(([x, y, k, b]) => [(x - MX) / k, (y - MY) / k, EYE * (1 / k - 1), mix(K.near[0], K.near[1], soft(0.36, 0.64, b))]), n = P.length, fine = [];
    const at = (i, f) => { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; return [0, 1, 2, 3].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)); };
    for (let i = 0; i < n; i++) for (let j = 0; j < 60; j++) fine.push(at(i, j / 60));
    const run = [0]; for (let i = 0; i < fine.length; i++) run.push(run[i] + len(sub(fine[(i + 1) % fine.length], fine[i])));
    way.long = run[fine.length]; way.p = []; let k = 0;
    for (let i = 0; i < N; i++) { const s = way.long * i / N; while (run[k + 1] < s) k++; const f = (s - run[k]) / (run[k + 1] - run[k]), a = fine[k], b = fine[(k + 1) % fine.length]; way.p.push([0, 1, 2, 3].map((j) => mix(a[j], b[j], f))); }
    for (let q = 0; q < 14; q++) way.p = way.p.map((p, i) => { const a = way.p[(i + N - 1) % N], b = way.p[(i + 1) % N]; return p.map((v, j) => v * 0.5 + (a[j] + b[j]) * 0.25); });
    way.t = way.p.map((p, i) => unit(sub(way.p[(i + 2) % N], way.p[(i + N - 2) % N])));
    let u = [0, -1, 0]; way.n = [];
    for (let q = 0; q < 3; q++) for (let i = 0; i < N; i++) {
      const t = way.t[i], goal = [0, -1, 0.42]; u = unit(add(u, t, -dot(u, t)));
      const g = add(goal, t, -dot(goal, t)); u = unit(add(u, g, 0.022)); u = unit(add(u, t, -dot(u, t))); way.n[i] = u;
    }
    for (let i = 0; i < N; i++) { way.P.set(way.p[i], i * 4); way.B.set(cross(way.t[i], way.n[i]), i * 4); way.U.set(way.n[i], i * 4); }
  }
  function on(s) {
    const x = ((s / way.long * N) % N + N) % N, i = Math.floor(x), f = x - i, j = (i + 1) % N, m = (a) => a[i].map((v, q) => mix(v, a[j][q], f));
    return { p: m(way.p), t: unit(m(way.t)), n: unit(m(way.n)) };
  }

  const NS = 320, STEP = 8, FROM = -260, spine = new Float32Array(NS * 4 * 3), B4 = NS * 8;
  const neck = Math.round((K.neck - FROM) / STEP), A4 = new Float32Array(3), T4 = new Float32Array(3), hermite = (t, a, ta, b, tb) => { const q = t * t, c = q * t; return (2 * c - 3 * q + 1) * a + (c - 2 * q + t) * ta + (3 * q - 2 * c) * b + (c - q) * tb; };
  let reach = 1;      // how far the two ends of the neck pull, in necks
  function bend(S, waves, fear, o, f, u, side) {
    const all = N / way.long, P = way.P, Bw = way.B, U = way.U;
    for (let i = 0; i < NS; i++) {
      const s = FROM + i * STEP; let x = (S - s) * all; x -= Math.floor(x / N) * N; const a = Math.floor(x) % N, k = x - Math.floor(x), b = (a + 1) % N, A = a * 4, C = b * 4, q = i * 4;
      const h = K.wave * soft(60, 620, s) * (1 + 0.35 * fear), w = 6.2831853 * s / K.waves - waves, wn = Math.sin(w) * h, wb = 0.9 * Math.sin(w * 0.73 + 1.3) * h, j = soft(10, K.neck, s);
      for (let c = 0; c < 3; c++) {
        const n = mix(U[A + c], U[C + c], k), e = mix(Bw[A + c], Bw[C + c], k);
        spine[q + c] = mix(P[A + c], P[C + c], k) + n * wn + e * wb; spine[NS * 4 + q + c] = mix(u[c], n, j); spine[B4 + q + c] = mix(side[c], e, j);
      }
      spine[q + 3] = mix(P[A + 3], P[C + 3], k);
    }
    const e = neck * 4; let l = 0; for (let c = 0; c < 3; c++) { A4[c] = spine[e + c]; T4[c] = spine[e + 8 + c] - spine[e - 8 + c]; l += T4[c] * T4[c]; } l = 1 / (Math.sqrt(l) || 1); for (let c = 0; c < 3; c++) T4[c] *= l;
    const at = (t, c) => hermite(t, o[c], -f[c] * K.neck * reach, A4[c], T4[c] * K.neck * reach);
    for (let turn = 0; turn < 3; turn++) { let long = 0; for (let i = 0; i < 14; i++) long += Math.hypot(at((i + 1) / 14, 0) - at(i / 14, 0), at((i + 1) / 14, 1) - at(i / 14, 1), at((i + 1) / 14, 2) - at(i / 14, 2)); reach = clamp(reach * (1 + 1.2 * (K.neck / long - 1)), 0.7, 1.7); }
    for (let i = 0; i < neck; i++) { const s = FROM + i * STEP, dip = 14 * Math.min(1, Math.max(0, s) / 90) ** 2 * (1 - soft(90, K.neck, s)); for (let c = 0; c < 3; c++) spine[i * 4 + c] = (s < 0 ? o[c] - f[c] * s : at(s / K.neck, c)) - u[c] * dip; }
    for (let i = 0; i < NS; i++) {
      const a = Math.max(0, i - 1) * 4, b = Math.min(NS - 1, i + 1) * 4, n = NS * 4 + i * 4, e = B4 + i * 4; let tx = spine[a] - spine[b], ty = spine[a + 1] - spine[b + 1], tz = spine[a + 2] - spine[b + 2], l = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= l; ty *= l; tz *= l;
      let nx = spine[n], ny = spine[n + 1], nz = spine[n + 2]; const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
      spine[n] = nx; spine[n + 1] = ny; spine[n + 2] = nz; spine[e] = ty * nz - tz * ny; spine[e + 1] = tz * nx - tx * nz; spine[e + 2] = tx * ny - ty * nx;
    }
  }

  function tube() {
    const rings = 300, seg = 36, v = [], I = [], half = [], a = 6, L = K.long; let rows = 0, last = a;
    for (let i = 0; i <= rings; i++) { const s = a + (L - a) * i / rings; rows += (s - last) / (6.2832 * Math.max(rad(s), 9) / K.scales * 0.70); last = s; for (let j = 0; j <= seg; j++) v.push(s, (j / seg * 2 - 1) * Math.PI, rows); }
    const w = seg + 1, put = (o, p, q) => { for (let i = 0; i < rings; i += p) for (let j = 0; j < seg; j += q) { const A = i * w + j, B = A + p * w; o.push(A, B, A + q, A + q, B, B + q); } }; put(I, 1, 1); put(half, 2, 2);
    return { v: new Float32Array(v), size: [3], I: new Uint16Array(I.concat(half)), n: I.length, half: half.length };
  }
  function fins() {
    const v = [], I = []; let c = 0;
    for (let s = 74, i = 0; s < K.long - 30; i++) {
      const r = rad(s) / K.thick, high = (i % 3 === 0 ? 1.16 : i % 3 === 1 ? 0.86 : 0.98) * mix(0.62, 1, soft(60, 420, s)) * (62 * Math.pow(r, 0.62)), foot = 46 * Math.pow(r, 0.7);
      for (const face of [-1, 1]) {
        const at = v.length / 9; for (let h = 0; h <= 5; h++) for (const x of [-1, 0, 1]) v.push(s, h / 5, x, face, high, foot, rnd(), 0, 0);
        for (let h = 0; h < 5; h++) for (let x = 0; x < 2; x++) { const A = at + h * 3 + x; I.push(A, A + 3, A + 1, A + 1, A + 3, A + 4); }
      }
      s += foot * 0.60; c++;
    }
    return { v: new Float32Array(v), size: [3, 2, 4], I: new Uint16Array(I), n: I.length };
  }
  const HAIR = 16, strands = { long: [], hair: [] };
  function comb() {
    const s = (to, bound, root, long, dir, thick, o) => { o = o || {}; to.push([...root, bound, ...dir, long, thick, o.curl === undefined ? 1 : o.curl, o.pace || 1, rnd() * (o.apart || 1), o.fwd || 0, o.end || 0, o.tone || 1, 0]); }, H = strands.hair, W = strands.long;
    for (const z of [-1, 1]) { s(W, 0, [.93, .13, .11 * z], R(620, 700), [0, z > 0 ? .50 : -.62, .30 * z], 4.6, { curl: 1.8, fwd: .035, pace: .8, end: 1, tone: 1.3 }); s(W, 0, [.84, -.01, .12 * z], R(300, 380), [0, -.42, .30 * z], 3.0, { curl: 1.5, fwd: .02, end: 1, tone: 1.3 }); }
    for (let i = 0; i < 150; i++) {
      const lock = i % 5 < 3, a = R(-1, 1), top = Math.cos(a * 2.2), side = Math.sin(a * 2.2), x = R(-.36, -.06) - .05 * (1 - top), y = .02 + .19 * top, z = .185 * side;
      s(H, 0, [x, y, z], (lock ? R(170, 330) : R(180, 400)) * (top > .1 ? 1 : .70), [0, (lock ? .50 : .42) * top + R(-.06, .12), .30 * side + R(-.08, .08)], lock ? R(9, 16) : R(2.6, 5), { curl: lock ? R(.8, 1.4) : R(.8, 1.4), pace: R(.9, 1.15), tone: R(.7, 1.2) });
    }
    for (let i = 0; i < 46; i++) { const q = R(60, 430); s(H, 1, [q, R(-.34, .34), .93], R(80, 190) * (1.15 - q / 700), [.92, R(.30, .62), 0], R(3.5, 7.5), { curl: R(.7, 1.3), pace: R(.8, 1.3), end: 1, tone: R(.7, 1.2) }); }
    for (let i = 0; i < 26; i++) { const x = i < 15 ? R(.66, .90) : R(.22, .66); s(H, 2, [x, -.150, R(-.05, .05)], i < 15 ? R(110, 210) : R(60, 130), [0, -.55 + R(-.22, .22), R(-.16, .16)], R(2.4, 5.2), { curl: R(1.0, 1.9), pace: R(.8, 1.3), tone: R(.8, 1.2) }); }
    for (let i = 0; i < 90; i++) { const lock = i % 4 === 0, a = R(0, 6.283); s(H, 1, [K.long - R(2, 150), a, .6], (lock ? R(230, 330) : R(130, 400)), [1, R(.03, .26), 0], lock ? R(6, 9) : R(1.6, 4), { curl: R(.9, 1.4), pace: R(.96, 1.04), apart: .30, end: 1, tone: R(.7, 1.2) }); }      // (they wave together: a brush, not a bunch of roots)
    for (const [at, z] of LEGS) for (let i = 0; i < 7; i++) s(H, 1, [at + R(20, 60), z * R(1.5, 2.2), .95], R(90, 170), [.80, R(.35, .60), 0], R(4, 8), { curl: R(.7, 1.2), end: 1, tone: R(.7, 1.1) });
    for (let i = H.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), k = H[i]; H[i] = H[j]; H[j] = k; }      // shuffled: the lower levels show only the first part of them
  }
  const SMOKE = 64, puffs = [], puffNow = new Float32Array(SMOKE * 8);
  function breathOut() { for (let i = 0; i < SMOKE; i++) { const s = K.long * Math.pow(rnd(), 0.8); puffs.push([s, (rnd() < .7 ? 0 : Math.PI) + R(-1.2, 1.2), rnd(), R(3.4, 7.0), R(26, 70), R(.10, .30), R(-.6, .6), R(6, 20)]); } }

  const SEEN = `
  uniform vec4 uBox;                     // the part of the world the picture shows
  uniform float uUp;                     // before which height the viewer stands
  uniform highp sampler2D uSpine;        // the line of the body: three rows (see spine)
  uniform vec4 uG[5];                    // the gaps of light
  out vec4 vG;                           // the way to the light behind the clouds, and how strong it is here
  vec4 line(float s,out vec3 n,out vec3 b){float x=clamp((s-(${FROM}.))/${STEP}.,0.,${NS - 1.01});int i=int(x);float f=x-float(i);ivec2 a=ivec2(i,0);
   n=mix(texelFetch(uSpine,a+ivec2(0,1),0).xyz,texelFetch(uSpine,a+ivec2(1,1),0).xyz,f);b=mix(texelFetch(uSpine,a+ivec2(0,2),0).xyz,texelFetch(uSpine,a+ivec2(1,2),0).xyz,f);return mix(texelFetch(uSpine,a,0),texelFetch(uSpine,a+ivec2(1,0),0),f);}
  float rad(float s){float k=clamp((s-.36*${K.long}.)/(.64*${K.long}.),0.,1.);return ${K.thick}.*mix(.77,1.,smoothstep(-40.,.26*${K.long}.,s))*mix(.76,1.,smoothstep(0.,120.,s))*(1.-.90*pow(k,1.25));}
  vec2 onScreen(vec3 p){return vec2(${MX}.,uUp)+p.xy*(${EYE}./(${EYE}.+p.z));}
  void show(vec3 p){
   float w=(${EYE}.+p.z)/${EYE}.;vec2 at=onScreen(p),z=(at-uBox.xy)/uBox.zw*2.-1.;gl_Position=vec4(z.x*w,-z.y*w,(w*(2.6+.5)-2.*2.6*.5)/(2.6-.5),w);      // (from depth .5 to 2.6)
   vec3 d=vec3(0.);float s=0.;for(int i=0;i<5;i++){vec2 v=uG[i].xy-at;float k=uG[i].w/(1.+sq(length(v*vec2(1.,1.35))/uG[i].z));d+=k*normalize(vec3(v*1.35,900.));s+=k;}vG=vec4(normalize(d),min(s,1.15));}`;
  const SOLID = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aN;layout(location=2) in vec4 aQ;
  ${SEEN}
  uniform int uKind;                     // 0 the body, 1 a fin, 2 the head, 3 a leg
  uniform mat3 uH;uniform vec4 uHo;      // head or leg: its forward, up, side; where, and how large
  uniform vec4 uJ;                       // the head: how far the jaw is from where it was modelled. A leg: how far each joint is bent. w: how near among the clouds
  uniform float uSide,uRoot;uniform vec2 uClock;      // which half of the head | the clock of the clouds; a breath
  out vec3 vP;out vec3 vN;out vec3 vT;out vec4 vC;out vec4 vQ;out vec3 vL;flat out int vM;      // where; its lean; the way the scales run; their rows and columns, how much this is the back, how far along; seen, bulge, near, a number; its place in its own measure; of what
  vec3 unfold(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy+=mix(vec2(t),vec2(-t),step(0.,n.xy));return normalize(n);}
  void turn(inout vec3 p,inout vec3 n,vec2 c,float a){mat2 r=rot(a);p.xy=c+r*(p.xy-c);n.xy=r*n.xy;}
  void main(){
   vec3 n,b;vP=vec3(0.);vL=vec3(0.);
   if(uKind==0){                                                                                // ---- the body
    float s=aP.x,R=rad(s),c=cos(aP.y),z=sin(aP.y);vec4 p=line(s,n,b);vec3 t=cross(n,b);
    float limb=exp(-sq((s-350.)/85.))+exp(-sq((s-1036.)/85.)),side=z*z,ridge=exp(-aP.y*aP.y*9.);R*=1.+.10*limb*side+.012*sin(uClock.y-s*.004);
    vec2 r=vec2(R*(c>0.?1.05:.93),R*.95);vP=p.xyz+n*(c*r.x+ridge*R*.10)+b*z*r.y;vN=normalize(n*c*r.y+b*(z*r.x+sign(z)*0.)+b*z*ridge*r.x*1.2);vT=-t;
    vC=vec4(aP.z,(aP.y/TAU+.5)*${K.scales}.,c,s);vQ=vec4(1.,.0,p.w,0.);vM=6;vL=vec3(R,z,0.);
   }else if(uKind==1){                                                                          // ---- a fin
    float h=aP.y,x=aP.z,f=aN.x,H=aN.y,w=aQ.x,s=aP.x+x*.5*w*(1.-h)*(1.-.35*h)+H*(.55*h+.55*h*h);vec4 p=line(s,n,b);vec3 t=cross(n,b);float R=rad(s);
    vP=p.xyz+n*(R*1.10-4.+H*h*(1.-.18*h))+b*(f*(1.-abs(x))*w*.085*(1.-h)+h*h*H*.16*sin(uClock.x*1.7-aP.x*.021+aQ.y*1.5));vN=normalize(b*f-t*x*.55*f*f+n*.12);vT=-t;vC=vec4(h,x,1.,s);vQ=vec4(.35+.65*h,h,p.w,aQ.y);vM=7;
   }else{                                                                                       // ---- head or leg
    vec3 p=aP/26000.,m=unfold(aN);vL=p;float j=aQ.w;
    if(uKind==2)turn(p,m,vec2(${'HINGE'}),-uJ.x*j);
    else{j*=3.;turn(p,m,vec2(.030,-.640),uJ.z*clamp(j-2.,0.,1.));turn(p,m,vec2(-.300,-.360),uJ.y*clamp(j-1.,0.,1.));turn(p,m,vec2(0.),uJ.x*min(j,1.));}
    p.z*=uSide;m.z*=uSide;vP=uHo.xyz+uH*(p*uHo.w);vN=uH*m;vT=-uH[0];vM=int(aQ.z*255./32.+.5);vQ=vec4(aQ.xy,uJ.w,0.);
    vC=uKind==2?vec4(-vL.x*20.,atan(vL.y-.02,abs(vL.z)*1.0+.02)*4.2,0.,vL.x):vec4((vL.x*.45-vL.y)*13.,(vL.x+vL.y*.45)*9.+vL.z*4.,0.,0.);
    if(uKind==3){                                                                                // where the leg grows out of the body one skin goes over into the other
     vec3 nb,bb;vec4 l=line(uRoot-dot(vP-uHo.xyz,uH[0]),nb,bb);vec3 d=vP-l.xyz;float r=length(d),R=rad(uRoot),k=(1.-smoothstep(R*1.0,R*1.0+46.,r))*smoothstep(-.10,.35,-dot(d/max(r,1.),normalize(vec3(vP.xy,vP.z+${EYE}.))));vN=normalize(mix(vN,d/max(r,1.),k*.92));vQ.x=mix(vQ.x,1.,k*.8);vC.w=k;}
   }
   show(vP);}`;
  const SHADE = GX.LIGHT + `
  uniform float uUp,uDeep;uniform vec4 uTake;uniform vec4 uTake2;        // how much of the gap, the overcast, the lake's fires, the balls' fire | of the blade, the air, how far off it is, FRONT
  vec3 skyTo(vec3 N,float wrap,vec4 g){vec3 o=skyOn(N-vec3(.182,0.,3.91),wrap),M=N;M.xz+=TOGAP.xz*((dot(N,g.xyz)-dot(N,TOGAP))/.935);return o*uTake.y+max(skyOn(M,wrap)-skyOn(N-vec3(.182,0.,3.91),wrap),0.)*g.w*uTake.x;}
  struct Spot{vec2 ref;float d;vec3 P,F,B,I;};      // where it is on the screen, how deep; in the world; the same for the balls and for the blade; the look that meets it
  float behind(vec2 ref){float s=1e-4,o=s;for(int i=0;i<4;i++)if(uFire[i].w>0.){vec2 v=(uFire[i].xy-ref)/200.;float k=uFire[i].w/sq(1.+dot(v,v));s+=k;o+=k*uFireD[i];}return o/s;}
  Spot spot(vec3 p){Spot s;float w=(${EYE}.+p.z)/${EYE}.;s.ref=vec2(${MX}.,uUp)+p.xy/w;s.d=(1.+(w-1.)*uDeep)*uTake2.z;s.P=place(s.ref,s.d);s.F=place(s.ref,behind(s.ref)+uTake2.w);s.B=place(s.ref,1.+uTake2.w);s.I=normalize(vec3(p.xy,p.z+${EYE}.));return s;}
  float dull=1.;      // hair takes less of fire and blade than scales do: with all of it black hair would be straw
  vec3 nearly(Spot s,vec3 N,float wrap,vec2 k){return lampsOn(s.P,N,wrap)*uTake.z*k.x+(firesOn(s.F,N,wrap)*uTake.w+bladeOn(s.B,N,wrap)*uTake2.x)*k.y*dull;}
  vec3 near(Spot s,vec3 N,float wrap){return nearly(s,N,wrap,vec2(1.));}
  vec3 mirrored(vec3 R,vec4 g,float rough){float a=max(dot(R,g.xyz),0.);
   return GAP*.62*uTake.x*g.w*(pow(a,mix(34.,7.,rough))*mix(1.9,.85,rough)+.10*a*a)+vec3(.092,.066,.076)*smoothstep(-.25,.85,R.z)+OVER*uTake.y*.62*smoothstep(-.15,1.,-R.y)+NIGHT;}
  vec3 body(Spot s,vec3 N,vec3 N0,vec4 g,vec3 colour,float wet,float rough,float seen){
   float c=clamp(-dot(s.I,N),0.,1.),k=1.-c,k2=k*k;vec3 R=reflect(s.I,N);float F=wet+(1.-rough*.6)*(.70*k2*k2+.9*k2*k2*k2*k2);
   float h=clamp((dot(N0,g.xyz)+1.05)/1.15,0.,1.),open=smoothstep(-.60,.30,dot(N0,R));vec4 d=g;d.w*=h*sqrt(h);
   return colour*(skyTo(N,.0,d)+nearly(s,N,.12,vec2(1.,.8)))*seen+F*open*mix(seen*seen,1.,k2*.4)*(mirrored(R,g,rough)+nearly(s,R,-.48,mix(vec2(1.1,4.2),vec2(.7,2.4),rough)));}
  vec3 far(vec3 c,Spot s){c=max(c,0.);float l=lum(c);c*=1.75*l/(l+.017);return mix(c,air(c,s.ref,s.d),uTake2.y);}`;
  const SKIN = `in vec3 vP;in vec3 vN;in vec3 vT;in vec4 vC;in vec4 vQ;in vec3 vL;flat in int vM;in vec4 vG;layout(location=0) out vec4 o;layout(location=1) out vec4 m;
  ${SHADE}
  uniform float uRough;uniform vec2 uClock;
  void tile(float r,float x,float gy,vec2 fw,out vec4 o,out float d,out float id){      // one of them. o: slope, edge, how open its sides are; d: how far to its end
   float c=gy+.5*mod(r,2.),y=fract(c)-.5,v=abs(y),a=v*2.,hem=1.-smoothstep(1.-3.*fw.y,1.,a);d=1.+.62*(1.-pow(a,1.7))-x;id=h21(vec2(r,floor(c)));float edge=smoothstep(.20+fw.x,.03,d);
   o=vec4(vec2(.40-1.25*edge*smoothstep(0.,.05+fw.x,d),(-y*1.45-.40*sign(y)*smoothstep(0.,.05+1.5*fw.y,v)*smoothstep(.18+fw.y,.05,v)*smoothstep(.16,.65,x))*hem)+(vec2(id,fract(id*7.31))-.5)*vec2(.36,.34)*hem,edge,mix(1.,.70,smoothstep(.70,1.,a)*(1.-edge)));}
  void tiles(vec2 g,vec2 fw,out vec2 slope,out float sh,out float edge,out float id){
   float r=floor(g.x)-1.,x=g.x-r,d,e,i;vec4 a,b;tile(r,x,g.y,fw,a,d,id);tile(r+1.,x-1.,g.y,fw,b,e,i);float k=clamp(d/max(fw.x,1e-3)+.5,0.,1.);
   b.w*=mix(.25,1.,smoothstep(-.02,.34,-d));a=mix(b,a,k);id=mix(i,id,k);slope=a.xy;edge=a.z;sh=a.w;}
  void main(){
   vec3 N=normalize(vN+1e-5);Spot s=spot(vP);if(dot(N,s.I)>0.&&vM==7)N=-N;N=normalize(mix(N,-s.I,.65*smoothstep(.22,.95,length(fwidth(vN)))));vec3 N0=N;      // (what is so thin that it turns round within a dot would have a bright rim of beads: it faces us)
   vec3 T=normalize(vT-N*dot(vT,N)+1e-5),B=cross(N,T),col=vec3(.017,.0145,.0175),glow=vec3(0.);float wet=.075,rough=.42,seen=clamp(vQ.x,0.,1.);vec4 g=vG;      // (at the edge of a face the samples ask for values from beyond it)
   vec2 fw=fwidth(vC.xy);float lod=1.-smoothstep(.24,.66,max(fw.x,fw.y));
   vec3 q=vP*.0011;float n0=textureLod(uNoise,vC.xy*vec2(.021,.055)+vL.xy*.3,1.).b-.5;
   if(vM==6&&vL.x>1.){                                                                          // the body
    float R=vL.x,up=vC.z,belly=smoothstep(-.50,-.66,up),t=0.;vec2 slope;float sh,edge,id;tiles(vC.xy,fw,slope,sh,edge,id);
    float y=vL.y,p=vC.x*.62+y*y*1.1,f=fract(p),e=smoothstep(.80,.97,f)*smoothstep(1.,.975,f);vec2 bs=vec2(.42-1.6*e,y*.0);float bsh=smoothstep(0.,.20,f);bs*=1.-smoothstep(.3,.8,fw.x*.62);bsh=mix(bsh,.86,smoothstep(.3,.8,fw.x*.62));
    slope=mix(slope*lod*uRough,bs*uRough,belly);slope.x*=1.-.8*abs(dot(T,s.I));sh=mix(mix(.80,sh,lod),bsh,belly);edge=mix(edge*lod,e,belly);      // (looked at along the body the tiles lie flat one behind another)
    float crease=exp(-sq((up+.58)/.055));N=normalize(N-T*slope.x-B*slope.y);
    float film=smoothstep(-.12,.16,textureLod(uNoise,vec2(vC.w*.0016,vC.y*.031)+.3,1.).r-.5+n0*.35);      // water runs down it in broad patches: there it shines, between them it is dull
    col=mix(col*(.75+.6*id*lod),vec3(.046,.036,.034),belly);wet=mix((.050+.030*edge+.045*(id-.5)*lod)*mix(.65,1.75,film),(.050+.05*e)*mix(.8,1.4,film),belly);rough=mix(mix(.52,.30,film),.46,belly);
    seen=sh*(1.-.55*crease)*mix(1.,.80,belly)*mix(.55,1.,smoothstep(40.,190.,vC.w));      // (behind the head the mane lies over it)
   }else if(vM==0||vM==6){                                                                      // the skin of head and legs: small scales that end where it is stretched or folded
    vec2 slope;float sh,edge,id;tiles(vC.xy,fw,slope,sh,edge,id);float k=lod*uRough*(vM==6?.30:.50)*smoothstep(-.75,-.1,vQ.y);N=normalize(N-T*slope.x*k-B*slope.y*k);
    col*=.8+.5*id*k;if(vM==6)col=vec3(.044,.034,.032);seen*=mix(.92,sh,k);wet=.085+.06*max(vQ.y,0.)+.04*edge*k;wet*=1.+n0*.9;rough=.38;
   }else if(vM==1){col=vec3(.034,.029,.028);wet=.10;rough=.26;float r=sin(vL.x*150.+n0*8.)*.12*(1.-smoothstep(.4,1.2,fwidth(vL.x)*150.));N=normalize(N+T*r);col*=.75+.5*n0+.3*vQ.y;      // horn
   }else if(vM==2){col=vec3(.120,.112,.108);wet=.12;rough=.16;seen=mix(seen,1.,.25);            // tooth and claw
   }else if(vM==3){vec2 e=(vL.xy-vec2(.352,.166))/vec2(.050,.046);float r=length(e*vec2(1.,1.1)),slit=smoothstep(.10,.22,abs(e.x-.06)*(1.+r));col=vec3(.02);wet=.10;rough=.10;glow=mix(vec3(.75,.12,.018),vec3(1.,.40,.085),exp(-r*r*5.))*(.012+.50*exp(-r*r*3.4)*slit)*(.85+.15*sin(uClock.x*.9))*smoothstep(.25,.75,seen);      // the eye: a dull ember
   }else if(vM==4){col=vec3(.052,.013,.011);wet=.10;rough=.26;                                  // the mouth
   }else{                                                                                       // fins, frills, ears: thin skin between rays; what shines behind it shines through
    float ray=vM==7?abs(fract((vC.y*.5+.5)*3.+vC.x*.35)-.5)*2.:abs(fract(vC.y*2.2)-.5)*2.;ray=smoothstep(.35,.95,ray);float thin=vM==7?smoothstep(.02,.75,vC.x)*(1.-.45*ray):.45*(1.-.5*ray);
    col=vec3(.026,.016,.021);wet=.07;rough=.44;N=normalize(N+B*(ray-.4)*.35);if(vM==7)N=normalize(mix(N,-s.I,.75*smoothstep(.1,.8,vC.x)));glow=vec3(.066,.078,.100)*thin*(skyTo(-N,.6,g)*.55+near(s,-N,.5))*mix(.6,1.,seen);}
   rough=mix(rough,1.,smoothstep(.12,.95,length(fwidth(N))));      // (where the skin turns faster than the dots can follow, a sharp image of the gap would sparkle)
   vec3 c=body(s,N,N0,g,col,clamp(wet,.02,.3),rough,seen)+glow;
   o=vec4(far(c,s),1.);m=vec4(vQ.z,0.,0.,1.);}`;
  const STRAND = `layout(location=0) in vec4 aR;layout(location=1) in vec4 aD;layout(location=2) in vec4 aK;layout(location=3) in vec4 aE;
  ${SEEN}
  uniform mat3 uH;uniform vec4 uHo;uniform vec4 uHn;uniform vec4 uW;uniform float uSeg;      // the head; the way it goes, how near; the clock of the waves, how open the jaw is, how uneasy it is
  out vec3 vP;out vec3 vT;out vec4 vS;out vec4 vK;      // where; the way it runs; along, across, how wide (dots), how much of it there is; near, tone, a number, how long
  uniform vec4 uFlow;                    // the way the wind of its flight carries what grows on the head, and how much more that counts than the line of the neck
  vec3 strand(float x,float s0,vec2 off,vec3 n0,vec3 b0,vec3 root,vec3 rest){
   bool body=aR.w==1.;float L=aD.w,g=x*L,far=(1.-exp(-2.4*x))/2.4*L,back=body?g*aD.x:g-(aE.x>0.?aE.x*L*(1.-exp(-7.*x))*exp(-1.5*x)*2.:0.);
   vec3 n,b;vec4 p=line(s0+back,n,b);vec2 o=body?off+normalize(off+1e-4)*far*aD.y*1.3:off*mix(1.,.86,min(x,1.))+aD.yz*far,wave;
   float w=g*TAU/(170.+L*.32)-uW.x*1.35*aK.z+aK.w*2.2+off.x*.022;wave=vec2(sin(w)+.30*sin(w*2.1+aK.w*5.),.7*cos(w*.83+aK.w*4.))*aK.y*L*.075*x*(1.+.5*uW.z);o+=wave;      // (neighbours wave together, or they would make a net)
   float loose=smoothstep(50.,150.,length(o));vec3 q=p.xyz+mix(n,n0,loose)*o.x+mix(b,b0,loose)*o.y;if(body)return mix(q,root-cross(n0,b0)*back+n0*o.x+b0*o.y,.42*smoothstep(0.,.7,x));      // (light as it is it does not take a bend as sharply as the body)
   return mix(q+rest*exp(-2.2*x),root+uFlow.xyz*back+uH[1]*(aD.y*far*.8+wave.x)+uH[2]*(aD.z*far+wave.y),uFlow.w*smoothstep(0.,.45,x));}
  void main(){
   float x=float(gl_VertexID>>1)/uSeg,v=float(gl_VertexID&1)*2.-1.,s0,near;vec2 off;vec3 n,b,w=vec3(0.),rest=w;
   if(aR.w==1.){s0=aR.x;off=vec2(cos(aR.y),sin(aR.y))*rad(s0)*aR.z;vec4 q=line(s0,n,b);near=q.w;w=q.xyz;}
   else{vec3 p=aR.xyz;if(aR.w==2.)p.xy=vec2(HINGE)+rot(-uW.y)*(p.xy-vec2(HINGE));      // (the beard is given for the shut mouth)
    w=uHo.xyz+uH*(p*uHo.w);s0=-dot(w-uHo.xyz,uH[0]);vec4 q=line(s0,n,b);vec3 e=w-q.xyz;off=vec2(dot(e,n),dot(e,b));rest=e-n*off.x-b*off.y;near=uHn.w;}
   vec3 P0=strand(x-.008,s0,off,n,b,w,rest),P1=strand(x+.008,s0,off,n,b,w,rest),P=(P0+P1)*.5;vT=normalize(P1-P0+1e-5);
   float tp=clamp(1.-x,0.,1.),wd=aK.x*(aE.y>0.?pow(tp,.8):pow(tp,.72)*(.45+.55*smoothstep(0.,.22,x)));vec3 I=normalize(vec3(P.xy,P.z+${EYE}.)),e=cross(vT,I);float k=${EYE}./(${EYE}.+P.z),least=.75*uBox.w/uRes.y;e/=max(length(e),.15);
   float dots=wd*k;vS=vec4(x,v,dots,min(dots/least,1.));wd=max(wd,least/k);vP=P+e*v*wd;vK=vec4(near,aE.z,aK.w,aD.w);show(vP);}`;
  const HAIRS = `in vec3 vP;in vec3 vT;in vec4 vS;in vec4 vK;in vec4 vG;layout(location=0) out vec4 o;layout(location=1) out vec4 m;
  ${SHADE}
  void main(){
   dull=.30;Spot s=spot(vP);vec3 T=normalize(vT),E=normalize(cross(T,s.I));float v=vS.y,wide=smoothstep(2.,6.,vS.z);
   float lod=clamp(log2(70./max(vS.z,1.)),0.,6.),f=textureLod(uNoise,vec2(vS.x*vK.w*.00045+vK.z*7.3,v*.10+vK.z*3.1),lod).b-.5,f2=textureLod(uNoise,vec2(vS.x*vK.w*.00030+vK.z*5.1,v*.24+vK.z*1.7),lod+1.2).b-.5;
   float a=vS.w*(1.-smoothstep(.0,.10,vS.x*.9-.86+(abs(v)-.5)*.10)),fray=smoothstep(.10,.30,1.02-abs(v)*.55-vS.x*.62+(f+f2)*1.5);a=min(a*mix(1.,fray,wide),1.);if(a<.01)discard;
   float y=clamp((v*.94+(f*1.5+f2*1.3)*wide)*(1.-.75/max(vS.z,1.)),-.96,.96);vec3 N=normalize(E*y-s.I*sqrt(1.-y*y));
   vec3 c=body(s,N,N,vG,vec3(.022,.0165,.018)*vK.y,.055*(1.+f*2.*wide),.50,mix(.45,1.,smoothstep(.0,.30,vS.x))*(1.+f*1.4*wide));
   c+=vec3(.082,.094,.115)*skyTo(-N,.7,vG)*.08*smoothstep(.15,.9,vS.x+(abs(v)-.5)*.5);                      // and thin at its end it lets some through
   o=vec4(far(c,s),1.)*a;m=vec4(vK.x*a,0.,0.,a);}`;
  const PUFF = `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;
  ${SEEN}
  out vec3 vP;out vec2 q;out vec4 vK;
  void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 e=rot(aB.x)*(q*vec2(1.25,.80))*aA.w;vP=aA.xyz+vec3(e,0.);vK=aB;show(vP);}`;
  const PUFFS = `in vec3 vP;in vec2 q;in vec4 vK;in vec4 vG;layout(location=0) out vec4 o;layout(location=1) out vec4 m;
  ${SHADE}
  void main(){
   vec2 w=textureLod(uNoise,q*.10+vK.z*3.7,1.).rg-.5,p=q+w*1.5;float r=length(p),n=textureLod(uNoise,p*vec2(.16,.26)+vK.z*7.1,0.).a,n2=textureLod(uNoise,p*.33+vK.z*2.3,0.).b;
   float a=vK.y*smoothstep(0.,.62,1.-r+(n-.42)*.95+(n2-.5)*.5)*(1.-smoothstep(.75,1.,length(q)));if(a<.004)discard;Spot s=spot(vP);
   vec3 c=vec3(.040,.030,.034)*(skyTo(vec3(p*.7,-.4),1.,vG)+near(s,vec3(p*.7,-.7),1.));o=vec4(far(c,s),1.)*a;m=vec4(vK.w*a,0.,0.,a);}`;
  const FIRST = `in vec2 ref;out vec4 o;uniform sampler2D uFirst;uniform float uWake;
  float cloud(vec2 p){vec2 w=vec2(textureLod(uNoise,p*.0016+.2,1.).r,textureLod(uNoise,p*.0016+vec2(.6,.1),1.).g)-.5;p-=vec2(46.,8.)*uWake;p+=w*150.*uWake;vec2 q=(p-vec2(560.,110.))/vec2(700.,360.);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;
   vec2 e=smoothstep(vec2(0.),vec2(.10,.14),min(q,1.-q));float r=max(texture(uFirst,q).r-.012,0.)*e.x*e.y,n=textureLod(uNoise,p*.0013+vec2(.31,.72),2.).b*.7+textureLod(uNoise,p*.0031,2.).r*.3;return r*(1.-smoothstep(-.42,.42,uWake*2.3-.82-r*.45+(n-.5)*.8));}
  void main(){o=vec4(0.,cloud(ref),0.,1.);}`;

  let tau = 0, woke = false, warmed = false, start = 0, sink = 0, eyeY = MY, gl, pSolid, pHair, pPuff, pFirst, first, live = 0, box = [0, 0, 1, 1], seen = '', S = 0, more = 0, clouds = 0, waves = 0, fear = 0, then = null;
  let many = null, tex = null, aux = null, spineTex = null, mesh = null, parts = null, loading = null, was = null, samples = 0;
  const G = GX.dragon = { get age() { return tau; }, set age(v) { tau = v; woke = true; then = null; }, get at() { const k = EYE / (EYE + Ho[2]), m = 0.35 * Ho[3]; return [MX + (Ho[0] + H[0] * m) * k, eyeY + (Ho[1] + H[1] * m) * k, k]; }, tex: null, aux: null, box, on: 0, wake: 0, gone: 0, K };      // at: where its face is, and how large
  const gaps = new Float32Array(20), Ho = new Float32Array(4), H = new Float32Array(9), legH = new Float32Array(9), legO = new Float32Array(4); GAPS.forEach((g, i) => gaps.set(g, i * 4));

  function vaoOf(o) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, o.v, gl.STATIC_DRAW); const all = o.size.reduce((a, b) => a + b, 0) * 4; let at = 0;
    o.size.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all, at); at += n * 4; if (o.each) gl.vertexAttribDivisor(i, 1); });
    if (o.I) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, o.I, gl.STATIC_DRAW); } gl.bindVertexArray(null); return v;
  }
  function unpack(b) {
    const h = new Uint32Array(b, 0, 1 + 2 * new Uint32Array(b, 0, 1)[0]), o = []; let at = h.length * 4;
    for (let i = 0; i < h[0]; i++) {
      const n = h[1 + i * 2], m = h[2 + i * 2], v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, at, n * 12), gl.STATIC_DRAW); at += n * 12;
      [[3, gl.SHORT, false, 0], [2, gl.BYTE, true, 6], [4, gl.UNSIGNED_BYTE, true, 8]].forEach(([k, t, one, from], j) => { gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, k, t, one, 12, from); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, at, m * 2), gl.STATIC_DRAW); at += m * 2; gl.bindVertexArray(null); o.push({ v, n: m });
    } return o;
  }
  const lost = (e) => console.warn('[dragon] ' + (e && e.message || e));      // without its body it stays a cloud, and the game goes on
  const fetchMesh = () => loading || (loading = fetch('assets/dragon.bin').then((r) => { if (!r.ok) throw new Error('dragon.bin ' + r.status); return r.arrayBuffer(); }).then((b) => { mesh = unpack(b); }));
  function build() {
    lay(); comb(); breathOut(); const T = tube(), F = fins(), flat = (l) => ({ v: new Float32Array(l.flat()), size: [4, 4, 4, 4], each: true });
    parts = { tube: vaoOf(T), tubeN: T.n, half: T.half, fins: vaoOf(F), finsN: F.n, long: vaoOf(flat(strands.long)), longN: strands.long.length, hair: vaoOf(flat(strands.hair)), hairN: strands.hair.length };
    parts.puff = gl.createVertexArray(); parts.puffB = gl.createBuffer(); gl.bindVertexArray(parts.puff); gl.bindBuffer(gl.ARRAY_BUFFER, parts.puffB); gl.bufferData(gl.ARRAY_BUFFER, puffNow.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    spineTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spineTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NS, 3); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }

  function swim(dt) {
    const F = GX.fx, heat = clamp(F.heat || 0, 0, 1), blaze = clamp(F.blaze || 0, 0, 1), to = Math.max(heat * heat, blaze), go = (v, a, k) => v + (a - v) * (1 - Math.exp(-dt * k));
    fear = go(fear, to, to > fear ? 1.8 : 0.5); start = go(start, blaze, blaze > start ? 7 : 1.1); sink = clamp(sink + (blaze > 0.06 ? dt / 1.9 : -dt / 3.2), 0, 1);
    more += K.speed * (0.55 * fear + 1.1 * start) * dt;
    const s = K.speed * (tau - 0.7 * 1.6 * (1 - Math.exp(-tau / 1.6))) + more; S = ((s % way.long) + way.long) % way.long;
    clouds = 4 + tau; waves = K.beat * (4 + tau) + more / K.speed * 1.2; eyeY = MY - 12 * fear;
  }

  function room() {
    const V = GX.view, q = GX.q.level, is = Math.round(V.w) + '|' + q; if (is === seen) return; seen = is; const F = FINE[q] || FINE[0];
    GX.free(tex); GX.free(aux); if (many) { many.b.forEach((b) => gl.deleteRenderbuffer(b)); gl.deleteFramebuffer(many.f); } box = G.box = [V.restX - 30, -24, V.w + 60, 760]; was = null;
    tex = GX.target(box[2] / F[0], box[3] / F[0], 5); const w = tex.w, h = tex.h;      // (five levels: what lies in a cloud is seen softly, js/backdrop.js LAY)
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RG8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); aux = { t, f, w, h }; gl.clearColor(0, 0, 0, 0); for (const o of [tex, aux]) { GX.into(o); gl.clear(gl.COLOR_BUFFER_BIT); }
    samples = Math.min(F[1], ...[gl.RGBA16F, gl.RG8, gl.DEPTH_COMPONENT16].map((k) => { const l = gl.getInternalformatParameter(gl.RENDERBUFFER, k, gl.SAMPLES); return l && l.length ? l[0] : 0; }));
    many = { f: gl.createFramebuffer(), b: [], w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, many.f);
    [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.RG8, gl.COLOR_ATTACHMENT1], [gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT]].forEach(([k, at]) => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b); many.b.push(b); });
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); G.tex = tex; G.aux = aux;
  }
  const early = () => { GX.into(aux); GX.blend('none'); gl.colorMask(false, true, false, false); const x = GX.use(pFirst); gl.uniform4f(x.uView, box[0], box[1], box[2], box[3]); GX.tex(x.uFirst, 0, first); gl.uniform1f(x.uWake, G.wake); GX.full(); gl.colorMask(true, true, true, true); };

  const area = [0, 0, 0, 0], flow = new Float32Array(3);
  function cover() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const kx = tex.w / box[2], ky = tex.h / box[3];
    for (let i = 0; i < NS + 8; i += 3) {
      const q = i * 4, on = i < NS, l = (i - NS + 3) * 80, k = EYE / (EYE + (on ? spine[q + 2] : Ho[2] + flow[2] * l)), x = MX + (on ? spine[q] : Ho[0] + flow[0] * l) * k, y = eyeY + (on ? spine[q + 1] : Ho[1] + flow[1] * l) * k, m = (!on ? 260 : FROM + i * STEP < 420 ? 300 : 265) * k;
      x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); y0 = Math.min(y0, y - m); y1 = Math.max(y1, y + m);
    }
    x0 = clamp(Math.floor((x0 - box[0]) * kx), 0, tex.w); x1 = clamp(Math.ceil((x1 - box[0]) * kx), 0, tex.w); y0 = clamp(Math.floor((y0 - box[1]) * ky), 0, tex.h); y1 = clamp(Math.ceil((y1 - box[1]) * ky), 0, tex.h); area[0] = x0; area[1] = tex.h - y1; area[2] = Math.max(0, x1 - x0); area[3] = Math.max(0, y1 - y0);
  }

  function paint() {
    const q = GX.q.level; room(); const F = FINE[q] || FINE[0];
    const from = on(S - 30).p; let f = [0, 0, 0], face = 0; for (const [far, k] of [[200, 1], [430, 0.6], [680, 0.7]]) f = add(f, unit(sub(on(S + far).p, from)), k);
    f[2] *= mix(1, 0.42, soft(0.15, 0.8, Math.abs(f[0]))); { const h = Math.hypot(f[0], f[2]) || 1e-3, tilt = 0.56 * Math.tanh(Math.atan2(f[1], h) / 0.56);
      const a = Math.atan2(Math.abs(f[2]), f[0]), b = a - 0.45 * Math.sin(2 * a); face = Math.sin(b); const t = mix(tilt, 0.16, soft(0.1, 0.8, face));
      f = [Math.cos(b) * Math.cos(t), Math.sin(t), -face * Math.cos(t)]; }
    const up = [-0.75 * (1 - f[0] * f[0]) * clamp(from[0] / 600, -1, 1), -1, 0.30];      // in a turn it leans inward
    let u = unit(add(up, f, -dot(up, f))), s = cross(f, u);
    const t = clouds, side = 1.25 * s[2] / (Math.abs(s[2]) + 0.25), yaw = K.yaw * side * (1 + 0.45 * Math.sin(t * 0.37 + 1)) * (1 - 0.8 * Math.abs(f[2])), nod = 0.055 * Math.sin(t * 0.61 - 2.2) + 0.05 + 0.30 * start;
    const turn = (p, k, w) => { const cs = Math.cos(w), sn = Math.sin(w); return [add(p.map((v) => v * cs), k, sn), add(k.map((v) => v * cs), p, -sn)]; };
    [f, u] = turn(f, u, nod); { const r = turn(f, s, -yaw); f = r[0]; s = r[1]; }
    const here = on(S), o = here.p; H.set(f); H.set(u, 3); H.set(s, 6); Ho[0] = o[0]; Ho[1] = o[1]; Ho[2] = o[2]; Ho[3] = K.head;
    const jaw = K.jaw * (1 - 0.55 * face * face) * (1 + 0.32 * Math.sin(t * 0.53 + 0.4) + 0.2 * Math.sin(t * 1.27)) + 0.10 * fear + 0.16 * start;
    { const d = unit([-f[0] * 0.6 - here.t[0] * 0.6, -f[1] * 0.6 - here.t[1] * 0.6 - 0.16, -f[2] * 0.6 - here.t[2] * 0.6]); flow.set(d); }
    bend(S, waves, fear, o, f, u, s); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spineTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NS, 3, gl.RGBA, gl.FLOAT, spine);

    cover(); const [ax, ay, aw, ah] = area, x0 = was ? Math.min(ax, was[0]) : 0, y0 = was ? Math.min(ay, was[1]) : 0, x1 = was ? Math.max(ax + aw, was[0] + was[2]) : tex.w, y1 = was ? Math.max(ay + ah, was[1] + was[3]) : tex.h; was = was || [0, 0, 0, 0]; for (let i = 0; i < 4; i++) was[i] = area[i];
    GX.into(many); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); GX.blend('over');
    const common = (x) => { gl.uniform4f(x.uBox, box[0], box[1], box[2], box[3]); if (x.uRes) gl.uniform2f(x.uRes, tex.w, tex.h); gl.uniform1f(x.uUp, eyeY); GX.tex(x.uSpine, 0, spineTex); gl.uniform4fv(x.uG, gaps); gl.uniform4f(x.uTake, K.gap * (F[4] ? 0.75 : 1), K.over, K.lamps, K.fire); gl.uniform4f(x.uTake2, K.blade, K.air, K.away, K.front); gl.uniform1f(x.uDeep, K.deep); if (x.uClock) gl.uniform2f(x.uClock, clouds, clouds * 1.1); };
    let x = GX.use(pSolid); common(x); gl.uniform1f(x.uRough, 1); gl.uniform1f(x.uSide, 1);
    gl.uniform1i(x.uKind, 0); gl.bindVertexArray(parts.tube); gl.drawElements(gl.TRIANGLES, F[4] ? parts.half : parts.tubeN, gl.UNSIGNED_SHORT, F[4] ? parts.tubeN * 2 : 0);
    if (mesh) {
      const head = mesh[F[4] * 2], leg = mesh[F[4] * 2 + 1], face = (z) => { gl.frontFace(z > 0 ? gl.CCW : gl.CW); gl.uniform1f(x.uSide, z); }; gl.enable(gl.CULL_FACE);      // (mirrored, a face turns its corners the other way round)
      gl.uniform1i(x.uKind, 2); gl.uniformMatrix3fv(x.uH, false, H); gl.uniform4fv(x.uHo, Ho); gl.uniform4f(x.uJ, jaw - 0.46, 0, 0, here.p[3]); gl.bindVertexArray(head.v);
      for (const z of [1, -1]) { face(z); gl.drawElements(gl.TRIANGLES, head.n, gl.UNSIGNED_SHORT, 0); }
      gl.uniform1i(x.uKind, 3); gl.bindVertexArray(leg.v);
      for (let i = 0; i < 4; i++) {
        const [at, z, beat] = LEGS[i], j = Math.round((at - FROM) / STEP) * 4, n = NS * 4 + j, e = B4 + j, r = rad(at), w = waves * 0.62 + beat, hind = i > 1 ? 1 : 0;
        for (let c = 0; c < 3; c++) { legH[3 + c] = spine[n + c]; legH[6 + c] = spine[e + c]; legO[c] = spine[j + c] + spine[e + c] * z * r * 0.66 - spine[n + c] * r * 0.40; } legH[0] = spine[n + 1] * spine[e + 2] - spine[n + 2] * spine[e + 1]; legH[1] = spine[n + 2] * spine[e] - spine[n] * spine[e + 2]; legH[2] = spine[n] * spine[e + 1] - spine[n + 1] * spine[e];
        legO[3] = K.leg * (hind ? 0.94 : 1); gl.uniformMatrix3fv(x.uH, false, legH); gl.uniform4fv(x.uHo, legO); face(z); gl.uniform1f(x.uRoot, at);
        gl.uniform4f(x.uJ, (hind ? -0.42 : 0.10) + 0.24 * Math.sin(w), (hind ? -0.25 : 0.05) + 0.22 * Math.sin(w - 1.0), 0.05 + 0.26 * Math.sin(w - 1.9), spine[j + 3]); gl.drawElements(gl.TRIANGLES, leg.n, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW);
    }
    gl.uniform1i(x.uKind, 1); gl.bindVertexArray(parts.fins); gl.drawElements(gl.TRIANGLES, parts.finsN, gl.UNSIGNED_SHORT, 0);
    x = GX.use(pHair); common(x); gl.uniformMatrix3fv(x.uH, false, H); gl.uniform4fv(x.uHo, Ho); gl.uniform4f(x.uHn, here.t[0], here.t[1], here.t[2], here.p[3]); gl.uniform4f(x.uW, waves, jaw, fear, 0); gl.uniform4f(x.uFlow, flow[0], flow[1], flow[2], K.wind);
    for (const [v, n, seg] of [[parts.hair, Math.round(parts.hairN * F[2]), q < 3 ? HAIR : 10], [parts.long, parts.longN, q < 3 ? 90 : 48]]) { gl.uniform1f(x.uSeg, seg); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (seg + 1), n); }
    const loose = Math.round(SMOKE * F[3]), all = N / way.long, P = way.P, Bw = way.B, U = way.U;
    for (let i = 0; i < loose; i++) {
      const [sb, th0, seed, life, size, much, spin, drift] = puffs[i], k = clouds / life + seed, ph = k - Math.floor(k), age = ph * life, r = rad(sb); let a = (S - sb - age * K.speed) * all; a -= Math.floor(a / N) * N; const c = Math.floor(a) % N * 4, th = th0 + 0.5 * Math.sin(seed * 40 + ph * 2), far = r * 0.95 + drift * age, cn = Math.cos(th) * far + Math.sin(6.2832 * sb / K.waves - (waves - age * K.beat)) * K.wave * soft(60, 620, sb), cb = Math.sin(th) * far, j = i * 8;
      for (let d = 0; d < 3; d++) puffNow[j + d] = P[c + d] + U[c + d] * cn + Bw[c + d] * cb; puffNow[j + 1] -= 3 * age; puffNow[j + 3] = size * (0.6 + 1.5 * ph); puffNow[j + 4] = seed * 44 + spin * ph * 2.4; puffNow[j + 5] = much * soft(0, 0.14, ph) * Math.pow(1 - ph, 1.3); puffNow[j + 6] = seed; puffNow[j + 7] = P[c + 3];
    }
    gl.depthMask(false); x = GX.use(pPuff); common(x); gl.bindVertexArray(parts.puff); gl.bindBuffer(gl.ARRAY_BUFFER, parts.puffB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, puffNow, 0, loose * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, loose); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.f); [tex, aux].forEach((to, i) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.f); gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST); });
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT]); gl.disable(gl.SCISSOR_TEST);
    gl.activeTexture(gl.TEXTURE0); for (const o of [tex, aux]) { gl.bindTexture(gl.TEXTURE_2D, o.t); gl.generateMipmap(gl.TEXTURE_2D); }
    if (G.wake < 1) early();
  }

  const HELD = GX.query.has('t'), WHOLE = HELD || ['manual', 'level', 'only'].some((k) => GX.query.has(k));                 // a still: its moment says where the beast is. WHOLE: everything is there before the first picture
  const HINGE_AT = '.060,-.045';
  GX.layer(8, { name: 'dragon', draw() {},
    async init(g) {
      gl = g; first = GX.image('assets/dragon.webp'); const put = (s) => s.replace(/HINGE/g, HINGE_AT); pFirst = GX.prog('dragon cloud', null, FIRST); pSolid = GX.prog('dragon skin', put(SOLID), SKIN); pHair = GX.prog('dragon hair', put(STRAND), HAIRS); pPuff = GX.prog('dragon smoke', PUFF, PUFFS);
      await GX.ready(pFirst); room(); early(); G.on = HELD ? 1 : 0; if (WHOLE) { await fetchMesh().catch(lost); build(); }
    },
    warm() { if (!parts) build(); paint(); warmed = !!(pSolid.drawn && pHair.drawn && pPuff.drawn); },      // (called once for each of its shaders, and draws then with that one only)
    update(t, dt) {
      live += dt; G.on = HELD ? 1 : soft(0, 1.4, live);                          // the cloud draws together when the picture begins to live
      if (!loading) GX.waiting.push(fetchMesh().catch(lost));      // its body is fetched when the opening is on the screen: nothing waits for it, it only wakes later
      if (!mesh || !warmed && !HELD || ![pSolid, pHair, pPuff].every(GX.linked)) { room(); early(); return; }      // not before its shaders are ready: the picture would stand still for them
      const now = GX.sky ? GX.sky.time : t, d = then === null ? dt : clamp(now - then, 0, 0.3); then = now;
      if (HELD) tau = t - 4; else if (woke) tau += d; woke = true;
      G.wake = clamp(tau / 5.5, 0, 1); swim(d); G.gone = 1 - soft(0.12, 0.85, G.wake) * (1 - sink);
      if (G.wake > 0.1) paint(); else { room(); early(); }
    } });
})();

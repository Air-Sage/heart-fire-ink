(function () {
  'use strict';
  const K = {
    drops: [760, 620, 420, 260, 160],          // how many loose drops one ball becomes, by level of quality,
    ropes: [30, 26, 20, 14, 10], beads: 9,     // how many ropes, and how many pieces each,
    rope: [0.013, 0.056],                      // half as thick as this at first, radii of the ball
    much: 1.18,                                // how much of the picture they cover together against the ball (its own face is 1),
    from: 0.012, to: 0.100, low: 2.1,          // the smallest and the largest, in radii of the ball, and how much commoner the small ones are
    blow: 8.2,                                 // how fast a finger of strength 1 is, radii a second,
    base: 1.3,                                 //   what lies between the fingers,
    along: 1.7, apart: 1.25,                   //   what all of it takes on from the blade, and to the two sides
    air: 2.7,                                  // how hard the air brakes a middling drop
    fall: 1800,                                // how fast they fall, units a second squared
    grains: [3400, 2700, 1700, 1000, 560],      // grains in one burst
    gold: 0.12, glow: 0.85,                    // how many of them catch the light, and how bright they are
    ink: [11, 13, 12],                     // the black, as a colour of the reference
    fine: 2.6,                                 // a drop smaller than this has no part in the common skin, units
    clear: 13.5,                                 // ink lets a little light through where it is thin: through this many units of it a fiftieth. A ball is black, a large drop is black in the middle and brown toward its thin edge, a thread is brown all through
    glint: 0.95,                               // how bright the point of light is that each drop has of the lamps
    gleam: 0.75,                               // and how strongly the lamps shine on its under side, a warm gleam that swells toward the edge
    sparks: 0.07, spark: 1.1,                  // how many of the small drops ever flash as they tumble through the light of a lamp, and how bright
  };
  const HZ = GX.HORIZON, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let dice = 1; const rnd = () => { dice = dice + 0x6D2B79F5 | 0; let t = Math.imul(dice ^ dice >>> 15, 1 | dice); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const WAYS = 64;
  function fingers(power) {
    const F = new Float32Array(WAYS), put = (a, w, h) => { for (let i = 0; i < WAYS; i++) { let d = i / WAYS * 6.2832 - a; d -= Math.round(d / 6.2832) * 6.2832; F[i] = Math.max(F[i], h * Math.exp(-d * d / (w * w))); } };
    put((rnd() - 0.5) * 0.5, 0.16 + 0.12 * rnd(), 1.05 + 0.75 * rnd());
    for (const s of [1, -1]) { put(s * (0.85 + 0.55 * rnd()), 0.13 + 0.14 * rnd(), 0.75 + 0.85 * rnd()); put(s * (1.55 + 0.75 * rnd()), 0.12 + 0.16 * rnd(), 0.5 + 0.9 * rnd()); }
    put(3.14 + (rnd() - 0.5) * 0.7, 0.14, 0.35 + 0.4 * rnd());
    for (let i = 0; i < 9; i++) put(rnd() * 6.2832, 0.045 + 0.05 * rnd(), 0.3 + 0.75 * rnd());
    for (let i = 0; i < WAYS; i++) F[i] = (F[i] + 0.08 + 0.10 * rnd()) * (0.62 + 0.38 * power);
    return F;
  }
  const at = (F, a) => { const u = ((a / 6.2832) % 1 + 1) % 1 * WAYS, i = Math.floor(u) % WAYS, f = u - Math.floor(u); return F[i] + (F[(i + 1) % WAYS] - F[i]) * f; };

  const MOST = 7000, SPARE = 1600, f32 = () => new Float32Array(MOST), X = f32(), Y = f32(), VX = f32(), VY = f32(), R = f32(), AIR = f32(), LAND = f32(), AGE = f32(), G = f32(), Z = f32(), SEED = f32(); let n = 0;
  function add(x, y, vx, vy, r, air, land, g, z) { if (n >= MOST) return; X[n] = x; Y[n] = y; VX[n] = vx; VY[n] = vy; R[n] = r; AIR[n] = air; LAND[n] = land; G[n] = g; Z[n] = z; AGE[n] = 0; SEED[n] = rnd(); n++; }
  function drop(i) { n--; if (i === n) return; for (const A of [X, Y, VX, VY, R, AIR, LAND, AGE, G, Z, SEED]) A[i] = A[n]; }
  function fling(x, y, vx, vy, r, land, k, wait) { add(x, y, vx, vy, r, K.air * 0.8 * clamp(Math.sqrt(4.3 * k / r), 0.6, 2.2), land, K.fall * k, 0); if (n) AGE[n - 1] = -(wait || 0); }
  const ropes = [];
  function rope(b, o, w, side, way, go, root, k) {
    const m = K.beads - (rnd() * 3 | 0), r = b.r, nx = -b.dy, ny = b.dx, q = { m, x: new Float32Array(m), y: new Float32Array(m), vx: new Float32Array(m), vy: new Float32Array(m), r: new Float32Array(m), v: new Float32Array(m), on: new Uint8Array(m), out: new Uint8Array(m), land: landing(b, o.y), g: K.fall * b.k, z: b.z, age: 0, thin: 0.5 + 0.7 * rnd(), seed: rnd(), h: 0 };
    const ca = Math.cos(way), sa = Math.sin(way), bow = (rnd() - 0.5) * 0.9, thick = r * w, ph = rnd() * 6.28; let far = 0.98; { const c = root[0] * ca + root[1] * sa, d = root[0] * root[0] + root[1] * root[1] - 0.94; far = -c + Math.sqrt(Math.max(0.02, c * c - d)); }
    for (let i = 0; i < m; i++) {
      const u = i / (m - 1), a = root[0] + ca * far * u, c = root[1] + sa * far * u, sp = go * (0.24 + 0.76 * Math.pow(u, 1.15)) * (0.92 + 0.16 * rnd()), bend = way + bow * (u - 0.5) + 0.10 * Math.sin(u * 9 + ph), cu = Math.cos(bend) * sp + K.along * b.power * (0.35 + 0.5 * u), cv = Math.sin(bend) * sp + side * K.apart;
      q.x[i] = o.x + r * (b.dx * a + nx * c); q.y[i] = o.y + r * (b.dy * a + ny * c); q.vx[i] = o.vx + r * (b.dx * cu + nx * cv); q.vy[i] = o.vy + r * (b.dy * cu + ny * cv);
      q.r[i] = thick * (i === m - 1 ? 1.05 + 0.85 * rnd() * rnd() : (0.42 + 1.05 * Math.pow(rnd(), 3)) * (1 - 0.35 * u)); q.on[i] = i < m - 1 ? 1 : 0; const l = r * far / (m - 1), t = thick * (1.15 - 0.55 * u); q.v[i] = t * t * l;
    }
    ropes.push(q);
  }
  const wide = (q, i) => { const l = Math.hypot(q.x[i + 1] - q.x[i], q.y[i + 1] - q.y[i]) + 1; return Math.sqrt(q.v[i] / l); };
  function pull(dt) {
    for (let k = ropes.length - 1; k >= 0; k--) {
      const q = ropes[k]; q.age += dt; let left = 0;
      for (let i = 0; i < q.m; i++) {
        if (q.out[i]) continue; const air = K.air * clamp(Math.sqrt(0.045 * 95 / q.r[i]), 0.6, 1.7), d = Math.exp(-air * dt); q.vx[i] *= d; q.vy[i] = q.vy[i] * d + q.g * dt * (1 - 0.25 * (1 - d));
      }
      for (let i = 0; i < q.m - 1; i++) {
        if (!q.on[i]) continue; const w = wide(q, i), e = 1 - Math.exp(-2.2 * dt), ax = (q.vx[i + 1] - q.vx[i]) * e * 0.5, ay = (q.vy[i + 1] - q.vy[i]) * e * 0.5; q.vx[i] += ax; q.vy[i] += ay; q.vx[i + 1] -= ax; q.vy[i + 1] -= ay;      // it holds them back a little
        if (w < q.thin * (0.75 + 0.5 * ((q.seed * 7 + i * 0.618) % 1)) || q.age > 0.13 + 0.34 * ((q.seed * 5 + i * 0.381) % 1)) {
          q.on[i] = 0; const l = Math.hypot(q.x[i + 1] - q.x[i], q.y[i + 1] - q.y[i]), area = w * l * 1.6; const n2 = n > MOST - SPARE ? 0 : Math.min(5, Math.floor(l / 8)); for (const j of [i, i + 1]) q.r[j] = Math.sqrt(q.r[j] * q.r[j] + area * (n2 ? 0.12 : 0.19));
          for (let j = 0; j < n2; j++) { const u = (j + 0.5 + (rnd() - 0.5) * 0.5) / n2, s = Math.sqrt(area * 0.45 / n2 / 3.14) * (0.7 + 0.6 * rnd()); add(q.x[i] + (q.x[i + 1] - q.x[i]) * u, q.y[i] + (q.y[i + 1] - q.y[i]) * u, q.vx[i] + (q.vx[i + 1] - q.vx[i]) * u, q.vy[i] + (q.vy[i + 1] - q.vy[i]) * u, s, K.air * 1.5, q.land + (rnd() - 0.5) * 40, q.g, q.z); AGE[n - 1] = 0.5; }
        }
      }
      for (let i = 0; i < q.m; i++) {
        if (q.out[i]) continue; q.x[i] += q.vx[i] * dt; q.y[i] += q.vy[i] * dt;
        if (!q.on[i] && !(i && q.on[i - 1])) { q.out[i] = 1; add(q.x[i], q.y[i], q.vx[i], q.vy[i], q.r[i], K.air * clamp(Math.sqrt(0.045 * 95 / q.r[i]), 0.6, 1.7), Math.max(q.y[i] + 4, q.land + (((q.seed * 11 + i * 0.618) % 1) - 0.5) * 60 * (q.g / K.fall)), q.g, q.z); AGE[n - 1] = Math.min(0.5, q.age); continue; }      // a bead by itself is a drop
        if (q.y[i] > q.land && q.vy[i] > 0) { if (q.on[i]) q.on[i] = 0; if (i && q.on[i - 1]) q.on[i - 1] = 0; }
        left++;
      }
      if (!left) ropes.splice(k, 1);
    }
  }

  const list = [];
  function burst(o) {
    const power = clamp(o.power === undefined ? 1 : o.power, 0.3, 1.5), seed = o.seed || 1; dice = Math.imul(seed * 1000 | 0, 2654435761) | 0; if (list.length >= 8) list.shift();
    const b = { x: o.x, y: o.y, r: o.r, dx: o.dx, dy: o.dy, vx: o.vx || 0, vy: o.vy || 0, power, seed: (seed * 0.7548776) % 61, k: o.k || 1, z: o.z || 0, water: o.water || 1125, age: 0, F: fingers(power) };
    list.push(b); return b;
  }
  const landing = (b, y) => Math.max(HZ + (b.water - HZ) * (0.40 + 0.85 * rnd()), y + 24 * b.k);
  function pour(b, o) {
    if (b.k > 1.12) GX.ink.past(b, Math.round((b.k - 0.8) * 5 * Math.min(1, b.power) * (GX.q.level >= 3 ? 0.5 : 1)));      // a near one: some of it comes at the viewer
    const r = b.r, nx = -b.dy, ny = b.dx, off = o.off || 0, N = Math.round(K.drops[GX.q.level] * clamp(Math.sqrt(r / 95), 0.6, 1.25) * Math.min(1, (MOST - n - 200) / 1600)); if (N < 8) return;
    const m = Math.round(K.ropes[GX.q.level] * clamp(Math.sqrt(r / 95), 0.6, 1.25) * Math.min(1, 1.6 - ropes.length / 160));
    for (let i = 0; i < m; i++) {
      let way = 0, f = 0; for (let k = 0; k < 5; k++) { const a = (i + rnd()) / m * 6.2832 + (k ? (rnd() - 0.5) * 1.4 : 0), g = at(b.F, a); if (g > f) { f = g; way = a; } }
      const side = Math.sin(way) >= 0 ? 1 : -1, w = off / r, root = [(rnd() - 0.45) * 0.9, w + side * (0.05 + 0.30 * rnd() * rnd())];
      rope(b, o, K.rope[0] + (K.rope[1] - K.rope[0]) * Math.pow(rnd(), 2.6), side, way, (K.base + K.blow * f) * (0.70 + 0.55 * rnd()), root);
    }
    const size = []; let sum = 0; for (let i = 0; i < N; i++) { const s = K.from * Math.pow(K.to / K.from, Math.pow(rnd(), K.low)); size.push(s); sum += s * s; }
    const much = Math.min(2.2, Math.sqrt(K.much / sum));
    for (let i = 0; i < N; i++) {
      const s = Math.min(0.24, size[i] * much), m = Math.sqrt(rnd()) * (1 - s * 0.9), a = rnd() * 6.2832; let u = Math.cos(a) * m, v = Math.sin(a) * m;                    // u along the cut, v across it, from the middle of the ball, radii
      const w = off / r, side = v > w ? 1 : -1; if (Math.abs(v - w) < s * 0.8) v = w + side * s * 0.8;
      const lu = u * 0.8 + 0.12, lv = v - w * 0.7, way = Math.atan2(lv, lu) + (rnd() - 0.5) * 0.30, go = (K.base + K.blow * at(b.F, way)) * (0.22 + 0.78 * Math.pow(Math.hypot(lu, lv), 0.8)) * (0.62 + 0.76 * rnd() * rnd() + 0.2 * rnd());
      const cu = Math.cos(way) * go + K.along * b.power * (0.4 + 0.6 * rnd()), cv = Math.sin(way) * go + side * K.apart;
      const air = K.air * clamp(Math.sqrt(0.07 / s), 0.62, 2.6), x = o.x + r * (b.dx * u + nx * v), y = o.y + r * (b.dy * u + ny * v);
      add(x, y, o.vx + r * (b.dx * cu + nx * cv), o.vy + r * (b.dy * cu + ny * cv), r * s, air, landing(b, y), K.fall * b.k, b.z);
    }
  }

  const RINGS = 150, ring = new Float32Array(RINGS * 6); let ringAt = 0;
  function fallIn(i) {
    const r = R[i], x = X[i], y = LAND[i]; if (y > 1160) return; const o = ringAt * 6; ringAt = (ringAt + 1) % RINGS;
    ring[o] = x; ring[o + 1] = y; ring[o + 2] = r * (3.2 + 2.5 * rnd()); ring[o + 3] = 0; ring[o + 4] = 0.24 + 0.018 * Math.min(20, r); ring[o + 5] = clamp(r / 9, 0.18, 1);
    if (r > 5 && G[i] > 0 && n < MOST - SPARE) for (let k = 0, m = 2 + Math.floor(rnd() * 2.6); k < m; k++) { const q = r * (0.12 + 0.16 * rnd()), up = Math.sqrt(r) * (52 + 60 * rnd()), s = (rnd() - 0.5) * 1.1; add(x + s * r, y - q, s * up * 1.1, -up, q, 1.6, y + 3, G[i], Z[i]); }
  }
  function move(dt) {
    pull(dt);
    for (let i = n - 1; i >= 0; i--) {
      const a = AGE[i] += dt; if (a < 0) continue; const d = Math.exp(-AIR[i] * dt); VX[i] *= d; VY[i] = VY[i] * d + G[i] * dt * (1 - 0.25 * (1 - d)); X[i] += VX[i] * dt; Y[i] += VY[i] * dt;
      if (R[i] > 5.5 && n < MOST - SPARE && a > 0.16 + 0.5 * SEED[i] && a - dt <= 0.16 + 0.5 * SEED[i]) {
        const m = R[i] > 9 ? 3 : 2, r = R[i] * Math.pow(m, -0.40), v = 60 + 90 * rnd(), w0 = rnd() * 6.28; for (let k = 1; k < m; k++) { const w = w0 + k * 6.28 / m; add(X[i] + Math.cos(w) * r, Y[i] + Math.sin(w) * r, VX[i] + Math.cos(w) * v, VY[i] + Math.sin(w) * v, r * (0.75 + 0.4 * rnd()), AIR[i] * 1.15, LAND[i] + (rnd() - 0.5) * 20, G[i], Z[i]); AGE[n - 1] = a; }
        R[i] = r; VX[i] += Math.cos(w0) * v; VY[i] += Math.sin(w0) * v;
      }
      if (Y[i] >= LAND[i] && VY[i] > 0) { fallIn(i); drop(i); } else if (Y[i] > 1200 || a > 4) drop(i);
    }
    for (let o = 0; o < RINGS * 6; o += 6) if (ring[o + 4] > 0 && (ring[o + 3] += dt) > ring[o + 4]) ring[o + 4] = 0;
    for (let i = list.length - 1; i >= 0; i--) { const b = list[i], d = Math.exp(-1.6 * dt); b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= d; b.vy *= d; if (b.age > 1.5) list.splice(i, 1); }
  }

  const INK = 'rgb(' + K.ink.map((v) => v.toFixed(1)).join(',') + ')';
  const VS_DROP = `in vec4 a;in vec4 b;out vec2 q;flat out vec2 h;flat out vec2 way;flat out vec2 how;flat out vec2 own;out vec2 ref;uniform vec2 uMore;      // uMore: how much larger the square is than the drop, in its thickness and in dots
  void main(){float px=uView.w/uRes.x;vec2 d=a.zw-a.xy;float l=length(d);way=l>.01?d/l:vec2(1.,0.);h=vec2(l*.5,b.x);how=b.zw;own=vec2(floor(b.y)/64.,fract(b.y)/.4);
   vec2 u=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=u*(h*vec2(b.w>.5?1.:uMore.x,0.)+b.x*uMore.x+uMore.y*px);ref=(a.xy+a.zw)*.5+way*q.x+vec2(-way.y,way.x)*q.y;vec2 g=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);LIT}`;
  const VS_FINE = GX.LIGHT + 'flat out vec3 top,low,fl,fr,fu,fd;' + VS_DROP.replace('LIT', `vec2 c=(a.xy+a.zw)*.5;vec3 P=place(c,own.y);
   top=skyOn(vec3(-.2,-.93,-.3),.6);low=skyOn(vec3(0.,.8,-.6),.6)+lampsOn(P,vec3(.05,.86,-.5),.5);fl=firesOn(P,vec3(-.9,0.,-.43),.1);fr=firesOn(P,vec3(.9,0.,-.43),.1);fu=firesOn(P,vec3(0.,-.9,-.43),.1);fd=firesOn(P,vec3(0.,.9,-.43),.1);`);
  const EGG = `vec2 egg(vec2 q,vec2 h,out float k){k=h.y/(h.x+h.y);float t=q.x*k/h.y;return vec2(q.x*k,q.y*(1.+.75*(1.-k)*max(-t,0.)*max(-t,0.)-.10*(1.-k)*max(t,0.)));}`;
  const FS_HILL = EGG + `in vec2 q;flat in vec2 h;flat in vec2 way;flat in vec2 how;flat in vec2 own;layout(location=0) out vec4 o;layout(location=1) out vec4 z;
  void main(){float s=1.,r=h.y;vec2 p;if(how.y>.5){if(abs(q.x)>h.x+.35)discard;p=vec2(q.x-clamp(q.x,-h.x,h.x),q.y);}else p=egg(q,h,s);float k=1.-dot(p,p)/(4.*r*r);if(k<=0.)discard;vec2 g=way*p.x*s+vec2(-way.y,way.x)*p.y;float f=k*k;o=vec4(f,-k*g/(r*r),f*r)*how.x;z=vec4(f*how.x*own.y);}`;
  const MIST = 'float mist(vec2 ref,float d){return .92+(d-.92)*mix(1.,.35,smoothstep(745.,900.,ref.y));}\n';
  const FS_SKIN = `in vec2 ref;out vec4 o;uniform sampler2D S,Z;` + GX.WET + MIST + `
  void main(){
   vec2 uv=(ref-uView.xy)/uView.zw;uv.y=1.-uv.y;vec4 f=texture(S,uv);if(f.r<.2)discard;
   float px=uView.w/uRes.x,g=length(f.gb),e=(f.r-.5625)/max(g,.02),far=clamp(texture(Z,uv).r/f.r,.3,2.),w=f.a/f.r,b=min(px+7.*max(.90-far,0.)+2.*max(far-1.12,0.),px+.38*w),a=clamp(e/b+.5,0.,1.);if(a<=0.)discard;      // e: how far inside the skin, units. b: a near or a far one is out of the sharp field
   float dot0=max(px,.5*(b-px));      // how much of the skin one dot shows: out of focus, more. So a soft drop has a soft dark edge, no halo
   float m=clamp(2.*sqrt(max(0.,1.-sqrt(min(f.r,1.)))),0.,min(min(.985,1.-1.05*dot0/w),1.1*g*w/sqrt(f.r)));vec2 d=g>1e-4?-f.gb/g:vec2(0.),low=-f.gb/f.r*w*.38;      // low: where the liquid is thick its skin still shows what lies under it
   vec2 s=(textureLod(uNoise,ref*.0062+uTime*.05,1.).rg-.5)*.45;vec2 t=mix(clamp(low,-.8,.8)+s,d*m,smoothstep(.25,.9,m));float z=sqrt(max(1.-dot(t,t),.03));vec3 N=normalize(vec3(t,-z)),P=place(ref,far);
   float small=smoothstep(14.*max(px,.8),4.*max(px,.8),w),dot1=1.35*dot0/max(w,1.2);vec3 dr=vec3(d,m/max(z,.2)),dt=vec3(-d.y,d.x,0.);      // (how the skin turns from dot to dot: as on a round drop)
   vec3 l=` + INK + `*.7+wetInk(P,N,dot1*(dr*d.x-dt*d.y),dot1*(dr*d.y+dt*d.x),w*(1.+f.r)*far*z,.32+1.1*clamp(px-1.,0.,1.4))*mix(1.,.12+.95*smoothstep(.10,.95,dot(d,vec2(-.2,.98)))+.45*smoothstep(.45,1.,-dot(d,vec2(-.2,.98))),small);      // small ones are lit below, by the lamps, and a little above, not all round: a bright ring would make beads of glass of them
   vec2 k=(d*m-vec2(clamp((960.-ref.x)/1500.,-.42,.42),.56))/max(.16,(.55+.25*min(px,1.6))*dot0/w);vec2 bx=dFdx(d*m)*w/px,by=dFdy(d*m)*w/px;float bent=smoothstep(.02,.30,abs(bx.x*by.y-bx.y*by.x));l+=vec3(1.,.70,.46)*GLINT*(.10+.90*bent)*(1.-.22*clamp(px-1.,0.,1.5))*(.35+.65*small)*exp(-dot(k,k));
   l+=(lampsOn(P,N,0.)*vec3(1.,.80,.66)*GLEAM+skyOn(N,0.)*(.12+.80*sq(max(-d.y,0.))))*sq(smoothstep(.20,1.,length(t)));
   l+=firesOn(P,N,.35)*vec3(.60,.33,.22)*(.09+.91*sq(smoothstep(.55*w+2.,0.,e)));
   vec3 I=normalize(P),X0=normalize(vec3(I.z,0.,-I.x)),Rf=reflect(I,X0*N.x+cross(I,X0)*N.y+I*N.z);      // and its picture lies on the skin as a broad orange gleam: drops swing, so it is never as small as on a still one
   for(int i=0;i<4;i++){if(uFire[i].w<=0.)continue;vec3 v=place(uFire[i].xy,uFireD[i])-P;float r=uFire[i].z*uFireD[i],d2=dot(v,v)+1.,c=max(dot(Rf,v)/sqrt(d2),0.);c*=c;c*=c;l+=FLAME*vec3(.85,.72,.55)*min(uFire[i].w,2.)*(pow(c,12.)*1.9+c*c*.03)/(1.+d2/(r*r*10.));}                                             // what burns near by shines a little way into it
   if(uBladeK.x>0.){vec2 v=normalize(uBlade.zw-uBlade.xy+1e-4),b=vec2(-v.y,v.x);b*=dot(ref-uBlade.xy,b)>0.?-1.:1.;l+=bladeLight(ref)*(.05+.85*smoothstep(4.,.3,e)*smoothstep(-.1,.9,dot(d,b)));}
   o=vec4(air(l,ref,mist(ref,far))*a,a);}`.replace('GLINT', K.glint.toFixed(2)).replace('GLEAM', K.gleam.toFixed(2));
  const FS_FINE = GX.LIGHT + MIST + EGG + `in vec2 q;in vec2 ref;flat in vec2 h;flat in vec2 way;flat in vec2 how;flat in vec2 own;flat in vec3 top,low,fl,fr,fu,fd;out vec4 o;
  void main(){float px=uView.w/uRes.x;float s=1.,r=max(h.y,.6*px);vec2 p=how.y>.5?vec2(q.x-clamp(q.x,-h.x,h.x),q.y):egg(q,vec2(h.x,r),s);float d=length(p),a=(1.-smoothstep(r-.9*px,r+.9*px,d))*min(1.,h.y/r)*(1.-(how.y>.5?0.:.45)*exp(-h.y*.9));if(a<.004)discard;
   vec2 g=(way*(how.y>.5?0.:p.x)+vec2(-way.y,way.x)*p.y)/r;vec3 l=` + INK + `*.7+airAt(ref)*.10*exp(-h.y*.6)+top*.62*smoothstep(.1,.95,dot(g,vec2(-.2,-.98)))+low*.80*smoothstep(.30,1.,dot(g,vec2(.1,.99)))
    +.55*(fl*sq(max(-g.x,0.))+fr*sq(max(g.x,0.))+fu*sq(max(-g.y,0.))+fd*sq(max(g.y,0.)))+.05*(fl+fr+fu+fd);
   if(own.x<SPARKS){vec2 k=(g-vec2(-.15,.50))*r/max(.26*r,.50*px);l+=vec3(1.,.56,.29)*SPARK*exp(-dot(k,k))*pow(.5+.5*sin(uTime*(7.+60.*own.x)+own.x*190.),6.);}      // the picture of a lamp in it: it flashes as the drop tumbles
   if(uBladeK.x>0.)l+=bladeLight(ref)*.42;o=vec4(air(l,ref,mist(ref,own.y))*a,a);}`.replace('SPARKS', K.sparks.toFixed(3)).replace('SPARK', K.spark.toFixed(2));
  const VS_RING = `in vec4 a;in vec4 b;out vec2 q;flat out vec4 k;
  void main(){float t=b.x,e=a.z*(.25+.75*sqrt(t));vec2 h=vec2(e+5.,(e+5.)*max(.045,(a.y-HZ)/1010.)+2.5);vec2 u=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=u*h/vec2(1.,(h.y-2.5)/h.x);k=vec4(e,t,b.y,h.y/h.x);
   vec2 g=(a.xy+u*h-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(g.x,-g.y,0.,1.);}`.replace('HZ', HZ.toFixed(1));
  const FS_RING = `in vec2 q;flat in vec4 k;out vec4 o;
  void main(){float d=length(q)-k.x,w=2.2+k.x*.07,c=exp(-sq(d/w)),i=exp(-sq((d+w*1.9)/(w*1.3))),s=k.z*sq(1.-k.y);o=vec4((rgb(150.,122.,124.)*.42*c*(.55+.45*smoothstep(.2,-.9,q.y/max(k.x,1.)))+vec3(.20,.085,.03)*c*.35)*s,(.42*i+.12*c)*s);}`;

  const VS_GRAIN = GX.LIGHT + MIST + `out vec2 q;flat out vec2 h;flat out vec4 col;uniform vec4 uB,uC,uE;uniform vec4 uWay[16];
  float way(float a){float u=fract(a/TAU)*64.;int i=int(u);float x=uWay[(i&63)>>2][i&3];i=(i+1)&63;return mix(x,uWay[i>>2][i&3],fract(u));}
  vec4 H4(float n){vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)+uC.z*vec4(.317,.571,.113,.739));p+=dot(p,p.wzxy+33.33);return fract((p.xxyz+p.yzzw)*p.zywx);}
  vec2 at(float t,vec4 a,vec4 b,float big){
   float air=mix(10.,3.,big)*(.7+.6*b.y),E=(1.-exp(-air*t))/air,ang;vec2 p;
   if(a.w<.62){                                                                        // with the fingers, most of them ahead of the drops
    ang=a.x*TAU;float f=way(ang);ang+=(a.y-.5)*.26;float m=sqrt(a.z);p=vec2(cos(ang),sin(ang))*(m*.9+(.4+2.4*b.x*b.x+(6.+12.*b.x)*f)*(.4+.6*m)*(1.+1.4*step(big,.2))*E);
   }else if(a.w<.84){                                                                  // along the blade: a flat fan out of the far end, a little back out of the near one
    float back=step(.80,a.y);ang=(a.x+a.z-1.)*mix(.55,.95,back)+back*3.1416;p=vec2((b.x-.35)*1.1,(b.z-.5)*.10)+vec2(cos(ang),sin(ang))*(2.+30.*b.w*b.w*b.w)*mix(1.,.5,back)*E;
   }else{                                                                              // dust off the wound itself
    float s=a.y<.5?-1.:1.;p=vec2((a.x*2.-1.)*.95,s*.02)+vec2((a.z-.5)*5.,s*(.8+9.*b.x*b.x))*E;}
   vec2 D=uC.xy,w=D*p.x+vec2(-D.y,D.x)*p.y;
   w+=(textureLod(uNoise,w*.10+uC.z*.2,2.).rg-.5)*(1.-big)*.60*smoothstep(.05,.7,t);                                    // the finest go with the air
   float g=1700.*uE.w/uB.z;w.y+=g/air*(t-E)*mix(.55,1.,big);
   return uB.xy+w*uB.z;}
  void main(){
   vec4 a=H4(float(gl_InstanceID)+1.),b=H4(float(gl_InstanceID)*1.7+311.),c=H4(float(gl_InstanceID)*2.3+77.);float px=uView.w/uRes.x,t=uB.w-.026*c.x*c.x;
   bool gold=c.w<uE.y;float big=pow(c.y,4.),r=(gold?.42+.50*c.z*c.z:.34+.50*c.z*c.z+1.15*big*big)*uE.x,last=mix(.55,1.5,b.w)+big;
   vec2 p1=at(max(t,0.),a,b,big),p0=at(max(t-.010,0.),a,b,big),v=p1-p0;float sp=length(v);v=sp>.01?v/sp:vec2(1.,0.);
   float land=742.+(uC.w-742.)*(.42+.80*b.z);h=vec2(r+min(sp*(.10+.50*exp(-t*9.)),r*3.+4.),r);float see=smoothstep(0.,.010,t)*(1.-smoothstep(.55,1.,t/last))*smoothstep(land+2.,land-6.,p1.y);
   float thin=min(1.,r/(.60*px));h=max(h,vec2(.60*px));vec3 bl=uBladeK.x>0.?bladeLight(p1):vec3(0.);
   if(gold){float hot=exp(-t*mix(2.6,6.,b.y)),w=.70+.30*sin(uTime*(17.+20.*a.x)+a.y*40.);col=vec4(mix(vec3(1.,.31,.085),vec3(1.30,.84,.52),hot)*(.12+1.5*hot*(.25+b.z*b.z))*uE.z*w*see*thin,0.);}
   else{                                                                               // ink as fine as dust: a dark mist, lit where it stands, and here and there one of them has a lamp in it for a moment
    float far=1./uE.w;vec3 P=place(p1,far),N=normalize(vec3(a.x+b.y-1.,a.y+c.z-1.,-.35));
    vec3 l=` + INK + `*.7+skyOn(N,.5)*.12+lampsOn(P,N,.3)*.14+firesOn(P,N,.4)*.42+bl*(.06+.40*b.z*b.z)+vec3(1.,.50,.22)*.75*step(.97,fract(a.x*37.))*pow(.5+.5*sin(uTime*(15.+30.*b.x)+a.y*40.),10.);
    col=vec4(air(l,p1,mist(p1,far)),see*thin*mix(.42,.94,big));}
   vec2 u=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=u*(h+.9*px+(gold?h.y*1.8:0.));vec2 g=(p1+v*q.x+vec2(-v.y,v.x)*q.y-uView.xy)/uView.zw*2.-1.;
   gl_Position=see<=.004?vec4(2.,2.,2.,1.):vec4(g.x,-g.y,0.,1.);}`;
  const FS_GRAIN = `in vec2 q;flat in vec2 h;flat in vec4 col;out vec4 o;
  void main(){float px=uView.w/uRes.x;
   if(col.a>0.){float y=h.y*sqrt(max(1.-sq(q.x/(h.x+.4*px)),0.)),a=clamp((y-abs(q.y))/px+.5,0.,1.)*clamp((h.x-abs(q.x))/px+.7,0.,1.)*col.a;o=vec4(col.rgb*a,a);}      // drawn out to a point at both ends
   else{float k=length(q/h);o=vec4(col.rgb*(exp(-k*k*1.2)+.07*exp(-k*1.1)),0.);}}`;

  let gl, P = null, side = null, big = 0, small = 0, x0, y0, x1, y1; const S = 8, MANY = 12000, body = new Float32Array(MANY * S), fine = new Float32Array(MANY * S), rbuf = new Float32Array(RINGS * S);
  function init(g) {
    if (P) return; gl = g;
    const stream = (data) => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); return { a, b }; };
    P = { hill: GX.prog('spray hills', VS_DROP.replace('LIT', ''), FS_HILL, ['a', 'b']), skin: GX.prog('spray skin', GX.VS_BOX, FS_SKIN), fine: GX.prog('spray fine', VS_FINE, FS_FINE, ['a', 'b']), ring: GX.prog('spray rings', VS_RING, FS_RING, ['a', 'b']), grain: GX.prog('spray grains', VS_GRAIN, FS_GRAIN), none: gl.createVertexArray(), sBody: stream(body), sFine: stream(fine), sRing: stream(rbuf) };
  }
  const send = (s, data, k) => { gl.bindVertexArray(s.a); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, k * S); };
  function put(x, y, u, v, r, much, cut, seed, far) {
    const thick = r > (cut ? 4.5 : K.fine); if ((thick ? big : small) >= MANY) return; const A = thick ? body : fine, o = (thick ? big++ : small++) * S; A[o] = x; A[o + 1] = y; A[o + 2] = u; A[o + 3] = v; A[o + 4] = r; A[o + 5] = Math.floor(seed * 63.9) + clamp(far * (0.92 + 0.20 * seed * seed), 0.3, 2.2) * 0.4; A[o + 6] = thick ? much : 1; A[o + 7] = cut;
    if (thick) { const l = r * 2.1; x0 = Math.min(x0, x - l, u - l); x1 = Math.max(x1, x + l, u + l); y0 = Math.min(y0, y - l, v - l); y1 = Math.max(y1, y + l, v + l); }
  }
  function string(q) {
    const far = K.fall / q.g, parts = GX.q.level >= 2 ? 2 : 3, X = q.x, Y = q.y, V = GX.view; if (X[0] < V.x - 500 || X[0] > V.x + V.w + 500) return;
    for (let i = 0; i < q.m; i++) {
      if (q.out[i]) continue; const a = i && q.on[i - 1] ? wide(q, i - 1) : 0, c = q.on[i] ? wide(q, i) : 0, w = Math.min(q.r[i], a && c ? (a + c) / 2 : (a || c) * 0.8), bead = soft(0.02, 0.26, q.age), r = w + (q.r[i] - w) * bead, last = !a || !c;
      const v = Math.hypot(q.vx[i], q.vy[i]) || 1, e = last ? Math.min(r * 1.2, v * 0.010) / v : 0; put(X[i] - q.vx[i] * e, Y[i] - q.vy[i] * e, X[i] + q.vx[i] * e, Y[i] + q.vy[i] * e, last ? r : Math.max(r, w * 1.02), last ? 1 : soft(1.0, 1.7, r / w) * 0.75 + 0.1, 0, q.seed, far);
      if (!c) continue; const j = i + 1, p = i && q.on[i - 1] ? i - 1 : i, k = q.on[j] ? j + 1 : j, w2 = Math.min(q.r[j], q.on[j] ? (c + wide(q, j)) / 2 : c * 0.8), tx = (X[j] - X[p]) * (p === i ? 1 : 0.5), ty = (Y[j] - Y[p]) * (p === i ? 1 : 0.5), sx = (X[k] - X[i]) * (k === j ? 1 : 0.5), sy = (Y[k] - Y[i]) * (k === j ? 1 : 0.5);
      let ox = X[i], oy = Y[i], ow = w; for (let g = 1; g <= parts; g++) {
        const u = g / parts, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h4 = u3 - u2, x = h1 * X[i] + h2 * tx + (1 - h1) * X[j] + h4 * sx, y = h1 * Y[i] + h2 * ty + (1 - h1) * Y[j] + h4 * sy, nw = (c + (w - c) * Math.pow(1 - u, 3) + (w2 - c) * u3) * (1 - 0.35 * bead * 4 * u * (1 - u));
        put(ox, oy, x, y, (ow + nw) / 2, 1, 1, q.seed, far); ox = x; oy = y; ow = nw;
      }
    }
  }
  function hills() {
    big = small = 0; if (!n && !ropes.length) return; x0 = y0 = 1e9; x1 = y1 = -1e9; const V = GX.view, front = (GX.scene.orbs || []).filter((o) => o.z !== undefined);
    for (let i = 0; i < n; i++) {
      const r = R[i], x = X[i], y = Y[i]; if (AGE[i] < 0 || x < V.x - 60 || x > V.x + V.w + 60 || y < -80) continue;
      const v = Math.hypot(VX[i], VY[i]), a = AGE[i], open = 0.0035 + 0.026 * Math.exp(-a * 7), swing = r > 4 ? 0.22 * Math.exp(-2.2 * a) * Math.sin(a * 150 / (3 + r) + SEED[i] * 6) : 0, s = Math.max(0.85, 1 + Math.min(3.2, v * open / (2 * r)) + swing), q = r / Math.sqrt(s), e = Math.max(0, q * (s - 1)) / (v || 1), ux = VX[i] * e, uy = VY[i] * e;
      put(x - ux, y - uy, x + ux, y + uy, q, 1, 0, SEED[i], K.fall / (G[i] || K.fall));      // (how fast it seems to fall tells how far off it is)
    }
    for (const q of ropes) string(q);
    if (!big) return; const d = GX.q.level >= 3 ? 2 : 1, w = Math.ceil(gl.canvas.width / d), h = Math.ceil(gl.canvas.height / d);
    if (!side || side.w !== w || side.h !== h) {
      if (side) gl.deleteTexture(side.z); GX.free(side); side = GX.target(w, h); side.z = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, side.z); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, w, h);      // a second picture beside it, one number to a dot: how far off
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      GX.into(side); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, side.z, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    }
    GX.into(side); GX.blend('none'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); GX.blend('add'); const u = GX.use(P.hill); gl.uniform2f(u.uMore, 2, 0); send(P.sBody, body, big); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, big); gl.bindVertexArray(null);
  }
  function drawDrops() {
    if (!big && !small) return; if (big) GX.mirror(); GX.blend('over'); let u;
    if (small) { u = GX.use(P.fine); gl.uniform2f(u.uMore, 1, 1); send(P.sFine, fine, small); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, small); }
    if (big) {
      const V = GX.view, a = Math.max(x0, V.x), b = Math.min(x1, V.x + V.w), c = Math.max(y0, V.y), d = Math.min(y1, V.y + V.h);
      if (b > a && d > c) { u = GX.use(P.skin); GX.tex(u.S, 0, side); GX.tex(u.Z, 1, { t: side.z }); GX.wet(u, 1, 0, 1, K.clear); GX.box(u, (a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0); }
    }
    gl.bindVertexArray(null);
  }
  function drawRings() {
    let k = 0; for (let o = 0; o < RINGS * 6; o += 6) { if (!(ring[o + 4] > 0)) continue; const q = k++ * S; rbuf[q] = ring[o]; rbuf[q + 1] = ring[o + 1]; rbuf[q + 2] = ring[o + 2]; rbuf[q + 4] = ring[o + 3] / ring[o + 4]; rbuf[q + 5] = ring[o + 5]; }
    if (!k) return; GX.blend('over'); GX.use(P.ring); send(P.sRing, rbuf, k); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k); gl.bindVertexArray(null);
  }
  function grains(l) {
    if (!l.length) return; GX.blend('over'); const u = GX.use(P.grain); gl.bindVertexArray(P.none);
    for (const b of l) { gl.uniform4f(u.uB, b.x, b.y, b.r, b.age); gl.uniform4f(u.uC, b.dx, b.dy, b.seed, b.water); gl.uniform4f(u.uE, clamp(b.r / 95, 0.75, 1.5), K.gold, K.glow, b.k); gl.uniform4fv(u.uWay, b.F); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(K.grains[GX.q.level] * clamp(b.r / 95, 0.55, 1.3) * (0.6 + 0.4 * b.power))); }
    gl.bindVertexArray(null);
  }
  GX.layer(27, { name: 'sprayrings', init, draw: drawRings });
  GX.layer(39.5, { name: 'spray', init,
    update(t, dt) { move(dt); hills(); }, draw: drawDrops,
    warm() {
      const V = GX.view, b = burst({ x: V.x + V.w / 2, y: V.y + V.h / 2, r: 60, dx: 1, dy: 0, seed: 1 }); b.age = 0.1; pour(b, { x: b.x, y: b.y, vx: 0, vy: 0, off: 0 }); ring[4] = 1; ring[1] = 900; ring[2] = 20;
      hills(); GX.intoScene(); drawDrops(); drawRings(); grains(list); clear();
    } });
  GX.layer(52, { name: 'spraygrains', init, draw() { grains(list); } });
  const clear = () => { n = 0; list.length = ropes.length = 0; ring.fill(0); };
  GX.spray = { K, list, burst, pour, fling, clear, get count() { return n; }, get ropes() { return ropes.length; }, get area() { let s = 0; for (let i = 0; i < n; i++) s += R[i] * R[i]; return s; }, get roped() { let s = 0; for (const q of ropes) for (let i = 0; i < q.m; i++) if (!q.out[i]) { s += q.r[i] * q.r[i]; if (q.on[i]) s += wide(q, i) * Math.hypot(q.x[i + 1] - q.x[i], q.y[i + 1] - q.y[i]) * 0.64; } return s; } };
})();

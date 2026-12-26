(function () {
  'use strict';
  const K = {
    light: 1,                  // how bright all of them are,
    fine: 2.3,                 //   and the far ones among them
    glint: 1,                  // the flash of one that turns to the light
    come: 3.5,                 // seconds until the air is full
    draught: [17, 11],         // the air's own wind, units a second among the balls: along, up and down
    warm: 24,                  // how fast the warm air over a lit place carries them up, the same
    rise: 62,                  // how fast the heat of a run draws them up, at its height
    calm: 1.9,                 // how soon a wind dies down (a third is left after 1 / calm seconds)
    drag: 330, open: 150,      // a stroke: how fast it drags the air along, and pushes it to its sides
    blow: 430, boom: 900,      // a ball that breaks, a ball of fire that bursts
    wake: [46, 54],            // how much gold a blade leaves, and how much more at the height of a run
    lit: 1.6,                  // how much they catch of the light of the blade and of the balls of fire
    tail: 0.11,                // how long the streak behind one that moves is, in seconds of its way
  };
  const DEPTHS = [
    { n: 110, near: [0.36, 0.56], y: [765, 1080], size: [0.55, 1.0], light: [0.04, 0.42], life: [6, 12], home: 0.45 },
    { n: 210, near: [0.52, 0.80], y: [150, 1040], size: [0.70, 1.25], light: [0.04, 0.50], life: [5, 11], home: 0.45 },
    { n: 64, near: [0.86, 1.15], y: [150, 1100], size: [1.15, 2.0], light: [0.03, 0.36], life: [4, 9], home: 0.25 },
    { n: 14, near: [1.40, 2.10], y: [120, 1125], size: [14, 34], light: [0.010, 0.022], life: [6, 12], home: 0 },
  ], LENS = 3, GOLD = 4;
  const MARKS = [
    1202.3, 603.2, 0.95, 0.46, 0.9, 463.3, 510.2, 0.85, 0.115, 0.95, 490.2, 643.2, 0.95, 0.150, 0.85, 498.2, 519.0, 0.8, 0.050, 0.9, 519.0, 629.0, 0.75, 0.024, 0.8, 514.0, 627.0, 0.7, 0.014, 0.8,
    1505.5, 667.0, 0.8, 0.055, 1.0, 297.2, 569.2, 0.75, 0.016, 0.9, 1134.2, 646.2, 0.7, 0.022, 0.5, 1147.0, 657.0, 0.7, 0.016, 0.6, 1195.2, 684.4, 0.7, 0.020, 0.8,
  ];
  const SPARE = 1.35, WAKE = 300, FINE = 1500, F = 12;       // SPARE: so many more than on a screen of the reference's shape, for wide ones
  const HERE = DEPTHS.reduce((a, d) => a + Math.round(d.n * SPARE), 0), N = HERE + WAKE, A = new Float32Array(N * F);
  const f = () => new Float32Array(N), X = f(), Y = f(), VX = f(), VY = f(), NEAR = f(), SIZE = f(), LIGHT = f(), HOT = f(), PH = f(), TURN = f(), AGE = f().fill(1), LIFE = f(), SHOW = f(), HOME = f(), GO = f(), KIND = new Uint8Array(N), MARK = new Uint8Array(N);
  let gl, prog, vao, buf, full = -1, share = -1, next = HERE, shown = 0, last = N, warm = 0;
  let dice = 90187; const rnd = () => (dice = (dice * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();        // always the same row of numbers
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  const CELL = 50, COLS = 72, ROWS = 27, air = new Float32Array(COLS * ROWS * 2); let left = 0, windy = false;
  function along(ax, ay, bx, by, reach, tell) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = L ? dx / L : 0, uy = L ? dy / L : 0;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - left) / CELL)), i1 = Math.min(COLS - 1, Math.floor((Math.max(ax, bx) + reach - left) / CELL)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) / CELL) + 2), j1 = Math.min(ROWS - 1, Math.floor((Math.max(ay, by) + reach) / CELL) + 2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = left + (i + 0.5) * CELL - ax, y = (j - 1.5) * CELL - ay, s = clamp(x * ux + y * uy, 0, L), px = x - ux * s, py = y - uy * s, d = Math.hypot(px, py); if (d >= reach) continue;
      const w = 1 - d / reach; tell((j * COLS + i) * 2, w * w * (3 - 2 * w), px / (d || 1), py / (d || 1), ux, uy);
    }
    windy = true;
  }
  const toward = (c, vx, vy, w) => { air[c] += (vx - air[c]) * w; air[c + 1] += (vy - air[c + 1]) * w; };
  const heard = new Map(), broken = new WeakSet(); let blade = null;
  function winds(dt) {
    const S = GX.scene;
    if (windy) { const k = Math.exp(-K.calm * dt); let most = 0; for (let i = 0; i < air.length; i++) { const v = (air[i] *= k); if (v > most) most = v; else if (-v > most) most = -v; } if (most < 0.4) { air.fill(0); windy = false; } }
    if (S.strokes) for (const st of S.strokes) {
      const p = st.pts, seen = heard.get(st.id), n = p.length; if (!n) continue; let i = n - 1; if (seen === undefined) i = 0; else while (i > 0 && p[i - 1].t >= seen) i--;
      for (; i < n - 1; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 2) continue; const go = Math.min(1, L / 60); along(a.x, a.y, b.x, b.y, 135, (c, w, px, py, ux, uy) => toward(c, ux * K.drag + px * K.open, uy * K.drag + py * K.open, w * go)); }
      heard.set(st.id, p[n - 1].t);
    }
    if (heard.size > 12) for (const id of heard.keys()) if (!S.strokes.some((s) => s.id === id)) heard.delete(id);
    for (const o of S.orbs) if (o.vx * o.vx + o.vy * o.vy > 900) along(o.x, o.y, o.x, o.y, o.r * 1.7, (c, w, px, py) => toward(c, 0.32 * o.vx + 40 * px, 0.32 * o.vy + 40 * py, w * Math.min(1, 7 * dt)));
    if (S.splashes) for (const s of S.splashes) if (!broken.has(s)) { broken.add(s); along(s.x, s.y, s.x, s.y, s.r * 3.2, (c, w, px, py) => { air[c] += px * K.blow * w; air[c + 1] += py * K.blow * w; }); }
    for (const e of S.embers) if (e.boom !== undefined && !broken.has(e)) { broken.add(e); along(e.x, e.y, e.x, e.y, 620, (c, w, px, py) => { air[c] += px * K.boom * w; air[c + 1] += py * K.boom * w; }); }
    const b = S.blade;
    if (b && b !== blade && S.strokes && b.power > 0.5) {
      const L = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1, ux = (b.x1 - b.x0) / L, uy = (b.y1 - b.y0) / L, hot = GX.fx.heat || 0, n = Math.round((K.wake[0] + K.wake[1] * hot) * (GX.q.level > 2 ? 0.5 : 1));
      for (let k = 0; k < n; k++) {
        const i = next; next = next + 1 < N ? next + 1 : HERE; const s = clamp(b.peak + 0.34 * bell() * (0.35 + rnd()), 0.06, 0.94), off = 46 * bell() * (0.3 + rnd()), v = 620 * Math.pow(rnd(), 1.6), o = (off < 0 ? -1 : 1) * R(10, 110);
        X[i] = b.x0 + ux * L * s - uy * off; Y[i] = b.y0 + uy * L * s + ux * off; VX[i] = ux * v - uy * o; VY[i] = uy * v + ux * o; NEAR[i] = R(0.7, 1.1); GO[i] = 1.2; SIZE[i] = R(0.6, 1.15); LIGHT[i] = 0.07 + 0.75 * Math.pow(rnd(), 3); HOT[i] = R(0.35, 0.85);
        PH[i] = R(0, 6.283); TURN[i] = R(2.5, 6); AGE[i] = 0; LIFE[i] = R(0.7, 1.4) + 2.2 * rnd() * rnd(); SHOW[i] = 1; HOME[i] = 0; KIND[i] = GOLD;
      }
    }
    blade = b;
  }

  function lit(low) {
    const V = GX.view, C = GX.sea.clusters; let sum = 0; for (const k of C) if (k[0] > V.restX - 90 && k[0] < V.restX + V.w + 90 && k[1] < low) sum += Math.sqrt(k[4]);
    let at = rnd() * sum, c = null; for (const k of C) if (k[0] > V.restX - 90 && k[0] < V.restX + V.w + 90 && k[1] < low) { c = k; if ((at -= Math.sqrt(k[4])) <= 0) break; } return c;
  }
  function put(i, first) {
    const D = DEPTHS[KIND[i]], V = GX.view, k = rnd() < D.home ? lit(2000) : null; let x, y;
    if (k) { const up = Math.pow(rnd(), 1.7) * (90 + 330 * D.near[1]); x = k[0] + bell() * (k[2] * 1.6 + 70 + 0.35 * up); y = k[1] - up; }
    else { x = V.restX - 60 + (V.w + 120) * rnd(); y = D.y[0] + (D.y[1] - D.y[0]) * Math.pow(rnd(), 0.72); }                          // fewer high up: before the clouds they would be stars
    X[i] = x; Y[i] = y; VX[i] = VY[i] = 0; const n = (NEAR[i] = R(D.near[0], D.near[1])); GO[i] = (0.12 + 1.35 * n * n + 0.5 * n) * R(0.75, 1.25); SIZE[i] = R(D.size[0], D.size[1]);
    LIGHT[i] = (D.light[0] + (D.light[1] - D.light[0]) * Math.pow(rnd(), KIND[i] === LENS ? 1 : 3.4)) * (k ? 1.7 : y < 420 ? 0.55 : 1); HOT[i] = KIND[i] === LENS ? R(0.35, 0.65) : k ? R(0.25, 0.75) : 0.80 * rnd(); HOME[i] = k ? R(0.5, 1.3) : 0;
    PH[i] = R(0, 6.283); TURN[i] = R(0.7, 2.6); LIFE[i] = R(D.life[0], D.life[1]); AGE[i] = first ? rnd() * LIFE[i] : 0; MARK[i] = 0;
  }
  function begin(t) {
    let i = 0; DEPTHS.forEach((d, k) => { for (let n = Math.round(d.n * SPARE); n > 0; n--, i++) { KIND[i] = k; put(i, true); } });
    const at = Math.round(DEPTHS[0].n * SPARE);                                                                                         // the reference's own take the places of the first ones among the balls
    for (let m = 0; m < MARKS.length; m += 5) { const j = at + m / 5; X[j] = MARKS[m]; Y[j] = MARKS[m + 1]; SIZE[j] = MARKS[m + 2]; LIGHT[j] = MARKS[m + 3]; HOT[j] = MARKS[m + 4]; MARK[j] = 1; HOME[j] = 0; AGE[j] = 1.5; LIFE[j] = R(7, 13); PH[j] = -Math.PI / 2 - t * TURN[j]; }
    full = GX.query.has('t') ? clamp((t - 4.1) / K.come, 0, 1) : 0;
  }
  function layFine() {
    const B = new Float32Array(FINE * F), depth = (y) => 0.40 + 0.60 * clamp((y - 742) / 260, 0, 1);
    for (let i = 0; i < FINE; i++) {
      const j = i % 20, k = j < 10 ? lit(2000) || [1000, 760, 60, 20, 0.05] : null; let x, y, s, H, v, l, hot, all;
      if (k) { y = k[1] + bell() * k[3] * 0.5; s = depth(y); x = k[0] + bell() * (k[2] * 1.5 + 34 * s); H = s * (50 + 230 * rnd() * rnd()); v = s * R(9, 24); l = 0.05 + 0.50 * Math.pow(rnd(), 3.2); hot = R(0.35, 0.78); all = -2; }
      else if (j < 14) { x = -420 + 2840 * rnd(); y = R(738, 778); s = 0.4; H = R(16, 70); v = R(2, 7); l = 0.03 + 0.24 * Math.pow(rnd(), 3); hot = R(0.2, 0.7); all = -3; }
      else { x = -420 + 2840 * rnd(); y = 780 + 330 * Math.pow(rnd(), 1.25); s = depth(y); H = s * R(30, 130); v = s * R(4, 14); l = 0.03 + 0.34 * Math.pow(rnd(), 3); hot = R(0.1, 0.8); all = -3; }
      B.set([x, y, (0.42 + 0.42 * rnd()) * (0.6 + 0.4 * s), 0.10 + 0.25 * s, H, v / H, l, hot, R(0, 6.283), R(0.7, 2.4), 1, all], i * F);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, N * F * 4, B);
  }

  function update(t, dt) {
    dt = Math.min(dt, 0.1); const V = GX.view, still = GX.query.has('t'), want = Math.min(1, V.w / 2000 / SPARE) * [1, 0.9, 0.75, 0.55, 0.45][GX.q.level];
    if (full < 0) { begin(t); layFine(); share = want; } if (t > 4.05) full = Math.min(1, full + dt / K.come); share += clamp(want - share, -0.4 * dt, 0.4 * dt);      // another level of work: some go out, none is cut off
    const heat = clamp(GX.fx.heat || 0, 0, 1); left = V.restX - 2 * CELL; warm += dt * (1 + 1.6 * heat); winds(dt);
    const x0 = V.restX - 80, x1 = V.restX + V.w + 80, hot = 1 + 0.5 * heat, coming = full * full * (3 - 2 * full), s0 = t * 0.31, s1 = t * 0.23, up = K.rise * heat; let n = 0;
    for (let i = 0; i < N; i++) {
      let a = AGE[i] + dt; const wake = i >= HERE; if (wake && a >= LIFE[i]) continue;
      if (!wake) { SHOW[i] = clamp((share - (i * 0.61803) % 1) * 12, 0, 1); if (SHOW[i] === 0) continue; if (a >= LIFE[i] || X[i] < x0 || X[i] > x1 || Y[i] < -60 || Y[i] > 1185) { put(i, false); a = 0; } }
      AGE[i] = a; const near = NEAR[i], x = X[i], y = Y[i], ph = PH[i], go = GO[i];
      let wx = K.draught[0] * (0.45 + Math.sin(y * 0.0071 + x * 0.0023 + s0 + ph * 0.25)), wy = K.draught[1] * (Math.sin(x * 0.0063 - s1 + ph * 0.4) - 0.35) - up * (0.55 + 0.45 * Math.sin(x * 0.011 + ph)) - K.warm * HOME[i];
      if (windy) { const c = Math.floor((x - left) / CELL), r = Math.floor(y / CELL) + 2; if (c >= 0 && c < COLS && r >= 0 && r < ROWS) { const g = (r * COLS + c) * 2, k = near / go; wx += air[g] * k; wy += air[g + 1] * k; } }
      const r = Math.min(1, dt * (wake ? 3.4 : 4.6)); VX[i] += (wx * go - VX[i]) * r; VY[i] += (wy * go - VY[i]) * r; X[i] = x + VX[i] * dt; Y[i] = y + VY[i] * dt;
      const life = LIFE[i], end = life - a, on = wake ? Math.min(1, end / (0.6 * life)) : MARK[i] ? Math.min(1, end) * (still ? 1 : coming) : Math.min(1, a / 1.4, end / 1.6) * coming, light = LIGHT[i] * SHOW[i] * on * hot; if (light < 0.0015) continue;
      const o = n++ * F; A[o] = X[i]; A[o + 1] = Y[i]; A[o + 2] = SIZE[i]; A[o + 3] = near; A[o + 4] = VX[i]; A[o + 5] = VY[i]; A[o + 6] = light; A[o + 7] = wake ? HOT[i] * (0.25 + 0.75 * on) : HOT[i] * (1 - 0.35 * heat); A[o + 8] = ph; A[o + 9] = TURN[i]; A[o + 10] = SHOW[i] * on; A[o + 11] = KIND[i] === LENS ? 1 : wake || MARK[i] ? 0 : HOME[i] > 0 ? -0.6 : -1;
    }
    shown = n;
  }

  const VS = `in vec4 a;in vec4 b;in vec4 c;out vec2 q;flat out vec3 h;flat out vec3 k;uniform vec4 uK,uFine;uniform vec2 uSway;      // uFine: how far the air is full, how many of them there are, the time they climb by, how bright
  void main(){
   vec2 at=a.xy,v2=b.xy;float light=b.z,there=c.z,veil=max(-c.w,0.);
   if(c.w<-1.5){float r=fract(float(gl_InstanceID)*.61803),z=fract(c.x*.159155+b.y*uFine.z);veil=c.w<-2.5?1.:.25;there=uFine.x*smoothstep(r-.02,r+.02,uFine.y)*smoothstep(0.,.14,z)*(1.-z)*(1.-.5*z);
    at.y-=z*b.x;at.x+=(sin(uTime*.31+c.x*3.)*11.+sin(uTime*.57+c.x*5.+at.y*.021)*8.*z)*(.4+1.6*a.w);v2=vec2(0.);light*=there*uFine.w;}
   float px=uView.w/uRes.y,w=max(a.z,.60*px),v=length(v2),L=c.w>.5?w:w+min(v*uK.x,(5.+15.*a.w));vec2 d=v>1.?v2/v:vec2(1.,0.),p=at+uSway*a.w;
   h=vec3(L,w,max(c.w,0.));k=vec3(0.);
   if(light>0.){
    float s=max(sin(uTime*c.y+c.x),0.),g=s*s;g*=g;g*=g*s*s*step(c.w,.5);
    vec3 f=fireLight(p),bl=bladeLight(p);
    vec3 own=mix(vec3(1.,.23,.050),vec3(1.,.53,.20),smoothstep(0.,.75,b.w));own=mix(own,vec3(1.,.86,.74),smoothstep(.75,1.,b.w));
    k=mix(own,vec3(1.,.74,.48),.7*g)*light*(1.+2.4*uK.y*g);
    if(veil>0.){vec2 z=p/vec2(1500.,820.)*(1.25-.45*min(a.w,1.))+vec2(-.0075,.0021)*uTime+a.w*.37;vec4 n=textureLod(uNoise,z,1.);k*=1.-veil*(1.-1.9*smoothstep(.33,.62,n.a*.55+n.r*.45)*smoothstep(.30,.60,n.g));}
    k+=uK.z*there*(c.w>.5?.05:.42+1.6*g*uK.y)*(f*vec3(1.,.85,.75)*(.35+4.*f.r)+bl*vec3(1.,.8,.6)*.6)*(.1+1.7*sq(fract(c.x*7.31)));
    if(a.w<.85)for(int i=0;i<uOrbN;i++)k*=smoothstep(-1.,2.5,distance(p,uOrb[i].xy)-uOrb[i].z);                             // none behind a ball
    if(a.w<1.2)for(int i=0;i<4;i++)if(uFire[i].w>0.)k*=smoothstep(.55,.95,distance(p,uFire[i].xy)/uFire[i].z);               // nor in the dark heart of a ball of fire
    k*=uK.w*(a.z/w)*min(1.,.5+.5*a.z/w);                                                                                     // thinner than a dot it stays a dot, and only fainter
   }
   vec2 e=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);q=c.w>.5?(e*2.-1.)*w*1.05:vec2(mix(-L-w*2.2,w*2.8,e.x),(e.y*2.-1.)*w*2.8);
   vec2 z=(p+(c.w>.5?q:vec2(d.x*q.x-d.y*q.y,d.y*q.x+d.x*q.y))-uView.xy)/uView.zw*2.-1.;gl_Position=max(k.r,k.g)<.0012?vec4(2.,2.,2.,1.):vec4(z.x,-z.y,0.,1.);}`;
  const FS = `in vec2 q;flat in vec3 h;flat in vec3 k;out vec4 o;
  void main(){
   float s;
   if(h.z>.5){float r=length(q)/h.y;s=smoothstep(1.,.15,r);}                                                                 // out of focus
   else{float y=q.y/h.y,x=q.x/h.y,d=x*x+y*y,t=max(-q.x,0.)/h.x;s=exp(-.95*d)+.42*step(q.x,0.)*smoothstep(1.05,0.,t)*exp(-1.3*y*y)*smoothstep(1.02,1.6,h.x/h.y)+.05*max(exp(-sqrt(d)*.9)-.08,0.);}
   o=vec4(k*s,0.);}`;

  function draw() {
    if (share < 0) return; const u = GX.use(prog), s = GX.sway; GX.blend('add'); gl.uniform4f(u.uK, K.tail, K.glint, K.lit, K.light); gl.uniform2f(u.uSway, s && s.x || 0, s && s.y || 0);
    gl.uniform4f(u.uFine, full * full * (3 - 2 * full), share * SPARE, warm, K.fine * (1 + 0.6 * (GX.fx.heat || 0)));
    if (last > shown) A.fill(0, shown * F, last * F); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, Math.max(shown, last) * F); last = shown;
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N + FINE); gl.bindVertexArray(null); GX.blend('over');
  }

  GX.layer(71, { name: 'motes', update, draw,
    init(g) {
      gl = g; prog = GX.prog('motes', VS, FS, ['a', 'b', 'c']);
      vao = gl.createVertexArray(); buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, (N + FINE) * F * 4, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null);
    } });
  GX.motes = { K, get count() { return shown; } };
})();

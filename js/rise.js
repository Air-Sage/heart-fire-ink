(function () {
  'use strict';
  const K = {
    from: 0.45,                // the run at which the first ones come (GX.fx.heat)
    rate: [1.6, 8.5],          // how many a second there and at the height of a run
    life: [3.0, 5.4],          // seconds
    climb: [58, 120],          // units a second, for one that is near; the far ones are smaller and slower
    size: [1.1, 2.1],         // half its thickness, units
    out: 0.55,                 // seconds in which all of them go out when the run is lost
    rush: 230,                 // how many the flare throws up
    leap: [260, 1000],         // and how fast
  };
  const MOST = 420, F = 8, A = new Float32Array(MOST * F), list = [];
  let gl, prog, vao, buf, owed = 0, last = 0, was = 9, waiting = [];
  let dice = 7177; const rnd = () => (dice = (dice * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();        // always the same row of numbers
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const VS = `in vec4 a;in vec4 b;out vec2 q;flat out vec2 h;flat out vec3 c;
  vec3 fire(float h){return vec3(1.,.128,.034)*h+vec3(.22,.50,.145)*max(h-.38,0.)+vec3(.04,.36,.48)*max(h-1.6,0.)*.6;}      // the same as every heart fire has
  void main(){
   float px=uView.w/uRes.y,w=max(a.w,.62*px);h=vec2(max(a.z,w),w);c=fire(b.z)*b.w*(a.w/w)*min(1.,.4+.6*a.w/w);      // thinner than a dot it stays a dot, and only fainter
   vec2 v=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=v*(h*2.6+w*3.5);vec2 p=(a.xy+vec2(b.x*q.x-b.y*q.y,b.y*q.x+b.x*q.y)-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);}`;
  const FS = `in vec2 q;flat in vec2 h;flat in vec3 c;out vec4 o;
  void main(){vec2 k=q/h;float d=dot(k,k),e=length(q*vec2(h.y/h.x,1.))/h.y;o=vec4(c*exp(-.9*pow(d,1.25))+c*vec3(1.,.55,.35)*.055*max(exp(-e*.75)-.05,0.),0.);}`;

  function place() {
    const V = GX.view, C = GX.sea.clusters.filter((k) => k[0] > V.restX - 20 && k[0] < V.restX + V.w + 20); if (!C.length) return null;
    const w = (k) => Math.sqrt(k[4]) * near(k[1]); let sum = 0; for (const k of C) sum += w(k); let at = rnd() * sum, c = C[0]; for (const k of C) { c = k; if ((at -= w(k)) <= 0) break; }
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * (rnd() < 0.3 ? 2.2 : 1); return { x: c[0] + Math.cos(a) * r * c[2] * 1.7, y: Math.max(746, c[1] + Math.sin(a) * r * c[3] * 0.9) };
  }
  const near = (y) => 0.42 + 0.58 * clamp((y - 742) / 250, 0, 1);
  function add(p, rush) {
    if (!p || list.length >= MOST) return; const s = near(p.y);
    list.push(rush ? { x: p.x, y: p.y, vx: R(-150, 150) * s, vy: -(K.leap[0] + (K.leap[1] - K.leap[0]) * Math.pow(rnd(), 1.8)) * s, up: R(20, 60) * s, age: 0, life: R(0.6, 1.4), size: R(1.0, 2.5) * (0.5 + 0.5 * s), hot: R(1.4, 2.7), ph: R(0, 6.283), s, rush, fade: 1 }
      : { x: p.x, y: p.y, vx: 0, vy: -R(K.climb[0], K.climb[1]) * s, up: 0, age: 0, life: R(K.life[0], K.life[1]), size: R(K.size[0], K.size[1]) * (0.5 + 0.5 * s), hot: R(0.95, 1.7), ph: R(0, 6.283), s, rush: false, fade: 1 });
  }

  function update(t, dt) {
    const L = GX.sea.fire, heat = clamp(GX.fx.heat || 0, 0, 1), few = GX.q.level > 2 ? 0.6 : 1;
    if (L.age < was - 0.05 && L.flare > 0) {
      const V = GX.view, n = Math.round(K.rush * few * Math.min(1.5, L.flare) * clamp(V.w / 2000, 0.6, 1.2)); waiting = [];
      for (let i = 0; i < n; i++) { const p = i % 5 < 2 ? place() : { x: V.restX + V.w * rnd(), y: 750 + 330 * Math.pow(rnd(), 1.35) }; if (p) waiting.push({ p, at: L.at(p.x, p.y) }); }
    }
    was = L.age; if (!(L.flare > 0)) waiting.length = 0;
    for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].at <= L.age) { add(waiting[i].p, true); waiting.splice(i, 1); }
    const k = (heat - K.from) / (1 - K.from), lost = heat < last - 1e-6; last = heat;
    if (k > 0 && !lost) for (owed += dt * few * (K.rate[0] + (K.rate[1] - K.rate[0]) * k); owed >= 1; owed--) add(place(), false);
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i]; o.age += dt;
      if (o.rush) { const d = Math.exp(-1.9 * dt); o.vx *= d; o.vy = (o.vy + o.up) * d - o.up; o.y += o.vy * dt; o.wx = o.vx + 60 * o.s * Math.sin(t * 5.1 + o.ph) + 24 * o.s * Math.sin(o.y * 0.02 + o.x * 0.008); o.x += o.wx * dt; }
      else {
        if (lost || o.fade < 1) o.fade -= dt / K.out * (0.7 + 0.6 * ((o.ph * 7.3) % 1));                                          // once it has begun to go out it goes out
        const air = Math.sin(o.y * 0.013 + o.x * 0.004 + t * 0.5), own = Math.sin(t * 1.55 + o.ph);                              // one air for all of them, and a sway of its own
        o.wx = (17 * air + 13 * own) * o.s; o.wy = o.vy * (1 - 0.45 * o.age / o.life) * (1 + 0.22 * Math.sin(t * 0.9 + o.ph * 2)); o.x += o.wx * dt; o.y += o.wy * dt;
      }
      if (o.age >= o.life || o.fade <= 0) list.splice(i, 1);
    }
  }

  function draw() {
    const n = list.length; if (!n) return; const t = GX.time;
    for (let i = 0; i < n; i++) {
      const o = list[i], a = o.age / o.life, vx = o.wx || o.vx, vy = o.rush ? o.vy : o.wy || o.vy, v = Math.hypot(vx, vy) || 1;
      const wink = 0.72 + 0.28 * Math.sin(t * 7.3 + o.ph * 5) * Math.sin(t * 4.1 + o.ph), cool = o.hot * (1 - 0.62 * a * a) * (0.86 + 0.14 * wink), gone = Math.min(1, o.age / (o.rush ? 0.05 : 0.35)) * (1 - Math.pow(a, 3)) * Math.max(0, o.fade);
      A.set([o.x, o.y, o.size * (o.rush ? 1.15 + v * 0.0036 : 1.25 + v * 0.006), o.size * (1 - 0.35 * a), vx / v, vy / v, cool, wink * gone * (o.rush ? 1.0 : 0.9)], i * F);
    }
    GX.use(prog); GX.blend('add'); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, n * F);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); GX.blend('over');
  }

  GX.layer(26, { name: 'rise', update, draw,
    init(g) {
      gl = g; prog = GX.prog('rising embers', VS, FS, ['a', 'b']);
      vao = gl.createVertexArray(); buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, A.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null);
    } });
  GX.rise = { K, list };
})();

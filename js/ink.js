(function () {
  'use strict';
  const K = {
    ink: [15, 15, 14],     // its black, as a colour of the reference
    ring: .62,             // strength of the rings on the lake
  };
  const RN = 4, HZ = GX.HORIZON;
  const RS = 9, ring = new Float32Array(RN * RS); let rings = 0;
  let zoom = 1, turn = 0;                                          // how large things are drawn where the thing is that is being made just now
  let dice = 1; const seedDice = (s) => { dice = (Math.imul((s * 1000) | 0, 2654435761) ^ 0x5bd1e995) | 0; };
  const rnd = () => { dice = dice + 0x6D2B79F5 | 0; let t = Math.imul(dice ^ dice >>> 15, 1 | dice); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const few = () => (GX.q.level >= 2 ? .5 : 1);
  const flat = (y) => Math.max(.035, (y - HZ) / 1010);            // how flat a circle on the lake looks at this height of the picture

  const shows = (k) => ring[k + 5] * Math.pow(1 - ring[k + 3] / ring[k + 4], 1.35);
  function circle(x, y, reach, life, strength, waves) {
    if (y > 1200 || y < HZ + 12 || waves < 2 || reach < 85 * zoom) return; let o = -1, faint = -1, going = false, all = 0;
    for (let k = 0; k < RN * RS; k += RS) { if (!(ring[k + 4] > 0)) { o = k; continue; } all++; if (ring[k + 8] > 0) going = true; if (faint < 0 || shows(k) < shows(faint)) faint = k; }
    if (waves < 3 && all > 2) return; if (all > 2 && !going) ring[faint + 8] = 1; if (o < 0) { if (shows(faint) > .2) return; o = faint; } rings = RN;
    ring[o] = x; ring[o + 1] = y; ring[o + 2] = reach; ring[o + 3] = 0; ring[o + 4] = life; ring[o + 5] = strength; ring[o + 6] = rnd(); ring[o + 7] = waves; ring[o + 8] = 0;
  }
  const SHEETS = 12, SH = 10, sheet = new Float32Array(SHEETS * SH); let sheets = 0;
  const stands = (u) => Math.sin(3.1416 * Math.pow(u, .62)), spread = (u, lean) => 1 + (.10 + .45 * lean) * u;
  function raise(x, y, r, high, lean, life, wait, thick) {
    if (y > 1190 + high || y < HZ + 12) return; let o = 0; for (let k = 0; k < SHEETS; k++) { if (!(sheet[k * SH + 6] > 0)) { o = k * SH; break; } if (sheet[k * SH + 5] > sheet[o + 5]) o = k * SH; }      // (none free: the oldest, which is nearly gone)
    sheet.set([x, y, r, high, lean, -wait, life, rnd(), zoom, thick], o); sheets = SHEETS;
  }
  function shed(x, y, r, high, lean, life, n) {
    for (let i = 0; i < n; i++) {
      const a = 6.283 * (i + rnd()) / n, u = .10 + .34 * rnd(), c = Math.cos(a), s = Math.sin(a), g = rnd(), h = high * stands(u) * (.75 + .3 * rnd()), R = r * spread(u, lean) * (1 + lean * .6), v = high / life;
      GX.spray.fling(x + c * R, y + s * R * flat(y) - h, c * v * (.5 + 2.2 * lean) * (.5 + rnd()), -v * (1.6 + 3.2 * rnd() * rnd()), (.6 + 1.3 * g * g * g) * zoom, y + s * R * flat(y) + 6 * zoom, zoom, u * life);
    }
  }
  function mist(x, y, wide, v0, n) { for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = u * .7 + (rnd() - .5) * .5, v = v0 * (.35 + .85 * rnd()) * (1 - .35 * u * u), g = rnd(); GX.spray.fling(x + wide * u, y - 4 * rnd(), Math.sin(a) * v, -Math.cos(a) * v, (.9 + 3 * g * g * g) * zoom, y + (40 * rnd() - 10) * zoom, zoom, 0); } }
  const hidden = (y) => y > 1190;
  function rise(x, r, y, k) {
    zoom = k || 1; if (y === undefined) y = 1116; seedDice(x + r * 7.3 + turn++); const z = Math.sqrt(r / zoom / 100) * zoom, low = GX.q.level >= 2, m = few();
    mist(x, y, r * 1.35, 980 * z, low ? 10 : 24); if (hidden(y)) { mist(x, y - 40, r * 1.2, 1500 * z, low ? 5 : 11); return; }
    circle(x, y, r * 2.7, 1.5, 1, 3);
    const high = Math.min(80 * zoom, r * .85) * (.9 + .25 * rnd()); shed(x, y, r * 1.04, high, .30, .42, Math.round(26 * m));
  }
  function tick(x, y, r, k, strong) { zoom = k || 1; circle(x, y, r * (2.4 + (strong || 0)), 1.2 + 0.5 * (strong || 0), 0.45 + 0.6 * (strong || 0), strong ? 3 : 2); }
  function drop(x, y, r, k) {
    zoom = k || 1; seedDice(x * 1.7 + r * 3.1 + turn++); const z = Math.sqrt(r / zoom / 100) * zoom, m = few(), low = GX.q.level >= 2;
    mist(x, y, r * 1.2, 820 * z, Math.round(20 * m)); if (hidden(y)) { mist(x, y - 40, r * 1.2, 1450 * z, Math.round(12 * m)); return; }
    circle(x, y, r * 3.2, 1.8, 1.15, 3);
    const high = Math.min(74 * zoom, r * .70) * (.9 + .25 * rnd()); raise(x, y, r * 1.02, high, .42, .44, 0, 1); shed(x, y, r * 1.02, high, .42, .44, Math.round(24 * m));
    raise(x, y, r * .24, r * .58, -1, .40, .17, 1.6); shed(x, y, r * .05, r * .8, .1, .40, 3);
  }
  const NEAR = 12, close = new Float32Array(NEAR * 8); let closeAt = 0, closest = 0;      // x, y, speed, radius, age, life, seed
  function past(o, n) {
    const r = o.r; zoom = o.k || 1;
    for (let i = 0; i < n; i++) {
      const q = closeAt * 8, side = rnd() < .5 ? -1 : 1, a = Math.atan2(o.dy, o.dx) + (rnd() < .6 ? (rnd() - .5) * 1.5 : side * (1.2 + rnd())), v = (950 + 1100 * rnd()) * zoom, g = rnd(); closeAt = (closeAt + 1) % NEAR; closest = Math.max(closest, .46);
      close[q] = o.x + Math.cos(a) * r * .7; close[q + 1] = o.y + Math.sin(a) * r * .7; close[q + 2] = Math.cos(a) * v + (o.x - 1000) * .5; close[q + 3] = Math.sin(a) * v + (o.y - 562) * .5; close[q + 4] = (5 + 15 * g * g) * zoom; close[q + 5] = 0; close[q + 6] = .22 + .12 * rnd(); close[q + 7] = rnd();
    }
  }
  function flyPast(dt) { closest -= dt; for (let q = 0; q < NEAR * 8; q += 8) if (close[q + 6] > 0) { if ((close[q + 5] += dt) > close[q + 6]) { close[q + 6] = 0; continue; } close[q + 3] += 1500 * dt; close[q] += close[q + 2] * dt; close[q + 1] += close[q + 3] * dt; } }
  function clear() { ring.fill(0); rings = 0; sheet.fill(0); sheets = 0; close.fill(0); closest = 0; }
  function sheetsOn(dt) { let n = 0; for (let o = 0; o < SHEETS * SH; o += SH) if (sheet[o + 6] > 0) { if ((sheet[o + 5] += dt) > sheet[o + 6]) sheet[o + 6] = 0; else n++; } sheets = n; }
  function ringsOn(dt) { for (let o = 0; o < rings * RS; o += RS) if (ring[o + 4] > 0) { ring[o + 3] += dt; if (ring[o + 8] > 0) ring[o + 5] *= Math.exp(-15 * dt); if (ring[o + 3] > ring[o + 4] || ring[o + 5] < .02) ring[o + 4] = 0; } }
  function update(t, dt) { if (closest > 0) flyPast(dt); if (sheets) sheetsOn(dt); if (rings) ringsOn(dt); }

  const VS_RING = `in vec4 a0,a1;out vec2 q;out vec2 ref;flat out vec4 A;flat out vec4 C;
  void main(){q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;float f=max(.035,(a0.y-${HZ.toFixed(1)})/1010.);q*=1.08;ref=a0.xy+q*a0.z*vec2(1.,f);A=a0;C=vec4(a1.xyz,f);vec2 v=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(v.x,-v.y,0.,1.);}`;
  const FS_RING = `in vec2 q;in vec2 ref;flat in vec4 A;flat in vec4 C;out vec4 o;uniform vec4 uKind;
  void main(){
    float k=A.w,run=1.-(1.-k)*(1.-k)*.92-.06;                               // the first wave is out here by now
    vec2 z=textureLod(uNoise,vec2(ref.x*.0016+C.y*3.,ref.y*.0045+uTime*.02),3.).rg-.5;vec2 p=q+z*vec2(.10,.26)*(.4+k);
    float d=length(p),L=mix(.30,.20,smoothstep(1.,3.,C.z))*(.55+.5*run),x=(d-run)/L;                   // in waves behind the first
    float h=sin(x*TAU)*smoothstep(.30,-.02,x)*smoothstep(-C.z,-C.z*.45,x)*smoothstep(1.05,.9,d);
    float px=L*A.z*C.w/uKind.y;h*=smoothstep(.6,2.2,px+abs(p.x)*2.);                                          // too flat to be seen as a wave
    float face=p.y/max(d,.05),broken=.45+.9*smoothstep(.34,.62,textureLod(uNoise,vec2(ref.x*.0044+C.y,ref.y*.012-uTime*.03),2.).b);
    float s=h*(face*.75+.25*sign(face)*smoothstep(0.,.3,abs(face))+.16),I=C.x*pow(1.-k,1.35)*smoothstep(0.,.05,k)*broken;
    vec3 c=(rgb(150.,128.,134.)*.62+bladeLight(vec2(ref.x,2.*${HZ.toFixed(1)}-ref.y))*.8+fireLight(ref)*.9)*max(s,0.)*I;c+=vec3(1.,.66,.40)*pow(max(s,0.),6.)*I*.5*smoothstep(.45,.75,broken);
    float a=min(.72,max(-s,0.)*I*.95+.30*I*smoothstep(run,run*.5,d)*smoothstep(.55,.0,k));o=vec4(c+uInkR.rgb*a,a);}`.replace('uniform vec4 uKind;', 'uniform vec4 uKind,uInkR;');

  const VS_SHEET = `in vec4 a0,a1,a2;out vec2 ref;flat out vec4 A;flat out vec4 B;flat out vec4 C;
  void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);float f=max(.035,(a0.y-${HZ.toFixed(1)})/1010.),R=a0.z*(1.+max(a1.x,0.)*1.5)+4.;A=a0;B=a1;C=vec4(a2.xy,f,0.);
   ref=a0.xy+vec2((q.x*2.-1.)*R,mix(-a0.w*1.45-f*R*step(a1.w,0.)-4.,a1.w>0.?f*R+4.:4.,q.y));vec2 v=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(v.x,-v.y,0.,1.);}`;
  const FS_SHEET = `in vec2 ref;flat in vec4 A;flat in vec4 B;flat in vec4 C;out vec4 o;uniform vec4 uKind,uInkR;
  void main(){
    vec2 p=vec2(ref.x-A.x,A.y-ref.y);float H=A.w,s=B.w,R=A.z,jet=step(B.x,0.),c,h,k;
    for(int i=0;i<4;i++){c=clamp(p.x/R,-1.,1.);k=sqrt(1.-c*c);h=p.y+s*C.z*R*k;float v=clamp(h/H,0.,1.3);      // (its foot runs out into the lake; the jet is a column with a round head)
     R=max(A.z*(jet>0.?(.30+.70*exp(-5.*v))*sqrt(max(1.-v*v*v*v*v,0.)):1.+B.x*v*v+.16*exp(-5.*v)),.6);}
    c=p.x/R;float side=1.-c*c;if(side<=0.||h<-3.)discard;k=sqrt(side);
    vec2 g=vec2(c,s*k),z=B.z*vec2(7.31,3.17);float up=h/H,thin=1.-C.x;
    float broad=textureLod(uNoise,g*.075+z,2.).r,fine=textureLod(uNoise,g*.17+z*1.7+vec2(0.,C.x*.02),3.2).b,fold=textureLod(uNoise,g*(.125+.02*up)+z.yx+vec2(h*.00012,-C.x*.04),2.2).b;
    float top=H*mix(.60+.50*smoothstep(.30,.70,broad)+.55*(fold-.5)+.60*(fine-.5),1.,jet),v=h/top;
    float grain=textureLod(uNoise,ref*vec2(.0125,.0085)/C.y+z,1.).b-.5;
    float rib=smoothstep(.40,.70,fold),t=B.y*(1.3*exp(-2.4*max(v,0.))+.80+.70*rib*(1.-.5*v)+.50*exp(-sq((v-.84)/.12)))*(.16+.84*thin)/sqrt(side*.92+.08);
    float a=(1.-exp(-t))*smoothstep(1.02,1.02-max(.22,1.5*uKind.y/top),v+grain*1.1*C.x*C.x*C.x)*sq(smoothstep(-3.,.34*H+2.,h))*smoothstep(0.,.18,side)*smoothstep(0.,.45,thin);
    float lip=exp(-sq((v-.895)/max(.055,.8*uKind.y/top)))*min(1.,top/(9.*uKind.y))*smoothstep(.36,.60,fine+.25*(broad-.5)),line=smoothstep(.52,.74,fold)*smoothstep(-.1,.5,v)*(1.-.6*v);
    vec3 l=rgb(150.,128.,134.)*(.020+.115*sq(1.-side)+.17*line)+rgb(180.,154.,150.)*(s>0.?.62:.26)*lip;
    l+=(bladeLight(ref)*.55+fireLight(ref)*.8)*(.22+.6*rib+.6*lip);l*=s>0.?1.:.8;
    o=vec4((uInkR.rgb*1.5+l)*a,a*(s>0.?.88:.70));}`;

  const VS_CLOSE = `in vec4 a0,a1;out vec2 q;out vec2 ref;flat out vec4 C;
  void main(){float x=a1.y/max(a1.z,1e-3),R=a1.x*(1.+2.6*x*x+.8*x),l=length(a0.zw);vec2 d=l>1.?a0.zw/l:vec2(1.,0.),e=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=e*1.35;
   vec2 p=d*e.x*R*1.35*(1.+min(1.1,l*.022/R))+vec2(-d.y,d.x)*e.y*R*1.35;ref=a0.xy+p;q=p/R;C=vec4(x,R,a1.w,a1.z>0.?1.:0.);vec2 v=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=C.w>0.?vec4(v.x,-v.y,0.,1.):vec4(2.,2.,0.,1.);}`;
  const FS_CLOSE = `in vec2 q;in vec2 ref;flat in vec4 C;out vec4 o;uniform vec4 uInk;
  void main(){float w=C.x,l=length(q+(textureLod(uNoise,q*.11+C.z,2.).rg-.5)*.5),soft=.34+.30*w,a=smoothstep(1.+soft*.35,1.-soft,l)*mix(.96,.62,w)*smoothstep(1.,.62,w)*smoothstep(0.,.08,w);if(a<=.003)discard;
   float rim=smoothstep(.35,.95,l);vec3 c=uInk.rgb*1.2+rgb(120.,102.,110.)*.16*rim*smoothstep(.2,-.9,q.y)+(fireLight(ref)*.8+bladeLight(ref)*.5)*rim*.6;o=vec4(c*a,a);}`;

  let P = null; const S4 = 8, rbuf = new Float32Array(RN * S4), sbuf = new Float32Array(SHEETS * 24);
  function init(gl) {
    if (P) return P;
    const stream = (data, m) => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let k = 0; k < m; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, m * 16, k * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); return { a, b }; };
    P = { ring: GX.prog('ink rings', VS_RING, FS_RING, ['a0', 'a1']), sRing: stream(rbuf, 2), close: GX.prog('ink close', VS_CLOSE, FS_CLOSE, ['a0', 'a1']), sClose: stream(close, 2), sheet: GX.prog('ink sheet', VS_SHEET, FS_SHEET, ['a0', 'a1', 'a2']), sSheet: stream(sbuf, 3) };
    return P;
  }
  function send(gl, s, data, n) { gl.bindVertexArray(s.a); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n); }
  const lin = (v) => { v /= 255; return v < .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  function drawClose(gl) {
    if (!(closest > 0)) return; const u = GX.use(P.close); gl.uniform4f(u.uInk, lin(K.ink[0]), lin(K.ink[1]), lin(K.ink[2]), 0); send(gl, P.sClose, close, NEAR * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NEAR); gl.bindVertexArray(null);
  }
  function place3(o) {
    const x = sheet[o], y = sheet[o + 1], r = sheet[o + 2] * 1.4, h = sheet[o + 3], z = 2 - 2 / sheet[o + 8];
    for (const l of [GX.scene.orbs || [], GX.scene.embers || []]) for (const b of l) if (b.z !== undefined && b.z > z + .12 && Math.abs(b.x - x) < b.r + r && b.y + b.r > y - h * 1.3 && b.y - b.r < y + 20) return 0;
    for (const b of GX.scene.embers || []) if (b.z !== undefined && Math.abs(b.z - z) < .12 && Math.abs(b.x - x) < r && b.y > y - h - b.r * 1.6 && b.boom === undefined) return 2;
    return 1;
  }
  function drawSheets(gl, when) {
    if (!sheets) return; let n = 0;
    for (const s of when ? [1] : [-1, 1]) for (let o = 0; o < SHEETS * SH; o += SH) {
      const life = sheet[o + 6], age = sheet[o + 5]; if (!(life > 0) || age <= 0 || (s > 0 && place3(o) !== when)) continue;
      const u = age / life, q = n++ * 12; sbuf.set([sheet[o], sheet[o + 1], sheet[o + 2] * spread(u, Math.max(0, sheet[o + 4])), Math.max(1, sheet[o + 3] * stands(u)), sheet[o + 4], sheet[o + 9], sheet[o + 7], s, u, sheet[o + 8], 0, 0], q);
    }
    if (!n) return; const u = GX.use(P.sheet); gl.uniform4f(u.uKind, 0, 1 / GX.view.px, 0, 0); gl.uniform4f(u.uInkR, lin(K.ink[0]) * .6, lin(K.ink[1]) * .6, lin(K.ink[2]) * .6, 0);
    send(gl, P.sSheet, sbuf, n * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
  }
  function drawWater(gl) { drawRings(gl); drawSheets(gl, 0); }
  function drawRings(gl) {
    let n = 0; for (let k = 0; k < rings; k++) { const o = k * RS; if (!(ring[o + 4] > 0)) continue; const q = n++ * S4; rbuf[q] = ring[o]; rbuf[q + 1] = ring[o + 1]; rbuf[q + 2] = ring[o + 2]; rbuf[q + 3] = ring[o + 3] / ring[o + 4]; rbuf[q + 4] = ring[o + 5] * K.ring; rbuf[q + 5] = ring[o + 6]; rbuf[q + 6] = ring[o + 7]; rbuf[q + 7] = 0; }
    if (!n) return; const u = GX.use(P.ring); gl.uniform4f(u.uKind, 0, 1 / GX.view.px, 0, 0); gl.uniform4f(u.uInkR, lin(K.ink[0]) * .6, lin(K.ink[1]) * .6, lin(K.ink[2]) * .6, 0);
    send(gl, P.sRing, rbuf, n * S4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
  }
  GX.ink = { rise, drop, tick, past, clear, knobs: K, get rings() { let n = 0; for (let k = 0; k < rings; k++) if (ring[k * RS + 4] > 0) n++; return n; } };
  GX.layer(25, { name: 'inkwater', init, draw: drawWater });
  GX.layer(45, { name: 'ink', init, update, draw(gl) { drawSheets(gl, 1); } });
  GX.layer(65, { name: 'inksheet', init, draw(gl) { drawSheets(gl, 2); } });      // the near side of a sheet a ball of fire has thrown up
  GX.layer(66, { name: 'inkclose', init, draw: drawClose });
})();

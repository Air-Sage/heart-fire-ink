(function () {
  'use strict';
  const SFX = (window.SFX = {});
  const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const PI = Math.PI, TAU = PI * 2;
  const SR = 44100, LR = 22050;            // samples a second: effects; and everything of the music, which has nothing to say above 4 kHz

  const K = {
    cut: .5, drip: -14, wave: -3, swing: -9, multi: -30, combo: -5.5, blaze: -6, flame: -15, miss: -5.5, boom: 4.5, rise: -15, fire: -11, hint: -5, ui: -9, clear: -3.5, chain: -4, final: -2.5, over: -2.5, start: -.5,
    glow: -10.5, burn: -12, surface: -5.5, // a ball of fire that is on its way, at its loudest: under the lake, and beyond the edge, where there is no water; and its break through the lake's face
    music: -2.8, calm: 4.2,                // the whole music; and how much is added to it at mood 0, or the still opening would be lost under the first cuts
    near: { db: 4.3, high: 2.5, low: 1.8, hall: .5, wide: .22 },          // high: over 2.5 kHz, low: under 300 Hz, decibels; hall: times that of the middle; wide: how much the two sides are drawn apart
    far: { db: -7.3, top: 2500, hall: .4, late: .022, wide: -.45, duck: -1.5 },      // top: hertz, above it the damp air lets little through; late: seconds until the hall answers; hall: how much of it, and never less than twice that of the middle
    duck: -2,                              // how far the music steps back under a cut
    worn: 2.5, wear: 3.0, dull: 4,                  // cuts that come thick and fast wear off: seconds until the ear is fresh again, and decibels at the most
    beat: 60 / 52, bars: 20, drift: 2.6,   // seconds a beat, bars a round, seconds for two thirds of the way to a new mood
    slice: 3,                              // milliseconds of work at a stretch while the buffers are made
  };

  const TONIC = 51.9131;                   // G sharp, the lowest one
  const SCALE = [0, 300, 498, 702, 1000];  // cents
  const LEAN = 40;                         // and how far above its third and its seventh a player comes in
  const step = (d) => Math.floor(d / 5) * 1200 + SCALE[((d % 5) + 5) % 5];      // the d-th note of the scale, 0 the tonic, below it negative
  const cents = (c) => Math.pow(2, c / 1200), THIRD = cents(SCALE[1]);
  const note = (d, oct) => TONIC * Math.pow(2, oct) * cents(step(d));
  const dB = (x) => Math.pow(10, x / 20);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  function rng(s) { s |= 0; return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function wander(seed, rate) { const r = rng(seed), v = []; for (let i = 0; i < 64; i++) v.push(r() * 2 - 1); return (t) => { t = t * rate + 1000; const i = Math.floor(t), f = t - i; return lerp(v[i & 63], v[(i + 1) & 63], f * f * (3 - 2 * f)); }; }


  function* ring(o, sr, m) {
    const at = Math.round((m.at || 0) * sr), rise = Math.max(1, Math.round((m.rise || .001) * sr)), end = Math.min(o.length, at + rise + Math.ceil(m.tau * 8 * sr));
    const die = Math.exp(-1 / (m.tau * sr)), to = m.to || m.f, keep = m.slide ? Math.exp(-16 / (m.slide * sr)) : 1;
    let f = m.f, a = m.a, c = Math.cos(m.ph || 0), s = Math.sin(m.ph || 0), i = at;
    while (i < end) {
      for (const stop = Math.min(end, i + 2048); i < stop;) {
        const w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w), e = Math.min(stop, i + 16);
        for (; i < e; i++) { const u = i - at, g = u < rise ? .5 - .5 * Math.cos(PI * u / rise) : 1, c1 = c * cw - s * sw; o[i] += a * g * s; s = c * sw + s * cw; c = c1; if (u >= rise) a *= die; }
        f = to + (f - to) * keep;
      }
      yield;
    }
  }
  function* thud(o, sr, m) {
    const at = Math.round((m.at || 0) * sr), rise = Math.max(1, Math.round((m.rise || .0015) * sr)), end = Math.min(o.length, at + Math.ceil(m.tau * 8 * sr));
    const die = Math.exp(-1 / (m.tau * sr)), keep = Math.exp(-1 / (m.slide * sr)), d = m.drive || 1, norm = m.a / Math.tanh(d), lean = m.lean === undefined ? .18 : m.lean, rest = Math.tanh(d * lean);
    let f = m.f, p = 0, e = 1, i = at;
    while (i < end) {
      for (const stop = Math.min(end, i + 1024); i < stop; i++) {
        const u = i - at, g = (u < rise ? .5 - .5 * Math.cos(PI * u / rise) : 1) * e;
        o[i] += norm * (Math.tanh(d * (Math.sin(p) * g + lean * g)) - rest * g);
        p += TAU * f / sr; f = m.to + (f - m.to) * keep; e *= die;
      }
      yield;
    }
  }
  function* air(o, sr, m) {
    const at = Math.round((m.at || 0) * sr), n = Math.min(o.length - at, Math.round(m.len * sr)), r = rng(m.seed || 1), fn = (x) => (typeof x === 'function' ? x : () => x), F = fn(m.f), Q = fn(m.q), A = fn(m.a);
    let a0 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, i = 0;
    while (i < n) {
      for (const stop = Math.min(n, i + 1024); i < stop;) {
        const e = Math.min(stop, i + 16), u = e / n, t = e / sr, f = clamp(F(u, t), 20, 5000), q = Q(u, t), g = Math.tan(PI * f / sr), k = 1 / q, h1 = 1 / (1 + g * (g + k)), h2 = g * h1, h3 = g * h2;
        const a1 = A(u, t) * Math.sqrt(3 * (sr / 2) / (PI / 4 * f / q)), da = (a1 - a0) / (e - i);      // the same loudness, however narrow
        for (; i < e; i++) {
          let v = (r() * 2 - 1) - b2, y = h1 * b1 + h2 * v, z = b2 + h2 * b1 + h3 * v; b1 = 2 * y - b1; b2 = 2 * z - b2;
          v = k * y - c2; y = h1 * c1 + h2 * v; z = c2 + h2 * c1 + h3 * v; c1 = 2 * y - c1; c2 = 2 * z - c2;
          o[at + i] += k * y * a0; a0 += da;
        }
      }
      yield;
    }
  }
  function* bubble(o, sr, m) { const d = (.13 * m.f + .0072 * Math.pow(m.f, 1.5)) / (m.long || 1); yield* ring(o, sr, { at: m.at, f: m.f, to: m.f * (m.up || 1.3), slide: 1.6 / d, a: m.a, tau: 1 / d, rise: m.rise || .0012, ph: 0 }); }
  function table(count, h, seed) {
    const T = new Float32Array(2049), r = seed ? rng(seed) : null; let top = 0;
    for (let n = 1; n <= count; n++) { const a = h(n), p = r ? r() * TAU : 0, cw = Math.cos(TAU * n / 2048), sw = Math.sin(TAU * n / 2048); let c = Math.cos(p), v = Math.sin(p); for (let i = 0; i < 2048; i++) { T[i] += a * v; const c1 = c * cw - v * sw; v = c * sw + v * cw; c = c1; } }
    for (let i = 0; i < 2048; i++) top = Math.max(top, Math.abs(T[i])); for (let i = 0; i < 2048; i++) T[i] /= top; T[2048] = T[0]; return T;
  }
  function* voice(o, sr, v) {
    const T = v.tab, U = v.tab2 || T, at = Math.round((v.at || 0) * sr), n = Math.min(o.length - at, Math.round(v.len * sr));
    let p = (v.ph || 0) * 2048, a = 0, m = v.m ? v.m(0) : 0, i = 0;
    while (i < n) {
      for (const stop = Math.min(n, i + 2048); i < stop;) {
        const e = Math.min(stop, i + 32), t = e / sr, d = v.f(t) / sr * 2048, da = (v.a(t) - a) / (e - i), dm = v.m ? (v.m(t) - m) / (e - i) : 0;
        for (; i < e; i++) { const j = p | 0, x = p - j, s = T[j] + (T[j + 1] - T[j]) * x, w = U[j] + (U[j + 1] - U[j]) * x; o[at + i] += a * (s + (w - s) * m); a += da; m += dm; p += d; if (p >= 2048) p -= 2048; }
      }
      yield;
    }
  }
  function coef(sr, kind, f, q, db) {
    const w = TAU * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (db || 0) / 40); let b0, b1, b2, a0, a1, a2;
    if (kind === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'high') { b1 = -1 - c; b0 = b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'peak') { b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    else { const g = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + g); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - g); a0 = A + 1 - (A - 1) * c + g; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - g; }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  function* eq(o, sr, kind, f, q, db) {
    const [b0, b1, b2, a1, a2] = coef(sr, kind, f, q, db); let x = 0, y = 0;
    for (let i = 0; i < o.length;) { for (const e = Math.min(o.length, i + 8192); i < e; i++) { const s = o[i], v = b0 * s + x; x = b1 * s - a1 * v + y; y = b2 * s - a2 * v; o[i] = v; } yield; }
  }
  function* press(o, d) { const n = 1 / Math.tanh(d); for (let i = 0; i < o.length;) { for (const e = Math.min(o.length, i + 4096); i < e; i++) o[i] = Math.tanh(o[i] * d) * n; yield; } }      // a soft ceiling over everything
  function* even(chs, sr, win, fadeOut) {
    let top = 0; const W = Math.max(1, Math.round(win * sr / 4)), sum = [];
    for (const o of chs) {
      const n = o.length, fo = Math.min(n, Math.round((fadeOut || .03) * sr)), k1 = coef(sr, 'high', 60, .5), k2 = coef(sr, 'shelf', 1500, .7, 4); let x = 0, y = 0, z = 0, w = 0;
      for (let i = 0; i < 24 && i < n; i++) o[i] *= i / 24;
      for (let i = 0; i < fo; i++) o[n - 1 - i] *= .5 - .5 * Math.cos(PI * i / fo);
      for (let i = 0; i < n;) {
        for (const e = Math.min(n, i + 2048); i < e; i++) {
          const s = o[i], v = k1[0] * s + x; x = k1[1] * s - k1[3] * v + y; y = k1[2] * s - k1[4] * v;
          const h = k2[0] * v + z; z = k2[1] * v - k2[3] * h + w; w = k2[2] * v - k2[4] * h; const j = (i / W) | 0; sum[j] = (sum[j] || 0) + h * h;
        }
        yield;
      }
    }
    for (let j = 0; j < sum.length; j++) top = Math.max(top, (sum[j] + (sum[j + 1] || 0) + (sum[j + 2] || 0) + (sum[j + 3] || 0)) / (4 * W));
    const g = .1 / Math.sqrt(top || 1);
    for (const o of chs) { for (let i = 0; i < o.length; i++) o[i] *= g; yield; }
  }

  const bank = {};                         // name -> the finished buffers
  const work = [];                         // what is still to be made, in this order
  function sound(name, count, secs, sr, ch, win, make, fade) { bank[name] = []; for (let i = 0; i < count; i++) work.push({ name, i, secs: typeof secs === 'function' ? secs(i) : secs, sr, ch, win, make, fade }); }

  const WATER = {
    R0: 0.0871, Rk: 2.3, V: 10.9, high: 0.315, higher: 0.351, crowd: 0.177,      // radius of the smallest ball, metres; how many times as large the largest; the blade, metres a second; how high over the lake, and how much of that hangs on the size; how long they run into each other
    N: 145, pow: 1.86, split: 4.3, wild: 0.914, lift: 0.249, up0: -0.941, up1: 2, upp: 2.34, few: 7, fewR: 0.011, fewUp: 4.61,      // the lumps: how many, how unequal; how hard the cut throws them apart, how wild, how far up; the few drops of the tip, their size and speed
    expo: 0.376, cPush: 0.0799, cHit: 0.135, cLand: 0.152, fc: 20.3, fp: 0.1, tc: 5.73, r0: 0.0175,      // loudness out of energy; the churn of the cut, of two that meet, of one that lands; its pitch, its length
    bPush: 1.73, bHit: 1.78, bLand: 1.98, per: 1, perP: 1.14, pb: 1.17, pbP: 0.6, rmin: 0.000892, rmax: 0.00548, rminP: 0.000732, rmaxP: 0.00628, big: 0, beta: 2.25,      // the bubbles of the same three; how many, how unequal, from what radius to what (P: those of the cut itself)
    gap: 1.05, gapP: 0.00442, gapL: 4.22, long: 0.755, longP: 0.909, climb: 0.0774, climbB: 0.09, climbP: 0.574, click: 0.679, tiny: 0.846, tinyA: 0.0858,      // how long they keep us waiting, how long they ring, how far they climb; the tick of a drop, and the crown it throws up
    pk: 0.5, pkA: 2.7, pkR: 0.0262, glugs: 2, glugF: 452, glugUp: 1.1, glugGap: 0.0548, glugA: 0.45, glugL: 0.425, glugC: 0.055,      // the pockets between large lumps; the way of the blade as it closes
    edge: 0.928, slap: 0.516, slapF: 654, slapT: 0.005,      // the edge and the skin
  };
  const SEA = [300, 620, 1250, 2500, 5000];                 // the five pitches of the churn, hertz
  function* splash(r, m) {
    const v = (a, b) => lerp(a, b, r()), bell = () => (r() + r() + r() - 1.5) * 1.15, { R, V, N } = m, G = 9.81, L = [], ev = [], way = v(-.7, .7), dx = Math.cos(way), dy = Math.sin(way), high = m.high + R; let sum = 0;
    for (let i = 0; i < N; i++) { const w = Math.pow(1 - r() * .9985, -1 / (m.pow - 1)); L.push({ m: w, few: 0, down: false }); sum += w; }
    for (const l of L) l.m *= 4189 * R * R * R / sum;       // (4189: a ball of water one metre in radius, kilograms)
    L.sort((a, b) => a.m - b.m);
    for (let j = 0, i = 0; j < m.few; j++) { const w = 4189 * Math.pow(m.fewR * Math.sqrt(R / .17) * v(.75, 1.2), 3); while (i < N - 9 && L[i + 1].m < w) i++; L[i].m = w; L[i++].few = j + 1; }
    for (const l of L) {
      l.r = Math.cbrt(l.m / 4189); let x, y, z; do { x = v(-1, 1); y = v(-1, 1); z = v(-1, 1); } while (x * x + y * y + z * z > 1);
      const room = Math.max(.15 * R, R - .8 * l.r), along = (x * dx + y * dy) * room, off = (y * dx - x * dy) * room, side = off < 0 ? -1 : 1, near = Math.exp(-Math.abs(off) / (.45 * R)), light = clamp(Math.pow(l.r / (.3 * R), -.35), .5, 2.2), s = side * m.split * (.35 + .9 * near) * light, drag = .10 * V * near, w = m.wild * light;
      l.x = x * room; l.y = y * room; l.z = z * room; l.t = Math.max(0, (along + R) / V + .002 * bell());
      l.vx = -dy * s + dx * drag + w * bell() + .7 * x; l.vz = w * bell() + .7 * z; l.vy = .6 * dx * s + dy * drag + m.wild * Math.sqrt(light) * bell() + lerp(m.up0, m.up1, Math.pow(r(), m.upp)) * Math.pow(light, m.lift);
      if (l.few) { l.vy = lerp(1.6, m.fewUp, (l.few - 1 + r()) / m.few); l.vx = v(-1, 1); l.vz = v(-.5, .5); }
      const u = Math.abs(s) + drag; ev.push({ what: 0, t: l.t, e: .5 * l.m * u * u, r: l.r, v: u + .25 * V * near, x: .6 * l.x / R });
    }
    yield;
    const land = (l, t) => { l.down = true; ev.push({ what: 2, t, e: .5 * l.m * l.vy * l.vy, r: l.r, v: Math.max(.5, Math.abs(l.vy)), x: clamp(l.x / 1.5, -.9, .9) }); };
    const D = .0025, steps = Math.round(m.crowd / D), X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), C = new Float64Array(N), on = [];      // (where they are, side by side: they are compared some half a million times)
    for (let k = 0; k < steps; k++) {
      const t = k * D; let n = 0;
      for (const l of L) if (t >= l.t && !l.down) { l.x += l.vx * D; l.y += l.vy * D; l.z += l.vz * D; l.vy -= G * D; if (l.y < -high) land(l, t); else { X[n] = l.x; Y[n] = l.y; Z[n] = l.z; C[n] = .8 * l.r; on[n++] = l; } }
      for (let i = 0; i < n; i++) {
        const px = X[i], py = Y[i], pz = Z[i], pr = C[i];
        for (let j = i + 1; j < n; j++) {
          const c = pr + C[j], ex = X[j] - px, ey = Y[j] - py, ez = Z[j] - pz, d2 = ex * ex + ey * ey + ez * ez; if (d2 > c * c) continue;      // (one question, nearly always answered in the same way, is quicker than three)
          const p = on[i], q = on[j], d = Math.sqrt(d2) + 1e-6, vn = ((q.vx - p.vx) * ex + (q.vy - p.vy) * ey + (q.vz - p.vz) * ez) / d; if (vn > -.4) continue;
          const mu = p.m * q.m / (p.m + q.m), J = 1.2 * vn * mu / d; ev.push({ what: 1, t: t + D * r(), e: .5 * mu * vn * vn, r: Math.min(p.r, q.r), v: -vn, x: clamp(.3 * (p.x + q.x) / R, -.9, .9) });      // (they hardly bounce: water runs into water)
          p.vx += J * ex / p.m; p.vy += J * ey / p.m; p.vz += J * ez / p.m; q.vx -= J * ex / q.m; q.vy -= J * ey / q.m; q.vz -= J * ez / q.m;
        }
      }
      if (k % 6 === 5) yield;
    }
    for (const l of L) if (!l.down) { const s = Math.sqrt(Math.max(0, l.vy * l.vy + 2 * G * (l.y + high))), t = (l.vy + s) / G; l.x += l.vx * t; l.vy = s; land(l, steps * D + t); }
    return ev.sort((a, b) => a.t - b.t);
  }
  function* wash(chs, sr, env, seed) {
    let z = seed | 1, m16 = 1, c16 = 0; const slow = 1 / 2147483648; for (let i = 0; i < 16; i++) { c16 = (Math.imul(c16, 1664525) + 1013904223) | 0; m16 = Math.imul(m16, 1664525); }
    for (let b = 0; b < SEA.length; b++) {
      const f = SEA[b], g = Math.tan(PI * f / sr), h1 = 1 / (1 + g * (g + 1)), h2 = g * h1, h3 = g * h2, lift = Math.sqrt(sr / (2 * f));
      for (let c = 0; c < 2; c++) {
        const o = chs[c], E = env[2 * b + c]; let s0 = 0, s1 = 0, a = 0;
        for (let j = 0, i = 0; j < E.length; j++) {
          const to = Math.sqrt(E[j]) * lift, d = (to - a) / 16; if (to < 6e-4 && a < 6e-4) { if (to >= 1e-4 || a >= 1e-4) z = (Math.imul(z, m16) + c16) | 0; a = to; s0 *= .8; s1 *= .8; i += 16; continue; }      // (far under everything: only the dice are thrown on)
          for (const stop = i + 16; i < stop; i++) { z = (Math.imul(z, 1664525) + 1013904223) | 0; const x = z * slow - s1, y = h1 * s0 + h2 * x, w = s1 + h2 * s0 + h3 * x; s0 = 2 * y - s0; s1 = 2 * w - s1; o[i] += a * y; a += d; }
          a = to;
        }
        yield;
      }
    }
  }
  function* pearls(chs, sr, list) {
    const [L, R] = chs; let done = 0;
    for (const [at, f, a, x, long, climb] of list) {
      const least = at < .3 ? .005 : .002; if (a < 1.6 * least) continue;
      const i0 = Math.round(at * sr), d = (.043 * f + .0014 * Math.pow(f, 1.5)) / long, i1 = Math.min(L.length, i0 + Math.ceil(Math.log(a / least) / d * sr)), die = Math.exp(-d / sr), up = Math.max(3, Math.round((long < .8 ? 1 : .22) * sr / f)), full = i0 + up, l = a * Math.sqrt((1 - x) / 2), r = a * Math.sqrt((1 + x) / 2), w0 = TAU * f / sr, dw = w0 * climb * d / sr;
      let c = 1, s = 0;
      for (let i = i0; i < i1;) {
        const w = w0 + dw * (i - i0), cw = die * Math.cos(w), sw = die * Math.sin(w), to = Math.min(i1, i + 24);
        for (; i < full && i < to; i++) { const v = (i - i0) / up * s, c1 = c * cw - s * sw; L[i] += l * v; R[i] += r * v; s = c * sw + s * cw; c = c1; }
        for (; i < to; i++) { const c1 = c * cw - s * sw; L[i] += l * s; R[i] += r * s; s = c * sw + s * cw; c = c1; }
      }
      done += i1 - i0 + 60; if (done > 14000) { done = 0; yield; }
    }
  }
  function* water(chs, sr, r, m, seed) {
    const ev = yield* splash(r, m), v = (a, b) => lerp(a, b, r()), { R, V } = m, n = chs[0].length >> 4, secs = chs[0].length / sr, env = [], hop = 16 / sr, list = [], whole = 2094 * R * R * R * m.split * m.split, wide = Math.pow(R / .17, .35), across = 2 * R / V; for (let i = 0; i < 2 * SEA.length; i++) env.push(new Float32Array(n));
    const churn = (t, a, f, tau, x, rise) => {
      const p = clamp(Math.log2(f / SEA[0]) / 1.015, 0, SEA.length - 1.001), b = 2 * (p | 0), w = p - (p | 0), l = a * a * (1 - x) / 2, q = a * a * (1 + x) / 2, l0 = l * (1 - w), r0 = q * (1 - w), l1 = l * w, r1 = q * w, A = env[b], B = env[b + 1], C = env[b + 2], D = env[b + 3], up = Math.max(1, rise / hop), die = Math.exp(-2 * hop / tau); let g = 1;
      for (let j = Math.round(t / hop), u = 0; j < n && g > .001; j++, u++) { let k; if (u < up) { k = (u + 1) / (up + 1); k *= k; } else k = g *= die; A[j] += l0 * k; B[j] += r0 * k; C[j] += l1 * k; D[j] += r1 * k; }
    };
    const sing = (t, a, f, x, long, climb) => { if (a > .003 && t < secs - .03) list.push([t, f, a, clamp(x, -.95, .95), long, climb]); };
    const size = (lo, hi, p) => { const q = 1 - p, a = Math.pow(lo, q), b = Math.pow(Math.max(1.3 * lo, hi), q); return Math.pow(a + (b - a) * r(), 1 / q); };
    const PUSH = 0, HIT = 1, LAND = 2;
    for (const e of ev) {
      if (e.t > secs - .06) continue; const g = Math.pow(e.e / whole, m.expo), x = e.x, turn = e.r / e.v;
      churn(e.t, [m.cPush, m.cHit, m.cLand * e.r / (e.r + m.r0) * (1 + 25 * m.r0)][e.what] * g, m.fc * (e.what === PUSH ? m.fp : 1) / turn, clamp(m.tc * turn, .002, .06), x, clamp(.25 * turn, .0006, .006));
      const loud = [m.bPush, m.bHit, m.bLand][e.what] * g, many = Math.min(9, Math.floor((e.what === PUSH ? m.perP : m.per) * Math.pow(e.r / .02, .7) + r()));
      if (e.what === PUSH) { for (let j = 0; j < many; j++) { const a = size(m.rminP, Math.min(m.rmaxP * wide, .6 * e.r), m.pbP); sing(e.t + m.gapP * v(.3, 1.7) * (1 + .7 * j), loud * Math.pow(a / .004, m.big) * Math.pow(r(), m.beta), 3.26 / a, x + v(-.08, .08), m.longP * v(.75, 1.25), m.climbB * v(.4, 1.6)); } continue; }
      if (e.what === HIT && e.r > m.pkR) sing(e.t + v(.6, 1.4) * .015, m.pkA * g, clamp(3.26 / (m.pk * e.r) * v(.85, 1.2), 150, 900), x, m.glugL * v(.8, 1.2), m.glugC * v(.7, 1.3));
      if (e.what === LAND) sing(e.t, m.click * loud, v(2500, 6000), x, .35, 0);
      const gap = e.what === LAND ? clamp(m.gapL * turn, .004, .034) * v(.75, 1.2) : m.gap * clamp(.6 * turn + .002, .003, .030);      // (the longer, the larger the hole it has beaten)
      if (e.what === LAND && e.r < .03) for (let j = Math.round(m.tiny * r() * Math.min(1, e.r / .01)); j > 0; j--) sing(e.t + gap * r() + .025 * r(), m.tinyA * loud * r(), v(2000, 6000), x + v(-.1, .1), .8, .1);      // the crown it throws up
      for (let j = 0; j < many; j++) { const a = size(m.rmin, Math.min(m.rmax * wide, .45 * e.r), m.pb); sing(e.t + gap * (1 + 1.6 * j * r()), loud * Math.pow(a / .004, m.big) * Math.pow(r(), m.beta) * (j ? .7 : 1.3), 3.26 / a, x + v(-.08, .08), m.long * v(.75, 1.25), r() < m.climbP ? m.climb * v(.5, 1.6) : .01); }
    }
    yield;
    if (m.edge) for (let t = 0; t < across; t += .0015) churn(t, m.edge * .25 * Math.sqrt(Math.max(.05, 1 - Math.pow(2 * t / across - 1, 2))) * v(.6, 1.4) * Math.exp(-t / .02), v(2600, 4600), .002, 0, .0005);
    churn(.0005, .9 * m.slap, m.slapF * Math.pow(.17 / R, .4), m.slapT * Math.sqrt(R / .17), 0, .002); churn(.0003, .5 * m.slap, 1500, .005, 0, .0006);
    { let t = .6 * across + v(.008, .02), f = m.glugF * Math.pow(.17 / R, .6) * v(.85, 1.15), a = m.glugA * clamp(.6 + 2 * (R - .1), .5, 1); for (let j = 0; j < m.glugs; j++) { sing(t, a * v(.7, 1.2), f, v(-.3, .3), m.glugL * v(.8, 1.2), m.glugC * v(.7, 1.3)); t += m.glugGap * v(.5, 1.5) * wide; f *= m.glugUp * v(.8, 1.25); a *= .75; } }
    yield* wash(chs, sr, env, seed); for (const o of chs) yield* eq(o, sr, 'high', 110, .7);
    yield* pearls(chs, sr, list);
    let top = 1e-9; for (const c of chs) for (const y of c) top = Math.max(top, Math.abs(y)); yield; for (const c of chs) { for (let i = 0; i < c.length; i++) c[i] /= Math.sqrt(1 + Math.pow(c[i] / (.7 * top), 2)); yield; }
  }
  const CUTS = [[0, 152], [0.09, 169], [0.18, 141], [0.28, 162], [0.37, 119], [0.45, 156], [0.52, 145], [0.6, 169], [0.72, 128], [0.82, 116], [0.91, 141], [1, 195]];      // [how large, 0 to 1; its chance]
  const HEAVY = CUTS.length - 1;                              // the heaviest of them, for the great moments
  const ball = (size, more) => { const R = WATER.R0 * Math.pow(WATER.Rk, size); return Object.assign({}, WATER, { R, high: WATER.high * lerp(1 - WATER.higher, 1 + .4 * WATER.higher, size) }, more); };
  sound('cut', CUTS.length, (i) => .78 + .30 * CUTS[i][0], SR, 2, .1, function* (chs, sr, r, i) { const [size, chance] = CUTS[i]; yield* water(chs, sr, rng(chance), ball(size), 1000 + chance); }, .1);
  sound('drip', 6, .13, LR, 1, .03, function* ([o], sr, r, i) {
    const v = (a, b) => lerp(a, b, r()), f = 720 * Math.pow(2.3, i / 5) * v(.95, 1.05), gap = lerp(.018, .009, i / 5) * v(.8, 1.2);
    yield* air(o, sr, { len: .010, f: 3200, q: .6, a: (u) => .7 * (1 - u) * (1 - u), seed: 2700 + i }); const list = [[0, v(2800, 5200), .3, -1, .35, 0], [gap, f, 1, -1, .62, v(.10, .16)]]; for (let j = 0; j < 4; j++) list.push([gap + .004 + .04 * r() * r(), Math.min(6000, f * Math.pow(2, v(.4, 2.2))), v(.1, .35), -1, .6, v(.03, .10)]); yield* pearls([o, new Float32Array(o.length)], sr, list);
  }, .04);

  const SINKS = [33, 34, 14, 56];                             // (their chances, chosen in the same way)
  sound('sink', SINKS.length, .80, LR, 2, .12, function* (chs, sr, r, i) { yield* water(chs, sr, rng(SINKS[i]), ball(.35 + .15 * i, { V: 4, edge: 0, slap: .35 * WATER.slap, split: .6 * WATER.split, few: 3 }), 1800 + SINKS[i]); }, .2);

  const bronze = (f, len) => function* ([o], sr, r) {
    for (const [q, a, t] of [[1, .62, .50], [1.003, .30, .46], [THIRD, .10, .30], [2, .52, .36], [2.006, .22, .33], [2 * THIRD, .16, .22], [3.01, .40, .22], [4.18, .24, .15], [5.43, .15, .10], [6.8, .08, .07]])
      yield* ring(o, sr, { f: f * q, a: a * (.9 + .2 * r()), tau: t * len, rise: .004 + .004 * r(), ph: r() * TAU });
  };
  sound('toneLow', 2, 1.3, LR, 1, .1, bronze(TONIC * 2, .52), .2);
  sound('toneHigh', 2, 1.1, LR, 1, .1, bronze(TONIC * 4, .44), .2);

  sound('swing', 6, .46, SR, 1, .1, function* ([o], sr, r, i) {
    const s = 2000 + i * 31, top = 330 + 130 * r(), p = .30 + .15 * r(), bend = (u) => (u < p ? smooth(0, p, u) : 1 - .8 * smooth(p, 1, u)), fl = wander(s, 30), env = (u) => Math.pow(Math.sin(PI * Math.pow(u, .62)), 1.6);
    yield* air(o, sr, { len: .45, f: (u) => lerp(130, top, bend(u)), q: 3.2, a: (u) => env(u) * (.85 + .15 * fl(u * .45)), seed: s + 1 });
    yield* air(o, sr, { len: .45, f: (u) => lerp(300, top * 2.15, bend(u)), q: 5, a: (u) => .42 * env(u), seed: s + 2 });
    yield* air(o, sr, { at: .03, len: .36, f: (u) => lerp(700, top * 4.4, bend(u)), q: 2.5, a: (u) => .13 * env(u), seed: s + 3 });
  }, .08);

  sound('flame', 4, .44, SR, 1, .12, function* ([o], sr, r, i) {
    const s = 2500 + i * 23, beat = 17 + 5 * r(), j = wander(s, 9), env = (u) => Math.pow(1 - u, 1.5) * smooth(0, .10, u), fl = (t) => { const x = .5 + .5 * Math.sin(TAU * beat * t + 1.8 * j(t)); return .25 + .75 * x * x; };
    yield* air(o, sr, { len: .43, f: (u) => 190 + 330 * Math.sin(PI * Math.pow(u, .5)), q: 1.7, a: (u, t) => .5 * env(u) * fl(t), seed: s + 1 }); yield* air(o, sr, { len: .30, f: (u) => lerp(1050, 520, u), q: 2.4, a: (u, t) => .20 * env(u) * fl(t + .01), seed: s + 2 });
    for (let k = 0; k < 4; k++) yield* ring(o, sr, { at: .03 + .26 * r(), f: 700 + 700 * r(), a: .10 + .08 * r(), tau: .003 + .003 * r(), rise: .0005 });
  }, .12);

  function* drum(o, sr, r, m) {
    const f = m.f, a = m.a || 1, at = m.at || 0, hard = m.hard || 1, long = m.long || 1;
    yield* thud(o, sr, { at, f: f * 2.1, to: f, slide: .026, a: a * .46, tau: .24 * long, drive: 1.9, rise: .003 });                                    // the air in the barrel
    yield* thud(o, sr, { at, f: f * 6.5, to: f * 3.3, slide: .022, a: a * .56 * hard, tau: .066 * long, drive: 2.4, rise: .002 });                       // the hide under the beater, and the wood of the rim: this is what a small speaker has of it
    yield* thud(o, sr, { at, f: f * 10, to: f * 5.6, slide: .016, a: a * .30 * hard, tau: .050 * long, drive: 1.8, rise: .003 });
    for (const [q, l, t] of [[1.594, .30, .22], [2.136, .30, .17], [2.296, .20, .15], [2.653, .26, .13], [2.918, .22, .12], [3.5, .24, .11], [4.06, .24, .10], [4.6, .20, .09], [4.9, .20, .085], [5.6, .18, .075], [5.9, .15, .07], [7.0, .12, .055], [8.2, .09, .045], [9.6, .06, .035]])
      yield* ring(o, sr, { at, f: f * q * 1.10, to: f * q, slide: .05, a: a * l * (.7 + .6 * r()) * (q > 3 ? hard : 1), tau: t * long, rise: .0025, ph: r() * TAU });
    yield* air(o, sr, { at, len: .07, f: (u) => lerp(760, 330, u), q: 1.5, a: (u) => a * .30 * hard * (1 - u) * (1 - u), seed: Math.floor(r() * 1e6) });      // its felt
  }
  sound('drum', 4, 2.0, LR, 1, .1, function* ([o], sr, r) { yield* drum(o, sr, r, { f: 57 + 3 * r(), hard: 1.15 }); }, .3);
  sound('drumSoft', 3, 2.0, LR, 1, .1, function* ([o], sr, r) { yield* drum(o, sr, r, { f: 54 + 2 * r(), hard: .85, long: 1.15 }); }, .3);

  function* gong(chs, sr, r, m) {
    const at = m.at || 0, f = m.f;
    const lead = [[1, m.root || 1], [1.004, .5 * (m.root || 1)], [2, .75], [2 * THIRD, .42], [3, .55], [3.56, .34], [4.02, .34]];      // the lowest are in tune with the scale
    for (let i = 0; i < lead.length; i++) for (const o of chs) yield* ring(o, sr, { at, f: f * lead[i][0], a: m.a * lead[i][1] * (.8 + .4 * r()), tau: m.tau * (1.1 - .09 * i), rise: .004 + .012 * i, ph: r() * TAU });
    for (let i = 0; i < m.count; i++) {
      const q = 4.4 * Math.pow((m.top || 1700) / (f * 4.4), (i + r()) / m.count), hz = f * q, late = (m.bloom || .12) * Math.pow(hz / 700, .7) * (.5 + r()), a = m.a * .19 * (m.wake || 1) * Math.pow(q / 4.4, -.75) * (.4 + r()) * (1 - .7 * smooth(900, 1900, hz)), side = r();      // (the highest are the faintest, or one of them would stand there as a whistle)
      for (let c = 0; c < chs.length; c++) yield* ring(chs[c], sr, { at, f: hz, a: a * (c ? side : 1 - side) * 1.5, tau: m.tau * .62 * Math.pow(hz / 300, -.75), rise: .006 + late, ph: r() * TAU });
    }
  }

  sound('multi', 3, 4.2, LR, 2, .2, function* (chs, sr, r, i) {
    yield* gong(chs, sr, r, { f: TONIC * 2, a: .42, tau: 1.0, count: 40, bloom: .11, top: 1900, wake: 2.1 });
    const d = new Float32Array(Math.round(sr * 1.2)); yield* drum(d, sr, r, { f: 60, a: .75, hard: 1.2, long: .8 });
    const fl = wander(77 + i, 17), warm = new Float32Array(Math.round(sr * 1.3)); yield* air(warm, sr, { len: 1.3, f: (u) => lerp(210, 330, Math.sin(PI * u)), q: 1.7, a: (u) => .10 * Math.sin(PI * Math.pow(u, .45)) * (.6 + .4 * fl(u * 1.3)), seed: 3000 + i });
    for (const o of chs) { for (let j = 0; j < d.length; j++) o[j] += d[j]; for (let j = 0; j < warm.length; j++) o[j] += warm[j]; yield; }
  }, 1.6);

  const bowDark = table(18, (n) => Math.abs(Math.sin(n * PI * .13)) / n * Math.exp(-n / 5)), bowFull = table(24, (n) => Math.abs(Math.sin(n * PI * .11)) / n * Math.exp(-n / 13));
  const reedDark = table(16, (n) => (n % 2 ? 1 : .34) / n * Math.exp(-n / 6)), reedFull = table(22, (n) => (n % 2 ? 1 : .5) / Math.pow(n, .7) * Math.exp(-n / 7));
  const closed = table(8, (n) => Math.pow(n, -2.1), 4);
  function* phrase(o, sr, r, m) {
    const N = m.notes, B = m.beat || K.beat, reed = m.reed, lone = m.lone, base = Math.pow(2, m.oct) * TONIC, last = N[N.length - 1], end = (last[0] + last[2]) * B, seed = Math.floor(r() * 1e6);
    const drift = wander(seed, .8), shake = wander(seed + 1, 6), speed = wander(seed + 2, .5), len = Math.min(end + .02, o.length / sr);
    const D = .004, n = Math.ceil(len / D) + 3, pitch = new Float32Array(n), shiver = new Float32Array(n), force = new Float32Array(n); let turn = 0, held = 0;
    for (let j = 0, i = 0; j < n; j++) {
      const t = j * D; while (i + 1 < N.length && t >= N[i + 1][0] * B) i++;
      const [at, s, beats, loud, slide, alt] = N[i], u = t - at * B, hold = beats * B, x = u / hold, end1 = i === N.length - 1, k = ((s % 5) + 5) % 5, odd = (k === 1 || k === 4) && !alt && !lone, to = step(s) + (alt || 0), from = i ? step(N[i - 1][1]) + (N[i - 1][5] || 0) : to - (lone ? 170 : reed ? 90 : 45);
      pitch[j] = lerp(from, to + (odd ? LEAN * (1 - smooth(.25, .75, x)) : 0), smooth(0, slide || (lone ? .34 : reed ? .09 : .16), u)) + 5 * drift(t) - (end1 && m.fall ? m.fall * smooth(hold * .45, hold, u) : 0);
      turn += D * TAU * ((odd ? 4.3 : 5.0) + .5 * speed(t)); shiver[j] = smooth(.30, .95, u) * (1 - .6 * smooth(hold * .75, hold, u)) * (odd ? 27 : 16) * Math.sin(turn);
      const swell = end1 ? 1 - .45 * smooth(.12, .6, x) : .50 + .50 * Math.pow(Math.sin(PI * clamp(x * .86 + .10, 0, 1)), .8);
      const want = loud * swell * (end1 ? 1 - smooth(.5, 1, x) : 1) * (i && N[i - 1][3] ? 1 : smooth(0, lone ? .7 : reed ? .16 : .45, u)) * (i < N.length - 1 ? 1 - .45 * smooth(hold - .10, hold, u) : 1) * (1 + .07 * shake(t));
      held += (want - held) * (1 - Math.exp(-D / (lone ? .075 : reed ? .018 : .030))); force[j] = held;      // no hand jumps
      if ((j & 1023) === 1023) yield;
    }
    const read = (a, t) => { const x = Math.min(n - 1.001, t / D), i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i); };
    const full = (t) => clamp(read(force, t) * 1.2 - .25, 0, 1);
    if (lone) {                                                                                                // somebody hums with closed mouth: hardly more than one single tone, and the breath through the nose
      const nerve = wander(seed + 7, 13); yield* voice(o, sr, { tab: closed, len, f: (t) => base * cents(read(pitch, t) + 1.7 * read(shiver, t) + 7 * nerve(t) + 9 * drift(t * 2.3)), a: (t) => .5 * read(force, t) * (1 + .009 * read(shiver, t) + .10 * nerve(t * .8 + 3)) });
      yield* air(o, sr, { len, f: (u, t) => 1050 + 120 * drift(t * 3), q: 3, a: (u, t) => .030 * read(force, t) * (1 + .4 * shake(t)), seed: seed + 5 }); yield* eq(o, sr, 'low', 2000, .7); return;
    }
    yield* voice(o, sr, { tab: reed ? reedDark : bowDark, tab2: reed ? reedFull : bowFull, len, f: (t) => base * cents(read(pitch, t) + (reed ? .7 : 1) * read(shiver, t)), a: (t) => .5 * read(force, t), m: full });
    yield* voice(o, sr, { tab: bowDark, tab2: bowFull, at: .03, len: len - .03, f: (t) => base * .5 * cents(read(pitch, t) - .6 * read(shiver, t) + 4), a: (t) => (reed ? .20 : .30) * read(force, t), m: full, ph: .3 });
    yield* air(o, sr, { len, f: (u, t) => (reed ? 780 : 620) + 90 * drift(t * 3), q: 7, a: (u, t) => .012 * read(force, t) * (1 + .5 * shake(t * 2)), seed: seed + 5 });
    if (reed) { yield* eq(o, sr, 'peak', 560, 2.2, 7); yield* eq(o, sr, 'peak', 1080, 3, 6); yield* eq(o, sr, 'low', 1900, .8); yield* eq(o, sr, 'low', 2400, .6); }
    else { yield* eq(o, sr, 'peak', 235, 2.6, 4); yield* eq(o, sr, 'peak', 430, 3, 5); yield* eq(o, sr, 'peak', 790, 3.5, 5); yield* eq(o, sr, 'low', 2200, .7); yield* eq(o, sr, 'low', 3000, .6); }
  }
  const TUNE = [
    [[0, 3, 1.5, .72], [1.5, 4, 2.0, 1, .20], [3.5, 2, .65, .80, .14], [4.15, 1, 1.35, .86, .22], [5.5, 0, .75, .80, .24, 100], [6.25, 0, 3.0, .74, .40]],               // as it is
    [[0, 3, 1.2, .72], [1.2, 4, 1.8, 1, .20], [3.0, 2, 1.0, .88, .24, 102], [4.0, 2, .5, .76, .22], [4.5, 1, 1.2, .84, .20], [5.7, -1, 3.6, .78, .46]],                 // it stumbles over the tritone and sinks past its last note
    [[0, 2, 1, .74], [1, 3, 1.2, .95, .18], [2.2, 3, .8, .92, .22, 98], [3.0, 3, .6, .80, .22], [3.6, 1, 1.0, .84, .20], [4.6, 0, 1.2, .80, .24], [5.8, -1, .9, .74, .22], [6.7, -2, 3.2, .72, .40]],      // lower, without the cry
    [[0, 3, .5, .7], [.5, 5, 1.5, 1, .26], [2.0, 5, .9, 1, .20, 100], [2.9, 4, .9, .92, .22], [3.8, 3, .8, .86, .16], [4.6, 2, .5, .8, .12], [5.1, 1, 1.3, .88, .22], [6.4, 0, .6, .80, .22, 100], [7.0, 0, 3.2, .74, .36]],      // the cry goes higher, and half a tone too high
    [[0, 1, 1.0, .82], [1, 0, .7, .78, .22, 100], [1.7, 0, 2.3, .72, .34], [4.6, 1, .9, .74, .10], [5.5, -1, 3.4, .66, .46]],                                           // only its end, twice
    [[0, 1, 1.4, .86], [1.4, 0, .8, .82, .24, 100], [2.2, 0, 2.6, .72, .38]],                                                                                            // a sigh: the first thing the player hears of it
    [[0, -2, 1.5, .8], [1.5, -2, 1.3, .95, .28, 98], [2.8, -2, 1.0, .82, .30], [3.8, -3, 3.2, .78, .42, 102]],                                                          // an answer from below: it turns round the fifth and stays lying on the tritone
  ];
  const long = (n) => { const l = n[n.length - 1]; return (l[0] + l[2]) * K.beat + .1; };
  for (const [who, which] of [['bow', [1, 3, 4, 5, 6]], ['reed', [0, 2, 5, 6]]]) for (const i of which) sound(who + i, 1, long(TUNE[i]), LR, 1, .4, function* ([o], sr, r) { yield* phrase(o, sr, r, { notes: TUNE[i], oct: 2, reed: who === 'reed' }); }, .3);

  const HUMS = [
    [[0, 3, 1.5, .8], [1.5, 4, 1.7, 1, .34], [3.2, 3, .9, 0], [4.1, 3, 1.0, .75], [5.1, 3, 2.1, .7, .8, -102]],              // up to the seventh, breaks off; once more, and slips down to the tritone
    [[0, 0, 1.2, .8], [1.2, 0, 1.1, .9, .4, 100], [2.3, 0, 1.0, .8, .5], [3.3, 0, .8, 0], [4.1, 1, .9, .9], [5.0, 0, 2.0, .7, .7, 100]],        // it cannot get away from its first note, and stops half a tone beside it
    [[0, 5, 1.6, .9], [1.6, 5, 1.0, 1, .5, 100], [2.6, 4, 1.0, .9, .4], [3.6, 3, .8, .8, .4], [4.4, 3, 2.2, .7, .9, -102]],              // from above, and down to the tritone again
  ];
  HUMS.forEach((notes, i) => sound('lone' + i, 1, long(notes) + .3, LR, 1, .4, function* ([o], sr, r) { yield* phrase(o, sr, r, { notes, oct: i === 2 ? 2 : 3, lone: 1, fall: 160 }); }, .4));

  sound('combo', 2, 1.7, LR, 1, .15, function* ([o], sr, r, i) {
    yield* drum(o, sr, r, { f: 66, a: .55, hard: 1.1, long: .6 }); yield* drum(o, sr, r, { at: .17, f: 60, a: .85, hard: 1.3, long: .7 });
    const p = new Float32Array(o.length); yield* phrase(p, sr, r, { notes: [[0, [-2, 0][i], .20, .6], [.18, [0, 0][i], 1.1, 1, .16, [0, 100][i]]], oct: 2, beat: 1 }); for (let j = 0; j < p.length; j++) o[j] += .95 * p[j];
    const fl = wander(400 + i, 19); yield* air(o, sr, { at: .10, len: 1.2, f: (u) => lerp(180, 420, Math.sin(PI * Math.pow(u, .6))), q: 1.8, a: (u) => .16 * Math.sin(PI * Math.pow(u, .5)) * (.55 + .45 * fl(u * 1.2)), seed: 4000 + i });
  }, .3);

  sound('blaze', 2, 3.6, LR, 2, .3, function* (chs, sr, r, i) {
    const hit = .24, d = new Float32Array(Math.round(sr * 1.6)); yield* drum(d, sr, r, { at: hit, f: 50, a: .85, hard: 1.0, long: 1.25 }); yield* thud(d, sr, { at: hit, f: 170, to: 43, slide: .09, a: .62, tau: .30, drive: 2.4, rise: .006 });
    for (let c = 0; c < 2; c++) {
      const o = chs[c], q = 4200 + i * 40 + c * 9, fl = wander(q, 15), ro = wander(q + 1, 3.4), lick = wander(q + 2, 7);
      yield* air(o, sr, { len: hit + .04, f: (u) => lerp(140, 620, u * u), q: 2.2, a: (u) => .46 * u * u * u * (1 - smooth(.90, 1, u)), seed: q + 3 });
      yield* air(o, sr, { at: hit, len: 3.3, f: (u, t) => 170 + 330 * Math.exp(-t * 1.5) * smooth(0, .12, t) + 45 * ro(t), q: 1.5, a: (u, t) => .50 * smooth(0, .09, t) * Math.pow(1 - u, 2) * (.55 + .45 * fl(t)), seed: q + 4 });
      yield* air(o, sr, { at: hit + .05, len: 2.5, f: (u, t) => 620 + 260 * lick(t) - 200 * u, q: 3, a: (u, t) => .19 * smooth(0, .15, t) * Math.pow(1 - u, 1.8) * (.4 + .6 * fl(t * 1.4)), seed: q + 5 });
      for (let j = 0; j < d.length; j++) o[j] += d[j]; yield; yield* press(o, 1.25);
    }
  }, .8);
  const hornDark = table(22, (n) => Math.pow(n, -1.0) * Math.exp(-n / 5), 13), hornFull = table(34, (n) => Math.pow(n, -.45) * Math.exp(-n / 10), 13);
  sound('horn', 2, 3.9, LR, 1, .4, function* ([o], sr, r, i) {
    const L = 3.8, s = 4400 + i * 9, w = wander(s, 2.2), rough = wander(s + 1, 27), env = (t) => smooth(0, .30, t) * Math.pow(1 - smooth(L * .22, L - .06, t), 1.3), press1 = (t) => clamp(smooth(.15, 1.1, t) * (1 - smooth(L * .30, L * .7, t)) + .12 * w(t), 0, 1);
    const into = (t) => -260 * Math.exp(-t / .13) - 130 * smooth(L * .62, L, t) + 7 * w(t);
    yield* voice(o, sr, { tab: hornDark, tab2: hornFull, len: L, f: (t) => TONIC * 2 * cents(into(t)), a: (t) => .5 * env(t) * (1 + .30 * rough(t)), m: press1 });
    yield* voice(o, sr, { tab: hornDark, tab2: hornFull, len: L - .22, at: .22, f: (t) => TONIC * 2 * cents(into(t) + (i ? lerp(100, 0, smooth(1.15, 1.6, t)) : 100) + 3), a: (t) => (i ? .40 : .26) * env(t) * (1 + .30 * rough(t + 5)), m: press1, ph: .4 });
    yield* voice(o, sr, { tab: hornDark, len: L, f: (t) => TONIC * cents(into(t)), a: (t) => .34 * env(t) * (1 + .4 * rough(t * .7 + 9)), ph: .2 });
    yield* eq(o, sr, 'peak', 330, 2, 5); yield* eq(o, sr, 'peak', 640, 2.6, 4); yield* eq(o, sr, 'low', 1300, .7);
  }, .4);

  sound('miss', 4, 1.7, SR, 1, .15, function* ([o], sr, r, i) {
    const s = 5000 + i * 17;
    yield* thud(o, sr, { f: 230 + 40 * r(), to: 64, slide: .030, a: .5, tau: .10, drive: 2, rise: .005 });
    yield* thud(o, sr, { f: 520 + 80 * r(), to: 190, slide: .022, a: .42, tau: .055, drive: 2, rise: .003 });
    yield* air(o, sr, { len: .24, f: (u) => lerp(620, 230, Math.sqrt(u)), q: 1.6, a: (u) => .26 * Math.pow(1 - u, 2) * smooth(0, .03, u), seed: s });
    yield* bubble(o, sr, { at: .13 + .03 * r(), f: 118 + 25 * r(), a: .5, up: 1.9, long: 2.0, rise: .016 });                    // the hole closes
    yield* bubble(o, sr, { at: .19 + .05 * r(), f: 250 + 60 * r(), a: .36, up: 1.7, long: 2.4, rise: .008 });
    for (let j = 0; j < 14; j++) { const t = r(); yield* bubble(o, sr, { at: .24 + .75 * t, f: 210 + 330 * r() * (1 - .4 * t), a: .13 * (1 - .8 * t), up: 1.3, long: 1.8, rise: .003 }); }
    const f = note(0, 2) * (1 - .012 * r()), to = note(-2, 2) * .97; for (const [q, a] of [[1, .26], [2, .19], [3, .14], [4, .07], [5, .035]]) yield* ring(o, sr, { at: .10, f: f * q, to: to * q, slide: .42, a, tau: .38 / Math.sqrt(q), rise: .10, ph: q });
  }, .25);

  sound('boom', 3, 3.1, SR, 2, .25, function* (chs, sr, r, i) {
    const s = 6000 + i * 91, both = new Float32Array(Math.round(sr * 1.8));
    yield* air(both, sr, { len: .38, f: (u) => lerp(3200, 620, Math.pow(u, .5)), q: .9, a: (u) => .34 * Math.pow(1 - u, 2), seed: s + 60 });      // the air torn open
    yield* ring(both, sr, { f: 1700, to: 420, slide: .005, a: .9, tau: .008, rise: .0004 });                                          // the crack at its front
    yield* thud(both, sr, { f: 1000, to: 240, slide: .016, a: .9, tau: .055, drive: 3.4, rise: .0008 });
    yield* thud(both, sr, { f: 280 + 30 * r(), to: 58, slide: .055, a: .85, tau: .17, drive: 3.6, rise: .0015 });                     // the body
    yield* thud(both, sr, { at: .010, f: 430, to: 122, slide: .05, a: .78, tau: .17, drive: 3.4, rise: .002 });
    for (let c = 0; c < chs.length; c++) {
      const o = chs[c], q = s + c * 7, lump = wander(q, 7), fl = wander(q + 1, 21), roll = wander(q + 2, 3.2);
      yield* air(o, sr, { len: .8, f: (u, t) => 170 + 1000 * Math.exp(-t * 9), q: 1.1, a: (u, t) => (.95 * Math.exp(-t / .07) + .28 * Math.pow(1 - u, 2)) * Math.min(1, (1 - u) * 8), seed: q + 3 });
      yield* air(o, sr, { at: .02, len: 1.5, f: (u, t) => 430 + 130 * roll(t), q: 2.2, a: (u, t) => .17 * Math.pow(1 - u, 2.2) * (.5 + .5 * fl(t)), seed: q + 4 });      // flame
      yield* air(o, sr, { at: .10, len: 2.95, f: (u, t) => 138 + 50 * roll(t) - 40 * u, q: 1.7, a: (u, t) => .25 * Math.pow(1 - u, 1.8) * smooth(0, .05, u) * (.45 + .55 * lump(t)), seed: q + 5 });      // it rolls away over the water
      yield* air(o, sr, { at: .12, len: 2.4, f: (u, t) => 310 + 90 * lump(t), q: 2.4, a: (u, t) => .11 * Math.pow(1 - u, 2) * (.4 + .6 * roll(t * 2)), seed: q + 6 });
      for (let j = 0; j < 14; j++) { const t = Math.pow(r(), 1.4); yield* ring(o, sr, { at: .08 + 1.4 * t, f: 480 + 900 * r(), a: .11 * (1 - .8 * t), tau: .004 + .003 * r(), rise: .0006 }); }
      for (let j = 0; j < both.length; j++) o[j] += both[j]; yield;
      yield* eq(o, sr, 'high', 46, .8); yield* press(o, 1.15);
    }
  }, .5);

  sound('rise', 5, .75, SR, 1, .15, function* ([o], sr, r, i) {
    const s = 7000 + i * 13;
    yield* air(o, sr, { len: .42, f: (u) => lerp(120, 330 + 60 * r(), u * u), q: 2.4, a: (u) => .5 * Math.sin(PI * Math.pow(u, .8)), seed: s });
    yield* ring(o, sr, { f: 82, to: 150, slide: .16, a: .5, tau: .11, rise: .06 });
    for (let j = 0; j < 12; j++) { const t = r(); yield* bubble(o, sr, { at: .06 + .55 * t, f: 260 + 420 * r(), a: .20 * (1 - .6 * t), up: 1.5, long: 1.6, rise: .003 }); }
  }, .1);

  sound('fire', 4, 1.9, SR, 1, .2, function* ([o], sr, r, i) {
    const s = 8000 + i * 19, beat = 12.5 + 2 * r(), jit = wander(s, 9), env = (u) => Math.pow(Math.sin(PI * Math.pow(u, .7)), 1.3), fl = (t) => { const x = .5 + .5 * Math.sin(TAU * beat * t + 1.6 * jit(t)); return .22 + .78 * x * x; }, bend = (u) => lerp(1.05, .93, smooth(.2, .9, u)), L = 1.85;
    yield* air(o, sr, { len: L, f: (u) => 165 * bend(u) + 90 * env(u), q: 1.9, a: (u, t) => .42 * env(u) * fl(t), seed: s + 1 });
    yield* air(o, sr, { len: L, f: (u) => 420 + 300 * env(u), q: 3.6, a: (u, t) => .20 * env(u) * fl(t + .012), seed: s + 2 });
    const tab = table(8, (n) => 1 / Math.pow(n, 1.1), 5);
    for (const [c, a] of [[1300, .26], [1800, .20]]) yield* voice(o, sr, { tab, len: L, f: (t) => TONIC * cents(c) * bend(t / L), a: (t) => a * env(t / L) * (.35 + .65 * fl(t)) });
    yield* eq(o, sr, 'low', 1300, .7);
  }, .2);

  const OUT = 1.05;                                           // the second of the buffer in which it breaks through. The game's clock stands still for a moment at every cut, so it is often late: until then the fire stays where it is, right under the face
  const coalDeep = table(6, (n) => Math.pow(n, -2.4), 5), coal = table(8, (n) => 1 / Math.pow(n, 1.1), 5);
  sound('glow', 4, 1.6, LR, 1, .2, function* ([o], sr, r, i) {
    const s = 8200 + i * 23, L = 1.58, jit = wander(s, 7), lump = wander(s + 9, 4), k = (t) => Math.min(1, t / OUT), slow = 3 + 1.5 * r(), quick = 11.5 + 2 * r(), turn = (t) => (t < OUT ? slow * t + (quick - slow) * t * t / (2 * OUT) : (slow + quick) * OUT / 2 + quick * (t - OUT));
    const swell = (t) => (.05 + .95 * Math.pow(clamp(t / (OUT - .10), 0, 1), 1.9)) * smooth(0, .14, t) * (1 - .40 * smooth(OUT - .10, OUT - .01, t)) * (1 - smooth(OUT + .24, L, t)), fl = (t) => { const x = .5 + .5 * Math.sin(TAU * turn(t) + 1.3 * jit(t)); return (.60 + .40 * x * x) * (.7 + .3 * lump(t)); };
    yield* air(o, sr, { len: L, f: (u, t) => lerp(105, 215, Math.pow(k(t), 1.4)), q: 1.4, a: (u, t) => .25 * swell(t) * fl(t), seed: s + 1 });
    yield* air(o, sr, { len: L, f: (u, t) => lerp(220, 640, Math.pow(k(t), 1.8)), q: 1.7, a: (u, t) => .19 * swell(t) * lerp(.4, 1, k(t)) * fl(t + .012), seed: s + 2 });
    for (const [c, a, rub, ph] of [[1300, .13, 0, 0], [1300, .10, 1, .37], [1800, .11, 0, .61]]) yield* voice(o, sr, { tab: coalDeep, tab2: coal, len: L, ph, f: (t) => TONIC * cents(c + lerp(-190, 84, Math.pow(k(t), 1.5)) + 9 * jit(t * .6)) + rub * lerp(1.6, 7, k(t)), a: (t) => a * swell(t) * (.45 + .55 * fl(t)), m: (t) => Math.pow(k(t), 1.4) });
    for (let j = 0; j < 58; j++) { const t = Math.pow((j + r()) / 58, .6) * 1.12, b = r(), f = lerp(200, 430, t * t) * Math.pow(2, 1.7 * (r() - .35)); yield* bubble(o, sr, { at: .06 + (OUT - .06) * t, f, a: (.02 + .13 * t * t) * (.12 + b * b * b) * Math.pow(350 / f, .3), up: 1.3 + .7 * r(), long: 1.4, rise: .0025 }); }
    for (let j = 0; j < 60; j++) { const t = Math.pow((j + r()) / 60, .55) * 1.12, b = r(), f = lerp(820, 1350, Math.min(1, t)) * Math.pow(2, .9 * (r() - .4)); yield* bubble(o, sr, { at: .08 + (OUT - .08) * t, f, a: (.05 + .12 * t) * (.2 + b * b), up: 1.2 + .3 * r(), long: 1.6, rise: .0012 }); }      // the small ones, which are heard through everything
    yield* ring(o, sr, { at: OUT - .28, f: 78, to: 160, slide: .24, a: .16, tau: .040, rise: .21 });
  }, .08);
  sound('burn', 3, .92, LR, 1, .2, function* ([o], sr, r, i) {
    const s = 8300 + i * 23, L = .90, beat = 12 + 2 * r(), jit = wander(s, 9), swell = (t) => Math.pow(smooth(0, .58, t), 1.4) * (1 - smooth(.60, L, t)), fl = (t) => { const x = .5 + .5 * Math.sin(TAU * beat * t + 1.7 * jit(t)); return .24 + .76 * x * x; };
    yield* air(o, sr, { len: L, f: (u) => lerp(150, 250, u), q: 1.8, a: (u, t) => .42 * swell(t) * fl(t), seed: s + 1 }); yield* air(o, sr, { len: L, f: (u) => lerp(430, 720, u), q: 2.6, a: (u, t) => .22 * swell(t) * fl(t + .012), seed: s + 2 });
    for (const [c, a] of [[1300, .10], [1800, .08]]) yield* voice(o, sr, { tab: coal, len: L, f: (t) => TONIC * cents(c) * lerp(.97, 1.05, t / L), a: (t) => a * swell(t) * (.4 + .6 * fl(t)) });
    for (let j = 0; j < 12; j++) { const t = Math.sqrt((j + r()) / 12); yield* ring(o, sr, { at: .06 + .64 * t, f: 900 + 1300 * r(), a: (.10 + .22 * t) * (.4 + r()), tau: .003 + .003 * r(), rise: .0005 }); }
  }, .1);
  sound('surface', 5, .62, SR, 1, .1, function* ([o], sr, r, i) {
    const s = 8400 + i * 29, tear = .004 + .006 * r(), on = tear + .010 + .008 * r(), sput = wander(s, 60), jit = wander(s + 1, 9), beat = 12 + 3 * r(), pitch = .85 + .3 * r(), fl = (t) => { const x = .5 + .5 * Math.sin(TAU * beat * t + 1.2 + 1.5 * jit(t)); return .40 + .60 * x * x; };
    for (const [at, a] of [[0, .6], [tear, 1]]) {
      const q = s + 2 + (at ? 10 : 0); yield* air(o, sr, { at, len: .040, f: (u) => lerp(3600, 1700, Math.sqrt(u)) * pitch, q: .6, a: (u) => 1.9 * a * Math.pow(1 - u, 5), seed: q }); yield* air(o, sr, { at, len: .070, f: (u) => lerp(1150, 620, u) * pitch, q: 1.1, a: (u) => 2.0 * a * Math.pow(1 - u, 4.5), seed: q + 1 });
      yield* thud(o, sr, { at, f: 460 * pitch, to: 260, slide: .010, a: .55 * a, tau: .011, drive: 2.4, rise: .0007 });
    }
    for (const [d, q] of [[.014, 1], [.036, 1.5]]) yield* bubble(o, sr, { at: tear + d * (.8 + .5 * r()), f: (380 + 160 * r()) * q, a: .24 / q, up: 1.6, long: 1.1, rise: .003 });      // the hole it has torn shuts behind it
    const roar = (t) => smooth(0, .045, t) * Math.exp(-Math.max(0, t - .04) / .12) * (1 - smooth(.42, .57, t));
    yield* thud(o, sr, { at: on, f: 240 + 40 * r(), to: 96, slide: .05, a: .30, tau: .060, drive: 1.3, rise: .032 });                  // the breath the fire takes
    yield* air(o, sr, { at: on, len: .58, f: (u, t) => 230 + 780 * smooth(0, .055, t) * Math.exp(-t / .13), q: 1.2, a: (u, t) => 1.0 * roar(t) * fl(t), seed: s + 5 });
    yield* air(o, sr, { at: on, len: .58, f: (u, t) => 470 + 200 * jit(t * .7), q: 2.4, a: (u, t) => .26 * roar(t) * fl(t + .012), seed: s + 6 });
    for (const [c, a] of [[1300, .085], [1800, .070]]) yield* voice(o, sr, { tab: coal, at: on, len: .58, f: () => TONIC * cents(c + 84), a: (t) => a * roar(t) * (.4 + .6 * fl(t)) });
    yield* air(o, sr, { at: tear + .014, len: .26, f: (u) => lerp(3000, 4800, u), q: .9, a: (u, t) => .50 * smooth(0, .030, t) * Math.exp(-t / .055) * (1 - u) * (.55 + .45 * sput(t)), seed: s + 4 });      // steam
    for (let j = 0; j < 9; j++) { const t = (j + r()) / 9; yield* ring(o, sr, { at: .07 + .36 * Math.pow(t, 1.2), f: 1100 + 2100 * r(), a: .46 * (1 - .7 * t) * (.3 + r()), tau: .002 + .003 * r(), rise: .0004 }); }
    yield* eq(o, sr, 'high', 60, .7); yield* press(o, .3);      // (no needle at its front, or the limiter would take a near one's nearness away with it)
  }, .12);

  const stone = function* (o, sr, r, m) { for (const [q, a, t] of [[1, 1, 1], [1.503, .34, .6], [2.756, .30, .36], [4.07, .16, .22], [5.40, .08, .13]]) yield* ring(o, sr, { at: m.at, f: m.f * q, a: m.a * a, tau: m.tau * t, rise: .0015, ph: r() * TAU }); };
  sound('hint', 2, 1.6, LR, 1, .15, function* ([o], sr, r, i) { yield* stone(o, sr, r, { at: 0, f: note(3, 3), a: .5, tau: .34 }); yield* stone(o, sr, r, { at: .22, f: note([5, 2][i], 3), a: .42, tau: .42 }); }, .3);
  sound('ui', 3, .24, SR, 1, .08, function* ([o], sr, r, i) { yield* stone(o, sr, r, { at: 0, f: 392 + 30 * i, a: .4, tau: .030 }); yield* thud(o, sr, { f: 300, to: 150, slide: .012, a: .5, tau: .026, drive: 1.4 }); }, .05);

  const throat = table(12, (n) => Math.pow(n, -1.25), 9);
  function* hum(chs, sr, r, m) {
    let j = 0;
    for (const part of m.parts) for (let v = 0; v < 2; v++, j++) {                                          // part: cents over G sharp 3 at the beginning, in the middle, at the end; level. Two people to a part, left and right
      const s = Math.floor(r() * 1e6), dr = wander(s, .45), sp = 4.6 + 1.0 * r(), ph = r() * TAU, late = r() * 1.1, o = chs[(j + (j >> 1)) % chs.length], L = m.len;
      yield* voice(o, sr, { tab: throat, len: L, ph: r(), f: (t) => TONIC * 4 * cents(lerp(lerp(part[0], part[1], smooth(L * .18, L * .48, t)), part[2], smooth(L * .55, L * .88, t)) + 11 * dr(t) + 10 * smooth(1, 4, t) * Math.sin(TAU * sp * t + ph)), a: (t) => part[3] * .3 * smooth(late, late + L * .32, t) * (1 - smooth(L * .62, L - .1, t)) * (1 + .12 * dr(t * 2 + 9)) });
    }
    for (const o of chs) { yield* eq(o, sr, 'peak', 290, 2, 7); yield* eq(o, sr, 'peak', 860, 4, 5); yield* eq(o, sr, 'low', 1150, .7); yield* eq(o, sr, 'low', 1500, .6); }
  }
  sound('hum', 3, 14, LR, 2, .4, function* (chs, sr, r, i) {
    yield* hum(chs, sr, r, { len: 13.9, parts: [
      [[-498, -498, -498, .9], [702, 800, 702, .55], [-498, -400, -498, .8]],        // a fifth; one voice leans half a tone out of it and comes back
      [[0, 0, -200, .8], [-702, -600, -702, 1], [498, 498, 498, .5]],                // the lower one climbs to the tritone
      [[-900, -900, -900, .8], [-200, -100, 0, .7], [300, 300, 300, .5]] ][i] });
  }, .5);

  sound('breath', 3, 7.6, LR, 1, .5, function* ([o], sr, r, i) {
    const s = 9200 + i * 21, inn = [2.3, 2.7, 1.9][i], wait = [.55, .35, .9][i], out = [4.1, 4.4, 4.5][i], from = inn + wait, w = wander(s, 1.6), W = wander(s + 1, 7), end = (u) => smooth(0, .07, u) * Math.pow(1 - u, 1.35), swell = (u) => Math.pow(smooth(0, .86, u), 1.6) * (1 - smooth(.90, 1, u));
    yield* air(o, sr, { len: inn, f: (u, t) => lerp(330, 560, u) + 30 * w(t), q: 4, a: (u, t) => .34 * swell(u) * (1 + .15 * W(t)), seed: s + 2 }); yield* air(o, sr, { len: inn, f: (u) => lerp(900, 1320, u), q: 6, a: (u) => .10 * swell(u), seed: s + 3 });
    let ph = 0, last = 0; const push = (t) => { ph += (t - last) * lerp(23, 9, clamp(t / out, 0, 1)) * (1 + .25 * W(t * 1.3)); last = t; const x = ph - Math.floor(ph); return Math.exp(-x * 4.5); }, gate = new Float32Array(Math.ceil(out * 500) + 2); for (let j = 0; j < gate.length; j++) gate[j] = push(j / 500);
    const rattle = (t, u) => lerp(1, .22 + 1.15 * gate[Math.min(gate.length - 1, (t * 500) | 0)], smooth(.12, .55, u));
    yield* air(o, sr, { at: from, len: out, f: (u, t) => lerp(520, 215, Math.pow(u, .7)) + 25 * w(t), q: 3.4, a: (u, t) => .50 * end(u) * rattle(t, u), seed: s + 4 }); yield* air(o, sr, { at: from, len: out * .8, f: (u) => lerp(1020, 640, u), q: 5, a: (u, t) => .14 * end(u) * rattle(t, u), seed: s + 5 });
    yield* voice(o, sr, { tab: hornDark, at: from + .15, len: out - .2, f: (t) => TONIC * 1.5 * cents(-260 * t / out + 40 * w(t)), a: (t) => .16 * end(t / out) * rattle(t, t / out) }); yield* eq(o, sr, 'low', 1500, .7);
  }, .5);
  sound('knock', 4, .5, LR, 1, .05, function* ([o], sr, r, i) {
    const f = [505, 468, 492, 520][i]; yield* thud(o, sr, { f: f * 1.5, to: f * .62, slide: .006, a: .30, tau: .020, drive: 1.5, rise: .001 });
    for (const [q, a, t] of [[1, 1, .050], [1.012, .4, .044], [2.41, .34, .022], [3.9, .14, .010]]) yield* ring(o, sr, { f: f * q * 1.02, to: f * q, slide: .02, a: a * .5, tau: t, rise: .0012, ph: r() * TAU });
  }, .1);

  sound('bell', 2, 6.5, LR, 2, .4, function* (chs, sr, r, i) {
    const f = note(0, 3), T = [2.5, 1.7][i];
    for (const [q, a, t] of [[.5, .30, 1.2], [1, .80, 1], [1.0022, .42, .95], [THIRD, .22, .7], [2.0, .26, .55], [2 * THIRD, .30, .42], [2.99, .20, .3], [4.16, .13, .17], [5.42, .07, .10], [6.77, .035, .06]])
      for (const o of chs) yield* ring(o, sr, { f: f * q * (1 + (r() - .5) * .0012), a: a * (.8 + .4 * r()), tau: T * t, rise: .003, ph: r() * TAU });
  }, 1);
  sound('rim', 2, 9.5, LR, 2, .4, function* (chs, sr, r, i) {
    const f = note([0, 3][i], 3), w = wander(90 + i, .5), env = (t) => Math.pow(smooth(0, 4.2, t), 1.5) * (1 - smooth(4.6, 9.4, t)), T = table(1, () => 1);
    for (const [q, a] of [[1, .7], [1.0016, .45], [2.71, .13], [2.716, .09], [5.15, .02]]) for (const o of chs) { const g = .8 + .4 * r(); yield* voice(o, sr, { tab: T, len: 9.45, ph: r(), f: () => f * q, a: (t) => a * g * env(t) * (1 + .15 * w(t)) }); }
  }, .5);
  const thin = table(8, (n) => Math.pow(n, -1.15), 21);
  sound('cold', 3, 11.5, LR, 2, .4, function* (chs, sr, r, i) {
    const L = 11.4, all = [[[702, 702, 702, 1], [702, 802, 802, .85], [0, 0, 0, .40]], [[1200, 1200, 1200, .7], [1200, 1300, 1200, .65], [498, 498, 498, .7]], [[498, 498, 600, .9], [702, 702, 702, .8], [0, -100, -100, .5]]][i];      // cents over G sharp 4 at the beginning, in the middle, at the end; level
    const env = (t) => Math.pow(smooth(0, L * .42, t), 1.3) * (1 - smooth(L * .64, L - .05, t));
    for (let v = 0; v < all.length; v++) for (let c = 0; c < 2; c++) {
      const p = all[v], s = Math.floor(r() * 1e6), dr = wander(s, .6), jit = wander(s + 1, 5), rate = 8.4 + 1.6 * r(), g = c === (v & 1) ? 1 : .45, bow = (t) => { const x = Math.sin(PI * rate * t + 1.1 * jit(t)); return .46 + .54 * x * x; };
      yield* voice(chs[c], sr, { tab: thin, len: L, ph: r(), f: (t) => TONIC * 8 * cents(lerp(lerp(p[0], p[1], smooth(L * .20, L * .52, t)), p[2], smooth(L * .60, L * .85, t)) + 6 * dr(t)), a: (t) => .3 * g * p[3] * env(t) * bow(t) });
      if (!v) yield* air(chs[c], sr, { len: L, f: (u, t) => 1250 + 160 * dr(t), q: 5, a: (u, t) => .022 * env(t) * bow(t), seed: s + 2 });
    }
    for (const o of chs) { yield* eq(o, sr, 'peak', 1250, 2, 4); yield* eq(o, sr, 'low', 2400, .6); }
  }, .5);
  sound('drop', 6, .5, LR, 1, .05, function* ([o], sr, r, i) {
    const f = [560, 700, 610, 860, 760, 520][i];
    yield* bubble(o, sr, { at: .004, f: f * .8, a: .5, up: 1.75, long: 3.2, rise: .002 }); if (i % 2) yield* bubble(o, sr, { at: .085 + .05 * r(), f: f * 1.22, a: .22, up: 1.4, long: 3, rise: .002 });
    yield* ring(o, sr, { f: 210, to: 150, slide: .02, a: .16, tau: .03, rise: .003 });
  }, .1);
  sound('pedal', 3, 12.5, LR, 1, .4, function* ([o], sr, r, i) { yield* phrase(o, sr, r, { notes: [[0, [0, -1, -2][i], 12.4, 1]], oct: 1, beat: 1 }); yield* eq(o, sr, 'low', 700, .7); }, .5);
  sound('gong', 2, 9, LR, 2, .4, function* (chs, sr, r) { yield* gong(chs, sr, r, { f: TONIC, a: .5, tau: 3.0, count: 44, bloom: .55, top: 1500, root: .45 }); }, 1.5);
  sound('chug', 4, .62, LR, 1, .1, function* ([o], sr, r, i) {
    const f = note(0, 1) * (1 + .004 * (r() - .5)), g = (t) => smooth(0, .018, t) * Math.exp(-t / .17), w = wander(600 + i, 30);
    yield* voice(o, sr, { tab: bowDark, tab2: bowFull, len: .6, f: (t) => f * (1 + .035 * Math.exp(-t / .02)), a: (t) => .6 * g(t) * (1 + .1 * w(t)), m: (t) => .9 * Math.exp(-t / .12) });
    yield* voice(o, sr, { tab: bowDark, len: .6, f: () => f * .5012, a: (t) => .35 * g(t), ph: .2 });
    yield* air(o, sr, { len: .1, f: 480, q: 3, a: (u) => .05 * (1 - u) * (1 - u), seed: 9000 + i });
    yield* eq(o, sr, 'peak', 400, 2.5, 6); yield* eq(o, sr, 'peak', 760, 3, 5); yield* eq(o, sr, 'low', 1300, .7);
  }, .1);

  sound('drone', 1, 20, LR, 2, .4, function* (chs, sr, r) {
    const L = 20, n = chs[0].length, q = 4, m = n / q, whole = (f) => Math.round(f * L) / L, low = new Float32Array(m + 4);          // worked out at a quarter of the rate, then drawn fine: there is nothing above 850 Hz in it
    const lines = []; const put = (f, wide, count, a, breath) => { for (let j = 0; j < count; j++) lines.push([whole(f + wide * (2 * (j + .5 + .6 * (r() - .5)) / count - 1)), a * (.6 + .8 * r()) / Math.sqrt(count), breath]); };
    [[1, .54, .2], [2, .64, .25], [3, .48, .35], [4, .46, .35], [5, .04, .9], [6, .46, .4], [7, .05, 1], [8, .42, .45], [9, .06, 1], [12, .26, .6], [16, .12, .8]].forEach(([h, a, b]) => put(TONIC * h, .10 + .012 * h, 3, a, b));
    [[156, .10], [233, .08], [311, .10], [415, .06]].forEach(([f, a]) => put(f, 5, 14, a, 1));                                      // the air of the vault, breathing with it
    for (const o of chs) {
      low.fill(0);
      for (const [f, a, b] of lines) {
        const w = TAU * f * q / sr, cw = Math.cos(w), sw = Math.sin(w), p = r() * TAU; let c = Math.cos(p), s = Math.sin(p);
        const v = TAU * 2 / m, cv = Math.cos(v), sv = Math.sin(v); let e = 1, g = 0;                                                   // the breath: two slow turns
        for (let i = 0; i < m; i++) { const x = .5 - .5 * e; low[i] += a * s * (1 - b + b * x * x * 1.5); const c1 = c * cw - s * sw; s = c * sw + s * cw; c = c1; const e1 = e * cv - g * sv; g = e * sv + g * cv; e = e1; if ((i & 8191) === 8191) yield; }
        yield;
      }
      for (let i = 0; i < 4; i++) low[m + i] = low[i];
      for (let i = 0; i < m; i++) { const a = low[(i + m - 1) % m], b = low[i], c = low[i + 1], d = low[i + 2]; for (let j = 0; j < q; j++) { const x = j / q; o[i * q + j] = b + .5 * x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a))); } if ((i & 8191) === 8191) yield; }
    }
  }, -1);
  sound('throat', 1, K.beat * 10, LR, 1, .4, function* ([o], sr, r) {
    const L = o.length / sr, f = Math.round(TONIC * L) / L, two = new Float32Array(o.length * 2), pulse = table(40, (n) => Math.exp(-n / 26), 3), h = K.beat / 2;
    const lean = (t) => { const x = ((t / h) % 10 + 10) % 10, u = x < 3 ? x / 3 : x < 6 ? (x - 3) / 3 : x < 8 ? (x - 6) / 2 : (x - 8) / 2; return (.30 + .70 * smooth(0, .10, u) * (1 - .8 * smooth(.25, 1, u))); };
    yield* voice(two, sr, { tab: pulse, len: 2 * L, f: () => f, a: (t) => .5 * lean(t) });
    yield* eq(two, sr, 'low', 420, .7);
    const row = [6, 6, 7, 6, 8, 7, 6, 5, 6, 9, 8, 7, 6, 7, 6, 5, 4, 5, 6, 6], sing = new Float32Array(o.length * 2);
    const which = (t) => { const x = ((t / h) % 20 + 20) % 20, i = Math.floor(x); return lerp(row[(i + 19) % 20], row[i], smooth(0, .35, x - i)); };
    yield* voice(sing, sr, { tab: pulse, len: 2 * L, f: () => f, a: (t) => .5 * (.4 + .6 * lean(t)) });
    let b1 = 0, b2 = 0, c1 = 0, c2 = 0; const q = 16;
    for (let i = 0; i < sing.length;) {
      for (const stop = Math.min(sing.length, i + 4096); i < stop;) {
        const e = Math.min(stop, i + 32), g = Math.tan(PI * which(e / sr) * f / sr), k = 1 / q, h1 = 1 / (1 + g * (g + k)), h2 = g * h1, h3 = g * h2;
        for (; i < e; i++) { let v = sing[i] - b2, y = h1 * b1 + h2 * v, z = b2 + h2 * b1 + h3 * v; b1 = 2 * y - b1; b2 = 2 * z - b2; v = k * y - c2; y = h1 * c1 + h2 * v; z = c2 + h2 * c1 + h3 * v; c1 = 2 * y - c1; c2 = 2 * z - c2; two[i] += 2.2 * k * y; }
      }
      yield;
    }
    for (let i = 0; i < o.length; i++) o[i] = two[o.length + i];                                                                       // the second time round, when the resonances have settled: from here the end meets the beginning
  }, -1);

  sound('clearBow', 1, 4.4, LR, 1, .4, function* ([o], sr, r) { yield* phrase(o, sr, r, { notes: [[0, -2, .55, .7], [.55, 0, .6, .85, .14], [1.15, 1, .75, .95, .16], [1.9, 0, .55, .85, .20, 100], [2.45, 0, 2.3, .95, .34]], oct: 2, beat: 1 }); }, .3);
  sound('finalBow', 1, 7.6, LR, 1, .4, function* ([o], sr, r) { yield* phrase(o, sr, r, { notes: [[0, 3, .8, .8], [.8, 4, 1.0, 1, .16], [1.8, 5, 1.2, 1, .20], [3.0, 3, .6, .85, .12], [3.6, 2, .6, .85, .12], [4.2, 0, 3.3, .9, .26]], oct: 2, beat: 1 }); }, .3);
  sound('overBow', 1, 4.8, LR, 1, .4, function* ([o], sr, r) { yield* phrase(o, sr, r, { notes: [[0, 1, .7, 1], [.7, 0, .8, .9, .20], [1.5, -1, .8, .85, .24], [2.3, -2, 2.4, .9, .40]], oct: 2, beat: 1, fall: 260 }); }, .3);
  sound('open', 1, 7.5, LR, 2, .4, function* (chs, sr, r) { yield* hum(chs, sr, r, { len: 7.4, parts: [[-1200, -1200, -1200, 1], [-498, -498, -498, .9], [0, 0, 0, .7], [702, 702, 702, .4]] }); }, .5);
  sound('ignite', 1, 2.7, SR, 2, .2, function* (chs, sr, r) {
    const hit = .16;
    for (let c = 0; c < 2; c++) {
      const o = chs[c], q = 9500 + c, fl = wander(q, 16), ro = wander(q + 5, 4);
      yield* air(o, sr, { len: hit + .03, f: (u) => lerp(150, 520, u * u), q: 2, a: (u) => .5 * u * u * u * (1 - smooth(.9, 1, u)), seed: q + 1 });
      yield* thud(o, sr, { at: hit, f: 230, to: 58, slide: .06, a: .75, tau: .24, drive: 2.6, rise: .003 });
      yield* thud(o, sr, { at: hit, f: 640, to: 230, slide: .02, a: .4, tau: .05, drive: 2, rise: .002 });
      yield* air(o, sr, { at: hit, len: 2.4, f: (u, t) => 190 + 330 * Math.exp(-u * 5) + 40 * ro(t), q: 1.5, a: (u, t) => .50 * Math.pow(1 - u, 2.2) * (.6 + .4 * fl(t)), seed: q + 2 });
      yield* air(o, sr, { at: hit, len: 1.9, f: (u, t) => 560 + 160 * ro(t), q: 3, a: (u, t) => .15 * Math.pow(1 - u, 2) * (.5 + .5 * fl(t * 1.3)), seed: q + 3 });
      yield* press(o, 1.3);
    }
  }, .5);

  const room = { sr: 48000, chs: [], ok: false };
  work.push({ name: 'room', gen: function* () {
    const sr = room.sr, n = Math.round(3.7 * sr);
    for (let c = 0; c < 2; c++) {
      const r = rng(31 + c), o = new Float32Array(n), first = [.019, .031, .043, .058, .071, .089, .107]; let a = 0, b = 0, e2 = 0;
      for (let i = 0; i < n;) {
        for (const e = Math.min(n, i + 2048); i < e; i++) {
          const t = i / sr, open = 1 - Math.exp(-TAU * (420 + 3000 * Math.exp(-t * 2.4)) / sr), v = r() < .15 + 6 * t ? (r() * 2 - 1) : 0;      // sparse at first, then closed
          a += (v - a) * open; b += (a - b) * open; o[i] = b * smooth(.012, .10, t) * Math.exp(-t * 6.91 / 3.5) * (1 - smooth(3.3, 3.7, t)) / Math.sqrt(open);
        }
        yield;
      }
      for (const t of first) { const at = Math.round((t * (1 + .13 * (r() - .5))) * sr), g = .9 * Math.exp(-t * 9) * (r() < .5 ? -1 : 1); for (let j = 0; j < 90; j++) o[at + j] += g * (.5 - .5 * Math.cos(TAU * j / 90)) * .16; }
      yield* eq(o, sr, 'high', 110, .6);
      for (let i = 0; i < n; i++) e2 += o[i] * o[i]; const g = .19 / Math.sqrt(e2);      // all its strength lies below 1 kHz: this makes it as loud there as what is sent into it
      for (let i = 0; i < n; i++) o[i] *= g; room.chs[c] = o; yield;
    }
    room.ok = true;
  } });

  const FIRST = ['cut', 'drip', 'room', 'ignite', 'multi', 'toneLow', 'gong', 'swing', 'toneHigh', 'boom', 'drone', 'drum', 'drumSoft', 'throat', 'breath', 'miss', 'fire', 'pedal', 'bow5', 'bell', 'rise', 'glow', 'surface', 'burn', 'ui', 'cold', 'combo', 'lone0', 'knock', 'drop', 'hint', 'bow6', 'flame', 'sink', 'clearBow', 'blaze', 'horn', 'rim', 'bow1'], turnOf = (w) => { const i = FIRST.indexOf(w.name); return i < 0 ? 99 : i; };
  const EARLY = [11, 5, 1, 8, 6, 3, 9, 4], THEN = FIRST.indexOf('gong') * 1000 + 500;
  work.forEach((w, i) => { const e = w.name === 'cut' ? EARLY.indexOf(w.i) : -1; w.at = w.name === 'room' ? 3.5 : w.name !== 'cut' ? turnOf(w) * 1000 + i : e < 0 ? THEN + i : e; }); work.sort((a, b) => a.at - b.at);
  const state = (SFX.state = { done: 0, all: work.length, busy: 0, longest: 0 });
  let maker = null, waiting = [];
  function* build() {
    for (const w of work) {
      if (w.gen) yield* w.gen();
      else {
        const b = maker.createBuffer(w.ch, Math.round(w.secs * w.sr), w.sr), chs = []; for (let c = 0; c < w.ch; c++) chs.push(b.getChannelData(c)); let seed = 17 + w.i * 101; for (const c of w.name) seed = (seed * 31 + c.charCodeAt(0)) | 0;
        yield* w.make(chs, w.sr, rng(seed), w.i);
        if (w.fade < 0) { let s = 0; for (const o of chs) for (let i = 0; i < o.length; i++) s += o[i] * o[i]; const g = .1 / Math.sqrt(s / chs[0].length / chs.length); yield; for (const o of chs) { for (let i = 0; i < o.length; i++) o[i] *= g; yield; } }      // an endless one: no fade at its ends
        else yield* even(chs, w.sr, w.win, w.fade);
        bank[w.name][w.i] = b;
      }
      state.done++; if (ctx && (owed || !live)) wake(); yield;
    }
  }
  function start() {
    if (!AC || !OC) return;
    try { maker = new OC(1, 1, SR); } catch (e) { return; }                                                // makes buffers before there is a gesture, and without a complaint of the browser
    const g = build();
    (function go() {
      const t0 = performance.now(); let t = t0, end = false;
      do { end = g.next().done; t = performance.now(); } while (!end && t - t0 < K.slice);
      state.busy += t - t0; state.longest = Math.max(state.longest, t - t0);
      if (end) { work.length = 0; waiting.splice(0).forEach((f) => f()); wake(); } else setTimeout(go, 3);
    })();
  }

  const up = (k, a, b) => smooth(a, b, k), LAYERS = {
    drone: { g: (k) => -10.5 - 1.5 * k, dry: 1, wet: .15 },
    pedal: { g: (k) => -13 + 4 * k, dry: .8, wet: .5 },
    breath: { g: (k) => -7 - 2 * k, dry: .55, wet: .8 },
    lone: { g: (k) => -9.5 + 2 * k, dry: .20, wet: 1.05 },
    knock: { g: (k) => -3.5 - 1 * k, dry: .24, wet: 1.2 },
    horn: { g: (k) => -60 + 50 * up(k, .5, .75), dry: .35, wet: .9 },
    cold: { g: (k) => -6.5 + 1.5 * k, dry: .45, wet: .9 },
    bell: { g: (k) => -6.5 + 1 * k, dry: .35, wet: .95 },
    rim: { g: (k) => -11.5 + 2 * k, dry: .35, wet: .9 },
    drop: { g: (k) => -2 - 3 * k, dry: .35, wet: 1.1 },
    tune: { g: (k) => -4.5 + 1.2 * k, dry: (k) => .40 + .40 * k, wet: .8 },
    hum: { g: (k) => -60 + 52.5 * up(k, 0, .35) + 3 * k, dry: .5, wet: .9 },
    drum: { g: (k) => -4.5 + 4 * k, dry: (k) => .25 + .75 * k, wet: (k) => 1.1 - .4 * k },
    gong: { g: (k) => -13 + 5 * k, dry: .5, wet: .7 },
    throat: { g: (k) => -60 + 46 * up(k, .40, .72) + 4 * up(k, .6, 1), dry: .9, wet: .3 },
    chug: { g: (k) => -60 + 52 * up(k, .42, .7) + 5 * up(k, .7, 1), dry: .8, wet: .4 },
  };
  const val = (x, k) => (typeof x === 'function' ? x(k) : x);
  function rig(ctx, chance) {
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, R = { ctx, chance, last: {}, tune: null, cutAt: -9, deep: { db: 0, until: -9 }, worn: 0, wornAt: 0, wet: [], at: {}, big: [], run: 0, chain: 0 };
    R.gate = G(1, ctx.destination);
    const n = 2048, curve = new Float32Array(n + 1), lid = ctx.createWaveShaper(); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * 2, a = Math.abs(x), y = a < .72 ? a : .72 + .22 * Math.tanh((a - .72) / .22); curve[i] = x < 0 ? -y : y; } lid.curve = curve; lid.connect(R.gate);
    const half = G(.5, lid), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = .002; lim.connect(half);
    const awake = ctx.createBuffer(1, 4096, ctx.sampleRate), doze = ctx.createBufferSource(); awake.getChannelData(0).fill(1e-5); doze.buffer = awake; doze.loop = true; doze.connect(lim); doze.start(0);
    lim.release.value = .005; lim.release.setValueAtTime(.005, ctx.currentTime); lim.release.setValueAtTime(.16, ctx.currentTime + .05);      // so it is open after a twentieth of a second
    const low = ctx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 32; low.Q.value = .6; low.connect(lim);
    R.sum = G(1.1, low);                                                                                    // the limiter lifts everything by a fixed amount; this takes it back
    const conv = ctx.createConvolver(), L = Math.round(room.chs[0].length * ctx.sampleRate / room.sr), ir = ctx.createBuffer(2, L, ctx.sampleRate), q = room.sr / ctx.sampleRate, lift = Math.sqrt(q) * .95;
    for (let c = 0; c < 2; c++) { const o = ir.getChannelData(c), s = room.chs[c]; for (let i = 0; i < L; i++) { const x = i * q, j = x | 0; o[i] = lift * (s[j] + ((s[j + 1] || 0) - s[j]) * (x - j)); } }
    conv.normalize = false; conv.buffer = ir; conv.connect(R.sum); R.room = conv;
    const thin = ctx.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 210; thin.Q.value = .6; thin.connect(conv);
    R.near = G(1, R.sum); R.near.connect(G(.11, thin)); R.mid = G(1, R.sum); R.mid.connect(G(.42, thin)); R.far = G(.7, R.sum); R.far.connect(G(1.3, thin));
    R.dry = G(1, R.sum); R.hall = G(1, thin); R.late = ctx.createDelay(.1); R.late.delayTime.value = K.far.late; R.late.connect(R.hall);
    R.side = G(1); R.side.channelCount = 2; R.side.channelCountMode = 'explicit'; const two = ctx.createChannelSplitter(2), one = ctx.createChannelMerger(2), diff = G(1), neg = G(-1); R.wide = G(1, R.sum); R.side.connect(two); const l = G(.5, diff), r = G(-.5, diff); two.connect(l, 0); two.connect(r, 1); diff.connect(one, 0, 0); diff.connect(neg); neg.connect(one, 0, 1); one.connect(R.wide);
    R.duck = G(1, R.sum); R.send = G(1, conv); R.bed = {};
    R.k = { from: 0, to: 0, at: 0 }; R.lamps = [];
    for (const name in LAYERS) { const l = LAYERS[name], g = G(0); g.connect(R.bed[name + '.dry'] = G(val(l.dry, 0), R.duck)); g.connect(R.bed[name + '.wet'] = G(val(l.wet, 0), R.send)); R.bed[name] = g; }
    return R;
  }
  const moodAt = (R, t) => R.k.to + (R.k.from - R.k.to) * Math.exp(-Math.max(0, t - R.k.at) / K.drift);
  function setMood(R, k, t, tau) {
    R.k = { from: tau === 0 ? k : moodAt(R, t), to: k, at: t };
    const go = (p, v) => { p.cancelScheduledValues(t); if (tau === 0) p.setValueAtTime(v, t); else p.setTargetAtTime(v, t, K.drift); };
    for (const name in LAYERS) { const l = LAYERS[name]; go(R.bed[name].gain, dB(l.g(k) + K.music + K.calm * (1 - k))); if (typeof l.dry === 'function') go(R.bed[name + '.dry'].gain, l.dry(k)); if (typeof l.wet === 'function') go(R.bed[name + '.wet'].gain, l.wet(k)); }
  }
  const ROAM = [2, 0, 1, 3, 1, 2, 0, 3, 2, 1, 0];
  function pick(R, name) { const b = bank[name], n = b ? b.length : 0; if (!n) return null; let i = Math.floor(R.chance() * n); if (n > 1 && i === R.last[name]) i = (i + 1 + Math.floor(R.chance() * (n - 1))) % n; R.last[name] = i; return b[i]; }
  function play(R, buf, t, db, rate, x, to, skip) {
    if (!buf) return null;
    const c = R.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; if (rate && rate !== 1) s.playbackRate.value = rate; g.gain.value = dB(db); s.connect(g);
    if (x && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(x, -1, 1); if (buf.numberOfChannels === 1) g.gain.value *= Math.SQRT2; g.connect(p); p.connect(to); } else g.connect(to);      // (the panner takes 3 dB from a single channel; without this a sound off the middle would be softer than one in it)
    s.start(t, skip || 0); return g;
  }
  const deep = (z) => clamp(num(z, 0), -1, 1);
  function spot(R, z, hall) {
    const c = R.ctx, f = Math.max(0, -z), n = Math.max(0, z), N = K.near, F = K.far, g = c.createGain(), send = c.createGain(); let o = g; g.gain.value = dB(N.db * n + F.db * f);
    const pass = (type, hz, v) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (type === 'lowpass') b.Q.value = -2; else b.gain.value = v; o.connect(b); o = b; };
    if (f > .04) pass('lowpass', 15000 * Math.pow(F.top / 15000, Math.pow(f, .7))); if (n > .04) { pass('highshelf', 2500, N.high * n); pass('lowshelf', 300, N.low * n); }
    o.connect(R.dry); send.gain.value = f ? lerp(hall, Math.max(F.hall, 2 * hall), Math.pow(f, 1.3)) : hall * lerp(1, N.hall, n); o.connect(send); send.connect(f > .04 ? R.late : R.hall);
    if (f > .04 || n > .04) { const w = c.createGain(); w.gain.value = N.wide * n + F.wide * f; o.connect(w); w.connect(R.side); }
    return g;
  }
  function duck(R, t, db, hold, back) {
    if (t < R.deep.until && db > R.deep.db) return; R.deep = { db, until: t + hold };                       // (a small step inside a long one is not a step back up)
    const p = R.duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(dB(db), t, .012); p.setTargetAtTime(1, t + hold, back);
  }
  const about = (R, w) => 1 + w * (2 * R.chance() - 1);
  function since(R, t, name) { const s = t - (R.at[name] === undefined ? -99 : R.at[name]); R.at[name] = t; return s; }
  function wear(R, t, add) { const w = R.worn * Math.exp(-Math.max(0, t - R.wornAt) / K.worn); if (add) { R.worn = w + 1; R.wornAt = t; } return clamp((w - .4) / 4, 0, 1); }
  function soft(R, w, to) { if (w < .15) return to; const f = R.ctx.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 4000; f.gain.value = -K.dull * w; f.connect(to); return f; }
  const fire = (R) => { const c = R.run; return c < 2 ? 0 : c < 10 ? .6 * (c - 1) / 9 : Math.min(1, .6 + .4 * (c - 10) / 30); };
  function great(R, g) { R.big.push(g); if (R.big.length > 8) R.big.shift(); return g; }
  function alone(R, t, slow) { for (const g of R.big.splice(0)) if (g) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, slow || .07); } }

  function out(l, t, slow) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, slow); }
  function dark(R, t) { for (const l of R.lamps.splice(0)) out(l, t, .12); }

  const PLAY = {
    swing(R, t, v, x) { v = clamp(num(v, .6), 0, 1); play(R, pick(R, 'swing'), t, K.swing - 9 * (1 - v), (.78 + .42 * v) * about(R, .05), num(x, 0) * .55, R.near); const f = fire(R); if (f > .1) play(R, pick(R, 'flame'), t + .015, K.flame + 9 * (f - 1) - 3 * (1 - v), about(R, .10) * (1.12 - .22 * f), num(x, 0) * .5, R.near); },
    cut(R, t, o) {
      o = o || {}; const k = Math.max(1, num(o.k, 1)), combo = Math.max(1, num(o.combo, 1)), size = clamp(num(o.size, .5), 0, 1), x = num(o.x, 0), z = deep(o.z);
      t = R.cutAt = t < R.cutAt + .045 && t > R.cutAt - .3 ? R.cutAt + .045 : t;                // several at one moment follow each other like the teeth of a comb
      const worn = wear(R, t, true), less = K.wear * worn + .7 * Math.min(3, k - 1); R.run = combo;          // (and the further balls of one stroke are its echo)
      const b = bank.cut, at = size * HEAVY, near = b.map((_, i) => i).filter((i) => b[i] && i !== R.last.cut).sort((p, q) => Math.abs(p - at) - Math.abs(q - at)).slice(0, 5), fresh = near.filter((i) => i !== R.last.cut2), of = fresh.length ? fresh : near;
      const i = of.length ? of[Math.floor(R.chance() * of.length)] : 0; R.last.cut2 = R.last.cut; R.last.cut = i;
      if (k === 1) { const to = .28 * dB(.6 * K.far.db * Math.max(0, -z)); for (const [g, v] of R.wet) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * to, t, .022); } R.wet = []; }      // (more room for a far one, which could not make itself heard)
      const to = soft(R, worn, spot(R, z, .07)), db = K.cut - less + 1.6 * (size - .5) + 1.2 * (R.chance() - .5), rate = lerp(1.06, .96, size) * about(R, .05) * (1 - .05 * z), side = x * (.5 + .12 * z), wet = (g) => { if (g) R.wet.push([g, g.gain.value]); if (R.wet.length > 24) R.wet.shift(); };
      wet(play(R, b[i], t, db, rate, side, to));
      if (b[i]) { const v = (a, b) => lerp(a, b, R.chance()), drop = (d, down) => wet(play(R, pick(R, 'drip'), t + d, db + K.drip - down, lerp(1.12, .88, size) * about(R, .08), clamp(side + v(-.45, .45), -1, 1), to));
        if (k === 1 && size > .3) drop(lerp(.21, .27, size) + v(0, .09), v(0, 3)); let d = b[i].duration / rate - .06 + v(0, .03), gap = v(.09, .13); for (let j = k > 1 ? 1 : Math.round((2 * size + v(0, 1.2)) * (1 - .5 * worn)), q = 0; j > 0; j--, q++) { drop(d, 2 * q + v(0, 2)); d += gap; gap *= v(1.3, 1.7); } }
      duck(R, t, K.duck + K.far.duck * Math.max(0, -z), .10, .18);                         // (for a far one a little deeper, or it would drown in the music)
    },
    multi(R, t, n) {
      n = clamp(num(n, 2), 2, 6); const near = t - (R.at.combo || -9) < .5 ? -3 : t - (R.at.end || -9) < 4 ? -7 : 0;          // right behind five in a row, or into the end of a level, it is only its bronze
      const two = [HEAVY, HEAVY - 2, HEAVY - 1, HEAVY - 3].filter((i) => bank.cut[i] && i !== R.last.cut); R.last.cut2 = two[0]; R.last.cut = two[1];      // (not the one that has just been heard, and the next cut is none of these)
      for (const w of R.wet) { w[1] *= .4; w[0].gain.setTargetAtTime(w[1], t, .055); }
      for (const [i, d, v] of [[two[0], 0, 0], [two[1], .075, -2.5]]) { const w = bank.cut[i]; if (!w) continue; const g = play(R, w, t + d, -60, .94 - .03 * n + .06 * d, d ? .25 : -.15, R.near, .02), a = dB(K.wave + v + .8 * n); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(a, t + d + .03); g.gain.setTargetAtTime(.5 * a, t + d + .18, .11); R.wet.push([g, .5 * a]); }      // (it too makes room for the next stroke)
      great(R, play(R, pick(R, 'multi'), t, K.multi + near - 3 + .8 * (n - 2), cents([498, 0, -200, -498, -498][Math.round(n) - 2]) * about(R, .003), 0, R.mid)); duck(R, t, K.duck - 2, .25, .4);
    },
    combo(R, t, tier) {
      tier = Math.max(1, Math.round(num(tier, 1))); since(R, t, 'combo');
      if (tier === 4 || tier === 8) {
        alone(R, t); const sea = tier === 8, big = (b, d, db, rate, to) => great(R, play(R, b, t + d, K.blaze + db, rate, 0, to || R.mid));
        big(pick(R, 'blaze'), .03, 0, sea ? .84 : 1); big(bank.horn[sea ? 1 : 0], sea ? .36 : .30, sea ? -1 : -3, 1); big(pick(R, 'gong'), sea ? .32 : .27, sea ? -4 : -9, 1);
        if (sea) { big(pick(R, 'drum'), 1.52, -2, .82); big(bank.open[0], .5, -5, 1); }
        duck(R, t, sea ? -7 : -5, sea ? 2.6 : 1.3, sea ? 1.3 : .8); return;
      }
      const b = tier < 3 && bank.combo[tier - 1]; great(R, b ? play(R, b, t, K.combo + .5 * tier, 1, 0, R.mid) : play(R, pick(R, 'drum'), t, K.combo - 2.5, (tier > 8 ? .92 : 1.06) * about(R, .03), 0, R.mid));
      play(R, pick(R, b ? 'toneHigh' : 'toneLow'), t + (b ? .19 : .05), K.combo - (b ? 9 : 5), cents(b ? -1200 : [702, 0, 498, 100, 300, 0][tier % 6]), 0, R.mid); duck(R, t, K.duck, .3, .4);
    },
    miss(R, t, x, z) { z = deep(z); alone(R, t, .22); R.run = 0; play(R, pick(R, 'miss'), t, K.miss, about(R, .05) * (1 - .05 * z), num(x, 0) * (.5 + .1 * z), spot(R, z, .42)); },
    boom(R, t, x, z) { z = deep(z); alone(R, t); R.run = 0; play(R, pick(R, 'boom'), t, K.boom, about(R, .05) * (1 - .06 * z), num(x, 0) * .25, spot(R, z, .42)); duck(R, t, -8, .55, .8); },
    rise(R, t, x, z) { z = deep(z); if (since(R, t, 'rise') < .12) return; play(R, pick(R, 'rise'), t, K.rise - 3 * wear(R, t) + 2 * (R.chance() - .5), about(R, .12) * (1 - .08 * z), num(x, 0) * (.6 + .2 * z), spot(R, z, .42)); },
    fire(R, t, x, z) { z = deep(z); const s = since(R, t, 'fire'); if (s < .3) return; play(R, pick(R, 'fire'), t, K.fire - (s < 4 ? 5 * (1 - s / 4) : 0), about(R, .03) * (1 - .06 * z), num(x, 0) * (.5 + .2 * z), spot(R, z, .42)); },
    glow(R, t, x, z, o) {
      z = deep(z); x = num(x, 0); const from = o && o.from, below = !from || from === 'below', s = since(R, t, 'glow'); if (s < .05) return;
      const lead = clamp(num(o && o.wait, below ? .95 : .55), 0, 3) + (below ? .1 : 0), rate = about(R, .03) * (1 - .06 * z), skip = (below ? OUT : .55) - lead * rate, at = t + Math.max(0, -skip / rate), db = (below ? K.glow : K.burn) + 1.2 * Math.max(0, -z) - (s < 3 ? 5.5 * (1 - s / 3) : 0) - 2 * wear(R, t);
      const g = play(R, pick(R, below ? 'glow' : 'burn'), at, db, rate, x * (.5 + .2 * z), spot(R, z, .42), Math.max(0, skip)); if (!g) return;
      if (skip > .01) { const v = g.gain.value; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .06); } R.lamps.push({ g, o, t: t + lead, x, below }); if (R.lamps.length > 8) R.lamps.shift();
    },
    surface(R, t, x, z, o) {
      if (o && o.from && o.from !== 'below') return; z = deep(z); x = num(x, 0); const s = since(R, t, 'surface'), off = (l) => (o && l.o === o ? -1 : Math.abs(l.t - t) + .3 * Math.abs(l.x - x)), lamp = R.lamps.filter((l) => l.below).sort((a, b) => off(a) - off(b))[0];
      if (lamp && off(lamp) < .6) { out(lamp, t, .022); R.lamps.splice(R.lamps.indexOf(lamp), 1); } if (s < .05) return;
      play(R, pick(R, 'surface'), t, K.surface + .6 * Math.max(0, -z) - (s < 1.6 ? 2.5 * (1 - s / 1.6) : 0) - 1.5 * wear(R, t) - (t - R.cutAt < .15 ? 2 : 0), about(R, .06) * (1 - .06 * z), x * (.5 + .2 * z), spot(R, z, .15)); duck(R, t, K.duck, .07, .18);
    },
    hint(R, t) { play(R, pick(R, 'hint'), t, K.hint, 1, 0, R.far); },
    ui(R, t) { play(R, pick(R, 'ui'), t, K.ui, about(R, .02), 0, R.near); },
    clear(R, t) {
      alone(R, t); dark(R, t); since(R, t, 'end'); R.run = 0;
      play(R, bank.clearBow[0], t + .05, K.clear, 1, 0, R.mid); play(R, pick(R, 'drum'), t, K.clear - 4, 1, 0, R.mid); play(R, pick(R, 'gong'), t + 2.45, K.clear - 5, 1, 0, R.mid); play(R, pick(R, 'drumSoft'), t + 2.45, K.clear - 4, .94, 0, R.mid);
      [[.55, 3, -11], [1.5, 1, -11], [2.45, 0, -8]].forEach(([d, n, l]) => play(R, pick(R, 'toneHigh'), t + d, K.clear + l, cents(step(n) - (n ? 0 : 1200)), 0, R.far)); duck(R, t, -9, 3.2, 1.2);
    },
    chain(R, t, n, x) {
      const s = since(R, t, 'chain'); if (s < .03) return; n = clamp(Math.round(num(n, 1)), 1, 12); const p = R.chain; if (p && s < 1) { p.gain.cancelScheduledValues(t); p.gain.setTargetAtTime(p.gain.value * .06, t, .022); }      // (the next one takes the word from the one before: only the last runs out)
      R.chain = play(R, pick(R, 'sink'), t, K.chain - 1.4 * (n - 1), Math.pow(.95, n - 1) * about(R, .03), num(x, 0) * .8, spot(R, -.15, .07));
    },
    final(R, t) {
      alone(R, t); dark(R, t); since(R, t, 'end'); R.run = 0;
      play(R, bank.finalBow[0], t + .1, K.final, 1, -.1, R.mid); play(R, bank.open[0], t + .6, K.final - 5, 1, 0, R.mid); [0, .42, .63].forEach((d, i) => play(R, pick(R, 'drum'), t + d, K.final - 5 + 1.5 * i, 1, 0, R.mid));
      play(R, pick(R, 'multi'), t + 1.8, K.final - 5, 1, 0, R.mid); play(R, pick(R, 'drum'), t + 4.3, K.final - 2, .94, 0, R.mid); play(R, pick(R, 'gong'), t + 4.3, K.final - 4, 1, 0, R.mid);
      [[1.8, 5], [3.0, 3], [3.6, 2], [4.3, 0], [5.6, 3], [6.3, 5]].forEach(([d, s], i) => play(R, pick(R, 'bell'), t + d, K.final - 11 - (i > 3 ? 3 : 0), cents(step(s) - 1200), (i % 2 ? .3 : -.3), R.far)); duck(R, t, -12, 6.6, 1.6);
    },
    over(R, t) {
      alone(R, t); dark(R, t); since(R, t, 'end'); R.run = 0;
      play(R, pick(R, 'drum'), t, K.over, .88, 0, R.mid); play(R, bank.overBow[0], t + .18, K.over - 1, 1, 0, R.mid); play(R, pick(R, 'gong'), t + .02, K.over - 5, .94, 0, R.mid); play(R, pick(R, 'drumSoft'), t + 2.5, K.over - 4, .84, 0, R.mid); play(R, pick(R, 'miss'), t + 2.62, K.over - 8, .8, 0, R.far); duck(R, t, -13, 4.4, 1.8);
    },
    start(R, t, late) {
      const h = late ? .01 : .16; play(R, bank.ignite[0], t, K.start, 1, 0, R.mid, late ? .15 : 0); play(R, bank.cut[HEAVY] || pick(R, 'cut'), t + .005, K.start + 1, .92, 0, R.near); R.last.cut = HEAVY; play(R, pick(R, 'multi'), t + h, K.start - 5, 1, 0, R.mid); play(R, pick(R, 'gong'), t + h + .01, K.start - 6, 1, 0, R.mid); music(R, t + 1.6);
    },
  };

  const CAST = [
    { 1: [5, 'bow', 0, 1.5], 2: [0, 'lone', 0, 1.2], 4: [6, 'reed', .12, 1], 6: [1, 'bow', .3, 0], 8: [2, 'reed', .12, 0], 10: [1, 'lone', 0, 1], 13: [3, 'bow', .06, 0], 15: [5, 'reed', .3, 2], 17: [2, 'lone', 0, 0], 18: [4, 'bow', .2, 2] },
    { 1: [5, 'reed', 0, 1.5], 2: [0, 'reed', 0, 0], 4: [6, 'bow', .12, 1], 6: [1, 'bow', .3, 0], 8: [2, 'lone', 0, 0], 10: [6, 'bow', .3, 1], 13: [3, 'bow', .06, 0], 15: [1, 'lone', 0, 2], 17: [4, 'bow', .2, 0], 19: [0, 'lone', 0, .6] } ];
  const COLD = { 0: [1, 3.5], 5: [0, .5], 7: [2, .5], 11: [1, .5], 16: [0, .5], 19: [1, .5] }, HUM = { 5: 2, 9: 1, 14: 2, 18: 0 }, PEDAL = { 0: 0, 4: 0, 8: 1, 10: 2, 13: 0, 15: 1, 17: 0 }, RIM = { 4: 0, 11: 1, 15: 0 }, GONG = { 0: .5, 4: .15, 8: .3, 13: .35 }, HORN = { 1: 0, 7: 1, 9: 0, 16: 1 };
  const BREATH = { 0: [0, .8], 3: [1, 3.0], 7: [2, 1.4], 12: [1, 2.7], 14: [0, 3.2], 19: [2, 1] }, KNOCK = { 3: [1.75, 2.45], 7: [4.4], 10: [4.15], 12: [1.05, 1.75, 2.02], 16: [.65], 19: [3.3, 4.1] };
  const hole = (bar, k) => bar === 12 || (bar === 3 && k < .5), hush = (bar, k) => hole(bar, k) || (bar === 2 && k < .5);
  const THROAT = [0, 0, 1, 1, .4, .4, 1, 1, .5, .5, 1, 0, 0, .5, .5, 1, 1, 1, 0, 0];                          // the dragon's throat has long rests
  const PUSH = [.72, .75, .82, .9, 1, 1, 1, 1, .85, .9, 1, .45, .30, .8, 1, 1, 1, 1, .62, .85];                 // how hard drum and bow press in each bar: even at the height of a level there is a hole in the middle of the round
  const BELL = [[0, 0, 0], [5, 2, 3], [7, 3, 4], [11, 1, 2], [13, 3.5, 3], [16, 2, 5], [19, 1, 1]];           // bar, beat, step
  function music(R, t) {
    if (R.tune) return; R.due = t; if (!bank.throat[0]) return;                                             // (the throat is the last of what it needs. On a slow phone it may not be there yet: then the music follows as soon as it is)
    R.tune = { t0: t, beat: 0 };
    for (const name of ['drone', 'throat']) { const s = R.ctx.createBufferSource(), g = R.tune[name] = R.ctx.createGain(); s.buffer = bank[name][0]; s.loop = true; R.tune[name + 'Rate'] = s.playbackRate; s.connect(g); g.connect(R.bed[name]); g.gain.value = 0; s.start(t); }
    R.tune.drone.gain.setValueAtTime(0, t); R.tune.drone.gain.linearRampToValueAtTime(.7, t + 2.5);
  }
  function score(R, until) {
    const M = R.tune; if (!M) return;
    while (M.t0 + M.beat * K.beat < until) {
      const n = M.beat++, t = M.t0 + n * K.beat; if (t < R.ctx.currentTime - .2) continue;                  // the page stood still for seconds: what was missed is not made up for
      const all = K.bars * 5, round = Math.floor(n / all), b = n % all, bar = Math.floor(b / 5), q = b % 5, k = moodAt(R, t), r = R.chance, bed = R.bed, h = K.beat / 2, soft = () => (r() - .5) * .03;
      const put = (name, buf, d, db, rate, x) => play(R, buf, t + d + .02, db, rate, x, bed[name]);
      if (q === 0) {
        R.tune.throat.gain.setTargetAtTime(THROAT[bar], t, THROAT[bar] ? .5 : 1.1);
        const c = CAST[round & 1][bar]; if (c && k >= c[2]) put(c[1] === 'lone' ? 'lone' : 'tune', bank[c[1] + c[0]][0], c[3] * K.beat + soft(), c[1] === 'reed' ? -2 : 0, 1, c[1] === 'lone' ? (round & 1 ? -.35 : .35) : round & 1 ? .15 : -.15);
        const still = hole(bar, k), D = R.tune; D.droneRate.setTargetAtTime(still ? cents(-100) : 1, t + (still ? .5 : 0), still ? 1.5 : .5); if (n) D.drone.gain.setTargetAtTime(still ? .22 : hush(bar, k) ? .50 : bar === 1 ? .8 : 1, t, still ? .8 : 1.2);
        if (BREATH[bar]) put('breath', bank.breath[BREATH[bar][0]], BREATH[bar][1] * K.beat, still ? 1.5 : 0, about(R, .03), -.1);
        if (KNOCK[bar]) for (const d of KNOCK[bar]) if (hole(bar, k) || r() < .6) put('knock', pick(R, 'knock'), (d + .12 * (r() - .5)) * K.beat, -3 * r(), 1, .55);
        if (HORN[bar] !== undefined && k > .5) put('horn', bank.horn[HORN[bar]], .06, 0, 1, .2);
        if (COLD[bar]) put('cold', bank.cold[COLD[bar][0]], COLD[bar][1] * K.beat, 0, 1, 0);
        if (HUM[bar] !== undefined && k > .08) put('hum', bank.hum[HUM[bar]], 0, 0, 1, 0);
        if (PEDAL[bar] !== undefined) put('pedal', bank.pedal[PEDAL[bar]], .1, 0, 1, 0);
        if (RIM[bar] !== undefined) put('rim', bank.rim[RIM[bar]], K.beat, 0, 1, r() - .5);
        if (GONG[bar] !== undefined && k > GONG[bar]) put('gong', pick(R, 'gong'), 0, 0, 1, 0);
      }
      for (const [B, Q, s] of BELL) if (B === bar && Math.floor(Q) === q) put('bell', pick(R, 'bell'), (Q - q) * K.beat + soft(), -2 * r(), cents(step(s) - (s > 3 ? 1200 : 0)), .6 * (r() - .5));
      const wet = hole(bar, k) || bar === 11 || bar < 2; if (r() < (wet ? .30 : .15)) { put('drop', pick(R, 'drop'), r() * h, -7 * r(), .8 + .5 * r(), 1.6 * (r() - .5)); if (r() < .3) put('drop', pick(R, 'drop'), h * (1 + r()), -6 - 5 * r(), .9 + .5 * r(), 1.6 * (r() - .5)); }
      const beatAt = (half, name, db) => put('drum', pick(R, name), half * h - q * K.beat, db, about(R, .015), 0), in8 = [0, 3, 6, 8], quiet = hush(bar, k), p = k * PUSH[bar];
      if (q === 0 && !quiet) {
        if (k >= .12 || bar % 2) { beatAt(0, p < .45 ? 'drumSoft' : 'drum', -4 * (1 - PUSH[bar])); if (p < .62) beatAt(.56, 'drumSoft', -4.5); }
      }
      if (!quiet) for (const e of in8) if (e && Math.floor(e / 2) === q) {
        if (e === 6 && p > .20) { beatAt(6, p < .6 ? 'drumSoft' : 'drum', p < .6 ? -4 : -2.5); if (p < .46) beatAt(6.56, 'drumSoft', -8); }
        if (e === 3 && p > .62) beatAt(3, 'drumSoft', -2.5);
        if (e === 8 && p > .46) beatAt(8, 'drumSoft', p > .75 ? -2 : -5);
      }
      if (q === 4 && p > .80 && bar % 2) { beatAt(9, 'drumSoft', -5); beatAt(9.5, 'drumSoft', -3); }                      // it stumbles into the next bar
      if (k > .5 && p > .42 && !quiet) for (let j = 0; j < 2; j++) { const e = q * 2 + j, on = in8.indexOf(e) >= 0; put('chug', pick(R, 'chug'), j * h, (on ? 0 : -6) - 5 * (1 - PUSH[bar]), bar === 8 || bar === 9 || bar === 15 || bar === 16 ? cents(-200) : 1, 0); }
    }
  }

  let ctx = null, live = null, muted = false, held = false, hidden = !!document.hidden, ran = false, owed = 0, late = null, mood = 0, lastSwing = -9, timer = 0, was = '', seen = -1, seenAt = 0;
  try { muted = localStorage.getItem('orb.mute') === '1'; } catch (e) { /* no storage: it starts with sound */ }
  const ready = () => room.ok && bank.cut.some(Boolean), opens = () => bank.gong[0];                              // enough for a cut; enough for the opening (the music may need a moment more, see music)
  const wanted = () => !muted && !held && !hidden, running = () => !!live && ctx.state === 'running' && wanted();
  function settle() {
    if (!ctx) return; clearTimeout(timer);
    if (wanted()) { if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.then) p.then(wake, () => {}); } wake(); }
    else if (ctx.state === 'running') {                                                                      // out in a breath, then asleep
      if (live) { const g = live.gate.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, hidden ? .012 : .05); }
      timer = setTimeout(() => { if (ctx && !wanted() && ctx.state === 'running') ctx.suspend(); }, hidden ? 50 : 260);
    }
  }
  function plug() { if (live || !ready()) return; live = rig(ctx, Math.random); live.born = ctx.currentTime; setMood(live, mood, ctx.currentTime, 0); setInterval(() => { if (!running()) return; if (live.due && !live.tune) music(live, Math.max(live.due, ctx.currentTime + .1)); score(live, ctx.currentTime + 1.1); }, 220); }
  function wake() {
    if (ctx) plug();                                                                                        // as soon as its parts are there, even before there may be sound: at the first press there is no time for it
    if (!ctx || ctx.state !== 'running' || !wanted() || !live) return;
    ran = true;
    const g = live.gate.gain, t = ctx.currentTime, soon = Math.max(.01, live.born + .07 - t); g.cancelScheduledValues(t); g.setTargetAtTime(1, t, .02);      // (a new limiter is open after a twentieth of a second)
    if (owed && opens()) { const fresh = performance.now() - owed < 2500; owed = 0; late = null; if (fresh) PLAY.start(live, t + soon, true); else music(live, t + .1); }      // (asked for long ago, because the game was begun muted or the phone is slow: then only the music comes)
    else if (late) { const l = late; late = null; if (performance.now() - l.at < 350) PLAY[l.name](live, t + .005, l.a, l.b); }
  }
  function open() {
    if (!AC) return false;
    if (!ctx) {
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return false; } }
      ctx.onstatechange = () => { const back = was === 'interrupted' && ctx.state !== 'interrupted'; was = ctx.state; if (back || (ctx.state === 'running' && !wanted())) settle(); else wake(); };
    }
    return true;
  }
  SFX.unlock = function () {
    if (!open()) return;
    settle();
    if (ctx.state === 'running' && wanted()) { const t = performance.now(); if (ctx.currentTime === seen && t - seenAt > 400) { const p = ctx.suspend(); if (p && p.then) p.then(settle, () => {}); } seen = ctx.currentTime; seenAt = t; }
  };
  function say(name, a, b, c) {
    if (running()) { PLAY[name](live, ctx.currentTime + .002, a, b, c); return; }
    if (ran && wanted() && live && name !== 'swing' && name !== 'glow' && name !== 'surface') late = { name, a, b, at: performance.now() };           // waking up after a pause: the last thing asked for may still come, if it is not too late
  }
  for (const name of ['cut', 'multi', 'combo', 'miss', 'boom', 'rise', 'fire', 'glow', 'surface', 'hint', 'ui', 'clear', 'final', 'over']) SFX[name] = (a, b, c) => say(name, a, b, c);
  SFX.chain = (n, x) => say('chain', n, x);
  SFX.swing = function (v, x) { const t = performance.now() / 1000; if (t - lastSwing < .13 || !running()) return; lastSwing = t; say('swing', v, x); };
  SFX.start = function () { if (live && (live.tune || (running() && opens()))) say('start'); else { owed = performance.now(); if (open()) plug(); } };      // (pressed by a finger: everything is made ready now, so that only a word is missing when it lifts)
  SFX.mood = function (k) { k = clamp(num(k, 0), 0, 1); if (k === mood || (Math.abs(k - mood) < .015 && k > 0 && k < 1)) return;      // (it may be told every frame)
    mood = k; if (live) setMood(live, k, ctx.currentTime); };
  SFX.setMuted = function (b) { muted = !!b; try { localStorage.setItem('orb.mute', muted ? '1' : '0'); } catch (e) { /* not remembered then */ } settle(); };
  SFX.isMuted = () => muted;
  SFX.suspend = function (b) { held = !!b; settle(); };
  document.addEventListener('visibilitychange', () => { hidden = !!document.hidden; settle(); });
  window.addEventListener('pagehide', () => { if (ctx && ctx.state === 'running') ctx.suspend(); });
  window.addEventListener('pageshow', () => { hidden = !!document.hidden; settle(); });

  SFX.render = function (what, args, seconds, seed, solo) {
    return new Promise((ok, no) => {
      const go = () => {
        try {
          const lead = .5, off = new OC(2, Math.round((lead + seconds) * SR), SR), R = rig(off, rng(seed || 7)), list = (typeof what === 'string' ? [[0, what, args]] : what).map((e) => [e[0] + lead, e[1], e[2]]); let k = 0;      // (the limiter has half a second to wake up; it is cut off again)
          for (const e of list) if (e[0] === lead && (e[1] === 'mood' || e[1] === 'music')) k = num(e[2], 0);
          if (solo) for (const g of solo === 'music' ? [R.near, R.mid, R.far, R.dry, R.hall, R.wide] : [R.duck, R.send]) g.disconnect();
          setMood(R, k, 0, 0);
          list.slice().sort((a, b) => a[0] - b[0]).forEach(([t, name, a]) => {
            score(R, t); if (name === 'music') music(R, t); else if (name === 'mood') { if (t > lead) setMood(R, a, t); } else PLAY[name].apply(null, [R, t].concat(Array.isArray(a) ? a : [a]));
          });
          score(R, lead + seconds);
          off.oncomplete = (e) => { const b = maker.createBuffer(2, Math.round(seconds * SR), SR); for (let c = 0; c < 2; c++) b.getChannelData(c).set(e.renderedBuffer.getChannelData(c).subarray(Math.round(lead * SR), Math.round(lead * SR) + b.length)); ok(b); };
          const p = off.startRendering(); if (p && p.catch) p.catch(no);
        } catch (e) { no(e); }
      };
      if (work.length) waiting.push(go); else go();
    });
  };
  SFX.layers = LAYERS; SFX.bank = bank; SFX.pitch = { TONIC, SCALE };
  start();
})();

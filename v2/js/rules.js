(function (root) {
  'use strict';
  const H = 1125, TAU = Math.PI * 2, HZ = 735, MID = 1000, LAKE = H - HZ;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;

  const away = (z) => 1 - 0.5 * z, depthOf = (d) => 2 * (1 - d), scale = (z) => 1 / away(z || 0), water = (z) => HZ + LAKE / away(z || 0);

  const SET = {
    lives: 3,
    point: 10, five: 50,                       // a ball; every fifth in a row
    pair: 10, more: 10,                        // a stroke through two: so much; through three and more: so much a ball
    size: [104, 84, 112, 92, 66, 76],          // how big the six kinds are (radius)
    fireSize: [66, 77],                        // and a ball of fire: a little smaller than most balls of ink
    big: [150, 146], small: 48, part: 0.13,    // however near, no ball of ink (or of fire) is drawn larger than this, however far no ball of ink smaller; and none takes up more than this part of a narrow screen (radii)
    travel: [0.34, 0.20],                      // so many balls of ink come from far out toward the viewer, and so many go from near out into the distance; the others keep about their place
    rise: 850,                                 // how high the middling throw goes that the time T of a level is told for
    apex: [265, 500],                          // how high things rise: the highest and the lowest turning point (y)
    first: 1 / 3,                              // up to here (of the level's points) things come from below, mostly one by one; after it from the sides too
    byTime: 52,                                // a level also builds up with time: fully after so many seconds, however slow the points come
    rest: 1.5,                                 // seconds before the first ball of a level
    reach: 1.02, blade: 26, lag: 0.035, fireReach: 0.74, fireMouse: 0.56,      // (a mouse cannot be lifted over fire as a finger can: it must hit the heart more truly)
    mercy: 0.55, missMercy: 0.35,              // seconds after touching fire in which no other fire hurts; and after a lost ball in which another one costs no life
    sight: 0.25,                               // seconds a ball of fire must have been in the picture before it can burn: the quick near ones come up faster than anybody can draw back
    veil: 0.25,                                // and so long after a ball of ink is cut, a fire that was hidden behind it is still safe from that stroke
    fires: 3,                                  // so many balls of fire in the air at most
    covered: 0.20, tries: 8,                   // for so long at most (seconds) may fire lie on the way of a ball of ink; how often another throw is tried for that
    ahead: 1.05, glow: [0.95, 0.55],           // so many seconds before it comes a throw is made up; and so long before it is out the light of a fire begins, under water and beyond the edge of the picture
    wide: 2000,                                // on a wider screen things are thrown into the middle: so wide
  };

  const HOLD = { low: -2.3, thin: -0.2, free: 3.63, creep: 0.17, drag: 0.58, snap: 0.10 };
  const LEVELS = [
    { target: 850, deep: [-0.55, 0.50], T: [2.55, 2.35], rate: [0.90, 1.65], most: [1, 3], many: [0.00, 0.45], side: 0.30, cross: 0.10, fire: [0.00, 0.24], fire2: 0.00 },
    { target: 1000, deep: [-0.80, 0.68], T: [2.47, 2.21], rate: [0.96, 1.90], most: [2, 3], many: [0.10, 0.55], side: 0.38, cross: 0.25, fire: [0.14, 0.42], fire2: 0.10 },
    { target: 1350, deep: [-1.00, 0.82], T: [2.31, 1.83], rate: [1.39, 3.20], most: [2, 4], many: [0.22, 0.75], side: 0.48, cross: 0.55, fire: [0.26, 0.66], fire2: 0.26 },
    { target: 1550, deep: [-1.00, 0.84], T: [2.09, 1.58], rate: [1.57, 3.80], most: [2, 4], many: [0.24, 0.77], side: 0.50, cross: 0.62, fire: [0.33, 0.80], fire2: 0.36 },
    { target: 1750, deep: [-1.00, 0.86], T: [2.03, 1.50], rate: [1.74, 4.12], most: [3, 5], many: [0.34, 0.82], side: 0.50, cross: 0.62, fire: [0.34, 0.81], fire2: 0.37 },
    { target: 1850, deep: [-1.00, 0.86], T: [1.96, 1.44], rate: [1.92, 4.54], most: [3, 5], many: [0.36, 0.84], side: 0.58, cross: 0.80, fire: [0.37, 0.84], fire2: 0.42 },
  ];

  const bonus = (n) => (n < 2 ? 0 : n === 2 ? SET.pair : SET.more * n);
  function near(px, py, ax, ay, bx, by, out) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
    out.x = ax + t * dx; out.y = ay + t * dy; out.d = Math.hypot(px - out.x, py - out.y); return out;
  }
  const n1 = { x: 0, y: 0, d: 0 }, n2 = { x: 0, y: 0, d: 0 }, p1 = { x: 0, y: 0, r: 0 }, p2 = { x: 0, y: 0, r: 0 };

  function World(opt) {
    this.rnd = opt && opt.rnd || Math.random; this.on = opt && opt.on || {};
    this.x0 = 0; this.x1 = 2000; this.fit = 1;
    this.objs = []; this.queue = []; this.id = 0;
    this.level = 1; this.score = 0; this.best = 0; this.state = 'idle';
    this.reset();
  }
  World.prototype = {
    R(a, b) { return a + (b - a) * this.rnd(); },
    see(x0, w) {
      const k = w / (this.x1 - this.x0), was = this.fit; this.fit = clamp(w / 1500, 0.52, 1); const f = this.fit / was;
      if (Math.abs(k - 1) > 1e-4) for (const o of this.objs.concat(this.waiting)) { o.x = x0 + (o.x - this.x0) * k; o.px = x0 + (o.px - this.x0) * k; o.vx *= k; o.r *= f; if (o.own) o.own *= f; if (o.e) o.e.r = o.r; }
      this.x0 = x0; this.x1 = x0 + w;
    },
    reset() { this.t = 0; this.next = SET.rest; this.levelScore = 0; this.lives = SET.lives; this.combo = 0; this.hurtAt = this.missAt = -9; this.lastKind = -1; this.sinceFire = 0; this.layer = this.rnd(); this.bag = null; this.fires = this.gifts = 0; this.queue.length = 0; },
    start(level) { this.level = level; this.cfg = LEVELS[Math.min(level, LEVELS.length) - 1]; this.base = this.score; this.levelBest = 0; this.reset(); this.state = 'play'; },
    get progress() { return clamp(this.levelScore / this.cfg.target, 0, 1); },
    get heat() { return clamp(Math.max(this.levelScore / this.cfg.target, this.t / SET.byTime), 0, 1); },

    deep(fire) {
      const [lo, hi] = this.cfg.deep, R = (a, b) => this.R(a, b);
      if (fire) {
        if (!this.bag || !this.bag.length) {
          const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l; };
          this.bag = this.bag ? mix(['near', 'far', 'come', 'come', 'go']) : this.level === 1 ? ['come', 'near', 'far'] : mix(['near', 'far']).concat(mix(['come', 'go', 'near']));      // (taken from the end)
        }
        const k = this.bag.pop(); return k === 'near' ? [hi * R(0.60, 0.80), hi * R(0.90, 1)] : k === 'far' ? [lo * R(0.88, 1), lo * R(0.62, 0.86)] : k === 'come' ? [lo * R(0.7, 1), Math.min(1, hi * (this.level > 2 ? R(1.10, 1.25) : R(0.92, 1.05)))] : [hi * R(0.85, 1), lo * R(0.6, 0.9)];
      }
      this.layer = (this.layer + 0.618034) % 1; const u = this.layer, way = this.rnd();
      if (way < SET.travel[0]) return [lo * R(0.55, 1), hi * R(0.6, 1)]; if (way < SET.travel[0] + SET.travel[1]) return [hi * R(0.55, 1), lo * R(0.55, 1)];
      const z = lerp(lo, hi, u); return [z, z + R(-0.16, 0.16)];
    },
    water(o) { return o.d === undefined ? H : HZ + LAKE / o.d; },
    floor(o) { return Math.min(H, this.water(o)) + o.r; },
    high(o) { return o.d === undefined ? 9 : (LAKE - (o.y - HZ) * o.d) / o.own; },
    slow(h, t) { return t < h.t1 ? HOLD.creep * t + (HOLD.drag - HOLD.creep) * t * t / (2 * h.t1) : t < h.t2 ? h.own1 + HOLD.drag * (t - h.t1) : t < h.t2 + HOLD.snap ? h.own2 + HOLD.drag * (t - h.t2) + (1 - HOLD.drag) * (t - h.t2) * (t - h.t2) / (2 * HOLD.snap) : t - h.lost; },
    held(G, V, y0, own) {
      const when = (c) => { const Y = LAKE - c * own, q = V * V - 2 * G * (y0 - Y); return q <= 0 ? V / G : (V - Math.sqrt(q)) / G; }, own1 = when(HOLD.thin), own2 = when(HOLD.free), t1 = 2 * own1 / (HOLD.creep + HOLD.drag), t2 = t1 + (own2 - own1) / HOLD.drag;
      return { t: 0, t1, t2, own1, own2, lost: t2 + HOLD.snap - own2 - HOLD.snap * (1 + HOLD.drag) / 2 };
    },
    fly(o, t) {
      if (o.hold) { const h = o.hold, a = this.slow(h, h.t); h.t += t; t = this.slow(h, h.t) - a; if (h.t > h.t2 + HOLD.snap) o.hold = null; }
      if (!o.w) { o.vy += o.g * t; o.x += o.vx * t; o.y += o.vy * t - o.g * t * t / 2; return; }
      const d = o.d, w = o.w, X = (o.x - MID) * d, Y = (o.y - HZ) * d, U = o.vx * d + (o.x - MID) * w, V = o.vy * d + (o.y - HZ) * w; let e = d + w * t; const end = e < 0.5 || e > 1.7; if (end) e = clamp(e, 0.5, 1.7);
      const v = V + o.G * t, k = end ? 0 : w; o.x = MID + (X + U * t) / e; o.y = HZ + (Y + V * t + o.G * t * t / 2) / e; o.vx = (U - (o.x - MID) * k) / e; o.vy = (v - (o.y - HZ) * k) / e;
      o.d = e; o.w = k; o.z = depthOf(e); o.r = o.own / e; o.g = (o.G - 2 * o.vy * k) / e;
    },
    at(o, t, out) {
      out = out || {}; if (o.hold) t = this.slow(o.hold, o.hold.t + t) - this.slow(o.hold, o.hold.t); if (!o.w) { out.x = o.x + o.vx * t; out.y = o.y + o.vy * t + o.g * t * t / 2; out.r = o.r; return out; }
      const d = o.d, w = o.w, e = clamp(d + w * t, 0.5, 1.7); out.x = MID + ((o.x - MID) * d + (o.vx * d + (o.x - MID) * w) * t) / e; out.y = HZ + ((o.y - HZ) * d + (o.vy * d + (o.y - HZ) * w) * t + o.G * t * t / 2) / e; out.r = o.own / e; return out;
    },

    plan() {
      const c = this.cfg, h = this.heat, late = h >= SET.first, k = late ? lerp(0.5, 1, (h - SET.first) / (1 - SET.first)) : 0.5 * h / SET.first;      // half of the way up lies in the first third
      const at = (p) => lerp(p[0], p[1], k), R = (a, b) => this.R(a, b), T = at(c.T), most = Math.round(at(c.most)), many = at(c.many);
      const each = 1 + many * (most - 1) / 2, wait = each / at(c.rate);
      let n = 1; if (most > 1 && this.rnd() < many) n = 2 + Math.floor(this.rnd() * (most - 1));
      const calm = this.level === 1 && this.t + SET.ahead < 7;                         // the very first balls come one by one, without fire
      if (calm) n = 1;
      const gift = !calm && this.gifts < 2 && h >= (this.gifts ? 0.72 : 0.30); if (gift) { this.gifts++; n = 3; }
      const sides = !gift && late && this.rnd() < c.side, both = sides && n > 1 && this.rnd() < c.cross, dir = this.rnd() < 0.5 ? 1 : -1;
      const fire = !calm && !gift && (late && !this.fires || this.rnd() < at(c.fire) * (0.55 + 0.45 * Math.min(2, this.sinceFire))); this.sinceFire = fire ? 0 : this.sinceFire + 1;
      if (fire) this.fires++;
      const total = n + (fire ? 1 : 0), burn = fire ? Math.floor(this.rnd() * total) : -1;
      let gap = 0, end = 0;
      if (sides) {
        gap = R(0.16, 0.30);
        for (let i = 0; i < total; i++) { const d = both && i % 2 ? -dir : dir, w = both ? Math.floor(i / 2) * gap * 1.5 + (i % 2) * 0.06 : i * gap; end = Math.max(end, w); this.add(w, i === burn, { from: d > 0 ? 'left' : 'right', T: T * R(0.96, 1.08), y: 560 + 270 * ((i + this.rnd()) / total) }); }
      } else {
        const how = this.rnd(), row = gift || n >= 3 && how < 0.38, stairs = n >= 3 && !row && how < 0.66, a = R(SET.apex[0] + 40, SET.apex[1] - 60), from = this.rnd() * 0.3;
        const lanes = []; for (let i = 0; i < total; i++) lanes.push(total === 1 ? this.lane() : 0.10 + 0.80 * (i + 0.5 + R(-0.22, 0.22)) / total);
        if (dir < 0) lanes.reverse(); if (!row && !stairs) for (let i = lanes.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)), q = lanes[i]; lanes[i] = lanes[j]; lanes[j] = q; }
        const flat = row || stairs ? this.deep(false) : null; if (flat) { const m = clamp((flat[0] + flat[1]) / 2, c.deep[0] * 0.7, c.deep[1] * 0.6); flat[0] = flat[1] = m; }
        gap = row ? 0.02 : stairs ? 0.13 : R(0.14, 0.30);
        for (let i = 0; i < total; i++) { end = i * gap; this.add(end, i === burn, { from: 'below', T: T * (row ? 1 : R(0.96, 1.04)), z: flat && i !== burn ? flat.map((z) => z + R(-0.10, 0.10)) : null, lane: lanes[i], apex: row ? a + R(-18, 18) : stairs ? a + 60 * (i / total - from) : R(SET.apex[0], SET.apex[1]) }); }
      }
      if (late && this.rnd() < c.fire2 * k) this.add(R(0.15, 0.7), true, this.rnd() < 0.5 ? { from: 'below', T: T * R(0.95, 1.1), lane: R(0.18, 0.82), apex: R(SET.apex[0], SET.apex[1]) } : { from: dir > 0 ? 'right' : 'left', T: T, y: R(560, 820) });
      this.next = this.t + SET.ahead + wait * R(0.86, 1.14) + end * 0.35;
    },
    lane() { let l; do l = this.R(0.14, 0.86); while (Math.abs(l - (this.lastLane || 0)) < 0.14); return (this.lastLane = l); },
    add(wait, fire, how) { this.queue.push({ at: this.t + SET.ahead + wait, fire, how, o: null }); },
    get waiting() { const l = []; for (const q of this.queue) if (q.o) l.push(q.o); return l; },
    covers(a, b) {
      const wa = a.wait || 0, wb = b.wait || 0, fa = a.fire ? SET.fireReach : 0.5, fb = b.fire ? SET.fireReach : 0.5, more = 20 * this.fit, ha = this.floor(a), hb = this.floor(b); let s = 0;
      for (let t = Math.max(wa, wb); t < 3 + Math.max(wa, wb); t += 1 / 30) { const p = this.at(a, t - wa, p1), q = this.at(b, t - wb, p2); if (Math.min(p.y, q.y) < H && p.y < ha + 200 && q.y < hb + 200 && Math.hypot(p.x - q.x, p.y - q.y) < fa * p.r + fb * q.r + more) s += 1 / 30; }
      return s;
    },
    ready(q) {
      const wait = Math.max(0, q.at - this.t), all = this.objs.concat(this.waiting);
      if (q.fire) { let n = 0; for (const o of all) if (o.fire) { if (o.wait > 0) n++; else { const p = this.at(o, wait, p1); if (o.g === 0 || p.y < H + o.r || o.vy < 0 && wait < 0.2) n++; } } if (n >= SET.fires) return false; }
      let best = null, least = 1e9;
      for (let i = 0; i < SET.tries && least > SET.covered; i++) { const o = this.make(q, i); o.wait = Math.max(0, wait - o.pre); let s = 0; for (const b of all) if (b.fire !== o.fire) s = Math.max(s, this.covers(o, b)); if (s < least) { least = s; best = o; } }
      best.id = ++this.id; if (!q.fire) this.lastKind = best.seed - 1; q.o = best; return true;
    },
    launch(q) { if (!q.o && !this.ready(q)) return null; const o = q.o; o.wait = 0; this.objs.push(o); if (this.on.launch) this.on.launch(o); if (o.fire && this.on.surface) this.on.surface(o); return o; },
    make(q, again) {
      const p = !again ? q.how : Object.assign({}, q.how, q.how.from === 'below' ? { lane: clamp(q.how.lane + this.R(-0.16, 0.16), 0.08, 0.92), apex: this.R(SET.apex[0], SET.apex[1]) } : { y: this.R(560, 830) });
      const R = (a, b) => this.R(a, b), all = this.x1 - this.x0, w0 = Math.min(all, SET.wide), x0 = this.x0 + (all - w0) / 2, f = this.fit;
      let kind; do kind = Math.floor(this.rnd() * 6); while (!q.fire && kind === this.lastKind);
      const own = (q.fire ? R(SET.fireSize[0], SET.fireSize[1]) : SET.size[kind] * R(0.94, 1.06)) * f, big = Math.min(SET.big[q.fire ? 1 : 0] * f, all * SET.part), least = q.fire ? 0 : SET.small * f, room = (z) => clamp(away(z), Math.max(0.5, own / big), least ? Math.max(own / big, Math.min(1.7, own / least)) : 1.7);
      const z = q.how.z || (q.how.z = this.deep(!!q.fire)), d0 = room(z[0]), d1 = room(z[1]), r0 = own / d0, r1 = own / d1;
      const o = { id: 0, fire: !!q.fire, seed: q.fire ? 1 + Math.floor(this.rnd() * 997) : kind + 1, own, r: r0, x: 0, y: 0, vx: 0, vy: 0, g: 0, d: d0, w: 0, z: depthOf(d0), G: 0, turn: R(0, TAU), spin: R(-0.5, 0.5), age: 0, seen: false, sight: 0, from: p.from, px: 0, py: 0, hold: null, wait: 0, pre: 0, lit: 0 };
      const G = 8 * SET.rise / (p.T * p.T), below = p.from === 'below'; o.G = G;
      const drag = below && !q.fire, y0 = below ? LAKE + (drag ? -HOLD.low * own : own + 8) : (p.y - HZ) * d0, top = Math.max(below ? Math.max(p.apex, r1 * 0.7 + 90, r0 * 0.7 + 90) : Math.min(R(SET.apex[0] + 30, SET.apex[1]), p.y - 90), 150);
      let lo = 0, hi = 4200, T = 1, w = 0; const left = drag ? LAKE + own - y0 : Math.max(0, LAKE + own - y0);
      for (let i = 0; i < 13; i++) {
        const V = (lo + hi) / 2; T = (V + Math.sqrt(Math.max(0, V * V + 2 * G * left))) / G; w = (d1 - d0) / T; let y = 1e9;
        for (let j = 1; j < 12; j++) { const t = T * j / 12, Y = (y0 - V * t + G * t * t / 2) / (d0 + w * t); if (Y < y) y = Y; } if (HZ + y > top) lo = V; else hi = V;
      }
      const V = (lo + hi) / 2;
      if (drag) { const h = o.hold = this.held(G, V, y0, own); o.pre = V / G + h.lost - Math.sqrt(Math.max(0, V * V - 2 * G * (y0 - LAKE - own - 8))) / G; }
      o.w = Math.abs(w) < 1e-4 ? 0 : w; o.y = HZ + y0 / d0;
      let end; const edge = (x, r) => clamp(x, this.x0 + Math.min(r * 0.8, all * 0.2), this.x1 - Math.min(r * 0.8, all * 0.2));
      if (below) {
        const mid = (this.x0 + this.x1) / 2, far = Math.min(420, w0 * 0.32); o.x = edge(x0 + w0 * p.lane, r0);
        end = edge(o.x + clamp((mid - o.x) * R(0.05, 0.75) + R(-150, 150) * f, -far, far), r1);
      } else { const s = p.from === 'left' ? 1 : -1; o.x = s > 0 ? this.x0 - r0 - 12 : this.x1 + r0 + 12; end = o.x + s * ((all - w0) / 2 + w0 * R(0.62, 0.92) + r0); }
      const U = ((end - MID) * d1 - (o.x - MID) * d0) / T; o.vx = (U - (o.x - MID) * o.w) / d0; o.vy = (-V - (o.y - HZ) * o.w) / d0; o.g = (G - 2 * o.vy * o.w) / d0;
      o.px = o.x; o.py = o.y; return o;
    },

    step(dt) {
      if (this.state === 'play') {
        this.t += dt;
        if (this.t >= this.next - SET.ahead) this.plan();
        for (let i = this.queue.length - 1; i >= 0; i--) {
          const q = this.queue[i]; if (!q.o) { if (q.at - SET.ahead > this.t) continue; if (!this.ready(q)) { this.queue.splice(i, 1); continue; } }
          const o = q.o; o.wait -= dt;
          if (o.fire) { const g = SET.glow[o.from === 'below' ? 0 : 1]; if (o.wait < g) { if (!o.lit && this.on.glow) this.on.glow(o); o.lit = Math.max(1e-4, 1 - Math.max(0, o.wait) / g); } }
          if (o.wait <= 0) { this.queue.splice(i, 1); this.launch(q); }
        }
      }
      const O = this.objs, k = 1 - Math.exp(-dt / SET.lag);
      for (let i = O.length - 1; i >= 0; i--) {
        const o = O[i]; o.age += dt; this.fly(o, dt); o.turn += o.spin * dt;
        o.px += (o.x - o.px) * k; o.py += (o.y - o.py) * k;                  // where it was a moment ago
        if (!o.seen && o.y - o.r * 0.5 < H && o.x > this.x0 && o.x < this.x1) o.seen = true;
        if (o.fire && o.y - o.r * 0.5 < Math.min(H, this.water(o)) && o.x + o.r * 0.5 > this.x0 && o.x - o.r * 0.5 < this.x1) o.sight = (o.sight || 0) + dt;      // (how long the player has had to see it)
        if (!o.sunk && o.vy > 0 && o.y + o.r * 0.35 > this.water(o)) { o.sunk = true; if (this.on.sink) this.on.sink(o); }      // it meets the lake
        const down = o.vy > 0 && o.y > this.floor(o), out = o.seen && (o.vx > 0 ? o.x > this.x1 + o.r : o.x < this.x0 - o.r) && Math.abs(o.vx) > 1;
        if (down || out) { O.splice(i, 1); if (this.on.gone) this.on.gone(o); if (!o.fire && !o.free && this.state === 'play') this.miss(o); }
      }
    },
    miss(o) { this.combo = 0; if (this.t - this.missAt < SET.missMercy) { if (this.on.slip) this.on.slip(o); return; } this.missAt = this.t; if (this.on.miss) this.on.miss(o); this.lose(); },
    lose() { this.lives = Math.max(0, this.lives - 1); if (this.lives <= 0 && this.state === 'play') { this.state = 'lost'; if (this.on.lose) this.on.lose(); } },

    stroke(mouse) { return { n: 0, pts: 0, last: -9, mouse: !!mouse, slow: false, spare: null, veil: [] }; },
    inFire(x, y) { const l = this.objs.filter((o) => o.fire && Math.hypot(o.x - x, o.y - y) < o.r * SET.fireReach + 14 * this.fit); return l.length ? l : null; },
    slash(ax, ay, bx, by, q, st) {
      if (this.state !== 'play') return 0;
      const O = this.objs, hits = []; let any = 0; if (st && st.veil && st.veil.length) st.veil = st.veil.filter((k) => this.t - k.t < SET.veil);
      for (const o of O) {
        if (o.fire && st && st.spare && st.spare.includes(o)) { if (Math.hypot(o.x - ax, o.y - ay) < o.r * SET.fireReach + 14 * this.fit) continue; st.spare = null; }
        const h = near(o.x, o.y, ax, ay, bx, by, n1); let d = h.d, x = h.x, y = h.y, reach = o.r * (st && st.mouse ? SET.fireMouse : SET.fireReach);
        if (!o.fire) { reach = o.r * SET.reach + (q || 0) * SET.blade * this.fit; const g = near(o.px, o.py, ax, ay, bx, by, n2); if (g.d < d) { d = g.d; x = g.x; y = g.y; } }
        if (d <= reach && y > this.water(o) + 6) continue;
        if (d <= reach && o.fire) { const hides = (k) => !k.fire && (k.z || 0) > (o.z || 0) + 0.12 && Math.hypot(k.x - x, k.y - y) < k.r * 0.94; if (O.some(hides) || st && st.veil && st.veil.some(hides)) continue; }
        if (d <= reach && o.fire && !o.free && o.sight !== undefined && o.sight < SET.sight) continue;
        if (d <= reach && o.free === 2) { if (o.fire && this.on.graze) this.on.graze(o); continue; }      // nothing can touch it (yet)
        if (d <= reach && o.fire && st && st.slow) continue;
        if (d <= reach) hits.push({ o, x, y, s: Math.hypot(x - ax, y - ay) });
      }
      hits.sort((a, b) => a.s - b.s);
      const l = Math.hypot(bx - ax, by - ay) || 1;
      for (const h of hits) {
        if (this.state !== 'play') break;
        h.dx = (bx - ax) / l; h.dy = (by - ay) / l; h.q = q || 0;
        if (h.o.fire) { if (this.t - this.hurtAt < SET.mercy) continue; this.take(h.o); this.hurtAt = this.t; this.combo = 0; any++; if (this.on.burn) this.on.burn(h.o, h); this.lose(); }
        else { this.take(h.o); any++; this.cut(h.o, h, st); }
      }
      return any;
    },
    take(o) { const i = this.objs.indexOf(o); if (i >= 0) this.objs.splice(i, 1); },
    cut(o, hit, st) {
      this.combo++; this.best = Math.max(this.best, this.combo); this.levelBest = Math.max(this.levelBest, this.combo);
      let gain = SET.point; const five = this.combo % 5 === 0; if (five) gain += SET.five;
      if (st) { st.n++; st.pts += gain; st.last = this.t; (st.veil = st.veil || []).push({ x: o.x, y: o.y, r: o.r, z: o.z || 0, t: this.t }); }
      if (this.on.cut) this.on.cut(o, hit, st, gain, five);
      this.earn(gain);
    },
    settle(st) {
      if (!st || st.n < 1) return 0;
      const n = st.n, b = bonus(n), pts = st.pts + b; st.n = st.pts = 0;
      if (n > 1) { if (this.on.pay) this.on.pay(st, n, pts); if (this.state === 'play') this.earn(b); else if (this.state === 'passed') { this.score += b; this.levelScore += b; } }
      return b;
    },
    earn(n) { this.score += n; this.levelScore += n; if (this.state === 'play' && this.levelScore >= this.cfg.target) { this.state = 'passed'; if (this.on.pass) this.on.pass(); } },
  };
  root.RULES = { SET, LEVELS, HOLD, World, bonus, near, H, depth: { scale, water, away, of: depthOf } };
})(typeof window !== 'undefined' ? window : globalThis);

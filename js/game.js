(function () {
  'use strict';
  const { SET, LEVELS, World, near, depth: SPACE } = RULES;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, R = (a, b) => a + (b - a) * Math.random();
  const H = 1125, S = GX.scene, FX = GX.fx;
  const NUM = '零一二三四五六七八九十';

  const FEEL = {
    crack: 0.07,                                // seconds the blade stands in a ball before it is two halves
    part: [215, 310],                           // how fast the halves drift apart, units a second
    carry: 0.13, keep: 0.42,                    // how much of the stroke's speed they take on (at most 520), how much of the ball's own they keep
    roll: [0.5, 1.2],                           // and how they roll over, radians a second
    fall: 1200,                                 // and fall, units a second squared
    stop: 0.075, stopMore: 0.022, stopMax: 0.13, slowest: 0.06,      // the hit-stop: seconds for one ball, more for each further one of the same stroke; how much time is left running
    worn: 1.6,                                  // a hit-stop wears off when they come thick: seconds until it is fresh again
    blade: [1150, 1750], bladeLife: 0.40,       // the blade of light: how long for a slow and a quick stroke; how long it lives
    splash: 0.10,                               // seconds until the ink stands as in the reference (its age 0.42 in js/splash.js)
    trail: 0.34,                                // how long a stretch of the trail lives
    rest: 0.11,                                 // seconds a mouse may stand still before its stroke is over
    wander: 450,                                // a mouse slower than this (units a second) only wanders: it does not set fire off
    pay: 0.18,                                  // seconds after the last ball of a stroke until its pay-out, if the stroke has not ended by then
    hint: 2.5, hintSlow: 0.90, hintSafe: 0.5,   // the first ball of fire: how long it is pointed out, how much slower time runs, how long it still cannot be hit after
    chain: 0.065,                               // when a level is passed, what still flies breaks one after the other, away from the last blow: seconds between two
    card: 1.15,                                 // seconds from the end of a level to its card
  };

  const G = (window.GAME = {
    state: 'title',                             // title, play, passed, lost, paused, card
    P: 4, T: 4, real: 0, stop: 0, held: 0, slow: 0, shake: 0, heat: 0, blaze: 0, count: 0, passed: false, best: 0,
    broken: [], bursts: [], leaving: [], splashes: [], strokes: [], glows: [], stroke: null, blade: null, hint: null, shown: null, hinted: false, card: 0, back: null, before: 0,
  });
  try { G.best = +localStorage.getItem('orb.best') || 0; } catch (e) {}
  const W = (G.world = new World({ on: { glow, surface, launch, sink, cut, pay, burn, miss, slip: () => hud(), graze, pass, lose } }));
  const side = (x) => clamp((x - 1000) / (GX.view.w / 2), -1, 1);
  const zoom = (o) => SPACE.scale(o.z), face = (o) => { const y = W.water(o); return y < H + 60 ? y : null; };

  function launch(o) {
    if (o.fire) { o.power = 1; if (!G.hinted) o.free = 2; SFX.fire(side(o.x), o.z); }
    if (o.from === 'below') { o.x0 = o.x; o.y0 = W.water(o); o.d0 = o.d; if (o.fire) o.under = true; else { o.tied = true; SFX.rise(side(o.x), o.z); } }
  }
  function glow(o) { if (SFX.glow) SFX.glow(side(o.x), o.z, o); }
  function surface(o) { if (SFX.surface) SFX.surface(side(o.x), o.z, o); }
  function breakOut(o) { o.under = false; const y = W.water(o), k = zoom(o); GX.lift.burst({ x: o.x, y, r: o.r, z: o.z || 0 }); GX.ink.rise(o.x, o.r, y, k); }
  function sink(o) { if (!o.fire) return;      // (ink runs into one with the lake: hold)
    GX.ink.drop(clamp(o.x, GX.view.x + 20, GX.view.x + GX.view.w - 20), W.water(o), o.r, zoom(o)); }
  function miss(o) {
    for (const st of G.strokes) if (st.n) settle(st);
    SFX.miss(side(o.x), o.z); FX.hurt = Math.max(FX.hurt, 0.42); FX.warm = 0; UI.quiet();      // praise does not stand over a loss
    UI.pop('漏了一颗', clamp(o.x, W.x0 + 130, W.x1 - 130), clamp(Math.min(o.y, W.water(o)) - 24 * zoom(o), 260, 985), 'warn');      // (where it went under)
    hud();
  }
  function cut(o, hit, st, gain, five) {
    const q = hit.q || 0, dx = hit.dx, dy = hit.dy, nx = -dy, ny = dx;
    const far = (hit.x - o.x) * nx + (hit.y - o.y) * ny, off = clamp(far, -0.62 * o.r, 0.62 * o.r), cx = o.x + nx * off, cy = o.y + ny * off;
    const lie = clamp(far, -0.92 * o.r, 0.92 * o.r), bx = o.x + nx * lie, by = o.y + ny * lie;
    for (const b of G.broken) if (b.age < FEEL.crack && Math.abs((b.o.x - bx) * nx + (b.o.y - by) * ny) > b.o.r * 0.9) b.age = FEEL.crack;
    G.broken.push({ o, age: 0, nx, ny, off, dx, dy, q, apart: null, seed: 1 + Math.floor(R(0, 9999)) });
    if (!hit.still) {
      const L = lerp(FEEL.blade[0], FEEL.blade[1], clamp(0.5 * q + 0.25 * (st ? st.n - 1 : 0), 0, 1)), back = R(0.42, 0.52);
      G.blade = { x0: bx - dx * L * back, y0: by - dy * L * back, x1: bx + dx * L * (1 - back), y1: by + dy * L * (1 - back), power: 1, peak: back, age: 0 };
    }
    G.splashes.push({ x: cx, y: cy, r: o.r, angle: Math.atan2(dy, dx), age: 0, seed: hit.still ? 0 : 1 + Math.floor(R(0, 9999)), clock: 0, k: zoom(o), z: o.z || 0, vx: o.vx * 0.25, vy: o.vy * 0.12, apart: 190 * o.r / 95 });
    if (G.splashes.length > 4) G.splashes.shift();
    G.broken[G.broken.length - 1].burst = GX.spray.burst({ x: cx, y: cy, r: o.r, dx, dy, vx: o.vx * 0.30 + dx * 40, vy: o.vy * 0.24 + dy * 40, power: 0.75 + 0.5 * q, seed: 1 + Math.floor(R(0, 9999)), k: zoom(o), z: o.z || 0, water: W.water(o) });
    punch(FEEL.stop + FEEL.stopMore * (st ? st.n - 1 : 0)); G.shake = Math.max(G.shake, 3.5 + 2 * (st ? st.n : 1));
    GX.trail.burst({ x: cx, y: cy, dx, dy, n: Math.round(46 + 26 * q + 30 * G.heat), heat: G.heat, r: o.r });
    G.count++; if (!hit.still) SFX.cut({ k: st ? st.n : 1, combo: W.combo, size: clamp((o.r / W.fit - 55) / 75, 0, 1), x: side(o.x), z: o.z });
    if (st) { (st.at = st.at || []).push({ x: cx, y: cy }); st.lastReal = G.real; }
    if (five) {
      const k = Math.min(1, W.combo / 40), said = FIRE[W.combo]; SFX.combo(W.combo / 5); UI.callout(said || '+' + SET.five, said ? '+' + SET.five : '', said ? 0.3 + 0.7 * k : 0.1); UI.flare(said ? 0.5 + 0.5 * k : 0.35 + 0.35 * k); FX.warm = Math.max(FX.warm, 0.4 + 0.6 * k);
    }
    hud(st ? st.pts : gain);
  }
  function pay(st, n, points) {
    SFX.multi(n); GX.trail.star(st.at || [], G.heat);
    UI.callout(n === 2 ? '双斩' : count(n) + '连斩', '+' + RULES.bonus(n), clamp(0.3 + 0.2 * (n - 1), 0, 1)); UI.flare(clamp(0.3 + 0.2 * n, 0, 1));
    FX.warm = Math.max(FX.warm, 0.35 + 0.15 * n); if (n >= 3) { G.slow = Math.max(G.slow, Math.min(1, 0.3 + 0.18 * n)); G.shake = Math.max(G.shake, 6 + n); }
    st.show = points; st.at = null; requestHud = true;
  }
  let requestHud = false;
  function burn(o) {
    G.bursts.push(Object.assign(entry(o), { x: o.x, y: o.y, power: 1, boom: 0, vx: o.vx * 0.12, vy: o.vy * 0.1 }));
    const by = clamp(zoom(o), 0.6, 1.7); SFX.boom(side(o.x), o.z); punch(0.11); G.shake = 15 * Math.pow(by, 0.8); FX.hurt = 1; FX.flash = 0.50 * Math.pow(by, 0.5); FX.warm = 0; UI.quiet(); UI.pop('碰到心火弹', clamp(o.x, W.x0 + 170, W.x1 - 170), clamp(o.y + o.r + 150 * W.fit, 260, 985), 'warn'); endStroke(true); hud();
  }
  function graze(o) { if (o.grazed > G.real - 0.6) return; o.grazed = G.real; SFX.fire(side(o.x)); }
  const FIRE = { 5: '心火初燃', 10: '心火升腾', 20: '烈焰冲天', 40: '焚尽墨海' };
  function count(n) { return n <= 10 ? NUM[n] : n < 20 ? '十' + (n % 10 ? NUM[n % 10] : '') : n < 100 ? NUM[Math.floor(n / 10)] + '十' + (n % 10 ? NUM[n % 10] : '') : String(n); }
  let news = null;
  function hud(gain) { news = news || {}; if (gain !== undefined) news.gain = gain; }
  function tell() { if (!news) return; const s = Object.assign(news, { level: W.level, score: W.score, combo: W.combo, lives: W.lives, progress: W.cfg ? W.progress : 0 }); news = null; UI.set(s); }
  function punch(s) { G.stop = Math.max(G.stop, Math.min(FEEL.stopMax, s) / (1 + 5 * G.held)); }

  const canvas = document.getElementById('gl');
  let pid = null, hover = false, restAt = null, lastMove = 0, ids = 0;
  const place = (e) => { const r = canvas.getBoundingClientRect(), k = H / (r.height || 1); return [1000 - GX.view.w / 2 + (e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const now = () => (G.manual ? G.real * 1000 : performance.now());
  function begin(x, y, rt, mouse) {
    const st = W.stroke(mouse); st.pts = 0; st.line = [{ x, y, rt, d: 0 }]; st.fire = { pts: [{ x, y, t: G.T }], w: W.fit, heat: G.heat, live: true, id: ++ids }; st.clock = G.T;
    G.stroke = st; G.strokes.push(st); lastMove = now(); return st;
  }
  function speedTo(st, dist, rt) { const p = st.line, last = p[p.length - 1]; let i = p.length - 1; while (i > 0 && rt - p[i].rt < 40) i--; return (last.d + dist - p[i].d) / Math.max(0.004, (rt - p[i].rt) / 1000); }
  function to(x, y, rt) {
    const st = G.stroke; if (!st) return; const last = st.line[st.line.length - 1], dist = Math.hypot(x - last.x, y - last.y); if (dist < 3) return;
    const v = speedTo(st, dist, rt), q = clamp((v - 900) / 2600, 0, 1); st.slow = hover && v < FEEL.wander;
    slash(last.x, last.y, x, y, q, st, v); if (G.stroke !== st) return;
    st.line.push({ x, y, rt, d: last.d + dist }); if (st.line.length > 40) st.line.splice(0, 20); trailTo(st, x, y); lastMove = now();
    if (!st.swung && v > 1700 && last.d + dist > 110) { st.swung = true; SFX.swing(clamp(v / 7500, 0, 1), side(x)); } else if (st.swung && v < 600) st.swung = false;       // a mouse's stroke can run on: each fresh sweep is heard
  }
  function trailTo(st, x, y) { const p = st.fire.pts, t = Math.max(G.T, st.clock + 1e-4); st.clock = t; p.push({ x, y, t }); }
  function slash(ax, ay, bx, by, q, st, v) { G.v = v || 0; W.slash(ax, ay, bx, by, q, st); }
  function endStroke(drop) { const st = G.stroke; pid = null; hover = false; if (!st) return; st.fire.live = false; G.stroke = null; if (!drop) settle(st); else st.dropped = true; }
  function settle(st) { if (!st.dropped) W.settle(st); st.at = null; if (requestHud) { requestHud = false; hud(st.show); } }
  const EDGE = 0.05;
  function toEdge(x, y, ux, uy) { const r = canvas.getBoundingClientRect(), k = H / (r.height || 1), x0 = 1000 - GX.view.w / 2, x1 = x0 + r.width * k; let t = 1e9; if (ux < 0) t = (x0 - x) / ux; else if (ux > 0) t = (x1 - x) / ux; if (uy < 0) t = Math.min(t, -y / uy); else if (uy > 0) t = Math.min(t, (H - y) / uy); return Math.max(0, t); }
  function goOut() {
    const st = G.stroke, n = st ? st.line.length : 0; if (n < 2) return; const a = st.line[n - 2], b = st.line[n - 1]; if (now() - b.rt > 60) return;
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, v = speedTo(st, 0, b.rt), L = toEdge(b.x, b.y, ux, uy); if (L >= 1 && L <= v * EDGE) to(b.x + ux * L, b.y + uy * L, b.rt + L / v * 1000);
  }
  const onButton = (e) => e.target && e.target.closest && e.target.closest('button, a, .card');
  function down(e) {
    if (e.pointerType === 'mouse') SFX.unlock();
    if (onButton(e)) return;
    if (G.state === 'title') { if (e.pointerType === 'mouse' && e.button !== 0) return; opening(); }
    if (e.pointerType !== 'touch' || G.state !== 'play' || e.pointerId === pid) return;       // a mouse cuts already. The finger put down last is the one that cuts
    if (G.stroke) endStroke(); const p = place(e); pid = e.pointerId; hover = false; begin(p[0], p[1], e.timeStamp); e.preventDefault();
  }
  function move(e) {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null, evs = list && list.length ? list : [e];
    if (e.pointerType !== 'touch') {
      if (pid !== null && !hover) return;
      const here = place(e);
      if (!G.stroke) {
        const from = restAt, first = place(evs[0]); restAt = here; if (G.state !== 'play') return; SFX.unlock();
        pid = e.pointerId; hover = true;
        if (from) begin(from[0], from[1], evs[0].timeStamp - 8, true);
        else {                                                               // it came in over the edge: the stroke began out there
          const a = first, b = here, d = Math.hypot(b[0] - a[0], b[1] - a[1]); let x = a[0], y = a[1], rt = evs[0].timeStamp;
          if (d > 6 && evs.length > 1) { const v = d / Math.max(0.004, (e.timeStamp - rt) / 1000), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, L = toEdge(x, y, -ux, -uy); if (L <= v * EDGE) { x -= ux * L; y -= uy * L; rt -= L / v * 1000; } }
          begin(x, y, rt, true);
        }
        const p = G.stroke.line[0]; G.stroke.spare = W.inFire(p.x, p.y);      // it lay there while a ball of fire flew over it: it may first get out
      }
      restAt = here;
    } else if (e.pointerId !== pid || !G.stroke) {
      if ((pid !== null && G.stroke) || G.state !== 'play' || onButton(e)) return; const p = place(evs[0]); pid = e.pointerId; hover = false; begin(p[0], p[1], evs[0].timeStamp);
    }
    for (const ev of evs) { const p = place(ev); to(p[0], p[1], ev.timeStamp); if (!G.stroke) break; }
    if (e.pointerType === 'touch') e.preventDefault();
  }
  function up(e) { SFX.unlock(); if (e.pointerType === 'touch' && e.pointerId === pid) endStroke(); }

  const REF = { orbs: S.orbs.filter((o) => !o.drop), fire: S.embers[0] || { x: 630, y: 582, r: 92, seed: 1 }, blade: Object.assign({}, S.blade) };
  function title() {
    G.state = 'title'; UI.show(false); W.reset(); W.objs.length = 0; W.score = 0; W.best = 0; W.level = 1; W.cfg = LEVELS[0]; clear(); UI.leave(null); UI.closeCards();
    const touch = window.matchMedia && matchMedia('(hover: none), (pointer: coarse)').matches; UI.line(touch ? '按住划开墨珠，避开心火弹' : '点一下开始 · 划开墨珠，避开心火弹'); SFX.mood(0);
    const f = W.fit, put = (o, fire) => { const x = 1000 + (o.x - 1000) * Math.min(1, GX.view.w / 1900); 
      const own = fire ? SET.fireSize[1] : SET.size[o.seed - 1], d = clamp(own / o.r, 0.6, 1.6);
      return { id: ++W.id, fire, seed: o.seed, r: o.r * f, own: o.r * f * d, d, z: SPACE.of(d), w: 0, x, y: o.y, vx: 0, vy: 0, g: 0, turn: 0, spin: 0, age: 9, seen: true, free: fire ? 2 : 1, px: x, py: o.y, hx: x, hy: o.y, power: 1, ref: o }; };
    W.objs = REF.orbs.map((o) => put(o, false)).concat(put(REF.fire, true));
  }
  function hang(t) { let i = 0; for (const o of W.objs) { i++; if (o.hx === undefined) continue; const a = Math.min(1, (t - 4) * 0.5); o.hx = 1000 + (o.ref.x - 1000) * Math.min(1, GX.view.w / 1900); o.r = o.ref.r * W.fit; o.own = o.r * o.d; if (o.e) o.e.r = o.r;      // (laid out anew each time: the window may change its shape)
      o.x = o.hx + a * 3 * Math.sin(t * 0.43 + i * 2.1); o.y = o.hy + a * 7 * Math.sin(t * 0.61 + i * 1.7); o.vx = o.vy = 0; } }
  function opening() {
    if (G.state !== 'title') return;
    const mid = W.objs.find((o) => o.ref === REF.orbs[0]); SFX.start(); UI.line(null);
    for (const o of W.objs) { o.g = R(560, 720) / o.d; o.vy = -R(60, 200) / o.d; o.vx = R(-40, 40) + (o.x - 1000) * 0.05; o.spin = R(-0.3, 0.3); if (o.fire) o.g *= 0.9; }
    G.before = G.best; level(1, true);
    if (mid) {
      const B = REF.blade, l = Math.hypot(B.x1 - B.x0, B.y1 - B.y0), dx = (B.x1 - B.x0) / l, dy = (B.y1 - B.y0) / l, mx = mid.x - mid.hx + mid.hx - 992, my = mid.y - 557, st = begin(B.x0 + mx - dx * 60, B.y0 + my - dy * 60, now() - 60);
      for (let i = 1; i <= 14; i++) trailTo(st, B.x0 + mx + dx * (l + 60) * i / 14, B.y0 + my + dy * (l + 60) * i / 14);
      const h = near(mid.x, mid.y, B.x0 + mx, B.y0 + my, B.x1 + mx, B.y1 + my, {}); mid.vx = mid.vy = 0; W.take(mid); G.v = 2600;
      G.blade = { x0: B.x0 + mx, y0: B.y0 + my, x1: B.x1 + mx, y1: B.y1 + my, power: 1, peak: B.peak, age: 0 }; W.cut(mid, { o: mid, x: h.x, y: h.y, dx, dy, q: 0.6, still: true }, st); endStroke();
    }
  }

  const SAY = ['', '', '心火弹更多了', '来得更快，左右交错', '更快更密，心火弹成群', '一次来得更多', '最后一关，最快最密'];
  function level(n, first) {
    UI.closeCards(); G.back = null; GX.pace.note(); if (!first) clear(); G.state = 'play'; G.card = 0; G.count = 0; W.start(n); if (first) W.next = 2.1;
    UI.show(true); hud(0); UI.leave(n > 1 ? leaveWord() : null, leave); UI.banner('第' + NUM[n] + '关', (n > 1 ? '再得 ' : '得 ') + W.cfg.target + ' 分过关' + (SAY[n] ? ' · ' + SAY[n] : ''), first ? 0.9 : 0.15);
  }
  function clear() { W.objs.length = 0; W.queue.length = 0; G.glows.length = 0; GX.lift.clear(); G.broken.length = G.bursts.length = G.leaving.length = G.splashes.length = G.strokes.length = 0; G.stroke = null; pid = null; hover = false; G.blade = null; endHint(); GX.ink.clear(); GX.spray.clear(); GX.trail.clear(); GX.blade.clear(); FX.hurt = FX.warm = FX.flash = 0; G.stop = G.slow = G.held = G.shake = G.heat = G.blaze = 0; G.shown = null; }
  function clearAir(from) {
    const far = (o) => Math.hypot(o.x - from.x, o.y - from.y), list = from ? W.objs.slice().sort((a, b) => far(a) - far(b)) : W.objs; let i = 0;
    if (from) { const way = [from].concat(list.filter((o) => !o.fire).slice(0, 4)).map((o) => ({ x: o.x, y: o.y })); if (way.length > 1) GX.trail.star(way, 1); }
    for (const o of list) {
      if (o.fire) { if (!o.under) G.leaving.push({ o, age: 0 }); }      // (what has not come out yet stays where it is, and its light dies away)
      else { const a = R(0, TAU), dx = Math.cos(a), dy = Math.sin(a); G.broken.push({ o, age: FEEL.crack - (from ? FEEL.chain * ++i : 0), nx: -dy, ny: dx, off: R(-0.2, 0.2) * o.r, dx, dy, q: 0.1, apart: null, soft: true, nth: from ? i : 1, seed: 1 + Math.floor(R(0, 9999)) }); }
    }
    W.objs.length = 0; W.queue.length = 0; endHint();
  }
  const leaveWord = () => (window.PeachHost ? PeachHost.leaveLabel : '退出游戏');
  function save() { if (W.score > G.best) { G.best = W.score; try { localStorage.setItem('orb.best', String(G.best)); } catch (e) {} } return G.before > 0 && W.score > G.before && W.score >= G.best; }      // a record only if there was one before this run
  function pass() {
    G.state = 'passed'; G.passed = true; const last = W.level >= LEVELS.length, best = save() && last;
    const s = G.splashes[G.splashes.length - 1]; clearAir(s ? { x: s.x, y: s.y } : { x: 1000, y: 500 }); punch(FEEL.stopMax); G.shake = Math.max(G.shake, 10); G.blaze = last ? 2 : 1;
    (last ? SFX.final : SFX.clear)(); SFX.mood(0.08); FX.warm = 1; FX.flash = 0.25; G.slow = 1; UI.flare(); hud();
    const show = () => UI.card({ kind: last ? 'final' : 'clear', level: W.level, best, stats: [['斩落墨珠', G.count], ['最高连击', W.levelBest], ['总分', W.score]],
      left: last ? { label: '再玩一次', fn: restart } : { label: '下一关', fn: () => level(W.level + 1) }, right: { label: leaveWord(), fn: () => away(show) } });
    G.card = FEEL.card; G.show = () => { save(); show(); };      // (what the last blow earned on top may come after the end)
  }
  function lose() {
    G.state = 'lost'; const best = save(); SFX.over(); SFX.mood(0.05); G.slow = 1; endStroke(true); W.queue.length = 0; endHint(); hud();
    const show = () => { clearAir(); UI.card({ kind: 'over', level: W.level, best, stats: [['本关得分', W.levelScore], ['离过关还差', Math.max(0, W.cfg.target - W.levelScore)], best ? ['总分', W.score] : ['最高连击', W.levelBest]], left: { label: '再试一次', fn: retry }, right: { label: leaveWord(), fn: () => away(show) } }); };
    G.card = FEEL.card + 0.15; G.show = show;
  }
  function retry() { W.score = W.base; level(W.level); }                      // the level that was lost, from its beginning, with the score from before it
  function restart() { G.before = G.best; W.score = 0; W.best = 0; level(1); }
  function away(back) {
    if (!(window.PeachHost && PeachHost.alone)) { toPlatform(back); return; }
    G.back = () => { G.back = null; back(); }; UI.notice({ title: '已退出游戏', text: '可以关掉这一页，也可以返回接着玩', back: () => G.back && G.back() });
  }
  function leave() { if (G.card > 0) { G.card = 0; G.state = 'card'; } if (G.state === 'card') { away(G.show); return; } if (G.state === 'play') pause(); if (G.state === 'paused') away(panel); }
  function panel() { UI.pause({ resume, restart: { label: '重玩本关', fn: () => { SFX.suspend(false); G.state = 'play'; retry(); } }, leave: W.level > 1 ? { label: leaveWord(), fn: () => away(panel) } : null, muted: SFX.isMuted(), setMuted: (b) => SFX.setMuted(b) }); }
  function pause() { if (G.state !== 'play') return; endStroke(); if (G.state !== 'play') return; restAt = null; G.state = 'paused'; SFX.suspend(true); tell(); panel(); }      // (the card names the level: it must have been told of a new one first)
  function resume() { if (G.state !== 'paused') return; UI.closeCards(); G.back = null; GX.pace.note(); G.state = 'play'; G.slow = 1; SFX.suspend(false); if (G.hint) { G.hint.t = 0; warn(G.hint.o); } }      // time comes back within half a second. The card took the words about the fire away: they are said again
  const warn = (o) => UI.point({ x: o.x, y: o.y, r: o.r, main: '心火弹碰不得', sub: '碰到会炸，少一颗心', left: o.x > 1000 });
  const toggle = () => { if (G.back) G.back(); else if (G.state === 'play') pause(); else if (G.state === 'paused') resume(); };

  function pointOut() {
    if (G.hinted || G.hint || G.state !== 'play') return; const busy = G.blade || G.strokes.length || G.broken.some((b) => b.age < 0.35);
    for (const o of W.objs) if (o.fire && o.free === 2 && o.hx === undefined && o.y < 760 && (!busy || o.vy > -160 || o.grazed) && o.x > W.x0 + 190 && o.x < W.x1 - 190) {
      G.hint = { o, t: 0 }; G.hinted = true; SFX.hint(); warn(o); return;
    }
  }
  function endHint() { if (!G.hint) return; const o = G.hint.o; G.hint = null; UI.point(null); setFree(o, 0); }
  function setFree(o, s) { o.safe = s; if (!s) o.free = 0; }

  function update(dt) {
    if (!(dt > 0)) return (G.g = 0);                                       // the browser may tell the same moment twice
    G.real += dt; G.stop = Math.max(0, G.stop); let k = 1;
    if (G.state === 'paused') k = 0;
    else {
      if (G.stop > 0) { const s = Math.min(G.stop, dt); k = 1 - (s / dt) * (1 - FEEL.slowest); G.stop -= dt; }
      G.held = G.held * Math.exp(-dt / FEEL.worn) + (1 - k) * dt;
      G.slow *= Math.exp(-4 * dt); k *= 1 - 0.6 * Math.min(1, G.slow); if (G.state === 'lost') k *= 0.45;
      if (G.hint) { const h = G.hint; h.t += dt; const a = Math.min(1, h.t / 0.22) * Math.min(1, (FEEL.hint - h.t) / 0.3); k *= 1 - FEEL.hintSlow * clamp(a, 0, 1); if (h.t >= FEEL.hint) { G.hint = null; UI.point(null); for (const o of W.objs) if (o.fire && o.hx === undefined) setFree(o, FEEL.hintSafe); } }
    }
    const g = dt * k, f = G.state === 'paused' ? dt : G.hint ? Math.max(g, 0.85 * dt) : g; G.g = g;      // in a pause the fire of the last stroke burns down, it does not stand across the card
    G.T += f;
    if (f > g) burnBlade(f - g);
    if (hover && G.stroke && now() - lastMove > FEEL.rest * 1000) endStroke();
    if (G.state === 'title') { G.P += g; hang(G.P); return g; }
    if (g > 0) {
      G.P += g;
      const n = Math.ceil(g / 0.0085); for (let i = 0; i < n; i++) W.step(g / n);
      for (const o of W.objs) if (o.safe > 0) { o.safe -= g; if (o.safe <= 0) o.free = 0; }
      for (const o of W.objs) if (o.fire && !o.by && o.w < 0 && o.z > 0.62) { o.by = true; G.shake = Math.max(G.shake, 5); }
      pointOut(); pieces(g);
      if (G.state === 'play') SFX.mood(clamp(0.18 + 0.12 * (W.level - 1) + (0.5 - 0.03 * W.level) * W.heat, 0, 1));
    }
    for (const st of G.strokes) if (st.n && G.real - (st.lastReal || 0) > FEEL.pay) settle(st);
    const c = W.combo, want = c < 2 ? 0 : c < 10 ? 0.6 * (c - 1) / 9 : Math.min(1, 0.6 + 0.4 * (c - 10) / 30); G.blaze *= Math.exp(-1.1 * dt); G.heat += (want - G.heat) * (1 - Math.exp(-dt * (want > G.heat ? 6 : 2.2)));
    if (G.card > 0 && G.state !== 'paused') { G.card -= dt; if (G.card <= 0) { endStroke(true); G.state = 'card'; UI.set({ gain: 0 }); G.show(); } }
    return g;
  }
  function pieces(g) {
    const life = 0.45, boom = GX.BOOM_LIFE || 1.1;
    for (let i = G.broken.length - 1; i >= 0; i--) {
      const b = G.broken[i], o = b.o; b.age += g; if (b.age < 0) { W.fly(o, g); continue; }      // its turn has not come: it flies on
      if (!b.apart && b.age >= FEEL.crack) {
        if (b.nth) SFX.chain(b.nth, side(o.x));
        const s = Math.min(520, FEEL.carry * (G.v || 0)) * (b.soft ? 0 : 1), kx = o.vx * FEEL.keep + b.dx * s, ky = o.vy * FEEL.keep + b.dy * s;
        b.apart = [1, -1].map((side) => { const p = R(FEEL.part[0], FEEL.part[1]) * (o.r / 95) * (b.soft ? 0.5 : 1); return { side, x: o.x, y: o.y, vx: kx + b.nx * side * p, vy: ky + b.ny * side * p, roll: side * R(FEEL.roll[0], FEEL.roll[1]) * (b.nx * b.dy - b.ny * b.dx > 0 ? 1 : -1), a: 0, seed: o.seed }; });
        const at = { x: o.x + b.nx * b.off, y: o.y + b.ny * b.off, r: o.r, k: zoom(o), z: o.z || 0, water: W.water(o), dx: b.dx, dy: b.dy, vx: kx, vy: ky, power: b.soft ? 0.55 : 0.75 + 0.5 * b.q, seed: b.seed };
        GX.spray.pour(b.burst || GX.spray.burst(at), { x: o.x, y: o.y, vx: kx, vy: ky, off: b.off });
      }
      if (b.apart) for (const h of b.apart) { h.vy += FEEL.fall * zoom(o) * g; h.vx *= Math.exp(-0.9 * g); h.x += h.vx * g; h.y += h.vy * g; h.a += h.roll * g; }
      else { o.x += o.vx * 0.15 * g; o.y += o.vy * 0.15 * g; }
      if (b.age > life) G.broken.splice(i, 1);
    }
    for (let i = G.bursts.length - 1; i >= 0; i--) { const b = G.bursts[i]; b.boom += g; b.x += b.vx * g; b.y += b.vy * g; if (b.boom > boom) G.bursts.splice(i, 1); }
    for (let i = G.leaving.length - 1; i >= 0; i--) { const l = G.leaving[i]; l.age += g; const o = l.o; o.vy += o.g * 0.4 * g; o.x += o.vx * 0.6 * g; o.y += o.vy * 0.6 * g; o.power = Math.max(0, 1 - l.age / 0.5); if (l.age > 0.5) G.leaving.splice(i, 1); }
    const hold = GX.splash && GX.splash.hold || 0.42, end = GX.splash && GX.splash.life || 1.25;
    for (let i = G.splashes.length - 1; i >= 0; i--) { const s = G.splashes[i]; s.clock += g; s.age = s.clock < FEEL.splash ? hold * Math.pow(s.clock / FEEL.splash, 0.7) : hold + (s.clock - FEEL.splash); s.x += s.vx * g; s.y += s.vy * g; if (s.age > end) G.splashes.splice(i, 1); }
    burnBlade(g);
  }
  function burnBlade(s) { const b = G.blade; if (!b) return; b.age += s; b.power = b.age < 0.04 ? 1 : Math.pow(Math.max(0, 1 - (b.age - 0.04) / (FEEL.bladeLife - 0.04)), 1.4); if (b.power <= 0) G.blade = null; }

  function entry(o) { const e = o.e || (o.e = o.fire ? { seed: o.seed, power: 1 } : { seed: o.seed, turn: 0, vx: 0, vy: 0, cut: 0 }); e.x = o.x; e.y = o.y; e.r = o.r; e.z = o.z || 0; e.water = wet(o, o.y); e.held = false; return e; }
  function hold(o, e) {
    if (!o.own) return e; const c = W.high(o); e.c = c; e.d = o.d; e.own = o.own; e.G = o.G;
    if (o.tied) { if (c < RULES.HOLD.free && o.vy < 0) { e.held = true; e.down = false; e.x0 = o.x0; e.y0 = o.y0; e.d0 = o.d0; } else o.tied = false; }
    else if (o.vy > 0 && c < 1.46) { e.held = true; e.down = true; e.x0 = o.x; e.y0 = W.water(o); e.d0 = o.d; if (c < 0.12) { if (!o.in) { o.in = true; GX.lift.fall(e); } return null; } }
    return e;
  }
  function shine(dt) {
    const L = G.glows; for (const l of L) l.on = false;
    const on = (o, lamp, dome) => { const below = o.from === 'below'; let l = o.lamp; if (!l) L.push(l = o.lamp = { seed: o.seed, power: 0, fade: 1, r: o.r }); l.on = true; l.x = below ? o.x : clamp(o.x, W.x0 - 0.5 * o.r, W.x1 + 0.5 * o.r); l.face = W.water(o); l.y = Math.min(l.face, H + 6); l.r = o.r;      // (of one so near that the lake there lies below the picture, the light wells up over the lower edge)
      l.z = o.z || 0; l.lamp = below ? lamp : 0.62 * lamp; l.beside = !below; l.dome = below ? dome : 0; l.fade = 1; };
    for (const q of W.queue) if (q.o && q.o.lit) on(q.o, q.o.lit, clamp(1 - q.o.wait / 0.13, 0, 1) * 0.82);
    for (const o of W.objs) if (o.under) { if (W.high(o) > -0.45) breakOut(o); else on(o, 1, 0.82 + 0.18 * clamp((W.high(o) + 1.1) / 0.65, 0, 1)); }
    for (let i = L.length - 1; i >= 0; i--) { const l = L[i]; if (!l.on) { l.dome = 0; if ((l.fade -= dt / (l.gone ? 0.12 : 0.30)) <= 0) L.splice(i, 1); } }
    S.lamps = L;
  }
  function wet(o, y) { const l = face(o); return l !== null && y + o.r * (o.fire ? 5 : 1.2) > l ? l : null; }      // (a fire's tail reaches far down)
  const NONE = { x0: 0, y0: -900, x1: 100, y1: -900, power: 0, peak: 0.5, age: 9 };
  function paint(dt) {
    const orbs = [], emb = [], parts = [];      // parts: where the two sides of a ball just cut are by now: no body any more, but some threads still hang on them (js/splash.js)
    for (const b of G.broken) if (b.apart) for (const h of b.apart) { const c = Math.cos(h.a), s = Math.sin(h.a), o = b.o, e = h.e || (h.e = { r: o.r, seed: o.seed, cut: 0, split: { off: b.off, side: h.side } }), k = e.split; e.x = h.x; e.y = h.y; e.z = o.z || 0; e.water = wet(o, h.y + 0.6 * o.r); e.turn = o.turn + h.a; e.vx = h.vx; e.vy = h.vy; k.nx = b.nx * c - b.ny * s; k.ny = b.nx * s + b.ny * c; k.age = b.age; parts.push(e); }
    for (const o of W.objs) {
      if (o.fire) { let wx = -o.vx / (o.r * 10), wy = -o.vy / (o.r * 10); const l = Math.hypot(wx, wy); if (l > 1.2) { wx *= 1.2 / l; wy *= 1.2 / l; } const e = entry(o); e.power = o.power * (1 + 0.6 * Math.max(0, 1 - (G.real - (o.grazed || -9)) / 0.35)); if (o.hx !== undefined && o.g === 0) e.wind = undefined; else { e.wind = e.wind || [0, 0]; e.wind[0] = wx; e.wind[1] = wy; } emb.push(e); }
      else { const e = hold(o, entry(o)); if (!e) continue; e.turn = o.turn; e.vx = o.vx; e.vy = o.vy; orbs.push(e); }
    }
    shine(G.state === 'paused' ? 0 : dt);
    for (const l of G.leaving) { const e = entry(l.o); e.power = l.o.power; emb.push(e); }
    for (const b of G.bursts) emb.push(b);
    let n = 0; for (const b of G.broken) if (!b.apart && (n < 4 || b.age < 0)) { const o = b.o, e = entry(o); e.turn = o.turn; e.cut = b.age < 0 || b.soft ? 0 : 1; if (e.cut) n++; orbs.push(e); }
    const far = (a, b) => (a.z || 0) - (b.z || 0); orbs.sort(far); emb.sort(far);
    S.orbs = orbs; S.parts = parts; S.embers = emb; S.splashes = G.splashes; S.blade = G.blade || NONE;
    for (let i = G.strokes.length - 1; i >= 0; i--) { const st = G.strokes[i], p = st.fire.pts; let k = 0; while (k < p.length && G.T - p[k].t > FEEL.trail + 0.04) k++; if (k > 1) p.splice(0, k - 1); st.fire.heat = Math.max(st.fire.heat * 0.999, G.heat); if (!st.fire.live && (p.length < 2 || G.T - p[p.length - 1].t > FEEL.trail)) { if (st.n) settle(st); G.strokes.splice(i, 1); } }
    S.strokes = G.strokes.map((s) => s.fire); GX.trail.now = G.T;
    if (G.hint) G.shown = { o: G.hint.o, left: 0.3 };
    if (G.shown) { UI.pointAt(G.shown.o.x, G.shown.o.y); if (!G.hint && (G.shown.left -= dt) < 0) G.shown = null; }      // the ring goes along with it while it fades
    FX.heat = G.heat; FX.blaze = G.blaze;                                   // the lake answers (js/backdrop.js)
    if (G.state !== 'paused') { FX.hurt *= Math.exp(-2.3 * dt); FX.warm *= Math.exp(-2.6 * dt); FX.flash *= Math.exp(-7 * dt); G.shake *= Math.exp(-8.5 * dt); for (const k of ['hurt', 'warm', 'flash']) if (FX[k] < 0.004) FX[k] = 0; if (G.shake < 0.15) G.shake = 0; }
    const a = G.real * 71; FX.x = G.shake * (Math.sin(a) + 0.5 * Math.sin(a * 1.71 + 1)) / 1.5; FX.y = G.shake * (Math.sin(a * 1.23 + 2) + 0.5 * Math.sin(a * 2.03)) / 1.5;
    const dim = G.state === 'paused' || G.state === 'card' ? 0.4 : G.hint ? 0.32 * clamp(Math.min(G.hint.t / 0.25, (FEEL.hint - G.hint.t) / 0.3), 0, 1) : 0; FX.dim += (dim - FX.dim) * (1 - Math.exp(-dt * 8)); if (Math.abs(FX.dim - dim) < 0.004) FX.dim = dim;
  }

  let idle = 0;
  Object.assign(G, {
    frame(dt) {
      W.see(1000 - GX.view.w / 2, GX.view.w); const n = Math.max(1, Math.ceil(dt / 0.05 - 1e-6)), before = FX.dim; let g = 0; for (let i = 0; i < n; i++) g += update(dt / n); tell();      // (a slow machine plays at the same speed, with fewer pictures)
      paint(dt);
      if (G.state === 'paused' && FX.dim === before) { if (++idle > 3) return false; } else idle = 0;
      GX.frame(G.P, g); return true;
    },
    wake() { idle = 0; },
    title, opening, level, pause, resume, toggle, restart, retry, begin, to, end: endStroke, FEEL,
    listen() {
      addEventListener('pointerdown', down, { passive: false }); addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { restAt = null; if (hover) { goOut(); endStroke(); } } });
      document.addEventListener('contextmenu', (e) => e.preventDefault());
      addEventListener('keydown', (e) => {
        SFX.unlock(); if (e.repeat) return;
        if (G.state === 'title' && (e.key === ' ' || e.key === 'Enter')) { opening(); e.preventDefault(); return; }
        if (e.key === 'p' || e.key === 'P' || (e.key === ' ' && G.state === 'play')) { toggle(); e.preventDefault(); }
        if (e.key === 'm' || e.key === 'M') { SFX.setMuted(!SFX.isMuted()); if (G.state === 'paused' && UI.open && !G.back) panel(); }
      });
      UI.onEscape = toggle; if (window.GXHUD) GXHUD.onPause = () => { SFX.unlock(); SFX.ui(); toggle(); };
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); G.wake(); });
      addEventListener('resize', G.wake);
    },
  });
})();

(function () {
  'use strict';
  const canvas = document.getElementById('gl'), Q = GX.query, hold = Q.has('t') ? +Q.get('t') : null, manual = Q.has('manual'), level = Q.has('level');
  const DBG = (window.DBG = { ready: false, still(t) { GX.frame(t, 1 / 60); GX.gl.finish(); }, step(dt) { G.frame(dt); } }), G = window.GAME; G.manual = manual; DBG.game = G;
  const OPENING = {
    layers: ['dragon', 'backdrop', 'embermist', 'orb', 'ember', 'sparks', 'hud'],
    programs: ['sky', 'far light', 'sky made ready', 'dragon cloud', 'sky laid', 'still water', 'sea', 'glints', 'orb body', 'orb strokes', 'ember flow', 'ember soft', 'ember field', 'ember body', 'ember mist', 'ember pool', 'ember lens', 'ember sparks', 'sparks'],
    moving: ['ember stream', 'ember shed'],                                                 // from the second picture on
    first: { layers: ['liftlamp', 'inkwater', 'splash', 'lift', 'liftburst', 'orb', 'ink', 'splashfront', 'sprayrings', 'spray', 'spraygrains', 'blade', 'trail', 'inksheet'], programs: ['ember shed', 'ember trail'] },      // (the opening's ball of fire falls, too)
  };

  const lake = () => UI.picture(false, true), live = () => UI.picture(true);

  const kept = { is: false, down: null, on(e, was) {
    if (e.type === 'keydown' ? e.key !== ' ' && e.key !== 'Enter' : e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.type === 'pointerup' || e.type === 'pointercancel') { if (!was) SFX.unlock(); if (kept.down && kept.down.pointerId === e.pointerId) kept.down = null; return; }
    if (e.type === 'pointermove') { if (kept.down && kept.down.pointerId === e.pointerId) kept.down = e; return; }
    if (!was) SFX.unlock(); if (e.pointerType === 'touch' && !kept.down) kept.down = e;
    if (!kept.is) { kept.is = true; UI.line(null); flare(); }              // the line goes and the fire leaps up: the press was heard
  } };
  let breath = 0, shown = false; const fire = () => G.world.objs.find((o) => o.fire && o.ref);
  function flare() { const o = fire(); if (!o || !shown || G.state !== 'title') return; o.grazed = G.real; GX.fx.flash = Math.max(GX.fx.flash, 0.22); GX.fx.warm = Math.max(GX.fx.warm, 0.40); }
  function breathe(dt) {
    if (!kept.is || (DBG.ready && breath < 0.01)) return; const to = DBG.ready ? 0 : 1; breath += (to - breath) * (1 - Math.exp(-dt * (to ? 4 : 5)));
    const o = fire(); if (o) o.power = 1 + 0.35 * breath;
  }
  const EARLY = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'keydown'];
  const listen = (on) => EARLY.forEach((k) => (on ? addEventListener : removeEventListener)(k, kept.on, { passive: true }));
  const heard = window.HEARD || [];
  function begin() {
    listen(false); G.listen(); DBG.ready = true; if (back) { comeBack(); return; } if (!kept.is) return;
    const d = kept.down; if (d) canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: d.pointerId, pointerType: d.pointerType, isPrimary: true, clientX: d.clientX, clientY: d.clientY, buttons: 1 }));
    if (G.state === 'title') G.opening();
  }

  let last = 0, before = 1 / 60;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (GX.lost || !GX.pace.tick(ms)) return;
    const gap = last ? Math.max(0, (ms - last) / 1000) : 1 / 60, dt = Math.min(gap, 0.25, Math.max(0.05, before * 1.6)); last = ms; before = gap;
    breathe(dt); keepBack();
    if (GX.stale) G.wake();                                                                 // (in a pause nothing is painted: now there is something new)
    G.frame(dt);
  }
  const HOLD = 6, QUIET = ['title', 'paused', 'card'];
  GX.calm = () => QUIET.includes(G.state) || (G.state === 'play' && (G.world.t > HOLD || !(G.world.objs.length + G.broken.length + G.splashes.length)));
  function keepBack() { const W = G.world; if (!GX.warmed && G.state === 'play' && W.t < HOLD) W.next = Math.max(W.next, W.t + 0.35 + RULES.SET.ahead); }
  let shape = innerWidth / innerHeight;
  addEventListener('resize', () => { const now = innerWidth / innerHeight; if (Math.abs(Math.log(now / shape)) > 0.25) G.pause(); shape = now; });

  const store = (v) => { try { if (v) sessionStorage.setItem('orb.back', JSON.stringify(v)); return JSON.parse(sessionStorage.getItem('orb.back')) || {}; } catch (e) { return null; } };
  const came = store() || {}, back = came.level && Date.now() - came.at < 6e5 ? came : null; if (back) store({ lost: came.lost });      // (used once)
  GX.onlost = () => {
    SFX.suspend(true); listen(false); lake(); const W = G.world, on = G.state !== 'title', won = on && (G.state === 'passed' || W.state === 'passed'), last = W.level >= RULES.LEVELS.length, lost = (came.lost || []).filter((t) => Date.now() - t < 12e4).concat(Date.now());
    const noted = store(Object.assign({ lost, at: Date.now(), passed: G.passed, best: W.best, hinted: G.hinted }, on && !(won && last) ? { level: won ? W.level + 1 : W.level, score: won ? W.score : W.base } : {}));
    const alone = lost.length < 3 && noted; GX.onback = alone ? () => location.reload() : () => {};               // without a memory of how often it happened: never by itself
    UI.leave(null); UI.notice({ title: '画面断了', text: alone ? '正在接回来，很快就好' : '显卡一直接不上，可以关掉别的网页再试', back: { label: '重新载入', fn: () => location.reload() } });
  };
  function comeBack() { G.opening(); G.passed = !!back.passed; G.hinted = !!back.hinted; G.world.score = back.score || 0; G.world.best = back.best || 0; G.level(Math.min(RULES.LEVELS.length, back.level)); G.pause(); }
  function fail(e) {
    if (GX.lost) return; console.error(e); DBG.error = String(e && e.message || e); listen(false); lake();
    const text = '这台设备的浏览器画不出这个画面，请换新一点的浏览器，或换一台设备';
    UI.notice({ title: '画面打不开', text, back: { label: '再试一次', fn: () => location.reload() } });
  }

  const still = hold !== null, whole = still || manual || level || Q.has('only');            // everything at once, and nothing shown before
  if (whole) UI.picture(true, true); else { listen(true); for (const e of heard) kept.on(e, true); } if (heard.on) EARLY.forEach((k) => removeEventListener(k, heard.on));
  GX.start(canvas, whole ? null : OPENING, () => { if (!still && !manual) SFX.unlock(); }).then(async () => {
    if (still) { UI.still(); DBG.still(hold); addEventListener('resize', () => DBG.still(hold)); DBG.ready = true; return; }
    if (whole) await GX.warm();                   // every shader is compiled and used once before the first ball flies: the first cut must not stumble
    G.world.see(1000 - GX.view.w / 2, GX.view.w); G.title();
    if (whole) { G.listen(); if (level) { G.opening(); G.world.score = 0; G.level(Math.max(1, Math.min(RULES.LEVELS.length, +Q.get('level') || 1))); } if (manual) { G.frame(1 / 60); DBG.ready = true; return; } requestAnimationFrame(loop); DBG.ready = true; return; }
    if (kept.is || back) UI.line(null);
    G.frame(1 / 60); await GX.moving; G.frame(1 / 60); await GX.worked(); if (GX.lost) return;
    live(); requestAnimationFrame(loop); shown = true; if (kept.is) setTimeout(() => { if (!DBG.ready) flare(); }, 250);
    await GX.first; if (GX.lost) return; begin(); GX.warm().catch((e) => console.error(e));      // (a game that runs is not taken away again)
  }).catch(fail);
})();

(function () {
  'use strict';
  const $ = (s, n) => (n || document).querySelector(s);
  const HUD = $('#hud'), ROOT = $('#ui'), G = window.GXHUD;
  if (!HUD || !ROOT || !G) return;
  const play = G.play, halt = G.halt;
  const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  const K = {
    hud: 420,
    banner: { in: 420, stand: 1500, out: 460 },              // on its way out it becomes the title above the score, which is away for so long
    callout: { ms: 1250, from: 1.35, more: .45, join: 420, low: .70 },      // how large it begins, and how much more at full strength. A second one within 'join' belongs to the same stroke: the first steps down a line, 'low' its size
    pop: 1250,
    point: { close: 520, ring: 1.24, least: 25 },          // the ring's size in radii of the ball, never under so many pixels
    card: { in: 330, out: 170, deaf: 260 },                // deaf: for so long a new card takes no press, so that a stroke that was on its way does not hit a button
    out: 'cubic-bezier(.16,.84,.32,1)',
  };
  const DIG = '零一二三四五六七八九', cn = (n) => { n = Math.max(0, Math.min(99, Math.round(n))); const t = Math.floor(n / 10), u = n % 10; return !t ? DIG[u] : (t > 1 ? DIG[t] : '') + '十' + (u ? DIG[u] : ''); };

  let made = 0;
  function plate(svg, w, h, c, lit) {
    const id = 'p' + ++made, m = w / 2, P = 'M' + (c + .8) + ' .8H' + (w - c - .8) + 'L' + (w - .8) + ' ' + (c + .8) + 'V' + (h - c - .8) + 'L' + (w - c - .8) + ' ' + (h - .8) + 'H' + (c + .8) + 'L.8 ' + (h - c - .8) + 'V' + (c + .8) + 'Z', e = 4.4, q = c * .72;
    const I = 'M' + (q + e) + ' ' + e + 'H' + (w - q - e) + 'L' + (w - e) + ' ' + (q + e) + 'V' + (h - q - e) + 'L' + (w - q - e) + ' ' + (h - e) + 'H' + (q + e) + 'L' + e + ' ' + (h - q - e) + 'V' + (q + e) + 'Z';
    const stop = (o, col, a) => '<stop offset="' + (+o).toFixed(3) + '" stop-color="' + col + '"' + (a === undefined ? '' : ' stop-opacity="' + a + '"') + '/>';
    const lin = (k, x1, y1, x2, y2, s) => '<linearGradient id="' + id + k + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + s + '</linearGradient>', near = (x) => (m + x) / w;
    const defs = lin('t', 0, 0, w, 0, stop(0, '#c0b18c') + stop(.25, '#b3a988') + stop(near(-16), '#beb396') + stop(near(-3), '#fbf4ea') + stop(near(4), '#f4ece0') + stop(near(18), '#c8bc9c') + stop(1, '#bba981'))
      + lin('b', 0, 0, w, 0, stop(0, '#b8a27f') + stop(.3, '#b09d7d') + stop(near(-10), '#ae9c7e') + stop(near(4), '#f0dfc2') + stop(near(18), '#ae9d80') + stop(1, '#a49373'))
      + lin('l', 0, 0, 0, h, stop(0, '#cba793') + stop(.3, '#d4ac9b') + stop(.46, '#cfa795') + stop(.51, '#e2bda9') + stop(.56, '#c79f8c') + stop(1, '#cc9c86'))
      + lin('r', 0, 0, 0, h, stop(0, '#c2a681') + stop(.3, '#bd9a80') + stop(.48, '#b08c72') + stop(.52, '#c09c80') + stop(.6, '#a7846a') + stop(1, '#c29c88'))
      + (lit ? '<radialGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(' + m + ' ' + h / 2 + ') scale(' + w * .56 + ' ' + h * .82 + ')">' + stop(0, '#c49a5e', .60) + stop(.45, '#a9844f', .50) + stop(.8, '#8f7550', .42) + stop(1, '#7d6c50', .38) + '</radialGradient>'
        : lin('g', 0, h, w * .5, 0, stop(0, '#5d523a', .30) + stop(1, '#857556', .30)));
    const C = c + .8, W = w - .8, Y = h - .8, d = (p, s) => '<path d="' + p + '" stroke="' + s + '"/>', u = (k) => 'url(#' + id + k + ')';
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.innerHTML = '<defs>' + defs + '</defs>' + (lit ? '<path d="' + P + '" fill="#120d09" fill-opacity=".45"/>' : '') + '<path d="' + P + '" fill="' + u('g') + '"/><path d="' + P + '" fill="none" stroke="#1a0f08" stroke-opacity=".30" stroke-width="4.2"/>'
      + '<path d="' + I + '" fill="none" stroke="#d6c4a4" stroke-opacity="' + (lit ? .34 : .13) + '" stroke-width="1.1"/><g fill="none" stroke-width="' + (lit ? 2 : 1.75) + '"' + (lit ? '' : ' stroke-opacity=".9"') + '>' + d(P, '#b79d80')
      + d('M.8 ' + (h - C) + 'V' + C, u('l')) + d('M' + W + ' ' + C + 'V' + (h - C), u('r')) + d('M' + C + ' .8H' + (w - C), u('t')) + d('M' + C + ' ' + Y + 'H' + (w - C), u('b'))
      + d('M.8 ' + C + 'L' + C + ' .8', '#d6b896') + d('M' + (w - C) + ' .8L' + W + ' ' + C, '#dcbf98') + d('M' + W + ' ' + (h - C) + 'L' + (w - C) + ' ' + Y, '#d3ac94') + d('M' + C + ' ' + Y + 'L.8 ' + (h - C), '#d0ad8d') + '</g>'
      + (lit ? [0, w].map((x) => { const y = h / 2; return '<path d="M' + (x - 5) + ' ' + y + 'L' + x + ' ' + (y - 5) + 'L' + (x + 5) + ' ' + y + 'L' + x + ' ' + (y + 5) + 'Z" fill="#e2b98c" stroke="#2a1a10" stroke-width="1.4"/>'; }).join('') : '')
      + '<g class="over"><path d="' + P + '" fill="#ffe9c0" fill-opacity=".12" stroke="#fff4d8" stroke-width="1.9"/></g>';
  }
  const gold = (n, t) => { t = String(t); n.dataset.t = t; $('b', n).textContent = t; };      // words in gold stand twice: once more dark, as their seat

  const el = { line: $('.line', ROOT), banner: $('.banner', ROOT), callout: [...HUD.querySelectorAll('.callout')], title: $('.hud-title'), combo: $('.hud-combo'), point: $('.point', ROOT), ring: $('.ring', ROOT), words: $('.words', ROOT), pops: $('.pops', ROOT), leave: $('#hud-leave'), pause: $('#hud-pause'),
    cards: $('.cards', ROOT), card: $('.card', ROOT), veil: $('.veil', ROOT), ground: $('.ground', ROOT), kicker: $('.kicker', ROOT), h2: $('.card h2', ROOT), seal: $('.seal', ROOT), text: $('.card .text', ROOT), stats: $('.stats', ROOT), acts: $('.acts', ROOT), sound: $('.sound', ROOT), state: $('.sound .state', ROOT), top: $('.rule.top', ROOT), low: $('.rule.low', ROOT) };

  const arc = (r, a, b) => { const p = (t) => (r * Math.cos(t)).toFixed(2) + ' ' + (r * Math.sin(t)).toFixed(2); return 'M' + p(a) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(b); };
  $('svg', el.ring).innerHTML = '<g fill="none" vector-effect="non-scaling-stroke"><circle r="60" stroke="#140c06" stroke-opacity=".38" stroke-width="3.4"/><circle r="60" stroke="#ffe2b4" stroke-opacity=".82" stroke-width="1"/></g><g class="turn"><g fill="none" stroke="#ffb274" stroke-width="2.1" stroke-linecap="round"><path d="' + arc(60, -.42, .42) + '"/><path d="' + arc(60, Math.PI - .42, Math.PI + .42) + '"/></g>'
    + [0, 1, 2, 3].map((i) => '<path transform="rotate(' + i * 90 + ') translate(0 -60)" d="M-2.700 0L0 -2.700L2.700 0L0 2.700Z" fill="' + (i % 2 ? '#ffd9a4' : '#e8a070') + '"/>').join('') + '</g>';
  plate($('svg', el.leave), 176, 62, 6.8, false); el.leave.classList.add('plate'); el.pause.classList.add('plate');
  { // the seal of a best score: a small engraved square, ember red
    const P = 'M7 1H77L83 7V77L77 83H7L1 77V7Z';
    $('svg', el.seal).innerHTML = '<path d="' + P + '" fill="#7a2413" fill-opacity=".52"/><path d="' + P + '" fill="none" stroke="#e58a5c" stroke-width="2"/><path d="M9.500 5.500H74.500L78.500 9.500V74.500L74.500 78.500H9.500L5.500 74.500V9.500Z" fill="none" stroke="#f0a878" stroke-opacity=".35" stroke-width="1.1"/>';
  }
  for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd><span class="gold fig"><b></b></span></dd>'; el.stats.appendChild(d); }
  const acts = []; for (let i = 0; i < 6; i++) { const b = document.createElement('button'), lit = i < 3; b.type = 'button'; b.className = 'act plate' + (lit ? ' lit' : ''); b.innerHTML = '<svg aria-hidden="true" focusable="false"></svg><i class="shine"><i></i></i><span class="gold"><b></b></span>'; plate($('svg', b), 296, 86, 9, lit); b.hidden = true; el.acts.appendChild(b); acts.push(b); }
  const pops = []; for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.innerHTML = '<span><b></b><svg viewBox="1907 62 40 36" aria-hidden="true" focusable="false"><g fill="#ff9a68"><g clip-path="url(#crack-l)" transform="translate(-1.500 0) rotate(-7 1926.800 96)"><use href="#heart"/></g><g clip-path="url(#crack-r)" transform="translate(1.500 0) rotate(7 1926.800 96)"><use href="#heart"/></g></g></svg></span>'; el.pops.appendChild(d); pops.push(d); }

  let sw = 1, sh = 1, k = 1;
  function measure() { sw = ROOT.clientWidth || innerWidth; sh = ROOT.clientHeight || innerHeight; k = sh / 1125; }
  measure(); addEventListener('resize', measure);
  const X = (x) => (x - 1000) * k + sw / 2, Y = (y) => y * k, put = (n, x, y) => { n.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; };
  const visible = (n, on) => { n.style.visibility = on ? 'visible' : 'hidden'; n.classList.toggle('on', on); };
  function fade(n, on, ms, frames) {
    if (on) { visible(n, true); return play(n, frames || [{ opacity: 0 }, { opacity: 1 }], { id: 'fade', duration: ms, easing: 'ease-out' }); }
    if (n.style.visibility !== 'visible') return null;
    const a = play(n, [{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { id: 'fade', duration: ms, easing: 'ease-in', fill: 'both' });
    if (a) a.onfinish = () => { visible(n, false); a.cancel(); }; else visible(n, false);
    return a;
  }

  let on = false, held = false;      // wanted by the game; put away for a card
  function hud(ms) {
    const see = on && !held; HUD.style.pointerEvents = 'none'; HUD.inert = !see; G.asleep = !see;
    if (see === (HUD.style.visibility !== 'hidden') && !HUD.dataset.going) return;
    if (see) { delete HUD.dataset.going; HUD.style.visibility = 'visible'; play(HUD, [{ opacity: 0 }, { opacity: 1 }], { id: 'fade', duration: ms, easing: 'ease-out' }); return; }
    if (!ms) { halt(HUD); HUD.style.visibility = 'hidden'; delete HUD.dataset.going; return; }
    HUD.dataset.going = 1; const a = play(HUD, [{ opacity: getComputedStyle(HUD).opacity }, { opacity: 0 }], { id: 'fade', duration: ms, easing: 'ease-in', fill: 'both' }), done = () => { if (HUD.dataset.going) { delete HUD.dataset.going; HUD.style.visibility = 'hidden'; if (a) a.cancel(); } };
    if (a) a.onfinish = done; else done();
  }
  function show(v, hard) {
    const first = v && !on; on = !!v; hud(hard ? 0 : K.hud);
    if (first && !hard && !calm.matches) {      // the lines draw themselves outward from the title
      HUD.querySelectorAll('.hud-line').forEach((n) => { n.style.transformOrigin = n.classList.contains('l') ? '100% 50%' : '0 50%'; play(n, [{ transform: 'scaleX(.15)' }, { transform: 'none' }], { duration: 900, easing: K.out }); });
      play($('.hud-rule', HUD), [{ transform: 'scaleX(.3)' }, { transform: 'none' }], { duration: 800, easing: K.out });
    }
  }
  function live(v) { G.live = v; HUD.classList.toggle('live', v); }
  function still() {
    live(false); held = false; leave(null); line(null); banner(null); hush(); closeCards(); G.set(G.K.start); G.set({ gain: G.K.start.gain, combo: G.K.start.combo }); on = true; HUD.inert = false; G.asleep = false; delete HUD.dataset.going; halt(HUD); HUD.style.visibility = 'visible';
  }

  let saying = null;
  function line(t) {
    saying = t; if (!t) { fade(el.line, false, 80); return; }
    const p = $('p', el.line), F = document.fonts, face = '36px "Orb Song"', up = () => { if (saying !== t) return; saying = null; const a = fade(el.line, true, 900); if (a) a.effect.updateTiming({ delay: 380 }); };
    p.textContent = t; p.style.setProperty('--n', [...t].length); if (F && F.load && !F.check(face, t)) F.load(face, t).then(up, up); else up();
  }

  const combo = () => !el.combo.classList.contains('off'), way = () => { if (!due && combo() && el.banner.style.visibility === 'visible') fade(el.banner, false, 90); };      // way: a combo that comes while the name is on its way
  let bannerTimer = 0, standing = false, due = null;      // due: a banner that is still to be read
  function named(ms) { if (!standing) return; standing = false; halt(el.title); if (ms) play(el.title, [{ opacity: 0 }, { opacity: 1 }], { id: 'aside', duration: ms, easing: 'ease-in' }); }
  function banner(main, sub, delay) {
    clearTimeout(bannerTimer); due = null; if (!main) { fade(el.banner, false, 160); named(200); return; }
    const b = K.banner, g = $('.gold', el.banner), p = $('p', el.banner), dark = $('.dark', el.banner), hairs = [...el.banner.querySelectorAll('.hair')], wait = (delay || 0) * 1000, o = (ms, d) => ({ duration: ms, delay: wait + (d || 0), easing: K.out });
    gold(g, main); p.textContent = sub || ''; p.style.setProperty('--n', Math.max(1, [...(sub || '')].length)); [el.banner, g, p, dark, ...hairs].forEach(halt); visible(el.banner, true);
    due = { main, sub, from: performance.now() + wait }; standing = true; play(el.title, [{ opacity: 0 }, { opacity: 0 }], { id: 'aside', duration: 1, fill: 'both' });
    play(el.banner, [{ opacity: 0 }, { opacity: 1 }], { id: 'fade', duration: b.in * .7, delay: wait, easing: 'ease-out' });
    play(g, [{ transform: calm.matches ? 'none' : 'translateY(16%) scale(1.06)' }, { transform: 'none' }], o(b.in));
    play(p, [{ opacity: 0, transform: 'translateY(45%)' }, { opacity: 1, transform: 'none' }], o(b.in, 110));
    hairs.forEach((h, i) => { const s = i ? -1 : 1; play(h, [{ opacity: 0, transform: 'translateX(' + s * 40 + '%) scaleX(' + s * .2 + ')' }, { opacity: 1, transform: 'scaleX(' + s + ')' }], o(b.in * 1.5)); });
    bannerTimer = setTimeout(() => {
      due = null;
      if (calm.matches || combo()) { fade(el.banner, false, calm.matches ? b.out : 200); named(b.out); return; }      // (a quick hand has a combo by now: the name must not fly through it)
      const u = Math.min(k, sw / 1060), z = Math.max(u, .3), Z = Math.max(u, .37), y = 14 * u + 35.75 * z - Math.max(234 * u, 69) - 47 * Z, off = { fill: 'both', easing: 'ease-out' };      // from the middle of the one to the middle of the other
      [p, ...hairs].forEach((n) => play(n, [{ opacity: 1 }, { opacity: 0 }], Object.assign({ id: 'off', duration: b.out * .4 }, off))); play(dark, [{ opacity: 1 }, { opacity: 0 }], Object.assign({ duration: b.out * .8 }, off));
      const a = play(g, [{ opacity: 1, transform: 'none' }, { opacity: 1, offset: .22 }, { opacity: 0, offset: .46 }, { opacity: 0, transform: 'translate(' + (-10 * u).toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (57.9 * z / (94 * Z)).toFixed(3) + ')' }], { duration: b.out, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' });
      if (a) a.onfinish = () => visible(el.banner, false); else visible(el.banner, false);
      standing = false; halt(el.title); play(el.title, [{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 0, transform: 'translateY(30%)', offset: .32, easing: K.out }, { opacity: 1, transform: 'none' }], { id: 'aside', duration: b.out * 1.3 });
    }, wait + b.in + b.stand);
  }

  let row = 0, told = null, pointed = false;      // pointed: a thing is being pointed out, and only that is spoken of
  function callout(main, sub, s) {
    if (pointed) return;
    const c = K.callout, now = performance.now(), before = told && now - told.t < c.join ? told : null, n = el.callout[row = 1 - row], [a, b] = n.querySelectorAll('.gold'), [l, r] = n.querySelectorAll('i'); s = s === undefined ? .4 : Math.max(0, Math.min(1, s));
    gold(a, main || ''); gold(b, sub || ''); b.style.display = sub ? '' : 'none';
    const size = 1 + .28 * s, from = calm.matches ? size : size * (c.from + c.more * s), ms = c.ms * (1 + .25 * s);
    if (due) { const d = due, read = now - d.from > 1100; banner(null); if (!read) { due = d; d.from = now + ms; bannerTimer = setTimeout(() => banner(d.main, d.sub, 0), ms); } } else if (el.banner.style.visibility === 'visible') banner(null);
    play(n, [{ opacity: 0, transform: 'scale(' + from + ')', easing: 'cubic-bezier(.4,0,.7,.6)' }, { opacity: 1, transform: 'scale(' + size * .97 + ')', offset: .085, easing: 'ease-out' }, { opacity: 1, transform: 'scale(' + size + ')', offset: .16 }, { opacity: 1, transform: 'scale(' + size + ')', offset: .74, easing: 'ease-in' }, { opacity: 0, transform: 'translateY(-10%) scale(' + size + ')' }], { duration: ms });
    [l, r].forEach((n) => play(n, [{ opacity: 0, transform: 'scaleX(.1)' }, { opacity: 1, transform: 'scaleX(1)', offset: .3 }, { opacity: .55, transform: 'scaleX(.9)' }], { duration: 700, delay: 90, easing: K.out }));
    const o = el.callout[1 - row]; if (!before) halt(o); else { const down = 'translateY(' + (64 * size * Math.max(Math.min(k, sw / 1060), .42)).toFixed(1) + 'px) scale(' + c.low + ')'; play(o, [{ opacity: 1, transform: 'scale(' + before.size + ')', easing: K.out }, { opacity: .9, transform: down, offset: .16 }, { opacity: .9, transform: down, offset: .70, easing: 'ease-in' }, { opacity: 0, transform: down }], { duration: ms }); o.querySelectorAll('i').forEach((i) => play(i, [{ opacity: .6 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })); }
    told = { t: now, size };
  }

  let turn = 0;
  function pop(text, x, y, kind) {
    const d = pops[turn = (turn + 1) % pops.length], s = $('span', d), z = Math.max(Math.min(k, sw / 1060), .45), half = ([...String(text)].length * 36 * 1.08 + (kind === 'warn' ? 50 : 0)) * z / 2 + 14;
    $('b', s).textContent = text; s.className = kind || ''; visible(d, true);
    put(d, Math.max(half, Math.min(sw - half, X(x))), Math.max(Y(300), Math.min(Y(935), sh - 65 * Math.min(k, sw / 1060) - 50 * Math.max(Math.min(k, sw / 1060), .76) - 20 * z, Y(y))));      // never cut off, never on the numbers above or the gain below
    play(s, [{ opacity: 0, transform: 'translate(-50%,-10%) scale(' + (calm.matches ? 1 : 1.25) + ')' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .11, easing: 'linear' }, { opacity: 1, transform: 'translate(-50%,-95%)', offset: .66, easing: 'ease-in' }, { opacity: 0, transform: 'translate(-50%,-130%)' }], { duration: K.pop, easing: 'ease-out' });
  }

  function point(o) {
    if (!o) { pointed = false; fade(el.point, false, 260); return; }
    pointed = true; quiet();
    const r = Math.max(K.point.least, o.r * k * K.point.ring), z = Math.max(Math.min(k, sw / 1060), .43), wide = r * .71 + (92 + Math.max([...o.main].length * 47, [...(o.sub || '')].length * 31.5)) * z, px = X(o.x), py = Y(o.y);
    const right = px + wide < sw - 8, over = px - wide > 8, mid = !right && !over, left = !mid && (o.left && over || !right), down = o.down !== undefined ? o.down : py - (mid ? r + 125 * z : r * .71 + 130 * z) < Y(mid ? 250 : 290);
    const half = Math.max([...o.main].length * 47, [...(o.sub || '')].length * 31.5) * z / 2 + 12; el.point.style.setProperty('--dx', (Math.max(half, Math.min(sw - half, px)) - px).toFixed(1) + 'px'); el.point.classList.toggle('mid', mid);
    el.point.classList.toggle('left', left); el.point.classList.toggle('down', !!down); el.point.style.setProperty('--r', r.toFixed(1) + 'px');
    $('b', el.words).textContent = o.main; $('p span', el.words).textContent = o.sub || '';
    halt(el.point); put(el.point, px, py); visible(el.point, true);
    play(el.ring, [{ opacity: 0, transform: calm.matches ? 'none' : 'scale(2.1)' }, { opacity: 1, transform: 'none' }], { duration: K.point.close, easing: 'cubic-bezier(.3,.1,.2,1)' });
    play($('i', el.words), [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: K.point.close * .7 });
    play($('p', el.words), [{ opacity: 0, transform: mid ? 'translateY(' + (down ? -8 : 8) + 'px)' : 'translateX(' + (left ? 14 : -14) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: K.point.close * .82, easing: K.out });
  }
  const pointAt = (x, y) => put(el.point, X(x), Y(y));
  function quiet() { el.callout.forEach(halt); told = null; }
  function hush() { point(null); quiet(); pops.forEach((d) => halt($('span', d))); }      // whatever was being said is dropped

  let open = null, born = 0, pressed = 0;
  const TITLES = { clear: '过关', final: '六关全过', over: '心火已尽', pause: '暂停', notice: '已退出游戏' };
  const press = (fn) => () => { const t = performance.now(); if (!open || t - born < K.card.deaf || t - pressed < 300) return; pressed = t; if (fn) fn(); if (window.SFX) SFX.ui(); };      // (after it: a pause has put the sound to sleep)
  function deal(o) {
    const again = !!open, main = o.acts.find((a) => a.lit); open = o; born = performance.now();
    el.cards.className = 'cards ' + o.kind; el.cards.dataset.kind = o.kind;
    el.kicker.textContent = o.kicker || ''; el.kicker.hidden = !o.kicker;
    gold($('.gold', el.h2), o.title); el.h2.style.setProperty('--gap', [...o.title].length < 3 ? '.42em' : '.16em');
    el.seal.hidden = !o.best; el.text.textContent = o.text || ''; el.text.hidden = !o.text;
    const st = (o.stats || []).slice(0, 4); el.stats.hidden = !st.length;
    [...el.stats.children].forEach((d, i) => { d.hidden = !st[i]; if (st[i]) { $('dt', d).textContent = st[i][0]; gold($('.gold', d), st[i][1]); } });
    acts.forEach((b, i) => { const a = o.acts[i % 3], here = a && !!a.lit === i < 3; b.hidden = !here; b.style.order = i % 3; if (here) { gold($('.gold', b), a.label); b.setAttribute('aria-label', a.label); b.onclick = press(a.fn); } });
    el.sound.hidden = o.muted === undefined; if (!el.sound.hidden) sounding(!o.muted);
    held = true; hud(K.card.in * .8); banner(null); hush(); fade(el.line, false, 120);
    halt(el.cards); visible(el.cards, true); el.cards.style.pointerEvents = 'none';
    const ms = K.card.in, up = (n, d, y) => play(n, [{ opacity: 0, transform: 'translateY(' + (calm.matches ? 0 : y || 26) + '%)' }, { opacity: 1, transform: 'none' }], { duration: ms - d, delay: d, easing: K.out });
    if (!again) { play(el.veil, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); play(el.ground, [{ opacity: 0, transform: 'scale(.86,.7)' }, { opacity: 1, transform: 'none' }], { duration: ms, easing: K.out }); [el.top, el.low].forEach((n) => play(n, [{ opacity: 0, transform: 'scaleX(.15)' }, { opacity: 1, transform: 'none' }], { duration: ms, easing: K.out })); }
    up(el.kicker, 30, 60); up($('.gold', el.h2), 40, 18); up(el.text, 80); up(el.stats, 90, 18); up(el.acts, 120, 20); up(el.sound, 140, 40);
    if (o.best) play(el.seal, [{ opacity: 0, transform: 'scale(' + (calm.matches ? 1 : 1.9) + ')', easing: 'cubic-bezier(.6,0,.9,.5)' }, { opacity: 1, transform: 'scale(.95)', offset: .55 }, { opacity: 1, transform: 'none' }], { duration: 300, delay: ms });
    open.main = acts.find((b) => !b.hidden && b.classList.contains('lit')) || null; if (open.main && main) open.main.focus({ preventScroll: true });
  }
  function closeCards() {
    if (!open) return; open = null; const a = document.activeElement; if (a && el.cards.contains(a)) a.blur();
    fade(el.cards, false, K.card.out); held = false; hud(K.card.in);
  }
  const act = (a, lit, word) => ({ label: (a && a.label) || word, fn: a && a.fn, lit });
  function card(o) {
    const level = o.level || G.get().level, name = '第' + cn(level) + '关', final = o.kind === 'final';
    deal({ kind: o.kind, text: o.text, title: o.title || TITLES[o.kind], kicker: o.kicker !== undefined ? o.kicker : final ? '心火斩墨' : o.kind === 'over' ? '止于' + name : name, stats: o.stats, best: o.best,
      acts: [act(o.left, !final, final ? '再玩一次' : o.kind === 'over' ? '再试一次' : '下一关'), act(o.right, final, '退出游戏')] });
  }
  function pause(o) {
    deal({ kind: 'pause', title: TITLES.pause, kicker: '第' + cn(G.get().level) + '关', stats: o.stats, muted: o.setMuted ? !!o.muted : undefined, setMuted: o.setMuted,
      acts: [{ label: '继续游戏', fn: o.resume, lit: true }, act(typeof o.restart === 'function' ? { fn: o.restart } : o.restart, false, '重新开始')].concat(o.leave ? [act(o.leave, false, '退出游戏')] : []) });
  }
  function notice(o) { deal({ kind: 'notice', title: o.title || TITLES.notice, text: o.text, acts: [typeof o.back === 'function' ? { label: '返回', fn: o.back, lit: true } : act(o.back, true, '返回')] }); }
  function sounding(v) { el.sound.setAttribute('aria-checked', String(v)); el.state.textContent = v ? '开' : '关'; }
  el.sound.addEventListener('click', () => { if (!open || !open.setMuted) return; const v = el.sound.getAttribute('aria-checked') !== 'true'; sounding(v); open.setMuted(!v); });

  let onLeave = null;
  function leave(label, fn) {
    onLeave = label ? fn : null; el.leave.hidden = !label; HUD.classList.toggle('leaving', !!label);
    if (label) { gold($('.gold', el.leave), label); el.leave.setAttribute('aria-label', label); }
  }
  el.leave.addEventListener('click', () => { if (onLeave) onLeave(); });
  G.onPause = () => { if (API.onPause) API.onPause(); else if (API.onEscape) API.onEscape(); };
  [el.leave, el.pause, el.sound, ...acts].forEach((b) => ['pointerdown', 'mousedown', 'touchstart'].forEach((e) => b.addEventListener(e, (v) => v.stopPropagation(), { passive: true })));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!e.repeat && API.onEscape) { e.preventDefault(); API.onEscape(); } return; }
    if (!open) return;
    const mine = [...acts, el.sound].filter((b) => !b.hidden).sort((a, b) => (a.style.order || 9) - (b.style.order || 9)), at = mine.indexOf(document.activeElement);
    if (e.key === 'Enter') { if (e.repeat) e.preventDefault(); else if (at < 0 && open.main) { e.preventDefault(); open.main.click(); } }
    else if (e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const back = e.shiftKey || e.key === 'ArrowLeft'; mine[(at + (back ? mine.length - (at < 0 ? 0 : 1) : 1)) % mine.length].focus(); }      // the focus stays on the card
  });

  const API = (window.UI = {
    show, still, line, banner, callout, quiet, pop, point, pointAt, card, pause, notice, closeCards, leave, flare: G.flare,
    set(v) { G.set(v); if (v.combo > 1) way(); }, live,
    get open() { return !!open; }, onPause: null, onEscape: null, K,
  });
  const stage = $('#stage'), far = $('.far', stage); let later = 0;
  function picture(is, atOnce) { stage.classList.toggle('at-once', !!atOnce); stage.classList.toggle('seen', is); clearTimeout(later); if (is) later = setTimeout(() => { far.style.display = 'none'; }, atOnce ? 0 : 900); else far.style.display = ''; }
  API.picture = picture;

  if (/[?&](t|only)=/.test(location.search)) { on = true; live(false); HUD.style.visibility = 'visible'; } else { G.set({ level: 1, score: 0, combo: 0, lives: 3, gain: 0, progress: 0 }); live(true); hud(0); }
})();

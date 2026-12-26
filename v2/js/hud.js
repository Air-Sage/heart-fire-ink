(function () {
  'use strict';

  const K = {
    start: { level: 1, score: 168, combo: 5, lives: 3, gain: 120, progress: 0.7755 },     // the still frame
    bar: { box: [500, 1070, 1000, 28], left: 511.4, right: 1491.7, top: 1079.75, bottom: 1087.5, slant: 8.8 },
    slivers: [
      [511.4, 973.2, 1087.5, .92, 0, 8.8], [973.2, 1080.8, 1086.3, 0, 1, 0], [1080.8, 1307.2, 1087.6, 1.05, .15, 0],
      [1307.2, 1399.4, 1086.5, .15, .8, 0], [1399.4, 1491.7, 1087.5, .95, .1, 0],
    ],
    tone: [
      [511, 142, 106, 62], [525, 134, 99, 56], [536, 110, 84, 49], [550, 105, 79, 46], [557, 138, 101, 58], [566, 140, 101, 58], [569, 99, 77, 41], [585, 92, 71, 38], [600, 103, 79, 42], [622, 111, 84, 44],
      [645, 121, 91, 47], [660, 134, 101, 55], [682, 131, 98, 54], [694, 142, 106, 59], [706, 156, 115, 64], [742, 156, 114, 63], [766, 157, 113, 60], [778, 160, 115, 60], [788, 142, 100, 48], [806, 136, 95, 46],
      [838, 133, 94, 43], [862, 142, 101, 52], [884, 151, 107, 56], [906, 148, 107, 54], [922, 156, 116, 55], [934, 174, 131, 69], [958, 170, 129, 70], [972, 170, 131, 75], [986, 176, 137, 78], [990, 190, 149, 86],
      [998, 208, 163, 91], [1030, 212, 164, 90], [1066, 209, 160, 87], [1079, 205, 158, 88], [1083, 160, 128, 76], [1094, 182, 142, 86], [1108, 170, 133, 80], [1122, 158, 122, 74], [1136, 173, 136, 81], [1148, 163, 126, 75],
      [1164, 178, 142, 88], [1186, 158, 126, 80], [1200, 175, 143, 92], [1222, 189, 154, 104], [1240, 184, 148, 100], [1262, 170, 134, 86], [1290, 182, 142, 88], [1306, 176, 136, 82],
      [1308, 204, 158, 90], [1370, 202, 156, 88], [1399, 190, 144, 80], [1401, 158, 118, 66], [1440, 150, 108, 58], [1470, 138, 100, 56], [1492, 144, 108, 62],
    ],
    edge: [[511, 176, 156, 112], [600, 180, 164, 118], [660, 206, 178, 128], [740, 208, 178, 126], [800, 160, 126, 82], [850, 152, 120, 76], [900, 180, 148, 98], [972, 176, 150, 98], [1082, 184, 158, 106], [1160, 170, 150, 102], [1184, 214, 192, 140], [1240, 232, 214, 162], [1300, 196, 172, 120], [1492, 176, 150, 100]],
    plain: [992.5, 1306],          // the smooth plain sheets begin and end with a slanted edge here
    nicks: [[584, 1, 1.89, 0.29], [612, 0, 1.35, 0.34], [693, 1, 2.43, 0.45], [748.6, 1, 2.56, 0.49], [749, 0, 2.16, -0.48], [796, 0, 1.49, 0.41], [842.4, 0, 2.03, 0.82], [869.6, 1, 2.97, 0.45], [906, 0, 1.62, 0.48], [943, 0, 1.76, 0.54], [951, 1, 1.89, 0.29], [967.4, 0, 2.43, 0.88], [1028, 0, 1.35, 0.27], [1087.4, 0, 4.4, 2.9], [1310, 0, 3, 1.6], [1396.4, 0, 3.6, 2.4], [1112, 1, 2.03, 0.25], [1154, 0, 1.76, 0.41], [1201, 0, 1.35, 0.34], [1236, 1, 1.89, 0.2], [1336, 0, 2.16, 0.68], [1424, 0, 2.43, 0.82], [1452, 1, 2.16, 0.37]],
    cracks: [[1121.6, 1080, 1124.6, 1083.4], [781.4, 1086, 788.6, 1080], [990.2, 1086, 995.6, 1080], [754.6, 1083.6, 747.4, 1080], [918, 1084.4, 926, 1080.6], [568.2, 1080, 566.4, 1086], [1210, 1080, 1207.6, 1083], [1352, 1080, 1346, 1086]],
    chips: [[1085.6, 1084, 3, 1.7, 122, 90, 42], [1396.6, 1083.8, 2.6, 1.6, 118, 88, 44]],
    hairs: [[1118.6, 1209, 1076.7, 1150, 1.25], [1318, 1386, 1077, 1340, .9]],
    grain: { streak: 12, fleck: 4.5, facet: 9, pits: .16, bits: 12, crack: 18, edge: .16 },          // strength of the brushed lines, the flecks, the sheets lying at other angles, the dark pits
    fade: 22,                    // the body of the gold wears off over this length before its end; its lit lower edge runs on a little
    run: 6.5,
    empty: { strip: [122, 111, 93, .62], line: [160, 134, 92, .52], dark: .17, rust: [128, 82, 52] },   // the rest: grey upper strip, thin lower line, darkness inside
    move: {
      count: 460, bump: .10,                                           // the score: how long it counts, how far it jumps
      combo: { ms: 420, from: .20, to: .58, full: 12, fifth: .24 },      // the combo: how far it jumps at 2, at 'full' and beyond, and how much more at every fifth
      gain: { ms: 1750, size: 1.2, from: 1.5, land: 130, stay: 1250 },  // this stroke's points: 'size' beside the still, falls from 'from' times that in 'land', stands until 'stay', is gone at 'ms'
      heart: 1150, figure: 1600,
      bar: 480,                                                        // the gold running on to its new place
    },
    life: { every: .11, lit: [.7, .25, 7.3], heart: [.012, 3.4], glow: [.16, 3.4], glint: { every: 12, takes: 5.2, at: 6.5 } },
  };

  const $ = (s) => document.querySelector(s);
  const HUD = $('#hud');
  if (!HUD) return;
  const el = { pause: $('#hud-pause'), lifeBox: $('.hud-lives'), bar: $('.hud-bar'), canvas: $('.hud-bar canvas'), run: $('.hud-bar .run'), glint: $('.hud-bar .run i'), glow: $('.hud-glow'), beat: $('.hud-beat'), lit: [...document.querySelectorAll('.hud-lit')],
    fore: $('.hud-bar .fore'), inner: $('.hud-bar .fore > div'), canvas2: $('.hud-bar .fore canvas'), tip: $('.hud-bar .tip'), blaze: $('.hud-bar .flare'), surge: $('.hud-bar .run b'), gleam: $('.hud-gleam'), rule: $('.hud-rule'),
    score: $('.hud-score'), combo: $('.hud-combo'), gain: $('.hud-gain'), title: $('.hud-title'), figure: $('.hud-lives .figure'), plate: $('.hud-lives .plate'), scald: $('.hud-scald'), split: [...document.querySelectorAll('.hud-split')],
    hotCombo: $('.hud-combo .hud-hot'), halo: $('.hud-halo'), hotGain: $('.hud-gain .hud-hot'), ember: $('.hud-ember'), rays: [...document.querySelectorAll('.hud-ray b')] };
  const now = {};

  const B = K.bar, H = Math.imul;
  const h2 = (x, y) => { let n = (H(x | 0, 1597334677) ^ H(y | 0, 3812015801)) >>> 0; n = H(n ^ (n >>> 15), 0x2c1b3c6d); n = H(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; };
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const along = (T, x, o) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const a = T[i - 1], b = T[i], k = sat((x - a[0]) / (b[0] - a[0])); o[0] = a[1] + (b[1] - a[1]) * k; o[1] = a[2] + (b[2] - a[2]) * k; o[2] = a[3] + (b[3] - a[3]) * k; };
  let gold = null, empty = null, size = '', barW = 0;

  function paintGold(c, W, Hh) {
    const g = c.getContext('2d'), im = g.createImageData(W, Hh), D = im.data, sx = W / B.box[2], sy = Hh / B.box[3], px = 1 / sx, py = 1 / sy, t = [0, 0, 0], e = [0, 0, 0], G = K.grain;
    for (let i = 0; i < W; i++) {
      const X = B.box[0] + (i + .5) * px; along(K.tone, X, t); along(K.edge, X, e);
      let s = null; for (const q of K.slivers) if (X >= q[0] - 1 && X <= q[1] + 1) { s = q; if (X <= q[1]) break; }
      let dt = (vn(X / 4.6, 3.7) - .5) * G.edge * 2, db = (vn(X / 5.1, 9.2) - .5) * G.edge * 2;
      for (const n of K.nicks) { const d = Math.abs(X - n[0]) / n[2]; if (d < 1) { const k = n[3] * ss(1, 0, d); if (n[1]) db -= k; else dt += k; } }
      for (let j = 0; j < Hh; j++) {
        const Y = B.box[1] + (j + .5) * py; let r = 0, gg = 0, b = 0, a = 0;
        if (s) {
          const top = B.top + dt, bot = s[2] + db, clean = s[4] * (s[0] < K.plain[0] ? ss(-1.2, 1.2, X + (Y - 1083) * .95 - K.plain[0]) : 1);
          const met = K.slivers.some((q) => q[1] === s[0]) ? 3 : 0, meets = K.slivers.some((q) => q[0] === s[1]) ? 3 : 0;      // sheets that touch show no gap
          let x0 = s[0] - met + s[5] * sat((B.bottom - Y) / (B.bottom - B.top)) + (s[0] > B.left && !met ? (vn(Y * 1.7, s[0]) - .5) * 1.6 : 0), x1 = s[1] + meets; if (s[1] >= B.right) x1 -= B.slant * sat((B.bottom - Y) / (B.bottom - B.top));
          const inside = sat((X - x0) / px + .5) * sat((x1 - X) / px + .5), body = inside * sat((Y - top) / py + .5) * sat((bot - Y) / py + .5);
          a = .62 * ss(-1.7, .2, Math.min(Y - top, bot - Y + .3)) * sat((X - x0) / 1.5 + 1) * sat((x1 - X) / 1.5 + 1); if (met || meets) a *= Y > bot || Y < top ? 1 : body; r = 20; gg = 14; b = 4;
          if (body > 0) {
            const m = 1 - clean * .82, turn = X + (Y - 1083) * 1.25;
            let v = (vn(X / 26, Y * 1.35 + 5) - .5) * G.streak * (1 + .6 * clean) + (vn(X / 5.5, Y * 2.1 + 40) - .5) * G.streak * .7 * m;
            v += (vn(X / 1.15, Y / .95 + 80) - .5) * G.fleck * m * 1.6;
            const f = vn(turn / 16, 17.3) * .68 + vn(turn / 5.2 + 40, 3.1 + Y / 16) * .32; v += (ss(.42, .58, f) - .5) * G.facet * m;
            const pit = vn(X / 1.7 + 300, Y / 1.2 + 9); v -= ss(.80, .97, pit) * 46 * G.pits * m; v += ss(.84, .98, vn(X / 2.4 + 90, Y / 1.1 + 60)) * G.bits * m;
            for (const k of K.cracks) { if (X < Math.min(k[0], k[2]) - 5 || X > Math.max(k[0], k[2]) + 5) continue; const dx = k[2] - k[0], dy = k[3] - k[1], L = Math.hypot(dx, dy), q = ((X - k[0]) * dx + (Y - k[1]) * dy) / L, d = ((X - k[0]) * dy - (Y - k[1]) * dx) / L; if (q > -.4 && q < L + .4) { v -= G.crack * sat(1 - Math.abs(d) / .75); v += G.crack * .5 * sat(1 - Math.abs(d + 1.15) / .8); } }
            v += (1 - ss(0, 1.2, Y - top)) * 9 - ss(.55, 1, (Y - top) / (bot - top)) * 7 * (1 - s[3] * .4);
            let R = t[0] + v, Gg = t[1] + v * .86, Bb = t[2] + v * .62;
            const lit = s[3] * (.72 + .5 * vn(X / 9, 2.2)) * (.42 + .58 * ss(.18, .6, vn(X / 2.6, 7.7))), l = sat((Y - (bot - 1.55)) / Math.max(py, .35) + .5) * sat(lit);
            R += (e[0] - R) * l; Gg += (e[1] - Gg) * l; Bb += (e[2] - Bb) * l;
            if (clean > .9) { const l2 = .55 * ss(bot - 1.6, bot - .4, Y); R += (204 - R) * l2; Gg += (168 - Gg) * l2; Bb += (112 - Bb) * l2; }
            r += (R - r) * body; gg += (Gg - gg) * body; b += (Bb - b) * body; a += (1 - a) * body;
          }
        }
        for (const q of K.chips) {      // darker broken bits where one sheet meets the next
          const dx = (X - q[0]) / q[2], dy = (Y - q[1]) / q[3], d = Math.abs(dx + dy * .35) + Math.abs(dy - dx * .3) + (vn(X / 1.6, Y / 1.4 + 33) - .5) * .45, k = ss(1.10, .80, d);
          if (k > 0) { const v = (vn(X / 1.6, Y / 1.2 + 12) - .5) * 44 - dy * 12; r += (q[4] + v - r) * k; gg += (q[5] + v * .85 - gg) * k; b += (q[6] + v * .6 - b) * k; a += (1 - a) * k; }
        }
        for (const q of K.hairs) if (X > q[0] && X < q[1]) {
          const up = X < q[3] ? Math.pow((X - q[0]) / (q[3] - q[0]), 1.15) : Math.pow((q[1] - X) / (q[1] - q[3]), .8), th = .34 + (q[4] - .34) * up * (X < q[3] ? 1 : .55 + .45 * Math.exp(-(X - q[3]) / 9)), y = q[2] + (X - q[3]) * -.002 - th * .1;
          const k = sat((th - Math.abs(Y - y)) / py + .5) * sat(.26 + up * 1.6) * sat((X - q[0]) / 2) * (.80 + .3 * vn(X / 4, 1.1)), dark = .5 * ss(0, 1, Y - y) * ss(B.top + .2, B.top - .6, Y) * sat(up * 3), w = sat(1.15 - Math.abs(X - q[3]) / 34);
          if (dark > a) { r = r * (1 - dark) + 14 * dark; gg = gg * (1 - dark) + 11 * dark; b = b * (1 - dark) + 5 * dark; a = Math.max(a, dark); }
          if (k > 0) { r += (188 + 44 * w - r) * k; gg += (172 + 40 * w - gg) * k; b += (136 + 36 * w - b) * k; a += (1 - a) * Math.min(1, k); }
        }
        const o = (j * W + i) * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 255 * a;
      }
    }
    g.putImageData(im, 0, 0);
  }
  function paintEmpty(c, W, Hh) {
    const g = c.getContext('2d'), im = g.createImageData(W, Hh), D = im.data, sx = W / B.box[2], sy = Hh / B.box[3], px = 1 / sx, py = 1 / sy, E = K.empty;
    const T0 = 1076.15, T1 = 1080.0, L0 = 1085.95, L1 = 1087.35, tall = L1 - T0;
    const put = (o, r, gg, b, a) => { const A = D[o + 3] / 255, n = a + A * (1 - a); if (n <= 0) return; D[o] = (r * a + D[o] * A * (1 - a)) / n; D[o + 1] = (gg * a + D[o + 1] * A * (1 - a)) / n; D[o + 2] = (b * a + D[o + 2] * A * (1 - a)) / n; D[o + 3] = 255 * n; };
    const S = [[520, 676, .5, 1], [679, 862, 1, .7], [866, 1034, .7, 1], [1037, 1204, .9, .6], [1207, 1401.4, 1.06, .60], [1401.4, 1434.5, 1.0, .66], [1434.5, 1477, .46, .16]];
    for (let i = 0; i < W; i++) {
      const X = B.box[0] + (i + .5) * px;
      for (let j = 0; j < Hh; j++) {
        const Y = B.box[1] + (j + .5) * py, up = sat((L1 - Y) / tall), o = (j * W + i) * 4;
        const x0 = B.left + 11.5 * up, x1 = B.right - 14.2 * up, inside = sat((X - x0) / px + .5) * sat((x1 - X) / px + .5); if (inside <= 0) continue;
        const v = sat((Y - T0) / py + .5) * sat((L1 - Y) / py + .5);
        put(o, 14, 13, 9, E.dark * inside * v);
        for (const s of S) if (X > s[0] - 1 && X < s[1] + 3) {
          const k = sat((X - s[0] - (T1 - Y) * .5) / 2.2 + .5) * sat((s[1] + (T1 - Y) * .5 - X) / 2.2 + .5), q = sat((X - s[0]) / (s[1] - s[0])), w = s[2] + (s[3] - s[2]) * q, low = T1 - (1 - w) * .9 + (vn(X / 3.4, 5.5) - .5) * .7 - 1.6 * ss(3.5, 0, X - s[0]) * (s[0] > 1300 ? 1 : 0);
          const n = .84 + .34 * vn(X / 19, Y * 1.1) - .12 * vn(X / 1.6, Y * 1.4 + 20) + .10 * (1 - ss(0, 1.3, Y - T0));
          put(o, E.strip[0], E.strip[1], E.strip[2], E.strip[3] * w * n * k * inside * sat((Y - T0) / py + .5) * sat((low - Y) / py + .5));
        }
        const end = ss(1462, 1484, X) * ss(1079.4, 1080.6, Y) * (.55 + .5 * vn((X - Y) / 2.2, Y / 1.6)), beg = ss(536, 516, X) * ss(1078, 1079.6, Y) * .8 * (.55 + .5 * vn((X + Y) / 2.2, Y / 1.6));
        put(o, 124, 84, 50, .52 * Math.max(end, beg) * inside * v);
        const cx = (X - 1324.6) / 3.1, cy = (Y - 1082.2) / 1.9, cr = cx * cx + cy * cy + (vn(X / 1.3, Y / 1.1) - .5) * .9; put(o, E.rust[0], E.rust[1], E.rust[2], .72 * ss(1.15, .5, cr));
        const n2 = .55 + .75 * vn(X / 34 + 2, 3.3) - .2 * vn(X / 2.2, 8.8); put(o, E.line[0], E.line[1], E.line[2], E.line[3] * n2 * inside * sat((Y - L0) / py + .5) * sat((L1 - Y) / py + .5));
      }
    }
    g.putImageData(im, 0, 0);
  }
  let tmp = null, runW = 0;
  function layBar(c, at) {
    if (!gold) return;
    c = c || el.canvas; const g = c.getContext('2d'), W = c.width, Hh = c.height, sx = W / B.box[2], sy = Hh / B.box[3], p = sat(at === undefined ? now.progress : at), X = B.left + p * (B.right - B.left), x = (X - B.box[0]) * sx, seam = Math.round((1085.55 - B.box[1]) * sy);
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, Hh);
    if (p < 1) {      // the empty rest, its upper strip begins with a slant
      g.save(); g.beginPath(); const a = (X + .4 - B.box[0]) * sx; g.moveTo(a + 1.6 * sx, 0); g.lineTo(W, 0); g.lineTo(W, Hh); g.lineTo(a, Hh); g.lineTo(a - .6 * sx, (1080 - B.box[1]) * sy); g.closePath(); if (p > 0) g.clip(); g.drawImage(empty, 0, 0); g.restore();
    }
    if (p <= 0) return;
    if (p >= 1) { g.drawImage(gold, 0, 0); return; }
    tmp = tmp || document.createElement('canvas'); if (tmp.width !== W || tmp.height !== Hh) { tmp.width = W; tmp.height = Hh; }
    const q = tmp.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, Hh); q.drawImage(gold, 0, 0);
    q.globalCompositeOperation = 'destination-out';
    const f = Math.min(K.fade, p * (B.right - B.left) * .5) * sx, rows = Math.max(1, Math.round(sy * .5));
    for (let y = 0; y < seam; y += rows) { const o = (vn(y / sy * 1.3, 4.4) - .5) * 5 * sx, l = q.createLinearGradient(x - f * .92 + o, 0, x + f * .16 + o, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(.5, 'rgba(0,0,0,.62)'); l.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = l; q.fillRect(x - f * 1.6, y, W, Math.min(rows, seam - y)); }
    const l = q.createLinearGradient(x + (K.run - 6) * sx, 0, x + K.run * sx, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(.7, 'rgba(0,0,0,.25)'); l.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = l; q.fillRect(x - f, seam, W, Hh);
    g.drawImage(tmp, 0, 0);
  }
  function sizeBar() {
    const r = el.canvas.getBoundingClientRect(), d = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), W = Math.max(8, Math.round(r.width * d)), Hh = Math.max(6, Math.round(r.height * d)), k = W + 'x' + Hh;
    barW = r.width; if (k === size) return; size = k;
    el.canvas.width = el.canvas2.width = W; el.canvas.height = el.canvas2.height = Hh; gold = document.createElement('canvas'); empty = document.createElement('canvas'); gold.width = empty.width = W; gold.height = empty.height = Hh;
    paintGold(gold, W, Hh); paintEmpty(empty, W, Hh); layBar();
  }

  const DIG = '零一二三四五六七八九';
  const chinese = (n) => { n = Math.max(1, Math.min(99, Math.round(n))); const t = Math.floor(n / 10), u = n % 10; return t === 0 ? DIG[u] : (t > 1 ? DIG[t] : '') + '十' + (u ? DIG[u] : ''); };
  const spots = {}; for (const n of ['level', 'score', 'combo', 'lives', 'gain']) spots[n] = [...HUD.querySelectorAll('[data-n="' + n + '"]')];
  const write = (name, s) => { for (const n of spots[name]) n.textContent = s; };      // some letters stand several times: once more for the light on them
  function set(o) {
    for (const k in o) {
      const v = o[k], was = now[k]; if (v === undefined || v === null) continue;
      if (k === 'gain' && API.live && v) { const t = performance.now(), told = was === v && t - toldAt < 120; toldAt = t; if (was === v && !told) land(); }      // two strokes may bring the same number, and it lands twice; told again every frame it lands once
      if (was === v) continue; now[k] = v;
      const go = API.live && was !== undefined;
      if (k === 'level') { const s = '第' + chinese(v) + '关'; write(k, s); HUD.style.setProperty('--half', 125 + (s.length - 3) * 33.3); }      // it does not move here: a new level is said by the banner, and the title rises out of that (js/ui.js)
      else if (k === 'score') count(v, go && v > was);
      else if (k === 'combo') { const on = v > (API.live ? 1 : 0); if (on) write(k, 'Combo ×' + Math.round(v)); el.combo.classList.toggle('off', !on); if (on && go) jump(v); }      // a broken run fades with its last number still on it
      else if (k === 'lives') { const n = Math.max(0, Math.round(v)); write(k, n); el.lifeBox.setAttribute('aria-label', '剩余 ' + n + ' 颗心'); el.lifeBox.classList.toggle('dead', n <= 0); if (go) (v < was ? breaks : mends)(n); }
      else if (k === 'gain') { if (v) write(k, (v < 0 ? '-' : '+') + Math.abs(Math.round(v))); if (!API.live) el.gain.classList.toggle('off', !v); else if (v) land(); }      // 0 only makes ready for the next stroke: what stands there fades by itself
      else if (k === 'progress') { el.bar.setAttribute('aria-valuenow', Math.round(sat(v) * 100)); runW = Math.max(0, (sat(v) * (B.right - B.left) - K.fade * .6) / B.box[2]); el.run.style.width = runW * 100 + '%'; if (go && v > was) runOn(was, v); else { stopRun(); layBar(); } }
    }
  }

  const M = K.move, OUT = 'cubic-bezier(.16,.84,.32,1)', FALL = 'cubic-bezier(.5,0,.9,.6)', calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const moving = new WeakMap();
  function play(n, frames, o) {
    if (!n || !n.animate) return null;
    let m = moving.get(n); if (!m) moving.set(n, m = {}); const k = o.id || 'move'; if (m[k]) m[k].cancel();
    return (m[k] = n.animate(frames, Object.assign({ fill: 'backwards' }, o, { id: k })));
  }
  const halt = (n) => { const m = moving.get(n); if (m) for (const k in m) m[k].cancel(); };
  const big = (x) => 'scale(' + (calm.matches ? 1 : x).toFixed(3) + ')';

  let shown = 0, counting = 0, toldAt = -1e9;
  function count(v, go) {
    cancelAnimationFrame(counting); if (!go) { shown = v; write('score', Math.round(v)); return; }
    const from = shown, t0 = performance.now(); let odd = 0;
    play(el.score, [{ transform: 'none' }, { transform: big(1 + M.bump), offset: .22 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    const step = (t) => { const k = sat((t - t0) / M.count), e = 1 - Math.pow(1 - k, 3), n = Math.round(from + (v - from) * e); if (k >= 1 || (odd ^= 1)) if (n !== shown) { shown = n; write('score', n); } if (k < 1) counting = requestAnimationFrame(step); };
    counting = requestAnimationFrame(step);
  }
  function jump(v) {
    const c = M.combo, fifth = v % 5 === 0, k = sat((v - 2) / (c.full - 2)), by = c.from + (c.to - c.from) * k + (fifth ? c.fifth : 0);
    play(el.combo, [{ transform: big(1 + by), easing: 'cubic-bezier(.3,.1,.3,1)' }, { transform: big(1 - by * .10), offset: .46, easing: 'ease-in-out' }, { transform: 'none' }], { duration: c.ms * (1 + .5 * k + (fifth ? .3 : 0)) });
    play(el.hotCombo, [{ opacity: .55 + .45 * k }, { opacity: 0 }], { duration: 260 + 420 * k + (fifth ? 260 : 0), easing: 'ease-out' });
    if (fifth) flare(.45 + .55 * k);
  }
  function land() {
    const g = M.gain, f = (ms) => ms / g.ms;
    const z = g.size, rest = big(z);
    play(el.gain, [{ opacity: .45, transform: big(z * g.from), easing: FALL }, { opacity: 1, transform: big(z * (1 + (g.from - 1) * .5)), offset: f(g.land * .45), easing: FALL }, { opacity: 1, transform: big(z * .93), offset: f(g.land), easing: 'ease-out' },
      { opacity: 1, transform: rest, offset: f(g.land + 130) }, { opacity: 1, transform: rest, offset: f(g.stay), easing: 'ease-in' }, { opacity: 0, transform: 'translateY(-14%) ' + rest }], { duration: g.ms });
    play(el.hotGain, [{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: g.land + 380, easing: 'ease-out' });
    play(el.gleam, [{ opacity: 0, transform: 'scaleX(.05)' }, { opacity: 1, transform: 'scaleX(.35)', offset: .1 }, { opacity: 0, transform: 'scaleX(1)' }], { duration: 560, delay: g.land * .8, easing: 'ease-out' });
  }
  function breaks(n) {
    const ms = M.heart, last = n <= 0;
    if (!last) play(el.beat, [{ opacity: 0 }, { opacity: 0, offset: .62 }, { opacity: 1 }], { duration: ms, id: 'gone' });
    el.split.forEach((h, i) => { const d = i ? 1 : -1, at = (x, y, a) => 'translate(' + d * x + 'px,' + y + 'px) rotate(' + d * a + 'deg)';
      play(h, [{ opacity: 1, transform: 'none', easing: OUT }, { opacity: 1, transform: at(2.6, .6, 9), offset: .13 }, { opacity: 1, transform: at(2.8, 1, 10), offset: .34, easing: 'ease-in' }, last ? { opacity: .5, transform: at(3, 1.4, 11) } : { opacity: 0, transform: at(3.6, 4, 14), offset: .66 }, ...(last ? [] : [{ opacity: 0, transform: at(3.6, 4, 14) }])], { duration: ms }); });
    play(el.scald, [{ opacity: 1 }, { opacity: .7, offset: .3 }, { opacity: 0 }], { duration: ms });
    if (!calm.matches) play(el.plate, [0, -7, 6, -4, 2.5, 0].map((x) => ({ transform: 'translateX(' + x + '%)' })), { duration: 330 });
    play(el.figure, [{ transform: big(1.7), easing: 'cubic-bezier(.3,.1,.3,1)' }, { transform: 'none' }], { duration: 420 });
    play(el.ember, [{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: M.figure });
  }
  function mends() { play(el.figure, [{ transform: big(1.25) }, { transform: 'none' }], { duration: 420, easing: OUT }); }

  let ends = null;
  const stopRun = () => { ends = null; [el.fore, el.inner, el.tip].forEach(halt); };
  function runOn(a, b) {
    if (!barW || !gold) { layBar(); return; }
    const px = (p) => (B.left + sat(p) * (B.right - B.left) + 9 - B.box[0]) / B.box[2] * barW, x0 = px(a), x1 = px(b), o = { duration: M.bar, easing: 'cubic-bezier(.3,.05,.2,1)', fill: 'both' }, T = (x) => ({ transform: 'translateX(' + x.toFixed(2) + 'px)' });
    if (ends) layBar(el.canvas, a);      // still running: what was the goal a moment ago stands, the rest is run anew
    layBar(el.canvas2, b);
    const main = play(el.fore, [Object.assign({ opacity: 1 }, T(x0 - barW)), Object.assign({ opacity: 1 }, T(x1 - barW))], o); play(el.inner, [T(barW - x0), T(barW - x1)], o);
    play(el.tip, [Object.assign({ opacity: 0 }, T(x0)), { opacity: 1, offset: .12 }, { opacity: 1, offset: .6 }, Object.assign({ opacity: 0 }, T(x1))], o);
    const me = (ends = {}); if (main) main.onfinish = () => { if (ends === me) { stopRun(); layBar(); } }; else layBar();
  }
  function flare(k) {
    k = k === undefined ? 1 : sat(k); const a = .35 + .65 * k;
    el.rays.forEach((r, i) => play(r, [{ opacity: 0, transform: 'translateX(' + (i ? -70 : 70) + '%)' }, { opacity: a, offset: .18 }, { opacity: 0, transform: 'translateX(' + (i ? 85 : -85) + '%)' }], { duration: 900, easing: 'cubic-bezier(.2,.5,.4,1)' }));
    play(el.rule, [{ transform: 'none' }, { transform: 'scaleX(' + (1 + .14 * k) + ')', offset: .2 }, { transform: 'none' }], { duration: 800, easing: 'ease-out' });
    play(el.hotCombo, [{ opacity: a }, { opacity: a * .8, offset: .25 }, { opacity: 0 }], { duration: 760, easing: 'ease-out' });
    play(el.halo, [{ opacity: 0, transform: 'scaleX(.5)' }, { opacity: a, transform: 'scaleX(.9)', offset: .12 }, { opacity: 0, transform: 'scaleX(1.1)' }], { duration: 820, easing: 'ease-out' });
    play(el.surge, [{ opacity: 0, transform: 'translateX(-100%)' }, { opacity: a, offset: .25 }, { opacity: 0, transform: 'translateX(100%)' }], { duration: 900, easing: 'cubic-bezier(.3,.3,.5,1)' });
    play(el.blaze, [{ opacity: 0, transform: 'scaleX(.55)' }, { opacity: a, transform: 'scaleX(.9)', offset: .18 }, { opacity: 0, transform: 'scaleX(1.05)' }], { duration: 950, easing: 'ease-out' });
  }

  const L = K.life, wave = (t, T, f) => Math.sin(((t - 4) / T + (f || 0)) * Math.PI * 2);
  const said = new Map(), say = (n, k, v) => { let m = said.get(n); if (!m) said.set(n, m = {}); if (m[k] !== v) { m[k] = v; n.style[k] = v; } };      // writes only what is new
  let glinting = false, breath = -1e9;
  function breathe(t) {
    if (API.asleep || (t >= breath && t < breath + L.every)) return; breath = t;      // a few times a second is enough for what goes this slowly, and the letters need not be painted anew for each picture
    el.lit.forEach((n, i) => say(n, 'opacity', (L.lit[0] + L.lit[1] * wave(t, L.lit[2] + i * 1.9)).toFixed(2)));
    say(el.glow, 'opacity', ((1 + L.glow[0] * wave(t, L.glow[1])) * .86).toFixed(2));
    say(el.beat, 'transform', 'scale(' + (1 + L.heart[0] * wave(t, L.heart[1])).toFixed(3) + ')');
    const g = L.glint, k = (((t - g.at) % g.every) + g.every) % g.every / g.takes, on = k < 1 && runW > .02 && barW > 0;
    if (on && !glinting) { const w = runW * barW, s = .19 * barW, at = (x) => 'translateX(' + (-s + (w + s) * x).toFixed(1) + 'px)', a = play(el.glint, [{ opacity: 0, transform: at(0) }, { opacity: .9, transform: at(.5), offset: .5 }, { opacity: 0, transform: at(1) }], { duration: g.takes * 1000, easing: 'cubic-bezier(.4,.1,.6,.9)' }); if (a) a.currentTime = k * g.takes * 1000; }      // the glint runs over the gold by itself once it has been sent off
    glinting = on;
  }

  const API = (window.GXHUD = { set, get: () => Object.assign({}, now), breathe, flare, play, halt, live: false, asleep: false, onPause: null, K });
  el.pause.addEventListener('click', () => { if (API.onPause) API.onPause(); });
  now.progress = K.start.progress; set(Object.assign({}, K.start, { progress: undefined })); now.progress = undefined; set({ progress: K.start.progress });
  sizeBar();
  addEventListener('resize', sizeBar);
  if (window.GX && GX.layer) GX.layer(95, { name: 'hud', update: breathe, draw() {} });
})();

(function () {
  'use strict';
  GX.scene = {
    orbs: [
      { x: 992, y: 557, r: 114, seed: 3, cut: 1 },
      { x: 1703, y: 182, r: 109, seed: 1, cut: 0 },
      { x: 182, y: 540, r: 89, seed: 2, cut: 0 },
      { x: 1628, y: 618, r: 95, seed: 4, cut: 0 },
      { x: 1317, y: 393, r: 49, seed: 5, cut: 0 },
      { x: 1450, y: 235, r: 8.5, seed: 6, cut: 0, drop: 1 },      // a single drop far off; its spark of light is in blade.js
    ],
    embers: [{ x: 630, y: 582, r: 92, seed: 1 }],
    vortex: [],
    blade: { x0: 622, y0: 924.4, x1: 1486, y1: 86.0, power: 1, peak: 0.45, age: 0.12 },
  };
})();

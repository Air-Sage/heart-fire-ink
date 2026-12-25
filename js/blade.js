(function () {
  'use strict';

  const rand = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };     // 0 to 1, always the same for the same n

  const LOOK = {
    half: 1.35,          // half its thickness, units
    edge: 1.05,          // how softly its edge ends, units
    lean: [-0.25, 1.1],   // moves its two ends off the line, units: in the reference they lie this far beside it
    reach: [30.5, 24.5, 20.5], round: 1.42,
    haze: [0.054, 0.047, 0.041],    // the thin haze of it that reaches much farther (a third is left 95 units off)
    uneven: 0.16,        // how patchy the smoke makes it
    streak: 0.05,        // faint streaks along it
    inkNear: 8,          // a ball in play is ink: how far from the crack the glow is still seen on it, units
    play: { reach: 1.42, round: 1.12, haze: 1.25, uneven: 0.40, inkNear: 17, spread: 0.55, light: 0.80, core: 0.80 },
    orbOwn: null,        // an orb being cut lights its own face with bladeLight(): that share is taken out of the glow over it. null: what orb.js says in GX.orbLit, 1 if it says nothing
    flicker: 0.030,      // how much the whole blade trembles in brightness
    glint: 0.55,         // how bright the glint is that runs along it
    glintEvery: 9,       // seconds from one glint to the next
    sparkGain: 1.12,     // the falling sparks were measured on the finished picture: this makes up for what the finish does to them
    spark: 1, dust: 1,   // brightness of the two
    dustOverSea: 0.3,    // how many of the faint points hovering over the water are drawn (0 to 1); those on the water are in backdrop.js
    warmAir: 1,          // the warm red air about the falling sparks
    fling: 1.45,         // in play a cut throws its sparks so much farther than in the still, which shows the first tenth of a second only
    crumbs: 1,           // the crowd of finest sparks and dark crumbs between them
    fall: 5.5,           // how fast the sparks under the orb sink, units a second
    pull: 560,           // the same once the orb is gone and they fly free: how fast they gather speed downward, units a second, each second
    drift: 1,            // how fast the dust wanders
  };
  const STILL = GX.query.has('t'), SOFT = STILL ? { reach: 1, round: LOOK.round, haze: 1, uneven: LOOK.uneven, inkNear: LOOK.inkNear, spread: 0.45, light: 1, core: 1 } : LOOK.play;
  const HOLD = 4;        // at this second every point stands exactly where the reference has it
  const REF_R = 114;     // the orb the tables were measured on: its radius,
  const REF_HALF = 113.8; //  and half the length of the cut through it

  const CORE = [
    [0.000, 0.000, 0.000, 0.000], [0.030, 0.008, 0.004, 0.003], [0.058, 0.026, 0.014, 0.009], [0.075, 0.079, 0.037, 0.026], [0.091, 0.153, 0.082, 0.058],
    [0.108, 0.246, 0.135, 0.086], [0.125, 0.428, 0.228, 0.149], [0.141, 0.558, 0.298, 0.200], [0.174, 0.651, 0.363, 0.246], [0.208, 0.772, 0.437, 0.298],
    [0.224, 0.865, 0.620, 0.451], [0.241, 0.987, 0.733, 0.545], [0.258, 1.081, 0.865, 0.658], [0.300, 1.128, 0.959, 0.752], [0.600, 1.113, 0.901, 0.692],
    [0.656, 1.076, 0.813, 0.570], [0.673, 1.003, 0.707, 0.501], [0.706, 0.930, 0.688, 0.465], [0.739, 0.837, 0.539, 0.372], [0.756, 0.763, 0.474, 0.307],
    [0.789, 0.577, 0.335, 0.214], [0.806, 0.372, 0.200, 0.130], [0.822, 0.205, 0.117, 0.076], [0.839, 0.151, 0.076, 0.053], [0.856, 0.144, 0.076, 0.053],
    [0.872, 0.189, 0.101, 0.070], [0.889, 0.180, 0.101, 0.079], [0.905, 0.119, 0.066, 0.048], [0.922, 0.062, 0.033, 0.025], [0.938, 0.033, 0.019, 0.012],
    [0.972, 0.016, 0.009, 0.005], [1.000, 0.000, 0.000, 0.000],
  ];
  const GLOW = [
    [-4, 0.000, 0.000, 0.000], [-3, 0.000, 0.000, 0.001], [-2.6, 0.007, 0.003, 0.000], [-2.2, 0.092, 0.056, 0.050], [-1.86, 0.083, 0.044, 0.033],
    [-1.5, 0.122, 0.054, 0.026], [-1.15, 0.346, 0.169, 0.100], [-0.89, 0.660, 0.405, 0.267], [-0.63, 0.916, 0.636, 0.454], [-0.36, 0.935, 0.655, 0.455],
    [-0.1, 0.862, 0.559, 0.340], [0.16, 0.708, 0.401, 0.200], [0.43, 0.605, 0.328, 0.158], [0.69, 0.545, 0.287, 0.150], [0.95, 0.696, 0.405, 0.259],
    [1.13, 0.822, 0.558, 0.414], [1.39, 0.848, 0.590, 0.448], [1.74, 0.607, 0.378, 0.248], [2.18, 0.405, 0.229, 0.128], [2.71, 0.240, 0.116, 0.054],
    [3.24, 0.147, 0.077, 0.043], [3.8, 0.078, 0.041, 0.026], [4.4, 0.030, 0.011, 0.000], [5, 0.016, 0.009, 0.002], [6, 0.000, 0.000, 0.000],
  ];
  const NEAR = [
    [-3.0, 0, 0, 0], [-2.2, 0.05, 0.04, 0.03], [-1.86, 0.16, 0.13, 0.10], [-1.5, 0.32, 0.27, 0.22], [-1.15, 0.26, 0.23, 0.19], [-0.7, 0.10, 0.10, 0.09],
    [-0.3, 0.02, 0.02, 0.02], [0.0, 0, 0, 0], [0.98, 0, 0, 0], [2.2, 0, 0, 0],
  ];
  const BARE = { glow: [0.34, 0.20, 0.12], wide: 0.20 };

  const WHITE = [1.14, 1.01, 0.86], IVORY = [1.12, 0.92, 0.69], CREAM = [1.02, 0.84, 0.54], GOLD = [0.92, 0.66, 0.36], DIM = [0.80, 0.50, 0.25], LIP = [0.215, 0.120, 0.062];
  const CRACK = {
    light: [
      [WHITE, 0.75, [-150, -0.8, -135, -1.0, -117, -1.3, -105, -1.6, -92, -1.6, -77, -1.4, -64, -1.2, -56, -1.1, -45, -1.3, -31, -1.8, -21, -1.9, -18, -1.9, -15.6, -1.1, -13, -2.2, -10.2, -1.3, -7.6, -1.5,
        -4.4, -2.2, 1, -2.3, 6.2, -2.1, 4.0, 1.5, 2.4, 5.8, -11, 6.5, -21, 6.2, -29, 5.4, -39, 5.2, -45, 5.7, -51, 5.9, -57, 5.2, -63, 4.2, -72, 3.9, -82, 3.5, -95, 2.9, -108, 2.4, -120, 2.0, -135, 1.6, -150, 1.4]],
      [WHITE, 0.55, [4.7, 4.7, 7.3, 2.1, 11.5, 1.25, 15.6, 0.9, 18.1, 2.9, 17.0, 4.7, 10.9, 5.3, 5.3, 5.0]],
      [CREAM, 0.50, [7.5, -1.2, 11.5, -1.9, 15.2, -1.3, 14.5, -0.5, 10.9, 0.05, 7.6, 0.75]],
      [IVORY, 0.55, [19.8, 3.3, 22.9, 1.15, 25.4, 0.65, 33.7, 1.05, 42.6, 1.15, 48.0, 0.75, 55.0, 0.6, 63.6, 0.5, 68.6, -0.05, 69.9, -0.95, 71.8, -1.9, 76.1, -2.05, 81.6, -1.95, 92, -1.85, 101, -1.75, 107, -1.6, 107.4, -0.9,
        106.9, -0.15, 101, 0.1, 94.6, -0.1, 86.1, 0.0, 82.4, 0.3, 81.1, 1.6, 79.9, 2.6, 76.1, 3.0, 69.6, 2.8, 63.6, 2.5, 56.1, 2.45, 53.3, 3.3, 50.8, 4.7, 48.9, 5.3, 44.9, 4.9, 38.6, 4.5, 33.2, 5.2, 28.1, 4.9, 22.9, 4.9, 20.5, 4.3]],
      [WHITE, 0.70, [110.2, -1.25, 114.6, -1.5, 118.6, -1.9, 128, -1.9, 140, -1.5, 140, 2.4, 128, 2.9, 124.6, 2.7, 120.6, 2.1, 116.6, 1.2, 112.6, 0.35, 110.2, -0.2]],
    ],
    thread: [
      [CREAM, [34.5, -1.6, 0.35, 38.6, -1.65, 0.75, 56.4, -1.75, 0.68, 58.0, -1.75, 0.3]],
      [GOLD, [24.8, -1.7, 0.35, 28.6, -1.6, 0.6, 30.4, -1.65, 0.3, 32.4, -1.55, 0.7, 33.8, -1.5, 0.35]],
      [DIM, [58.6, -1.8, 0.4, 62.6, -1.95, 0.55, 65.6, -1.6, 0.45, 68.0, -1.3, 0.3]],
      [CREAM, [93.8, 1.95, 0.3, 97.0, 1.9, 0.62, 100.8, 1.55, 0.3]],
      [DIM, [17.0, -2.8, 0.45, 20.6, -2.8, 0.7]],
      [DIM, [7.6, -6.2, 0.5, 8.0, -6.5, 0.4]],
      [DIM, [104.6, -4.0, 0.45, 105.8, -3.4, 0.4]],
    ],
    hair: [
      [0.58, [4.0, 5.2, 0.2, 4.2, 3.6, 0.28, 5.9, 1.9, 0.45, 8.1, 1.35, 0.46, 14.8, 0.25, 0.36]],
      [0.22, [3.2, 6.6, 0.2, 4.0, 5.2, 0.3]],
      [0.64, [20.0, 5.0, 0.35, 18.8, 3.6, 0.6, 17.6, 0.9, 0.45, 16.7, -1.2, 0.38]],
      [0.26, [21.2, 6.6, 0.2, 20.0, 5.0, 0.36]],
      [0.22, [16.6, -1.4, 0.4, 15.7, -3.3, 0.42, 15.0, -5.4, 0.2]],
      [0.48, [18.9, 3.4, 0.4, 21.6, 0.0, 0.5, 22.6, -1.0, 0.4]],
      [0.26, [22.6, -1.0, 0.42, 23.7, -2.2, 0.45, 24.7, -3.4, 0.2]],
      [0.40, [-12.6, 3.4, 0.3, -10.7, 0.6, 0.45, -8.6, -1.5, 0.6]],
      [0.24, [-8.4, -1.7, 0.5, -7.6, -2.7, 0.3]],
      [0.44, [-19.6, 1.6, 0.45, -18.6, 0.9, 0.6]],
      [0.40, [-17.6, 0.2, 0.5, -15.4, -1.2, 0.65]],
      [0.30, [-15.8, -2.5, 0.3, -14.8, -1.4, 0.6]],
      [0.46, [-7.8, 3.5, 0.5, -7.0, 2.8, 0.65]],
      [0.34, [-23.5, 0.2, 0.3, -21.6, -0.8, 0.5]],
      [0.30, [-12.6, 2.2, 0.4, -11.9, 1.6, 0.5]],
      [0.50, [33.0, -0.4, 0.3, 38.6, -0.2, 0.55, 57.4, -0.25, 0.55, 63.0, -0.6, 0.5, 68.4, -1.3, 0.25]],
      [0.50, [51.8, 5.4, 0.2, 54.4, 3.8, 0.45, 57.4, 3.3, 0.45, 68.6, 3.5, 0.5, 77.6, 3.7, 0.45, 80.8, 3.2, 0.4, 82.6, 1.6, 0.35, 85, 0.85, 0.35, 93, 0.95, 0.3]],
      [0.46, [98.6, 0.75, 0.3, 102.6, 1.15, 0.5, 108, 1.1, 0.5, 112, 1.3, 0.3, 114, 1.7, 0.15]],
      [0.74, [107.5, -2.1, 0.35, 108.7, -0.6, 0.55, 108.5, 0.8, 0.4]],
      [0.24, [105.4, -3.8, 0.2, 107.5, -2.4, 0.4]],
      [0.24, [20.5, 5.4, 0.3, 33.2, 6.1, 0.3, 44.6, 5.7, 0.35, 49.6, 6.2, 0.3]],
    ],
    chip: [38.8, 5.3, 39.8, 3.9, 0.7, 0.5, 74.2, 3.6, 75.0, 2.4, 0.5, 0.5, 28.8, 0.5, 29.6, 1.8, 0.45, 0.5, 12.4, 5.7, 13.0, 4.5, 0.5, 0.45],
  };

  const UNDER = [
    55.9,127.9,0.75,2.25,0.44,0.32, 75.1,123.9,1.05,2.03,0.54,0.34, 48.5,123.1,0.75,1.92,0.41,0.28, 73.9,167.1,0.9,1.87,0.44,0.31, 99.5,195.7,0.75,1.66,0.53,0.46, 66.9,179.5,0.9,1.62,0.49,0.31, 55.5,108.3,0.9,1.59,0.57,0.41, 121.9,207.5,0.9,1.56,0.56,0.44,
    108.1,207.5,0.9,1.53,0.54,0.39, 77.9,125.3,0.9,1.52,0.5,0.29, 69.3,190.7,0.9,1.46,0.56,0.46, 100.7,208.3,0.9,1.46,0.51,0.39, 95.5,175.7,0.75,1.45,0.53,0.43, 63.5,158.7,1.05,1.42,0.58,0.47, 109.3,147.5,0.9,1.41,0.64,0.49, 26.9,153.1,0.9,1.21,0.76,0.64,
    84.3,197.7,0.9,1.12,0.68,0.56, 76.9,141.7,0.9,1,0.69,0.54, 87.7,144.3,0.9,0.97,0.72,0.63, 82.7,126.7,0.9,0.95,0.57,0.44, 90.3,178.9,0.9,0.89,0.75,0.61, 103.9,185.5,0.9,0.88,0.76,0.61, 124.9,250.3,0.75,0.88,0.72,0.62, 100.5,145.9,0.75,0.88,0.75,0.66,
    49.3,127.1,1.05,0.86,0.62,0.4, 126.5,246.9,0.9,0.85,0.73,0.56, 74.1,204.9,0.6,0.83,0.78,0.6, 68.5,180.9,0.9,0.8,0.65,0.36, 107.9,213.3,0.6,0.77,0.73,0.53, 136.3,162.3,0.75,0.76,0.78,0.64, 59.1,172.7,0.75,0.74,0.81,0.69, 84.1,148.3,0.75,0.65,0.78,0.67,
    46.1,116.3,0.75,0.65,0.74,0.55, 53.9,130.9,0.9,0.65,0.65,0.5, 93.3,109.3,0.75,0.64,0.75,0.59, 87.1,153.7,0.75,0.64,0.75,0.66, 159.9,213.7,0.6,0.64,0.81,0.67, 76.7,114.3,0.75,0.63,0.76,0.57, 96.9,153.9,0.75,0.63,0.88,0.65, 69.7,133.9,0.75,0.61,0.76,0.63,
    53.3,154.9,0.75,0.61,0.77,0.67, 81.1,204.5,0.75,0.6,0.79,0.65, 174.5,229.5,0.75,0.59,0.66,0.61, 70.3,214.7,0.75,0.59,0.74,0.62, 43.5,126.7,0.6,0.58,0.73,0.59, 53.3,139.9,0.6,0.58,0.73,0.66, 74.5,180.3,0.9,0.57,0.64,0.49, 67.3,195.1,0.75,0.57,0.71,0.57,
    49.5,130.7,0.75,0.56,0.66,0.51, 77.7,179.1,0.6,0.56,0.69,0.51, 59.7,127.7,0.75,0.52,0.64,0.39, 29.7,159.1,0.6,0.52,0.82,0.74, 31.5,114.3,0.9,0.51,0.66,0.54, 80.7,168.3,0.6,0.51,0.77,0.62, 57.1,106.7,0.9,0.51,0.63,0.44, 76.3,156.9,0.6,0.45,0.79,0.68,
    53.5,145.5,0.75,0.44,0.73,0.6, 93.7,147.5,0.6,0.44,0.74,0.68, 65.9,134.5,0.75,0.44,0.76,0.62, 94.1,225.1,0.75,0.44,0.79,0.69, 56.7,126.3,1.2,0.43,0.67,0.43, 68.7,164.7,0.75,0.42,0.63,0.54, 95.5,170.9,0.75,0.41,0.71,0.56, 61.5,154.9,0.75,0.4,0.67,0.58,
    119.9,113.5,0.6,0.39,0.82,0.67, 45.7,129.9,0.75,0.39,0.6,0.42, 62.3,141.7,0.75,0.37,0.72,0.55, 49.7,120.7,0.9,0.34,0.69,0.43, 35.7,149.3,0.6,0.33,0.82,0.67, 56.3,239.5,0.6,0.32,0.89,0.75, 127.5,165.7,0.6,0.32,0.78,0.72, 91.7,143.5,0.6,0.32,0.78,0.64,
    46.5,133.9,0.6,0.32,0.68,0.52, 21.7,119.7,1.05,0.31,0.73,0.64, 52.5,153.3,0.6,0.31,0.73,0.67, 108.3,240.3,0.75,0.3,0.76,0.67, 54.7,161.7,0.6,0.3,0.78,0.62, 72.3,166.5,1.4,0.3,0.54,0.26, 92.3,149.9,0.9,0.29,0.76,0.63, 142.5,148.9,0.75,0.29,0.79,0.69,
    61.9,201.7,1.05,0.29,0.47,0.25, 105.1,240.9,0.6,0.29,0.7,0.61, 29.3,121.9,0.6,0.28,0.83,0.67, 107.5,255.9,0.6,0.28,0.71,0.62, 87.5,229.9,0.6,0.27,0.84,0.71, 77.9,183.5,0.75,0.27,0.74,0.58, 83.9,193.9,0.75,0.27,0.69,0.49, 152.7,272.3,0.6,0.25,0.89,0.73,
    71.3,226.7,0.6,0.25,0.88,0.77, 58.9,138.5,0.9,0.25,0.7,0.44, 25.9,143.7,0.6,0.25,0.85,0.69, 133.3,184.3,0.6,0.24,0.91,0.82, 47.7,192.5,0.6,0.23,0.86,0.77, 101.1,136.5,0.6,0.23,0.85,0.71, 100.1,202.9,0.9,0.23,0.57,0.42, 128.1,212.1,0.6,0.23,0.72,0.6,
    100.1,129.1,0.6,0.23,0.8,0.67, 88.9,114.1,0.6,0.23,0.65,0.47, 44.3,239.5,0.6,0.22,0.93,0.89, 41.7,180.5,0.9,0.22,0.7,0.58, 89.3,214.5,0.6,0.21,0.75,0.64, 33.3,120.5,0.75,0.21,0.66,0.56, 85.7,210.9,0.75,0.21,0.78,0.64, 38.3,196.9,0.6,0.21,0.93,0.78,
    67.1,152.3,0.6,0.21,0.73,0.67, 10.3,280.7,0.9,0.21,0.62,0.57, 118.7,147.7,0.75,0.2,0.77,0.68, 80.5,117.7,0.75,0.2,0.77,0.49, 80.3,154.1,0.75,0.2,0.74,0.58, 36.9,255.3,0.75,0.2,0.68,0.64, 75.3,176.3,0.75,0.2,0.59,0.5, 102.9,171.3,0.6,0.2,0.76,0.67,
    67.3,162.9,0.75,0.2,0.56,0.45, 132.7,228.9,0.6,0.2,0.76,0.67, 110.5,183.7,0.75,0.19,0.8,0.61, 101.5,264.7,0.6,0.19,0.81,0.79, 115.5,259.3,0.6,0.19,0.71,0.65, 29.9,140.7,0.75,0.19,0.83,0.71, 159.3,268.1,0.75,0.19,0.84,0.73, 185.1,272.9,0.75,0.19,0.8,0.8,
    156.5,169.1,0.6,0.19,0.68,0.46, 86.9,207.3,0.6,0.19,0.8,0.68, 89.5,199.1,0.9,0.18,0.72,0.61, 55.9,163.5,0.75,0.17,0.81,0.63, 31.5,236.1,0.6,0.17,0.91,0.77, 35.5,116.5,0.75,0.16,0.57,0.42, 86.9,170.9,0.6,0.16,0.88,0.76, 51.5,172.7,0.6,0.15,0.87,0.72,
    117.5,264.5,0.75,0.15,0.71,0.61, 86.5,220.1,0.6,0.15,0.87,0.74, 56.7,148.1,0.75,0.15,0.66,0.6, 32.7,176.5,0.6,0.14,0.84,0.76, 8.5,128.3,0.6,0.14,0.74,0.68, 94.9,179.1,1.4,0.14,0.48,0.24, 37.9,114.3,1.05,0.14,0.58,0.42, 12.9,274.3,0.75,0.14,0.72,0.64,
    37.5,119.1,0.6,0.14,0.69,0.54, 88.9,159.3,0.6,0.14,0.63,0.54, 104.5,105.3,0.75,0.14,0.69,0.66, 63.1,112.9,1.05,0.13,0.66,0.47, 116.7,107.5,0.75,0.13,0.8,0.71, 110.5,212.1,0.9,0.13,0.62,0.33, 53.9,272.3,0.75,0.13,0.61,0.62, 121.7,267.1,0.75,0.13,0.77,0.7,
    106.5,210.7,1.2,0.13,0.35,0.1, 92.7,210.3,0.6,0.12,0.82,0.69, 24.7,132.7,0.6,0.12,0.86,0.73, 144.1,229.3,1.2,0.12,0.53,0.57, 88.9,246.9,0.6,0.12,0.88,0.65, 111.1,110.1,0.6,0.12,0.74,0.62, 98.9,165.1,0.6,0.12,0.74,0.57, 71.1,177.9,1.2,0.11,0.41,0.1,
    39.5,189.9,0.6,0.11,0.8,0.74, 82.5,225.3,0.6,0.1,0.85,0.79, 133.5,111.7,0.75,0.1,0.79,0.79, 115.5,188.3,0.6,0.1,0.79,0.69, 117.1,246.5,0.75,0.1,0.78,0.77, 137.3,161.3,1.05,0.1,0.57,0.21, 8.5,258.9,0.6,0.1,0.82,0.75, 55.9,114.3,0.6,0.1,0.73,0.47,
    56.9,136.1,1.05,0.1,0.61,0.34, 83.3,152.7,1.05,0.09,0.69,0.57, 127.3,151.3,0.6,0.09,0.87,0.74, 89.7,195.1,0.9,0.09,0.65,0.52, 57.7,238.7,0.6,0.09,0.77,0.6, 21.3,256.9,0.9,0.09,0.79,0.68, 66.1,260.3,0.75,0.09,0.77,0.65, 32.1,238.1,0.75,0.09,0.87,0.69,
    123.3,249.9,1.4,0.09,0.35,0.1, 84.7,182.1,0.6,0.09,0.75,0.66, 112.5,108.5,0.75,0.08,0.72,0.5, 111.5,125.7,0.6,0.08,0.83,0.7, 40.9,128.9,1.05,0.08,0.59,0.45, 97.3,115.9,0.9,0.08,0.93,0.7, 117.1,239.5,0.6,0.08,0.79,0.67, 93.5,171.5,1.2,0.08,0.35,0.12,
    76.5,166.5,1.4,0.08,0.46,0.1, 82.5,116.1,0.6,0.08,0.69,0.37, 97.5,158.1,0.9,0.07,0.79,0.63, 23.3,223.5,1.05,0.07,0.63,0.58, 125.5,211.7,0.75,0.07,0.59,0.4, 126.1,112.1,0.9,0.07,0.73,0.58, 26.1,257.5,1.05,0.07,0.63,0.46, 17.9,201.5,1.05,0.07,0.56,0.43,
    62.9,168.7,0.6,0.07,0.8,0.7, 71.1,195.9,0.75,0.07,0.7,0.53, 90.1,185.3,0.6,0.07,0.86,0.74, 81.5,258.5,1.05,0.06,0.74,0.76, 140.3,270.3,0.6,0.06,0.9,0.78, 47.7,110.3,0.6,0.06,0.79,0.62, 110.9,262.3,0.75,0.06,0.85,0.8, 137.5,263.5,0.9,0.06,0.8,0.58,
    139.3,197.3,0.6,0.06,0.64,0.57, 105.3,133.3,0.6,0.06,0.82,0.73, 79.3,146.1,1.4,0.06,0.72,0.56, 116.9,244.5,0.6,0.06,0.84,0.69, 77.7,152.9,1.2,0.06,0.65,0.5, 65.3,152.5,0.75,0.06,0.51,0.52, 93.1,164.5,1.4,0.05,0.68,0.52, 114.3,155.7,1.2,0.05,0.68,0.64,
    132.3,271.5,0.75,0.05,0.75,0.68, 30.3,123.7,1.05,0.05,0.83,0.66, 105.7,126.1,0.9,0.05,0.74,0.61, 65.7,266.3,0.6,0.05,0.82,0.63, 107.7,214.7,1.4,0.05,0.35,0.1, 116.5,209.5,0.9,0.05,0.45,0.48, 131.9,158.7,0.9,0.05,0.7,0.69, 88.1,269.1,0.75,0.05,0.95,0.9,
    88.5,236.5,1.2,0.04,0.75,0.56, 112.7,153.3,0.6,0.04,0.95,0.76,
  ];
  const DROPS = [
    120, 116.8, 5.0, 0.50, 117, 119, 3.0, 0.4, 157, 171, 4.0, 0.58, 91.6, 200.2, 3.6, 0.45, 119.4, 188.6, 2.6, 0.35, 134.6, 120.6, 2.4, 0.40, 104.4, 176.6, 2.6, 0.3, 83.0, 226.4, 2.8, 0.35, 76.8, 203.4, 2.6, 0.3, 129, 116.4, 2.2, 0.35,
    -133, -162.4, 3.2, 0.55, -126, -132, 3.0, 0.50, -120.4, -128.6, 2.8, 0.50, 14.2, -130.4, 3.6, 0.45,
  ];
  const WARM = [48, 126, 14, 0.050, 68, 142, 16, 0.046, 80, 168, 17, 0.046, 91, 192, 15, 0.042, 120, 210, 15, 0.012];
  const FINE = [], CRUMB = [], EMBER = [];
  (function () {
    let n = 0; const r = () => rand(++n * 1.137 + 61), bell = () => r() + r() + r() - 1.5;
    const at = (t, w) => [40 + 62 * t + bell() * (20 + 46 * t) * w, 108 + 168 * t + bell() * 10];
    for (let i = 0; i < 60; i++) { const p = at(Math.pow(r(), 0.9), 1.1); FINE.push(p[0], p[1], 1.0 + 0.6 * r(), 0.035 * Math.exp(2.3 * r() * r()), 0.52 + 0.3 * r(), 0); }
    for (let i = 0; i < 46; i++) { const p = at(0.05 + 0.72 * r(), 1.25); CRUMB.push(p[0] + 14, p[1], 0.6 + 0.8 * r() * r(), 0.12 + 0.26 * r()); }
    for (let i = 0; i < 22; i++) { const p = at(0.10 + 0.55 * r(), 0.7); EMBER.push(p[0], p[1], 2 + 3.4 * r() * r(), 0.010 + 0.016 * r()); }
  })();
  const AIR = [
    1465.1,588.8,1.8,0.24,0.92, 1504.5,565.3,1.4,0.24,0.84, 707.9,232.9,1.4,0.21,0.81, 1463.6,642,1.4,0.19,0.88, 1448.5,244.4,2.7,0.19,0.62, 940.2,674.1,1.4,0.24,0.42, 962.7,706.7,1,0.16,0.68, 977.7,685.8,1.4,0.18,0.52,
    1019,413.4,1.4,0.16,0.5, 441.1,577,2,0.06,0.94, 946.6,685.9,1,0.1,0.42, 1120.3,532.1,1,0.1,0.42, 1506,667.5,1.4,0.04,0.95, 1512.3,587.2,2.3,0.04,0.85,
  ];

  const N = 512, PAD = 0.15;                    // the picture "along": N places from PAD before the blade to PAD past it
  const ALONG = `
  uniform sampler2D uAlong;uniform vec2 uLean;
  vec2 onBlade(vec2 p){vec2 d=normalize(uBlade.zw-uBlade.xy),v=p-uBlade.xy;return vec2(dot(v,d),v.y*d.x-v.x*d.y);}       // units along it, units off it (positive: below)
  vec4 along(float t,float row){return texture(uAlong,vec2((t+${PAD.toFixed(3)})/${(1 + 2 * PAD).toFixed(3)},(row+.5)/3.));}`;
  const FS_GLOW = `in vec2 ref;out vec4 o;uniform float uInkNear;uniform vec3 uReach,uHaze;uniform vec2 uSoft;uniform vec4 uK,uInk;uniform vec4 uCut[4],uPart[4];      // uInk: how far each of the orbs is ink and not glass; uPart: how far its lower and its upper half have gone since` + ALONG + `
  void main(){
   vec2 b=onBlade(ref);float L=length(uBlade.zw-uBlade.xy),t=b.x/L;
   vec4 g=along(t,0.),n=along(t,2.);
   if(uSoft.y>0.){float w=uSoft.y/L;g.rgb=.28*g.rgb+.23*(along(t-w*.5,0.).rgb+along(t+w*.5,0.).rgb)+.13*(along(t-w,0.).rgb+along(t+w,0.).rgb);}      // as it dies it runs together along the blade
   float a=abs(b.y-g.a-mix(uLean.x,uLean.y,smoothstep(.45,.9,t)));
   float s1=texture(uNoise,vec2(b.x/760.-uTime*.0045,b.y/330.+uTime*.0021)).r-.5,s2=texture(uNoise,vec2(b.x/1300.+uTime*.006,b.y/70.)).g-.5;
   vec3 f=exp(-pow(vec3(a)/(uReach*(1.+uK.y*.8*s2)),vec3(uK.x)));
   float far=smoothstep(3.,16.,a);
   vec2 m=ref/vec2(210.,170.)+vec2(s2,s1)*.35;float s3=texture(uNoise,m+uTime*vec2(.0016,-.0011)).b-.5,s4=texture(uNoise,m*1.9-uTime*.0013).a-.36;
   vec3 c=g.rgb*f*(uK.x<1.4?smoothstep(200.,95.,a):1.)*(1.+far*(uK.y*(2.2*s1*vec3(.8,1.,1.15)+1.5*s3+1.1*s4*vec3(.7,1.,1.2))+uK.z*4.*s2));
   c+=g.r*uHaze*exp(-a/95.)*smoothstep(205.,60.,a)+n.rgb*uSoft.x*exp(-a*a/25.);
   float over=0.,dark=0.;for(int i=0;i<4;i++){if(uCut[i].z<=0.)continue;over=max(over,smoothstep(uCut[i].z+1.,uCut[i].z-1.,distance(ref,uCut[i].xy))*uCut[i].w);
    if(uInk[i]>0.){vec2 p1=ref-uPart[i].xy,p2=ref-uPart[i].zw;dark=max(dark,uInk[i]*max(smoothstep(uCut[i].z+1.,uCut[i].z-1.,distance(p1,uCut[i].xy))*smoothstep(-.20,-.12,onBlade(p1).y/uCut[i].z),smoothstep(uCut[i].z+1.,uCut[i].z-1.,distance(p2,uCut[i].xy))*smoothstep(.20,.12,onBlade(p2).y/uCut[i].z)));}}
   c=max(c-over*uK.w*bladeLight(ref)/max(uBladeK.x,.001),0.);
   o=vec4(c*(1.-dark*(1.-.78*exp(-pow(a/uInkNear,1.2))-.22*exp(-a/(uInkNear*5.)))),0.);}      // ink takes no light in: over a black ball only what lies close to the crack is seen`;
  const FS_CORE = `in vec2 ref;out vec4 o;uniform vec4 uK,uEnd;uniform vec4 uSkip[4];` + ALONG + `
  void main(){
   vec2 b=onBlade(ref);float L=length(uBlade.zw-uBlade.xy),t=b.x/L,px=uView.w/uRes.x;
   vec4 k=along(t,1.);float d=abs(b.y-along(t,2.).a-mix(uLean.x,uLean.y,smoothstep(.45,.9,t)));
   float u0=1.-smoothstep(.05,.25,t)*smoothstep(.86,.60,t);                                    // toward its ends the blade is softer
   float whole=1.;if(uEnd.y>0.)whole=smoothstep(0.,.15,texture(uNoise,vec2(b.x/520.+uEnd.w,.71)).b*.62+texture(uNoise,vec2(b.x/1500.+uEnd.w,.23)).r*.38-uEnd.y);
   float e=max(uK.y*(1.+.75*u0+along(t,2.).a)*mix(.55,1.,uEnd.x*whole),.7*px),g=max(e,1.35*px*max(smoothstep(1.,1.4,px),smoothstep(1.,.9,uEnd.x))),c=smoothstep(g,-g,d-k.a*uEnd.x*whole)*e/g*smoothstep(0.,.45,whole);      // g: a hair stays wide enough not to break into beads between the rows of dots
   for(int i=0;i<4;i++)c*=1.-uSkip[i].z*smoothstep(uSkip[i].x-3.,uSkip[i].x+22.,b.x)*smoothstep(uSkip[i].y+3.,uSkip[i].y-6.,b.x);      // inside the orb the crack takes over
   float run=(b.x-uK.z)/46.;
   vec3 l=k.rgb*(1.+uK.w*exp(-run*run))*(.94+.12*texture(uNoise,vec2(b.x/210.-uTime*.02,.37)).b);
   l=mix(l,k.r*vec3(1.10,.30,.055),uEnd.z);
   o=vec4(l*c,0.);}`;
  const FS_CRACK = `in vec2 ref;out vec4 o;uniform sampler2D S;uniform int uN;uniform vec4 uAt;uniform vec4 uK;` + ALONG + `
  void main(){
   vec2 b=onBlade(ref);float px=uView.w/uRes.x;
   vec2 p=vec2(b.x-uAt.x,b.y);float u=p.x/uAt.y;
   vec4 w1=texture(uNoise,b/vec2(46.,29.)+uAt.z),w2=texture(uNoise,b/vec2(150.,60.)+uAt.z*1.7);
   p.y+=((w1.b-.5)*1.1)*uAt.w;p.x+=(w1.r-.5)*1.6*uAt.w;                                                                      // the edge of a broken shell is never quite straight
   vec3 c=vec3(0.);float a=0.,m=1e5;bool in1=false;
   for(int i=0;i<uN;i++){
    vec4 s=texelFetch(S,ivec2(i,0),0),k=texelFetch(S,ivec2(i,1),0);
    vec2 e=s.zw-s.xy,w=p-s.xy;float h=clamp(dot(w,e)/max(dot(e,e),1e-6),0.,1.),r=length(w-e*h);
    if(k.x<.5){m=min(m,r);bvec3 q=bvec3(p.y>=s.y,p.y<s.w,e.x*w.y>e.y*w.x);if(all(q)||all(not(q)))in1=!in1;}
    else m=min(m,r-mix(k.y,k.z,h));
    if(k.w>.5){
     vec4 col=texelFetch(S,ivec2(i,2),0);
     float d=in1?-m:m,sf=k.x<.5?k.y*(1.+3.0*smoothstep(-.25,-.80,u)):.42;sf=max(sf,.7*px);
     float q=smoothstep(sf,-sf,d)*col.a;
     vec3 l=col.rgb;if(k.x<1.5)l*=uK.x*(.86+.28*w2.r);
     c=mix(c,l,q);a=a*(1.-q)+q;m=1e5;in1=false;}
   }
   o=vec4(c,a)*uK.y;}`;
  const VS_DOT = `in vec4 A;in vec4 B;in vec4 C;out vec2 q;out vec4 k;out vec4 c;
  void main(){float px=uView.w/uRes.x;vec2 r=vec2(A.z*B.x,A.z);float pad=max(1.6*px,.5)+C.w*4.;vec2 hw=r*(2.9+.2*B.w)+pad;
   vec2 v=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=v*hw;k=vec4(r,B.zw);c=C;vec2 p=A.xy+rot(B.y)*q,s=(p-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(s.x,-s.y,0.,1.);}`;
  const FS_DOT = `in vec2 q;in vec4 k;in vec4 c;out vec4 o;
  void main(){float px=uView.w/uRes.x;vec2 r2=k.xy*k.xy,R=sqrt(r2+.10*px*px);                                               // a point smaller than a pixel grows dimmer, not jagged
   float d=length(q/R),f=k.x*k.y/(R.x*R.y)*exp(-.693*d*d);
   vec3 l=c.rgb*f*mix(vec3(1.),vec3(1.,.70,.40),smoothstep(.7,2.3,d)*(1.-k.w))+c.rgb*vec3(1.,.60,.30)*c.w*.085*exp(-length(q)/2.4);                                                      // the hottest warm the air about them
   float ring=.09*min(1.,c.r*2.)*(1.-k.w)*exp(-sq((d-2.5)/.7));                                                              // a faint darker ring, as film draws round a point
   o=k.z>0.?vec4(vec3(.018,.014,.011)*f*k.z,f*k.z):vec4(l,ring);}`;

  let gl, pGlow, pCore, pCrack, pDot, tAlong, tCrack, vao, buf;
  const along = new Float32Array(N * 3 * 4);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  function read(T, x, out, n) {
    let i = 0; while (i < T.length - 2 && T[i + 1][0] < x) i++;
    const a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(T.length - 1, i + 2)], f = clamp((x - b[0]) / (c[0] - b[0]), 0, 1), w = c[0] - b[0];
    for (let k = 1; k <= n; k++) {
      let m0 = c[0] - a[0] ? (c[k] - a[k]) / (c[0] - a[0]) * w : 0, m1 = d[0] - b[0] ? (d[k] - b[k]) / (d[0] - b[0]) * w : 0; const g = c[k] - b[k];
      if (g === 0) m0 = m1 = 0; else { m0 = clamp(m0 / g, 0, 3) * g; m1 = clamp(m1 / g, 0, 3) * g; }          // never overshoots
      const f2 = f * f, f3 = f2 * f;
      out[k - 1] = b[k] * (2 * f3 - 3 * f2 + 1) + m0 * (f3 - 2 * f2 + f) + c[k] * (3 * f2 - 2 * f3) + m1 * (f3 - f2);
    }
    return out;
  }
  const C = { L: 1, dx: 1, dy: 0, n: 0, list: [0, 1, 2, 3].map(() => ({ o: null, live: false, x: 0, y: 0, r: 1, seed: 0, at: 0, half: 1, open: 0, last: 0, left: 0, ink: 0, dark: 0, two: null })) }, was = [0, 0, 0, 0, 0];
  function cuts() {
    const S = GX.scene, b = S.blade, L = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1, dx = (b.x1 - b.x0) / L, dy = (b.y1 - b.y0) / L;
    if (!(b.power > 0) || b.age < was[4] - 0.02 || Math.abs(b.x0 - was[0]) + Math.abs(b.y0 - was[1]) + Math.abs(b.x1 - was[2]) + Math.abs(b.y1 - was[3]) > 60) C.n = 0;      // another blade
    was[0] = b.x0; was[1] = b.y0; was[2] = b.x1; was[3] = b.y1; was[4] = b.age;
    C.L = L; C.dx = dx; C.dy = dy; for (let i = 0; i < 4; i++) C.list[i].live = false;
    for (const k of S.orbs) {
      if (!(k.cut > 0)) continue;
      const vx = k.x - b.x0, vy = k.y - b.y0, off = Math.abs(vx * dy - vy * dx);
      if (off > k.r * 0.96) continue;
      let i = 0; while (i < C.n && C.list[i].o !== k) i++;
      if (i === C.n) { if (C.n < 4) C.n++; else { i = 0; while (i < 4 && C.list[i].live) i++; if (i === 4) break; } }
      const c = C.list[i]; c.o = k; c.live = true; c.x = k.x; c.y = k.y; c.r = k.r; c.seed = k.seed; c.at = vx * dx + vy * dy; c.half = Math.sqrt(k.r * k.r - off * off); c.open = Math.min(1, k.cut); c.last = b.age; c.two = null; c.ink = GX.orbInk ? GX.orbInk(k) : 0;
    }
    for (let i = 0; i < C.n; i++) { const c = C.list[i]; c.left = c.live ? 1 : clamp(1 - (b.age - c.last) / 0.12, 0, 1); c.dark = c.live ? c.ink : c.ink * ease(0.36, 0.16, b.age - c.last); }
    return C;
  }
  const alongKey = new Float64Array(3 + 4 * 3).fill(-1), q = [0, 0, 0];
  function fillAlong(C) {
    const b = GX.scene.blade; let old = false;
    const see = (i, v) => { if (Math.abs(alongKey[i] - v) > 0.02) { alongKey[i] = v; old = true; } };
    see(0, C.L); see(1, b.peak); see(2, C.n); for (let i = 0; i < C.n; i++) { const c = C.list[i]; see(3 + i * 3, c.at); see(4 + i * 3, c.half); see(5 + i * 3, c.open); }
    if (!old) return;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N * (1 + 2 * PAD) - PAD, s = t * C.L, g = i * 4, c = (N + i) * 4, n = (2 * N + i) * 4;
      let near = 0, sag = 0, low = 0;
      along[g] = along[g + 1] = along[g + 2] = along[n] = along[n + 1] = along[n + 2] = 0;
      if (!C.n) { const e = Math.exp(-(((t - b.peak) / BARE.wide) ** 2)); for (let k = 0; k < 3; k++) along[g + k] = BARE.glow[k] * e; }
      for (let j = 0; j < C.n; j++) {
        const o = C.list[j], u = (s - o.at) / o.half, dim = o.open * clamp(0.35 + 0.65 * o.r / REF_R, 0, 1);         // a small orb has less smoke about it to light
        read(GLOW, u, q, 3); for (let k = 0; k < 3; k++) along[g + k] = Math.max(along[g + k], q[k] * dim);
        read(NEAR, u, q, 3); for (let k = 0; k < 3; k++) along[n + k] = Math.max(along[n + k], q[k] * dim);
        sag = Math.max(sag, o.open * 1.7 * Math.exp(-(((u + 0.55) / 0.42) ** 2)) + o.open * 0.3 * Math.exp(-((u / 1.6) ** 2))); low = Math.max(low, o.open * 0.45 * Math.exp(-(((u + 1.45) / 0.45) ** 2)));
        near = Math.max(near, o.open * (u < 0 ? 0.38 * Math.exp(-(((u + 1) / 0.40) ** 2)) : 0.10 * Math.exp(-(((u - 1.3) / 0.36) ** 2))));
      }
      const fade = ease(-0.02, 0.20, t) * ease(1.02, 0.80, t);               // never brighter than the blade it comes from
      for (let k = 0; k < 3; k++) { along[g + k] *= fade; along[n + k] *= fade; }
      along[g + 3] = sag;                                                 // over the lower left of the orb the light hangs a little below the blade
      const T = ease(0, 0.04, t) * ease(1, 0.96, t);
      read(CORE, clamp(t, 0, 1), q, 3); for (let k = 0; k < 3; k++) along[c + k] = q[k] * T;
      along[c + 3] = LOOK.half * (1 + 0.38 * (1 - ease(0.05, 0.25, t) * ease(0.86, 0.60, t))) * (0.60 + 0.40 * ease(-0.02, 0.08, t) * ease(1.02, 0.95, t)) + near;
      along[n + 3] = low;
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tAlong);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3, gl.RGBA, gl.FLOAT, along);
  }

  const MAX = 256, crack = new Float32Array(MAX * 3 * 4);
  function layCrack(c) {
    const kx = c.half / REF_HALF, ky = clamp(c.r / REF_R, 0.6, 1.25) * (0.35 + 0.65 * c.open), sd = c.seed, wild = sd === 3 ? 0 : 1; let n = 0;
    const slide = wild * (rand(sd * 3.1) - 0.5) * 26;
    const X = (x) => { const u = clamp(1 - Math.abs(x) / 125, 0, 1); return kx * (x + (slide + wild * 9 * (rand(Math.floor(x / 9) + sd * 71) - 0.5)) * Math.min(1, u * 3)); };
    const Y = (x, y) => ky * (y + wild * 2.4 * (rand(Math.floor(x / 14) + sd * 37) - 0.5) * clamp((125 - Math.abs(x)) / 20, 0, 1));
    const put = (ax, ay, bx, by, kind, wa, wb, last, col, cover) => {
      if (n >= MAX) return; let i = n * 4; crack[i] = ax; crack[i + 1] = ay; crack[i + 2] = bx; crack[i + 3] = by;
      i += MAX * 4; crack[i] = kind; crack[i + 1] = wa; crack[i + 2] = wb; crack[i + 3] = last ? 1 : 0;
      i += MAX * 4; crack[i] = col[0]; crack[i + 1] = col[1]; crack[i + 2] = col[2]; crack[i + 3] = cover; n++;
    };
    for (const [col, soft, p] of CRACK.light) for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; put(X(p[i]), Y(p[i], p[i + 1]), X(p[j]), Y(p[j], p[j + 1]), 0, soft, 0, j === 0, col, 1); }
    for (const [col, p] of CRACK.thread) for (let i = 0; i + 5 < p.length; i += 3) put(X(p[i]), Y(p[i], p[i + 1]), X(p[i + 3]), Y(p[i + 3], p[i + 4]), 1, p[i + 2] * ky, p[i + 5] * ky, i + 6 >= p.length, col, 0.92);
    for (const [dark, p] of CRACK.hair) for (let i = 0; i + 5 < p.length; i += 3) put(X(p[i]), Y(p[i], p[i + 1]), X(p[i + 3]), Y(p[i + 3], p[i + 4]), 2, p[i + 2] * ky, p[i + 5] * ky, i + 6 >= p.length, LIP, dark);
    const h = CRACK.chip; for (let i = 0; i < h.length; i += 6) put(X(h[i]), Y(h[i], h[i + 1]), X(h[i + 2]), Y(h[i + 2], h[i + 3]), 2, h[i + 4] * ky, 0.05, true, LIP, h[i + 5]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tCrack);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX, 3, gl.RGBA, gl.FLOAT, crack);
    return n;
  }

  const plainTexture = (fmt, w, h, filter) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const flicker = (t) => 1 + LOOK.flicker * (0.5 * Math.sin(t * 5.3) + 0.3 * Math.sin(t * 11.9 + 1) + 0.2 * Math.sin(t * 23.7 + 2));
  const cut4 = new Float32Array(16), skip4 = new Float32Array(16), ink4 = new Float32Array(4), part4 = new Float32Array(16);

  GX.layer(60, { name: 'blade',
    init(g) {
      gl = g;
      pGlow = GX.prog('blade glow', GX.VS_BOX, FS_GLOW); pCore = GX.prog('blade core', GX.VS_BOX, FS_CORE); pCrack = GX.prog('blade crack', GX.VS_BOX, FS_CRACK);
      tAlong = plainTexture(gl.RGBA16F, N, 3, gl.LINEAR); tCrack = plainTexture(gl.RGBA32F, MAX, 3, gl.NEAREST);
    },
    draw() {
      const b = GX.scene.blade; cuts(); if (!(b.power > 0) || C.L < 2) return;
      fillAlong(C);
      const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, turn = Math.atan2(C.dy, C.dx), p = Math.min(1, b.power), out = 1 - p, tr = flicker(GX.time), low = GX.q.level > 2;
      cut4.fill(0); skip4.fill(0); ink4.fill(0);
      for (let i = 0, j = 0; i < C.n; i++) { const c = C.list[i]; if (!(c.left > 0 || c.dark > 0)) continue; ink4[j >> 2] = c.dark; part4.fill(0, j, j + 4);
        if (!c.live && c.dark > 0) { if (!c.two && GX.halvesAt) c.two = GX.halvesAt(c.x, c.y, c.r); if (c.two) for (const h of c.two) { const k = h.split, at = (k.ny * C.dx - k.nx * C.dy) * k.side > 0 ? j : j + 2; part4[at] = h.x - c.x; part4[at + 1] = h.y - c.y; } }
        cut4[j] = c.x; skip4[j++] = c.at - c.half; cut4[j] = c.y; skip4[j++] = c.at + c.half; cut4[j] = c.r; skip4[j++] = c.open * c.left; cut4[j++] = c.left; }
      let u = GX.use(pGlow); GX.blend('add'); GX.tex(u.uAlong, 0, tAlong); const R = LOOK.reach; let big = 0; for (let i = 0; i < C.n; i++) big += C.list[i].r / C.n;
      const wide = SOFT.reach * (1 + SOFT.spread * out) * (C.n ? clamp(big / REF_R, 0.5, 1) : 1);
      gl.uniform2f(u.uLean, LOOK.lean[0], LOOK.lean[1]); gl.uniform3f(u.uReach, R[0] * wide, R[1] * wide, R[2] * wide); gl.uniform3f(u.uHaze, LOOK.haze[0] * SOFT.haze, LOOK.haze[1] * SOFT.haze, LOOK.haze[2] * SOFT.haze); gl.uniform2f(u.uSoft, p * p, out > 0.02 ? 150 * ease(0, 0.55, out) : 0); gl.uniform4f(u.uK, SOFT.round, SOFT.uneven, LOOK.streak, LOOK.orbOwn ?? GX.orbLit ?? 1); gl.uniform4fv(u.uCut, cut4); gl.uniform4fv(u.uInk, ink4); gl.uniform4fv(u.uPart, part4); gl.uniform1f(u.uInkNear, SOFT.inkNear);
      { const a = STILL ? 0 : 0.7, l = tr * SOFT.light; gl.blendColor(l * Math.pow(p, 1.7 - a), l * Math.pow(p, 2.0 - a), l * Math.pow(p, 2.3 - a), 1); } gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE);
      GX.box(u, mx, my, C.L / 2 * (1 + PAD), low ? 130 : 206, turn);
      u = GX.use(pCore); GX.tex(u.uAlong, 0, tAlong); gl.uniform2f(u.uLean, LOOK.lean[0], LOOK.lean[1]);
      const run = (((GX.time - HOLD) / LOOK.glintEvery) % 1 + 1) % 1, light = tr * ease(0, 0.16, p);
      gl.blendColor(light, light, light, 1); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE);
      gl.uniform4f(u.uEnd, (0.07 + 0.93 * p * p) * SOFT.core, out > 0.22 ? 0.24 + 0.46 * ease(0.22, 1, out) : 0, ease(0.15, 0.95, out), rand(Math.round(b.x0 + b.y1)));
      gl.uniform4f(u.uK, 0, LOOK.edge, C.L * (run * 2.2 - 0.25), LOOK.glint); gl.uniform4fv(u.uSkip, skip4);
      GX.box(u, mx, my, C.L / 2 + 6, 12, turn);
      GX.blend('over');
      for (let i = 0; i < C.n; i++) {
        const c = C.list[i]; if (!(c.left > 0)) continue; const n = layCrack(c); u = GX.use(pCrack); GX.tex(u.uAlong, 0, tAlong); GX.tex(u.S, 1, tCrack); gl.uniform1i(u.uN, n);
        gl.uniform2f(u.uLean, LOOK.lean[0], LOOK.lean[1]); gl.uniform4f(u.uAt, c.at, c.half, c.seed * 0.173, 0.55); gl.uniform4f(u.uK, p * tr, Math.min(1, p * 1.5) * ease(0, 0.12, c.open) * c.left * c.left, 0, 0);
        GX.box(u, b.x0 + C.dx * c.at, b.y0 + C.dy * c.at, c.half * 1.38, 12, turn);
      }
    } });

  const CAP = 3600, F = 12, dots = new Float32Array(CAP * F); let nDots = 0;
  function dot(x, y, r, long, turn, dark, soft, cr, cg, cb, hot) {
    if (nDots >= CAP) return; const i = nDots++ * F;
    dots[i] = x; dots[i + 1] = y; dots[i + 2] = r; dots[i + 3] = 0; dots[i + 4] = long; dots[i + 5] = turn; dots[i + 6] = dark; dots[i + 7] = soft; dots[i + 8] = cr; dots[i + 9] = cg; dots[i + 10] = cb; dots[i + 11] = hot;
  }
  function spark(x, y, size, light, warm, long, turn, k) {
    const hot = clamp((light - 0.9) / 0.7, 0, 1) * clamp((size - 1.4) / 1.3, 0, 1), l = light * k * (1.12 + 0.55 * hot + 0.30 * clamp((1.9 - size) / 0.8, 0, 1) + 0.25 * clamp((light - 0.3) * 4, 0, 1)), g = 0.90 * warm * (1 - hot) + hot * 0.68, b = Math.max(0.10, g * 1.25 - 0.21) * (1 - hot) + hot * 0.38;
    dot(x, y, Math.min(1.3, size * 0.5) * (1 - 0.16 * hot), long, turn, 0, 0, l, l * g, l * b, hot * k);
  }
  const WARM_ = 0, DROP = 1, UNDER_ = 2, FINE_ = 3, CRUMB_ = 4, EMBER_ = 5, PARTS = [];
  (function () {
    const each = (T, step, seed, kind, fn) => { for (let i = 0; i < T.length; i += step) {
      const p = Object.assign({ kind, i, x: T[i], y: T[i + 1], size: T[i + 2], light: T[i + 3], vx: 0, vy: 0, life: 1e9, sway: 0, long: 1, turn: 0, a: 0, b: 0 }, fn(T, i));
      p.ph = 0.2 + 0.55 * rand(i * 1.7 + seed); p.w = 0.5 + rand(i + seed + 9) * 0.8; p.at = rand(i * 3.3 + seed) * 6.28; p.sin0 = Math.sin(p.w * HOLD + p.at); p.w2 = 1.5 + 2 * p.w; p.sin1 = Math.sin(HOLD * p.w2 + p.at);
      p.sink = 0.15 + 1.5 * rand(i * 2.1 + seed); p.last = 0.13 + 0.52 * rand(i * 5.1 + seed) * rand(i * 7.7 + seed); p.go = 1.5 * rand(i * 4.3 + seed); p.aside = 170 * (rand(i * 6.1 + seed) - 0.5); p.lift = 230 * (rand(i * 8.3 + seed) - 0.62); PARTS.push(p);
    } };
    each(WARM, 4, 1900, WARM_, () => ({}));
    each(DROPS, 4, 500, DROP, (T, i) => ({ vx: T[i + 1] < 0 ? -1.2 : 0.6, vy: T[i + 1] < 0 ? -1.4 : 3.5, life: 22, sway: 1.2, long: 1 + 0.35 * rand(i), turn: rand(i + 3) * 3 }));
    each(UNDER, 6, 100, UNDER_, (T, i) => ({ vx: 0.9 * (rand(i + 40) - 0.35), vy: LOOK.fall * (0.55 + 0.9 * rand(i * 0.77)), life: 15, sway: 1.8, a: T[i + 4], b: T[i + 5] + 0.03 }));
    each(FINE, 6, 900, FINE_, (T, i) => ({ vx: 0.8 * (rand(i + 40) - 0.35), vy: LOOK.fall * (0.5 + 0.8 * rand(i * 0.77 + 3)), life: 13, sway: 2.2, a: T[i + 4] }));
    each(CRUMB, 4, 1300, CRUMB_, (T, i) => ({ vx: 0.6 * (rand(i + 40) - 0.35), vy: 2 + 3 * rand(i), life: 19, sway: 1.6, long: 1 + 0.6 * rand(i + 5), turn: rand(i + 7) * 3 }));
    each(EMBER, 4, 1700, EMBER_, (T, i) => ({ vx: 0.5, vy: 3 + 2 * rand(i), life: 21, sway: 2 }));
  })();
  const SPREAD = 0.12, clouds = [0, 1, 2, 3, 4, 5].map(() => ({ on: false, o: null, age: 0, x: 0, y: 0, r: 1, bx: 0, by: 0, dx: 1, dy: 0, half: 1, open: 1, seed: 3, ca: 1, sa: 0 }));
  function moveClouds(dt) {
    cuts(); const age = GX.scene.blade.age;
    for (let j = 0; j < clouds.length; j++) {
      const k = clouds[j]; if (!k.on) continue;
      if (k.o) { let live = false; for (let i = 0; i < C.n; i++) if (C.list[i].live && C.list[i].o === k.o) live = true; if (live) continue; k.o = null; }
      k.age += dt; if (k.age > SPREAD + 1) k.on = false;
    }
    for (let i = 0; i < C.n; i++) {
      const c = C.list[i]; if (!c.live) continue;
      let k = null; for (let j = 0; j < clouds.length; j++) if (clouds[j].on && clouds[j].o === c.o) k = clouds[j];
      if (!k) { k = clouds[0]; for (let j = 0; j < clouds.length; j++) { const q = clouds[j]; if (!q.on) { k = q; break; } if (q.age > k.age) k = q; } k.on = true; k.o = c.o; k.seed = c.seed; const a = c.seed === 3 ? 0 : 1.1 * (rand(c.seed * 5.3 + c.at) - 0.6); k.ca = Math.cos(a); k.sa = Math.sin(a); }        // every cloud leans its own way, the reference's as measured
      k.x = c.x; k.y = c.y; k.r = c.r; k.dx = C.dx; k.dy = C.dy; k.bx = GX.scene.blade.x0 + C.dx * c.at; k.by = GX.scene.blade.y0 + C.dy * c.at; k.half = c.half; k.open = c.open; k.age = Math.min(SPREAD, c.o.thrown == null ? age : c.o.thrown);
    }
  }
  function layCloud(c, t) {
    const k = c.r / REF_R, side = c.dx * c.dy > 0 ? -1 : 1, ink = c.o && GX.orbInk ? GX.orbInk(c.o) : 0, P = LOOK.spark * c.open, sz = clamp(k, 0.7, 1.2), few = GX.q.level > 2, free = c.o ? 0 : Math.max(0, c.age - SPREAD), u = Math.min(1, c.age / SPREAD);
    const near = c.age < SPREAD ? 0.42 + 0.58 * u * (1.4 - 0.4 * u) : 1, slow = 1 - Math.exp(-free * 4.2), dim = Math.min(1, P);
    for (let n = 0; n < PARTS.length; n++) {
      const p = PARTS[n]; if (c.seed !== 3 && (n * 7 + c.seed * 3) % 10 < 1) continue;                  // all but the reference's are a little thinner, each in other places
      let m = 1; if (free > 0) { const l = few && (n & 1) ? p.last * 0.4 : p.last; m = ease(l * 1.5, l * 0.5, free);      // where work must be saved every other one dies early
        if (m <= 0) continue; }
      const f = ((t - HOLD) / p.life + p.ph) % 1, F = f < 0 ? f + 1 : f, age = (F - p.ph) * p.life, i = p.i;
      let x = p.x * k * side, y = p.y * k; if (c.seed !== 3 && p.kind !== WARM_) { const d = Math.hypot(x, y), q = d > c.r ? (c.r + (d - c.r) * LOOK.fling) / d : 1; x *= q; y *= q; } if (c.sa) { const w = x; x = w * c.ca - y * c.sa; y = w * c.sa + y * c.ca; }
      if (near < 1 || free > 0) {                                           // out of the cut, soon slowed by the air, then falling
        const a = clamp(x * c.dx + y * c.dy, -0.8 * c.half, 0.8 * c.half), sx = c.bx + c.dx * a - c.x, sy = c.by + c.dy * a - c.y, g = near + slow * 0.62 * p.go;
        x = sx + (x - sx) * g; y = sy + (y - sy) * g + 0.5 * LOOK.pull * free * free * p.sink; const o = slow * 0.24; x += p.aside * o; y += p.lift * o;
      }
      x += c.x + p.vx * side * age + p.sway * (Math.sin(p.w * t + p.at) - p.sin0); y += c.y + p.vy * age;
      m *= ease(0, 0.12, F) * ease(1, 0.86, F) * (1 + 0.10 * (Math.sin(t * p.w2 + p.at) - p.sin1));
      if (p.kind === WARM_) { m *= P * LOOK.warmAir * p.light * (1 + 0.12 * Math.sin(t * 0.7 + i) - 0.12 * Math.sin(HOLD * 0.7 + i)); if (ink) m *= 1 - ink * (1 - ease(c.r, c.r + p.size * k, Math.hypot(x - c.x, y - c.y))); dot(x, y, p.size * k, 1, 0, 0, 1, m, m * 0.36, m * 0.11, 0); continue; }
      const cl = ease(c.r - 3, c.r + 3, Math.hypot(x - c.x, y - c.y)); if (cl <= 0) continue;                           // none on the face of the orb
      m *= cl;
      if (p.kind === UNDER_) { m *= P; const l = p.light * m * LOOK.sparkGain; dot(x, y, p.size * sz, 1, 0, 0, 0, l, l * p.a, l * p.b, clamp((p.light - 0.7) / 0.7, 0, 1) * m); }
      else if (p.kind === DROP) dot(x, y, p.size * 0.5 * sz, p.long, p.turn, p.light * m * dim, 1, 0, 0, 0, 0);
      else if (!LOOK.crumbs) continue;
      else if (p.kind === FINE_) spark(x, y, p.size, p.light * LOOK.crumbs, p.a, 1, 0, m * P);
      else if (p.kind === CRUMB_) dot(x, y, p.size * sz, p.long, p.turn, p.light * LOOK.crumbs * m * dim, 0.5, 0, 0, 0, 0);
      else { m *= P * p.light; dot(x, y, p.size * sz, 1, 0, 0, 1, m, m * 0.30, m * 0.13, 0); }
    }
  }
  const DUST = [];
  (function makeDust() {
    let n = 0; const r = () => rand(++n * 0.731 + 5);
    const rows = [3, 8, 14, 12, 9, 9, 7];
    for (let c = -3; c < 19; c++) rows.forEach((m, j) => { const k = Math.floor(m * (0.6 + 0.8 * r()) + r()); for (let i = 0; i < k; i++) DUST.push([(c + r()) * 125, 697 + (j + r()) * 62.5, 1.1 + 0.9 * r() * r(), 0.016 * Math.exp(2.7 * Math.pow(r(), 2.6)), 0.62 + 0.33 * r(), 0, 0.5 + r()]); });
    for (let i = 0; i < 70; i++) DUST.push([-300 + 2600 * r(), 60 + 660 * Math.sqrt(r()), 1.1 + 0.8 * r(), 0.012 + 0.03 * r() * r(), 0.6 + 0.3 * r(), 0, 0.6 + r()]);
    for (let i = 0; i < 34; i++) DUST.push([-300 + 2600 * r(), 330 + 640 * r(), 4.5 + 5 * r(), 0.006 + 0.010 * r(), 0.55 + 0.2 * r(), 1, 0.4 + 0.6 * r()]);      // near the lens, out of focus
  })();
  function layDust(t) {
    const v = GX.view, d = t - HOLD, D = LOOK.drift, P = LOOK.dust;
    for (let i = 0; i < AIR.length; i += 5) {
      const x = AIR[i], a = rand(i) * 6.28, w = 0.16 + 0.2 * rand(i + 1); if (x < v.x - 9 || x > v.x + v.w + 9) continue;
      spark(x + D * 5 * (Math.sin(w * t + a) - Math.sin(w * HOLD + a)), AIR[i + 1] + D * 3 * (Math.sin(w * 1.3 * t + a * 2) - Math.sin(w * 1.3 * HOLD + a * 2)), AIR[i + 2], AIR[i + 3], AIR[i + 4], 1, 0, P * (1 + 0.25 * (Math.sin(t * w * 5 + a) - Math.sin(HOLD * w * 5 + a))));
    }
    for (let i = 0; i < DUST.length; i++) {
      const p = DUST[i], sea = p[1] > 697; if (sea && rand(i * 1.3) > LOOK.dustOverSea) continue;
      const a = i * 2.4, w = 0.12 * p[6] + 0.08; let x = p[0] + d * D * p[6] * (sea ? 1.6 : 2.4) + 4 * Math.sin(w * t + a), y = p[1] + 2.5 * Math.sin(w * 1.4 * t + a * 1.7);
      x = ((x + 300) % 2600 + 2600) % 2600 - 300; if (x < v.x - 9 || x > v.x + v.w + 9) continue;
      const k = P * (0.72 + 0.28 * Math.sin(t * (0.5 + p[6]) + a)), l = p[3] * k;
      dot(x, y, p[2] * 0.5, 1, 0, 0, p[5], l, l * p[4], l * Math.max(0.2, p[4] * 1.25 - 0.3), 0);
    }
  }

  GX.layer(70, { name: 'sparks',
    init(g) {
      gl = g; pDot = GX.prog('sparks', VS_DOT, FS_DOT, ['A', 'B', 'C']);
      vao = gl.createVertexArray(); buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, dots.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null);
    },
    update(t, dt) { moveClouds(dt); },
    draw() {
      nDots = 0; layDust(GX.time);
      for (let j = 0; j < clouds.length; j++) if (clouds[j].on) layCloud(clouds[j], GX.time);
      if (!nDots) return;
      GX.use(pDot); GX.blend('over'); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, nDots * F);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nDots); gl.bindVertexArray(null);
    } });
  GX.blade = { LOOK, clear() { C.n = 0; for (const k of clouds) { k.on = false; k.o = null; } } };
})();

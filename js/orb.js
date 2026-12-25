(function () {
  'use strict';

  const K = {
    base: [29.5, 34, 28.5],        // the smoke where no light gets through (a colour as read off the picture)
    baseCut: [0.0250, 0.0121, 0.0058],   // the same in an orb the blade is inside, linear: warm brown
    clear: 44,                  // radius up to which an orb lets the light behind through its middle: small orbs are clearer
    clearRim: 0.42,             // how much of the light behind comes through right at the rim
    clearCol: [1, 0.92, 0.80],  // and what the smoke makes of its colour
    clearCut: 0.25,             // how much of that is left in an orb the blade is inside
    lit: 0.15,                  // how much of the blade's light the orb it is inside takes on. blade.js reads it (GX.orbLit) and takes that out
    warm: 0.55,                 // how much the blade warms the near side of an orb it passes close by
    inkBase: 0.40,              // a ball in play is ink, not glass: how much is left of the smoke's own colour,
    inkSky: 0.24,               //   how much of the sky lies on its shoulders,
    inkNear: 9,                 //   and how far into it the light of the blade reaches, units
    inkCut: 0.35,               //   and how much of an ink ball it still is in the moment the blade is inside it: the rest is lit through, as the reference has it
    marble: 0.16,               // how strongly the dark smoke is marbled
    mottle: 0.10,               // how blotchy the lit smoke of an orb the blade is inside is,
    grit: 0.11,                 //   and how gritty
    softCut: 0.9,               // the rim of such an orb is softer by so many units: the blade's light spills over it
    edge: 1.15,                 // softness of the outline, units
    rim: 1.15,                  // the hair line along the rim: strength,
    rimAt: 1.20,                //   how far outside the outline it runs, units,
    rimWide: 1.12,              //   and how wide it is, units
    rimCol: [1, 0.70, 0.55],    //   its colour on the flanks
    rimTop: [1, 0.80, 0.74],    //   and at the top and the bottom, where it is the sky's
    smoke: 1.25,                // brightness of all strokes inside
    fine: 1.25,                 // width of all strokes against what was measured (the reference is a little soft)
    light: 1.0,                 // brightness of highlights and caustics
    fleck: 1.05,                // brightness of the gold flecks
    part: 3.0,                  // colours parted by the glass: units at 1000 units from the middle of the picture,
    partPow: 3.0,               //   and how fast that grows toward the sides
    lumps: 0.0016,              // how much the outline breathes, in radii
    drift: 0.055,               // how far the smoke inside wanders, in radii,
    turn: 0.30,                 //   how far it turns to and fro, radians,
    pace: 1.0,                  //   and how fast. At 4 seconds everything is where it was measured
    tone: 1.25,                 // how often a second a ball of radius 90 swings in its first tone. Small ones are quicker
    tones: [1, 1.9, 2.85, 3.9], //   and the others against it
    sway: [0.0135, 0.0060, 0.0034, 0.0014],      // how far it swings on its way, by tone, in radii (the middle over time)
    calm: [0.10, 0.13, 0.17, 0.22],           // how soon a tone dies down (1: at once)
    snap: [0.175, 0.040, 0.020, 0.011], fades: [4.4, 6.5, 9, 12], ring: 3.5,
    stretch: 0.012,             // how much longer it is along its way at 1000 units a second
    shiver: 0.038,              // how far a cut close by makes it shiver
    most: 0.070,                // and never farther than this from the round, all tones together, radii (the owner found twice as much too restless)
    wake: 1.4,                  // in how many seconds a ball that hung still begins to live
    farAir: 0.42, farLight: 0.58,             // how much of the air's own colour lies over the farthest, and how much of its lights the air takes
    farSoft: 3.0, nearSoft: 5.5,              // how much softer the edge of the farthest and of the nearest is, units
    nearLight: 0.35,                          // how much stronger the lights of the nearest are
    slide: 3.2,                 // how far the sky's shine on its shoulders slides when the skin under it leans
    swell: 0.16, swellMore: 0.22,             // how far the slow swells tilt the skin at rest, and how much more while the drop swings hard
    lag: 0.10,                  //   how far the smoke hangs back at 1000 units a second, in radii
  };

  const C = {
    gold: [1, 0.54, 0.42], rose: [1, 0.46, 0.45], amber: [1, 0.45, 0.26], pale: [1, 0.68, 0.52], grey: [1, 0.78, 0.70],
    hot: [1, 0.55, 0.34], white: [1, 0.74, 0.54], ember: [1, 0.37, 0.24], olive: [1, 0.58, 0.33], bronze: [1, 0.54, 0.33], cream: [1, 0.80, 0.60], straw: [1, 0.79, 0.54],
    flame: [1, 0.46, 0.22], red: [1, 0.20, 0.12],
    jade: [1, 1.10, 0.92], lilac: [1, 0.74, 1.02], plum: [1, 0.52, 0.74],
  };

  const SEEDS = {
    1: {
      lump: [0.9595, 0.0026, -0.0162, 0.0239, -0.0220, -0.0010, 0, 0.0082, 0.0021, 0.0003, -0.0014, 0, 0.0016],
      soft: [78, 2.6, 5, 0], shade: [-8.3, 80.7, 89, 38.5, 0.52, 0.57, 0.50], lift: [97, 0.0115, 0.25, 0.85],
      rim: [44, 38, 36, 8, 0, 0, 0, 0, 0, 18, 30, 92, 122, 66, 10, 3, 2, 3, 3, 3, 2, 3, 10, 38],
      s: [
        [5.4, 'bronze', 'F', '-62 26.6 9, -54 25.6 26, -46 23.6 27, -40 22.6 25, -35 24 20, -31 27.6 5'],
        [3.0, 'grey', '', '-33 -54 5, -28 -55 11, -22 -57.4 9, -16 -61 5'], [2.4, 'pale', '2', '-24 -56.6 3, -18 -59.6 6, -10 -64.6 6, 0 -69.8 7, 10.4 -73.4 9, 20 -75.9 5, 30 -76.5 3, 40 -75 1'],
        [5.0, 'olive', '', '-50 -80 1, -34 -86 3, -16 -89 4, 0 -90 2'], [3.0, 'grey', '', '-20 -72 2, -12 -69 5, -6 -67 2'],
        [3.4, 'rose', '', '-95 23 16, -87.4 25.8 30, -82 28 34, -79.9 24.4 30, -78.8 28.4 42, -75.4 32.8 9'],
        [3.2, 'gold', '', '-87 26.5 20, -85 33 16, -81.3 38 7'], [2.6, 'bronze', '', '-93 25 8, -86.4 30 20, -80.6 31.6 24, -77 36 6'],
        [2.4, 'gold', 's', '-40 -82 3, -30 -84 11, -25.8 -84.4 60, -21.8 -85.1 14, -10 -88 3'],
        [2.6, 'rose', 's', '44 -76.6 3, 50 -77.5 20, 56 -77 4'],
        [3.2, 'gold', '', '38 -19.7 5, 44 -18.8 18, 51 -19.6 7, 60.1 -22.5 10, 68 -23.8 24, 74 -23.1 60, 79.1 -23.8 26, 82.6 -25.4 4'],
        [2.4, 'pale', '', '71 -23.6 16, 75 -23.4 90, 78.5 -24 16'],
        [6.4, 'rose', 'f', '73.6 -44 3, 75 -36 9, 78 -29.6 11, 84 -23.6 8'],
        [2.8, 'rose', '2', '40.2 -20.4 6, 50.5 -14.6 5, 60.2 -10.4 12, 70.1 -7.7 18, 80.2 -6.7 14, 87 -4 9, 91.8 1 4'],
        [2.4, 'rose', '', '66.6 -8.3 6, 77 -3 5, 86 3 5, 92 10 2'],
        [2.2, 'rose', '', '3.1 38.2 2, -2.5 39.8 6, -4.3 42.3 10, -0.8 44.2 9, 3.4 43.6 4'],
        [2.4, 'rose', 's', '-22 73.2 2, -12 76.8 7, 0 78.6 3'],
        [3.4, 'amber', 's', '-25 81.8 14, -14 84.1 34, -4 85.2 56, 6 85.2 58, 16.5 84 34, 26 81.2 8'],
        [3.8, 'hot', 'o', '-12 94.6 60, -6 93.8 420, 0 92.9 1300, 6 91.9 1500, 11 90.7 900, 15 89.4 280, 24 87 150, 33 85.4 40, 40 83 6'],
        [6.4, 'ember', 'o', '-22.5 95 60, -17 94.6 190, -9 94.2 210, 0 93.4 160, 8 92 60'],
        [2.4, 'hot', 'o', '-27 89.6 20, -18 89.8 60, -6 90 90, 4 89.4 80, 12 88 30'],
        [7, 'ember', 'o', '-60 78.4 20, -53 81 170, -47.6 84 300, -42 87.6 250, -37.6 91.2 110, -33.4 95 16', [50, 100, 100, 80, 60, 40]], [3.0, 'ember', 'ot', '-46 87.6 30, -41.6 91.6 110, -37 95 90, -33 97 16'],
        [2.3, 'cream', 'o', '-51.4 79.6 40, -47.4 81.4 260, -43 84 300, -39 86.8 150, -36 89.4 24'],
        [6.4, 'flame', 'o', '-59 79.6 20, -54.4 84 220, -50.4 88 320, -47 91.6 190, -43 95.4 50, -39 98.6 10', [50, 90, 100, 80, 60, 50]], [4.4, 'red', 'o', '-50 90.6 14, -44.6 95 46, -37 100.4 28, -29 104 15, -21 105.6 4'],
      ],
      d: [
        [-79.4, 0.6, 3.7, 2.4, -64, 'white', 1700, 'h'], [-78.2, 3.2, 2.8, 2.2, 10, 'white', 1200, 'h'], [-81.6, 3.4, 2.6, 1.4, 40, 'hot', 620, 's'], [-77.8, -0.8, 2.6, 1.3, -52, 'hot', 220, 's'], [-82, 0.4, 2.4, 1.0, 10, 'hot', 260, 's'], [-79, 2, 9, 9, 0, 'amber', 110, 's'],
        [-79, 2, 20, 20, 0, 'amber', 12, 's'], [-74.4, 12.6, 3, 1.3, -45, 'gold', 16, ''],
        [-61, -82, 13, 7, -40, 'amber', 9, 'o'], [107, -5, 5, 9, 0, 'hot', 24, 'o'], [64, 82, 8, 8, 0, 'hot', 18, 'o'], [-3, 113, 5, 2.6, -10, 'rose', 34, 'o'],
        [-26, 6.5, 4, 1.6, 10, 'rose', 4, ''], [56, 4, 3.4, 1.8, -50, 'rose', 4, ''], [23, 13, 4, 1.4, 5, 'rose', 3, ''], [77, -28, 5, 3.5, 60, 'rose', 7, ''],
      ],
    },
    2: {
      lump: [0.9688, 0.0085, -0.0004, 0.0171, 0.0099, -0.0047, -0.0025, -0.0068, -0.0036, 0, 0.0001, -0.0011, 0.0003],
      rim: [0, 0, 0, 0, 0, 0, 0, 0, 3, 6, 14, 150, 300, 200, 90, 38, 20, 12, 7, 5, 5, 0, 0, 0], rimTint: [1, 1, 0.76],
      s: [
        [3.4, 'rose', '2', '-36 -65 1, -43.9 -61 2, -51.4 -55.1 3, -56 -45 4, -57 -35 4, -54.2 -24.3 5, -49.4 -15.6 6, -42 -9 3'],
        [3.2, 'rose', '2', '-48.4 -33 1, -41.6 -26.3 5, -35.5 -20.7 6, -26.7 -15.5 5, -17.5 -11.5 4, -10 -7 4, -3 -5 2'],
        [6.0, 'olive', '', '-38 -60 1, -29 -65 3, -19 -68 3, -8 -69 1'], [4.0, 'olive', '', '26 -23 1, 32 -25 3, 39 -23 3, 44 -20 1'],
        [3.2, 'rose', '', '26 -28.5 2, 33.2 -32.4 5, 40.4 -32 4, 46.6 -27.3 2'],
        [3.2, 'gold', '2', '23.5 -14 1, 32 -17.4 4, 39.7 -15 2'],
        [2.8, 'amber', '', '21 -5.3 3, 27.9 -6.5 11, 33 -8 5, 36 -9 1'],
        [2.4, 'amber', '', '-14.5 27.3 3, -8 27.5 14, -2 27.3 7, 7.9 24.8 3, 15.8 22.5 1'],
        [8.4, 'flame', 'of', '-68 70.6 14, -61 75 130, -53.8 78.8 400, -45.4 83.4 620, -37.4 86.8 540, -31.2 88.8 190, -26 90.4 16', [16, 60, 100, 106, 78, 40, 12]],
        [4.8, 'pale', 'o', '-59.6 77 40, -52.4 81.6 240, -44.8 85.8 420, -38 88.4 280, -32 89.8 40', [40, 90, 110, 80, 30]],
        [2.4, 'red', 'o', '-61.4 74 70, -52 79.6 140, -43 84 170, -34.6 87.6 170, -28.6 90 80, -24 91.4 14'], [2.2, 'ember', 'o', '-90 43 20, -83 55 70, -75 64.6 90, -67 71.6 100, -60 76 50'],
        [4.6, 'ember', 'o', '-42 91 10, -33 93.4 40, -25 94 64, -16 94.6 90, -8 95.4 44, 1 96 5'],
        [12, 'ember', 'oF', '80 -65 14, 85.6 -58.4 60, 90 -51 170, 93.4 -43.7 190, 96.6 -35.6 90, 99 -27 26, 100 -20 4'],
        [4.6, 'hot', 'o', '86.6 -57 14, 90.8 -49.6 120, 93.6 -43.6 170, 96.6 -36 130, 99.6 -27 96, 101 -16 66, 101.4 0 58, 101.9 9 50, 103 14.6 38, 105.6 17 16, 107.6 14 5'],
        [9.0, 'ember', 'o', '64 -80.6 4, 74.8 -76.5 9, 84 -69.4 10, 91 -60 8'],
        [2.9, 'hot', 'o', '-84.6 -46 20, -89.6 -36 90, -93.2 -26 170, -96 -14 270, -96.6 0 250, -96 13 215, -93.6 27 140, -89.4 41 60, -83 54 20'],
        [2.2, 'ember', 'o', '-94 -18 60, -91 -26 150, -87.8 -34 90, -84.6 -41 14'],
      ],
      d: [
        [-95.4, -13.2, 3.4, 2.5, 80, 'white', 1500, 'o'], [-95.4, -13.2, 1.9, 1.6, 0, 'white', 1200, 'o'], [-91, -12.8, 3.6, 2.2, 10, 'hot', 240, 'o'], [-95, -11, 9, 3.4, 86, 'hot', 230, 'o'], [-92, -15, 7, 2.2, 8, 'hot', 130, 'o'], [-95, -13, 16, 12, 90, 'hot', 95, 'o'], [-93, -13, 32, 25, 90, 'amber', 17, 'o'],
        [-88, 12, 12, 3.4, 82, 'amber', 26, 's'],
        [-52, 88, 22, 9, 34, 'amber', 26, 'o'], [-36, 74, 20, 10, 28, 'red', 7, 's'],
        [96.4, -49, 13, 3.8, 64, 'ember', 70, 'o'], [99, -56, 11, 7, 50, 'amber', 14, 'o'], [-16, 113, 4.6, 2.7, 22, 'ember', 330, 'o'], [-16, 113, 9, 6, 20, 'amber', 34, 'o'], [-109, 15, 3, 2.4, 90, 'rose', 80, 'o'], [106, 14, 4, 4, 0, 'ember', 14, 'o'],
      ],
    },
    3: {
      lump: [1.0021, -0.0092, 0.0097, -0.0084, 0.0006, 0.0015, 0.0004, -0.0024, -0.0013, -0.0002, 0.0005, -0.0004, 0.0006],
      soft: [47, 2.4, 13, 5], crust: [226, 0.0098, 4.6, 0.86],
      rim: [4, 2, 0, 0, 0, 10, 8, 4, 4, 6, 4, 0, 0, 0, 0, 0, 0, 0, 6, 3, 4, 4, 2, 3],
      rimWhole: [84, 70, 38, 22, 12, 10, 8, 6, 10, 24, 48, 72, 78, 66, 40, 20, 14, 10, 12, 18, 22, 34, 56, 78],
      s: [
        [2.6, 'pale', 'o', '-64 -78 6, -57 -82.6 26, -50 -87.6 60, -43 -91.6 66, -34 -95.4 60, -24 -98 40, -12 -99.8 20, 2 -101 6'],
        [1.3, 'bronze', 't', '-87 -37.2 40, -83 -38 70, -79 -39.6 60, -74 -38 36, -69 -34.6 36, -64 -30 20, -60 -27 5'], [1.2, 'bronze', 't', '-83 -38 40, -78 -36.4 50, -74 -35 34, -71 -35.6 8'],
        [1.3, 'bronze', 't', '-81 -41 34, -80 -45 60, -76 -47 70, -72 -49 50, -68.6 -52 30, -66 -55 8'], [1.2, 'gold', 't', '-77.6 -46 36, -74.8 -43 50, -71.4 -40.6 44, -70.2 -44 44, -71 -49 30, -72.6 -53 8'],
        [1.2, 'gold', 't', '-80 -43 20, -77 -41 50, -73.6 -40 40, -71 -38 10'],
        [1.4, 'bronze', '', '-72 -52 6, -68 -54 18, -65.6 -53 22, -62 -56.6 30, -58.6 -57.4 36, -55.6 -60.6 22, -51.6 -61 8'], [1.1, 'bronze', '', '-64 -55 8, -61.6 -59.4 16, -57.6 -60.6 12, -55 -63 5'],
        [1.2, 'bronze', '', '-60 -62.6 5, -56 -66 18, -52.6 -67 16, -49 -70.4 20, -45.6 -70.6 14, -41 -73.4 6'], [1.4, 'bronze', '', '-35.6 -73.4 6, -32 -77.4 14, -29.6 -80.8 22, -25.6 -81 19, -22.4 -83.6 12, -18 -83 5'],
        [1.0, 'amber', 't', '-78 -61 10, -75.6 -65 36, -73.4 -63 24, -72 -59 6'],
        [1.6, 'gold', '', '3 -18 14, 2.6 -24 24, 6 -29.4 30, 11.6 -31.2 34, 17 -28.4 24, 18.6 -23 10'],
        [1.6, 'amber', 't2', '43 48 6, 43.6 57 14, 46 65 18, 47.6 72 14, 47 80 4'],
        [1.5, 'amber', 't2', '47.6 49 6, 48 57 20, 50 64 22, 51.8 70 7'],
        [2.2, 'cream', '', '43.6 0 30, 45.4 -2 60, 48 -6 24'],
        [2.6, 'rose', 't', '46 23 6, 51 20 22, 57 18 6'],
        [2.4, 'cream', 'o', '87.4 47 6, 89 44 120, 90.6 40.6 10'],
      ],
      d: [
        [-91.8, -18.4, 8.4, 2.2, -82, 'straw', 740, 'h'], [-91.6, -18, 11, 3.0, -82, 'amber', 110, ''], [-94, -7, 2.6, 1.6, -70, 'gold', 90, ''], [-94.6, -2, 5, 1.8, -84, 'amber', 46, ''], [-89.6, -31, 7, 1.6, -80, 'gold', 60, ''],
        [62.4, 1.6, 2.6, 2.0, 70, 'ember', 26, ''], [66, 4.6, 3.6, 1.6, 10, 'ember', 26, ''], [-5, 64.4, 2.2, 1.2, -8, 'cream', 1000, 'h'], [-5, 64.6, 4, 2, -8, 'hot', 160, ''], [-19, 81.8, 1.7, 1.7, 0, 'gold', 60, ''], [-34.6, 26.6, 2, 1.4, 0, 'cream', 260, ''], [-11.4, 58, 1.2, 1.2, 0, 'cream', 420, ''],
      ],
      c: [
        [-74, -45, 9, 8, -40, 12, 6, 'bronze', 36, ''], [-62, -57, 13, 6, -35, 12, 8, 'bronze', 22, ''], [-50, -70, 13, 7, -30, 10, 9, 'bronze', 16, ''], [-28, -80, 13, 6, -20, 8, 9, 'bronze', 14, ''],
        [-74, -62, 7, 8, -60, 12, 4, 'amber', 22, ''], [-60, -68, 24, 11, -45, 30, 5, 'ember', 13, ''], [44, 58, 8, 12, 80, 12, 6, 'bronze', 14, ''], [52, 22, 9, 5, -30, 8, 4, 'rose', 16, ''],
        [63, 79, 12, 7, -45, 30, 7, 'olive', 20, 'o'],
      ],
      f: '17 14 260, 15.4 15 160, 20.4 14 220, 21.6 15.4 120, 26.4 14 200, 29 14.4 170, 30 17.4 140, 42.4 13.6 170, 35 16 90, 36.6 13.6 80, 22 22.4 220, 24 21.4 260, 24.6 24 260, 26.6 23.4 200, 36.4 24.6 130, 36.8 22.6 90, 39 26.4 130, 17 36 150, 17.6 32.6 90, 20 31 60, 26.4 30 70, 42.4 33 80, 38.4 30.6 60, 52.8 -8.6 130, 54.4 0.8 60, 70.6 -1 110, 71 4.4 60, 75 -2.6 60, 77.4 -5 150, 77 2 130, 82.4 -5.8 210, 1 47 130, 9 54.6 90, 4.4 56 60, 27.4 51.4 100, 25.6 59 210, 26 62 90, 28.6 66.8 260, 31 65 150, 4 68 130, -16 72.6 200, -16.4 97 260, -41.4 73.4 110, 63.6 62 60, 72.4 61.8 60, 6 64 50, -41 22 150, -39.4 20 100, -60.4 37 170, -57 36.4 120, -62.4 39 120, -54.6 35 90, -50.6 36 80, -69 44 110, -76 28.6 90, -57 47 80, -22 -13 120, -30 -6.4 80, -24 -7.6 60, -19 -6.4 50, -68.4 -19.4 110, -62.4 -16.6 160, -45 30 90, -48 27 70',
    },
    4: {
      lump: [0.9686, 0.0032, 0.0145, 0.0224, 0.0021, -0.0003, -0.0024, -0.0030, 0.0021, 0.0023, -0.0006, 0.0001, 0.0007],
      rim: [98, 118, 44, 46, 8, 8, 24, 0, 6, 0, 5, 18, 62, 76, 64, 30, 9, 33, 34, 36, 68, 75, 78, 80],
      s: [
        [2.6, 'rose', '2', '-84 -4 6, -76 4.6 8, -67.6 12.7 9, -59 23.1 10, -51.3 30.2 12, -41.6 34.6 10, -34.9 35.4 4'],
        [2.6, 'rose', '', '-63.4 3.4 4, -59.7 12.6 18, -53.6 21.6 12, -46.6 29.8 10, -38.1 33.7 6, -30.3 33 5, -25 30 3'],
        [2.4, 'rose', '2t', '-25 30.2 2, -23 24.6 4, -24.8 18.6 7, -29.4 14.8 9, -35 13.6 3'],
        [2.4, 'gold', '', '-40.4 -14.5 14, -37 -21.6 17, -29.9 -24.9 14, -22 -25.4 6, -17 -24 2'],
        [2.4, 'gold', 't', '-38.4 -13.6 10, -34 -19.6 12, -28.2 -21.8 11, -22.1 -20.5 8, -20 -19 2'],
        [22, 'olive', 'v', '-72 -3.6 10, -62 -2.4 17, -51 -3 18, -40 -4.6 18, -31 -4 18, -24 1.6 17, -17.6 10.4 17, -9 17 18, 1 19 17, 10.6 21 16, 19 27.4 13, 28 35 6', [16, 38, 72, 100, 108, 100, 92, 100, 92, 72, 50, 24]],
        [13, 'amber', 'v', '-57 -2 3, -48 -3 11, -40 -6 17, -33 -5.6 15, -27 -1 9, -22 6 3', [40, 80, 120, 120, 80, 40]], [8, 'bronze', 'v', '-57 -1 4, -49 4 11, -41 5.4 13, -34 2.4 9, -28 -1 3'],
        [2.3, 'bronze', '', '-32 1 3, -25.4 5 7, -20.8 12 9, -18.2 20 8, -16.6 26.6 3'], [1.7, 'gold', 't', '-42 -17 5, -36 -16.6 12, -28 -13.4 11, -21 -6 9, -15 2.4 9, -8 8.4 8, 2 11 9, 10.4 14 8, 17 19 6, 24 25.6 3'],
        [2.4, 'gold', '', '-54 1.6 3, -47 3.4 11, -41 2.8 14, -35 0.4 8, -30 -1 3'], [2.4, 'bronze', '', '-43.6 -15 4, -42.4 -9 14, -40.6 -4 9, -41 1 11'],
        [9, 'amber', 's', '-93 -18 4, -87 -8 10, -81 1 13, -74 7 11, -66 14 5'], [8, 'olive', 'v', '-62 4 3, -57 12 6, -49 20 6, -40 26 3'], [14, 'olive', 'v', '10 -24 2, 24 -22 6, 40 -23 8, 52 -22 8, 60 -12 3'],
        [2.6, 'gold', '', '-17 24.6 6, -10 25.6 8, -2 25.4 8, 5 25.6 7, 12.3 28 7, 20 34 8, 26.9 39.4 7, 34 41.3 9, 42 39 7, 49.8 32 11, 55.8 20 12, 59.7 7.9 16, 60.7 -2 14, 58.6 -9.3 24, 54.6 -16.4 12'],
        [2.4, 'pale', '2t', '10.2 19.5 4, 19.4 25.4 5, 26.8 31.6 5, 32.1 34.8 6, 38 35 7, 41.8 30.4 7, 42 23 2'],
        [2.4, 'gold', '2', '-8 -32.4 3, 0.1 -31.2 5, 7.5 -28 5, 14.9 -25 7, 24.9 -25.4 6, 34.1 -27.2 6, 42.7 -31.4 16, 50 -33.8 10, 58.8 -33.4 8, 66 -27.6 8, 73.2 -18 3'],
        [2.2, 'gold', '', '53.8 -38 6, 59.6 -35.4 7, 67.4 -28.2 8, 73 -20.5 5, 77 -14 2'],
        [2.6, 'rose', '2t', '56 -24 8, 61.4 -15.7 6, 67 -6.8 5, 70 2 6, 71 10 4, 70 18 1'],
        [3.0, 'gold', '', '50 -28.6 6, 55.6 -23.5 22, 59.2 -18.2 14, 60.6 -12 5'],
        [5.4, 'amber', 't', '-13 -84.4 3, -20.8 -81.6 10, -29 -78 13, -36 -76 15, -44 -75 5', [50, 90, 100, 90, 50]],
        [4.6, 'bronze', 't', '-37.8 -76 13, -38 -70 14, -37.4 -64 9, -39 -57 4', [130, 90, 70, 60]],
        [2.6, 'grey', '', '-28 -57.4 3, -31.4 -55 6, -36 -50 6, -42.6 -43 5'],
        [2.6, 'gold', '', '-6 -68 4, 2 -69.8 11, 9 -68.7 5'],
        [4.4, 'olive', '', '-86.6 5.2 8, -85.7 20.1 12, -83.6 35 12, -82.6 49 3'],
        [4.4, 'amber', 's', '-95 -20 4, -87 -9.1 11, -81 0.4 9, -75 6.4 6'],
        [3.4, 'pale', '', '-68 -50.4 3, -65.1 -53 15, -61 -56.4 9, -58 -59 3'],
        [3.2, 'hot', 'o', '-56 78.6 60, -51 82 700, -43 87 1700, -34.6 91.2 2200, -27 93.9 1700, -20 95.4 760, -12 96.4 220, 0 96.8 60, 10 96.4 20'],
      ],
      d: [
        [-78.4, -8.4, 5.0, 1.5, 82, 'white', 820, 'h'], [-79.6, -12, 8, 1.7, 80, 'pale', 260, 's'], [-74.4, -14, 7.5, 1.3, 90, 'pale', 170, 's'], [-81, -14, 7, 1.2, 76, 'gold', 60, 's'], [-78, -9, 9, 5, 84, 'hot', 60, 's'], [-81, -5, 15, 9, 60, 'amber', 16, 's'],
        [-42, 0.6, 2.2, 1.5, 20, 'amber', 60, ''], [-37.4, -12.6, 1.6, 3.2, 14, 'gold', 44, ''], [-37.4, -75, 4.6, 2.6, -14, 'amber', 14, ''], [-31, -5.4, 2.6, 1.4, 24, 'amber', 44, ''], [-45.6, -3.6, 1.6, 1.2, 0, 'hot', 38, ''], [-35, -1.6, 1.4, 1.1, 0, 'amber', 38, ''], [-26, 0, 1.6, 1.1, 40, 'amber', 22, ''],
        [55.6, -11.6, 6, 4, 60, 'hot', 70, ''], [54.8, -12.4, 3.2, 1.6, 40, 'white', 90, ''],
        [104.8, -5.6, 5.4, 12.5, -4, 'hot', 150, 'o'], [108, -10, 12, 19, 0, 'hot', 22, 'o'], [-93, 4, 5, 12, 0, 'rose', 9, ''],
        [30, -101, 7, 8, 0, 'rose', 7, 'o'], [-80, 63, 5, 4, 0, 'rose', 14, 'o'], [-38, 103, 9, 13, 10, 'hot', 26, 'o'], [-36, 84, 18, 6, 26, 'amber', 5, 's'],
      ],
      c: [[-39, -5, 10, 8, 30, 9, 3, 'amber', 15, '']],
    },
    5: {
      lump: [0.9540, 0.0110, -0.0110, 0.0119, -0.0010, -0.0018, -0.0030, 0.0006, -0.0028, -0.0013, -0.0001, -0.0012, 0.0010],
      rim: [84, 62, 22, 28, 28, 0, 0, 0, 0, 0, 0, 5, 45, 46, 16, 4, 3, 4, 4, 5, 6, 13, 36, 84], rimTint: [1.06, 0.93, 1.05],
      s: [
        [5.0, 'pale', 'Fs', '-81.5 23 30, -77.6 34 76, -71.6 41.6 74, -65.6 49 26'],
        [5.0, 'hot', 's', '-83 -24.6 30, -77 -25 170, -71 -25.6 260, -65 -26.4 120, -57 -26 30, -48 -25.6 6'],
        [4.0, 'gold', 's', '-70 -26 30, -66.6 -29 90, -64.4 -33 40, -63 -38 5'],
        [6.0, 'hot', 'o', '-62.4 71.6 700, -54.5 77 2100, -46.3 82 2300, -38.8 86.2 700'],
        [7.4, 'hot', 'o', '-3 95.6 240, 3.4 93.8 1300, 9.6 91.4 1200, 14.6 89 260'], [4.8, 'hot', 'o', '3 92 200, 10 89.8 1500, 16.4 87.2 1300, 22.4 84.6 160'],
        [6.6, 'rose', 'o', '-39 88 80, -33 91 110, -26 93.4 70, -20 94.4 70, -14 95 130, -4 95 150'],
        [11, 'ember', 'o', '-61 78 40, -49 88 90, -34 95.6 50, -18 99 34, -4 99 44, 8 96 20'],
        [6.0, 'rose', 'o', '-63 84 12, -50 95 26, -36 102 26, -20 104.6 20, -6 103.6 14, 4 99 6'],
        [2.4, 'jade', 'b2', '71 -13 2, 53.4 9.6 7, 25 22.4 11, -3 29.2 15, -24.8 20.6 18, -27.6 3 14, -18.6 -12.4 17, 0.4 -20 14, 15 -25 15, 26.6 -19 9, 26.4 -11.4 9, 22 -5.6 4, 15.4 -1 1'],
        [2.0, 'jade', 'bt', '-24.6 32 1, -37.6 12.6 6, -29.6 -8 9, -8.6 -26.6 14, 14.6 -29 11, 32.8 -27.6 15, 35 -14.6 9, 30.6 -3 10, 17.4 2.6 5, 7.5 6.4 5, 0.8 2.6 1'],
        [2.0, 'grey', 'b2t', '-15 -37.6 1, 3 -47 6, 24 -45.4 7, 44 -42.6 12, 57.6 -24.6 9, 51.6 -7.6 13, 38.6 6.4 9, 18 17 12, 1.4 14.6 7, -7 10.8 6, -9.4 1.8 2'],
        [2.0, 'jade', 'bt', '29 3 2, 12.6 9.6 10, -2.6 10 15, -8.6 -0.6 14, -2.6 -9 17, 6.6 -15.2 10, 13 -13.4 6, 14.4 -9.6 1'],
        [1.8, 'jade', 'bt', '-6 36 1, 12 33.6 6, 30 25.6 9, 47 16 7, 61.4 -1.6 3'], [1.8, 'grey', 'b', '-34.6 -20 1, -21.6 -33 6, -6.6 -40.4 7, 6 -41.6 2'],
        [17, 'jade', 'bv', '-28 16 5, -27 -4 8, -11 -20 10, 12 -26 12, 31 -18 9, 33 -4 6, 18 6 5', [40, 80, 100, 100, 90, 70, 40]], [9, 'olive', 'bv', '-8 4 5, 0 -10 9, 12 -10 9, 12 2 5'],
        [2.2, 'grey', 'bt', '-58 44 2, -46 52 6, -30 57 8, -12 58 6, 4 55 2'], [2.2, 'jade', 'b', '38 41 1, 49 30.6 5, 55.4 17 7, 59 4 2'],
      ],
      d: [
        [-80, -5.6, 4.6, 3.4, 88, 'white', 1900, 'h'], [-80, -6, 11, 9, 90, 'hot', 40, 's'], [-72, -28, 14, 9, 0, 'amber', 34, 's'],
        [-52, 84, 24, 10, 35, 'hot', 60, 'o'], [8, 94, 18, 9, -15, 'hot', 60, 'o'], [-66, -94, 16, 14, 0, 'rose', 12, 'o'],
        [5, -5, 3.4, 2.2, -24, 'jade', 22, 'b'], [5, -5, 13, 8, -24, 'jade', 10, 'b'], [27, -22, 3.6, 1.6, 30, 'cream', 16, 'b'], [-25.6, 12, 1.8, 3.6, 8, 'cream', 14, 'b'],
      ],
      thread: 'jade',
    },
    6: {
      lump: [0.962, -0.00648, 0.0039, 0.00931, 0.00929, 0.00291, 0.00206, -0.00163, 0.00083, 0.00145, -0.00084, 0.00083, -0.00121],
      base: [29.8, 32.4, 29.8], thread: 'lilac', soft: [52, 2.4, 13, 3.4], crust: [222, 0.0110, 3.8, 0.82],
      rim: [92, 74, 46, 24, 10, 4, 0, 0, 0, 4, 22, 60, 96, 104, 88, 58, 30, 14, 10, 12, 20, 34, 58, 84], rimTint: [1, 0.98, 1.12],
      s: [
        [2.4, 'lilac', '2', '20 -76 1, 11.6 -65 6, 12.4 -52 12, 5 -41 14, -2.6 -29 19, 1.6 -17 21, -5.6 -5 17, -15 2 19, -28 7.6 16, -40 5 20, -47.6 -6.6 17, -44.6 -19 18, -34.6 -23.6 12, -25.6 -18 11, -25.6 -8.6 7, -32 -6 2'],
        [2.2, 'lilac', 't', '17.6 -71 1, 16 -58 7, 9 -45.6 9, 8.6 -33 14, 4.4 -21 15, 9.6 -9.6 18, 20 -4.6 14, 30.4 -7.6 18, 37.6 -16 14, 36.6 -26 12, 28.6 -30 8, 22.6 -26 2'],
        [2.0, 'plum', '2t', '22 -66 1, 17 -53 6, 14.4 -40 8, 6 -29 11, 5 -13 11, -5 1 12, -18.6 6 9, -31.6 14.4 10, -46 9.6 5, -55.6 -3.6 1'],
        [2.0, 'plum', 't', '5 -9 2, 11 5 8, 23 6.4 12, 35.6 1.6 9, 45 -9.6 8, 45.4 -24 3'],
        [2.0, 'lilac', 't', '-37 12 1, -28 21.6 7, -14.6 25.4 10, -3 22.4 14, 9 25 9, 19.6 17.6 7, 26 8 2'],
        [2.0, 'lilac', '', '-22 23 2, -29 34 9, -26.6 46 12, -32.6 55.6 9, -31.6 64.6 7, -25.6 64 2'],
        [2.0, 'plum', '2t', '-5 25 2, -8.6 37 9, -4.6 49 12, -11 61 10, -8 72 6, -12.6 78 1'],
        [1.8, 'lilac', 't', '12 23 2, 9.6 33 8, 16.4 41.6 9, 15.6 51 5, 21.6 56 1'], [1.8, 'plum', 't', '21 15 1, 30.4 22.6 7, 41 24 7, 47.6 31 5, 45 38 1'],
        [20, 'plum', 'v', '14 -58 4, 7 -42 9, 0 -26 14, 0 -10 16, -8 3 16, -22 8 15, -37 3 13, -39 -11 9', [36, 50, 66, 96, 116, 110, 90, 60]],
        [15, 'lilac', 'v', '3 -13 7, 11 -4 12, 23 -3 12, 32 -13 9, 31 -24 5', [60, 100, 100, 80, 50]], [17, 'plum', 'v', '-26 20 5, -10 24 9, 6 21 9, 22 13 4', [60, 110, 100, 60]], [10, 'lilac', 'v', '-26 32 4, -28 46 6, -30 58 3'], [9, 'plum', 'v', '-7 34 4, -7 50 6, -9 64 3'],
        [2.2, 'rose', '2t', '-66 34 2, -58 46 6, -46 56 8, -32 63 5'], [2.2, 'grey', '', '52 -48 2, 60 -38 6, 65 -26 7, 67 -14 3'],
        [4.6, 'hot', 's', '-60.6 -57.4 12, -66.8 -49.4 80, -72 -40.6 170, -76 -31 190, -78.6 -21 90, -79.6 -12 14', [40, 90, 120, 120, 80, 40]], [2.2, 'pale', 's', '-54 -57.6 8, -60.6 -49.8 40, -66 -41 60, -70 -31.6 40, -72.4 -23 8'],
        [3.4, 'hot', 'o', '10 95 30, 1 95.6 320, -9 94.4 1100, -19 92 1900, -29 88 1700, -38 83.6 700, -46 78.4 90'], [2.6, 'hot', 'o', '-60 68.6 60, -65 63.4 760, -69.6 57.6 620, -73 51.6 50'],
        [9, 'ember', 'o', '6 99.6 14, -10 99.6 50, -28 94.6 60, -44 86 40, -60 74 40, -74 58 12'],
      ],
      d: [
        [-80.4, -2.4, 3.2, 2.6, 86, 'white', 1500, 'h'], [-80.4, -2.4, 9, 7, 86, 'amber', 80, 's'], [-76, -28, 18, 9, -68, 'amber', 20, 's'],
        [-18, 97, 20, 8, 12, 'hot', 40, 'o'], [-40, 112, 4.2, 2.6, 24, 'ember', 150, 'oh'], [104, 6, 4.6, 11, 4, 'hot', 60, 'o'],
        [-33, -11, 4.4, 2.0, 50, 'lilac', 22, ''], [2, -15, 9, 6, 80, 'lilac', 12, ''], [-26, 64, 2.4, 1.6, 0, 'plum', 20, ''], [33.6, -11.6, 4.6, 1.5, -50, 'cream', 18, ''], [-43.6, 0, 1.6, 4.0, -35, 'cream', 20, ''],
      ],
      c: [[0, 10, 26, 9, 0, 14, 4, 'plum', 22, ''], [6, -48, 7, 14, 0, 8, 4, 'lilac', 16, '']],
    },
  };

  function rnd(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function makeUp(seed) {
    const R = rnd(seed), a = (lo, hi) => lo + (hi - lo) * R(), one = (l) => l[Math.floor(R() * l.length)], o = { lump: [0.962], rim: [], s: [], d: [], c: [] }, D = Math.PI / 180;
    for (let k = 1; k <= 6; k++) { const m = [0.012, 0.014, 0.003, 0.0035, 0.0018, 0.0014][k - 1] * a(0.5, 1.2), p = a(0, 6.283); o.lump.push(m * Math.cos(p), m * Math.sin(p)); }
    const on = (deg, k) => { let r = o.lump[0]; for (let i = 1; i <= 6; i++) r += o.lump[2 * i - 1] * Math.cos(i * deg * D) + o.lump[2 * i] * Math.sin(i * deg * D); return [Math.cos(deg * D) * r * k * 100, Math.sin(deg * D) * r * k * 100]; };
    const f1 = (v) => v.toFixed(1), row = (l) => l.map((q) => q.map(f1).join(' ')).join(', ');
    const burn = a(100, 122);                                       // where the light gathers at the lower edge
    const p1 = a(0, 6.283), p2 = a(0, 6.283);
    for (let i = 0; i < 24; i++) { const t = i * 15 * D, n = 0.55 + 0.32 * Math.sin(2 * t + p1) + 0.28 * Math.sin(3 * t + p2); o.rim.push(Math.max(0, (14 + 100 * Math.pow(Math.abs(Math.cos(t)), 1.6)) * n) * (Math.abs(i * 15 - burn) < 32 ? 0.12 : 1)); }
    const h = a(172, 194), kind = Math.floor(R() * 3), P = on(h, kind === 2 ? 0.985 : a(0.80, 0.88)), tilt = h - 90 + a(-14, 14), w = kind === 2 ? 'oh' : 'h';
    if (kind === 1) o.d.push([P[0], P[1], 5.4, 1.7, tilt, 'white', 900, w], [P[0] + 3.6, P[1] - 3.5, 7, 1.4, tilt + 6, 'pale', 190, 's'], [P[0] - 1, P[1], 10, 5, tilt, 'hot', 70, 's'], [P[0] - 1, P[1] + 3, 15, 9, tilt - 20, 'amber', 16, 's']);
    else o.d.push([P[0], P[1], 4.3, 3.0, tilt, 'white', 2200, w], [P[0] + 1.2, P[1] + 2.2, 3.2, 2.4, tilt + 60, 'white', 1300, w], [P[0], P[1], 9, 8, 0, 'amber', 100, kind === 2 ? 'o' : 's'], [P[0], P[1], 21, 18, 0, 'amber', 13, kind === 2 ? 'o' : 's']);
    const way = Math.floor(R() * 3), arc = (from, to, k0, k1, br, n = 7) => row(Array.from({ length: n }, (_, i) => { const t = i / (n - 1), q = on(from + (to - from) * t, k0 + (k1 - k0) * t); return [q[0], q[1], br * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * t)), 1.6)]; }));
    if (way === 0) o.s.push([3.4, 'hot', 'o', arc(burn + 14, burn - 20, 1.006, 1.008, 2100)]);
    else if (way === 1) o.s.push([5.4, 'hot', 'o', arc(burn + 17, burn + 2, 0.985, 0.99, 2200)], [5.0, 'hot', 'o', arc(burn - 14, burn - 27, 0.985, 0.955, 1600)], [6, 'rose', 'o', arc(burn + 6, burn - 16, 0.99, 0.995, 90)], [10, 'ember', 'o', arc(burn + 18, burn - 24, 1.04, 1.03, 44)]);
    else o.s.push([4.0, 'hot', 'o', arc(burn - 8, burn - 32, 0.985, 0.975, 1400)], [3.2, 'amber', '', arc(burn - 6, burn - 34, 0.89, 0.89, 56)], [2.4, 'hot', 'o', arc(burn - 4, burn - 26, 0.94, 0.94, 80)], [3.0, 'hot', 'o', arc(burn + 18, burn + 5, 0.985, 0.955, 700)], [9, 'hot', 'o', arc(burn + 18, burn + 6, 1.0, 1.06, 170)], [4.4, 'hot', 'o', arc(burn + 20, burn + 4, 1.0, 1.12, 190)]);
    const g = on(burn, 1.06), drop = on(burn + a(-22, 6), a(1.13, 1.2)), fl = on(a(-16, 14), 1.07);
    o.d.push([g[0], g[1], 14, 8, burn - 90, 'hot', 30, 'o'], [drop[0], drop[1], a(3, 5), a(2, 3), a(-20, 30), 'ember', a(60, 240), 'oh'], [fl[0], fl[1], a(4.5, 6), a(9, 13), a(-10, 10), 'hot', a(24, 130), 'o']);
    const whirl = Array.from({ length: 2 + Math.floor(R() * 2) }, (_, i) => { const t = a(0, 6.283), r = a(0.18, 0.55); return [Math.cos(t) * r, Math.sin(t) * r, (i % 2 ? 1 : -1) * a(0.6, 1.2), a(0.10, 0.2)]; }), wind = [a(-0.5, 0.5), a(-0.5, 0.5)];
    const flow = (x, y) => { let u = wind[0], v = wind[1]; for (const [cx, cy, g, c] of whirl) { const dx = x - cx, dy = y - cy, q = g / (dx * dx + dy * dy + c * c) * 0.35; u -= dy * q; v += dx * q; } const l = Math.hypot(x, y), k = Math.max(0, Math.min(1, (l - 0.55) / 0.3)), n = Math.max(0, (u * x + v * y) / (l || 1)) * k; u -= n * x / (l || 1); v -= n * y / (l || 1); const m = Math.hypot(u, v) || 1; return [u / m, v / m]; };
    const run = (x, y, n, br, end) => { const l = []; let was = flow(x, y), bend = 0; for (let i = 0; i < n; i++) { const t = i / (n - 1); l.push([x * 100, y * 100, br * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.1))) * (0.75 + 0.5 * R()) + (end && t > 0.8 && t < 0.97 ? end : 0)]); for (let k = 0; k < 4; k++) { const f = flow(x, y); bend += Math.asin(Math.max(-1, Math.min(1, was[0] * f[1] - was[1] * f[0]))); was = f; x += f[0] * 0.02; y += f[1] * 0.02; } if (Math.hypot(x, y) > 0.9 || Math.abs(bend) > 4.4) break; } return l; };
    const from = (r) => { const t = a(0, 6.283); return [Math.cos(t) * r, Math.sin(t) * r]; };
    const S = from(a(0.35, 0.6)), main = run(S[0], S[1], 22, 11, a(8, 26));
    if (main.length > 7) {
      const n = Math.min(main.length, 11), body = main.slice(0, n).map((q, i) => [q[0], q[1], q[2] * 1.3]);
      const top = body[3];
      o.s.push([a(14, 23), one(['olive', 'amber']), 'v', row(body.map((q) => [q[0], q[1], q[2] * 1.3])), body.map((_, i) => 20 + 85 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * i / (n - 1))), 0.8))], [10, 'amber', 'v', row(body.slice(1, 8)), body.slice(1, 8).map((_, i) => 30 + 75 * Math.sin(Math.PI * i / 6))], [2.4, 'gold', '2t', row(main)]);
      o.c.push([top[0], top[1], 9, 7, a(0, 180), 16, 4, 'amber', 30, '']);
    }
    for (let i = 0, n = 5 + Math.floor(R() * 4); i < n; i++) { const q = from(a(0.25, 0.82)), l = run(q[0], q[1], 5 + Math.floor(R() * 9), a(5, 13), R() < 0.3 ? a(10, 40) : 0); if (l.length > 3) o.s.push([a(2.2, 3.4), one(['rose', 'gold', 'grey', 'olive', 'bronze']), one(['', '2t', '2', 't']), row(l)]); }
    for (let i = 0; i < 4; i++) { const q = from(a(0.3, 0.85)); o.d.push([q[0] * 100, q[1] * 100, a(2.4, 4.4), a(1.2, 2.2), a(0, 180), one(['rose', 'gold']), a(4, 30), '']); }
    const cr = a(200, 250); o.crust = [cr, 0.0125, 3.6, 0.8]; o.soft = [a(30, 70), 2.4, 13, 3.4]; o.lift = [a(70, 110), a(0.002, 0.009), 0.25, 0.85];
    return o;
  }

  const STRIDE = 16;
  const lumOf = (c) => c[0] * 0.4 + c[1] * 0.6;
  function build(def, seed) {
    const out = [], R = rnd(seed + 77.7);
    const quadStrip = (rows) => { for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1]; out.push(...a[0], ...a[1], ...b[0], ...b[0], ...a[1], ...b[1]); } };
    const stroke = (w, col, how, pts, wide, gain, off) => {
      const n = pts.length, c = C[col], L = 1 / lumOf(c), kind = how.includes('o') ? 1 : 0, sd = R();
      const fold = how.includes('f') ? 1 : how.includes('F') ? -1 : 0, torn = how.includes('t') ? -1 : 0, stay = (how.includes('s') || pts.some((q) => q[2] > 0.15) ? 4 : 0) + (how.includes('b') ? 8 : 0);
      const at = (i) => pts[Math.max(0, Math.min(n - 1, i))];
      const P = []; // even steps along a smooth line through the points
      for (let i = 0; i < n - 1; i++) {
        const A = at(i - 1), B = at(i), D = at(i + 1), E = at(i + 2), m = Math.max(3, Math.ceil(Math.hypot(D[0] - B[0], D[1] - B[1]) / 0.022));
        for (let k = 0; k < m + (i === n - 2 ? 1 : 0); k++) {
          const f = k / m, g = (q) => 0.5 * (2 * B[q] + (D[q] - A[q]) * f + (2 * A[q] - 5 * B[q] + 4 * D[q] - E[q]) * f * f + (3 * B[q] - A[q] - 3 * D[q] + E[q]) * f * f * f);
          const wf = wide ? wide[i] + (wide[i + 1] - wide[i]) * f * f * (3 - 2 * f) : 1; const bf = Math.max(0, B[2] + (D[2] - B[2]) * f * f * (3 - 2 * f));
          P.push([g(0), g(1), bf, wf]);
        }
      }
      let u = 0; const N = P.length, rows = [], off2 = off || (() => 0);
      for (let i = 0; i < N; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = i / (N - 1);
        if (i) u += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const tip = Math.min(1, t / 0.10) * Math.min(1, (1 - t) / 0.10), br = P[i][2] * gain * L * tip, o = off2(t, P[i][3]), hw = w * 0.5 * (off ? 1 : P[i][3]) * (0.45 + 0.55 * tip);
        const v = (s) => [P[i][0] + nx * o, P[i][1] + ny * o, nx, ny, s, hw, u, t, c[0] * br, c[1] * br, c[2] * br, fold, sd, 0, torn, kind + stay];
        const c0 = P[Math.max(0, i - 2)], c1 = P[Math.min(N - 1, i + 2)], x1 = P[i][0] - c0[0], y1 = P[i][1] - c0[1], x2 = c1[0] - P[i][0], y2 = c1[1] - P[i][1], bend = Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2) / (0.5 * (Math.hypot(x1, y1) + Math.hypot(x2, y2)) || 1);
        const inner = Math.min(1, 0.60 / (Math.abs(bend) * (hw * 3.4 + 0.012) + 1e-6));
        rows.push([v(bend < 0 ? -inner : -1), v(bend > 0 ? inner : 1)]);
      }
      quadStrip(rows);
    };
    const veil = (W, col, how, pts, wide, gain) => {
      const c = C[col], sd = R(), kind = 2 + (how.includes('o') ? 1 : 0) + (how.includes('s') ? 4 : 0) + (how.includes('b') ? 8 : 0), n = pts.length, mixed = (q, i, f) => q[i] + (q[i + 1] - q[i]) * f * f * (3 - 2 * f);
      for (let i = 0, f = 0; i < n - 1;) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3, r = W * 0.5 * (wide ? mixed(wide, i, f) / 100 : 1), step = Math.max(0.012, r * 0.42), L = Math.max(0, mixed([a[2], b[2]], 0, f)) * gain / lumOf(c) * step / (1.525 * r);
        const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, v = (p, q) => [x, y, 1, 0, p, r, q, r, c[0] * L, c[1] * L, c[2] * L, 0, sd, 1, 0, kind], A = v(-1, -1), B = v(1, -1), D = v(-1, 1), E = v(1, 1);
        out.push(...A, ...B, ...D, ...D, ...B, ...E);
        f += step / l; while (f >= 1 && i < n - 1) { const over = (f - 1) * l; i++; if (i < n - 1) f = over / (Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) || 1e-3); else break; }
      }
    };
    for (const [w, col, how, str, wide] of def.s) {
      const pts = str.split(',').map((q) => q.trim().split(/\s+/).map(Number)).map((q) => [q[0] / 100, q[1] / 100, q[2] / 1000]);
      const out_ = how.includes('o'), g = out_ ? K.light : K.smoke, W = (w / 100) * (out_ ? 0.85 : how.includes('v') ? 1 : K.fine);
      if (how.includes('v')) { veil(W, col, how, pts, wide, g); continue; }
      stroke(W, col, how, pts, wide && wide.map((q) => q / 100), g);
      const m = parseInt((how.match(/\d/) || [1])[0], 10);
      for (let k = 1; k < m; k++) {          // finer threads that keep it company, now nearer, now further
        const side = k % 2 ? 1 : -1, far = 0.016 + 0.014 * k, p = R() * 6.28, q = 2 + R() * 3;
        stroke(W * 0.7, col, how, pts, null, g * (0.55 - 0.08 * k), (t) => side * far * (0.55 + 0.45 * Math.sin(p + t * q)));
      }
    }
    for (const [x, y, rx, ry, ang, count, len, col, b, how] of def.c || []) {      // crumbs: each a short bent fleck, most of them faint
      const c = Math.cos(ang * Math.PI / 180), z = Math.sin(ang * Math.PI / 180), g = how.includes('o') ? K.light : K.smoke;
      for (let i = 0; i < count; i++) {
        const t = R() * 6.283, q = Math.sqrt(R()) * (0.5 + 0.6 * R()), u = Math.cos(t) * q * rx, v = Math.sin(t) * q * ry, l = len * (0.4 + 0.9 * R()), br = b / 1000 * (0.25 + 1.1 * R() * R()), turn = (R() - 0.5) * 1.9, pts = [];
        let a = ang * Math.PI / 180 + (R() - 0.5) * 1.8, X = (x + u * c - v * z) / 100, Y = (y + u * z + v * c) / 100;
        for (let k = 0; k < 4; k++) { pts.push([X, Y, br * [0.4, 1, 0.9, 0.2][k]]); X += Math.cos(a) * l / 300; Y += Math.sin(a) * l / 300; a += turn * (0.4 + R()); }
        stroke(0.011 + 0.013 * R(), col, how + 't', pts, null, g);
      }
    }
    for (const [x, y, rx, ry, ang, col, b, how] of def.d) {
      const c = C[col], L = b / 1000 / lumOf(c) * (b > 60 ? K.light : 1), t = ang * Math.PI / 180, kind = 2 + (how.includes('o') ? 1 : 0) + (how.includes('s') || b > 150 ? 4 : 0) + (how.includes('b') ? 8 : 0), hard = how.includes('h') ? 1 : 0;
      const v = (s, q) => [x / 100, y / 100, Math.cos(t), Math.sin(t), s, rx / 100, q, ry / 100, c[0] * L, c[1] * L, c[2] * L, hard, R(), 0, 0, kind];
      const A = v(-1, -1), B = v(1, -1), D = v(-1, 1), E = v(1, 1); out.push(...A, ...B, ...D, ...D, ...B, ...E);
    }
    for (const q of def.f ? def.f.split(',') : []) {
      const [x, y, b] = q.trim().split(/\s+/).map(Number), c = b > 180 ? C.white : C.hot, L = b / 1000 / lumOf(c) * K.fleck, z = R(), rx = 0.0085 + 0.004 * R(), ry = rx * (0.7 + 0.3 * R());
      const v = (s, k) => [x / 100, y / 100, 1, 0, s, rx, k, ry, c[0] * L, c[1] * L, c[2] * L, 0, z, 0, 1, 6]; // 1: it glints now and then
      const A = v(-1, -1), B = v(1, -1), D = v(-1, 1), E = v(1, 1); out.push(...A, ...B, ...D, ...D, ...B, ...E);
    }
    return new Float32Array(out);
  }

  const SHARED = `
  uniform vec4 uAt;                       // x, y, radius of the orb, how far it is turned
  uniform vec4 uLump[4];                  // the outline: x of the first is the mean radius, then cos and sin of 1 to 6 times the angle
  uniform vec4 uPart;                     // colours parted by the glass: units, power, and what the finish will do to them (units), 0
  uniform vec4 uForm;                     // x, y how the drop is long and flat (a stretch along one line, a squeeze across it), z, w how far the smoke hangs back
  uniform vec4 uWave;uniform vec2 uWave5; // its higher tones: three corners x, y, four z, w, five
  float outline(vec2 e){vec2 z=e;float r=uLump[0].x;for(int k=0;k<6;k++){vec2 c=(k&1)==0?uLump[1+k/2].xy:uLump[1+k/2].zw;r+=dot(c,z);z=vec2(z.x*e.x-z.y*e.y,z.x*e.y+z.y*e.x);}return r;}
  vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
  vec2 wave(vec2 p){p/=max(1.,length(p));vec2 z=mul(p,p),d=mul(uWave.xy,z)+mul(uWave.zw,mul(z,p))+mul(uWave5,mul(z,z));return vec2(d.x,-d.y);}
  vec2 form(vec2 p){return vec2((1.+uForm.x)*p.x+uForm.y*p.y,(1.-uForm.x)*p.y+uForm.y*p.x)+wave(p);}
  vec2 unform1(vec2 p){return vec2((1.-uForm.x)*p.x-uForm.y*p.y,(1.+uForm.x)*p.y-uForm.y*p.x)/(1.-dot(uForm.xy,uForm.xy));}
  vec2 unform(vec2 p){vec2 q=unform1(p);q=unform1(p-wave(q));q=unform1(p-wave(q));return unform1(p-wave(q));}
  vec2 pushR(vec2 p,float k){vec2 d=(p-vec2(1000.,562.))/1000.;float l=length(d);return -d*k*uPart.x*pow(l+1e-4,uPart.y-1.)+d*min(l*l*l,1.6)*uPart.z;}
  vec2 pushB(vec2 p){vec2 d=(p-vec2(1000.,562.))/1000.;float l=length(d);return d*min(l*l*l,1.6)*.15*uPart.z;}
  vec3 fireNear(){vec2 s=vec2(0.);for(int i=0;i<4;i++){if(uFire[i].w<=0.)continue;vec2 v=uFire[i].xy-uAt.xy;float l=max(length(v),1.);s+=v/l*uFire[i].w*exp(-l/uFire[i].z);}
   float l=length(s);if(l<1e-6)return vec3(0.);s/=l;float k=fireLight(uAt.xy+s*uAt.z).r/.34;return vec3(s,min(k*k*k,2.5));}
  `;

  const VS_BODY = SHARED + `
  uniform vec4 uBox;out vec2 ref;flat out vec3 A0,A1,A2,A3,F0;uniform sampler2D uBehind;
  vec3 around(vec2 d){vec3 s=vec3(0.);for(int i=-2;i<=2;i++){vec2 e=rot(float(i)*.33)*d;for(int j=0;j<2;j++){vec2 u=(uAt.xy+e*uAt.z*(1.22+.3*float(j))-uView.xy)/uView.zw;s+=min(textureLod(uBehind,vec2(u.x,1.-u.y),0.).rgb,vec3(.4));}}return s*.1;}
  void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;ref=uBox.xy+q*uBox.zw;vec2 c=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);
   A0=around(vec2(1,0));A1=around(vec2(0,1));A2=around(vec2(-1,0));A3=around(vec2(0,-1));F0=fireNear();}`;

  const FS_BODY = `
  in vec2 ref;flat in vec3 A0,A1,A2,A3,F0;out vec4 o;uniform sampler2D uBehind;
  uniform vec4 uRim[6],uBase,uBody,uEdge,uRimK;      // uBase: colour, cut; uBody: clear, lit, marble, seed; uEdge: soft, how far out it paints, frayed, px; uRimK: strength, at, wide, how much a blade near by warms it
  uniform vec4 uSoft,uShade,uShadeC,uLift,uCrust;uniform vec2 uMottle;      // see soft, shade, lift, crust in the table above; directions are given as x, y
  uniform vec3 uRimC,uRimT,uThru;uniform float uSlide,uLow,uFar;uniform vec4 uDeep;      // uDeep: the air over it, its lights, how much softer it is, the height of the water it stands in      // uLow: how much it is a black pearl (see below), 0 to 1; uFar: how far it is over the dark lake
  uniform vec4 uInk;                      // a ball in play: x how far it is ink and not glass, 0 to 1; y what is left of the smoke's colour, z the sky on its shoulders, w how far the blade's light reaches into it
  uniform vec4 uClear;      // uClear: how much comes through at the rim, 1 / how wide the lift is, how bright the crust is, all of it times the last
  float rimAt(int i){i=(i+48)%24;return uRim[i>>2][i&3];}
  ` + GX.WET + `
  void main(){
   float r=uAt.z;vec2 p0=(ref-uAt.xy)/r;
   vec2 p=unform(p0);
   float l=length(p);vec2 e=l>1e-4?p/l:vec2(1.,0.);float T4=uTime-4.,ck=uBase.a;
   float d=(l-outline(e))*r;                                           // units outside the outline
   if(d>uEdge.y)discard;
   float melt=exp(-(1.-dot(e,uSoft.xy))*uSoft.w),soft=uEdge.x+uDeep.z+uSoft.z*melt;
   if(uEdge.z>0.){float fr=texture(uNoise,p*.9+T4*.003).b-.5+.5*(texture(uNoise,p*2.1-T4*.004).b-.5);d-=melt*uEdge.z*(fr*3.+.15);}      // the skin frays where it tears
   vec3 d3=d-vec3(dot(pushR(ref,1.),e),0.,dot(pushB(ref),e));             // the same for red, green and blue
   vec3 m=1.-smoothstep(vec3(-soft),vec3(soft),d3-.6);
   vec2 scr=gl_FragCoord.xy/uRes;vec3 back=texture(uBehind,scr).rgb,bk0=back,dim=vec3(1.);
   if(uShadeC.a>0.){float n=texture(uNoise,p*.31+T4*.004).r-.5;dim=mix(vec3(1.),uShadeC.rgb,1.-smoothstep(.42,1.,length((p-uShade.xy)/uShade.zw)+n*.35));back*=dim;}      // the dimmer air about it
   float deep=max(-d,0.),mid=exp(-pow(r/uBody.x,2.2))*uClear.w*(1.-uInk.x),rimT=uClear.x*pow(min(l,1.),9.)*(1.-min(1.,2.5*mid))*uClear.w*(1.-.70*uInk.x);
   vec4 wd=max(vec4(e.x,e.y,-e.x,-e.y),0.);wd*=wd;wd=mix(vec4(.25),wd,smoothstep(0.,.8,l));
   vec3 amb=A0*wd.x+A1*wd.y+A2*wd.z+A3*wd.w;
   vec2 bent=(uAt.xy+form(e*(outline(e)+(3.+deep*3.2)/r))*r-uView.xy)/uView.zw;  // near the rim the glass shows what is just outside, turned over
   vec3 thru=mix(amb,min(texture(uBehind,vec2(bent.x,1.-bent.y)).rgb,vec3(.5)),smoothstep(.82,.97,l));
   vec3 c=uBase.rgb+thru*(mid*vec3(1.09,.93,.90)+rimT)*uThru;
   vec2 z=rot(-uAt.w)*(p+uForm.zw*(1.-smoothstep(.3,1.,l)))*.34+uBody.w*vec2(.137,.291);float T=.0088+T4*.0075;
   vec2 w1=texture(uNoise,z*.55+T).rg-.5;vec4 n=texture(uNoise,z+w1*.55-T*.9);
   float mb=(n.r-.5)*1.5+(n.a-.36)*.9;
   c*=1.+uBody.z*mb*vec3(1.05,1.,.9)*2.;
   c+=uLift.z*vec3(1.,.92,.68)*smoothstep(0.,1.,(dot(p,uLift.xy)-uLift.w)*uClear.y);
   if(uLow>0.){vec2 lean=form(p)-p;float hz=p.y+.10*p.x+.34*p.x*p.x+.05*mb+uSlide*(lean.y+.35*lean.x)*(1.-.5*l*l),up=smoothstep(.02,-.86,hz);
    vec3 sky=rgb(156.,126.,134.)*(.44+.42*mb)*up*up*(1.-.5*smoothstep(.86,1.,l))+rgb(150.,104.,80.)*.10*smoothstep(.30,.95,p.y-.2*p.x*p.x)*smoothstep(1.,.80,l);
    c=mix(c,c*mix(.36,uInk.y*(1.-.6*uFar),uInk.x)+sky*mix(1.,uInk.z,uInk.x*(1.-uFar))*(1.-.80*uWet.x),uLow);}      // (in play its skin shows the real sky, js/gx.js WET: of the painted one only a breath is left)
   vec3 in_=vec3(0.);
   if(uWet.x>0.){
    float ro=min(l/outline(e),.9985),nz=sqrt(1.-ro*ro);
    vec2 at=uBody.w*vec2(.37,.61),sl=(texture(uNoise,p*.13+at+uTime*vec2(.017,.023)).rg-.5)*1.5+(texture(uNoise,p*.33-at+uTime*vec2(-.037,.031)).rg-.5)*.7;
    vec3 N=normalize(vec3(e*ro+(sl*uWet.y+(p-p0)*1.3)*nz,-nz));
    vec3 P=place(ref,uWet.z);P-=normalize(P)*nz*uWetR;
    vec2 px=vec2(uView.z/uRes.x/r,0.),tn=vec2(-e.y,e.x);float nf=max(nz,.13);
    vec3 dr=vec3(e,ro/nf),dt=vec3(tn,0.);
    vec3 wet=wetInk(P,N,px.x*(dr*e.x+dt*tn.x),px.x*(dr*e.y+dt*tn.y),2.*uWetR*sqrt(1.-.5625*(1.-nz*nz)),uDeep.z*.36);
    float k=1.-nz,torn=smoothstep(.42,.67,texture(uNoise,e*.23+uBody.w*vec2(.37,.11)+uTime*.011).r+.35*(texture(uNoise,e*.71-uTime*.017).b-.5));
    wet*=mix(1.,(.14+1.05*torn)*(1.-.30*uFar),smoothstep(.55,.92,k));wet+=min(amb,vec3(.13))*vec3(1.30,1.,.94)*exp(-sq((d+1.3)/max(1.05,.95*uView.z/uRes.x)))*(.05+1.15*torn*torn)*(1.-.60*uFar);
    c=mix(c,uBase.rgb*(.36+.22*smoothstep(-.6,1.,p.y))*(1.-.50*uFar)*(1.+uBody.z*mb*5.),uWet.x*uInk.x);
    float left=exp(-.26*max(uWet.z-1.02,0.)*mix(.94,.45,smoothstep(745.,900.,ref.y)));      // (the air of js/gx.js air(), but it begins a little farther off: in the reference the balls at the middle distance have none, (30,35,30) before (57,57,56), and the far one is (52,46,39). In front of the lake there is less again: the mist lies behind the ball)
   c=mix(c,mix(airAt(ref),c,left),uWet.x);
    in_+=wet*uWet.x*m*left;}
   if(ck>0.){                                           // the smoke lit from inside. Laid over the plain circle, not the lumpy outline: blade.js takes the same circle out of its glow
    vec2 b=bladeAt(ref);float s=b.x-uBladeK.y;
    float k=(1.-.34*smoothstep(-.03,.03,s)*(1.-smoothstep(.06,.12,s)))*(1.+.14*exp(-sq((s+.06)/.06))*exp(-b.y/30.))*(1.-.30*smoothstep(35.,75.,b.y));
    float by=(exp(-pow(b.y/uInk.w,1.2))+.30*exp(-b.y/(uInk.w*5.)))*(.7+1.8*max(mb+.2,0.));            // in ink the light stays by the blade: a glowing crack in a black ball
    in_=in_*.85+ck*bladeLight(ref)*uBody.y*k*(1.+.22*mb)*(1.-smoothstep(r-1.,r+1.,l*r))*mix(1.,by,uInk.x);
    vec2 bd=normalize(uBlade.zw-uBlade.xy+1e-4),pb=vec2(dot(p,bd)*.55,dot(p,vec2(-bd.y,bd.x)));
    vec4 m1=texture(uNoise,pb*.40+uBody.w*.17+T4*.006),m2=texture(uNoise,pb*.62+(m1.rg-.5)*.35-T4*.008);
    float gr=texture(uNoise,p*1.55+uBody.w*.31).b-.5,mt=ck*(uMottle.x*((m1.g-.5)*.55+(m2.b-.5)*1.7+(m2.a-.36)*.4)+uMottle.y*gr)*(1.-uInk.x*(1.-.7*exp(-b.y/45.)));
    in_+=min(bladeLight(ref),vec3(.35))*mt*vec3(1.,.96,.86)*m;c*=1.+mt*1.2;
    float cw=exp(-(1.-dot(e,uCrust.xy))*uCrust.w);
    if(cw>.02){float c1=texture(uNoise,p*.95+T4*.0015).b-.5,c2=texture(uNoise,p*1.7+c1*.12).a-.36,c3=texture(uNoise,p*.5+.3).r-.5;
     cw*=ck*smoothstep(-.09,.09,l-uCrust.z+c3*.30+c1*.30);
     c+=cw*uClear.z*(vec3(1.12,.66,.40)*max(.15,.72+2.2*c1+1.*c3)+vec3(1.3,.66,.36)*smoothstep(.12,.36,c2+c1*.5));}
   }
   if(ck<1.){float by=bladeAt(ref).y;c+=(1.-ck)*bladeLight(ref)*uRimK.w*(1.-smoothstep(55.,125.,by))*mix(1.,.5*pow(min(l,1.),5.),uInk.x)
    ;}
   float an=atan(e.y,e.x)/TAU*24.;float f=an-floor(an);int i=int(floor(an));f=f*f*(3.-2.*f);
   float rm=mix(rimAt(i),rimAt(i+1),f)*uRimK.x;rm*=mix(1.,smoothstep(.0,.13,rm),uInk.x)*(1.-uWet.x);      // on ink only the strong lights of the rim stay: a line all round would make a bubble of it
   float rw=uRimK.z*(1.+clamp(rm*2.-.2,0.,.6)),blur=1.+(soft-uEdge.x)*.45;rw*=blur;rm/=blur;rm*=uDeep.y;rw+=uDeep.z*.45;                 // a strong line is also a wider one
   vec3 g3=(d3-uRimK.y)/rw;vec3 line=exp(-g3*g3)+.07*exp(-abs(g3)*.6);
   float g0=(d-dot(pushR(ref,.2),e)-uRimK.y)/rw;line.r=line.r*.72+.42*exp(-g0*g0);      // the red is drawn out from the line inward, so it stays pale between
   vec3 light=line*rm*mix(uRimT,uRimC,smoothstep(.45,.95,abs(e.x)));
   light+=line*uLow*(uRimT*.42*smoothstep(.25,-.85,e.y)*(.7+.9*mb)+vec3(1.,.52,.26)*.20*smoothstep(.15,.95,e.y))
    *mix(1.,.04+.42*uFar+.70*smoothstep(.47,.63,texture(uNoise,e*.17+uBody.w*.37).r),uInk.x)*(1.-uWet.x);                         // in play in lengths, bright here and gone there, and closed only over the dark lake: an even line all round would make a bubble of it
   if(F0.z>.004){                                       // a ball of fire near by: it draws the rim on its side, warms the smoke behind the glass, and is mirrored in it, small and bent
    float s=dot(e,F0.xy),nf=texture(uNoise,p*.55+vec2(0.,uTime*.11)).b-.5;vec3 fc=vec3(1.,.36,.095)*(1.-.45*uWet.x);
    light+=line*fc*F0.z*1.25*pow(max(s*.92+.08,0.),2.2);
    in_+=fc*vec3(1.,.8,.7)*F0.z*.11*pow(min(l,1.),5.)*pow(max(s*.8+.2,0.),2.)*m;
    float bow=(l-.835+.10*(1.-s)-nf*.035)/.030;in_+=(1.-uWet.x)*vec3(1.,.42,.12)*F0.z*.60*exp(-bow*bow)*smoothstep(.86,1.,s+nf*.09)*m;}
   c=mix(c,(A0+A1+A2+A3)*.25*vec3(1.02,1.,1.02),uDeep.x*(.75+.25*smoothstep(.4,1.,l))*(1.-uWet.x));in_*=mix(uDeep.y,1.,uWet.x*step(uDeep.y,1.));
   float near=1.-smoothstep(8.,12.,d);
   if(uDeep.w<5000.){float hw=sqrt(max(r*r-sq(uDeep.w-uAt.y),1.)),wl=uDeep.w+hw*clamp((uDeep.w-735.)/1300.,.03,.30)*sqrt(max(1.-sq((ref.x-uAt.x)/hw),0.))+(vn(vec2(ref.x*.05,uTime*2.3))-.5)*.035*r+(vn(vec2(ref.x*.16,uTime*3.1))-.5)*.012*r,dry=smoothstep(1.2,-1.2,ref.y-wl);      // under water there is nothing of it; along the water's edge the light of the lake runs round it
    m*=dry;in_*=dry;near*=dry;light+=vec3(1.,.62,.40)*.16*exp(-sq((ref.y-wl+2.)/2.2))*smoothstep(4.,-6.,d);dim=mix(vec3(1.),dim,dry);}
   vec3 all=back*(1.-m)+c*m+in_+light*near;
   float a=1.-(1.-m.g)*dim.g;                            // laid over whatever is there, so that one copy of what is behind serves all orbs, even where they cross
   o=vec4(all-bk0*(1.-a),a);
  }`;

  const VS_INK = SHARED + `
  in vec4 a0,a1,a2,a3;uniform vec4 uLife;             // drift, turn, seed, pixels in a unit
  uniform float uPace,uReal;                          // uReal: 1 when the lights are worked out (GX.WET) and the painted ones have to go
  uniform vec4 uDeep;uniform int uHue;                                   // red, green and blue are drawn one by one, each pushed its own way by the glass; 3 draws all at once
  out vec2 ref;flat out int kind,lit;out vec4 sh;out vec3 col;out vec4 how;out vec2 loc;      // loc: the place in the orb before the smoke moved, so that what is torn stays torn in the same places
  void main(){
   int kd=int(a3.w+.5);bool big=kd>7;kd&=7;kind=kd&3;bool dotty=kind>1,inside=(kind&1)==0,stays=kd>3,fleck=a3.z>.5;lit=(stays&&!fleck)||!inside?1:0;      // a highlight belongs to the light, not to the smoke: it neither wanders nor turns
   float r=uAt.z;vec2 p=a0.xy;float a=0.;
   if(inside&&!stays){                                // the smoke wanders and turns, slower and slower toward the glass
    float l=length(p),k=1.-smoothstep(.55,1.,l),T=(uTime-4.)*uPace,s=uLife.z;
    p+=k*uLife.x*vec2(sin(p.y*4.3+T*.43+s)-sin(p.y*4.3+s)+.6*(sin(p.x*7.1-T*.33+s*2.)-sin(p.x*7.1+s*2.)),sin(p.x*4.7+T*.37+s*3.)-sin(p.x*4.7+s*3.)+.6*(sin(p.y*6.3+T*.29)-sin(p.y*6.3)));
    a=uLife.y*k*(sin(T*.21)+.35*(sin(T*.47+s)-sin(s)));}
   if(inside&&(!stays||fleck)){a+=uAt.w;p=rot(a)*p;p-=uForm.zw*(1.-smoothstep(.35,1.02,length(p)))*(fleck?.5:1.);}      // in flight the ball turns, and the smoke hangs back
   vec2 n=rot(a)*a0.zw;p=form(p);float gone=0.;
   vec2 c=uAt.xy+p*r;
   c+=(uHue==0?pushR(c,dotty?(a2.w>.5?.1:.5):inside?1.:.45):uHue==2?pushB(c):vec2(0.));
   float mar=1.;
   if(dotty){vec2 ax=n,ay=vec2(-n.y,n.x);vec2 R=max(vec2(a1.y,a1.w)*r,vec2(.75/uLife.w)),E=R*(a2.w>.5?1.7:2.3)+mar;vec2 v=vec2(a1.x,a1.z)*E;ref=c+ax*v.x+ay*v.y;sh=vec4(v,R);how=vec4(a2.w,a3.y,a3.x,0.);loc=a0.xy+mat2(a0.zw,-a0.w,a0.z)*v/r;}
   else{float w=max(a1.y*r,.55/uLife.w),E=w*3.4+mar;float v=a1.x*E;ref=c+n*v;loc=a0.xy+a0.zw*v/r;sh=vec4(v,a1.z,w,a3.z);how=vec4(a2.w,0.,a3.x,min(1.,a1.y*r*uLife.w/.55));}
   col=a2.rgb;if(inside&&max(a2.r,a2.g)<.12)col*=mix(.45,1.,smoothstep(45.,85.,uAt.z));if(fleck)col*=smoothstep(a3.x-.1,a3.x+.1,smoothstep(20.,105.,uAt.z)*1.1)*(.55+.9*pow(.5+.5*sin(uTime*(.5+a3.x)+a3.x*91.),3.)+.2);   // flecks glint, and a small orb has fewer
   col*=uDeep.y*(lit>0?1.-uReal:1.-(fleck?.80:.52)*uReal);
   if(big)col*=smoothstep(54.,76.,uAt.z);             // what only a big orb shows
   vec2 q=(ref-uView.xy)/uView.zw*2.-1.;gl_Position=gone>.5||max(col.r,col.g)<=0.&&a2.r+a2.g>0.?vec4(2.,2.,2.,1.):vec4(q.x,-q.y,0.,1.);
  }`;
  const FS_INK = SHARED + `
  in vec2 ref;flat in int kind,lit;in vec4 sh;in vec3 col;in vec4 how;in vec2 loc;out vec4 o;uniform vec4 uLife,uDeep;
  void main(){
   if(uDeep.w<5000.){float hw=sqrt(max(uAt.z*uAt.z-sq(uDeep.w-uAt.y),1.));if(ref.y>uDeep.w+hw*clamp((uDeep.w-735.)/1300.,.03,.30)*sqrt(max(1.-sq((ref.x-uAt.x)/hw),0.))-1.5)discard;}
   float g;vec3 tint=vec3(1.);
   if(kind>1){                                        // a dot: soft, or with an edge and a glow
    float X=sh.x/sh.z,Y=sh.y/sh.w,q=X*X+Y*Y;
    if(how.y>.5){                                     // a puff of a veil: blotches and holes, browner where it is thick
     float T4=(uTime-4.)*.006,v1=texture(uNoise,loc*.55+how.z+T4).r-.5,v2=texture(uNoise,loc*.95+v1*.5+how.z*3.-T4*1.4).b-.5,v3=texture(uNoise,loc*1.3+v2*.2+T4).a-.36;
     vec2 w=sh.xy/sh.z+vec2(v2*.9+v1*.6,v3*.9-v1*.7);q=dot(w,w);
     g=exp(-q*1.35)*max(.04,.80+1.5*v1+2.2*v2+1.1*v3);
     tint=mix(vec3(.84,1.05,.98),vec3(1.16,.98,.84),smoothstep(-.10,.24,v2+v1*.5));
    }else g=how.x>.5?exp(-q*q*1.6):exp(-q*1.35)*(1.-smoothstep(3.6,5.2,q));
   }else{
    float w=sh.z,x=sh.x/w,rip=1.;
    if(sh.w<-.5){                                     // torn: it comes and goes along its way, and frays at the sides
     float t1=texture(uNoise,loc*.62+how.z*3.+(uTime-4.)*.004).b-.5,t2=texture(uNoise,loc*1.7+how.z*7.).b-.5;
     rip=.12+1.75*smoothstep(-.16,.20,t1+t2*.6);x=x*(1.+t2*1.2)+t1*1.1;}
    if(abs(how.x)>.5){                          // a fold: one side sharp, the other running out
     x*=how.x;g=(x<0.?exp(-sq(x*w/max(1.05,.75/uLife.w))):exp(-x*1.25))*(1.-smoothstep(2.4,3.3,x));
    }else g=exp(-x*x*1.4)+.09*exp(-abs(x)*.9)*(1.-smoothstep(2.2,3.3,abs(x)));
    g*=how.w*rip;
   }
   float k=1.;
   if((kind&1)==0){vec2 p=unform((ref-uAt.xy)/uAt.z);float l=length(p);k=1.-smoothstep(-2.,1.,(l-outline(p/max(l,1e-4)))*uAt.z);}
   o=vec4(col*tint*g*k,0.);
  }`;

  const lin1 = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  let gl, body, ink; const made = new Map();
  function look(seed) {
    let m = made.get(seed);
    if (!m) {
      const def = SEEDS[seed] || makeUp(seed), data = build(def, seed), buf = gl.createBuffer(), va = gl.createVertexArray();
      gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); }
      gl.bindVertexArray(null);
      const thou = (l) => Float32Array.from(l, (v) => v / 1000 / lumOf(K.rimCol)), rim = thou(def.rim), whole = def.rimWhole ? thou(def.rimWhole) : rim;
      m = { def, va, n: data.length / STRIDE, rim, whole, lump: new Float32Array(16), buf }; made.set(seed, m);
      if (made.size > 40) { const old = made.keys().next().value, q = made.get(old); gl.deleteBuffer(q.buf); gl.deleteVertexArray(q.va); made.delete(old); }   // the oldest goes; it is made again if it comes back
    }
    return m;
  }

  GX.halvesAt = (x, y, r) => {
    let a = null, b = null, da = r, db = r;
    for (const o of GX.scene.parts || []) { const k = o.split; if (k.age > 0.2 || Math.abs(o.r - r) > 0.01) continue; const d = Math.hypot(o.x + k.nx * k.off - x, o.y + k.ny * k.off - y); if (k.side > 0) { if (d < da) { da = d; a = o; } } else if (d < db) { db = d; b = o; } }
    return a && b ? [a, b] : null;
  };

  const mem = new WeakMap(), HELD = GX.query && GX.query.has('t'); const felt = new WeakSet(); let luck = 1;
  const chance = () => { luck = (luck * 16807) % 2147483647; return luck / 2147483647; }, bell = () => (chance() + chance() + chance() + chance() - 2) * 1.732;      // about a bell curve of width 1
  const beat = (n, r) => 6.283 * K.tone * K.tones[n] * Math.pow(90 / Math.max(r, 30), 0.8);
  const push = (T, n, a, d, at) => { T[at] += d * Math.cos((n + 2) * a); T[at + 1] -= d * Math.sin((n + 2) * a); };
  function live(o, dt) {
    let q = mem.get(o); const v = Math.hypot(o.vx || 0, o.vy || 0), flies = GX.scene.splashes && v > 1, way = Math.atan2(o.vy || 0, o.vx || 0);
    const lx = K.lag * clamp((o.vx || 0) / 1000, -1.2, 1.2), ly = K.lag * clamp((o.vy || 0) / 1000, -1.2, 1.2);
    if (!q) {
      q = { w: K.tones.map(() => [0, 0, 0, 0]), lx: 0, ly: 0, ink: flies ? 1 : 0, wet: flies ? 1 : 0, real: HELD ? 0 : 1 };
      mem.set(o, q);
    }
    if (o.held) { q.held = true; q.ring = null; q.ink = 1; for (const T of q.w) T.fill(0); } else if (q.held) { q.held = false; if (!o.cut) q.ring = { t: 0, k: 0.9 + 0.2 * chance() }; }
    if (q.ring && (q.ring.t += dt) > 1.1) q.ring = null;
    if (o.cut && GX.scene.splashes) q.ink = Math.max(K.inkCut, q.ink - dt / 0.03);            // the blade is inside it: for that moment the ink is lit through
    else if (flies && q.ink < 1) q.ink = Math.min(1, q.ink + dt / 0.35);            // what hung in the still picture turns to ink as soon as it moves
    if (!HELD && q.wet < 1) q.wet = Math.min(1, q.wet + dt / K.wake);
    const long = v > 1 ? K.stretch * Math.min(1.3, v / 1000) : 0, ax = long * Math.cos(2 * way), ay = -long * Math.sin(2 * way), air = q.wet * (flies ? 1 : 0.8);
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      for (let n = 0; n < q.w.length; n++) {
        const T = q.w[n], w = beat(n, o.r), z = K.calm[n], kick = air ? K.sway[n] * air * Math.sqrt(4 * z * w * w * w * h) : 0;
        for (let i = 0; i < 2; i++) { const at = n ? 0 : i ? ay : ax; T[2 + i] += h * (w * w * (at - T[i]) - 2 * z * w * T[2 + i]) + (kick ? kick * bell() : 0); T[i] += h * T[2 + i]; }
      }
      const f = 1 - Math.exp(-h * 5); q.lx += (lx - q.lx) * f; q.ly += (ly - q.ly) * f;
    }
    let sum = 0, go = 0; for (const T of q.w) { sum += Math.hypot(T[0], T[1]); go += Math.hypot(T[2], T[3]); } q.go = Math.min(1, go); q.k = sum > 1e-5 ? Math.min(1, K.most * Math.tanh(sum / K.most) / sum) : 1;
    return q;
  }
  GX.orbInk = (o) => { const q = mem.get(o); return q ? q.ink : 0; };          // how far this orb is ink and not glass, 0 to 1: for the light that js/blade.js lays over it
  function deep(u, o) {
    if (!u.uDeep) return; const z = clamp(o.z || 0, -1, 1), far = z < 0 ? -z : 0, near = z > 0.10 ? (z - 0.10) / 0.90 : 0;
    gl.uniform4f(u.uDeep, K.farAir * far, 1 - K.farLight * far + K.nearLight * Math.max(0, z), K.farSoft * far + K.nearSoft * near, o.water === undefined || o.water === null ? 1e4 : o.water);
  }
  const REST = K.tones.map(() => [0, 0, 0, 0]), RUNG = K.tones.map(() => [0, 0]);
  function rung(q, r) {
    const g = q.ring; RUNG.forEach((p, n) => { p[0] = p[1] = 0; if (!g) return; const w = 6.283 * K.ring * K.tones[n] * Math.pow(90 / Math.max(r, 30), 0.8) * g.t, d = -g.k * Math.exp(-K.fades[n] * g.t) * K.snap[n] * Math.sin(w), a = (n + 2) * Math.PI / 2; p[0] = d * Math.cos(a); p[1] = -d * Math.sin(a); });
    return RUNG;
  }
  function lumps(o, m, t) {
    const L = m.lump, b = m.def.lump, s = o.seed * 1.7; L[0] = b[0] + K.lumps * 0.6 * (Math.sin((t - 4) * 0.5 + s) - Math.sin(s));
    for (let k = 1; k <= 6; k++) { const w = K.lumps * (k > 1 && k < 5 ? 1 : 0.3), T = (t - 4) * (0.21 + 0.06 * k); L[2 + 2 * k] = b[2 * k - 1] + w * (Math.sin(T + s * k) - Math.sin(s * k)); L[3 + 2 * k] = b[2 * k] + w * (Math.sin(T * 0.83 + s + k) - Math.sin(s + k)); }
    return L;
  }
  function shared(u, o, m, t) {
    gl.uniform4f(u.uAt, o.x, o.y, o.r, o.turn || 0); gl.uniform4fv(u.uLump, lumps(o, m, t));
    if (u.uPart) gl.uniform4f(u.uPart, K.part, K.partPow, GX.look.split, 0); deep(u, o);
    const q = mem.get(o), k = q ? q.k : 0, W = q ? q.w : REST, G = rung(q || {}, o.r), at = (n, i) => W[n][i] * k + G[n][i];
    if (u.uForm) gl.uniform4f(u.uForm, at(0, 0), -at(0, 1), q ? q.lx : 0, q ? q.ly : 0);
    if (u.uWave) gl.uniform4f(u.uWave, at(1, 0), at(1, 1), at(2, 0), at(2, 1)); if (u.uWave5) gl.uniform2f(u.uWave5, at(3, 0), at(3, 1));
  }
  function drawBody(o, m, behind) {
    const V = GX.view, t = GX.time, d = m.def, q = mem.get(o), is = q ? q.ink : 0, cut = o.cut ? 1 : 0, warm = cut * (1 - is), D2 = Math.PI / 180, u = GX.use(body);
    shared(u, o, m, t); GX.tex(u.uBehind, 0, behind); GX.wet(u, q && !o.drop ? q.real : 0, K.swell + K.swellMore * (q ? q.go : 0), 1 - 0.5 * clamp(o.z || 0, -1, 1), o.r);
    gl.uniform4fv(u.uRim, cut ? m.rim : m.whole);
    if (u.uLow) { const low = ease(700, 830, o.y); gl.uniform1f(u.uLow, o.drop ? 0 : Math.max(low * (1 - warm), is)); gl.uniform1f(u.uFar, low); }
    gl.uniform4f(u.uInk, is, K.inkBase, K.inkSky, K.inkNear); if (u.uSlide) gl.uniform1f(u.uSlide, K.slide);
    const base = (d.base || K.base).map(lin1); gl.uniform4f(u.uBase, ...base.map((v, i) => v + (K.baseCut[i] - v) * warm), cut);
    gl.uniform4f(u.uBody, K.clear, K.lit, K.marble, o.seed);
    const way = (l, a, b, c, on, k = 1) => gl.uniform4f(l, l && on ? Math.cos(d[a][0] * D2) : 1, l && on ? Math.sin(d[a][0] * D2) : 0, on ? d[a][b] * k : 0, on ? d[a][c] : 1);
    way(u.uSoft, 'soft', 1, 2, d.soft && !o.drop); way(u.uLift, 'lift', 1, 2, d.lift && !cut && !o.drop); way(u.uCrust, 'crust', 3, 2, d.crust && warm); gl.uniform2f(u.uMottle, K.mottle, K.grit);
    const real = q && !o.drop ? q.real : 0, sh = !o.drop && real < 1 && d.shade; if (sh) gl.uniform4f(u.uShade, sh[0] / 100, sh[1] / 100, sh[2] / 100, sh[3] / 100); gl.uniform4f(u.uShadeC, sh ? sh[4] + (1 - sh[4]) * real : 1, sh ? sh[5] + (1 - sh[5]) * real : 1, sh ? sh[6] + (1 - sh[6]) * real : 1, sh ? 1 : 0);      // (that dimmer air is the reference's own; a ball that flies has none about it)
    gl.uniform4f(u.uClear, K.clearRim, d.lift ? 1 / (d.lift[3] - d.lift[2]) : 1, warm && d.crust ? d.crust[1] * (1 - is) : 0, o.drop ? 0.4 : 1 + (K.clearCut - 1) * cut); gl.uniform3fv(u.uThru, K.clearCol);
    const far = sh ? Math.max(12, o.r * (Math.max(Math.abs(sh[0]) + sh[2] * 0.6, Math.abs(sh[1]) + sh[3]) / 100 - 0.9) + 6) : 12;
    gl.uniform4f(u.uEdge, Math.max(K.edge + cut * K.softCut, 0.8 / V.px), far, cut && d.soft ? d.soft[3] * cut : 0, V.px);
    gl.uniform4f(u.uRimK, o.drop ? 0 : K.rim, K.rimAt, Math.max(K.rimWide * (0.6 + 0.4 * Math.min(1.2, o.r / 95)), 0.7 / V.px), K.warm); gl.uniform3fv(u.uRimC, d.rimTint ? K.rimCol.map((v, i) => v * d.rimTint[i]) : K.rimCol); gl.uniform3fv(u.uRimT, K.rimTop);
    GX.box(u, o.x, o.y, o.r * 1.22 + 2 + far, o.r * 1.22 + 2 + far);
  }
  function drawInk(o, m) {
    const u = GX.use(ink); shared(u, o, m, GX.time); gl.uniform4f(u.uLife, K.drift, K.turn, o.seed, GX.view.px); gl.uniform1f(u.uPace, K.pace); { const q = mem.get(o); gl.uniform1f(u.uReal, q && !o.drop ? q.real : 0); }
    gl.bindVertexArray(m.va);
    if (GX.q.level >= 2) { gl.uniform1i(u.uHue, 3); gl.drawArrays(gl.TRIANGLES, 0, m.n); return; }
    for (let c = 0; c < 3; c++) { gl.colorMask(c === 0, c === 1, c === 2, false); gl.uniform1i(u.uHue, c); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    gl.colorMask(true, true, true, true);
  }
  function makeReady() {
    const V = GX.view, whole = { x: V.x + V.w / 2, y: V.y + V.h / 2, r: 60, seed: 1, turn: 0, cut: 0 }, level = GX.q.level;
    const behind = GX.behind(whole.x, whole.y, 110, 110); if (!HELD) GX.mirror(); GX.intoScene();
    for (const l of [0, 2]) { GX.q.level = l; drawBody(whole, look(1), behind); drawInk(whole, look(1)); }
    GX.q.level = level; gl.bindVertexArray(null); GX.intoScene();
  }
  let seen = [];                                // what is in sight in this picture
  GX.layer(40, {
    name: 'orb',
    init(g) {
      gl = g; GX.orbLit = K.lit; const at = ['a0', 'a1', 'a2', 'a3'];
      body = GX.prog('orb body', VS_BODY, SHARED + FS_BODY); ink = GX.prog('orb strokes', VS_INK, FS_INK, at);
      for (let s = 1; s <= 6; s++) look(s);
    },
    warm: makeReady,
    update(t, dt) {
      for (const o of GX.scene.orbs) live(o, dt);
      for (const p of GX.scene.parts || []) if (p.split.side > 0 && !felt.has(p)) { felt.add(p); for (const k of GX.scene.orbs) { const z = mem.get(k); if (!z || !z.wet) continue; const dx = k.x - p.x, dy = k.y - p.y, d = K.shiver * Math.exp(-Math.hypot(dx, dy) / 330); for (let n = 0; n < 3; n++) push(z.w[n], n, Math.atan2(dy, dx), -d * beat(n, k.r) / (1 + n), 2); } }
      const V = GX.view; seen = GX.scene.orbs.filter((o) => { const f = 1.6; return o.held || !(o.x + o.r * f < V.x || o.x - o.r * f > V.x + V.w || o.y + o.r * f < V.y || o.y - o.r * f > V.y + V.h); });
    },
    draw() {
      if (!seen.length) return;
      let behind = null; for (const o of seen) { const k = o.r * 1.6 + 14; behind = GX.behind(o.x, o.y, k, k); } if (!HELD) GX.mirror(); GX.intoScene();
      for (const o of seen) {
        if (o.held) { GX.lift.body(o); continue; }      // it hangs on the lake: one body with it
        const q = mem.get(o), g = q && !o.cut && q.ring, tail = g ? GX.lift.tail(o, g.t) : 0;      // just come away from it, its tail is still being drawn in: how much of js/lift.js's picture lies over this one
        if (tail < 1) { const m = look(o.seed); drawBody(o, m, behind); if (m.n && !o.drop) drawInk(o, m); }      // (a far-off drop is only its dark body)
        if (tail > 0) GX.lift.body(o, tail, g.t, rung(q, o.r), lumps(o, look(o.seed), GX.time));
      }
      gl.bindVertexArray(null);
    },
  });
})();

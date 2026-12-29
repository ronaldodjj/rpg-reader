/* Escenario pixel art dibujado por código. Se compone a la medida de la pantalla
   (con píxeles enteros), así el árbol, la hoguera y el lector caben siempre. */
export const Scene = (() => {
  // Rampas de color: siempre de oscuro a claro.
  const PALETTES = {
    atardecer: {
      sky: ['#24124a', '#34165a', '#4d1c66', '#6e2470', '#96306f', '#c03f62', '#e25a4f', '#f58443', '#fdb24a', '#ffd76a'],
      cloud: ['#8a2d6c', '#c44765', '#f0785a'], orb: '#ffe88a', halo: '#ffc653', sun: true, moon: '#d9a9d6',
      mountain: ['#3a1c5c', '#4d2468', '#7a3672', '#b04f6e'], hill: ['#35195a', '#281249'],
      pine: ['#2b144c', '#1c0e38', '#110a26'], rim: '#4b2550',
      leaf: ['#170c2c', '#2b1440', '#4d2058', '#7d3068'], bark: ['#1d0d22', '#3a1a2a', '#66302f', '#a04f3a'],
      grass: ['#140b22', '#24172a', '#3d2a2c', '#66492f'], dirt: ['#3a2029', '#5c3029', '#85472b', '#b0662f', '#d98a3c'],
      rock: ['#21122f', '#3d2347', '#643a58', '#965a62'], base: '#0d0820',
    },
    noche: {
      sky: ['#080a24', '#0b0f30', '#10163e', '#161f4e', '#1e2a60', '#283872', '#344884', '#435a96', '#5870a8', '#7088b8'],
      cloud: ['#1c2656', '#2a3870', '#42548c'], orb: '#eef0ff', halo: '#8c9cd0', sun: false, moon: '#f4eec8',
      mountain: ['#131a42', '#1a2452', '#2a3868', '#42558a'], hill: ['#111a40', '#0c1432'],
      pine: ['#0e1838', '#0a112a', '#070b1c'], rim: '#1e3450',
      leaf: ['#080d20', '#0f1c34', '#1a3048', '#2c4a60'], bark: ['#0f0c1c', '#241a2a', '#44302f', '#7a4e36'],
      grass: ['#090e1c', '#122028', '#1f3530', '#3c5034'], dirt: ['#221c2a', '#3c2a2c', '#64402c', '#965c30', '#cc863c'],
      rock: ['#141830', '#262e4a', '#434c68', '#766e78'], base: '#080a1c',
    },
    alba: {
      sky: ['#3f6aa6', '#4f7cb4', '#648fc0', '#7ea3ca', '#9bb6d0', '#b9c6d2', '#d8d0cc', '#f0d4bc', '#fbdcac', '#ffebbd'],
      cloud: ['#b0b8d0', '#e2cdd0', '#fff0e0'], orb: '#fffbe0', halo: '#ffe9ac', sun: true, moon: null,
      mountain: ['#5a7aa0', '#6a8aac', '#8ea6ba', '#d0c4b8'], hill: ['#4c7488', '#3a6270'],
      pine: ['#35606a', '#264c52', '#183639'], rim: '#4c7c62',
      leaf: ['#1c3c34', '#2c5a40', '#467c48', '#80a856'], bark: ['#2e2028', '#503630', '#7c543c', '#b4845a'],
      grass: ['#1c3a30', '#32583a', '#507a42', '#86a654'], dirt: ['#5c4a3c', '#7c6046', '#a07c54', '#c49a64', '#e4bc7c'],
      rock: ['#3a4456', '#5a6676', '#848e96', '#bcb8ac'], base: '#142c28',
    },
    nieve: {
      sky: ['#18223e', '#202d4e', '#2b3b60', '#384c74', '#486088', '#5d779c', '#768fae', '#94a8be', '#b4c0ce', '#d2d4d8'],
      cloud: ['#4a5e84', '#6c82a2', '#98a8be'], orb: '#ffffff', halo: '#c6d2e4', sun: false, moon: '#eef4ff',
      mountain: ['#3a4c70', '#4c6086', '#8c9ebc', '#dce6f2'], hill: ['#34486a', '#283a58'],
      pine: ['#2c4060', '#1e3048', '#142234'], rim: '#c4d4e4',
      leaf: ['#1a2a40', '#2e4460', '#7c94b0', '#dce8f4'], bark: ['#1a1822', '#342c34', '#5c4840', '#946a50'],
      grass: ['#5c7090', '#8498b4', '#b0c0d4', '#dce6f0'], dirt: ['#6c6c80', '#8c8088', '#b09684', '#d4b08c', '#f0cc9c'],
      rock: ['#2c3850', '#4c5c78', '#8494ac', '#e0e8f2'], base: '#1c2840', snow: true,
    },
    cientifico: {
      sky: ['#0c0f2a', '#101a38', '#132946', '#163c52', '#1b525a', '#246c5e', '#368a60', '#58aa60', '#8cca62', '#c4e872'],
      cloud: ['#1c3a50', '#2c6660', '#64a868'], orb: '#eaffa8', halo: '#a8e860', sun: true, moon: '#c8f0b8',
      mountain: ['#1c1c44', '#28285a', '#3e3c74', '#5c7886'], hill: ['#1a2448', '#141a38'],
      pine: ['#14243e', '#0e182e', '#0a1020'], rim: '#2c5a4c',
      leaf: ['#0c1424', '#182a3c', '#28504c', '#4c8454'], bark: ['#140e20', '#2c1e34', '#503446', '#865648'],
      grass: ['#0c1420', '#162a2c', '#274636', '#4c7040'], dirt: ['#2a2234', '#463240', '#6c4844', '#986644', '#cc9450'],
      rock: ['#1a1c38', '#302f56', '#504e74', '#7c8488'], base: '#0a0e1e', hero: 'cientifico',
    },
  };
  const NAMES = Object.keys(PALETTES);

  const HERO = [
    '......oooooooo........',
    '.....ohhHHHhhho.......',
    '....ohhHHhhhhhho......',
    '....ohhhhhhhhhho......',
    '...ohhhhhssshhho......',
    '...ohhhsssssssho......',
    '...ohhssesssesso......',
    '...ohhssesssesso......',
    '...ohhssssssssSo......',
    '...ohhhsssSsssoo......',
    '....ohhhsssssSo.......',
    '...oorrhSSSSSo........',
    '..orrrrrrrrrroo.......',
    '..orlrrrrrrrrrroooo...',
    '.orrlrrrrrrrsssoBBBBo.',
    '.orrrrRRrrrrssbbbbbBo.',
    '.oRrrrrRRRrrrsbbwwbBo.',
    '.oRrrrrrrRRRssbbbbbBo.',
    '.oRRrrrrrrroosbbbbbo..',
    '.oRRrrrrrooNnnooooo...',
    'ooRRRrrroNnnnnnnnnoo..',
    'oRRRRrrooNnnnnnnnnnnoo',
    'oRRRRRooNNNnnnnnnnoooo',
    'oRRRRo.oNNNNNNNNNookko',
    '.oooo...ooooooooooooo.',
  ];
  const HERO_COLORS = { o: '#1c0e1e', h: '#6e3a26', H: '#96553a', s: '#f6c79c', S: '#d9966f', e: '#1c0e1e', r: '#a32a42', R: '#6b1b36', l: '#d14b52', b: '#3f86cf', B: '#275a9c', w: '#f3f3e6', n: '#3a3358', N: '#252040', k: '#120a16' };
  // El doctor Matraz: científico loco en su trono, con un libro y un brebaje sobre la cisterna.
  const DOCTOR = [
    '.................o....................',
    '..............ooosooo.................',
    '........ooo..osssllsso................',
    '.......ohhhoosssssslsso...............',
    '.......ohhhossssssssssso..............',
    '......ohhhhhssssyyyssyyyo.............',
    '..ooooohhhqqqqqywggyywggyo............',
    '.offffohhhhhsssygggyygggyo............',
    '..offoohHHHhSssygggyygggyo............',
    '..offoohHHHhSsssyyyssssso.............',
    '..offoohHHHhssssssssssSSo.............',
    '..ovvoohHHHhssshhhhhhhhhho............',
    '.ofvvvoohhhooshhhHHhhHhhho............',
    'ovfvvvvoooo..oHhhSSSSohhHoooooooooo...',
    '.ovvvvo......ooocSooo.oooorrrrrrrRRo..',
    '.ovvvvooooooocccccccoo..oRrrrrrrrRRo..',
    'ottttttttttCcccccccmcco.oRrrrrrrrRRo..',
    'oTTTTTTTTTTCccccccccmco.oRrryyyyrRRo..',
    '.oTTttttttCCcccccooooooooRrryRRyrRRo..',
    '.oTTttttttCCcccccccccccnnnnryyyyrRRo..',
    '.oTTttttkCCCcccccccccccnnnnrrrrrrRRo..',
    '.oTTtttttCCCcccccccccccNNNNrrrrrrRRo..',
    '.oTTtttttCCCcccCCCCCCCCcoRrrrrrrrRRo..',
    '.oTTtttttCCCvccooooooooooRrrrrrrrrro..',
    '.oTTtttttCCCcccccccccccoooooooooooo...',
    '.oTTtttttCCCccvcccccccssssssso........',
    '.oTTtttttCCCcccvccccccssssssso........',
    '.oTTtqqqqCCCccccccccssssssssso........',
    '..oooqqqqCCCcccccccSSSSSSsssso........',
    '.....ooooCCCCCCooooooooooSssso........',
    '....oTTTtCCCCCCtttttttttoSssso........',
    '.....oTTtttttttttttttttooSssso........',
    '.....oTTTTTTTTTTTTTTTTTooSsssoo.......',
    '......oTTTTTTTTTTTTTTTppPppppppo......',
    '.......ooTTTttttttTToopppppPpppo......',
    '.........oTTttttttoo.oPPPPPPPPPo......',
    '........ooTTttttttoo.oPPPPPPPPPo......',
    '.......oTTTTTTTTTTTTo.obbbbbbbbbo.....',
    '.......oTTTTTTTTTTTTo.oBBBBBBBBBo.....',
    '........oooooooooooo...ooooooooo......',
  ];
  const DOCTOR_COLORS = { o: '#1c0e1e', t: '#d6e2dc', T: '#93a9ae', q: '#8a5230', k: '#c9a040', f: '#cfeee0', v: '#8ee04a', s: '#e8a87c', S: '#b9734f', l: '#ffd9b0', p: '#4a5a78', P: '#303c58', b: '#5a3424', B: '#1c0e1e', c: '#f0dfa8', C: '#bfa06a', m: '#8a5230', h: '#e8792c', H: '#a8441c', y: '#e0b040', g: '#4fd0a0', w: '#f3fff0', r: '#7a3c9c', R: '#4c2468', n: '#d8485a', N: '#962c44' };
  // lids: colores que cambian al parpadear · still: fila desde la que el cuerpo no respira
  const HEROES = {
    lector: { rows: HERO, colors: HERO_COLORS, x: -58, still: 12, lids: { e: 's' } },
    cientifico: { rows: DOCTOR, colors: DOCTOR_COLORS, x: -69, still: 14, lids: { g: 's', w: 's' }, flask: [3, 7] },
  };
  const FIRE = ['#c9302a', '#ef6428', '#fb9a30', '#ffd052', '#fff3b0'];

  /* ---------- Ruido y lienzo de píxeles ---------- */
  const hash = (x, y, s = 0) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, s) => {
    const X = Math.floor(x), Y = Math.floor(y);
    let u = x - X, v = y - Y;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (hash(X, Y, s) * (1 - u) + hash(X + 1, Y, s) * u) * (1 - v) + (hash(X, Y + 1, s) * (1 - u) + hash(X + 1, Y + 1, s) * u) * v;
  };
  const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const rgb = {};
  const parse = c => rgb[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

  let canvas, ctx, back, image, W = 0, H = 0, scale = 1, g = {};
  let name = NAMES[0], seed = 1, timer = null, t = 1;

  function put(x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const c = parse(color), i = (y * W + x) * 4, d = image.data;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  // Escoge un tono de la rampa; v entre 0 y 1, con tramado en las transiciones.
  const tone = (ramp, v, x, y, soft = 1) =>
    ramp[clamp(Math.floor(v * (ramp.length - 1) + .5 + (dither(x, y) - .5) * soft), 0, ramp.length - 1)];

  /* ---------- Piezas del paisaje ---------- */
  function sky(p) {
    const { hy, sunX } = g, end = Math.ceil(hy + 30);
    for (let y = 0; y < end; y++) for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.hypot((x - sunX) / (W * .55 + 40), (y - hy) / (hy * .75)));
      let v = Math.pow(y / hy, 1.25) * .72 + glow * (p.sun ? .42 : .16) + (fbm(x / 46, y / 2.6, seed) - .5) * .16;
      let color = tone(p.sky, clamp(v, 0, 1), x, y, .9);
      const f = y / hy;
      if (f > .2 && f < .95) {
        const n = fbm(x / 24, y / 6.5, seed + 9), th = .6 + Math.abs(f - .62) * .26;
        if (n > th) {
          const lit = n - fbm(x / 24, (y - 2) / 6.5, seed + 9);
          color = p.cloud[lit < -.035 ? 2 : n > th + .07 || lit < 0 ? 1 : 0];
        }
      }
      put(x, y, color);
    }
    if (p.sun) for (let y = -11; y <= 11; y++) for (let x = -12; x <= 12; x++) {
      const d = Math.hypot(x, y * 1.08);
      if (d < 9.5) put(sunX + x, hy - 3 + y, p.orb);
      else if (d < 11.5 && dither(x, y) > .4) put(sunX + x, hy - 3 + y, p.halo);
    }
    if (p.moon) for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      if (Math.hypot(x, y) < 7 && Math.hypot(x - 3.4, y + 2) > 6.2) put(g.moonX + x, g.moonY + y, p.moon);
    }
  }

  function mountains(p) {
    const { hy, sunX, gy } = g;
    // Dos macizos que bajan hacia el sol y dejan ver el valle
    const peaks = [
      { x: W * (.3 + hash(1, seed) * .06), h: hy * .36 },
      { x: W * (.9 + hash(2, seed) * .06), h: hy * .46 },
      { x: W * (.71 + hash(3, seed) * .04), h: hy * .2 },
      { x: W * .03, h: hy * .22 },
    ].map(k => ({ ...k, w: Math.max(30, Math.abs(k.x - sunX) * .98) }));
    for (let x = 0; x < W; x++) {
      let top = hy + 5, peak = peaks[0];
      for (const k of peaks) {
        const y = hy + 5 - k.h * (1 - Math.abs(x - k.x) / k.w);
        if (y < top) { top = y; peak = k; }
      }
      top += (fbm(x / 7, seed, 21) - .5) * 9;
      const facing = Math.sign(sunX - peak.x) === Math.sign(x - peak.x);
      for (let y = Math.floor(top); y < gy; y++) {
        const d = y - top, dir = x < peak.x ? 1 : -1;
        const crease = noise((x + dir * d * .75) / 5, d / 16, seed + 30);
        let v = (facing ? .5 : .22) + (crease - .5) * .9 - d / (hy * .9);
        if (d < 1.5 && facing) v += .35;
        put(x, y, tone(p.mountain, clamp(v, 0, 1), x, y, .8));
      }
    }
  }

  // Loma con la silueta de un bosque lejano
  function hill(color, topAt, tooth) {
    for (let x = 0; x < W; x++) {
      const cell = Math.floor(x / 5), k = x - cell * 5;
      const top = topAt(x) - (2.5 - Math.abs(k - 2)) * (.4 + hash(cell, tooth) * 1.7);
      for (let y = Math.floor(top); y < g.gy + 8; y++) put(x, y, color);
    }
  }

  function lake(p) {
    const { hy, sunX, u } = g;
    for (let y = Math.floor(hy + 9 * u); y < hy + 30 * u; y++) for (let x = Math.floor(sunX - 24); x < sunX + W * .4; x++) {
      // Orilla irregular en lugar de un corte recto
      if (x < sunX + 14 - (y - hy - 9 * u) * 1.6 + noise(y / 2, 1, seed) * 12) continue;
      const near = 1 - Math.abs(x - sunX) / (W * .4);
      const v = .28 + near * .45 + (noise(x / 9, y * .9, seed + 5) - .5) * .5;
      put(x, y, tone(p.sky, clamp(v, 0, .95), x, y, .4));
    }
  }

  function pine(x, foot, h, color, rim) {
    const tier = Math.max(4, Math.round(h / 8)), toFire = x < g.fx ? 1 : -1;
    for (let j = 0; j < h; j++) {
      const k = (j % tier) / tier, y = foot - h + j;
      const w = Math.max(j < 3 ? 0 : 1, (j / h) * h * .27 * (.5 + .5 * k) + (hash(x, y, 7) - .5) * 2);
      for (let i = -Math.floor(w); i <= w; i++) {
        const edge = i * toFire > w - 2.5 - w * .25;
        put(x + i, y, rim && edge && k > .3 && hash(x + i, y, 8) > .45 ? rim : color);
      }
    }
    for (let j = 0; j < 3; j++) put(x, foot + j, color);
  }

  function forest(p) {
    const { gy, u } = g, side = x => Math.abs(x - W / 2) / (W / 2);
    for (let x = 0; x < W; x += 5) pine(x + Math.floor(hash(x, 1, seed) * 4), gy + 5, Math.round((13 + hash(x, 2, seed) * 14 + side(x) * 12) * u + 4), p.pine[0]);
    for (let x = 0; x < W; x += 10) {
      const s = side(x);
      if (s > .3) pine(x + Math.floor(hash(x, 3, seed) * 7), gy + 6, Math.round((18 + hash(x, 4, seed) * 18 + s * 20) * u + 4), p.pine[1], p.snow && p.rim);
    }
    const big = [[.985, 78], [.87, 58], [.13, 66], [.2, 46]];
    if (W > 300) big.push([.8, 44], [.29, 40], [.93, 50]);
    for (const [f, h] of big) pine(Math.round(W * f + hash(f * 100, 5, seed) * 6), gy + 8, Math.round(h * Math.max(u, .6)), p.pine[2], p.rim);
  }

  function ground(p) {
    const { gy, fx, fy } = g, rx = Math.min(W * .42, 118), ry = (H - gy) * .52;
    for (let x = 0; x < W; x++) {
      const top = gy + (noise(x / 9, 0, seed + 40) - .5) * 5;
      for (let y = Math.floor(top); y < H; y++) {
        const d = Math.hypot((x - fx + 14) / rx, (y - fy) / ry) + (fbm(x / 13, y / 4, seed + 41) - .5) * .5;
        const light = 1 - Math.hypot((x - fx) / (rx * 1.25), (y - fy) / (ry * 1.5));
        const fade = (y - gy) / (H - gy);
        let color;
        if (d < 1) color = tone(p.dirt, clamp(light * .95 + (noise(x / 7, y / 1.3, seed + 42) - .5) * .5, 0, 1), x, y, .5);
        else color = tone(p.grass, clamp(.12 + light * .55 + (fbm(x / 3, y / 2, seed + 43) - .5) * .8, 0, 1), x, y, .7);
        if (dither(x, y) < (fade - .72) * 3.4) color = p.base;
        put(x, y, color);
      }
    }
    // Matas: en el borde del claro y sueltas por la hierba
    for (let i = 0; i < W * 1.7; i++) {
      const x = Math.floor(hash(i, 1, seed + 50) * W), y = gy + Math.pow(hash(i, 2, seed + 50), 1.4) * (H - gy) * .85;
      if (Math.hypot((x - fx + 14) / rx, (y - fy) / ry) < 1.02) continue;
      const light = 1 - Math.abs(x - fx) / (W * .55), h = 2 + Math.floor(hash(i, 3) * 4), lean = hash(i, 4) > .5 ? 1 : -1;
      for (let j = 0; j < h; j++) put(x + (j > 2 ? lean : 0), y - j, p.grass[clamp(Math.floor(light * 2 + hash(i, 5) * 1.6 + j * .25), 0, 3)]);
    }
  }

  function rock(p, cx, cy, rx, ry) {
    const toFire = cx < g.fx ? 1 : -1;
    for (let y = -ry; y <= 1; y++) for (let x = -rx; x <= rx; x++) {
      const d = Math.pow(Math.abs(x) / rx, 2.4) + Math.pow(Math.abs(y) / ry, 2.2) + (noise((x + cx) / 4, y / 4, seed + 60) - .5) * .3;
      if (d > 1) continue;
      const crack = noise((x + cx) / 3.2, (y + x * .4) / 2.6, seed + 61);
      const v = .3 + (x * toFire / rx) * .3 + (-y / ry) * .4 + (crack - .5) * .75 - (y > -2 ? .35 : 0);
      put(cx + x, cy + y, d > .86 && x * toFire < 0 ? p.rock[0] : tone(p.rock, clamp(v, 0, 1), x, y, .35));
    }
  }

  function foliage(ramp, cx, cy, r, squash, light) {
    for (let y = -r; y <= r; y++) for (let x = -r * 1.4; x <= r * 1.4; x++) {
      const X = Math.round(cx + x), Y = Math.round(cy + y);
      const d = Math.hypot(x / 1.35, y / squash) / r + (noise(X / 3.4, Y / 2.6, 71) - .5) * .85;
      if (d > .86) continue;
      const v = noise(X / 2.6, Y / 1.9, 72) * .75 + (-y / r) * .16 + light * (x / r) * .2 - .04;
      put(X, Y, tone(ramp, clamp(v, 0, 1), X, Y, .3));
    }
  }

  function bigTree(p) {
    const { gy, hy } = g, s = clamp(Math.min(W / 210, H / 170), .62, 1.25);
    const foot = gy + 9, tx = Math.round(W > 300 ? W * .05 : 5), half = 6.5 * s;
    const bark = (x, y, k) => put(x, y, tone(p.bark, clamp(noise(x / 1.6, y / 9, 74) * .7 + k * .55 - .12, 0, 1), x, y, .4));
    for (let y = -2; y < foot; y++) {
      const flare = Math.pow(Math.max(0, 1 - (foot - y) / 16), 2) * 7 * s, w = half * (.75 + .25 * y / foot) + flare;
      const bend = Math.sin(y / 23) * 1.5;
      for (let x = -w; x <= w; x++) bark(tx + x + bend, y, Math.pow((x + w) / (2 * w), 2));
    }
    // Rama hacia la derecha, bajo la copa
    const by = hy * .92, len = 40 * s;
    for (let i = 0; i < len; i++) for (let k = 0; k < 4 * (1 - i / len) + 1; k++) bark(tx + half + i, by - i * .55 - Math.sin(i / 6) * 1.5 + k, k ? .2 : .8);
    // Copa
    const blobs = [[-4, -.02, 24], [22, .04, 22], [46, 0, 18], [62, .12, 11], [6, .28, 17], [34, .34, 15], [54, .42, 12], [18, .5, 13], [44, .62, 12], [64, .58, 8]];
    for (const [x, f, r] of blobs) foliage(p.leaf, tx + x * s, hy * f, r * s, .72, p.sun ? 1 : .4);
  }

  function campfire(p) {
    const { fx, fy } = g;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + i / 8 * Math.PI;
      rock({ rock: [p.rock[0], p.rock[1], p.rock[2], '#c07048'] }, Math.round(fx + Math.cos(a) * 14), Math.round(fy + Math.sin(a) * 3), 3, 3);
    }
    for (let i = -10; i <= 10; i++) for (let k = 0; k < 3; k++) {
      put(fx + i, fy - 1 + k + i * .16, k ? '#3a1a18' : '#7a3a20');
      put(fx + i, fy - 1 + k - i * .16, k ? '#2c1214' : '#93481f');
    }
  }

  function frontStones(p) {
    const { fx, fy } = g, ramp = { rock: [p.rock[0], p.rock[1], p.rock[2], '#d98a52'] };
    [-16, -10, -3, 4, 11, 17].forEach((x, i) => rock(ramp, fx + x, fy + (i === 0 || i === 5 ? 3 : 6), 4, 4));
  }

  function render() {
    const p = PALETTES[name];
    image = ctx.createImageData(W, H);
    g.hy = Math.round(H * .46);
    g.gy = Math.round(H - Math.max(32, H * .27));
    g.u = (g.gy - g.hy) / 52;
    g.sunX = Math.round(W * .58);
    g.fx = Math.round(W / 2 + 17);
    g.fy = Math.round(g.gy + (H - g.gy) * .42);
    g.moonX = Math.round(W * .91); g.moonY = Math.round(Math.max(H * .17, 60 / scale + 10));
    const { hy, gy, u, sunX } = g;

    sky(p);
    mountains(p);
    hill(p.hill[0], x => hy + 9 * u - 5 * fbm(x / 30, 3, seed) - 10 * u * smooth(Math.abs(x - sunX) / (W * .5) - .2), 11);
    lake(p);
    hill(p.hill[1], x => hy + 29 * u - 24 * u * smooth((sunX - x) / (W * .45)) - 20 * u * smooth((x - sunX - W * .16) / (W * .24)) - 6 * u * (fbm(x / 22, 5, seed) - .5), 12);
    forest(p);
    ground(p);
    bigTree(p);
    // Peñascos a los lados y piedras sueltas
    const k = Math.max(.7, Math.min(1.2, W / 260)), low = H - gy;
    rock(p, W - 6, gy + 7, Math.round(24 * k), Math.round(32 * k));
    rock(p, W - Math.round(30 * k), gy + 9, Math.round(12 * k), Math.round(17 * k));
    rock(p, W - Math.round(9 * k), Math.round(gy + low * .42), Math.round(14 * k), Math.round(10 * k));
    rock(p, Math.round(W > 300 ? W * .05 + 22 : 28 * k), gy + 9, Math.round(13 * k), Math.round(15 * k));
    rock(p, Math.round(W * .17), Math.round(gy + low * .52), Math.round(13 * k), Math.round(9 * k));
    rock(p, Math.round(W * .3), Math.round(gy + low * .78), Math.round(10 * k), Math.round(7 * k));
    rock(p, Math.round(W * .76), Math.round(gy + low * .5), 8, 6);
    // Arbustos oscuros que enmarcan la escena
    const bush = [p.base, p.grass[0], p.grass[1], p.grass[2]];
    for (let i = 0; i < 7; i++) {
      foliage(bush, i * 7 * k, H - 4 - (6 - i) * 2.6, 11 * k, .8, .5);
      foliage(bush, W - i * 7 * k, H - 3 - (6 - i) * 2, 10 * k, .8, -.5);
    }
    campfire(p);
    back.width = W; back.height = H;
    back.getContext('2d').putImageData(image, 0, 0);
    // Las piedras de delante van en su propia capa, por encima del fuego.
    image = ctx.createImageData(W, H);
    frontStones(p);
    g.front = document.createElement('canvas');
    g.front.width = W; g.front.height = H;
    g.front.getContext('2d').putImageData(image, 0, 0);
    document.body.style.backgroundColor = p.base;
  }

  /* ---------- Animación ---------- */
  const dot = (x, y, color, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function flames() {
    const { fx, fy } = g, tall = 27 + Math.sin(t * .9) * 2;
    for (let y = 0; y < tall + 3; y++) {
      const f = y / tall, sway = Math.sin(t * .8 + y * .28) * 2.2 * f;
      const w = 10.5 * Math.pow(Math.max(0, 1 - f), .8) * (.75 + .5 * Math.sin(Math.min(1, f * 3 + .35) * 1.6));
      for (let x = -13; x <= 13; x++) {
        const lick = (noise((x + 40) / 2.6, (y + t * 3.4) / 4.5, 90) - .45) * (4 + 7 * f);
        const r = w + lick - Math.abs(x - sway);
        if (r < 0) continue;
        dot(fx + x, fy + 1 - y, FIRE[clamp(Math.floor(r / 2.1 + (1 - f) * .9), 0, 4)]);
      }
    }
    for (let i = 0; i < 8; i++) {
      const life = (t * 1.3 + i * 13) % 74, x = fx + Math.sin(life * .13 + i * 2) * (4 + life * .12);
      if (life > 14) dot(x, fy - 14 - life, life > 52 ? FIRE[0] : life > 34 ? FIRE[1] : FIRE[2], life < 40 && i % 3 === 0 ? 2 : 1, life < 40 && i % 3 === 0 ? 2 : 1);
    }
  }

  function draw() {
    const p = PALETTES[name], { fx, fy, hy, sunX, u } = g;
    ctx.drawImage(back, 0, 0);
    if (name !== 'alba') for (let i = 0; i < W * H / 900; i++) {
      const x = Math.floor(hash(i, 80) * W), y = Math.floor(Math.pow(hash(i, 81), 1.5) * hy * .62);
      // El árbol tapa las estrellas de su esquina
      if (x < W * .36 && W < 300 || x < W * .05 + 90 || Math.sin(t * .22 + i * 2.3) < -.55) continue;
      dot(x, y, p.cloud[2]);
      if (i % 9 === 0) { ctx.globalAlpha = .45; dot(x - 1, y, p.moon, 3); dot(x, y - 1, p.moon, 1, 3); ctx.globalAlpha = 1; }
    }
    // Destellos en el lago
    for (let i = 0; i < 7; i++) {
      if ((t + i * 5) % 16 < 9) continue;
      ctx.globalAlpha = .5;
      dot(sunX + hash(i, 84) * W * .13, hy + (12 + hash(i, 85) * 9) * u, p.halo, 3 + i % 3);
      ctx.globalAlpha = 1;
    }
    // La luz del fuego tiembla sobre el suelo
    const pulse = Math.sin(t * .7) + Math.sin(t * 1.9) * .5;
    [[52, 10], [34, 7]].forEach(([rx, ry]) => {
      ctx.fillStyle = `rgba(255,170,70,${.07 + pulse * .015})`;
      for (let y = -ry; y <= ry; y++) {
        const w = Math.round((rx + pulse * 2) * Math.sqrt(1 - (y * y) / (ry * ry)));
        ctx.fillRect(fx - w, fy + 3 + y, w * 2, 1);
      }
    });
    flames();
    ctx.drawImage(g.front, 0, 0);

    // Lector: sombra, respiración y parpadeo
    const hero = HEROES[p.hero || 'lector'], hx = fx + hero.x, top = fy + 7 - hero.rows.length, breath = t % 24 < 12 ? 0 : 1, blink = t % 34 === 0;
    ctx.fillStyle = 'rgba(10,5,20,.45)';
    ctx.fillRect(hx - 1, fy + 6, hero.rows[0].length + 2, 2);
    hero.rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      if (blink) c = hero.lids[c] || c;
      // El matraz se apoya en la cisterna: no sube y baja con la cabeza
      const moves = j < hero.still && !(hero.flask && i < 7);
      dot(hx + i, top + j + (moves ? breath : 0), hero.colors[c]);
    }));
    // Burbujas del brebaje
    if (hero.flask) for (let i = 0; i < 4; i++) {
      const life = (t + i * 9) % 36, size = life < 20 && i % 2 ? 2 : 1;
      ctx.globalAlpha = 1 - life / 40;
      dot(hx + hero.flask[0] + Math.sin(life * .3 + i * 2) * 2, top + hero.flask[1] - life * .8, i % 2 ? '#8ee04a' : '#d4ff8a', size, size);
      ctx.globalAlpha = 1;
    }

    if (p.snow) for (let i = 0; i < W * H / 420; i++) {
      dot((hash(i, 86) * W + Math.sin(t * .08 + i) * 6 + W) % W, (hash(i, 87) * H + t * (.6 + i % 3 * .5)) % H, i % 4 ? '#c8d6e6' : '#ffffff');
    }
  }

  return {
    NAMES,
    init(element) {
      canvas = element;
      ctx = canvas.getContext('2d');
      back = document.createElement('canvas');
      const still = matchMedia('(prefers-reduced-motion: reduce)');
      timer ||= setInterval(() => { if (W && !document.hidden && !still.matches && !canvas.hidden) { t++; draw(); } }, 120);
    },
    // Tamaño en píxeles de pantalla; el dibujo usa píxeles de 2, 3, 4… de lado.
    fit(width, height) {
      const next = Math.max(2, Math.round(Math.min(height / 165, width / 190)));
      const w = Math.ceil(width / next), h = Math.max(60, Math.ceil(height / next));
      if (w === W && h === H && next === scale) return;
      W = w; H = h; scale = next;
      canvas.width = W; canvas.height = H;
      canvas.style.width = W * scale + 'px';
      canvas.style.height = H * scale + 'px';
      render();
      draw();
    },
    set(nextName, nextSeed = 1) {
      const n = PALETTES[nextName] ? nextName : NAMES[0];
      if (n === name && nextSeed === seed) return;
      name = n; seed = nextSeed;
      if (W) { render(); draw(); }
    },
  };
})();

/* El caballero de la catedral. Mide más del doble que los demás y no se dibuja con letras: cada pieza es un volumen
   iluminado desde la hoguera (a la derecha) y reducido a una rampa corta de color. Solo el yelmo va píxel a píxel.
   POSES dice dónde está cada parte en cada paso; draw la pinta. Coordenadas propias: suelo en y = 76, hoguera en x = 102. */
import { ease, mix } from './characters.js';

const W = 128, H = 96, SX = 10, SY = 12; // mesa de build.js y dónde cae en ella el origen del dibujo

const ST = ['#0b0b11', '#191b23', '#2d3039', '#494d57', '#70747a', '#a3a29c', '#e6dcc4'];
const RU = ['#110a0b', '#25120f', '#40201a', '#653223', '#91502e', '#c77f45'];
const BO = ['#2a2019', '#54432f', '#85704d', '#b79c6c', '#e0c993', '#f9ebc0'];
const GO = ['#241408', '#53300f', '#8a5a1c', '#c58d32', '#f3cd6c'];
const RO = ['#120f14', '#1f1b21', '#312c32', '#4a4042', '#6d5a4b', '#94754f'];
const INK = '#08060b';
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y; return (hash(X, Y) * (1 - u) + hash(X + 1, Y) * u) * (1 - v) + (hash(X, Y + 1) * (1 - u) + hash(X + 1, Y + 1) * u) * v; };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const capsule = (ax, ay, ra, bx, by, rb) => (x, y) => {
  const dx = bx - ax, dy = by - ay, k = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k) - (ra + (rb - ra) * k);
};
const poly = pts => (x, y) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[j], dx = bx - ax, dy = by - ay;
    const k = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    d = Math.min(d, Math.hypot(x - ax - dx * k, y - ay - dy * k));
    if ((ay > y) !== (by > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
  }
  return inside ? -d : d;
};

const RD = ['#10060a', '#260a10', '#480f16', '#78181d', '#a92a26', '#d9553b'];
const BK = ['#08070b', '#110f14', '#1c181d', '#2b2427', '#43373a', '#6a544a'];
const SILVER = '#c9bba8';

/* p: by alza el torso · hx, hy mueven la cabeza · glow aviva la luz · near, far: [codo, mano]
   sheet: pergamino abierto {x, y, line} o enrollado (null) · tilt inclina la espada hacia él · glint: brillo en la hoja
   stone: piedra de afilar · stick: rama [x, y, ángulo] · sparks: chispas [[x, y, color]] · breath: vaho */
function draw(p) {
  const px = new Array(W * H).fill(null);
  let ox = SX, oy = SY;
  const shift = (x, y, paint) => { ox += x; oy += y; paint(); ox -= x; oy -= y; };
  const get = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : px[y * W + x];
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const set = (x, y, c) => put(Math.round(x) + ox, Math.round(y) + oy, c);
  const line = (x0, y0, x1, y1, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };

  // round: anchura del bisel · lit: exposición · bump: relieve
  function part(sdf, ramp, { round = 4, lit = 1, bump, ink = true } = {}) {
    const hgt = (x, y) => { const k = cl(-sdf(x, y) / round); return Math.sqrt(1 - (1 - k) ** 2) * round + (bump ? bump(x, y) : 0); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = X - ox, y = Y - oy, d = sdf(x, y);
      if (d > 0) { if (ink && d < .95 && get(X, Y)) put(X, Y, INK); continue; }
      const nx = hgt(x - .7, y) - hgt(x + .7, y), ny = hgt(x, y - .7) - hgt(x, y + .7), l = Math.hypot(nx, ny, 1.4);
      const fire = Math.max(0, (nx * .84 + ny * .1 + 1.4 * .36) / l), top = Math.max(0, (-ny * .8 - nx * .2 + .3) / l);
      const near = (.5 + .55 * x / 70) * (p.glow ? 1.1 : 1);
      const v = Math.pow((.03 + fire * .92 * near + top * .2) * lit, .86) * 1.08;
      put(X, Y, ramp[cl(Math.floor(v * ramp.length), 0, ramp.length - 1)]);
    }
  }
  const trim = (pts, bright = true) => { // ribete almenado: una línea y un diente cada tres píxeles
    for (let q = 0; q < pts.length - 1; q++) {
      const [ax, ay] = pts[q], [bx, by] = pts[q + 1], n = Math.round(Math.abs(bx - ax));
      for (let k = 0; k <= n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n), c = x > 40 && bright ? SILVER : '#8d8078'; set(x, y, c); if (x % 3 === 0) set(x, y - 1, c); }
    }
  };

  /* --- Asiento: capitel caído --- */
  part(poly([[12, 60], [35, 59], [37, 63], [34, 65], [36, 77], [11, 77], [13, 65], [10, 63]]), RO, { round: 3, lit: .8, bump: (x, y) => noise(x / 3, y / 3) * 1.6 });
  line(12, 65, 35, 65, INK);


  /* --- Faldón por detrás, sobre la piedra --- */
  part(poly([[22, 50], [32, 52], [34, 66], [31, 71], [28, 68], [24, 73], [20, 70], [17, 72], [16, 63]]), BK, { round: 4, lit: 1.1, bump: x => Math.sin(x * 1.3) * .6 });

  /* --- Pierna lejana --- */
  part(capsule(36, 57, 4.6, 55, 57, 4), ST, { lit: .6, round: 3 });
  part(capsule(56, 58, 3.6, 59, 72, 2.7), ST, { lit: .62, round: 3 });
  part(poly([[56, 71], [61, 71], [67, 74.6], [69, 77], [55, 77]]), ST, { lit: .62, round: 3 });
  line(57, 74, 63, 74, INK);

  /* --- Espada de guarda curva. La punta no se mueve del suelo --- */
  const drawSword = () => {
    const c = Math.cos(p.tilt), n = Math.sin(p.tilt), R = (x, y) => [73.6 + (x - 73.6) * c + (y - 76) * n, 76 - (x - 73.6) * n + (y - 76) * c];
    const turned = pts => poly(pts.map(q => R(...q)));
    part(turned([[72, 34], [75.4, 34], [75, 77], [72.6, 77]]), ST, { round: 1.8, lit: .86, ink: false });
    line(...R(73, 37), ...R(73, 62), ST[1]);
    if (p.glint) for (let q = 0; q < 4; q++) { const [x, y] = R(74, 38 + p.glint * 9 + q); set(x, y, '#fffaf0'); if (q === 1) { set(x - 1, y, ST[6]); set(x + 1, y, ST[6]); } }
    for (let q = -7; q <= 7; q++) { const y = 33 + (q * q) / 22; set(...R(73.6 + q, y + 1), Math.abs(q) > 5 ? ST[2] : ST[1]); set(...R(73.6 + q, y), q > 2 ? ST[5] : ST[3]); }
    part(turned([[71.6, 31], [76, 31], [75, 36], [73.6, 38], [72.4, 36]]), ST, { round: 1.6, lit: .9 });
    part(capsule(...R(73.6, 30), 1.4, ...R(73.6, 21), 1.1), BK, { round: 1.4, lit: 1.5, ink: false });
    for (const y of [23, 26, 29]) line(...R(72.6, y), ...R(75, y), ST[4]);
    part(turned([[71.8, 19], [73.6, 15.4], [75.6, 19], [73.6, 21]]), ST, { round: 1.6, lit: 1.2 });
    part(poly([[69, 77], [71, 74], [76, 73.4], [79, 77]]), RO, { round: 2, lit: .9 });
  };
  drawSword();

  /* --- Brazo lejano: hombrera, malla y guantelete --- */
  const [fe, fh] = p.far;
  shift(0, p.by, () => {
    part(capsule(46, 37, 3.4, ...fe, 2.8), BK, { round: 3, lit: 1.1, bump: (x, y) => ((x + y) & 1) * .5 });
    part(capsule(...fe, 2.8, ...fh, 2.2), ST, { round: 3, lit: .9 });
    part(capsule(...fh, 2.3, fh[0] + 1, fh[1], 2.2), ST, { round: 2.2, lit: 1 });
  });
  shift(0, p.by, () => {
  part(poly([[41, 31], [46, 29.5], [51, 33], [52, 39], [47, 41], [42, 38]]), ST, { round: 4, lit: .85 });
  line(44, 36.5, 51.5, 35.5, INK);
  });

  /* --- Torso: malla oscura y sobreveste roja --- */
  shift(0, p.by, () => {
  part(poly([[24, 33], [33, 28], [42, 28], [48, 33], [48, 44], [46, 53], [26, 54], [23, 44]]), BK, { round: 6, lit: 1 });
  part(poly([[28, 30], [33, 28], [42, 28], [46.5, 32], [46.6, 42], [45, 53], [27, 54], [26, 42]]), RD, { round: 9, lit: 1.1, bump: (x, y) => Math.sin(x * .8 + y * .12) * .3 });
  // correa del cuello con hebilla
  line(30, 32, 44, 31, '#1e100e'); line(30, 33, 44, 32, '#4a2a1c'); set(39, 32, SILVER); set(40, 31, SILVER); set(40, 32, '#8d8078');
  // escudo negro con una bestia rampante de plata
  part(poly([[34.4, 34.6], [43.2, 34.2], [43.2, 39.6], [41.6, 43], [38.8, 45.6], [36, 43.4], [34.4, 40]]), BK, { round: 1.6, lit: .75 });
  ['.##..', '.#.#.', '###.#', '.###.', '..###', '.#.#.', '.#..#'].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') set(36.6 + x, 36 + y, x > 1 ? '#e4d9c6' : '#a9a199'); }));

  });

  /* --- Faldón: paño negro debajo, pierna y paño rojo encima --- */
  part(poly([[27, 54], [45, 53], [52, 57], [50, 68], [47, 71], [44, 70], [41, 71], [37, 71], [33, 72], [29, 67]]), BK, { round: 4, lit: 1.15, bump: (x, y) => Math.sin(x * 1.15 - y * .1) * .6 });
  trim([[30, 69], [33, 71], [37, 70], [41, 70], [45, 69]], false);
  part(capsule(50, 60, 3.8, 48.6, 71, 3.1), ST, { round: 4, lit: 1.1 });
  part(poly([[45, 70], [52, 70], [59, 74], [60, 77], [44, 77]]), ST, { round: 3, lit: 1.05 });
  line(46, 73, 53, 73, INK); line(46, 67, 52, 67, INK); line(48, 75, 57, 75, ST[1]);
  part(poly([[25, 53], [45, 52], [52, 54.5], [53, 58], [47, 60.5], [41, 63], [35, 68], [29, 64], [25, 59]]), RD, { round: 5, lit: 1.12, bump: (x, y) => Math.sin(x * .7 + y * .55) * .5 });
  trim([[29, 64], [35, 68], [41, 63], [47, 60.5], [53, 58]]);
  // escudetes negros junto al ribete
  for (const [x, y] of [[36, 62], [42, 58.6], [47.6, 56.4]]) { for (let k = 0; k < 3; k++) line(x, y + k, x + 2 - (k === 2 ? 1 : 0), y + k, BK[1]); set(x + 1, y + 3, SILVER); set(x - 1, y + 1, '#8d8078'); set(x + 3, y + 1, SILVER); }
  part(poly([[48, 53], [54, 53.4], [56, 57], [54, 61], [50, 62], [47.4, 58]]), ST, { round: 3, lit: 1.15 }); // rodillera
  line(49, 57.4, 55, 57.2, INK); set(53, 55, ST[6]);

  /* --- Cinturones y bolsa --- */
  line(26, 50, 44, 49, '#5b3220'); line(26, 51, 44, 50, '#2a1511'); line(26, 53, 44, 52, '#74432a'); line(26, 54, 44, 53, '#2a1511');
  for (const [x, y] of [[38, 49], [36, 52]]) { set(x, y, SILVER); set(x + 1, y, '#8d8078'); set(x, y + 1, '#8d8078'); }
  part(poly([[23, 51], [29, 51], [30, 57], [27, 59], [23, 58]]), RU, { round: 2, lit: 1 });
  line(24, 54, 29, 54, INK); set(27, 55, GO[3]);

  /* --- Pergamino, abierto o enrollado en el regazo --- */
  if (p.sheet) shift(p.sheet.x, p.sheet.y, () => {
    part(poly([[51, 35], [62, 32], [63, 45], [62, 52], [59, 56], [54, 57], [52, 47]]), BO, { round: 1.6, lit: 1.7, bump: (x, y) => Math.sin(y * .4) * 1.1 });
    for (let q = 0; q < 6; q++) { const y = 38 + q * 2.6; line(55, y + .6, 55 + 3 + hash(q + p.sheet.line, 2) * 2.6, y - .2, BO[1]); }
    part(capsule(51, 35, 1.5, 63, 32, 1.5), BO, { round: 1.6, lit: 1.1 });
    part(capsule(54, 57, 1.4, 60, 56, 1.4), BO, { round: 1.5 });
  });
  else {
    part(capsule(38, 53.4, 2, 52, 51.6, 2), BO, { round: 2, lit: 1.15 });
    line(45, 50.6, 45.6, 54.4, RD[4]); line(46, 50.6, 46.6, 54.4, RD[2]);
  }

  /* --- Yelmo --- */
  shift(p.hx * .5, p.by + p.hy * .5, () => part(capsule(34.6, 27.4, 4, 40, 26.8, 3.4), BK, { round: 3.4, lit: 1 }));
  // Cúpula redonda y visera en forma de hoja. 0-6: tono de acero · T reborde · W arista · K hueco
  shift(p.hx, p.by + p.hy, () => ['....12332.....',
    '..12233432....',
    '.112233443T...',
    '.11223343T4W..',
    '01122333T34W3.',
    '0112233T345W34',
    '011223T3455W34',
    '01122TKK455W35',
    '0112T44KK45W35',
    '011T44444KKWK5',
    '011T4334444W35',
    '0112T33434452.',
    '00112T3434524.',
    '.0011T2K3K524.',
    '..0011T2K352..',
    '...001T3K342..',
    '......0T342...',
    '.......0T4....',
    '........0.....'
  ].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') set(31 + x, 10 + y, c === 'K' ? INK : ST[c === 'T' ? 5 : c === 'W' ? 6 : +c]); })));

  /* --- Brazo cercano: malla, codal y guantelete --- */
  shift(0, p.by, () => {
    const [[ex, ey], [mx, my]] = p.near, len = Math.hypot(mx - ex, my - ey) || 1, ux = (mx - ex) / len, uy = (my - ey) / len;
    const on = (d, w = 0) => [ex + ux * d - uy * w, ey + uy * d + ux * w]; // punto a lo largo del antebrazo
    part(capsule(23.6, 40, 3.8, ex, ey - 1.6, 3.2), BK, { round: 3, lit: 1.2, bump: (x, y) => ((x + y) & 1) * .5 });
    part(capsule(...on(1.6), 3.4, ...on(len - 5), 2.6), ST, { round: 3.4, lit: 1.12 });
    for (const d of [len - 11, len - 8]) line(...on(d, -2.4), ...on(d, 2.4), INK);
    line(...on(5.5, -1), ...on(len - 13, -1), ST[5]);
    part(capsule(ex, ey, 3.6, ex + .1, ey, 3.6), ST, { round: 3, lit: 1.1 }); // codal
    set(ex, ey, INK); set(ex + 1, ey - 1, ST[5]); set(ex + 1, ey, ST[1]);
    part(capsule(...on(len - 3), 2.6, ...on(len + 1.6), 2.1), ST, { round: 2.4, lit: .95 });
    for (const q of [-1.8, .2, 2.2]) line(...on(len + 2.4, q), ...on(len + 5, q), q > 2 ? ST[2] : ST[4]);
    if (p.stone) { const [x, y] = on(len + 4); for (let q = 0; q < 3; q++) line(x - 1, y + q - 1, x + 3, y + q - 1, q ? '#5a5148' : '#94836e'); }
  });

  /* --- Hombrera grande en láminas --- */
  shift(0, p.by, () => {
  [[[18, 41], [28, 40.6], [28.4, 44], [24, 46.6], [18.6, 45]], [[17, 37.4], [29, 36.6], [29.6, 40.8], [24, 43], [17.4, 42]], [[16.6, 33.6], [29.8, 32.6], [30.6, 37], [24, 39.6], [16.4, 38.6]]]
    .forEach(pts => { part(poly(pts), ST, { round: 3, lit: 1.18 }); set(19, pts[0][1] + 2, ST[4]); set(27, pts[0][1] + 2, ST[6]); });
  part(poly([[17.4, 35.4], [18.6, 30], [22.6, 26.4], [28, 26.2], [31, 29.6], [31.4, 34], [25, 36.4]]), ST, { round: 5, lit: 1.24 });
  line(18, 34.4, 31, 33, ST[1]); line(21, 29.4, 29, 28.6, ST[5]); line(24, 31.6, 30, 31, ST[2]);
  part(poly([[27, 24.6], [31.6, 23.6], [33, 27.6], [31.6, 30], [28.6, 29]]), ST, { round: 2, lit: 1.1 }); // guardacuello

  });

  /* --- Contraluz frío en la espalda --- */
  const edge = [];
  for (let y = 0; y < 70 + SY; y++) for (let x = 0; x < 62 + SX; x++) if (get(x, y) && !get(x - 1, y) && !get(x - 1, y - 1) && hash(x - SX, y - SY) > .2) edge.push([x, y]);
  for (const [x, y] of edge) put(x, y, y < 47 + SY ? '#5f6472' : '#363641');

  /* --- Lo que va suelto --- */
  if (p.stick) { const [x, y, a] = p.stick; for (let i = -5; i <= 5; i++) { const X = x + Math.cos(a) * i, Y = y + Math.sin(a) * i; set(X, Y + 1, '#2c1711'); set(X, Y, i < -2 ? '#5a321f' : '#8a5230'); } }
  for (const [x, y, c] of p.sparks || []) set(x, y, c);

  // La sombra y el vaho son translúcidos: van aparte, solo donde no hay dibujo
  const data = Buffer.alloc(W * H * 4);
  const veil = (x, y, rgb, a) => { x = Math.round(x) + SX; y = Math.round(y) + SY; if (x >= 0 && y >= 0 && x < W && y < H && !get(x, y)) data.set([...rgb, Math.round(a * 255)], (y * W + x) * 4); };
  for (let x = 9; x < 82; x++) for (let y = 75; y < 79; y++) if (Math.abs(x - 45) < 38 - (y - 75) * 3) veil(x, y, [8, 5, 12], .5);
  if (p.breath) for (let i = 0; i < 5; i++) veil(46 + p.hx + p.breath * 1.4 + i % 3, 26 + p.hy - p.breath * .8 - i, [190, 190, 200], Math.max(0, .34 - p.breath * .04));
  px.forEach((c, i) => { if (c) data.set([1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)).concat(255), i * 4); });
  return data;
}

/* ---------- Poses ---------- */
const READ = { by: 0, hx: 0, hy: 0, glow: 0, near: [[24.4, 51.6], [47, 49]], far: [[51, 44], [53, 44]], sheet: { x: 0, y: 0, line: 0 }, tilt: 0 };
const REST = { ...READ, near: [[23.4, 51.6], [41, 52]], far: [[50, 45], [52, 52]], sheet: null }; // la otra mano, en la rodilla
const point = (a, b, k) => a.map((v, i) => Math.round(mix(v, b[i], k) * 2) / 2);
const arm = (a, b, k) => [point(a[0], b[0], k), point(a[1], b[1], k)];
const flicker = t => [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1][Math.floor(t / 2) % 12]; // la llama sobre el acero
const breathe = t => t % 36 < 18 ? 0 : -1;
const EMBER = ['#ffd98a', '#f58a32', '#c9402a'];

const POSES = {
  leer: t => ({ ...READ, by: breathe(t), hy: t % 36 > 19 && t % 36 < 34 ? 1 : 0, glow: flicker(t), glint: t > 40 && t < 45 ? t - 40 : 0 }),
  // La mano baja por el pergamino y el texto corre
  pagina(f) {
    const k = Math.sin(f / 6 * Math.PI);
    return { ...READ, near: arm(READ.near, [[24.4, 52], [47, 54]], k), sheet: { x: 0, y: 0, line: f > 1 ? f + 2 : 0 }, hy: f > 1 && f < 5 ? 1 : 0 };
  },
  // Celebra con sobriedad: puño al escudo, inclina la cabeza y suben pavesas
  celebrar(f) {
    const k = ease(Math.min(f / 5, (26 - f) / 5)), sparks = [];
    for (let i = 0; i < 14; i++) {
      const life = f * 2.2 - i * 2.6;
      if (life > 0 && life < 34 && f < 25) sparks.push([14 + hash(i, 40) * 56 + Math.sin(life * .3 + i) * 2, 62 - life * 1.7, EMBER[Math.min(2, Math.floor(life / 12))]]);
    }
    return { ...REST, near: arm(REST.near, [[24, 52], [36, 43]], k), hy: Math.round(2 * k), hx: k > .6 ? 1 : 0, glow: f % 4 < 2 ? 1 : 0, glint: f > 8 && f < 13 ? f - 8 : 0, sparks };
  },
  // Inclina la espada hacia sí y la afila con la piedra
  objeto(f) {
    const reach = ease(Math.min(f / 5, (40 - f) / 5)), k = ease(Math.min((f - 5) / 5, (35 - f) / 5)), tilt = Math.round(k * 7) / 7 * .3;
    // La mano lejana sigue la empuñadura mientras la espada gira sobre la punta
    const grip = [73.6 - 50 * Math.sin(tilt) - 1, 76 - 50 * Math.cos(tilt)], work = k > .95;
    const s = work ? (f % 6 < 3 ? f % 6 / 2 : (5 - f % 6) / 2) : 0, sparks = [];
    if (work) for (let i = 0; i < 4; i++) if (hash(f, i) > .35) sparks.push([63 + s * 3 + hash(f, i + 9) * 7, 46 + s * 9 + hash(f, i + 20) * 5, EMBER[i % 3]]);
    return { ...REST, far: arm(REST.far, [[56, 38], grip], reach), near: arm(REST.near, [[33, 51], [55 + s * 3, 44 + s * 9]], k), tilt, stone: k > .3, hy: work ? 1 : 0, hx: work ? 1 : 0, glow: flicker(f), sparks };
  },
  // Toma una rama del suelo, coge impulso y la echa al fuego
  fuego(f) {
    const low = [[52, 47], [58, 60]], back = [[52, 40], [52, 29]], cast = [[55, 38], [65, 36]];
    const a = f < 6 ? arm(REST.far, low, ease(f / 5)) : f < 11 ? arm(low, back, ease((f - 5) / 5)) : f < 26 ? arm(back, cast, ease((f - 10) / 2)) : arm(cast, REST.far, ease((f - 26) / 7));
    const [x, y] = a[1], k = (f - 11) / 7;
    const stick = f < 5 ? [62, 73, .1] : f < 12 ? [x + 3, y - 1, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(68, 102, k), mix(34, 66, k) - Math.sin(k * Math.PI) * 16, k * 7] : null;
    return { ...REST, far: a, stick, hx: f > 10 && f < 24 ? 1 : 0, hy: f > 2 && f < 8 ? 2 : 0, glow: f > 18 && f < 30 ? 1 : 0 };
  },
  // Baja el pergamino, se yergue y mira al eclipse
  estirar(f) {
    const k = ease(Math.min(f / 6, (30 - f) / 6)), d = Math.round(k * 5);
    return { ...READ, by: -Math.round(k * 2), hy: -Math.round(k), hx: k > .5 ? 1 : 0, near: arm(READ.near, [[24.4, 52.6], [47, 54]], k), far: arm(READ.far, [[51, 47], [53, 50]], k), sheet: { x: 0, y: d, line: 0 }, breath: f > 11 && f < 20 ? f - 11 : 0 };
  },
  despertar: f => ({ ...READ, by: f < 3 ? -2 : f < 6 ? -1 : 0, hy: f < 4 ? -1 : 0, glow: f < 5 ? 1 : 0 }),
  // Cabecea y se queda dormido, con la barbilla en el pecho
  dormir(f) {
    const deep = f >= 24, nod = deep ? 3 : f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0;
    const down = deep ? 3 : 0;
    return { ...READ, by: deep ? breathe(f) : 0, hy: nod, hx: nod > 1 ? 1 : 0, near: arm(READ.near, [[24.4, 52.4], [47, 52]], down / 3), far: arm(READ.far, [[51, 46], [53, 47]], down / 3), sheet: { x: 0, y: down, line: 0 }, glow: flicker(f), breath: deep && f % 36 < 9 ? f % 36 : 0 };
  },
};

const drawn = new Map();
export const knight = {
  origin: { x: SX + 44, y: SY + 76 },    // la hoguera queda 58 píxeles a la derecha, como con los demás
  portrait: { x: SX + 16, y: SY + 5 },   // busto
  table(pose, f) {
    const p = POSES[pose](f), key = JSON.stringify(p);
    if (!drawn.has(key)) drawn.set(key, draw(p));
    return drawn.get(key);
  },
};

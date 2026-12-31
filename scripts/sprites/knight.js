/* El caballero de la catedral. Arrodillado, con el yelmo en el suelo; este y la cara van píxel a píxel.
   POSES dice dónde está cada parte en cada paso; draw la pinta. */
import { EMBER, INK, RAMPS, arm, breathe, capsule, createTable, ease, figure, flicker, hash, mix, poly, rising } from './engine.js';

const { steel: ST, leather: RU, page: BO, gold: GO, rock: RO, red: RD, black: BK, skin: SK } = RAMPS;
const SILVER = '#c9bba8';
// Cúpula redonda y visera en forma de hoja. 0-6: tono de acero · T reborde · W arista · K hueco
const HELM = ['....12332.....',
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
  ];
// Melena larga y barba trenzada. h, j, J, G: pelo · 1-5: piel · b, B, L: barba · o: anillas de la trenza
const SKIN = { 1: SK[1], 2: SK[2], 3: SK[3], 4: SK[4], 5: SK[5], h: '#170e0b', j: '#33211a', J: '#553823', G: '#7c5632', b: '#4a2f1b', B: '#8a6236', L: '#c39a5c', o: SILVER, k: INK, w: '#e9dcc0' };
const FACE = [
  '......jjJJJJ.......',
  '....hjjJJGGJJJ.....',
  '...hjjJJGJJJGGJ....',
  '..hjjJJGJjjjjJGJ...',
  '..hjjJGjj2333jJJ...',
  '.hhjJJj2233444j....',
  '.hjjJjhhhh3hhhh....',
  '.hjjJj12wk34wk4....',
  '.hjjJj1223344455...',
  '.hjjJhb223344555...',
  'hhjjJhbBBLLBLLL....',
  'hjjJjhbBLLBBBLLL...',
  'hjjJjbbBLkkkkBLL...',
  'hjjJjbBBLB33BBLL...',
  'hjjJhbBLBBLBBLBL...',
  'hjJjhbBLBBLBBLB....',
  'hjJjhbbBLBBLBBL....',
  'hhjjh.bBLBBLBLB....',
  '.hjh..bbBLBBLB.....',
  '.hh....bBLBLB......',
  '.......ooooo.......',
  '.......bBLLB.......',
  '........bLB........',
  '........bB.........',
];
// Lo que cambia al parpadear y al sorprenderse, fila a fila
const LOOKS = { shut: { 7: '.hjjJj12jj34jj4....' }, wide: { 5: '.hhjJjhhhh3hhhh....', 6: '.hjjJj122334444....' } };

/* p: by alza el torso · hx, hy mueven la cabeza · glow aviva la luz · near, far: [codo, mano]
   sheet: pergamino abierto {x, y, line} o enrollado (null) · tilt inclina la espada hacia él · glint: brillo en la hoja
   stone: piedra de afilar · stick: rama [x, y, ángulo] · sparks: chispas [[x, y, color]] · breath: vaho */
function draw(p) {
  const k = createTable(p), { set, line, part, shift } = k;
  const trim = (pts, bright = true) => { // ribete almenado: una línea y un diente cada tres píxeles
    for (let q = 0; q < pts.length - 1; q++) {
      const [ax, ay] = pts[q], [bx, by] = pts[q + 1], n = Math.round(Math.abs(bx - ax));
      for (let k = 0; k <= n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n), c = x > 40 && bright ? SILVER : '#8d8078'; set(x, y, c); if (x % 3 === 0) set(x, y - 1, c); }
    }
  };

  /* --- Capa oscura que le cae por la espalda --- */
  part(poly([[20, 38], [31, 40], [31, 62], [25, 72], [20, 69], [15, 74], [8, 72], [13, 58]]), BK, { round: 5, lit: 1.15, bump: x => Math.sin(x * 1.1) * .6 });

  /* --- Pierna adelantada: rodilla en alto y pie firme --- */
  part(capsule(37, 56, 5, 53, 55, 4.4), ST, { lit: .8, round: 3.6 });
  part(capsule(55, 58, 3.9, 56, 71, 3), ST, { lit: .92, round: 3.2 });
  part(poly([[52, 70], [59.6, 70], [65, 73.4], [67, 77], [51.6, 77]]), ST, { lit: .95, round: 3 });
  line(53, 73, 61, 72.6, INK); line(53, 67, 59, 67, INK);
  part(poly([[50.6, 52], [56, 51], [60, 54.6], [59, 60], [54, 61.4], [50.6, 58]]), ST, { round: 3, lit: 1.05 }); // rodillera
  line(52, 57, 59, 56.6, INK); set(57, 53.6, ST[6]);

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
  part(capsule(71, 75, 2.6, 78, 75, 2.6), BK, { round: 2.4, lit: 1.1 }); // el yelmo, a un lado
  k.grid(HELM.slice(0, 16), 68, 61, { ...ST, T: ST[5], W: ST[6], K: INK });

  /* --- Brazo lejano: hombrera, malla y guantelete --- */
  const [fe, fh] = p.far;
  shift(0, p.by, () => {
    part(capsule(46, 37, 3.4, ...fe, 2.8), BK, { round: 3, lit: 1.1, bump: (x, y) => ((x + y) & 1) * .5 });
    part(capsule(...fe, 2.8, ...fh, 2.2), ST, { round: 3, lit: .9 });
    part(capsule(...fh, 2.3, fh[0] + 1, fh[1], 2.2), ST, { round: 2.2, lit: 1 });
  });
  shift(0, p.by, () => {
  part(poly([[43, 30.6], [48, 29.4], [53, 32.6], [54, 38.4], [49, 40.6], [44, 38]]), ST, { round: 4, lit: .85 });
  line(46, 36.4, 53.6, 35.4, INK);
  });

  /* --- Torso: malla oscura y sobreveste roja --- */
  shift(0, p.by, () => {
  part(poly([[21, 34], [30, 28.4], [43, 28.4], [50, 33], [49, 44], [46, 53], [27, 54], [23, 44]]), BK, { round: 6, lit: 1 });
  part(poly([[25, 31], [31, 28.4], [43, 28.4], [48, 32], [47.4, 42], [45, 53], [28, 54], [25, 42]]), RD, { round: 9, lit: 1.1, bump: (x, y) => Math.sin(x * .8 + y * .12) * .3 });
  // correa del cuello con hebilla
  line(30, 32, 44, 31, '#1e100e'); line(30, 33, 44, 32, '#4a2a1c'); set(39, 32, SILVER); set(40, 31, SILVER); set(40, 32, '#8d8078');
  // escudo negro con una bestia rampante de plata
  part(poly([[34.4, 34.6], [43.2, 34.2], [43.2, 39.6], [41.6, 43], [38.8, 45.6], [36, 43.4], [34.4, 40]]), BK, { round: 1.6, lit: .75 });
  ['.##..', '.#.#.', '###.#', '.###.', '..###', '.#.#.', '.#..#'].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') set(36.6 + x, 36 + y, x > 1 ? '#e4d9c6' : '#a9a199'); }));

  });

  /* --- Rodilla en tierra, con la pierna recogida hacia atrás --- */
  part(poly([[20, 71], [14, 69.6], [9.6, 72.6], [8, 77], [20, 77]]), ST, { round: 2.8, lit: 1.05 });
  part(capsule(36, 73, 3.8, 19, 74, 3), ST, { round: 3.4, lit: 1.05 }); line(16, 70, 17, 76, INK); line(24, 71, 24.6, 76, INK);
  part(capsule(32, 57, 6, 37, 69, 4.8), ST, { round: 4.6, lit: 1.08 }); line(33, 66, 41, 63.6, INK);
  part(poly([[34, 68.6], [39, 67], [43.6, 70], [44, 75], [40, 77], [34, 76.4]]), ST, { round: 3, lit: 1.2 }); // rodillera
  line(35, 73, 43.4, 72.4, INK); set(41, 69.6, ST[6]);
  /* --- Faldón: paño negro y, encima, el rojo con su ribete --- */
  part(poly([[23, 52], [45, 51], [50, 56], [48, 66], [44, 63.6], [40, 66], [34, 63.6], [29, 68], [22, 66]]), BK, { round: 4, lit: 1.15, bump: (x, y) => Math.sin(x * 1.15 - y * .1) * .6 });
  part(poly([[23, 51.6], [45, 50.6], [51, 53.6], [50, 59], [45, 61], [39, 60], [33, 63], [26, 64], [20.6, 60]]), RD, { round: 5, lit: 1.14, bump: (x, y) => Math.sin(x * .7 + y * .4) * .5 });
  trim([[21, 61], [26, 64], [33, 63], [39, 60], [45, 61], [50, 59]]);
  // escudetes negros junto al ribete
  for (const [x, y] of [[29, 58], [36, 56.4], [43, 56]]) { for (let k = 0; k < 3; k++) line(x, y + k, x + 2 - (k === 2 ? 1 : 0), y + k, BK[1]); set(x + 1, y + 3, SILVER); set(x - 1, y + 1, '#8d8078'); set(x + 3, y + 1, SILVER); }

  /* --- Cinturones y bolsa; pergamino, abierto o enrollado en el regazo --- */
  line(26, 50, 44, 49, '#5b3220'); line(26, 51, 44, 50, '#2a1511'); line(26, 53, 44, 52, '#74432a'); line(26, 54, 44, 53, '#2a1511');
  for (const [x, y] of [[38, 49], [36, 52]]) { set(x, y, SILVER); set(x + 1, y, '#8d8078'); set(x, y + 1, '#8d8078'); }
  part(poly([[23, 51], [29, 51], [30, 57], [27, 59], [23, 58]]), RU, { round: 2, lit: 1 });
  line(24, 54, 29, 54, INK); set(27, 55, GO[3]);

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

  /* --- Cabeza descubierta: melena, cejas marcadas y barba trenzada --- */
  shift(p.hx * .5, p.by + p.hy * .5, () => {
    part(capsule(36, 25, 3.8, 38, 29, 4), SK, { round: 3, lit: .75 });
    part(poly([[29, 28.4], [33, 27.4], [44, 27.8], [47, 30], [43, 32.4], [31, 32.4]]), BK, { round: 2.4, lit: 1.3, bump: (x, y) => ((x + y) & 1) * .5 }); // cuello de malla
  });
  shift(p.hx, p.by + p.hy, () => k.grid(FACE.map((row, i) => LOOKS[p.face]?.[i] || row), 28, 11, SKIN));

  /* --- Brazo cercano: malla, codal y guantelete --- */
  shift(0, p.by, () => {
    const [[ex, ey], [mx, my]] = p.near, len = Math.hypot(mx - ex, my - ey) || 1, ux = (mx - ex) / len, uy = (my - ey) / len;
    const on = (d, w = 0) => [ex + ux * d - uy * w, ey + uy * d + ux * w]; // punto a lo largo del antebrazo
    part(capsule(24, 36, 3.6, ex - .6, ey - 1, 2.9), ST, { round: 3.4, lit: 1 });
    part(capsule(...on(1.6), 2.9, ...on(len - 4), 2.3), ST, { round: 3, lit: 1.15 });
    line(...on(len - 5, -2), ...on(len - 5, 2), INK);
    line(...on(4.5, -1), ...on(len - 7, -1), ST[5]);
    part(capsule(ex, ey, 3.1, ex + .1, ey, 3.1), ST, { round: 2.8, lit: 1.15 }); // codal
    set(ex, ey, INK); set(ex + 1, ey - 1, ST[5]); set(ex + 1, ey, ST[1]);
    part(capsule(...on(len - 2.6), 2.3, ...on(len + 1.4), 2), ST, { round: 2.4, lit: .95 });
    for (const q of [-1.8, .2, 2.2]) line(...on(len + 2.4, q), ...on(len + 5, q), q > 2 ? ST[2] : ST[4]);
    if (p.stone) { const [x, y] = on(len + 4); for (let q = 0; q < 3; q++) line(x - 1, y + q - 1, x + 3, y + q - 1, q ? '#5a5148' : '#94836e'); }
  });

  /* --- Hombrera grande en láminas --- */
  shift(0, p.by, () => {
  [[[18.6, 38.6], [28.4, 38], [28.6, 41], [24, 42.8], [19.2, 41.8]], [[17.8, 35.6], [29.6, 34.8], [30, 38.2], [24, 40], [18, 39.2]]]
    .forEach(pts => { part(poly(pts), ST, { round: 2.6, lit: 1.18 }); set(20, pts[0][1] + 2, ST[4]); set(27, pts[0][1] + 1.6, ST[6]); });
  part(poly([[17.6, 36], [18.8, 31.4], [22.4, 28.4], [27.6, 28], [31, 30.6], [31.6, 34.4], [25, 36.8]]), ST, { round: 4.6, lit: 1.24 });
  line(18.6, 35, 31, 33.6, ST[1]); line(21.6, 30.8, 28.6, 30, ST[5]);
  });

  k.rim();
  k.loose(p, [48, 23]);
  return k.bake();
}

/* ---------- Poses ---------- */
const READ = { face: '', by: 0, hx: 0, hy: 0, glow: 0, near: [[29.5, 48.5], [45.5, 46.5]], far: [[51, 44], [53, 44]], sheet: { x: 0, y: 0, line: 0 }, tilt: 0 };
const REST = { ...READ, near: [[28, 48.5], [41, 52]], far: [[50, 45], [52, 52]], sheet: null }; // la otra mano, en la rodilla

const POSES = {
  leer: t => ({ ...READ, by: breathe(t), hy: t % 36 > 19 && t % 36 < 34 ? 1 : 0, glow: flicker(t), face: t % 36 === 18 ? 'shut' : '', glint: t > 40 && t < 45 ? t - 40 : 0 }),
  // La mano baja por el pergamino y el texto corre
  pagina(f) {
    const k = Math.sin(f / 6 * Math.PI);
    return { ...READ, near: arm(READ.near, [[29.5, 49.5], [45.5, 52]], k), sheet: { x: 0, y: 0, line: f > 1 ? f + 2 : 0 }, hy: f > 1 && f < 5 ? 1 : 0 };
  },
  // Celebra con sobriedad: puño al escudo, inclina la cabeza y suben pavesas
  celebrar(f) {
    const k = ease(Math.min(f / 5, (26 - f) / 5));
    return { ...REST, near: arm(REST.near, [[27, 48.5], [36, 41]], k), hy: Math.round(2 * k), hx: k > .6 ? 1 : 0, face: k > .7 ? 'shut' : '', glow: f % 4 < 2 ? 1 : 0, glint: f > 8 && f < 13 ? f - 8 : 0, sparks: rising(f, EMBER) };
  },
  // Inclina la espada hacia sí y la afila con la piedra
  objeto(f) {
    const reach = ease(Math.min(f / 5, (40 - f) / 5)), k = ease(Math.min((f - 5) / 5, (35 - f) / 5)), tilt = Math.round(k * 7) / 7 * .3;
    // La mano lejana sigue la empuñadura mientras la espada gira sobre la punta
    const grip = [73.6 - 47 * Math.sin(tilt) - 1, 76 - 47 * Math.cos(tilt)], work = k > .95;
    const s = work ? (f % 6 < 3 ? f % 6 / 2 : (5 - f % 6) / 2) : 0, sparks = [];
    if (work) for (let i = 0; i < 4; i++) if (hash(f, i) > .35) sparks.push([64 + s * 3 + hash(f, i + 9) * 6, 44 + s * 8 + hash(f, i + 20) * 5, EMBER[i % 3]]);
    return { ...REST, far: arm(REST.far, [[57, 36], grip], reach), near: arm(REST.near, [[38, 48], [56 + s * 3, 42 + s * 8]], k), tilt, stone: k > .3, hy: work ? 1 : 0, hx: work ? 1 : 0, glow: flicker(f), sparks };
  },
  // Toma una rama del suelo, coge impulso y la echa al fuego
  fuego(f) {
    const low = [[52, 47], [58, 60]], back = [[52, 40], [52, 29]], cast = [[55, 38], [65, 36]];
    const a = f < 6 ? arm(REST.far, low, ease(f / 5)) : f < 11 ? arm(low, back, ease((f - 5) / 5)) : f < 26 ? arm(back, cast, ease((f - 10) / 2)) : arm(cast, REST.far, ease((f - 26) / 7));
    const [x, y] = a[1], k = (f - 11) / 7;
    const stick = f < 5 ? null : f < 12 ? [x + 3, y - 1, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(68, 102, k), mix(34, 66, k) - Math.sin(k * Math.PI) * 16, k * 7] : null;
    return { ...REST, far: a, stick, hx: f > 10 && f < 24 ? 1 : 0, hy: f > 2 && f < 8 ? 2 : 0, glow: f > 18 && f < 30 ? 1 : 0 };
  },
  // Baja el pergamino, se yergue y mira al eclipse
  estirar(f) {
    const k = ease(Math.min(f / 6, (30 - f) / 6)), d = Math.round(k * 5);
    return { ...READ, by: -Math.round(k * 2), hy: -Math.round(k), hx: k > .5 ? 1 : 0, near: arm(READ.near, [[29.5, 50.5], [45.5, 52.5]], k), far: arm(READ.far, [[51, 47], [53, 50]], k), sheet: { x: 0, y: d, line: 0 }, face: f > 9 && f < 21 ? 'shut' : '', breath: f > 11 && f < 20 ? f - 11 : 0 };
  },
  despertar: f => ({ ...READ, by: f < 3 ? -2 : f < 6 ? -1 : 0, hy: f < 4 ? -1 : 0, face: f < 7 ? 'wide' : '', glow: f < 5 ? 1 : 0 }),
  // Cabecea y se queda dormido, con la barbilla en el pecho
  dormir(f) {
    const deep = f >= 24, nod = deep ? 3 : f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0;
    const down = deep ? 3 : 0;
    return { ...READ, by: deep ? breathe(f) : 0, hy: nod, hx: nod > 1 ? 1 : 0, face: nod ? 'shut' : '', near: arm(READ.near, [[29.5, 50], [45.5, 49.5]], down / 3), far: arm(READ.far, [[51, 46], [53, 47]], down / 3), sheet: { x: 0, y: down, line: 0 }, glow: flicker(f), breath: deep && f % 36 < 9 ? f % 36 : 0 };
  },
};

export const knight = figure(draw, POSES, [16, 5]);

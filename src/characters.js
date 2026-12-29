/* Los personajes: dibujo, gestos y lo que llevan en las manos. reader.js los anima.
   Todos miden 22×25: 12 filas de cabeza y 13 de cuerpo, con los hombros en el mismo sitio.
   headTop: fila donde empieza la cabeza si el sombrero sobresale · headLeft: lo mismo hacia la izquierda · lift: cuánto más alza el libro al celebrar.
   Letras comunes: o contorno · r manga · s mano (las usa el brazo, que se dibuja aparte). */
export const clamp = v => Math.max(0, Math.min(1, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const SHADOW = 'rgba(10,5,20,.45)';

// Gestos de quien tiene la cara a la vista: ojos en las columnas 8 y 12, boca en la 10 (M).
const humanFaces = {
  cerrados({ px }, dx, dy) { for (const x of [8, 12]) { px(x + dx, 7 + dy, 's', 1, 2); px(x + dx, 8 + dy, 'o', 2); } },
  feliz({ px }, dx, dy) {
    for (const x of [8, 12]) { px(x + dx, 8 + dy, 's'); px(x + dx, 7 + dy, 'o', 2); px(x - 1 + dx, 8 + dy, 'o'); }
    px(10 + dx, 9 + dy, 'M', 2);
  },
  bostezo(kit, dx, dy) {
    humanFaces.cerrados(kit, dx, dy);
    kit.px(10 + dx, 10 + dy, 'o', 3, 2); kit.px(11 + dx, 11 + dy, 'M');
  },
  susto({ px }, dx, dy) { for (const x of [8, 12]) px(x + dx, 6 + dy, 'e'); },
};

// Una hoja de libro sube desde el lomo y cae al otro lado.
function turnLeaf({ px }, f) {
  const a = mix(.35, 2.5, f / 6);
  for (let i = 0; i <= 6; i++) {
    const x = 17 + Math.cos(a) * i, y = 13 - Math.sin(a) * i;
    px(x, y - 1, 'o', 2, 3); px(x, y, 'p', 1, 2);
  }
  px(17 + Math.cos(a) * 6, 13 - Math.sin(a) * 6, 's', 2, 2);
}

// Avance del uso del objeto: reach alarga el brazo hasta él, k lo trae al regazo.
const useSteps = f => ({
  k: ease(Math.min((f - 5) / 5, (35 - f) / 5)),
  reach: ease(Math.min(f / 5, (40 - f) / 5)),
});

/* ---------- Lector: capucha roja, libro y taza ---------- */
const lector = {
  colors: { o: '#1c0e1e', h: '#6e3a26', H: '#96553a', s: '#f6c79c', S: '#d9966f', e: '#1c0e1e', r: '#a32a42', R: '#6b1b36', l: '#d14b52', b: '#3f86cf', B: '#275a9c', w: '#f3f3e6', n: '#3a3358', N: '#252040', k: '#120a16', M: '#6b1b36', p: '#f3ead2', P: '#cbb894', g: '#f7bd3b', c: '#5d8f7a', C: '#3f6858', t: '#8a5230', T: '#5a321f' },
  head: [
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
  ],
  // Cuerpo sin libro ni brazo, para las poses con las manos ocupadas
  body: [
    '..orrrrrrrrrroo.......',
    '..orlrrrrrrrrrro......',
    '.orrlrrrrrrrrrro......',
    '.orrrrrrrrrrrrro......',
    '.oRrrrrrrrrrrrro......',
    '.oRrrrrrrrrrrrro......',
    '.oRRrrrrrrrrrrro......',
    '.oRRrrrrrooNnnnooo....',
    'ooRRRrrroNnnnnnnnnoo..',
    'oRRRRrrooNnnnnnnnnnnoo',
    'oRRRRRooNNNnnnnnnnoooo',
    'oRRRRo.oNNNNNNNNNookko',
    '.oooo...ooooooooooooo.',
  ],
  // Cuerpo leyendo, con el libro abierto
  withBook: [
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
  ],
  headFirst: true, // el libro tapa la barbilla al respirar
  reading({ rows }, dy) { rows(lector.withBook, 12, 0, dy); },
  turnPage: turnLeaf,
  closedText({ px }, x, y) {
    px(x, y, 'o', 9, 5);
    px(x + 1, y + 1, 'b', 7, 2);
    px(x + 1, y + 3, 'p', 7);
  },
  openText({ px }, x, y) {
    px(x, y, 'o', 15, 8);
    px(x + 1, y + 1, 'b', 13, 6);
    px(x + 7, y + 1, 'B', 1, 6);
    px(x + 3, y + 3, 'w', 2, 2); px(x + 10, y + 3, 'w', 2, 2);
  },
  restingItem({ px }, t) {
    px(24, 24, SHADOW, 9, 2);
    lector.mug(px, 25, 19, t);
  },
  mug(px, x, y, t) {
    px(x, y, 'o', 6, 6); px(x + 5, y + 1, 'o', 3, 4);
    px(x + 1, y + 1, 'c', 4, 4); px(x + 1, y + 4, 'C', 4); px(x + 1, y + 1, 'T', 4);
    px(x + 6, y + 2, 'c', 1, 2);
    for (let i = 0; i < 3; i++) {
      const life = (t * .5 + i * 3) % 9;
      px(x + 2 + Math.round(Math.sin(life * .8 + i)), y - 1 - life, `rgba(243,234,210,${.5 - life * .05})`);
    }
  },
  // Bebe unos sorbos
  useItem({ px, rows, arm }, f, t) {
    const { k, reach } = useSteps(f);
    const sip = f > 11 && f < 28 && f % 9 < 6;
    const mx = mix(25, 14, k), my = mix(19, sip ? 7 : 10, k);
    rows(lector.head, 0, 0, 0);
    if (sip) humanFaces.cerrados({ px }, 0, 0);
    lector.mug(px, mx, my, t);
    arm(11, 14, mix(13, mx - 1, reach), mix(15, my + 3, reach));
  },
  faces: humanFaces,
};

/* ---------- Caballero errante: armadura gastada, pergamino y espada ---------- */
const caballero = {
  colors: {
    o: '#120e1a', k: '#07060d', e: '#8ff0e0', E: '#2f5f66',
    a: '#7f8a99', A: '#b9c3c8', d: '#4a5266', v: '#5f8f7c',             // yelmo, con algo de verdín
    u: '#c27a34', U: '#7d4424',                                         // penacho
    r: '#76808f', R: '#4a5266', l: '#aab4ba', s: '#8d7a5e',             // peto y guanteletes
    q: '#5a4a72', Q: '#392f52', t: '#6b4428', y: '#d2a03c',             // capa y cinturón
    n: '#59627a', N: '#3a4056',
    p: '#ecd9a8', P: '#b8955c', i: '#8a6238', x: '#a8324a',             // pergamino, tinta y lacre
    b: '#c9d4da', B: '#7d8a99', g: '#a8803a',                           // espada
  },
  head: [
    '...uuu................',
    '.uuuUuuoooo...........',
    'uuUUuuoaaAAoo.........',
    'uU.UUoaaAAAAAo........',
    'uU..oaaaAAAAAAo.......',
    'U...odaaaAAAAAo.......',
    '.U..oddoooooooo.......',
    '....oddokekkeko.......',
    '....odaokekkeko.......',
    '....odaaoooaooo.......',
    '....oddvaakakao.......',
    '.....odddaaaao........',
  ],
  body: [
    '..oqqooddddoooo.......',
    '.oqqoaaorrllrraoo.....',
    '.oqoalaaorrllrrro.....',
    '.oqodaaaorrrlrrro.....',
    'oqqQoddoRrrrrrrRo.....',
    'oqQQooRRRvrrrrRRo.....',
    'oqQQQottttyyttto......',
    'oqQQQoRRoNnnnooooo....',
    'oqQQQQoRoNllnnnnnnoo..',
    'oQQQQQooNnnnnNnnnnnnoo',
    'oQQQQQoNNNnnnnnNooookk',
    'oQQ.QQooNNNNNNNNookkko',
    '.o...o.ooooooooooooooo',
  ],
  reading({ rows, px, arm }, dy) {
    rows(caballero.body, 12, 0, dy);
    caballero.sheet(px, 14, 10 + dy, 0);
    arm(9, 15 + dy, 14, 16 + dy);
  },
  // Hoja vertical entre dos rodillos; shift desplaza los renglones
  sheet(px, x, y, shift) {
    px(x, y + 1, 'o', 8, 8); px(x + 1, y + 1, 'p', 6, 8);
    for (let i = 0; i < 6; i++) if ((i + shift) % 2 === 0) px(x + 2, y + 2 + i, 'i', (i + shift) % 4 ? 3 : 4);
    for (const ry of [y - 1, y + 8]) { px(x - 1, ry, 'o', 10, 3); px(x, ry + 1, 'P', 8); px(x + 1, ry + 1, 'p', 3); }
  },
  // El pergamino corre de un rodillo al otro
  turnPage({ px, arm }, f) {
    caballero.sheet(px, 14, 10, f + 1);
    arm(9, 15, 14, 16);
    const y = mix(17, 9, ease(f / 6));
    px(20, y - 1, 'o', 4, 4); px(21, y, 's', 2, 2);
  },
  closedText({ px }, x, y) {
    px(x, y + 1, 'o', 10, 4);
    px(x + 1, y + 2, 'p', 8); px(x + 1, y + 3, 'P', 8);
    px(x + 4, y + 2, 'x', 2, 2);
  },
  openText({ px }, x, y) {
    px(x + 1, y, 'o', 13, 8); px(x + 1, y + 1, 'p', 13, 6);
    for (const [i, w] of [[2, 8], [4, 6]]) px(x + 3, y + i, 'i', w);
    px(x + 10, y + 4, 'x', 2, 2);
    for (const rx of [x - 1, x + 13]) { px(rx, y - 1, 'o', 3, 10); px(rx + 1, y, 'P', 1, 8); }
  },
  // Empuñadura en (x, y); la hoja sale en la dirección del ángulo
  sword(px, x, y, angle, length = 15) {
    const cx = Math.cos(angle), cy = Math.sin(angle), at = (d, w = 0) => [x + cx * d - cy * w, y + cy * d + cx * w];
    const line = (from, to, w, color, size, off) => {
      for (let d = from; d <= to; d += .5) { const [X, Y] = at(d, w); px(X + off, Y + off, color, size, size); }
    };
    line(-3, length, 0, 'o', 4, -1);
    for (let w = -3; w <= 3; w += .5) { const [X, Y] = at(2, w); px(X - 1, Y - 1, 'o', 4, 4); }
    line(3, length, 0, 'b', 2, 0); line(3, length - 1, .5, 'B', 1, 0);
    line(-2, 1, 0, 't', 2, 0);
    for (let w = -3; w <= 3; w += .5) { const [X, Y] = at(2, w); px(X, Y, 'g', 2, 2); }
    const [X, Y] = at(-3); px(X, Y, 'y', 2, 2);
  },
  // Clavada en la tierra, a su lado
  restingItem({ px }, t) {
    px(25, 24, SHADOW, 10, 2);
    caballero.sword(px, 29, 9, Math.PI / 2, 14);
    px(27, 24, '#3a2029', 6, 2);
    if (t % 50 < 3) px(29, 14 + t % 50 * 3, '#ffffff', 2);
  },
  // La afila con una piedra, sacando chispas
  useItem({ px, rows, arm }, f) {
    const { k, reach } = useSteps(f);
    const hx = mix(29, 12, k), hy = mix(9, 18, k), angle = mix(Math.PI / 2, -.3, k);
    rows(caballero.head, 0, 0, 0);
    caballero.sword(px, hx, hy, angle, 14);
    if (k === 0) px(27, 24, '#3a2029', 6, 2);
    arm(9, 15, mix(13, hx, reach), mix(15, hy, reach));
    if (f < 11 || f > 29) return;
    const stroke = (f - 11) % 6, d = 5 + Math.min(stroke, 4) * 1.8;
    const sx = hx + Math.cos(angle) * d, sy = hy + Math.sin(angle) * d;
    px(sx - 1, sy - 3, 'o', 5, 4); px(sx, sy - 2, 'R', 3, 2);
    arm(10, 13, sx, sy - 4);
    if (stroke < 5) for (let i = 0; i < 5; i++) {
      px(sx + 3 + (i * 7 + f * 3) % 6, sy - 3 + (i * 5 + f * 2) % 7, i % 2 ? '#ffd052' : '#fff3b0');
    }
  },
  // Sin cara a la vista, se expresa con el brillo de los ojos
  faces: {
    cerrados({ px }, dx, dy) { for (const x of [9, 12]) { px(x + dx, 7 + dy, 'k'); px(x + dx, 8 + dy, 'E'); } },
    feliz({ px }, dx, dy) { for (const x of [9, 12]) { px(x + dx, 8 + dy, 'k'); px(x - 1 + dx, 8 + dy, 'e'); px(x + 1 + dx, 8 + dy, 'e'); } },
    bostezo(kit, dx, dy) {
      caballero.faces.cerrados(kit, dx, dy);
      kit.px(8 + dx, 10 + dy, 'k', 5, 2);
    },
    susto({ px }, dx, dy) { for (const x of [9, 12]) px(x + dx, 7 + dy, '#e8fffa', 2, 2); },
  },
};

/* ---------- Mago: sombrero ciruela, grimorio y bastón de cristal ---------- */
const mago = {
  colors: {
    o: '#160f20', e: '#160f20', M: '#5a2430',
    h: '#7a2f62', H: '#a34a80', y: '#d98a4a', Y: '#ffd08a',             // sombrero y cinta de cobre
    s: '#f4cdb0', S: '#d49c80', b: '#c9c5cc', B: '#9691a0',             // piel y barba corta
    r: '#7a2f62', R: '#521d46', l: '#a34a80', n: '#65275a', N: '#451a40',
    g: '#2f6b58', G: '#1f4a40', p: '#f3ead2', P: '#cbb894',             // grimorio
    t: '#8a6a48', T: '#5a4230', c: '#5fe0d8', C: '#2f8fb0', w: '#e6fffa', // bastón y cristal
  },
  headTop: -5, lift: 6,
  head: [
    '...oo.................',
    '..ohHoo...............',
    '..oohhHoo.............',
    '....ohhHHo............',
    '.....ohhHHo...........',
    '.....ohhhHHo..........',
    '....ohhhhHHHo.........',
    '....oyyyyYyyyo........',
    '.oooohhhhhhhhoooo.....',
    'ohhhhhhhhhHHHHHHHo....',
    '.oooooooooooooooo.....',
    '...obbssssssssso......',
    '...obbssesssesso......',
    '...obbssesssesso......',
    '...obbsssssssSoo......',
    '....obbbsssbbbo.......',
    '....oBbbbbbbbo........',
  ],
  body: [
    '..orroBbbbbooo........',
    '..orlroBbborrrro......',
    '.orrlrrooorrrrro......',
    '.orrrrrryrrrrrro......',
    '.oRrrrrryrrrrrro......',
    '.oRrrrrryrrrrrro......',
    '.oRRrrrryrrrrrro......',
    '.oRRrrrryonnnnooo.....',
    'ooRRRrrrynnnnnnnnoo...',
    'oRRRRrrrynnnnnnnnnnoo.',
    'oRRRRRrryNnnnnnnnnnnoo',
    'oyyyyyyyyyyyyyyyyyyyyo',
    '.oooooooooooooooooooo.',
  ],
  reading({ rows, px, arm }, dy) {
    rows(mago.body, 12, 0, dy);
    px(14, 12 + dy, 'o', 9, 8); px(15, 13 + dy, 'g', 7, 6); px(15, 13 + dy, 'G', 1, 6);
    px(17, 14 + dy, 'y', 3); px(17, 17 + dy, 'y', 3); px(18, 15 + dy, 'c', 1, 2);
    arm(9, 15 + dy, 13, 16 + dy);
  },
  turnPage: turnLeaf,
  closedText({ px }, x, y) {
    px(x, y, 'o', 10, 5); px(x + 1, y + 1, 'g', 8, 2); px(x + 1, y + 3, 'p', 8); px(x + 4, y + 1, 'y', 2, 3);
  },
  openText({ px }, x, y) {
    px(x, y, 'o', 15, 8); px(x + 1, y + 1, 'g', 13, 6); px(x + 7, y + 1, 'G', 1, 6);
    for (const bx of [x + 2, x + 9]) { px(bx, y + 2, 'y', 4, 4); px(bx + 1, y + 3, 'c', 2, 2); }
  },
  // Vara vertical con un cristal entre dos ramas; glow de 0 a 1
  staff(px, x, y, t, glow = 0) {
    px(x - 1, y + 7, 'o', 4, 20); px(x, y + 7, 't', 2, 19); px(x + 1, y + 8, 'T', 1, 18);
    px(x - 3, y + 2, 'o', 3, 6); px(x + 2, y + 2, 'o', 3, 6);
    px(x - 2, y + 3, 't', 1, 4); px(x + 3, y + 3, 't', 1, 4); px(x - 2, y + 6, 't', 6);
    if (glow) for (const [d, a] of [[8, .1], [6, .14], [4, .2]]) for (let j = -d; j <= d; j++) {
      const half = Math.round(Math.sqrt(d * d - j * j));
      px(x + 1 - half, y + 2 + j, `rgba(110,225,225,${a * glow})`, half * 2);
    }
    const float = Math.round(Math.sin(t * .2) * .6);
    px(x, y - 1 + float, 'o', 2, 7); px(x - 1, y + float, 'o', 4, 5);
    px(x, y + float, 'c', 2, 5); px(x + 1, y + 2 + float, 'C', 1, 3); px(x, y + 1 + float, 'w', 1, 1 + Math.round(glow));
  },
  restingItem({ px }, t) {
    px(26, 24, SHADOW, 8, 2);
    mago.staff(px, 29, -1, t, .4 + Math.sin(t * .15) * .2);
  },
  // Lo alza, el cristal se enciende y unas luces giran a su alrededor
  useItem({ px, rows, arm }, f, t) {
    const { k, reach } = useSteps(f), x = mix(29, 20, k), y = mix(-1, -6, k);
    const glow = f > 10 && f < 30 ? 1 : .4;
    rows(mago.head, mago.headTop, 0, 0);
    if (glow === 1) humanFaces.cerrados({ px }, 0, 0);
    mago.staff(px, x, y, t, glow);
    arm(11, 14, mix(13, x, reach), mix(15, y + 16, reach));
    if (glow === 1) for (let i = 0; i < 6; i++) {
      const a = f * .35 + i * Math.PI / 3, d = 7 + Math.sin(f * .3 + i) * 2;
      const lx = x + 1 + Math.cos(a) * d, ly = y + 2 + Math.sin(a) * d * .7;
      px(lx, ly, i % 2 ? 'w' : 'c', 1 + i % 2, 1 + i % 2);
      px(lx - Math.cos(a + 1.5) * 2, ly - Math.sin(a + 1.5) * 1.5, 'C');
    }
  },
  faces: humanFaces,
};

/* ---------- Elfo: duende pelirrojo con gorro de rayas, hoja escrita y arpa ---------- */
const HARP = [
  '.oooo.....',
  'ogGgooo...',
  'oggoggGoo.',
  'ogow.ooggo',
  'ogow.w.ogo',
  'ogow.w.ogo',
  'ogow.w.ogo',
  'oggow.wogo',
  '.oggowogo.',
  '..oggoggo.',
  '...oggGo..',
  '....ooo...',
];
const elfo = {
  colors: {
    o: '#14161c', e: '#14161c', M: '#7a3a34',
    h: '#cf5230', H: '#f08a50', s: '#fbe0cd', S: '#e0ab94', z: '#f2a8a0', v: '#7a4fc0', // pelo, piel, mejillas y ojos
    x: '#d23a44', y: '#f2b63a', W: '#c9bfb4',                            // cuello, hebilla y borde del gorro
    r: '#2fa055', R: '#1d6a42', l: '#74d078', n: '#5a4636', N: '#3d2f28', k: '#2a1f1c', // túnica y calzas
    f: '#f2cc58', F: '#c8962e', i: '#6b3a1e',                             // hoja de otoño escrita
    g: '#b8683a', G: '#e0a060', w: '#f0ead8',                             // arpa
  },
  headTop: -5, headLeft: -6, lift: 6, // el gorro cae por detrás, hasta media espalda
  head: [
    '.............ooooo....',
    '..........ooowwrrroo..',
    '.......oolllwwrrrrrro.',
    '.....oowwllrwwrrrrrrro',
    '....ollwwrrrrwwrrrrrro',
    '...ollrrwRrrrrwwrrrrro',
    '..owwrrooRrrrrrwwrrrro',
    '..olwwRo.owwWwwwwWwwwo',
    '.ollrRo..owWwwwWwwwWwo',
    '.owwrRoo.oohHhhhhhhhoo',
    '.olwwoosoohhhhshhshhho',
    '.olrRo.osssohhsshsssho',
    'owwrRo..ossohsesssesso',
    'olwwo....oohhsvsssvsso',
    '.owwo....ohhszssSSszso',
    'owwwwo....ohhssssssso.',
    'owwwWo.....oossssSoo..',
    '.owWo.................',
    '..oo..................',
  ],
  body: [
    '..oRlxxohhhoxxoo......',
    '..oRrlxxxoxxxrro......',
    '.oRRrlrrrorrrrro......',
    '.oRRrlrrrrrrrrro......',
    '.oRRrrrrrrrrrrro......',
    '.oRorrrrrrrrrrro......',
    '.oRRonnnnyynnnno......',
    '.oRRrorrroNnnnooo.....',
    'ooRRRrrroNnnnnnnnoo...',
    'oRRoRrrooNnnnnnnnnnoo.',
    'oRo.oRoNNNnnnnnnnnoooo',
    'oo...ooNNNNNNNNNNookko',
    '......oooooooooooooooo',
  ],
  // Hoja grande con renglones a los lados del nervio
  leaf(px, x, y) {
    const half = [1, 2, 3, 4, 4, 4, 3, 3, 2, 1];
    half.forEach((w, j) => px(x + 4 - w - 1, y + j, 'o', w * 2 + 2));
    px(x + 3, y - 1, 'o', 2); px(x + 3, y + 10, 'F', 2, 2);
    half.forEach((w, j) => { px(x + 4 - w, y + j, 'f', w); px(x + 4, y + j, 'F', w); });
    for (const j of [3, 5, 7]) { px(x + 1, y + j, 'i', 2); px(x + 5, y + j, 'i', 2); }
  },
  reading({ rows, px, arm }, dy) {
    rows(elfo.body, 12, 0, dy);
    elfo.leaf(px, 14, 9 + dy);
    arm(9, 15 + dy, 14, 17 + dy);
  },
  // La hoja leída se va volando y queda otra debajo
  turnPage({ px, arm }, f) {
    elfo.leaf(px, 14 + f * 2.2, 9 - f * 2.6 + Math.sin(f) * 1.5);
    arm(9, 15, 14, mix(12, 17, ease(f / 6)));
  },
  closedText({ px }, x, y) {
    px(x, y + 1, 'o', 10, 4); px(x + 1, y + 2, 'f', 8); px(x + 1, y + 3, 'F', 8); px(x + 9, y + 2, 'F', 2);
    px(x + 4, y + 1, 'y', 1, 4);
  },
  openText({ px }, x, y) {
    const half = [1, 2, 3, 3, 3, 3, 2, 1], left = [5, 3, 1, 0, 0, 1, 3, 5];
    half.forEach((w, j) => px(x + left[j], y + j, 'o', 15 - left[j] * 2));
    half.forEach((w, j) => { if (j && j < 7) px(x + left[j] + 1, y + j, j < 4 ? 'f' : 'F', 13 - left[j] * 2); });
    px(x + 2, y + 4, 'i', 11); px(x + 4, y + 2, 'i', 3); px(x + 9, y + 2, 'i', 2);
  },
  restingItem({ px, rows }) {
    px(24, 24, SHADOW, 11, 2);
    rows(HARP, 13, 25, 0);
  },
  // Toca el arpa y las notas suben
  useItem({ px, rows, arm }, f) {
    const { k, reach } = useSteps(f), x = mix(25, 14, k), y = mix(13, 8, k), playing = f > 10 && f < 30;
    rows(elfo.head, elfo.headTop, elfo.headLeft, 0);
    if (playing) humanFaces.cerrados({ px }, 0, 0);
    rows(HARP, y, x, 0);
    const pluck = playing ? Math.round(Math.sin(f * 1.1) * 2) : 0;
    arm(10, 14, mix(13, x + 3, reach) + (playing ? f % 4 >> 1 : 0), mix(15, y + 7 + pluck, reach));
    if (playing) for (let i = 0; i < 3; i++) {
      const life = f - 11 - i * 5;
      if (life < 0 || life > 14) continue;
      const nx = 24 + i * 3 + Math.sin(life * .5 + i) * 2, ny = 7 - life * 1.1, color = ['#ffd052', '#f0ead8', '#8fd0c4'][i];
      px(nx, ny + 3, color, 2, 2); px(nx + 2, ny - 1, color, 1, 5); px(nx + 3, ny - 1, color, 1, 2);
    }
  },
  faces: humanFaces,
};

/* ---------- Rey: corona, manto de armiño, mapa y cofre ---------- */
const rey = {
  colors: {
    o: '#1a1016', e: '#1a1016', M: '#8a2f38',
    y: '#f0b83a', Y: '#b87c26', x: '#4ac0b0', h: '#54333a', H: '#7a4c4c', s: '#e6ad88', S: '#bf8062',
    r: '#2f7a58', R: '#1d5040', l: '#4fa078', n: '#6a4a6e', N: '#483250', k: '#24141c',
    w: '#f2ead8', W: '#c4b8ac', d: '#3a2c34',                             // armiño
    p: '#ecd9a8', P: '#b8955c', i: '#8a6238', a: '#6a9aa8', v: '#a8324a', // mapa
    t: '#8a5230', T: '#5a321f',                                           // cofre
  },
  headTop: -3, lift: 4,
  head: [
    '...oo..ooo..oo........',
    '..oyyooyyyooyyo.......',
    '..oyyyyyxyyyyyo.......',
    '..oyxyyyyyyyxyo.......',
    '...oYYYYYYYYYo........',
    '....ohhhhhhhhho.......',
    '....ohHhhhhhhhho......',
    '...ohhhsssssssso......',
    '...ohhssssssssso......',
    '...ohhshhssshhso......',
    '...ohhssesssesso......',
    '...ohhssesssesso......',
    '...ohhhhssSShhho......',
    '...ohhHhhhhhHhho......',
    '....ohhhHhhhhho.......',
  ],
  body: [
    '.owwwohhhHhhowoo......',
    'owwdwwohhhhowwdwo.....',
    'owwwwwwohhowdwwwwo....',
    'oWwdwwwwoowwwwwdWo....',
    'oRWWwwdwwwwdwwWWo.....',
    'oRRrWWWwwwWWWWrro.....',
    'oRRrrrrwdrrrrrrro.....',
    'oRRRrrrwwoNnnnooo.....',
    'oRRRRrrwdNnnnnnnnoo...',
    'oRRRRrrwwNnnnnnnnnnoo.',
    'oRRRRRrwdoNnnnnnnnoooo',
    'owwdwwwwwoNNNNNNNookko',
    '.ooooooooooooooooooooo',
  ],
  // Mapa con una ruta hasta la equis; w es el ancho visible al plegarlo
  map(px, x, y, w = 9) {
    px(x, y, 'o', w + 2, 10); px(x + 1, y + 1, 'p', w, 8);
    if (w < 9) return;
    px(x + 1, y + 1, 'a', 3, 2); px(x + 4, y + 1, 'P', 1, 8); px(x + 7, y + 1, 'P', 1, 8);
    for (const [i, j] of [[2, 7], [3, 5], [5, 5], [6, 4]]) px(x + i, y + j, 'i');
    px(x + 7, y + 2, 'v'); px(x + 9, y + 2, 'v'); px(x + 8, y + 3, 'v'); px(x + 7, y + 4, 'v'); px(x + 9, y + 4, 'v');
  },
  reading({ rows, px, arm }, dy) {
    rows(rey.body, 12, 0, dy);
    rey.map(px, 14, 10 + dy);
    arm(9, 16 + dy, 13, 17 + dy);
  },
  // Pliega el mapa y lo abre por otro lado
  turnPage({ px, rows, arm }, f) {
    rows(rey.body, 12, 0, 0);
    rows(rey.head, rey.headTop, 0, 0);
    const w = [9, 6, 3, 1, 3, 6, 9][f];
    rey.map(px, 14, 10, w);
    arm(9, 16, 13, 17);
    px(15 + w, 13, 'o', 4, 4); px(16 + w, 14, 's', 2, 2);
  },
  closedText({ px }, x, y) {
    px(x, y, 'o', 10, 5); px(x + 1, y + 1, 'p', 8, 3); px(x + 1, y + 2, 'P', 8); px(x + 7, y + 1, 'v');
  },
  openText({ px }, x, y) {
    px(x, y, 'o', 15, 8); px(x + 1, y + 1, 'p', 13, 6); px(x + 1, y + 1, 'a', 4, 2);
    px(x + 5, y + 1, 'P', 1, 6); px(x + 10, y + 1, 'P', 1, 6);
    for (const [i, j] of [[3, 5], [5, 4], [7, 5], [9, 4]]) px(x + i, y + j, 'i');
    px(x + 11, y + 2, 'v'); px(x + 13, y + 2, 'v'); px(x + 12, y + 3, 'v'); px(x + 11, y + 4, 'v'); px(x + 13, y + 4, 'v');
  },
  chest(px, x, y, open) {
    if (open) {
      px(x, y - 4, 'o', 11, 5); px(x + 1, y - 3, 'T', 9, 3);
      px(x + 1, y, 'Y', 9, 2); for (const i of [1, 3, 4, 6, 8]) px(x + i, y - i % 2, 'y', 2);
    } else { px(x + 1, y - 1, 'o', 9); px(x, y, 'o', 11, 2); px(x + 1, y, 't', 9, 2); }
    px(x, y + 2, 'o', 11, 6); px(x + 1, y + 3, 't', 9, 4); px(x + 1, y + 6, 'T', 9);
    for (const i of [2, 8]) px(x + i, y + 3, 'Y', 1, 4);
    px(x + 4, y + 2, 'y', 3, 3); px(x + 5, y + 3, 'o');
  },
  restingItem({ px }, t) {
    px(24, 24, SHADOW, 12, 2);
    rey.chest(px, 25, 17, false);
    if (t % 60 < 3) px(30, 19, '#ffffff');
  },
  // Abre el cofre, saca una moneda y la lanza al aire un par de veces
  useItem({ px, rows, arm }, f) {
    const { k, reach } = useSteps(f), hx = mix(mix(13, 24, reach), 18, k), hy = mix(mix(15, 15, reach), 12, k);
    rows(rey.head, rey.headTop, 0, 0);
    px(24, 24, SHADOW, 12, 2);
    rey.chest(px, 25, 17, f > 3 && f < 37);
    arm(11, 15, hx, hy);
    if (f < 6 || f > 34) return;
    const toss = f > 10 && f < 29 ? ((f - 11) % 9) / 9 : 0;
    const cy = hy - 3 - Math.sin(toss * Math.PI) * 13, w = toss ? [3, 1, 3, 2][f % 4] : 3;
    px(hx + 1 - w / 2 - 1, cy - 1, 'o', w + 2, 5); px(hx + 1 - w / 2, cy, 'y', w, 3);
    if (w === 3) px(hx + 1, cy + 1, 'Y');
    if (toss && f % 4 === 2) { px(hx + 4, cy - 2, '#fff3b0', 1, 3); px(hx + 3, cy - 1, '#fff3b0', 3); }
  },
  faces: humanFaces,
};

export const CHARACTERS = { lector, caballero, mago, elfo, rey };

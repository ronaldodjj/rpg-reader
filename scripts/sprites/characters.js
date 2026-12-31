/* Los personajes: dibujo, gestos y lo que llevan en las manos. poses.js los mueve y build.js los pinta en hojas.
   Todos miden 22×25: 12 filas de cabeza y 13 de cuerpo, con los hombros en el mismo sitio.
   headTop: fila donde empieza la cabeza si el sombrero sobresale · lift: cuánto más alza el libro al celebrar.
   poses y extras: animaciones propias, para quien no tiene manos.
   Letras comunes: o contorno · r manga · s mano (las usa el brazo, que se dibuja aparte). */
import { knight } from './knight.js';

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

// Hilos de vapor que suben desde (x, y).
function steam(px, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const life = (t * .5 + i * 3) % 9;
    px(x + Math.round(Math.sin(life * .8 + i)), y - life, `rgba(243,234,210,${.5 - life * .05})`);
  }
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
    steam(px, x + 2, y - 1, t);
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

// Lee un pergamino vertical.
function readScroll({ rows, px, arm }, dy, who) {
  rows(who.body, 12, 0, dy);
  caballero.sheet(px, 14, 10 + dy, 0);
  arm(9, 15 + dy, 14, 16 + dy);
}

// Afila la espada con una piedra, sacando chispas.
function sharpen({ px, rows, arm }, f, who) {
  const { k, reach } = useSteps(f);
  const hx = mix(29, 12, k), hy = mix(9, 18, k), angle = mix(Math.PI / 2, -.3, k);
  rows(who.head, who.headTop || 0, 0, 0);
  caballero.sword(px, hx, hy, angle, 14);
  if (k === 0) px(27, 24, '#3a2029', 6, 2);
  arm(9, 15, mix(13, hx, reach), mix(15, hy, reach));
  if (f < 11 || f > 29) return;
  const stroke = (f - 11) % 6, d = 5 + Math.min(stroke, 4) * 1.8;
  const sx = hx + Math.cos(angle) * d, sy = hy + Math.sin(angle) * d;
  px(sx - 1, sy - 3, 'o', 5, 4); px(sx, sy - 2, '#4a5266', 3, 2);
  arm(10, 13, sx, sy - 4);
  if (stroke < 5) for (let i = 0; i < 5; i++) {
    px(sx + 3 + (i * 7 + f * 3) % 6, sy - 3 + (i * 5 + f * 2) % 7, i % 2 ? '#ffd052' : '#fff3b0');
  }
}

/* ---------- Caballero errante: armadura gastada, pergamino y espada ---------- */
// Ya no sale en la aplicación (lo sustituye knight.js), pero Osario usa su pergamino y su espada.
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
  reading: (kit, dy) => readScroll(kit, dy, caballero),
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
    if (t % 72 < 3) px(29, 14 + t % 72 * 3, '#ffffff', 2);
  },
  useItem(kit, f) { sharpen(kit, f, caballero); },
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
    const float = Math.round(Math.sin(t * Math.PI / 18) * .6);
    px(x, y - 1 + float, 'o', 2, 7); px(x - 1, y + float, 'o', 4, 5);
    px(x, y + float, 'c', 2, 5); px(x + 1, y + 2 + float, 'C', 1, 3); px(x, y + 1 + float, 'w', 1, 1 + Math.round(glow));
  },
  restingItem({ px }, t) {
    px(26, 24, SHADOW, 8, 2);
    mago.staff(px, 29, -1, t, .4 + Math.sin(t * Math.PI / 18) * .2);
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

/* ---------- Osario, guerrero esqueleto: yelmo con un cuerno partido, mortaja y una brasa en el pecho ---------- */
const OLD_SKULL = [
  '..ooooo...',
  '.oHHHHHoo.',
  'oHHHHoHHho',
  'oHkkHHkkho',
  'oHkkHHkkho',
  'ohHHkkHHho',
  '.ohHHHHho.',
  '..okHkHo..',
  '..ooooo...',
];
const esqueleto = {
  colors: {
    o: '#0c0810', k: '#1a0e18', e: '#ff4a2a', E: '#5a1a1a',
    H: '#d2c6a4', h: '#84765c', r: '#a99c7c', s: '#d2c6a4',             // hueso viejo, también brazos y manos
    m: '#3c3a48', D: '#24222e', L: '#6a6878', n: '#8a7a68', N: '#544840', // hierro negro y cuernos
    x: '#5a2036', X: '#2c1220', f: '#e8501e', F: '#ffc04a',             // mortaja y brasa
    p: '#ecd9a8', P: '#b8955c', i: '#8a6238',                           // pergamino
    b: '#c9d4da', B: '#7d8a99', t: '#6b4428', g: '#a8803a', y: '#d2a03c', // espada
  },
  headTop: -3, lift: 5,
  head: [
    '..oo..................',
    '.onno.................',
    '.onNo.................',
    '.oNnno.oooooo..ooo....',
    '..oNnnoLLmmmmooNno....',
    '...ooNmLmmmmmmNNo.....',
    '...oDmmmmmommmmDo.....',
    '...oDDDDDDoDDDDDo.....',
    '...ohhHHoHHHHHHo......',
    '...ohkkkkHHkkkko......',
    '...ohkkekHHkekko......',
    '...ohkkkkHHkkkko......',
    '...oohkkHkkHkkho......',
    '....ohHHHkkHHHHo......',
    '....ohHkHkHkHkHo......',
    '....okkHkHkHkHko......',
    '.....ohHhHhHhho.......',
    '......oooooooo........',
  ],
  body: [
    '..oXXXXXXXXXXXoo......',
    '.oXxXXxXXxXXxXXo......',
    '.oXxoXokXokXokoo......',
    '.oXxohHHHkHHHHho......',
    '.oXXokkfffkkkko.......',
    '.oXxohHfFfHHHho.......',
    '.oXXokkfffkkko........',
    '.oXXoDmmmyymDooo......',
    'oXXXo.oDmDohHHHHoo....',
    'oXoXo.ohHHHhhhhhHHoo..',
    'oo.Xo.ohHhooooHHHhookk',
    '.o.o..ohhHHhHHhhokkkko',
    '......oooooooooooooooo',
  ],
  reading: (kit, dy) => readScroll(kit, dy, esqueleto),
  turnPage: caballero.turnPage,
  closedText: caballero.closedText,
  openText: caballero.openText,
  // A su espalda, los restos de otro
  remains({ px, rows }) {
    px(-12, 24, SHADOW, 10, 2);
    rows(OLD_SKULL, 16, -12, 0);
  },
  restingItem(kit, t) { esqueleto.remains(kit); caballero.restingItem(kit, t); },
  useItem(kit, f) { esqueleto.remains(kit); sharpen(kit, f, esqueleto); },
  // Las pupilas de fuego se apagan, se avivan o brincan
  faces: {
    cerrados({ px }, dx, dy) { for (const x of [7, 12]) px(x + dx, 7 + dy, 'E'); },
    feliz({ px }, dx, dy) { for (const x of [7, 12]) { px(x + dx, 7 + dy, 'k'); px(x + dx, 6 + dy, 'e'); px(x - 1 + dx, 7 + dy, 'e'); px(x + 1 + dx, 7 + dy, 'e'); } },
    // Se le descuelga la mandíbula
    bostezo(kit, dx, dy) {
      esqueleto.faces.cerrados(kit, dx, dy);
      kit.px(4 + dx, 12 + dy, 'o', 12, 7);
      kit.px(5 + dx, 12 + dy, 'k', 10, 4);
      for (const x of [6, 8, 10, 12]) { kit.px(x + dx, 12 + dy, 'H'); kit.px(x + 1 + dx, 15 + dy, 'H'); }
      kit.px(5 + dx, 16 + dy, 'h', 10); kit.px(6 + dx, 17 + dy, 'h', 8);
    },
    susto({ px }, dx, dy) { for (const x of [7, 12]) { px(x - 1 + dx, 6 + dy, 'e', 3, 3); px(x + dx, 7 + dy, '#ffe0a0'); } },
  },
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
    if (t % 72 < 3) px(30, 19, '#ffffff');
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

/* ---------- Llama: gran lazo rojo, manta andina y mate. No tiene manos, así que trae sus propias poses ---------- */
export const SPLASH = 15; // paso en que el escupitajo llega al fuego
const NEAR = { x: 9, y: -2 }; // sitio de la cabeza mientras lee

// Lleva la cabeza de un sitio a otro.
const glide = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });

const llama = {
  colors: {
    o: '#1a1220', e: '#1a1220', M: '#8a3048',
    W: '#efe4cc', L: '#c9b796', n: '#2f3a68', N: '#4a5890',             // lana, hocico y patas
    r: '#c92f3a', R: '#ee6a58', x: '#a01f30', X: '#f58a70', k: '#7a1828', y: '#f0c648', // lazo de malla con bordes dorados
    g: '#4f9e58', G: '#35703f', q: '#b8408a', v: '#f08a3a',             // manta y alforja
    p: '#f3ead2', t: '#8a5230', T: '#5a321f', c: '#b9c3c8',             // librito y mate
  },
  bow: [
    '..oooo.............oooo..',
    '.oyyyyoo...ooo...ooyyyyo.',
    'oyrRrryyoo.xRx.ooyyrrRryo',
    'oyrkrrrryyoRXRoyyrrrrkryo',
    'oyRrrkrrrRrxRxrRrrrkrrRyo',
    'oyrrkrrryyoRxRoyyrrrkrryo',
    'oyrrrryyoo.xRx.ooyyrrrryo',
    '.oyyyyoo...ooo...ooyyyyo.',
    '..oooo.............oooo..',
  ],
  head: [
    '..ooWWoo......',
    '.oWWWWWWo.....',
    'oLWWWWWWWoo...',
    'oLWWWWeWWWWoo.',
    'oLWWWWeWWWnnno',
    'oLLWWWWWWnnNno',
    '.oLLWWWWWnnnno',
    '..ooLLWWWooooo',
  ],
  body: [
    '......ooooooooo.........',
    '..ooooyryryryryoooo.....',
    '.oWWWoggggggggGoWWWoo...',
    'oLWWWoqyqyqyqyqoWWWWWo..',
    'oLWWWorrrrrrrrRoWWWWWWo.',
    'oLWWWooooooooooWWWWWWWo.',
    'oLLWWoggggggggGoWWWWWWo.',
    'oLLWWogvgqgvgqGoWWWWWLo.',
    'oLLLWoggggggggGoWWWWLLo.',
    '.oLLLWoooooooooWWWWLLLo.',
    '.oNnnnnnoLLLLLoNnnnnnnno',
    '..oooooooooooooooooooooo',
  ],

  /* Piezas */
  trunk({ px, rows }, dy = 0) {
    px(-7, 24, SHADOW, 27, 2);
    px(-7, 15 + dy, 'o', 4, 5); px(-6, 16 + dy, 'W', 3, 3); // rabo
    rows(llama.body, 13, -5, dy);
  },
  // Cuello desde el pecho hasta la cabeza, sea cual sea su sitio
  neck({ px }, at, dy = 0, flip = false) {
    const x0 = 11, y0 = 18 + dy, x1 = at.x + (flip ? 7 : 1), y1 = at.y + 6;
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (const pass of [0, 1]) for (let i = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n), y = mix(y0, y1, i / n);
      const tuft = i % 4 < 2 && i < n - 3 ? 1 : 0; // mechones de lana
      if (pass) { px(x - tuft, y, 'L', 2 + tuft, 2); px(x + 2, y, 'W', 4 + tuft, 2); if (tuft) px(x + 3, y, 'L'); }
      else if (i > 2) px(x - 1 - tuft, y - 1, 'o', 8 + tuft * 2, 4);
    }
  },
  // El lazo, sobre la frente; slip lo desplaza de su sitio
  tie({ rows }, at, flip = false, slip = [0, 0]) {
    rows(llama.bow, Math.round(at.y - 7 + slip[1]), Math.round(at.x + (flip ? -6 : -5) + slip[0]), 0);
  },
  // La punta de la cinta, que cuelga hacia la nuca por detrás de la cabeza
  tail({ px }, at, flip = false, slip = [0, 0]) {
    const side = flip ? 1 : -1, knot = at.x + (flip ? 6 : 7) + slip[0];
    for (const pass of [0, 1]) for (let i = 0; i < 13; i++) {
      const x = knot - 2 + side * (4 + i * .7), y = at.y - 3 + slip[1] + i;
      if (!pass) px(x - 1, y - 1, 'o', 7, 3);
      else { px(x, y, 'y'); px(x + 1, y, i % 3 ? 'r' : 'R', 3); px(x + 4, y, 'y'); if (i % 4 === 2) px(x + 2, y, 'k'); }
    }
  },
  // face: '', cerrados, feliz, bostezo, susto, mofletes · ears: [izquierda, derecha], 0 gacha, 1 tiesa, 2 alerta y .5 sin el lazo delante · jaw: masca de lado
  face({ px, rows }, at, { face = '', ears = [1, 1], flip = false, jaw = 0 } = {}) {
    const X = Math.round(at.x), Y = Math.round(at.y);
    const dot = (x, y, color, w = 1, h = 1) => px(flip ? X + 14 - x - w : X + x, Y + y, color, w, h);
    ears.forEach((up, i) => {
      const x = i * 5 - 2, tall = { 1: 11, 2: 13 }[up] || 7; // asoman por encima del lazo
      if (up) { dot(x, -tall, 'o', 3, tall + 1); dot(x + 1, 1 - tall, 'W', 1, tall); }
      else { dot(x + (i ? 0 : -4), -1, 'o', 6, 3); dot(x + (i ? 0 : -3), 0, 'L', 5); }
    });
    rows(flip ? llama.head.map(row => [...row].reverse().join('')) : llama.head, Y, X, 0);
    dot(2, -2, 'o', 7, 3); dot(3, -1, 'W', 5, 3); dot(4, -2, 'W', 2); dot(7, 1, 'W', 2); dot(4, 1, 'L'); dot(7, 2, 'L'); // flequillo
    if (face === 'cerrados' || face === 'bostezo' || face === 'mofletes') { dot(6, 3, 'W'); dot(5, 4, 'e', 3); }
    if (face === 'feliz') { dot(6, 4, 'W'); dot(6, 3, 'e'); dot(5, 4, 'e'); dot(7, 4, 'e'); }
    if (face === 'susto') dot(6, 2, 'e', 1, 3);
    if (face === 'bostezo') { dot(8, 6, 'o', 6, 5); dot(9, 7, 'M', 4, 2); dot(9, 9, 'n', 4); }
    if (face === 'mofletes') { dot(6, 5, 'o', 6, 5); dot(7, 5, 'W', 4, 4); dot(7, 8, 'L', 4); }
    if (jaw) { dot(8 + jaw, 7, 'n', 5); dot(8 + jaw, 8, 'o', 5); }
  },
  // Librito tejido, de pie; leaf de 0 a 1 mientras pasa la hoja
  book({ px }, leaf = 0) {
    px(19, 24, SHADOW, 10, 2);
    px(19, 15, 'o', 9, 10); px(20, 15, 'p', 7); px(20, 16, 'q', 7, 8);
    px(20, 17, 'y', 7); px(20, 22, 'y', 7);
    for (let i = 0; i < 3; i++) { px(20 + i * 3, 19, 'v'); px(20 + i * 3, 20, 'g'); }
    if (leaf) {
      const a = mix(.3, 2.8, leaf);
      for (let i = 0; i <= 5; i++) { const x = 23 + Math.cos(a) * i, y = 15 - Math.sin(a) * i; px(x, y - 1, 'o', 2, 3); px(x, y, 'p', 1, 2); }
    }
  },
  mate({ px }, t) {
    px(28, 24, SHADOW, 8, 2);
    px(33, 14, 'c', 2); px(32, 15, 'c', 1, 4);
    px(29, 18, 'o', 6, 7); px(28, 19, 'o', 8, 5);
    px(29, 19, 't', 6, 5); px(30, 19, 'g', 4); px(29, 22, 'T', 6, 2); px(29, 21, 'y', 6);
    steam(px, 30, 17, t);
  },
  // Todo junto, de atrás hacia delante
  pose(kit, at, look = {}, { dy = 0, leaf = 0, slip } = {}) {
    llama.trunk(kit, dy);
    llama.book(kit, leaf);
    llama.tail(kit, at, look.flip, slip);
    llama.neck(kit, at, dy, look.flip);
    llama.face(kit, at, look);
    llama.tie(kit, at, look.flip, slip);
  },
  restingItem: (kit, t) => llama.mate(kit, t),

  // Gestos que solo hace la llama
  extras: { escupir: 30, masticar: 30, orejas: 22, sacudirse: 40 },
  poses: {
    leer(kit, f, t) {
      llama.pose(kit, { x: NEAR.x, y: NEAR.y + (t % 24 < 12 ? 0 : 1) }, { face: t % 36 - 18 ? '' : 'cerrados' });
    },
    // Baja el hocico y empuja la hoja
    pagina(kit, f) {
      const k = Math.sin(clamp(f / 6) * Math.PI);
      llama.pose(kit, glide(NEAR, { x: 11, y: 4 }, k), {}, { leaf: clamp(f / 6) });
    },
    // Brinca con las cuatro patas y el lazo suelta brillos
    celebrar(kit, f) {
      const { px } = kit, air = f < 24 ? Math.round(Math.abs(Math.sin(f * Math.PI / 8)) * 9) : 0;
      if (air > 2) for (const x of [-3, 2, 10, 15]) {
        const h = Math.min(air, 6);
        px(x, 23 - air, 'o', 4, h + 1); px(x + 1, 23 - air, 'W', 2, h - 2); px(x + 1, 21 - air + h, 'n', 2, 2);
      }
      llama.pose(kit, { x: NEAR.x, y: NEAR.y - air }, { face: 'feliz', ears: air > 4 ? [0, 0] : [1, 1] }, { dy: -air });
      if (f < 24) for (let i = 0; i < 14; i++) {
        const life = (f + i * 3) % 11, a = i * 2.4, d = 7 + life * 1.7;
        if (life > 9 || life > f) continue;
        const x = 12 + Math.cos(a) * d * 1.2, y = -7 - air + Math.sin(a) * d, color = i % 3 ? '#f7bd3b' : '#f3f3e6';
        px(x, y, color);
        if (life < 5) { px(x - 1, y, color, 3); px(x, y - 1, color, 1, 3); }
      }
    },
    // Sorbe el mate; al levantar la cabeza le sale vapor por la nariz
    objeto(kit, f, t) {
      const k = ease(Math.min(f / 6, (26 - f) / 6)), at = glide(NEAR, { x: 17, y: 7 }, k), sip = f > 7 && f < 19;
      llama.mate(kit, t);
      llama.pose(kit, at, { face: sip || f > 26 ? 'cerrados' : '', jaw: sip && f % 4 < 2 ? 1 : 0 });
      if (f > 25) for (let i = 0; i < 8; i++) {
        const life = f - 26 - (i >> 1) * 2;
        if (life < 0 || life > 9) continue;
        kit.px(23 + life * 1.1, 2 + (i % 2 ? 1 : -1) * life * .35 - life * .3, `rgba(243,234,210,${.75 - life * .07})`, life < 5 ? 2 : 3, 2);
      }
    },
    // Saca una ramita de la alforja y la lanza de un cabezazo
    fuego(kit, f) {
      const bag = { x: 0, y: 9 }, wind = { x: 6, y: -4 }, fling = { x: 13, y: 0 };
      const at = f < 6 ? glide(NEAR, bag, ease(f / 5)) : f < 11 ? glide(bag, wind, ease((f - 6) / 4))
        : f < 14 ? glide(wind, fling, ease((f - 10) / 2)) : glide(fling, NEAR, ease((f - 22) / 7));
      const flip = f > 1 && f < 8;
      llama.pose(kit, at, { flip, ears: f > 9 && f < 14 ? [0, 0] : [1, 1], face: f > 25 && f < 30 ? 'feliz' : '' });
      if (f > 4 && f < 12) kit.stick(at.x + (flip ? 0 : 13), at.y + 6, flip ? .5 : -.4);
      else if (f >= 12 && f < 18) {
        const k = (f - 11) / 7;
        kit.stick(mix(27, 58, k), mix(4, 14, k) - Math.sin(k * Math.PI) * 14, k * 7);
      }
    },
    // Alarga muchísimo el cuello y bosteza
    estirar(kit, f) {
      const k = ease(Math.min(f / 7, (30 - f) / 6)), wide = f > 8 && f < 22;
      llama.pose(kit, { x: NEAR.x + (wide ? Math.round(Math.sin(f * .7)) : 0), y: mix(NEAR.y, -13, k) },
        { face: wide ? 'bostezo' : k > .4 ? 'cerrados' : '', ears: k > .6 ? [0, 0] : [1, 1] });
    },
    despertar(kit, f) {
      const hop = f < 3 ? -3 : f < 5 ? -1 : 0;
      llama.pose(kit, { x: NEAR.x, y: NEAR.y + hop }, { face: 'susto', ears: [2, 2] }, { dy: hop });
      kit.px(32, -11 + hop, '#f7bd3b', 2, 5); kit.px(32, -5 + hop, '#f7bd3b', 2, 2);
    },
    // Cabecea y acaba con la cabeza sobre la manta
    dormir(kit, f, t) {
      const nod = f < 24 ? (f % 12 < 8 ? Math.min(3, Math.floor(f % 12 / 2)) : 0) : 0, down = ease((f - 24) / 10);
      const at = glide({ x: NEAR.x, y: NEAR.y + nod }, { x: 3, y: 9 + (t % 36 < 18 ? 0 : 1) }, down);
      llama.pose(kit, at, { face: f > 23 || nod > 1 ? 'cerrados' : '', ears: f > 23 ? [0, 0] : [1, 1] });
      if (f > 36) for (let i = 0; i < 3; i++) {
        const life = (f - 37 + i * 12) % 36 * 7 / 6;
        if (f - 37 < (3 - i) % 3 * 12) continue;
        kit.letterZ(21 + life * .25 + Math.sin(life * .25) * 2, 5 - life * .55, life < 12 ? 3 : life < 26 ? 4 : 5, `rgba(243,227,207,${clamp(1.3 - life / 38)})`);
      }
    },
    // Hincha los mofletes, escupe y la hoguera chisporrotea
    escupir(kit, f) {
      const { px } = kit, puff = f < 9, k = puff ? ease(f / 6) : 0, spit = f > 8 && f < 12;
      const at = puff ? glide(NEAR, { x: 5, y: -3 }, k) : spit ? { x: 13, y: 0 } : glide({ x: 13, y: 0 }, NEAR, ease((f - 12) / 6));
      llama.pose(kit, at, { face: puff && f > 2 ? 'mofletes' : f > 17 && f < 27 ? 'feliz' : '', ears: f > 2 && f < 14 ? [0, 0] : [1, 1] });
      if (f > 8 && f < SPLASH) for (let i = 0; i < 4; i++) {
        const j = clamp((f - 8 - i * .5) / (SPLASH - 8));
        if (j) px(mix(27, 58, j), mix(5, 14, j) - Math.sin(j * Math.PI) * 7, i ? '#a9d8e0' : '#e6fbff', i ? 1 : 3, i ? 1 : 2);
      }
      if (f >= SPLASH && f < SPLASH + 10) for (let i = 0; i < 12; i++) {
        const life = f - SPLASH - i % 3, a = -.3 - i * .23;
        if (life >= 0) px(58 + Math.cos(a) * life * 2.6, 9 + Math.sin(a) * life * 2.6 + life * life * .16, i % 2 ? '#ffd052' : '#fff3b0', life < 3 ? 2 : 1);
      }
    },
    // Masca de lado a lado mientras lee
    masticar(kit, f) { llama.pose(kit, NEAR, { jaw: [1, 0, -1, 0][(f >> 1) % 4], face: f % 15 > 12 ? 'cerrados' : '' }); },
    // Mueve una oreja, luego la otra y mira hacia el bosque
    orejas(kit, f) {
      const flick = f % 4 < 2 ? 0 : 1, look = f > 13 && f < 20;
      llama.pose(kit, NEAR, { ears: f < 6 ? [flick, 1] : f < 12 ? [1, flick] : look ? [2, 2] : [1, 1], flip: look });
    },
    // Se sacude, vuela lana, el lazo le tapa los ojos y lo aparta de un soplido
    sacudirse(kit, f) {
      const { px } = kit, shake = f < 13 ? [0, 2, 0, -2][f % 4] : 0, blow = f > 26 && f < 32;
      const up = f < 13 ? 0 : f < 32 ? ease((f - 12) / 3) : 1 - ease((f - 31) / 4);
      const at = { x: NEAR.x + shake, y: NEAR.y }, slip = [-shake, mix(0, 5, up) - (blow ? f % 2 * 2 : 0)];
      llama.pose(kit, at, { ears: f < 13 ? [f % 2, 1 - f % 2] : up > .5 ? [.5, .5] : [1, 1], face: blow ? 'mofletes' : f > 34 ? 'feliz' : '' }, { slip });
      if (f < 22) for (let i = 0; i < 12; i++) {
        const life = f - i % 6 * 2, a = i * 2.1;
        if (life > 0 && life < 11) px(10 + Math.cos(a) * (8 + life * 1.5), 10 + Math.sin(a) * (7 + life) + life * .5, i % 3 ? 'W' : 'L', life < 6 ? 2 : 1);
      }
      if (blow) for (let i = 0; i < 3; i++) px(24 + (f - 27) * 1.5 + i * 3, 1 - i * 2 - (f - 27), 'rgba(243,234,210,.7)', 3);
    },
  },
};

export const CHARACTERS = { lector, caballero: knight, esqueleto, mago, rey, llama };

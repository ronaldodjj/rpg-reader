/* Los personajes: dibujo, gestos y lo que llevan en las manos. reader.js los anima.
   Todos miden 22×25: 12 filas de cabeza y 13 de cuerpo, con los hombros en el mismo sitio.
   Letras comunes: o contorno · r manga · s mano (las usa el brazo, que se dibuja aparte). */
export const clamp = v => Math.max(0, Math.min(1, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const SHADOW = 'rgba(10,5,20,.45)';

/* ---------- Lector: capucha roja, libro y taza ---------- */
const lector = {
  colors: { o: '#1c0e1e', h: '#6e3a26', H: '#96553a', s: '#f6c79c', S: '#d9966f', e: '#1c0e1e', r: '#a32a42', R: '#6b1b36', l: '#d14b52', b: '#3f86cf', B: '#275a9c', w: '#f3f3e6', n: '#3a3358', N: '#252040', k: '#120a16', p: '#f3ead2', P: '#cbb894', g: '#f7bd3b', c: '#5d8f7a', C: '#3f6858', t: '#8a5230', T: '#5a321f' },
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
  // La hoja sube desde el lomo y cae al otro lado
  turnPage({ px }, f) {
    const a = mix(.35, 2.5, f / 6);
    for (let i = 0; i <= 6; i++) {
      const x = 17 + Math.cos(a) * i, y = 13 - Math.sin(a) * i;
      px(x, y - 1, 'o', 2, 3); px(x, y, 'p', 1, 2);
    }
    px(17 + Math.cos(a) * 6, 13 - Math.sin(a) * 6, 's', 2, 2);
  },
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
    const k = ease(Math.min((f - 5) / 5, (35 - f) / 5)), reach = ease(Math.min(f / 5, (40 - f) / 5));
    const sip = f > 11 && f < 28 && f % 9 < 6;
    const mx = mix(25, 14, k), my = mix(19, sip ? 7 : 10, k);
    rows(lector.head, 0, 0, 0);
    if (sip) lector.faces.cerrados({ px }, 0, 0);
    lector.mug(px, mx, my, t);
    arm(11, 14, mix(13, mx - 1, reach), mix(15, my + 3, reach));
  },
  faces: {
    cerrados({ px }, dx, dy) { for (const x of [8, 12]) { px(x + dx, 7 + dy, 's', 1, 2); px(x + dx, 8 + dy, 'o', 2); } },
    feliz({ px }, dx, dy) {
      for (const x of [8, 12]) { px(x + dx, 8 + dy, 's'); px(x + dx, 7 + dy, 'o', 2); px(x - 1 + dx, 8 + dy, 'o'); }
      px(10 + dx, 9 + dy, 'R', 2);
    },
    bostezo(kit, dx, dy) {
      lector.faces.cerrados(kit, dx, dy);
      kit.px(10 + dx, 10 + dy, 'o', 3, 2); kit.px(11 + dx, 11 + dy, 'R');
    },
    susto({ px }, dx, dy) { for (const x of [8, 12]) px(x + dx, 6 + dy, 'e'); },
  },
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
    const k = ease(Math.min((f - 5) / 5, (35 - f) / 5)), reach = ease(Math.min(f / 5, (40 - f) / 5));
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

export const CHARACTERS = { lector, caballero };

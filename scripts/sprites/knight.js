/* El caballero de la catedral, sentado en una roca con un libro en las manos y la espada clavada al lado. El dibujo está en knight-art.js;
   aquí se mueve por capas: respira, la capa le ondea, inclina el yelmo y usa el brazo del lado de la hoguera. */
import { EMBER, INK, RAMPS, breathe, capsule, createTable, ease, figure, flicker, hash, mix, point, rising } from './engine.js';
import { ARM, BODY, HAND, HEAD, SWORD, TONES } from './knight-art.js';
import { codex } from './seated.js';

const STEEL = ['#08090c', '#1a2024', '#3a444a', '#69767a', '#9ba6a3', '#d0b796', '#f6dfb6'];
const CHEST = 28;                        // fila por la que se estira el pecho al respirar
const BOOK = { cover: ['#12060a', '#2c0b12', '#56131b', '#8a2023', '#b8382c', '#e2704a'], gilt: RAMPS.gold };
const SHOULDER = [57, 21];

// Con la llamarada, lo que ya está teñido de fuego se enciende un poco más
const LIT = Object.fromEntries(Object.entries(TONES).map(([key, tone]) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16));
  const k = r - b > 45 && r > 120 ? 1.12 : 1;
  return [key, '#' + [r * k, g * k, b].map(v => Math.min(255, Math.round(v)).toString(16).padStart(2, '0')).join('')];
}));

/* La capa se hincha con el calor del fuego: una onda baja por su borde, sujeto arriba al hombro y abajo a la roca.
   phase va de 0 a 7 y vuelve a empezar. */
const CAPE = { top: 24, foot: 46, reach: 3.4 };
const caped = phase => BODY.rows.map((row, i) => {
  const k = (BODY.at[1] + i - CAPE.top) / (CAPE.foot - CAPE.top);
  if (k <= 0 || k >= 1) return row;
  const d = Math.round(Math.sin(k * Math.PI) * CAPE.reach * (.5 + .5 * Math.sin(phase / 8 * Math.PI * 2 - k * 4.2)));
  const x = [...row].findIndex(c => c !== '.');
  return d ? row.slice(0, x - d) + row.slice(x, x + 2) + row[x + 1].repeat(d - 1) + row[x + 2] + row.slice(x + 2) : row;
});
const wave = f => Math.floor(f / 3) % 8;
// Brasa que asoma por la rendija de la visera, tenue o viva
const EYES = [null, ['#5a1c10', '#9c3414', '#c2501a', '#8a2c12'], ['#c23a12', '#ff8a1c', '#ffd64e', '#ff7a18']];

/* p: by alza los hombros · hx, hy mueven el yelmo · glow aviva la luz · cape: onda de la capa · eyes: brillo de la visera
   arm: [codo, mano], o null si descansa · front: el brazo pasa por delante del libro
   glint: brillo que baja por la hoja · stick: rama [x, y, ángulo] · sparks: chispas [[x, y, color]] · breath: vaho */
function draw(p) {
  const k = createTable(p), tones = p.glow ? LIT : TONES;
  const layer = ({ at: [x, y], rows }, dx = 0, dy = 0) => k.grid(rows, x + dx, y + dy, tones);

  layer(SWORD);
  if (p.glint) for (let q = 0; q < 4; q++) {
    const y = 28 + p.glint * 5 + q, x = Math.round(75.4 - (y - 34) * .27);
    k.set(x, y, '#fffaf0'); if (q === 1) { k.set(x - 1, y, '#e8dcc6'); k.set(x + 1, y, '#e8dcc6'); }
  }

  // Al respirar suben los hombros y la fila del pecho rellena el hueco
  const rows = caped(p.cape), [x, y] = BODY.at, cut = CHEST - y;
  k.grid(rows.slice(cut), x, y + cut, tones);
  for (let q = p.by; q < 0; q++) k.grid([rows[cut]], x, CHEST + q, tones);
  k.grid(rows.slice(0, cut), x, y + p.by, tones);

  layer(HEAD, p.hx, p.by + p.hy);
  if (p.eyes) for (const [X, Y] of [[51, 13], [53, 13], [54, 13], [55, 13], [56, 14], [53, 15], [54, 15], [55, 15]]) k.set(X + p.hx, Y + p.by + p.hy, INK);
  if (p.eyes) [[52, 14], [53, 14], [54, 14], [55, 14]].forEach(([X, Y], i) => k.set(X + p.hx, Y + p.by + p.hy, EYES[p.eyes][i]));

  const drawArm = () => {
    if (!p.arm) { layer(ARM); return; }
    const [elbow, hand] = p.arm, [sx, sy] = SHOULDER, dx = hand[0] - elbow[0], dy = hand[1] - elbow[1], n = Math.hypot(dx, dy) || 1;
    k.part(capsule(sx, sy + 5 + p.by, 3, ...elbow, 2.7), STEEL, { round: 3, lit: 1.1, bump: (a, b) => ((a + b) & 1) * .5 }); // malla
    k.part(capsule(...elbow, 2.9, hand[0] - dx / n * 2, hand[1] - dy / n * 2, 2.3), STEEL, { round: 3, lit: 1.3 });
    k.part(capsule(...elbow, 2.6, elbow[0] + .1, elbow[1], 2.6), STEEL, { round: 2.4, lit: 1.1 });
    k.part(capsule(...hand, 2.3, hand[0] + dx / n, hand[1] + dy / n, 2.1), STEEL, { round: 2, lit: 1 });
  };
  // La mano no suelta el libro: cuando lo baja, resbala hacia el canto
  const drawBook = () => { k.shift(3, p.book.y, () => codex(k, { y: -5, leaf: p.book.leaf }, BOOK)); layer(HAND, 0, Math.min(p.book.y, 2)); };
  if (p.front) { drawBook(); drawArm(); } else { drawArm(); drawBook(); }

  // Contorno negro por fuera y contraluz frío en la espalda, para que se despegue del muro
  const edge = [], back = [];
  for (let Y = 0; Y < 90; Y++) for (let X = 0; X < 100; X++) {
    if (!k.get(X, Y)) { if (k.get(X - 1, Y) || k.get(X + 1, Y) || k.get(X, Y - 1) || k.get(X, Y + 1)) edge.push([X, Y]); }
    else if (X < 66 && Y < 62 && !k.get(X - 1, Y) && !(X > 56 && Y > 30)) back.push([X, Y]);
  }
  for (const [X, Y] of back) k.put(X, Y, Y < 40 ? '#a9b8cc' : '#66728a');
  for (const [X, Y] of edge) k.put(X, Y, INK);

  // Sombra al pie de la roca y de las botas, que pisan más atrás que el borde del dibujo
  for (let y = 62; y < 75; y++) for (let x = 6; x < 80; x++) if (((x - 42) / 37) ** 2 + ((y - 73) / 9) ** 2 < 1) k.veil(x, y, [8, 5, 12], .5);
  k.loose(p, [59, 12]);
  return k.bake();
}

/* ---------- Poses ---------- */
const READ = { by: 0, hx: 0, hy: 0, glow: 0, cape: 0, eyes: 0, front: false, arm: null, glint: 0, book: { y: 0, leaf: 0 } };
const DOWN = [[62, 34], [57, 43]];       // el brazo que se mueve sale y vuelve a donde descansa el dibujado
const way = (a, b, k) => [point(a[0], b[0], k), point(a[1], b[1], k)];
const reach = (to, k) => k > .05 ? way(DOWN, to, k) : null;

const POSES = {
  // Lee
  leer: t => ({ ...READ, by: breathe(t), hy: t % 36 > 19 && t % 36 < 34 ? 1 : 0, glow: flicker(t), cape: wave(t), eyes: t > 7 && t < 24 ? (t > 11 && t < 20 ? 2 : 1) : 0, glint: t > 40 && t < 47 ? t - 40 : 0 }),
  // Pasa la hoja
  pagina: f => ({ ...READ, cape: wave(f), hy: f > 0 && f < 5 ? (f > 1 && f < 4 ? 2 : 1) : 0, hx: f > 1 && f < 4 ? 1 : 0, book: { y: 0, leaf: f / 6 } }),
  // Puño al pecho, inclina el yelmo y suben pavesas
  celebrar(f) {
    const k = ease(Math.min(f / 5, (25 - f) / 5));
    return { ...READ, arm: reach([[62, 28], [51, 24]], k), hy: Math.round(2 * k), cape: wave(f), eyes: k > .8 ? 2 : k > .3 ? 1 : 0, glow: f % 4 < 2 ? 1 : 0, glint: f > 8 && f < 15 ? f - 8 : 0, sparks: rising(f, EMBER) };
  },
  // Apoya la mano en la empuñadura y la luz recorre la hoja
  objeto(f) {
    const k = ease(Math.min(f / 7, (39 - f) / 7)), held = f > 8 && f < 31, sparks = [];
    if (f > 13 && f < 22) for (let i = 0; i < 3; i++) if (hash(f, i) > .4) sparks.push([75 - (f - 13) * 1.1 + hash(f, i + 9) * 6, 34 + (f - 13) * 3.6 - hash(f, i + 20) * 4, EMBER[i]]);
    return { ...READ, arm: reach([[66, 33], [76, 26]], k), hx: held ? 1 : 0, hy: held ? -1 : 0, cape: wave(f), eyes: held ? 1 : 0, glow: flicker(f), glint: f > 12 && f < 20 ? f - 12 : 0, sparks };
  },
  // Toma una rama del suelo, coge impulso y la echa al fuego
  fuego(f) {
    const low = [[64, 38], [68, 50]], back = [[66, 31], [65, 20]], cast = [[66, 30], [76, 28]];
    const a = f < 6 ? reach(low, ease(f / 5)) : f < 11 ? way(low, back, ease((f - 5) / 5)) : f < 26 ? way(back, cast, ease((f - 10) / 2)) : reach(cast, 1 - ease((f - 26) / 7));
    const k = (f - 11) / 7, down = ease(Math.min(f / 4, (33 - f) / 6)); // el libro baja al regazo y deja sitio al brazo
    const stick = f < 5 ? null : f < 12 ? [a[1][0] + 3, a[1][1] - 1, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(78, 102, k), mix(26, 66, k) - Math.sin(k * Math.PI) * 14, k * 7] : null;
    return { ...READ, arm: a, front: down > .2, book: { y: Math.round(down * 7), leaf: 0 }, cape: wave(f), eyes: f > 18 && f < 27 ? 2 : 0, stick, hx: f > 10 && f < 24 ? 1 : 0, hy: f > 2 && f < 8 ? 2 : 0, glow: f > 18 && f < 30 ? 1 : 0 };
  },
  // Se yergue, alza el yelmo hacia el eclipse y suelta el aire
  estirar(f) {
    const k = ease(Math.min(f / 6, (30 - f) / 6));
    return { ...READ, by: -Math.round(k * 2), hy: -Math.round(k), hx: k > .5 ? 1 : 0, cape: wave(f), eyes: k > .9 ? 2 : k > .4 ? 1 : 0, breath: f > 11 && f < 20 ? f - 11 : 0 };
  },
  despertar: f => ({ ...READ, by: f < 3 ? -2 : f < 6 ? -1 : 0, hy: f < 4 ? -1 : 0, cape: wave(f), eyes: f < 7 ? 2 : 1, glow: f < 5 ? 1 : 0 }),
  // Cabecea y se queda dormido, con la barbilla en el pecho
  dormir(f) {
    const deep = f >= 24, nod = deep ? 3 : f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0;
    return { ...READ, by: deep ? breathe(f) : 0, hy: nod, hx: nod > 1 ? 1 : 0, cape: wave(f), glow: flicker(f), book: { y: deep ? 2 : 0, leaf: 0 }, breath: deep && f % 36 < 9 ? f % 36 : 0 };
  },
};

export const knight = figure(draw, POSES, [31, -2]);

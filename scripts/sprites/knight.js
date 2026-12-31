/* El caballero de la catedral, sentado en una roca con la espada clavada al lado. El dibujo está en knight-art.js;
   aquí se mueve por capas: respira, inclina el yelmo y usa el brazo del lado de la hoguera. */
import { EMBER, RAMPS, breathe, capsule, createTable, ease, figure, flicker, hash, mix, point, rising } from './engine.js';
import { ARM, BODY, HEAD, SWORD, TONES } from './knight-art.js';

const STEEL = ['#0f1215', '#232a2e', '#3f484c', '#626d6d', '#868e87', '#b59a80', '#dcc6a4'];
const CHEST = 28;                        // fila por la que se estira el pecho al respirar
const SHOULDER = [57, 21];

// Con la llamarada, lo que ya está teñido de fuego se enciende un poco más
const LIT = Object.fromEntries(Object.entries(TONES).map(([key, tone]) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16));
  const k = r - b > 45 && r > 120 ? 1.12 : 1;
  return [key, '#' + [r * k, g * k, b].map(v => Math.min(255, Math.round(v)).toString(16).padStart(2, '0')).join('')];
}));

/* p: by alza los hombros · hx, hy mueven el yelmo · glow aviva la luz · arm: [codo, mano], o null si descansa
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
  const [x, y] = BODY.at, cut = CHEST - y;
  k.grid(BODY.rows.slice(cut), x, y + cut, tones);
  for (let q = p.by; q < 0; q++) k.grid([BODY.rows[cut]], x, CHEST + q, tones);
  k.grid(BODY.rows.slice(0, cut), x, y + p.by, tones);

  layer(HEAD, p.hx, p.by + p.hy);

  if (!p.arm) layer(ARM);
  else {
    const [elbow, hand] = p.arm, [sx, sy] = SHOULDER, dx = hand[0] - elbow[0], dy = hand[1] - elbow[1], n = Math.hypot(dx, dy) || 1;
    k.part(capsule(sx, sy + 5 + p.by, 3, ...elbow, 2.7), STEEL, { round: 3, lit: .7, bump: (a, b) => ((a + b) & 1) * .5 }); // malla
    k.part(capsule(...elbow, 2.9, hand[0] - dx / n * 2, hand[1] - dy / n * 2, 2.3), STEEL, { round: 3, lit: 1 });
    k.part(capsule(...elbow, 2.6, elbow[0] + .1, elbow[1], 2.6), STEEL, { round: 2.4, lit: 1.1 });
    k.part(capsule(...hand, 2.3, hand[0] + dx / n, hand[1] + dy / n, 2.1), STEEL, { round: 2, lit: 1 });
  }
  // Sombra al pie de la roca y de las botas, que pisan más atrás que el borde del dibujo
  for (let y = 62; y < 75; y++) for (let x = 6; x < 80; x++) if (((x - 42) / 37) ** 2 + ((y - 73) / 9) ** 2 < 1) k.veil(x, y, [8, 5, 12], .5);
  k.loose(p, [59, 12]);
  return k.bake();
}

/* ---------- Poses ---------- */
const READ = { by: 0, hx: 0, hy: 0, glow: 0, arm: null, glint: 0 };
const DOWN = [[62, 34], [57, 43]];       // el brazo que se mueve sale y vuelve a donde descansa el dibujado
const way = (a, b, k) => [point(a[0], b[0], k), point(a[1], b[1], k)];
const reach = (to, k) => k > .05 ? way(DOWN, to, k) : null;

const POSES = {
  // Mira el fuego
  leer: t => ({ ...READ, by: breathe(t), hy: t % 36 > 19 && t % 36 < 34 ? 1 : 0, glow: flicker(t), glint: t > 40 && t < 47 ? t - 40 : 0 }),
  // Asiente a cada frase
  pagina: f => ({ ...READ, hy: f > 0 && f < 5 ? (f > 1 && f < 4 ? 2 : 1) : 0, hx: f > 1 && f < 4 ? 1 : 0 }),
  // Puño al pecho, inclina el yelmo y suben pavesas
  celebrar(f) {
    const k = ease(Math.min(f / 5, (25 - f) / 5));
    return { ...READ, arm: reach([[61, 34], [51, 30]], k), hy: Math.round(2 * k), glow: f % 4 < 2 ? 1 : 0, glint: f > 8 && f < 15 ? f - 8 : 0, sparks: rising(f, EMBER) };
  },
  // Apoya la mano en la empuñadura y la luz recorre la hoja
  objeto(f) {
    const k = ease(Math.min(f / 7, (39 - f) / 7)), held = f > 8 && f < 31, sparks = [];
    if (f > 13 && f < 22) for (let i = 0; i < 3; i++) if (hash(f, i) > .4) sparks.push([75 - (f - 13) * 1.1 + hash(f, i + 9) * 6, 34 + (f - 13) * 3.6 - hash(f, i + 20) * 4, EMBER[i]]);
    return { ...READ, arm: reach([[66, 33], [76, 26]], k), hx: held ? 1 : 0, hy: held ? -1 : 0, glow: flicker(f), glint: f > 12 && f < 20 ? f - 12 : 0, sparks };
  },
  // Toma una rama del suelo, coge impulso y la echa al fuego
  fuego(f) {
    const low = [[64, 38], [68, 50]], back = [[66, 31], [65, 20]], cast = [[66, 30], [76, 28]];
    const a = f < 6 ? reach(low, ease(f / 5)) : f < 11 ? way(low, back, ease((f - 5) / 5)) : f < 26 ? way(back, cast, ease((f - 10) / 2)) : reach(cast, 1 - ease((f - 26) / 7));
    const k = (f - 11) / 7;
    const stick = f < 5 ? null : f < 12 ? [a[1][0] + 3, a[1][1] - 1, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(78, 102, k), mix(26, 66, k) - Math.sin(k * Math.PI) * 14, k * 7] : null;
    return { ...READ, arm: a, stick, hx: f > 10 && f < 24 ? 1 : 0, hy: f > 2 && f < 8 ? 2 : 0, glow: f > 18 && f < 30 ? 1 : 0 };
  },
  // Se yergue, alza el yelmo hacia el eclipse y suelta el aire
  estirar(f) {
    const k = ease(Math.min(f / 6, (30 - f) / 6));
    return { ...READ, by: -Math.round(k * 2), hy: -Math.round(k), hx: k > .5 ? 1 : 0, breath: f > 11 && f < 20 ? f - 11 : 0 };
  },
  despertar: f => ({ ...READ, by: f < 3 ? -2 : f < 6 ? -1 : 0, hy: f < 4 ? -1 : 0, glow: f < 5 ? 1 : 0 }),
  // Cabecea y se queda dormido, con la barbilla en el pecho
  dormir(f) {
    const deep = f >= 24, nod = deep ? 3 : f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0;
    return { ...READ, by: deep ? breathe(f) : 0, hy: nod, hx: nod > 1 ? 1 : 0, glow: flicker(f), breath: deep && f % 36 < 9 ? f % 36 : 0 };
  },
};

export const knight = figure(draw, POSES, [31, -2]);

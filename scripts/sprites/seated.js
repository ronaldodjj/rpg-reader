/* Lo que comparten los que leen sentados y con hábito: cuerpo, texto y gestos. Cada personaje pone lo suyo encima. */
import { EMBER, INK, RAMPS, arm, breathe, capsule, createTable, ease, flicker, hash, mix, noise, poly, rising } from './engine.js';

const { page: BO, rock: RO, black: BK } = RAMPS;
export const folds = (x, y) => Math.sin(x * .62 - y * .11 + noise(x * .16, y * .09) * 5) * .75;

/* ---------- Textos: se ven de frente, como si asomaran hacia nosotros ---------- */
// Códice abierto. leaf: la hoja que pasa, de 0 a 1 · line: cambia los renglones
export function codex(k, { y = 0, leaf = 0, line = 0 }, { cover, ink = BO[1], initial = '#a92a26', page = BO }) {
  k.shift(0, y, () => {
    k.part(poly([[45, 41], [55, 45], [66, 38], [67, 49], [56, 56], [45, 52]]), cover, { round: 2, lit: 1.2 });
    k.part(poly([[46, 40], [51, 40.4], [55.4, 44], [55, 53.6], [50, 51], [46, 50.6]]), page, { round: 2, lit: 1.5 });
    k.part(poly([[55.6, 44], [59, 39], [65, 36.6], [65.6, 47], [60, 49.6], [55.2, 53.6]]), page, { round: 2, lit: 1.35 });
    k.line(55.4, 44, 55, 54, '#4a3520');
    for (let q = 0; q < 4; q++) {
      k.line(48, 43 + q * 2, 48 + 2 + hash(q + line, 5) * 3, 43.4 + q * 2, ink);
      k.line(58, 44 + q * 2 - 1.4, 58 + 3 + hash(q + line, 6) * 2.4, 42 + q * 2 - 1.4, ink);
    }
    k.set(48, 43, initial); k.set(48, 44, initial); k.set(49, 43, initial);
    if (leaf > 0 && leaf < 1) { const a = leaf * Math.PI, c = Math.cos(a) * 9.5, s = Math.sin(a) * 7; k.part(poly([[55.4, 44], [55.4 + c, 41 - s], [55.2 + c, 50 - s], [55, 53.6]]), page, { round: 1.5, lit: 1.6 }); }
  });
}
export function closedBook(k, cover, clasp) {
  k.part(poly([[39, 50.6], [52, 49.4], [54, 53.6], [41, 55]]), cover, { round: 2, lit: 1.2 });
  k.line(41, 54.6, 53.6, 53.2, BO[4]); k.line(41, 55.6, 54, 54.2, cover[1]);
  k.set(47, 51, clasp); k.set(48, 52, clasp); k.set(46, 52, clasp);
}
// Pliego ancho sin enrollar del todo
export function sheet(k, { y = 0, line = 0 }, { wide = 0, mark, torn = 0, lit = 1.6 } = {}) {
  k.shift(0, y, () => {
    const r = 63 + wide, foot = torn ? [[60, 53], [58, 57], [56, 54], [54, 58]] : [[59, 56], [54, 57]];
    k.part(poly([[50 - wide * .4, 35], [r, 32], [r + 1, 45], [r - 1, 52], ...foot, [51 - wide * .4, 47]]), BO, { round: 1.6, lit, bump: (x, y) => Math.sin(y * .4) * 1.1 });
    if (mark) mark(k, line);
    else for (let q = 0; q < 6; q++) { const Y = 38 + q * 2.5; k.line(54, Y + .6, 57 + hash(q + line, 2) * 3, Y - .2, BO[1]); }
    k.part(capsule(50 - wide * .4, 35, 1.5, r, 32, 1.5), BO, { round: 1.6, lit: 1.1 });
    if (!torn) k.part(capsule(53, 57, 1.4, r - 3, 55.6, 1.4), BO, { round: 1.5 });
  });
}
export function rolled(k, tie) { k.part(capsule(38, 53.4, 2, 52, 51.6, 2), BO, { round: 2, lit: 1.15 }); k.line(45, 50.6, 45.6, 54.4, tie); }

/* ---------- Brazos: manga ancha y mano ---------- */
export function sleeve(k, from, [e, h], { ramp, hand, r = [3.8, 4, 3.2], cuff, lit = 1.1, bone }) {
  const len = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, ux = (h[0] - e[0]) / len, uy = (h[1] - e[1]) / len;
  const on = (d, w = 0) => [e[0] + ux * d - uy * w, e[1] + uy * d + ux * w];
  if (bone) { // brazo descarnado: dos huesos y la muñeca
    k.part(capsule(...from, 2, ...e, 1.5), hand, { round: 1.6, lit });
    k.part(capsule(...on(0, -1), 1.1, ...on(len - 2, -.8), .9), hand, { round: 1.2, lit }); k.part(capsule(...on(0, 1.2), 1.1, ...on(len - 2, 1), .9), hand, { round: 1.2, lit: lit * .8 });
    k.part(capsule(...e, 2, e[0] + .1, e[1], 2), hand, { round: 1.8, lit });
  }
  k.part(capsule(...on(len - 3), 1.8, ...on(len + 1), 1.8), hand, { round: 2, lit: lit * 1.05 });
  for (const q of [-1.2, .6]) k.line(...on(len + 1.6, q), ...on(len + 3.6, q), hand[q < 0 ? 4 : 3]);
  if (bone) return;
  k.part(capsule(...from, r[0], ...e, r[1]), ramp, { round: 4, lit, bump: folds });
  k.part(capsule(...e, r[1], ...on(len - 4), r[2]), ramp, { round: 4, lit, bump: folds });
  if (cuff) k.line(...on(len - 1.6, -r[2] + .4), ...on(len - 1.6, r[2] - .4), cuff);
}

/* ---------- Cuerpo ---------- */
export function seated(p, c) {
  const k = createTable(p), up = paint => k.shift(0, p.by, paint), robe = c.robe, under = c.under || BK;
  c.seat(k, p);
  if (c.back) c.back(k, p);
  // Pierna lejana, estirada hacia el fuego; objeto y brazo lejano
  if (c.farLeg) c.farLeg(k); else {
    k.part(poly([[36, 51], [54, 51], [60, 55], [69, 69], [64, 73], [53, 61], [36, 60]]), under, { round: 4, lit: .8, bump: folds });
    k.part(poly([[64, 70], [68, 67], [72, 65.6], [74, 68], [72, 76.6], [66, 77]]), c.shoe || RAMPS.leather, { round: 2.4, lit: .75 });
  }
  if (c.item) c.item(k, p);
  up(() => sleeve(k, [45, 36], p.far, { ...c.arm, ramp: c.arm.far || c.arm.ramp, lit: .85 }));
  // Torso
  up(() => { if (c.torso) c.torso(k, p); else k.part(poly([[24, 34], [32, 27.6], [42, 28], [47.4, 33], [47.6, 44], [46, 54], [25, 55], [23, 44]]), robe, { round: 8, lit: 1.05, bump: folds }); });
  // Falda del hábito y pie cercano
  if (c.skirt) c.skirt(k, p); else {
    k.part(poly([[58, 71], [62, 69], [67, 67.6], [69, 70], [67, 76.6], [59, 77]]), c.shoe || RAMPS.leather, { round: 2.4, lit: 1 });
    k.part(poly([[24, 52], [45, 50.6], [52, 52.6], [56, 57], [60, 64], [64, 70.6], [58, 74], [54, 70], [50, 66], [46, 68], [42, 64], [37, 66], [32, 63], [25, 62]]), robe, { round: 6, lit: 1.1, bump: folds });
  }
  if (c.belt) c.belt(k, p);
  if (p.text) c.text(k, p.text, p); else c.closed(k, p);
  k.shift(p.hx, p.by + p.hy, () => c.head(k, p));
  up(() => { sleeve(k, [24.6, 38], p.near, { lit: 1.25, ...c.arm }); if (c.mantle) c.mantle(k, p); });
  k.rim(c.cold, c.coldLow);
  if (c.over) c.over(k, p);
  k.loose(p, c.mouth);
  return k.bake();
}

/* ---------- Gestos comunes ----------
   face: '' despierto, 'shut' ojos cerrados, 'wide' sobresalto */
export function gestures({ near = [[25, 51], [46, 49]], far = [[52, 44], [59, 48]], leafs = true, motes = EMBER, sleepy = true, own = {}, item }) {
  const READ = { by: 0, hx: 0, hy: 0, glow: 0, face: '', near, far, text: { y: 0, leaf: 0, line: 0 } };
  const REST = { ...READ, near: [[24.4, 51], [41, 51]], far: [[50, 45], [52, 51]], text: null };
  return {
    leer: t => ({ ...READ, by: breathe(t), hy: t % 36 > 19 && t % 36 < 34 ? 1 : 0, glow: flicker(t), face: t % 36 === 18 ? 'shut' : '', ...own.leer?.(t) }),
    pagina(f) {
      const k = Math.sin(f / 6 * Math.PI);
      return { ...READ, far: arm(far, leafs ? [[54, 42], [58, 38]] : [[52, 47], [56, 53]], k), text: { y: 0, leaf: leafs ? f / 6 : 0, line: f > 2 ? f + 2 : 0 }, hy: f > 1 && f < 5 ? 1 : 0, ...own.pagina?.(f) };
    },
    // Mano al pecho, inclina la cabeza y suben motas
    celebrar(f) {
      const k = ease(Math.min(f / 5, (26 - f) / 5));
      return { ...REST, near: arm(REST.near, [[25, 51], [37, 41]], k), hy: Math.round(2 * k), hx: k > .6 ? 1 : 0, face: k > .7 ? 'shut' : '', glow: f % 4 < 2 ? 1 : 0, sparks: rising(f, motes, 18), ...own.celebrar?.(f, k) };
    },
    objeto: f => item(f, REST, READ),
    fuego(f) {
      const low = [[52, 47], [58, 60]], back = [[52, 40], [53, 29]], cast = [[55, 38], [65, 36]];
      const a = f < 6 ? arm(REST.far, low, ease(f / 5)) : f < 11 ? arm(low, back, ease((f - 5) / 5)) : f < 26 ? arm(back, cast, ease((f - 10) / 2)) : arm(cast, REST.far, ease((f - 26) / 7));
      const [x, y] = a[1], k = (f - 11) / 7;
      const stick = f < 5 ? null : f < 12 ? [x + 3, y - 1, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(68, 102, k), mix(34, 66, k) - Math.sin(k * Math.PI) * 16, k * 7] : null;
      return { ...REST, far: a, stick, hx: f > 10 && f < 24 ? 1 : 0, hy: f > 2 && f < 8 ? 2 : 0, glow: f > 18 && f < 30 ? 1 : 0 };
    },
    // Baja el texto, se yergue y respira hondo
    estirar(f) {
      const k = ease(Math.min(f / 6, (30 - f) / 6)), d = Math.round(k * 4);
      return { ...READ, by: -Math.round(k * 2), hy: -Math.round(k), hx: k > .5 ? -1 : 0, near: arm(near, [near[0], [near[1][0], near[1][1] + 6]], k), far: arm(far, [far[0], [far[1][0], far[1][1] + 6]], k), text: { y: d, leaf: 0, line: 0 }, face: f > 9 && f < 21 ? 'shut' : '', breath: sleepy && f > 11 && f < 20 ? f - 11 : 0 };
    },
    despertar: f => ({ ...READ, by: f < 3 ? -2 : f < 6 ? -1 : 0, hy: f < 4 ? -1 : 0, face: f < 7 ? 'wide' : '', glow: f < 5 ? 1 : 0 }),
    dormir(f) {
      const deep = f >= 24, nod = deep ? 3 : f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0, d = deep ? 3 : 0;
      return { ...READ, by: deep ? breathe(f) : 0, hy: nod, hx: nod > 1 ? 1 : 0, near: [near[0], [near[1][0], near[1][1] + d]], far: [far[0], [far[1][0], far[1][1] + d]], text: { y: d, leaf: 0, line: 0 }, face: nod ? 'shut' : '', glow: flicker(f), breath: sleepy && deep && f % 36 < 9 ? f % 36 : 0, ...own.dormir?.(f, deep) };
    },
  };
}
/* Asiento con respaldo reclinado y cojín. De madera se ve el hueco entre las patas; solid lo hace de piedra maciza. */
export function chair(k, { frame = RAMPS.leather, cushion, solid, trim }) {
  const grain = solid ? (x, y) => noise(x / 3, y / 3) * 1.6 : (x, y) => Math.sin(x * 1.4 + y * .2) * .3;
  if (solid) { k.part(poly([[11, 61], [46, 60], [45, 77], [9, 77]]), frame, { round: 3, lit: .95, bump: grain }); k.line(11, 69, 45, 69, INK); }
  else {
    for (const x of [20, 39]) k.part(capsule(x, 63, 1.4, x, 74, 1.2), frame, { round: 1.4, lit: .6 });
    k.line(15, 71, 44, 71, frame[1]); k.line(15, 72, 44, 72, frame[2]);
    for (const x of [14, 44]) k.part(poly([[x - 2, 62], [x + 2, 62], [x + 1.6, 77], [x - 1.6, 77]]), frame, { round: 1.6, lit: 1.25 });
  }
  k.part(poly([[5.6, 31], [7, 26], [11, 23], [16, 23.4], [19.6, 27], [27, 61], [13, 63]]), frame, { round: 3, lit: 1.3, bump: grain });
  k.part(poly([[9.4, 31], [11.6, 27.4], [15.6, 27.6], [24, 58], [16, 59]]), cushion, { round: 3, lit: 1.2, bump: folds });
  if (trim) for (const [x, y] of [[8, 28], [11, 25], [15, 25], [18, 28]]) k.set(x, y, trim);
  k.part(poly([[11, 60], [47, 59], [48, 63.4], [11, 64.4]]), frame, { round: 2, lit: 1.25 });
  k.part(poly([[15, 56.6], [45, 55.6], [48, 59], [46, 60.6], [14, 61]]), cushion, { round: 2.4, lit: 1.25 });
}

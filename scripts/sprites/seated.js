/* Lo que comparten los que leen sentados y con hábito: cuerpo, texto y gestos. Cada personaje pone lo suyo encima. */
import { EMBER, INK, RAMPS, arm, breathe, capsule, createTable, ease, flicker, hash, mix, noise, poly, rising } from './engine.js';

const { page: BO, rock: RO, black: BK } = RAMPS;
export const folds = (x, y) => Math.sin(x * .62 - y * .11 + noise(x * .16, y * .09) * 5) * .75;

export const LOW = 14; // sentados en el suelo: cuánto baja de la mesa de dibujo todo lo que va por encima de las piernas

/* ---------- Textos ---------- */
// Códice abierto hacia quien lee: a nosotros nos tocan las tapas y el lomo. leaf: la hoja que pasa, de 0 a 1
export function codex(k, { y = 0, leaf = 0 }, { cover, gilt = RAMPS.gold, page = BO, emblem = [[0, 3], [-1, 5], [1, 5], [0, 4], [0, 5], [0, 6], [0, 7]] }) {
  k.shift(0, y, () => {
    // Canto de las hojas, que asoma por arriba
    k.part(poly([[47.4, 36], [52, 36.4], [56, 39.4], [60, 35.6], [65, 34], [65, 40], [56, 45], [47.4, 42]]), page, { round: 1.6, lit: 1.35 });
    k.line(48, 37.4, 55, 40.4, page[2]); k.line(57, 40, 64, 35.6, page[2]);
    if (leaf > 0 && leaf < 1) { const a = leaf * Math.PI, c = Math.cos(a) * 9, s = Math.sin(a) * 7; k.part(poly([[53.6, 41], [54 + c, 36 - s * .7], [58 + c, 35.4 - s * .7], [58.4, 41]]), page, { round: 1.4, lit: 1.6 }); }
    k.part(poly([[45.6, 38], [55.6, 41.6], [55.6, 56.6], [45.6, 52.6]]), cover, { round: 1.6, lit: 1.15 });
    k.part(poly([[56.4, 41.6], [66.6, 36.6], [66.6, 51.4], [56.4, 56.6]]), cover, { round: 1.6, lit: 1.5 });
    // Lomo con nervios, y filete y florón dorados en cada tapa
    k.part(capsule(56, 42, 1.3, 56, 56, 1.3), cover, { round: 1.4, lit: 1.7 });
    for (const q of [44, 48, 52]) k.line(55, q, 57, q, gilt[3]);
    for (const [x0, x1, m, g] of [[47.4, 53.6, .38, gilt[2]], [58.4, 64.8, -.48, gilt[3]]]) {
      const at = (x, v) => [x, (m > 0 ? 40.6 : 42.4) + (x - x0) * m + v];
      k.line(...at(x0, 0), ...at(x1, 0), g); k.line(...at(x0, 10), ...at(x1, 10), g); k.line(...at(x0, 0), ...at(x0, 10), g); k.line(...at(x1, 0), ...at(x1, 10), g);
      const c = (x0 + x1) / 2; for (const [dx, dy] of emblem) k.set(...at(c + dx, dy), gilt[4]);
    }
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
// Piernas cruzadas en el suelo: la rodilla lejana, el muslo cercano y el pie que asoma por delante
export const crossed = {
  far(k, ramp, lit = .8) { k.part(capsule(36, 67, 6, 59, 69.4, 5), ramp, { round: 4.6, lit, bump: folds }); k.part(capsule(59, 70, 4.6, 48, 74, 3), ramp, { round: 4, lit, bump: folds }); },
  near(k, ramp, shoe) {
    k.part(poly([[55, 71.6], [60, 70.6], [66, 73], [67.6, 75.4], [66, 77], [54, 77]]), shoe, { round: 2.2, lit: 1.1 });
    k.part(capsule(48, 73, 3.8, 56, 74, 3), ramp, { round: 3.4, lit: 1.15, bump: folds });
    k.part(poly([[20, 66], [27, 62], [40, 62.6], [50, 66], [54, 70.4], [52, 75], [46, 77], [20, 77], [16, 72]]), ramp, { round: 6.4, lit: 1.12, bump: folds });
  },
};
// Lo que hay entre el cuerpo y las losas: un cojín, una piel, una capa doblada
export function rug(k, ramp, trim) {
  k.part(poly([[7, 74.6], [13, 71.6], [60, 71.6], [71, 74], [72, 76], [66, 78], [12, 78]]), ramp, { round: 3, lit: 1.15, bump: folds });
  if (trim) for (let x = 11; x < 69; x += 2) k.set(x, 77, trim);
}

export function seated(p, c) {
  const k = createTable(p), low = paint => k.shift(0, LOW, paint), up = paint => k.shift(0, LOW + p.by, paint), robe = c.robe, shoe = c.shoe || RAMPS.leather;
  c.seat(k, p);
  if (c.back) low(() => c.back(k, p));
  if (c.farLeg) c.farLeg(k); else crossed.far(k, c.under || robe);
  if (c.item) c.item(k, p);
  up(() => sleeve(k, [45, 36], p.far, { ...c.arm, ramp: c.arm.far || c.arm.ramp, lit: .85 }));
  up(() => { if (c.torso) c.torso(k, p); else k.part(poly([[24, 34], [32, 27.6], [42, 28], [47.4, 33], [47.6, 44], [46, 54], [25, 55], [23, 44]]), robe, { round: 8, lit: 1.05, bump: folds }); });
  if (c.skirt) c.skirt(k, p); else crossed.near(k, robe, shoe);
  if (c.belt) low(() => c.belt(k, p));
  low(() => { if (p.text) c.text(k, p.text, p); else c.closed(k, p); });
  k.shift(p.hx, LOW + p.by + p.hy, () => c.head(k, p));
  up(() => { sleeve(k, [24.6, 38], p.near, { lit: 1.25, ...c.arm }); if (c.mantle) c.mantle(k, p); });
  k.rim(c.cold, c.coldLow, 62, 60);
  if (c.over) c.over(k, p);
  const [mx, my] = c.mouth || [46, 26];
  k.loose(p, [mx, my + LOW]);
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
      const stick = f < 5 ? null : f < 12 ? [x + 3, y - 1 + LOW, -.5 - Math.max(0, f - 5) * .1] : f < 18 ? [mix(68, 102, k), mix(34 + LOW, 66, k) - Math.sin(k * Math.PI) * 16, k * 7] : null;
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

/* El rey cartógrafo, sin trono: corona sin brillo, armiño sucio, un mapa y el cofre que le queda. */
import { INK, RAMPS, arm, capsule, ease, figure, hash, noise, poly } from './engine.js';
import { LOW, folds, gestures, rolled, rug, seated, sheet } from './seated.js';

const { skin: SK, gold: GO, leather: RU, page: BO, steel: ST } = RAMPS;
const GREEN = ['#070c0c', '#0f1c1a', '#1a302b', '#294a3f', '#46705a', '#83a07a'];
const FUR = ['#1c1716', '#3e352f', '#6d5f52', '#a08f79', '#cfc0a2', '#f4e8c8'];
const HAIR = ['#120a0a', '#26140f', '#432619', '#663d26', '#8f5d3a', '#c08c5c'];
const FACE = { 0: SK[1], 1: SK[2], 2: SK[3], 3: SK[4], 4: SK[4], 5: SK[5], h: HAIR[1], j: HAIR[2], J: HAIR[3], L: HAIR[4], k: INK, w: '#e9dcc0', g: '#8b7c6c' };
const face = [
  'hj22334443..',
  'hj12333444..',
  'hj1jj34jj4..',
  'hj12kk34kk..',
  'hj1223344 4..'.replace(' ', ''),
  'hjj1233445..',
  'hjjJ23344 54.'.replace(' ', ''),
  'hjJJJJLLLJ..',
  '.hjJJkkkJL..',
  '.hjJgJLLgL..',
  '.hjJJgLJLL..',
  '..hjJJgLL...',
  '..hjJJLJL...',
  '...hjJJL....',
  '....hjJ.....',
];
const chart = (k, line) => { // costas, rumbo y una cruz
  for (let i = 0; i < 9; i++) k.set(53 + i, 40 + Math.sin(i * .9 + line) * 1.6 + i * -.2, BO[1]);
  for (let i = 0; i < 7; i++) { k.set(56 + i, 46 + Math.cos(i * .8 + line) * 1.4, BO[1]); if (i % 2) k.set(54 + i * 1.4, 50 - i * .5, '#a92a26'); }
  k.set(63, 44, '#a92a26'); k.set(65, 44, '#a92a26'); k.set(64, 45, '#a92a26'); k.set(63, 46, '#a92a26'); k.set(65, 46, '#a92a26');
  k.set(59, 36, '#46705a'); k.set(60, 36, '#46705a'); k.set(60, 37, '#46705a');
};

const draw = p => seated(p, {
  robe: GREEN, arm: { ramp: GREEN, hand: SK, cuff: GO[3] }, mouth: [48, 25],
  // Sentado sobre su propio manto, extendido con la orla de armiño
  seat(k) { rug(k, RAMPS.red); for (let x = 8; x < 70; x++) { const c = FUR[x > 45 ? 4 : x > 22 ? 3 : 2]; k.set(x, 77, c); k.set(x, 76, x % 3 ? c : RAMPS.red[2]); if (x % 6 === 0) k.set(x, 77, INK); } },
  back(k) { k.part(poly([[17, 38], [29, 40], [30, 56], [24, 61], [13, 62], [6, 60], [12, 50]]), RAMPS.red, { round: 5, lit: .95, bump: folds }); for (let x = 5; x < 24; x++) { k.line(x, 60, x, 62, FUR[x > 16 ? 3 : 2]); if (x % 5 === 0) k.set(x, 61, INK); } },
  item(k) {
    // Cofre: lid lo abre
    const o = p.lid || 0;
    if (o) { for (let i = 0; i < 12; i++) { const y = 63 - Math.round(hash(i, 3) * 2); k.line(70 + i, y, 70 + i, 65, GO[2 + i % 3]); } k.part(poly([[68, 63], [82, 63], [83, 63 - o * 6], [80, 60 - o * 7], [71, 60 - o * 7], [69, 63 - o * 6]]), RU, { round: 2, lit: .7 }); for (let i = 0; i < 12; i++) k.set(70 + i, 63 - Math.round(hash(i, 3) * 2), GO[4 - i % 2]); }
    else k.part(poly([[68, 66], [69, 61.4], [72, 59], [79, 59], [82, 61.4], [83, 66]]), RU, { round: 3, lit: .95 });
    k.part(poly([[68, 66], [83, 66], [83, 77], [68, 77]]), RU, { round: 2, lit: .85, bump: (x, y) => (Math.round(y) % 4 ? 0 : -.6) });
    for (const x of [70, 81]) k.line(x, o ? 66 : 61, x, 76, ST[3]); k.line(68, 66, 83, 66, ST[4]); k.part(poly([[74, 65], [77.4, 65], [77.4, 70], [74, 70]]), GO, { round: 1.4, lit: 1.1 }); k.set(75, 67, INK); k.set(76, 68, INK);
  },
  belt(k) { k.line(26, 51, 45, 50, GO[2]); k.line(26, 52, 45, 51, RU[1]); k.part(poly([[37, 48.6], [41, 48.4], [41, 53], [37, 53.4]]), GO, { round: 1.4, lit: 1.2 }); k.line(38, 54, 39, 62, GO[1]); k.line(40, 54, 42, 61, GO[2]); },
  text: (k, t) => sheet(k, t, { wide: 4, mark: chart }), closed: k => rolled(k, RAMPS.red[4]),
  head(k) {
    // Melena por detrás y cara curtida
    k.part(poly([[30, 13], [38, 11], [42, 16], [40, 28], [35, 33], [29, 31], [27.6, 22]]), HAIR, { round: 4, lit: 1, bump: (x, y) => Math.sin(x * 1.4 + y * .3) * .7 });
    const rows = p.face === 'shut' ? face.map((r, i) => i === 3 ? 'hj12jj34jj..' : r) : p.face === 'wide' ? face.map((r, i) => i === 3 ? 'hj1wk34wk..' : r) : face;
    k.grid(rows, 35, 14, FACE);
    // Corona baja, rematada en perlas
    k.part(poly([[31, 13.6], [31, 8], [47, 7.4], [47.6, 13]]), GO, { round: 3, lit: .95, bump: (x, y) => noise(x, y) * .5 });
    k.line(31, 13, 47, 12.4, GO[1]); k.line(31, 9, 47, 8.4, GO[4]);
    for (const [x, c] of [[34, '#7c2a2c'], [39, '#46705a'], [44, '#a92a26']]) { k.set(x, 11, c); k.set(x + 1, 11, c); k.set(x, 10, GO[0]); }
    for (const x of [32, 35, 38, 41, 44]) { const c = x > 38 ? '#f4e8c8' : '#a08f79'; k.line(x, 7, x + 1, 7, c); k.line(x, 6, x + 1, 6, c); k.set(x, 7, '#6d5f52'); k.set(x + 2, 7, GO[3]); }
  },
  mantle(k) {
    k.part(poly([[15.6, 42], [17, 33], [23, 27.6], [33, 26.4], [36, 30], [34, 36], [29, 40], [28, 46], [22, 47]]), FUR, { round: 5, lit: 1.02, bump: (x, y) => noise(x * .8, y * .8) * 1.4 });
    k.part(poly([[41, 28.6], [46, 30], [50, 35], [49, 41], [45, 40], [42, 34]]), FUR, { round: 3, lit: .95, bump: (x, y) => noise(x, y) });
    for (const [x, y] of [[20, 36], [25, 32], [30, 30], [25, 38], [20, 42], [30, 36], [46, 34], [47, 38]]) { k.set(x, y, INK); k.set(x, y + 1, INK); }
    k.line(33, 32, 43, 31.6, GO[3]); k.set(38, 33, GO[4]); k.set(38, 34, '#a92a26');
  },
  over(k) { if (p.coin) { const [x, y, s] = p.coin; for (let j = -2; j <= 2; j++) for (let i = -s; i <= s; i++) if (Math.abs(j) < 2 || Math.abs(i) < s) k.set(x + i, y + j, GO[i < 0 ? 4 : 3]); if (s === 2) k.set(x, y, GO[1]); } },
});
const poses = gestures({
  leafs: false, near: [[25, 51], [47, 49]], far: [[53, 43], [63, 47]],
  // Abre el cofre, saca una moneda y la gira a la luz
  item(f, REST) {
    const reach = [[58, 44], [68, 47]], look = [[55, 43], [59, 33]];
    const a = f < 7 ? arm(REST.far, reach, ease(f / 6)) : f < 12 ? reach : f < 19 ? arm(reach, look, ease((f - 11) / 6)) : f < 30 ? look : f < 35 ? arm(look, reach, ease((f - 29) / 5)) : arm(reach, REST.far, ease((f - 34) / 5));
    const lid = Math.round(ease(Math.min((f - 4) / 4, (38 - f) / 3)) * 3) / 3;
    return { ...REST, far: a, lid, coin: f > 11 && f < 34 ? [a[1][0] + 3, a[1][1] - 3 + LOW, f > 18 && f < 30 ? [2, 1, 0, 1][(f >> 1) % 4] : 2] : null, hx: f > 5 ? 1 : 0, hy: f > 3 && f < 12 ? 2 : 0, glow: lid > .5 ? 1 : 0 };
  },
});
export const rey = figure(draw, poses, [16, 1 + LOW]);

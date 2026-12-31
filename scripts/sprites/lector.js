/* El copista de la capucha roja: hábito raído, códice y una taza que humea. */
import { INK, RAMPS, arm, capsule, ease, figure, poly } from './engine.js';
import { closedBook, codex, folds, gestures, seated } from './seated.js';

const { skin: SK, red: RD, leather: RU, gold: GO, page: BO, black: BK } = RAMPS;
const CLAY = ['#140f10', '#2b2322', '#4c3d38', '#75604f', '#a88c6a', '#dcc394'];
const FACE = { 0: SK[1], 1: SK[2], 2: SK[3], 3: SK[4], 4: SK[5], 5: '#fbd9ae', h: '#2a130f', j: '#56301e', J: '#7e4a2a', k: INK, w: '#e9dcc0' };
const face = [
  'hhjjhjj...',
  'hjjJJjJj..',
  'hjhj33JJ..',
  'hh123334..',
  'h12333443.',
  '012kk34kk.',
  '0123k34k4.',
  '0122334445',
  '0122334454',
  '.01223343.',
  '.0122kk2..',
  '..012234..',
  '..0012 3..'.replace(' ', '2'),
  '...0011...',
];
const mug = (k, x, y) => {
  k.part(poly([[x - 3, y - 4], [x + 3, y - 4], [x + 2.6, y + 3], [x - 2.6, y + 3]]), CLAY, { round: 2, lit: 1.1 });
  k.line(x - 2, y - 4, x + 2, y - 4, BK[0]); k.set(x - 4, y - 2, CLAY[2]); k.set(x - 5, y - 1, CLAY[2]); k.set(x - 4, y + 1, CLAY[2]);
};

const draw = p => seated(p, {
  robe: RD, arm: { ramp: RD, hand: SK, cuff: '#1c0a0c' }, mouth: [47, 27],
  // Se sienta en una pila de códices
  seat(k) {
    [[10, 72, 28, 5, RU], [13, 67, 24, 5, ['#0c0f12', '#1a2228', '#2c3a40', '#43545a', '#66787a', '#93a09a']], [11, 62, 27, 5, RAMPS.leather]].forEach(([x, y, w, h, ramp]) => {
      k.part(poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), ramp, { round: 2, lit: .85 });
      k.line(x + 2, y + 1.6, x + w - 1, y + 1.6, BO[1]); k.line(x + 2, y + 3, x + w, y + 3, BO[2]); k.set(x + 6, y + 2, GO[2]);
    });
  },
  back(k) { k.part(poly([[20, 40], [28, 42], [31, 64], [28, 73], [25, 69], [21, 75], [18, 70], [14, 73], [16, 58]]), RD, { round: 5, lit: .72, bump: folds }); },
  item(k, p) {
    // Mesita de libros con la taza
    k.part(poly([[68, 72], [82, 72], [82, 77], [68, 77]]), RU, { round: 2, lit: .7 }); k.line(70, 74, 81, 74, BO[2]);
    k.part(poly([[70, 68], [81, 68], [81, 72], [70, 72]]), ['#0c0f12', '#1a2228', '#2c3a40', '#43545a', '#66787a'], { round: 2, lit: .8 }); k.line(71, 70, 80, 70, BO[2]);
    if (!p.mug) mug(k, 75, 64);
  },
  belt(k) { k.line(26, 51, 45, 50, '#b79c6c'); k.line(26, 52, 45, 51, '#54432f'); k.line(43, 52, 44, 62, '#b79c6c'); k.line(45, 52, 47, 59, '#85704d'); k.set(44, 63, '#e0c993'); k.set(47, 60, '#b79c6c'); },
  text: (k, t) => codex(k, t, { cover: ['#0c0f12', '#1a2228', '#2c3a40', '#43545a', '#66787a', '#93a09a'] }),
  closed: k => closedBook(k, ['#0c0f12', '#1a2228', '#2c3a40', '#43545a', '#66787a', '#93a09a'], GO[4]),
  head(k, p) {
    k.part(capsule(35, 27, 4, 40, 27, 3.4), SK, { round: 3, lit: .6 });
    // Capucha caída sobre la frente; la cara asoma del hueco
    k.part(poly([[27, 30], [25.4, 21], [28, 13], [34, 8.6], [41, 9], [46.4, 13], [48, 18], [46, 27], [42, 31]]), RD, { round: 7, lit: 1.12, bump: (x, y) => Math.sin(x * .6 + y * .5) * .4 });
    k.part(poly([[36, 14], [41, 11.6], [46, 14.4], [47, 20], [45, 27], [41, 30], [37, 27], [35, 20]]), ['#0a0508', '#14080b', '#1c0b0f'], { round: 3, lit: .7 });
    k.grid(p.face === 'shut' ? face.map((r, i) => i === 5 ? '0122334433' : i === 6 ? '012kk34kk.' : r) : p.face === 'wide' ? face.map((r, i) => i === 5 ? '012wk34wk.' : i === 6 ? '012wk34wk.' : r) : face, 37, 14, FACE);
    k.line(36, 13, 41, 10.6, RD[5]); k.line(41, 10.6, 46, 13.4, RD[5]); k.line(46, 13.4, 47.6, 18, RD[5]);
  },
  // Esclavina raída sobre los hombros
  mantle(k) {
    k.part(poly([[18, 41], [19, 33], [25, 28], [34, 27], [42, 29], [46, 33], [43, 36], [38, 35], [34, 39], [30, 38], [27, 44], [23, 42], [20, 45]]), RD, { round: 5, lit: 1.2, bump: folds });
    k.set(40, 32, GO[4]); k.set(41, 32, GO[3]); k.set(40, 33, GO[2]);
  },
  over(k, p) {
    if (p.mug) mug(k, ...p.mug);
    const [x, y] = p.mug || [75, 64];
    if (!(p.sip)) for (let i = 0; i < 4; i++) k.veil(x - 1 + Math.sin(i * 1.7 + p.steam * 1.57) * 1.6, y - 7 - i * 2, [205, 200, 205], .4 - i * .08);
  },
});
const steam = t => ({ steam: Math.floor(t / 3) % 4 });
const poses = gestures({
  motes: ['#fff0b8', '#e0b04a', '#8a5a1c'], own: { leer: steam, dormir: steam, pagina: () => steam(0), celebrar: steam },
  // Alarga la mano, bebe despacio y la devuelve a su sitio
  item(f, REST) {
    const rest = [REST.far[0], REST.far[1]], reach = [[58, 48], [70, 63]], lip = [[54, 41], [53, 30]];
    const a = f < 7 ? arm(rest, reach, ease(f / 6)) : f < 15 ? arm(reach, lip, ease((f - 6) / 7)) : f < 26 ? lip : f < 34 ? arm(lip, reach, ease((f - 25) / 7)) : arm(reach, rest, ease((f - 33) / 6));
    const held = f > 6 && f < 33, sip = f > 14 && f < 24;
    return { ...REST, far: a, mug: held ? [a[1][0] + (sip ? -2 : 1), a[1][1] - 1] : null, sip, face: sip ? 'shut' : '', hx: sip ? 1 : 0, ...steam(f) };
  },
});
for (const n of ['fuego', 'estirar', 'despertar']) { const pose = poses[n]; poses[n] = f => ({ ...pose(f), ...steam(f) }); }
export const lector = figure(draw, poses, [15, 4]);

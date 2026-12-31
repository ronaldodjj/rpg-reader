/* Osario: huesos con manto raído, aureola de oro y una brasa que le arde en el pecho. */
import { INK, RAMPS, arm, capsule, ease, figure, flicker, hash, noise, poly } from './engine.js';
import { folds, gestures, rolled, seated, sheet } from './seated.js';

const { bone: BN, black: BK, gold: GO, rock: RO, steel: ST } = RAMPS;
const MANTLE = ['#0b070e', '#1a0f1b', '#2f1a2b', '#4a283a', '#6e3d48', '#a0645a'];
const RUST = ['#0f0c0f', '#241c1e', '#43322c', '#6b4c3a', '#94775a', '#cbb591'];
const SKULL = { 0: BN[0], 1: BN[1], 2: BN[2], 3: BN[3], 4: BN[4], 5: BN[5], k: INK, e: '#ff7a34', E: '#ffd98a', d: '#5c1f16' };
const skull = [
  '....34444.....',
  '..23444554....',
  '.2344455555...',
  '.23444k5555...',
  '12344k455555..',
  '12344455k5554.',
  '1233444555554.',
  '1233kkk45kkk4.',
  '123kkkkk4kkk4.',
  '123kkEek4kEe3.',
  '1233kkk34kkk4.',
  '.12334443k44..',
  '..123444kk43..',
  '...12344443...',
  '...1k4k4k4....',
  '...12k3k3k....',
  '....1233443...',
  '.....12233....',
];
const littleSkull = ['.1233.', '123344', '1kk3kk', '1kk3kk', '.13k3.', '..k3k.'];

const draw = p => seated(p, {
  robe: MANTLE, arm: { ramp: MANTLE, hand: BN, bone: true, lit: 1.2 }, cold: '#5a6076',
  // Aureola lisa, detrás de la cabeza, y asiento de cráneos
  seat(k) {
    const hx = 35.5 + p.hx * .5, hy = 17 + p.by + p.hy * .5;
    for (let a = 0; a < 360; a += 2) { const c = Math.cos(a / 57.3), s = Math.sin(a / 57.3), n = (c * .6 - s * .5 + 1) / 2; k.set(hx + c * 14, hy + s * 14, GO[1 + Math.round(n * 3)]); k.set(hx + c * 13, hy + s * 13, GO[Math.round(n * 3)]); if (a % 24 < 10) k.set(hx + c * 11, hy + s * 11, GO[1]); }
    k.part(poly([[11, 61], [36, 60], [38, 77], [9, 77]]), RO, { round: 3, lit: .5 });
    for (const [x, y] of [[9, 70], [16, 71], [23, 70], [30, 71], [12, 64], [19, 65], [26, 64], [32, 64]]) k.grid(littleSkull, x, y, SKULL);
  },
  back(k) { k.part(poly([[19, 38], [29, 42], [32, 64], [30, 74], [27, 68], [24, 76], [21, 69], [17, 75], [16, 67], [12, 70], [15, 55]]), MANTLE, { round: 5, lit: .75, bump: folds }); },
  farLeg(k) {
    k.part(capsule(38, 57, 2.2, 56, 56, 1.8), BN, { round: 2, lit: .6 });
    k.part(capsule(57, 57, 2.2, 59, 73, 1.4), BN, { round: 2, lit: .65 }); k.part(poly([[57, 73], [61, 73], [67, 75.6], [67, 77], [57, 77]]), BN, { round: 1.6, lit: .65 });
  },
  // Espada mellada, clavada
  item(k) {
    k.part(poly([[72, 40], [75.4, 40], [75.4, 48], [74.6, 50], [75.4, 52], [75, 77], [72.6, 77], [72.4, 60], [73, 58], [72, 56]]), RUST, { round: 1.8, lit: .95, ink: false });
    k.line(73, 43, 73, 68, RUST[1]); k.part(poly([[67, 37.6], [80, 37], [80, 39.4], [67, 40]]), RUST, { round: 1.4, lit: 1 });
    k.part(capsule(73.6, 36, 1.3, 73.6, 28, 1.1), RAMPS.leather, { round: 1.4, lit: 1.2, ink: false }); k.part(capsule(73.6, 26, 1.8, 73.7, 26, 1.8), GO, { round: 1.6 });
    k.line(71, 40, 70, 49, MANTLE[4]); k.line(70, 40, 69, 46, MANTLE[3]); // jirón atado
    k.part(poly([[69, 77], [71, 74], [76, 73.4], [79, 77]]), RO, { round: 2, lit: .9 });
  },
  torso(k) {
    k.part(poly([[25, 33], [32, 29], [42, 29], [47, 34], [47, 45], [43, 54], [27, 54], [24, 44]]), ['#060409', '#0b070c', '#140b10', '#1f1013'], { round: 6, lit: .8 });
    k.part(capsule(38, 29, 1.6, 38, 54, 1.8), BN, { round: 1.6, lit: .8, bump: (x, y) => (Math.round(y) % 3 ? 0 : 1) });
    // La brasa, y las costillas por delante
    const g = p.ember ?? 1, hot = ['#3a120e', '#7c2414', '#d8551f', '#ffb14a', '#fff0b0'];
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y * .9) / (3.4 + g * 1.6); if (d < 1) k.set(39 + x, 38 + y, hot[Math.min(4, Math.max(0, Math.floor((1 - d) * (3 + g * 2.4))))]); }
    for (let r = 0; r < 5; r++) { const y = 32 + r * 3.6, w = 8 - Math.abs(r - 1.4) * .9; for (let i = -w; i <= w; i += .5) { const Y = y + (i / w) ** 2 * -2 + 1.6; if (Math.abs(i) < 1.4) continue; k.set(38 + i, Y, BN[i > w * .5 ? 5 : i > 0 ? 4 : i > -w * .6 ? 3 : 2]); k.set(38 + i, Y + 1, i > 0 ? BN[2] : BN[1]); } }
    k.part(poly([[30, 49], [45, 48], [47, 53], [41, 56], [31, 55]]), BN, { round: 2.6, lit: .9 });
  },
  skirt(k) {
    k.part(capsule(32, 57, 2.6, 50, 58, 2.2), BN, { round: 2.2, lit: 1 });
    k.part(capsule(51, 59, 2.6, 50, 73, 1.6), BN, { round: 2.2, lit: 1.1 }); k.line(51.6, 62, 51, 71, BN[1]);
    k.part(poly([[47, 73], [52, 73], [59, 75.6], [60, 77], [47, 77]]), BN, { round: 1.8, lit: 1.05 }); k.line(54, 76, 58, 76, BN[1]);
    k.part(poly([[25, 53], [38, 52], [46, 54], [47, 60], [44, 58], [43, 66], [40, 61], [38, 71], [35, 63], [32, 72], [30, 64], [26, 67]]), MANTLE, { round: 5, lit: 1.1, bump: folds });
  },
  text: (k, t) => sheet(k, t, { torn: 1 }), closed: k => rolled(k, MANTLE[4]),
  head(k) {
    k.part(capsule(36, 27, 2, 38, 31, 2), BN, { round: 2, lit: .7 });
    const dim = p.ember < .5, eyes = p.face === 'shut' ? { e: '#3a120e', E: '#7c2414' } : p.face === 'wide' ? { e: '#ffd98a', E: '#fffaf0' } : dim ? { e: '#7c2414', E: '#a83a1c' } : {};
    k.grid(p.jaw ? [...skull.slice(0, 15), '...1kkkkkk....', ...skull.slice(15)] : skull, 30, 8, { ...SKULL, ...eyes });
  },
  // Manto sobre los hombros, prendido con un broche
  mantle(k) {
    k.part(poly([[16, 46], [17.6, 35], [23, 29], [31, 27.4], [35, 30], [33, 35], [29, 38], [29, 45], [26, 42], [24, 50], [21, 44], [18, 51]]), MANTLE, { round: 5, lit: 1.25, bump: folds });
    k.part(poly([[40, 30], [46, 30], [50, 35], [49, 42], [46, 38], [44, 41], [43, 34]]), MANTLE, { round: 3, lit: 1.1 });
    k.line(33, 31, 41, 31, GO[2]); k.part(capsule(33, 31, 1.7, 33.1, 31, 1.7), GO, { round: 1.6, lit: 1.3 });
  },
  over(k) {
    if (!p.soul) return;
    // Un alma que prende en la palma
    const [x, y, s] = p.soul, C = ['#f4fff4', '#b8e8d0', '#6aa898', '#2f5a5c'];
    for (let j = 0; j < 9 * s; j++) { const w = (j < 3 ? j + 1 : 4 - (j - 3) * .7) * s * .9; for (let i = -w; i <= w; i++) k.set(x + i + Math.sin(j * .8 + p.wave) * j * .16, y - j, C[Math.min(3, Math.floor(Math.abs(i) / (w || 1) * 2 + j * .22))]); }
  },
});
const poses = gestures({
  leafs: false, near: [[25, 51], [48, 49]], far: [[52, 43], [55, 44]], sleepy: false, motes: ['#eafff2', '#8cc8b4', '#3f7470'],
  own: { leer: t => ({ ember: flicker(t) ? 1 : .8 }), dormir: (f, deep) => ({ ember: deep ? (f % 36 < 18 ? .2 : .35) : .6 }), celebrar: (f, k) => ({ ember: 1 + Math.round(k * 2) / 4 }) },
  item(f, REST) {
    const k = ease(Math.min(f / 7, (40 - f) / 7)), a = arm(REST.far, [[54, 45], [60, 37]], k), s = Math.round(ease(Math.min((f - 7) / 6, (34 - f) / 4)) * 4) / 4;
    const sparks = f > 33 ? [0, 1, 2].map(i => [60 + Math.sin(f + i * 2) * 2, 32 - (f - 33) * 3 - i * 2, '#8cc8b4']) : [];
    return { ...REST, far: a, hx: k > .6 ? 1 : 0, hy: k > .6 ? 1 : 0, soul: s > 0 ? [62, 34, s] : null, wave: f % 6, ember: s > .5 ? .5 : 1, sparks };
  },
});
{ const yawn = poses.estirar; poses.estirar = f => ({ ...yawn(f), jaw: f > 9 && f < 21 }); }
export const esqueleto = figure(draw, poses, [16, 1]);

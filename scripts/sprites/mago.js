/* El mago del cristal: sombrero ciruela vencido por los años, barba larga y ojos que ya solo ven la luz del cristal. */
import { INK, RAMPS, arm, capsule, ease, figure, flicker, noise, poly } from './engine.js';
import { LOW, closedBook, codex, folds, gestures, rug, seated } from './seated.js';

const { skin: SK, gold: GO, leather: RU } = RAMPS;
const PLUM = ['#0c0711', '#1c0f20', '#331a34', '#532a49', '#7c405c', '#b8746e'];
const GRAY = ['#0d0c12', '#1c1a22', '#312d36', '#4e474d', '#776b66', '#ab9a86'];
const BEARD = ['#1a1820', '#38353f', '#625e66', '#928b89', '#c4baa8', '#f2e6cc'];
const ICE = ['#0e2c3c', '#1c5668', '#3a93a0', '#7fd6d2', '#e2fff8'];
const TOME = ['#07110f', '#10231f', '#1c3b33', '#2e5a4a', '#4d7f66', '#86aa84'];

function staff(k, flare) {
  const bend = y => Math.sin(y * .13) * 1.1;
  for (let y = 22; y < 76; y++) { const x = 73.4 + bend(y); k.set(x - 1, y, RU[1]); k.set(x, y, RU[y % 7 ? 3 : 2]); k.set(x + 1, y, RU[y % 9 ? 4 : 2]); }
  // La horquilla abraza el cristal sin acabar en punta
  for (let a = 0; a <= 250; a += 5) { const r = 6, c = Math.cos((a + 55) / 57.3), s = Math.sin((a + 55) / 57.3); k.set(73.6 + c * r, 16 + s * r, RU[c > 0 ? 4 : 2]); k.set(73.6 + c * (r + 1), 16 + s * (r + 1), RU[1]); }
  k.part(poly([[73.6, 9.6], [76.4, 13], [76.4, 18], [73.6, 21.6], [70.8, 18], [70.8, 13]]), flare ? ICE.slice(2) : ICE, { round: 2, lit: 1.5, ink: false });
  k.line(73.6, 11, 73.6, 20, ICE[flare ? 4 : 3]); k.set(72, 14, ICE[4]);
  const r = 9 + flare * 5;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d < r) k.veil(73.6 + x, 15 + y, [110, 225, 220], (d < r * .6 ? .16 : .08) + flare * .08); }
}

const draw = p => seated(p, {
  robe: PLUM, under: GRAY, arm: { ramp: GRAY, hand: SK, r: [4, 4.6, 4.4], cuff: PLUM[4] }, mouth: [48, 27], cold: '#4f7a86', coldLow: '#2a4450',
  // Una piel sobre la piedra húmeda
  seat: k => rug(k, ['#17120f', '#2e241d', '#4c3c2e', '#6e5842', '#94795a', '#c0a27a']),
  back(k) { k.part(poly([[19, 38], [29, 40], [30, 56], [24, 62.6], [12, 62.6], [8, 60], [14, 50]]), GRAY, { round: 5, lit: .85, bump: folds }); },
  item: k => staff(k, p.flare || 0),
  belt(k) { k.line(26, 51, 45, 50, RU[4]); k.line(26, 52, 45, 51, RU[1]); k.part(capsule(30, 56, 2.4, 30.1, 57, 2.6), RU, { round: 2 }); k.set(31, 55, GO[3]); k.part(poly([[35, 53], [38, 53], [38, 59], [35, 59]]), ICE, { round: 1.4, lit: .8 }); k.set(36, 52, RU[4]); },
  text: (k, t) => codex(k, t, { cover: TOME, gilt: [ICE[0], ICE[0], ICE[1], ICE[2], ICE[3]], emblem: [[0, 2], [-1, 3], [1, 3], [-2, 5], [2, 5], [0, 5], [-1, 7], [1, 7], [0, 8]] }),
  closed: k => closedBook(k, TOME, ICE[3]),
  head(k) {
    // Cara hundida bajo el ala
    k.part(poly([[35, 15], [46, 15], [48, 20], [46.6, 26], [38, 27], [34, 22]]), SK, { round: 4, lit: 1.15 });
    k.part(poly([[46, 19], [50.4, 23], [49.4, 25], [46, 24.4]]), SK, { round: 2, lit: 1.15 });
    k.line(38, 16, 47, 16, SK[0]); k.line(38, 17, 47, 17, SK[0]); k.line(41, 18, 43, 18, BEARD[4]); k.line(46, 18, 48, 18, BEARD[5]);
    const eye = p.face === 'shut' ? SK[1] : p.face === 'wide' ? '#f0fffc' : ICE[3];
    k.line(41, 20, 43, 20, eye); k.line(46, 20, 47, 20, eye); if (p.face !== 'shut') k.set(42, 20, '#e2fff8');
    // Barba en mechones, hasta el regazo
    k.part(poly([[33, 19], [36, 23], [41, 24.6], [46, 24.4], [48.4, 27], [48, 34], [46, 41], [43, 48], [41, 43], [38, 46], [36.4, 38], [33, 36], [32, 27]]), BEARD, { round: 5, lit: 1.05, bump: (x, y) => Math.sin(x * 1.5 + Math.sin(y * .25) * 1.6) * .7 });
    k.line(41, 26, 47, 25.6, BEARD[1]); k.line(40, 25, 46, 24.6, BEARD[5]);
    // Copa vencida hacia atrás y ala ancha
    k.part(poly([[31, 14], [32, 6], [29, -1], [23, -4], [19, -2], [18, -5], [23, -9], [31, -8], [38, -2], [43, 6], [45, 14]]), PLUM, { round: 6, lit: 1.15, bump: (x, y) => Math.sin(y * .9 + x * .3) * .5 });
    k.line(32, 11.4, 44, 11, GO[1]); k.line(32, 12.4, 44.6, 12, GO[2]); k.part(poly([[40, 9], [43.6, 9], [43.6, 13.4], [40, 13.4]]), GO, { round: 1.4, lit: 1.2 }); k.set(41, 11, INK); k.set(42, 11, INK);
    k.part(poly([[22, 17], [25, 13.4], [35, 12.6], [46, 12.6], [53, 14.4], [56, 17.6], [50, 17.4], [42, 16.4], [32, 17], [26, 19]]), PLUM, { round: 2.6, lit: 1.3 });
  },
  mantle(k) { k.part(poly([[17, 43], [18.6, 34], [24, 28.4], [32, 27.4], [34, 32], [31, 38], [27, 45], [23, 42], [20, 47]]), GRAY, { round: 5, lit: 1.2, bump: folds }); },
  // Runas que giran alrededor del cristal
  over(k) { if (p.flare > .5) for (let i = 0; i < 6; i++) { const a = i * 1.047 + p.turn * .35, x = 73.6 + Math.cos(a) * 12, y = 15 + Math.sin(a) * 7; k.set(x, y, ICE[4]); k.set(x + 1, y + 1, ICE[3]); k.set(x, y + 2, ICE[3]); } },
});
const poses = gestures({
  motes: ['#e2fff8', '#7fd6d2', '#3a93a0'], own: { leer: t => ({ flare: t % 72 > 50 && t % 72 < 58 ? .25 : 0 }) },
  // Apoya la mano en el báculo y el cristal despierta
  item(f, REST) {
    const k = ease(Math.min(f / 7, (40 - f) / 7)), flare = Math.round(ease(Math.min((f - 7) / 6, (34 - f) / 5)) * 4) / 4;
    return { ...REST, far: arm(REST.far, [[59, 42], [71, 38]], k), flare, turn: flare > .5 ? f % 18 : 0, face: flare > .7 ? 'wide' : '', hy: k > .6 ? -1 : 0, glow: flare > .5 ? 1 : 0 };
  },
});
export const mago = figure(draw, poses, [17, -11 + LOW]);

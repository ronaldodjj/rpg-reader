/* La llama del lazo rojo, engalanada para la procesión: manta bordada, medalla y mate. No tiene manos: todo lo hace con el cuello. */
import { EMBER, INK, RAMPS, breathe, capsule, cl, createTable, ease, figure, flicker, hash, mix, noise, poly } from './engine.js';

const { red: RD, gold: GO, page: BO, leather: RU } = RAMPS;
const WOOL = ['#1d1719', '#40352f', '#6e5f50', '#a08d72', '#cfbd98', '#f4e9cb'];
const DARK = ['#0c0a10', '#1b1820', '#302b34', '#4c4448', '#74655d', '#a08a72'];
const BLUE = ['#090e16', '#121e2c', '#1f3346', '#335064', '#567a86', '#8fb0a8'];
export const SPLASH = 15; // paso en que el escupitajo llega al fuego
const curls = (x, y) => (noise(x * .45, y * .45) + noise(x * .9 + 9, y * .9) * .5) * 2.2;

/* p.x, p.y: cuánto se aparta la cabeza de su sitio · a: cuánto la inclina (positivo, hacia abajo) · flip: mira atrás
   ears: [lejana, cercana], 1 tiesa, 0 echada · jaw: mandíbula · slip: el lazo se mueve · leaf: hoja que pasa · air: salto */
function draw(p) {
  const k = createTable(p), { part, line, set } = k, dir = p.flip ? -1 : 1, B = p.by;
  // Cabeza: coordenadas propias, con el hocico hacia +x
  const hx = 47 + p.x, hy = 24 + p.y, c = Math.cos(p.a), s = Math.sin(p.a);
  const Z = 1.28, at = (x, y) => [hx + (x * c - y * s) * dir * Z, hy + (x * s + y * c) * Z], cap = (a, ra, b, rb) => capsule(...at(...a), ra * Z * .94, ...at(...b), rb * Z * .94), shape = pts => poly(pts.map(q => at(...q)));

  /* --- Mate y librito en el suelo --- */
  part(capsule(80, 72.6, 3.4, 80.1, 73, 3.4), RU, { round: 3, lit: 1.1 }); line(78, 69.6, 82, 69.6, '#a3a29c'); line(81, 69, 84, 64, '#a3a29c'); line(77, 73, 83, 73, GO[2]);
  part(poly([[59, 71], [67, 73.6], [75, 70], [76, 75.6], [67, 78], [58, 76.6]]), RD, { round: 1.6, lit: .95 });
  part(poly([[60, 69.6], [64, 70], [67, 72], [67, 76.6], [59.4, 75]]), BO, { round: 1.6, lit: 1.5 }); part(poly([[67.2, 72], [70, 69.4], [74.6, 69], [75, 74], [67.2, 76.6]]), BO, { round: 1.6, lit: 1.25 });
  for (let q = 0; q < 2; q++) { line(61, 72 + q * 2, 64 + hash(q, p.line) * 2, 72.4 + q * 2, BO[1]); line(69, 72.6 + q * 2, 71 + hash(q, p.line + 3) * 2, 71.8 + q * 2, BO[1]); }
  if (p.leaf > 0 && p.leaf < 1) { const A = p.leaf * Math.PI; part(poly([[67, 72], [67 + Math.cos(A) * 7, 70 - Math.sin(A) * 6], [67 + Math.cos(A) * 7, 74.6 - Math.sin(A) * 6], [67, 76.4]]), BO, { round: 1.2, lit: 1.6 }); }

  /* --- Cuerpo echado, con las patas recogidas; en el salto se estiran --- */
  const body = paint => k.shift(0, B - p.air, paint);
  if (p.air > 1) for (const x of [16, 24, 41, 48]) { part(capsule(x, 66 - p.air, 2.8, x + 1, 74 - p.air * .4, 1.7), WOOL, { round: 2.4, lit: .9 }); part(capsule(x + 1, 74.4 - p.air * .4, 1.7, x + 2, 74.8 - p.air * .4, 1.7), DARK, { round: 1.6 }); }
  body(() => {
    part(capsule(9, 58, 4, 7, 64, 2.6), WOOL, { round: 3, lit: .8, bump: curls }); // rabo
    part(poly([[8, 60], [12, 52], [21, 47.6], [34, 47], [45, 49], [52, 55], [54, 64], [51, 73], [44, 76.6], [14, 76.6], [8, 70]]), WOOL, { round: 9, lit: 1, bump: curls });
    if (p.air < 2) { part(capsule(44, 74, 2.8, 55, 74.6, 2.2), WOOL, { round: 2.6, lit: 1.05, bump: curls }); part(capsule(55, 75, 1.8, 58, 75.2, 1.7), DARK, { round: 1.6, lit: 1.1 }); part(capsule(16, 75, 2.4, 26, 75.4, 2), WOOL, { round: 2.4, lit: .9, bump: curls }); }
    // Manta bordada, con cenefas y flecos de oro
    part(poly([[17, 48.6], [27, 46], [39, 46.6], [42, 50], [42, 66], [30, 68.4], [18, 67]]), RD, { round: 6, lit: 1.12, bump: (x, y) => Math.sin(x * .5) * .3 });
    for (let x = 18; x <= 42; x++) {
      const top = 47.6 + Math.abs(x - 30) * .06, d = (x - 18) / 24, g = GO[d > .7 ? 4 : d > .35 ? 3 : 2], u = BLUE[d > .6 ? 4 : 3];
      for (const y of [52, 60, 66]) set(x, y + top - 47, g);
      for (const y of [54, 55, 56, 57]) set(x, y + top - 47, Math.abs((x % 8) - 4) === Math.abs(y - 55.5) + .5 ? g : BLUE[d > .6 ? 2 : 1]);
      if (x % 4 < 2) set(x, 62 + top - 47, u); if (x % 4 === 1) set(x, 63 + top - 47, g);
      if (x % 2) { set(x, 67 + top - 47, g); set(x, 68 + top - 47, GO[2]); }
    }
  });

  /* --- Cuello, desde el pecho hasta donde esté la cabeza --- */
  const base = [46, 58 + B - p.air], top = at(-1.4, 3), mid = [(base[0] + top[0]) / 2 + 2.4, (base[1] + top[1]) / 2];
  part(capsule(...base, 8, ...mid, 6), WOOL, { round: 6, lit: 1.05, bump: curls });
  part(capsule(...mid, 6, ...top, 4.8), WOOL, { round: 5, lit: 1.1, bump: curls });
  // Collar con medalla y cascabeles
  const nk = q => [mix(base[0], mid[0], q), mix(base[1], mid[1], q)], [cx, cy] = nk(.38);
  for (let i = -6; i <= 6; i++) { const y = cy + 2 - (i / 6) ** 2 * 3; set(cx + i, y, RD[i > 1 ? 4 : 3]); set(cx + i, y + 1, i % 3 ? RD[2] : GO[i > 0 ? 4 : 3]); }
  part(capsule(cx + 2, cy + 6, 2.4, cx + 2.1, cy + 6, 2.4), GO, { round: 2.4, lit: 1.2 }); set(cx + 2, cy + 6, GO[1]);

  /* --- El lazo: anudado al cuello, con lazadas ribeteadas de oro. Al sacudirse le sube hasta los ojos --- */
  const tie = () => {
  const knot = [mix(top[0], mid[0], .55) + 1, mix(top[1], mid[1], .55) + 1];
  const bow = (x, y) => { return [knot[0] + x * 1.05 + p.slip[0], knot[1] + y * 1.05 + p.slip[1]]; }, loop = pts => poly(pts.map(q => bow(...q)));
  part(loop([[1, 1], [4, 5], [5, 13], [2.4, 11], [.6, 13], [0, 6], [-2, 12], [-4, 10], [-5.4, 11.4], [-3.6, 4]]), RD, { round: 2, lit: 1 });
  for (const m of [-1, 1]) {
    part(loop([[0, 0], [m * 4, -5], [m * 9, -6.4], [m * 11, -3], [m * 10.4, 1.6], [m * 7, 3.4], [m * 3, 2]]), RD, { round: 3.4, lit: m > 0 ? 1.35 : 1.2, bump: (x, y) => Math.sin(x * 1.1 + y * .8) * .4 });
    const edge = [[m * 2, -2.6], [m * 4, -5], [m * 9, -6.4], [m * 11, -3], [m * 10.4, 1.6], [m * 7, 3.4]];
    for (let i = 1; i < edge.length; i++) line(...bow(...edge[i - 1]), ...bow(...edge[i]), GO[m > 0 ? 4 : 3]);
    line(...bow(m * 3, -1), ...bow(m * 7, -2), RD[1]);
  }
  part(capsule(...bow(0, -.6), 2.2, ...bow(0, .8), 2.2), RD, { round: 2, lit: 1.5 }); set(...bow(0, -1), GO[4]); set(...bow(1, 0), GO[3]);
  };
  if (p.slip[1] >= -3) tie();

  /* --- Cabeza --- */
  const ear = (x, up, lit) => part(up > .6 ? shape([[x - 1.6, -3], [x - 2.4, -9 * up], [x - .6, -12.6 * up], [x + 1.2, -11 * up], [x + 1.6, -3]]) : shape([[x, -2], [x - 6, -5 - up * 4], [x - 9, -3.4 - up * 4], [x - 7, -1.6], [x, 1]]), WOOL, { round: 1.8, lit });
  ear(3, p.ears[0], .7);
  part(cap([-1, 0], 5.4, [3, 1], 4.8), WOOL, { round: 4.6, lit: 1.1, bump: curls });
  if (p.jaw !== 0 || p.face === 'yawn') part(cap([5, 6 + Math.abs(p.jaw) * .6 + (p.face === 'yawn' ? 2.4 : 0)], 2, [11 + p.jaw, 6.4 + (p.face === 'yawn' ? 3 : 0)], 1.4), WOOL, { round: 2, lit: .8 });
  if (p.face === 'yawn') { line(...at(7, 6), ...at(12, 7), '#4a1c22'); line(...at(8, 7), ...at(12, 8), '#7c3a3c'); }
  part(cap([4, 2], 4, [12, 3.8], p.face === 'puff' ? 3.8 : 2.7), WOOL, { round: 3, lit: 1.2 });
  part(cap([11.6, 3.6], 2.5, [13.4, 4.2], 2), DARK, { round: 2.2, lit: 1.15 });
  set(...at(14, 3.4), INK); line(...at(8, 6), ...at(13, 6), p.face === 'yawn' ? WOOL[3] : INK);
  // Copete y ojo de pestañas largas
  part(cap([0, -4], 2.6, [4, -3], 2), WOOL, { round: 2, lit: 1.15, bump: curls });
  const [ex, ey] = at(5, .6).map(Math.round); // el ojo no gira: así no se rompe
  if (p.face === 'shut' || p.face === 'yawn') { line(ex - 2, ey, ex + 2, ey + 1, INK); set(ex + 2 * dir, ey + 2, INK); }
  else {
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) set(ex + x, ey + y, INK);
    set(ex, ey - 1, '#f4e9cb'); set(ex - 2 * dir, ey - 1, INK); set(ex + 2 * dir, ey, INK); set(ex + dir, ey + 2, WOOL[2]);
    if (p.face === 'wide') { set(ex, ey, '#f4e9cb'); line(ex - 1, ey - 2, ex + 1, ey - 2, INK); }
  }
  ear(-1, p.ears[1], 1.05);

  if (p.slip[1] < -3) tie();

  k.rim('#6c6f86', '#3b3a4a', 60, 52);
  /* --- Lo que va suelto --- */
  for (const [x, y, col, w = 1] of p.bits || []) for (let i = 0; i < w; i++) set(x + i, y, col);
  if (p.puffs) for (const [x, y, a] of p.puffs) for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) k.veil(x + i, y + j, [225, 220, 215], a);
  if (p.hold) { const [x, y] = at(14, 5.6); p.stick = [x + 1, y, p.flip ? .5 : -.35]; }
  for (let i = 0; i < 4; i++) k.veil(79 + Math.sin(i * 1.7 + p.steam * 1.57) * 1.5, 65 - i * 2, [205, 200, 205], .4 - i * .08);
  k.loose({ ...p, breath: 0 });
  return k.bake();
}

/* ---------- Poses ---------- */
const READ = { x: 0, y: 0, a: .3, by: 0, glow: 0, flip: false, face: '', ears: [1, 1], jaw: 0, slip: [0, 0], leaf: 0, line: 0, air: 0, steam: 0 };
const q2 = v => Math.round(v * 2) / 2, q10 = v => Math.round(v * 10) / 10;
const go = (a, b, k) => ({ x: q2(mix(a.x, b.x, k)), y: q2(mix(a.y, b.y, k)), a: q10(mix(a.a, b.a, k)) });
const steam = f => Math.floor(f / 3) % 4, HOME = { x: 0, y: 0, a: .3 };
const poses = {
  leer: t => ({ ...READ, by: breathe(t), y: t % 36 < 18 ? 0 : 1, glow: flicker(t), steam: steam(t), face: t % 36 === 18 ? 'shut' : '' }),
  // Baja el hocico y empuja la hoja
  pagina(f) { const k = Math.sin(f / 6 * Math.PI); return { ...READ, ...go(HOME, { x: 4, y: 23, a: .7 }, k), leaf: f > 2 ? (f - 2) / 4 : 0, line: f > 3 ? f : 0 }; },
  // Brinca sin prisa, con destellos de oro
  celebrar(f) {
    const air = f < 24 ? Math.round(Math.abs(Math.sin(f * Math.PI / 12)) * 7) : 0, bits = [];
    for (let i = 0; i < 16; i++) { const life = (f + i * 3) % 13, A = i * 2.4, d = 12 + life * 1.7; if (life < 11 && life <= f && f < 24) bits.push([44 + Math.cos(A) * d * 1.3, 22 - air + Math.sin(A) * d * .8, life < 5 ? GO[4] : EMBER[1], life < 4 ? 2 : 1]); }
    return { ...READ, y: -air - 1, a: 0, air, face: 'shut', ears: air > 3 ? [0, 0] : [1, 1], slip: [0, air > 3 ? 1 : 0], bits };
  },
  // Sorbe el mate y resopla
  objeto(f) {
    const k = ease(Math.min(f / 7, (27 - f) / 7)), sip = f > 7 && f < 20, puffs = [];
    if (f > 26) for (let i = 0; i < 6; i++) { const life = f - 27 - (i >> 1) * 2; if (life >= 0 && life < 9) puffs.push([63 + life * 1.3, 30 + (i % 2 ? 1 : -1) * life * .4, .5 - life * .05]); }
    return { ...READ, ...go(HOME, { x: 18, y: 30, a: .7 }, k), face: sip || f > 27 ? 'shut' : '', jaw: sip && f % 4 < 2 ? 1 : 0, puffs, steam: steam(f) };
  },
  // Saca una rama de la alforja y la lanza de un cabezazo
  fuego(f) {
    const bag = { x: -13, y: 14, a: .6 }, wind = { x: -5, y: -3, a: -.3 }, fling = { x: 7, y: 5, a: .3 }, back = ease((f - 24) / 8);
    const g = f < 6 ? go(HOME, bag, ease(f / 5)) : f < 11 ? go(bag, wind, ease((f - 6) / 4)) : f < 24 ? go(wind, fling, ease((f - 10) / 2)) : go(fling, HOME, back);
    const k = (f - 11) / 7, stick = f > 11 && f < 18 ? [mix(74, 102, k), mix(34, 66, k) - Math.sin(k * Math.PI) * 16, k * 7] : null;
    return { ...READ, ...g, flip: f > 1 && f < 8, hold: f > 4 && f < 12, stick, ears: f > 9 && f < 14 ? [0, 0] : [1, 1], glow: f > 18 && f < 30 ? 1 : 0 };
  },
  estirar(f) {
    const k = ease(Math.min(f / 7, (30 - f) / 6)), wide = f > 8 && f < 22;
    return { ...READ, ...go(HOME, { x: 2, y: -9, a: -.4 }, k), face: wide ? 'yawn' : k > .4 ? 'shut' : '', ears: k > .6 ? [0, 0] : [1, 1] };
  },
  despertar: f => ({ ...READ, y: f < 3 ? -3 : f < 5 ? -1 : 0, a: 0, by: f < 3 ? -1 : 0, face: f < 8 ? 'wide' : '' }),
  // Cabecea y acaba con la barbilla en el suelo
  dormir(f) {
    const nod = f < 24 && f % 12 < 8 ? Math.min(3, Math.floor(f % 12 / 2)) : 0, k = ease((f - 24) / 10), deep = f > 36;
    const g = go({ x: 0, y: nod, a: .3 }, { x: 5, y: 35, a: .2 }, k);
    return { ...READ, ...g, y: g.y + (deep && f % 36 < 18 ? 1 : 0), by: deep && f % 36 >= 18 ? -1 : 0, face: f > 23 || nod > 1 ? 'shut' : '', ears: f > 27 ? [0, 0] : [1, 1], glow: flicker(f), steam: steam(f), puffs: deep && f % 36 < 9 ? [[69 + f % 36, 60 - (f % 36) * .4, .35 - (f % 36) * .03]] : null };
  },
  // Hincha los mofletes, escupe y la hoguera chisporrotea
  escupir(f) {
    const aim = { x: 6, y: 2, a: .1 }, puff = { x: -4, y: -2, a: -.2 };
    const g = f < 9 ? go(HOME, puff, ease(f / 6)) : f < 12 ? aim : go(aim, HOME, ease((f - 12) / 6)), bits = [];
    if (f > 8 && f < SPLASH) for (let i = 0; i < 4; i++) { const j = cl((f - 8 - i * .5) / (SPLASH - 8)); if (j) bits.push([mix(72, 100, j), mix(31, 64, j) - Math.sin(j * Math.PI) * 9, i ? '#a9d8e0' : '#e6fbff', i ? 1 : 2]); }
    if (f >= SPLASH && f < SPLASH + 9) for (let i = 0; i < 12; i++) { const life = f - SPLASH - i % 3, A = -.3 - i * .23; if (life >= 0) bits.push([102 + Math.cos(A) * life * 2.2, 60 + Math.sin(A) * life * 2.6 + life * life * .16, EMBER[i % 2], life < 3 ? 2 : 1]); }
    return { ...READ, ...g, face: f > 2 && f < 9 ? 'puff' : f > 17 && f < 26 ? 'shut' : '', ears: f > 2 && f < 14 ? [0, 0] : [1, 1], bits };
  },
  masticar: f => ({ ...READ, jaw: [1, 0, -1, 0][(f >> 1) % 4], face: f % 15 > 12 ? 'shut' : '', steam: steam(f) }),
  orejas(f) { const flick = f % 4 < 2 ? .3 : 1, look = f > 13 && f < 20; return { ...READ, ears: f < 6 ? [flick, 1] : f < 12 ? [1, flick] : [1, 1], flip: look, a: look ? 0 : .3, x: look ? -2 : 0 }; },
  // Se sacude; el lazo le tapa los ojos y lo aparta de un soplido
  sacudirse(f) {
    const shake = f < 13 ? [0, 2, 0, -2][f % 4] : 0, blow = f > 26 && f < 32, up = f < 13 ? 0 : f < 32 ? ease((f - 12) / 3) : 1 - ease((f - 31) / 4), bits = [];
    if (f < 22) for (let i = 0; i < 12; i++) { const life = f - i % 6 * 2, A = i * 2.1; if (life > 0 && life < 11) bits.push([46 + Math.cos(A) * (11 + life * 1.5), 34 + Math.sin(A) * (12 + life) + life * .5, WOOL[i % 3 ? 5 : 3], life < 6 ? 2 : 1]); }
    return { ...READ, x: shake, ears: f < 13 ? [f % 2, 1 - f % 2] : [1, 1], face: blow ? 'puff' : f > 34 ? 'shut' : '', slip: [-shake + Math.round(up * 2), -Math.round(up * 12 + (blow ? f % 2 * 2 : 0))], bits, puffs: blow ? [[58 + (f - 27) * 2, 20 - (f - 27), .4]] : null };
  },
};
export const llama = figure(draw, poses, [31, 5], { escupir: 30, masticar: 30, orejas: 22, sacudirse: 40 });

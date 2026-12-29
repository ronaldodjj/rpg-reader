/* El lector junto a la hoguera: su dibujo y lo que hace.
   Coordenadas en píxeles del dibujo, desde la esquina superior izquierda del personaje. */
// Filas 0 a 11: cabeza; el resto, cuerpo con el libro abierto.
const HERO = [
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
];
const COLORS = { o: '#1c0e1e', h: '#6e3a26', H: '#96553a', s: '#f6c79c', S: '#d9966f', e: '#1c0e1e', r: '#a32a42', R: '#6b1b36', l: '#d14b52', b: '#3f86cf', B: '#275a9c', w: '#f3f3e6', n: '#3a3358', N: '#252040', k: '#120a16', p: '#f3ead2', P: '#cbb894', g: '#f7bd3b', c: '#5d8f7a', C: '#3f6858', t: '#8a5230', T: '#5a321f' };
// Filas 12 a 19 sin libro ni brazo, para las poses con las manos ocupadas.
const TORSO = [
  '..orrrrrrrrrroo.......',
  '..orlrrrrrrrrrro......',
  '.orrlrrrrrrrrrro......',
  '.orrrrrrrrrrrrro......',
  '.oRrrrrrrrrrrrro......',
  '.oRrrrrrrrrrrrro......',
  '.oRRrrrrrrrrrrro......',
  '.oRRrrrrrooNnnnooo....',
];
const HEAD = 12;

// Duración de cada acción, en pasos de 120 ms.
const LENGTH = { pagina: 7, celebrar: 26, taza: 40, fuego: 34, estirar: 30, despertar: 10 };
const IDLE = ['taza', 'fuego', 'estirar'];
const SLEEP_AFTER = 1000;                          // 2 minutos sin avanzar
const idleGap = () => 250 + Math.random() * 250;   // de 30 a 60 segundos
const LANDS = 18, BOOST = 60;                      // la rama cae en el fuego; lo que dura la llamarada

const clamp = v => Math.max(0, Math.min(1, v));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };

export function createReader(dot) {
  let action = '', since = 0, queued = '', asleep = 0, touched = 0, idleAt = idleGap(), lastIdle = '', stoked = -Infinity;
  let ox = 0, oy = 0; // origen del personaje en la escena

  const px = (x, y, color, w = 1, h = 1) => dot(ox + Math.round(x), oy + Math.round(y), COLORS[color] || color, w, h);
  const start = (name, t) => { action = name; since = t; };

  /* ---------- Piezas ---------- */
  function rows(list, from, dx, dy, swap = {}) {
    list.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') px(i + dx, j + from + dy, swap[c] || c); }));
  }
  // Un brazo: manga con contorno desde el hombro y una mano al final.
  function arm(x0, y0, x1, y1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (const pass of [0, 1]) for (let i = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n), y = mix(y0, y1, i / n), hand = i > n - 2;
      if (pass) px(x, y, hand ? 's' : 'r', 2, 2); else px(x - 1, y - 1, 'o', 4, 4);
    }
  }
  function closedBook(x, y) {
    px(x, y, 'o', 9, 5);
    px(x + 1, y + 1, 'b', 7, 2);
    px(x + 1, y + 3, 'p', 7);
  }
  function openBook(x, y) {
    px(x, y, 'o', 15, 8);
    px(x + 1, y + 1, 'b', 13, 6);
    px(x + 7, y + 1, 'B', 1, 6);
    px(x + 3, y + 3, 'w', 2, 2); px(x + 10, y + 3, 'w', 2, 2);
  }
  function mug(x, y, t) {
    px(x, y, 'o', 6, 6); px(x + 5, y + 1, 'o', 3, 4);
    px(x + 1, y + 1, 'c', 4, 4); px(x + 1, y + 4, 'C', 4); px(x + 1, y + 1, 'T', 4);
    px(x + 6, y + 2, 'c', 1, 2);
    for (let i = 0; i < 3; i++) {
      const life = (t * .5 + i * 3) % 9;
      px(x + 2 + Math.round(Math.sin(life * .8 + i)), y - 1 - life, `rgba(243,234,210,${.5 - life * .05})`);
    }
  }
  function stick(x, y, angle) {
    for (let i = -4; i <= 4; i++) {
      px(x + Math.cos(angle) * i, y + Math.sin(angle) * i, i < -2 ? 'T' : 't', 2, 2);
    }
  }
  function letterZ(x, y, size, color) {
    px(x, y, color, size); px(x, y + size - 1, color, size);
    for (let i = 1; i < size - 1; i++) px(x + size - 1 - i, y + i, color);
  }
  const CLOSED = { e: 's' };
  function lids(dx, dy) { px(8 + dx, 8 + dy, 'o', 2); px(12 + dx, 8 + dy, 'o', 2); }

  /* ---------- Poses: f es el paso dentro de la acción ---------- */
  const poses = {
    pagina(f) {
      rows(HERO.slice(HEAD), HEAD, 0, 0);
      rows(HERO.slice(0, HEAD), 0, 0, 0);
      // La hoja sube desde el lomo y cae al otro lado
      const a = mix(.35, 2.5, f / 6);
      for (let i = 0; i <= 6; i++) {
        const x = 17 + Math.cos(a) * i, y = 13 - Math.sin(a) * i;
        px(x, y - 1, 'o', 2, 3); px(x, y, 'p', 1, 2);
      }
      px(17 + Math.cos(a) * 6, 13 - Math.sin(a) * 6, 's', 2, 2);
    },
    celebrar(f) {
      const k = ease(Math.min(f / 4, (26 - f) / 4)), hop = f > 3 && f < 21 && f % 6 < 3 ? -2 : 0;
      const by = mix(13, -9, k) + hop, bx = mix(12, 2, k);
      rows(HERO.slice(20), 20, 0, hop);
      rows(TORSO, HEAD, 0, hop);
      arm(3, 13 + hop, mix(12, 2, k), by + 6);
      rows(HERO.slice(0, HEAD), 0, 0, hop, k > .8 ? CLOSED : {});
      if (k > .8) { // ojos y boca contentos
        for (const x of [8, 12]) { px(x, 7 + hop, 'o', 2); px(x - 1, 8 + hop, 'o'); }
        px(10, 9 + hop, 'R', 2);
      }
      openBook(bx, by);
      arm(14, 14 + hop, mix(14, 16, k), by + 6);
      if (f > 3) for (let i = 0; i < 12; i++) {
        const life = (f - 4 + i * 3) % 11, a = i * 2.4, d = 6 + life * 1.6;
        const x = 9 + Math.cos(a) * d * 1.2, y = -5 + Math.sin(a) * d * .8;
        if (life > 9 || f > 23) continue;
        const color = i % 3 ? 'g' : 'w';
        px(x, y, color);
        if (life < 5) { px(x - 1, y, color, 3); px(x, y - 1, color, 1, 3); }
      }
    },
    taza(f, t) {
      const k = ease(Math.min((f - 5) / 5, (35 - f) / 5)), reach = ease(Math.min(f / 5, (40 - f) / 5));
      const sip = f > 11 && f < 28 && f % 9 < 6;
      const mx = mix(25, 14, k), my = mix(19, sip ? 7 : 10, k);
      rows(HERO.slice(20), 20, 0, 0);
      rows(TORSO, HEAD, 0, 0);
      closedBook(11, 16);
      rows(HERO.slice(0, HEAD), 0, 0, 0, sip ? CLOSED : {});
      if (sip) lids(0, 0);
      mug(mx, my, t);
      arm(11, 14, mix(13, mx - 1, reach), mix(15, my + 3, reach));
    },
    fuego(f) {
      // Recoge una rama del suelo, toma impulso y la lanza
      const grab = ease(f / 5), back = ease((f - 5) / 5), cast = ease((f - 10) / 2), rest = ease((f - 26) / 7);
      let hx = mix(mix(mix(13, 21, grab), 12, back), 21, cast), hy = mix(mix(mix(15, 20, grab), 7, back), 11, cast);
      hx = mix(hx, 13, rest); hy = mix(hy, 15, rest);
      rows(HERO.slice(20), 20, 0, 0);
      rows(TORSO, HEAD, 0, 0);
      closedBook(11, 16);
      rows(HERO.slice(0, HEAD), 0, 0, 0);
      if (f < 5) stick(23, 22, 0);
      else if (f < 12) stick(hx + 2, hy, -.5 - back * .6);
      else if (f < LANDS) {
        const k = (f - 11) / (LANDS - 11);
        stick(mix(23, 58, k), mix(10, 14, k) - Math.sin(k * Math.PI) * 14, k * 7);
      }
      arm(11, 14, hx, hy);
    },
    estirar(f) {
      const k = ease(Math.min(f / 6, (30 - f) / 6)), wide = f > 7 && f < 22, sway = wide ? Math.round(Math.sin(f * .7)) : 0;
      rows(HERO.slice(20), 20, 0, 0);
      arm(3, 13, mix(4, -2, k) + sway, mix(16, 1, k));
      rows(TORSO, HEAD, 0, 0);
      closedBook(11, 16);
      rows(HERO.slice(0, HEAD), 0, 0, -Math.round(k), k > .4 ? CLOSED : {});
      if (k > .4) lids(0, -1);
      if (wide) { px(10, 9, 'o', 3, 2); px(11, 10, 'R'); }
      arm(13, 14, mix(13, 21, k) + sway, mix(15, 1, k));
    },
    despertar(f) {
      const hop = f < 3 ? -3 : f < 5 ? -1 : 0;
      rows(HERO.slice(HEAD), HEAD, 0, hop);
      rows(HERO.slice(0, HEAD), 0, 0, hop);
      for (const x of [8, 12]) px(x, 6 + hop, 'e');
      px(18, -4 + hop, 'g', 2, 5); px(18, 2 + hop, 'g', 2, 2);
    },
    dormir(f, t) {
      // Primero cabecea; luego se queda frito
      const nod = f < 24 ? (f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0) : 2 + (t % 30 < 15 ? 0 : 1);
      const dx = nod > 1 ? 1 : 0, shut = f >= 24 || nod > 0;
      rows(HERO.slice(HEAD), HEAD, 0, 0);
      rows(HERO.slice(0, HEAD), 0, dx, nod, shut ? CLOSED : {});
      if (shut) lids(dx, nod);
      if (f > 26) for (let i = 0; i < 3; i++) {
        const life = (f - 27 + i * 14) % 42;
        if (f - 27 < (3 - i) % 3 * 14) continue;
        letterZ(16 + life * .25 + Math.sin(life * .25) * 2, 2 - life * .55, life < 12 ? 3 : life < 26 ? 4 : 5, `rgba(243,227,207,${clamp(1.3 - life / 38)})`);
      }
    },
    leer(f, t) {
      const breath = t % 24 < 12 ? 0 : 1;
      rows(HERO.slice(0, HEAD), 0, 0, breath, t % 34 ? {} : CLOSED);
      rows(HERO.slice(HEAD), HEAD, 0, 0);
    },
  };

  return {
    // Llamarada tras echar la rama: de 1 a 0.
    boost: t => t < stoked ? 0 : clamp(Math.min((t - stoked + 1) / 4, 1 - (t - stoked) / BOOST)),

    react(name, t) {
      touched = t;
      if (asleep) {
        asleep = 0;
        start('despertar', t);
        queued = name === 'celebrar' ? name : '';
      } else if (action === 'despertar') {
        if (name === 'celebrar') queued = name;
      } else if (name === 'celebrar') start(name, t);
      // Pasar página no corta lo que ya esté haciendo
      else if (name && !action) start(name, t);
    },

    tick(t) {
      if (action === 'fuego' && t - since === LANDS) stoked = t;
      if (action && t - since >= LENGTH[action]) {
        // Un respiro antes de la siguiente; pasar página no cuenta, o quien lee sin parar no vería ninguna
        if (action !== 'pagina') idleAt = Math.max(idleAt, t + 40);
        action = '';
        if (queued) { start(queued, t); queued = ''; }
      }
      if (action || asleep) return;
      if (t - touched > SLEEP_AFTER) asleep = t;
      else if (t > idleAt) {
        const options = IDLE.filter(a => a !== lastIdle);
        lastIdle = options[Math.floor(Math.random() * options.length)];
        start(lastIdle, t);
        idleAt = t + idleGap();
      }
    },

    // x: borde izquierdo · foot: línea del suelo
    draw(t, x, foot) {
      ox = x; oy = foot - HERO.length;
      px(-1, HERO.length - 1, 'rgba(10,5,20,.45)', 24, 2);
      if (action !== 'taza') { px(24, 24, 'rgba(10,5,20,.45)', 9, 2); mug(25, 19, t); }
      const pose = action || (asleep ? 'dormir' : 'leer');
      poses[pose](t - (action ? since : asleep), t);
    },
  };
}

/* El personaje junto a la hoguera: lo que hace, sea quien sea (los dibujos están en characters.js).
   Coordenadas en píxeles del dibujo, desde la esquina superior izquierda del personaje. */
import { CHARACTERS, SHADOW, SPLASH, clamp, ease, mix } from './characters.js';

const HEAD = 12, HEIGHT = 25; // filas de la cabeza y del personaje entero

// Duración de cada acción, en pasos de 120 ms.
const LENGTH = { pagina: 7, celebrar: 26, objeto: 40, fuego: 34, estirar: 30, despertar: 10 };
const IDLE = ['objeto', 'fuego', 'estirar'];
const SLEEP_AFTER = 1000;                          // 2 minutos sin avanzar
const idleGap = () => 250 + Math.random() * 250;   // de 30 a 60 segundos
const LANDS = 18, BOOST = 60;                      // la rama cae en el fuego; lo que dura la llamarada

export function createReader(dot) {
  let action = '', since = 0, queued = '', asleep = 0, touched = 0, idleAt = idleGap(), lastIdle = '', stoked = -Infinity;
  let who = CHARACTERS.lector;
  let ox = 0, oy = 0; // origen del personaje en la escena

  const px = (x, y, color, w = 1, h = 1) => dot(ox + Math.round(x), oy + Math.round(y), who.colors[color] || color, w, h);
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
  function stick(x, y, angle) {
    for (let i = -4; i <= 4; i++) {
      px(x + Math.cos(angle) * i, y + Math.sin(angle) * i, i < -2 ? '#5a321f' : '#8a5230', 2, 2);
    }
  }
  function letterZ(x, y, size, color) {
    px(x, y, color, size); px(x, y + size - 1, color, size);
    for (let i = 1; i < size - 1; i++) px(x + size - 1 - i, y + i, color);
  }
  // Lo que cada personaje necesita para dibujar sus cosas.
  const kit = { px, rows, arm, stick, letterZ };
  const head = (dx, dy, face = '') => {
    rows(who.head, who.headTop || 0, dx, dy);
    if (face) who.faces[face](kit, dx, dy);
  };
  // Cuerpo con las manos libres; lo que lee, cerrado en el regazo.
  const body = (dy = 0) => rows(who.body, HEAD, 0, dy);

  /* ---------- Poses: f es el paso dentro de la acción ---------- */
  const poses = {
    pagina(f, t) {
      who.reading(kit, 0, t);
      head(0, 0);
      who.turnPage(kit, f);
    },
    celebrar(f) {
      const k = ease(Math.min(f / 4, (26 - f) / 4)), hop = f > 3 && f < 21 && f % 6 < 3 ? -2 : 0;
      const by = mix(13, -9 - (who.lift || 0), k) + hop, bx = mix(12, 2, k);
      body(hop);
      arm(3, 13 + hop, mix(12, 2, k), by + 6);
      head(0, hop, k > .8 ? 'feliz' : '');
      who.openText(kit, bx, by);
      arm(14, 14 + hop, mix(14, 16, k), by + 6);
      if (f > 3) for (let i = 0; i < 12; i++) {
        const life = (f - 4 + i * 3) % 11, a = i * 2.4, d = 6 + life * 1.6;
        const x = 9 + Math.cos(a) * d * 1.2, y = -5 - (who.lift || 0) + Math.sin(a) * d * .8;
        if (life > 9 || f > 23) continue;
        const color = i % 3 ? '#f7bd3b' : '#f3f3e6';
        px(x, y, color);
        if (life < 5) { px(x - 1, y, color, 3); px(x, y - 1, color, 1, 3); }
      }
    },
    objeto(f, t) {
      body();
      who.closedText(kit, 11, 16);
      who.useItem(kit, f, t);
    },
    fuego(f) {
      // Recoge una rama del suelo, toma impulso y la lanza
      const grab = ease(f / 5), back = ease((f - 5) / 5), cast = ease((f - 10) / 2), rest = ease((f - 26) / 7);
      let hx = mix(mix(mix(13, 21, grab), 12, back), 21, cast), hy = mix(mix(mix(15, 20, grab), 7, back), 11, cast);
      hx = mix(hx, 13, rest); hy = mix(hy, 15, rest);
      body();
      who.closedText(kit, 11, 16);
      head(0, 0);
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
      arm(3, 13, mix(4, -2, k) + sway, mix(16, 1, k));
      body();
      who.closedText(kit, 11, 16);
      head(0, -Math.round(k), wide ? 'bostezo' : k > .4 ? 'cerrados' : '');
      arm(13, 14, mix(13, 21, k) + sway, mix(15, 1, k));
    },
    despertar(f, t) {
      const hop = f < 3 ? -3 : f < 5 ? -1 : 0;
      who.reading(kit, hop, t);
      head(0, hop, 'susto');
      px(18, -4 + hop, '#f7bd3b', 2, 5); px(18, 2 + hop, '#f7bd3b', 2, 2);
    },
    dormir(f, t) {
      // Primero cabecea; luego se queda frito
      const nod = f < 24 ? (f % 12 < 8 ? Math.min(2, Math.floor(f % 12 / 3)) : 0) : 2 + (t % 30 < 15 ? 0 : 1);
      who.reading(kit, 0, t);
      head(nod > 1 ? 1 : 0, nod, f >= 24 || nod > 0 ? 'cerrados' : '');
      if (f > 26) for (let i = 0; i < 3; i++) {
        const life = (f - 27 + i * 14) % 42;
        if (f - 27 < (3 - i) % 3 * 14) continue;
        letterZ(16 + life * .25 + Math.sin(life * .25) * 2, 2 - life * .55, life < 12 ? 3 : life < 26 ? 4 : 5, `rgba(243,227,207,${clamp(1.3 - life / 38)})`);
      }
    },
    leer(f, t) {
      if (who.headFirst) { head(0, t % 24 < 12 ? 0 : 1, t % 34 ? '' : 'cerrados'); who.reading(kit, 0, t); }
      else { who.reading(kit, 0, t); head(0, t % 24 < 12 ? 0 : 1, t % 34 ? '' : 'cerrados'); }
    },
  };

  // Un personaje puede tener poses propias (who.poses) y gestos que solo hace él (who.extras: nombre y duración)
  const lengthOf = name => LENGTH[name] || who.extras[name];

  return {
    character(name) {
      const next = CHARACTERS[name] || CHARACTERS.lector;
      if (next === who) return false;
      who = next;
      action = queued = lastIdle = ''; // no hereda la acción a medias del anterior
      return true;
    },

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
      if (action === 'escupir' && t - since === SPLASH) stoked = t - BOOST / 2; // solo chisporrotea
      if (action && t - since >= lengthOf(action)) {
        // Un respiro antes de la siguiente; pasar página no cuenta, o quien lee sin parar no vería ninguna
        if (action !== 'pagina') idleAt = Math.max(idleAt, t + 40);
        action = '';
        if (queued) { start(queued, t); queued = ''; }
      }
      if (action || asleep) return;
      if (t - touched > SLEEP_AFTER) asleep = t;
      else if (t > idleAt) {
        const options = [...IDLE, ...Object.keys(who.extras || {})].filter(a => a !== lastIdle);
        lastIdle = options[Math.floor(Math.random() * options.length)];
        start(lastIdle, t);
        idleAt = t + idleGap();
      }
    },

    // x: borde izquierdo · foot: línea del suelo
    draw(t, x, foot) {
      ox = x; oy = foot - HEIGHT;
      px(-1, HEIGHT - 1, SHADOW, 24, 2);
      if (action !== 'objeto') who.restingItem(kit, t);
      const pose = action || (asleep ? 'dormir' : 'leer');
      const f = t - (action ? since : asleep);
      if (who.poses) who.poses[pose](kit, f, t); else poses[pose](f, t);
    },
  };
}

/* La luz de la escena, calculada en cada paso. Al pintar un lugar, cada píxel recuerda de qué rampa salió y en qué punto;
   aquí la hoguera, las velas y los cristales lo suben o lo bajan por esa misma rampa, así que nunca sale un color ajeno.
   El cielo, el mar y lo que brilla por sí solo no cambian. */
// Planos: lejos, fondo de los huecos, muro, suelo y lo que está de pie sobre él. MID es el muro y STILL un objeto, sin luz
const FAR = 0, BACK = 1, WALL = 2, FLOOR = 3, PROP = 4, MID = 5, STILL = 6;
const LAYER = [0, 1, 2, 3, 4, 2, 4]; // la capa de cada plano; depth.js las monta
const LAYERS = 5;
const LAMP_Y = 15;    // altura de la llama sobre el suelo
const LOOM = 1.6;     // cuánto crece en el muro la sombra del personaje
const DARKEST = .12;  // luz que queda dentro de una sombra
const UMBRA = .78;    // cuánto apaga además el tono de la pared
const BRIGHTEST = .8;  // hasta dónde sube la rampa por la luz

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgba = c => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0;

export function createLight({ dither, hash }) {
  let W = 0, H = 0, N = 0, g, plane = WALL, foot = 0, recording = false;
  let planes, ramps, values, softs, feet, base, sheet, props = [];          // lo que recuerda cada píxel
  let table = [], ids = new Map(), refs = new WeakMap(), unlit = new Set(), known = new Map(), last = {};
  let casters = [], lamps = [], lit = [], fire, open, cover;

  // Cada rampa se guarda una sola vez, aunque se escriba de nuevo en cada píxel
  function rampId(ramp) {
    let id = refs.get(ramp);
    if (id !== undefined) return id;
    const key = ramp.join();
    id = ids.get(key);
    if (id === undefined) { id = table.length; table.push(Uint32Array.from(ramp, rgba)); ids.set(key, id); }
    refs.set(ramp, id);
    return id;
  }
  // Un color suelto que recibe luz (los lomos de los libros): su rampa son sus propias sombras y luces
  function tintId(color) {
    let id = ids.get(color);
    if (id === undefined) {
      const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
      const ramp = [.35, .55, .77, 1, 1.35, 1.75, 2.2].map(k => '#' + c.map((v, i) => Math.round(Math.min(255, v * k * (k > 1 ? [1.06, 1, .88][i] : 1))).toString(16).padStart(2, '0')).join(''));
      id = table.length; table.push(Uint32Array.from(ramp, rgba)); ids.set(color, id);
    }
    return id;
  }

  return {
    FAR, BACK, WALL, FLOOR, PROP, MID, STILL,
    get sheet() { return sheet; }, // las capas ya iluminadas, una detrás de otra
    get props() { return props; }, // píxeles de los objetos, de lejos a cerca
    get lamps() { return lamps; },
    get recording() { return recording; },
    solid: i => planes[i] === WALL,

    /* ---------- Mientras se pinta ---------- */
    // dark: rampas que no reciben luz
    begin(width, height, geometry, palette, dark) {
      W = width; H = height; g = geometry;
      const n = (N = W * H) * LAYERS;
      planes = new Uint8Array(n); ramps = new Uint16Array(n); values = new Float32Array(n); softs = new Float32Array(n);
      feet = new Int16Array(N); base = new Uint32Array(n); sheet = new Uint32Array(n);
      table = []; ids = new Map(); refs = new WeakMap(); known = new Map(); last = {};
      casters = []; lamps = []; plane = WALL; foot = g.fy; recording = true;
      unlit = new Set(dark);
      for (const ramp of Object.values(palette)) if (Array.isArray(ramp) && !unlit.has(ramp)) ramp.forEach((c, i) => known.set(c, [ramp, i / (ramp.length - 1)]));
    },
    // Lo que se pinte a partir de ahora pertenece a este plano; tint: también los colores sueltos reciben luz
    on(next, tint = false) { plane = next; last.tint = tint; },
    // Fila del suelo en la que se apoya el objeto que se va a pintar
    stand(y) { foot = Math.round(y); },
    // Abre un hueco en el muro
    hole(x, y) { const i = N * 2 + y * W + x; if (x >= 0 && y >= 0 && x < W && y < H) base[i] = planes[i] = 0; },
    note(ramp, v, soft, color) { if (recording) { last.ramp = ramp; last.v = v; last.soft = soft; last.color = color; } },
    pixel(i, color) {
      if (!recording) return;
      if (LAYER[plane] === 4) feet[i] = foot;
      i += LAYER[plane] * N;
      base[i] = rgba(color);
      planes[i] = FAR;
      if (plane === FAR || plane >= MID) return;
      let ramp, v, soft = .3;
      if (color === last.color) { ({ ramp, v, soft } = last); if (unlit.has(ramp)) return; }
      else if (known.has(color)) [ramp, v] = known.get(color);
      else if (!last.tint) return;
      planes[i] = plane; values[i] = ramp ? v : .5; softs[i] = soft;
      ramps[i] = ramp ? rampId(ramp) : tintId(color);
    },
    // Algo que se alza en el suelo y tapa la hoguera: centro del pie, medio ancho y altura
    caster(x, y, r, h) { if (recording && plane !== FAR && plane !== MID) casters.push([x, y, r, h]); },
    // Una luz pequeña: centro, alcance, fuerza y su latido (sin él, tiembla como una vela)
    lamp(x, y, r, power, pulse) { lamps.push({ x, y, r, power, pulse }); },

    /* ---------- Una vez pintado ---------- */
    end() {
      recording = false;
      lit = []; fire = new Float32Array(base.length); open = new Float32Array(base.length).fill(1); cover = new Float32Array(base.length);
      props = [];
      for (let i = 0; i < N; i++) if (base[N * 4 + i]) props.push({ i: N * 4 + i, y: feet[i] });
      props.sort((a, b) => a.y - b.y);
      const { fx, fy, gy, hy } = g, reach = Math.min(W * .55, 150), deep = (H - gy) * .95;
      // ¿Cuánto tapa un objeto la luz que va del punto (x, y) del suelo a la hoguera?
      const blocked = (x, y, [cx, cy, r, h]) => {
        const ry = Math.max(1.5, r * .3), dx = (fx - x) / r, dy = (fy + 3 - y) / ry, px = (x - cx) / r, py = (y - cy) / ry;
        const a = dx * dx + dy * dy, u = clamp(-(px * dx + py * dy) / a, 0, 1);
        if (u * LAMP_Y > h) return 0; // la luz le pasa por encima
        return clamp((1.12 - Math.hypot(px + dx * u, py + dy * u)) / .3, 0, 1);
      };
      const near = casters.filter(([x, y, , h]) => h > 2 && y > gy && Math.hypot(x - fx, y - fy) > 9);
      const body = [fx - 62, fy + 6, 27, 60];
      for (let i = 0; i < base.length; i++) {
        if (!planes[i]) continue;
        const x = i % W, y = Math.floor(i / W) % H;
        lit.push(i);
        if (planes[i] === FLOOR) {
          fire[i] = Math.hypot((x - fx) / reach, (y - fy) / deep);
          for (const c of near) open[i] = Math.min(open[i], 1 - blocked(x, y, c));
          cover[i] = blocked(x, y, body);
        } else fire[i] = Math.hypot((x - fx) / (W * .5), (y - gy) / (hy * 1.1));
      }
      // Cada vela guarda solo los píxeles a los que llega
      for (const l of lamps) {
        l.at = []; l.k = [];
        for (let y = Math.max(0, Math.floor(l.y - l.r)); y < Math.min(H, l.y + l.r); y++) for (let x = Math.max(0, Math.floor(l.x - l.r)); x < Math.min(W, l.x + l.r); x++) {
          for (let i = y * W + x; i < base.length; i += N) {
            const d = Math.hypot(x - l.x, (y - l.y) * (planes[i] === FLOOR ? 1.7 : 1)) / l.r;
            if (planes[i] && d < 1) { l.at.push(i); l.k.push((1 - d) * (1 - d) * l.power); }
          }
        }
      }
    },

    /* ---------- En cada paso ---------- */
    // boost: llamarada, de 0 a 1 · shape: silueta del personaje en este paso, o null si aún no está
    shade(t, boost, shape) {
      const out = sheet, { fx, fy, gy } = g;
      out.set(base);
      // El temblor se mantiene tres pasos: uno distinto en cada paso haría hervir el tramado
      const beat = Math.floor(t / 3), level = 1 + (hash(beat, 7, 91) - .5) * .13 + boost * .4, grow = 1 / (1 + boost * .3);
      const swayX = Math.round(Math.sin(beat * .9) * 1.4), swayY = Math.round(hash(beat, 3, 92) * 2), fireY = fy - LAMP_Y + 8;
      const add = new Float32Array(base.length);
      lamps.forEach((l, n) => {
        const k = l.pulse ? l.pulse(t) : .88 + hash(n, t >> 1, 93) * .24;
        for (let j = 0; j < l.at.length; j++) add[l.at[j]] += l.k[j] * k;
      });
      const solid = (x, y) => { // de un punto del muro a la silueta, a través de la llama
        const X = Math.round(fx + (x - fx - swayX) / LOOM - shape.x), Y = Math.round(fireY + (y - fireY - swayY) / LOOM - shape.y);
        return X >= 0 && Y >= 0 && X < shape.w && Y < shape.h ? shape.data[Y * shape.w + X] : 0;
      };
      for (const i of lit) {
        const x = i % W, y = (i - x) / W % H, kind = planes[i], F = Math.max(0, 1 - fire[i]), ramp = table[ramps[i]];
        let see = open[i];
        if (shape) {
          if (kind === FLOOR) see = Math.min(see, 1 - cover[i]);
          else if ((kind === WALL || kind === BACK) && x < fx && y < gy + 8) see = 1 - (solid(x - 1, y) + solid(x + 1, y) + solid(x, y - 1) + solid(x, y + 1)) / 4;
        }
        // La pintura ya lleva la luz de una hoguera en calma: se quita y se pone la de ahora
        const own = kind === FLOOR ? .5 : .32, gain = kind === FLOOR ? 1.35 : 1.9;
        const warm = Math.max(0, 1 - fire[i] * grow) * own * gain * level * (DARKEST + (1 - DARKEST) * see) - F * own;
        // Las juntas y los huecos apenas devuelven luz, y ninguna piedra llega a brillar como una llama
        const v0 = values[i], body = .1 + .9 * Math.min(1, v0 * 4), glow = (Math.max(0, warm) + add[i]) * body;
        const room = Math.max(.04, BRIGHTEST - v0);
        let v = v0 + Math.min(0, warm) + room * (1 - Math.exp(-glow / room)); // se acerca al tope sin aplanarse en él
        v *= 1 - (1 - see) * Math.min(1, F * 2.4) * UMBRA;
        out[i] = ramp[clamp(Math.floor(clamp(v, 0, 1) * (ramp.length - 1) + .5 + (dither(x, y) - .5) * softs[i]), 0, ramp.length - 1)];
      }
    },
  };
}

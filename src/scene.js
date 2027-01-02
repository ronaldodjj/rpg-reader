import { createReader, TICK } from './reader.js';
import { createPlaces } from './places.js';
import { createLight } from './light.js';
import { createDepth, LEDGE, MARGIN } from './depth.js';
import { createAtmosphere } from './atmosphere.js';

/* Escenario pixel art: el fondo y la hoguera se dibujan aquí, por código, y stage.js los pone en pantalla
   con Phaser junto al personaje. Mientras Phaser carga, o si no puede, se ve directamente este lienzo.
   Se compone a la medida de la pantalla
   (con píxeles enteros), así la hoguera y el personaje caben siempre.
   Los lugares de cada personaje están en places.js. */
export const Scene = (() => {
  // El cielo de cada capítulo, que se ve por el ventanal de la biblioteca; su nombre elige también la música.
  // Rampas de color: siempre de oscuro a claro.
  const PALETTES = {
    atardecer: {
      sky: ['#24124a', '#34165a', '#4d1c66', '#6e2470', '#96306f', '#c03f62', '#e25a4f', '#f58443', '#fdb24a', '#ffd76a'],
      orb: '#ffe88a', halo: '#ffc653', sun: true,
      mountain: ['#3a1c5c', '#4d2468', '#7a3672', '#b04f6e'],
    },
    noche: {
      sky: ['#080a24', '#0b0f30', '#10163e', '#161f4e', '#1e2a60', '#283872', '#344884', '#435a96', '#5870a8', '#7088b8'],
      orb: '#eef0ff', halo: '#8c9cd0', sun: false,
      mountain: ['#131a42', '#1a2452', '#2a3868', '#42558a'],
    },
    alba: {
      sky: ['#3f6aa6', '#4f7cb4', '#648fc0', '#7ea3ca', '#9bb6d0', '#b9c6d2', '#d8d0cc', '#f0d4bc', '#fbdcac', '#ffebbd'],
      orb: '#fffbe0', halo: '#ffe9ac', sun: true,
      mountain: ['#5a7aa0', '#6a8aac', '#8ea6ba', '#d0c4b8'],
    },
    nieve: {
      sky: ['#18223e', '#202d4e', '#2b3b60', '#384c74', '#486088', '#5d779c', '#768fae', '#94a8be', '#b4c0ce', '#d2d4d8'],
      orb: '#ffffff', halo: '#c6d2e4', sun: false,
      mountain: ['#3a4c70', '#4c6086', '#8c9ebc', '#dce6f2'],
      snow: true,
    },
  };
  const NAMES = Object.keys(PALETTES);

  const FIRE = ['#c9302a', '#ef6428', '#fb9a30', '#ffd052', '#fff3b0'];

  /* ---------- Ruido y lienzo de píxeles ---------- */
  const hash = (x, y, s = 0) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, s) => {
    const X = Math.floor(x), Y = Math.floor(y);
    let u = x - X, v = y - Y;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (hash(X, Y, s) * (1 - u) + hash(X + 1, Y, s) * u) * (1 - v) + (hash(X, Y + 1, s) * (1 - u) + hash(X + 1, Y + 1, s) * u) * v;
  };
  const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const rgb = {};
  const parse = c => rgb[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

  const light = createLight({ dither, hash });

  let element, canvas, ctx, view, image, W = 0, H = 0, whole = 0, scale = 1, g = {}; // W: ancho de lo pintado, con su margen a cada lado
  let name = NAMES[0], seed = 1, timer = null, t = 1;
  const depth = createDepth(light, g);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function put(x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (light.recording) return light.pixel(y * W + x, color);
    const c = parse(color), i = (y * W + x) * 4, d = image.data;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  // Escoge un tono de la rampa; v entre 0 y 1, con tramado en las transiciones.
  const tone = (ramp, v, x, y, soft = 1) => {
    const color = ramp[clamp(Math.floor(v * (ramp.length - 1) + .5 + (dither(x, y) - .5) * soft), 0, ramp.length - 1)];
    light.note(ramp, v, soft, color);
    return color;
  };

  /* ---------- Piezas del paisaje ---------- */
  function sky(p) {
    const { hy, sunX } = g, end = Math.ceil(hy + 30);
    for (let y = 0; y < end; y++) for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.hypot((x - sunX) / (W * .55 + 40), (y - hy) / (hy * .75)));
      let v = Math.pow(y / hy, 1.25) * .72 + glow * (p.sun ? .42 : .16) + (fbm(x / 46, y / 2.6, seed) - .5) * .16;
      let color = tone(p.sky, clamp(v, 0, 1), x, y, .9);
      const f = y / hy;
      if (f > .2 && f < .95) {
        const n = fbm(x / 24, y / 6.5, seed + 9), th = .6 + Math.abs(f - .62) * .26;
        if (n > th) {
          const lit = n - fbm(x / 24, (y - 2) / 6.5, seed + 9);
          color = p.cloud[lit < -.035 ? 2 : n > th + .07 || lit < 0 ? 1 : 0];
        }
      }
      put(x, y, color);
    }
    if (p.sun) for (let y = -11; y <= 11; y++) for (let x = -12; x <= 12; x++) {
      const d = Math.hypot(x, y * 1.08);
      if (d < 9.5) put(sunX + x, hy - 3 + y, p.orb);
      else if (d < 11.5 && dither(x, y) > .4) put(sunX + x, hy - 3 + y, p.halo);
    }
  }

  function mountains(p) {
    const { hy, sunX, gy } = g;
    // Dos macizos que bajan hacia el sol y dejan ver el valle
    const peaks = [
      { x: W * (.3 + hash(1, seed) * .06), h: hy * .36 },
      { x: W * (.9 + hash(2, seed) * .06), h: hy * .46 },
      { x: W * (.71 + hash(3, seed) * .04), h: hy * .2 },
      { x: W * .03, h: hy * .22 },
    ].map(k => ({ ...k, w: Math.max(30, Math.abs(k.x - sunX) * .98) }));
    for (let x = 0; x < W; x++) {
      let top = hy + 5, peak = peaks[0];
      for (const k of peaks) {
        const y = hy + 5 - k.h * (1 - Math.abs(x - k.x) / k.w);
        if (y < top) { top = y; peak = k; }
      }
      top += (fbm(x / 7, seed, 21) - .5) * 9;
      const facing = Math.sign(sunX - peak.x) === Math.sign(x - peak.x);
      for (let y = Math.floor(top); y < gy; y++) {
        const d = y - top, dir = x < peak.x ? 1 : -1;
        const crease = noise((x + dir * d * .75) / 5, d / 16, seed + 30);
        let v = (facing ? .5 : .22) + (crease - .5) * .9 - d / (hy * .9);
        if (d < 1.5 && facing) v += .35;
        put(x, y, tone(p.mountain, clamp(v, 0, 1), x, y, .8));
      }
    }
  }

  // Loma con la silueta de un bosque lejano
  function hill(color, topAt, tooth) {
    for (let x = 0; x < W; x++) {
      const cell = Math.floor(x / 5), k = x - cell * 5;
      const top = topAt(x) - (2.5 - Math.abs(k - 2)) * (.4 + hash(cell, tooth) * 1.7);
      for (let y = Math.floor(top); y < g.gy + 8; y++) put(x, y, color);
    }
  }

  function ground(p) {
    light.on(light.FLOOR);
    const { gy, fx, fy } = g, rx = Math.min(W * .42, 118), ry = (H - gy) * .52;
    for (let x = 0; x < W; x++) {
      const top = gy + (noise(x / 9, 0, seed + 40) - .5) * 5;
      for (let y = Math.floor(top); y < H; y++) {
        const d = Math.hypot((x - fx + 14) / rx, (y - fy) / ry) + (fbm(x / 13, y / 4, seed + 41) - .5) * .5;
        const near = 1 - Math.hypot((x - fx) / (rx * 1.25), (y - fy) / (ry * 1.5));
        const fade = (y - gy) / (H - gy);
        let color;
        if (d < 1) color = tone(p.dirt, clamp(near * .95 + (noise(x / 7, y / 1.3, seed + 42) - .5) * .5, 0, 1), x, y, .5);
        else color = tone(p.grass, clamp(.12 + near * .55 + (fbm(x / 3, y / 2, seed + 43) - .5) * .8, 0, 1), x, y, .7);
        put(x, y, color);
      }
    }
    // Matas: en el borde del claro y sueltas por la hierba
    for (let i = 0; i < W * 1.7; i++) {
      const x = Math.floor(hash(i, 1, seed + 50) * W), y = gy + Math.pow(hash(i, 2, seed + 50), 1.4) * (H - gy) * .85;
      if (Math.hypot((x - fx + 14) / rx, (y - fy) / ry) < 1.02) continue;
      const near = 1 - Math.abs(x - fx) / (W * .55), h = 2 + Math.floor(hash(i, 3) * 4), lean = hash(i, 4) > .5 ? 1 : -1;
      for (let j = 0; j < h; j++) put(x + (j > 2 ? lean : 0), y - j, p.grass[clamp(Math.floor(near * 2 + hash(i, 5) * 1.6 + j * .25), 0, 3)]);
    }
    light.on(light.PROP);
  }

  function rock(p, cx, cy, rx, ry, foot = cy) {
    const toFire = cx < g.fx ? 1 : -1;
    light.caster(cx, cy, rx, ry);
    light.stand(foot);
    for (let y = -ry; y <= 1; y++) for (let x = -rx; x <= rx; x++) {
      const d = Math.pow(Math.abs(x) / rx, 2.4) + Math.pow(Math.abs(y) / ry, 2.2) + (noise((x + cx) / 4, y / 4, seed + 60) - .5) * .3;
      if (d > 1) continue;
      const crack = noise((x + cx) / 3.2, (y + x * .4) / 2.6, seed + 61);
      const v = .3 + (x * toFire / rx) * .3 + (-y / ry) * .4 + (crack - .5) * .75 - (y > -2 ? .35 : 0);
      put(cx + x, cy + y, d > .86 && x * toFire < 0 ? p.rock[0] : tone(p.rock, clamp(v, 0, 1), x, y, .35));
    }
  }

  function foliage(ramp, cx, cy, r, squash, light) {
    for (let y = -r; y <= r; y++) for (let x = -r * 1.4; x <= r * 1.4; x++) {
      const X = Math.round(cx + x), Y = Math.round(cy + y);
      const d = Math.hypot(x / 1.35, y / squash) / r + (noise(X / 3.4, Y / 2.6, 71) - .5) * .85;
      if (d > .86) continue;
      const v = noise(X / 2.6, Y / 1.9, 72) * .75 + (-y / r) * .16 + light * (x / r) * .2 - .04;
      put(X, Y, tone(ramp, clamp(v, 0, 1), X, Y, .3));
    }
  }

  function campfire(p) {
    const { fx, fy } = g;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + i / 8 * Math.PI;
      rock({ rock: [p.rock[0], p.rock[1], p.rock[2], '#c07048'] }, Math.round(fx + Math.cos(a) * 14), Math.round(fy + Math.sin(a) * 3), 3, 3);
    }
    for (let i = -10; i <= 10; i++) for (let k = 0; k < 3; k++) {
      put(fx + i, fy - 1 + k + i * .16, k ? '#3a1a18' : '#7a3a20');
      put(fx + i, fy - 1 + k - i * .16, k ? '#2c1214' : '#93481f');
    }
  }

  function frontStones(p) {
    const { fx, fy } = g, ramp = { rock: [p.rock[0], p.rock[1], p.rock[2], '#d98a52'] };
    [-16, -10, -3, 4, 11, 17].forEach((x, i) => rock(ramp, fx + x, fy + (i === 0 || i === 5 ? 3 : 6), 4, 4));
  }

  // El suelo termina en un borde de sillares: un canto con luz y la cara en sombra
  function ledge(p) {
    const ramp = p.stone || p.rock, top = H - LEDGE;
    light.on(light.PROP);
    light.stand(H - 4);
    for (let x = 0; x < W; x++) {
      const cell = Math.floor((x + 7) / 23), k = (x + 7) % 23, chip = hash(cell, 1, 81) > .6 && k < 5 ? 1 : 0;
      for (let y = top + chip; y < H; y++) {
        const d = y - top, joint = k === 0 && d > 1;
        const v = d < 2 ? .5 + hash(cell, 2, 81) * .14 : d > 9 ? .05 : .2 + hash(cell, 3, 81) * .1 - d * .012 + (noise(x / 4, y / 3, 82) - .5) * .18;
        put(x, y, tone(ramp, joint ? .04 : clamp(v, 0, 1), x, y, .3));
      }
    }
  }

  function render() {
    const p = place.palette;
    view = ctx.createImageData(W - MARGIN * 2, H);
    g.hy = Math.round(H * .46);
    g.gy = Math.round(H - Math.max(42, H * .31));
    g.u = (g.gy - g.hy) / 52;
    g.sunX = Math.round(W * (place.sunAt || .58));
    g.fx = Math.round(W / 2 + 17);
    g.fy = Math.round(g.gy + (H - g.gy - LEDGE) * .58);

    // No reciben luz el cielo ni lo que se ve a lo lejos
    light.begin(W, H, g, p, [p.sky, p.cloud, p.mountain, p.hill, p.mist, p.sea, p.snow, p.crystal, ...Object.values(PALETTES).flatMap(m => [m.sky, m.mountain])]);
    place.paint(p);
    ledge(p);
    place.lamps();
    light.on(light.STILL);
    campfire(p);
    light.end();
    // Las piedras de delante van en su propia capa, por encima del fuego.
    image = ctx.createImageData(W, H);
    frontStones(p);
    g.front = document.createElement('canvas');
    g.front.width = W; g.front.height = H;
    g.front.getContext('2d').putImageData(image, 0, 0);
    document.body.style.backgroundColor = p.base;
    air.dress(place, p);
  }

  /* ---------- Animación ---------- */
  const dot = (x, y, color, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x) - MARGIN + depth.slide, Math.round(y), w, h); };

  function flames() {
    // Al avivar el fuego la llama crece y poco a poco vuelve a su tamaño
    const { fx, fy } = g, boost = reader ? reader.boost(t) : 0, tall = (27 + Math.sin(t * .9) * 2) * (1 + boost * .55);
    for (let y = 0; y < tall + 3; y++) {
      const f = y / tall, sway = Math.sin(t * .8 + y * .28) * 2.2 * f;
      const w = 10.5 * Math.pow(Math.max(0, 1 - f), .8) * (.75 + .5 * Math.sin(Math.min(1, f * 3 + .35) * 1.6)) * (1 + boost * .18);
      for (let x = -13; x <= 13; x++) {
        const lick = (noise((x + 40) / 2.6, (y + t * 3.4) / 4.5, 90) - .45) * (4 + 7 * f);
        const r = w + lick - Math.abs(x - sway);
        if (r < 0) continue;
        dot(fx + x, fy + 1 - y, FIRE[clamp(Math.floor(r / 2.1 + (1 - f) * .9), 0, 4)]);
      }
    }
    for (let i = 0; i < 8 + Math.round(boost * 14); i++) {
      const life = (t * 1.3 + i * 13) % 74, x = fx + Math.sin(life * .13 + i * 2) * (4 + life * .12);
      if (life > 14) dot(x, fy - 14 - life, life > 52 ? FIRE[0] : life > 34 ? FIRE[1] : FIRE[2], life < 40 && i % 3 === 0 ? 2 : 1, life < 40 && i % 3 === 0 ? 2 : 1);
    }
  }

  // El fuego en el suelo mojado: una estela rota por las juntas de las losas
  function mirror() {
    const { fx, fy } = g, from = fy + 9, rows = H - LEDGE - from;
    for (let d = 0; d < rows; d++) {
      const w = 19 - d * .9 + Math.sin(t * .5 + d * 1.7) * 2;
      for (let x = -Math.round(w); x <= w; x++) {
        if (noise((x + 50) / 5, d * .9 + t * .05, 84) < .36 + Math.abs(x) / 50) continue;
        dot(fx + x, from + d, `rgba(255,${196 - Math.abs(x) * 6},80,${.72 * (1 - d / (rows + 5))})`);
      }
    }
  }

  const places = createPlaces({ put, dot, tone, noise, fbm, hash, dither, clamp, smooth, foliage, rock, hill, sky, mountains, ground, light, depth, g, size: () => ({ W, H, seed }), mood: () => PALETTES[name] });
  let place = places.lector; // cada personaje tiene el suyo
  let who = 'lector', reader = null, stage = null; // los dos últimos llegan con Phaser

  // La luz cambia con cada paso; al mover la cámara basta con volver a montar las capas
  const feet = () => ({ x: g.fx - 58, foot: g.fy + 7 });
  function draw() {
    const { x, foot } = feet();
    light.shade(t, reader ? reader.boost(t) : 0, stage?.shape(reader.frame(t), x, foot));
    show();
  }
  function show() {
    const p = place.palette, { x, foot } = feet();
    depth.look(camera);
    depth.compose(view, W, H);
    ctx.putImageData(view, 0, 0);
    place.live(p, t);
    depth.stand(g.fy);
    flames();
    if (!place.dry) mirror();
    ctx.drawImage(g.front, -MARGIN, 0);
    stage?.draw(reader.frame(t), x - MARGIN + depth.foot(foot), foot);
    air.frame(t, camera, reader ? reader.boost(t) : 0);
  }

  /* ---------- Cámara ---------- */
  // Sigue al ratón; sin él (o si se queda quieto) se mece muy despacio. Con movimiento reducido no se mueve.
  const DRIFT = 200, IDLE = 40; // pasos que dura un vaivén y los que espera al ratón
  let air = null, camera = 0, aim = 0, pointed = -Infinity, moving = 0;
  const active = () => W && !document.hidden && !still.matches && !element.hidden;
  function follow() {
    moving = 0;
    if (!active()) return;
    const before = Math.round(camera * MARGIN * 2);
    camera += (aim - camera) * .09;
    if (Math.round(camera * MARGIN * 2) !== before) show();
    if (Math.abs(aim - camera) > .01) moving = requestAnimationFrame(follow);
  }
  function point(e) {
    if (e.pointerType !== 'mouse') return;
    aim = clamp(e.clientX / innerWidth * 2 - 1, -1, 1);
    pointed = t;
    moving ||= requestAnimationFrame(follow);
  }
  function drift() {
    if (t - pointed < IDLE) return;
    aim = Math.sin(t / DRIFT * Math.PI * 2) * .7;
    camera += clamp((aim - camera) * .2, -.03, .03);
  }

  return {
    NAMES,
    // Con el personaje cambia también el lugar
    character(name) {
      const next = places[name] ? name : 'lector';
      if (next === who) return;
      who = next;
      place = places[who];
      reader?.character(who);
      stage?.character(who);
      if (W) { render(); draw(); }
    },
    // El personaje reacciona: 'pagina', 'celebrar', 'objeto', 'fuego', 'estirar'. Sin nombre, solo se despierta.
    react(action) { if (!still.matches && !element.hidden) reader?.react(action, t); },
    init(container) {
      element = container;
      canvas = document.createElement('canvas');
      ctx = canvas.getContext('2d');
      element.append(canvas);
      air = createAtmosphere({ element, hash, g, light, depth });
      addEventListener('pointermove', point, { passive: true });
      still.addEventListener('change', () => { camera = aim = 0; if (W) draw(); });
      timer ||= setInterval(() => { if (active()) { t++; reader?.tick(t); drift(); draw(); } }, TICK);
    },
    // Phaser pesa más que el resto de la aplicación: se carga aparte, con la biblioteca ya a la vista.
    async start() {
      const { createStage } = await import('./stage.js');
      const next = createStage({
        parent: element, source: canvas, zoom: scale, onSheet: () => draw(),
        onReady(registry) {
          reader = createReader(registry);
          reader.character(who);
          stage = next;
          stage.character(who);
          canvas.remove();
          stage.resize(W - MARGIN * 2, H, scale); // por si la ventana cambió mientras cargaba
          render();
          draw();
        },
      });
    },
    // Tamaño en píxeles de pantalla; el dibujo usa píxeles de 2, 3, 4… de lado.
    fit(width, height) {
      const next = Math.max(2, Math.round(Math.min(height / 165, width / 190)));
      const w = Math.ceil(width / next), h = Math.max(60, Math.ceil(height / next)), all = Math.max(h, Math.ceil(innerHeight / next));
      if (w + MARGIN * 2 === W && h === H && all === whole && next === scale) return;
      whole = all; W = w + MARGIN * 2; H = h; scale = next;
      if (stage) stage.resize(w, H, scale);
      else { canvas.width = w; canvas.height = H; }
      canvas.style.width = w * scale + 'px';
      canvas.style.height = H * scale + 'px';
      air.resize(w, H, whole, scale);
      render();
      draw();
    },
    set(nextName, nextSeed = 1) {
      const n = PALETTES[nextName] ? nextName : NAMES[0];
      if (n === name && nextSeed === seed) return;
      name = n; seed = nextSeed;
      if (W) { render(); draw(); }
    },
  };
})();

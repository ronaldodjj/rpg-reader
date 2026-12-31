/* El taller de los personajes. Cada pieza es un volumen iluminado desde la hoguera (a la derecha) y reducido a una
   rampa corta de color, de oscuro a claro. Coordenadas del dibujo: suelo en y = 76, hoguera en x = 102. */
export const W = 128, H = 96, SX = 10, SY = 12; // mesa de build.js y dónde cae en ella el origen del dibujo
export const INK = '#08060b';
export const RAMPS = {
  steel: ['#0b0b11', '#191b23', '#2d3039', '#494d57', '#70747a', '#a3a29c', '#e6dcc4'],
  leather: ['#110a0b', '#25120f', '#40201a', '#653223', '#91502e', '#c77f45'],
  page: ['#2a2019', '#54432f', '#85704d', '#b79c6c', '#e0c993', '#f9ebc0'],
  gold: ['#241408', '#53300f', '#8a5a1c', '#c58d32', '#f3cd6c'],
  rock: ['#120f14', '#1f1b21', '#312c32', '#4a4042', '#6d5a4b', '#94754f'],
  red: ['#10060a', '#260a10', '#480f16', '#78181d', '#a92a26', '#d9553b'],
  black: ['#08070b', '#110f14', '#1c181d', '#2b2427', '#43373a', '#6a544a'],
  bone: ['#17110f', '#352a23', '#5f4f3e', '#8f7b5e', '#c2ac83', '#efdfb4'],
  skin: ['#1e0f0f', '#3e211b', '#6e402e', '#a06844', '#cc9464', '#efc290'],
};

export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = k => (k = cl(k), k * k * (3 - 2 * k));
export const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y; return (hash(X, Y) * (1 - u) + hash(X + 1, Y) * u) * (1 - v) + (hash(X, Y + 1) * (1 - u) + hash(X + 1, Y + 1) * u) * v; };

/* ---------- Formas: distancia al borde, negativa por dentro. box: dónde merece la pena mirar ---------- */
const boxed = (sdf, xs, ys, r) => Object.assign(sdf, { box: [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r] });
export const capsule = (ax, ay, ra, bx, by, rb) => boxed((x, y) => {
  const dx = bx - ax, dy = by - ay, k = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k) - (ra + (rb - ra) * k);
}, [ax, bx], [ay, by], Math.max(ra, rb) + 2);
export const poly = pts => boxed((x, y) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[j], dx = bx - ax, dy = by - ay;
    const k = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    d = Math.min(d, Math.hypot(x - ax - dx * k, y - ay - dy * k));
    if ((ay > y) !== (by > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
  }
  return inside ? -d : d;
}, pts.map(q => q[0]), pts.map(q => q[1]), 2);

/* ---------- Mesa de dibujo ---------- */
export function createTable({ glow = 0 } = {}) {
  const px = new Array(W * H).fill(null), veils = [];
  let ox = SX, oy = SY;
  const shift = (x, y, paint) => { ox += x; oy += y; paint(); ox -= x; oy -= y; };
  const get = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : px[y * W + x];
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const set = (x, y, c) => put(Math.round(x) + ox, Math.round(y) + oy, c);
  const line = (x0, y0, x1, y1, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  // round: anchura del bisel · lit: exposición · bump: relieve · ink: contorno sobre lo que tapa
  function part(sdf, ramp, { round = 4, lit = 1, bump, ink = true } = {}) {
    const hgt = (x, y) => { const k = cl(-sdf(x, y) / round); return Math.sqrt(1 - (1 - k) ** 2) * round + (bump ? bump(x, y) : 0); };
    const [bx0, by0, bx1, by1] = sdf.box;
    for (let Y = Math.max(0, Math.floor(by0 + oy)); Y < Math.min(H, by1 + oy + 1); Y++) for (let X = Math.max(0, Math.floor(bx0 + ox)); X < Math.min(W, bx1 + ox + 1); X++) {
      const x = X - ox, y = Y - oy, d = sdf(x, y);
      if (d > 0) { if (ink && d < .95 && get(X, Y)) put(X, Y, INK); continue; }
      const nx = hgt(x - .7, y) - hgt(x + .7, y), ny = hgt(x, y - .7) - hgt(x, y + .7), l = Math.hypot(nx, ny, 1.4);
      const fire = Math.max(0, (nx * .84 + ny * .1 + 1.4 * .36) / l), top = Math.max(0, (-ny * .8 - nx * .2 + .3) / l);
      const near = (.5 + .55 * x / 70) * (glow ? 1.1 : 1);
      const v = Math.pow((.03 + fire * .92 * near + top * .2) * lit, .86) * 1.08;
      put(X, Y, ramp[cl(Math.floor(v * ramp.length), 0, ramp.length - 1)]);
    }
  }
  return {
    px, get, put, set, line, part, shift,
    // Dibujo píxel a píxel: cada letra es un color; el punto no pinta
    grid(rows, x, y, colors) { rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') set(x + i, y + j, colors[c]); })); },
    // Contraluz frío en la espalda, hasta la columna right
    rim(high = '#5f6472', low = '#363641', right = 62, split = 47) {
      const edge = [];
      for (let y = 0; y < 70 + SY; y++) for (let x = 0; x < right + SX; x++) if (get(x, y) && !get(x - 1, y) && !get(x - 1, y - 1) && hash(x - SX, y - SY) > .2) edge.push([x, y]);
      for (const [x, y] of edge) put(x, y, y < split + SY ? high : low);
    },
    // Lo translúcido va aparte y solo se ve donde no hay dibujo
    veil(x, y, rgb, a) { veils.push([Math.round(x) + SX, Math.round(y) + SY, rgb, a]); },
    // Sombra, rama, chispas y vaho, comunes a todos
    loose(p, [mx, my] = [46, 26]) {
      if (p.stick) { const [x, y, a] = p.stick; for (let i = -5; i <= 5; i++) { const X = x + Math.cos(a) * i, Y = y + Math.sin(a) * i; set(X, Y + 1, '#2c1711'); set(X, Y, i < -2 ? '#5a321f' : '#8a5230'); } }
      for (const [x, y, c] of p.sparks || []) set(x, y, c);
      for (let x = 9; x < 82; x++) for (let y = 75; y < 79; y++) if (Math.abs(x - 45) < 38 - (y - 75) * 3) this.veil(x, y, [8, 5, 12], .5);
      if (p.breath) for (let i = 0; i < 5; i++) this.veil(mx + p.hx + p.breath * 1.4 + i % 3, my + p.hy - p.breath * .8 - i, [190, 190, 200], Math.max(0, .34 - p.breath * .04));
    },
    bake() {
      const data = Buffer.alloc(W * H * 4);
      for (const [x, y, rgb, a] of veils) if (x >= 0 && y >= 0 && x < W && y < H && !get(x, y)) data.set([...rgb, Math.round(a * 255)], (y * W + x) * 4);
      px.forEach((c, i) => { if (c) data.set([1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)).concat(255), i * 4); });
      return data;
    },
  };
}

/* ---------- Gestos ---------- */
export const point = (a, b, k) => a.map((v, i) => Math.round(mix(v, b[i], k) * 2) / 2);
export const arm = (a, b, k) => [point(a[0], b[0], k), point(a[1], b[1], k)];
export const flicker = t => [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1][Math.floor(t / 2) % 12]; // la llama sobre la figura
export const breathe = t => t % 36 < 18 ? 0 : -1;
export const EMBER = ['#ffd98a', '#f58a32', '#c9402a'];
// Pavesas (o letras, o almas) que suben alrededor
export function rising(f, colors, n = 14) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const life = f * 2.2 - i * 2.6;
    if (life > 0 && life < 34 && f < 25) list.push([14 + hash(i, 40) * 56 + Math.sin(life * .3 + i) * 2, 62 - life * 1.7, colors[Math.min(2, Math.floor(life / 12))]]);
  }
  return list;
}

/* Un personaje: draw(p) pinta una postura y poses dice qué postura toca en cada paso. */
export function figure(draw, poses, portrait, extras) {
  const drawn = new Map();
  return {
    extras, origin: { x: SX + 44, y: SY + 76 }, // la hoguera queda 58 píxeles a la derecha
    portrait: { x: SX + portrait[0], y: SY + portrait[1] },
    table(pose, f) {
      const p = poses[pose](f), key = JSON.stringify(p);
      if (!drawn.has(key)) drawn.set(key, draw(p));
      return drawn.get(key);
    },
  };
}

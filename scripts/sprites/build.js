/* Genera public/sprites/: una hoja PNG por personaje, los retratos y registro.json.
   Se ejecuta a mano con «npm run sprites» tras cambiar un dibujo; el resultado se guarda en el repositorio. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { CHARACTERS } from './characters.js';
import { animationsOf, createPainter } from './poses.js';

const OUT = new URL('../../public/sprites/', import.meta.url);
const W = 128, H = 96, X = 40, FOOT = 70; // mesa de dibujo, holgada para cualquier gesto
const MAX_WIDTH = 2048;                   // ancho de textura que admite cualquier móvil
const PORTRAIT = { x: X - 2, y: FOOT - 42, w: 38, h: 44 };

/* ---------- Lienzo RGBA ---------- */
const colors = {};
const parse = c => colors[c] ||= c[0] === '#'
  ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1)
  : c.match(/[\d.]+/g).map(Number);
let table;
function dot(x, y, color, w = 1, h = 1) {
  const [r, g, b, a] = parse(color);
  x = Math.round(x); y = Math.round(y);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (i < 0 || j < 0 || i >= W || j >= H) throw new Error(`El dibujo se sale de la mesa en ${i}, ${j}`);
    const k = (j * W + i) * 4, under = table[k + 3] / 255 * (1 - a), out = a + under;
    if (!out) continue;
    [r, g, b].forEach((v, n) => { table[k + n] = Math.round((v * a + table[k + n] * under) / out); });
    table[k + 3] = Math.round(out * 255);
  }
}
const cut = (from, fromW, box) => {
  const out = Buffer.alloc(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) from.copy(out, y * box.w * 4, ((box.y + y) * fromW + box.x) * 4, ((box.y + y) * fromW + box.x + box.w) * 4);
  return out;
};
const paste = (to, toW, from, w, h, x, y) => {
  for (let j = 0; j < h; j++) from.copy(to, ((y + j) * toW + x) * 4, j * w * 4, (j + 1) * w * 4);
};

/* ---------- PNG ---------- */
function png(rgba, w, h) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  // Con 256 colores o menos se guarda con paleta, que ocupa mucho menos
  const palette = new Map(), index = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) {
    const c = rgba[i * 4 + 3] ? rgba.readUInt32BE(i * 4) : 0;
    if (!palette.has(c)) palette.set(c, palette.size);
    index[i] = palette.get(c);
  }
  const indexed = palette.size <= 256, size = indexed ? 1 : 4, source = indexed ? index : rgba;
  const rows = Buffer.alloc((w * size + 1) * h);
  for (let y = 0; y < h; y++) source.copy(rows, y * (w * size + 1) + 1, y * w * size, (y + 1) * w * size);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = indexed ? 3 : 6;
  const list = [...palette.keys()];
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head),
    ...(indexed ? [
      chunk('PLTE', Buffer.from(list.flatMap(c => [c >>> 24, c >>> 16 & 255, c >>> 8 & 255]))),
      chunk('tRNS', Buffer.from(list.map(c => c & 255))),
    ] : []),
    chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- Hojas ---------- */
mkdirSync(OUT, { recursive: true });
const registry = { msPorCuadro: 120, personajes: {} }, names = Object.keys(CHARACTERS);
const portraits = Buffer.alloc(PORTRAIT.w * names.length * PORTRAIT.h * 4);

names.forEach((name, n) => {
  // table: personaje que trae sus cuadros ya pintados en una mesa de este tamaño
  const own = CHARACTERS[name], origin = own.origin || { x: X, y: FOOT }, paint = own.table ? null : createPainter(name, dot), seen = new Map(), animaciones = {};
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const [pose, { cuadros, ...rest }] of Object.entries(animationsOf(name))) {
    const list = [];
    for (let f = 0; f < cuadros; f++) {
      if (paint) { table = Buffer.alloc(W * H * 4); paint(pose, f, X, FOOT); } else table = own.table(pose, f);
      const key = table.toString('latin1');
      if (!seen.has(key)) {
        seen.set(key, { at: seen.size, table });
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (table[(y * W + x) * 4 + 3]) {
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
      list.push(seen.get(key).at);
    }
    animaciones[pose] = { cuadros: list, ...rest };
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, columns = Math.min(seen.size, Math.floor(MAX_WIDTH / w)), rows = Math.ceil(seen.size / columns);
  const sheet = Buffer.alloc(columns * w * rows * h * 4);
  for (const { at, table: drawn } of seen.values()) {
    paste(sheet, columns * w, cut(drawn, W, { x: x0, y: y0, w, h }), w, h, at % columns * w, Math.floor(at / columns) * h);
  }
  const file = png(sheet, columns * w, rows * h);
  writeFileSync(new URL(name + '.png', OUT), file);
  registry.personajes[name] = { archivo: name + '.png', frameWidth: w, frameHeight: h, origen: { x: origin.x - x0, y: origin.y - y0 }, animaciones };

  table = [...seen.values()][0].table;
  paste(portraits, PORTRAIT.w * names.length, cut(table, W, { ...PORTRAIT, ...own.portrait }), PORTRAIT.w, PORTRAIT.h, n * PORTRAIT.w, 0);
  console.log(`${name}: ${seen.size} cuadros de ${w}×${h}, hoja de ${columns * w}×${rows * h}, ${(file.length / 1024).toFixed(1)} KB`);
});

writeFileSync(new URL('retratos.png', OUT), png(portraits, PORTRAIT.w * names.length, PORTRAIT.h));
// Una animación por línea: así se lee y se compara bien
writeFileSync(new URL('registro.json', OUT), JSON.stringify(registry, null, 2).replace(/\[[\s\d,]+\]/g, a => a.replace(/\s+/g, '')) + '\n');

/* El lugar de cada personaje. paint dibuja lo fijo, de atrás hacia delante; live, lo que se mueve en cada paso.
   Las piezas comunes (cielo, montañas, suelo…) las presta scene.js; mood() da el cielo del capítulo. Rampas de color: de oscuro a claro. */
export function createPlaces(kit) {
  const { put, dot, tone, noise, fbm, hash, dither, clamp, smooth, foliage, rock, hill, sky, mountains, ground, g, size } = kit;
  const TAU = Math.PI * 2;

  /* ---------- Piezas ---------- */
  const box = (x, y, w, h, color) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, color); };
  const framed = (x, y, w, h, color, edge) => { box(x - 1, y - 1, w + 2, h + 2, edge); box(x, y, w, h, color); };
  function line(x0, y0, x1, y1, color, w = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) box(x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n, w, 1, color);
  }
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, k) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  // Resplandor redondo a base de discos translúcidos
  function glow(x, y, r, color, alpha) {
    for (const k of [1, .66, .36]) for (let j = -Math.round(r * k); j <= r * k; j++) {
      const w = Math.round(Math.sqrt(r * r * k * k - j * j));
      if (w) dot(x - w, y + j, `rgba(${color},${alpha})`, w * 2, 1);
    }
  }
  // Muro de sillares; topAt da la altura de cada columna
  function wall(x0, x1, topAt, foot, ramp, light = 0) {
    for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(topAt(x)); y < foot; y++) {
      const row = Math.floor((foot - y) / 5), col = Math.floor((x + row % 2 * 5) / 10);
      const joint = (foot - y) % 5 === 0 || (x + row % 2 * 5) % 10 === 0;
      const v = joint ? .05 : .3 + hash(col, row, 5) * .35 + (noise(x / 3, y / 3, 6) - .5) * .4 + light * (x - x0) / (x1 - x0) + (y - topAt(x) < 1.5 ? .25 : 0);
      put(x, y, tone(ramp, clamp(v, 0, 1), x, y, .3));
    }
  }
  // Tela que cuelga de un palo y ondea; se dibuja en cada paso
  function banner(x, y, w, h, colors, t, torn = 0) {
    for (let j = 0; j < h; j++) {
      const sway = Math.round(Math.sin(t * .16 + j * .3 + x) * j / h * 2.4);
      for (let i = 0; i < w; i++) {
        if (j > h - 4 && Math.abs(i - w / 2 + .5) < j - (h - 4)) continue;     // corte en pico
        if (torn && j > h * .45 && hash(i, j >> 1, x) < torn * j / h) continue; // jirones
        dot(x + i + sway, y + j, i === 0 || i === w - 1 ? colors[2] : colors[Math.sin(t * .16 + j * .3 + x + i * .5) > .2 ? 1 : 0]);
      }
    }
  }
  function flag(x, y, w, h, colors, t) {
    for (let i = 0; i < w; i++) {
      const up = Math.round(Math.sin(t * .3 - i * .5) * i / w * 1.8), tall = Math.max(1, Math.round(h * (1 - i / w * .75)));
      dot(x + i, y + up + (h - tall) / 2, colors[Math.sin(t * .3 - i * .5) > 0 ? 1 : 0], 1, tall);
    }
  }
  // Pájaro lejano; flap abre y cierra las alas
  function bird(x, y, s, color, flap) {
    dot(x - 1, y, color, 3);
    for (let i = 1; i <= s; i++) { const lift = Math.round(flap * i * .8 - i * i / s * .35); dot(x - 1 - i, y - lift, color); dot(x + 1 + i, y - lift, color); }
  }
  // Peñascos a los lados y piedras sueltas, dejando libre el centro
  function edges(p, bush = true) {
    const { W, H } = size(), { gy } = g, k = clamp(W / 260, .7, 1.2), low = H - gy;
    for (const [x, y, rx, ry] of [[W - 4, gy + low * .5, 16, 12], [W * .17, gy + low * .56, 13, 9], [W * .31, gy + low * .8, 10, 7], [W * .77, gy + low * .56, 8, 6]]) {
      rock(p, Math.round(x), Math.round(y), Math.round(rx * k), Math.round(ry * k));
    }
    if (!bush) return;
    const ramp = [p.base, p.grass[0], p.grass[1], p.grass[2]];
    for (let i = 0; i < 6; i++) {
      foliage(ramp, i * 7 * k, H - 4 - (5 - i) * 2, 9 * k, .8, .5);
      foliage(ramp, W - i * 7 * k, H - 3 - (5 - i) * 1.6, 9 * k, .8, -.5);
    }
  }

  /* ---------- Lector: biblioteca antigua llena de telarañas. Por el ventanal se ve el cielo de cada capítulo ---------- */
  const BOOKS = ['#8c343c', '#3a6488', '#44744e', '#a07434', '#664278', '#a89a78', '#94502e', '#4a4650'];
  const library = {
    palette: {
      stone: ['#120e18', '#221b26', '#352b36', '#4c3f46', '#6c5a58'], wood: ['#160c0e', '#2c1814', '#4a2a1c', '#6c4128', '#94603a'],
      grass: ['#120e18', '#1e1822', '#2c2430', '#40343c'], dirt: ['#241a22', '#3c2a2a', '#5e4032', '#8c5c3a', '#c08648'],
      rock: ['#1a1520', '#322a34', '#504450', '#7a6a68'], web: ['#4a4552', '#77717e', '#aaa4ac'], base: '#0c0810',
    },
    window() {
      const { W } = size(), { hy, gy } = g, half = Math.round(clamp(W * .085, 15, 27));
      return { x: Math.round(W * .56), half, top: Math.round(hy * .2), foot: gy - 17 };
    },
    // Medio ancho del arco ojival a la altura y
    arch: (v, y) => y > v.top + v.half * 1.5 ? v.half : v.half * Math.pow(clamp((y - v.top) / (v.half * 1.5), 0, 1), .62),
    // Tramos de estantería a los lados del ventanal, separados por columnas
    bays() {
      const { W } = size(), v = this.window(), w = Math.round(clamp(W * .13, 28, 46)), list = [];
      for (let x = v.x - v.half - 16 - w; x > -w; x -= w + 8) list.push({ x, w });
      for (let x = v.x + v.half + 16; x < W; x += w + 8) list.push({ x, w });
      return list;
    },
    piles: () => [[g.fx + 36, g.fy + 4, 5], [g.fx + 52, g.fy + 8, 2], [g.fx - 90, g.fy + 8, 4]],
    lamp() { const { W } = size(), { hy } = g; return { x: Math.round(W * .27), y: Math.round(hy * .72), w: Math.round(clamp(W * .06, 12, 19)) }; },
    // Telaraña: radios desde (x, y) entre dos ángulos e hilos que se comban entre ellos
    web(p, x, y, r, a0, a1, spokes) {
      const at = (i, d) => { const a = a0 + (a1 - a0) * i / (spokes - 1), l = r * (.78 + hash(i, x, 40) * .3) * d; return [x + Math.cos(a) * l, y + Math.sin(a) * l]; };
      for (let d = .2, n = 0; d < .98; d += .15, n++) for (let i = 0; i < spokes - 1; i++) {
        if (hash(i, n, x) < .1) continue; // hilo roto
        const [xa, ya] = at(i, d), [xb, yb] = at(i + 1, d), [xc, yc] = at(i + .5, d * .86), steps = Math.ceil(Math.hypot(xb - xa, yb - ya)) + 1;
        for (let k = 0; k <= steps; k++) { const q = k / steps, u = 1 - q; put(xa * u * u + xc * 2 * u * q + xb * q * q, ya * u * u + yc * 2 * u * q + yb * q * q, p.web[n % 2]); }
      }
      for (let i = 0; i < spokes; i++) line(x, y, ...at(i, 1), p.web[i % 3 ? 1 : 2]);
    },
    // Hilos sueltos que cuelgan entre dos puntos
    strand(p, x0, y0, x1, y1, sag) {
      const n = Math.ceil(Math.abs(x1 - x0) + Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) { const f = i / n; put(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * sag, p.web[i % 5 ? 1 : 0]); }
    },
    shelf(p, x, top, w, foot) {
      const dark = p.wood[0], dim = (c, X, Y) => blend(c, dark, clamp(.16 + Math.hypot((X - g.fx) / (size().W * .75), (Y - g.fy) / (g.gy * 1.15)) * .62, 0, .78));
      box(x, top, w, foot - top, dark);
      for (let base = foot - 4, row = 0; base > top + 8; base -= 13, row++) {
        for (let i = 0; i < w; i++) { put(x + i, base, dim(p.wood[4], x + i, base)); put(x + i, base + 1, dim(p.wood[3], x + i, base)); put(x + i, base + 2, p.wood[1]); }
        for (let bx = x + 1; bx < x + w - 3;) {
          const n = hash(bx, row, 3), bw = 2 + Math.floor(hash(bx, row, 4) * 2.5), h = 6 + Math.floor(hash(bx, row, 5) * 4), lean = n > .9 ? .35 : 0;
          if (n < .16) { bx += 3 + Math.floor(n * 40); continue; } // faltan libros
          const color = dim(BOOKS[Math.floor(n * 997) % BOOKS.length], bx, base), edge = blend(color, dark, .5), gilt = blend(color, '#d8b070', .4);
          for (let j = 1; j <= h; j++) for (let i = 0; i < bw && bx + i + lean * j < x + w; i++) put(bx + i + lean * j, base - j, i === bw - 1 ? edge : j === h - 1 || j === 3 ? gilt : color);
          if (hash(bx, row, 6) > .5) for (let i = 0; i < bw; i++) put(bx + i + lean * h, base - h - 1, dim(p.web[1], bx, base)); // polvo
          bx += bw + (lean ? 4 : 0);
        }
      }
      box(x - 1, top - 3, w + 2, 3, p.wood[2]); box(x - 1, top - 3, w + 2, 1, p.wood[3]);
    },
    floor(p) {
      const { W, H } = size(), { gy, fx, fy } = g;
      for (let y = gy - 3; y < H; y++) {
        const f = (y - gy + 3) / (H - gy + 3), depth = Math.sqrt(f) * 5.4, row = Math.floor(depth), zoom = .45 + f * .9;
        for (let x = 0; x < W; x++) {
          const u = (x - fx) / zoom / 26 + row % 2 * .5, joint = depth - row < .1 + .05 * (1 - f) || u - Math.floor(u) < .045 / zoom;
          const light = 1 - Math.hypot((x - fx) / Math.min(W * .56, 150), (y - fy) / ((H - gy) * .95));
          const v = clamp(.17 + Math.max(0, light) * .6 + (hash(Math.floor(u), row, 9) - .5) * .16 + (noise(x / 5, y / 2, 10) - .5) * .28 - (joint ? .26 : 0), 0, 1);
          put(x, y, dither(x, y) < (f - .76) * 3.6 ? p.base : tone(p.dirt, v, x, y, .5));
        }
      }
    },
    paint(p) {
      const { W } = size(), { hy, gy } = g, m = kit.mood(), v = this.window();
      wall(0, W, () => 0, gy, p.stone.slice(0, 4));
      // Ventanal con el cielo del capítulo
      for (let y = v.top - 4; y <= v.foot + 3; y++) for (let i = -v.half - 4; i <= v.half + 4; i++) {
        const w = this.arch(v, y), outer = this.arch({ ...v, top: v.top - 4, half: v.half + 4 }, y), a = Math.abs(i);
        if (a > outer) continue;
        if (a > w || y > v.foot) { put(v.x + i, y, a > outer - 1.5 ? p.stone[4] : p.stone[3]); continue; }
        const f = (y - v.top) / (v.foot - v.top), ridge = v.foot - 9 - fbm((v.x + i) / 9, 2, 7) * 17;
        const orb = Math.hypot(i - v.half * .35, y - v.top - (v.foot - v.top) * (m.sun ? .64 : .36)), pane = hash(Math.floor((i + 60) / 7), Math.floor((y - v.top) / 9), 8);
        let color = tone(m.sky, clamp(.15 + f * .8 + (fbm((v.x + i) / 14, y / 4, 9) - .5) * .3, 0, 1), i, y, .8);
        if (orb < 6) color = m.orb; else if (orb < 8 && dither(i, y) > .4) color = m.halo;
        if (y > ridge) color = m.mountain[y > ridge + 6 ? 0 : 1];
        if (pane < .05) color = p.base; // cristal roto
        if (i === 0 || (i + 60) % 7 === 4 && v.half > 20 && a > 2 || (y - v.top) % 9 === 8) color = '#1c141c';
        put(v.x + i, y, color);
      }
      box(v.x - v.half - 7, v.foot + 3, v.half * 2 + 15, 3, p.stone[4]); box(v.x - v.half - 5, v.foot + 6, v.half * 2 + 11, 2, p.stone[2]);
      // Estanterías hasta el techo y columnas
      const top = Math.round(hy * .16), foot = gy + 3, bays = this.bays();
      for (const b of bays) this.shelf(p, b.x, top, b.w, foot);
      for (const b of bays) for (const x of [b.x - 8, b.x + b.w]) for (let y = 0; y < foot; y++) for (let i = 0; i < 8; i++) {
        const ring = y > foot - 6 || y > top - 6 && y < top;
        put(x + i, y, tone(p.wood, clamp(.3 + (x < g.fx ? i : 7 - i) * .05 + (ring ? .2 : 0) + (i === 2 || i === 5 ? -.18 : 0) + (noise(x + i, y / 7, 11) - .5) * .3 - (1 - y / foot) * .16, 0, 1), i, y, .3));
      }
      for (let y = 0; y < top - 5; y++) for (let x = 0; x < W; x++) if (y % 11 < 6) put(x, y, tone(p.wood, .12 + (y % 11 === 0 ? .2 : 0) + noise(x / 9, y, 12) * .16, x, y, .4)); // vigas
      this.floor(p);
      // Escalera de mano
      const lad = bays.find(b => b.x > v.x), lx = lad.x + lad.w * .3, high = (foot - top) * .72;
      for (let j = 0; j < high; j++) { const x = lx + 12 * j / high; for (const d of [0, 11]) { box(x + d - 1, foot + 6 - j, 4, 1, p.wood[0]); box(x + d, foot + 6 - j, 2, 1, p.wood[4]); } if (j % 9 === 6) box(x + 2, foot + 6 - j, 9, 2, p.wood[3]); }
      // Montones de libros, alguno abierto por el suelo, y hojas sueltas
      for (const [x, y, n] of this.piles()) for (let i = 0; i < n; i++) {
        const w = 14 - i % 2 * 2, bx = x + Math.floor(hash(x, i, 8) * 3), by = y - i * 4;
        framed(bx, by, w, 3, BOOKS[(i * 3 + n) % BOOKS.length], p.base); box(bx + 1, by + 1, w - 1, 1, '#d8ccac');
      }
      for (const [x, y] of [[g.fx + 24, g.fy + 13], [g.fx - 68, g.fy + 15]]) { framed(x, y, 13, 3, '#d8ccac', p.base); box(x + 6, y, 1, 3, '#8a7a60'); box(x + 1, y + 1, 4, 1, '#8a7a60'); box(x + 8, y + 1, 4, 1, '#8a7a60'); }
      for (let i = 0; i < 7; i++) { const x = W * hash(i, 1, 13), y = gy + 5 + hash(i, 2, 13) * 14; if (Math.abs(x - g.fx + 22) > 62) { box(x, y, 6, 2, '#a89c84'); box(x + 1, y, 3, 1, '#6c6256'); } }
      // Globo terráqueo
      const ox = Math.round(g.fx + 94), oy = g.fy - 8;
      if (ox < W - 10) {
        for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d < 8.4) put(ox + x, oy + y, d > 7.2 ? '#8a6434' : noise((x + 9) / 4, (y + 9) / 4, 14) > .52 ? blend('#a08850', p.base, clamp((x + y) / 26 + .2, 0, .6)) : blend('#3c6470', p.base, clamp((x + y) / 26 + .2, 0, .6))); }
        box(ox - 1, oy + 9, 3, 5, p.wood[3]); box(ox - 6, oy + 14, 13, 2, p.wood[3]); box(ox - 7, oy + 16, 15, 1, p.wood[0]);
      }
      // Lámpara de hierro
      const l = this.lamp();
      line(l.x, 0, l.x, l.y - 9, '#5a5058'); line(l.x, l.y - 9, l.x - l.w, l.y, '#5a5058'); line(l.x, l.y - 9, l.x + l.w, l.y, '#5a5058');
      box(l.x - l.w - 1, l.y, l.w * 2 + 3, 3, p.base); box(l.x - l.w, l.y, l.w * 2 + 1, 1, '#6c5f64');
      // Telarañas: rincones, estantes, ventanal, lámpara, escalera, globo y libros
      const big = Math.round(clamp(hy * .8, 42, 74));
      this.web(p, 0, Math.round(hy * .14), big, -.05, Math.PI / 2, 8);
      this.web(p, W - 1, Math.round(hy * .14), big, Math.PI / 2, Math.PI + .05, 8);
      this.web(p, v.x - v.half - 6, v.top + 2, v.half * 1.15, .1, 1.5, 5);
      this.web(p, v.x + v.half + 6, v.foot + 2, v.half * 1.1, Math.PI + .1, Math.PI * 1.5, 5);
      this.web(p, 0, foot + 4, 30, -Math.PI / 2, 0, 5);
      this.web(p, W - 1, foot + 6, 32, Math.PI, Math.PI * 1.5, 6);
      bays.forEach((b, i) => {
        const y = top + 13 * (2 + Math.floor(hash(i, 1, 16) * 4)), left = hash(i, 2, 16) > .5;
        this.web(p, left ? b.x : b.x + b.w - 1, y, 19 + hash(i, 3, 16) * 9, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI, 5);
        this.strand(p, b.x, y + 24, b.x + b.w, y + 18 + hash(i, 4, 16) * 14, 7);
      });
      this.strand(p, l.x - l.w, l.y + 2, l.x + l.w, l.y + 2, 8); this.strand(p, l.x - l.w, l.y + 2, l.x + 2, l.y + 2, 5); this.strand(p, l.x + l.w, l.y, v.x - v.half - 4, v.top + 22, 13);
      this.web(p, l.x, l.y - 8, 13, .7, 2.45, 5);
      this.strand(p, lx + 4, foot - high * .3, lx + 18, foot - high * .38, 5);
      for (const [x, y, n] of this.piles()) this.strand(p, x - 4, y + 3, x + 2, y - n * 4 + 4, 2);
      if (ox < W - 10) { this.strand(p, ox - 7, oy - 3, ox - 5, oy + 14, 0); this.strand(p, ox - 7, oy - 2, ox + 6, oy + 6, 4); }
    },
    spider(x, y, s, t) {
      const c = '#07050a', k = t % 4 < 2 ? 1 : 0;
      dot(x - s, y - s, c, s * 2 + 1, s * 2); dot(x - 1, y + s, c, 3, 2);
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const X = x + d * (s + 1), Y = y - s + i * 2; dot(X, Y, c); dot(X + d, Y - 1 + (i + k) % 2, c); dot(X + d * 2, Y + (i + k) % 2, c); }
      dot(x - 1, y + s + 1, '#d83a2c'); dot(x + 1, y + s + 1, '#d83a2c');
    },
    candle(x, y, h, t, i) {
      const f = Math.sin(t * .5 + i * 2.1) > 0 ? 1 : 0;
      glow(x + 1, y - h - 2, 11, '255,186,90', .045 + f * .012);
      dot(x - 1, y - h, '#1a1018', 5, h + 1); dot(x, y - h, '#d8caa8', 3, h); dot(x, y - h + 1, '#f4ecd0', 1, h - 1);
      dot(x, y - h - 3, '#f7a83b', 3, 3); dot(x + 1, y - h - 4 - f, '#ffd878', 1, 4 + f); dot(x + 1, y - h - 1, '#fff8d8');
    },
    live(p, t) {
      const { W } = size(), { gy, hy } = g, m = kit.mood(), v = this.window(), rgb = hex(m.halo).join(',');
      if (m.snow) for (let i = 0; i < 16; i++) { // nieva al otro lado del cristal
        const y = v.top + 4 + (hash(i, 1, 17) * 90 + t * (.4 + i % 3 * .2)) % (v.foot - v.top - 6), x = (hash(i, 2, 17) * 2 - 1) * (this.arch(v, y) - 2);
        dot(v.x + x, y, '#ffffff');
      }
      // Haz de luz que entra por el ventanal, con el polvo flotando
      for (let y = v.top + 14; y < gy + 16; y += 2) { const k = (y - v.top) / (gy - v.top), w = v.half * (.9 + k * .5); dot(v.x - w - k * k * W * .16, y, `rgba(${rgb},${.075 * (1 - k * .55)})`, w * 1.9, 2); }
      for (let i = 0; i < 34; i++) {
        const k = (hash(i, 1, 18) + t * (.0006 + i % 4 * .0003)) % 1, x = v.x + (hash(i, 2, 18) * 2 - 1.3) * v.half * 1.7 - k * W * .13 + Math.sin(t * .04 + i) * 5;
        dot(x, v.top + 10 + k * (gy - v.top), `rgba(255,240,210,${.15 + .35 * Math.abs(Math.sin(t * .05 + i * 1.7))})`);
      }
      // Velas: en la lámpara y sobre los libros
      const l = this.lamp();
      [-1, 0, 1].forEach((d, i) => this.candle(l.x - 1 + d * (l.w - 2), l.y, i === 1 ? 4 : 6, t, i));
      this.piles().forEach(([x, y, n], i) => { if (i !== 1) this.candle(x + 5, y - n * 4 + 2, 5 + i, t, i + 4); });
      // Una araña baja y sube por su hilo; otra pasea por la telaraña del rincón
      const drop = hy * (.62 + Math.sin(t * .022) * .3), ax = Math.round(W * .86);
      for (let y = Math.round(hy * .1); y < drop; y += 1) dot(ax, y, 'rgba(190,184,196,.45)');
      this.spider(ax, Math.round(drop), 2, Math.abs(Math.cos(t * .022)) > .25 ? t : 0);
      const walk = (t % 260) / 260 * TAU, moving = Math.floor(t / 34) % 2;
      this.spider(Math.round(20 + Math.cos(walk) * 9), Math.round(hy * .42 + Math.sin(walk) * 11), 1, moving ? t : 0);
    },
  };

  /* ---------- Caballero: fortaleza en ruinas bajo un eclipse ---------- */
  const ruins = {
    palette: {
      sky: ['#100e18', '#181420', '#221a28', '#2e2230', '#402a36', '#56343a', '#70423c', '#8c563e', '#a86e44', '#c08a50'],
      cloud: ['#2a2030', '#3c2a36', '#5a3a3c'], orb: '#0a0810', halo: '#ffb868', sun: false,
      mountain: ['#1c1824', '#262030', '#382c38', '#544040'], hill: ['#1a1722', '#14121c'],
      stone: ['#16141e', '#2a2833', '#403d48', '#5e5860', '#84766e'],
      leaf: ['#12101a', '#1c1822', '#2a242c', '#3c3436'], bark: ['#14101a', '#2a2228', '#44363a', '#6a504a'],
      grass: ['#15131b', '#23202a', '#363138', '#524a4a'], dirt: ['#2a262e', '#46393a', '#6a4c40', '#946444', '#c08850'],
      rock: ['#1a1822', '#302d38', '#4c4850', '#786a66'], base: '#0e0c14',
    },
    // Estandartes: x, y, ancho, alto
    cloths() {
      const { W } = size(), { gy, hy } = g;
      return [[W * .1, hy * .62, 11, 34], [W * .9, hy * .5, 11, 38]].map(([x, y, w, h]) => [Math.round(x), Math.round(y), w, Math.min(h, Math.round(gy - y - 8))]);
    },
    paint(p) {
      const { W, H } = size(), { hy, gy, u } = g;
      sky(p);
      // Eclipse
      const ex = Math.round(W * .62), ey = Math.round(hy * .42), r = clamp(H * .068, 9, 15);
      for (let y = -r * 3; y <= r * 3; y++) for (let x = -r * 3; x <= r * 3; x++) {
        const d = Math.hypot(x, y) / r, ray = 1 + noise(Math.atan2(y, x) * 4 + 20, 1, 3) * 1.1;
        if (d < 1) put(ex + x, ey + y, p.orb);
        else if (d < 1.14) put(ex + x, ey + y, '#fff0c8');
        else if (d < 1.3) put(ex + x, ey + y, p.halo);
        else if (d < 1.3 + ray && dither(ex + x, ey + y) > (d - 1.1) / ray) put(ex + x, ey + y, d < 1.75 ? '#a85c40' : '#6a3a3c');
      }
      mountains(p);
      hill(p.hill[0], x => hy + 16 * u - 8 * fbm(x / 26, 3, 4), 11);
      // Castillo lejano: torres almenadas y murallas mordidas
      const far = p.stone.slice(0, 4), foot = gy + 6, bite = x => noise(x / 6, 4, 12) * 12 * u;
      const crenel = x => (Math.floor(x / 4) % 2 ? 0 : 3);
      wall(0, W, x => hy + 22 * u + bite(x) + crenel(x) + (Math.abs(x - W * .47) < 13 ? 12 : 0), foot, far);
      for (const [f, w, top] of [[.2, 17, .52], [.37, 13, .84], [.72, 19, .6], [.83, 14, .9]]) {
        const x = Math.round(W * f), y = hy * top;
        wall(x, x + w, c => y + crenel(c) + (f === .72 ? Math.max(0, c - x - w * .45) * 1.7 : 0), foot, far, .15);
        for (let j = 0; j < 3; j++) box(x + (w >> 1) - 1, y + 13 + j * 14, 2, 5, p.stone[0]);
      }
      ground(p);
      // Muros cercanos, rotos en escalón, con un arco a la izquierda
      const near = p.stone, left = W * .23;
      wall(0, left, x => hy * .5 + smooth((x / left - .45) / .55) * (gy - hy * .5) + bite(x) + crenel(x) * (x < left * .4), gy + 12, near, .25);
      for (let y = 0; y < 24; y++) for (let x = -8; x <= 8; x++) if (y > 8 || Math.hypot(x, 8 - y) < 8.5) put(W * .055 + x, gy - 12 + y, p.stone[0]);
      wall(W * .86, W, x => hy * .36 + smooth((W * .95 - x) / (W * .1)) * hy * .7 + bite(x), gy + 12, near, -.1);
      const pillar = Math.round(W * .795);
      wall(pillar, pillar + 9, x => gy - 24 + noise(x / 2, 3, 8) * 6, gy + 11, near, -.1); box(pillar - 2, gy + 9, 13, 3, p.stone[2]);
      // Espadas clavadas en la ceniza, de quienes no volvieron
      for (const [x, y, lean] of [[g.fx + 40, g.fy + 1, .16], [g.fx + 55, g.fy + 9, -.2], [g.fx - 92, g.fy + 2, -.14], [g.fx + 70, g.fy - 3, .08]]) {
        const at = d => [x + lean * d, y - d];
        for (let d = 0; d < 19; d++) { const [X, Y] = at(d); box(X - 1, Y, 4, 1, p.base); box(X, Y, 2, 1, d < 12 ? '#7d8a99' : '#5a3c28'); if (d < 12) put(X, Y, '#b4bfc4'); }
        const [hx, hy2] = at(12); framed(hx - 3, hy2, 8, 1, '#8a6a3a', p.base); box(x - 3, y, 8, 2, p.dirt[0]);
      }
      for (const [x, y, w] of this.cloths()) { box(x - 3, y - 3, w + 6, 2, p.bark[2]); }
      edges(p, false);
    },
    live(p, t) {
      const { W, H } = size();
      for (const [x, y, w, h] of this.cloths()) banner(x, y, w, h, ['#6a2030', '#8c2c38', '#a8803a'], t, .55);
      for (let i = 0; i < W * H / 900; i++) { // ceniza y alguna pavesa
        const x = (hash(i, 1, 70) * W + t * (.3 + i % 3 * .2) + Math.sin(t * .05 + i) * 6) % W, y = (hash(i, 2, 70) * H + t * (.25 + i % 4 * .14)) % H;
        dot(x, y, i % 9 ? ['#5c545c', '#8a8084', '#443e48'][i % 3] : '#e0763a');
      }
    },
  };

  /* ---------- Osario: cementerio maldito ---------- */
  const graves = {
    palette: {
      sky: ['#0a0716', '#100b20', '#180f2a', '#221434', '#30193c', '#421f42', '#582844', '#703444', '#8a4444', '#a45a48'],
      cloud: ['#1e1230', '#321a3a', '#54283f'], orb: '#e8906a', halo: '#a83c3c', sun: false,
      mountain: ['#150e26', '#1c1230', '#2a1a3a', '#402444'], hill: ['#170f28', '#100b1e'],
      stone: ['#151222', '#2a2738', '#44424f', '#66646a', '#8c867e'],
      leaf: ['#0c0916', '#14101e', '#1e1a26', '#2c2830'], bark: ['#0b0814', '#171020', '#2a1c2a', '#4e3030'],
      grass: ['#0d0c18', '#181a22', '#262e2a', '#404a34'], dirt: ['#1e1824', '#34262e', '#543632', '#80503a', '#b07842'],
      rock: ['#141220', '#282636', '#44424e', '#6c6460'], base: '#090712',
    },
    moon() { const { W } = size(), { hy } = g; return { x: Math.round(W * .74), y: Math.round(hy * .5), r: Math.round(clamp(hy * .34, 17, 34)) }; },
    perch() { const { W } = size(), { gy } = g; return [[W * .235 - 2, gy - 11], [W * .7 + 1, gy - 8]].map(q => q.map(Math.round)); },
    free: x => Math.abs(x - g.fx + 45) > 42 || x > g.fx, // deja sitio al personaje
    // Árbol seco: cada rama se parte en dos
    dead(x, y, len, a, w, color) {
      if (len < 3) return;
      const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len, n = hash(x, y, 33);
      line(x, y, x1, y1, color, w);
      graves.dead(x1, y1, len * (.66 + n * .12), a - .32 - n * .35, Math.max(1, w - 2), color);
      graves.dead(x1, y1, len * (.6 + n * .16), a + .38 + n * .3, Math.max(1, w - 2), color);
    },
    tomb(p, x, y, w, h, kind, lean) {
      for (let j = 0; j <= h; j++) for (let i = -w; i <= w; i++) {
        const top = h - j, round = kind === 0 && top < w && Math.hypot(i, w - top) > w;
        if (round || kind === 1 && (Math.abs(i) > 1 && Math.abs(top - h * .32) > 1.6)) continue;
        const edge = Math.abs(i) === w || top === 0 || kind === 0 && top < w && Math.hypot(i, w - top) > w - 1 || kind === 1;
        put(x + i + Math.round(lean * j), y - j, edge && kind !== 1 ? p.stone[0] : tone(p.stone, clamp(.42 + (x < g.fx ? i : -i) / w * .22 + (noise((x + i) / 3, j / 3, 7) - .5) * .6, 0, 1), i, j, .3));
      }
      if (kind === 0) for (let k = 0; k < 3; k++) box(x - 2 + Math.round(lean * h * .5), y - Math.round(h * .62) + k * 3, k === 1 ? 3 : 5, 1, p.stone[1]);
      box(x - w - 2, y, w * 2 + 5, 2, p.dirt[0]);
    },
    paint(p) {
      const { W } = size(), { hy, gy, u } = g, m = this.moon();
      sky(p);
      for (let y = -m.r - 9; y <= m.r + 9; y++) for (let x = -m.r - 9; x <= m.r + 9; x++) {
        const d = Math.hypot(x, y);
        if (d < m.r) {
          const crater = noise(x / 6 + 9, y / 6, 5);
          put(m.x + x, m.y + y, tone(['#8c3a3c', '#b85848', '#d87c5a', '#efa878', '#fbd0a0'], clamp(.74 - (crater > .62 ? .3 : 0) + (-x - y) / m.r * .16 + (crater - .5) * .3, 0, 1), x, y, .5));
        } else if (d < m.r + 8 && dither(x, y) > (d - m.r) / 9) put(m.x + x, m.y + y, d < m.r + 3 ? '#7c2c3a' : '#4c1e38');
      }
      hill(p.hill[0], x => hy + 14 * u - 12 * u * fbm(x / 34, 3, 5), 11);
      hill(p.hill[1], x => hy + 32 * u - 12 * u * fbm(x / 26, 6, 5), 12);
      // Tumbas lejanas a contraluz
      for (let i = 0; i < W / 13; i++) { const x = i * 13 + hash(i, 1, 9) * 7, h = 5 + hash(i, 2, 9) * 6; box(x, gy - h - 1, 5, h + 6, p.hill[0]); if (i % 3 === 0) { box(x + 1, gy - h - 6, 2, 6, p.hill[0]); box(x - 1, gy - h - 4, 6, 2, p.hill[0]); } }
      ground(p);
      // Cripta
      const cw = Math.round(clamp(W * .17, 34, 50)), cx = Math.round(W * .77), ct = gy - 34, foot = gy + 9;
      wall(cx, cx + cw, () => ct, foot, p.stone, -.15);
      for (let j = 0; j < 14; j++) { const w = (cw / 2 + 4) * (j + 1) / 14; for (let i = -w; i <= w; i++) put(cx + cw / 2 + i, ct - 14 + j, Math.abs(i) > w - 2 || j > 11 ? p.stone[3] : tone(p.stone, .3 + noise(i / 4, j / 3, 8) * .3, i, j, .3)); }
      const dx = cx + (cw >> 1);
      box(dx - 1, ct - 23, 3, 10, p.stone[2]); box(dx - 4, ct - 20, 9, 3, p.stone[2]);
      for (let y = 0; y < 27; y++) for (let x = -9; x <= 9; x++) if (y > 9 || Math.hypot(x, 9 - y) < 9.4) put(dx + x, foot - 27 + y, Math.abs(x) > 7 || y < 9 && Math.hypot(x, 9 - y) > 7.4 ? p.stone[3] : '#05040a');
      for (const x of [-5, -1, 3]) box(dx + x, foot - 20, 1, 20, p.stone[1]);
      for (let i = 0; i < 3; i++) box(dx - 12 - i * 2, foot + i, 25 + i * 4, 1, p.stone[3 - i]);
      // Árboles secos
      this.dead(W * .1, gy + 12, 25 * Math.max(.8, u), -1.45, 7, p.bark[1]); this.dead(W * .1 + 1, gy + 12, 25 * Math.max(.8, u), -1.45, 2, p.bark[2]);
      this.dead(W * .97, gy + 10, 22 * Math.max(.8, u), -1.75, 6, p.bark[1]);
      // Lápidas
      for (const [x, y, w, h, kind, lean] of [[W * .235, gy + 10, 7, 21, 0, -.12], [W * .04, gy + 20, 8, 20, 0, .1], [W * .7, gy + 8, 5, 16, 1, .1], [g.fx + 46, g.fy + 10, 6, 14, 0, .2], [W * .17, gy + 24, 5, 17, 1, -.16], [W * .955, gy + 24, 8, 21, 0, -.1]]) {
        if (this.free(x)) this.tomb(p, Math.round(x), Math.round(y), w, h, kind, lean);
      }
      edges(p, false);
    },
    live(p, t) {
      const { W } = size(), { gy, hy } = g;
      // Ojos que se abren en la oscuridad
      [[.3, 3], [.42, -5], [.63, 0], [.86, 4], [.16, -7], [.79, -1]].forEach(([f, d], i) => {
        const k = (t + i * 37) % 130;
        if (k > 34 || k % 17 === 9) return;
        const color = k < 3 || k > 31 ? '#7a2420' : '#ff5a34', x = i === 5 ? W * .77 + clamp(W * .17, 34, 50) / 2 - 3 : W * f, y = i === 5 ? gy - 5 : gy - 9 + d;
        dot(x, y, color, 2); dot(x + 4, y, color, 2);
      });
      // Cuervos: posados, y uno que cruza delante de la luna
      this.perch().forEach(([x, y], i) => {
        if (!this.free(x + 2)) return;
        const peck = (t + i * 23) % 60 < 6 ? 1 : 0, by = y - ((t + i * 31) % 90 < 2 ? 1 : 0), ink = '#07050d', sheen = '#3a3050';
        dot(x - 3, by - 5, ink, 6, 4); dot(x - 6, by - 3, ink, 4, 2); dot(x - 2, by - 5, sheen, 3);
        dot(x - 1, by - 1, ink); dot(x + 1, by - 1, ink);
        dot(x + 1 + peck, by - 8 + peck * 3, ink, 4, 4); dot(x + 5 + peck, by - 6 + peck * 3, '#c08a3a', 2); dot(x + 3 + peck, by - 7 + peck * 3, '#ff5a34');
      });
      const f = t % 420;
      if (f < W * 1.1) bird(W * 1.05 - f, hy * .5 + Math.sin(f * .07) * 7, 5, '#06040c', Math.sin(t * .8));
      // Niebla baja, en bancos que se deslizan
      for (let b = 0; b < 4; b++) for (let x = 0; x < W; x += 3) {
        const n = noise((x + t * (.35 + b * .16) * (b % 2 ? -1 : 1)) / 21, b * 7, 15);
        if (n > .42) { const h = Math.round((n - .42) * 17); dot(x, gy + 1 + b * 7 - h / 2, `rgba(150,140,180,${.07 + (n - .42) * .2})`, 3, h); }
      }
    },
  };

  /* ---------- Mago: cueva de cristales ---------- */
  const cave = {
    palette: {
      sky: ['#070a18', '#0b1022', '#10172e', '#16203a', '#1d2b48', '#263a58', '#2f4c68', '#3a6078', '#4a7c8c', '#62a0a4'],
      cloud: ['#10172e', '#16203a', '#1d2b48'], orb: '#c8fff4', halo: '#6ae4dc', sun: false,
      mountain: ['#0c1224', '#141c34', '#202c48', '#34486a'], hill: ['#0e1528', '#0a1020'],
      crystal: ['#174a68', '#23809a', '#3cb8c0', '#7ce8dc', '#dcfff6'],
      leaf: ['#0a0e1c', '#101828', '#182638', '#24384c'], bark: ['#0a0c18', '#161a2c', '#262c44', '#3c4664'],
      grass: ['#0b1020', '#141c32', '#1f2c46', '#30466a'], dirt: ['#1c1c30', '#302a3e', '#50404a', '#80604e', '#b88a58'],
      rock: ['#10162a', '#1e2842', '#34425e', '#54687e'], base: '#070a16',
    },
    // Racimos: x, pie, alto del mayor
    clusters() {
      const { W } = size(), { gy, hy } = g;
      return [[W * .075, gy + 14, 66], [W * .93, gy + 13, 78], [W * .23, gy + 3, 32], [W * .76, gy + 4, 38], [g.fx + 42, g.fy + 9, 13], [W * .55, hy + 26 * g.u, 20]].map(q => q.map(Math.round));
    },
    runes() { const { W } = size(), { hy } = g; return [[.17, .5], [.26, .72], [.38, .42], [.5, .62], [.63, .4], [.71, .66], [.84, .46]].map(([x, y]) => [Math.round(W * x), Math.round(hy * y)]); },
    shard(p, x, foot, h, w, lean) {
      for (let j = 0; j < h; j++) {
        const tip = Math.min(1, (h - j) / (w * 1.5)), half = w * tip * (.8 + .2 * Math.min(1, j / 6));
        for (let i = -Math.ceil(half); i <= half; i++) {
          const face = i < -half * .25 ? .82 : i < half * .4 ? .55 : .24, rim = Math.abs(i) > half - 1;
          put(x + i + lean * j, foot - j, rim ? (i < 0 ? p.crystal[3] : p.crystal[0]) : tone(p.crystal, clamp(face - .18 + j / h * .2 + (noise(i / 3, j / 7, x) - .5) * .2, 0, 1), i, j, .35));
        }
      }
    },
    paint(p) {
      const { W, H } = size(), { hy, gy, u } = g;
      // Pared del fondo, más clara hacia donde brillan los cristales
      for (let y = 0; y < gy + 8; y++) for (let x = 0; x < W; x++) {
        const light = Math.max(0, 1 - Math.hypot((x - W * .56) / (W * .5), (y - hy * .95) / (hy * .9)));
        const crack = Math.abs(fbm(x / 19, y / 13, 3) - .5);
        put(x, y, tone(p.sky, clamp(.12 + light * .52 + (fbm(x / 9, y / 12, 4) - .5) * .34 - (crack < .018 ? .14 : 0), 0, .82), x, y, .7));
      }
      // Lago subterráneo
      for (let y = Math.floor(hy + 24 * u); y < gy + 6; y++) for (let x = 0; x < W; x++) {
        const v = .34 + (1 - Math.abs(x - W * .56) / (W * .6)) * .4 + (noise(x / 11, y * .9, 6) - .5) * .5;
        put(x, y, tone(['#0c2036', '#12304c', '#1a4a66', '#28708a', '#48a4ac'], clamp(v, 0, 1), x, y, .4));
      }
      // Estalactitas y columnas a los lados
      for (let i = 0; i < W / 11; i++) {
        const x = i * 11 + hash(i, 1, 20) * 7, side = Math.abs(x - W / 2) / (W / 2), h = (8 + hash(i, 2, 20) * 18 + side * side * 34) * H / 190, w = 4 + hash(i, 3, 20) * 5;
        for (let j = 0; j < h; j++) { const k = w * Math.pow(1 - j / h, .8); for (let q = -k; q <= k; q++) put(x + q, j, tone(p.mountain, clamp(.3 - q / w * .22 + (noise(q / 2, j / 6, i) - .5) * .5, 0, 1), q, j, .3)); }
      }
      for (const [x, w] of [[0, W * .055], [W, W * .05]]) for (let y = 0; y < gy + 10; y++) {
        const k = w * (.72 + Math.pow(Math.abs(y / gy - .5) * 2, 2) * .8) + noise(y / 6, x, 8) * 5;
        for (let q = -k; q <= k; q++) put(x + q, y, tone(p.mountain, clamp(.36 - Math.abs(q) / k * .3 + (noise(q / 4, y / 7, 9) - .5) * .7, 0, 1), q, y, .4));
      }
      ground(p);
      for (const [x, foot, h] of this.clusters()) {
        const w = Math.max(3, h * .115);
        for (const [dx, k, lean] of [[-1.9, .55, -.3], [2, .62, .28], [-.9, .78, -.12], [1, .86, .1], [0, 1, .02], [-2.6, .3, -.5], [2.8, .32, .5]]) this.shard(p, Math.round(x + dx * w), foot, Math.round(h * k), w * (.6 + k * .4), lean);
      }
      edges(p, false);
    },
    live(p, t) {
      const { W } = size(), { gy, hy } = g;
      this.clusters().forEach(([x, foot, h], i) => {
        const k = .5 + Math.sin(t * .09 + i * 1.9) * .5;
        glow(x, foot - h * .5, h * .7, '90,230,220', .012 + k * .025);
        const s = (t + i * 19) % 40; // destello que recorre una arista
        if (s < 9) { const y = foot - h * (.25 + s * .07); dot(x - 1, y, '#ffffff', 3); dot(x, y - 1, '#ffffff', 1, 3); }
      });
      const SIGNS = [[5, 2, 7, 2, 5], [1, 7, 1, 5, 7], [2, 5, 7, 5, 2], [4, 6, 5, 6, 4], [7, 1, 2, 4, 7], [5, 5, 2, 2, 7], [2, 7, 2, 5, 5]];
      this.runes().forEach(([x, y], i) => {
        const k = clamp(Math.sin(t * .06 - i * .9) * 1.4, .1, 1);
        if (k > .4) glow(x + 2, y + 5, 8, '120,240,225', .05 * k);
        SIGNS[i].forEach((bits, r) => { for (let b = 0; b < 3; b++) if (bits >> (2 - b) & 1) dot(x + b * 2, y + r * 2, `rgba(130,245,230,${k * .85})`, 2, 2); });
      });
      for (let i = 0; i < 8; i++) if ((t + i * 5) % 16 > 8) dot(W * (.25 + hash(i, 1, 22) * .6), gy - 3 - hash(i, 2, 22) * 12 * g.u, 'rgba(170,250,240,.5)', 3 + i % 3);
      for (let i = 0; i < 24; i++) { // motas que suben
        const life = (t * (.3 + i % 3 * .12) + i * 17) % 110, a = Math.sin(life / 110 * Math.PI);
        dot(hash(i, 3, 22) * W + Math.sin(life * .07 + i) * 6, gy + 12 - life * (gy / 110), `rgba(150,245,235,${a * .8})`, i % 6 ? 1 : 2, i % 6 ? 1 : 2);
      }
    },
  };

  /* ---------- Rey: campamento junto al mar ---------- */
  const camp = {
    sunAt: .4,
    palette: {
      sky: ['#2c2a5e', '#443470', '#643f7c', '#8a4c80', '#b45c7a', '#d8736c', '#f0925e', '#fab35e', '#ffd06c', '#ffe794'],
      cloud: ['#9a5486', '#dc7c78', '#ffb47c'], orb: '#fff2b0', halo: '#ffd878', sun: true,
      mountain: ['#4a3a70', '#5e4478', '#8a567c', '#c87c78'], hill: ['#4c3a68', '#382c54'],
      sea: ['#2c2c60', '#3c3a74', '#5c4a84', '#94608a', '#d88478', '#ffc87c'],
      leaf: ['#1c2438', '#2c3a44', '#4a5644', '#86804c'], bark: ['#2a1a26', '#4c2e2c', '#7a4a34', '#ac7444'],
      grass: ['#22243a', '#38403e', '#5c6040', '#988a4c'], dirt: ['#4a3238', '#6c4638', '#96643e', '#c48a4c', '#e8b464'],
      rock: ['#2c2440', '#4a3a54', '#765868', '#b08474'], base: '#181428',
    },
    ship() { const { W } = size(), { hy } = g; return [Math.round(W * .69), hy + 6]; },
    poles() { const { W } = size(), { gy, hy } = g; return [[W * .1, hy * .56, gy + 12], [W * .235, hy * .86, gy + 5]].map(q => q.map(Math.round)); },
    tent() { const { W } = size(), { gy, hy } = g, w = Math.round(clamp(W * .25, 46, 76)); return { x: Math.round(W - w - W * .01), w, foot: gy + 13, top: Math.round(hy * .62) }; },
    paint(p) {
      const { W } = size(), { hy, gy, sunX } = g;
      sky(p);
      // Mar, con el camino de luz del sol
      for (let y = hy + 3; y < gy + 8; y++) for (let x = 0; x < W; x++) {
        const f = (y - hy) / (gy - hy), path = Math.max(0, 1 - Math.abs(x - sunX) / (7 + f * 24));
        const v = .5 - f * .42 + path * .6 + (noise(x / (7 + f * 10), y * .85, 7) - .5) * .5;
        put(x, y, tone(p.sea, clamp(v, 0, 1), x, y, .4));
      }
      // Isla con su faro
      const iw = W * .13, ix = W * .17;
      for (let x = Math.round(ix - iw); x < ix + iw; x++) {
        const k = 1 - Math.abs(x - ix) / iw, top = hy + 5 - 15 * smooth(k * 1.3) - noise(x / 4, 1, 13) * 5 * k;
        for (let y = Math.floor(top); y < hy + 5; y++) put(x, y, tone(p.mountain, clamp(.12 + x / W * .9 + (noise(x / 3, y / 3, 14) - .5) * .5 - (y - top) * .02, 0, 1), x, y, .5));
        if (k > .1) put(x, hy + 5, '#ffd8a0');
      }
      const lx = Math.round(ix + iw * .12), ly = Math.round(hy - 7);
      for (let j = 0; j < 15; j++) box(lx - 1, ly - j, 4, 1, j % 5 < 2 ? '#c86a6a' : '#f4dcc0');
      box(lx - 2, ly - 16, 6, 1, '#3a2434'); box(lx, ly - 19, 2, 3, '#fff2b0'); box(lx - 1, ly - 20, 4, 1, '#3a2434');
      // Barco
      const [sx, sy] = this.ship();
      for (let j = 0; j < 6; j++) box(sx - 13 + j, sy + j, 28 - j * 2, 1, j ? '#3a2434' : '#7a4a3c');
      for (const [mx, h, w] of [[-7, 17, 9], [2, 23, 11], [10, 14, 7]]) {
        box(sx + mx, sy - h, 1, h, '#3a2434');
        for (let j = 0; j < h - 6; j++) { const b = Math.round(w * (.6 + .4 * Math.sin((j / (h - 6)) * Math.PI))); box(sx + mx - (w >> 1), sy - h + 3 + j, b, 1, j % 5 === 4 ? '#c89a84' : '#f4dcc0'); }
      }
      ground(p);
      // Borde del acantilado
      for (let x = 0; x < W; x++) { const y = gy + (noise(x / 9, 0, size().seed + 40) - .5) * 5; for (let j = 0; j < 2 + noise(x / 4, 1, 3) * 4; j++) put(x, y + j, j ? p.rock[1] : p.grass[3]); }
      // Tienda real a rayas
      const T = this.tent(), mid = T.x + T.w / 2, eave = Math.round(T.top + (T.foot - T.top) * .45);
      for (let y = T.top; y < T.foot; y++) {
        const roof = y < eave, half = roof ? 2 + (T.w / 2 + 1) * Math.pow((y - T.top) / (eave - T.top), 1.35) : T.w / 2 - 3 + (y - eave) * .07;
        for (let i = -Math.floor(half); i <= half; i++) {
          const stripe = Math.floor((i / half + 1) * 4.99) % 2, dark = i > 0 ? .3 : 0;
          const color = stripe ? '#e8d0a0' : '#8c2f4c';
          put(mid + i, y, Math.abs(i) > half - 1 ? '#2c1628' : blend(color, '#2c1628', clamp(dark + (roof ? 0 : .14) + (noise(i / 3, y / 9, 4) - .5) * .25, 0, .7)));
        }
      }
      for (let i = -T.w / 2 - 1; i <= T.w / 2 + 1; i++) { const drop = 3 + Math.round(Math.abs(Math.sin((i + T.w) * .52)) * 3); for (let j = 0; j < drop; j++) put(mid + i, eave + j, j === drop - 1 ? '#7a5024' : '#d8a040'); }
      for (let y = 0; y < T.foot - eave - 7; y++) { const w = 1 + y * .27; for (let i = -w; i <= w; i++) put(mid - 4 + i, eave + 7 + y, Math.abs(i) > w - 1 ? '#d8a040' : tone(['#1c0e1e', '#3c1c28', '#7a4028'], y / 60 + .1, i, y, .6)); }
      box(mid, T.top - 13, 1, 14, p.bark[1]); box(mid - 1, T.top - 1, 3, 3, '#ffd06c');
      // Cofre abierto y mapas enrollados
      const cx = Math.round(g.fx + 35), cy = Math.round(g.fy + 3);
      framed(cx, cy - 8, 17, 10, '#7a4a28', '#2a1420'); box(cx, cy - 4, 17, 1, '#d8a040'); box(cx + 7, cy - 5, 3, 4, '#ffd878'); framed(cx, cy - 15, 17, 4, '#5a3420', '#2a1420');
      for (let i = 0; i < 17; i++) box(cx + i, cy - 9 - Math.round(hash(i, 4, 4) * 2), 1, 2, i % 4 ? '#ffc84c' : '#fff0a0');
      for (const [x, y] of [[cx + 23, cy + 2], [cx + 21, cy + 6]]) { framed(x, y - 2, 13, 3, '#ecd9a8', '#2a1420'); box(x + 5, y - 2, 2, 3, '#a8324a'); }
      for (const [x, top, foot] of this.poles()) { framed(x, top, 2, foot - top, p.bark[2], p.base); box(x - 1, top - 3, 4, 3, '#ffd06c'); }
      edges(p);
    },
    live(p, t) {
      const { W } = size(), { hy, gy, sunX } = g, T = this.tent();
      for (let i = 0; i < 26; i++) { // olas
        const f = hash(i, 1, 30), y = hy + 7 + f * (gy - hy - 11), x = (hash(i, 2, 30) * W + t * (.15 + f * .25)) % W;
        if ((t + i * 7) % 30 < 18) dot(x, y, f > .5 ? 'rgba(255,214,170,.45)' : 'rgba(255,214,170,.28)', 3 + f * 6);
      }
      for (let i = 0; i < 7; i++) if ((t + i * 4) % 12 < 7) { const f = hash(i, 3, 30); dot(sunX - 6 - f * 8 + hash(i, t >> 3, 31) * (12 + f * 16), hy + 5 + f * (gy - hy - 10), '#fff2b0', 3 + f * 5); }
      for (const [x, top] of this.poles()) banner(x + 3, top + 1, 10, 27, ['#8c2f4c', '#ac3c58', '#ffc84c'], t);
      flag(T.x + T.w / 2 + 1, T.top - 13, 13, 7, ['#8c2f4c', '#c04a62'], t);
      const [sx, sy] = this.ship(); flag(sx + 3, sy - 27, 6, 3, ['#8c2f4c', '#c04a62'], t);
      for (let i = 0; i < 4; i++) { // gaviotas
        const x = (hash(i, 5, 30) * W + t * (.5 + i * .13)) % (W + 30) - 15, y = hy * (.24 + i * .13) + Math.sin(t * .06 + i * 2) * 6;
        bird(x, y, 3 + i % 2, '#fff4e4', Math.sin(t * .45 + i * 2) * (Math.sin(t * .05 + i) > 0 ? 1 : .2));
      }
    },
  };

  /* ---------- Llama: altiplano al amanecer ---------- */
  const highland = {
    sunAt: .47,
    palette: {
      sky: ['#3c62a8', '#4c78b8', '#648fc6', '#82a8d2', '#a4bfda', '#c6cfdc', '#e4d2d0', '#f8d2b8', '#ffdca4', '#fff0c0'],
      cloud: ['#c4c4dc', '#f0d4d4', '#fff6ec'], orb: '#fffbe0', halo: '#ffe9ac', sun: true,
      mountain: ['#46587e', '#5e7092', '#8290a8', '#b0b0b4'], hill: ['#6a8c74', '#4c7a54'],
      snow: ['#8ea4c8', '#b8cae2', '#e4ecf6', '#ffffff'],
      leaf: ['#24402c', '#3a6038', '#5c8440', '#a0ac54'], bark: ['#3a2a28', '#5e4432', '#8a6844', '#bc9460'],
      grass: ['#3c5434', '#64743a', '#968e44', '#d0b85c'], dirt: ['#74583e', '#94704a', '#b48c58', '#d4ac6c', '#f0d08c'],
      rock: ['#464450', '#6c6870', '#9a9490', '#cac0b0'], base: '#22382a',
    },
    peaks() { const { W } = size(), { hy } = g; return [[.14, .74, .3], [.84, .88, .34], [.6, .46, .22], [.36, .42, .2], [1.02, .56, .2]].map(([x, h, w]) => ({ x: W * x, h: hy * h, w: Math.max(34, W * w) })); },
    // Escalón de cada terraza de cultivo
    slope(x) { const { W } = size(), { hy, gy, u } = g; return gy + 4 - (gy - hy + 6 * u) * Math.max(smooth((W * .4 - x) / (W * .42)), smooth((x - W * .66) / (W * .34))); },
    house(p, x, y, w) {
      const h = Math.round(w * .55), stone = ['#5a4c48', '#84746a', '#ac9a86', '#d0bea0'];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y - j, j === 0 || i === 0 || i === w - 1 ? stone[0] : tone(stone, .4 + (hash((i + (j >> 1) % 2) >> 1, j >> 1, x) - .5) * .7 + i / w * .15, i, j, .2));
      box(x + Math.round(w * .38), y - Math.round(h * .7), Math.max(3, Math.round(w * .22)), Math.round(h * .7) + 1, '#2e2228');
      for (let j = 0; j < h; j++) { const k = (w / 2 + 2) * (1 - j / h * .82); for (let i = -k; i <= k; i++) put(x + w / 2 + i, y - h - j, Math.abs(i) > k - 1 ? '#4e3826' : tone(['#7a5a34', '#a88044', '#d0a858'], .5 + (noise(i / 1.4, j / 4, x) - .5) * .9, i, j, .3)); }
    },
    line() { // guirnalda de palo a palo
      const { W } = size(), { hy, gy } = g;
      return { x0: Math.round(W * .06), y0: Math.round(hy * .5), x1: Math.round(W * .95), y1: Math.round(hy * .6), foot: gy + 13 };
    },
    paint(p) {
      const { W } = size(), { hy, gy } = g;
      sky(p);
      // Nevados: cada columna toma la cumbre más alta
      const peaks = this.peaks();
      for (let x = 0; x < W; x++) {
        let top = 1e4, k = peaks[0];
        for (const q of peaks) { const y = hy + 12 - q.h * Math.pow(Math.max(0, 1 - Math.abs(x - q.x) / q.w), .9); if (y < top) { top = y; k = q; } }
        top += (fbm(x / 6, 2, 21) - .5) * 8;
        const lit = Math.sign(g.sunX - k.x) === Math.sign(x - k.x), dir = x < k.x ? 1 : -1;
        for (let y = Math.floor(top); y < gy + 4; y++) {
          const d = y - top, crease = noise((x + dir * d * .7) / 5, d / 15, 30), v = .46 + (lit ? .16 : -.16) * Math.max(0, 1 - d / (hy * .42)) + (crease - .5) * .8;
          const snowline = hy + 12 - k.h * .5 + (noise(x / 4, 3, 31) - .5) * 20 - (crease - .5) * 18;
          put(x, y, y < snowline ? tone(p.snow, clamp(v + .18, 0, 1), x, y, .5) : tone(p.mountain, clamp(v - d / (hy * 2), 0, 1), x, y, .7));
        }
      }
      // Terrazas verdes con muretes de piedra
      for (let x = 0; x < W; x++) {
        const top = this.slope(x) + (noise(x / 13, 4, 6) - .5) * 5, tread = 9 * Math.max(.7, g.u);
        for (let y = Math.floor(top); y < gy + 8; y++) {
          const level = y + Math.sin(x / 17) * 2 - Math.abs(x - W / 2) * .05, f = ((level % tread) + tread) % tread, band = Math.floor(level / tread);
          put(x, y, f < 2 ? tone(p.rock, .35 + hash(x >> 2, band, 4) * .4, x, y, .3) : f < 3 ? p.leaf[0] : tone(p.leaf, clamp(.42 + (band % 2 ? .16 : 0) + (x % 4 < 1 ? -.14 : 0) + (noise(x / 5, y / 3, 5) - .5) * .5, 0, 1), x, y, .4));
        }
      }
      // Pueblito
      for (const [f, w, d] of [[.045, 17, 9], [.12, 14, 5], [.2, 13, 7], [.27, 11, 4], [.75, 11, 4], [.82, 14, 6], [.9, 17, 9]]) { const x = Math.round(W * f - w / 2), s = Math.round(w * clamp(W / 280, .75, 1.15)); this.house(p, x, Math.round(this.slope(W * f) + d), s); }
      ground(p);
      for (let i = 0; i < 9; i++) { // matas de ichu
        const x = Math.round(W * hash(i, 1, 44)), y = Math.round(gy + 6 + hash(i, 2, 44) * 14);
        if (Math.abs(x - g.fx + 22) < 66) continue;
        for (let k = -5; k <= 5; k++) line(x + k * .4, y, x + k * 1.3, y - 10 + Math.abs(k), p.grass[k % 2 ? 3 : 2]);
      }
      // Mojón de piedras de los caminantes
      const ax = Math.round(g.fx + 48), ay = Math.round(g.fy + 6);
      [[9, 5], [7, 4], [5, 4], [3, 3]].reduce((y, [rx, ry]) => { rock(p, ax, y, rx, ry); return y - ry; }, ay);
      const l = this.line();
      for (const [x, y] of [[l.x0, l.y0], [l.x1, l.y1]]) framed(x - 1, y - 2, 2, l.foot - y + 2, p.bark[2], p.bark[0]);
      edges(p);
    },
    live(p, t) {
      const { W } = size(), { hy } = g, { x0, y0, x1, y1 } = this.line();
      for (let i = 0; i < 4; i++) { // jirones de nube entre las cumbres
        const w = 34 + i * 9, x = (hash(i, 1, 50) * (W + 80) + t * (.12 + i * .05)) % (W + w * 2) - w, y = hy * (.6 + i * .12);
        for (let k = -w / 2; k < w / 2; k += 2) { const h = (1 - Math.pow(k / w * 2, 2)) * 5 * (.5 + noise((k + 50) / 6, i, 51)); dot(x + k, y - h, 'rgba(255,250,244,.5)', 2, Math.max(1, Math.round(h * 1.5))); }
      }
      // Cóndor planeando en círculos
      const a = t * .025, cx = W * .52 + Math.cos(a) * W * .26, cy = hy * .24 + Math.sin(a * 2) * hy * .09, tilt = Math.sin(t * .11) > .75 ? Math.sin(t * .9) : .35;
      bird(cx, cy, 8, '#2a2430', tilt); dot(cx - 5, cy + 1 - Math.round(tilt * 2), '#2a2430', 11); dot(cx + (Math.sin(a) < 0 ? 2 : -3), cy - 1, '#f4f0e8', 2);
      // Banderines
      const COLORS = ['#d8343c', '#f0c040', '#3c9a58', '#3c70c0', '#b8408a', '#f08a3a'];
      const n = Math.round((x1 - x0) / 9), sag = hy * .34 + Math.sin(t * .07) * 1.2;
      const at = f => y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * sag;
      for (let x = x0; x <= x1; x++) dot(x, at((x - x0) / (x1 - x0)), '#4a3430', 1, 2);
      for (let i = 0; i < n; i++) {
        const f = (i + .5) / n, x = x0 + (x1 - x0) * f, y = at(f) + 1, sway = Math.sin(t * .22 + i * .8) * 1.6;
        for (let j = 0; j < 7; j++) { const w = 6 - Math.floor(j * .9); dot(x - w / 2 + sway * j / 7, y + j, COLORS[i % 6], w); }
      }
    },
  };

  return { lector: library, caballero: ruins, esqueleto: graves, mago: cave, rey: camp, llama: highland };
}

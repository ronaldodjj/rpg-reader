/* El lugar de cada personaje. paint dibuja lo fijo, de atrás hacia delante; live, lo que se mueve en cada paso.
   Las piezas comunes (cielo, montañas, suelo…) las presta scene.js; mood() da el cielo del capítulo. Rampas de color: de oscuro a claro. */
import { LEDGE, MARGIN } from './depth.js';

export function createPlaces(kit) {
  const { put, dot, tone, noise, fbm, hash, dither, clamp, smooth, foliage, rock, hill, sky, mountains, ground, light, depth, g, size } = kit;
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
  // Pájaro lejano; flap abre y cierra las alas
  function bird(x, y, s, color, flap) {
    dot(x - 1, y, color, 3);
    for (let i = 1; i <= s; i++) { const lift = Math.round(flap * i * .8 - i * i / s * .35); dot(x - 1 - i, y - lift, color); dot(x + 1 + i, y - lift, color); }
  }
  // Peñascos a los lados y piedras sueltas, dejando libre el centro
  function edges(p, bush = true) {
    const { W, H } = size(), { gy } = g, k = clamp(W / 260, .7, 1.2), low = H - gy;
    for (const [x, y, rx, ry] of [[W - 4, gy + low * .5, 16, 12], [W * .17, gy + low * .56, 13, 9], [W * .31, gy + low * .8, 10, 7], [MARGIN + (W - MARGIN * 2) * .77, gy + low * .56, 8, 6]]) {
      rock(p, Math.round(x), Math.round(y), Math.round(rx * k), Math.round(ry * k));
    }
    if (!bush) return;
    const ramp = [p.base, p.grass[0], p.grass[1], p.grass[2]];
    for (let i = 0; i < 6; i++) {
      foliage(ramp, i * 7 * k, H - 4 - (5 - i) * 2, 9 * k, .8, .5);
      foliage(ramp, W - i * 7 * k, H - 3 - (5 - i) * 1.6, 9 * k, .8, -.5);
    }
  }

  // Luz de la hoguera sobre un muro
  const firelight = (x, y, r = .5) => Math.max(0, 1 - Math.hypot((x - g.fx) / (size().W * r), (y - g.gy) / (g.hy * 1.1)));
  // Sillares grandes donde keep lo permita; edge aclara los bordes rotos
  function stonework(p, keep, { base = .1, fire = .44, edge } = {}) {
    const { W } = size(), { gy } = g;
    for (let x = 0; x < W; x++) for (let y = 0; y < gy + 6; y++) {
      if (!keep(x, y)) continue;
      const row = Math.floor((gy + 6 - y) / 7), c = x + row % 2 * 7, joint = (gy + 6 - y) % 7 === 0 || c % 14 === 0;
      const v = base + hash(Math.floor(c / 14), row, 5) * .1 + (noise(x / 4, y / 4, 6) - .5) * .2 + firelight(x, y) * fire - (joint ? .12 : 0) + (edge?.(x, y) ? .22 : 0);
      put(x, y, tone(p.stone, clamp(v, 0, 1), x, y, .3));
    }
  }
  // Suelo de losas en fuga, iluminado por la hoguera
  function slabs(p, topAt = () => g.gy + 5) {
    light.on(light.FLOOR);
    const { W, H } = size(), { gy, fx, fy } = g;
    for (let y = gy + 3; y < H - LEDGE + 2; y++) for (let x = 0; x < W; x++) {
      if (y < topAt(x)) continue;
      const k = (y - gy + 9) / (H - gy), u2 = (x - fx) / k, row = Math.floor(Math.log(k) * 5.2), fr = Math.log(k) * 5.2 - row;
      const joint = fr < .12 || Math.abs(((u2 / 26 + (row & 1) * .5) % 1 + 1) % 1) < .035 / k;
      const near = 1 - Math.hypot((x - fx) / Math.min(W * .55, 150), (y - fy) / ((H - gy) * .95));
      const slab = hash(Math.floor(u2 / 26 + (row & 1) * .5), row, 31);
      let v = .1 + Math.max(0, near) * .92 + (slab - .5) * .26 + (fbm(x / 9, y / 2, 33) - .5) * .2 - (joint ? .24 : 0) + .05;
      let color = tone(p.dirt, clamp(v, 0, 1), x, y, .35);
      put(x, y, color);
    }
    light.on(light.PROP);
  }
  // Velas: la cera es fija y la llama va en cada paso. Cada una es [x, pie, alto]
  function tallow(list, p) {
    for (const [x, y, h] of list) { light.stand(y); box(x, y - h, 2, h, '#b89c78'); for (let j = 1; j < h; j++) put(x + (x < g.fx ? 0 : 1), y - j, '#6c5648'); box(x - 1, y, 4, 1, p.stone[1]); }
  }
  function burn(list, t, wax, foot, dry) {
    for (const [x, y, h] of list) {
      depth.stand(foot ?? y);
      const f = hash(x, t >> 1);
      glow(x + 1, y - h - 2, 6 + f * 1.5, '255,160,70', .05);
      if (!wax && !dry && y > g.gy + 2) for (let d = 1; d < 11; d++) if (hash(x, d, t >> 2) > .25) dot(x - (d & 1), y + d, `rgba(255,150,64,${.6 - d * .05})`, 3);
      if (wax) dot(x, y - h, '#b89c78', 2, h);
      dot(x, y - h - 2, '#f0883a', 2, 2); dot(x + (f > .5 ? 1 : 0), y - h - (f > .3 ? 4 : 3), '#ffd98a', 1, 2);
    }
  }

  // Las velas que están juntas alumbran como una sola
  function candlelight(list, r = 26, power = .46) {
    const groups = [];
    for (const [x, y, h] of list) {
      const near = groups.find(q => Math.abs(q.x / q.n - x) < 12 && Math.abs(q.y / q.n - y + h) < 12);
      if (near) { near.x += x; near.y += y - h; near.n++; } else groups.push({ x, y: y - h, n: 1 });
    }
    for (const { x, y, n } of groups) light.lamp(x / n + 1, y / n - 2, r + n * 2, power + n * .03);
  }

  /* ---------- Caballero: catedral derruida, con el eclipse en el rosetón ---------- */
  const cathedral = {
    palette: {
      sky: ['#0e1020', '#131729', '#1a2036', '#232b46', '#2e3957', '#3c4a6a', '#4c5d7e', '#5f7292', '#768aa6', '#90a2b8'],
      cloud: ['#1a2036', '#2a3552', '#45587a'], orb: '#07060b', halo: '#ffb868', sun: false,
      mountain: ['#161b2e', '#1e2640', '#2c3856', '#40506f'], hill: ['#131829', '#0e1220'],
      stone: ['#0a080e', '#15101a', '#211925', '#332631', '#4c3b40', '#72594e', '#9c8060'],
      gold: ['#3a2412', '#7a5020', '#b98434'], blood: ['#30101a', '#541a24', '#7c2a2c'],
      grass: ['#0f0d13', '#1a171d', '#28232a', '#3a3234'], dirt: ['#15131a', '#242028', '#383035', '#574540', '#80604a', '#b08454'],
      rock: ['#100e15', '#211f26', '#39353b', '#665a54'], base: '#0a080e',
    },
    layout() {
      const { W, H } = size(), { hy, gy } = g, sy = Math.round(hy * .97), aw = Math.round(Math.min(W * .21, (sy - 5) / 1.48));
      return { W, H, hy, gy, sy, aw, ax: Math.round(W * .61), R: aw * 1.6, sill: gy - 9 };
    },
    // Dentro del arco apuntado (m: margen hacia fuera)
    arch(x, y, m = 0) {
      const { ax, sy, aw, R, sill } = this.layout(), dx = Math.abs(x - ax);
      return y < sill && (y >= sy ? dx <= aw + m : Math.hypot(dx + R - aw, sy - y) <= R + m);
    },
    column(x, w, top, foot, p, light) {
      for (let i = 0; i < w; i++) for (let y = top; y < foot; y++) {
        const flute = Math.sin(i / w * Math.PI * 3) ** 2, side = light > 0 ? i / w : 1 - i / w;
        const v = .1 + flute * .2 + side * .26 * Math.abs(light) * (.35 + .65 * y / foot) + (noise((x + i) / 2, y / 5, 9) - .5) * .22 - ((foot - y) % 17 === 0 ? .16 : 0);
        put(x + i, y, tone(p.stone, clamp(v, 0, 1), x + i, y, .25));
      }
    },
    plinth(x, w, y, h, p, k = .5) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, tone(p.stone, clamp(k - j / h * .3 + (noise((x + i) / 2, y + j, 4) - .5) * .2, 0, 1), i, j, .2));
    },
    // Doliente encapuchado, de piedra
    mourner(x, foot, h, p, close = false) {
      const dir = x < g.fx ? 1 : -1;
      for (let j = 0; j < h; j++) {
        const k = j / h, bow = dir * Math.max(0, .26 - k) * 9;
        const w = k < .2 ? h * .1 * Math.sqrt(Math.max(.08, 1 - ((k - .13) / .13) ** 2)) : k < .3 ? h * (.1 + (k - .2) * .75) : h * (.2 + Math.max(0, k - .5) * .14);
        for (let i = -Math.round(w); i <= w; i++) {
          const f = i / (w || 1) * dir, fold = k > .28 ? Math.sin(i * 1.45 + k * 3) * .13 : 0;
          let v = .36 + f * .3 + fold - (k > .9 ? .1 : 0);
          if (close) { // de cerca: rostro hundido, mangas que se juntan y manos cruzadas
            const m = f - .12, low = .47 - Math.abs(m) * .16;
            if (Math.hypot((f - .32) / .5, (k - .15) / .065) < 1) v = .04;
            if (k > .24 && k < low && Math.abs(m) < .82) v = .3 + f * .26 + (low - k < .02 ? -.24 : k > low - .1 ? .12 : 0) + fold * .5;
            if (Math.hypot(m / .2, (k - .37) / .035) < 1) v = .74;
            put(x + i + bow, foot - h + j, tone(p.stone, clamp(v, 0, 1), x + i, j, .3)); continue;
          }
          if (k > .09 && k < .2 && f > .05) v = .02;                                    // rostro en sombra
          if (k > .3 && k < .5 && Math.abs(k - .44 + f * .12) < .035) v = .6;           // antebrazos
          if (k > .22 && k < .32 && f > .1 && f < .55) v = .66;                         // manos juntas
          put(x + i + bow, foot - h + j, tone(p.stone, clamp(v, 0, 1), x + i, j, .2));
        }
      }
    },
    greatsword(x, y, h, lean, p, tied) {
      light.caster(x, y, 3, h); light.stand(y);
      const at = d => [x + lean * d, y - d], guard = Math.round(h * .7);
      for (let d = 0; d < h; d++) {
        const [X, Y] = at(d);
        if (d < guard) { put(X - 1, Y, p.stone[1]); put(X, Y, d > 6 ? '#5f6068' : p.stone[3]); put(X + 1, Y, X > g.fx ? '#3c3b43' : '#a98a68'); if (X > g.fx) put(X - 1, Y, '#a07c5c'); }
        else { put(X, Y, d % 3 ? '#4a2a20' : '#241412'); put(X + 1, Y, '#241412'); }
      }
      const [hx, gy2] = at(guard); box(hx - 5, gy2, 12, 2, p.stone[4]); box(hx - 5, gy2 + 1, 12, 1, p.stone[1]);
      const [px, py] = at(h); box(px, py - 1, 2, 2, p.gold[2]);
      if (tied) for (let j = 0; j < 13; j++) for (let i = 0; i < 3; i++) if (j < 9 || hash(i, j, x) > .4) put(hx - 3 + i + Math.sin(j * .5), gy2 + 2 + j, p.blood[i === 0 ? 2 : j % 3 ? 1 : 0]);
      box(x - 4, y, 9, 2, p.dirt[1]);
    },
    candles() {
      const { W, gy, ax, aw } = this.layout(), list = [];
      const group = (x, y, n, s) => { for (let i = 0; i < n; i++) list.push([Math.round(x + i * 4 + hash(i, s) * 2), Math.round(y + hash(i, s, 2) * 5), 3 + Math.floor(hash(i, s, 3) * 6)]); };
      group(W * .085, gy + 7, 5, 1); group(ax + aw + 14, gy + 5, 5, 2); group(W * .93, gy + 10, 3, 3);
      if (W > 300) group(W * .235, gy + 4, 4, 4);
      return list;
    },
    cloths() {
      const { W, hy, ax, aw } = this.layout();
      return [[W > 300 ? W * .1 : W * .12, hy * .1, 17, hy * .8], [ax + aw + (W > 300 ? 42 : 20), hy * .08, 17, hy * .78]].map(q => q.map(Math.round));
    },
    censer() { const { W, hy } = this.layout(); return { x: Math.round(W * (W > 300 ? .3 : .3)), len: Math.round(hy * .62) }; },
    paint(p) {
      const { W, H, hy, gy, sy, aw, ax, sill } = this.layout(), u = g.u;
      light.on(light.FAR);
      sky(p);
      // Eclipse, en el centro del rosetón
      const ry = Math.round(sy - aw * .42), rr = aw * .56, r = Math.max(8, Math.round(aw * .27));
      for (let y = -r * 3; y <= r * 3; y++) for (let x = -r * 3; x <= r * 3; x++) {
        const d = Math.hypot(x, y) / r, ray = 1 + noise(Math.atan2(y, x) * 4 + 20, 1, 3);
        if (d < 1) put(ax + x, ry + y, p.orb);
        else if (d < 1.13) put(ax + x, ry + y, '#fff0c8');
        else if (d < 1.28) put(ax + x, ry + y, p.halo);
        else if (d < 1.28 + ray && dither(ax + x, ry + y) > (d - 1.1) / ray) put(ax + x, ry + y, d < 1.75 ? '#b0683e' : '#6e4034');
      }
      mountains(p);
      hill(p.hill[0], x => hy + 18 * u - 8 * fbm(x / 26, 3, 4), 11);
      // Pilares rotos, perdidos en la bruma
      for (const [f, w, h] of [[-.62, 13, .5], [-.12, 10, .36], [.34, 9, .2], [.6, 8, .26], [1.9, 11, .34], [2.5, 9, .22]]) {
        const x = Math.round(ax + f * aw), top = Math.round(sill - h * hy);
        for (let y = top; y < gy + 6; y++) for (let i = 0; i < w; i++) put(x + i, y, tone(p.mountain, clamp(.15 + i / w * .5 + (noise((x + i) / 3, y / 4, 14) - .5) * .3 - ((y - top) % 11 === 0 ? .2 : 0) - (y - top) / (hy * 3), 0, 1), x + i, y, .5));
        box(x - 2, top, w + 4, 3, p.mountain[2]); box(x - 2, top + 3, w + 4, 1, p.mountain[0]);
      }
      // Muro del ábside: el lado derecho se vino abajo
      light.on(light.WALL);
      const lost = (x, y) => {
        const k = (x - ax) / aw;
        return y < hy * .1 + noise(x / 5, 2, 7) * 9 + smooth((k - .15) / 1.3) * hy * .34 + smooth((k - 1.7) / .7) * hy * .3 - smooth((k - 2.6) / .5) * hy * .7 + noise(x / 3, 5, 8) * 5;
      };
      for (let x = 0; x < W; x++) for (let y = 0; y < gy + 6; y++) {
        if (lost(x, y) || this.arch(x, y)) continue;
        const up = (gy + 6 - y) % 10, row = Math.floor((gy + 6 - y) / 10), c = x + row % 2 * 11 + Math.floor(hash(row, 4, 5) * 5), col = Math.floor(c / 21), joint = up === 0 || c % 21 === 0;
        const fire = 1 - Math.hypot((x - g.fx) / (W * .5), (y - gy) / (hy * 1.1));
        let v = .2 + hash(col, row, 5) * .13 + (noise(x / 4, y / 4, 6) - .5) * .13 + Math.max(0, fire) * .36 - (joint ? .17 : up === 9 ? -.07 : up === 1 ? .05 : 0);
        if (lost(x, y - 2)) v += .22;
        if (this.arch(x, y, 5)) v = (this.arch(x, y, 1) ? .62 : this.arch(x, y, 3) ? .24 : .42) + (noise(x / 2, y / 3, 3) - .5) * .2; // molduras
        put(x, y, tone(p.stone, clamp(v, 0, 1), x, y, .3));
      }
      // Tracería del rosetón y parteluces, con tramos perdidos
      const trace = (x, y, v) => { if (this.arch(x, y)) { put(x, y, tone(p.stone, v, x, y, .2)); } };
      for (let y = -rr - 4; y <= rr + 4; y++) for (let x = -rr - 4; x <= rr + 4; x++) { // aro de dovelas, en dos vueltas
        const d = Math.hypot(x, y), a = Math.atan2(y, x), from = r * 1.42, mid = (from + rr) / 2 + 1;
        if (d < from || d > rr + 3) continue;
        const outer = d > mid, n = outer ? 22 : 16, k = ((a / TAU * n + n + (outer ? .5 : 0)) % 1), stone = hash(Math.floor(a / TAU * n + n), outer ? 1 : 2, 15);
        const joint = Math.min(k, 1 - k) * TAU * d / n < .7 || Math.abs(d - mid) < .7;
        trace(ax + x, ry + y, clamp(joint ? .1 : d < from + 1.5 ? .92 : .38 + stone * .2 + (outer ? -.06 : .14) - y / rr * .08, 0, 1));
      }
      for (const [f, top] of [[-.36, 0], [.02, 0], [.4, .55]]) for (let y = Math.round(ry + rr - 1 + top * (sill - ry - rr)); y < sill; y++) {
        const x = Math.round(ax + f * aw); trace(x - 1, y, .1); trace(x, y, .34); trace(x + 1, y, .5);
      }
      box(ax - aw - 6, sill, aw * 2 + 13, 2, p.stone[4]); box(ax - aw - 6, sill + 2, aw * 2 + 13, 2, p.stone[1]);
      // Pilares con capitel y arranque de las bóvedas
      const shafts = [[ax - aw - 17, 10, 0], [ax + aw + 7, 10, hy * .46], [Math.round(W * .02), 13, 0], [W - 11, 13, hy * .1]];
      if (W > 300) shafts.push([Math.round(W * .2), 11, 0], [Math.round(W * .86), 10, hy * .7]);
      for (const [x, w, top] of shafts) {
        this.column(x, w, Math.round(top + noise(x, 1, 2) * 5 * (top > 0)), gy + 9, p, x < g.fx ? 1 : -1);
        this.plinth(x - 2, w + 4, gy + 5, 5, p, .42);
        const cap = Math.round(hy * .36);
        if (top < cap - 6) { this.plinth(x - 2, w + 4, cap, 3, p, .55); this.plinth(x - 1, w + 2, cap + 3, 2, p, .3); }
        if (!top) for (let i = 0; i < cap; i++) { const s = (i / cap) ** 1.9 * 17; for (const q of [-1, 1]) { put(x + w / 2 + q * (w / 2 + s), cap - i, p.stone[3]); put(x + w / 2 + q * (w / 2 + s) - 1, cap - i, p.stone[1]); } }
      }
      // Suelo de losas en fuga, iluminado por la hoguera
      const { fx, fy } = g;
      slabs(p);
      // Escombros, dolientes y espadas de otros penitentes
      for (const [x, y, rx, ry2] of [[ax + aw * .5, gy + 7, 9, 6], [ax + aw * .82, gy + 8, 12, 9], [ax + aw + 30, gy + 9, 10, 7], [W * .97, gy + 16, 13, 10], [W * .03, gy + 17, 13, 9]]) rock(p, Math.round(x), Math.round(y), rx, ry2);
      const tall = Math.round(clamp(hy * .62, 36, 56));
      light.stand(gy + 9);
      for (const x of W > 300 ? [W * .115, W * .925] : [W * .13]) { this.plinth(Math.round(x) - 10, 21, gy + 1, 9, p, .5); this.mourner(Math.round(x), gy + 2, tall, p); }
      this.greatsword(fx + 47, fy - 1, 37, -.1, p, true); this.greatsword(fx + 66, fy + 7, 41, .14, p, false);
      if (W > 300) this.greatsword(fx + 92, fy - 2, 35, -.05, p, false);
      tallow(this.candles(), p);
      light.on(light.WALL);
      for (const [x, y, w] of this.cloths()) box(x - 2, y - 2, w + 4, 2, p.stone[5]);
    },
    live(p, t) {
      const { W, H } = size();
      depth.on(light.WALL);
      for (const [x, y, w, h] of this.cloths()) {
        banner(x, y, w, h, ['#6e1a26', '#8c2430', '#a8702c'], t * .7, .3);
        const q = j => Math.round(Math.sin(t * .112 + j * .3 + x) * j / h * 2.4), m = x + (w >> 1) - 1, top = Math.round(h * .16), bar = Math.round(h * .3);
        for (let j = top; j < h * .62; j++) dot(m + q(j), y + j, '#d09a40', 3);
        for (let j = bar; j < bar + 3; j++) dot(m - 4 + q(j), y + j, '#d09a40', 11);
      }
      burn(this.candles(), t);
      // Incensario
      depth.stand(g.gy + 4);
      // Farol de hierro, que apenas se mece
      const c = this.censer(), q = Math.round(Math.sin(t * .05) * 1.2), x = c.x + q, y = c.len;
      for (let j = 0; j < y - 8; j++) if (j % 4) dot(c.x + q * j / y + (j % 8 > 4 ? 1 : 0), j, '#4a4250');
      const f = hash(7, t >> 1);
      dot(x - 1, y - 9, '#5c505a', 3, 2); dot(x - 3, y - 7, '#3a323e', 7, 2); dot(x - 5, y - 5, '#6a5a5c', 11, 2); dot(x - 4, y - 3, '#1c1620', 9, 12);
      dot(x - 3, y - 2, '#d8742c', 7, 10); dot(x - 2, y - 1, '#ffb44e', 5, 8); dot(x - 1, y + (f > .5 ? 1 : 0), '#fff0b8', 3, 5);
      dot(x - 4, y + 2, '#2a2029', 9, 1); dot(x - 1, y - 3, '#2a2029', 1, 12); dot(x + 2, y - 3, '#2a2029', 1, 12);
      dot(x - 5, y + 9, '#6a5a5c', 11, 2); dot(x - 3, y + 11, '#3a323e', 7, 2); dot(x - 1, y + 13, '#5c505a', 3, 1);
      depth.stand(H);
      for (let i = 0; i < W * H / 800; i++) { // ceniza
        const x = (hash(i, 1, 70) * W + t * (.2 + i % 3 * .12) + Math.sin(t * .05 + i) * 6) % W, y = (hash(i, 2, 70) * H + t * (.2 + i % 4 * .12)) % H;
        dot(x, y, i % 11 ? ['#4c464c', '#767074', '#383440'][i % 3] : '#e0763a');
      }
    },
    ambient: '126,130,184',
    haze: '9,12,30',
    lamps() { const c = this.censer(); candlelight(this.candles()); light.lamp(c.x, c.len + 3, 62, .62); },
    sun() { const { sy, aw, ax } = this.layout(); return { x: ax, y: Math.round(sy - aw * .42), r: Math.max(8, aw * .27), dark: true, color: '255,140,52', power: .62, open: '210,215,255', beam: '150,170,235', rays: [[-.66, 15, .17], [-.24, 10, .1], [.45, 16, .16]] }; },
  };

  /* ---------- Lector: scriptorium. Por las lancetas se ve el cielo de cada capítulo ---------- */
  const BOOKS = ['#5a2428', '#2c4250', '#34483a', '#6a4c2a', '#46324e', '#7a6a50', '#5e3524', '#34323a'];
  const scriptorium = {
    palette: {
      stone: ['#0d0b10', '#19161c', '#292429', '#3f3738', '#5b4e49', '#7e6b5c', '#a88d70'], wood: ['#0f090a', '#21130f', '#3a2218', '#583625', '#7e5436'],
      grass: ['#0f0d13', '#1a171d', '#28232a', '#3a3234'], dirt: ['#17131a', '#28211f', '#40322c', '#634a38', '#8c6646', '#ba8c58'],
      rock: ['#120f15', '#241f25', '#3e3637', '#6c5c50'], gold: ['#3a2412', '#7a5020', '#b98434'], base: '#0a080d',
    },
    window() { const { W } = size(), { hy, gy } = g, half = Math.round(clamp(W * .036, 7, 12)); return { x: Math.round(W * .62), half, top: Math.round(hy * .16), foot: gy - 15 }; },
    // Qué lanceta hay en (x, y); m la ensancha
    lancet(x, y, m = 0) {
      const v = this.window();
      for (const d of [-1, 0, 1]) {
        const top = v.top + Math.abs(d) * v.half * 1.5 - m, h = v.half + m, k = (y - top) / (v.half * 2.2);
        if (y < top || y > v.foot + m) continue;
        if (Math.abs(x - v.x - d * (v.half * 2 + 6)) <= (k > 1 ? h : h * Math.pow(k, .6))) return true;
      }
      return false;
    },
    span() { const v = this.window(); return v.half * 3 + 13; },
    bays() {
      const { W } = size(), v = this.window(), s = this.span(), w = Math.round(clamp(W * .12, 26, 42)), list = [];
      for (let x = v.x - s - 9 - w; x > -w; x -= w + 11) list.push({ x, w });
      for (let x = v.x + s + 9; x < W; x += w + 11) list.push({ x, w });
      return list;
    },
    shelf(p, x, top, w, foot) {
      const dim = (c, X, Y) => blend(c, p.wood[0], clamp(.82 - firelight(X, Y, .62) * .85, .08, .8));
      const arch = i => Math.round(Math.pow(Math.abs(i / (w - 1) * 2 - 1), 2.4) * w * .5);
      for (let i = 0; i < w; i++) for (let y = top + arch(i); y < foot; y++) { light.hole(x + i, y); put(x + i, y, p.wood[0]); }
      const inside = (X, Y) => X >= x && X < x + w && Y > top + arch(X - x) + 1;
      for (let base = foot - 3, row = 0; base > top + 6; base -= 12, row++) {
        for (let i = 0; i < w; i++) for (let j = 0; j < 3; j++) if (inside(x + i, base)) put(x + i, base + j, j === 2 ? p.wood[1] : dim(p.wood[j ? 3 : 4], x + i, base));
        for (let bx = x + 1; bx < x + w - 2;) {
          const n = hash(bx, row, 3), bw = 2 + Math.floor(hash(bx, row, 4) * 2.6), h = 6 + Math.floor(hash(bx, row, 5) * 4), lean = n > .9 ? .35 : 0;
          if (n < .17) { bx += 3 + Math.floor(n * 40); continue; }
          const color = dim(BOOKS[Math.floor(n * 997) % 8], bx, base), edge = blend(color, p.wood[0], .55), gilt = blend(color, '#c89a50', .32);
          for (let j = 1; j <= h; j++) for (let i = 0; i < bw && bx + i + lean * j < x + w; i++) if (inside(bx + i + lean * j, base - j)) put(bx + i + lean * j, base - j, i === bw - 1 ? edge : j === h - 1 || j === 3 ? gilt : color);
          if (n > .8) for (let j = 0; j < 5; j++) if (j % 2 === 0) put(bx + 1, base + 1 + j, '#6c625c'); // libro encadenado
          bx += bw + (lean ? 4 : 0);
        }
      }
      light.on(light.WALL);
      for (let i = -2; i < w + 2; i++) { const y = top + arch(clamp(i, 0, w - 1)); for (let j = 1; j < 4; j++) put(x + i, y - j, p.stone[j === 1 ? 2 : j === 3 ? 4 : 5]); }
    },
    desk(p, x, y, dir) { // atril inclinado, con su códice
      light.caster(x, y, 6, 20); light.stand(y);
      box(x - 1, y - 16, 3, 16, p.wood[2]); box(x, y - 16, 1, 16, p.wood[3]); box(x - 6, y - 2, 13, 3, p.wood[1]); box(x - 6, y - 2, 13, 1, p.wood[3]);
      for (let i = -9; i <= 9; i++) { const Y = y - 18 - i * dir * .4; box(x + i, Y, 1, 3, p.wood[2]); put(x + i, Y, p.wood[4]); if (Math.abs(i) < 8 && i) box(x + i, Y - 2 - (Math.abs(i) > 5 ? 0 : 1), 1, 2, i * dir < 0 ? '#c2ac84' : '#8e7b5e'); }
    },
    lamp() { const { W } = size(), { hy } = g; return { x: Math.round(W * .3), y: Math.round(hy * .62), w: Math.round(clamp(W * .055, 11, 17)) }; },
    candles() { const { W } = size(), { gy, fx, fy } = g, v = this.window(), l = [[fx + 41, fy - 13, 5], [fx + 46, fy - 13, 3], [v.x - 14, v.foot + 2, 5], [v.x - 9, v.foot + 2, 3], [v.x + 12, v.foot + 2, 4], [W * .07, gy + 9, 6], [W * .07 + 5, gy + 10, 4], [W * .07 - 4, gy + 11, 3]]; if (W > 300) l.push([W * .88, gy + 9, 6], [W * .88 + 5, gy + 11, 4]); return l.map(q => q.map(Math.round)); },
    cord() { const { W } = size(), { hy } = g, v = this.window(); return { x0: -2, x1: v.x - this.span() - 2, y: Math.round(hy * .3), n: Math.max(2, Math.round(W / 75)) }; },
    paint(p) {
      const { W } = size(), { hy, gy, fx, fy } = g, m = kit.mood(), v = this.window(), s = this.span(), top = Math.round(hy * .34);
      stonework(p, () => true);
      for (let y = v.top - 6; y <= v.foot + 4; y++) for (let x = v.x - s - 4; x <= v.x + s + 4; x++) {
        let c, orb;
        if (this.lancet(x, y, MARGIN)) { // el cielo sigue por detrás del muro
          light.on(light.FAR);
          const f = (y - v.top) / (v.foot - v.top), ridge = v.foot - 10 - fbm(x / 9, 2, 7) * 18; orb = Math.hypot(x - v.x - 1, y - v.top - (v.foot - v.top) * (m.sun ? .6 : .34));
          c = tone(m.sky, clamp(.1 + f * .75 + (fbm(x / 14, y / 4, 9) - .5) * .3, 0, 1), x, y, .8);
          if (orb < 6) c = m.orb; else if (orb < 9 && dither(x, y) > .4) c = m.halo;
          if (y > ridge) c = m.mountain[y > ridge + 6 ? 0 : 1];
          c = blend(c, '#191420', orb < 9 ? .08 : .34);
          put(x, y, c);
          light.on(light.WALL);
        }
        if (this.lancet(x, y)) {
          light.on(light.MID);
          if (orb >= 9 && ((x + y) % 12 === 0 || (x - y + 1200) % 12 === 0)) put(x, y, blend(c, '#17121a', .62)); // emplomado
          else light.hole(x, y);
          light.on(light.WALL);
        } else if (this.lancet(x, y, 4)) put(x, y, tone(p.stone, this.lancet(x, y, 1) ? .7 : this.lancet(x, y, 3) ? .3 : .5, x, y, .3));
      }
      box(v.x - s, v.foot + 2, s * 2 + 1, 2, p.stone[5]); box(v.x - s, v.foot + 4, s * 2 + 1, 2, p.stone[1]);
      for (const b of this.bays()) { light.on(light.BACK, true); this.shelf(p, b.x, top, b.w, gy + 4); light.on(light.WALL); }
      // Pilares y nervios de la bóveda
      for (const x of [...this.bays().map(b => b.x > v.x ? b.x - 10 : b.x + b.w + 1), v.x - s - 8]) {
        cathedral.column(x, 9, 0, gy + 7, p, x < fx ? .8 : -.8); cathedral.plinth(x - 2, 13, gy + 3, 5, p, .5); cathedral.plinth(x - 2, 13, top - 7, 3, p, .62);
        for (let i = 0; i < top - 7; i++) { const q = (i / (top - 7)) ** 2 * 24; for (const d of [-1, 1]) { put(x + 4 + d * (4 + q), top - 7 - i, p.stone[4]); put(x + 3 + d * (4 + q), top - 7 - i, p.stone[1]); } }
      }
      slabs(p);
      // Alfombra raída
      light.on(light.FLOOR);
      for (let y = -8; y <= 8; y++) for (let x = -78; x <= 60; x++) {
        const X = fx + x + y, Y = fy + 6 + y, e = Math.abs(y) > 6 || x < -74 || x > 56, worn = fbm(X / 7, Y / 4, 45);
        if (worn < .62 && !((x < -76 || x > 58) && Y % 2)) put(X, Y, tone(e ? ['#241812', '#4a3420', '#7a5a30', '#a47e42'] : ['#16090d', '#2c1015', '#48191d', '#6c2a26'], clamp(firelight(X, Y, .34) * .9 + (Math.abs((x + 400) % 14 - 7) + Math.abs(y) < 5 ? .18 : 0) + (noise(X / 3, Y / 2, 46) - .5) * .2, 0, 1), X, Y, .5));
      }
      light.on(light.PROP);
      this.desk(p, Math.round(fx + 66), fy - 1, 1); if (W > 300) this.desk(p, Math.round(W * .2), gy + 8, -1);
      for (const [x, y, n] of [[fx + 36, fy + 3, 4], [fx + 88, fy + 6, 5], [W * .05, gy + 26, 4]]) for (let i = 0; i < n; i++) { light.stand(y); if (!i) light.caster(x + 7, y + 3, 8, n * 4); const bx = Math.round(x + hash(x, i, 8) * 3), by = y - i * 4; framed(bx, by, 13 - i % 2 * 2, 3, BOOKS[(i * 3 + n) % 8], p.base); box(bx + 1, by + 1, 12 - i % 2 * 2, 1, '#a8946e'); }
      const l = this.lamp(), iron = '#4c454a';
      light.stand(gy + 4);
      line(l.x, 0, l.x, l.y - 9, iron); line(l.x, l.y - 9, l.x - l.w, l.y, iron); line(l.x, l.y - 9, l.x + l.w, l.y, iron); box(l.x - l.w - 1, l.y, l.w * 2 + 3, 3, p.base); box(l.x - l.w, l.y, l.w * 2 + 1, 1, '#665a58');
      tallow(this.candles(), p);
    },
    live(p, t) {
      const { gy } = g, m = kit.mood(), v = this.window(), rgb = hex(m.halo).join(',');
      depth.on(light.FAR);
      if (m.snow) for (let i = 0; i < 22; i++) { const y = Math.round(v.top + (hash(i, 1, 17) * 90 + t * (.4 + i % 3 * .2)) % (v.foot - v.top)), x = Math.round(v.x + (hash(i, 2, 17) * 2 - 1) * this.span()); if (this.lancet(x, y, -1)) dot(x, y, '#dfe6f0'); }
      depth.on(light.WALL);
      // Tres haces fríos que cruzan la sala, con el polvo flotando
      for (const d of [-1, 0, 1]) for (let y = v.top + 20; y < gy + 18; y += 2) { const k = (y - v.top) / (gy - v.top); dot(v.x + d * (v.half * 2 + 6) - v.half * .7 - k * k * 34, y, `rgba(${rgb},${.07 * (1 - k * .5)})`, v.half * 1.5, 2); }
      for (let i = 0; i < 26; i++) { const k = (hash(i, 1, 18) + t * (.0006 + i % 4 * .0003)) % 1; dot(v.x + (hash(i, 2, 18) * 2 - 1.2) * v.half * 3 - k * 34 + Math.sin(t * .04 + i) * 4, v.top + 10 + k * (gy - v.top), `rgba(240,226,200,${.12 + .3 * Math.abs(Math.sin(t * .05 + i * 1.7))})`); }
      // Pliegos puestos a secar
      const c = this.cord(), sag = f => c.y + Math.sin(f * Math.PI) * 6;
      for (let x = c.x0; x <= c.x1; x++) dot(x, sag((x - c.x0) / (c.x1 - c.x0)), '#6a5a48');
      for (let i = 0; i < c.n; i++) { const f = (i + .6) / (c.n + .3), x = c.x0 + (c.x1 - c.x0) * f, y = sag(f); for (let j = 0; j < 13; j++) { const q = Math.sin(t * .06 + i * 2) * j / 13 * 1.6; dot(x + q, y + 1 + j, j % 3 === 2 && j < 11 ? '#6e5c44' : '#a08a68', 9); dot(x + q + 8, y + 1 + j, '#c4ab80'); dot(x + q, y + 1 + j, '#7a684e'); } }
      const l = this.lamp(); burn([[l.x - l.w + 1, l.y, 5], [l.x - 1, l.y, 4], [l.x + l.w - 2, l.y, 5]], t, true, gy + 4);
      burn(this.candles(), t);
    },
    ambient: '158,146,182',
    near: ['#120a0c', '#2a1716', '#4a2a24', '#7a5036'],
    sun() { const v = this.window(), m = kit.mood(); return { x: v.x + 1, y: Math.round(v.top + (v.foot - v.top) * (m.sun ? .6 : .34)), r: 11, color: hex(m.halo).join(','), power: .32, open: '255,235,255', rays: [[-.55, 20, .13], [-.15, 12, .07]] }; },
    lamps() { const l = this.lamp(); candlelight(this.candles()); light.lamp(l.x, l.y - 6, 46, .5); },
  };

  /* ---------- Osario: galería de cráneos bajo tierra ---------- */
  const SKULL = ['.12221.', '1233332', '1233332', '1002002', '1002002', '.13132.', '..1212.'];
  const ossuary = {
    palette: {
      stone: ['#0a090e', '#15131a', '#242029', '#383139', '#544847', '#7a6654', '#a98b68'], bone: ['#0e0b0d', '#2a2322', '#51443a', '#857058', '#bfa67c'],
      grass: ['#0d0c11', '#17151b', '#242027', '#352f33'], dirt: ['#131118', '#221d24', '#372d30', '#584238', '#845e42', '#b48250'],
      rock: ['#0e0c12', '#1f1b21', '#383134', '#655448'], gold: ['#3a2412', '#7a5020', '#b98434'], base: '#08070b',
    },
    niches() {
      const { W } = size(), { hy, gy } = g, w = Math.round(clamp(W * .085, 17, 28)), step = w * 2 + 15, x0 = Math.round(W * .62), list = [];
      for (let x = x0; x > -w; x -= step) list.push(x);
      for (let x = x0 + step; x < W + w; x += step) list.push(x);
      return { w, top: Math.round(hy * .3), foot: gy + 1, x0, list };
    },
    inArch(cx, x, y, m = 0) { const n = this.niches(), w = n.w + m, d = Math.abs(x - cx), k = n.top + n.w; return y <= n.foot && d <= w && (y >= k || Math.hypot(d, k - y) <= w); },
    skull(p, x, y, lit) { SKULL.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') put(x + i, y + j, c === '0' ? p.bone[0] : tone(p.bone, clamp((+c) / 4 * (.35 + lit * 1.15) + (hash(x, y) - .5) * .16, .1, 1), x + i, y + j, .3)); })); },
    chains() { const { W } = size(), { hy } = g; return [[W * .28, hy * .55], [W * .84, hy * .44], ...(W > 300 ? [[W * .1, hy * .66]] : [])].map(q => q.map(Math.round)); },
    candles() {
      const { W } = size(), { gy, fx, fy } = g, n = this.niches(), l = [];
      for (let i = 0; i < 7; i++) l.push([n.x0 - 13 + i * 4 + (i > 3 ? 1 : 0), gy - 8 + Math.abs(i - 3), 3 + Math.floor(hash(i, 1, 5) * 5)]);
      for (const [x, y, k] of [[W * .1, gy + 9, 4], [W * .9, gy + 9, 4], [fx + 44, fy + 6, 3], [W * .27, gy + 5, 3]]) for (let i = 0; i < k; i++) l.push([x + i * 4, y + hash(i, x) * 4, 3 + Math.floor(hash(i, x, 5) * 5)]);
      return l.map(q => q.map(Math.round));
    },
    grate() { const { W } = size(); return Math.round(W * .8); },
    paint(p) {
      const { W } = size(), { hy, gy, fx, fy } = g, n = this.niches();
      stonework(p, () => true, { base: .06 });
      // Entre arco y arco, hileras de fémures vistos de punta
      for (let y = 6; y < gy; y += 5) for (let x = (y / 5 | 0) % 2 * 3; x < W; x += 6) if (y > hy * .16 && !n.list.some(c => this.inArch(c, x, y, 9)) && hash(x, y, 7) > .12) {
        const v = clamp(.24 + firelight(x, y) * .8, 0, 1); box(x, y, 4, 4, p.bone[0]); box(x + 1, y, 2, 3, tone(p.bone, v, x, y, .3)); box(x, y + 1, 4, 1, tone(p.bone, v * .9, x, y, .3)); put(x + 1, y + 1, p.bone[0]);
      }
      for (const c of n.list) for (let y = n.top - 5; y <= n.foot; y++) for (let x = c - n.w - 5; x <= c + n.w + 5; x++) {
        if (this.inArch(c, x, y)) { light.hole(x, y); light.on(light.BACK); put(x, y, p.bone[0]); light.on(light.WALL); }
        else if (this.inArch(c, x, y, 5)) { const a = Math.atan2(y - n.top - n.w, x - c), joint = y < n.top + n.w ? Math.abs((a * 5 + 50) % 1) < .13 : y % 8 === 0; put(x, y, tone(p.stone, clamp((joint ? .12 : .34) + firelight(x, y) * .5 + (noise(x / 2, y / 2, 3) - .5) * .2, 0, 1), x, y, .3)); }
      }
      // Nichos repletos de cráneos; en el del altar, una figura con aureola
      light.on(light.BACK);
      for (const c of n.list) if (c !== n.x0) for (let y = n.foot - 7, r = 0; y > n.top; y -= 6, r++) for (let x = c - n.w + (r % 2) * 4 - 3; x < c + n.w; x += 8) {
        if (!this.inArch(c, x, y, -1) || !this.inArch(c, x + 6, y, -1) || hash(x, y, 9) < .06) continue;
        this.skull(p, x, y, firelight(x, y) * (.55 + (y - n.top) / (n.foot - n.top) * .5));
      }
      const c = n.x0, tall = Math.round((n.foot - n.top) * .72), head = n.foot - 6 - tall + Math.round(tall * .13);
      for (let a = 0; a < 360; a += 3) for (const [r, q] of [[tall * .19, 2], [tall * .19 + 1, 1]]) put(c + 1 + Math.cos(a / 57.3) * r, head + Math.sin(a / 57.3) * r, p.gold[q]);
      cathedral.mourner(c, n.foot - 6, tall, p, true); light.on(light.WALL); cathedral.plinth(c - n.w, n.w * 2 + 1, n.foot - 6, 7, p, .6);
      // Bóveda, con raíces que se han abierto paso
      for (let x = 0; x < W; x++) { const k = Math.min(...n.list.map(q => Math.abs(x - q))) / (n.w + 7), h = hy * .16 * (.35 + k * k * .8); for (let y = 0; y < h; y++) put(x, y, tone(p.stone, clamp(.1 + (y > h - 2 ? .35 : 0) + (noise(x / 5, y / 2, 12) - .5) * .16, 0, 1), x, y, .3)); }
      for (let i = 0; i < W / 26; i++) { let x = hash(i, 1, 60) * W; const h = hy * (.16 + hash(i, 2, 60) * .34); for (let y = 0; y < h; y++) { x += (hash(i, y >> 1, 61) - .5) * 1.4; put(x, y, '#1a1311'); if (y < h * .5) put(x + 1, y, '#35251d'); } }
      const gx = this.grate(); box(gx - 11, 0, 23, 5, p.stone[4]); box(gx - 9, 0, 19, 4, '#9fb4bc'); for (let i = -8; i < 10; i += 4) box(gx + i, 0, 1, 4, p.stone[0]);
      slabs(p);
      // Montones de huesos al pie de los muros
      for (const [x, y, k] of [[W * .03, gy + 15, 9], [W * .97, gy + 14, 9], [fx + 62, fy + 3, 6], [W * .19, gy + 7, 5]]) for (let i = 0; i < k; i++) {
        const X = Math.round(x + (hash(i, x, 3) - .5) * k * 5), Y = Math.round(y - 5 - Math.max(0, 5 - Math.abs(X - x) / 3)), lit = firelight(X, Y) * .8 + .1;
        light.stand(y);
        if (Math.abs(X - fx + 45) < 40 && X < fx) continue;
        if (i % 3 === 0) { line(X - 4, Y + 6, X + 6, Y + 3, tone(p.bone, .3 + lit * .6, X, Y, 0), 2); } else this.skull(p, X, Y, lit);
      }
      tallow(this.candles(), p);
      light.stand(gy + 4);
      for (const [x, y] of this.chains()) for (let j = 0; j < y; j++) if (j % 3) put(x + (j % 6 > 3 ? 1 : 0), j, '#3c363c');
    },
    live(p, t) {
      const { W } = size(), { gy, hy } = g, gx = this.grate();
      depth.on(light.WALL);
      for (let y = 5; y < gy + 14; y += 2) { const k = y / gy; dot(gx - 9 - k * k * 22 - k * 5, y, `rgba(150,180,195,${.075 * (1 - k * .5)})`, 19 + k * 9, 2); }
      for (let i = 0; i < 18; i++) { const k = (hash(i, 1, 18) + t * (.0008 + i % 4 * .0004)) % 1; dot(gx + (hash(i, 2, 18) - .5) * 24 - k * k * 22, 5 + k * gy, `rgba(190,210,220,${.15 + .3 * Math.abs(Math.sin(t * .05 + i))})`); }
      // Faroles que se mecen
      depth.stand(gy + 4);
      this.chains().forEach(([x, y], i) => { const q = Math.round(Math.sin(t * .05 + i * 2) * 1.4); glow(x + q, y + 4, 13, '255,150,70', .035 + hash(i, t >> 1) * .015); dot(x + q - 3, y, '#0c0a0e', 7, 9); dot(x + q - 2, y + 2, '#c8642a', 5, 5); dot(x + q - 1, y + 3, '#ffd080', 3, 3); dot(x + q, y + 2, '#2c2024', 1, 5); });
      // Brasas que se encienden en alguna cuenca
      const n = this.niches();
      depth.on(light.BACK);
      for (let i = 0; i < 5; i++) { const k = (t + i * 41) % 150, c = n.list[1 + i % (n.list.length - 1)], x = c - n.w + (i % 2) * 4 - 3 + 8 * (1 + i % 3), r = 1 + i % 2 * 2 + (i % 2 ? 0 : 1), y = n.foot - 7 - 6 * r; if (k > 30 || r % 2 !== i % 2 || !this.inArch(c, x, y, -1) || !this.inArch(c, x + 6, y, -1) || hash(x, y, 9) < .06) continue; const col = k < 3 || k > 27 ? '#6a2418' : '#ff7a3c'; dot(x + 2, y + 3, col); dot(x + 5, y + 3, col); }
      burn(this.candles(), t);
      for (let b = 0; b < 4; b++, depth.stand(gy + 5 + b * 7)) for (let x = 0; x < W; x += 3) { const q = noise((x + t * (.3 + b * .14) * (b % 2 ? -1 : 1)) / 21, b * 7, 15); if (q > .44) { const h = Math.round((q - .44) * 15); dot(x, gy + 5 + b * 7 - h / 2, `rgba(130,140,160,${.05 + (q - .44) * .18})`, 3, h); } }
    },
    ambient: '144,142,190',
    sun() { return { x: this.grate(), y: 2, r: 11, color: '150,185,215', power: .3, rays: [[-.28, 24, .15]] }; },
    lamps() { candlelight(this.candles()); for (const [x, y] of this.chains()) light.lamp(x, y + 4, 36, .6); },
  };

  /* ---------- Mago: cripta inundada, donde crecen cristales ---------- */
  const crypt = {
    palette: {
      stone: ['#080b10', '#10161c', '#1c262d', '#2d3b42', '#46575b', '#6b7d7a', '#9cab9d'], mist: ['#0a1016', '#101a22', '#182831', '#223a43', '#305058', '#45696e', '#648a89'],
      crystal: ['#143a4a', '#22677a', '#3d9ba6', '#83d2cd', '#dcfaf0'], grass: ['#0b0f14', '#141b21', '#202a30', '#313d41'],
      dirt: ['#10151a', '#1e242a', '#343535', '#56493e', '#84634a', '#b48858'], rock: ['#0c1116', '#1b242a', '#33413f', '#5e6b63'], gold: ['#3a2412', '#7a5020', '#b98434'], base: '#070a0e',
    },
    water() { return Math.round(g.gy - 17 * g.u); },
    // Arquerías que se pierden en la niebla: de lejos a cerca
    vaults() { const { W } = size(), { hy } = g, u = clamp(W / 380, .72, 1.1); return [[30 * u, .52, 4 * u, .62, .5], [52 * u, .3, 8 * u, .4, .3], [96 * u, .06, 15 * u, .17, .6]].map(([step, top, w, v, off]) => ({ step, top: hy * top, w, v, off })); },
    // layers: cuántas arquerías se pintan; only: nada más que la cercana, o null donde deja ver
    view(p, x, y, layers = 3, only = false) {
      const { W } = size(), c = W * .62, wy = this.water();
      let v = .5 + Math.max(0, 1 - Math.hypot((x - c) / (W * .3), (y - wy * .72) / (wy * .55))) * .55 + (fbm(x / 22, y / 9, 4) - .5) * .16, near = 0;
      for (const l of this.vaults().slice(0, layers)) {
        const q = ((x - c + l.step * 40.5) % l.step + l.step) % l.step - l.step / 2, r = l.step / 2 - l.w / 2, d = Math.abs(q), spring = l.top + r;
        const open = d < r && (y > spring || Math.hypot(d, spring - y) < r);
        if (open) continue;
        near = l.v; v = l.v * .62 + (noise(x / 4, y / 5, 6) - .5) * .12 + (d > r ? (q > 0 ? .05 : -.05) : 0);
        const ring = y < spring ? Math.hypot(d, spring - y) - r : 9;
        if (ring < 2 && d < r + 2 || d >= r && d < r + 1 && y > spring) v += .16; else if (y > spring - 2 && y < spring + 1) v += .12;
      }
      if (only && near !== .17) return null;
      return near === .17 || near === .4 ? tone(p.stone, clamp(v + (near === .17 ? .02 + firelight(x, y) * .34 : 0), 0, 1), x, y, .4) : tone(p.mist, clamp(v, 0, 1), x, y, .7);
    },
    clusters() { const { W } = size(), { gy, fx, fy } = g; return [[W * .045, gy + 13, 46], [W * .955, gy + 12, 56], [W * .245, gy + 2, 17], [W * .74, gy + 4, 25], [fx + 58, fy + 8, 13]].map(q => q.map(Math.round)); },
    shard(p, x, foot, h, w, lean) {
      if (!(lean > .02 || lean < 0)) light.caster(x, foot, w * 2, h);
      light.stand(foot);
      for (let j = 0; j < h; j++) { const half = w * Math.min(1, (h - j) / (w * 1.5)); for (let i = -Math.ceil(half); i <= half; i++) { const face = i < -half * .25 ? .78 : i < half * .4 ? .5 : .2; put(x + i + lean * j, foot - j, Math.abs(i) > half - 1 ? (i < 0 ? p.crystal[3] : p.crystal[0]) : tone(p.crystal, clamp(face - .2 + j / h * .22 + (noise(i / 3, j / 7, x) - .5) * .2, 0, 1), i, j, .35)); } }
    },
    paint(p) {
      const { W } = size(), { gy, fx, fy } = g, wy = this.water();
      light.on(light.FAR);
      for (let y = 0; y < wy + 2; y++) for (let x = 0; x < W; x++) put(x, y, this.view(p, x, y, 2));
      // Ahogado hasta la cintura: un gigante de piedra
      const sx = Math.round(W * .62), tall = Math.round(wy * .74); cathedral.mourner(sx, wy + Math.round(tall * .3), tall, { stone: p.mist.map((c, i) => blend(c, p.stone[Math.max(0, i - 1)], .55)) }, true);
      // Los pilares cercanos, delante del gigante
      light.on(light.WALL);
      for (let y = 0; y < wy + 2; y++) for (let x = 0; x < W; x++) { const c = Math.abs(x - sx) < tall * .24 && y > wy - tall * .7 ? null : this.view(p, x, y, 3, true); if (c) put(x, y, c); }
      light.on(light.FLOOR);
      for (let y = wy; y < gy + 9; y++) for (let x = 0; x < W; x++) { // el agua lo repite todo, más oscuro y roto
        const d = y - wy, rip = Math.round((noise(x / 9, y * .9, 6) - .5) * (2 + d * .35)), body = Math.abs(x + rip - sx) < tall * .2 && d < tall * .4;
        let c = blend(body ? p.stone[1] : this.view(p, clamp(x + rip, 0, W - 1), Math.max(0, wy - d * 2)), '#0a1a22', .34 + d * .008);
        if (noise(x / 8, y * 1.1, 16) > .74) c = blend(c, '#83b8b4', .3);
        put(x, y, c);
      }
      for (let x = 0; x < W; x++) if (hash(x >> 2, 3, 5) > .4) put(x, wy, p.mist[5]);
      slabs(p, x => gy + 3 + noise(x / 11, 2, 7) * 6);
      for (let i = 0; i < 9; i++) { const cx = W * hash(i, 5, 80), cy = gy + 13 + hash(i, 6, 80) * 22, r = 6 + hash(i, 7, 80) * 11; if (Math.abs(cx - fx) < 28) continue; light.on(light.FLOOR); for (let y = -2; y <= 2; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x / r, y / 2.4) < 1) put(cx + x, cy + y, y === -2 || Math.hypot(x / r, y / 2.4) > .85 ? '#3c5a5e' : '#13252d'); } // charcos
      light.on(light.PROP);
      for (const [x, y, rx, ry] of [[W * .02, gy + 17, 14, 9], [W * .98, gy + 17, 14, 10], [W * .74, gy + 7, 10, 5], [W * .245, gy + 5, 8, 4]]) rock(p, Math.round(x), Math.round(y), rx, ry);
      for (const [x, foot, h] of this.clusters()) { const w = Math.max(2.4, h * .1); for (const [dx, k, lean] of [[-1.9, .55, -.3], [2, .62, .28], [-.9, .78, -.12], [1, .86, .1], [0, 1, .02]]) this.shard(p, Math.round(x + dx * w), foot, Math.round(h * k), w * (.6 + k * .4), lean); }
    },
    live(p, t) {
      const { W } = size(), { gy } = g, wy = this.water(), c = W * .62;
      this.clusters().forEach(([x, foot, h], i) => { depth.stand(foot); const k = .5 + Math.sin(t * .08 + i * 1.9) * .5; glow(x, foot - h * .5, h * .75, '110,225,215', .014 + k * .022); const s = (t + i * 19) % 60; if (s < 8) { const y = foot - h * (.25 + s * .08); dot(x - 1, y, '#f4fffb', 3); dot(x, y - 1, '#f4fffb', 1, 3); } });
      depth.on(light.WALL);
      for (let i = 0; i < 26; i++) { const f = hash(i, 1, 30), x = (hash(i, 2, 30) * W + t * (.06 + f * .1)) % W; if ((t + i * 9) % 44 < 26) dot(x, wy + 2 + f * (gy - wy), 'rgba(140,205,200,.22)', 4 + f * 9); }
      // Gotas que caen de la bóveda y abren ondas
      [[.4, 70], [.76, 95], [.13, 83]].forEach(([f, every], i) => { const k = (t + i * 31) % every, x = Math.round(W * f), y = wy + 6 + i * 3; if (k < 12) dot(x, k / 12 * y, '#a8dcd8', 1, 3); else if (k < 28) { const r = (k - 12) * .9, a = .5 - (k - 12) * .03; dot(x - r, y, `rgba(170,225,220,${a})`, r * .7); dot(x + r * .4, y, `rgba(170,225,220,${a})`, r * .7); dot(x - r * .5, y - 1, `rgba(170,225,220,${a * .7})`, r); dot(x - r * .5, y + 1, `rgba(170,225,220,${a * .7})`, r); } });
      for (let i = 0; i < 20; i++) { const life = (t * (.24 + i % 3 * .1) + i * 17) % 110; dot(hash(i, 3, 22) * W + Math.sin(life * .07 + i) * 6, gy + 6 - life * (gy / 120), `rgba(150,230,222,${Math.sin(life / 110 * Math.PI) * .6})`); }
      for (let b = 0; b < 2; b++) for (let x = 0; x < W; x += 3) { const q = noise((x + t * (.2 + b * .1)) / 26, b * 7, 15); if (q > .45) dot(x, wy - 4 + b * 9, `rgba(150,190,190,${(q - .45) * .22})`, 3, 4); }
      depth.on(light.FAR);
      const eye = .5 + Math.sin(t * .04) * .5; glow(c + 2, wy * .4, 14, '130,230,220', .012 * eye);
    },
    ambient: '150,168,196',
    glow: '96,226,216',
    sun() { const { W } = size(); return { x: Math.round(W * .62), y: Math.round(this.water() * .36), r: 20, color: '120,200,205', power: .26, open: '200,240,245', rays: [[-.5, 20, .1], [.4, 20, .1]] }; },
    // Los cristales laten al mismo paso que su resplandor
    lamps() { this.clusters().forEach(([x, foot, h], i) => light.lamp(x, foot - h * .3, 18 + h * .9, .6, t => .55 + Math.round((.5 + Math.sin(t * .08 + i * 1.9) * .5) * 4) / 4 * .45)); },
  };

  /* ---------- Rey: salón del trono abierto al mar, con su flota hundida ---------- */
  const hall = {
    sunAt: .6,
    palette: {
      sky: ['#1a1420', '#281a26', '#3a222a', '#52302e', '#704234', '#925a3a', '#b47842', '#cf9a54', '#e2bb72', '#f0d898'],
      cloud: ['#2a1c26', '#4e2e30', '#a0663e'], orb: '#f8e4b0', halo: '#e0a858', sun: true,
      stone: ['#0e0b10', '#1c171c', '#2f272a', '#4a3c3a', '#6c5648', '#967658', '#c49c6c'], sea: ['#15141c', '#201c26', '#322a30', '#53403a', '#8e683e', '#dcae62'],
      gold: ['#3a2412', '#7a5020', '#c08c38'], blood: ['#2a0e14', '#4c1820', '#742828'], grass: ['#120f13', '#1f1a1d', '#2f2728', '#443734'],
      dirt: ['#19141a', '#2a2226', '#443534', '#6a4e40', '#987050', '#c89a62'], rock: ['#130f14', '#272024', '#453838', '#7a6050'], base: '#0c090d',
    },
    throne() { const { W } = size(), { gy } = g; return { x: Math.round(W * (W > 300 ? .845 : .88)), y: gy + 1 }; },
    broken(x, y) { // lo que queda en pie de los muros
      const { W } = size(), { hy } = g, k = x / W, edge = k < .5 ? smooth((k - .2) / .13) : smooth((.79 - k) / .1);
      return y > hy * -.1 + edge * hy * 2.2 + (Math.floor(noise(Math.floor(x / 5), 4, 9) * 5) - 2) * 7 * (edge > 0 ? 1 : 0);
    },
    drapes() { const { W } = size(), { hy } = g, q = this.throne(); return [[W * .115, hy * .14, 13, hy * .95], [q.x - 21, hy * .22, 10, hy * .9], [q.x + 12, hy * .22, 10, hy * .8]].map(a => a.map(Math.round)); },
    candles() { const { W } = size(), { gy } = g, q = this.throne(); return [[q.x - 24, gy + 5, 6], [q.x - 20, gy + 6, 4], [q.x + 20, gy + 5, 5], [W * .06, gy + 8, 6], [W * .06 + 5, gy + 9, 4], [W * .06 + 9, gy + 8, 3]].map(a => a.map(Math.round)); },
    wreck(p, x, y, s, lean) {
      const ink = '#17111a', edge = '#5a3a2e';
      for (let i = -13 * s; i <= 13 * s; i++) { const h = (5 - Math.abs(i / (13 * s)) ** 3 * 2) * s, Y = y + i * lean * .5; for (let j = 0; j < h; j++) if (Y - h + j < y + 1 && !(j > 1 && Math.round(i) % 5 === 0 && i > 3)) put(x + i, Y - h + j, j < 1 ? edge : ink); }
      for (const [m, h] of [[-6, 17], [2, 23], [8, 12]]) { const X = x + m * s, Y = y - 4 * s; line(X, Y, X + lean * h * s, Y - h * s, ink); for (let j = 4; j < h - 4; j++) { const w = (6 - Math.abs(j - h / 2) * .25) * s; for (let i = -w; i < w; i++) if (hash(Math.round(i / 2), j >> 1, m + 40) > .42) put(X + lean * j * s + i, Y - j * s, j % 6 ? '#4c3430' : ink); } }
    },
    paint(p) {
      const { W } = size(), { hy, gy, sunX, fx, fy } = g;
      light.on(light.FAR);
      sky(p);
      for (let y = hy + 3; y < gy + 8; y++) for (let x = 0; x < W; x++) { const f = (y - hy) / (gy - hy), path = Math.max(0, 1 - Math.abs(x - sunX) / (6 + f * 22)); put(x, y, tone(p.sea, clamp(.42 - f * .34 + path * .62 + (noise(x / (7 + f * 10), y * .85, 7) - .5) * .5, 0, 1), x, y, .4)); }
      const ship = clamp(W / 380, .75, 1.1); this.wreck(p, Math.round(W * .49), hy + 8, .62 * ship, .1); this.wreck(p, Math.round(W * .7), hy + 16, 1.15 * ship, -.28);
      for (const [x, y, rx, ry] of [[W * .4, hy + 14, 12, 6], [W * .76, hy + 20, 14, 7]]) rock({ rock: ['#120f16', '#1e1820', '#30262a', '#6a4a3a'] }, Math.round(x), Math.round(y), rx, ry);
      light.on(light.WALL);
      stonework(p, (x, y) => this.broken(x, y) && y < gy + 6, { base: .08, fire: .5, edge: (x, y) => !this.broken(x, y - 2) });
      // Pretil roto por el que se asoma al mar
      for (let x = 0; x < W; x++) if (hash(Math.floor(x / 23), 2, 3) > .22 || this.broken(x, gy - 20)) { const h = 7 + noise(x / 3, 1, 8) * 2; for (let y = gy - h; y < gy + 6; y++) put(x, y, tone(p.stone, clamp(y < gy - h + 2 ? .68 : .2 + firelight(x, y) * .4 + (noise(x / 3, y / 2, 4) - .5) * .2 - (x % 9 === 0 ? .15 : 0), 0, 1), x, y, .3)); }
      for (const [x, w, top] of [[W * .015, 13, 0], [W * .2, 12, 0], [W * .335, 10, hy * .86], [W * .74, 11, hy * .24], [W - 11, 13, 0]]) {
        const X = Math.round(x); cathedral.column(X, w, Math.round(top), gy + 9, p, X < fx ? 1 : -1); cathedral.plinth(X - 2, w + 4, gy + 5, 5, p, .5);
        if (!top) { cathedral.plinth(X - 2, w + 4, Math.round(hy * .16), 3, p, .6); } else for (let i = 0; i < w; i++) for (let j = 0; j < noise(i / 2, X, 3) * 7; j++) put(X + i, top - j, p.stone[j > 3 ? 4 : 3]);
      }
      slabs(p);
      // Alfombra real, desgarrada, hasta el trono
      const q = this.throne();
      light.on(light.FLOOR);
      for (let i = 0; i <= 200; i++) { const k = i / 200, X = fx + 20 + (q.x - fx - 20) * k, Y = fy + 11 + (q.y + 7 - fy - 11) * k, h = 9 - k * 3; for (let j = -h; j <= h; j++) if (fbm(X / 5, (Y + j) / 3, 45) < .6) put(X + j * .7, Y + j, tone(Math.abs(j) > h - 2 ? ['#2c1c12', '#5a3c1e', '#8e6530', '#b98434'] : ['#1c0a0e', '#380f16', '#5a1a1e', '#82302a'], clamp(.12 + firelight(X, Y, .4) * .9 + (noise(X / 3, Y / 2, 4) - .5) * .2, 0, 1), X, Y + j, .4)); }
      light.on(light.PROP); light.stand(q.y + 4);
      for (let i = 0; i < 3; i++) cathedral.plinth(q.x - 17 - i * 4, 35 + i * 8, q.y - 4 + i * 4, 4, p, .72);
      // Trono vacío de respaldo alto y redondeado
      const th = Math.round(clamp(hy * .72, 40, 58)), foot = q.y - 4;
      for (let y = 0; y < th; y++) for (let x = -11; x <= 11; x++) { const r = 11, d = y < r ? Math.hypot(x, r - y) : Math.abs(x); if (d > r + .4) continue; const rim = d > r - 2.6; put(q.x + x, foot - th + y, rim ? tone([p.stone[1], p.gold[0], p.gold[1], p.gold[2]], clamp(.5 - x / 22 + (y % 7 === 0 ? -.3 : 0), 0, 1), x, y, .3) : hash(x >> 1, y >> 1, 6) < .07 ? '#0e0a0c' : tone(['#16090d', ...p.blood], clamp(.45 - x / 24 - y / th * .3 + (noise(x / 3, y / 5, 5) - .5) * .4, 0, 1), x, y, .4)); }
      box(q.x - 13, foot - 17, 27, 5, p.blood[1]); box(q.x - 13, foot - 17, 27, 1, p.blood[2]); box(q.x - 13, foot - 12, 27, 12, p.stone[2]); box(q.x - 13, foot - 12, 27, 1, p.gold[1]);
      for (const x of [-15, 12]) { box(q.x + x, foot - 25, 4, 25, p.stone[x < 0 ? 4 : 2]); box(q.x + x - 1, foot - 27, 6, 3, p.gold[x < 0 ? 2 : 1]); }
      for (const [x, y, rx, ry] of [[W * .33, gy + 8, 10, 6], [W * .02, gy + 20, 13, 9], [fx + 52, fy - 2, 9, 5], [W * .99, gy + 22, 12, 9]]) rock(p, Math.round(x), Math.round(y), rx, ry);
      cathedral.greatsword(Math.round(fx + 70), fy + 6, 34, .12, p, true);
      tallow(this.candles(), p);
      light.on(light.WALL);
      for (const [x, y, w] of this.drapes()) box(x - 2, y - 2, w + 4, 2, p.gold[1]);
    },
    live(p, t) {
      const { W, H } = size(), { hy, gy, sunX } = g;
      depth.on(light.FAR);
      for (let i = 0; i < 24; i++) { const f = hash(i, 1, 30), y = hy + 7 + f * (gy - hy - 18), x = W * .36 + (hash(i, 2, 30) * W * .4 + t * (.12 + f * .2)) % (W * .4); if (!this.broken(x, y) && (t + i * 7) % 30 < 18) dot(x, y, 'rgba(230,180,110,.28)', 3 + f * 6); }
      for (let i = 0; i < 7; i++) if ((t + i * 4) % 12 < 7) { const f = hash(i, 3, 30); dot(sunX - 6 - f * 6 + hash(i, t >> 3, 31) * (12 + f * 12), hy + 5 + f * (gy - hy - 18), '#f0d898', 3 + f * 4); }
      depth.on(light.WALL);
      for (const [x, y, w, h] of this.drapes()) banner(x, y, w, h, [p.blood[0], p.blood[1], p.gold[0]], t * .8, .6);
      depth.on(light.FAR);
      for (let i = 0; i < 3; i++) { const x = W * .3 + (hash(i, 5, 30) * W * .5 + t * (.3 + i * .11)) % (W * .5), y = hy * (.3 + i * .16) + Math.sin(t * .06 + i * 2) * 5; if (!this.broken(x, y)) bird(x, y, 3 + i % 2, '#140e14', Math.sin(t * .4 + i * 2) * (Math.sin(t * .05 + i) > 0 ? 1 : .2)); }
      burn(this.candles(), t);
      depth.stand(H);
      for (let i = 0; i < W * H / 1100; i++) { const x = (hash(i, 1, 70) * W + t * (.35 + i % 3 * .16) + Math.sin(t * .05 + i) * 6) % W, y = (hash(i, 2, 70) * H + H * 9 - t * (i % 7 ? -.24 : .3)) % H; dot(x, y, i % 7 ? ['#5c4a44', '#80685a', '#3e3236'][i % 3] : '#e0863a'); }
    },
    ambient: '172,150,176',
    sun() { return { x: g.sunX, y: g.hy - 3, r: 12, color: '255,196,110', power: .5, open: '255,240,215', rays: [] }; },
    lamps() { candlelight(this.candles()); },
  };

  /* ---------- Llama: procesión de velas al anochecer, camino de una ermita andina ---------- */
  const procession = {
    sunAt: .5,
    palette: {
      sky: ['#1c2036', '#292a46', '#3d3654', '#57435e', '#775262', '#9a6660', '#bd805c', '#dba062', '#edc37c', '#f7dea2'],
      cloud: ['#3a344e', '#7c5660', '#d0936a'], orb: '#fbebb8', halo: '#eeb868', sun: true,
      mountain: ['#20223a', '#2d2d46', '#433e56', '#6c5a64'], snow: ['#4c5070', '#78748a', '#b4a09c', '#f0d4b0'],
      leaf: ['#12151a', '#1c2322', '#2c332a', '#474a34'], bark: ['#160f10', '#2c1e1a', '#4a3226', '#74513a'], stone: ['#110e13', '#211c21', '#38302f', '#564841', '#7a6452', '#a68662', '#d4ac78'],
      grass: ['#14151a', '#22241f', '#3a3826', '#665a34'], dirt: ['#1e191d', '#352a28', '#584236', '#846246', '#b48a58', '#deb676'],
      rock: ['#151217', '#2a2528', '#4c4240', '#86705c'], gold: ['#3a2412', '#7a5020', '#c08c38'], base: '#0d0b10',
    },
    peaks() { const { W } = size(), { hy } = g; return [[.14, .7, .3], [.84, .84, .34], [.62, .42, .22], [.36, .4, .2], [1.02, .56, .2]].map(([x, h, w]) => ({ x: W * x, h: hy * h, w: Math.max(34, W * w) })); },
    slope(x) { const { W } = size(), { hy, gy, u } = g; return gy + 4 - (gy - hy + 6 * u) * Math.max(smooth((W * .42 - x) / (W * .42)), smooth((x - W * .6) / (W * .28))); },
    chapel() { const { W } = size(), s = clamp(W / 380, .72, 1.1), x = Math.round(W * .84); return { x, y: Math.round(this.slope(x)) + 5, s }; },
    // El camino zigzaguea ladera arriba hasta la ermita
    path() { const { W } = size(), { gy } = g, c = this.chapel(), a = [[W * .62, gy + 4], [W * .74, gy - 4], [W * .95, (gy + c.y) / 2 + 4], [W * .76, (gy + c.y) / 2 - 4], [c.x, c.y + 2]], list = []; for (let i = 1; i < a.length; i++) for (let k = 0; k < 7; k++) list.push([a[i - 1][0] + (a[i][0] - a[i - 1][0]) * k / 7, a[i - 1][1] + (a[i][1] - a[i - 1][1]) * k / 7]); return list; },
    wallTop(x) { const { W } = size(), { gy } = g; return x < W * .31 ? gy - 9 - (x < W * .2 ? 8 : 0) - noise(x / 6, 3, 5) * 4 : 1e4; },
    candles() { const { W } = size(), { gy, fx, fy } = g, l = []; for (const [x, y, n] of [[W * .03, gy + 10, 5], [W * .2, gy + 7, 4], [fx + 44, fy + 7, 4], [W * .88, gy + 13, 5]]) for (let i = 0; i < n; i++) l.push([Math.round(x + i * 4), Math.round(y + hash(i, x) * 4), 3 + Math.floor(hash(i, x, 5) * 5)]); return l; },
    line() { const { W } = size(), { hy, gy } = g; return { x0: Math.round(W * .06), y0: Math.round(hy * .42), x1: Math.round(W * .955), y1: Math.round(hy * .5), foot: gy + 13 }; },
    paint(p) {
      const { W } = size(), { hy, gy, fx, fy } = g;
      light.on(light.FAR);
      sky(p);
      const peaks = this.peaks();
      for (let x = 0; x < W; x++) {
        let top = 1e4, k = peaks[0];
        for (const q of peaks) { const y = hy + 12 - q.h * Math.pow(Math.max(0, 1 - Math.abs(x - q.x) / q.w), .9); if (y < top) { top = y; k = q; } }
        top += (fbm(x / 6, 2, 21) - .5) * 8;
        const lit = Math.sign(g.sunX - k.x) === Math.sign(x - k.x), dir = x < k.x ? 1 : -1;
        for (let y = Math.floor(top); y < gy + 4; y++) {
          const d = y - top, crease = noise((x + dir * d * .7) / 5, d / 15, 30), v = .42 + (lit ? .24 : -.2) * Math.max(0, 1 - d / (hy * .42)) + (crease - .5) * .8, line2 = hy + 8 - k.h * .56 + (noise(x / 4, 3, 31) - .5) * 20 - (crease - .5) * 18;
          put(x, y, y < line2 ? tone(p.snow, clamp(v + .1, 0, 1), x, y, .5) : tone(p.mountain, clamp(v - d / (hy * 2), 0, 1), x, y, .7));
        }
      }
      light.on(light.MID);
      for (let x = 0; x < W; x++) { const top = this.slope(x) + (noise(x / 13, 4, 6) - .5) * 5, tread = 10 * Math.max(.7, g.u); for (let y = Math.floor(top); y < gy + 8; y++) { const level = y + Math.sin(x / 17) * 2 - Math.abs(x - W / 2) * .05, f = ((level % tread) + tread) % tread; put(x, y, f < 2 ? tone(p.rock, .3 + hash(x >> 2, Math.floor(level / tread), 4) * .4, x, y, .3) : tone(p.leaf, clamp(.36 + (noise(x / 5, y / 3, 5) - .5) * .6 + (y - top < 2 ? .4 : 0), 0, 1), x, y, .5)); } }
      const path = this.path(); for (let i = 1; i < path.length; i++) line(...path[i - 1], ...path[i], '#5c4a3e', 2);
      // Ermita de adobe con espadaña
      const { x: cx, y: cy, s } = this.chapel(), nave = Math.round(34 * s), h = Math.round(19 * s), bw = Math.round(17 * s), bh = Math.round(39 * s);
      const adobe = (x, y, w, H) => { for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) put(x + i, y - j, tone(p.stone, clamp(.62 - i / w * .34 + (noise((x + i) / 4, (y - j) / 4, 5) - .5) * .5 - (hash((x + i) >> 2, j >> 1, 8) < .08 ? .3 : 0), 0, 1), i, j, .4)); };
      adobe(cx, cy, nave, h); for (let j = 0; j < 8 * s; j++) for (let i = -2; i < nave + 3 - j; i++) if (hash(i >> 2, j >> 1, 9) > .1) put(cx + i, cy - h - j, j % 2 ? '#3e261e' : '#6a3e2a');
      adobe(cx - bw + 3, cy, bw, bh); for (let j = 0; j < bw / 2; j++) box(cx - bw + 3 + j, cy - bh - j * .8, bw - j * 2, 1, p.stone[j % 3 ? 4 : 5]);
      const mx = cx - Math.round(bw / 2) + 3; box(mx - 1, cy - bh - bw * .4 - 6, 2, 7, p.stone[2]); box(mx - 3, cy - bh - bw * .4 - 5, 6, 2, p.stone[2]);
      box(mx - 3, cy - 9 * s, 6, 9 * s + 1, '#1a0f0e'); box(mx - 2, cy - 8 * s, 4, 8 * s, '#e09a48'); box(mx - 1, cy - 6 * s, 2, 6 * s, '#f8d488');
      for (const [i, y] of [[-4, .66], [2, .66], [-1, .9]]) box(mx + i, cy - bh * y, 4, 7 * s, '#15131f');
      ground(p);
      // Muro inca de piedras encajadas
      light.on(light.WALL);
      for (let x = 0; x < W * .31; x++) for (let y = Math.floor(this.wallTop(x)); y < gy + 8; y++) {
        const row = Math.floor((gy + 8 - y + Math.sin(x / 9) * 1.5) / 8), c = x + row * 7 + Math.sin(row * 3) * 4, col = Math.floor(c / 12), fx2 = ((c % 12) + 12) % 12, fy2 = ((gy + 8 - y + Math.sin(x / 9) * 1.5) % 8 + 8) % 8, joint = fx2 < 1 || fy2 < 1;
        put(x, y, tone(p.stone, clamp(joint ? .04 : .3 + hash(col, row, 5) * .16 + (fy2 > 6 ? .18 : 0) + firelight(x, y) * .4 + (noise(x / 3, y / 3, 6) - .5) * .25, 0, 1), x, y, .3));
      }
      light.on(light.PROP);
      for (let i = 0; i < 11; i++) { const x = Math.round(W * hash(i, 1, 44)), y = Math.round(gy + 9 + hash(i, 2, 44) * 14); if (Math.abs(x - fx + 22) < 66) continue; light.stand(y); for (let k = -5; k <= 5; k++) line(x + k * .4, y, x + k * 1.3, y - 10 + Math.abs(k), p.grass[k % 2 ? 3 : 2]); }
      const ax = Math.round(fx + 66); [[9, 5], [7, 4], [5, 4], [3, 3]].reduce((y, [rx, ry]) => { rock(p, ax, y, rx, ry, Math.round(fy + 3)); return y - ry; }, Math.round(fy + 3));
      const l = this.line(); light.stand(l.foot); for (const [x, y] of [[l.x0, l.y0], [l.x1, l.y1]]) framed(x - 1, y - 2, 2, l.foot - y + 2, p.bark[2], p.bark[0]);
      edges(p, false); tallow(this.candles(), p);
    },
    live(p, t) {
      const { hy } = g, { W } = size(), { x0, y0, x1, y1 } = this.line(), path = this.path(), c = this.chapel();
      depth.on(light.WALL);
      // Los fieles suben despacio, cada uno con su vela
      for (let i = 0; i < 20; i++) { const k = (i / 20 + t * .0006) % 1 * (path.length - 1), a = path[Math.floor(k)], b = path[Math.min(path.length - 1, Math.floor(k) + 1)], f = k % 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; dot(x, y - 4, '#0f0c12', 2, 5); glow(x + 1, y - 5, 3, '255,180,90', .1); dot(x + 1, y - 5, hash(i, t >> 2) > .3 ? '#ffd98a' : '#f0a050'); }
      glow(c.x - 6 * c.s, c.y - 5, 12, '255,170,80', .05);
      const bell = Math.round(Math.sin(t * .13) * 1.4); for (const i of [-4, 2]) { const x = c.x - Math.round(17 * c.s / 2) + 4 + i, y = c.y - 39 * c.s * .66; dot(x + bell * .5, y + 1, p.gold[2], 2, 3); dot(x - 1 + bell, y + 4, p.gold[1], 4); }
      depth.on(light.FAR);
      const a = t * .025, cx = W * .5 + Math.cos(a) * W * .22, cy = hy * .22 + Math.sin(a * 2) * hy * .08, tilt = Math.sin(t * .11) > .75 ? Math.sin(t * .9) : .35;
      bird(cx, cy, 7, '#14121c', tilt); dot(cx - 4, cy + 1 - Math.round(tilt * 2), '#14121c', 9);
      // Banderines gastados, entre los dos postes
      depth.stand(this.line().foot);
      const COLORS = ['#8c2c30', '#a87c34', '#3c5e46', '#34506c', '#6c3a58', '#a05a34'], n = Math.round((x1 - x0) / 10), sag = hy * .3 + Math.sin(t * .07) * 1.2, at = f => y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * sag;
      for (let x = x0; x <= x1; x++) dot(x, at((x - x0) / (x1 - x0)), '#231a1c');
      for (let i = 0; i < n; i++) { if (hash(i, 7, 7) < .12) continue; const f = (i + .5) / n, x = x0 + (x1 - x0) * f, y = at(f) + 1, sway = Math.sin(t * .2 + i * .8) * 1.4; for (let j = 0; j < 8; j++) for (let q = 0; q < 6; q++) if (j < 5 || hash(q, j, i) > .45) dot(x - 3 + q + sway * j / 8, y + j, q === 0 ? '#231a1c' : COLORS[i % 6]); }
      burn(this.candles(), t, false, undefined, true);
      for (let i = 0; i < 14; i++) { const life = (t * (.2 + i % 3 * .08) + i * 17) % 100; dot(hash(i, 3, 22) * W + Math.sin(life * .07 + i) * 8, g.gy + 14 - life, `rgba(255,205,120,${Math.sin(life / 100 * Math.PI) * .55})`); }
    },
    ambient: '172,164,200',
    dry: true,
    sun() { return { x: g.sunX, y: g.hy - 3, r: 12, color: '255,196,110', power: .5, open: '255,240,215', rays: [] }; },
    lamps() { candlelight(this.candles()); },
  };

  return { lector: scriptorium, caballero: cathedral, esqueleto: ossuary, mago: crypt, rey: hall, llama: procession };
}

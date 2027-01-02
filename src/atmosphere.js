/* La atmósfera de la escena, al estilo HD-2D: sobre los píxeles nítidos, luz y resplandor suaves, rayos de luz
   y un primer plano de piedras desenfocadas que enmarca la escena y sigue por detrás del cuadro de texto.
   Son cuatro lienzos encima del de la escena: el muro de abajo, la luz (multiplica), el brillo (suma) y el primer plano. */
import { MARGIN } from './depth.js';

const NEAR = 15; // píxeles que se mueve el primer plano con la cámara en un extremo
const WARM = '255,128,48';

export function createAtmosphere({ element, hash, g, light, depth }) {
  const layer = name => {
    const canvas = document.createElement('canvas');
    canvas.className = 'air ' + name;
    element.append(canvas);
    return canvas.getContext('2d');
  };
  const under = layer('under'), shade = layer('shade'), shine = layer('shine'), near = layer('near');
  let V = 0, H = 0, full = 0, scale = 1, place = null;

  const size = (c, w, h, x = 0, y = 0) => {
    c.canvas.width = w; c.canvas.height = h;
    Object.assign(c.canvas.style, { width: w * scale + 'px', height: h * scale + 'px', left: x * scale + 'px', top: y * scale + 'px' });
  };
  // Mancha de luz redonda; flat la aplasta contra el suelo
  function pool(c, x, y, r, color, alpha, flat = 1) {
    if (alpha <= 0 || r <= 0) return;
    c.save();
    c.translate(x, y); c.scale(1, flat);
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, r);
    fill.addColorStop(0, `rgba(${color},${alpha})`);
    fill.addColorStop(.25, `rgba(${color},${alpha * .62})`);
    fill.addColorStop(.55, `rgba(${color},${alpha * .2})`);
    fill.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = fill;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }

  /* ---------- Lo que no cambia ---------- */
  const rect = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // Bajo el borde del suelo, el muro que lo sostiene, hundiéndose en la sombra
  function footing(p) {
    const ramp = p.stone || p.rock, w = V + MARGIN * 2, h = full - H;
    if (h <= 0) return;
    rect(under, 0, 0, w, h, ramp[0]);
    for (let y = 0, row = 0; y < h; y += 9, row++) for (let x = -(row % 2) * 9; x < w; x += 18) {
      const k = hash(x, row, 61);
      rect(under, x + 1, y + 1, 17, 8, k > .55 ? ramp[1] : ramp[0]);
      if (k > .7) rect(under, x + 1, y + 1, 17, 1, ramp[2]);
    }
    const fade = under.createLinearGradient(0, 0, 0, Math.max(40, h));
    fade.addColorStop(0, 'rgba(6,6,16,.25)'); fade.addColorStop(1, 'rgba(6,6,16,.85)');
    under.fillStyle = fade; under.fillRect(0, 0, w, h);
  }

  // Un bloque del primer plano, con el canto que mira al fuego encendido
  function block(x, y, w, h, ramp, warm, left) {
    rect(near, x, y, w, h, ramp[2]);
    rect(near, x, y + h * .55, w, h * .45, ramp[1]);
    rect(near, x, y, w, 2, ramp[3]);
    rect(near, x, y + h - 1, w, 1, ramp[0]);
    near.globalAlpha = warm;
    rect(near, left ? x + w - 3 : x, y, 3, h * .8, '#c07a4a');
    rect(near, left ? x + w * .4 : x, y, w * .6, 2, '#96664c');
    near.globalAlpha = 1;
  }
  // Columnas de sillares grandes, cada una de [ancho, altura a la que llega]
  function pile(ramp, left, columns) {
    const W = near.canvas.width, edge = NEAR + 4;
    for (const [n, [reach, top]] of columns.entries()) {
      for (let y = full + 8, i = 0; y > full * top + 6; i++) {
        const h = Math.min(y - full * top, 19 + hash(i, n, 71) * 8), cap = y - h <= full * top + 6, w = edge + reach + (cap ? 3 : (hash(i, n, 72) - .6) * 6);
        y -= h;
        const warm = Math.max(0, .42 - Math.abs(y + h / 2 - g.fy) / (full * .45));
        // Cada hilada, partida en uno o dos bloques
        const split = w * (.35 + hash(i, n, 73) * .25), x = left ? 0 : W - w;
        block(x, y, w, h, ramp, warm, left);
        rect(near, left ? split : W - split, y + 2, 1, h - 2, ramp[0]);
      }
    }
  }

  return {
    resize(w, h, whole, zoom) {
      V = w; H = h; full = whole; scale = zoom;
      size(under, V + MARGIN * 2, Math.max(1, full - H), -MARGIN, H);
      size(shade, V, full); size(shine, V, full);
      size(near, V + NEAR * 2 + 8, full + 8, -NEAR - 4, 0);
      near.canvas.style.filter = `blur(${(scale * 1.15).toFixed(1)}px)`;
    },
    dress(next, p) {
      place = next;
      footing(p);
      near.clearRect(0, 0, near.canvas.width, near.canvas.height);
      const ramp = (place.near || p.stone || p.rock).slice(0, 4);
      // A los lados solo si caben sin tapar al personaje; abajo, siempre
      const room = Math.min(V * .1, g.fx - MARGIN - 104);
      const low = H / full < .8 ? H / full : .93;
      const sides = room > 9 ? [[room * .72, .44], [room, low * .9]] : [], other = room > 9 ? [[room * .55, low * .9], [room * .95, low * 1.02]] : [];
      if (full - H > 24) { sides.push([V * .125, low + .1], [V * .17, .95]); other.push([V * .12, low + .16], [V * .16, .93]); }
      pile(ramp, true, sides); pile(ramp, false, other);
    },

    /* ---------- En cada paso ---------- */
    frame(t, camera, boost) {
      const beat = Math.floor(t / 2), live = 1 + (hash(beat, 1, 95) - .5) * .1, { fx, fy, gy } = g, X = fx - MARGIN;
      under.canvas.style.transform = `translateX(${Math.round(-camera * 7) * scale}px)`;
      near.canvas.style.transform = `translateX(${(-camera * NEAR * scale).toFixed(1)}px)`;

      // Luz: el ambiente frío, y cada llama que lo aparta
      shade.globalCompositeOperation = 'source-over';
      shade.fillStyle = `rgb(${place.ambient})`;
      shade.fillRect(0, 0, V, full);
      shade.globalCompositeOperation = 'lighter';
      const reach = Math.min(V * .62, 185) * (1 + boost * .25);
      pool(shade, X, fy - 14, reach, '255,206,160', 1.0 * live);
      pool(shade, X, fy + 2, reach * .8, '255,200,150', .6 * live, .3);
      shine.clearRect(0, 0, V, full);
      shine.globalCompositeOperation = 'source-over';
      shine.fillStyle = `rgb(${place.haze || '12,14,34'})`; // las sombras tiran a azul, nunca a negro
      shine.fillRect(0, 0, V, full);
      shine.globalCompositeOperation = 'lighter';
      pool(shine, X, fy - 12, 92 * (1 + boost * .4), '255,98,30', .36 * live);
      pool(shine, X, fy - 10, 34 * (1 + boost * .4), '255,130,50', .2 * live);
      pool(shine, X, fy + 7, 74, '255,128,44', .42 * live, .2);

      light.lamps.forEach((l, n) => {
        const k = l.pulse ? l.pulse(t) : .9 + hash(n, beat, 94) * .2, color = place.glow || WARM, x = l.x - MARGIN + depth.foot(l.y), r = l.r * (.8 + l.power * .5);
        pool(shade, x, l.y, r * 1.7, place.glow || '255,188,130', .9 * k);
        pool(shine, x, l.y, r * 1.05, color, .26 * k);
        pool(shine, x, l.y, r * .36, place.glow || '255,160,76', .34 * k);
      });

      // Lo que entra de fuera: el resplandor del astro y sus rayos, que se ensanchan al caer
      depth.on(light.FAR);
      const sun = place.sun(), x = sun.x - MARGIN + depth.slide;
      pool(shade, x, sun.y, sun.r * 5, sun.open || '235,235,255', .85);
      pool(shine, x, sun.y, sun.r * 3.4, sun.color, sun.power ?? .4);
      for (const [lean, width, alpha] of sun.rays || []) {
        const down = gy + 12 - sun.y, drift = alpha * (.85 + Math.sin(t * .03 + lean * 5) * .15), fill = shine.createLinearGradient(x, sun.y, x + lean * down, sun.y + down);
        fill.addColorStop(0, `rgba(${sun.beam || sun.color},0)`); fill.addColorStop(.22, `rgba(${sun.beam || sun.color},${drift})`); fill.addColorStop(1, `rgba(${sun.beam || sun.color},0)`);
        shine.fillStyle = fill;
        // Tres franjas, una dentro de otra, para que el borde sea suave
        for (const q of [1, .7, .4]) {
          const a = sun.r * .5 * q, b = width * q, end = x + lean * down;
          shine.beginPath(); shine.moveTo(x + lean * sun.r - a, sun.y); shine.lineTo(x + lean * sun.r + a, sun.y); shine.lineTo(end + b, sun.y + down); shine.lineTo(end - b, sun.y + down); shine.fill();
        }
      }
      if (sun.dark) { // un eclipse: el disco sigue negro
        shine.globalCompositeOperation = 'destination-out';
        shine.fillStyle = '#000';
        shine.beginPath(); shine.arc(x, sun.y, sun.r, 0, 7); shine.fill();
        shine.globalCompositeOperation = 'lighter';
      }
    },
  };
}

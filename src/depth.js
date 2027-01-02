/* La profundidad de la escena (2.5D): cada lugar se pinta en capas y aquí se montan, movidas según lo lejos que están.
   La cámara gira alrededor de la hoguera, que no se mueve: lo de detrás va hacia un lado y lo de delante hacia el otro.
   Todo se desplaza en píxeles enteros. */
export const LEDGE = 13;                  // filas del borde de piedra en que termina el suelo
export const MARGIN = 10;                 // lo que se pinta de más a cada lado para que nunca asome el borde
const REACH = { far: 10, back: 7.5, wall: 5 }; // píxeles que se mueve cada plano con la cámara en un extremo
const JAMB = .42;                         // tono del canto de los muros, respecto a su cara

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dim = c => (255 << 24 | (c >> 16 & 255) * JAMB << 16 | (c >> 8 & 255) * JAMB << 8 | (c & 255) * JAMB) >>> 0;

export function createDepth(light, g) {
  let camera = 0, slide = 0; // camera: de -1 a 1 · slide: lo que se mueve lo que se dibuje ahora en cada paso
  const of = reach => Math.round(camera * reach);
  // El suelo es un plano en fuga: cada fila, a su distancia. Por encima de su borde sigue alejándose (el agua de la cripta)
  const row = y => of(clamp(REACH.wall * (g.fy - y) / (g.fy - g.gy), -MARGIN, REACH.far));
  const foot = y => row(Math.max(y, g.gy));

  return {
    look(next) { camera = clamp(next, -1, 1); slide = 0; },
    get slide() { return slide; },
    foot,
    // A qué plano pertenece lo que se dibuje en vivo a partir de ahora; stand: lo que se apoya en el suelo en esa fila
    on(plane) { slide = of(plane === light.FAR ? REACH.far : plane === light.BACK ? REACH.back : plane === light.WALL ? REACH.wall : 0); },
    stand(y) { slide = foot(y); },

    compose(image, W, H) {
      const out = new Uint32Array(image.data.buffer), { sheet, props } = light, N = W * H, V = W - MARGIN * 2;
      const far = of(REACH.far), back = of(REACH.back), wall = of(REACH.wall), deep = Math.abs(back - wall), side = Math.sign(camera);
      for (let y = 0, o = 0; y < H; y++) {
        const line = y * W, floor = line + N * 3 - row(y);
        for (let v = 0; v < V; v++, o++) {
          const x = v + MARGIN;
          let c = sheet[floor + x];
          if (!c) {
            const i = N * 2 + line + x - wall;
            c = sheet[i];
            // Por un hueco se ve primero el canto del muro y, pasado su grosor, lo que hay detrás
            for (let k = 1; !c && k <= deep; k++) if (light.solid(i - k * side)) c = dim(sheet[i - k * side]);
            c ||= sheet[N + line + x - back] || sheet[line + x - far];
          }
          out[o] = c;
        }
      }
      // Los objetos, del más lejano al más cercano
      let y0 = NaN, move = 0;
      for (const { i, y } of props) {
        if (y !== y0) { y0 = y; move = foot(y); }
        const p = i - N * 4, v = p % W - MARGIN + move;
        if (v >= 0 && v < V) out[Math.floor(p / W) * V + v] = sheet[i];
      }
    },
  };
}

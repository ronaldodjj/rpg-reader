/* Las animaciones de cada personaje: cuántos pasos dura cada una y cómo se repite. build.js las pinta en las hojas.
   Lo que se repite (vapor, parpadeo, respiración…) cabe en LOOP pasos, para que los bucles cierren sin saltos. */
import { CHARACTERS } from './characters.js';
import { SPLASH } from './llama.js';

export const LOOP = 72;
const LANDS = 18;             // la rama cae en el fuego

// cuadros: duración en pasos · azar: gesto que hace solo · bucle: paso al que vuelve al terminar
// llamarada: aviva la hoguera en ese paso, con esa fuerza
const COMMON = {
  leer: { cuadros: LOOP, bucle: 0 },
  pagina: { cuadros: 7 },
  celebrar: { cuadros: 26 },
  objeto: { cuadros: 40, azar: true },
  fuego: { cuadros: 34, azar: true, llamarada: { cuadro: LANDS, fuerza: 1 } },
  estirar: { cuadros: 30, azar: true },
  despertar: { cuadros: 10 },
  dormir: { cuadros: LOOP * 2, bucle: LOOP },
};

export function animationsOf(name) {
  const extras = Object.entries(CHARACTERS[name].extras || {}).map(([extra, cuadros]) =>
    [extra, { cuadros, azar: true, ...(extra === 'escupir' && { llamarada: { cuadro: SPLASH, fuerza: .5 } }) }]);
  return { ...COMMON, ...Object.fromEntries(extras) };
}

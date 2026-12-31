/* Los personajes, en el orden de los retratos. Cada uno está en su archivo:
   un dibujo que pinta una postura y las poses que dicen qué postura toca en cada paso. */
import { esqueleto } from './esqueleto.js';
import { knight } from './knight.js';
import { lector } from './lector.js';
import { llama } from './llama.js';
import { mago } from './mago.js';
import { rey } from './rey.js';

export const CHARACTERS = { lector, caballero: knight, esqueleto, mago, rey, llama };

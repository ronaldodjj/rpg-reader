# RPG Reader

Lee tus libros EPUB frase a frase, como los diálogos de un RPG pixel art, junto a una hoguera y en compañía de un personaje que lee contigo.

**[Abrir RPG Reader](https://ronaldodjj.github.io/rpg-reader/)**

![Una frase del Quijote en el cuadro de diálogo, con el lector junto a la hoguera en su biblioteca](docs/lectura.png)

## Qué hace

- **Lectura por frases**, con efecto de máquina de escribir, avance automático, índice de capítulos y barra de progreso. Recuerda por dónde ibas en cada libro.
- **Seis personajes**, cada uno con sus gestos y su propio lugar animado.
- **Música original** que cambia con los capítulos, crepitar de la hoguera y sonido al escribir. Todo se puede apagar.
- **Ilustraciones** del libro, con ampliación.
- **Fondos propios:** usa tus imágenes, una fija o una distinta por capítulo.
- **Se instala como aplicación** y funciona sin conexión.

## Personajes

El fondo cambia al cambiar de personaje, en **Ajustes → Personaje**.

![Los seis personajes, cada uno en su lugar](docs/personajes.png)

| Personaje | Lleva | Lugar |
| --- | --- | --- |
| Lector de la capucha | Libro y taza | Biblioteca antigua; por el ventanal se ve el cielo de cada capítulo |
| Caballero errante | Pergamino y espada | Fortaleza en ruinas bajo un eclipse |
| Osario, guerrero esqueleto | Pergamino y espada | Cementerio con luna rojiza |
| Mago del cristal | Grimorio y bastón | Cueva de cristales con un lago subterráneo |
| Rey cartógrafo | Mapa y cofre | Campamento real junto al mar |
| Llama del lazo rojo | Librito tejido y mate | Altiplano andino |

Pasan página contigo, celebran cada capítulo nuevo, usan su objeto, avivan el fuego y se estiran. Si dejas de leer un rato, se duermen.

## Cómo se usa

1. Pulsa **Añadir EPUB** o arrastra el archivo a la página.
2. Abre el libro y avanza con un clic, un toque o el teclado.

| Tecla | Acción |
| --- | --- |
| `→`, `Espacio` o `Intro` | Avanzar |
| `←` | Retroceder |
| `C` | Capítulos |
| `V` | Ver la ilustración |
| `M` | Quitar o poner la música |

**Para instalarla**, pulsa **Instalar** si el navegador lo ofrece. En iPhone o iPad, ábrela en Safari y elige Compartir → «Añadir a pantalla de inicio».

## Privacidad y límites

- Los libros, el progreso y tus fondos se guardan en tu navegador y no se envían a ningún servidor. Si borras los datos del sitio, se pierden. No se sincronizan entre dispositivos.
- Única excepción a la lectura sin conexión: algunos EPUB de Project Gutenberg no incluyen sus imágenes. Al abrir una de ellas, se descarga de gutenberg.org.
- No abre libros con protección DRM.

## Desarrollo

Está hecho con JavaScript sin librerías, y [Vite](https://vite.dev) para compilar. Los escenarios, los personajes y la música se generan por código. Hace falta Node.js 22.12 o posterior.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` compila en `dist/` y `npm run preview` sirve esa versión, que es la que incluye el modo sin conexión.

| Archivo | Contenido |
| --- | --- |
| `src/main.js` | Biblioteca, lectura, ajustes y eventos |
| `src/epub.js` | Lector de EPUB |
| `src/scene.js` | Lienzo, hoguera y piezas comunes del paisaje |
| `src/places.js` | El lugar de cada personaje |
| `src/characters.js` | Dibujos y gestos de los personajes |
| `src/reader.js` | Acciones y animación del personaje |
| `src/music.js` | Música y sonido de la hoguera |
| `src/store.js`, `src/backdrops.js` | Libros, progreso, ajustes y fondos guardados |
| `src/sw.js` | Funcionamiento sin conexión |

Cada cambio en `main` se publica en GitHub Pages con `.github/workflows/deploy.yml`.

## Créditos

Tipografía [VT323](src/fonts/VT323-Regular.ttf), con licencia [SIL Open Font License](src/fonts/OFL.txt).

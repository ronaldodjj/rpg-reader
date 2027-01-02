# RPG Reader

Lee tus libros EPUB frase a frase, como los diálogos de un RPG pixel art, junto a una hoguera y en compañía de un personaje que lee contigo.

**[Abrir RPG Reader](https://ronaldodjj.github.io/rpg-reader/)**

![Un libro de Mark Twain en el cuadro de diálogo, con el copista junto a la hoguera en su scriptorium](docs/lectura.png)

## Qué hace

- **Lectura por frases**, con efecto de máquina de escribir, avance automático, índice de capítulos y barra de progreso. Recuerda por dónde ibas en cada libro.
- **Seis ambientes**, cada uno con su personaje, sus gestos y su propio lugar animado.
- **Música original** que cambia con los capítulos, crepitar de la hoguera y sonido al escribir. Todo se puede apagar.
- **Ilustraciones** del libro, con ampliación.
- **Fondos propios:** usa tus imágenes, una fija o una distinta por capítulo.
- **Se instala como aplicación** y funciona sin conexión.

## Ambientes

La primera vez que abres un libro, la aplicación pregunta cómo quieres leerlo. Recuerda la respuesta para ese libro y puedes cambiarla en **Ajustes → Ambiente de este libro**.

![La pregunta «¿Cómo quieres leerlo hoy?» con los seis ambientes](docs/ambientes.png)

![Los seis personajes, cada uno en su lugar](docs/personajes.png)

| Ambiente | Personaje | Lleva | Lugar |
| --- | --- | --- | --- |
| Tranquilo | Copista de la capucha roja | Códice y taza | Scriptorium; por las lancetas se ve el cielo de cada capítulo |
| Épico | Caballero de la catedral | Libro y espada clavada | Catedral derruida, con un eclipse en el rosetón |
| Inquietante | Osario, guerrero esqueleto | Libro y espada clavada | Osario subterráneo, con muros de cráneos |
| Misterioso | Mago del cristal | Grimorio y bastón | Cripta inundada donde crecen cristales |
| Aventurero | Rey cartógrafo | Mapa y cofre | Salón del trono en ruinas, abierto al mar |
| Alegre | Llama del lazo rojo | Librito tejido y mate | Procesión de velas al anochecer, en los Andes |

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

Está hecho con JavaScript, [Phaser](https://phaser.io) para poner en pantalla la escena y [Vite](https://vite.dev) para compilar. Los textos y los menús son HTML. Los escenarios y la música se generan por código. Hace falta Node.js 22.12 o posterior.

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
| `src/scene.js` | Hoguera, piezas comunes del paisaje y reloj de la escena |
| `src/light.js` | Luz de la hoguera, las velas y los cristales, y las sombras que dejan |
| `src/depth.js` | Capas de la escena y cámara 2.5D: cada plano se mueve según su distancia |
| `src/atmosphere.js` | Luz suave, resplandor, rayos y primer plano desenfocado |
| `src/stage.js` | Phaser: el fondo como textura y el personaje encima |
| `src/places.js` | El lugar de cada personaje |
| `src/reader.js` | Qué hace el personaje en cada momento |
| `public/sprites/` | Hojas de los personajes y `registro.json` |
| `scripts/sprites/` | Dibujos de los que salen esas hojas |
| `src/music.js` | Música y sonido de la hoguera |
| `src/store.js`, `src/backdrops.js` | Libros, progreso, ajustes y fondos guardados |
| `src/sw.js` | Funcionamiento sin conexión |

### Sprites

`npm run sprites` vuelve a generar `public/sprites/` a partir de los dibujos de `scripts/sprites/`, y **sobrescribe** lo que haya. Para usar hojas propias, cambia el PNG y su entrada en `registro.json`:

- `frameWidth`, `frameHeight`: tamaño de cada cuadro.
- `origen`: píxel del cuadro que coincide con el borde izquierdo del personaje y la línea del suelo.
- `animaciones`: los `cuadros` de cada una, a `msPorCuadro` (120 ms). `bucle` es el paso al que vuelve al terminar, `azar` marca los gestos que hace por su cuenta y `llamarada` el momento en que aviva la hoguera.

### Publicación

Cada cambio en `main` se publica en GitHub Pages con `.github/workflows/deploy.yml`.

## Créditos

Tipografía [VT323](src/fonts/VT323-Regular.ttf), con licencia [SIL Open Font License](src/fonts/OFL.txt). Phaser, con licencia MIT.

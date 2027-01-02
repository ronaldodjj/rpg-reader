/* Phaser pone en pantalla la escena: el fondo y la hoguera, que pinta scene.js en un lienzo y aquí
   son una textura, y encima el personaje, desde sus hojas de public/sprites/.
   No lleva su propio reloj: scene.js pide cada paso, así no gasta batería entre uno y otro. */
import * as Phaser from 'phaser';

const FOLDER = 'sprites/';

// source: lienzo de scene.js · onReady recibe el registro cuando todo está listo para dibujar
export function createStage({ parent, source, zoom, onReady, onSheet }) {
  let scene, texture, background, sprite, registry, wanted = '', last = null;
  const shapes = new Map(); // silueta de cada cuadro, para la sombra

  function dress() {
    const { origen } = registry.personajes[wanted];
    sprite.setTexture(wanted, 0).setDisplayOrigin(origen.x, origen.y);
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO, // WebGL y, si no lo hay, Canvas
    parent, width: source.width, height: source.height, zoom,
    pixelArt: true, banner: false, autoFocus: false, powerPreference: 'low-power',
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: {
      preload() { this.load.json('registro', FOLDER + 'registro.json'); },
      create() {
        scene = this;
        registry = this.cache.json.get('registro');
        if (!registry) return; // sin registro sigue a la vista el lienzo de scene.js
        texture = this.textures.addCanvas('fondo', source);
        background = this.add.image(0, 0, 'fondo').setOrigin(0);
        sprite = this.add.sprite(0, 0, '__DEFAULT').setVisible(false);
        game.loop.stop();
        onReady(registry);
      },
    },
  });

  // (x, foot): borde izquierdo del personaje y línea del suelo
  function draw(frame, x, foot) {
    const ready = sprite.texture.key === wanted;
    last = [frame, x, foot];
    sprite.setVisible(ready).setPosition(x, foot);
    if (ready) sprite.setFrame(frame, false, false);
    texture.refresh();
    game.step(performance.now(), 0);
  }

  return {
    draw,
    // Silueta del personaje en ese cuadro (1 donde hay dibujo) y dónde cae; null mientras su hoja no ha llegado
    shape(frame, x, foot) {
      if (sprite.texture.key !== wanted) return null;
      const key = wanted + frame;
      if (!shapes.has(key)) {
        const { cutX, cutY, cutWidth: w, cutHeight: h } = sprite.texture.get(frame), c = document.createElement('canvas');
        c.width = w; c.height = h;
        const pen = c.getContext('2d', { willReadFrequently: true });
        pen.drawImage(sprite.texture.getSourceImage(), cutX, cutY, w, h, 0, 0, w, h);
        const { data } = pen.getImageData(0, 0, w, h);
        shapes.set(key, { w, h, data: Uint8Array.from({ length: w * h }, (_, i) => data[i * 4 + 3] > 127 ? 1 : 0) });
      }
      const { origen } = registry.personajes[wanted];
      return { ...shapes.get(key), x: x - origen.x, y: foot - origen.y };
    },
    // Cada hoja se carga la primera vez que hace falta; mientras llega, el personaje no se ve.
    character(name) {
      wanted = name;
      if (scene.textures.exists(name)) return dress();
      const { archivo, frameWidth, frameHeight } = registry.personajes[name];
      sprite.setVisible(false);
      scene.load.spritesheet(name, FOLDER + archivo, { frameWidth, frameHeight });
      scene.load.once('filecomplete-spritesheet-' + name, () => {
        if (wanted !== name) return;
        dress();
        if (last) onSheet(); // con movimiento reducido no habrá otro paso que lo enseñe, ni a él ni a su sombra
      });
      scene.load.start();
    },
    // También cambia el tamaño del lienzo de scene.js, que queda en blanco.
    resize(width, height, nextZoom) {
      texture.setSize(width, height);
      background.setTexture('fondo');
      game.scale.setZoom(nextZoom);
      game.scale.resize(width, height);
    },
  };
}

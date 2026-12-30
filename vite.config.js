import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Archivos de public/ que la aplicación necesita sin conexión.
const PUBLIC = ['manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/apple.png',
  ...readdirSync('public/sprites').map(f => 'sprites/' + f)];

// Genera sw.js con la lista de archivos compilados y una versión que cambia con su contenido.
const serviceWorker = {
  name: 'service-worker',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const source = readFileSync('src/sw.js', 'utf8');
    const hash = createHash('sha256').update(source);
    for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.code ?? file.source);
    for (const file of PUBLIC) hash.update(readFileSync('public/' + file));
    const files = ['./', ...Object.keys(bundle).filter(f => f !== 'index.html'), ...PUBLIC];
    this.emitFile({
      type: 'asset',
      fileName: 'sw.js',
      source: source.replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12))).replace('= __FILES__', '= ' + JSON.stringify(files)),
    });
  },
};

// Rutas relativas: funciona en usuario.github.io/<cualquier-repo>/ sin cambiar nada.
// Phaser va en su propio archivo, que se carga después: su tamaño es el esperado.
export default defineConfig({ base: './', plugins: [serviceWorker], build: { chunkSizeWarningLimit: 1500 } });

import { defineConfig } from 'vite';

// Rutas relativas: funciona en usuario.github.io/<cualquier-repo>/ sin cambiar nada.
export default defineConfig({ base: './' });

import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/')) return 'three';
          if (id.includes('/three/examples/')) return 'addons';
        },
      },
    },
  },
});

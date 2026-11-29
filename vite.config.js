import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works on nested GitHub Pages project paths
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});

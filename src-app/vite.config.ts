import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: 'dist-final',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    modulePreload: { polyfill: false },
  },
});

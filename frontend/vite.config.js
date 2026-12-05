// vite.config.js
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 8080,
    open: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Disable native CSS minification. lightningcss ships platform-specific
    // binaries that are not always installed in Linux build containers; the
    // remaining JS/CSS payload is still gzip-compressed by the host.
    cssMinify: false,
    chunkSizeWarningLimit: 1500,
  },
});
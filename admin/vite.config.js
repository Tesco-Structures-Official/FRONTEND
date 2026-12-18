// Separate build for the admin panel (tescostructures.com/admin).
// It shares nothing with the public website's bundle. `npm run build` runs it
// last and writes to dist/admin.  Local: npm run dev:admin -> localhost:5174/admin/
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: here,
  base: '/admin/',
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL('../dist/admin', import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    port: 5174,
    // Show the website's existing images while working locally.
    proxy: { '/images': { target: 'https://www.tescostructures.com', changeOrigin: true } },
  },
});

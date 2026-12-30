import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const brand = JSON.parse(readFileSync(new URL('../brand.config.json', import.meta.url), 'utf8'));
const api = 'http://localhost:5000'; // the Express server during development

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Puts the brand name and tagline into index.html
    { name: 'brand-html', transformIndexHtml: (html) => html.replaceAll('{{name}}', brand.name).replaceAll('{{tagline}}', brand.tagline).replaceAll('{{caption}}', brand.caption) },
  ],
  server: {
    port: 5173,
    fs: { allow: ['..'] }, // brand.config.json is one folder above
    proxy: { '/api': api, '/uploads': api, '/socket.io': { target: api, ws: true } },
  },
  build: { chunkSizeWarningLimit: 700 },
});

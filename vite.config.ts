import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static build for GitHub Pages project path (/PKPilot0027/). Relative base so
// the same dist/ works at any sub-path without a server rewrite.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1400,
  },
  server: { host: '127.0.0.1', port: 4179 },
  preview: { host: '127.0.0.1', port: 4179 },
});

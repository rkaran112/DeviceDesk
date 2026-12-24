import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  build: { outDir: '../docs' },
  plugins: [react(), tailwindcss()],
  envDir: '..', // read the shared .env file in the project root
  // The API allows requests from this exact address only, so never switch ports.
  server: { port: 5173, strictPort: true },
});

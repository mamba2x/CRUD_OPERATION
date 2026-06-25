import { defineConfig } from 'vite';

export default defineConfig({
  // Configure root build settings for a static HTML/JS/CSS site
  server: {
    port: 3000
  },
  build: {
    outDir: 'dist'
  }
});

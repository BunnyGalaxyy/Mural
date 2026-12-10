import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative assets keep the production build working when the app is opened
  // from a local file inside the packaged Electron executable.
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    watch: {
      // Build outputs and packaged binaries must not be watched: they are
      // rewritten while Electron is running and lock files on Windows.
      ignored: ['**/release/**', '**/dist/**'],
    },
  },
});

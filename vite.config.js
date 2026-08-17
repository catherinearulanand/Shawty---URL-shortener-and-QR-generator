import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy all /api/* requests to backend
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      // Proxy short-code redirect paths to backend
      // Matches paths like /shawty-demo, /abc123, etc.
      // Excludes: /, assets, node_modules, src, files with extensions
      '^/[a-zA-Z0-9][a-zA-Z0-9_-]{1,20}$': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  }
});

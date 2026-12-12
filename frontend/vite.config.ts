import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on the LAN so the site can be opened from a phone.
    host: true,
    // Send API calls through the dev server so they stay same-origin on any
    // device. Without this, a phone would call its own localhost.
    // Local Tomcat listens on 8085; Docker uses nginx to proxy to port 8080.
    proxy: {
      '/crop-disease-backend': {
        target: 'http://localhost:8085',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  build: {
    rollupOptions: {
      output: {
        // Keep vendor code in its own long-lived chunks so app changes do not
        // force returning visitors to re-download React on slow connections.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});

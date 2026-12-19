import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'KrishiMitra - Your Farming Support Partner',
        short_name: 'KrishiMitra',
        description:
          'Farming support portal with weather, seasonal crops, fertilizer guidance, crop disease library and problem reporting.',
        theme_color: '#123D2A',
        background_color: '#F3F8F2',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        // App shell, JS (contains crop and disease data) and small static assets.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              (url.pathname.startsWith('/crops/') || url.pathname.startsWith('/diseases/')),
            handler: 'CacheFirst',
            options: {
              cacheName: 'km-crop-disease-images',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.hostname.includes('open-meteo.com') ||
              url.hostname.includes('bigdatacloud.net'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'km-weather-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 6 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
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

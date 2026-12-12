import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// В Docker API-то е на http://server:3001, локално - на localhost
const apiTarget = process.env.API_PROXY_TARGET || 'http://localhost:3001';


export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: true },   // <-- нов ред: PWA работи и в dev режим
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Добре съм',
        short_name: 'Добре съм',
        description: 'Ежедневен check-in за възрастни хора и табло за близките им',
        lang: 'bg',
        theme_color: '#2f9e44',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    host: true, // достъпно и от телефон в същата мрежа
    watch: process.env.CHOKIDAR_USEPOLLING ? { usePolling: true } : undefined,
    proxy: { '/api': apiTarget },
  },
});

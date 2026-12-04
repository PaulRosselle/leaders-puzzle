import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'LEADERS Puzzle',
        short_name: 'LEADERS',
        description: 'Solve online puzzles from the Leaders board game',
        theme_color: '#1C1E20',
        background_color: '#1C1E20',
        display: 'standalone',
        start_url: '/leaders-puzzle/',
        scope: '/leaders-puzzle/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,png,json,woff2}'],
      },
    }),
  ],
  base: '/leaders-puzzle/',
})

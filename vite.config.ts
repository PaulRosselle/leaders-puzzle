import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { pwaOptions } from './pwa.config.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/leaders-puzzle/',
  plugins: [react(), VitePWA(pwaOptions)],
})
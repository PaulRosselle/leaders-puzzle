import type { VitePWAOptions } from 'vite-plugin-pwa'

/**
 * Service worker (vite-plugin-pwa), used as a cache only: no manifest, the app
 * is not meant to be installed.
 *
 *  - The code, styles and fonts are cached at the first visit (precache, small):
 *    the app opens without network afterwards, and a new version is taken at
 *    the next visit.
 *  - The images are only cached once the app asked for them (runtime cache):
 *    the targeted loading stays targeted (pieces and portraits of the games
 *    played, see useGameAssets), each one is downloaded once for good. Their
 *    names carry a hash of their content (Vite): a cached image never gets stale.
 *
 * In vite.config.ts: `plugins: [react(), VitePWA(pwaOptions)]`, with
 * `import { VitePWA } from 'vite-plugin-pwa'`. The registration script is
 * added to index.html by the plugin (injectRegister), under the base path.
 */
export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  manifest: false,
  workbox: {
    globPatterns: ['**/*.{js,css,html,woff,woff2,ttf}'],
    // No page of the app is served by the service worker for unknown URLs:
    // the puzzle is in the hash, the only page is index.html.
    navigateFallback: null,
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === 'image',
        handler: 'CacheFirst',
        options: {
          cacheName: 'images',
          // Every image of the app is far below this (pieces, portraits, illustrations...).
          expiration: { maxEntries: 300, purgeOnQuotaError: true },
        },
      },
    ],
  },
}

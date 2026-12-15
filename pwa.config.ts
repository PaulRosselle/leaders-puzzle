import type { VitePWAOptions } from 'vite-plugin-pwa'

/** Base path of the site (GitHub Pages: `/<repository>/`), also used by vite.config.ts. */
export const BASE = '/leaders-puzzle/'

/**
 * Installable PWA, 100% offline after the first visit.
 *
 *  - The entire build is precached when the service worker is installed:
 *    code, styles, fonts AND images (~1.6 MB of assets). Even a section that
 *    has never been played remains playable without a network connection.
 *  - Targeted loading on the app side (imageCache, useGameAssets,
 *    useEndGameAssets, preloadImages) is still useful: it no longer handles
 *    downloading, but rather in-memory decoding. Images are read from the SW
 *    cache (fast, no network required), and only images used in played
 *    sections are decoded.
 *  - File names contain a hash (Vite): a new version only downloads files
 *    that have changed, and cleanupOutdatedCaches removes the outdated ones.
 *
 * In vite.config.ts: `plugins: [react(), VitePWA(pwaOptions)]`.
 * Remember to add pwa.config.ts to the "include" section of tsconfig.node.json.
 */
export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  // Registered on the `load` event: the service worker only starts precaching
  // once the first screen (board, pieces) is loaded, it never competes with it.
  injectRegister: 'script-defer',
  // No includeAssets: globPatterns below already covers the files of public/
  // (copied into dist), and the manifest icons are added by the plugin.
  manifest: {
    id: BASE,
    name: 'LEADERS Puzzle',
    short_name: 'LEADERS',
    description: 'Solve online puzzles from the Leaders board game',
    theme_color: '#1C1E20',
    background_color: '#1C1E20',
    display: 'standalone',
    start_url: BASE,
    scope: BASE,
    icons: [
      { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // Everything required by the game:
    //  - webp/svg: game images; png/ico: PWA icons and favicon;
    //  - woff2: Jost (latin subset only, see main.tsx) and Bebas Neue Adjusted.
    // Only woff2: the .woff files from @fontsource would otherwise be downloaded unnecessarily.
    // Files under 4 KB (most icons and puzzle SVGs) are inlined in the JS by
    // Vite (assetsInlineLimit): they are not separate entries.
    globPatterns: [
      '**/*.{js,css,html,json,webmanifest}',
      '**/*.{webp,svg,png,ico}',
      '**/*.woff2',
    ],
    // The largest files (board.webp, board_dark.webp) are ~70 KB, far below
    // Workbox's 2 MiB per-file limit. During the build, oversized files only
    // trigger a warning: keep an eye on the "precache N entries (X KiB)" line.
    //
    // Hashed files under assets/ get `revision: null` in sw.js (plugin default,
    // checked): at install, those the page already loaded come from the HTTP
    // cache instead of being downloaded a second time.
    //
    // Any navigation within the scope serves index.html from the cache (the
    // puzzle is stored in the hash). This also covers /leaders-puzzle without
    // a trailing slash, for which the server-side redirect is unavailable offline.
    navigateFallback: 'index.html',
    cleanupOutdatedCaches: true,
  },
}
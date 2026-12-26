import { copyFile } from 'node:fs/promises';
import process from 'node:process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/* Hosts send 404.html for an unknown address. It is the same app, which then shows its own 404 page. */
const notFoundPage = () => ({
  name: 'mochingo-404',
  apply: 'build',
  closeBundle: () => copyFile('dist/index.html', 'dist/404.html'),
});

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: command === 'serve' ? '/' : process.env.VITE_BASE || '/mochingo/',
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(process.env.npm_package_version || 'dev') },
  plugins: [
    react(),
    notFoundPage(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'Mochingo – JLPT N5 to N2',
        short_name: 'Mochingo',
        description: 'JLPT N5 to N2 vocabulary, kanji, and conjugation practice.',
        theme_color: '#fff6ea',
        background_color: '#fff6ea',
        display: 'standalone',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,webp,webmanifest,txt}',
          'assets/*-latin-*.woff2', // Latin fonts are small, so keep them offline from the first visit
        ],
        globIgnores: ['**/city-*.webp'], // one picture for each roadmap city, kept once it has been seen
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/(?:mochingo\/)?api\//, /\.txt$/],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.+\.mp3$/i, // a word's sound downloads on first tap, then works offline
            handler: 'CacheFirst',
            options: {
              cacheName: 'word-audio',
              expiration: {
                maxEntries: 3000,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            urlPattern: /\/city-[^/]+\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'roadmap-pictures',
              expiration: { maxEntries: 40 },
            },
          },
          {
            urlPattern: /\.woff2$/i, // Japanese font pieces download only when needed, then stay cached
            handler: 'CacheFirst',
            options: {
              cacheName: 'app-fonts',
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
}));

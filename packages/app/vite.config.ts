import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Optional local soundtrack for a private APK. Only the 30 numbered edits
// are bundled. A normal build ships the original concert score.
const bandDir = process.env.RENDERBLOCKS_CUBE_BAND_DIR

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: true, // Allow external connections (needed for ngrok)
    allowedHosts: ['.ngrok-free.dev', '.ngrok.io'],
  },
  plugins: [
    bandDir && {
      name: 'cube-band-private-audio',
      apply: 'build',
      config: () => ({ define: { __CUBE_BAND__: 'true' } }),
      buildStart() {
        for (let n = 1; n <= 30; n++) {
          this.emitFile({ type: 'asset', fileName: 'games/cuberain/band/' + n + '.mp3',
            source: readFileSync(join(bandDir, n + '.mp3')) })
        }
      },
    },
    react(),
    tailwindcss(),
    // Capacitor already serves every asset offline. Caching a second copy can
    // leave the old index.html pointing to game bundles from a previous APK.
    mode === 'android' ? {
      name: 'retire-android-service-worker',
      apply: 'build',
      buildStart() {
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: readFileSync(join(__dirname, 'retire-android-sw.js')),
        })
      },
    } : VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-32x32.png', 'favicon-16x16.png', 'apple-touch-icon.png', 'logo.png'],
      manifest: {
        name: 'RenderBlocks',
        short_name: 'RenderBlocks',
        description: 'Interactive learning blocks for children',
        theme_color: '#FF6B9D',
        background_color: '#F0F9FF',
        display: 'standalone',
        orientation: 'landscape',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Cache all static assets
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,mp3}', 'games/cuberain/sky-*.webp'],
        // LavaBlocks carries Rapier's WASM (~2.1 MB) and Proximal carries its 7.5k-video vector catalog (~5.3 MB).
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // Runtime caching for API calls (if needed later)
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\./i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 1 day
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
}))

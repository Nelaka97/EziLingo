import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  // Two pages: the game, and the owner's panel under /admin/.
  build: { rolldownOptions: { input: { main: 'index.html', admin: 'admin/index.html' } } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        name: 'EziLingo: learn Latvian', short_name: 'EziLingo', description: 'Learn A1 Latvian with a hedgehog: words, grammar, conversations and games.',
        lang: 'en', start_url: './', scope: './', display: 'standalone', background_color: '#ffe0a3', theme_color: '#d9480f', categories: ['education', 'games'],
        icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        globIgnores: ['**/cloud-*.js', '**/tslib*.js', 'admin/**', '**/admin-*', '**/live-*.js', '**/demo-*.js'],
        navigateFallbackDenylist: [/\/admin/],
        // Recordings are kept after they are first used, so finished lessons also work offline.
        runtimeCaching: [{ urlPattern: ({ url }) => /\/audio\/.+\.bin$/.test(url.pathname), handler: 'StaleWhileRevalidate', options: { cacheName: 'audio', cacheableResponse: { statuses: [200] } } }],
      },
    }),
    // The panel always needs the network, so it is not part of the installable game.
    { name: 'plain-admin', enforce: 'post', generateBundle: { order: 'post', handler(_, files) { const f = files['admin/index.html']; if (f?.type === 'asset') f.source = String(f.source).replace(/<link rel="manifest"[^>]*>|<script id="vite-plugin-pwa[^>]*><\/script>/g, '') } } },
  ],
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // The new version takes over on the next launch. It never reloads mid-workout.
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      // Without skipWaiting an update waits until every open copy is closed, which can take days on a phone.
      workbox: { skipWaiting: true, clientsClaim: true, navigateFallbackDenylist: [/\.shortcut$/], globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: 'Gym Log',
        short_name: 'Gym Log',
        description: 'Log your sets, reps and weights, and see how you are going.',
        id: '/',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffcfc',
        theme_color: '#fffcfc',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})

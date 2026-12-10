import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Served from https://<user>.github.io/weight-loss-tracker/
export default defineConfig({
  base: '/weight-loss-tracker/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Weight loss tracker',
        short_name: 'Weigh-in',
        description: 'Weekly weigh-ins, plan targets and progress for the family.',
        theme_color: '#0a5cff',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/weight-loss-tracker/',
        scope: '/weight-loss-tracker/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: 'index.html' },
    }),
  ],
  build: { target: 'es2022' },
})

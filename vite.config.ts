import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { NOM_APP } from './src/config.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Jamais de rechargement imposé : la nouvelle version attend la prochaine ouverture.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: NOM_APP,
        short_name: NOM_APP,
        description: "Suivi d'élevage : tâches du jour, reproduction, alimentation.",
        lang: 'fr',
        display: 'standalone',
        start_url: '/',
        background_color: '#f1f5ee',
        theme_color: '#0c3d2c',
        icons: [
          { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})

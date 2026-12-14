import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Registration, icons and offline caching are ARR-T-19.
      injectRegister: false,
      manifest: {
        name: 'BRT ວຽງຈັນ',
        short_name: 'BRT ວຽງຈັນ',
        lang: 'lo',
        display: 'standalone',
        start_url: '/',
        theme_color: '#0A5CA8', // color/primary
        background_color: '#F4F6F8', // color/bg
      },
    }),
  ],
})

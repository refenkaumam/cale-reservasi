import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Base path untuk GitHub Pages: https://<user>.github.io/<repo>/
  // Nilai ini dibaca dari env agar build lokal tetap berjalan di root.
  base: process.env.VITE_BASE_PATH || '/',
  preview: {
    host: '0.0.0.0',
    port: process.env.PORT || 4173,
    allowedHosts: true
  }
})

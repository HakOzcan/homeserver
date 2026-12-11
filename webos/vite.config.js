import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/

export default defineConfig({
  // The TV opens the app from a folder, not from a site root,
  // so every file link in the build must be relative.
  base: './',
  plugins: [react()],
  // On the PC, Vite passes /api calls on to the real API, so the
  // browser only talks to localhost and CORS never applies.
  server: {
    proxy: {
      '/api': {
        target: 'https://api.hakserver.cc',
        changeOrigin: true,
      },
    },
  },
})
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // /api へのリクエストはバックエンド（Node.js）へ転送する
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})

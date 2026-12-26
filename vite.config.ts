import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: mode === 'demo' ? { assetsInlineLimit: 1e8, minify: false } : {},
}))

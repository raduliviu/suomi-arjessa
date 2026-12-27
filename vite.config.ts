import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite-plus'

export default defineConfig(({ mode }) => ({
  // The preview is folded into one file, so its pages can't be split up.
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: mode !== 'demo' }), react()],
  fmt: { singleQuote: true, semi: false, printWidth: 120, ignorePatterns: ['src/routeTree.gen.ts', 'docs/**'] },
  lint: { options: { typeAware: true, typeCheck: true, denyWarnings: true }, ignorePatterns: ['src/routeTree.gen.ts'] },
  test: { include: ['tests/*.test.ts'] },
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: mode === 'demo' ? { assetsInlineLimit: 1e8, minify: false } : {},
}))

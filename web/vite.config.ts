import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: ['..'] }, // bodies.json is outside web/, in data/out/
    proxy: {
      // The browser asks for /api/health; FastAPI receives /health.
      '/api': {
        target: 'http://127.0.0.1:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    // jsdom is a pretend browser page, so components can be tested in Node.
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
    restoreMocks: true,
    unstubGlobals: true,
  },
})

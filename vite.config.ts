import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // The API's CORS config allows http://localhost:4200, so the dev server must use that port.
    port: 4200,
    strictPort: true,
  },
  test: {
    environment: 'jsdom', // a fake browser DOM so components can render in tests
    setupFiles: ['./src/test/setup.ts'],
  },
})

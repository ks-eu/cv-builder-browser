import { defineConfig } from 'vitest/config'

export default defineConfig({
  server: { proxy: { '/cv/pdf': 'http://127.0.0.1:3000' } },
  test: { environment: 'jsdom' },
})

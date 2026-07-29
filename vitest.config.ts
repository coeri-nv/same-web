import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Resolve path aliases do tsconfig.json (ex: @/ → src/)
    tsconfigPaths: true,
  },
  test: {
    // Coverage config for Coverage Gutters extension
    coverage: {
      // text = terminal report, lcov = lcov.info file (lido pelo Coverage Gutters)
      reporter: ['text', 'lcov'],
    },
    css: false,
    // jsdom environment for DOM/React component testing
    environment: 'jsdom',
    // Global test utilities (describe, it, expect) without imports
    globals: true,
    // Setup file for custom matchers (jest-dom)
    setupFiles: ['./src/__tests__/setup.ts'],
  },
})

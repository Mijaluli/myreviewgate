import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  // Next.js keeps JSX in .js files; without this a test cannot import a page.
  esbuild: { include: /\.js$/, exclude: /node_modules/, loader: 'jsx', jsx: 'automatic' },
  test: {
    environment: 'node',
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})

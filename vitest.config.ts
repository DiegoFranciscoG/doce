import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/api', 'apps/mobile/vitest.config.mts'],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**', 'apps/api/src/**', 'apps/mobile/{app,src}/**'],
      // What only runs on a phone or a browser (reading the file, starting the models) is checked by hand: see docs/precision.md.
      exclude: ['**/src/engine/**', '**/src/node.ts', '**/src/measure.ts', '**/+html.tsx', '**/_layout.tsx', '**/embed.tsx', '**/*.json'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 80, functions: 80, branches: 70, statements: 80 },
    },
  },
})

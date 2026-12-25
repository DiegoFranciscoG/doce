import { defineConfig } from 'vitest/config'

const asset = /\.(?:png|jpe?g|ttf|onnx)$/

export default defineConfig({
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: 'react-native-web' },
      { find: '@react-native/assets-registry/registry', replacement: 'react-native-web/dist/modules/AssetRegistry' },
      { find: /^react-native-svg$/, replacement: 'react-native-svg/lib/module/ReactNativeSVG.web.js' },
    ],
    extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.web.js', '.js', '.mjs', '.json'],
  },
  define: { __DEV__: 'false', 'process.env.EXPO_OS': '"web"', 'process.env.EXPO_BASE_URL': '""' },
  oxc: { jsx: { runtime: 'automatic' } },
  plugins: [
    {
      // Pictures and fonts are only addresses here.
      name: 'assets',
      enforce: 'pre',
      load(id) {
        if (asset.test(id)) return `export default ${JSON.stringify(id)}`
      },
      transform(code, id) {
        if (id.includes('/apps/mobile/') && !id.includes('node_modules')) return code.replace(/require\('([^']+\.(?:png|jpg))'\)/g, (_, p: string) => `new URL('${p}', import.meta.url).pathname`)
      },
    },
  ],
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['test/setup.ts'],
    server: { deps: { inline: [/react-native/, /expo/] } },
  },
})

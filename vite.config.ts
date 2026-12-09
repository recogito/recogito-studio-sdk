import { defineConfig } from 'vite';
import { resolve } from 'path';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [dts()],
  build: {
    ssr: true,
    emitAssets: true,
    target: 'node16',
    cssCodeSplit: false,
    lib: {
      entry: {
        'index': resolve(__dirname, 'src/index.ts'),
        'components/index': resolve(__dirname, 'src/components/index.ts'),
        'iiif/index': resolve(__dirname, 'src/iiif/index.ts'),
        'css/index': resolve(__dirname, 'src/css/index.ts'),
      },
      formats: ['es']
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'fs-extra'],
      output: {
        preserveModules: true,
        assetFileNames: 'index.css'
      }
    }
  }
});
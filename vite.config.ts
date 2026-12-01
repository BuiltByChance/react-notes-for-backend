import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { queueSsr } from './server/ssr'

export default defineConfig({
  plugins: [react(), queueSsr()],
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        ssr: resolve('ssr/index.html'),
        guide: resolve('guide/index.html'),
      },
    },
  },
})

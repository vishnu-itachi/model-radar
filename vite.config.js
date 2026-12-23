import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  root: 'site',
  publicDir: '../public',
  base: './',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: {
      input: ['index', 'compare', 'catalog', 'free', 'providers', 'methodology'].map((page) =>
        resolve('site', page + '.html'),
      ),
    },
  },
})

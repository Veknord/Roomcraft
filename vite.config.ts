import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } }
  }
})

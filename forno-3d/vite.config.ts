import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: './',
  // the inspector writes source paths into the markup, so it stays out of production builds
  plugins: [command === 'serve' ? inspectAttr() : null, react()],
  server: {
    port: 3000,
  },
  build: {
    // three.js + R3F ship as one lazily loaded chunk, after the page is readable
    chunkSizeWarningLimit: 1200,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('preload-helper') || id.includes('commonjsHelpers')) return 'vendor';
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](three|@react-three|three-stdlib|three-mesh-bvh|troika-[^\\/]+|maath|camera-controls|meshline|stats-gl|suspend-react|its-fine|zustand)[\\/]/.test(id)) return 'three';
          if (/[\\/](framer-motion|motion-dom|motion-utils|lenis)[\\/]/.test(id)) return 'motion';
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler|@remix-run)[\\/]/.test(id)) return 'vendor';
          return undefined;
        },
      },
    },
  },
});

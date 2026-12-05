import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  resolve: {
    alias: {
      'nodegeeks-react-wysiwyg-editor': path.resolve(__dirname, '../src'),
    },
  },
  server: {
    port: 5173,
  },
});

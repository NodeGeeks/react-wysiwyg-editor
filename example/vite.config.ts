import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import istanbul from 'vite-plugin-istanbul';

const coverage = process.env.COVERAGE === '1';

export default defineConfig({
  plugins: [
    react(),
    ...(coverage
      ? [istanbul({
        cwd: path.resolve(__dirname, '..'),
        include: ['src/**/*'],
        exclude: ['node_modules', '**/__tests__/**', 'example/**'],
        extension: ['.ts', '.tsx'],
        requireEnv: false,
        checkProd: false,
        forceBuildInstrument: false,
      })]
      : []),
  ],
  base: process.env.VITE_BASE_PATH || '/',
  resolve: {
    alias: {
      'nodegeeks-react-wysiwyg-editor': path.resolve(__dirname, '../src'),
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: [path.resolve(__dirname, '..')],
    },
  },
});

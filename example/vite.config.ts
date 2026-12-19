import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { istanbulOriginalSource } from '../scripts/istanbul-vite-plugin.mjs';

const coverage = process.env.COVERAGE === '1';

export default defineConfig({
  plugins: [
    ...(coverage ? [istanbulOriginalSource()] : []),
    react(coverage ? ({ fastRefresh: false } as Parameters<typeof react>[0]) : undefined),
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
  ...(coverage ? { build: { sourcemap: true } } : {}),
});

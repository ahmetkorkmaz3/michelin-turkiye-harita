import { defineConfig } from 'vite';

export default defineConfig({
  base: '/michelin-turkiye-harita/',
  test: {
    environment: 'jsdom',
  },
} as any);

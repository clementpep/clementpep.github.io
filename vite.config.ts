import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: { en: 'index.html', es: 'es/index.html', fr: 'fr/index.html' },
    },
    cssCodeSplit: false,
    reportCompressedSize: true,
  },
});

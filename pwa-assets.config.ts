import { defineConfig } from '@vite-pwa/assets-generator/config';

/**
 * Генерация PWA-иконок из единственного SVG-источника.
 * Запуск: npm run pwa:assets
 */
export default defineConfig({
  headLinkOptions: {
    preset: '2023',
  },
  preset: {
    transparent: {
      sizes: [64, 192, 512],
      favicons: [[48, 'favicon.ico']],
    },
    maskable: {
      sizes: [512],
      padding: 0.2,
      resizeOptions: {
        background: '#14161a',
      },
    },
    apple: {
      sizes: [180],
      padding: 0.08,
      resizeOptions: {
        background: '#14161a',
      },
    },
  },
  images: ['public/icon.svg'],
});

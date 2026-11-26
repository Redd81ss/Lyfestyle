import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const APP_DESCRIPTION =
  'Personal Life OS — локальный персональный органайзер: расписание, задачи и цели, финансы, привычки, вишлист и заметки. Работает офлайн, данные хранятся только на вашем устройстве.';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      /**
       * prompt: новая версия не активируется сама — показываем тост «Обновить».
       * Сам Service Worker регистрируется из React через virtual:pwa-register/react.
       */
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'generateSW',
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        id: '/',
        name: 'Personal Life OS',
        short_name: 'LifeOS',
        description: APP_DESCRIPTION,
        lang: 'ru',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#f5f6f8',
        background_color: '#f5f6f8',
        categories: ['productivity', 'lifestyle', 'utilities'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        /**
         * Precache собирает весь интерфейс: HTML, JS, CSS, иконки, шрифты и манифест.
         * Благодаря navigateFallback HashRouter-приложение открывается офлайн с любого адреса.
         */
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/sw\.js$/, /^\/sw-notifications\.js$/, /^\/manifest\.webmanifest$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
        importScripts: ['sw-notifications.js'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'lifeos-google-fonts-stylesheets',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'lifeos-google-fonts-webfonts',
              expiration: {
                maxEntries: 24,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\.(?:png|jpe?g|gif|webp|avif|svg)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'lifeos-images',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        // В dev-режиме Service Worker не кэширует модули, чтобы не мешать HMR.
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
  },
});

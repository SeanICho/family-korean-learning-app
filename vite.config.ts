import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages: https://seanicho.github.io/family-korean-learning-app/
  base: '/family-korean-learning-app/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '한글 학습지',
        short_name: '한글 학습지',
        description: '아이들 한글 쓰기 학습지 만들기',
        lang: 'ko',
        theme_color: '#2f6f4f',
        background_color: '#f6f4ee',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // 한글 글꼴은 조각 파일이 많아서 미리 캐시하지 않고, 쓸 때 캐시한다.
        globPatterns: ['**/*.{js,css,html,svg}'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 600 } },
          },
        ],
      },
    }),
  ],
});

import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const cacheDir = process.env['KIMEN_VITE_CACHE_DIR'];
const browser = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';

if (browser !== 'chromium' && browser !== 'firefox' && browser !== 'webkit') {
  throw new Error(`Unsupported test browser: ${browser}`);
}

export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  resolve: { dedupe: ['react', 'react-dom'] },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      '@kimen/react/ki-badge',
      '@kimen/react/ki-checkbox',
    ],
  },
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(browser === 'chromium' ? { launchOptions: { channel: browser } } : {}),
      instances: [{ browser }],
    },
  },
});

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * پلاگین اختصاصی Vite برای بارگذاری فایل‌های شیدر WGSL به صورت رشته متنی
 */
function wgslShaderPlugin() {
  return {
    name: 'vite-plugin-wgsl-shader',
    enforce: 'pre',
    transform(code, id) {
      if (id.endsWith('.wgsl')) {
        return {
          code: `export default ${JSON.stringify(code)};`,
          map: null,
        };
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [wgslShaderPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 3000,
    host: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  preview: {
    port: 3000,
    host: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});

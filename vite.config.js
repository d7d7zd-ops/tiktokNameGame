import { defineConfig } from 'vite';
// base 用相对路径，dist 可直接放到任意静态目录或 OBS 浏览器源
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 } });

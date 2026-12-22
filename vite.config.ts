import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && !loadEnv(mode, process.cwd()).VITE_API_URL) {
    // Otherwise the published site would silently call localhost.
    throw new Error('VITE_API_URL is required for builds (see .env.example).')
  }
  return {
    plugins: [vue(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    // The API's CORS list allows http://localhost:5173, so never fall back to another port.
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      include: ['tests/unit/**/*.spec.ts'],
      env: { VITE_API_URL: 'http://api.test/api/v1' },
      restoreMocks: true,
    },
  }
})

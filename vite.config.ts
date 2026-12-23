import { existsSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  // `pnpm start` reads .env by itself.
  if (command === 'serve' && existsSync('.env')) process.loadEnvFile('.env')
  return {
    server: { port: 3000 },
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    plugins: [
      tailwindcss(),
      tanstackStart({
        // The build stops if the database code would end up in the browser.
        importProtection: { behavior: 'error', client: { files: ['**/src/lib/db/**'] } },
      }),
      react(),
    ],
  }
})

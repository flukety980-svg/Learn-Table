import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env

export default defineConfig({
  base: nodeEnv?.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
})

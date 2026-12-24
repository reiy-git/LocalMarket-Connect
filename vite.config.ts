import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const missing = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'].filter((key) => !env[key]?.trim())

  if (missing.length > 0) {
    throw new Error(`Set ${missing.join(' and ')} in the environment before starting Vite.`)
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})

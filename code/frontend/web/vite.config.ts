import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/*
  Le serveur de développement (et l'aperçu de la version compilée) relaie
  `/api` vers le serveur Django : le navigateur ne parle qu'à une seule
  origine, sans réglage CORS. Adresse du serveur : VITE_PROXY_API, sinon le
  serveur local de développement.
*/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = {
    '/api': { target: env.VITE_PROXY_API ?? 'http://127.0.0.1:8000', changeOrigin: true },
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy },
    preview: { proxy },
  }
})

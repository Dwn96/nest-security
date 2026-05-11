import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy only actual API sub-paths (e.g. /auth/login, /auth/register)
    // using regex so the bare /auth React route is served as index.html on refresh.
    proxy: {
      '^/auth/.+': { target: 'http://auth-app:3000', changeOrigin: true },
      '/users': { target: 'http://auth-app:3000', changeOrigin: true },
      '/items': { target: 'http://auth-app:3000', changeOrigin: true },
    }
  }
})

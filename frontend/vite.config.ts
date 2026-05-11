import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://auth-app:3000',
      '/users': 'http://auth-app:3000',
      '/items': 'http://auth-app:3000',
    }
  }
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          supabase: ['@supabase/supabase-js']
        }
      }
    }
  },

  server: {
    port: 3000,
    strictPort: true,
    host: true
  },

  preview: {
    host: '0.0.0.0',
    allowedHosts: ['squad-m6pi.onrender.com']
  }
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Geliştirmede arayüz Vite'tan, veri mock sunucudan gelir. Uçlar göreli
// adresle çağrılır; üretimde dist/ zaten aynı adresten servis edilir.
// MOCK_PORT ile izole ikinci bir yığın (test) ana görünümü bozmadan çalışır.
const mockPort = process.env.MOCK_PORT || '8002'
const hedef = `http://localhost:${mockPort}`

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/state': hedef,
      '/events': hedef,
      '/control': hedef,
      '/api': hedef,
      // Yaka kartı API'si (VITE_API_KOK ile geliştirmede aynı kaynak): API_HEDEF ya da yerel 8080
      '/v1': process.env.API_HEDEF || 'http://127.0.0.1:8080',
    },
  },
})

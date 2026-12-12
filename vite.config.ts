import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Entorno de navegador simulado para las pruebas de componentes.
    environment: 'jsdom',
    // Prepara jest-dom y limpia el estado entre pruebas.
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})

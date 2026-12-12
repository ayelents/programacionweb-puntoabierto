// Preparación común de las pruebas (Vitest + Testing Library).
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useFavoritos } from '../store/favoritos'

afterEach(() => {
  // Desmonta lo renderizado, vacía el almacenamiento local y reinicia los
  // favoritos para que cada prueba empiece desde el mismo estado.
  cleanup()
  localStorage.clear()
  useFavoritos.setState({ favoritos: [] })
})

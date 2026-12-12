// Utilidades compartidas por las pruebas de componentes.
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import type { Cotizacion } from '../types/cripto'

// Renderiza la aplicación completa (con sus rutas) en la dirección indicada.
export function renderizarApp(ruta = '/') {
  const usuario = userEvent.setup()
  const resultado = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
  return { usuario, ...resultado }
}

// Datos de ejemplo ya adaptados, tal como los devuelve el servicio.
export const COTIZACIONES_EJEMPLO: Cotizacion[] = [
  { id: 'bitcoin', nombre: 'Bitcoin', simbolo: 'BTC', moneda: 'usd', precio: 64364, variacion24h: 1.5, capitalizacion: 1.2e12, volumen24h: 3e10 },
  { id: 'ethereum', nombre: 'Ethereum', simbolo: 'ETH', moneda: 'usd', precio: 1802.5, variacion24h: -0.8, capitalizacion: 2.1e11, volumen24h: 9e9 },
  { id: 'solana', nombre: 'Solana', simbolo: 'SOL', moneda: 'usd', precio: 74.39, variacion24h: 0, capitalizacion: 3.4e10, volumen24h: 2e9 },
]

// Promesa que la prueba resuelve o rechaza cuando quiere, para poder
// observar el estado de carga antes del resultado.
export function crearDiferido<T>() {
  let resolver!: (valor: T) => void
  let rechazar!: (motivo: unknown) => void
  const promesa = new Promise<T>((res, rej) => {
    resolver = res
    rechazar = rej
  })
  return { promesa, resolver, rechazar }
}

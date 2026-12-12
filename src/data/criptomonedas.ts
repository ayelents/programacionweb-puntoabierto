import type { CriptoId, Criptomoneda, Moneda } from '../types/cripto'

// Catálogo de criptomonedas admitidas por la aplicación.
export const CRIPTOMONEDAS: readonly Criptomoneda[] = [
  { id: 'bitcoin', nombre: 'Bitcoin', simbolo: 'BTC' },
  { id: 'ethereum', nombre: 'Ethereum', simbolo: 'ETH' },
  { id: 'solana', nombre: 'Solana', simbolo: 'SOL' },
]

// Opciones admitidas para el control de selección de moneda.
export const MONEDAS: readonly { valor: Moneda; etiqueta: string }[] = [
  { valor: 'usd', etiqueta: 'Dólar estadounidense (USD)' },
  { valor: 'eur', etiqueta: 'Euro (EUR)' },
  { valor: 'ars', etiqueta: 'Peso argentino (ARS)' },
]

// Comprueba si un texto (por ejemplo, un parámetro de la URL) es un id admitido.
export function esCriptoId(valor: string | undefined): valor is CriptoId {
  return CRIPTOMONEDAS.some((cripto) => cripto.id === valor)
}

export function buscarCriptomoneda(id: CriptoId): Criptomoneda {
  // El tipo CriptoId garantiza que siempre existe en el catálogo.
  return CRIPTOMONEDAS.find((cripto) => cripto.id === id)!
}

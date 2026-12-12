// Identificadores de las criptomonedas admitidas por la aplicación.
export type CriptoId = 'bitcoin' | 'ethereum' | 'solana'

// Monedas en las que se puede expresar la cotización.
export type Moneda = 'usd' | 'eur' | 'ars'

// Datos de catálogo (no dependen de la API).
export interface Criptomoneda {
  id: CriptoId
  nombre: string
  simbolo: string
}

// Cotización ya procesada, lista para usar en la interfaz.
export interface Cotizacion extends Criptomoneda {
  moneda: Moneda
  precio: number
  variacion24h: number | null
  capitalizacion: number | null
  volumen24h: number | null
}

// Forma cruda que devuelve CoinGecko en /simple/price.
// Ej.: { "bitcoin": { "usd": 64364, "usd_24h_change": -1.2, ... } }
export type PrecioApi = Partial<Record<string, number>>
export type RespuestaApi = Partial<Record<string, PrecioApi>>

import { obtenerCotizaciones, type OpcionesConsulta } from '../services/coingecko'
import type { Cotizacion, Moneda } from '../types/cripto'
import { useConsultaRemota, type ResultadoRemoto } from './useConsultaRemota'

export type ResultadoConsulta = ResultadoRemoto<Cotizacion[]>

// Coordina la información externa de la página de consulta.
// La consulta depende de los parámetros recibidos (que salen de la URL):
// moneda === null significa que todavía no se pidió ninguna consulta.
export function useCotizaciones(moneda: Moneda | null, opciones: OpcionesConsulta = {}) {
  const { simularError = false, simularVacio = false } = opciones
  const clave = moneda === null ? null : `${moneda}|${simularError}|${simularVacio}`

  return useConsultaRemota(
    clave,
    () => obtenerCotizaciones(moneda as Moneda, { simularError, simularVacio }),
    'useCotizaciones',
  )
}

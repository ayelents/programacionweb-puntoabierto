import { obtenerCotizacion, type OpcionesConsulta } from '../services/coingecko'
import type { CriptoId, Cotizacion, Moneda } from '../types/cripto'
import { useConsultaRemota } from './useConsultaRemota'

export type ResultadoDetalle =
  | { estado: 'cargando' }
  | { estado: 'exito'; cotizacion: Cotizacion | null }
  | { estado: 'error'; mensaje: string }

// Coordina la información externa de la página de detalle. Consulta por su
// cuenta a partir del id de la URL, de modo que el detalle se reconstruye al
// recargar o al entrar por un enlace directo.
export function useCotizacion(id: CriptoId, moneda: Moneda, opciones: OpcionesConsulta = {}) {
  const { simularError = false } = opciones
  const { resultado, reintentar } = useConsultaRemota(
    `${id}|${moneda}|${simularError}`,
    () => obtenerCotizacion(id, moneda, { simularError }),
    'useCotizacion',
  )

  // El detalle siempre tiene clave, así que nunca queda en estado 'inicial'.
  let detalle: ResultadoDetalle
  if (resultado.estado === 'exito') {
    detalle = { estado: 'exito', cotizacion: resultado.datos }
  } else if (resultado.estado === 'error') {
    detalle = resultado
  } else {
    detalle = { estado: 'cargando' }
  }

  return { resultado: detalle, reintentar }
}

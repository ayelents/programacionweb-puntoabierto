import { ErrorApi } from '../services/coingecko'

// Textos que ve la persona usuaria cuando falla una consulta.
// No afirman una causa que la aplicación no puede comprobar: cuando el
// navegador bloquea la respuesta (por ejemplo, un 429 sin encabezados CORS),
// no es posible saber si fue la conexión o el límite de consultas.
export const MENSAJES_ERROR = {
  red: 'No se pudo obtener la respuesta del servicio. Puede ser un problema de conexión o que el servicio limitó las consultas por unos minutos. Esperá un momento y volvé a intentar.',
  limite: 'El servicio recibió demasiadas consultas y las limitó por unos minutos. Esperá un momento y volvé a intentar.',
  general: 'Ocurrió un error al consultar el servicio. Intentá nuevamente en unos instantes.',
} as const

export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) {
    if (error.tipo === 'red') return MENSAJES_ERROR.red
    if (error.tipo === 'http' && error.estado === 429) return MENSAJES_ERROR.limite
  }
  return MENSAJES_ERROR.general
}

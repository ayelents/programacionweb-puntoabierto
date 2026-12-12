import { CRIPTOMONEDAS, buscarCriptomoneda } from '../data/criptomonedas'
import type { CriptoId, Cotizacion, Criptomoneda, Moneda, RespuestaApi } from '../types/cripto'
import { registrarDiagnostico } from '../utils/diagnostico'

// Capa de servicios: único lugar de la aplicación que conoce la dirección de
// la API y la forma de su respuesta. Los componentes reciben datos ya
// adaptados (Cotizacion) y no saben cómo se obtuvieron.
const URL_BASE = 'https://api.coingecko.com/api/v3/simple/price'

export interface OpcionesConsulta {
  // Permite reproducir el estado de error (por ejemplo, con ?error en la URL).
  simularError?: boolean
  // Permite reproducir una respuesta correcta pero sin datos (estado vacío).
  simularVacio?: boolean
}

// Error común de la capa de servicios, con un tipo sencillo:
// - 'red': fetch no obtuvo respuesta legible (sin conexión, o el navegador la
//   bloqueó; por ejemplo, un 429 de CoinGecko llega sin encabezados CORS);
// - 'http': hubo respuesta pero con ok: false (se guarda el código);
// - 'formato': la respuesta no tiene la forma esperada;
// - 'simulado': error provocado a propósito (?error en la URL).
export type TipoErrorApi = 'red' | 'http' | 'formato' | 'simulado'

export class ErrorApi extends Error {
  readonly tipo: TipoErrorApi
  readonly estado: number | null

  constructor(mensaje: string, tipo: TipoErrorApi, estado: number | null = null, opciones?: { cause?: unknown }) {
    super(mensaje, opciones)
    this.name = 'ErrorApi'
    this.tipo = tipo
    this.estado = estado
  }
}

export function construirUrl(ids: readonly CriptoId[], moneda: Moneda): string {
  const parametros = new URLSearchParams({
    ids: ids.join(','),
    vs_currencies: moneda,
    include_24hr_change: 'true',
    include_market_cap: 'true',
    include_24hr_vol: 'true',
  })
  return `${URL_BASE}?${parametros.toString()}`
}

// ---------------------------------------------------------------------------
// Solicitud HTTP
// ---------------------------------------------------------------------------

// Memoria de pedidos durante 60 segundos, por dirección consultada.
// La API gratuita limita la cantidad de pedidos por minuto: así, volver del
// detalle o repetir la misma consulta no genera pedidos nuevos. Se guarda la
// promesa, de modo que dos usos simultáneos comparten un único pedido.
// Los errores se quitan de la memoria: un reintento siempre consulta la API.
const DURACION_MEMORIA_MS = 60_000
const memoria = new Map<string, { momento: number; promesa: Promise<RespuestaApi> }>()

// Vacía la memoria (lo usan las pruebas para que no dependan entre sí).
export function vaciarMemoria(): void {
  memoria.clear()
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

async function pedirApi(url: string): Promise<RespuestaApi> {
  registrarDiagnostico('servicio', 'Pedido a la API', url)
  let respuesta: Response
  try {
    respuesta = await fetch(url)
  } catch (error) {
    // fetch se rechaza (TypeError) cuando no hay respuesta legible: sin
    // conexión o respuesta bloqueada por CORS. El código HTTP no es accesible.
    throw new ErrorApi('No se pudo obtener la respuesta del servicio.', 'red', null, { cause: error })
  }
  registrarDiagnostico('servicio', `Respuesta HTTP ${respuesta.status}`, url)

  if (!respuesta.ok) {
    throw new ErrorApi(`No se pudo consultar el servicio (código ${respuesta.status}).`, 'http', respuesta.status)
  }

  const datos: unknown = await respuesta.json()

  if (!esObjeto(datos)) {
    throw new ErrorApi('La respuesta del servicio no tiene el formato esperado.', 'formato', respuesta.status)
  }

  return datos as RespuestaApi
}

async function solicitar(url: string, opciones: OpcionesConsulta): Promise<RespuestaApi> {
  if (opciones.simularError) {
    throw new ErrorApi('Error simulado', 'simulado')
  }

  if (opciones.simularVacio) {
    return {}
  }

  const guardada = memoria.get(url)
  if (guardada && Date.now() - guardada.momento < DURACION_MEMORIA_MS) {
    registrarDiagnostico('servicio', 'Se reutiliza el pedido guardado en memoria', url)
    return guardada.promesa
  }

  const promesa = pedirApi(url)
  memoria.set(url, { momento: Date.now(), promesa })
  promesa.catch((error: unknown) => {
    registrarDiagnostico('servicio', 'El pedido falló y se quita de la memoria', error)
    memoria.delete(url)
  })
  return promesa
}

// ---------------------------------------------------------------------------
// Adaptación de la respuesta
// ---------------------------------------------------------------------------

function numeroONulo(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null
}

// Convierte el registro crudo de una criptomoneda en una Cotizacion.
// Devuelve null si falta el precio en la moneda pedida.
export function adaptarCotizacion(
  cripto: Criptomoneda,
  datos: RespuestaApi,
  moneda: Moneda,
): Cotizacion | null {
  const registro = datos[cripto.id]
  const precio = numeroONulo(registro?.[moneda])

  if (precio === null) {
    return null
  }

  return {
    ...cripto,
    moneda,
    precio,
    variacion24h: numeroONulo(registro?.[`${moneda}_24h_change`]),
    capitalizacion: numeroONulo(registro?.[`${moneda}_market_cap`]),
    volumen24h: numeroONulo(registro?.[`${moneda}_24h_vol`]),
  }
}

// Adapta la respuesta completa al listado de la interfaz, en el orden del
// catálogo. Las criptomonedas sin precio se omiten (puede quedar vacío).
export function adaptarCotizaciones(datos: RespuestaApi, moneda: Moneda): Cotizacion[] {
  return CRIPTOMONEDAS.map((cripto) => adaptarCotizacion(cripto, datos, moneda)).filter(
    (cotizacion): cotizacion is Cotizacion => cotizacion !== null,
  )
}

// ---------------------------------------------------------------------------
// Funciones públicas que usan los hooks
// ---------------------------------------------------------------------------

// Obtiene las cotizaciones de todas las criptomonedas admitidas.
// Devuelve un arreglo vacío si la API responde correctamente pero sin datos.
export async function obtenerCotizaciones(
  moneda: Moneda,
  opciones: OpcionesConsulta = {},
): Promise<Cotizacion[]> {
  const ids = CRIPTOMONEDAS.map((cripto) => cripto.id)
  const datos = await solicitar(construirUrl(ids, moneda), opciones)
  return adaptarCotizaciones(datos, moneda)
}

// Obtiene la cotización de una sola criptomoneda (página de detalle).
// Devuelve null si la API no trae datos para ese id.
export async function obtenerCotizacion(
  id: CriptoId,
  moneda: Moneda,
  opciones: OpcionesConsulta = {},
): Promise<Cotizacion | null> {
  const datos = await solicitar(construirUrl([id], moneda), opciones)
  return adaptarCotizacion(buscarCriptomoneda(id), datos, moneda)
}

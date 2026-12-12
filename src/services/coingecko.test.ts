// D. Pruebas de la función de servicio. fetch se simula: no se realizan
// solicitudes reales a CoinGecko.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ErrorApi, obtenerCotizaciones, vaciarMemoria } from './coingecko'

// Crea una respuesta HTTP simulada con la forma mínima que usa el servicio.
function respuestaHttp(cuerpo: unknown, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => cuerpo } as Response
}

const RESPUESTA_COINGECKO = {
  bitcoin: { usd: 64364, usd_24h_change: 1.5, usd_market_cap: 1.2e12, usd_24h_vol: 3e10 },
  ethereum: { usd: 1802.5, usd_24h_change: -0.8, usd_market_cap: 2.1e11, usd_24h_vol: 9e9 },
  solana: { usd: 74.39, usd_24h_change: 0, usd_market_cap: 3.4e10, usd_24h_vol: 2e9 },
}

describe('servicio obtenerCotizaciones', () => {
  const fetchSimulado = vi.fn<typeof fetch>()

  beforeEach(() => {
    vaciarMemoria()
    fetchSimulado.mockReset()
    vi.stubGlobal('fetch', fetchSimulado)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('con una respuesta exitosa devuelve los datos adaptados y tipados', async () => {
    fetchSimulado.mockResolvedValueOnce(respuestaHttp(RESPUESTA_COINGECKO))

    const cotizaciones = await obtenerCotizaciones('usd')

    // Consulta la API una sola vez, con los parámetros esperados.
    expect(fetchSimulado).toHaveBeenCalledTimes(1)
    const url = new URL(String(fetchSimulado.mock.calls[0][0]))
    expect(url.searchParams.get('ids')).toBe('bitcoin,ethereum,solana')
    expect(url.searchParams.get('vs_currencies')).toBe('usd')

    // La estructura de CoinGecko se transforma en objetos Cotizacion.
    expect(cotizaciones).toHaveLength(3)
    expect(cotizaciones[0]).toEqual({
      id: 'bitcoin',
      nombre: 'Bitcoin',
      simbolo: 'BTC',
      moneda: 'usd',
      precio: 64364,
      variacion24h: 1.5,
      capitalizacion: 1.2e12,
      volumen24h: 3e10,
    })
  })

  test('con ok: false rechaza con un ErrorApi que informa el código HTTP', async () => {
    fetchSimulado.mockResolvedValueOnce(respuestaHttp({ error: 'Too Many Requests' }, { ok: false, status: 429 }))

    const consulta = obtenerCotizaciones('usd')

    await expect(consulta).rejects.toBeInstanceOf(ErrorApi)
    await expect(consulta).rejects.toMatchObject({
      tipo: 'http',
      estado: 429,
      message: 'No se pudo consultar el servicio (código 429).',
    })
  })

  // Caso sugerido en la consulta a la IA (consigna 7): cuando el navegador
  // bloquea la respuesta (por ejemplo, un 429 sin encabezados CORS), fetch se
  // rechaza con TypeError y no hay código HTTP disponible.
  test('si fetch se rechaza (TypeError: Failed to fetch) informa un error de comunicación', async () => {
    fetchSimulado.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const consulta = obtenerCotizaciones('usd')

    await expect(consulta).rejects.toBeInstanceOf(ErrorApi)
    await expect(consulta).rejects.toMatchObject({ tipo: 'red', estado: null })
  })

  test('un error no queda guardado: el reintento vuelve a consultar la API', async () => {
    fetchSimulado
      .mockResolvedValueOnce(respuestaHttp({}, { ok: false, status: 500 }))
      .mockResolvedValueOnce(respuestaHttp(RESPUESTA_COINGECKO))

    await expect(obtenerCotizaciones('usd')).rejects.toBeInstanceOf(ErrorApi)
    await expect(obtenerCotizaciones('usd')).resolves.toHaveLength(3)
    expect(fetchSimulado).toHaveBeenCalledTimes(2)
  })

  test('dos consultas iguales y simultáneas comparten un único pedido', async () => {
    fetchSimulado.mockResolvedValue(respuestaHttp(RESPUESTA_COINGECKO))

    const [primera, segunda] = await Promise.all([obtenerCotizaciones('usd'), obtenerCotizaciones('usd')])

    expect(fetchSimulado).toHaveBeenCalledTimes(1)
    expect(primera).toEqual(segunda)
  })

  test('si la respuesta no trae precios devuelve una lista vacía (ausencia de datos)', async () => {
    fetchSimulado.mockResolvedValueOnce(respuestaHttp({}))

    await expect(obtenerCotizaciones('usd')).resolves.toEqual([])
  })
})

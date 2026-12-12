// B. Consulta de datos y C. Error y recuperación.
// El servicio se simula: las pruebas no realizan solicitudes reales.
import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ErrorApi, obtenerCotizacion, obtenerCotizaciones } from '../services/coingecko'
import type { Cotizacion } from '../types/cripto'
import { MENSAJES_ERROR } from '../utils/mensajes'
import { COTIZACIONES_EJEMPLO, crearDiferido, renderizarApp } from './utilidades'

vi.mock('../services/coingecko', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('../services/coingecko')>()),
  obtenerCotizaciones: vi.fn(),
  obtenerCotizacion: vi.fn(),
}))

const obtenerCotizacionesSimulado = vi.mocked(obtenerCotizaciones)
const obtenerCotizacionSimulado = vi.mocked(obtenerCotizacion)

describe('consulta de cotizaciones', () => {
  beforeEach(() => {
    obtenerCotizacionesSimulado.mockReset()
    obtenerCotizacionSimulado.mockReset()
  })

  test('B. muestra la carga y luego el resultado exitoso', async () => {
    const diferido = crearDiferido<Cotizacion[]>()
    obtenerCotizacionesSimulado.mockReturnValueOnce(diferido.promesa)
    const { usuario } = renderizarApp('/')

    expect(screen.getByRole('status')).toHaveTextContent('Todavía no se realizó ninguna consulta.')

    // La persona completa el formulario y envía la consulta.
    await usuario.selectOptions(screen.getByLabelText('Moneda de cotización'), 'usd')
    await usuario.click(screen.getByRole('button', { name: 'Consultar precios' }))

    // Mientras la respuesta no llega, se informa la carga y el botón se bloquea.
    expect(screen.getByRole('status')).toHaveTextContent('Cargando precios…')
    expect(screen.getByRole('button', { name: 'Consultando…' })).toBeDisabled()

    diferido.resolver(COTIZACIONES_EJEMPLO)

    // Cuando llega la respuesta se muestran las tres criptomonedas.
    const lista = await screen.findByRole('list')
    expect(within(lista).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: /Bitcoin/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ethereum/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Solana/ })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Mostrando 3 de 3 criptomonedas.')
    expect(obtenerCotizacionesSimulado).toHaveBeenCalledWith('usd', expect.anything())
  })

  test('C. ante un error muestra un mensaje comprensible y permite reintentar', async () => {
    obtenerCotizacionesSimulado
      .mockRejectedValueOnce(new Error('Fallo de red simulado'))
      .mockResolvedValueOnce(COTIZACIONES_EJEMPLO)
    const { usuario } = renderizarApp('/?moneda=usd')

    // Aparece el mensaje de error y la acción de reintento.
    expect(await screen.findByText(/Ocurrió un error al consultar/)).toBeInTheDocument()
    const reintentar = screen.getByRole('button', { name: 'Volver a intentar' })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    // Al reintentar, la consulta se repite y se recupera el resultado.
    await usuario.click(reintentar)

    expect(await screen.findByRole('link', { name: /Bitcoin/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Volver a intentar' })).not.toBeInTheDocument()
    expect(obtenerCotizacionesSimulado).toHaveBeenCalledTimes(2)
  })

  // Caso sugerido en la consulta a la IA (consigna 7).
  test('si el navegador bloquea la respuesta, el mensaje no afirma una sola causa y se puede recuperar', async () => {
    obtenerCotizacionesSimulado
      .mockRejectedValueOnce(new ErrorApi('No se pudo obtener la respuesta del servicio.', 'red'))
      .mockResolvedValueOnce(COTIZACIONES_EJEMPLO)
    const { usuario } = renderizarApp('/?moneda=usd')

    expect(await screen.findByRole('status')).toHaveTextContent(MENSAJES_ERROR.red)
    await usuario.click(screen.getByRole('button', { name: 'Volver a intentar' }))
    expect(await screen.findByRole('link', { name: /Bitcoin/ })).toBeInTheDocument()
  })

  test('si el servicio responde 429 visible, informa el límite de consultas', async () => {
    obtenerCotizacionesSimulado.mockRejectedValueOnce(
      new ErrorApi('No se pudo consultar el servicio (código 429).', 'http', 429),
    )
    renderizarApp('/?moneda=usd')

    expect(await screen.findByText(/demasiadas consultas/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver a intentar' })).toBeInTheDocument()
  })

  test('la validación muestra los errores junto a los campos y no consulta', async () => {
    const { usuario } = renderizarApp('/')

    await usuario.type(screen.getByLabelText('Buscar criptomoneda'), ' b ')
    await usuario.click(screen.getByRole('button', { name: 'Consultar precios' }))

    expect(screen.getByLabelText('Buscar criptomoneda')).toHaveAccessibleDescription(/al menos 2 caracteres/)
    expect(screen.getByLabelText('Moneda de cotización')).toHaveAccessibleDescription(/Elegí una de las monedas/)
    expect(screen.getByLabelText('Buscar criptomoneda')).toHaveFocus()
    expect(obtenerCotizacionesSimulado).not.toHaveBeenCalled()
  })

  // Protege la mejora de mantenibilidad (Actividad 4): el detalle usa la misma
  // lógica común de consulta que el listado.
  test('el detalle muestra la carga, informa un error y se recupera al reintentar', async () => {
    const diferido = crearDiferido<Cotizacion | null>()
    obtenerCotizacionSimulado.mockReturnValueOnce(diferido.promesa).mockResolvedValueOnce(COTIZACIONES_EJEMPLO[0])
    const { usuario } = renderizarApp('/criptomonedas/bitcoin?moneda=usd')

    expect(screen.getByRole('status')).toHaveTextContent(/Cargando/)
    diferido.rechazar(new ErrorApi('No se pudo consultar el servicio (código 500).', 'http', 500))

    expect(await screen.findByText(/Ocurrió un error al consultar/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Volver a intentar' }))

    expect(await screen.findByText('Precio actual')).toBeInTheDocument()
    expect(obtenerCotizacionSimulado).toHaveBeenCalledTimes(2)
    expect(obtenerCotizacionSimulado).toHaveBeenLastCalledWith('bitcoin', 'usd', expect.anything())
  })
})

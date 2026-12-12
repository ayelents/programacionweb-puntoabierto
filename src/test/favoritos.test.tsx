// A. Favoritos: marcar y desmarcar desde la interfaz, entre vistas y con
// persistencia. El servicio se simula: no hay solicitudes reales.
import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { obtenerCotizacion, obtenerCotizaciones } from '../services/coingecko'
import { CLAVE_PERSISTENCIA } from '../store/favoritos'
import { COTIZACIONES_EJEMPLO, renderizarApp } from './utilidades'

vi.mock('../services/coingecko', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('../services/coingecko')>()),
  obtenerCotizaciones: vi.fn(),
  obtenerCotizacion: vi.fn(),
}))

const contador = () => screen.getByText(/Favoritos guardados:/)

describe('favoritos', () => {
  beforeEach(() => {
    vi.mocked(obtenerCotizaciones).mockResolvedValue(COTIZACIONES_EJEMPLO)
    vi.mocked(obtenerCotizacion).mockImplementation(async (id) => COTIZACIONES_EJEMPLO.find((c) => c.id === id) ?? null)
  })

  test('A. una persona puede marcar y desmarcar una criptomoneda y la interfaz lo refleja', async () => {
    const { usuario } = renderizarApp('/?moneda=usd')

    const boton = await screen.findByRole('button', { name: 'Favorito Ethereum' })
    const tarjeta = boton.closest('article') as HTMLElement
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    expect(contador()).toHaveTextContent('Favoritos guardados: 0')

    // Marcar
    await usuario.click(boton)
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    expect(within(tarjeta).getByText('Favorita')).toBeInTheDocument()
    expect(contador()).toHaveTextContent('Favoritos guardados: 1')

    // Desmarcar
    await usuario.click(boton)
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    expect(within(tarjeta).queryByText('Favorita')).not.toBeInTheDocument()
    expect(contador()).toHaveTextContent('Favoritos guardados: 0')
  })

  test('lo marcado en el listado aparece en el detalle y lo desmarcado en el detalle vuelve al listado', async () => {
    const { usuario } = renderizarApp('/?moneda=usd')

    await usuario.click(await screen.findByRole('button', { name: 'Favorito Solana' }))
    await usuario.click(screen.getByRole('link', { name: /Solana/ }))

    // Página de detalle: la misma selección.
    expect(await screen.findByRole('heading', { level: 2, name: /Solana/ })).toBeInTheDocument()
    const botonDetalle = screen.getByRole('button', { name: 'Favorito Solana' })
    expect(botonDetalle).toHaveAttribute('aria-pressed', 'true')

    // Se desmarca en el detalle y se vuelve al listado.
    await usuario.click(botonDetalle)
    expect(botonDetalle).toHaveAttribute('aria-pressed', 'false')
    await usuario.click(screen.getByRole('link', { name: /Volver a los resultados/ }))

    expect(await screen.findByRole('button', { name: 'Favorito Solana' })).toHaveAttribute('aria-pressed', 'false')
    expect(contador()).toHaveTextContent('Favoritos guardados: 0')
  })

  test('se persiste solo la lista de favoritos en el almacenamiento local', async () => {
    const { usuario } = renderizarApp('/?moneda=usd')

    await usuario.click(await screen.findByRole('button', { name: 'Favorito Bitcoin' }))

    const guardado = JSON.parse(localStorage.getItem(CLAVE_PERSISTENCIA) ?? '{}')
    expect(guardado.state).toEqual({ favoritos: ['bitcoin'] })
  })
})

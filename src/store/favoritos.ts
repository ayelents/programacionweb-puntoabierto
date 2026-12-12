import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { esCriptoId } from '../data/criptomonedas'
import type { CriptoId } from '../types/cripto'

// Estado global de favoritos: se usa desde el listado, el detalle y el
// encabezado, y debe conservarse después de recargar la aplicación.
interface EstadoFavoritos {
  favoritos: CriptoId[]
  alternarFavorito: (id: CriptoId) => void
}

export const CLAVE_PERSISTENCIA = 'pulso-abierto-favoritos'

export const useFavoritos = create<EstadoFavoritos>()(
  persist(
    (set) => ({
      favoritos: [],
      // Agrega o quita un favorito sin modificar el arreglo anterior.
      alternarFavorito: (id) =>
        set((estado) => ({
          favoritos: estado.favoritos.includes(id)
            ? estado.favoritos.filter((favorito) => favorito !== id)
            : [...estado.favoritos, id],
        })),
    }),
    {
      name: CLAVE_PERSISTENCIA, // clave en localStorage
      // Solo se guarda la lista de favoritos (nunca acciones u otros datos).
      partialize: (estado) => ({ favoritos: estado.favoritos }),
      // Al recuperar, se descartan valores no admitidos (por ejemplo, si el
      // almacenamiento se editó a mano) y se evitan duplicados.
      merge: (persistido, actual) => {
        const guardados = (persistido as { favoritos?: unknown } | undefined)?.favoritos
        const favoritos = Array.isArray(guardados)
          ? [...new Set(guardados.filter((id): id is CriptoId => typeof id === 'string' && esCriptoId(id)))]
          : []
        return { ...actual, favoritos }
      },
    },
  ),
)

// Selectores: cada componente consulta solo lo que necesita.
export const seleccionarFavoritos = (estado: EstadoFavoritos) => estado.favoritos
export const seleccionarCantidadFavoritos = (estado: EstadoFavoritos) => estado.favoritos.length
export const seleccionarAlternarFavorito = (estado: EstadoFavoritos) => estado.alternarFavorito
export const seleccionarEsFavorito = (id: CriptoId) => (estado: EstadoFavoritos) =>
  estado.favoritos.includes(id)

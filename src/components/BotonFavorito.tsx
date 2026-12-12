import { seleccionarAlternarFavorito, seleccionarEsFavorito, useFavoritos } from '../store/favoritos'
import type { CriptoId } from '../types/cripto'

interface BotonFavoritoProps {
  id: CriptoId
  nombre: string
}

// Botón reutilizable (listado y detalle) para marcar o desmarcar un favorito.
// Lee y modifica el store global, así el cambio se refleja en todas las vistas.
function BotonFavorito({ id, nombre }: BotonFavoritoProps) {
  const esFavorito = useFavoritos(seleccionarEsFavorito(id))
  const alternarFavorito = useFavoritos(seleccionarAlternarFavorito)

  return (
    <button type="button" className="boton-favorito" aria-pressed={esFavorito} onClick={() => alternarFavorito(id)}>
      {/* Texto fijo: el estado lo comunican aria-pressed y la estrella. */}
      <span aria-hidden="true">{esFavorito ? '★ ' : '☆ '}</span>
      {/* El espacio va fuera del span: dentro, algunos cálculos del nombre
          accesible lo recortan y el botón se anunciaría "FavoritoBitcoin". */}
      Favorito <span className="visualmente-oculto">{nombre}</span>
    </button>
  )
}

export default BotonFavorito

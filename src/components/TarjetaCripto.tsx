import { Link, useLocation } from 'react-router-dom'
import { seleccionarEsFavorito, useFavoritos } from '../store/favoritos'
import type { Cotizacion } from '../types/cripto'
import { describirVariacion, formatearPrecio, tendencia } from '../utils/formato'
import BotonFavorito from './BotonFavorito'

interface TarjetaCriptoProps {
  cotizacion: Cotizacion
}

// Representa una criptomoneda. El enlace navega al detalle; el botón
// modifica el estado global de favoritos.
function TarjetaCripto({ cotizacion }: TarjetaCriptoProps) {
  const { id, nombre, simbolo, precio, moneda, variacion24h } = cotizacion
  const esFavorito = useFavoritos(seleccionarEsFavorito(id))
  // Se recuerda la búsqueda actual solo para el enlace "Volver" del detalle;
  // el detalle en sí se obtiene a partir de la URL.
  const { search } = useLocation()

  return (
    <article className={esFavorito ? 'tarjeta tarjeta-favorita' : 'tarjeta'}>
      <h3>
        <Link to={`/criptomonedas/${id}?moneda=${moneda}`} state={{ volverA: `/${search}` }}>
          {nombre} <span className="simbolo">({simbolo})</span>
        </Link>
      </h3>
      {esFavorito && (
        <p className="etiqueta-favorita">
          <span aria-hidden="true">★ </span>Favorita
        </p>
      )}
      <p className="precio">{formatearPrecio(precio, moneda)}</p>
      <p className={`variacion variacion-${tendencia(variacion24h)}`}>
        {describirVariacion(variacion24h)}
      </p>
      <BotonFavorito id={id} nombre={nombre} />
    </article>
  )
}

export default TarjetaCripto

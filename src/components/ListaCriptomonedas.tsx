import type { Cotizacion } from '../types/cripto'
import TarjetaCripto from './TarjetaCripto'

interface ListaCriptomonedasProps {
  cotizaciones: Cotizacion[]
}

// Representa la colección ya filtrada que recibe de la página.
function ListaCriptomonedas({ cotizaciones }: ListaCriptomonedasProps) {
  return (
    // role="list" conserva la semántica de lista en Safari al quitar las viñetas.
    <ul className="lista-resultados" role="list">
      {cotizaciones.map((cotizacion) => (
        <li key={cotizacion.id}>
          <TarjetaCripto cotizacion={cotizacion} />
        </li>
      ))}
    </ul>
  )
}

export default ListaCriptomonedas

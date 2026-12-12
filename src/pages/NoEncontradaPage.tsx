import { Link, useLocation } from 'react-router-dom'
import { useFocoAlMontar } from '../hooks/useFocoAlMontar'

// Página para direcciones que no coinciden con ninguna ruta.
function NoEncontradaPage() {
  const { pathname } = useLocation()
  const tituloRef = useFocoAlMontar<HTMLHeadingElement>()

  return (
    <section aria-labelledby="titulo-no-encontrada">
      <title>Pulso Abierto · Página no encontrada</title>
      <h2 id="titulo-no-encontrada" ref={tituloRef} tabIndex={-1}>Página no encontrada</h2>
      <p>
        <span aria-hidden="true">⚠ </span>
        La dirección “{pathname}” no existe en Pulso Abierto.
      </p>
      <p>
        <Link to="/">Ir a la consulta de cotizaciones</Link>
      </p>
    </section>
  )
}

export default NoEncontradaPage

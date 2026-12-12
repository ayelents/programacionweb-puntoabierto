import { useSearchParams } from 'react-router-dom'
import EstadoConsulta from '../components/EstadoConsulta'
import FormularioConsulta, { type EnvioConsulta } from '../components/FormularioConsulta'
import ListaCriptomonedas from '../components/ListaCriptomonedas'
import { useCotizaciones } from '../hooks/useCotizaciones'
import { esquemaConsulta } from '../schemas/consulta'
import { seleccionarFavoritos, useFavoritos } from '../store/favoritos'

// Página de consulta y resultados. El criterio de consulta vive en la URL
// (?q=bit&moneda=usd), así puede recuperarse al volver del detalle, al
// recargar o al compartir el enlace.
function ConsultaPage() {
  const [parametros, setParametros] = useSearchParams()
  const simularError = parametros.has('error')
  const simularVacio = parametros.get('vacio') === '1'
  const qUrl = parametros.get('q') ?? ''
  const monedaUrl = parametros.get('moneda')

  // Los parámetros de la URL se validan con el mismo esquema del formulario.
  const criterio =
    monedaUrl === null ? null : esquemaConsulta.safeParse({ busqueda: qUrl, moneda: monedaUrl })
  const criterioValido = criterio?.success ? criterio.data : null

  const { resultado, reintentar } = useCotizaciones(criterioValido?.moneda ?? null, {
    simularError,
    simularVacio,
  })
  // Solo se lee la lista de favoritos del store global (selector).
  const favoritos = useFavoritos(seleccionarFavoritos)

  function manejarConsulta({ busqueda, moneda, simularVacio }: EnvioConsulta) {
    const nuevos = new URLSearchParams()
    if (busqueda) nuevos.set('q', busqueda)
    nuevos.set('moneda', moneda)
    if (simularVacio) nuevos.set('vacio', '1')
    if (simularError) nuevos.set('error', '')

    if (nuevos.toString() === parametros.toString()) {
      // Mismos parámetros: la URL no cambia, así que se repite la consulta.
      reintentar()
    } else {
      setParametros(nuevos)
    }
  }

  // Datos derivados: se calculan en cada render a partir de los datos
  // originales y del criterio de búsqueda; no se guardan como estado.
  const busqueda = criterioValido?.busqueda ?? ''
  const cotizaciones = resultado.estado === 'exito' ? resultado.datos : []
  const termino = busqueda.toLowerCase()
  const visibles = cotizaciones.filter(
    (cotizacion) =>
      cotizacion.nombre.toLowerCase().includes(termino) ||
      cotizacion.simbolo.toLowerCase().includes(termino),
  )
  const cantidadVisible = visibles.length
  const cantidadFavoritasVisibles = visibles.filter((c) => favoritos.includes(c.id)).length

  return (
    <>
      <title>Pulso Abierto · Consulta de criptomonedas</title>

      <section aria-labelledby="titulo-consulta">
        <h2 id="titulo-consulta">Consultar cotizaciones</h2>
        <FormularioConsulta
          // La key vuelve a crear el formulario cuando cambia la URL (por
          // ejemplo, con el botón Atrás) para que muestre esos valores.
          key={parametros.toString()}
          valoresIniciales={{ busqueda: qUrl, moneda: monedaUrl ?? '', simularVacio }}
          cargando={resultado.estado === 'cargando'}
          onConsultar={manejarConsulta}
        />
      </section>

      <section aria-labelledby="titulo-resultados">
        <h2 id="titulo-resultados">Resultados</h2>
        {criterio !== null && !criterio.success && (
          <p className="mensaje-error">
            <span aria-hidden="true">⚠ </span>
            La dirección contiene parámetros de búsqueda no válidos. Revisá el formulario y volvé a consultar.
          </p>
        )}
        <EstadoConsulta
          resultado={resultado}
          cantidadVisible={cantidadVisible}
          busqueda={busqueda}
          onReintentar={reintentar}
        />
        {cantidadVisible > 0 && (
          <>
            <p className="resumen-favoritas">
              Favoritas en esta vista: {cantidadFavoritasVisibles}
            </p>
            <ListaCriptomonedas cotizaciones={visibles} />
          </>
        )}
      </section>
    </>
  )
}

export default ConsultaPage

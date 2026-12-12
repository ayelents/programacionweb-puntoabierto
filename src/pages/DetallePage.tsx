import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { buscarCriptomoneda, esCriptoId, MONEDAS } from '../data/criptomonedas'
import BotonFavorito from '../components/BotonFavorito'
import { useCotizacion } from '../hooks/useCotizacion'
import { useFocoAlMontar } from '../hooks/useFocoAlMontar'
import { esquemaConsulta } from '../schemas/consulta'
import { seleccionarEsFavorito, useFavoritos } from '../store/favoritos'
import type { CriptoId, Moneda } from '../types/cripto'
import {
  describirVariacion,
  formatearNumeroCompacto,
  formatearPrecio,
  tendencia,
} from '../utils/formato'

// Enlace para volver: si se llegó desde el listado, conserva esa búsqueda;
// si se entró por enlace directo, vuelve al inicio.
function useDestinoVolver(): string {
  const { state } = useLocation()
  const volverA = (state as { volverA?: unknown } | null)?.volverA
  return typeof volverA === 'string' && volverA.startsWith('/') ? volverA : '/'
}

// Página de detalle: obtiene el id desde la URL y comprueba que sea admitido.
function DetallePage() {
  const { id } = useParams()
  const destino = useDestinoVolver()

  if (!esCriptoId(id)) {
    return <CriptomonedaInexistente id={id} destino={destino} />
  }

  // La key vuelve a montar el detalle si cambia el id (y mueve el foco otra vez).
  return <DetalleCriptomoneda key={id} id={id} destino={destino} />
}

interface CriptomonedaInexistenteProps {
  id: string | undefined
  destino: string
}

function CriptomonedaInexistente({ id, destino }: CriptomonedaInexistenteProps) {
  const tituloRef = useFocoAlMontar<HTMLHeadingElement>()

  return (
    <section aria-labelledby="titulo-detalle">
      <title>Pulso Abierto · Criptomoneda no encontrada</title>
      <h2 id="titulo-detalle" ref={tituloRef} tabIndex={-1}>
        Criptomoneda no encontrada
      </h2>
      <p>
        <span aria-hidden="true">⚠ </span>
        No existe una criptomoneda con el identificador “{id}” en Pulso Abierto. Las
        disponibles son Bitcoin, Ethereum y Solana.
      </p>
      <p>
        <Link to={destino}>Volver a la consulta</Link>
      </p>
    </section>
  )
}

interface DetalleCriptomonedaProps {
  id: CriptoId
  destino: string
}

function DetalleCriptomoneda({ id, destino }: DetalleCriptomonedaProps) {
  const [parametros] = useSearchParams()
  // La moneda de la URL se valida con el mismo esquema; si no es válida se usa USD.
  const monedaValidada = esquemaConsulta.shape.moneda.safeParse(parametros.get('moneda'))
  const moneda: Moneda = monedaValidada.success ? monedaValidada.data : 'usd'
  const etiquetaMoneda = MONEDAS.find((opcion) => opcion.valor === moneda)?.etiqueta

  const { nombre, simbolo } = buscarCriptomoneda(id)
  const { resultado, reintentar } = useCotizacion(id, moneda, {
    simularError: parametros.has('error'),
  })
  const tituloRef = useFocoAlMontar<HTMLHeadingElement>()
  const esFavorito = useFavoritos(seleccionarEsFavorito(id))

  return (
    <section aria-labelledby="titulo-detalle">
      <title>{`Pulso Abierto · ${nombre}`}</title>
      <p>
        <Link to={destino}>
          <span aria-hidden="true">← </span>Volver a los resultados
        </Link>
      </p>
      <h2 id="titulo-detalle" ref={tituloRef} tabIndex={-1}>
        {nombre} <span className="simbolo">({simbolo})</span>
      </h2>
      <div className="favorito-detalle">
        {esFavorito && (
          <p className="etiqueta-favorita">
            <span aria-hidden="true">★ </span>Favorita
          </p>
        )}
        <BotonFavorito id={id} nombre={nombre} />
      </div>

      <div className={`estado estado-${resultado.estado}`}>
        <p role="status" aria-live="polite">
          {resultado.estado === 'cargando' && 'Cargando información…'}
          {resultado.estado === 'error' && (
            <>
              <span aria-hidden="true">⚠ </span>
              {resultado.mensaje}
            </>
          )}
          {resultado.estado === 'exito' &&
            (resultado.cotizacion === null
              ? 'La consulta fue correcta, pero no hay datos disponibles para esta criptomoneda.'
              : `Cotización en ${etiquetaMoneda}.`)}
        </p>
        {resultado.estado === 'error' && (
          <button type="button" onClick={reintentar}>
            Volver a intentar
          </button>
        )}
      </div>

      {resultado.estado === 'exito' && resultado.cotizacion !== null && (
        <dl className="detalle-datos">
          <div>
            <dt>Precio actual</dt>
            <dd className="precio">{formatearPrecio(resultado.cotizacion.precio, moneda)}</dd>
          </div>
          <div>
            <dt>Variación en 24 horas</dt>
            <dd className={`variacion variacion-${tendencia(resultado.cotizacion.variacion24h)}`}>
              {describirVariacion(resultado.cotizacion.variacion24h)}
            </dd>
          </div>
          <div>
            <dt>Capitalización de mercado</dt>
            <dd>
              {resultado.cotizacion.capitalizacion === null
                ? 'Sin datos'
                : formatearNumeroCompacto(resultado.cotizacion.capitalizacion, moneda)}
            </dd>
          </div>
          <div>
            <dt>Volumen operado en 24 horas</dt>
            <dd>
              {resultado.cotizacion.volumen24h === null
                ? 'Sin datos'
                : formatearNumeroCompacto(resultado.cotizacion.volumen24h, moneda)}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}

export default DetallePage

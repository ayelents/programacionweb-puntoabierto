import type { ResultadoConsulta } from '../hooks/useCotizaciones'

interface EstadoConsultaProps {
  resultado: ResultadoConsulta
  cantidadVisible: number
  busqueda: string
  onReintentar: () => void
}

// Comunica el estado de la operación con un texto distinto para cada caso.
// La región aria-live anuncia los cambios a los lectores de pantalla.
function EstadoConsulta({ resultado, cantidadVisible, busqueda, onReintentar }: EstadoConsultaProps) {
  let mensaje: string

  switch (resultado.estado) {
    case 'inicial':
      mensaje = 'Todavía no se realizó ninguna consulta.'
      break
    case 'cargando':
      mensaje = 'Cargando precios…'
      break
    case 'error':
      mensaje = resultado.mensaje
      break
    case 'exito': {
      const total = resultado.datos.length
      if (total === 0) {
        mensaje = 'La consulta fue correcta, pero no hay resultados.'
      } else if (cantidadVisible === 0) {
        mensaje = `Ninguna criptomoneda coincide con “${busqueda}”.`
      } else {
        mensaje = `Mostrando ${cantidadVisible} de ${total} criptomonedas.`
      }
      break
    }
  }

  return (
    <div className={`estado estado-${resultado.estado}`}>
      <p role="status" aria-live="polite">
        {resultado.estado === 'error' && <span aria-hidden="true">⚠ </span>}
        {mensaje}
      </p>
      {resultado.estado === 'error' && (
        <button type="button" onClick={onReintentar}>
          Volver a intentar
        </button>
      )}
    </div>
  )
}

export default EstadoConsulta

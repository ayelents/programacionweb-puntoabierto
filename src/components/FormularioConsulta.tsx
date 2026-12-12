import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { z } from 'zod'
import { MONEDAS } from '../data/criptomonedas'
import { esquemaConsulta, type DatosConsulta } from '../schemas/consulta'

export interface EnvioConsulta extends DatosConsulta {
  simularVacio: boolean
}

export interface ValoresFormulario {
  busqueda: string
  moneda: string
  simularVacio: boolean
}

interface FormularioConsultaProps {
  valoresIniciales: ValoresFormulario
  cargando: boolean
  onConsultar: (datos: EnvioConsulta) => void
}

type ErroresCampos = Partial<Record<keyof DatosConsulta, string>>

// Formulario controlado: los valores que se están editando viven en el estado
// de este componente (solo él los usa) y se envían mediante onConsultar.
// Los valores iniciales llegan desde la URL a través de la página.
function FormularioConsulta({ valoresIniciales, cargando, onConsultar }: FormularioConsultaProps) {
  const [busqueda, setBusqueda] = useState(valoresIniciales.busqueda)
  const [moneda, setMoneda] = useState(valoresIniciales.moneda)
  const [simularVacio, setSimularVacio] = useState(valoresIniciales.simularVacio)
  const [errores, setErrores] = useState<ErroresCampos>({})
  // Referencias solo para mover el foco al primer campo con error.
  const busquedaRef = useRef<HTMLInputElement>(null)
  const monedaRef = useRef<HTMLSelectElement>(null)

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaConsulta.safeParse({ busqueda, moneda })

    if (!resultado.success) {
      const { fieldErrors } = z.flattenError(resultado.error)
      setErrores({
        busqueda: fieldErrors.busqueda?.[0],
        moneda: fieldErrors.moneda?.[0],
      })
      if (fieldErrors.busqueda) busquedaRef.current?.focus()
      else monedaRef.current?.focus()
      return // No se ejecuta la consulta hasta que los datos sean válidos.
    }

    setErrores({})
    onConsultar({ ...resultado.data, simularVacio })
  }

  const errorBusqueda = errores.busqueda
  const errorMoneda = errores.moneda

  return (
    <form onSubmit={manejarEnvio} noValidate>
      <div className="campo">
        <label htmlFor="busqueda">Buscar criptomoneda</label>
        <input
          id="busqueda"
          ref={busquedaRef}
          name="busqueda"
          type="text"
          value={busqueda}
          onChange={(evento: ChangeEvent<HTMLInputElement>) => setBusqueda(evento.target.value)}
          aria-invalid={errorBusqueda ? true : undefined}
          aria-describedby={errorBusqueda ? 'ayuda-busqueda error-busqueda' : 'ayuda-busqueda'}
          autoComplete="off"
        />
        <p id="ayuda-busqueda" className="ayuda">
          Opcional. Por ejemplo: “bit” o “sol”. Dejalo vacío para ver todas.
        </p>
        {errorBusqueda && (
          <p id="error-busqueda" className="mensaje-error">
            <span aria-hidden="true">⚠ </span>Error: {errorBusqueda}
          </p>
        )}
      </div>

      <div className="campo">
        <label htmlFor="moneda">Moneda de cotización</label>
        <select
          id="moneda"
          ref={monedaRef}
          name="moneda"
          value={moneda}
          onChange={(evento: ChangeEvent<HTMLSelectElement>) => setMoneda(evento.target.value)}
          aria-invalid={errorMoneda ? true : undefined}
          aria-describedby={errorMoneda ? 'error-moneda' : undefined}
        >
          <option value="">Elegí una moneda</option>
          {MONEDAS.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
        {errorMoneda && (
          <p id="error-moneda" className="mensaje-error">
            <span aria-hidden="true">⚠ </span>Error: {errorMoneda}
          </p>
        )}
      </div>

      <div className="campo campo-casilla">
        <input
          id="simular-vacio"
          type="checkbox"
          checked={simularVacio}
          onChange={(evento: ChangeEvent<HTMLInputElement>) => setSimularVacio(evento.target.checked)}
        />
        <label htmlFor="simular-vacio">Simular respuesta vacía</label>
      </div>

      <button type="submit" disabled={cargando}>
        {cargando ? 'Consultando…' : 'Consultar precios'}
      </button>
    </form>
  )
}

export default FormularioConsulta

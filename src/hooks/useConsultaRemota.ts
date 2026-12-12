import { useEffect, useEffectEvent, useState } from 'react'
import { mensajeDeError } from '../utils/mensajes'
import { registrarDiagnostico } from '../utils/diagnostico'

// Estado de una consulta remota como unión discriminada: cada caso tiene
// solo los datos que le corresponden.
export type ResultadoRemoto<T> =
  | { estado: 'inicial' }
  | { estado: 'cargando' }
  | { estado: 'exito'; datos: T }
  | { estado: 'error'; mensaje: string }

// Última respuesta recibida, junto con la clave de la solicitud que la produjo.
type Respuesta<T> =
  | { clave: string; tipo: 'exito'; datos: T }
  | { clave: string; tipo: 'error'; mensaje: string }

// Lógica común de las consultas al servicio (listado y detalle):
// - `clave` identifica la solicitud y debe incluir TODOS los parámetros de
//   los que depende `cargar`; si es null, todavía no se pidió nada.
// - Si la clave cambia antes de que llegue la respuesta, la anterior se ignora.
// - "Cargando" no se guarda: se deriva de que la respuesta no corresponde a la
//   solicitud actual.
// - `reintentar` repite la solicitud actual.
export function useConsultaRemota<T>(clave: string | null, cargar: () => Promise<T>, origen: string) {
  const [intento, setIntento] = useState(0)
  const [respuesta, setRespuesta] = useState<Respuesta<T> | null>(null)

  const claveSolicitud = clave === null ? null : `${clave}|${intento}`

  // `cargar` se crea en cada render; como evento de efecto siempre usa la
  // versión más reciente sin volver a disparar la consulta. Lo que decide
  // cuándo consultar es la clave.
  const ejecutarCarga = useEffectEvent(cargar)

  useEffect(() => {
    if (claveSolicitud === null) {
      return
    }

    let ignorar = false
    registrarDiagnostico(origen, 'Efecto iniciado', claveSolicitud)

    ejecutarCarga()
      .then((datos) => {
        if (!ignorar) setRespuesta({ clave: claveSolicitud, tipo: 'exito', datos })
        else registrarDiagnostico(origen, 'Respuesta descartada (solicitud anterior)', claveSolicitud)
      })
      .catch((error: unknown) => {
        registrarDiagnostico(origen, 'Error en la consulta', error)
        if (!ignorar) setRespuesta({ clave: claveSolicitud, tipo: 'error', mensaje: mensajeDeError(error) })
      })

    return () => {
      registrarDiagnostico(origen, 'Limpieza del efecto', claveSolicitud)
      ignorar = true
    }
  }, [claveSolicitud, origen])

  let resultado: ResultadoRemoto<T>
  if (claveSolicitud === null) {
    resultado = { estado: 'inicial' }
  } else if (respuesta === null || respuesta.clave !== claveSolicitud) {
    resultado = { estado: 'cargando' }
  } else if (respuesta.tipo === 'error') {
    resultado = { estado: 'error', mensaje: respuesta.mensaje }
  } else {
    resultado = { estado: 'exito', datos: respuesta.datos }
  }

  // Depende del valor previo: forma funcional.
  function reintentar() {
    setIntento((anterior) => anterior + 1)
  }

  return { resultado, reintentar }
}

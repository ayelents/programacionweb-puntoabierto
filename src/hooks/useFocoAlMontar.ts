import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Mueve el foco al elemento indicado cuando la página se muestra después de
// navegar dentro de la aplicación. Así el lector de pantalla anuncia el nuevo
// título y la navegación con teclado continúa desde el contenido nuevo.
// En la carga inicial (location.key === 'default') no se mueve el foco, para
// respetar el orden natural de la página.
// (El foco no puede expresarse de forma declarativa, por eso se usa una ref.)
export function useFocoAlMontar<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const { key } = useLocation()
  const esCargaInicial = key === 'default'

  useEffect(() => {
    if (!esCargaInicial) {
      ref.current?.focus()
    }
  }, [esCargaInicial])

  return ref
}

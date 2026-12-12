// Registro de diagnóstico en la consola del navegador.
// Solo funciona en desarrollo y cuando se activa a mano desde la consola:
//   localStorage.setItem('pulso-abierto-diagnostico', '1')   // activar
//   localStorage.removeItem('pulso-abierto-diagnostico')     // desactivar
// Sirve para observar cuántos pedidos se hacen a la API y cuándo se
// ejecutan o se limpian los efectos de los hooks.
export const CLAVE_DIAGNOSTICO = 'pulso-abierto-diagnostico'

function diagnosticoActivo(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    return localStorage.getItem(CLAVE_DIAGNOSTICO) === '1'
  } catch {
    return false
  }
}

export function registrarDiagnostico(origen: string, mensaje: string, ...datos: unknown[]): void {
  if (diagnosticoActivo()) {
    console.info(`[${origen}] ${mensaje}`, ...datos)
  }
}

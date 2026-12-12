import type { Moneda } from '../types/cripto'

export function formatearPrecio(valor: number, moneda: Moneda): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: moneda.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(valor)
}

// Cifras grandes con la palabra completa ("US$ 930 mil millones", "$ 1551 billones")
// en lugar de abreviaturas como "B", que pueden confundirse con el "billion" inglés.
// El formato de moneda ignora compactDisplay: 'long', por eso se arma en dos partes.
export function formatearNumeroCompacto(valor: number, moneda: Moneda): string {
  const simbolo =
    new Intl.NumberFormat('es-AR', { style: 'currency', currency: moneda.toUpperCase() })
      .formatToParts(0)
      .find((parte) => parte.type === 'currency')?.value ?? moneda.toUpperCase()

  const cifra = new Intl.NumberFormat('es-AR', {
    notation: 'compact',
    compactDisplay: 'long',
    maximumFractionDigits: 2,
  }).format(valor)

  return `${simbolo} ${cifra}`
}

// Texto de la variación que no depende del color: incluye flecha y palabra.
export function describirVariacion(variacion: number | null): string {
  if (variacion === null) {
    return 'Sin datos de variación'
  }

  const porcentaje = new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 2,
  }).format(Math.abs(variacion))

  if (variacion > 0) return `▲ Sube ${porcentaje} % en 24 h`
  if (variacion < 0) return `▼ Baja ${porcentaje} % en 24 h`
  return `Sin cambios en 24 h`
}

export function tendencia(variacion: number | null): 'sube' | 'baja' | 'neutra' {
  if (variacion === null || variacion === 0) return 'neutra'
  return variacion > 0 ? 'sube' : 'baja'
}

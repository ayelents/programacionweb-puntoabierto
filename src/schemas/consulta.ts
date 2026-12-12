import { z } from 'zod'

export const MINIMO_CARACTERES = 2

// Reglas del formulario de consulta:
// 1. La búsqueda es opcional, pero si se escribe algo debe tener al menos
//    MINIMO_CARACTERES caracteres después de quitar los espacios sobrantes.
// 2. La moneda debe ser una de las opciones admitidas.
export const esquemaConsulta = z.object({
  busqueda: z
    .string()
    .trim()
    .refine((valor) => valor.length === 0 || valor.length >= MINIMO_CARACTERES, {
      error: `Escribí al menos ${MINIMO_CARACTERES} caracteres o dejá el campo vacío para ver todas.`,
    }),
  moneda: z.enum(['usd', 'eur', 'ars'], {
    error: 'Elegí una de las monedas disponibles.',
  }),
})

// Datos ya validados (con la búsqueda sin espacios sobrantes).
export type DatosConsulta = z.infer<typeof esquemaConsulta>

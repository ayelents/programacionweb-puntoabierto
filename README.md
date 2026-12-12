# Pulso Abierto: consulta de criptomonedas

Aplicación web que consulta en tiempo real los precios de **Bitcoin, Ethereum y Solana** mediante la
API pública de CoinGecko. Permite buscar y filtrar por moneda de cotización (dólar, euro o peso
argentino), ver el detalle de cada criptomoneda y marcar favoritas, que se conservan al cambiar de
vista y al recargar la página.

- **Aplicación publicada:** https://seoaneayelenmodulo4.vercel.app/
- **Repositorio:** https://github.com/ayelents/programacionweb-puntoabierto

## Funcionalidades
- Formulario controlado con validación (Zod) y mensajes junto a cada campo.
- Búsqueda guardada en la URL (`/?q=bit&moneda=usd`): se puede compartir, recargar y volver atrás.
- Listado, detalle por ruta (`/criptomonedas/:id`) y página para direcciones inexistentes.
- Estados de inicio, carga, resultado, ausencia de datos y error con «Volver a intentar».
- **Favoritos con estado global** (Zustand) y **persistencia** en `localStorage` (solo la lista de favoritos).
- Capa de servicios con errores tipados y memoria de 60 segundos para no superar el límite de la API.
- Accesibilidad (etiquetas, regiones de estado, foco, navegación por teclado) y diseño adaptable.

## Tecnologías
| Uso | Tecnología |
|---|---|
| Interfaz | React 19, TypeScript |
| Herramienta de construcción | Vite 8 |
| Rutas | React Router 7 |
| Validación | Zod 4 |
| Estado global y persistencia | Zustand 5 (`persist`) |
| Pruebas | Vitest 5, Testing Library, jsdom |
| Revisión estática | oxlint |
| Publicación | GitHub + Vercel |

## Requisitos
Node.js 20.19 o superior (probado con Node 24) y npm.

## Instalación
```bash
git clone https://github.com/ayelents/programacionweb-puntoabierto.git
cd programacionweb-puntoabierto
npm install
```

## Comandos
| Acción | Comando | Detalle |
|---|---|---|
| Desarrollo | `npm run dev` | servidor local en http://localhost:5173 |
| Pruebas | `npm run test` | ejecuta las pruebas una vez (`npm run test:watch` para modo observación) |
| Compilación | `npm run build` | comprueba los tipos y genera la versión de producción en `dist/` |
| Vista previa | `npm run preview` | sirve `dist/` en http://localhost:4173 |
| Revisión estática | `npm run lint` | oxlint |

Las pruebas no realizan solicitudes reales a CoinGecko: `fetch` y el servicio se simulan.

## Variables de entorno
**No requiere variables de entorno.** La API de CoinGecko utilizada es pública y no usa clave.
Si en el futuro se agregara alguna, el archivo `.env` está excluido del repositorio en `.gitignore`.

## API utilizada
- Endpoint: `https://api.coingecko.com/api/v3/simple/price` (GET, sin clave)
- Parámetros: `ids` (`bitcoin,ethereum,solana`), `vs_currencies` (`usd`, `eur` o `ars`),
  `include_24hr_change`, `include_market_cap`, `include_24hr_vol`.

La API gratuita admite pocos pedidos por minuto. El servicio guarda cada pedido durante 60 segundos
y lo comparte entre solicitudes iguales. Cuando se supera el límite, CoinGecko responde 429 sin
encabezados CORS y el navegador bloquea la respuesta; la aplicación lo informa con un mensaje que
contempla esa posibilidad y ofrece «Volver a intentar».

## Rutas
| Ruta | Página |
|---|---|
| `/` | Consulta y resultados |
| `/criptomonedas/:id` | Detalle de `bitcoin`, `ethereum` o `solana` (admite `?moneda=ars`) |
| cualquier otra | Página para direcciones inexistentes |

## Estructura
```
src/
  main.tsx, App.tsx       punto de entrada, encabezado (contador de favoritos) y rutas
  store/favoritos.ts      store de Zustand con persistencia y selectores
  services/coingecko.ts   acceso a la API: fetch, response.ok, JSON, adaptación, ErrorApi, memoria
  hooks/                  useConsultaRemota (lógica común), useCotizaciones, useCotizacion, useFocoAlMontar
  components/             FormularioConsulta, EstadoConsulta, ListaCriptomonedas, TarjetaCripto, BotonFavorito
  pages/                  ConsultaPage, DetallePage, NoEncontradaPage
  schemas/consulta.ts     esquema Zod del formulario
  utils/                  formato, mensajes de error, registro de diagnóstico
  test/                   configuración y pruebas de componentes
docs/                     análisis de estado, diagnóstico, consulta a la IA y evidencias (evidencia-7: recorridos de la Actividad 4)
capturas/                 capturas de las vistas principales
vercel.json               configuración de publicación (compilación, salida y rutas)
```

## Estados de la interfaz y cómo reproducirlos
- Error: agregar `error` a la URL, por ejemplo `/?moneda=usd&error`.
- Respuesta vacía: marcar «Simular respuesta vacía» en el formulario.

En desarrollo se puede activar un registro de diagnóstico en la consola del navegador con
`localStorage.setItem('pulso-abierto-diagnostico', '1')` (y desactivarlo con `removeItem`).

## Publicación en Vercel
- Proyecto importado desde el repositorio de GitHub (rama `main`).
- Framework: Vite · Comando de compilación: `npm run build` · Carpeta de salida: `dist`.
- Variables de entorno: ninguna.
- `vercel.json` redirige todas las rutas a `index.html`. Sin esa regla, abrir o recargar
  directamente `/criptomonedas/bitcoin` en el sitio publicado devuelve un 404 del servidor, porque
  ese archivo no existe en `dist/`: las rutas las resuelve React Router en el navegador.

## Mejora de mantenibilidad (Actividad 4)
**Problema detectado.** `useCotizaciones` (listado) y `useCotizacion` (detalle) repetían casi línea
por línea la misma lógica: armar la clave de la solicitud, contar reintentos, ignorar respuestas de
solicitudes anteriores, traducir el error a un mensaje y derivar el estado
(inicial / cargando / éxito / error). Cualquier corrección había que hacerla dos veces, y ya se
habían desalineado: el detalle no tenía el registro de diagnóstico.

**Cambio realizado.** Se extrajo esa lógica a un único hook genérico,
`src/hooks/useConsultaRemota.ts` (`useConsultaRemota<T>(clave, cargar, origen)`). Los dos hooks
quedaron como adaptadores de pocas líneas que indican qué consultar, y conservan exactamente su
interfaz pública (`{ resultado, reintentar }` y los mismos tipos), por lo que ningún componente ni
página cambió. La función de carga se usa con `useEffectEvent`, de modo que lo que decide cuándo
consultar es solo la clave. No se modificó el comportamiento visible.

**Cómo se comprobó que no hubo regresiones.**
- `npm run test`: las 14 pruebas existentes siguen pasando, y se agregó una que cubre la carga,
  el error y el reintento del detalle (15 de 15).
- `npm run lint` sin advertencias y `npm run build` sin errores de tipos.
- Recorridos en el navegador antes y después del cambio (consulta, detalle y regreso, favoritos,
  recarga, validación, vista móvil y escritorio) con los mismos resultados.

## Verificación final
| Comprobación | Resultado |
|---|---|
| Pruebas ejecutadas | `npm run test`: 3 archivos, 15 pruebas, todas correctas |
| Revisión estática | `npm run lint`: sin errores ni advertencias |
| Build generado | `npm run build`: compilación de tipos y empaquetado correctos en `dist/` |
| Preview comprobado | `npm run preview` (http://localhost:4173): carga, consulta, navegación al detalle y regreso, recarga de una ruta de detalle, favoritos persistentes, validación, vista móvil, sin errores bloqueantes en consola |
| Despliegue realizado | Vercel, desde la rama `main` de GitHub (Vite, `npm run build`, salida `dist`, sin variables de entorno). En https://seoaneayelenmodulo4.vercel.app/ se comprobó: la aplicación carga, la API responde, listado → detalle → regreso, una ruta de detalle se abre y se recarga directamente, favoritos que persisten tras recargar, validación del formulario, vista móvil (390 px) y escritorio, página 404 y consola sin errores (14 de 14 comprobaciones). No hubo problemas exclusivos de la publicación. |
| Fecha de verificación | 12/12/2026 |

# Consulta a una herramienta de IA (consigna 7)

**Herramienta:** Claude (Anthropic), mediante Claude Code. Es la misma herramienta que asistió
durante el desarrollo, así que la consulta no fue del todo independiente del contexto del proyecto.
Para compensarlo, su respuesta se trató como hipótesis y se verificó con evidencia propia antes de
aplicar cambios.

## Información proporcionada
El mensaje de error copiado de la consola del navegador (registro completo en
`docs/evidencias/evidencia-4-error-429.txt`), junto con el contexto mínimo: aplicación React + Vite
que consulta la API pública de CoinGecko con `fetch`; el error aparece a veces y la misma consulta
suele funcionar.

```
Access to fetch at 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin%2Cethereum%2Csolana&vs_currencies=eur&...'
from origin 'http://localhost:5181' has been blocked by CORS policy: No 'Access-Control-Allow-Origin'
header is present on the requested resource.
Failed to load resource: net::ERR_FAILED
TypeError: Failed to fetch
```

## Consulta realizada
> ¿Cómo interpretás este error? ¿Qué causas posibles ves? ¿Qué caso de prueba me sugerís para cubrirlo?

## Síntesis de la propuesta recibida
- **Interpretación:** el mensaje de CORS es un síntoma. El navegador bloqueó una respuesta que no
  traía `Access-Control-Allow-Origin`. Como la consulta normalmente funciona, lo más probable es que
  sea una respuesta de error generada sin encabezados CORS. `fetch` se rechaza con `TypeError`, no
  se puede leer el código HTTP y `response.ok` nunca se evalúa.
- **Causas posibles:** (1) límite de pedidos (HTTP 429); (2) bloqueo del firewall del proveedor;
  (3) error temporal del servidor (5xx); (4) problema real de red o una extensión que bloquea el
  pedido; (5) URL incorrecta, poco probable.
- **Cómo confirmarlo:** pestaña Network y la misma URL con `curl`, que no aplica CORS.
- **Desaconsejado:** `mode: 'no-cors'` (respuesta opaca), agregar encabezados desde el cliente y
  reintentos automáticos en bucle.
- **Sugerencias:** tratar el `TypeError` como error de comunicación; un mensaje que contemple
  conexión o límite y sugiera esperar; reducir pedidos; opcionalmente, un proxy de Vite en desarrollo.
- **Caso de prueba sugerido:** simular `fetch` rechazado con `TypeError('Failed to fetch')` y
  comprobar el error del servicio, el mensaje en pantalla y la recuperación con «Volver a intentar».
  Agregar un caso con `ok: false` y código 429.

## Qué se aceptó, modificó o rechazó
| Propuesta | Decisión | Motivo |
|---|---|---|
| CORS como síntoma; causa probable: 429 | **Aceptada** | Verificada antes de cambiar código: `curl` a la misma URL devolvió `HTTP/1.1 429 Too Many Requests`, `Retry-After: 56` y ningún encabezado `Access-Control-Allow-Origin`. |
| Tratar el `TypeError` como error de comunicación | **Aceptada** | `ErrorApi` incorpora un `tipo` sencillo (`red`, `http`, `formato`, `simulado`); `fetch` rechazado → `tipo: 'red'`. |
| Mensaje que contemple conexión o límite | **Modificada** | La app no puede distinguir ambas causas, así que el texto no afirma ninguna: «No se pudo obtener la respuesta del servicio. Puede ser un problema de conexión o que el servicio limitó las consultas por unos minutos. Esperá un momento y volvé a intentar.» Para un 429 visible (`ok: false`) se muestra un mensaje específico sobre el límite. El mensaje anterior («Revisá tu conexión») inducía a error. |
| Casos de prueba sugeridos | **Aceptados** | Prueba del servicio con `TypeError` y pruebas de interfaz para el error de comunicación (con recuperación) y para el 429. |
| `mode: 'no-cors'`, encabezados desde el cliente, reintentos automáticos | **Rechazados** (la IA también los desaconsejaba) | Impiden leer el JSON, no tienen efecto o agravan el límite. |
| Proxy de Vite para ver el código real | **Rechazada** | Solo funciona en desarrollo: en producción requeriría un servidor propio. Excede lo pedido y la consigna indica no crear un cliente HTTP genérico. |

## Verificación técnica de la decisión final
1. **Pruebas automatizadas:** `npm test` → 14 pruebas correctas, 3 nuevas:
   - `coingecko.test.ts`: «si fetch se rechaza (TypeError: Failed to fetch) informa un error de comunicación»;
   - `consulta.test.tsx`: «si el navegador bloquea la respuesta, el mensaje no afirma una sola causa y se puede recuperar» y «si el servicio responde 429 visible, informa el límite de consultas».
2. **Las pruebas detectan la falla:** al quitar a propósito la conversión del `TypeError`, la prueba
   del servicio falla; al restaurar el código, vuelve a pasar.
3. **Navegador real** (`docs/evidencias/evidencia-5-verificacion-ia.txt` y capturas `ia-01`/`ia-02`):
   con el límite superado mediante una ráfaga controlada, la consola mostró el mismo error de CORS y
   la pantalla el mensaje nuevo con «Volver a intentar». Tras esperar 65 segundos, el reintento obtuvo
   HTTP 200 y mostró las tres criptomonedas.

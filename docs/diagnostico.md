# Diagnóstico técnico (consigna 6)

## Problema: solicitud repetida a la API al cargar la página

**Herramientas:** consola del navegador (Chrome), registro de diagnóstico de la aplicación
(`localStorage.setItem('pulso-abierto-diagnostico', '1')`), pestaña de red y git para aislar el cambio.
Registros completos en `docs/evidencias/`.

### 1. Situación reproducida
Se reprodujo de forma controlada la carga de `/?moneda=usd` en modo desarrollo, con la memoria del
servicio en su versión anterior a la corrección: guardaba la respuesta recién cuando el pedido
terminaba. La versión se aisló en la rama de git `diagnostico/pedido-repetido`.

### 2. Qué se esperaba
Un único pedido a CoinGecko por cada carga de la página.

### 3. Qué ocurrió
Se realizaron **dos pedidos idénticos** casi al mismo tiempo. Las dos respuestas llegaron con
HTTP 200 y una de ellas se descartó. Con el límite de unos cinco pedidos por minuto de la API
gratuita, cada visita consumía el doble de cupo.

### 4. Evidencia observada (`evidencia-1-antes.txt`)
```
+1647 ms  [useCotizaciones] Efecto iniciado usd|false|false|0
+1649 ms  [servicio] Pedido a la API https://api.coingecko.com/...vs_currencies=usd...
+1650 ms  [useCotizaciones] Limpieza del efecto usd|false|false|0
+1651 ms  [useCotizaciones] Efecto iniciado usd|false|false|0
+1652 ms  [servicio] Pedido a la API https://api.coingecko.com/...vs_currencies=usd...
+2267 ms  [servicio] Respuesta HTTP 200 ...
+2268 ms  [servicio] Respuesta HTTP 200 ...
+2272 ms  [useCotizaciones] Respuesta descartada (solicitud anterior)
Red: 2 pedidos GET a /api/v3/simple/price
```
El efecto se inicia, se limpia y se vuelve a iniciar en unos 5 ms, sin ningún cambio de
parámetros. La memoria no lo evita porque, cuando arranca el segundo efecto, el primer pedido
todavía no terminó y no hay nada guardado.

### 5. Hipótesis
En desarrollo, `<StrictMode>` monta, desmonta y vuelve a montar los componentes para detectar
efectos sin limpieza. Por eso el efecto de `useCotizaciones` se ejecuta dos veces. La limpieza
descarta la primera respuesta, así que la interfaz es correcta, pero el pedido ya salió.

**Comprobación de la hipótesis** (`evidencia-2-sin-strictmode.txt`): en la misma rama, sacando
`<StrictMode>` de forma temporal, el efecto se inicia una sola vez y hay **1 pedido**. El cambio
temporal se revirtió: `<StrictMode>` se mantiene porque es útil en desarrollo y en producción no
duplica los efectos.

### 6. Cambio realizado
En `src/services/coingecko.ts`, la memoria guarda **la promesa del pedido en curso** apenas se
inicia, no la respuesta terminada. Si llega otra solicitud igual mientras la primera está pendiente,
se reutiliza esa misma promesa. Si el pedido falla, se quita de la memoria para que el reintento
consulte de nuevo.
```ts
const promesa = pedirApi(url)
memoria.set(url, { momento: Date.now(), promesa })
promesa.catch(() => memoria.delete(url))
return promesa
```

### 7. Cómo se comprobó la solución
- **Consola** (`evidencia-3-despues.txt`, rama `master`, con `<StrictMode>`): el efecto sigue
  ejecutándose dos veces, pero el segundo registra «Se reutiliza el pedido guardado en memoria».
  La red muestra **1 pedido**.
  ```
  +1616 ms  [servicio] Pedido a la API ...
  +1620 ms  [useCotizaciones] Limpieza del efecto
  +1621 ms  [useCotizaciones] Efecto iniciado
  +1622 ms  [servicio] Se reutiliza el pedido guardado en memoria ...
  Red: 1 pedido GET
  ```
- **Pruebas automatizadas** (`src/services/coingecko.test.ts`):
  - «dos consultas iguales y simultáneas comparten un único pedido» (`fetch` se llama 1 vez);
  - «un error no queda guardado: el reintento vuelve a consultar la API».

## Error de consulta observado (base para la consigna 7)
Con una ráfaga controlada de 15 pedidos con curl se superó el límite de la API. Desde curl la
respuesta es `HTTP/1.1 429 Too Many Requests`, con `Retry-After: 56` y **sin** el encabezado
`Access-Control-Allow-Origin`. En el navegador (`evidencia-4-error-429.txt`):
```
[javascript/error] Access to fetch at 'https://api.coingecko.com/api/v3/simple/price?...' from
origin 'http://localhost:5181' has been blocked by CORS policy: No 'Access-Control-Allow-Origin'
header is present on the requested resource.
[network/error] Failed to load resource: net::ERR_FAILED
[servicio] El pedido falló y se quita de la memoria TypeError: Failed to fetch
Pantalla: ⚠ Ocurrió un error al consultar. Revisá tu conexión e intentá nuevamente.
```
El código nunca recibe el 429: `fetch` se rechaza con `TypeError` antes de que pueda
comprobarse `response.ok`. El mensaje de la pantalla sugiere un problema de conexión, aunque la
causa real es el límite de pedidos.

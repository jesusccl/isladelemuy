# Rastreo AIS en Vivo — Barcazas Canal de Yal (`isladelemuy.cl`)

Este **Cloudflare Worker** (gratuito hasta 100.000 consultas/día) consulta las posiciones AIS reales de las barcazas de **Transportes Puelche** (Huicha ↔ Chulchuy) y las cachea en el borde por **45 segundos**, de modo que aunque 1.000 personas abran `isladelemuy.cl` al mismo tiempo, solo se realiza **1 consulta cada 45 segundos** a tu proveedor AIS.

---

## Paso 1: Anota los MMSI reales de las barcazas del Canal de Yal
1. Abre [VesselFinder](https://www.vesselfinder.com/?lat=-42.644&lon=-73.728&zoom=13) o [MarineTraffic](https://www.marinetraffic.com/en/ais/home/centerx:-73.722/centery:-42.638/zoom:13) en el Canal de Yal.
2. Haz clic en cada barcaza operando en el cruce Huicha ↔ Chulchuy y copia su código **MMSI** (9 dígitos, ej. `725001234`).
3. Agrégalos en `wrangler.toml` separados por coma:
   ```toml
   FERRY_MMSIS = "725000001,725000002,725000003"
   ```

## Paso 2: Obtén tu API Key AIS
Elige el proveedor en `wrangler.toml` (`AIS_PROVIDER`):
- **`vesselfinder`** *(recomendado — cobertura comprobada en Canal de Yal)*: compra un paquete pequeño de créditos en [VesselFinder API](https://api.vesselfinder.com/).
- **`datalastic`**: plan mensual o créditos en [datalastic.com](https://datalastic.com/) (permite consultar por MMSI o por radio alrededor del Canal de Yal).
- **`marinesia`**: clave de prueba en [api.marinesia.com](https://api.marinesia.com/).

## Paso 3: Despliega gratis en Cloudflare Workers (2 minutos)
```bash
cd ais-worker
npx wrangler login
npx wrangler secret put AIS_API_KEY
npx wrangler deploy
```
Al terminar, Cloudflare te entregará una URL como:
`https://isladelemuy-ais-ferries.<tu-subdominio>.workers.dev`

## Paso 3b: Usa un dominio propio (necesario para la caché)
La caché compartida de Cloudflare **no funciona en direcciones `*.workers.dev`**: ahí cada visita consultaría la API AIS de pago.
Con `isladelemuy.cl` administrado en Cloudflare, descomenta la línea `routes` de `wrangler.toml` y vuelve a ejecutar `npx wrangler deploy`.
El Worker quedará en `https://ais.isladelemuy.cl` y la caché funcionará.

> Por seguridad, el Worker solo responde a los sitios de `ALLOWED_ORIGINS` (en `wrangler.toml`). Para probar desde tu computador, agrega ahí `http://localhost:8000`.

## Paso 4: Conéctalo a `isladelemuy.cl`
- **Prueba inmediata sin editar código**: abre `https://isladelemuy.cl/?ais=https://ais.isladelemuy.cl`
- **Permanente**: pega esa URL en la constante `AIS_LIVE_ENDPOINT` de `index.html` y `mobile.html` y haz `git push`.

> Si en algún momento se corta la señal AIS o no hay barcazas transmitiendo (por ejemplo de madrugada), el mapa vuelve automáticamente a la animación suave sin mostrar errores.

# Catálogo web (Next.js)

Tienda en línea pública de AGASHOP. Hermana de `backend_ventas` y `frontend_ventas`. La gestión (pedidos, promociones,
galería, configuración) se hace en la app Flutter; aquí solo se muestra el catálogo y se reciben pedidos.

Contrato: `../backend_ventas/openapi/catalogo.yaml` (rutas `/api/public/v1/catalogo/{slug}/...`).

## Cómo funciona

El navegador **solo habla con este sitio**. Las rutas `src/app/api/*` (BFF) llaman al backend desde el servidor y añaden
`X-Catalog-Key`, `Origin` y la IP real del cliente (`X-Forwarded-For`). La URL del backend y la clave nunca llegan al
navegador (no usan `NEXT_PUBLIC_`). El precio nunca viaja desde el navegador: el pedido manda variante y cantidad.

- `/` catálogo (búsqueda, filtros por categoría/marca/talla/color, solo ofertas, "Ver más" por cursor, promociones vigentes y packs)
- `/producto/[slug]` ficha con galería, talla/color y stock; vista previa al compartir (Open Graph)
- `/carrito` carrito (se guarda en el navegador), búsqueda de DNI/RUC/CE, envío del pedido con `Idempotency-Key`
- El color de la tienda sale de `tema_jsonb.color_primario` y el nombre/logo de `/info`.

## Protección de la parte pública

- **Las rutas del backend no se ven**: el navegador solo llama a `/api/consulta-documento`, `/api/pedidos` y `/api/productos` de este sitio; la URL del backend y la clave nunca salen del servidor.
- **Esas rutas tampoco sirven para abusar**: los POST solo aceptan solicitudes que vienen de una página de este mismo sitio (cabecera `Origin`), tienen **límite por IP** (consulta de documento 6/min y 40/hora; pedidos 3/min y 12/hora; productos 60/min), validan el formato de todo (documento, UUID, cantidades 1–99, largo de textos, máximo 30 ítems) y solo reenvían los campos que el contrato conoce. El tamaño de página lo fija el servidor.
- **Documento verificado**: al completar el DNI, RUC o carnet de extranjería, la consulta arranca sola. Si el sistema devuelve los datos, el nombre queda bloqueado; si dice que no tiene datos de esa persona (`fuente: MANUAL`), se escriben a mano; si el documento no existe o no es válido (400), o no se pudo verificar, **no se envía el pedido**.
- **Límite de este sitio = de mejor esfuerzo**: en Vercel cada instancia tiene su memoria, así que frena ráfagas de una misma IP pero no un ataque repartido. Para reforzarlo, activar *Vercel Firewall → Rate Limiting* en `/api/*` o usar un contador compartido (Upstash). El límite fuerte es el del backend.

## Puesta en marcha

```powershell
cd catalogo_web
copy .env.example .env.local   # completar BACKEND_URL, CATALOG_SLUG, CATALOG_KEY, SITE_URL
npm install
npm run dev
```

## Vercel

Importar la carpeta `catalogo_web` como proyecto (Root Directory = `catalogo_web`) y cargar las 4 variables de
`.env.example` en Settings → Environment Variables. Después, en la app Flutter (Catálogo web → Configuración), agregar
el dominio de Vercel a "Dominios permitidos".

## Pendiente

- **Turnstile (Cloudflare)**: el widget ya está en el carrito (`src/components/Turnstile.tsx`). Es invisible y solo muestra un desafío si hace falta; pide un token nuevo antes de cada consulta de documento y de cada pedido, y el BFF lo reenvía como `X-Turnstile-Token`. Se activa poniendo `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (clave pública del sitio) y volviendo a desplegar. Orden para activarlo: 1) crear el widget en Cloudflare (Turnstile → Add widget) con el dominio de Vercel; 2) cargar la clave del sitio en Vercel y desplegar; 3) recién entonces el dev del backend pone `TURNSTILE_SECRET_KEY`. Si el backend la activa antes de que el sitio mande token, la consulta de documento y los pedidos fallan. Para probar en local hay claves de prueba de Cloudflare: sitio `1x00000000000000000000BB` (invisible, siempre pasa) y secreta `1x0000000000000000000000000000000AA`.
- Varias sedes/tiendas: hoy un despliegue = un `CATALOG_SLUG`.
- Los filtros se aplican con el botón "Filtrar" (sin recargar automático). Los packs se agregan al carrito completos; no tienen página propia.

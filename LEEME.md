# NexClima: sitio nuevo

Sitio estático, rápido y sin WordPress, con 21 páginas, Tailwind CSS y animaciones con Motion. La portada transfiere
unos 310-400 KB en unas 10 peticiones, fotos incluidas (el sitio actual pesa unos 9 MB y hace 84).

## Cómo se usa
- Empleo (`/careers/`): las candidaturas llegan por correo (Resend) a `LEAD_TO` (o a `CAREERS_TO` si se crea), con el
  PDF adjunto (máx. 1 MB) y el asunto `[NexClima Careers] …`. **Responsabilidad de NexClima** (la web no borra correos):
  - Conservación: 12 meses, salvo que la ley exija más. Una vez al mes, buscar en Gmail
    `subject:"[NexClima Careers]" older_than:12m`, borrar esos correos y vaciar la papelera.
  - Si un candidato pide ver, corregir o borrar su candidatura: buscarla por su nombre o email y responder o borrarla
    (también de la papelera) en un plazo razonable.
  - El PDF solo se comprueba como PDF y por tamaño; **no se analiza en busca de virus**. Ábrelo con el visor de Gmail.

### Activar la protección antibots del formulario de empleo (Turnstile, gratis)
Sin estos pasos, `/careers/` sale con el formulario desactivado y un aviso para escribir o llamar. Hazlo **antes de
publicar** el PR #9.
1. En Cloudflare: **Turnstile → Add widget**. Nombre: `NexClima Careers`. Hostnames: `nexclima.us`. Modo:
   **Managed**. Guardar. Cloudflare muestra una **Site Key** (pública) y una **Secret Key** (secreta).
2. **Site Key** (pública): ponla en `src/data.mjs` → `careers.turnstileSiteKey: '…'` (o pásala para que se suba).
   Mejor ahí que como variable de build: así la página es igual en local y en Cloudflare y su `lastmod` no se pierde.
3. **Secret Key** (secreta): Workers & Pages → `nexclima` → Settings → Variables and Secrets → Add → tipo **Secret**,
   nombre `TURNSTILE_SECRET_KEY`, valor la Secret Key. O en una terminal: `npx wrangler secret put TURNSTILE_SECRET_KEY`.
   **Nunca** la pongas en el repositorio, en `wrangler.jsonc`, en el chat ni en la página.
4. Límite de envíos (5 por minuto por IP): no hay que hacer nada, va en `wrangler.jsonc`. El primer despliegue confirma
   que la cuenta lo admite (la vista previa del PR #9 ya se ha publicado con él).
5. Tras publicar: enviar una candidatura de prueba con un PDF de menos de 1 MB y comprobar que llega a Gmail.

### Probar en una vista previa sin claves reales
Las vistas previas no reciben los secretos de producción ni la clave de Resend (no envían correos). Para probar:
1. En Workers & Pages → `nexclima` → Settings → Build → variables de build de las ramas que no son producción:
   `TURNSTILE_SITE_KEY` = `1x00000000000000000000AA` (clave de prueba de Cloudflare: siempre pasa).
2. Secreto de las vistas previas: `npx wrangler preview secret put TURNSTILE_SECRET_KEY` con el valor
   `1x0000000000000000000000000000000AA` (prueba: siempre pasa). Para probar el rechazo, usa `2x00000000000000000000AB`
   (site key) y `2x0000000000000000000000000000000AA` (secreto).
3. En la vista previa, `/careers/` muestra el widget con «For testing only». Al enviar: con las claves 1x el servidor
   pasa Turnstile y responde con el aviso de error porque la vista previa no tiene Resend (correcto: nada se envía);
   con las 2x sale «We couldn’t verify the security check». Seis envíos en un minuto dan «Too many attempts».
- `lastmod` del sitemap: cada URL lleva la fecha en que cambió de verdad su contenido (title, description, JSON-LD y
  texto visible). Se guarda en `src/lastmod.json`, que el build en local actualiza; súbelo junto con el cambio.
- Datos y textos: `src/data.mjs`. Estilos (Tailwind v4): `src/styles.css`. Animaciones y formulario (Motion): `src/app.js`.
- La primera vez: `npm install`. Para generar el sitio: `npm run build` → sale en `dist/`.
- Imágenes: originales en `img-src/` (hechas con Gemini: `node src/gemini-image.mjs`), versiones ligeras con
  `node src/images.mjs` → `public/img/`. La clave de Gemini está en `.env` (nunca se sube).
- Publicar: GitHub + Cloudflare (Worker `nexclima`, ver `wrangler.jsonc`). Cada push a `main` se publica solo.
  El formulario lo recibe `worker/lead.js` y envía los leads por correo con Resend.

## Qué tiene
- **Captación**: barra de formulario en el primer pantallazo de cada página (problema, nombre, teléfono y ciudad),
  la ciudad se rellena sola en las páginas locales, barra fija en el móvil con «Llamar» y
  «Reservar», teléfono y WhatsApp junto al formulario, y aviso del teléfono si el envío falla.
- **Medición**: eventos `generate_lead`, `lead_form_start`, `booking_open`, `booking_fallback`, `phone_click`, `whatsapp_click` y `sms_click` (dataLayer /
  GA4), y guarda utm y gclid con cada lead.
- **Reserva online completada** (`/booking-confirmation/`, destino del «Booking Redirect» de Housecall Pro): noindex
  (meta y `X-Robots-Tag`), fuera del sitemap y sin botones de reserva. El evento `booking_completed`
  (`booking_method: hcp_widget`) se envía una sola vez por reserva y solo si Housecall Pro avisó desde su ventana de
  reserva (`hcp:redirect` desde `https://book.housecallpro.com`, hacia nuestra confirmación) en los 30 minutos
  anteriores, en la misma pestaña. Una visita directa, recargar o volver atrás no cuentan; venir de
  `book.housecallpro.com` tampoco cuenta por sí solo. Respeta el permiso de cookies: si el visitante acepta estando ya
  en la confirmación, se envía entonces; si rechaza o se va sin elegir, no se envía. GA4 solo recibe la ruta, sin
  parámetros. La fuente fiable de reservas sigue siendo Housecall Pro: GA4 se queda corto con cookies rechazadas.
  Marcarlo como evento clave: GA4 → Admin → Data display → Key events → New key event → `booking_completed`.
  Las reservas de prueba se hacen a nombre de «TEST NexClima» y se excluyen a mano de los indicadores.
- **SEO local**: 8 páginas de ciudad con contenido propio, las 4 páginas de servicio reescritas (adiós al texto
  industrial y de fontanería), esquema HVACBusiness + FAQPage + Service + BreadcrumbList, un solo H1 por página,
  sitemap.xml, robots.txt, canonical e imagen para compartir de 1200×630.
- **URLs del sitio actual conservadas** (servicios y La Vergne), así no se pierde posicionamiento.

## Pruebas sin indexar
Desde el 29-11-2026 la web está publicada en https://nexclima.us (Cloudflare). El build de `main` es producción e
indexable. Las demás ramas y vistas previas salen con `robots.txt` «Disallow: /», cabecera
`X-Robots-Tag: noindex, nofollow` y `<meta name="robots" content="noindex,nofollow">`. Si alguna vez hiciera falta
ocultar también `main` a Google, pon la variable de build `SITE_LIVE=0` en Cloudflare y vuelve a publicar.
La dirección workers.dev de producción está desactivada en `wrangler.jsonc` (`"workers_dev": false`); no basta con desactivarla en el panel, porque cada despliegue aplica el valor del archivo. Las vistas previas de los PR siguen activas (`"preview_urls": true`).

## Decoración de temporada
`season` en `src/data.mjs`: con `'christmas'` se ven luces navideñas colgando bajo el menú (se ocultan al bajar por
la página para no tapar el texto), gorro de Papá Noel en el logo, nieve suave en la cabecera de cada página y en la
banda de llamada, una corona en esa banda (en ordenador), el trineo con renos en el pie y «Happy holidays». Los
dibujos y su CSS están en `src/xmas.mjs` (SVG propios, sin imágenes ni JavaScript) y solo se añaden con la
temporada activa. **En enero, cámbialo a `null`** y vuelve a publicar: no queda ningún rastro.

## Leads, reservas y spam
- **Reservar online**: todos los botones «Book…» abren el widget de Housecall Pro (se carga después de la página para
  no frenarla). Si no cargara, bajan al formulario.
- **Formulario rápido** (problema, nombre, teléfono, ciudad): pasa por `worker/lead.js` (Worker de Cloudflare), que
  descarta en silencio el spam (sin JavaScript, enviado en menos de 3 s, trampa invisible, nombres con enlaces o @,
  teléfonos imposibles en EE. UU., opciones inventadas). Los leads buenos llegan **por correo a nexclima.usa@gmail.com**
  a través de Resend (cuenta gratis con ese correo; la clave está como secreto `RESEND_API_KEY` en Cloudflare).
- Opcional: en Cloudflare → Settings → Variables and Secrets, `LEAD_WEBHOOK_URL` envía cada lead bueno también a otra
  herramienta (Zapier, Make…), por ejemplo para crearlo en Housecall Pro.
- Las reglas del filtro están en `src/lead-rules.mjs`.

## PENDIENTE DE CONFIRMAR con NexClima (en `src/data.mjs`)
Nada de esto se muestra hasta que tenga un valor real:
1. ~~Valoración y número de reseñas de Google~~: hecho (5.0, 14 reseñas, sacado del Perfil de Empresa). Actualízalo de vez en cuando.
2. ~~Diagnóstico~~: hecho ($99; si contratan la reparación, solo pagan la reparación).
3. Licencia de Tennessee (`license`): pendiente. ~~Garantía~~ (1 año en instalaciones + fabricante 5-10 años) y ~~servicio el mismo día~~: hechos.
4. ~~Horario~~: hecho (lunes a sábado, 8:00-17:00, igual que en Google).
5. ~~Ofertas vigentes~~: hecho (28-11-2026, sin fecha de caducidad). /specials/ sale en el menú y en el sitemap.
6. Correo con dominio propio (service@nexclima.us) en lugar del Gmail.
7. ~~ID de GA4~~: hecho (`G-BLWEVMB46S`, 29-11-2026). Solo se carga si el visitante acepta las cookies.
8. Fotos: ya se usan las de NexClima («Imagenes a Usar», con nombres descriptivos en `img-src/`). La del técnico junto al equipo es real; el resto son de ambientación hechas con IA (a las que tenían marca de agua se les recorta abajo en `src/images.mjs`).
9. Que se explique el precio antes de empezar cualquier trabajo (aparece en los puntos destacados).
10. ~~Financiación~~: hecho (28-11-2026, «Financing options available» en la portada junto a la garantía). Sin entidad, TAE, cuotas ni plazos hasta tener el dato real.

## Siguientes fases (según la auditoría)
- Versión en español de la portada y de 3 servicios.
- 6 artículos ancla (por qué el AC sopla aire caliente, cuánto cuesta cambiar el equipo en TN…).
- Páginas servicio × ciudad solo donde haya demanda (reparación de AC y reemplazo en Nashville, Franklin y Murfreesboro).

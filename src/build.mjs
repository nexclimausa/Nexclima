// Genera el sitio estático en dist/. Uso: npm run build  (o node src/build.mjs)
// CSS: Tailwind v4 (src/styles.css). JS: esbuild + Motion (src/app.js). Imágenes: node src/images.mjs.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as esbuild from 'esbuild';
import { santaHat, wreath, sleigh, xmasCss } from './xmas.mjs';
import { site, reviews, issues, services, cities, homeFaq, specials, specialsConfirmed, tuneUp, careers, diagnosticPolicy, howWeWork } from './data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
if (existsSync(join(root, 'public'))) cpSync(join(root, 'public'), out, { recursive: true });

// CSS con Tailwind (escanea este archivo y app.js para generar solo las clases usadas)
mkdirSync(join(root, '.tmp'), { recursive: true });
execFileSync(join(root, 'node_modules/.bin/tailwindcss'), ['-i', join(root, 'src/styles.css'), '-o', join(root, '.tmp/site.css'), '--minify'], { cwd: root, stdio: 'pipe' });
const css = readFileSync(join(root, '.tmp/site.css'), 'utf8').replace(/\/\*![\s\S]*?\*\//, '');

// JS con Motion, empaquetado y minificado
await esbuild.build({ entryPoints: [join(root, 'src/app.js')], bundle: true, minify: true, format: 'iife', target: 'es2019', outfile: join(out, 'app.js'), legalComments: 'none' });
await esbuild.build({ entryPoints: [join(root, 'src/careers.js')], bundle: true, minify: true, format: 'iife', target: 'es2019', outfile: join(out, 'careers.js'), legalComments: 'none' });
const careersVer = createHash('sha1').update(readFileSync(join(out, 'careers.js'))).digest('hex').slice(0, 10);
// Versión del JS en la URL (/app.js?v=…): cada cambio obliga al navegador a descargar el nuevo, sin esperar a que caduque la caché.
const jsVer = createHash('sha1').update(readFileSync(join(out, 'app.js'))).digest('hex').slice(0, 10);

// ¿Producción o pruebas? La web se publica en Cloudflare (Workers Builds pone WORKERS_CI=1 y WORKERS_CI_BRANCH).
// La rama main es producción (nexclima.us, indexable). Las demás ramas y vistas previas salen con noindex para que
// Google no las indexe. SITE_LIVE=0 como variable de build fuerza noindex también en main (por si hiciera falta).
// Fuera de Cloudflare (build en local) se genera la versión de producción.
const onCloudflare = process.env.WORKERS_CI === '1';
// Netlify (espejo de pruebas) pone NETLIFY=true: siempre noindex, aunque falten variables en su panel. No afecta a Cloudflare.
const onNetlify = process.env.NETLIFY === 'true';
const isProd = !onNetlify && (!onCloudflare || (process.env.WORKERS_CI_BRANCH === 'main' && process.env.SITE_LIVE !== '0'));
const staging = !isProd;

const xmas = site.season === 'christmas';

// ---------- Promoción del tune-up con fecha de fin ----------
// La fecha se mira en Tennessee (America/Chicago). Dentro de plazo, el build genera la promoción; pasado el plazo, solo
// el precio normal (HTML, franja de la portada y llms.txt). Al ser una web estática, el cambio se publica en el primer
// build posterior al fin de la oferta. Mientras tanto, src/app.js oculta en el navegador la promoción caducada
// (data-promo-until) por si nadie ha vuelto a publicar. PROMO_TODAY=AAAA-MM-DD fuerza la fecha (solo para pruebas).
const tnDate = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const todayTN = process.env.PROMO_TODAY || tnDate(new Date());
const promoOn = Boolean(tuneUp.promo) && todayTN <= tuneUp.promo.ends;
const promoEndUtc = (() => { // medianoche (hora de Tennessee) del día siguiente al último día de la oferta, en UTC
  if (!tuneUp.promo) return '';
  const next = new Date(Date.parse(`${tuneUp.promo.ends}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
  const off = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', timeZoneName: 'shortOffset' }).formatToParts(new Date(`${next}T12:00:00Z`)).find((x) => x.type === 'timeZoneName').value; // «GMT-6»
  const [, sign, h] = off.match(/GMT([+-])(\d+)/);
  return new Date(`${next}T00:00:00${sign}${h.padStart(2, '0')}:00`).toISOString();
})();
const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const offers = specials.map((o) => (!o.tuneUp ? o : promoOn
  ? { promo: true, title: tuneUp.promo.title, price: tuneUp.promo.price, regular: tuneUp.regular, save: tuneUp.promo.save, text: tuneUp.promo.text, until: longDate(tuneUp.promo.ends) }
  : { title: tuneUp.title, price: tuneUp.regular, text: tuneUp.text, cta: 'Book a tune-up' }));
// Atributos para que el navegador cambie al precio normal si la página es anterior al fin de la oferta.
const promoAttr = (regular) => ` data-promo-until="${promoEndUtc}"${regular != null ? ` data-regular="${esc(regular)}"` : ''}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (slug) => (slug ? `/${slug}/` : '/');
const abs = (slug) => site.url + url(slug);
const cityBy = Object.fromEntries(cities.map((c) => [c.slug, c]));
const cityList = cities.map((c) => c.name);
const cityText = 'Nashville, Antioch, Smyrna, La Vergne, Murfreesboro, Franklin, Brentwood, Mt. Juliet and Lebanon';
// Lista sin Antioch para la barra superior: un nombre más la hace saltar de línea entre 1024 y 1180 px.
const cityTextShort = 'Nashville, Smyrna, La Vergne, Murfreesboro, Franklin, Brentwood, Mt. Juliet and Lebanon';
const areaCount = `${cities.length} ${cities.some((c) => c.partOf) ? 'communities' : 'cities'}`;

// ---------- Imágenes ----------
// Imágenes de ambientación generadas con IA (Gemini). Sustituir por fotos reales de NexClima cuando existan.
// Fotos: «file» es el nombre del archivo en /img/ (descriptivo, ayuda al SEO). «card» = tiene recorte 4:3 para tarjetas.
const IMG = {
  hero: { file: 'hvac-technician-ac-repair-middle-tennessee', w: [640, 768, 1024, 1376], ratio: [1376, 768], alt: 'HVAC technician repairing an outdoor AC unit beside a brick home, with a NexClima service van in the driveway', pos: '62% 50%' },
  about: { file: 'nexclima-hvac-technician-la-vergne-tn', w: [640, 1024, 1376], ratio: [1376, 917], alt: 'NexClima HVAC technician next to the outdoor AC unit of a Middle Tennessee home', pos: '72% 35%' },
  visit: { file: 'hvac-service-visit-homeowner-tennessee', w: [640, 1024, 1376], ratio: [1376, 917], alt: 'HVAC technician greeting a homeowner at her front porch, with a NexClima van parked outside', pos: '62% 50%' },
  nashville: { file: 'nashville-tn-skyline', w: [640, 1024, 1376], ratio: [1376, 771], alt: 'Nashville, Tennessee skyline at dusk', pos: '60% 50%' },
  coolhome: { file: 'central-air-conditioning-home-cooling', w: [640, 1024, 1376], ratio: [1376, 562], alt: 'Family relaxing in a cool, bright living room while the central air conditioning runs', pos: '60% 50%' },
  yearround: { file: 'year-round-hvac-service-middle-tennessee', w: [640, 1024, 1376], ratio: [1376, 519], alt: 'HVAC technician in front of a Middle Tennessee home shown in winter snow and summer sun', pos: '50% 50%' },
  familyroom: { file: 'family-living-room-comfort', w: [640, 1024, 1376], ratio: [1376, 615], alt: 'Family watching TV in a comfortable living room with cool air from the vent', pos: '60% 50%' },
  thermostat: { file: 'homeowner-adjusting-thermostat', w: [640, 1024, 1376], ratio: [1376, 668], alt: 'Homeowner adjusting a smart thermostat in her living room', pos: '35% 40%' },
  winterhome: { file: 'tennessee-home-winter-heating', w: [640, 1024, 1376], ratio: [1376, 684], alt: 'Brick home with warm lights on during a snowy Tennessee winter evening', pos: '50% 50%' },
  bedroom: { file: 'warm-bedroom-winter-heating', w: [640, 1024, 1376], ratio: [1376, 668], alt: 'Parent tucking a child into bed in a warm room while snow falls outside', pos: '60% 50%' },
  'svc-ac': { file: 'ac-repair-technician-outdoor-unit', w: [640, 1024, 1376], ratio: [1376, 668], card: true, alt: 'HVAC technician checking refrigerant pressure on an outdoor AC unit with gauges', pos: '55% 50%' },
  'svc-heating': { file: 'home-heating-family-winter-tennessee', w: [640, 1024, 1376], ratio: [1376, 668], card: true, alt: 'Family staying warm in their living room while snow falls outside', pos: '55% 50%' },
  'svc-maintenance': { file: 'hvac-tune-up-air-filter-change', w: [640, 1024, 1326], ratio: [1326, 768], card: true, alt: 'HVAC technician replacing a return air filter during a home tune-up', pos: '45% 40%' },
  'svc-replacement': { file: 'new-heat-pump-system-replacement', w: [640, 1024, 1376], ratio: [1376, 668], card: true, alt: 'New heat pump installed beside a home after a winter snowfall', pos: '50% 60%' },
  // WEB-03C-1: fotos auténticas solo para las tarjetas de servicios (recorte 4:3 «card», 320/480/800). Los heroes siguen
  // usando las claves svc-*, así que las páginas de servicio, Antioch y Specials no cambian.
  'card-ac': { file: 'packaged-ac-unit-repair-diagnosis', card: true, alt: 'Packaged AC unit opened for diagnosis, with a clamp meter and manifold gauges connected' },
  'card-heating': { file: 'gas-furnace-repair-burners-inducer', card: true, alt: 'Inside a gas furnace during a repair, showing the inducer motor, gas valve and burners' },
  'card-maintenance': { file: 'hvac-maintenance-return-filter-inspection', card: true, alt: 'Technician pointing to a dusty return air filter during a maintenance visit' },
  'card-replacement': { file: 'new-packaged-hvac-unit-installed', card: true, alt: 'Newly installed packaged HVAC unit beside a home' },
  // Fotos auténticas de NexClima (WEB-01, inventario V3.2). Derivados WebP sin recorte, con su proporción natural.
  // No pasan por src/images.mjs: se generaron aparte (orientación EXIF, redimensionado sin ampliar, solo fecha y cámara).
  team: { file: 'nexclima-technician-packaged-ac-unit', w: [480, 720, 960], ratio: [960, 1280], alt: 'NexClima technician standing beside a packaged outdoor AC unit with manifold gauges connected', pos: '50% 28%' },
  // Fondo del hero de About us: el mismo original, sin edición IA. «hsizes»: en móvil la capa oscura tapa casi toda la foto,
  // así que basta con menos resolución (lo usan el <img> del hero y el preload).
  'about-hero': { file: 'nexclima-technician-packaged-ac-unit-hero', w: [760, 1024, 1440], ratio: [1440, 1920], alt: 'NexClima technician standing beside a packaged outdoor AC unit with manifold gauges connected', pos: '85% 18%', hsizes: '(max-width: 900px) 60vw, 100vw' },
  story: { file: 'nexclima-co-founder-air-handler-closet', w: [400, 680, 960], ratio: [960, 1586], alt: 'NexClima co-founder Willmer Vasquez working on an indoor air handler in a utility closet' },
  'work-diag': { file: 'hvac-diagnostic-gauges-clamp-meter', w: [320, 480, 640], ratio: [640, 1137], alt: 'Manifold gauges and a clamp meter connected to an outdoor AC unit, with a refrigerant cylinder on a scale' },
  'work-install': { file: 'gas-furnace-installation-attic', w: [320, 480, 640], ratio: [640, 1137], alt: 'Gas furnace being installed in an attic, connected to the supply plenum and vent pipe' },
  'work-duct': { file: 'insulated-flex-duct-roof-trusses', w: [480, 720, 960], ratio: [960, 720], alt: 'Insulated flexible ducts run between roof trusses in a home under construction' },
  // WEB-02: fotos auténticas de páginas locales (ubicación confirmada por NexClima; derivados sin fecha ni hora).
  'local-lebanon': { file: 'nexclima-technician-furnace-zoning-lebanon-tn', w: [320, 480, 640], ratio: [640, 1057], alt: 'NexClima technician working on a gas furnace and zoning control in a utility closet in Lebanon, TN' },
  'local-franklin': { file: 'gas-furnace-replacement-attic-franklin-tn', w: [320, 480, 640], ratio: [640, 1137], alt: 'New gas furnace installed in an attic with its supply plenum, vent pipe and gas line, in Franklin, TN' },
  'work-maint': { file: 'hvac-maintenance-return-filter-check-v2', w: [320, 480, 640], ratio: [640, 1057], alt: 'NexClima technician pointing to a dusty return air filter during a maintenance visit' },
};
// Textos alternativos honestos para imágenes generadas o editadas con IA, solo en las páginas autorizadas (WEB-01):
// no deben presentarse como fotos reales del equipo. El resto de páginas conserva su alt hasta otra revisión.
const aiAlt = {
  hero: 'Illustration of an HVAC technician repairing an outdoor AC unit beside a brick home, with a service van in the driveway',
};
// WEB-02: en las páginas locales, las imágenes de ambientación hechas con IA se describen como ilustraciones (no como
// fotos reales de NexClima). El resto de páginas conserva su alt hasta que se revise en su propio alcance.
const cityAlt = {
  visit: 'Illustration of an HVAC technician greeting a homeowner at her front porch, with a service van parked outside',
  yearround: 'Illustration of an HVAC technician in front of a home shown in winter snow and summer sun',
  winterhome: 'Illustration of a brick home with warm lights on during a snowy winter evening',
  nashville: 'Illustration of the Nashville, Tennessee skyline at dusk',
  coolhome: 'Illustration of a family relaxing in a cool, bright living room',
  familyroom: 'Illustration of a family watching TV in a comfortable living room',
  thermostat: 'Illustration of a homeowner adjusting a smart thermostat in her living room',
  bedroom: 'Illustration of a parent tucking a child into bed in a warm room while snow falls outside',
  'svc-ac': 'Illustration of an HVAC technician checking an outdoor AC unit with gauges',
  'svc-heating': 'Illustration of a family staying warm in their living room while snow falls outside',
  'svc-maintenance': 'Illustration of an HVAC technician replacing a return air filter',
  'svc-replacement': 'Illustration of a new heat pump beside a home after a snowfall',
};
const srcset = (n) => IMG[n].w.map((w) => `/img/${IMG[n].file}-${w}.webp ${w}w`).join(', ');
const largest = (n) => `/img/${IMG[n].file}-${IMG[n].w.at(-1)}.webp`;
const pic = (n, sizes, extra = '', alt = IMG[n].alt) => `<img src="/img/${IMG[n].file}-${IMG[n].w[1] || IMG[n].w[0]}.webp" srcset="${srcset(n)}" sizes="${sizes}" width="${IMG[n].ratio[0]}" height="${IMG[n].ratio[1]}" alt="${esc(alt)}" loading="lazy" decoding="async"${extra}>`;
// Tarjetas 4:3: usan el recorte «card» para que no se vean borrosas.
const cardPic = (n, sizes, alt = IMG[n].alt) => IMG[n].card
  ? `<img src="/img/${IMG[n].file}-card-480.webp" srcset="/img/${IMG[n].file}-card-320.webp 320w, /img/${IMG[n].file}-card-480.webp 480w, /img/${IMG[n].file}-card-800.webp 800w" sizes="${sizes}" width="800" height="600" alt="${esc(alt)}" loading="lazy" decoding="async">`
  : pic(n, sizes, '', alt);
const svcImg = { [services[0].slug]: 'svc-ac', [services[1].slug]: 'svc-heating', [services[2].slug]: 'svc-maintenance', [services[3].slug]: 'svc-replacement' };
// WEB-03C-1: imagen de las tarjetas, separada de la del hero (svcImg).
const cardImg = { [services[0].slug]: 'card-ac', [services[1].slug]: 'card-heating', [services[2].slug]: 'card-maintenance', [services[3].slug]: 'card-replacement' };

// ---------- Iconos (SVG en línea, sin peticiones) ----------
const I = {
  snow: '<path d="M12 2v20M4.9 6l14.2 12M4.9 18 19.1 6M9 3.5 12 6l3-2.5M9 20.5 12 18l3 2.5M2.8 9.8 6.4 11 5.5 14.6M21.2 9.8 17.6 11l.9 3.6"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.5-2.4-5.6-3.9-7.7-.6 1.7-1.6 2.6-2.6 3 0-3.4-1.7-6.6-4.5-8.5.4 3.3-1.3 5.4-2.6 7.2C4.3 11 3 12.6 3 15.2 3 19.2 7 22 12 22Z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
  house: '<path d="M3 11 12 3l9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-5.5h5V21"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.9 2Z"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>',
  shield: '<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
  star: '<path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9Z"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6.5V12l3.5 2"/>',
  ok: '<circle cx="12" cy="12" r="10"/><path class="draw" d="m7 12.5 3.2 3.2L17 9"/>',
};
const icon = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${I[n]}</svg>`;
// Botón que abre la reserva online de Housecall Pro (si el widget no carga, baja al formulario).
const book = (label, cls = 'btn btn-sun', loc = 'header') => `<a class="${cls}" href="#book" data-hcp-booking="true" data-loc="${loc}">${label}</a>`;
// Logo: el navegador elige la variante por el ancho de la cabecera (38 px de alto en móvil, 46 px en ordenador).
// El pie usa el mismo «sizes» para reutilizar el archivo ya descargado en vez de bajar otro.
const logoW = (h) => Math.round(h * 386 / 96);
const logoImg = (h = 46, lazy = false) => `<img src="/img/logo-48.webp" srcset="/img/logo-48.webp 193w, /img/logo-72.webp 290w, /img/logo-96.webp 386w" sizes="(max-width: 560px) ${logoW(38)}px, ${logoW(46)}px" width="${logoW(h)}" height="${h}" alt="NexClima Inc"${lazy ? ' loading="lazy"' : ''}>`;

// ---------- Pruebas de confianza (solo datos confirmados) ----------
const diagText = site.diagnosticPrice ? `${site.diagnosticPrice} diagnostic${site.diagnosticWaived ? ', waived when we do the repair' : ''}` : '';
// Puntos del hero: el precio del diagnóstico sustituye a «price explained» y, si cabe, se añade el servicio el mismo día.
// Máximo 3 para que el formulario siga viéndose en el primer pantallazo en ordenador.
// «diag» permite otro texto del diagnóstico en una página concreta (la portada usa la política de 20-12-2026).
function heroTicks(ticks, diag = diagText) {
  const t = ticks.map((x) => (diag && /price explained/i.test(x) ? diag : x));
  if (site.license) t.push(site.license);
  if (site.responseTime && t.length < 3) t.push('Same-day service available');
  return t.slice(0, 3);
}
function ratingLine(cls = '') {
  const inner = site.googleRating && site.googleReviewCount
    ? `<span>${site.googleRating} from <a href="${site.reviewsUrl}" rel="noopener" target="_blank">${site.googleReviewCount} Google reviews</a></span>`
    : `<span><a href="${site.reviewsUrl}" rel="noopener" target="_blank">Read our Google reviews</a></span>`;
  return `<p class="stars ${cls}">${site.googleRating === '5.0' ? '<b aria-hidden="true">★★★★★</b> ' : ''}${inner}</p>`;
}
const afterSend = site.responseTime ? `We’ll call you back ${site.responseTime}.` : 'We call you back to confirm a time.';

// ---------- Hero (foto + texto) y barra de formulario ----------
const rise = (ms) => `motion-safe:animate-rise [animation-delay:${ms}ms]`;
function hero({ img = 'hero', eyebrow = '', crumbs = '', h1, lead, ticks = [], call = true, alt = IMG[img].alt, diag }) {
  const t = ticks === null ? [] : heroTicks(ticks, diag); // null = sin puntos (p. ej. /careers/, que no es una página de clientes)
  return `<section class="hero on-dark">
  <img class="hero-img motion-safe:animate-settle" src="${largest(img)}" srcset="${srcset(img)}" sizes="${IMG[img].hsizes || '100vw'}" width="${IMG[img].ratio[0]}" height="${IMG[img].ratio[1]}" alt="${esc(alt)}" fetchpriority="high" decoding="async" style="object-position:${IMG[img].pos}">
  <div class="wrap hero-in"><div class="hero-copy">
    ${crumbs ? `<p class="crumbs ${rise(0)}">${crumbs}</p>` : ''}
    ${eyebrow ? `<p class="eyebrow ${rise(0)}">${icon('pin')} ${eyebrow}</p>` : ''}
    <h1 class="${rise(60)}">${h1}</h1>
    ${ratingLine(rise(140))}
    <p class="lead ${rise(200)}">${lead}</p>
    ${t.length ? `<ul class="ticks">${t.map((x, i) => `<li class="${rise(260 + i * 60)}">${icon('check')}<span>${x}</span></li>`).join('')}</ul>` : ''}
    ${call ? `<div class="hero-actions ${rise(300 + t.length * 60)}"><a class="btn btn-sun ring-icon" href="${site.phoneHref}" data-loc="hero">${icon('phone')} Call ${site.phone}</a></div>` : ''}
  </div></div>
</section>`;
}

function quoteBar({ title = 'Request service', city = '' } = {}) {
  const endpoint = site.formEndpoint || '/api/lead';
  const cityOpts = ['', ...cityList, 'Other'].map((c) => `<option value="${esc(c)}"${c === city ? ' selected' : ''}>${c ? esc(c) : 'Select city'}</option>`).join('');
  const issueOpts = ['', ...issues].map((x) => `<option value="${esc(x)}">${x ? esc(x) : 'Choose one'}</option>`).join('');
  return `<div class="quote-wrap wrap motion-safe:animate-rise [animation-delay:380ms]" id="book"><div class="quote">
  <div class="quote-head"><h2>${esc(title)}</h2><p>${esc(afterSend)} No obligation.</p></div>
  ${city ? '' : `<div class="q-step1" hidden>
    <div class="field"><label for="q-where">${icon('pin')} Where is your home?</label><select id="q-where"><option value="">Choose your city</option>${cities.map((c) => `<option value="${esc(c.name)}" data-drive="${esc(c.drive)}">${esc(c.name)}</option>`).join('')}<option value="Other" data-drive="">Other city</option></select><span class="err">Choose your city to continue.</span></div>
    <button type="button" class="btn btn-sun q-next">Next</button>
  </div>
  <p class="q-local" hidden>${icon('check')}<span></span> <button type="button" class="q-change">Change</button></p>`}
  <form name="lead" method="POST" action="${endpoint}" data-endpoint="${endpoint}" data-tel="${site.phoneHref}" data-phone="${site.phone}" novalidate>
    <input type="hidden" name="e" value="">
    <p class="hp"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="qgrid">
      <div class="field"><label for="q-issue">What’s going on?</label><select id="q-issue" name="issue" required>${issueOpts}</select><span class="err">Choose the closest option.</span></div>
      <div class="field"><label for="q-name">Your name</label><input id="q-name" name="name" autocomplete="name" required><span class="err">Enter your name.</span></div>
      <div class="field"><label for="q-phone">Mobile phone</label><input id="q-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="(615) 555-0123"><span class="err">Enter a valid US mobile number.</span></div>
      <div class="field field-city"><label for="q-city">City</label><select id="q-city" name="city" autocomplete="address-level2">${cityOpts}</select></div>
      <button type="submit" class="btn btn-sun">Request service</button>
    </div>
    <div class="form-msg" role="alert"></div>
    <p class="form-note">Want to pick a time yourself? <a href="#book" data-hcp-booking="true" data-loc="form">Book online</a> · We never share your number · <a href="/privacy-policy/">Privacy</a> · Prefer to talk? <a href="${site.phoneHref}" data-loc="form">${site.phone}</a> or <a href="${site.whatsapp}" data-loc="form" rel="noopener">WhatsApp</a>${site.languages ? ` · ${esHi}` : ''}</p>
  </form>
  <div class="thanks" role="status">${icon('ok')}<div><h3>Request received</h3><p>${esc(afterSend)} If it’s urgent, call <a href="${site.phoneHref}">${site.phone}</a>.</p></div></div>
</div></div>`;
}

// ---------- Schema ----------
// Lugar de una zona: City para las ciudades; Place dentro de su ciudad para comunidades como Antioch (parte de Nashville).
const TN = { '@type': 'State', name: 'Tennessee' };
const placeLd = (c) => (c.partOf
  ? { '@type': 'Place', name: `${c.name}, TN`, containedInPlace: { '@type': 'City', name: c.partOf, containedInPlace: TN } }
  : { '@type': 'City', name: `${c.name}, TN`, containedInPlace: TN });
const serviceId = (slug) => `${abs(slug)}#service`;
const business = {
  // Organization explícito (HVACBusiness ya es un tipo de Organization; algunas herramientas solo leen el tipo literal).
  '@type': ['Organization', 'HVACBusiness'],
  '@id': `${site.url}/#business`,
  name: site.name,
  legalName: site.legalName,
  url: site.url + '/',
  telephone: '+1-615-669-9287',
  email: site.email,
  image: `${site.url}/og.jpg`,
  logo: `${site.url}/img/logo-96.webp`,
  priceRange: '$$',
  address: { '@type': 'PostalAddress', streetAddress: site.street, addressLocality: site.city, addressRegion: site.region, postalCode: site.zip, addressCountry: 'US' },
  areaServed: cities.map(placeLd),
  // Perfiles externos verificados: lista curada en data.mjs (site.sameAs), sin duplicados.
  sameAs: [...new Set(site.sameAs)],
  // Catálogo de servicios: cada Service tiene el mismo @id que en su página (URL#service). Sin precios: no hay fijos.
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Residential HVAC Services',
    itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', '@id': serviceId(s.slug), name: s.schemaName, url: abs(s.slug) } })),
  },
  founder: site.founders.map((n) => ({ '@type': 'Person', name: n })),
  // Atención al cliente en inglés y español (confirmado por NexClima). Códigos BCP 47 en knowsLanguage.
  ...(site.languages ? {
    knowsLanguage: site.languages.map((l) => ({ English: 'en', Spanish: 'es' })[l] || l),
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+1-615-669-9287', availableLanguage: site.languages },
  } : {}),
  ...(site.hoursConfirmed ? { openingHours: site.hours.map((h) => h.schema) } : {}),
};
const website = { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url + '/', name: site.name, publisher: { '@id': `${site.url}/#business` } };
const crumbsLd = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, s], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(s) })) });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

// ---------- Plantilla ----------
// Menú superior: los 4 servicios y las zonas, sin desplegable. About y Contact van en el pie; Specials, en la franja de
// la portada bajo el formulario. El teléfono y «Book service» ya están en la cabecera.
const navItems = [['AC Repair', services[0].slug], ['Heating', services[1].slug], ['Maintenance', services[2].slug], ['Replacement', services[3].slug], ['Service Areas', 'service-areas'], ['Careers', 'careers']];
const navLink = (n, s, slug) => `<a href="${url(s)}"${s === slug ? ' aria-current="page"' : ''}>${n}</a>`;
const animBoot = `<script>(function(d){if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('anim');setTimeout(function(){if(!window.__m)d.classList.remove('anim')},2500)}})(document.documentElement)</script>`;
// bookCta: false quita el botón «Book service» de la cabecera (solo en la confirmación de reserva, para no reservar dos veces).
function layout({ slug, title, desc, body, ld = [], noindex = false, mbar = true, bookCta = true, heroImg = '', mainEntity = '' }) {
  const canonical = abs(slug);
  const graph = { '@context': 'https://schema.org', '@graph': [business, website, { '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description: desc, isPartOf: { '@id': `${site.url}/#website` }, about: { '@id': `${site.url}/#business` }, ...(mainEntity ? { mainEntity: { '@id': mainEntity } } : {}) }, ...ld] };
  // Google Analytics 4 solo con permiso: aquí solo se deja el ID y una cola vacía. src/app.js muestra el aviso de cookies
  // y carga gtag.js únicamente si el visitante pulsa «Accept». Sin ID (site.ga4 vacío) no hay aviso ni nada de Google.
  const ga = site.ga4 ? `<script>window.GA4=${JSON.stringify(site.ga4)};window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}</script>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
${staging ? '<meta name="robots" content="noindex,nofollow">' : noindex ? '<meta name="robots" content="noindex,follow">' : ''}
${heroImg ? `<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset(heroImg)}" imagesizes="${IMG[heroImg].hsizes || '100vw'}" fetchpriority="high">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="NexClima">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${site.url}/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d2238">
<link rel="icon" href="/favicon.png" type="image/png">
${animBoot}
<style>${css}${xmas ? xmasCss : ''}</style>
<script type="application/ld+json">${JSON.stringify(graph)}</script>
${ga}
<script>window.HCP_SRC=${JSON.stringify(`https://online-booking.housecallpro.com/script.js?token=${site.hcp.token}&orgName=${site.hcp.org}`)}</script>
<script src="/app.js?v=${jsVer}" defer></script>
</head>
<body${xmas ? ' class="xmas"' : ''}>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap"><span class="hide-s">Residential heating &amp; cooling · ${cityTextShort.replace(' and ', ' &amp; ')}</span><span class="topbar-r">${xmas ? '<span class="xmas-hi">Happy holidays</span>' : ''}<a href="${site.phoneHref}" data-loc="topbar">Call ${site.phone}</a></span></div></div>
<header class="site-head"><div class="wrap">
  <a class="logo" href="/" aria-label="NexClima home">${logoImg()}${xmas ? santaHat : ''}</a>
  <nav class="nav" id="nav" aria-label="Main">${navItems.map(([n, s]) => navLink(n, s, slug)).join('')}</nav>
  <div class="head-cta"><a class="head-phone" href="${site.phoneHref}" data-loc="header" aria-label="Call NexClima at ${site.phone}">${icon('phone', ' focusable="false"')}<span>${site.phone}</span></a>${bookCta ? book('Book service') : ''}</div>
  <button class="menu-btn" aria-controls="nav" aria-expanded="false" aria-label="Open menu">${icon('menu')}</button>
</div></header>
<main id="main">
${body}
</main>
<footer class="site-foot"><div class="wrap">
  ${xmas ? `<div class="xmas-foot" data-reveal>${sleigh}<p>Happy holidays from the NexClima team. Stay warm this winter!</p></div>` : ''}
  <div class="cols">
    <div><a class="logo" href="/" aria-label="NexClima home">${logoImg(44, true)}</a>
      <p style="margin-top:16px">Residential heating and air conditioning repair, maintenance and replacement for homes across Middle Tennessee.</p>
      <p><strong style="color:#fff">${esc(site.legalName)}</strong><br>${esc(site.street)}<br>${esc(site.city)}, ${site.region} ${site.zip}<br><a href="${site.phoneHref}" data-loc="footer">${site.phone}</a><br><a href="mailto:${site.email}">${site.email}</a></p>
      ${site.hoursConfirmed ? `<p>${site.hours.map((h) => `${h.days}: ${h.time}`).join('<br>')}</p>` : ''}
    </div>
    <div><p class="foot-h">Services</p><ul>${services.map((s) => `<li><a href="${url(s.slug)}">${s.nav}</a></li>`).join('')}<li><a href="/hvac-services/">All HVAC services</a></li></ul></div>
    <div><p class="foot-h">Service areas</p><ul>${cities.map((c) => `<li><a href="${url(c.slug)}">HVAC in ${c.name}</a></li>`).join('')}</ul></div>
    <div><p class="foot-h">Company</p><ul><li><a href="/about-us/">About us</a></li><li><a href="/contact-us/">Contact</a></li><li><a href="/careers/">Careers</a></li>${specialsConfirmed ? '<li><a href="/specials/">Specials</a></li>' : ''}<li><a href="${site.reviewsUrl}" rel="noopener" target="_blank">Google reviews</a></li><li><a href="${site.social.facebook}" rel="noopener">Facebook</a></li><li><a href="${site.social.instagram}" rel="noopener">Instagram</a></li><li><a href="/privacy-policy/">Privacy policy</a></li>${site.ga4 ? '<li><a href="#cookies" data-cookie-settings>Cookie settings</a></li>' : ''}</ul></div>
  </div>
  <div class="legal"><span>© ${new Date().getFullYear()} ${esc(site.legalName)}. All rights reserved.</span><span>Residential HVAC only · Based in ${esc(site.city)}, Tennessee · Proudly serving ${cities.length} Middle Tennessee communities</span></div>
</div></footer>
${mbar ? `<div class="mbar motion-safe:animate-slide-up"><a class="btn btn-ghost ring-icon" href="${site.phoneHref}" data-loc="mobilebar">${icon('phone')} Call now</a>${book('Book service', 'btn btn-sun', 'mobilebar')}</a></div>` : ''}
</body>
</html>`;
}

// ---------- Bloques reutilizables ----------
const proofStrip = () => `<section class="proof" aria-label="Why homeowners choose NexClima"><div class="wrap" data-stagger>
  <div class="item">${icon('users')}<span><b>${site.homeownersServed} homeowners</b><span>served in Middle Tennessee</span></span></div>
  <div class="item">${icon('house')}<span><b>100% residential</b><span>homes only, no commercial jobs</span></span></div>
  <div class="item">${icon('pin')}<span><b>Local to La Vergne</b><span>${areaCount}, one local team</span></span></div>
  ${specialsConfirmed && offers.length ? `<a class="item item-offer" href="/specials/">${icon('tag')}<span>${offers[0].promo ? `<b${promoAttr(`${tuneUp.regular} ${tuneUp.title.toLowerCase()}`)}>${esc(offers[0].price)} ${esc(tuneUp.promo.short)}</b>` : `<b>${esc(offers[0].price)} ${esc(offers[0].title.toLowerCase())}</b>`}<span>See current specials →</span></span></a>` : `<div class="item">${icon('star')}<span><b>${site.googleRating && site.googleReviewCount ? `${site.googleRating} on Google (${site.googleReviewCount} reviews)` : '5-star reviews'}</b><span><a href="${site.reviewsUrl}" rel="noopener" target="_blank">Read them on Google</a></span></span></div>`}
</div></section>`;

// Teléfono que nunca se parte en dos líneas: «(615) 669-» / «9287».
const tel = (loc = '') => `<a class="tel" href="${site.phoneHref}"${loc ? ` data-loc="${loc}"` : ''}>${site.phone}</a>`;
const telText = (html, loc) => html.split(esc(site.phone)).join(tel(loc));

const head = (h2, p = '', extra = '') => `<div class="sec-head" data-reveal><h2>${h2}</h2>${p ? `<p>${p}</p>` : ''}${extra}</div>`;

const serviceCards = (list = services, h = 'h3', notes = {}, alts = {}) => `<div class="grid ${list.length === 4 ? 'g4' : 'g3'}" data-stagger>${list.map((s) => `<a class="card pic" href="${url(s.slug)}"><span class="ph">${cardPic(cardImg[s.slug], '(max-width: 620px) 92vw, (max-width: 1000px) 46vw, 280px', alts[cardImg[s.slug]])}</span><span class="cb"><${h}>${s.short}</${h}><p>${esc(notes[s.slug] || s.card)}</p><span class="more">${s.short} details <i>→</i></span></span></a>`).join('')}</div>`;

const reviewGrid = (list = reviews) => `<div class="grid g2" data-stagger>${list.map((r) => `<figure class="review"><b class="st" aria-label="5 out of 5 stars">★★★★★</b><blockquote><p>“${esc(r.text)}”</p></blockquote><figcaption>${esc(r.name)}<span>Google review · ${esc(r.tag)}</span></figcaption></figure>`).join('')}</div>`;

const howItWorks = () => `<section class="sec dark on-dark"><div class="wrap">
  ${head('How a service visit works', 'No guessing about what happens after you call.')}
  <ol class="steps3" data-stagger>
    <li><h3>You tell us what’s wrong</h3><p>Call, text or use the form. We ask a few questions and book the earliest time that works for you.</p></li>
    <li><h3>We find the cause and explain it</h3><p>The technician tests the system, shows you what failed and gives you the price before any work starts.</p></li>
    <li><h3>We fix it and check it</h3><p>Repair done, system tested in both modes, and tips so the same problem doesn’t come back.</p></li>
  </ol>
</div></section>`;

// Garantía (confirmada) y financiación (solo si NexClima la confirma en data.mjs: site.financing).
const assurance = () => {
  const blocks = [];
  if (site.warranty) blocks.push(`<div class="assure-item">${icon('shield')}<div><h2>Warranty</h2><ul><li>1-year installation warranty</li><li>5–10 year manufacturer parts warranty</li></ul></div></div>`);
  if (site.financing) blocks.push(`<div class="assure-item">${icon('check')}<div><h2>Financing</h2><p>${esc(site.financing)}</p><a class="btn btn-ghost" href="${site.phoneHref}" data-loc="financing">${icon('phone')} Call ${site.phone}</a></div></div>`);
  return blocks.length ? `<section class="sec soft assure" aria-label="Warranty${site.financing ? ' and financing' : ''}"><div class="wrap"><div class="assure-grid${blocks.length > 1 ? ' two' : ''}" data-stagger>${blocks.join('')}</div></div></section>` : '';
};

// Bloque en español (lang="es") con texto propio de cada página. Solo atención por teléfono, texto y WhatsApp.
const esBox = (e, loc, soft = true) => (e && site.languages ? `<section class="sec ${soft ? 'soft ' : ''}assure" lang="es" aria-label="Servicio en español"><div class="wrap"><div class="assure-grid" data-stagger><div class="assure-item">${icon('chat')}<div><h2>${esc(e.h)}</h2><p>${esc(e.p)}</p><a class="btn btn-ghost" href="${site.phoneHref}" data-loc="${loc}">${icon('phone')} ${site.phone}</a></div></div></div></div></section>` : '');
const esHi = '<span lang="es">Se habla español</span>';

const areasGrid = (list = cities) => `<div class="areas" data-stagger>${list.map((c) => `<a href="${url(c.slug)}">${c.name}<span>${c.county.replace(' County', ' Co.')}</span></a>`).join('')}</div>`;

const faqBlock = (faq, title = 'Frequently asked questions') => `<section class="sec"><div class="wrap split top">
  ${head(title, `Still unsure? Call ${tel('faq')} and ask a technician.`)}
  <div class="faq" data-stagger>${faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${telText(esc(a), 'faq')}</p></details>`).join('')}</div>
</div></section>`;

const ctaBand = (h = 'Need heat or AC fixed?', p = `Call ${site.phone} or book online. We serve ${cityText}.`) => `<section class="cta-band on-dark"><div class="wrap" data-reveal>
  <div><h2>${esc(h)}</h2><p>${telText(esc(p), 'cta')}</p></div>
  <div class="acts"><a class="btn btn-sun" href="${site.phoneHref}" data-loc="cta">${icon('phone')} Call ${site.phone}</a>${book('Book online', 'btn btn-ghost', 'cta')}</div>
  ${xmas ? wreath : ''}
</div></section>`;

const pages = [];
const add = (slug, html, { sitemap = true, priority = '0.7' } = {}) => pages.push({ slug, html, sitemap, priority });

// ---------- Inicio ----------
{
  const body = `
${hero({ alt: aiAlt.hero, diag: site.diagnosticPrice ? `${site.diagnosticPrice} diagnostic, no extra charge if we do the repair` : '', eyebrow: 'Based in La Vergne, TN', h1: '<span class="hl">Heating &amp; AC repair</span> for Middle Tennessee homes', lead: `Local, <strong>residential-only HVAC technicians</strong>${site.responseTime ? ' with <strong>same-day service</strong>' : ''}. We find the real cause, explain your options in plain words and get your home comfortable again.`, ticks: ['Repair, tune-ups and new systems for homes only', `${site.homeownersServed} Middle Tennessee homeowners served`, 'The price explained before any work starts'] })}
${quoteBar({ title: 'Get your AC or heat fixed' })}
${proofStrip()}
<section class="sec first" id="services"><div class="wrap">
  ${head('Residential HVAC services', 'One local team for everything your heating and cooling system needs, from a noisy blower to a full replacement.')}
  ${serviceCards()}
</div></section>
<section class="sec soft"><div class="wrap split">
  ${head('Sound familiar?', 'These are the calls we get most. If one of them is happening at your house, a technician can usually find the cause in one visit.', book('Book a diagnosis', 'btn btn-sun', 'signs'))}
  <ul class="signs" data-stagger>${['AC running, but blowing warm air', 'Heat pump covered in ice', 'Water leaking under the indoor unit', 'Some rooms always hot or cold', 'Strange noise or smell from the vents', 'Power bill higher than last year'].map((x) => `<li>${x}</li>`).join('')}</ul>
</div></section>
${howItWorks()}
${assurance()}
<section class="sec"><div class="wrap">
  ${head('What homeowners say about NexClima', `Real reviews from Google, from homeowners across Middle Tennessee. <a href="${site.reviewsUrl}" rel="noopener" target="_blank">Read all reviews</a>.`)}
  ${reviewGrid()}
</div></section>
<section class="sec soft"><div class="wrap">
  ${head('Areas we serve', 'Our HVAC team is based in La Vergne, so we reach most of Middle Tennessee within a short drive. Pick your city for local details.')}
  ${areasGrid()}
</div></section>
<section class="sec"><div class="wrap split">
  <div data-reveal><h2>A local team, not a call center</h2>
    <p>NexClima was started by ${site.founders.join(' and ')} to give Middle Tennessee homeowners an HVAC company that answers its own phone, shows up when it says it will and explains things honestly.</p>
    <p>We work only on homes. That focus means our technicians know the heat pumps, gas furnaces and air handlers found in local houses, and the problems Tennessee summers and winters cause.</p>
    <ul class="facts" style="margin:22px 0 26px">
      <li>${icon('shield')}<span><strong>Honest recommendations.</strong> If a repair makes more sense than a new system, we tell you.</span></li>
      <li>${icon('house')}<span><strong>Clean work.</strong> Shoe covers inside and the work area cleaned up before we leave.</span></li>
      <li>${icon('chat')}<span><strong>Easy to reach.</strong> Call, text or <a href="${site.whatsapp}" rel="noopener" data-loc="about">WhatsApp</a> the same local number.</span></li>
      ${site.languages ? `<li>${icon('users')}<span><strong>We speak English and Spanish.</strong> <span lang="es">Se habla español: llámenos y le atendemos en español.</span></span></li>` : ''}
    </ul>
    <a class="btn btn-ghost" href="/about-us/">About our team</a></div>
  <div class="frame" data-reveal>${pic('team', '(max-width: 900px) 92vw, 560px', ` style="object-position:${IMG.team.pos}"`)}</div>
</div></section>
${faqBlock(homeFaq)}
${ctaBand()}`;
  add('', layout({ slug: '', heroImg: 'hero', title: 'Heating & AC Repair in Middle Tennessee | NexClima HVAC', desc: `Same-day heating & AC repair, tune-ups and new systems for homes in Nashville, Murfreesboro, Smyrna & La Vergne, TN. ${site.diagnosticPrice ? `${site.diagnosticPrice} diagnostic. ` : ''}Call ${site.phone}.`, body, ld: [faqLd(homeFaq)] }), { priority: '1.0' });
}

// ---------- Hub de servicios ----------
add('hvac-services', layout({
  slug: 'hvac-services', heroImg: 'hero', title: 'Residential HVAC Services in Middle Tennessee | NexClima',
  desc: `AC repair, heating repair, tune-ups and HVAC replacement for Middle Tennessee homes, from La Vergne to Nashville. Call ${site.phone}.`,
  ld: [crumbsLd([['Home', ''], ['HVAC services', 'hvac-services']])],
  body: `${hero({ crumbs: '<a href="/">Home</a> / HVAC services', h1: 'Residential HVAC services', lead: 'Repair, maintenance and replacement for central air conditioners, heat pumps and furnaces, for homes across Middle Tennessee.', ticks: ['Homes only: houses, townhomes and condos', 'All major brands', 'The price explained before work starts'] })}
  ${quoteBar()}
  <section class="sec first"><div class="wrap">${head('Choose a service')}${serviceCards()}</div></section>
  ${howItWorks()}${ctaBand()}`,
}), { priority: '0.8' });

// ---------- Páginas de servicio ----------
for (const s of services) {
  const others = services.filter((x) => x !== s);
  const body = `
${hero({ img: svcImg[s.slug], crumbs: `<a href="/">Home</a> / <a href="/hvac-services/">HVAC services</a> / ${s.short}`, h1: esc(s.h1), lead: esc(s.lead), ticks: ['Local technicians based in La Vergne', s.slug === 'system-replacement' && site.warranty ? '1-year installation warranty + 5–10 year manufacturer parts warranty' : 'The price explained before work starts'] })}
${quoteBar({ title: `Book ${s.short.toLowerCase()}` })}
<section class="sec soft first"><div class="wrap split">
  ${head(`Signs you need ${s.short.toLowerCase()}`, 'If you notice any of these, call before a small problem becomes an expensive one.', book('Book a visit', 'btn btn-sun', 'signs'))}
  <ul class="signs" data-stagger>${s.signs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
</div></section>
<section class="sec"><div class="wrap">
  ${head(`What our ${s.short.toLowerCase()} covers`)}
  <div class="grid g2" data-stagger>${s.work.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
</div></section>
${howItWorks()}
${esBox(s.es, 'service-es')}
<section class="sec"><div class="wrap">${head('Reviews from local homeowners')}${reviewGrid(reviews.slice(0, 2))}</div></section>
<section class="sec soft"><div class="wrap">${head(`${s.short} near you`, `We provide ${s.short.toLowerCase()} in these Middle Tennessee cities.`)}${areasGrid()}</div></section>
${faqBlock(s.faq, `${s.short} questions`)}
<section class="sec soft"><div class="wrap">${head('Other HVAC services')}${serviceCards(others)}</div></section>
${ctaBand()}`;
  add(s.slug, layout({
    slug: s.slug, heroImg: svcImg[s.slug], title: `${s.title} | NexClima`, desc: s.meta, body,
    ld: [crumbsLd([['Home', ''], ['HVAC services', 'hvac-services'], [s.short, s.slug]]), faqLd(s.faq), { '@type': 'Service', '@id': serviceId(s.slug), name: s.schemaName, description: `${s.schemaDesc}, for homes in ${cityText}, TN.`, serviceType: s.short, provider: { '@id': `${site.url}/#business` }, areaServed: cities.map(placeLd), url: abs(s.slug), image: `${site.url}${largest(svcImg[s.slug])}` }],
    mainEntity: serviceId(s.slug),
  }), { priority: '0.9' });
}

// ---------- Hub de zonas ----------
add('service-areas', layout({
  slug: 'service-areas', heroImg: 'visit', title: 'HVAC Service Areas in Middle Tennessee | NexClima',
  desc: `Residential heating and AC service in ${cityText}, TN. Find your city.`,
  ld: [crumbsLd([['Home', ''], ['Service areas', 'service-areas']])],
  body: `${hero({ img: 'visit', crumbs: '<a href="/">Home</a> / Service areas', h1: 'HVAC service areas in Middle Tennessee', lead: 'Our La Vergne-based HVAC team serves eight cities and the Antioch community across Rutherford, Davidson, Williamson and Wilson counties.' })}
  ${quoteBar()}
  <section class="sec first"><div class="wrap">${head('Choose your city')}
  <div class="grid g2" data-stagger>${cities.map((c) => `<a class="card" href="${url(c.slug)}"><h3>${c.name}, TN</h3><p>${esc(c.drive)}. ZIP ${c.zips.join(', ')}.</p><span class="more">HVAC in ${c.name} <i>→</i></span></a>`).join('')}</div></div></section>
  ${ctaBand()}`,
}), { priority: '0.8' });

// ---------- Páginas de ciudad ----------
// Foto de cada ciudad: Nashville tiene la suya; el resto rota para que no se repita la misma.
const cityImgs = ['visit', 'hero', 'about', 'svc-maintenance'];
const cityImgFor = { 'La Vergne': 'visit', Smyrna: 'yearround', Murfreesboro: 'winterhome', Nashville: 'nashville', Brentwood: 'coolhome', Franklin: 'familyroom', 'Mt. Juliet': 'thermostat', Lebanon: 'bedroom', Antioch: 'svc-ac' };
const cityByName = Object.fromEntries(cities.map((c) => [c.name, c]));
// WEB-02: experiencia local documentada (HCP y confirmación de NexClima). Reutiliza el bloque foto + texto de
// «How we work» (WEB-01); sin foto, el mismo bloque solo con texto. Enlaces internos solo cuando ayudan.
const localBlock = (c) => `<section class="sec tight" aria-labelledby="local-${c.slug}"><div class="wrap">
  <ul class="how-cards" data-stagger><li class="how-card${c.extra.img ? '' : ' text-only'}">
    ${c.extra.img ? `<figure class="how-ph">${pic(c.extra.img, '(max-width: 800px) 240px, 240px')}</figure>` : ''}
    <div class="how-body"><h2 id="local-${c.slug}">${esc(c.extra.h)}</h2>${c.extra.p.map((x) => `<p>${esc(x)}</p>`).join('')}${c.extra.links ? `<p class="how-links">${c.extra.links.map(([t, slug]) => `<a href="${url(slug)}">${esc(t)} <i>→</i></a>`).join('')}</p>` : ''}</div>
  </li></ul>
</div></section>`;
cities.forEach((c, ci) => {
  const img = cityImgFor[c.name] || cityImgs[ci % cityImgs.length];
  const faq = c.faq || [
    [`Do you offer AC and heating repair in ${c.name}, TN?`, `Yes. We repair, maintain and replace central air conditioners, heat pumps and furnaces for homes throughout ${c.name}, including ${c.areas.slice(0, 3).join(', ')}.`],
    [`How far is NexClima from ${c.name}?`, `${c.drive}. Call ${site.phone} and we’ll give you the earliest time available.`],
    [`Which ZIP codes in ${c.name} do you cover?`, `${c.zips.join(', ')}${c.zips.length > 1 ? ' and the areas around them' : ' and the surrounding area'}. If you’re unsure, just call and ask.`],
    [`Which ${c.name} neighborhoods do you cover?`, `All of ${c.name}, including ${c.areas.join(', ')}. We also work in nearby ${c.nearby.map((n) => cityBy[n].name).join(', ')}.`],
    [`Do you service heat pumps as well as furnaces in ${c.name}?`, `Yes. We repair and maintain heat pumps, gas furnaces and central air conditioners of every major brand in homes across ${c.name} and the rest of ${c.county}.`],
    ['Do you work on commercial buildings?', 'No. We focus on homes only: houses, townhomes and condos.'],
  ];
  // WEB-02: política de diagnóstico aprobada el 20-12-2026, igual en las nueve zonas (si la zona no trae ya su pregunta).
  if (site.diagnosticPrice && !faq.some(([q]) => /diagnostic/i.test(q))) faq.splice(1, 0, [`How much is a diagnostic visit in ${c.name}?`, diagnosticPolicy]);
  const body = `
${hero({ img, alt: cityAlt[img] || IMG[img].alt, diag: site.diagnosticPrice ? `${site.diagnosticPrice} diagnostic, no extra charge if we do the repair` : '', crumbs: `<a href="/">Home</a> / <a href="/service-areas/">Service areas</a> / ${c.name}`, eyebrow: `${c.name}, ${c.county}`, h1: c.h1 || `HVAC repair &amp; AC service in <span class="hl">${c.name}, TN</span>`, lead: esc(c.intro), ticks: [esc(c.drive), 'Residential AC, heat pump and furnace service', 'The price explained before work starts'] })}
${quoteBar({ title: `Request service in ${c.name}`, city: c.name })}
<section class="sec first city-intro"><div class="wrap split">
  <div class="prose" data-reveal><h2>Heating and cooling for ${c.name} homes</h2>
    <p>${esc(c.local)}</p>
    <p>${esc(c.about || 'Whatever the age of your home, our approach is the same: inspect the equipment, explain what we find and give you practical repair or replacement options with the price up front.')}</p>${site.diagnosticPrice ? `
    <p class="how-note">${esc(diagnosticPolicy)}</p>` : ''}</div>
  <div data-reveal><h3>Neighborhoods we serve in ${c.name}</h3><ul class="tags">${c.areas.map((a) => `<li>${cityByName[a] ? `<a href="${url(cityByName[a].slug)}">${esc(a)}</a>` : esc(a)}</li>`).join('')}</ul>
    <h3 style="margin-top:24px">ZIP codes</h3><ul class="tags">${c.zips.map((z) => `<li>${z}</li>`).join('')}</ul></div>
</div></section>
<section class="sec soft"><div class="wrap">${head(`HVAC services in ${c.name}`)}${serviceCards(services, 'h3', c.serviceNotes, cityAlt)}</div></section>
${c.extra ? localBlock(c) : ''}
${c.problems ? `<section class="sec"><div class="wrap split">
  ${head(`Common HVAC problems we fix in ${c.name}`, 'If one of these is happening at your house, a technician can usually find the cause in one visit.', book('Book a diagnosis', 'btn btn-sun', 'signs'))}
  <ul class="signs" data-stagger>${c.problems.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
</div></section>` : ''}
${howItWorks()}
${esBox(c.es, 'city-es')}
<section class="sec"><div class="wrap">${head('What Middle Tennessee homeowners say')}${reviewGrid([reviews[(ci * 2) % reviews.length], reviews[(ci * 2 + 1) % reviews.length]])}</div></section>
${faqBlock(faq, `HVAC service in ${c.name}: questions`)}
<section class="sec soft"><div class="wrap">${head('Nearby areas we also serve')}
<div class="areas" data-stagger>${c.nearby.map((n) => `<a href="${url(n)}">${cityBy[n].name}<span>${cityBy[n].county.replace(' County', ' Co.')}</span></a>`).join('')}<a href="/service-areas/">All areas<span>${areaCount}</span></a></div></div></section>
${ctaBand(`Need HVAC service in ${c.name}?`, `Call ${site.phone} or book online. Local team based in La Vergne.`)}`;
  add(c.slug, layout({
    slug: c.slug, heroImg: img, title: `HVAC Repair & AC Service in ${c.name}, TN | NexClima`,
    desc: c.meta || `Residential AC repair, heating repair, tune-ups and HVAC replacement in ${c.name}, TN (${c.zips.join(', ')}). Local team. Call ${site.phone}.`,
    // WEB-02: contenedor «loc» para que el espaciado compacto (styles.css) solo afecte a las páginas locales.
    body: `<div class="loc">${body}</div>`, ld: [crumbsLd([['Home', ''], ['Service areas', 'service-areas'], [c.name, c.slug]]), faqLd(faq), {
      // Service de la zona: solo esta localidad; el HVACBusiness (#business) sigue siendo uno para todo el sitio.
      '@type': 'Service', '@id': serviceId(c.slug), name: `Residential HVAC Services in ${c.name}, TN`,
      description: `Residential AC repair, heating repair, tune-ups and HVAC system replacement for homes in ${c.name}, TN${c.partOf ? ` (part of ${c.partOf}, ${c.county})` : ''}. ${c.intro}`,
      serviceType: services.map((x) => x.schemaName), provider: { '@id': `${site.url}/#business` }, areaServed: placeLd(c),
      url: abs(c.slug), image: `${site.url}${largest(img)}`,
    }],
    mainEntity: serviceId(c.slug),
  }), { priority: '0.9' });
});

// ---------- Nosotros ----------
// «How we work» (WEB-01): bloques horizontales con la foto auténtica y el texto lado a lado, alternando el lado de la
// foto. Cada foto conserva su proporción natural (sin recorte) y su ancho depende de la orientación. En móvil se apilan.
const howWeWorkBlock = () => `<section class="sec tight soft" aria-labelledby="how-we-work"><div class="wrap">
  <div class="sec-head" data-reveal><h2 id="how-we-work">How we work</h2><p>${esc(howWeWork.intro)}</p></div>
  <ul class="how-cards" data-stagger>${howWeWork.steps.map((st, i) => { const wide = IMG[st.img].ratio[0] > IMG[st.img].ratio[1]; return `<li class="how-card${wide ? ' wide' : ''}${i % 2 ? ' flip' : ''}">
    <figure class="how-ph">${pic(st.img, wide ? '(max-width: 800px) 92vw, 420px' : '(max-width: 800px) 240px, 240px')}</figure>
    <div class="how-body"><h3>${esc(st.h)}</h3>${st.p.map((x) => `<p>${esc(x)}</p>`).join('')}${st.fee && site.diagnosticPrice ? `<p class="how-note">${esc(diagnosticPolicy)}</p>` : ''}${st.links.length ? `<p class="how-links">${st.links.map(([t, slug]) => `<a href="${url(slug)}">${esc(t)} <i>→</i></a>`).join('')}</p>` : ''}</div>
  </li>`; }).join('')}</ul>
</div></section>`;
add('about-us', layout({
  slug: 'about-us', heroImg: 'about-hero', title: 'About NexClima | Local HVAC Company in La Vergne, TN',
  desc: `NexClima is a residential HVAC company based in La Vergne, TN, founded by ${site.founders.join(' and ')}. Serving homeowners across Middle Tennessee.`,
  ld: [crumbsLd([['Home', ''], ['About us', 'about-us']])],
  body: `${hero({ img: 'about-hero', crumbs: '<a href="/">Home</a> / About us', h1: 'A local HVAC company for Middle Tennessee homes', lead: `NexClima was founded by ${site.founders.join(' and ')} with a simple idea: treat every home like our own and every homeowner like a neighbor.`, ticks: [`${site.homeownersServed} homeowners served`, 'Residential only', `Based on Murfreesboro Road in ${site.city}`] })}
  ${quoteBar()}
  <section class="sec tight first"><div class="wrap story">
    <div class="story-intro prose" data-reveal><h2>Our story</h2>
    <p>${site.founders.join(' and ')} started NexClima to build the kind of HVAC company they would want to call themselves: one that picks up the phone, shows up on time, and explains what is wrong without pressure to buy more than you need.</p>
    <p>Today we focus entirely on homes in ${cityText}. We repair and maintain air conditioners, heat pumps and furnaces, and we help homeowners choose the right new system when the old one has had its day.</p>
    </div>
    <figure class="story-photo" data-reveal>${pic('story', '(max-width: 900px) 280px, 340px')}<figcaption>Co-founder ${esc(site.founders[0])} at work</figcaption></figure>
    <ul class="facts story-facts" data-stagger>
      <li>${icon('shield')}<span><strong>Honest recommendations.</strong> Repair when repair makes sense; replacement only when it really pays off.</span></li>
      <li>${icon('chat')}<span><strong>Clear communication.</strong> You know what we found, what it costs and what happens next.</span></li>
      <li>${icon('house')}<span><strong>Homeowner first.</strong> Shoe covers, a clean work area and respect for your home.</span></li>
      ${site.languages ? `<li>${icon('users')}<span><strong>English and Spanish.</strong> <span lang="es">Se habla español: llámenos y le atendemos en español.</span></span></li>` : ''}
    </ul>
  </div></section>
  ${howWeWorkBlock()}
  <section class="sec tight"><div class="wrap">${head('Reviews from our customers')}${reviewGrid()}</div></section>
  ${ctaBand()}`,
}), { priority: '0.6' });

// ---------- Contacto ----------
add('contact-us', layout({
  slug: 'contact-us', heroImg: 'hero', title: 'Contact NexClima | HVAC Service in La Vergne & Middle TN',
  desc: `Call ${site.phone}, text, WhatsApp or book online. NexClima, ${site.street}, ${site.city}, TN ${site.zip}.`,
  ld: [crumbsLd([['Home', ''], ['Contact', 'contact-us']])],
  body: `${hero({ crumbs: '<a href="/">Home</a> / Contact', h1: 'Contact NexClima', lead: 'The fastest way to get help is to call. You can also text, send a WhatsApp message or use the form.', call: false,
    ticks: [`<a style="color:#fff" href="${site.phoneHref}" data-loc="contact">${site.phone}</a> · call or <a style="color:#fff" href="${site.sms}" data-loc="contact">text</a>`, `<a style="color:#fff" href="${site.whatsapp}" rel="noopener" data-loc="contact">Message us on WhatsApp</a>`, `${esc(site.street)}, ${esc(site.city)}, ${site.region} ${site.zip}`, ...(site.hoursConfirmed ? [site.hours.map((h) => `${h.days}: ${h.time}`).join(' · ')] : [])] })}
  ${quoteBar()}
  <section class="sec soft first"><div class="wrap">${head('Areas we serve')}${areasGrid()}</div></section>
  ${site.languages ? esBox({ h: 'Atención en español', p: '¿Prefiere hablar en español? Llámenos o escríbanos por mensaje de texto o WhatsApp al mismo número. Le ayudamos a programar la visita y le explicamos el problema y el precio en español.' }, 'contact-es', false) : ''}`,
}), { priority: '0.6' });

// ---------- Ofertas ----------
add('specials', layout({
  slug: 'specials', heroImg: 'svc-maintenance', title: 'HVAC Specials & Tune-Up Offers | NexClima',
  desc: promoOn
    ? `NexClima HVAC specials in Middle Tennessee: ${tuneUp.promo.price} winter heating tune-up (regular ${tuneUp.regular}) through ${longDate(tuneUp.promo.ends)}, and a free second opinion on replacement quotes.`
    : `NexClima HVAC specials in Middle Tennessee: ${tuneUp.regular} AC or heating tune-up and a free second opinion on your HVAC replacement quote. Call ${site.phone}.`,
  noindex: !specialsConfirmed,
  ld: [crumbsLd([['Home', ''], ['Specials', 'specials']])],
  body: `${hero({ img: 'svc-maintenance', crumbs: '<a href="/">Home</a> / Specials', h1: 'Current HVAC offers', lead: 'Mention the offer when you call or in the form.', call: false })}
  ${quoteBar()}
  <section class="sec first"><div class="wrap"><div class="grid g2" data-stagger>${offers.map((o) => (o.promo
    ? `<div class="offer"><h2 style="font-size:1.4rem"${promoAttr(tuneUp.title)}>${esc(o.title)}</h2><p class="price"${promoAttr(o.regular)}>${esc(o.price)} <s>${esc(o.regular)}</s></p><p${promoAttr()}><strong>Regular price: ${esc(o.regular)}. Special price: ${esc(o.price)}. Save ${esc(o.save)}.</strong> Offer valid through ${esc(o.until)}.</p><p${promoAttr(tuneUp.text)}>${esc(o.text)}</p>${book('Claim this offer', 'btn btn-sun', 'specials').replace('<a ', `<a${promoAttr('Book a tune-up')} `)}</div>`
    : `<div class="offer"><h2 style="font-size:1.4rem">${esc(o.title)}</h2><p class="price">${esc(o.price)} ${o.was ? `<s>${esc(o.was)}</s>` : ''}</p><p>${esc(o.text)}</p>${book(o.cta || 'Claim this offer', 'btn btn-sun', 'specials')}</div>`)).join('')}</div></div></section>`,
}), { sitemap: specialsConfirmed, priority: '0.5' });

// ---------- Empleo ----------
const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || careers.turnstileSiteKey || '';
if (isProd && onCloudflare && !turnstileSiteKey) console.warn('AVISO: falta TURNSTILE_SITE_KEY; el formulario de /careers/ sale desactivado.');
// Candidaturas para oportunidades futuras (no hay vacantes publicadas: sin JobPosting). El formulario envía a
// /api/careers (worker/careers.js), que valida en el servidor y reenvía por correo; nada se guarda en la web.
{
  const opt = (list, ph) => `<option value="">${ph}</option>${list.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}`;
  const fld = (id, label, input, req = true, hint = '') => `<div class="field" id="f-${id}"><label for="c-${id}">${label}${req ? ' <span aria-hidden="true">*</span>' : ' <span class="opt">(optional)</span>'}</label>${input}${hint ? `<span class="hint" id="h-${id}">${hint}</span>` : ''}<span class="err" id="e-${id}"></span></div>`;
  const values = [['Professional workmanship', 'Doing the job right, testing our work and leaving every home clean.'], ['Customer service', 'Explaining problems in plain words and treating every homeowner with respect.'], ['Safety', 'Working safely around electricity, refrigerant, gas appliances, attics and crawl spaces.'], ['Continuous learning', 'Staying current with heat pumps, furnaces, controls and new equipment.'], ['Integrity', 'Honest recommendations, even when a repair costs less than a replacement.'], ['Teamwork', 'Technicians, installers and the office working together so customers get a smooth visit.']];
  const form = `<form class="cform" name="careers" method="POST" action="/api/careers" enctype="multipart/form-data" novalidate data-max-mb="${careers.resumeMaxMB}" data-turnstile="${esc(turnstileSiteKey)}" data-tel="${site.phoneHref}" data-phone="${site.phone}" data-email="${site.email}">
    <p class="hp"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="cgrid">
      ${fld('first', 'First name', '<input id="c-first" name="firstName" autocomplete="given-name" maxlength="60" required>')}
      ${fld('last', 'Last name', '<input id="c-last" name="lastName" autocomplete="family-name" maxlength="60" required>')}
      ${fld('email', 'Email address', '<input id="c-email" name="email" type="email" autocomplete="email" maxlength="254" required>')}
      ${fld('phone', 'Phone number', '<input id="c-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(615) 555-0123" required>')}
      ${fld('city', 'City and state', '<input id="c-city" name="cityState" autocomplete="address-level2" maxlength="80" placeholder="Smyrna, TN" required>')}
      ${fld('position', 'Position of interest', `<select id="c-position" name="position" required>${opt(careers.positions, 'Choose one')}</select>`)}
      ${fld('experience', 'Years of HVAC experience', `<select id="c-experience" name="experience" required>${opt(careers.experience, 'Choose one')}</select>`)}
      <fieldset class="field" id="f-employment"><legend>Employment preference <span aria-hidden="true">*</span></legend><div class="choices">${careers.employment.map((x, i) => `<label><input type="radio" name="employment" value="${esc(x)}"${i === 0 ? ' id="c-employment"' : ''} required> ${esc(x)}</label>`).join('')}</div><span class="err" id="e-employment"></span></fieldset>
      ${fld('availability', 'Availability', '<input id="c-availability" name="availability" maxlength="200" placeholder="When you could start, days and hours" required>')}
      ${fld('epa', 'EPA Section 608 certification', `<select id="c-epa" name="epa">${opt(careers.epa, 'Choose one')}</select>`, false, 'Not required for office or entry-level roles.')}
      <div class="wide">${fld('certs', 'Other relevant certifications or licenses', '<input id="c-certs" name="certifications" maxlength="300">', false)}</div>
      <div class="wide">${fld('info', 'Additional information', '<textarea id="c-info" name="info" rows="4" maxlength="2000"></textarea>', false, 'Experience, skills or anything you’d like us to know. Please don’t include your Social Security number, date of birth or ID documents.')}</div>
      <div class="wide">${fld('resume', 'Resume', `<input id="c-resume" name="resume" type="file" accept="application/pdf,.pdf" aria-describedby="h-resume">`, false, `PDF only, up to ${careers.resumeMaxMB} MB.`)}</div>
      <div class="wide field" id="f-consent"><label class="check"><input id="c-consent" type="checkbox" name="consent" value="yes" required> <span>I agree that NexClima may use the information I submit to review my application and contact me about current or future job opportunities, as described in the <a href="/privacy-policy/#applicants">privacy policy</a>. <span aria-hidden="true">*</span></span></label><span class="err" id="e-consent"></span></div>
    </div>
    <p class="req-note">* Required. Submitting your information does not guarantee an interview or a job offer.</p>
    ${turnstileSiteKey ? '<div class="ts-box" id="c-turnstile" aria-label="Security check"></div>' : `<p class="form-msg err" style="display:block">Online applications are temporarily unavailable. Please email ${site.email} or call ${site.phone}.</p>`}
    <button type="submit" class="btn btn-sun"${turnstileSiteKey ? '' : ' disabled'}>Submit my information</button>
    <div class="form-msg" role="alert"></div>
    <noscript><p class="form-msg err" style="display:block">This form needs JavaScript. You can also call us at ${site.phone} or email ${site.email}.</p></noscript>
  </form>
  <div class="thanks" role="status">${icon('ok')}<div><h3>Thank you, we received your information</h3><p>We’ll keep it on file for future opportunities and contact you if a role opens that fits your experience.</p></div></div>`;
  add('careers', layout({
    slug: 'careers', heroImg: 'about', title: 'HVAC Careers in Middle Tennessee | NexClima',
    desc: 'Build your HVAC career with NexClima, a locally owned residential HVAC company in La Vergne, TN. Share your information for future technician and office roles.',
    ld: [crumbsLd([['Home', ''], ['Careers', 'careers']])],
    body: `${hero({ img: 'about', crumbs: '<a href="/">Home</a> / Careers', h1: 'Build Your HVAC Career with NexClima', lead: 'NexClima Inc is a growing, locally owned residential HVAC company serving Middle Tennessee. We’re interested in connecting with motivated HVAC professionals and individuals looking to build a career in the heating and cooling industry. Submit your information to be considered for future opportunities as our team grows.', ticks: null, call: false })}
  <section class="sec first"><div class="wrap split top">
    ${head('Areas of interest', 'We collect applications for future opportunities. We don’t have specific openings listed right now; when a role opens that fits your experience, we’ll contact you.', '<a class="btn btn-sun" href="#apply">Submit your information</a>')}
    <ul class="signs" data-stagger>${careers.positions.filter((x) => x !== 'Other').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </div></section>
  <section class="sec soft"><div class="wrap">${head('What we value')}
    <div class="grid g3" data-stagger>${values.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
  </div></section>
  <section class="sec" id="apply"><div class="wrap"><div class="cbox" data-reveal>
    <h2>Submit your information</h2>
    <p>Tell us about yourself and the kind of work you’re interested in. A resume is optional.</p>
    ${form}
  </div></div></section>
  <script src="/careers.js?v=${careersVer}" defer></script>
  ${esBox({ h: 'Empleo en NexClima', p: 'Somos una empresa local de climatización residencial y atendemos en inglés y en español. Puede enviar sus datos con este formulario (puede escribir sus respuestas en español) o llamarnos para hablar en español sobre oportunidades futuras.' }, 'careers-es')}`,
  }), { priority: '0.4' });
}

// ---------- Privacidad ----------
add('privacy-policy', layout({
  slug: 'privacy-policy', title: 'Privacy Policy | NexClima', desc: `How NexClima collects and uses the information you send by phone, text, WhatsApp, email or our online form${site.ga4 ? ', how cookies are used' : ''} and how to update or delete it.`,
  body: `<section class="sec"><div class="wrap prose"><h1>Privacy policy</h1>
  <p>When you contact NexClima by phone, text, WhatsApp, email or our online form, we collect the details you give us (such as your name, phone number, city and the problem with your system) only to respond to your request and schedule service.</p>
  <p>We do not sell or rent your information. We share it only with the people at NexClima who need it to help you, and with service providers that host this website and deliver form messages.</p>
  <p>${site.ga4 ? 'With your permission, this website uses Google Analytics cookies to understand how visitors use it, for example which pages lead to a call or a form request. They load only after you click “Accept” in the cookie notice, and you can change your choice at any time with “Cookie settings” at the bottom of any page.' : 'This website does not use analytics or advertising cookies.'}</p>
  <h2 id="applicants">Job applicants</h2>
  <p>If you submit your information on our <a href="/careers/">careers page</a>, we collect what you enter in the form: your name, email address, phone number, city and state, the position you’re interested in, your HVAC experience, employment preference, availability, EPA Section 608 certification and other certifications, any additional information you choose to share and, if you attach it, your resume (PDF). We don’t ask for Social Security numbers, dates of birth, banking information or identification documents; please don’t include them.</p>
  <p>We use this information only to review your application and to contact you about current or future job opportunities at NexClima. Submitting it does not guarantee an interview or a job offer.</p>
  <p>To block automated spam, the careers form uses Cloudflare Turnstile, which checks technical information about your browser and connection (such as your IP address) when you submit it. Cloudflare processes this information under its own privacy policy.</p>
  <p>Your application is sent from our website, through our email delivery provider, to NexClima’s business email, where only the people at NexClima responsible for hiring can see it. It is not published, it is not stored on this website, and it is not sent to Google Analytics or used for advertising.</p>
  <p>${careers.retention ? `${esc(careers.retention)} If you ask us to delete your application sooner, we will.` : 'We keep applications only while they are useful for considering you for opportunities at NexClima, and we delete your application sooner if you ask us to.'} To see, update or delete your application, contact us using the details below.</p>
  <p>To ask us to update or delete your information, call <a href="${site.phoneHref}">${site.phone}</a> or email <a href="mailto:${site.email}">${site.email}</a>.</p>
  <p>${esc(site.legalName)}, ${esc(site.street)}, ${esc(site.city)}, ${site.region} ${site.zip}.</p></div></section>`,
}), { priority: '0.2' });

// ---------- Gracias (sin JS) ----------
add('thank-you', layout({
  slug: 'thank-you', title: 'Request received | NexClima', desc: 'We received your service request.', noindex: true, mbar: false,
  body: `<section class="sec"><div class="wrap prose"><h1>Thanks, we got your request</h1><p>${esc(afterSend)} If it’s urgent, call <a href="${site.phoneHref}">${site.phone}</a>.</p><p><a class="btn btn-sun" href="/">Back to home</a></p></div></section>`,
}), { sitemap: false });

// ---------- Confirmación de reserva online (Housecall Pro) ----------
// Destino del «Booking Redirect» configurado en Housecall Pro. Noindex (meta y X-Robots-Tag), fuera del sitemap y NO
// bloqueada en robots.txt, para que Google pueda leer el noindex. Sin botones de reserva ni formularios. No dice que la
// cita esté confirmada: el equipo llama para confirmarla. El evento booking_completed lo decide src/app.js.
add('booking-confirmation', layout({
  slug: 'booking-confirmation', title: 'Service request received | NexClima', desc: 'We received your online service request.', noindex: true, mbar: false, bookCta: false,
  body: `<section class="sec" data-booking-confirmation><div class="wrap prose">
  <h1>Thank you! Your service request has been received.</h1>
  <p>Our team will contact you shortly to confirm your appointment details.</p>
  <div lang="es"><p><strong>¡Gracias! Hemos recibido su solicitud de servicio.</strong></p>
  <p>Nuestro equipo se comunicará con usted para confirmar los detalles de su cita.</p></div>
  <p>Questions? Call <a href="${site.phoneHref}" data-loc="booking_confirmation">${site.phone}</a>.</p>
  <p><a class="btn btn-sun" href="/">Return to Homepage</a></p></div></section>`,
}), { sitemap: false });

// ---------- Escribir ----------
for (const p of pages) {
  const dir = p.slug ? join(out, p.slug) : out;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), p.html);
}
writeFileSync(join(out, '404.html'), layout({ slug: '404', title: 'Page not found | NexClima', desc: 'Page not found.', noindex: true,
  body: `<section class="sec"><div class="wrap prose"><h1>We couldn’t find that page</h1><p>Need heating or AC help? Call <a href="${site.phoneHref}">${site.phone}</a> or start from our <a href="/">home page</a>.</p></div></section>` }));


// lastmod real por página (no la fecha de cada despliegue). La huella de una página es su title, su description, su
// JSON-LD y el texto visible de <main>: cambia solo si cambia el contenido (no por CSS, decoración ni versión del JS).
// src/lastmod.json guarda { slug: { hash, date } }. El build en local lo actualiza (fecha UTC de hoy para las páginas
// cuya huella cambió) y se sube con el commit. En Cloudflare no se escribe: si una huella no coincide (alguien olvidó
// subir lastmod.json), esa URL sale SIN lastmod en vez de con una fecha inventada, y el build lo avisa.
const lmFile = join(root, 'src/lastmod.json');
const lmOld = existsSync(lmFile) ? JSON.parse(readFileSync(lmFile, 'utf8')) : {};
const lmNew = {};
const todayUtc = new Date().toISOString().slice(0, 10);
const fingerprint = (html) => {
  const pick = (re) => (html.match(re) || [, ''])[1];
  const main = pick(/<main id="main">([\s\S]*)<\/main>/).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update([pick(/<title>(.*?)<\/title>/), pick(/<meta name="description" content="(.*?)">/), pick(/<script type="application\/ld\+json">(.*?)<\/script>/), main].join('\n')).digest('hex').slice(0, 16);
};
const missingLastmod = [];
const lastmod = (p) => {
  const hash = fingerprint(p.html);
  const prev = lmOld[p.slug || '/'];
  if (prev && prev.hash === hash) { lmNew[p.slug || '/'] = prev; return prev.date; }
  if (!onCloudflare && !onNetlify) { lmNew[p.slug || '/'] = { hash, date: todayUtc }; return todayUtc; }
  missingLastmod.push(abs(p.slug));
  return '';
};
const sitemapPages = pages.filter((p) => p.sitemap);
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPages.map((p) => { const d = lastmod(p); return `<url><loc>${abs(p.slug)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}<priority>${p.priority}</priority></url>`; }).join('\n')}\n</urlset>\n`);
if (!onCloudflare && !onNetlify && JSON.stringify(lmNew) !== JSON.stringify(lmOld)) writeFileSync(lmFile, JSON.stringify(lmNew, null, 2) + '\n');
if (missingLastmod.length) console.warn(`AVISO: src/lastmod.json no está al día; sin lastmod en ${missingLastmod.length} URL(s). Ejecuta npm run build en local y sube src/lastmod.json.`);
writeFileSync(join(out, 'robots.txt'), staging
  ? 'User-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\nDisallow: /thank-you/\n\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(join(out, '_headers'), `/*\n${staging ? '  X-Robots-Tag: noindex, nofollow\n' : ''}  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/app.js\n  Cache-Control: public, max-age=604800\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/og.jpg\n  Cache-Control: public, max-age=2592000\n${staging ? '' : '/booking-confirmation/\n  X-Robots-Tag: noindex\n'}/llms.txt\n  Content-Type: text/plain; charset=utf-8\n`);
// URLs antiguas o cortas → página equivalente (301 directo, con y sin barra final para no encadenar redirecciones).
const legacy = [['nashville', 'hvac-services-nashville-tn'], ['antioch', 'hvac-services-antioch-tn'], ['contact', 'contact-us'], ['services', 'hvac-services'], ['residential-hvac-services', 'hvac-services']];
writeFileSync(join(out, '_redirects'), `${legacy.map(([from, to]) => `/${from}  /${to}/  301\n/${from}/  /${to}/  301\n`).join('')}/home/  /  301\n/wp-admin/*  /  301\n/wp-login.php  /  301\n/feed/  /  301\n/sitemap_index.xml  /sitemap.xml  301\n/page-sitemap.xml  /sitemap.xml  301\n/post-sitemap.xml  /sitemap.xml  301\n/index.html  /  301\n/favicon.ico  /favicon.png  301\n${pages.filter((p) => p.slug && p.slug !== '404').map((p) => `/${p.slug}  /${p.slug}/  301\n`).join('')}`);

// llms.txt: resumen en texto para buscadores con IA (ChatGPT, Perplexity, Claude…). Solo datos de data.mjs.
// Puntuación tipográfica pasada a ASCII (’ – “ …) para que se lea bien aunque un cliente ignore el charset; las letras
// del español (á, é, ñ, ¿) necesitan UTF-8, que se declara en _headers (Content-Type: text/plain; charset=utf-8).
const ascii = (t) => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/ /g, ' ');
const langs = site.languages ? site.languages.join(' and ') : '';
writeFileSync(join(out, 'llms.txt'), ascii(`# ${site.name}

> ${site.legalName} is a residential-only heating and air conditioning (HVAC) company based in ${site.city}, Tennessee. It repairs, maintains and replaces central air conditioners, heat pumps and furnaces for homes in ${cityText}.${langs ? ` Customer service in ${langs}.` : ''}

- Phone: ${site.phone} (call, text or WhatsApp)
- Address: ${site.street}, ${site.city}, ${site.region} ${site.zip}
${site.hoursConfirmed ? `- Hours: ${site.hours.map((h) => `${h.days}, ${h.time}`).join('; ')}\n` : ''}${langs ? `- Languages: ${langs} (se habla español)\n` : ''}- Book online or request service: ${site.url}/#book
${site.diagnosticPrice ? `- Diagnostic visit: ${site.diagnosticPrice}${site.diagnosticWaived ? ' (no additional diagnostic charge when the customer approves the recommended repair and NexClima completes it; any diagnostic fee already paid is applied toward the quoted total repair price)' : ''}\n` : ''}${site.responseTime ? `- Same-day service available, depending on the day's schedule\n` : ''}${site.warranty ? `- Warranty: ${site.warranty}\n` : ''}- Seasonal HVAC tune-up: ${tuneUp.regular} (regular price)

## Services
- [All residential HVAC services](${abs('hvac-services')})
${services.map((s) => `- [${s.short}](${abs(s.slug)}): ${s.card}`).join('\n')}
${site.languages ? `
## En español
NexClima atiende en inglés y en español. Reparación de aire acondicionado y calefacción, mantenimiento e instalación de equipos para casas en ${cityText.replace(' and ', ' y ')}. Llame o escriba (texto o WhatsApp) al ${site.phone}.
` : ''}
## Service areas
${cities.map((c) => `- [${c.name}, TN](${abs(c.slug)}): ${c.partOf ? `community within ${c.partOf}, ` : ''}${c.county}, ZIP ${c.zips.join(', ')}`).join('\n')}

## More
- [About NexClima](${abs('about-us')})
- [Contact](${abs('contact-us')})
- [All service areas](${abs('service-areas')})
${specialsConfirmed && offers.length ? `- [Current specials](${abs('specials')}): ${offers.map((o) => (o.promo ? `${o.title}: ${o.price} (regular price ${o.regular}, save ${o.save}, valid through ${o.until})` : `${o.title} (${o.price})`)).join('; ')}\n` : ''}`));

console.log(`OK: ${pages.length + 1} páginas en dist/${staging ? ' · PRUEBAS (noindex)' : ''} · CSS ${Math.round(css.length / 1024)} KB · JS ${Math.round(readFileSync(join(out, 'app.js')).length / 1024)} KB`);

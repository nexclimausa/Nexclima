// Comportamiento del sitio. esbuild lo empaqueta con Motion (solo lo que se usa) en dist/app.js.
import { animate } from 'motion/mini';
import { inView } from 'motion';
import { validUsPhone, normalizePhone, validName } from './lead-rules.mjs';

const d = document;
const root = d.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = [0.16, 1, 0.3, 1];
window.__m = true;

function track(name, params = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
  if (typeof window.gtag === 'function') window.gtag('event', name, params);
}

// ---------- Reserva online completada (Housecall Pro → /booking-confirmation/) ----------
// Housecall Pro, tras una reserva correcta, avisa a la página con postMessage { type: 'hcp:redirect', url } desde su
// ventana de reserva y su script lleva al cliente a esa URL. Aquí solo se guarda una marca (la hora, sin datos) si el
// aviso viene de verdad de esa ventana y apunta a nuestra confirmación. Visitar la confirmación sin marca no cuenta.
const BOOKED = 'nx-booking';
const BOOKED_MAX_MS = 30 * 60 * 1000;
const HCP_ORIGIN = 'https://book.housecallpro.com';
const onConfirm = !!d.querySelector('[data-booking-confirmation]');
// booking_completed espera a que GA4 esté cargado (con permiso) para ir después de su configuración.
let gaOn = false;
const gaQueue = [];
const sendGa = (name, params) => { if (gaOn) window.gtag('event', name, params); else gaQueue.push([name, params]); };

addEventListener('message', (e) => {
  if (e.origin !== HCP_ORIGIN) return;
  const f = d.querySelector('iframe.hcp-iframe');
  if (!f || !e.source || e.source !== f.contentWindow) return;
  const m = e.data;
  if (!m || typeof m !== 'object' || m.type !== 'hcp:redirect' || typeof m.url !== 'string') return;
  let u;
  try { u = new URL(m.url); } catch { return; }
  if (u.origin !== location.origin || !/^\/booking-confirmation\/?$/.test(u.pathname)) return;
  try { sessionStorage.setItem(BOOKED, String(Date.now())); } catch { /* sin almacenamiento: no se mide */ }
});

if (onConfirm) {
  // Fuera parámetros y fragmento antes de que GA4 lea la URL (page_view incluido): Housecall Pro podría añadir datos.
  if (location.search || location.hash) history.replaceState(null, '', location.pathname);
  let t = null;
  try { t = sessionStorage.getItem(BOOKED); sessionStorage.removeItem(BOOKED); } catch { /* sin almacenamiento */ }
  const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const age = Date.now() - Number(t);
  // Una vez por reserva: la marca se gasta aquí; recargar o volver atrás no la tiene y tampoco son «navigate».
  if (t && (!nav || nav.type === 'navigate') && age >= 0 && age < BOOKED_MAX_MS) sendGa('booking_completed', { booking_method: 'hcp_widget' });
}

// ---------- Ofertas con fecha de fin ----------
// El build ya genera el precio normal cuando la oferta ha terminado. Esto solo cubre el tiempo hasta el siguiente
// build: si la página es anterior al fin, cambia el texto al precio normal (data-regular) o quita el aviso.
d.querySelectorAll('[data-promo-until]').forEach((el) => {
  if (Date.now() < Date.parse(el.dataset.promoUntil)) return;
  if (el.dataset.regular != null) el.textContent = el.dataset.regular;
  else el.remove();
});

// ---------- Aparición al entrar en pantalla (una sola vez) ----------
function reveal(el, delay = 0) {
  el.style.opacity = '1';
  if (reduce) return;
  animate(el, { opacity: [0, 1], transform: ['translateY(26px)', 'translateY(0)'] }, { duration: 0.8, delay, ease: EASE });
}
if (root.classList.contains('anim')) {
  // El callback no devuelve nada: Motion deja de observar ese elemento tras la primera vez.
  // (No llamar a la función de parada aquí: desconecta el observador compartido de todos.)
  inView('[data-reveal]', (el) => { if (!el.style.opacity) reveal(el); }, { amount: 0.15 });
  inView('[data-stagger]', (group) => {
    if (group.firstElementChild && group.firstElementChild.style.opacity) return;
    [...group.children].forEach((c, i) => reveal(c, Math.min(i, 8) * 0.07));
  }, { amount: 0.15 });
  // Red de seguridad: con un scroll muy rápido un bloque puede cruzar la pantalla sin que el
  // observador lo vea; al parar, todo lo que ya está por encima del borde inferior se muestra.
  let t;
  const sweep = () => d.querySelectorAll('[data-reveal],[data-stagger]>*').forEach((e) => {
    if (!e.style.opacity && e.getBoundingClientRect().top < innerHeight) reveal(e);
  });
  addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sweep, 180); }, { passive: true });
}

// ---------- Cabecera que se compacta al bajar ----------
const head = d.querySelector('.site-head');
if (head) {
  let on = false;
  const check = () => {
    const s = scrollY > 24;
    if (s !== on) { on = s; head.classList.toggle('scrolled', s); }
  };
  addEventListener('scroll', check, { passive: true });
  check();
}

// ---------- Menú móvil ----------
const btn = d.querySelector('.menu-btn');
const nav = d.getElementById('nav');
if (btn && nav) {
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    // El menú empieza justo debajo de la cabecera; se vuelve a medir cuando termina su animación de tamaño.
    const place = () => { nav.style.top = Math.round(btn.closest('header, .site-head').getBoundingClientRect().bottom) + 'px'; };
    if (open) { place(); setTimeout(place, 400); }
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    d.body.style.overflow = open ? 'hidden' : '';
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && nav.classList.contains('open')) btn.click(); });
}

// ---------- Aviso de cookies y Google Analytics (solo si hay ID en site.ga4) ----------
// gtag.js no se descarga hasta que el visitante pulsa «Accept». La elección se recuerda en este navegador.
if (window.GA4) {
  const KEY = 'nx-cookies';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch { /* sin almacenamiento: se volverá a preguntar */ } };
  let loaded = false;
  const loadGa = () => {
    if (loaded) return; loaded = true;
    const s = d.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(window.GA4)}`;
    d.head.appendChild(s);
    window.gtag('js', new Date());
    // En la confirmación de reserva, GA4 recibe solo la ruta y el origen de la página anterior: ningún parámetro.
    if (onConfirm) window.gtag('config', window.GA4, { page_location: location.origin + location.pathname, page_referrer: d.referrer ? new URL(d.referrer).origin + '/' : '' });
    else window.gtag('config', window.GA4);
    gaOn = true;
    gaQueue.splice(0).forEach(([n, p]) => window.gtag('event', n, p));
  };
  let bar = null;
  const ask = () => {
    if (bar) return;
    bar = d.createElement('div');
    bar.className = 'cookie-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie notice');
    bar.innerHTML = '<p>We use Google Analytics cookies to see how visitors use our site. <a href="/privacy-policy/">Privacy</a></p><div><button type="button" class="btn btn-ghost" data-c="denied">Decline</button><button type="button" class="btn btn-sun" data-c="granted">Accept</button></div>';
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      save(b.dataset.c);
      if (b.dataset.c === 'granted') loadGa();
      bar.remove(); bar = null;
    });
    d.body.appendChild(bar);
  };
  const choice = read();
  if (choice === 'granted') loadGa();
  else if (choice !== 'denied') addEventListener('load', () => setTimeout(ask, 1200), { once: true });
  d.addEventListener('click', (e) => {
    if (!e.target.closest('[data-cookie-settings]')) return;
    e.preventDefault();
    // Si ya había aceptado y ahora rechaza, la página se recarga sin Google Analytics.
    if (loaded) { save('denied'); location.reload(); } else ask();
  });
}

// ---------- Medición de clics ----------
d.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  const h = a.getAttribute('href');
  const loc = a.dataset.loc || 'page';
  if (h.startsWith('tel:')) track('phone_click', { location: loc });
  else if (h.includes('wa.me')) track('whatsapp_click', { location: loc });
  else if (h.startsWith('sms:')) track('sms_click', { location: loc });
});

// ---------- Formulario ----------
const loadedAt = performance.now();
d.querySelectorAll('.quote').forEach((box) => {
  const form = box.querySelector('form');
  if (!form) return;
  const msg = box.querySelector('.form-msg');
  const setErr = (name, bad) => {
    const f = form.elements[name];
    if (!f) return;
    f.closest('.field').classList.toggle('bad', bad);
    f.setAttribute('aria-invalid', String(bad));
    if (bad && !reduce) animate(f, { transform: ['translateX(0)', 'translateX(-6px)', 'translateX(5px)', 'translateX(-3px)', 'translateX(0)'] }, { duration: 0.4 });
  };
  form.addEventListener('input', (e) => { const w = e.target.closest('.field'); if (w) w.classList.remove('bad'); });
  let started = false;
  form.addEventListener('focusin', () => { if (!started) { started = true; track('lead_form_start', {}); } });

  // Paso 1 (portada): elegir la ciudad; después aparece el resto del formulario.
  const step1 = box.querySelector('.q-step1');
  if (step1) {
    const local = box.querySelector('.q-local');
    step1.hidden = false;
    box.classList.add('stepped');
    const where = step1.querySelector('select');
    const go = () => {
      const city = where.value;
      if (!city) { where.closest('.field').classList.add('bad'); where.focus(); return; }
      where.closest('.field').classList.remove('bad');
      form.elements.city.value = city;
      const drive = where.selectedOptions[0].dataset.drive;
      local.querySelector('span').textContent = city === 'Other'
        ? 'Tell us what’s going on and we’ll confirm your area.'
        : `We serve ${city}.${drive ? ` ${drive}.` : ''}`;
      local.hidden = false;
      box.classList.add('picked');
      if (!started) { started = true; track('lead_form_start', { city }); }
      const grid = box.querySelector('.qgrid');
      if (!reduce) animate(grid, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0)'] }, { duration: 0.45, ease: EASE });
      form.elements.issue.focus({ preventScroll: true });
    };
    where.addEventListener('change', go);
    step1.querySelector('.q-next').addEventListener('click', go);
    local.querySelector('.q-change').addEventListener('click', () => {
      box.classList.remove('picked');
      local.hidden = true;
      where.focus();
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const issue = form.elements.issue.value;
    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const bad = { issue: !issue, name: !validName(name), phone: !validUsPhone(normalizePhone(phone)) };
    Object.entries(bad).forEach(([k, v]) => setErr(k, v));
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) { form.elements[first].focus(); return; }

    const data = new FormData(form);
    data.set('e', String(Math.round(performance.now() - loadedAt)));
    data.set('page', location.pathname);
    const qs = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'gclid'].forEach((k) => { if (qs.get(k)) data.set(k, qs.get(k)); });

    const sbtn = form.querySelector('[type=submit]');
    const label = sbtn.textContent;
    sbtn.disabled = true; sbtn.textContent = 'Sending…';
    msg.className = 'form-msg'; msg.textContent = '';
    const endpoint = form.dataset.endpoint || '/api/lead';
    fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(data).toString(),
    }).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      track('generate_lead', { issue, city: data.get('city') || '' });
      box.classList.add('done');
      const t = box.querySelector('.thanks');
      const h = t.querySelector('h3'); h.setAttribute('tabindex', '-1'); h.focus();
      if (!reduce) {
        animate(t, { opacity: [0, 1], transform: ['scale(.97)', 'scale(1)'] }, { duration: 0.6, ease: EASE });
        const path = t.querySelector('.draw');
        if (path) animate(path, { strokeDashoffset: [30, 0] }, { duration: 0.7, delay: 0.15, ease: EASE });
      }
    }).catch(() => {
      msg.className = 'form-msg err';
      msg.innerHTML = `We couldn’t send your request. Please call us at <a href="${form.dataset.tel}">${form.dataset.phone}</a>.`;
      if (!reduce) animate(msg, { opacity: [0, 1], transform: ['translateY(-6px)', 'translateY(0)'] }, { duration: 0.4, ease: EASE });
    }).finally(() => { sbtn.disabled = false; sbtn.textContent = label; });
  });
});

// ---------- Reserva online (Housecall Pro) ----------
// El widget (~5 KB) se carga cuando la página ya está lista o al primer gesto, nunca antes del contenido.
let hcpState = 0; // 0 sin cargar, 1 cargando, 2 listo
const hcpWaiters = [];
function loadHcp() {
  if (hcpState || !window.HCP_SRC) return;
  hcpState = 1;
  const s = d.createElement('script');
  s.src = window.HCP_SRC; s.async = true;
  s.onload = () => { hcpState = 2; hcpWaiters.splice(0).forEach((f) => f()); };
  s.onerror = () => { hcpState = 0; hcpWaiters.splice(0).forEach((f) => f(true)); };
  d.head.appendChild(s);
}
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 2500));
addEventListener('load', () => idle(loadHcp, { timeout: 4000 }));
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, loadHcp, { once: true, passive: true }));

function toForm() {
  const f = d.getElementById('book');
  if (f) { f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); const i = f.querySelector('select, input'); if (i) setTimeout(() => i.focus({ preventScroll: true }), 500); }
}
function openBooking(loc) {
  const open = (failed) => {
    if (!failed && window.HCPWidget && typeof window.HCPWidget.openModal === 'function') {
      window.HCPWidget.openModal();
      track('booking_open', { location: loc });
    } else {
      track('booking_fallback', { location: loc });
      toForm();
    }
  };
  if (hcpState === 2) return open();
  let done = false;
  const once = (f) => { if (!done) { done = true; open(f); } };
  hcpWaiters.push(once);
  setTimeout(() => once(true), 4000);
  loadHcp();
}
d.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-hcp-booking="true"]');
  if (!b) return;
  e.preventDefault();
  openBooking(b.dataset.loc || 'page');
});

// ---------- Navidad (solo con site.season = 'christmas'): nieve cayendo en la portada ----------
// Lienzo 2D propio (~1 KB), sin librerías. Empieza cuando la página ya ha cargado, se para fuera de pantalla
// o con la pestaña oculta, y no se usa si el visitante pide menos movimiento.
if (d.body.classList.contains('xmas') && !reduce) {
  const hero = d.querySelector('.hero');
  const start = () => {
    const cv = d.createElement('canvas');
    cv.className = 'xmas-snow';
    cv.setAttribute('aria-hidden', 'true');
    hero.appendChild(cv);
    hero.classList.add('snowing');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [], on = false, raf = 0, last = 0;
    const size = () => {
      w = hero.clientWidth; h = hero.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, w / 18));
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.2, s: 18 + Math.random() * 30, p: Math.random() * 6.3 }));
    };
    const frame = (t) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05); last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.s * dt; f.p += dt;
        f.x += Math.sin(f.p) * 0.3;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      ctx.fill();
      raf = requestAnimationFrame(frame);
    };
    const run = (v) => { if (v === on) return; on = v; if (on) { last = 0; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); };
    size();
    addEventListener('resize', size, { passive: true });
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(visible && !d.hidden); }).observe(hero);
    d.addEventListener('visibilitychange', () => run(visible && !d.hidden));
    animate(cv, { opacity: [0, 1] }, { duration: 1.2 });
  };
  if (hero) addEventListener('load', () => (window.requestIdleCallback || setTimeout)(start), { once: true });
}

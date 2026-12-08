// Formulario de empleo (/careers/). Paquete aparte (dist/careers.js) que solo carga /careers/, para no sumar peso al
// resto de páginas. Valida en el navegador (el servidor vuelve a validar), lee el PDF opcional en base64 y lo envía todo
// a /api/careers. A Google Analytics solo va el evento «careers_application», sin ningún dato del candidato.
import { validUsPhone, normalizePhone, validName, validEmail, plainText } from './lead-rules.mjs';

const d = document;
function track(name, params = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
  if (typeof window.gtag === 'function') window.gtag('event', name, params);
}

d.querySelectorAll('form.cform').forEach((form) => {
  const box = form.closest('.cbox');
  const msg = form.querySelector('.form-msg');
  const maxMB = Number(form.dataset.maxMb) || 3;
  const el = form.elements;
  const val = (n) => String((el[n] && el[n].value) || '').trim();
  const fieldOf = { firstName: 'first', lastName: 'last', email: 'email', phone: 'phone', cityState: 'city', position: 'position', experience: 'experience', employment: 'employment', availability: 'availability', resume: 'resume', consent: 'consent' };
  const mark = (name, text) => {
    const id = fieldOf[name];
    const wrap = d.getElementById(`f-${id}`);
    const input = d.getElementById(`c-${id}`);
    if (!wrap) return;
    wrap.classList.toggle('bad', Boolean(text));
    const err = d.getElementById(`e-${id}`);
    err.textContent = text || '';
    if (input) {
      input.setAttribute('aria-invalid', String(Boolean(text)));
      const ids = [input.getAttribute('aria-describedby'), `e-${id}`].filter(Boolean).join(' ').split(' ');
      input.setAttribute('aria-describedby', [...new Set(ids)].join(' '));
    }
  };
  form.addEventListener('input', (e) => { const w = e.target.closest('.field'); if (w) w.classList.remove('bad'); });
  form.addEventListener('change', (e) => { const w = e.target.closest('.field'); if (w) w.classList.remove('bad'); });
  // ---- Cloudflare Turnstile (antibots). El script se carga tras la página o al empezar a rellenar el formulario.
  const siteKey = form.dataset.turnstile || '';
  const tsBox = d.getElementById('c-turnstile');
  let tsToken = '';
  let tsId = null;
  let tsLoading = false;
  let tsFailed = false; // el widget no pudo cargar o dio error (clave inválida, bloqueado, sin red…)
  const tsRender = () => {
    if (!window.turnstile || tsId !== null || !tsBox) return;
    tsId = window.turnstile.render(tsBox, {
      sitekey: siteKey,
      action: 'careers',
      size: tsBox.clientWidth < 300 ? 'compact' : 'flexible',
      callback: (t) => { tsToken = t; },
      'expired-callback': () => { tsToken = ''; },
      'error-callback': () => { tsToken = ''; tsFailed = true; },
    });
  };
  const tsLoad = () => {
    if (!siteKey || tsLoading) return;
    tsLoading = true;
    window.nxTurnstileReady = tsRender;
    const sc = d.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=nxTurnstileReady';
    sc.async = true; sc.defer = true;
    sc.onerror = () => { tsFailed = true; };
    d.head.appendChild(sc);
  };
  const tsReset = () => { tsToken = ''; if (window.turnstile && tsId !== null) window.turnstile.reset(tsId); };
  if (siteKey) {
    form.addEventListener('focusin', tsLoad, { once: true });
    if (d.readyState === 'complete') setTimeout(tsLoad, 1500); else addEventListener('load', () => setTimeout(tsLoad, 1500), { once: true });
  }

  const readPdf = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(new Error('read'));
    r.readAsDataURL(file);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = el.resume.files && el.resume.files[0];
    const errs = {
      firstName: validName(val('firstName')) ? '' : 'Enter your first name.',
      lastName: validName(val('lastName')) ? '' : 'Enter your last name.',
      email: validEmail(val('email')) ? '' : 'Enter a valid email address.',
      phone: validUsPhone(normalizePhone(val('phone'))) ? '' : 'Enter a valid US phone number.',
      cityState: plainText(val('cityState'), 2, 80) ? '' : 'Enter your city and state.',
      position: val('position') ? '' : 'Choose a position.',
      experience: val('experience') ? '' : 'Choose your years of experience.',
      employment: form.querySelector('[name=employment]:checked') ? '' : 'Choose an employment preference.',
      availability: plainText(val('availability'), 2, 200) ? '' : 'Tell us when you’re available.',
      resume: !file ? '' : !/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf') ? 'Attach your resume as a PDF file.' : file.size > maxMB * 1048576 ? `The PDF must be ${maxMB} MB or smaller. You can also email your resume to ${form.dataset.email}.` : '',
      consent: el.consent.checked ? '' : 'Please check this box to send your information.',
    };
    Object.entries(errs).forEach(([k, v]) => mark(k, v));
    const first = Object.keys(errs).find((k) => errs[k]);
    if (first) { const i = d.getElementById(`c-${fieldOf[first]}`); if (i) i.focus(); return; }
    if (!siteKey) return; // sin protección configurada no se envía nada (el botón ya sale desactivado)
    if (!tsToken) {
      tsLoad();
      msg.className = 'form-msg err';
      // Sin token no se envía nada. Si el widget ha fallado, se ofrece otra vía (email o teléfono) en lugar de bloquear.
      if (tsFailed) msg.innerHTML = `The security check couldn’t load, so we can’t send this form right now. Please email <a href="mailto:${form.dataset.email}">${form.dataset.email}</a> or call <a href="${form.dataset.tel}">${form.dataset.phone}</a>.`;
      else msg.textContent = window.turnstile ? 'Please complete the security check above the button.' : 'The security check is still loading. Please wait a moment and try again.';
      return;
    }

    const sbtn = form.querySelector('[type=submit]');
    const label = sbtn.textContent;
    sbtn.disabled = true; sbtn.textContent = 'Sending…';
    msg.className = 'form-msg'; msg.textContent = '';
    try {
      let resume = null;
      if (file) {
        const data = await readPdf(file);
        if (!data.startsWith('JVBERi0')) { mark('resume', 'This file doesn’t look like a PDF.'); el.resume.focus(); return; }
        resume = { name: file.name.slice(-120), data };
      }
      const body = {
        'bot-field': val('bot-field'), e: String(Math.round(performance.now())),
        firstName: val('firstName'), lastName: val('lastName'), email: val('email'), phone: val('phone'), cityState: val('cityState'),
        position: val('position'), experience: val('experience'), employment: form.querySelector('[name=employment]:checked').value,
        availability: val('availability'), epa: val('epa'), certifications: val('certifications'), info: val('info'), consent: el.consent.checked, resume, turnstile: tsToken,
      };
      const r = await fetch('/api/careers', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok && Array.isArray(out.fields) && out.fields.length) {
        out.fields.forEach((f) => mark(f, 'Please check this field.'));
        const i = d.getElementById(`c-${fieldOf[out.fields[0]]}`); if (i) i.focus();
        return;
      }
      if (r.status === 429 || r.status === 403) {
        // Límite de envíos o verificación fallida: nada se ha enviado. El token ya no vale: se pide uno nuevo.
        tsReset();
        msg.className = 'form-msg err';
        msg.textContent = r.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : 'We couldn’t verify the security check. Please complete it again and resubmit.';
        return;
      }
      if (!r.ok || !out.ok) throw new Error(String(r.status));
      // Solo si el servidor confirma que el correo se ha aceptado (el spam descartado no trae «accepted»).
      if (out.accepted === true) track('careers_application');
      box.classList.add('done');
      const h = box.querySelector('.thanks h3'); h.setAttribute('tabindex', '-1'); h.focus();
    } catch {
      tsReset();
      msg.className = 'form-msg err';
      msg.innerHTML = `We couldn’t send your information. Please try again, or email <a href="mailto:${form.dataset.email}">${form.dataset.email}</a> or call <a href="${form.dataset.tel}">${form.dataset.phone}</a>.`;
    } finally { sbtn.disabled = false; sbtn.textContent = label; }
  });
});

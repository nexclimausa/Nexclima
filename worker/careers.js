// Cloudflare Worker: recibe el formulario de empleo (POST /api/careers), lo valida en el servidor y lo envía por
// correo con Resend (la misma vía que los leads) a CAREERS_TO o, si no existe, a LEAD_TO, con el currículum en PDF
// adjunto si lo hay. No se guarda nada en la web ni en otro almacenamiento, y los registros (logs) no incluyen datos
// del candidato: solo el motivo de un rechazo o el código de error del envío.
//
// Protecciones, por orden (ninguna llega a Resend si falla):
// 1. Límite por IP (binding CAREERS_LIMITER de wrangler.jsonc, 5 envíos por minuto): 429 antes de leer el cuerpo.
// 2. Anti-spam silencioso (trampa, menos de 3 s, sin JS, enlaces) y validación de campos y del PDF.
// 3. Cloudflare Turnstile: el token del navegador se valida en siteverify con el secreto TURNSTILE_SECRET_KEY.
//    Sin secreto configurado, no se acepta ninguna candidatura (falla cerrado).

import { validName, validUsPhone, normalizePhone, validEmail, plainText } from '../src/lead-rules.mjs';
import { careers } from '../src/data.mjs';

const MAX_PDF = careers.resumeMaxMB * 1024 * 1024;
const MAX_BODY = Math.ceil(MAX_PDF * 4 / 3) + 64 * 1024; // PDF en base64 + campos de texto
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtPhone = (d) => `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
const json = (obj, status = 200) => Response.json(obj, { status, headers: { 'Cache-Control': 'no-store' } });

// Página mínima si alguien envía el formulario sin JavaScript (el formulario necesita JS para adjuntar el PDF).
const noJs = () => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Careers | NexClima</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;line-height:1.5"><h1>We couldn’t send your information</h1><p>The careers form needs JavaScript turned on. Please turn it on and <a href="/careers/#apply">try again</a>, or contact us by phone or email.</p></body></html>`, { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
// Claves de prueba oficiales de Cloudflare: siteverify devuelve hostname «example.com» y sin action, así que con ellas
// no se comprueban hostname ni action (solo sirven en vistas previas y pruebas, nunca con tokens reales).
const isTestSecret = (k) => /^[123]x0{31}AA$/.test(k);

async function verifyTurnstile(token, ip, env, host) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: false, why: 'sin-secreto' };
  if (typeof token !== 'string' || !token || token.length > 2048) return { ok: false, why: 'sin-token' };
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  let out;
  try {
    const r = await fetch(SITEVERIFY, { method: 'POST', body: form });
    out = await r.json();
  } catch { return { ok: false, why: 'siteverify-error' }; }
  if (!out || out.success !== true) return { ok: false, why: `turnstile:${(out && out['error-codes'] || []).join('|') || 'fallo'}` };
  if (!isTestSecret(secret)) {
    if (out.hostname !== host) return { ok: false, why: 'turnstile:hostname' };
    if (out.action !== 'careers') return { ok: false, why: 'turnstile:action' };
  }
  return { ok: true };
}

export async function handleCareers(request, env) {
  // 1. Límite por IP. Si el binding no existe (p. ej. en local), se sigue: Turnstile sigue siendo obligatorio.
  const ip = request.headers.get('cf-connecting-ip') || '';
  if (env.CAREERS_LIMITER && ip) {
    const { success } = await env.CAREERS_LIMITER.limit({ key: `careers:${ip}` });
    if (!success) { console.log('candidatura limitada: demasiados envíos'); return json({ ok: false, reason: 'rate' }, 429); }
  }
  const type = request.headers.get('content-type') || '';
  if (!type.includes('application/json')) return noJs();
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return json({ ok: false, fields: ['resume'] }, 413);

  let f;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ ok: false, fields: ['resume'] }, 413);
    f = JSON.parse(raw);
  } catch { return json({ ok: false }, 400); }
  if (!f || typeof f !== 'object') return json({ ok: false }, 400);

  // Spam: misma respuesta que un envío bueno, sin enviar nada (como en el formulario de clientes).
  const e = Number(f.e);
  const spam = f['bot-field'] ? 'honeypot' : !Number.isFinite(e) ? 'no-js' : e < 3000 ? 'too-fast' : '';
  if (spam) { console.log('candidatura descartada:', spam); return json({ ok: true }); }

  const s = (k, max) => String(f[k] ?? '').trim().slice(0, max);
  const a = {
    firstName: s('firstName', 60), lastName: s('lastName', 60), email: s('email', 254), phone: s('phone', 30),
    cityState: s('cityState', 80), position: s('position', 60), experience: s('experience', 40), employment: s('employment', 20),
    availability: s('availability', 200), epa: s('epa', 30), certifications: s('certifications', 300), info: s('info', 2000),
  };
  const bad = [];
  if (!validName(a.firstName)) bad.push('firstName');
  if (!validName(a.lastName)) bad.push('lastName');
  if (!validEmail(a.email)) bad.push('email');
  if (!validUsPhone(normalizePhone(a.phone))) bad.push('phone');
  if (!plainText(a.cityState, 2, 80)) bad.push('cityState');
  if (!careers.positions.includes(a.position)) bad.push('position');
  if (!careers.experience.includes(a.experience)) bad.push('experience');
  if (!careers.employment.includes(a.employment)) bad.push('employment');
  if (!plainText(a.availability, 2, 200)) bad.push('availability');
  if (a.epa && !careers.epa.includes(a.epa)) bad.push('epa');
  if (a.certifications && !plainText(a.certifications, 1, 300)) bad.push('certifications');
  if (f.consent !== true) bad.push('consent');
  // Muchos enlaces en el texto libre = spam.
  if ((a.info.match(/https?:\/\//gi) || []).length > 2) { console.log('candidatura descartada: enlaces'); return json({ ok: true }); }

  // Currículum opcional: solo PDF (cabecera %PDF-), base64 válido y como mucho MAX_PDF.
  let attachment = null;
  if (f.resume) {
    const data = typeof f.resume.data === 'string' ? f.resume.data : '';
    const size = Math.floor(data.length * 3 / 4) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
    // Comprobación barata (el plan gratuito de Workers da ~10 ms de CPU): longitud múltiplo de 4 y principio y final en
    // base64. Resend rechaza un base64 corrupto y entonces el navegador muestra el aviso de error.
    const okB64 = data.length % 4 === 0 && /^[A-Za-z0-9+/]{64}/.test(data) && /[A-Za-z0-9+/]{2}={0,2}$/.test(data.slice(-8));
    if (!okB64 || !data.startsWith('JVBERi0') || size > MAX_PDF || size < 100) bad.push('resume');
    else {
      const clean = String(f.resume.name || 'resume.pdf').replace(/[^A-Za-z0-9._ -]/g, '').replace(/\.pdf$/i, '').slice(0, 80) || 'resume';
      attachment = { filename: `${clean}.pdf`, content: data };
    }
  }
  if (bad.length) { console.log('candidatura incompleta:', bad.join(',')); return json({ ok: false, fields: bad }, 400); }

  // 3. Turnstile, justo antes de enviar: un token se gasta al validarlo, así que va después de la validación de campos.
  const ts = await verifyTurnstile(f.turnstile, ip, env, new URL(request.url).hostname);
  if (!ts.ok) {
    if (ts.why === 'sin-secreto') { console.error('Falta el secreto TURNSTILE_SECRET_KEY: no se aceptan candidaturas'); return json({ ok: false, reason: 'unavailable' }, 503); }
    console.log('candidatura rechazada:', ts.why);
    return json({ ok: false, reason: 'verification' }, 403);
  }

  const to = env.CAREERS_TO || env.LEAD_TO;
  if (!env.RESEND_API_KEY || !to) {
    console.error('Faltan RESEND_API_KEY o CAREERS_TO/LEAD_TO en las variables de Cloudflare');
    return json({ ok: false }, 502);
  }

  const phone = fmtPhone(normalizePhone(a.phone));
  const rows = [['Name', `${a.firstName} ${a.lastName}`], ['Email', a.email], ['Phone', phone], ['City and state', a.cityState],
    ['Position of interest', a.position], ['HVAC experience', a.experience], ['Employment preference', a.employment],
    ['Availability', a.availability], ['EPA 608', a.epa || '—'], ['Other certifications', a.certifications || '—'],
    ['Additional information', a.info || '—'], ['Resume', attachment ? `Attached (${attachment.filename})` : 'Not attached'], ['Consent', 'Yes']];
  const html = `<h2 style="margin:0 0 12px">New job application from the website</h2>
<p style="margin:0 0 12px;color:#536170">Submitted for future opportunities. Keep for up to 12 months, then delete (applicant privacy policy).</p>${attachment ? '<p style="margin:0 0 12px;color:#b42318">The attached file was only checked to be a PDF under the size limit. It has <b>not</b> been scanned for malware: open it in Gmail’s viewer rather than downloading and running it.</p>' : ''}
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#536170;vertical-align:top">${k}</td><td><b>${esc(v).replace(/\n/g, '<br>')}</b></td></tr>`).join('')}</table>`;
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}${attachment ? '\n\nThe attached file was only checked to be a PDF under the size limit. It has NOT been scanned for malware.' : ''}\n\nKeep for up to 12 months, then delete (applicant privacy policy).`;

  // El PDF (ya en base64) se pega tal cual en el JSON, sin volver a serializarlo: ahorra CPU en el plan gratuito.
  const msg = JSON.stringify({
    from: env.LEAD_FROM || 'NexClima Website <onboarding@resend.dev>',
    to: [to],
    reply_to: a.email,
    subject: `[NexClima Careers] ${a.position} · ${a.firstName} ${a.lastName}`,
    html, text,
  });
  const body = attachment ? `${msg.slice(0, -1)},"attachments":[{"filename":${JSON.stringify(attachment.filename)},"content":"${attachment.content}"}]}` : msg;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body,
  }).catch(() => null);
  if (!r || !r.ok) {
    console.error('No se pudo enviar la candidatura por correo', r ? r.status : 'sin respuesta');
    return json({ ok: false }, 502);
  }
  // «accepted»: solo cuando Resend ha aceptado el correo. El spam descartado responde { ok: true } sin «accepted», así el
  // navegador muestra lo mismo pero no cuenta la candidatura en Analytics.
  return json({ ok: true, accepted: true });
}

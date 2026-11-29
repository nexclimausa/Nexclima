// Cloudflare Worker: recibe el formulario de la web (POST /api/lead), descarta el spam con las mismas reglas
// de siempre (src/lead-rules.mjs) y envía cada lead bueno por correo con Resend a LEAD_TO.
// RESEND_API_KEY va como secreto en Cloudflare (Settings → Variables and Secrets). LEAD_TO está en wrangler.jsonc.
// Opcional: LEAD_WEBHOOK_URL. Los envíos sospechosos reciben la misma respuesta que los buenos.

import { check, normalizePhone } from '../src/lead-rules.mjs';
import { issues, cities } from '../src/data.mjs';

const LISTS = { issues: new Set(issues), cities: new Set(['', ...cities.map((c) => c.name), 'Other']) };
const fmtPhone = (d) => `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function handleLead(request, env) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const ok = () => (wantsJson
    ? Response.json({ ok: true })
    : new Response(null, { status: 303, headers: { Location: '/thank-you/' } }));
  const fail = () => (wantsJson ? Response.json({ ok: false }, { status: 502 }) : new Response('Error', { status: 502 }));

  let f;
  try {
    const type = request.headers.get('content-type') || '';
    f = type.includes('application/json') ? await request.json() : Object.fromEntries(new URLSearchParams(await request.text()));
  } catch { return ok(); }

  const reasons = check(f, LISTS);
  if (reasons.length) {
    console.log('spam descartado:', reasons.join(','));
    return ok();
  }

  const lead = {
    issue: f.issue,
    name: String(f.name).trim(),
    phone: fmtPhone(normalizePhone(f.phone)),
    city: f.city || '',
    page: String(f.page || '').slice(0, 200),
    utm_source: String(f.utm_source || '').slice(0, 100),
    utm_medium: String(f.utm_medium || '').slice(0, 100),
    utm_campaign: String(f.utm_campaign || '').slice(0, 100),
    gclid: String(f.gclid || '').slice(0, 200),
  };

  if (!env.RESEND_API_KEY || !env.LEAD_TO) {
    console.error('Faltan RESEND_API_KEY o LEAD_TO en las variables de Cloudflare');
    return fail();
  }

  const tel = lead.phone.replace(/\D/g, '');
  const rows = [['Problem', lead.issue], ['Name', lead.name], ['Phone', lead.phone], ['City', lead.city || '—'], ['Page', lead.page],
    ['Source', [lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(' / ')], ['gclid', lead.gclid]].filter(([, v]) => v);
  const html = `<h2 style="margin:0 0 12px">New lead from the website</h2>
<p style="font-size:18px;margin:0 0 16px"><a href="tel:+1${tel}">Call ${esc(lead.phone)}</a></p>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#536170">${k}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');

  const tasks = [fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.LEAD_FROM || 'NexClima Website <onboarding@resend.dev>',
      to: [env.LEAD_TO],
      // Asunto corto, para leerlo de un vistazo en el móvil.
      subject: `New lead: ${lead.issue}${lead.city ? ` · ${lead.city}` : ''}`,
      html, text,
    }),
  })];
  if (env.LEAD_WEBHOOK_URL) {
    tasks.push(fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) }));
  }
  const [mail] = await Promise.allSettled(tasks);
  if (mail.status !== 'fulfilled' || !mail.value.ok) {
    console.error('No se pudo enviar el lead por correo', mail.reason || mail.value.status, mail.value && await mail.value.text().catch(() => ''));
    return fail();
  }
  return ok();
}

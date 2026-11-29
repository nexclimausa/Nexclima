// Punto de entrada del Worker de Cloudflare. Las páginas (carpeta dist/) las sirve Cloudflare directamente;
// solo /api/* pasa por aquí (ver run_worker_first en wrangler.jsonc).
import { handleLead } from './lead.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/lead') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      return handleLead(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

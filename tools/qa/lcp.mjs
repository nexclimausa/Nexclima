// Medición de LCP en laboratorio, con un perfil nuevo (caché vacía) por medición. Uso: npm run qa:lcp -- <url> [repeticiones]
// Condiciones: móvil 390 px (~4G lenta: 1,6 Mbps, 150 ms RTT, CPU ×4) y escritorio 1440 px (10 Mbps, 40 ms RTT).
import { runCli, withChrome } from './chrome-session.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profiles = [
  { name: 'movil', w: 390, h: 844, mobile: true, dpr: 3, down: 1.6e6 / 8, up: 750e3 / 8, rtt: 150, cpu: 4 },
  { name: 'escritorio', w: 1440, h: 900, mobile: false, dpr: 1, down: 10e6 / 8, up: 5e6 / 8, rtt: 40, cpu: 1 },
];

runCli(async () => {
  const [url, runsArg = '3'] = process.argv.slice(2);
  const runs = Number(runsArg);
  if (!url || !Number.isInteger(runs) || runs < 1) throw new Error('uso: lcp.mjs <url> [repeticiones]');
  for (const p of profiles) {
    const res = [];
    try {
      for (let i = 0; i < runs; i++) {
        res.push(await withChrome(async ({ send, evalJs, goto }) => {
          await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
          await send('Network.emulateNetworkConditions', { offline: false, latency: p.rtt, downloadThroughput: p.down, uploadThroughput: p.up });
          await send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
          await send('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: p.dpr, mobile: p.mobile });
          await send('Page.enable');
          await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__lcp=null;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp={t:Math.round(e.startTime),el:(e.element&&(e.element.className||e.element.tagName))+'',url:(e.url||'').split('/').pop()}}).observe({type:'largest-contentful-paint',buffered:true});` });
          await goto(url);
          await sleep(p.cpu > 1 ? 16000 : 7000);
          return evalJs(`({lcp:window.__lcp,kb:Math.round(performance.getEntriesByType('resource').filter(r=>/\\.webp/.test(r.name)&&/hero|la-vergne-tn/.test(r.name)).reduce((a,r)=>a+r.transferSize,0)/1024)})`);
        }));
      }
    } finally {
      // Lo ya medido se muestra aunque falle una repetición posterior.
      const t = res.map((x) => x.lcp?.t).filter(Number.isFinite).sort((a, b) => a - b);
      if (res.length) console.log(p.name, 'LCP ms:', t.join(', ') || 'sin dato', '| mediana', t[Math.floor(t.length / 2)] ?? '-', '| elemento:', res[0].lcp?.el, res[0].lcp?.url || '', '| imagen hero KB:', res.map((x) => x.kb).join('/'));
    }
  }
});

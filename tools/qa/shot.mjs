// Capturas de página completa y de secciones a 1440 y 390 px.
// Uso: npm run qa:shot -- <carpeta en shots/> <prefijo> <url> [about|local|tarjetas] [nombre=selector CSS]…
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { evidenceDir, runCli, withChrome } from './chrome-session.mjs';

const PRESETS = {
  about: [['our-story', '.story, .split'], ['how-we-work', '[aria-labelledby=how-we-work], #how-we-work']],
  local: [['intro', '.city-intro'], ['local', 'section[aria-labelledby^=local-]']],
  tarjetas: [['tarjetas', 'section:has(.card.pic)']],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

runCli(async () => {
  const [outArg, prefix, url, ...rest] = process.argv.slice(2);
  if (!outArg || !prefix || !url) throw new Error('uso: shot.mjs <carpeta> <prefijo> <url> [about|local|tarjetas] [nombre=selector]');
  const sections = rest.flatMap((a) => {
    if (PRESETS[a]) return PRESETS[a];
    const i = a.indexOf('=');
    if (i < 1) throw new Error(`sección no válida: ${a}`);
    return [[a.slice(0, i), a.slice(i + 1)]];
  });
  const outDir = evidenceDir(outArg);
  await withChrome(async ({ send, evalJs, goto }) => {
    for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      await goto(url);
      await sleep(3500);
      // Recorre la página para disparar las animaciones de aparición y la carga diferida; luego vuelve arriba.
      await evalJs(`(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);await new Promise(r=>setTimeout(r,1500));return 1})()`);
      // Solo para la captura: la cabecera fija se queda arriba y se ocultan los elementos flotantes (cookies, barra de llamada).
      await evalJs(`(()=>{for(const e of document.querySelectorAll('body *')){const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='sticky'){const r=e.getBoundingClientRect();if(r.top<=80&&r.height<200){e.style.position='absolute';e.style.top=r.top+'px'}else{e.style.display='none'}}}return 1})()`);
      // Contenido sin animación (igual que cuando Motion no carga): nada queda oculto en la captura.
      await evalJs(`(()=>{document.documentElement.classList.remove('anim');for(const e of document.querySelectorAll('[data-reveal],[data-stagger],[data-stagger] > *')){e.style.opacity='1';e.style.transform='none';e.style.visibility='visible'}return 1})()`);
      // Espera a que todas las imágenes (incluidas las diferidas) estén cargadas y decodificadas.
      const bad = await evalJs(`(async()=>{for(const i of document.images){i.loading='eager'}await Promise.all([...document.images].map(i=>i.complete&&i.naturalWidth?1:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000)})));await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));return [...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)})()`);
      if (bad?.length) console.log('sin cargar:', bad);
      await sleep(300);
      const H = await evalJs('document.documentElement.scrollHeight');
      const shot = async (name, clip) => {
        const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...clip, scale: 1 } });
        writeFileSync(join(outDir, `${prefix}-${w}-${name}.png`), Buffer.from(r.data, 'base64'));
      };
      await shot('completa', { x: 0, y: 0, width: w, height: H });
      for (const [name, sel] of sections) {
        const box = await evalJs(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; const s=e.closest('section')||e; const b=s.getBoundingClientRect(); return {y:b.top+scrollY, h:b.height}})()`);
        if (box) await shot(name, { x: 0, y: box.y, width: w, height: box.h });
        else console.log('sección no encontrada:', name);
      }
      console.log(prefix, w, 'alto', H, 'desborde-x', await evalJs('document.documentElement.scrollWidth - innerWidth'));
    }
  }, { args: ['--hide-scrollbars'] });
});

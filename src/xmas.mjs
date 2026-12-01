// Adornos de Navidad (temporales). Dibujos SVG propios, en línea: sin imágenes ni peticiones extra.
// Se usan solo con site.season = 'christmas' (ver src/data.mjs).

// Gorro de Papá Noel para la parte redonda del logo.
export const santaHat = `<svg class="xmas-hat" viewBox="0 0 64 52" aria-hidden="true" focusable="false">
<defs><linearGradient id="xh-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0444a"/><stop offset="1" stop-color="#b3141c"/></linearGradient></defs>
<path d="M7 38C9 20 22 6 40 6c9 0 15 5 16 13 .4 3.6-.6 7-2.4 9.5l-4.2-1.3c.8-2.2 1-4.6.3-6.6-1.4-3.6-5.4-4.9-9.4-3.1 4 5.7 6.7 12.7 7.7 20.5z" fill="url(#xh-r)"/>
<path d="M22 14c5-5 12-7 18-6" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="52.5" cy="30" r="6.5" fill="#fff"/><circle cx="50.5" cy="28" r="2.2" fill="#e8eef5"/>
<rect x="2" y="35" width="52" height="13" rx="6.5" fill="#fff"/>
<path d="M8 41.5h40" stroke="#dfe7ef" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>
</svg>`;

// Corona navideña (wreath): dos anillos de hojas, bayas y lazo.
const ring = (n, rad, rx, ry, cols, off) => Array.from({ length: n }, (_, i) => {
  const a = ((i + off) / n) * Math.PI * 2;
  const x = (60 + Math.cos(a) * rad).toFixed(1);
  const y = (58 + Math.sin(a) * rad).toFixed(1);
  const r = ((a * 180) / Math.PI + 90 + 30).toFixed(0);
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="${cols[i % cols.length]}"/>`;
}).join('');
const berries = [15, 60, 110, 165, 215, 330].map((d) => {
  const a = (d * Math.PI) / 180;
  const x = 60 + Math.cos(a) * 40;
  const y = 58 + Math.sin(a) * 40;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#d9262e"/><circle cx="${(x + 4).toFixed(1)}" cy="${(y + 2.5).toFixed(1)}" r="3.4" fill="#ef3d44"/><circle cx="${(x - 1.2).toFixed(1)}" cy="${(y - 1.2).toFixed(1)}" r="1.1" fill="#ffb3b6"/>`;
}).join('');
export const wreath = `<svg class="xmas-wreath" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
<circle cx="60" cy="58" r="40" fill="none" stroke="#11502e" stroke-width="20"/>
${ring(22, 46, 13, 6.5, ['#1b6e3f', '#24894f', '#145a33'], 0)}${ring(22, 34, 12, 6, ['#2a9a59', '#1e7a46', '#2f8f55'], 0.5)}${ring(16, 40, 11, 5.5, ['#35a865', '#1f7d47'], 0.25)}
${berries}
<path d="M60 96c-6-9-24-14-27-6-2 6 12 11 27 7zM60 96c6-9 24-14 27-6 2 6-12 11-27 7z" fill="#d9262e" stroke="#a3131b" stroke-width="1.2"/>
<path d="M57 99l-12 34 9-5 4 10 4-38zM63 99l12 34-9-5-4 10-4-38z" fill="#c41d26"/>
<rect x="54" y="91" width="12" height="11" rx="4" fill="#b3141c"/>
</svg>`;

// Trineo de Papá Noel con renos (silueta con detalles en color).
const reindeer = (x) => `<g transform="translate(${x} 0)">
<path d="M8 30c4-4 14-5 22-3l5-7 4 1-3 8c2 2 2 5 0 7l1 13h-3l-2-10-6 1-2 9h-3l1-10c-5 0-9-2-11-5l-4 15H4l2-16c-2-1-2-2 2-3z" fill="#b87c46"/>
<path d="M36 20l-3-8M36 20l3-9M33 14l-4-3M38 13l4-3" stroke="#d9b27a" stroke-width="2" stroke-linecap="round" fill="none"/>
<circle cx="40" cy="23" r="2.3" fill="#e5383f"/>
</g>`;
export const sleigh = `<svg class="xmas-sleigh" viewBox="0 0 300 70" aria-hidden="true" focusable="false">
<path d="M150 40C190 34 215 32 245 30" stroke="#c9a14a" stroke-width="1.5" fill="none" stroke-dasharray="3 3"/>
${reindeer(180)}${reindeer(232)}
<g>
<path d="M78 56h70c8 0 12-4 12-9" stroke="#c9a14a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<path d="M90 56v-8M138 56v-8" stroke="#c9a14a" stroke-width="3"/>
<path d="M76 22c0 14 6 26 20 26h44c10 0 14-6 16-16l-30 2c-10 0-14-8-14-14z" fill="#c8202a"/>
<path d="M80 30c3 8 8 12 16 12h40" stroke="#f6c445" stroke-width="2" fill="none"/>
<circle cx="120" cy="12" r="9" fill="#c8202a"/><circle cx="120" cy="13" r="5.5" fill="#f2c9a6"/>
<path d="M112 9c2-8 12-10 17-4l4 1-3 3z" fill="#c8202a"/><circle cx="134" cy="8" r="2.6" fill="#fff"/>
<path d="M111 10h18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<path d="M114 16c2 5 10 5 12 0" fill="#fff"/>
<path d="M108 34c0-8 5-14 12-14s12 6 12 14" fill="#c8202a"/>
<path d="M92 20c-3-6 3-11 9-8 4 2 4 7 1 10z" fill="#6b3f1f"/><path d="M95 13l4-4 4 4" stroke="#f6c445" stroke-width="2" fill="none"/>
</g>
</svg>`;

// Luces: bombillas colgando de un cable combado (mosaico de 120 x 40 que se repite).
const bulb = (x, y, rot, c, hi) => `<g transform="rotate(${rot} ${x} ${y})"><circle cx="${x}" cy="${y + 15}" r="9" fill="${c}" opacity=".25"/><rect x="${x - 3}" y="${y}" width="6" height="6" rx="1.2" fill="#2d4a35"/><path d="M${x - 5} ${y + 6}c-1 5 1 12 5 16 4-4 6-11 5-16z" fill="${c}"/><path d="M${x - 2.5} ${y + 8}c-.6 3 0 6 1.6 8" stroke="${hi}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
const bulbs = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40"><path d="M0 4Q60 22 120 4" stroke="#1f3a2a" stroke-width="1.8" fill="none"/>${bulb(20, 8.6, 12, '#ff4d55', '#ffc2c5')}${bulb(60, 13, 0, '#ffcc3d', '#fff3c4')}${bulb(100, 8.6, -12, '#35d07f', '#c6f7dc')}</svg>`;
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
const snow = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' fill='%23fff'%3E%3Ccircle cx='20' cy='30' r='2'/%3E%3Ccircle cx='90' cy='12' r='1.5'/%3E%3Ccircle cx='160' cy='40' r='2.5'/%3E%3Ccircle cx='60' cy='95' r='1.5'/%3E%3Ccircle cx='130' cy='120' r='2'/%3E%3Ccircle cx='200' cy='100' r='1.5'/%3E%3Ccircle cx='30' cy='170' r='2.5'/%3E%3Ccircle cx='105' cy='190' r='1.5'/%3E%3Ccircle cx='180' cy='175' r='2'/%3E%3Cg stroke='%23fff' stroke-width='1.2' stroke-linecap='round'%3E%3Cpath d='M190 8v14M183 11l14 8M183 19l14-8'/%3E%3Cpath d='M48 140v14M41 143l14 8M41 151l14-8'/%3E%3C/g%3E%3C/svg%3E")`;

// CSS de la temporada: solo se añade a las páginas cuando site.season = 'christmas'.
export const xmasCss = `
.xmas-hi{color:#ffd27a;font-weight:600}
.xmas-snow{position:absolute;inset:0;z-index:-1;width:100%;height:100%;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
.xmas .site-head::after{animation:xmas-glow 1.6s ease-in-out infinite alternate}
.xmas-hat{animation:xmas-sway 1.4s cubic-bezier(.22,1,.36,1) .6s both}
}
@keyframes xmas-glow{from{opacity:.7}to{opacity:1}}
@keyframes xmas-sway{0%{transform:rotate(-14deg)}35%{transform:rotate(-4deg)}65%{transform:rotate(-17deg)}100%{transform:rotate(-14deg)}}
.xmas-hi::before{content:"\\2744\\FE0E";margin-right:6px;color:#fff}
.xmas-hi::after{content:"\\00B7";margin-left:10px;color:#6f86a0}
.xmas .site-head::after{content:"";position:absolute;left:0;right:0;bottom:-34px;height:40px;pointer-events:none;background:${svgUrl(bulbs)} 0 0/120px 40px repeat-x;transition:opacity .3s}
.xmas .site-head.scrolled::after{opacity:0;animation:none}
.xmas .logo{position:relative}
.xmas-hat{position:absolute;left:3px;top:-19px;width:44px;height:auto;transform:rotate(-14deg);pointer-events:none;transition:all .35s cubic-bezier(.22,1,.36,1)}
.xmas .site-head.scrolled .xmas-hat{left:2px;top:-16px;width:38px}
@media (max-width:560px){.xmas-hat{left:2px;top:-15px;width:36px}.xmas .site-head.scrolled .xmas-hat{top:-13px;width:32px}}
.xmas .hero::after,.xmas .cta-band::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.22;background:${snow} 0 0/220px 220px}
.xmas .hero::after{z-index:-1;transition:opacity 1.2s}.xmas .hero.snowing::after{opacity:0}
.xmas-wreath{display:none}
@media (min-width:1000px){.xmas .cta-band .wrap{padding-right:calc(var(--pad) + 150px)}.xmas-wreath{display:block;position:absolute;right:var(--pad);top:50%;width:120px;height:auto;transform:translateY(-50%);pointer-events:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}}
.xmas-foot{display:flex;flex-direction:column;align-items:center;gap:6px;margin:-28px 0 34px;padding-bottom:24px;border-bottom:1px solid #1d3149;text-align:center}
.xmas-foot p{color:#ffd27a;font-weight:600;margin:0}
.xmas-sleigh{width:min(300px,80%);height:auto;pointer-events:none}
`;

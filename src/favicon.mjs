// Genera el favicon y el icono de iPhone a partir del logotipo oficial. Uso: node src/favicon.mjs
// El símbolo tiene partes blancas: sin fondo propio desaparecen sobre el blanco de Google, por eso va sobre azul marino.
// No cambies la ruta /favicon.png: Google pide una URL estable. /apple-touch-icon.png la busca iOS por su cuenta.
import sharp from 'sharp';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAVY = '#0d2238'; // el mismo azul marino de la web (--navy)
// Símbolo dentro de Nexclima_logo_800x600.png (el archivo mide 512x133 px).
const symbol = await sharp(join(root, 'Nexclima_logo_800x600.png')).extract({ left: 4, top: 5, width: 125, height: 125 }).png().toBuffer();

// [archivo, lado, lado del símbolo, radio de las esquinas]. El símbolo nunca se amplía por encima de sus 125 px.
// El de iPhone va sin esquinas redondeadas ni transparencia: iOS las recorta solo.
for (const [file, size, inner, radius] of [['favicon.png', 96, 86, 17], ['apple-touch-icon.png', 180, 125, 0]]) {
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${NAVY}"/></svg>`);
  const input = await sharp(symbol).resize(inner, inner).png().toBuffer();
  let icon = sharp(bg).composite([{ input, gravity: 'centre' }]);
  if (!radius) icon = icon.removeAlpha();
  const info = await icon.png({ compressionLevel: 9 }).toFile(join(root, 'public', file));
  console.log(`${file} ${info.width}x${info.height} ${(info.size / 1024).toFixed(1)} KB`);
}

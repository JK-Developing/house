// Haalt de foto's en plattegronden van de makelaar op en zet ze in de map 'fotos'.
// De site wordt pas aangepast als alle bestanden goed binnen zijn.
// Gebruik: node bron/haal-fotos.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const GEGEVENS = 'assets/gegevens.js';
let js = await readFile(GEGEVENS, 'utf8');
const ctx = { window: {} };
vm.runInNewContext(js, ctx);
const S = ctx.window.SITE;

if (!S.foto(1).startsWith('http') && !S.plattegrond(1).startsWith('http')) {
  console.log("De foto's staan al in de repo. Niets te doen.");
  process.exit(0);
}

const nummers = new Set([...S.fotos.map(f => f[0]), ...Object.values(S.ruimtes).flatMap(r => r.f || [])]);
const taken = [
  ...[...nummers].map(n => ({ url: S.foto(n), pad: `fotos/${n}.jpg` })),
  ...S.plattegronden.map(([n]) => ({ url: S.plattegrond(n), pad: `fotos/plattegrond-${n}.jpg` })),
];

const wacht = ms => new Promise(r => setTimeout(r, ms));
async function haal(url) {
  let fout;
  for (let poging = 1; poging <= 3; poging++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 5000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Error(`geen geldige JPEG (${b.length} bytes)`);
      return b;
    } catch (e) { fout = e; if (poging < 3) await wacht(2000 * poging); }
  }
  throw fout;
}

const fouten = [], gezien = new Map();
for (const t of taken) {
  try {
    t.data = await haal(t.url);
    const h = createHash('sha256').update(t.data).digest('hex');
    if (gezien.has(h)) throw new Error(`zelfde afbeelding als ${gezien.get(h)}`);
    gezien.set(h, t.pad);
    console.log(`goed  ${t.pad}  ${Math.round(t.data.length / 1024)} kB`);
  } catch (e) { fouten.push(t); console.error(`FOUT  ${t.url}  ${e.message}`); }
  await wacht(250);
}
if (fouten.length) {
  console.error(`\n${fouten.length} van ${taken.length} bestanden mislukt. Er is niets aangepast.`);
  process.exit(1);
}

// Alles is binnen: bestanden wegschrijven en de site omzetten
const vervang = (tekst, van, naar, wat) => {
  if (!van.test(tekst)) throw new Error(`Niet gevonden: ${wat}`);
  return tekst.replace(van, () => naar);
};
js = vervang(js, /^  \/\/ Map met de foto's\.[\s\S]*?(?=^  foto:)/m, "  // De foto's en plattegronden staan in de map 'fotos'.\n", 'uitleg in gegevens.js');
js = vervang(js, /^  foto: n => `https?:.*$/m, '  foto: n => `fotos/${n}.jpg`,', 'regel foto');
js = vervang(js, /^  plattegrond: n => `https?:.*$/m, '  plattegrond: n => `fotos/plattegrond-${n}.jpg`,', 'regel plattegrond');
const html = vervang(await readFile('index.html', 'utf8'), /assets\/gegevens\.js\?v=\d+/, 'assets/gegevens.js?v=' + Date.now(), 'gegevens.js in index.html');
const readme = (await readFile('README.md', 'utf8')).replace(/### Foto's\n[\s\S]*?(?=\n### )/, () =>
  "### Foto's\n\nDe foto's staan in de map `fotos` als `1.jpg`, `2.jpg` enzovoort, de plattegronden als `plattegrond-201.jpg` enzovoort.\nEen foto vervangen? Zet een nieuw bestand met dezelfde naam in die map.\n");

await mkdir('fotos', { recursive: true });
for (const t of taken) await writeFile(t.pad, t.data);
await writeFile(GEGEVENS, js);
await writeFile('index.html', html);
await writeFile('README.md', readme);
await writeFile('fotos/LEESMIJ.txt', "Foto's: 1.jpg, 2.jpg, ... Plattegronden: plattegrond-201.jpg, ... (zie README)\n");
console.log(`\nKlaar: ${taken.length} bestanden opgeslagen.`);

// Zeichnet die App-Zeichen (bilder/zeichen_180.png, zeichen_512.png) aus dem Zeichen in index.html. Aufruf: node werkzeuge/zeichen.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), W = join(dirname(fileURLToPath(import.meta.url)), '..');
const innen = readFileSync(join(W, 'index.html'), 'utf8').match(/<symbol[^>]*>([\s\S]*?)<\/symbol>/)[1];
const b = await chromium.launch();
for (const g of [180, 512]) {
  const p = await b.newPage({ viewport: { width: g, height: g } });
  await p.setContent(`<style>body{margin:0;background:radial-gradient(circle at 50% 42%,#6E604A,#2E281F 62%,#14110C)}svg{position:absolute;left:14%;top:14%;width:72%;height:72%;filter:drop-shadow(0 ${g * 0.02}px ${g * 0.03}px #0B0906)}.maske{fill:#E9DFC9}.zug{fill:none;stroke:#2B251C;stroke-width:2.4}.schnitt{fill:#E07A2C}</style><svg viewBox="0 0 64 64">${innen}</svg>`);
  await p.screenshot({ path: join(W, 'bilder', `zeichen_${g}.png`) });
}
await b.close();

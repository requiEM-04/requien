// Malt das Bild für Hauptmenü und Ladebildschirm aus der echten Stadt: Farbbild und Tiefenbild (kulisse.js bewegt damit die Ebenen).
// Neu laufen lassen, wenn sich das Viertel oder die Figur sichtbar ändert.
// Aufruf im Repo-Ordner: node werkzeuge/kulisse.mjs [--ziel ordner]   → stadt.jpg, stadt_tiefe.png (danach nach bilder/ als WebP bzw. JPG)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const W = join(dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv.slice(2), ZIEL = A.includes('--ziel') ? A[A.indexOf('--ziel') + 1] : join(W, 'bilder');
mkdirSync(ZIEL, { recursive: true });
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
// Standort: über dem Dach südlich vom Glockenhof, Blick zum Glockenturm; Figur an der Dachkante
const BLICK = { p: [-14, 33.2, 24], nick: 0.14, gier: 0.06, fov: 50 }, FIGUR = { p: [-10.6, 30, 4.4], blick: Math.PI + 0.25 };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 2560, height: 1440 } });
await ctx.route('http://vaultline.test/**', r => {
  let f = join(W, decodeURIComponent(new URL(r.request().url()).pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  r.fulfill(existsSync(f) ? { status: 200, contentType: TYP[extname(f)] || 'application/octet-stream', body: readFileSync(f) } : { status: 404, body: '' });
});
const p = await ctx.newPage(); p.on('pageerror', e => console.log('Fehler', e.message));
await p.addInitScript(() => { localStorage.setItem('vaultline.grafik', 'hoch'); });
await p.goto('http://vaultline.test/?ohnefang&webgl');
await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
await p.evaluate(() => { __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.ohneBild = true; __tg.haken.waehlen = () => null; });
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
await p.evaluate(f => { const s = __tg.steuerung; s.zurueck(s.fuss.clone().set(...f.p), f.blick); }, FIGUR); await bilder(40);
const stellen = v => { const k = __tg.grafik.kamera; k.position.set(...v.p); k.rotation.order = 'YXZ'; k.rotation.set(v.nick, v.gier, 0); k.fov = v.fov; k.updateProjectionMatrix(); k.updateMatrixWorld(); };
const hole = async (name, art, g) => { const u = await p.evaluate(([art, g]) => document.querySelector('#welt').toDataURL(art, g), [art, g]); writeFileSync(join(ZIEL, name), Buffer.from(u.split(',')[1], 'base64')); };
const malen = async (name, art, g) => { const u = await p.evaluate(([art, g]) => { __tg.grafik.bild(); return document.querySelector('#welt').toDataURL(art, g); }, [art, g]); writeFileSync(join(ZIEL, name), Buffer.from(u.split(',')[1], 'base64')); };
await p.evaluate(stellen, BLICK);
await malen('stadt.png', 'image/png');
// Tiefe: alles mit festem Stoff in Grau (nah hell, fern dunkel, logarithmisch), Durchsichtiges und Himmel aus
await p.evaluate(async () => {
  const T = await import('drei'), { TSL } = T, g = __tg.grafik, m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide; m.toneMapped = false;
  m.colorNode = TSL.vec4(TSL.vec3(TSL.float(1).sub(TSL.positionView.z.negate().div(4).log().div(Math.log(700 / 4)).clamp(0, 1)).pow(2.2)), 1);
  g.szene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; const q = o.material; if (!q || Array.isArray(q) || q.transparent || q.vertexNode || o.geometry?.isInstancedBufferGeometry || q.depthWrite === false || (o.geometry?.boundingSphere?.radius || 0) > 1200) o.visible = false; });
  g.szene.overrideMaterial = m; g.szene.background = new T.Color(0); g.szene.backgroundNode = null; g.nachbild = null; g.r.toneMapping = T.NoToneMapping;
});
await malen('stadt_tiefe.png', 'image/png');
console.log('fertig', ZIEL); await b.close();

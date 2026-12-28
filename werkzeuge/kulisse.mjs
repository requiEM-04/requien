// Malt das Bild für Hauptmenü und Ladebildschirm aus dem echten Wald: Farbbild und Tiefenbild (kulisse.js bewegt damit die Ebenen).
// Neu laufen lassen, wenn sich Wald, Riese oder Figur sichtbar ändern.
// Aufruf im Repo-Ordner: node werkzeuge/kulisse.mjs [--welt stadt | naht | aeterna] [--ziel ordner] [--probe]   → bilder/wald.webp und bilder/wald_tiefe.webp (oder
// stadt.webp, naht.webp, aeterna.webp und ihre Tiefe; Probe: klein, nur Farbbild)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const W = join(dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv.slice(2), ZIEL = A.includes('--ziel') ? A[A.indexOf('--ziel') + 1] : join(W, 'bilder');
mkdirSync(ZIEL, { recursive: true });
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
// Das Requiem steht rechts im Bild, davor hängt die Figur an zwei Seilen; links bleibt es ruhig für das Menü
const PROBE = A.includes('--probe'), WELT = A.includes('--welt') ? A[A.indexOf('--welt') + 1] : 'wald', { wer, BLICK, FIGUR, RIESE, SEILE } = {
  wald: { wer: 'omen', BLICK: { p: [-12, 17, 62], z: [-2, 27, 14], fov: 54 }, FIGUR: { p: [-10.7, 15.7, 55], v: [7, 2, -8] }, RIESE: { p: [14, 0, 8], gier: -0.32 }, SEILE: [[-34, 46, 10], [10, 66, 0]] },
  stadt: { wer: 'prior', BLICK: { p: [-16, 30, 78], z: [-3, 37, 14], fov: 56 }, FIGUR: { p: [-17.4, 27.2, 71], v: [7, 2, -8] }, RIESE: { p: [16, 0, 0], gier: -0.3 }, SEILE: [[-40, 62, 14], [12, 84, -6]] },
  naht: { wer: 'amme', BLICK: { p: [-20, 20, 14], z: [-15, 35, -50], fov: 60 }, FIGUR: { p: [-20.6, 19.4, 6.6], v: [7, 2, -8] }, RIESE: { p: [13, 0, -58], gier: -0.34 }, SEILE: [[-50, 62, -60], [6, 78, -96]] },
  aeterna: { wer: 'bruder', BLICK: { p: [-22, 13, 74], z: [-3, 41, 8], fov: 62 }, FIGUR: { p: [-20.9, 15.8, 67.4], v: [7, 2, -8], a: [-12, 53, 52] }, RIESE: { p: [15, 0, 6], gier: -0.3 }, SEILE: [[-48, 60, 22], [6, 84, 0]] },
}[WELT];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: PROBE ? { width: 1280, height: 720 } : { width: 2560, height: 1440 } });
await ctx.route('http://requien.test/**', r => {
  let f = join(W, decodeURIComponent(new URL(r.request().url()).pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  r.fulfill(existsSync(f) ? { status: 200, contentType: TYP[extname(f)] || 'application/octet-stream', body: readFileSync(f) } : { status: 404, body: '' });
});
const p = await ctx.newPage(); p.on('pageerror', e => console.log('Fehler', e.message));
await p.addInitScript(() => { localStorage.setItem('requien.grafik', 'hoch'); });
await p.goto('http://requien.test/?ohnefang&webgl&etappe=' + wer);
await p.waitForFunction(() => window.__tg && document.querySelector('#laden').hidden, null, { timeout: 120000 });
await p.evaluate(() => { __tg.festDt = 1 / 60; __tg.schritte = 0; __tg.ohneBild = true; __tg.haken.waehlen = () => null; });
const bilder = n => p.evaluate(n => new Promise(r => { __tg.schritte = n; const t = () => __tg.schritte > 0 ? requestAnimationFrame(t) : r(); t(); }), n);
await p.evaluate(([F, R, L, wer]) => {
  const g = __tg, K = g.kampf, S = g.steuerung, G = K.riesen[wer], V = (...a) => S.fuss.clone().set(...a), v = V(...F.v), blick = Math.atan2(v.x, v.z);
  G.ort.set(...R.p); G.blick0 = R.gier; G.neu(true); G.zustand = 'fest'; K.G = G; K.phase = 'bild'; K.immer = true; G.zone('Knie_L').setzen('aus'); G.zone('Knie_R').setzen('aus');
  S.zurueck(V(...F.p), blick); K.haken.an = false;
  S.lenker = () => { S.amBoden = false; S.v.set(v.x, 0, v.z); S.vy = v.y; S.blick = blick; S.tempoEcht = Math.hypot(v.x, v.z); S.haken = { a: V(...(F.a || [-1, 40, 20])) }; S.kapsel.koerper.setNextKinematicTranslation(S.kapsel.koerper.translation()); return S.tempoEcht; };
  G.M.spiele('Greifen_R', { blende: 0 });
  K.haken.schritt = () => { G.M.zielBlick(S.fuss); G.M.zielArm('R', S.fuss, 0.35); K.haken.seiten.forEach((q, i) => { if (!q.dran) { q.dran = { a: V(...L[i]) }; q.seil.werfen(q.dran.a); } }); };
}, [FIGUR, RIESE, SEILE, wer]); await bilder(38);
const stellen = v => { const k = __tg.grafik.kamera; k.position.set(...v.p); k.up.set(0, 1, 0); k.lookAt(...v.z); k.fov = v.fov; k.updateProjectionMatrix(); k.updateMatrixWorld(); };
// Bild zeichnen und als WebP ablegen; Tiefe halb so groß, Kanten der nahen Dinge zwei Bildpunkte breiter und leicht weich,
// sonst reißen beim Verschieben Löcher auf
const malen = async (name, guete, tiefe = false) => {
  const u = await p.evaluate(([guete, tiefe]) => {
    __tg.grafik.bild(); const q = document.querySelector('#welt'); if (!tiefe) return q.toDataURL('image/webp', guete);
    const flaeche = () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; return c; }, a = flaeche(), g = a.getContext('2d'), e = flaeche(), h = e.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'lighten'; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) g.drawImage(q, x, y, 1280, 720);
    h.fillRect(0, 0, 1280, 720); h.filter = 'blur(0.8px)'; h.drawImage(a, 0, 0); return e.toDataURL('image/webp', guete);
  }, [guete, tiefe]);
  writeFileSync(join(ZIEL, name), Buffer.from(u.split(',')[1], 'base64'));
};
await p.evaluate(stellen, BLICK);
await malen(WELT + '.webp', 0.84);
if (PROBE) { await b.close(); process.exit(); }
// Tiefe: alles mit festem Stoff in Grau (nah hell, fern dunkel, logarithmisch), Durchsichtiges und Himmel aus
await p.evaluate(async () => {
  const T = await import('drei'), { TSL } = T, g = __tg.grafik, m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide; m.toneMapped = false;
  m.colorNode = TSL.vec4(TSL.vec3(TSL.float(1).sub(TSL.positionView.z.negate().div(4).log().div(Math.log(700 / 4)).clamp(0, 1)).pow(2.2)), 1);
  g.szene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; const q = o.material; if (!q || Array.isArray(q) || q.transparent || q.vertexNode || o.geometry?.isInstancedBufferGeometry || q.depthWrite === false || (o.geometry?.boundingSphere?.radius || 0) > 1200) o.visible = false; });
  g.szene.overrideMaterial = m; g.szene.background = new T.Color(0); g.szene.backgroundNode = null; g.nachbild = null; g.r.toneMapping = T.NoToneMapping;
});
await malen(WELT + '_tiefe.webp', 0.9, true);
console.log('fertig', ZIEL); await b.close();

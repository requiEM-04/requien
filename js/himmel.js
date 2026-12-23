// Himmel und Wolkenmeer (v0.10, Stil-Blatt „Turm-Stadt bei Nacht“): großer Mond mit Kratern und Hof, funkelnde Sterne in drei Größen,
// ziehende Wolkenbänke mit hellem Saum zum Mond hin, darunter ein Meer aus Wolkenballen, durch das die Lichter der
// unteren Stadt schimmern. Alles gezeichnet in wenigen harten Tonstufen, Farben nur aus farben.js.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.10';
import { rauschKarte } from './rauschbild.js?v=v0.10';
import { WELT, himmelGrund, dunst } from './stoffe.js?v=v0.10';

const { Fn, abs, cameraPosition, color, dot, exp, float, floor, fract, length, max, min, mix, normalize, positionGeometry, positionLocal, positionWorld, pow, sin, smoothstep, step, texture, textureLevel, vec2, vec3, vec4, varying, cross, normalLocal } = T.TSL;
const C = h => color(h);
const rausch = uvN => texture(rauschKarte(), uvN);

const zufall3 = Fn(([p]) => {
  const q = fract(p.mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  q.addAssign(dot(q, q.yxz.add(33.33)));
  return fract(vec3(q.x.add(q.y).mul(q.z), q.x.add(q.z).mul(q.y), q.y.add(q.z).mul(q.x)));
}).setLayout({ name: 'vlZufall3', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }] });

const sterne = Fn(([d, dichte, groesse, anteil]) => {
  const q = d.mul(dichte), z = floor(q), h = zufall3(z), ort = normalize(z.add(h.mul(0.6).add(0.2)));
  const e = length(d.sub(ort)), an = step(anteil, h.x);
  const funkeln = sin(WELT.zeit.mul(h.y.mul(3).add(0.8)).add(h.z.mul(40))).mul(0.3).add(0.7);
  const r = groesse.mul(h.y.mul(0.7).add(0.5));
  return smoothstep(r, r.mul(0.45), e).mul(an).mul(funkeln).mul(h.z.mul(0.7).add(0.3));
});

function himmelFarbe(d) {
  const y = d.y, c = himmelGrund(d).toVar();
  const m = dot(d, WELT.mondBild);
  // Milchstraße: schräges Band, darin mehr und feinere Sterne
  const quer = dot(d, normalize(vec3(0.62, 0.42, 0.66))), bandR = rausch(vec2(d.x.add(d.y), d.z).mul(0.7)).r;
  const band = exp(quer.mul(quer).mul(-26)).mul(smoothstep(0.32, 0.72, bandR)).mul(smoothstep(0.05, 0.35, y));
  c.addAssign(mix(C(PALETTE.himmel[2]), C(PALETTE.wolke[0]), band).mul(band).mul(0.34));
  const oben = smoothstep(0.02, 0.24, y);
  // Haufen: ein grobes Rauschen lässt ganze Stellen fast leer, damit der Himmel nicht wie Schnee aussieht
  const haufen = smoothstep(0.36, 0.66, rausch(d.xz.div(abs(y).add(0.35)).mul(0.33).add(0.2)).r);
  const st = sterne(d, float(21), float(0.0050), float(0.90)).add(sterne(d, float(46), float(0.0026), float(0.87)).mul(haufen.mul(0.8).add(0.2))).add(sterne(d, float(120), float(0.0013), float(0.74)).mul(band.mul(1.8).add(haufen.mul(0.35))));
  c.addAssign(C(PALETTE.stern).mul(st).mul(oben).mul(1.15));
  // Mond: Scheibe mit Kratern (harte Flecken), weicher Rand-Schatten, zwei Höfe
  const rechts = normalize(cross(WELT.mondBild, vec3(0, 1, 0))), hoch = cross(rechts, WELT.mondBild);
  const mu = vec2(dot(d, rechts), dot(d, hoch)).div(0.062), mr = length(mu), scheibe = smoothstep(1.0, 0.985, mr).mul(step(0, m));
  const krater = smoothstep(0.55, 0.57, rausch(mu.mul(0.17).add(vec2(0.13, 0.52))).r.add(rausch(mu.mul(0.33).add(0.4)).g.mul(0.12)));
  const kern = smoothstep(0.52, 0.55, rausch(mu.mul(0.3).add(0.71)).g).mul(0.5);
  const mondF = mix(C(PALETTE.mond), C('#B9C3EA'), krater.mul(0.75).add(kern.mul(0.3))).toVar();
  mondF.assign(mix(mondF, C('#98A4DA'), smoothstep(0.86, 0.88, length(mu.sub(vec2(-0.16, 0.1))).mul(0.94)).mul(0.55)));
  c.addAssign(C(PALETTE.mondlicht).mul(smoothstep(1.95, 1.93, mr).mul(0.045).add(smoothstep(2.9, 2.88, mr).mul(0.03)).add(exp(mr.mul(-0.42)).mul(0.34))).mul(step(0, m)));
  c.assign(mix(c, mondF.mul(1.02), scheibe));
  // Wolkenbänke: flach gestreckt zum Horizont, Saum hell auf der Mondseite
  const wuv = d.xz.div(max(y, 0.0).add(0.16)).mul(0.055).add(vec2(WELT.zeit.mul(0.0006), 0));
  const zumMond = normalize(WELT.mondBild.xz.sub(d.xz).add(0.0001)).mul(0.010);
  const wolke = uvN => rausch(uvN).r.mul(0.62).add(rausch(uvN.mul(2.7).add(0.37)).g.mul(0.30)).add(rausch(uvN.mul(7.1)).r.mul(0.08));
  const w = wolke(wuv), w2 = wolke(wuv.add(zumMond));
  const hoehe = smoothstep(0.015, 0.1, y).mul(smoothstep(0.75, 0.3, y));
  const deck = smoothstep(0.50, 0.515, w.mul(hoehe.mul(0.25).add(0.75)));
  const saum = smoothstep(0.02, 0.045, w.sub(w2)), kernW = smoothstep(0.565, 0.58, w);
  const naeh = pow(max(m, 0), 6);
  const wf = mix(mix(C('#2B2F66'), C('#1D2150'), kernW), mix(C(PALETTE.wolke[0]), C(PALETTE.mond), naeh.mul(0.75)), saum.mul(naeh.mul(0.75).add(0.25))).toVar();
  wf.assign(mix(wf, himmelGrund(vec3(d.x, 0.02, d.z)), smoothstep(0.2, 0.02, y).mul(0.75)));
  c.assign(mix(c, wf, deck.mul(hoehe).mul(0.94)));
  return c;
}

export function himmelBauen(szene) {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.BackSide; m.depthWrite = false; m.depthTest = false;
  m.colorNode = Fn(() => vec4(himmelFarbe(normalize(positionWorld.sub(cameraPosition))), 1))();
  const kuppel = new T.Mesh(new T.SphereGeometry(1000, 32, 20), m);
  kuppel.frustumCulled = false; kuppel.renderOrder = -10;
  szene.add(kuppel);
  return kuppel;
}

// ---------- Wolkenmeer ----------
const hoehenBild = (q, lies) => lies(q.div(420).add(vec2(WELT.zeit.mul(0.00034), WELT.zeit.mul(0.00016)))).mul(0.66)
  .add(lies(q.div(170).add(vec2(WELT.zeit.mul(-0.0005), 0.31))).mul(0.34));

export function wolkenmeerBauen(szene, { hoehe = -17, hub = 17, radius = 1500 } = {}) {
  // Ringnetz: innen fein, außen grob
  const RINGE = 84, SEG = 144, pos = [0, 0, 0], idx = [];
  for (let i = 1; i <= RINGE; i++) { const r = radius * Math.pow(i / RINGE, 2.1) + i * 1.4; for (let k = 0; k < SEG; k++) { const a = k / SEG * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  const I = (i, k) => 1 + (i - 1) * SEG + (k % SEG);
  for (let k = 0; k < SEG; k++) idx.push(0, I(1, k + 1), I(1, k));
  for (let i = 1; i < RINGE; i++) for (let k = 0; k < SEG; k++) idx.push(I(i, k), I(i, k + 1), I(i + 1, k), I(i, k + 1), I(i + 1, k + 1), I(i + 1, k));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
  const hv = hoehenBild(positionGeometry.xz, q => textureLevel(rauschKarte(), q, 0).g);
  m.positionNode = vec3(positionGeometry.x, hv.mul(hub), positionGeometry.z);
  m.colorNode = Fn(() => {
    const p = positionWorld, q = p.xz, lies = u => rausch(u).g, E = 3.4;
    const h = hoehenBild(q, lies), hx = hoehenBild(q.add(vec2(E, 0)), lies), hz = hoehenBild(q.add(vec2(0, E)), lies);
    const n = normalize(vec3(h.sub(hx).mul(hub / E), 0.62, h.sub(hz).mul(hub / E)));
    const k = dot(n, normalize(vec3(WELT.mond.x, 0.42, WELT.mond.z))).add(rausch(q.mul(0.013)).b.sub(0.5).mul(0.05));
    const c = C('#171A40').toVar();
    c.assign(mix(c, C('#292D63'), smoothstep(0.30, 0.33, k)));
    c.assign(mix(c, C('#454B8A'), smoothstep(0.62, 0.645, k)));
    c.assign(mix(c, C('#7A82BE'), smoothstep(0.86, 0.88, k).mul(smoothstep(0.36, 0.5, h))));
    c.assign(mix(c, C('#A9B3E6'), smoothstep(0.965, 0.975, k).mul(smoothstep(0.5, 0.6, h))));
    // Senken dunkler, darin schimmern die Lichter der unteren Stadt
    c.mulAssign(smoothstep(0.12, 0.5, h).mul(0.45).add(0.6));
    const stadt = exp(length(q).div(-230)).mul(smoothstep(0.44, 0.28, h)).mul(smoothstep(0.42, 0.62, rausch(q.mul(0.0061)).a));
    c.assign(mix(c, C('#C98A6E'), stadt.mul(0.55)));
    return vec4(dunst(c, vec3(p.x, float(24), p.z)), 1);
  })();
  const meer = new T.Mesh(g, m); meer.position.y = hoehe; meer.frustumCulled = false; meer.receiveShadow = false;
  szene.add(meer);
  return meer;
}

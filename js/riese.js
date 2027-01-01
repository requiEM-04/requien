// Requiem: Riese aus einem hohlen Baum. Lädt Modell und Bewegungen, wechselt Clips, führt Arm und Blick nach, gibt Zonen und
// Anker als Weltpunkte heraus. Kennt weder Physik noch Kampf. Einheit Meter, Ursprung am Boden zwischen den Füßen, Blick +Z.
// Wechsel: es laufen nie zwei Clips zugleich. Der Unterschied zwischen alter und neuer Haltung klingt samt Restschwung aus,
// außen (Hand, Finger, Kopf) später als am Rumpf. So trägt jede Bewegung ihre Masse in die nächste, und kein Glied springt.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.7';
import { Stoff, WELT, dunst } from './stoffe.js?v=r0.7';
import { rindenDaten } from './rindenbild.js?v=r0.7';
import { wundenStoff, Wunden } from './wunden.js?v=r0.7';

const { Fn, abs, attribute, cameraPosition, clamp, color, dot, float, floor, fract, fwidth, max, min, mix, mod, normalGeometry, normalWorld, normalize, positionGeometry, positionWorld, select, sin, smoothstep, step, texture, uniform, uniformArray, varying, vec2, vec3, vec4 } = T.TSL;
const klemm = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- Stoffe ----------
let karte = null;
function rindenKarte() {
  if (karte) return karte;
  karte = new T.DataTexture(rindenDaten(), 256, 256); karte.wrapS = karte.wrapT = T.RepeatWrapping; karte.magFilter = T.LinearFilter; karte.minFilter = T.LinearMipmapLinearFilter; karte.generateMipmaps = true; karte.anisotropy = 4; karte.needsUpdate = true;
  return karte;
}
// Feine Zeichnung aus der Nähe: Furchen, helle Kanten und Fasern, fest am Körper (Lage in Ruhehaltung). kraft 1 Rinde, klein Maske
const zeichnung = Fn(([kraft]) => {
  const p = varying(positionGeometry), n = varying(normalGeometry), g = abs(normalize(n)), art = varying(attribute('zone', 'float'));
  const seite = select(g.x.greaterThan(g.z), p.zy, p.xy), uv = select(g.y.greaterThan(0.72), p.xz.div(3.4), seite.div(vec2(3.2, 4.6)));
  const r = texture(rindenKarte(), uv), rinde = step(art, 0.5).mul(kraft).mul(varying(attribute('wunde', 'vec4')).y.oneMinus());
  // Mauerfugen für den Kapellenrest (Art 2)
  const q0 = seite.div(vec2(0.95, 0.46)), q = vec2(q0.x.add(mod(floor(q0.y), 2).mul(0.5)), q0.y), f = fract(q), a = fwidth(q0).mul(1.2);
  const fuge = max(float(1).sub(smoothstep(0.03, a.x.add(0.03), min(f.x, f.x.oneMinus()))), float(1).sub(smoothstep(0.06, a.y.add(0.06), min(f.y, f.y.oneMinus())))).mul(step(1.5, art)).mul(step(g.y, 0.7)).mul(clamp(float(0.35).div(a.y), 0, 1));
  const t = r.b.sub(0.5).mul(mix(0.12, 0.42, rinde)).add(1).toVar();
  // Aus der Nähe (Flug am Körper, Ich-Sicht): feine Borke, als Relief von oben beleuchtet. Blendet aus, bevor sie flimmert
  const nah = smoothstep(0.02, 0.006, fwidth(uv.y)), fein = uv.mul(vec2(1.9, 1.3)), h0 = texture(rindenKarte(), fein).a, h1 = texture(rindenKarte(), fein.add(vec2(0.011, 0.02))).a;
  t.mulAssign(h0.sub(h1).mul(mix(0.25, 1.5, rinde)).mul(nah).add(1)); t.mulAssign(float(1).sub(smoothstep(0.42, 0.12, h0).mul(rinde).mul(nah).mul(0.42)));
  return t.mul(mix(1, 0.52, max(r.r.mul(rinde).mul(0.85), fuge.mul(0.8)))).mul(r.g.mul(rinde).mul(0.24).add(1));
});
// Was die Vesper zugenäht hat und was wieder aufriss (Attribut wunde: x Blut, y Fleisch, z frisch). Blut deckt mit fransiger Kante
// und behält das Licht der Stelle, Fleisch und frisches Blut glänzen nass. Nichts davon leuchtet
const hell3 = c => dot(c, vec3(0.3, 0.6, 0.1)), lum = h => { const c = new T.Color(h); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1; };
function blutLegen(c, aus, rolle) {
  const w = varying(attribute('wunde', 'vec4')).toVar(), ton = varying(attribute('ton', 'vec4')).rgb, p = varying(positionGeometry), g = abs(normalize(varying(normalGeometry))), [L, , S] = PALETTE[rolle].map(lum);
  const uv = select(g.x.greaterThan(g.z), p.zy, p.xy).div(vec2(2.3, 5.2)), r = texture(rindenKarte(), uv), k = r.a.mul(0.62).add(r.b.mul(0.38)), dunkel = hell3(ton).mul(2);
  const licht = clamp(hell3(aus).div(max(dunkel, 0.04)).sub(S).div(L - S), 0, 1).toVar(), b = smoothstep(0.44, 0.58, w.x.add(k.sub(0.5).mul(0.85))).toVar();
  const [bl, bm, bs] = BLUT.map(x => color(x)), blut = mix(mix(bs, bm, smoothstep(0, 0.42, licht)), mix(bm, bl, 0.62), smoothstep(0.42, 1, licht)).toVar();
  blut.mulAssign(mix(vec3(0.60, 0.72, 0.62), vec3(1), w.z.mul(0.75).add(0.25)).mul(float(1.12).sub(smoothstep(0.55, 1.1, w.x.add(k.sub(0.5).mul(0.7))).mul(0.42))));      // getrocknet braun, dick fast schwarz
  blut.mulAssign(clamp(dunkel.mul(0.9).add(0.34), 0, 1)); blut.mulAssign(r.g.mul(0.5).add(0.86));
  c.mulAssign(k.sub(0.5).mul(w.y).mul(1.1).add(1)); c.assign(mix(c, blut, b.mul(w.y.mul(-0.35).add(0.94))));
  const V = normalize(cameraPosition.sub(positionWorld)), n = normalize(normalWorld.add(r.rgb.sub(0.5).mul(0.55))), nass = max(b.mul(w.z.mul(0.75).add(0.12)), w.y).mul(clamp(dunkel.mul(1.6), 0.15, 1));
  const spitz = max(dot(n, normalize(V.add(WELT.sonne))), 0), rand = max(dot(n, V), 0).oneMinus();
  c.addAssign(vec3(1, 0.9, 0.84).mul(spitz.pow(34).mul(licht.mul(0.75).add(0.10)).add(rand.pow(4).mul(n.y.mul(0.5).add(0.5)).mul(0.14))).mul(nass));
}
// Der Bruder wird am Ende grau und starr: totes Holz kriecht fleckig über ihn (w 0 … 1), auch über das Blut
function totesHolz(c, w) {
  const p = varying(positionGeometry), g = abs(normalize(varying(normalGeometry))), r = texture(rindenKarte(), select(g.x.greaterThan(g.z), p.zy, p.xy).div(vec2(9, 14)));
  const da = smoothstep(0, 0.22, w.mul(1.3).sub(r.a.mul(0.6).add(r.b.mul(0.4)))); c.assign(mix(c, vec3(1.0, 0.93, 0.84).mul(hell3(c).mul(1.3).add(0.03)), da.mul(0.88)));
}
const BLUT = PALETTE.blut || ['#A3241B', '#5E0F0D', '#1F0505'];
class RiesenStoff extends Stoff {
  constructor(rolle, kraft, starr = null) { super({ rolle, ton: true, muster: null, dunst: false, beidseitig: true, riese: kraft, holz: !!starr }); this.starr = starr; }
  setupLightingModel() {
    const m = super.setupLightingModel(), fertig = m.finish.bind(m), kraft = this.o.riese;
    m.finish = b => { fertig(b); const aus = b.context.outgoingLight, c = aus.mul(zeichnung(float(kraft))).toVar(); blutLegen(c, aus, this.o.rolle);
      wundenStoff(c); if (this.starr) totesHolz(c, this.starr); aus.assign(dunst(c, positionWorld)); };
    return m;
  }
}
// Glimmende Stellen: drei harte Stufen, je Zone eigene Kraft (Nacken, Knie_L, Knie_R, Licht im Kopf). Alles Licht im Kopf ist warm wie eine
// Kerze, hellgrün glimmen nur die Schwachstellen. Platz 4 brennt immer: die Laterne im Bauch der Amme
// ab: ab diesem Platz gilt das Licht als warm (der Bruder hat keins im Kopf, sein dritter Strang sitzt auf Platz 3)
function glutStoff(kraft, warm, ab = 2.5) {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide;
  m.colorNode = Fn(() => {
    const t = varying(attribute('ton', 'vec4')).x, z = varying(attribute('zone', 'float')), k = kraft.element(floor(z.add(0.5)).toInt());
    const kopf = step(ab, z), a = mix(step(0.08, t).mul(0.55).add(step(0.38, t).mul(0.35)).add(step(0.72, t).mul(0.5)), step(0.12, t).mul(0.4).add(step(0.5, t).mul(0.7)), kopf);
    const puls = sin(WELT.zeit.mul(2.1).add(z.mul(2))).mul(0.14).add(0.86);
    const licht = warm ? mix(color(PALETTE.schwach[0]), color(PALETTE.lampe[0]), kopf) : color(PALETTE.schwach[0]), hell = licht.mul(a).mul(1.35).add(vec3(step(0.72, t).mul(0.35)));
    return vec4(dunst(mix(color(PALETTE.schwach[2]), hell, clamp(k, 0, 1)).mul(mix(1, puls.mul(max(k, 1)), clamp(k, 0, 1))), positionWorld), 1);
  })();
  m.opacityNode = null; m.maskNode = Fn(() => { const t = varying(attribute('ton', 'vec4')).x, z = varying(attribute('zone', 'float')); return z.lessThan(ab).or(t.greaterThan(0.1)); })();
  return m;
}
// Der Novize ist bleich wie Birke, die anderen sind dunkles Holz
const STARR = uniform(0), stoffe = {}, ROLLE = { schmal: 'hell' };
function stoffFuer(n, art) { const rolle = n === 'maske' ? 'maske' : ROLLE[art] || 'rinde', b = art === 'bruder', k = b ? rolle + '_bruder' : rolle; return stoffe[k] || (stoffe[k] = new RiesenStoff(rolle, n === 'maske' ? 0.12 : 1, b ? STARR : null)); }

const UNTEN = new T.Vector3(0, -1, 0), OBEN = new T.Vector3(0, 1, 0), QUER = new T.Vector3(1, 0, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), eu = new T.Euler();
// Nachlauf beim Wechsel, je Knochen: Rumpf zuerst, Finger zuletzt
const NACH = [[/^R?(F\d|D)[bc][LR]$/, 1.85], [/^R?(F\d|D)a[LR]$/, 1.65], [/^R?Hand/, 1.5], [/^(R?Unterarm|R?Dreh|Kopf|Maske)/, 1.35], [/^(R?Oberarm|Hals)/, 1.18], [/^(Schulter|Brust)/, 1.08]], nachlauf = n => (NACH.find(([r]) => r.test(n)) || [0, 1])[1];
// Schneller als so (rad/s) schwingt beim Wechsel kein Glied: weite Wege brauchen bei der Masse ihre Zeit
const SCHNELL = 4.2;
const wendung = a => Math.atan2(Math.sin(a), Math.cos(a));
// Auslaufkurve fünften Grades von Abstand x0 und Tempo v0 auf null in t1 Sekunden, ohne über das Ziel zu schießen (Beiwerte ab o in K)
function auslauf(x0, v0, t1, o, K) {
  if (x0 < 1e-5) { K.fill(0, o, o + 6); return 0; }
  v0 = Math.min(0, v0); if (v0 < 0) t1 = Math.min(t1, -5 * x0 / v0);
  const t2 = t1 * t1, a0 = Math.max(0, (-8 * v0 * t1 - 20 * x0) / t2);
  K[o] = -(a0 * t2 + 6 * v0 * t1 + 12 * x0) / (2 * t2 * t2 * t1); K[o + 1] = (3 * a0 * t2 + 16 * v0 * t1 + 30 * x0) / (2 * t2 * t2); K[o + 2] = -(3 * a0 * t2 + 12 * v0 * t1 + 20 * x0) / (2 * t2 * t1); K[o + 3] = a0 / 2; K[o + 4] = v0; K[o + 5] = x0; return t1;
}
const stelle = (K, o, t, t1) => t >= t1 ? 0 : ((((K[o] * t + K[o + 1]) * t + K[o + 2]) * t + K[o + 3]) * t + K[o + 4]) * t + K[o + 5];

// Der Prior hat keine Knie, dafür zwei Masken am Hinterkopf, die Amme zwei wunde Handgelenke, der Bruder drei Stränge: sie nutzen deren Plätze
const GLUTNR = { Nacken: 0, Knie_L: 1, Knie_R: 2, Maske_L: 1, Maske_R: 2, Gelenk_L: 1, Gelenk_R: 2, Kopflicht: 3, Strang_L: 1, Strang_R: 2, Strang_M: 3 }, STAERKE = { an: 1, aus: 0.16, zerschlagen: 0 };

// Die Haube der Amme ist Stoff und hängt in Ruhe über dem Nacken: Ein Schnitt in den Nacken darf sie nicht mit aufreißen (wunde.w, wunden.js)
function stoffOhneSchnitt(o) {
  const tuch = new Set(o.skeleton.bones.flatMap((k, i) => /^(Haube|Lappen_|Strang_)/.test(k.name) ? [i] : [])); if (!tuch.size) return;
  const { skinIndex: J, skinWeight: W, wunde } = o.geometry.attributes; for (let i = 0; i < J.count; i++) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.02 && tuch.has(J.getComponent(i, k))) { wunde.setW(i, 0); break; }
}

// Der Bruder: Mitte seiner Maske im Knochen, Ort und Richtung der Haken in Ruhe (Modelleinheiten)
const MASKENMITTE = new T.Vector3(0, -1.28, -1.08), HAKENORT = { L: new T.Vector3(0.87, -3.285, 1.6975), R: new T.Vector3(-0.87, -3.285, 1.6975) }, HAKENRICHTUNG = { L: new T.Vector3(0.2086, -0.9523, 0.2267).normalize(), R: new T.Vector3(-0.2086, -0.9523, 0.2267).normalize() };

// Arten: 'omen' (26 m), 'schmal' (11 m), 'vier' (9 m, auf allen vieren), 'hoch' (32 m, Stelzenbeine, trägt seine Maske als Laterne),
// 'weide' (20 m, zieht sich mit den Armen, Schleier vor dem Nacken), 'prior' (26 m, gleitet, drei Masken, zweites Armpaar betet über dem Nacken),
// 'amme' (26 m, trägt Lebende im Bauchkorb, Haube vor dem Nacken, greift in die Wand),
// 'bruder' (64 m, hängt an drei Strängen, die in Nacken und Schultern wachsen, Mund zugenäht, ganze Maske, darunter ein Gesicht)
export class Riese {
  constructor(art = 'omen') {
    this.art = art;
    this.gruppe = new T.Group(); this.name = null; this.zeit = 0; this.auf = 0; this.drehDelta = 0; this.beiTritt = null; this.beiStoss = null;
    this.arme = { L: { ziel: new T.Vector3(), soll: 0, ist: 0 }, R: { ziel: new T.Vector3(), soll: 0, ist: 0 } };
    this.blick = { ziel: new T.Vector3(), soll: 0, ist: 0, gier: 0, nick: 0 };
  }
  // lader: GLTFLoader. pfad: Adresse der GLB (Art des Riesen)
  async laden(lader, { pfad = new URL(`../modelle/riese/${this.art}.glb`, import.meta.url).href, groesse = 1 } = {}) {
    const glb = await lader.loadAsync(pfad), w = glb.scene;
    this.kraft = uniformArray([1, 1, 1, this.art === 'bruder' ? 1 : 0.6, 1], 'float'); this.netze = [];
    w.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry; for (const n of ['ton', 'zone', 'wunde']) if (g.attributes['_' + n]) { g.setAttribute(n, g.attributes['_' + n]); g.deleteAttribute('_' + n); }
      if (o.isSkinnedMesh && g.attributes.wunde) stoffOhneSchnitt(o);
      const n = o.material.name; o.material = n === 'glut' ? glutStoff(this.kraft, true, this.art === 'bruder' ? 3.5 : 2.5) : stoffFuer(n, this.art); o.frustumCulled = false; o.castShadow = n !== 'glut'; o.receiveShadow = true; this.netze.push(o);
    });
    w.scale.setScalar(groesse); this.groesse = groesse; this.gruppe.add(w); this.knoten = {}; w.traverse(o => { if (o.name) this.knoten[o.name] = o; });
    this.#knochenMerken(w); this.mischer = new T.AnimationMixer(w); this.clips = {}; for (const c of glb.animations) this.clips[c.name] = c;
    this.zonen = {}; this.anker = []; this.scherben = []; this.blindW = { L: 0, R: 0 };
    for (const s of ['L', 'R']) for (let i = 1; this.knoten[`Scherbe${i}${s}`]; i++) { const k = this.knoten[`Scherbe${i}${s}`]; this.scherben.push({ s, k, ort: k.position.clone(), p: new T.Vector3(), q: new T.Quaternion(), v: new T.Vector3(), achse: new T.Vector3(), w: 0, t: -1 }); }
    for (const [n, k] of Object.entries(this.knoten)) {
      if (n.startsWith('Zone_')) this.zonen[n.slice(5)] = this.#zoneBauen(n.slice(5), k);
      else if (n.startsWith('Anker_')) this.anker.push({ name: n.slice(6), knoten: k, p: new T.Vector3() });
    }
    if (this.art === 'bruder') this.bruder = { mund: false, kiefer: 0, lappen: 0, maske: null, haken: { L: null, R: null }, oben: { L: null, M: null, R: null } };
    this.wunden = new Wunden(this); this.spiele('Stehen', { blende: 0 }); this.bild(0); return this;
  }
  #zoneBauen(name, k) {
    const riese = this, e = k.userData, bis = new T.Vector3(...e.bis), nr = e.schwach ? GLUTNR[name] : undefined, a = new T.Vector3(), b = new T.Vector3(), m = new T.Vector3();
    return { name, knoten: k, r: e.radius * this.groesse, schwach: !!e.schwach, lage: nr === undefined ? 'aus' : 'an', get zustand() { return this.lage === 'an' && nr === 0 && riese.verhuellt ? 'aus' : this.lage; },
      get a() { return a.setFromMatrixPosition(k.matrixWorld); }, get b() { return b.copy(bis).applyMatrix4(k.matrixWorld); }, get p() { return m.copy(this.a).add(this.b).multiplyScalar(0.5); },   // Kapsel von a nach b, p = Mitte
      setzen(z) { this.lage = z; if (nr !== undefined) riese.kraft.array[nr] = STAERKE[z] ?? 1; if (name.startsWith('Maske_')) riese.#zerspringen(name.slice(6), z === 'zerschlagen'); } };
  }
  #knochenMerken(w) {
    let L = null; w.traverse(o => { if (o.isSkinnedMesh && !L) L = o.skeleton.bones; }); const n = L.length;
    this.knochen = L; this.wurzel = this.knoten.Becken; this.nach = L.map(k => nachlauf(k.name)); this.insassen = Object.assign(L.filter(k => k.name.startsWith('Insasse')), { t: 0, w: 0.6, o: null });
    const feld = () => ({ q: new Float32Array(n * 4), p: new Float32Array(3) }); this.soll = feld(); this.jetzt = feld(); this.davor = feld(); this.dtDavor = 1 / 60;
    this.rest = { t: 0, ende: 0, achse: new Float32Array(n * 3), K: new Float32Array(n * 6), dauer: new Float32Array(n), pr: new Float32Array(3), pk: new Float32Array(6), pd: 0 };
    this.#lesen(this.soll); this.#lesen(this.jetzt); this.#lesen(this.davor); this.wunsch = 0; this.#behangMerken(L); this.schwung = { gier: null, w: 0, x: 0, v: 0 }; this.gang = { x: 0, z: 0, v: 0, da: false };
  }
  // Hängende Wurzeln und Stoffstreifen: jedes Glied hat eine Richtung, die gefedert dem Lot folgt und dem Weg der Wurzel nachhängt
  #behangMerken(L) {
    this.behang = L.filter(k => k.userData.pendel).map(k => {
      const e = k.userData, erst = !k.parent.userData.pendel, b = this.knoten[e.gegen];
      return { k, l: e.pendel, erst, hoch: !!e.hoch, strang: e.hoch ? k.name.slice(7, 8) : '', spitze: !!e.hoch && k.name.endsWith('4'), frei: !!e.frei, unten: e.unten || 0, schleier: !!e.schleier, weg: e.weg ? new T.Vector3(e.weg[0], 0, e.weg[1]) : null, gegen: b ? [b, b.children.find(c => /^Unterschenkel/.test(c.name))] : null, dick: e.dick || 0, d: new T.Vector3(), v: new T.Vector3(), o: new T.Vector3(), q: new T.Quaternion(), neu: true };
    });
  }
  // Richtung r eines Glieds der Länge l ab Wurzel w: nicht in den Rumpf (weg), nicht in den Oberschenkel, nicht in den Boden
  #ausweichen(b, w, l, r, weg, boden) {
    if (weg) { const x = r.dot(weg); if (x < 0) r.addScaledVector(weg, -x); }
    if (b.gegen?.[1]) {
      v3.setFromMatrixPosition(b.gegen[0].matrixWorld); v4.setFromMatrixPosition(b.gegen[1].matrixWorld).sub(v3); v2.copy(w).addScaledVector(r, l).sub(v3); const t = klemm(v2.dot(v4) / v4.lengthSq(), 0, 1); v2.addScaledVector(v4, -t); const x = v2.length(), R = b.dick * this.groesse;
      if (x < R) { if (weg && v2.dot(weg) < 0) v2.addScaledVector(weg, -2 * v2.dot(weg)); r.addScaledVector(v2, (R - x) / Math.max(x, 0.01) / l); }
    }
    r.normalize(); const tief = (boden - w.y) / l; if (r.y < tief) { const y = klemm(tief, -1, 0.9), f = Math.sqrt(1 - y * y), h = Math.hypot(r.x, r.z); if (h > 1e-3) { r.x *= f / h; r.z *= f / h; } else { r.x = f; r.z = 0; } r.y = y; }
  }
  #pendeln(dt) {
    const m = this.groesse, grund = this.gruppe.position.y + 0.12 * m; dt = Math.min(dt, 1 / 24); let weg = null;
    for (const b of this.behang) {
      const k = b.k, l = b.l * m, boden = grund + b.unten * m; k.parent.getWorldQuaternion(q2); if (b.frei) q2.multiply(k.quaternion);      // frei: der Clip gibt die Richtung in der Welt vor (Laterne), sonst hängt das Glied am Elternknochen
      const ab = b.hoch && this.strangAb(b.strang), zieht = b.hoch && !ab, R = b.hoch ? OBEN : UNTEN; if (b.spitze) k.scale.setScalar(ab ? 1e-4 : 1);      // Strang: zieht zur Decke; ab hängt er im Lot, das Glied mit dem Knoten ist weg
      k.matrixWorld.multiplyMatrices(k.parent.matrixWorld, k.matrix.compose(k.position, q1.identity(), k.scale)); v1.setFromMatrixPosition(k.matrixWorld);
      if (b.erst) { weg = b.weg ? v5.copy(b.weg).applyQuaternion(q2) : null; if (weg && b.schleier) { weg.y *= 0.4; weg.normalize(); } }      // der Schleier fällt auch vom gesenkten Kopf nach unten
      const ruhe = v4.copy(UNTEN).applyQuaternion(q2), ziel = b.z ||= new T.Vector3(); ziel.set(0, -1, 0).addScaledVector(ruhe, weg ? 0.3 : 0.12); if (b.frei) ziel.copy(ruhe); else if (b.schleier) { ziel.addScaledVector(ruhe, -0.18); if (weg) ziel.addScaledVector(weg, this.auf * (b.erst ? 1.5 : 1.1)); }
      if (zieht) { const o = this.bruder?.oben[b.strang]; if (o) ziel.copy(o).sub(v1).normalize(); else ziel.copy(OBEN); }
      if (b.neu || b.o.distanceToSquared(v1) > 100 * m * m) { if (!zieht) this.#ausweichen(b, v1, l, ziel, weg, boden); b.d.copy(ziel); b.v.set(0, 0, 0); b.neu = true; }
      else if (dt > 0) {
        v2.copy(b.o).sub(v1).multiplyScalar(0.075 / (dt * m)); if (v2.lengthSq() > 1.7) v2.setLength(1.3); ziel.add(v2); if (zieht) ziel.normalize(); else this.#ausweichen(b, v1, l, ziel, weg, boden);
        const zug = (zieht ? 34 : 13) * m / l, zu = ziel.dot(b.d); v2.copy(ziel).addScaledVector(b.d, -zu); if (zu < 0) { if (v2.lengthSq() < 0.01) v2.add(weg || v3.set(b.d.z, 0, -b.d.x)); v2.normalize(); }      // steht es kopf, kippt es auch wirklich um
        b.v.addScaledVector(v2, zug * dt).multiplyScalar(Math.exp(-dt * 0.62 * Math.sqrt(zug))); if (b.v.lengthSq() > 49) b.v.setLength(7);
        b.d.addScaledVector(b.v, dt).normalize(); if (!zieht) this.#ausweichen(b, v1, l, b.d, weg, boden); b.v.addScaledVector(b.d, -b.v.dot(b.d)); if (weg && !zieht) { const x = b.v.dot(weg); if (x < 0 && b.d.dot(weg) < 0.02) b.v.addScaledVector(weg, -x); }
      }
      b.o.copy(v1);
      // Drehung dem Glied nachführen (kein Umschlagen, wenn der Arm nach oben zeigt), Verdrehung langsam zurück in die Ruhelage
      q3.copy(q2).invert(); v4.copy(b.d).applyQuaternion(q3); const nah = klemm(1 + v4.y * R.y * 1.4, 0, 1); q3.setFromUnitVectors(R, v4).premultiply(q2);
      if (b.neu) { b.q.copy(q3); b.neu = false; } else { v4.copy(R).applyQuaternion(b.q); b.q.premultiply(q1.setFromUnitVectors(v4, b.d)).slerp(q3, Math.min(1, dt * 3) * nah); }
      if (b.frei) k.parent.getWorldQuaternion(q2); k.quaternion.copy(q2).invert().multiply(b.q); k.updateMatrix(); k.matrixWorld.multiplyMatrices(k.parent.matrixWorld, k.matrix); if (b.spitze) for (const c of k.children) c.updateMatrixWorld(true);      // Knoten und Strangende sitzen am letzten Glied
    }
  }
  #lesen(h) { const L = this.knochen; for (let i = 0; i < L.length; i++) L[i].quaternion.toArray(h.q, i * 4); this.wurzel.position.toArray(h.p); }
  #setzen(h) { const L = this.knochen; for (let i = 0; i < L.length; i++) L[i].quaternion.fromArray(h.q, i * 4); this.wurzel.position.fromArray(h.p); }
  // Unterschied zwischen der gezeigten und der neuen Haltung festhalten, samt Tempo
  #restStarten(dauer) {
    const R = this.rest, z = this.soll, j = this.jetzt, d = this.davor, dt = this.dtDavor; R.t = 0; R.ende = 0;
    for (let i = 0; i < this.knochen.length; i++) {
      const o = i * 4; q3.fromArray(z.q, o).conjugate(); q1.fromArray(j.q, o).multiply(q3); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w);
      const s = Math.hypot(q1.x, q1.y, q1.z), x0 = 2 * Math.atan2(s, q1.w), ax = s > 1e-6 ? q1.x / s : 1, ay = s > 1e-6 ? q1.y / s : 0, az = s > 1e-6 ? q1.z / s : 0;
      q2.fromArray(d.q, o).multiply(q3); const xm = wendung(2 * Math.atan2(q2.x * ax + q2.y * ay + q2.z * az, q2.w));
      R.achse[i * 3] = ax; R.achse[i * 3 + 1] = ay; R.achse[i * 3 + 2] = az; R.dauer[i] = auslauf(x0, klemm((x0 - xm) / dt, -20, 0), Math.max(dauer * this.nach[i], x0 * 1.9 / SCHNELL), i * 6, R.K); R.ende = Math.max(R.ende, R.dauer[i]);
    }
    const x = j.p[0] - z.p[0], y = j.p[1] - z.p[1], w = j.p[2] - z.p[2], l = Math.hypot(x, y, w); R.pr[0] = l ? x / l : 0; R.pr[1] = l ? y / l : 0; R.pr[2] = l ? w / l : 0;
    const v = ((j.p[0] - d.p[0]) * R.pr[0] + (j.p[1] - d.p[1]) * R.pr[1] + (j.p[2] - d.p[2]) * R.pr[2]) / dt; R.pd = auslauf(l, klemm(v, -40, 0), dauer, 0, R.pk); R.ende = Math.max(R.ende, R.pd);
  }
  #restAnwenden(dt) {
    const R = this.rest, L = this.knochen; if (R.t >= R.ende) return; R.t += dt;
    for (let i = 0; i < L.length; i++) { const x = stelle(R.K, i * 6, R.t, R.dauer[i]); if (Math.abs(x) < 1e-5) continue; const s = Math.sin(x / 2); L[i].quaternion.premultiply(q1.set(R.achse[i * 3] * s, R.achse[i * 3 + 1] * s, R.achse[i * 3 + 2] * s, Math.cos(x / 2))); }
    const p = stelle(R.pk, 0, R.t, R.pd); this.wurzel.position.x += R.pr[0] * p; this.wurzel.position.y += R.pr[1] * p; this.wurzel.position.z += R.pr[2] * p;
  }
  // Maske am Hinterkopf (nur Prior): 'zerschlagen' lässt drei Stücke abspringen, jeder andere Zustand setzt sie wieder ein
  #zerspringen(s, ab) {
    for (const o of this.scherben) {
      if (o.s !== s || (ab && o.t >= 0)) continue; const k = o.k; if (!ab) { o.t = -1; k.position.copy(o.ort); k.quaternion.identity(); k.scale.setScalar(1); continue; }
      const m = this.groesse, z = Math.random; o.t = 0; o.p.setFromMatrixPosition(k.matrixWorld); k.getWorldQuaternion(o.q); v1.setFromMatrixPosition(this.knoten.Kopf.matrixWorld); o.v.copy(o.p).sub(v1).setY(0).normalize().multiplyScalar((2.2 + 2.6 * z()) * m); o.v.y = (0.6 + 2 * z()) * m;
      o.v.x += (z() - 0.5) * 2 * m; o.v.z += (z() - 0.5) * 2 * m; o.achse.set(z() - 0.5, z() - 0.5, z() - 0.5).normalize(); o.w = 1.2 + 2.2 * z();
    }
  }
  #scherbenBild(dt) {
    const boden = this.gruppe.position.y + 0.3 * this.groesse;
    for (const o of this.scherben) {
      if (o.t < 0) continue; const k = o.k; o.t += dt;
      if (o.p.y > boden) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); o.q.premultiply(q1.setFromAxisAngle(o.achse, o.w * dt)); if (o.p.y <= boden) { o.p.y = boden - 1e-3; o.t = Math.max(o.t, 5); } }
      k.parent.getWorldQuaternion(q2).invert(); k.position.copy(o.p); k.parent.worldToLocal(k.position); k.quaternion.copy(q2).multiply(o.q); k.scale.setScalar(klemm((9 - o.t) / 1.2, 1e-4, 1));      // liegt kurz am Boden und versinkt
    }
  }
  zone(n) { return this.zonen[n] || null; }
  k(n) { return this.knoten[n] || null; }
  punkt(n, ziel = new T.Vector3()) { const k = this.knoten[n]; return k ? ziel.setFromMatrixPosition(k.matrixWorld) : null; }
  daten(n) { const c = this.clips[n]; return c ? c.userData : null; }
  hat(n) { return !!this.clips[n]; }
  // Licht im leeren Kopf, 0 … 2
  kopflicht(k) { if (!this.bruder) this.kraft.array[3] = k; }
  // ---------- Der Bruder ----------
  strangAb(s) { return this.zonen['Strang_' + s]?.lage === 'zerschlagen'; }
  get ohneStraenge() { return !!this.bruder && this.strangAb('L') && this.strangAb('M') && this.strangAb('R'); }
  // Wohin der Strang zieht (Weltpunkt an der Decke), null: senkrecht nach oben
  strangOben(s, p) { this.bruder.oben[s] = p; }
  // Fäden heil oder zerrissen. Zerrissen steht der Kiefer immer etwas offen
  mundAuf(an) { this.bruder.mund = an; for (const n of 'OU') { this.knoten['Naht_' + n].scale.setScalar(an ? 1e-4 : 1); this.knoten['Fetzen_' + n].scale.setScalar(an ? 1 : 1e-4); } }
  // Maske rutscht vom Gesicht, fällt und bleibt links vor ihm liegen, neben der Stelle, auf die er am Ende fällt
  maskeAb(an) {
    const k = this.knoten.Maske, b = this.bruder; if (!an) { if (b.maske) k.position.copy(b.maske.ort); b.maske = null; return; } if (b.maske) return; const m = this.groesse, o = b.maske = { ort: k.position.clone(), p: new T.Vector3(), q: new T.Quaternion(), v: new T.Vector3(), t: 0, liegt: false };
    k.getWorldQuaternion(o.q); o.p.copy(MASKENMITTE).applyMatrix4(k.matrixWorld); o.v.set(0.85, 0, 0.6).applyQuaternion(this.gruppe.quaternion).multiplyScalar(m);
  }
  // Wurzelhaken fliegen lassen: p Weltpunkt, richtung Einheitsvektor, p null setzt ihn wieder ins Rohr
  hakenFlug(s, p, richtung) { const h = this.bruder.haken; h[s] = p ? { p: (h[s]?.p || new T.Vector3()).copy(p), r: (h[s]?.r || new T.Vector3()).copy(richtung) } : null; if (!p) this.knoten['Haken_' + s].position.copy(HAKENORT[s]); }
  #bruderBild(dt) {
    const B = this.bruder, a = this.aktion, d = a ? a.getClip().userData : {}, t = a ? a.time : 0, K = this.knoten; if (d.auf && t >= d.auf && !B.mund) this.mundAuf(true); if (d.maske && t >= d.maske && !B.maske) { this.gruppe.updateMatrixWorld(true); this.maskeAb(true); }
    STARR.value = d.starr ? klemm((t - d.starr) / 2.8, 0, 1) : 0; B.lappen += ((this.ohneStraenge ? 1 : 0) - B.lappen) * (1 - Math.exp(-dt * 2.5)); if (B.lappen > 0.01) for (const [s, v] of [['L', 1], ['R', -1]]) K['Lappen_' + s].quaternion.slerp(q1.setFromAxisAngle(OBEN, v * 1.92), B.lappen);
    B.kiefer += ((B.mund && !d.kiefer ? 1 : 0) - B.kiefer) * (1 - Math.exp(-dt * 6)); if (B.kiefer > 0.01) K.Kiefer.quaternion.multiply(q1.setFromAxisAngle(QUER, 0.22 * B.kiefer));
  }
  #maskeUndHaken(dt) {
    const B = this.bruder, m = this.groesse, o = B.maske;
    if (o) {
      const k = this.knoten.Maske, boden = this.gruppe.position.y + 0.42 * m; o.t += dt; if (!o.liegt) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y <= boden) { o.p.y = boden; o.liegt = true; } }
      v3.set(0, 0, 1).applyQuaternion(o.q); q3.setFromUnitVectors(v3, OBEN).multiply(o.q); o.q.slerp(q3, 1 - Math.exp(-dt * (o.liegt ? 5 : 1.1)));      // legt sich auf den Rücken, sieht nach oben
      k.parent.getWorldQuaternion(q2).invert(); k.quaternion.copy(q2).multiply(o.q); k.position.copy(v1.copy(MASKENMITTE).multiplyScalar(-m).applyQuaternion(o.q).add(o.p)); k.parent.worldToLocal(k.position);
    }
    for (const s of ['L', 'R']) { const h = B.haken[s], k = this.knoten['Haken_' + s]; if (!h) continue; k.position.copy(h.p); k.parent.worldToLocal(k.position); q3.setFromUnitVectors(HAKENRICHTUNG[s], h.r); k.parent.getWorldQuaternion(q2).invert(); k.quaternion.copy(q2).multiply(q3); }
  }

  // blende: Härte des Wechsels in s, 0 = sofort. Gerechnet wird mit der doppelten Zeit, am Rumpf endet er damit etwa zur Hälfte
  spiele(name, { tempo = 1, blende = 0.35, beiEnde = null, neu = false } = {}) {
    const c = this.clips[name]; if (!c) return null; if (this.bruder && name === 'Schlafen') { this.mundAuf(false); this.maskeAb(false); }
    const a = this.mischer.clipAction(c), alt = this.aktion, d = c.userData;
    if (alt === a && d.schleife && !neu) { a.timeScale = tempo; this.tempo = tempo; return a; }
    a.reset(); a.setLoop(d.schleife ? T.LoopRepeat : T.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = tempo; a.enabled = true; a.setEffectiveWeight(1).play(); if (alt && alt !== a) alt.stop();
    this.wunsch = alt && blende > 0 ? Math.max(0.28, blende * 2) : 0; if (!this.wunsch) { this.rest.t = this.rest.ende; for (const b of this.behang) b.neu = true; }
    this.aktion = a; this.tempo = tempo; this.name = name; this.ende = d.schleife ? null : beiEnde; this.vorher = 0; this.dreh = 0; return a;
  }
  // Handfläche der Seite zu einem Weltpunkt ziehen, gewicht 0 … 1 (0 lässt los). Wird weich nachgeführt
  zielArm(seite, p, gewicht = 1) { const a = this.arme[seite]; if (p) a.ziel.copy(p); a.soll = p ? gewicht : 0; }
  zielBlick(p, gewicht = 1) { if (p) this.blick.ziel.copy(p); this.blick.soll = p ? gewicht : 0; }

  bild(dt) {
    const a = this.aktion, d = a ? a.getClip().userData : null; this.drehDelta = 0;
    // Gehen folgt dem Weg, den das Spiel den Riesen schiebt: die Füße rutschen auch beim Anlaufen und Anhalten nicht
    const g = this.gang, o = this.gruppe.position; if (dt > 0) { const v = Math.hypot(o.x - g.x, o.z - g.z) / dt; g.v = g.da && v < 60 ? g.v + (v - g.v) * Math.min(1, dt * 12) : 0; g.x = o.x; g.z = o.z; g.da = true; }
    if (a && d.tempo && dt > 0) a.timeScale = g.v > 0.02 ? klemm(g.v / (d.tempo * this.groesse), 0.3, 2.4) : this.tempo;
    this.#setzen(this.soll); this.mischer.update(dt); this.#lesen(this.soll);      // der Mischer schreibt nur, was sich ändert; darum steht vorher wieder seine letzte Haltung
    if (this.wunsch) { this.#restStarten(this.wunsch); this.wunsch = 0; }
    this.#restAnwenden(dt); if (dt > 0) { const h = this.davor; this.davor = this.jetzt; this.jetzt = h; this.#lesen(h); this.dtDavor = dt; } else { this.#lesen(this.jetzt); this.#lesen(this.davor); }
    this.#blindBild(dt); if (this.bruder) this.#bruderBild(dt);
    this.#schwingen(dt); this.gruppe.updateMatrixWorld(true);
    if (a) {
      const t = a.time; this.zeit = t;
      const traf = m => this.vorher <= t ? m > this.vorher && m <= t : m > this.vorher || m <= t;
      if (dt > 0 && d.tritte && this.beiTritt) for (const m of d.tritte) if (traf(m)) this.beiTritt(m, this.name);
      if (dt > 0 && d.stoss && this.beiStoss && traf(d.stoss[0])) this.beiStoss(this.name);
      if (d.drehkurve) { const x = klemm(t * 10, 0, d.drehkurve.length - 1), i = Math.min(Math.floor(x), d.drehkurve.length - 2), k = (d.drehkurve[i] + (d.drehkurve[i + 1] - d.drehkurve[i]) * (x - i)) * d.drehung * Math.PI / 180; this.drehDelta = k - this.dreh; this.dreh = k; }   // so viel dreht sich gruppe.rotation.y in diesem Bild
      this.vorher = t;
      if (!d.schleife && t >= d.dauer - 0.001 && this.ende) { const f = this.ende; this.ende = null; f(); }
    }
    this.#blicken(dt); for (const s of ['L', 'R']) this.#greifen(s, dt);
    // Schleier der Kantorin, Hände des Priors, Haube der Amme: offen, solange der Clip es sagt. Nur dann liegt der Nacken frei
    const s = a && d.offen && a.time >= d.offen[0] && a.time <= d.offen[1] ? 1 : 0; this.auf += (s - this.auf) * (dt > 0 ? 1 - Math.exp(-dt * (s ? 4.5 : 2.6)) : 0);
    this.#pendeln(dt); this.#scherbenBild(dt); if (this.bruder) this.#maskeUndHaken(dt); if (this.insassen.length) this.#insassenBild(dt);
  }
  // Die Lebenden im Bauch der Amme: jeder für sich wiegt sich, schlägt gegen die Rippen, sieht sich um oder zittert. Schwankt der
  // Korb, werden sie unruhig. Ist sie tot, halten sie still. Die Knochen stehen in keinem Clip
  #insassenBild(dt) {
    const I = this.insassen, d = this.aktion?.getClip().userData, k = this.knoten.Korb; v1.setFromMatrixPosition(k.matrixWorld); I.o ||= v1.clone();
    const v = dt > 0 ? v1.distanceTo(I.o) / (dt * this.groesse) : 0, tot = d?.erloschen && this.zeit > d.erloschen; I.o.copy(v1);
    const soll = tot ? 0.12 : this.name === 'Schlafen' ? 0.45 : klemm(0.6 + v * 0.16 + (d?.haengt && this.zeit > d.haengt[0] && this.zeit < d.haengt[1] ? 0.5 : 0), 0, 1.7); I.w += (soll - I.w) * Math.min(1, dt * 1.6); I.t += dt * (0.65 + 0.5 * I.w);
    for (let i = 0; i < I.length; i++) {
      const p = i * 2.39996, t = I.t * (0.85 + 0.3 * ((i * 0.618) % 1)) + p * 3, w = I.w; let x = 0.05 * Math.sin(t * 0.9), y = 0.12 * Math.sin(t * 0.5 + p), z = 0.05 * Math.sin(t * 0.7 + p);
      switch (i % 5) {
        case 0: x += 0.15 * Math.sin(t * 1.9); break;                                                                        // wiegt sich
        case 1: x += 0.30 * Math.max(0, Math.sin(t * 2.6)) ** 6; break;                                                      // schlägt gegen die Rippen
        case 2: y += 0.55 * Math.sin(t * 0.8) * Math.abs(Math.sin(t * 0.8)); break;                                          // sieht sich um
        case 3: x += 0.10 + 0.025 * Math.sin(t * 21); z += 0.025 * Math.sin(t * 17); break;                                  // zittert
        default: { const s = Math.max(0, Math.sin(t * 0.9)) ** 14; x -= 0.22 * s; z += 0.20 * s * Math.sin(t * 9); }         // fährt hoch
      }
      I[i].quaternion.setFromEuler(eu.set(x * w, y * w, z * w));
    }
  }
  // Schleier (Kantorin), gefaltete Hände (Prior), Haube (Amme) oder die Stränge (Bruder) verdecken den Nacken
  get verhuellt() { return (this.art === 'weide' || this.art === 'prior' || this.art === 'amme' || (this.bruder && !this.ohneStraenge)) && this.auf < 0.35 && Math.max(this.blindW.L, this.blindW.R) < 0.6; }
  // Prior, beide hinteren Masken zerschlagen: je eine Hand hält das eigene Gesicht zu (Haltung aus dem Clip 'Blind', über jede andere
  // Bewegung gelegt), der Nacken liegt frei. Steht der Nacken auf 'aus' (nach einem Schnitt), falten sich die Hände wieder darüber
  #blindBild(dt) {
    const B = this.clips.Blind, z = this.zonen; if (!B) return; const n = this.name || '', a = this.aktion, d = a?.getClip().userData, blind = z.Maske_L.lage === 'zerschlagen' && z.Maske_R.lage === 'zerschlagen';
    this.blindSpur ||= B.tracks.filter(t => /^R/.test(t.name) && t.name.endsWith('.quaternion')).map(t => ({ k: this.knoten[t.name.split('.')[0]], s: t.name.split('.')[0].slice(-1), f: t.createInterpolant() }));
    const eigen = /^(Taumeln|Tod|Treffer|Auftritt|Schlafen)/.test(n), gesicht = n.startsWith('Gesicht_'), an = blind && !eigen && (gesicht ? a.time > d.offen[1] - 0.7 : z.Nacken.lage === 'an'), W = this.blindW;
    for (const s of ['L', 'R']) { const soll = an && n !== 'Hinten_' + s ? 1 : 0; W[s] += Math.sign(soll - W[s]) * Math.min(Math.abs(soll - W[s]), dt / 1.1); }
    if (W.L + W.R <= 0) return; this.blindT = ((this.blindT || 0) + dt) % B.duration;
    for (const b of this.blindSpur) { const w = W[b.s]; if (w > 0) b.k.quaternion.slerp(q1.fromArray(b.f.evaluate(this.blindT)), w * w * (3 - 2 * w)); }
  }
  // Dreht das Spiel den Riesen, kommt der Oberkörper hinterher und schwingt einmal nach
  #schwingen(dt) {
    const s = this.schwung, y = this.gruppe.rotation.y; if (s.gier === null || dt <= 0) { s.gier = y; return; }
    const w = klemm(wendung(y - s.gier) / dt, -1.2, 1.2); s.gier = y; if (this.aktion?.getClip().userData.drehkurve) s.w *= Math.exp(-dt * 4); else s.w += (w - s.w) * Math.min(1, dt * 5);
    const zug = -s.w * 0.42; s.v += ((zug - s.x) * 14 - s.v * 4.2) * dt; s.x += s.v * dt; if (Math.abs(s.x) < 1e-3) return;
    for (const [n, f] of [['Bauch', 0.35], ['Brust', 0.45], ['Hals', -0.35]]) { const k = this.knoten[n]; if (k) k.quaternion.premultiply(q1.setFromAxisAngle(v4.set(0, 1, 0), s.x * f)); }
  }
  // Knochen k so drehen, dass die Welt-Drehung q davor kommt
  #weltDrehen(k, q) { k.parent.getWorldQuaternion(q2); q3.copy(q2).invert().multiply(q).multiply(q2); k.quaternion.premultiply(q3); k.updateMatrixWorld(true); }
  #blicken(dt) {
    const b = this.blick; b.ist += (b.soll - b.ist) * (1 - Math.exp(-dt * 2.5));
    if (b.ist < 0.005) return;
    const kopf = this.knoten.Kopf, hals = this.knoten.Hals, laterne = this.knoten.Maske;
    if (laterne.userData.frei) {      // Der Küster hat keinen Kopf: die Laterne wendet sich dem Ziel zu
      v1.setFromMatrixPosition(laterne.matrixWorld); v2.copy(b.ziel).sub(v1); laterne.getWorldQuaternion(q1); v3.set(0, 0, 1).applyQuaternion(q1); const g = wendung(Math.atan2(v2.x, v2.z) - Math.atan2(v3.x, v3.z));
      b.gier += (klemm(g, -1.9, 1.9) - b.gier) * (1 - Math.exp(-dt * 2.2)); if (Math.hypot(v3.x, v3.z) > 0.3) this.#weltDrehen(laterne, q1.setFromAxisAngle(v4.set(0, 1, 0), b.gier * b.ist)); return;
    }
    v1.setFromMatrixPosition(kopf.matrixWorld); v2.copy(b.ziel).sub(v1); kopf.getWorldQuaternion(q1); v3.set(0, 0, 1).applyQuaternion(q1);
    let g = Math.atan2(v2.x, v2.z) - Math.atan2(v3.x, v3.z); g = Math.atan2(Math.sin(g), Math.cos(g));
    const n = Math.atan2(-v2.y, Math.hypot(v2.x, v2.z)) - Math.atan2(-v3.y, Math.hypot(v3.x, v3.z)), hinten = Math.abs(g) > 2.2, f = 1 - Math.exp(-dt * 3.2);
    b.gier += ((hinten ? 0 : klemm(g, -1.05, 1.05)) - b.gier) * f; b.nick += ((hinten ? 0 : klemm(n, -0.55, 0.6)) - b.nick) * f;
    for (const [k, w] of [[hals, 0.4], [kopf, 0.6]]) {
      q1.setFromAxisAngle(v4.set(0, 1, 0), b.gier * w * b.ist); this.#weltDrehen(k, q1);
      k.getWorldQuaternion(q2); v5.set(1, 0, 0).applyQuaternion(q2); v5.y = 0; v5.normalize(); q1.setFromAxisAngle(v5, b.nick * w * b.ist); this.#weltDrehen(k, q1);
    }
  }
  #greifen(s, dt) {
    const a = this.arme[s]; a.ist += klemm(a.soll - a.ist, -dt * 3.5, dt * 3.5);
    if (a.ist < 0.005) return;
    const o = this.knoten['Oberarm' + s], u = this.knoten['Unterarm' + s], h = this.knoten['Handflaeche_' + s], w = a.ist * a.ist * (3 - 2 * a.ist);
    v1.setFromMatrixPosition(o.matrixWorld); v2.setFromMatrixPosition(u.matrixWorld); v3.setFromMatrixPosition(h.matrixWorld);
    const l1 = v1.distanceTo(v2), l2 = v2.distanceTo(v3); v5.copy(a.ziel); v5.y += (h.userData.hoeher || 0) * this.groesse; v4.copy(v3).lerp(v5, w);
    const l = klemm(v4.distanceTo(v1), Math.abs(l1 - l2) + 0.5, (l1 + l2) * 0.995), alt = v1.distanceTo(v3);
    // Ellbogen: Winkel für die neue Entfernung, gedreht um die Achse der jetzigen Beuge
    const W = x => Math.acos(klemm((l1 * l1 + l2 * l2 - x * x) / (2 * l1 * l2), -1, 1));
    v5.copy(v1).sub(v2).cross(v3.sub(v2)); if (v5.lengthSq() < 1e-6) u.getWorldQuaternion(q1), v5.set(1, 0, 0).applyQuaternion(q1); v5.normalize();
    q1.setFromAxisAngle(v5, W(l) - W(alt)); this.#weltDrehen(u, q1);
    v3.setFromMatrixPosition(h.matrixWorld).sub(v1).normalize(); v2.copy(v4).sub(v1).normalize(); q1.setFromUnitVectors(v3, v2); this.#weltDrehen(o, q1);
  }
  ankerPunkte() { for (const a of this.anker) a.p.setFromMatrixPosition(a.knoten.matrixWorld); return this.anker; }
  entfernen() { this.mischer.stopAllAction(); this.gruppe.removeFromParent(); }
}

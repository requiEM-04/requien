// Requiem: Riese aus einem hohlen Baum. Lädt Modell und Bewegungen, mischt Clips, führt Arm und Blick nach, gibt Zonen und
// Anker als Weltpunkte heraus. Kennt weder Physik noch Kampf. Einheit Meter, Ursprung am Boden zwischen den Füßen, Blick +Z.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.1';
import { Stoff, WELT, dunst } from './stoffe.js?v=r0.1';
import { rindenDaten } from './rindenbild.js?v=r0.1';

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
  const r = texture(rindenKarte(), uv), rinde = step(art, 0.5).mul(kraft);
  // Mauerfugen für den Kapellenrest (Art 2)
  const q0 = seite.div(vec2(0.95, 0.46)), q = vec2(q0.x.add(mod(floor(q0.y), 2).mul(0.5)), q0.y), f = fract(q), a = fwidth(q0).mul(1.2);
  const fuge = max(float(1).sub(smoothstep(0.03, a.x.add(0.03), min(f.x, f.x.oneMinus()))), float(1).sub(smoothstep(0.06, a.y.add(0.06), min(f.y, f.y.oneMinus())))).mul(step(1.5, art)).mul(step(g.y, 0.7)).mul(clamp(float(0.35).div(a.y), 0, 1));
  const t = r.b.sub(0.5).mul(mix(0.12, 0.42, rinde)).add(1);
  return t.mul(mix(1, 0.52, max(r.r.mul(rinde).mul(0.85), fuge.mul(0.8)))).mul(r.g.mul(rinde).mul(0.24).add(1));
});
class RiesenStoff extends Stoff {
  constructor(rolle, kraft) { super({ rolle, ton: true, muster: null, dunst: false, beidseitig: true, riese: kraft }); }
  setupLightingModel() {
    const m = super.setupLightingModel(), fertig = m.finish.bind(m), kraft = this.o.riese;
    m.finish = b => { fertig(b); const aus = b.context.outgoingLight, c = aus.mul(zeichnung(float(kraft))).toVar();
      // Kantenlicht zum Mond hin, nur auf Rinde, Mauer und Maske (Moos und Blüten sind zu dünn dafür)
      const V = normalize(cameraPosition.sub(positionWorld)), r = float(1).sub(max(dot(normalWorld, V), 0)), art = varying(attribute('zone', 'float'));
      const rand = smoothstep(0.66, 0.70, r).mul(smoothstep(0.38, 0.5, dot(normalWorld, WELT.mond).mul(0.5).add(0.5))).mul(step(abs(art.sub(1)), 0.5).oneMinus()).mul(varying(attribute('ton', 'vec4')).g.mul(1.7).min(1));
      c.assign(mix(c, color(PALETTE.mond), rand.mul(0.55)));
      aus.assign(dunst(c, positionWorld)); };
    return m;
  }
}
// Glimmende Stellen: drei harte Stufen, je Zone eigene Kraft (Nacken, Knie_L, Knie_R, Licht im Kopf)
function glutStoff(kraft) {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide;
  m.colorNode = Fn(() => {
    const t = varying(attribute('ton', 'vec4')).x, z = varying(attribute('zone', 'float')), k = kraft.element(floor(z.add(0.5)).toInt());
    const kopf = step(2.5, z), a = mix(step(0.08, t).mul(0.55).add(step(0.38, t).mul(0.35)).add(step(0.72, t).mul(0.5)), step(0.12, t).mul(0.4).add(step(0.5, t).mul(0.7)), kopf);
    const puls = sin(WELT.zeit.mul(2.1).add(z.mul(2))).mul(0.14).add(0.86);
    const hell = color(PALETTE.schwach[0]).mul(a).mul(1.35).add(vec3(step(0.72, t).mul(0.35)));
    return vec4(dunst(mix(color(PALETTE.schwach[2]), hell, clamp(k, 0, 1)).mul(mix(1, puls.mul(max(k, 1)), clamp(k, 0, 1))), positionWorld), 1);
  })();
  m.opacityNode = null; m.maskNode = Fn(() => { const t = varying(attribute('ton', 'vec4')).x, z = varying(attribute('zone', 'float')); return z.lessThan(2.5).or(t.greaterThan(0.1)); })();
  return m;
}
const stoffe = {};
const stoffFuer = n => stoffe[n] || (stoffe[n] = n === 'maske' ? new RiesenStoff('maske', 0.12) : new RiesenStoff('rinde', 1));

const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion();
const GLUTNR = { Nacken: 0, Knie_L: 1, Knie_R: 2, Kopflicht: 3 }, STAERKE = { an: 1, aus: 0.16, zerschlagen: 0 };

// Arten: 'omen' (26 m), 'schmal' (11 m), 'vier' (9 m, auf allen vieren)
export class Riese {
  constructor(art = 'omen') {
    this.art = art;
    this.gruppe = new T.Group(); this.name = null; this.zeit = 0; this.drehDelta = 0; this.beiTritt = null; this.beiStoss = null;
    this.arme = { L: { ziel: new T.Vector3(), soll: 0, ist: 0 }, R: { ziel: new T.Vector3(), soll: 0, ist: 0 } };
    this.blick = { ziel: new T.Vector3(), soll: 0, ist: 0, gier: 0, nick: 0 };
  }
  // lader: GLTFLoader. pfad: Adresse der GLB (Art des Riesen)
  async laden(lader, { pfad = new URL(`../modelle/riese/${this.art}.glb`, import.meta.url).href, groesse = 1 } = {}) {
    const glb = await lader.loadAsync(pfad), w = glb.scene;
    this.kraft = uniformArray([1, 1, 1, 0.6], 'float'); this.netze = [];
    w.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry; for (const n of ['ton', 'zone']) if (g.attributes['_' + n]) { g.setAttribute(n, g.attributes['_' + n]); g.deleteAttribute('_' + n); }
      const n = o.material.name; o.material = n === 'glut' ? glutStoff(this.kraft) : stoffFuer(n); o.frustumCulled = false; o.castShadow = n !== 'glut'; o.receiveShadow = true; this.netze.push(o);
    });
    w.scale.setScalar(groesse); this.groesse = groesse; this.gruppe.add(w); this.knoten = {}; w.traverse(o => { if (o.name) this.knoten[o.name] = o; });
    this.mischer = new T.AnimationMixer(w); this.clips = {}; for (const c of glb.animations) this.clips[c.name] = c;
    this.zonen = {}; this.anker = [];
    for (const [n, k] of Object.entries(this.knoten)) {
      if (n.startsWith('Zone_')) this.zonen[n.slice(5)] = this.#zoneBauen(n.slice(5), k);
      else if (n.startsWith('Anker_')) this.anker.push({ name: n.slice(6), knoten: k, p: new T.Vector3() });
    }
    this.spiele('Stehen', { blende: 0 }); this.bild(0); return this;
  }
  #zoneBauen(name, k) {
    const riese = this, e = k.userData, bis = new T.Vector3(...e.bis), nr = e.schwach ? GLUTNR[name] : undefined, a = new T.Vector3(), b = new T.Vector3(), m = new T.Vector3();
    return { name, knoten: k, r: e.radius * this.groesse, schwach: !!e.schwach, zustand: nr === undefined ? 'aus' : 'an',
      get a() { return a.setFromMatrixPosition(k.matrixWorld); }, get b() { return b.copy(bis).applyMatrix4(k.matrixWorld); }, get p() { return m.copy(this.a).add(this.b).multiplyScalar(0.5); },   // Kapsel von a nach b, p = Mitte
      setzen(z) { this.zustand = z; if (nr !== undefined) riese.kraft.array[nr] = STAERKE[z] ?? 1; } };
  }
  zone(n) { return this.zonen[n] || null; }
  k(n) { return this.knoten[n] || null; }
  punkt(n, ziel = new T.Vector3()) { const k = this.knoten[n]; return k ? ziel.setFromMatrixPosition(k.matrixWorld) : null; }
  daten(n) { const c = this.clips[n]; return c ? c.userData : null; }
  hat(n) { return !!this.clips[n]; }
  // Licht im leeren Kopf, 0 … 2
  kopflicht(k) { this.kraft.array[3] = k; }

  spiele(name, { tempo = 1, blende = 0.35, beiEnde = null, neu = false } = {}) {
    const c = this.clips[name]; if (!c) return null;
    const a = this.mischer.clipAction(c), alt = this.aktion, d = c.userData;
    if (alt === a && d.schleife && !neu) { a.timeScale = tempo; return a; }
    a.reset(); a.setLoop(d.schleife ? T.LoopRepeat : T.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = tempo; a.enabled = true;
    if (alt && alt !== a && blende > 0) { a.play(); alt.crossFadeTo(a, blende, false); } else { if (alt && alt !== a) alt.stop(); a.setEffectiveWeight(1).play(); }
    this.aktion = a; this.name = name; this.ende = d.schleife ? null : beiEnde; this.vorher = 0; this.dreh = 0; return a;
  }
  // Handfläche der Seite zu einem Weltpunkt ziehen, gewicht 0 … 1 (0 lässt los). Wird weich nachgeführt
  zielArm(seite, p, gewicht = 1) { const a = this.arme[seite]; if (p) a.ziel.copy(p); a.soll = p ? gewicht : 0; }
  zielBlick(p, gewicht = 1) { if (p) this.blick.ziel.copy(p); this.blick.soll = p ? gewicht : 0; }

  bild(dt) {
    const a = this.aktion, d = a ? a.getClip().userData : null; this.drehDelta = 0;
    this.mischer.update(dt); this.gruppe.updateMatrixWorld(true);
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
  }
  // Knochen k so drehen, dass die Welt-Drehung q davor kommt
  #weltDrehen(k, q) { k.parent.getWorldQuaternion(q2); q3.copy(q2).invert().multiply(q).multiply(q2); k.quaternion.premultiply(q3); k.updateMatrixWorld(true); }
  #blicken(dt) {
    const b = this.blick; b.ist += (b.soll - b.ist) * (1 - Math.exp(-dt * 2.5));
    if (b.ist < 0.005) return;
    const kopf = this.knoten.Kopf, hals = this.knoten.Hals;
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
    const l1 = v1.distanceTo(v2), l2 = v2.distanceTo(v3); v4.copy(v3).lerp(a.ziel, w);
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

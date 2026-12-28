// Die Figur des Spielers: der Schnitter (modelle/figur/schnitter.glb) mit 46 eigenen Bewegungen.
// Regie-Blatt:
// - Der eine Moment: im Flug am Seil steht der Kapuzenzipfel waagrecht nach hinten, das Seilrad auf dem Rücken dreht und glüht.
// - Aufbau: jeder Zustand (Boden, Luft, Seil, Wand, Schiene, Slide, Kante) liefert genau eine Haltung. Beim Wechsel wird nicht
//   zwischen zwei Haltungen überblendet, sondern der Unterschied samt Restschwung klingt aus (wechsel()). Das bleibt weich und
//   verwäscht keine Posen.
// - Boden: Gehen, Laufen, Rennen, Vollsprint teilen sich einen Schritt-Takt; jeder Clip kennt sein Tempo (extras.tempo), die
//   Füße rutschen dadurch nicht. Luft: die Haltung hängt an der senkrechten Geschwindigkeit, nicht an der Zeit.
// - Danach: Füße am Hang (Zwei-Knochen-IK), Einfedern bei der Landung, Blick und Auge (kopf.js), zuletzt Zipfel, Mantelschöße und Schärpe (tuch.js).
// - Sicheln, Seilrad und Greifhaken bewegt klingen.js; das Seil beginnt am Werfer (seilPunkt).
// - Kein Salto (Wunsch Colini 15.12.), keine Seitenneigung in Kurven.
import * as T from 'drei';
import { freieStrecke } from './physik.js?v=r0.6';
import { Tuch } from './tuch.js?v=r0.6';
import { Kopf } from './kopf.js?v=r0.6';
import { PALETTE } from './farben.js?v=r0.6';
import { dunst } from './stoffe.js?v=r0.6';

const DATEI = new URL('../modelle/figur/schnitter.glb', import.meta.url).href;
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const weich = (x, a, b) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
const UNTEN = new T.Vector3(0, -1, 0), HOCH = new T.Vector3(0, 1, 0), QUER = new T.Vector3(1, 0, 0), EINS = new T.Quaternion();

const KOPF_HOEHE = 1.62;          // m: Kopfknochen bei Größe 1 (wie bisher)
const GANG = ['Walk', 'Run', 'Sprint', 'Sprint_Schnell'];
const TAKT_MAX = 2.95;            // Schrittzyklen je Sekunde: darüber trägt der Schwung, die Beine wirbeln nicht
const ROLLEN_AB = 16.5, HART_AB = 17;   // Fallgeschwindigkeit (m/s): Abrollen aus dem Lauf, harte Landung im Stand
const ABSPRUNG = 11.5, FALL = 13;       // m/s: senkrechtes Tempo beim Absprung und bei der Landung nach einem normalen Sprung
const OBEN = /^(Spine2|Chest|Neck|Head|Shoulder|UpperArm|LowerArm|Wrist|Index|Middle|Ring|Pinky|Thumb)/;

// ---------- Clip: gleichmäßig abgetastete Haltungen aller Knochen ----------
class Clip {
  constructor(c, index) {
    const nb = index.size, e = c.userData || {};
    let n = 1, zeiten = null; for (const s of c.tracks) if (s.times.length > n) { n = s.times.length; zeiten = s.times; }
    this.name = c.name; this.n = n; this.nb = nb; this.dauer = e.dauer || c.duration || 1e-3; this.fps = n > 1 ? (n - 1) / (zeiten[n - 1] - zeiten[0]) : 1;
    this.schleife = !!e.schleife; this.tempo = e.tempo || 0; this.extras = e;
    this.q = new Float32Array(n * nb * 4); this.p = new Float32Array(n * 3);
    for (let i = 0; i < n * nb; i++) this.q[i * 4 + 3] = 1;
    for (const s of c.tracks) {
      const punkt = s.name.lastIndexOf('.'), b = index.get(s.name.slice(0, punkt)), art = s.name.slice(punkt + 1), fest = s.times.length < n;
      if (b === undefined) continue;
      if (art === 'quaternion') for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) this.q[(i * nb + b) * 4 + k] = s.values[(fest ? 0 : i) * 4 + k];
      else if (art === 'position' && s.name.startsWith('Body.')) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) this.p[i * 3 + k] = s.values[(fest ? 0 : i) * 3 + k];
    }
  }
}
// ---------- Haltung: gewichtete Mischung aus Clips ----------
class Haltung {
  constructor(nb) { this.nb = nb; this.q = new Float32Array(nb * 4); this.p = new Float32Array(3); this.w = 0; }
  leeren() { this.q.fill(0); this.p.fill(0); this.w = 0; return this; }
  // Clip zur Zeit t (Sekunden) mit Gewicht w dazu; maske: Gewicht je Knochen
  dazu(c, t, w) {
    if (!c || w < 1e-4) return this;
    let f = c.schleife ? ((t % c.dauer) + c.dauer) % c.dauer : klemm(t, 0, c.dauer); f *= c.fps;
    const i0 = Math.min(Math.floor(f), c.n - 1), i1 = Math.min(i0 + 1, c.n - 1), u = f - i0, Q = c.q, a = i0 * c.nb * 4, b = i1 * c.nb * 4, q = this.q;
    for (let k = 0; k < this.nb * 4; k += 4) {
      const x = Q[a + k] + (Q[b + k] - Q[a + k]) * u, y = Q[a + k + 1] + (Q[b + k + 1] - Q[a + k + 1]) * u, z = Q[a + k + 2] + (Q[b + k + 2] - Q[a + k + 2]) * u, v = Q[a + k + 3] + (Q[b + k + 3] - Q[a + k + 3]) * u;
      const s = q[k] * x + q[k + 1] * y + q[k + 2] * z + q[k + 3] * v < 0 ? -w : w;
      q[k] += x * s; q[k + 1] += y * s; q[k + 2] += z * s; q[k + 3] += v * s;
    }
    for (let k = 0; k < 3; k++) this.p[k] += (c.p[i0 * 3 + k] + (c.p[i1 * 3 + k] - c.p[i0 * 3 + k]) * u) * w;
    this.w += w; return this;
  }
  fertig() {
    const q = this.q; for (let k = 0; k < this.nb * 4; k += 4) { const l = 1 / (Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1); q[k] *= l; q[k + 1] *= l; q[k + 2] *= l; q[k + 3] *= l; }
    if (this.w > 0) for (let k = 0; k < 3; k++) this.p[k] /= this.w; this.w = 1; return this;
  }
  // andere Haltung je Knochen hineinmischen (maske 0…1), z. B. nur der Wurfarm
  schicht(h, maske, w) {
    const q = this.q, r = h.q;
    for (let b = 0; b < this.nb; b++) {
      const m = maske[b] * w; if (m < 1e-3) continue; const k = b * 4, s = q[k] * r[k] + q[k + 1] * r[k + 1] + q[k + 2] * r[k + 2] + q[k + 3] * r[k + 3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) q[k + i] += (r[k + i] * s - q[k + i]) * m;
      const l = 1 / Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]); for (let i = 0; i < 4; i++) q[k + i] *= l;
    }
    return this;
  }
  von(h) { this.q.set(h.q); this.p.set(h.p); this.w = h.w; return this; }
}

export class Figur {
  // stoff(rolle, gesicht) → Material; umriss: { farbe, dicke } oder Funktion(geometrie) → Material, null = ohne
  async laden(loader, { groesse = 0.9, stoff = null, umriss = { farbe: '#14122B', dicke: 0.002, jeMeter: 0.0012 }, datei = DATEI } = {}) {
    const g = await loader.loadAsync(datei);
    return this.aufbauen(g.scene, g.animations, { groesse, stoff, umriss });
  }

  aufbauen(innen, animationen, { groesse = 0.9, stoff = null, umriss = null } = {}) {
    this.groesse = groesse; this.innen = innen; this.opt = { groesse, stoff, umriss };
    this.huelle = new T.Group();       // Lage und Blickrichtung (setzt start.js)
    this.neiger = new T.Group();       // Neigung: Seil, Schiene, Hang, Beschleunigung
    this.huelle.add(this.neiger); this.neiger.add(innen);
    this.namen = []; this.knochen = []; const index = this.index = new Map();
    innen.traverse(o => { if (o.isBone && !/^(Zipfel|Schoss|Band|Auge|Lid|Haken|Greifer|Sichel|Rad)/.test(o.name)) { index.set(o.name, this.knochen.length); this.namen.push(o.name); this.knochen.push(o); } });
    this.stoffe(stoff, umriss);
    innen.updateMatrixWorld(true);
    this.skala = KOPF_HOEHE * groesse / Math.max(0.1, innen.getObjectByName('Head').getWorldPosition(new T.Vector3()).y);
    this.breiteSetzen(1);
    // Clips
    const roh = animationen instanceof Map ? animationen : new Map(animationen.map(c => [c.name, new Clip(c, index)]));
    this.clips = roh;
    const nb = this.knochen.length;
    this.ziel = new Haltung(nb); this.neben = new Haltung(nb);
    this.jetzt = new Haltung(nb); this.davor = new Haltung(nb); this.dtDavor = 1 / 60; this.erstes = true;
    this.maskeArme = Float32Array.from(this.namen, n => OBEN.test(n) ? (/^Spine2/.test(n) ? 0.35 : /^Chest|^Neck|^Head/.test(n) ? 0.6 : 1) : 0);
    this.rest = { t: 1, dauer: 0, achse: new Float32Array(nb * 3), koef: new Float32Array(nb * 6), dauern: new Float32Array(nb), pr: new Float32Array(3), pk: new Float32Array(6), pd: 0 };
    // Zustand
    this.zustand = 'boden'; this.seitZustand = 0; this.phase = 0; this.v = 0; this.vHoch = 0; this.schub = 0; this.standZeit = 0; this.umschauBei = 9;
    this.einmal = null;                // einzelne Bewegung im Zustand: { c, t, rate, art }
    this.luft = { fuss: 'L', art: 'lauf', u: 0.5, fallZeit: 0 }; this.vy = 0; this.bodenNach = 0;
    this.rolle = null;                 // Szene: { c, t, danach }, siehe auftreten()
    this.seil = { t: 0, p: 0, wurf: 0 }; this.wandSeite = 'R'; this.kante = 0; this.loop = 0;
    this.delle = 0; this.delleV = 0;   // Einfedern (Modellmeter)
    this.ruck = 0;                     // kurzes Vorkippen, setzt start.js
    this.tritt = false;                // true in dem Bild, in dem ein Fuß aufsetzt (für Schritt-Töne)
    this.drehStand = { winkel: 0, w: 0, ruhe: 0, letzter: null, wirk: 0 };
    this.kopf = innen.getObjectByName('Head'); this.blickKopf = new Kopf(innen, this.huelle);
    this.beine = ['L', 'R'].map(s => ({ ober: this.k('UpperLeg' + s), unter: this.k('LowerLeg' + s), fuss: this.k('Foot' + s), versatz: 0, kipp: 0 }));
    this.ikW = 0;
    this.tuch = new Tuch(innen);
    this.merk = new Map();
    // Handfläche rechts: hier läuft das Seil durch
    { const a = this.k('WristR'); this.handR = a.position.clone().normalize().multiplyScalar(0.078); }
    this._a = new T.Vector3(); this._b = new T.Vector3(); this._c = new T.Vector3(); this._z = new T.Vector3(); this._n = new T.Vector3(); this._m = new T.Vector3(); this._v = new T.Vector3();
    this._q = new T.Quaternion(); this._q2 = new T.Quaternion(); this._q3 = new T.Quaternion(); this._qz = new T.Quaternion(); this._pz = new T.Vector3(); this._e = new T.Euler(0, 0, 0, 'YXZ');
    this.drehTab = {}; for (const n of ['Turn_L90', 'Turn_R90']) this.drehTab[n] = this.drehTabelle(this.clips.get(n));
    return this;
  }
  k(name) { return this.innen.getObjectByName(name); }
  hat(name) { return this.clips.has(name); }
  // Zweite Figur mit denselben Bewegungen: eigenes Skelett, Geometrie und Clips geteilt. zivil: ohne Seilrad, Werfer, Sicheln und
  // Maske (Leute in der Siedlung)
  klon({ zivil = false, ...opt } = {}) {
    const m = T.SkeletonUtils.clone(this.innen); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1);
    for (const o of [...m.children]) if (o.name === 'Umriss') m.remove(o);
    const f = new Figur().aufbauen(m, this.clips, { ...this.opt, ...opt });
    if (zivil) f.ruestung(false);
    return f;
  }
  // Seilrad, Werfer, Sicheln und Maske zeigen oder ablegen
  ruestung(an) {
    for (const o of this.netze) if (/^(eisen|holz|kupfer|seil|stahl|griff|maske)$/.test(o.userData.rolle)) o.visible = an;
    this.k('Rad').scale.setScalar(an ? 1 : 0.001);
  }

  // ---------- Material und Umriss ----------
  stoffe(stoff, umriss) {
    const netze = [], teile = [];
    this.innen.traverse(o => { if (o.isMesh && o.name !== 'Umriss') netze.push(o); });
    // gebackener Ton: Licht in den Falten, Schmutz, blanke Kanten (rgb 0,5 = unverändert, a = helle Kante). blut: x = getrocknetes Blut, y = rohes Fleisch (stoffe.js)
    for (const o of netze) { const a = o.geometry.attributes; if (a._ton) { o.geometry.setAttribute('ton', a._ton); o.geometry.deleteAttribute('_ton'); } if (a._blut) { o.geometry.setAttribute('blut', a._blut); o.geometry.deleteAttribute('_blut'); } }
    for (const o of netze) {
      const gesicht = o.name.startsWith('Gesicht'), rolle = o.name.replace(/^(Figur|Gesicht)_/, '').replace(/_\d+$/, '');
      const beidseitig = o.userData.beidseitig ??= o.material.side === T.DoubleSide, m = rolle === 'seil' ? this.seilStoff() : stoff?.(rolle, gesicht); if (m) { o.material = m; if (beidseitig) m.side = T.DoubleSide; }
      o.userData.rolle = rolle; o.castShadow = !gesicht; o.receiveShadow = true; o.frustumCulled = false;
      if (!gesicht) teile.push(o);
    }
    this.netze = netze;
    if (!umriss || !teile.length) return;
    // Umriss: ein einziges Netz aus allen Teilen, leicht aufgeblasen, nur Rückseiten, dunkle Schattenfarbe
    const geo = T.mergeGeometries ? T.mergeGeometries(teile.map(o => { const g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, o.geometry.attributes[a]); g.setIndex(o.geometry.index); return g; })) : null;
    if (!geo) return;
    let m = null;
    if (typeof umriss === 'function') m = umriss(geo);
    else if (T.TSL && T.MeshBasicNodeMaterial) { m = new T.MeshBasicNodeMaterial({ color: umriss.farbe, side: T.BackSide }); 
      // je weiter weg, desto dicker: der Strich bleibt auch hinter der Spielkamera etwa einen Bildpunkt breit
      const { positionLocal, normalLocal, cameraPosition, modelWorldMatrix, vec4, float } = T.TSL, weg = cameraPosition.distance(modelWorldMatrix.mul(vec4(0, 1, 0, 1)).xyz).min(14);
      m.positionNode = positionLocal.add(normalLocal.mul(float(umriss.dicke).add(weg.mul(umriss.jeMeter ?? 0.0012)))); }
    if (!m) return;
    const u = new T.SkinnedMesh(geo, m); u.name = 'Umriss'; u.castShadow = false; u.receiveShadow = false; u.frustumCulled = false;
    teile[0].parent.add(u); u.bind(teile[0].skeleton, teile[0].bindMatrix); this.umriss = u;
  }

  // Leuchtseil auf dem Rad und an den Armen: glimmt in Ruhe, glüht beim Werfen und Einholen (glut 0 … 1, setzt klingen.js)
  seilStoff() {
    const { Fn, color, mix, positionWorld, normalWorld, cameraPosition, uniform, vec4 } = T.TSL, o = PALETTE.orange; this.glut = uniform(0.2);
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
    m.colorNode = Fn(() => { const n = normalWorld.dot(cameraPosition.sub(positionWorld).normalize()).abs(), hell = this.glut.mul(0.45).add(n.mul(0.5)).clamp(0, 1); return vec4(dunst(mix(color(o[2]), mix(color(o[1]), color(o[0]), hell.mul(0.6)), hell.mul(0.8).add(0.2)).mul(this.glut.mul(0.35).add(0.80)), positionWorld), 1); })();
    return m;
  }

  // Breite gleich in x und z: eine ungleiche Skalierung würde die Glieder beim Drehen verzerren
  breiteSetzen(b) { this.innen.scale.set(this.skala * b, this.skala, this.skala * b); }
  // Weltlage eines Knochens oder Objekts
  punkt(name, ziel = new T.Vector3()) { let o = this.merk.get(name); if (o === undefined) this.merk.set(name, o = this.k(name) || null); return o ? o.getWorldPosition(ziel) : null; }
  // Hier beginnt das Seil: Handfläche der rechten Hand (auch schon beim Wurf)
  griffPunkt(ziel = new T.Vector3()) { return this.punkt('WristR', ziel) && this.k('WristR').localToWorld(ziel.copy(this.handR)); }
  // Hier verlässt das Seil den Werfer am Unterarm: seite 'L' oder 'R'
  seilPunkt(seite, ziel = new T.Vector3()) { return this.punkt('Haken' + seite, ziel); }
  // Ego-Sicht: Kopf, Maske, Kapuze und Zipfel verschwinden, sonst steckt die Kamera darin; Arme, Werfer, Sicheln und Mantel bleiben
  // (Kapuze, Kragen und Schärpe lägen vor dem Auge)
  ego(an) {
    this.egoAn = !!an; this.kopf.scale.setScalar(an ? 0.001 : 1); if (this.umriss) this.umriss.visible = !an;
    for (const o of this.netze) if (/^(kohle|rost)$/.test(o.userData.rolle)) o.visible = !an;
  }
  kopfZeigen(an) { this.ego(!an); }
  auge(v) { this.kopf.getWorldPosition(v); v.y += 0.09 * this.skala; return v; }
  // Nach einem Versetzen (zurück zum Start): Haltung und Stoff ohne Nachlauf
  zuruecksetzen() { this.erstes = true; this.tuch.zuruecksetzen(); this.blickKopf.zuruecksetzen(); this.delle = this.delleV = 0; this.einmal = null; }

  // ---------- Drehen im Stand ----------
  // Gier des Beckens über die Zeit des Dreh-Clips, ab der Stand-Haltung gemessen (0 … 90°)
  drehTabelle(c) {
    if (!c) return null;
    const b = this.index.get('Body'), g = []; let alt = 0, weg = 0, g0 = 0;
    for (let i = 0; i < c.n; i++) { const o = (i * c.nb + b) * 4, q = c.q, w = Math.atan2(2 * (q[o + 3] * q[o + 1] + q[o] * q[o + 2]), 1 - 2 * (q[o + 1] ** 2 + q[o] ** 2)); if (!i) g0 = alt = w; weg += winkel(w - alt); alt = w; g.push(Math.abs(weg)); }
    for (let i = 1; i < g.length; i++) g[i] = Math.max(g[i], g[i - 1] + 1e-5);
    return { g, c };
  }
  drehZeit(tab, w) { const { g, c } = tab; w = Math.min(Math.abs(w), g[g.length - 1]); for (let i = 1; i < g.length; i++) if (g[i] >= w) return (i - 1 + (w - g[i - 1]) / (g[i] - g[i - 1])) / c.fps; return c.dauer; }
  // Liefert die Gier für die Hülle. blick: Blickrichtung der Steuerung; steht: am Boden und kaum Tempo.
  // Kleine Drehungen nimmt die Hüfte, ab etwa 15° treten die Füße. Steht der Blick still, treten die Füße ihren Schritt zu Ende
  // (die Hülle dreht gegen, der Körper bleibt in Blickrichtung) oder gleiten zurück.
  blickFuer(dt, blick, steht) {
    const d = this.drehStand, VIERTEL = Math.PI / 2;
    const delta = d.letzter == null ? 0 : winkel(blick - d.letzter); d.letzter = this.blick = blick;
    if (steht && this.zustand === 'boden') {
      const max = 2 * VIERTEL / 0.53 * dt;
      d.winkel += klemm(delta, -max, max); d.ruhe = Math.abs(delta) > 0.0015 ? 0 : d.ruhe + dt;
      if (d.ruhe > 0.12) {
        if (Math.abs(d.winkel) >= 0.25) d.winkel += Math.sign(d.winkel) * Math.min(VIERTEL / 0.53 * dt, VIERTEL - Math.abs(d.winkel) + 1e-4);
        else d.w = Math.max(0, d.w - dt / 0.35);
      } else d.w = Math.max(d.w, Math.min(1, Math.abs(d.winkel) / 0.2, d.w + dt / 0.15));
      if (d.winkel >= VIERTEL) d.winkel -= VIERTEL;
      if (d.winkel <= -VIERTEL) d.winkel += VIERTEL;
    } else {
      d.ruhe = 0; d.w = Math.max(0, d.w - dt / 0.12);
      // Blick springt (Wandtritt, Doppelsprung zur Seite): die Hülle dreht sofort, der Körper dreht sich in Ruhe nach
      if (Math.abs(delta) > 0.3 && !this.erstes) { this.haltungDrehen(delta); this.blickSprung = true; }
    }
    if (d.w <= 0) d.winkel = 0;
    return blick - d.wirk * d.winkel;
  }
  // Beim Verlassen des Bodens mitten im Drehen: Hülle sofort in Blickrichtung, die alte Haltung entsprechend zurückdrehen
  drehAufloesen() {
    const d = this.drehStand, w = d.wirk * d.winkel; d.w = d.winkel = d.wirk = 0; if (Math.abs(w) < 1e-3) return;
    this.huelle.rotation.y += w; this.haltungDrehen(w);
  }
  // Die Hülle hat sich um w gedreht: letzte Haltungen gegendrehen, damit im Bild nichts springt
  haltungDrehen(w) {
    const c = Math.cos(-w), s = Math.sin(-w), b = this.index.get('Body') * 4; this._q.setFromAxisAngle(HOCH, -w);
    for (const h of [this.jetzt, this.davor]) { this._q2.fromArray(h.q, b).premultiply(this._q).toArray(h.q, b); const x = h.p[0], z = h.p[2]; h.p[0] = x * c + z * s; h.p[2] = -x * s + z * c; }
  }

  // ---------- Weicher Wechsel: der Unterschied zwischen alter und neuer Haltung klingt samt Restschwung aus ----------
  wechsel(dauer) { this.wunschRest = Math.max(this.wunschRest || 0, dauer); }
  restStarten(dauer) {
    const R = this.rest, neu = this.ziel, a = this._q, b = this._q2, c = this._q3; R.t = 0; R.dauer = dauer;
    const kurve = (x0, v0, t1, o, K) => {
      if (x0 < 1e-5) { K.fill(0, o, o + 6); return 0; }
      v0 = Math.min(0, v0); if (v0 < 0) t1 = Math.min(t1, -5 * x0 / v0);
      const t2 = t1 * t1, a0 = Math.max(0, (-8 * v0 * t1 - 20 * x0) / t2);      // nie über das Ziel hinaus
      K[o] = -(a0 * t2 + 6 * v0 * t1 + 12 * x0) / (2 * t2 * t2 * t1); K[o + 1] = (3 * a0 * t2 + 16 * v0 * t1 + 30 * x0) / (2 * t2 * t2); K[o + 2] = -(3 * a0 * t2 + 12 * v0 * t1 + 20 * x0) / (2 * t2 * t1); K[o + 3] = a0 / 2; K[o + 4] = v0; K[o + 5] = x0; return t1;
    };
    for (let i = 0; i < this.knochen.length; i++) {
      const o = i * 4; c.fromArray(neu.q, o).conjugate();
      a.fromArray(this.jetzt.q, o).multiply(c); if (a.w < 0) a.set(-a.x, -a.y, -a.z, -a.w);
      const s = Math.hypot(a.x, a.y, a.z), x0 = 2 * Math.atan2(s, a.w), ax = s > 1e-6 ? a.x / s : 1, ay = s > 1e-6 ? a.y / s : 0, az = s > 1e-6 ? a.z / s : 0;
      b.fromArray(this.davor.q, o).multiply(c); const xm = winkel(2 * Math.atan2(b.x * ax + b.y * ay + b.z * az, b.w));
      R.achse[i * 3] = ax; R.achse[i * 3 + 1] = ay; R.achse[i * 3 + 2] = az;
      R.dauern[i] = kurve(x0, klemm((x0 - xm) / this.dtDavor, -40, 0), dauer, i * 6, R.koef);
    }
    const dx = this.jetzt.p[0] - neu.p[0], dy = this.jetzt.p[1] - neu.p[1], dz = this.jetzt.p[2] - neu.p[2], l = Math.hypot(dx, dy, dz);
    R.pr[0] = l ? dx / l : 0; R.pr[1] = l ? dy / l : 0; R.pr[2] = l ? dz / l : 0;
    const vor = ((this.jetzt.p[0] - this.davor.p[0]) * R.pr[0] + (this.jetzt.p[1] - this.davor.p[1]) * R.pr[1] + (this.jetzt.p[2] - this.davor.p[2]) * R.pr[2]) / this.dtDavor;
    R.pd = kurve(l, klemm(vor, -4, 0), dauer, 0, R.pk);
  }
  restAnwenden(dt) {
    const R = this.rest; if (R.t >= R.dauer) return; R.t += dt; const h = this.ziel, a = this._q, b = this._q2, t = R.t;
    const wert = (K, o, t1) => t >= t1 ? 0 : ((((K[o] * t + K[o + 1]) * t + K[o + 2]) * t + K[o + 3]) * t + K[o + 4]) * t + K[o + 5];
    for (let i = 0; i < this.knochen.length; i++) {
      const x = wert(R.koef, i * 6, R.dauern[i]); if (Math.abs(x) < 1e-5) continue; const s = Math.sin(x / 2);
      a.set(R.achse[i * 3] * s, R.achse[i * 3 + 1] * s, R.achse[i * 3 + 2] * s, Math.cos(x / 2)); b.fromArray(h.q, i * 4).premultiply(a).toArray(h.q, i * 4);
    }
    const p = wert(R.pk, 0, R.pd); for (let k = 0; k < 3; k++) h.p[k] += R.pr[k] * p;
  }

  // ---------- Hauptschritt je Bild ----------
  // tempo: waagrechtes Tempo (m/s); vy: senkrechtes Tempo (m/s, + = hoch); amBoden; ereignis: 'sprung' | 'doppel' | 'landung' |
  // 'luftdash' | 'wandsprung' | …; fall: Aufpralltempo; rutscht (Slide oder Hang); wand: 'R' | 'L' | null (Seite der Wand);
  // gleiten (Schiene); haken: Ankerpunkt (Vector3) oder null; griff: Höhe des Seilpunkts über den Füßen (m);
  // klettert: { t, dauer, v0 } (steuerung.klettern) oder Anteil 0…1; rueck: Anteil rückwärts; grund: { welt, ohne, fuss } für die Füße;
  // wandNormale: { x, z } von der Wand weg (für 'wandsprung'); perfekt: im besten Moment vom Seil gelöst;
  // schau: { gier, nick } Blick relativ zur Figur (Bogenmaß), optional
  bild(dt, { tempo = 0, vy = null, amBoden = true, steigt = false, ereignis = null, fall = 0, grund = null, klettert = false, rueck = 0, rutscht = false, wand = null, gleiten = false, haken = null, griff = 1.55, schau = null, wandNormale = null, perfekt = false } = {}) {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.1);
    this.vyAlt = this.vy; this.vy = vy == null ? (amBoden ? 0 : steigt ? Math.max(0, this.vy - 20 * dt) || 6 : Math.min(-0.5, this.vy - 26 * dt)) : vy;
    const v = tempo / this.skala, vAlt = this.v; this.v += (v - this.v) * (1 - Math.exp(-dt * 16));
    this.schub += (klemm((this.v - vAlt) / dt, -60, 60) - this.schub) * (1 - Math.exp(-dt * 7));
    this.vHoch = Math.max(this.vHoch - dt * 26, v); this.seitZustand += dt; this.tritt = false; this.wunschRest = 0; this.wandNormale = wandNormale; this.perfekt = perfekt;
    if (this.blickSprung) { this.blickSprung = false; this.wechsel(0.2); }

    // Zustand bestimmen; kurze Luft ohne Sprung (Stufe, Kuppe) zählt noch als Boden
    const springt = ereignis === 'sprung' || ereignis === 'doppel' || ereignis === 'wandsprung' || ereignis === 'luftdash';
    this.bodenNach = amBoden ? 0.09 : springt ? 0 : Math.max(0, this.bodenNach - dt);
    const neu = this.rolle ? 'szene' : klettert !== false && klettert !== 0 ? 'kante' : haken ? 'seil' : gleiten ? 'schiene' : wand ? 'wand' : rutscht ? 'slide' : amBoden || (this.zustand === 'boden' && this.bodenNach > 0 && this.vy > -4) ? 'boden' : 'luft';
    if (this.rolleNeu) { this.rolleNeu = false; this.wechsel(this.rolleRest); }
    if (neu !== this.zustand) this.betreten(neu, { ereignis, fall, v, wand, klettert }); else if (neu === 'luft' && springt) this.abspringen(ereignis, v);
    if (neu === 'boden' && ereignis === 'landung' && this.seitZustand > 0) this.landen(fall, v);

    // Haltung des Zustands
    const h = this.ziel.leeren(); this['haltung_' + this.zustand](h, dt, { v, rueck, klettert, haken }); h.fertig();
    if (this.zustand === 'seil' && this.seil.wurf > 0) { const c = this.clips.get('Seil_Wurf'); this.neben.leeren().dazu(c, 0.05 + (0.15 - this.seil.wurf) * 1.25, 1).fertig(); h.schicht(this.neben, this.maskeArme, 1); }
    if (this.wunschRest > 0 && !this.erstes) this.restStarten(this.wunschRest); if (this.erstes) this.rest.t = this.rest.dauer = 0;
    this.restAnwenden(dt);
    this.davor.von(this.erstes ? h : this.jetzt); this.jetzt.von(h); this.dtDavor = dt;
    for (let i = 0; i < this.knochen.length; i++) this.knochen[i].quaternion.fromArray(h.q, i * 4);
    const koerper = this.knochen[this.index.get('Body')]; koerper.position.fromArray(h.p);

    this.neigen(dt, { v, haken, griff, tempo });
    this.federn(dt);
    this.blickKopf.bild(dt, { schau, zustand: this.zustand, einmal: this.einmal, v, vy: this.vy, haken, wand, delle: this.delle, schlag: ereignis === 'landung' ? fall : 0 });
    this.fuesse(dt, grund);
    this.tuch.bild(dt, { boden: this.zustand === 'szene' ? this.huelle.position.y : grund && (this.zustand === 'boden' || this.zustand === 'slide') ? grund.fuss.y : null });
    this.erstes = false;
  }

  // ---------- Szenen ----------
  // Bewegung für eine Szene, unabhängig von Boden, Tempo und Blick: 'Sarg_liegen' (Schleife), 'Sarg_auf' (geht in 'Sarg_sitzen' über),
  // 'Sarg_sitzen' (Schleife). null = zurück ins Spiel. dauer: so lange klingt die alte Haltung aus. Rückgabe: Länge der Bewegung (s)
  auftreten(name, { von = 0, dauer = 0.35, danach = name === 'Sarg_auf' ? 'Sarg_sitzen' : null } = {}) {
    const c = name && this.clips.get(name); this.rolle = c ? { c, t: von, danach } : null; this.rolleRest = dauer; this.rolleNeu = true;
    return c ? c.dauer : 0;
  }
  haltung_szene(h, dt) {
    const r = this.rolle; r.t += dt;
    if (!r.c.schleife && r.t >= r.c.dauer && r.danach) { r.t -= r.c.dauer; r.c = this.clips.get(r.danach) || r.c; r.danach = null; this.wechsel(0.3); }
    h.dazu(r.c, r.t, 1);
  }
  // ---------- Zustandswechsel ----------
  spiele(name, { von = 0, rate = 1, art = '' } = {}) { const c = this.clips.get(name); this.einmal = c ? { c, t: von, rate, art } : null; return this.einmal; }
  betreten(neu, { ereignis, fall, v, wand, klettert }) {
    const alt = this.zustand, v0Kante = this.vHoch; this.zustand = neu; this.seitZustand = 0; if (alt === 'boden' || neu !== 'boden') this.drehAufloesen();
    if (neu !== 'boden') this.einmal = null;
    if (neu === 'szene') return;
    if (neu === 'luft') {
      this.luft.fallZeit = 0;
      if (ereignis === 'sprung' || ereignis === 'doppel' || ereignis === 'luftdash' || ereignis === 'wandsprung') this.abspringen(ereignis, v, alt);
      else if (alt === 'seil') { this.spiele(this.perfekt ? 'Seil_Los_Weit' : 'Seil_Los', { rate: 1.1 }); this.luft.art = 'lauf'; this.luft.fuss = 'L'; this.luft.u = 0.36; this.wechsel(0.16); }
      else { this.luft.art = 'lauf'; if (alt === 'wand') this.luft.fuss = this.wandSeite; else this.luft.fuss = this.absprungFuss(); this.luft.u = this.luftZiel(); this.wechsel(0.24); }
    } else if (neu === 'boden') {
      if (alt === 'luft' || alt === 'seil' || alt === 'wand') this.landen(ereignis === 'landung' ? fall : Math.max(0, -(this.vyAlt || 0)), v);
      else if (alt === 'slide') { if (v > 2) { this.spiele('Slide_Ende', { rate: 1.15, art: 'slide' }); this.phase = 0.62; } this.wechsel(0.12); }
      else if (alt === 'kante') { this.phase = 0.62; this.wechsel(0.16); }
      else this.wechsel(0.2);
    } else if (neu === 'seil') { this.seil.t = 0; this.seil.p = 0; this.seil.wurf = alt === 'seil' ? 0 : 0.15; this.seil.aus = alt; this.wechsel(0.07); }
    else if (neu === 'wand') { this.wandSeite = wand; this.phase = wand === 'R' ? 0.0 : 0.5; this.wechsel(0.18); }
    else if (neu === 'schiene') { this.spiele('Schiene_Start'); this.wechsel(0.14); }
    else if (neu === 'slide') { this.spiele('Slide_Start', { von: alt === 'boden' ? 0.03 : 0.12, rate: 1.1 }); this.wechsel(alt === 'boden' ? 0.12 : 0.17); }
    else if (neu === 'kante') { this.kante = 0; this.kanteClip = this.clips.get((klettert?.v0 ?? v0Kante) > 5.5 ? 'Kante_Schwung' : 'Klettern'); this.wechsel(0.10); }
  }
  absprungFuss() { const p = this.phase % 1; return p < 0.5 ? 'L' : 'R'; }     // der Fuß, der zuletzt aufgesetzt hat, drückt ab
  abspringen(e, v, alt = 'luft') {
    const l = this.luft, andere = f => f === 'L' ? 'R' : 'L';
    if (e === 'doppel') { const s = l.fuss === 'L' ? 'R' : 'L'; this.spiele('Doppelsprung_' + s, { rate: 1.12 }); l.fuss = s; l.art = 'lauf'; this.wechsel(0.09); }
    else if (e === 'luftdash') { this.spiele('Luftdash'); l.fuss = 'R'; l.art = 'lauf'; this.wechsel(0.08); }
    else if (e === 'wandsprung') {
      // Wo steht die Wand? vorn: steil hinauf treten, hinten: lang abstoßen, seitlich: aus dem Wandlauf heraus
      const n = this.wandNormale, w = n ? winkel(Math.atan2(-n.x, -n.z) - this.blick) : null, vorn = w != null && Math.abs(w) < 0.96, hinten = w != null && Math.abs(w) > 2.0;
      const s = vorn || hinten ? (l.fuss === 'L' ? 'R' : 'L') : w != null ? (w > 0 ? 'L' : 'R') : this.wandSeite;
      this.spiele((vorn ? 'Wandtritt_Hoch_' : hinten ? 'Wandtritt_Weg_' : 'Wandsprung_') + s, { rate: 1.1, von: alt === 'wand' ? 0 : 0.03 }); l.fuss = s; l.art = 'lauf'; this.wechsel(0.08);
    }
    else {
      this.einmal = null; l.art = v > 2.2 || alt === 'slide' || alt === 'schiene' ? 'lauf' : 'stand'; l.fuss = alt === 'slide' ? 'R' : alt === 'schiene' ? 'L' : this.absprungFuss(); this.wechsel(alt === 'boden' ? 0.10 : 0.16);
    }
    l.u = this.luftZiel(); l.fallZeit = 0;
  }
  landen(fall, v) {
    if (this.einmal?.art === 'landung' && this.einmal.t < 0.2) return;
    this.einmal = null;
    if (v > 4.5 && fall > ROLLEN_AB) { this.spiele('Abrollen', { von: 0.02, rate: klemm(0.95 + (v - 8) * 0.02, 0.95, 1.2), art: 'rolle' }); this.phase = 0.86; this.wechsel(0.10); }
    else if (v > 1.8) { this.phase = this.luft.fuss === 'L' ? 0.5 : 0; this.delleV += klemm(fall * 0.55, 0, 7.5); this.wechsel(0.13); }
    else if (fall > HART_AB) { this.spiele('Landung_Hart', { art: 'landung' }); this.wechsel(0.07); }
    else if (fall > 2.5) { this.spiele('Landung', { von: 0.03, art: 'landung' }); this.einmal.w = klemm(0.25 + fall / 13, 0.3, 1); this.wechsel(0.08); }
    else this.wechsel(0.16);
  }

  // ---------- Haltungen ----------
  // einzelne Bewegung weiterlaufen lassen; true, solange sie die Haltung liefert
  einzeln(h, dt, w = 1) { const e = this.einmal; if (!e) return false; e.t += dt * e.rate; if (e.t >= e.c.dauer) { this.einmal = null; return false; } h.dazu(e.c, e.t, w); return true; }
  haltung_boden(h, dt, { v, rueck }) {
    const e = this.einmal;
    // Losgehen bricht Landung, Bremsen und Umschauen ab
    if (e && ((e.art === 'landung' || e.art === 'bremsen' || e.art === 'umschau') && v > 1.4 || e.art === 'slide' && v < 1)) { this.einmal = null; this.phase = 0.1; this.wechsel(0.18); }
    if (this.vHoch > 6.5 && v < 0.5 && !this.einmal && this.seitZustand > 0.1) { this.vHoch = 0; this.spiele('Bremsen', { art: 'bremsen' }); this.wechsel(0.12); }
    if (v > 0.6 || this.einmal || this.drehStand.w > 0) this.standZeit = 0; else this.standZeit += dt;
    if (this.standZeit > this.umschauBei) { this.standZeit = 0; this.umschauBei = 10 + Math.random() * 9; this.spiele('Idle_Umschau', { art: 'umschau' }); this.wechsel(0.35); }
    if (this.einmal) {
      const w = this.einmal.w ?? 1; const war = this.einmal.art;
      if (this.einzeln(h, dt, w)) { if (w < 1) h.dazu(this.clips.get('Idle'), this.loop, 1 - w); this.loop += dt; return; }
      if (war === 'rolle' || war === 'slide') this.wechsel(0.14);
    }
    this.gang(h, dt, this.v, rueck);
  }
  // Gehen bis Vollsprint im gemeinsamen Schritt; Takt aus Tempo und Schrittlänge
  gang(h, dt, v, rueck = 0) {
    const C = GANG.map(n => this.clips.get(n)), zurueck = this.clips.get('Walk_Back'); let w = [1, 0, 0, 0];
    if (v >= C[2].tempo) { const u = klemm((v - C[2].tempo) / (C[3].tempo - C[2].tempo)); w = [0, 0, 1 - u, u]; }
    else if (v >= C[1].tempo) { const u = (v - C[1].tempo) / (C[2].tempo - C[1].tempo); w = [0, 1 - u, u, 0]; }
    else { const u = weich(v, C[0].tempo * 1.15, C[1].tempo * 0.8); w = [1 - u, u, 0, 0]; }
    let schritt = 0; for (let i = 0; i < 4; i++) schritt += w[i] * C[i].tempo * C[i].dauer;
    const geht = weich(v, 0.15, 1.3), rw = klemm(rueck); if (rw > 0) schritt += (zurueck.tempo * zurueck.dauer - schritt) * rw;
    const takt = v < 0.1 ? 0 : Math.min(TAKT_MAX, Math.max(v / schritt, 0.62)), alt = this.phase;
    if (v < 0.1) this.phase = 0.08; else this.phase = (this.phase + takt * dt) % 1;
    this.tritt = geht > 0.4 && ((alt < 0.5) !== (this.phase < 0.5));
    this.loop += dt;
    const d = this.drehStand, dw = klemm(d.w), steht = 1 - geht, tab = d.winkel >= 0 ? this.drehTab.Turn_L90 : this.drehTab.Turn_R90;
    h.dazu(this.clips.get('Idle'), this.loop, steht * (1 - dw)); if (dw > 0 && tab) h.dazu(tab.c, this.drehZeit(tab, d.winkel), steht * dw); d.wirk = steht * dw;
    for (let i = 0; i < 4; i++) h.dazu(C[i], this.phase * C[i].dauer, geht * w[i] * (1 - rw)); h.dazu(zurueck, this.phase * zurueck.dauer, geht * rw);
  }
  luftZiel() { return this.vy > 0 ? 0.5 - 0.5 * Math.min(1, this.vy / ABSPRUNG) : 0.5 + 0.5 * Math.min(1, -this.vy / FALL); }
  haltung_luft(h, dt) {
    const l = this.luft, z = this.luftZiel(); l.u += (z - l.u) * (1 - Math.exp(-dt * 18)); this.loop += dt;
    if (this.einmal) { if (this.einzeln(h, dt)) return; this.wechsel(0.22); }
    const f = weich(-this.vy, 13.5, 20); l.fallZeit += dt;
    h.dazu(this.clips.get(l.art === 'stand' ? 'Luft_Stand' : 'Luft_Lauf_' + l.fuss), l.u, 1 - f).dazu(this.clips.get('Fallen'), l.fallZeit, f);
  }
  haltung_seil(h, dt, { v, haken }) {
    const s = this.seil; s.t += dt; this.loop += dt;
    if (s.wurf > 0) { s.wurf -= dt; if (s.wurf > 0) { if (s.aus === 'boden') this.gang(h, dt, this.v); else this.haltung_luft(h, dt); return; } s.wurf = 0; this.wechsel(0.24); }
    // Anker vor der Figur = Abschwung (Brust voran, Beine hinten), Anker hinter ihr = Aufschwung (Beine schwingen nach vorn hoch)
    const d = this._a.copy(haken).sub(this.huelle.position); const gier = this.huelle.rotation.y, vor = d.x * Math.sin(gier) + d.z * Math.cos(gier), hoch = Math.max(1, d.y - 1.5);
    const z = klemm(-Math.atan2(vor, hoch) * 1.5 + klemm(this.vy * 0.035, -0.25, 0.3), -1, 1); s.p += (z - s.p) * (1 - Math.exp(-dt * 6));
    const p = s.p; h.dazu(this.clips.get('Seil_Mitte'), this.loop, 1 - Math.abs(p)).dazu(this.clips.get(p > 0 ? 'Seil_Vor' : 'Seil_Zurueck'), this.loop, Math.abs(p));
  }
  haltung_wand(h, dt, { v }) {
    const c = this.clips.get('Wandlauf_' + this.wandSeite), alt = this.phase; this.phase = (this.phase + Math.min(TAKT_MAX, Math.max(1.4, v / (c.tempo * c.dauer))) * dt) % 1; this.tritt = (alt < 0.5) !== (this.phase < 0.5);
    h.dazu(c, this.phase * c.dauer, 1);
  }
  haltung_schiene(h, dt) { this.loop += dt; if (this.einmal) { if (this.einzeln(h, dt)) return; this.wechsel(0.15); } h.dazu(this.clips.get('Schiene'), this.loop, 1); }
  haltung_slide(h, dt) { this.loop += dt; if (this.einmal) { if (this.einzeln(h, dt)) return; this.wechsel(0.12); } h.dazu(this.clips.get('Slide_Loop'), this.loop, 1); }
  haltung_kante(h, dt, { klettert }) {
    const c = this.kanteClip; this.kante = klettert?.dauer ? klemm(klettert.t / klettert.dauer) : typeof klettert === 'number' ? klemm(klettert) : Math.min(1, this.kante + dt / 0.5);
    h.dazu(c, this.kante * c.dauer, 1);
  }

  // ---------- Neigung der ganzen Figur ----------
  neigen(dt, { v, haken, griff, tempo }) {
    const q = this._qz.identity(), p = this._pz.set(0, 0, 0); let rate = 9;
    this.ruck = Math.max(0, this.ruck - dt * 0.9);
    if (this.zustand === 'seil' && haken && this.seil.wurf <= 0) {
      // Körper hängt in Seilrichtung unter dem Griff
      const d = this._a.copy(haken).sub(this.huelle.position); d.y -= griff; d.applyQuaternion(this._q.copy(this.huelle.quaternion).invert()).normalize();
      if (d.y < 0.15) { d.y = 0.15; d.normalize(); }
      q.setFromUnitVectors(HOCH, d); const w = 2 * Math.acos(klemm(q.w, -1, 1)), soll = Math.min(w * 0.8, 0.95); if (w > 1e-3) q.slerpQuaternions(EINS, this._q.copy(q), soll / w);
      const g = this.clips.get('Seil_Mitte').extras.griff; this._b.fromArray(g).multiplyScalar(this.skala).applyQuaternion(q); p.set(0, griff, 0).sub(this._b); rate = 11;
    } else {
      let x = this.ruck * 0.4;
      if (this.zustand === 'schiene' || this.zustand === 'slide') x += klemm(-Math.atan2(this.vy, Math.max(2, tempo)), -0.7, 0.7) * (this.zustand === 'slide' ? 0.9 : 1);
      else if (this.zustand === 'boden' && !this.einmal) x += klemm(this.schub * 0.0022, -0.09, 0.10) + weich(v, 18, 32) * 0.10;
      q.setFromAxisAngle(QUER, x);
    }
    const a = this.erstes ? 1 : 1 - Math.exp(-dt * rate); this.neiger.quaternion.slerp(q, a); this.neiger.position.lerp(p, a);
  }
  // Landung federt in den Knien (Feder, kein fester Clip): läuft im Gang weiter
  federn(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.delleV += (-230 * this.delle - 25 * this.delleV) * h; this.delle += this.delleV * h; }
    this.delle = klemm(this.delle, 0, 0.24);
    if (this.delle > 0.002 && this.zustand === 'boden') { this._q.setFromAxisAngle(QUER, this.delle * 0.9); for (const b of ['Spine1', 'Spine2']) this.k(b).quaternion.multiply(this._q); this._q.setFromAxisAngle(QUER, -this.delle * 1.5); this.k('Neck').quaternion.multiply(this._q); }
  }
  // ---------- Füße ----------
  // Boden unter jedem Fuß abtasten: Körper um den tieferen Fuß absenken, höheren Fuß anheben, Sohle an die Schräge legen.
  // Das Einfedern läuft über dieselbe IK: Becken sinkt, Füße bleiben stehen.
  fuesse(dt, grund) {
    const an = this.zustand === 'boden' && !(this.einmal && this.einmal.art === 'rolle'); this.ikW += ((an ? 1 : 0) - this.ikW) * (1 - Math.exp(-dt * 12));
    const w = this.ikW; if (w < 0.02) { for (const b of this.beine) b.versatz = b.kipp = 0; return; }
    this.innen.updateMatrixWorld(true); const sk = this.skala, fy = grund ? grund.fuss.y : this.huelle.position.y, vor = this._v.set(Math.sin(this.huelle.rotation.y), 0, Math.cos(this.huelle.rotation.y));
    for (const b of this.beine) {
      let dy = 0, kipp = 0;
      if (grund?.welt) {
        const messen = weg => { const s = b.fuss.getWorldPosition(this._a).addScaledVector(vor, weg); s.y = fy + 0.55; const f = freieStrecke(grund.welt, s, UNTEN, 1.3, grund.ohne); return f >= 1.3 ? null : s.y - f - fy; };
        const h1 = messen(-0.03 * sk), h2 = messen(0.13 * sk);
        if (h1 != null) { dy = Math.abs(h1) < 0.02 ? 0 : klemm(h1, -0.4, 0.45); if (h2 != null && Math.abs(h2 - h1) < 0.14) kipp = klemm(Math.atan2(h2 - h1, 0.16 * sk), -0.6, 0.6); }
      }
      b.versatz += (dy - b.versatz) * (1 - Math.exp(-dt * 17)); b.kipp += (kipp - b.kipp) * (1 - Math.exp(-dt * 17));
    }
    const d = this.beine.map(b => b.versatz * w), senk = Math.min(0, d[0], d[1]) - this.delle * sk * w;
    if (Math.abs(senk) < 0.0015 && Math.abs(d[0]) < 0.0015 && Math.abs(d[1]) < 0.0015 && Math.abs(this.beine[0].kipp) + Math.abs(this.beine[1].kipp) < 0.01) return;
    const ziel = this.beine.map((b, i) => { const p = b.fuss.getWorldPosition(new T.Vector3()); const hoch = klemm((p.y - fy) / sk - 0.10, 0, 0.3) / 0.3; return { p: p.setY(p.y + d[i]), q: b.fuss.getWorldQuaternion(new T.Quaternion()), kipp: b.kipp * w * (1 - hoch) }; });
    this.k('Body').position.y += senk / sk; this.innen.updateMatrixWorld(true);
    this.beine.forEach((b, i) => {
      this.bein(b, ziel[i].p);
      // Sohle: Weltlage behalten und um die Schräge kippen
      const quer = this._n.set(vor.z, 0, -vor.x); this._q.setFromAxisAngle(quer, -ziel[i].kipp).multiply(ziel[i].q);
      b.fuss.quaternion.copy(b.unter.getWorldQuaternion(this._q2).invert()).multiply(this._q); b.fuss.updateMatrixWorld(true);
    });
  }
  // Zwei-Knochen-IK: Knöchel auf ziel, das Knie bleibt in seiner Ebene
  bein(b, ziel) {
    const H = this._a.setFromMatrixPosition(b.ober.matrixWorld), K = this._b.setFromMatrixPosition(b.unter.matrixWorld), F = this._c.setFromMatrixPosition(b.fuss.matrixWorld);
    const l1 = K.distanceTo(H), l2 = F.distanceTo(K), n = this._n.subVectors(ziel, H), weit = klemm(n.length(), Math.abs(l1 - l2) * 1.02, (l1 + l2) * 0.999); n.normalize();
    const m = this._m.subVectors(K, H); m.addScaledVector(n, -m.dot(n)); if (m.lengthSq() < 1e-8) m.set(Math.sin(this.huelle.rotation.y), 0, Math.cos(this.huelle.rotation.y)); m.normalize();
    const x = (l1 * l1 + weit * weit - l2 * l2) / (2 * weit), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const K2 = this._z.copy(H).addScaledVector(n, x).addScaledVector(m, y);
    this.dreheZu(b.ober, K.sub(H).normalize(), m.subVectors(K2, H).normalize()); b.ober.updateMatrixWorld(true);
    K.setFromMatrixPosition(b.unter.matrixWorld); F.setFromMatrixPosition(b.fuss.matrixWorld);
    this.dreheZu(b.unter, F.sub(K).normalize(), m.copy(H).addScaledVector(n, weit).sub(K).normalize()); b.unter.updateMatrixWorld(true);
  }
  dreheZu(k, von, nach) { const r = this._q.setFromUnitVectors(von, nach), w = k.getWorldQuaternion(this._q2).premultiply(r); k.quaternion.copy(k.parent.getWorldQuaternion(this._q3).invert()).multiply(w); }
}

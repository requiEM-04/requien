// Wurfhaken (M1): Ankerpunkte, Zielwahl mit Ziel-Ring, Einhaken und Loslassen, Seil und Stern-Blitz.
// Die Pendel-Physik steckt in steuerung.js (hakenSchritt); hier nur Wahl, Eingabe und Bild.
// Regie-Blatt:
// - Der eine Moment: Taste drücken, das Seil schnellt zum Anker, ein kurzer Stern blitzt dort auf (3 gezeichnete Bilder),
//   das Seil zieht spürbar heran, dann trägt der Schwung. Loslassen nimmt den ganzen Schwung mit.
// - Look (Stil-Blatt 5): Seil als gezeichnete Linie mit orangem Kern und dunklem Rand (farben.js), Anker in Signalorange,
//   Ziel-Ring rund in Signalorange über dem gewählten Anker. Keine weichen Verläufe.
// - Vorbereitung: der Ziel-Ring liegt schon auf dem Anker, bevor man drückt (man sieht, wohin es geht).
// - Blickführung: gewählt wird der Anker nahe der Bildmitte in Reichweite und mit freier Sicht.
// - Barrierefreiheit: Stern bei „Blitze gedämpft“ kleiner und blasser; Kamera-Neigung und Sichtfeld am Wackel-Regler (kamera.js).
import * as T from 'drei';
import { W } from './werte.js?v=v0.10';
import { GRIFF } from './steuerung.js?v=v0.10';
import { freieStrecke } from './physik.js?v=v0.10';
import { PALETTE } from './farben.js?v=v0.10';
import { RUHE } from './ruhe.js?v=v0.10';

const STERN_TAKT = 1 / 12, STERN_GROESSE = [0.7, 1.15, 0.8];   // 3 Bilder bei 12/s
const OBEN = new T.Vector3(0, 1, 0);

export class Haken {
  // anker: Liste von Vector3; ohne: Collider des Helden (für den Sichttest)
  constructor({ szene, kamera, welt, steuerung, ohne, anker }) {
    Object.assign(this, { szene, kamera, welt, steuerung, ohne });
    this.anker = anker;
    this.ziel = null;
    this.ereignis = null;            // 'einhaken' | 'loslassen' (je Schritt, für Ton und Kamera)
    // Seil: dunkler Rand und oranger Kern, je ein Zylinder der Höhe 1 (wird gestreckt)
    const zyl = new T.CylinderGeometry(1, 1, 1, 6, 1, true); zyl.translate(0, 0.5, 0);
    this.seil = new T.Group();
    this.seilRand = new T.Mesh(zyl, new T.MeshBasicMaterial({ color: PALETTE.orange[2] }));
    this.seilKern = new T.Mesh(zyl, new T.MeshBasicMaterial({ color: PALETTE.orange[0] }));
    this.seilRand.scale.set(0.045, 1, 0.045); this.seilKern.scale.set(0.022, 1, 0.022);
    this.seilRand.renderOrder = 1; this.seilKern.renderOrder = 2;
    this.seil.add(this.seilRand, this.seilKern); this.seil.visible = false;
    for (const m of [this.seilRand, this.seilKern]) m.frustumCulled = false;
    szene.add(this.seil);
    // Stern-Blitz beim Einhaken: flacher Vierstern zur Kamera gedreht, weißer Kern auf orangem Stern
    const stern = (r, innen) => {
      const s = new T.Shape();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? innen : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rr, Math.cos(a) * rr); }
      return new T.ShapeGeometry(s);
    };
    this.stern = new T.Group();
    const sAussen = new T.Mesh(stern(1, 0.22), new T.MeshBasicMaterial({ color: PALETTE.orange[1], transparent: true, depthTest: false }));
    const sKern = new T.Mesh(stern(0.55, 0.12), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthTest: false }));
    sKern.position.z = 0.01; sAussen.renderOrder = 5; sKern.renderOrder = 6;
    this.stern.add(sAussen, sKern); this.stern.visible = false;
    szene.add(this.stern);
    this.sternT = -1;
    // Ziel-Ring (Oberfläche): Kreis in Signalorange, folgt dem gewählten Anker
    this.ring = document.createElement('div');
    this.ring.id = 'zielring'; this.ring.setAttribute('aria-hidden', 'true'); this.ring.hidden = true;
    this.ring.style.setProperty('--signal', PALETTE.orange[1]);
    document.body.appendChild(this.ring);
    this._p = new T.Vector3(); this._d = new T.Vector3(); this._k = new T.Vector3(); this._s = new T.Vector3(); this._q = new T.Quaternion();
  }

  // Griffpunkt (über dem Kopf) aus dem Fußpunkt
  griff(ziel = this._p) { return ziel.copy(this.steuerung.fuss).setY(this.steuerung.fuss.y + GRIFF); }

  // Besten Anker wählen: in Reichweite, innerhalb des Winkels zur Blickrichtung der Kamera, mit freier Sicht
  waehlen() {
    const p = this.griff(), blick = this.kamera.getWorldDirection(this._k);
    const maxW = Math.cos(W.hakenWinkel * Math.PI / 180);
    let best = null, wert = Infinity;
    for (const a of this.anker) {
      const d = this._d.subVectors(a, p), l = d.length();
      if (l > W.hakenReichweite || l < 2 || a.y < p.y - 3) continue;
      d.divideScalar(l);
      // von der Kamera aus gesehen (Mitte des Bildes), nicht vom Helden aus
      const k = this._s.subVectors(a, this.kamera.position).normalize(), c = k.dot(blick);
      if (c < maxW) continue;
      const w = (1 - c) * 40 + l * 0.02;
      if (w >= wert) continue;
      if (freieStrecke(this.welt, p, d, l - 0.6, this.ohne) < l - 0.7) continue;
      best = a; wert = w;
    }
    return best;
  }

  // je Schritt (fester Takt), vor steuerung.bild: Eingabe auswerten (E oder rechte Maus halten; Leertaste löst mit Absprung)
  schritt(dt, e, spielt) {
    this.ereignis = null;
    const S = this.steuerung;
    const halten = spielt && (e.taste('KeyE') || e.taste('Maus2'));
    if (S.haken) {
      if (!spielt || !halten) { S.hakenLoesen(false); this.ereignis = 'loslassen'; }
      else if (e.neu('Space')) { S.hakenLoesen(true); this.ereignis = 'loslassen'; e.gedrueckt?.delete('Space'); }
      return;
    }
    if (!spielt) return;
    if ((e.neu('KeyE') || e.neu('Maus2')) && this.ziel) {
      S.einhaken(this.ziel);
      this.ereignis = 'einhaken';
      this.sternT = 0; this.sternBei = this.ziel;
    }
  }

  // je Bild: Ziel wählen und Ring setzen, Seil und Stern zeichnen; griffBild = Griffpunkt der Figur im Bild (zwischen den Schritten)
  bild(dt, griffBild, breite, hoehe, sichtbar = true) {
    const S = this.steuerung;
    this.ziel = S.haken ? null : this.waehlen();
    // Ring
    const r = this.ring;
    if (sichtbar && this.ziel && !S.haken) {
      const v = this._s.copy(this.ziel).project(this.kamera);
      if (v.z < 1) {
        r.hidden = false;
        r.style.transform = `translate(${((v.x + 1) / 2 * breite).toFixed(1)}px, ${((1 - v.y) / 2 * hoehe).toFixed(1)}px)`;
      } else r.hidden = true;
    } else r.hidden = true;
    // Seil vom Griffpunkt zum Anker
    if (S.haken) {
      const d = this._d.subVectors(S.haken.a, griffBild), l = d.length();
      this.seil.visible = l > 0.05;
      this.seil.position.copy(griffBild);
      this.seil.quaternion.setFromUnitVectors(OBEN, d.divideScalar(Math.max(1e-4, l)));
      this.seil.scale.set(1, l, 1);
    } else this.seil.visible = false;
    // Stern: 3 Bilder im 12er-Takt, zur Kamera gedreht
    if (this.sternT >= 0) {
      const i = Math.floor(this.sternT / STERN_TAKT);
      if (i >= STERN_GROESSE.length) { this.sternT = -1; this.stern.visible = false; }
      else {
        const g = STERN_GROESSE[i] * (RUHE.sanft ? 0.6 : 1);
        this.stern.visible = true;
        this.stern.position.copy(this.sternBei);
        this.stern.quaternion.copy(this.kamera.quaternion);
        this.stern.rotation.z += i * 0.35;
        this.stern.scale.setScalar(g);
        for (const m of this.stern.children) m.material.opacity = RUHE.sanft ? 0.6 : 1;
        this.sternT += dt;
      }
    }
  }
}

// Anker als Körper der Welt: oranges Achteck (Signalorange, Stil-Blatt) mit dunklem Fuß; nur Bild, ohne Collider
export function ankerBauen(gruppe, p) {
  const kopf = new T.Mesh(new T.OctahedronGeometry(0.42), new T.MeshStandardMaterial({ color: PALETTE.orange[1], emissive: PALETTE.orange[2], emissiveIntensity: 0.6, roughness: 0.6, flatShading: true }));
  kopf.position.copy(p); kopf.castShadow = true;
  gruppe.add(kopf);
  return kopf;
}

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
import { Seil } from './seil.js?v=v0.10';
import { glut } from './stoffe.js?v=v0.10';
import { RUHE } from './ruhe.js?v=v0.10';

const STERN_TAKT = 1 / 12, STERN_GROESSE = [0.7, 1.15, 0.8];   // 3 Bilder bei 12/s

export class Haken {
  // anker: Liste von Vector3; ohne: Collider des Helden (für den Sichttest)
  constructor({ szene, kamera, welt, steuerung, ohne, anker }) {
    Object.assign(this, { szene, kamera, welt, steuerung, ohne });
    this.anker = anker;
    this.ziel = null;
    this.ereignis = null;            // 'einhaken' | 'loslassen' (je Schritt, für Ton und Kamera)
    this.seil = new Seil(szene);
    // Aufschlag am Anker: Ring, der aufgeht, und acht Funken-Keile, alles zur Kamera gedreht (3 gezeichnete Bilder)
    const keile = (r0, r1, n, b, versatz) => {
      const g = new T.BufferGeometry(), p = [];
      for (let i = 0; i < n; i++) { const a = (i + versatz) / n * Math.PI * 2, l = i % 2 ? 0.7 : 1, c = Math.cos(a), s = Math.sin(a); p.push(c * r1 * l, s * r1 * l, 0, c * r0 - s * b, s * r0 + c * b, 0, c * r0 + s * b, s * r0 - c * b, 0); }
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g;
    };
    const leucht = (farbe, kraft) => { const m = glut(farbe, kraft, { dunstAn: false }); m.transparent = true; m.depthTest = false; m.side = T.DoubleSide; return m; };
    this.stern = new T.Group();
    const sRing = new T.Mesh(new T.RingGeometry(0.62, 0.72, 36), leucht(PALETTE.orange[1], 1.5)), sKeil = new T.Mesh(keile(0.5, 1.7, 8, 0.075, 0.25), leucht(PALETTE.orange[0], 1.9)), sKern = new T.Mesh(new T.CircleGeometry(0.34, 20), leucht('#FFFFFF', 1.4));
    sRing.renderOrder = 5; sKeil.renderOrder = 6; sKern.renderOrder = 7;
    this.stern.add(sRing, sKeil, sKern); this.stern.visible = false;
    szene.add(this.stern);
    // Zielglanz: der gewählte Anker pulst in der Welt (Ring um den Anker), zusätzlich zur Anzeige
    this.glanz = new T.Mesh(new T.RingGeometry(0.86, 0.95, 40), leucht(PALETTE.orange[0], 1.6)); this.glanz.visible = false; this.glanz.renderOrder = 5; szene.add(this.glanz);
    this.glanzT = 0; this.wunsch = 0;
    this.sternT = -1; this.sternLaeuft = false;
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
    // hängt man schon, wird der nächste Anker angezeigt (für die Kette), nicht der eigene
    const dran = this.steuerung.haken ? this.amAnker : null;
    for (const a of this.anker) {
      const d = this._d.subVectors(a, p), l = d.length();
      if (l > W.hakenReichweite || l < 2 || a.y < p.y - 3 || a === dran) continue;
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
    if (!spielt) { this.wunsch = 0; return; }
    // Kurz zu früh gedrückt zählt noch: kommt in 0,25 s ein Anker ins Ziel und die Taste ist noch unten, hakt es ein (v0.10)
    if (e.neu('KeyE') || e.neu('Maus2')) this.wunsch = 0.25; else this.wunsch = halten ? Math.max(0, this.wunsch - dt) : 0;
    if (this.wunsch > 0 && this.ziel) {
      this.wunsch = 0; this.amAnker = this.ziel;
      S.einhaken(this.ziel);
      this.ereignis = 'einhaken';
      this.sternT = -Math.min(0.12, this.griff().distanceTo(this.ziel) / 260); this.sternBei = this.ziel; this.sternLaeuft = true;   // Aufschlag, wenn die Spitze ankommt
      this.seil.werfen(this.ziel);
    }
  }

  // je Bild: Ziel wählen und Ring setzen, Seil und Stern zeichnen; griffBild = Griffpunkt der Figur im Bild (zwischen den Schritten)
  bild(dt, griffBild, breite, hoehe, sichtbar = true) {
    const S = this.steuerung;
    this.ziel = this.waehlen();
    // Ring in der Anzeige: voll beim freien Zielen, schmal für den nächsten Anker, solange man noch hängt
    const r = this.ring;
    let zeigen = false;
    if (sichtbar && this.ziel) {
      const v = this._s.copy(this.ziel).project(this.kamera);
      if (v.z < 1) {
        zeigen = true;
        r.style.transform = `translate(${((v.x + 1) / 2 * breite).toFixed(1)}px, ${((1 - v.y) / 2 * hoehe).toFixed(1)}px)`;
        if (r.classList.contains('naechster') !== !!S.haken) r.classList.toggle('naechster', !!S.haken);
      }
    }
    if (r.hidden === zeigen) r.hidden = !zeigen;
    // Zielglanz am Anker: zieht sich beim Wechsel zusammen, dann ruhiger Puls
    if (this.ziel && sichtbar) {
      if (this.glanzBei !== this.ziel) { this.glanzBei = this.ziel; this.glanzT = 0; }
      this.glanzT += dt;
      this.glanz.visible = true; this.glanz.position.copy(this.ziel); this.glanz.quaternion.copy(this.kamera.quaternion);
      const rein = Math.max(0, 1 - this.glanzT / 0.16), fern = Math.max(1, this.ziel.distanceTo(this.kamera.position) / 26);
      this.glanz.scale.setScalar((1 + rein * rein * 1.6 + Math.sin(this.glanzT * 5) * 0.05) * fern);
      this.glanz.material.opacity = S.haken ? 0.45 : 1;
    } else { this.glanz.visible = false; this.glanzBei = null; }
    // Seil
    if (!S.haken) this.seil.los();
    this.seil.bild(dt, griffBild, this.kamera, S.haken ? Math.hypot(S.v.x, S.vy, S.v.z) : 0);
    // Aufschlag: 3 Bilder im 12er-Takt, zur Kamera gedreht
    if (this.sternLaeuft) {
      if (this.sternT >= 0) {
        const i = Math.floor(this.sternT / STERN_TAKT);
        if (i >= STERN_GROESSE.length) { this.sternLaeuft = false; this.stern.visible = false; }
        else {
          const g = STERN_GROESSE[i] * (RUHE.sanft ? 0.6 : 1) * Math.max(1, this.sternBei.distanceTo(this.kamera.position) / 18);
          this.stern.visible = true; this.stern.position.copy(this.sternBei); this.stern.quaternion.copy(this.kamera.quaternion); this.stern.rotateZ(i * 0.35); this.stern.scale.setScalar(g);
          this.stern.children[2].visible = i === 0;
          for (const m of this.stern.children) m.material.opacity = (RUHE.sanft ? 0.55 : 1) * (i === 2 ? 0.6 : 1);
        }
      }
      this.sternT += dt;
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

// Sammelsachen (Stil-Blatt 4): schwebende eckige Lichtsplitter in Gold mit kreisendem Ring, von weitem durch einen schmalen
// Lichtstrahl nach oben sichtbar. Einsammeln im Vorbeilaufen, Zähler oben links, Fortschritt bleibt im Browser gespeichert
// (vaultline.sammel.<karte>). Beim Einsammeln: kurzer goldener Ring, der aufgeht (gezeichnet, 12 Bilder/s), und ein heller Ton.
import * as T from 'drei';
import { PALETTE, FARBEN } from './farben.js?v=v0.10';

const RADIUS = 1.5;     // Abstand Brustmitte → Splitter, ab dem er eingesammelt wird
const FPS = 12;

export class Sammeln {
  constructor(szene, punkte, { karte = 'viertel', anzeige = null } = {}) {
    this.punkte = punkte; this.schluessel = 'vaultline.sammel.' + karte; this.anzeige = anzeige;
    this.gruppe = new T.Group(); szene.add(this.gruppe);
    let gefunden = [];
    try { gefunden = JSON.parse(localStorage.getItem(this.schluessel) || '[]'); } catch (e) { /* ohne Speicher */ }
    this.gefunden = new Set(gefunden.filter(i => i >= 0 && i < punkte.length));
    const kernMat = new T.MeshBasicMaterial({ color: PALETTE.gold[1] });
    const lichtMat = new T.MeshBasicMaterial({ color: PALETTE.gold[0] });
    const ringMat = new T.MeshBasicMaterial({ color: PALETTE.gold[0], side: T.DoubleSide });
    const strahlMat = new T.MeshBasicMaterial({ color: PALETTE.gold[1], transparent: true, opacity: 0.13, depthWrite: false });
    const kernGeo = new T.OctahedronGeometry(0.34, 0); kernGeo.scale(1, 1.5, 1);
    const lichtGeo = new T.OctahedronGeometry(0.16, 0); lichtGeo.scale(1, 1.5, 1);
    const ringGeo = new T.RingGeometry(0.62, 0.7, 40);
    const strahlGeo = new T.CylinderGeometry(0.035, 0.035, 34, 6, 1, true); strahlGeo.translate(0, 17.6, 0);
    this.teile = punkte.map((p, i) => {
      const g = new T.Group(); g.position.copy(p);
      const kern = new T.Mesh(kernGeo, kernMat), licht = new T.Mesh(lichtGeo, lichtMat), ring = new T.Mesh(ringGeo, ringMat), strahl = new T.Mesh(strahlGeo, strahlMat);
      licht.position.set(0.12, 0.12, 0.2);
      g.add(kern, licht, ring, strahl);
      g.visible = !this.gefunden.has(i);
      this.gruppe.add(g);
      return { g, kern, ring, phase: i * 0.7 };
    });
    // Aufgehender Ring beim Einsammeln (drei Stufen, wie der Staubring)
    this.blitz = new T.Mesh(new T.RingGeometry(0.85, 1, 40), new T.MeshBasicMaterial({ color: FARBEN.gold.kern, transparent: true, side: T.DoubleSide, depthWrite: false }));
    this.blitz.visible = false; szene.add(this.blitz);
    this.blitzT = 9; this.t = 0; this.tStufe = 0;
    this._b = new T.Vector3();
    this.neu = -1;
    this.anzeigen();
  }
  get anzahl() { return this.gefunden.size; }
  anzeigen() {
    if (!this.anzeige) return;
    this.anzeige.querySelector('b').textContent = this.gefunden.size;
    this.anzeige.querySelector('span').textContent = '/ ' + this.punkte.length;
    this.anzeige.classList.toggle('alle', this.gefunden.size === this.punkte.length);
  }
  zuruecksetzen() {
    this.gefunden.clear();
    this.teile.forEach(t => { t.g.visible = true; });
    try { localStorage.removeItem(this.schluessel); } catch (e) { /* ohne Speicher */ }
    this.anzeigen();
  }
  // je Schritt: einsammeln (Brustmitte der Figur), gibt den Index zurück oder -1
  schritt(fuss) {
    this.neu = -1;
    const b = this._b.set(fuss.x, fuss.y + 0.9, fuss.z);
    for (let i = 0; i < this.teile.length; i++) {
      if (this.gefunden.has(i)) continue;
      if (b.distanceToSquared(this.punkte[i]) < RADIUS * RADIUS) {
        this.gefunden.add(i); this.teile[i].g.visible = false; this.neu = i;
        try { localStorage.setItem(this.schluessel, JSON.stringify([...this.gefunden])); } catch (e) { /* ohne Speicher */ }
        this.blitz.position.copy(this.punkte[i]); this.blitzT = 0; this.blitz.visible = true;
        this.anzeigen();
        this.anzeige?.classList.remove('neu'); void this.anzeige?.offsetWidth; this.anzeige?.classList.add('neu');
        return i;
      }
    }
    return -1;
  }
  // je Bild: Splitter drehen sich und schweben (gestuft mit 12 Bildern/s), Ring zur Kamera
  bild(dt, kamera, ruhig = false) {
    this.t += dt;
    const ts = Math.floor(this.t * FPS) / FPS;
    for (const t of this.teile) {
      if (!t.g.visible) continue;
      t.kern.rotation.y = ts * 1.6 + t.phase;
      t.kern.position.y = ruhig ? 0 : Math.sin(ts * 2 + t.phase) * 0.12;
      t.ring.quaternion.copy(kamera.quaternion);
      const s = 1 + (ruhig ? 0 : 0.08 * Math.sin(ts * 3 + t.phase));
      t.ring.scale.set(s, s, s);
    }
    if (this.blitz.visible) {
      this.blitzT += dt;
      const stufe = Math.min(3, Math.floor(this.blitzT / 0.08));
      if (stufe >= 3) this.blitz.visible = false;
      else { const s = 1 + stufe * 0.9; this.blitz.scale.set(s, s, s); this.blitz.material.opacity = 1 - stufe * 0.3; this.blitz.quaternion.copy(kamera.quaternion); }
    }
  }
}

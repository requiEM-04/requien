// Funkenspur beim Gleiten (M2, Stil-Blatt 5: „Funkenspur in Orange/Weiß an der Schiene“).
// Gezeichnet statt Standard-Partikel: kurze, spitze Keile mit weißem Kern und orangem Rand, die nach hinten und oben wegspritzen
// und in drei harten Stufen kürzer werden (12 Bilder/s). Farben aus farben.js. Kein Leuchten über das ganze Bild (keine Blitze).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.10';

const N = 48, TAKT = 1 / 12;

export class Funken {
  constructor(szene) {
    const keil = new T.BufferGeometry();
    keil.setAttribute('position', new T.Float32BufferAttribute([0, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 3));
    this.matRand = new T.MeshBasicMaterial({ color: PALETTE.orange[1], side: T.DoubleSide, depthWrite: false });
    this.matKern = new T.MeshBasicMaterial({ color: '#FFFFFF', side: T.DoubleSide, depthWrite: false });
    this.liste = [];
    this.halter = new T.Group();
    for (let i = 0; i < N; i++) {
      const g = new T.Group();
      const r = new T.Mesh(keil, this.matRand), k = new T.Mesh(keil, this.matKern);
      k.scale.set(0.45, 0.6, 1); k.position.z = 0.001; r.renderOrder = 3; k.renderOrder = 4;
      g.add(r, k); g.visible = false;
      this.halter.add(g);
      this.liste.push({ g, t: 9, d: 0.25, v: new T.Vector3(), l: 0.2 });
    }
    szene.add(this.halter);
    this.rest = 0; this.takt = 0; this.i = 0;
    this._q = new T.Quaternion(); this._a = new T.Vector3(0, 1, 0); this._d = new T.Vector3();
  }

  // an: gleitet gerade; p: Fußpunkt; r: Laufrichtung (normiert); tempo m/s; kamera für die Ausrichtung
  bild(dt, an, p, r, tempo, kamera) {
    if (an) {
      this.rest += dt * Math.min(60, 18 + tempo * 2.2);
      while (this.rest >= 1) {
        this.rest -= 1;
        const f = this.liste[this.i++ % N];
        f.t = 0; f.d = 0.18 + Math.random() * 0.14; f.l = 0.18 + Math.random() * 0.22;
        f.g.position.set(p.x + (Math.random() - 0.5) * 0.12, p.y + 0.02, p.z + (Math.random() - 0.5) * 0.12);
        const seit = (Math.random() - 0.5) * 3.5;
        f.v.set(-r.x * (2 + Math.random() * 3) - r.z * seit, 1.2 + Math.random() * 2.4, -r.z * (2 + Math.random() * 3) + r.x * seit);
        f.g.visible = true;
      }
    }
    // Lage jedes Bild, Form nur im 12er-Takt (gestuft wie gezeichnet)
    this.takt += dt;
    const stufe = this.takt >= TAKT; if (stufe) this.takt = 0;
    for (const f of this.liste) {
      if (f.t >= f.d) { f.g.visible = false; continue; }
      f.t += dt;
      f.v.y -= 9 * dt;
      f.g.position.addScaledVector(f.v, dt);
      if (stufe || f.t < dt * 1.5) {
        const u = Math.min(1, f.t / f.d), s = u < 0.34 ? 1 : u < 0.67 ? 0.65 : 0.35;
        // Keil zeigt in Flugrichtung, flach zur Kamera
        f.g.quaternion.copy(kamera.quaternion);
        const d = this._d.copy(f.v).normalize(), vx = d.dot(this._a.set(1, 0, 0).applyQuaternion(kamera.quaternion)), vy = d.dot(this._a.set(0, 1, 0).applyQuaternion(kamera.quaternion));
        f.g.rotateZ(Math.atan2(vy, vx) - Math.PI / 2);
        f.g.scale.set(0.05 * s, f.l * s, 1);
      }
    }
  }
}

// Mehr Effekte beim Rennen (v0.5, Wunsch 15.12.): alles gezeichnet, 12 Bilder/s, drei harte Deckkraft-Stufen.
// - Schritt-Staub: bei schnellem Lauf wirft jeder Schritt zwei, drei kleine Staub-Keile nach hinten-oben
// - Boden-Striche: ab 12 m/s ziehen kurze Windlinien flach über den Boden an der Figur vorbei (Weiß/Eisblau)
// - Tempo-Stoß: wer über 17 m/s kommt, bekommt einmal einen Ring und einen kleinen Sichtfeld-Stoß (start.js)
// Folgt dem Wackel-Regler (aus = keine Boden-Striche, weniger Staub).
import * as T from 'drei';
import { FARBEN } from './farben.js?v=v0.10';

const FPS = 12, POOL = 72;
const STUFEN = [0.7, 0.42, 0.18];   // Deckkraft je Stufe (hart, kein weicher Verlauf)

function keilBild() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(32, 2); g.lineTo(60, 40); g.lineTo(32, 62); g.lineTo(4, 40); g.closePath(); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export class Laufeffekte {
  constructor(szene, { staubFarbe = '#b9b4aa' } = {}) {
    const keil = keilBild();
    const mats = (farbe, map) => STUFEN.map(o => new T.MeshBasicMaterial({ color: farbe, map, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }));
    this.matStaub = mats(staubFarbe, keil);
    this.matStrich = mats(FARBEN.wind.rand, null);
    this.matKern = mats(FARBEN.wind.kern, null);
    const quad = new T.PlaneGeometry(1, 1);
    this.teile = [];
    for (let i = 0; i < POOL; i++) {
      const m = new T.Mesh(quad, this.matStaub[0]); m.visible = false; m.frustumCulled = false; m.renderOrder = 3;
      szene.add(m);
      this.teile.push({ m, an: false, t: 0, dauer: 0, art: '', v: new T.Vector3(), groesse: 1 });
    }
    this.zeit = 0; this.uhr = 0; this.strichUhr = 0;
    this.fussAlt = { FootL: 1, FootR: 1 };
    this._p = new T.Vector3(); this._q = new T.Quaternion();
  }
  frei() { return this.teile.find(t => !t.an) || this.teile.reduce((a, b) => (a.t / a.dauer > b.t / b.dauer ? a : b)); }
  staub(p, dir, tempo) {
    const n = tempo > 14 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const t = this.frei();
      t.an = true; t.art = 'staub'; t.t = 0; t.dauer = 0.32 + Math.random() * 0.12;
      t.groesse = 0.16 + Math.random() * 0.12 + tempo * 0.006;
      t.m.position.set(p.x + (Math.random() - 0.5) * 0.25, p.y + 0.06, p.z + (Math.random() - 0.5) * 0.25);
      const seit = (Math.random() - 0.5) * 2.2;
      t.v.set(-dir.x * (1.2 + tempo * 0.08) - dir.z * seit, 1.1 + Math.random() * 1.2, -dir.z * (1.2 + tempo * 0.08) + dir.x * seit);
      t.m.visible = true;
    }
  }
  strich(p, dir, tempo) {
    const t = this.frei();
    t.an = true; t.art = 'strich'; t.t = 0; t.dauer = 0.26;
    const seit = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 1.3), vor = 1.5 + Math.random() * 3;
    t.m.position.set(p.x + dir.x * vor - dir.z * seit, p.y + 0.03 + Math.random() * 0.5, p.z + dir.z * vor + dir.x * seit);
    t.v.set(-dir.x * tempo * 0.9, 0, -dir.z * tempo * 0.9);     // zieht an der Figur vorbei nach hinten
    t.groesse = 1.1 + tempo * 0.06;
    t.m.rotation.set(-Math.PI / 2, 0, -Math.atan2(dir.z, dir.x));
    t.kern = Math.random() < 0.35;
    t.m.visible = true;
  }
  // je Bild: held (Fußknochen), fuss, v (waagrecht), amBoden, kamera, wackelF (0 … 1)
  bild(dt, { held, fuss, v, amBoden, kamera, wackelF = 1 }) {
    this.zeit += dt;
    const tempo = Math.hypot(v.x, v.z), dir = tempo > 0.1 ? { x: v.x / tempo, z: v.z / tempo } : { x: 0, z: 1 };
    // Schritt erkennen: Fuß kommt unter 0,12 m über dem Boden an
    if (amBoden && tempo > 9) {
      for (const k of ['FootL', 'FootR']) {
        const p = held.punkt(k, this._p); if (!p) continue;
        const h = p.y - fuss.y;
        if (h < 0.12 && this.fussAlt[k] >= 0.12 && (wackelF > 0.2 || Math.random() < 0.5)) this.staub(p, dir, tempo);
        this.fussAlt[k] = h;
      }
    } else this.fussAlt.FootL = this.fussAlt.FootR = 1;
    // Boden-Striche: Rate wächst mit dem Tempo
    if (tempo > 12 && wackelF > 0) {
      this.strichUhr += dt * (tempo - 11) * 2.2 * wackelF;
      while (this.strichUhr > 1) { this.strichUhr -= 1; this.strich(fuss, dir, tempo); }
    } else this.strichUhr = 0;
    // Bewegen jeden Schritt, Aussehen gestuft (12 Bilder/s)
    const gestuft = Math.floor(this.zeit * FPS) !== Math.floor((this.zeit - dt) * FPS);
    for (const t of this.teile) {
      if (!t.an) continue;
      t.t += dt;
      const u = t.t / t.dauer;
      if (u >= 1) { t.an = false; t.m.visible = false; continue; }
      t.m.position.addScaledVector(t.v, dt);
      if (t.art === 'staub') t.v.y -= 6 * dt;
      if (!gestuft && t.t > dt) continue;
      const stufe = Math.min(2, Math.floor(u * 3));
      if (t.art === 'staub') {
        t.m.material = this.matStaub[stufe];
        const s = t.groesse * (1 + stufe * 0.45);
        t.m.scale.set(s, s, s);
        t.m.quaternion.copy(kamera.quaternion);
      } else {
        t.m.material = (t.kern ? this.matKern : this.matStrich)[stufe];
        t.m.scale.set(t.groesse * (1 - stufe * 0.25), 0.045, 1);
      }
    }
  }
}

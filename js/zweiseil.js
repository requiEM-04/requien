// Zwei Seile und Gas (Riesenwald): linke Taste wirft das linke Seil, rechte das rechte, beide zusammen ziehen wie eine Schleuder.
// Gleiche Schnittstelle wie Haken (haken.js), damit start.js, Finger, Controller und Anzeige nichts davon wissen müssen.
// - Zielen: das Fadenkreuz in der Bildmitte. Trifft es etwas in Reichweite, fliegen beide Seile genau dorthin (eine Handbreit
//   auseinander). Schaut man ins Freie, sucht sich jedes Seil auf seiner Seite den nächsten Halt; mit Fingern und Stick weiter außen.
// - Flug: jedes Seil zieht sich ein und wird nie wieder länger. Liegt der Halt hinter einem, löst es sich von selbst mit Schwung;
//   bleibt die Taste unten, greift es den nächsten. So trägt ein gehaltener Daumen durch den ganzen Wald.
// - Gas: Springen in der Luft tippen = Stoß (kurz unverwundbar), halten = Schub. Am Seil schiebt auch der Stick am Anschlag.
import * as T from 'drei';
import { W } from './werte.js?v=v0.17';
import { GRIFF } from './steuerung.js?v=v0.17';
import { freieStrecke } from './physik.js?v=v0.17';
import { Seil } from './seil.js?v=v0.17';

export const REICHWEITE = 64, HOECHST = 44;   // m, m/s
const EINZUG = 19, GEWICHT = 0.5, SCHUB = 27, SCHUB_LUFT = 25;   // m/s² Zug des Seils, Anteil der Schwerkraft am Seil, Gas am Seil und frei
const VERBRAUCH = 0.17, FUELLT = 0.3, STOSS = 0.15;             // Tank je Sekunde, je Stoß
const FAECHER = [6, 11, 17, 24, 32, 41, 50], NICKE = [7, 0, 17, -8];
const TASTEN = [['Maus0', 'SeilL', 'KeyQ'], ['Maus2', 'SeilR']];
const RAD = Math.PI / 180, HOCH = new T.Vector3(0, 1, 0);

// Eine Bewegung durch die Luft mit fertiger 3D-Geschwindigkeit: Kapsel schieben, Tempo nur an echten Wänden kürzen, Zustand der
// Steuerung nachführen. Gemeinsam für Seil und Hieb (kampf.js)
export function fliegen(S, vel, dt, blick = null) {
  const soll = { x: vel.x * dt, y: vel.y * dt, z: vel.z * dt }, m = S.kapsel.bewegen(soll, null, null, dt);
  for (const n of S.kapsel.waende) { const will = soll.x * n.x + soll.z * n.z, kam = m.x * n.x + m.z * n.z; if (will > -1e-5 || kam < will * 0.5) continue; const d = vel.x * n.x + vel.z * n.z; if (d < 0) { vel.x -= d * n.x; vel.z -= d * n.z; } }
  if (vel.y > 0 && m.y < soll.y * 0.5) vel.y = 0;
  const war = S.amBoden; S.amBoden = S.kapsel.amBoden && vel.y <= 0.5; if (S.amBoden) vel.y = Math.max(vel.y, -1);
  S.v.set(vel.x, 0, vel.z); S.vy = vel.y; S.traeger = null;
  if (!war && S.amBoden) { S.ereignis = 'landung'; S.fallTempo = -(S.vyVorher || 0); }
  S.vyVorher = S.vy; S.landeZeit = S.amBoden ? (war ? (S.landeZeit || 0) + dt : 0) : 9;
  if (dt > 0) S.tempoEcht += (Math.hypot(m.x, m.z) / dt - S.tempoEcht) * Math.min(1, dt * 24);
  const vh = Math.hypot(vel.x, vel.z), alt = S.blick;
  if (vh > 1 || blick != null) { let d = (blick ?? Math.atan2(vel.x, vel.z)) - alt; d = Math.atan2(Math.sin(d), Math.cos(d)); S.blick += Math.max(-10 * dt, Math.min(10 * dt, d * Math.min(1, dt * 9))); }
  S.dreh = dt > 0 ? (S.blick - alt) / dt : 0;
  return Math.hypot(vel.x, vel.y, vel.z);
}

// Um Stämme herumlenken, bevor man dagegenfliegt: das Tempo bleibt, nur die Richtung biegt sich. Mit dem Daumen trifft sonst jeder
// zweite Schwung einen Baum. v = Geschwindigkeit (wird geändert), p = Lage, frei = gewünschter Abstand zur Rinde
export function umlenken(v, p, staemme, dt, frei = 1.7) {
  const vh = Math.hypot(v.x, v.z); if (vh < 9 || !staemme) return;
  for (const b of staemme) {
    const x = b.x - p.x, z = b.z - p.z, ux = v.x / vh, uz = v.z / vh, vor = x * ux + z * uz, weit = vh * 0.7 + b.r; if (vor < -1 || vor > weit) continue;
    const quer = x * uz - z * ux, soll = b.r + frei, fehlt = soll - Math.abs(quer); if (fehlt <= 0) continue;
    const t = Math.max(0.09, (vor - Math.sqrt(Math.max(0, soll * soll - quer * quer)) * 0.55) / vh), a = Math.min(150, 2.2 * fehlt / (t * t)) * dt, s = quer > 0 ? -1 : 1;
    v.x += uz * s * a; v.z -= ux * s * a; const n = Math.hypot(v.x, v.z); v.x *= vh / n; v.z *= vh / n;
  }
}

export class Zweiseil {
  constructor({ szene, kamera, welt, steuerung, ohne }) {
    Object.assign(this, { szene, kamera, welt, S: steuerung, steuerung, ohne });
    this.anker = []; this.ziel = null; this.ereignis = null; this.hilfe = false;
    this.seiten = [-1, 1].map((s, i) => ({ s, i, seil: new Seil(szene), wahl: null, dran: null, sperre: 0, hand: new T.Vector3() }));
    this.gas = 1; this.schub = 0; this.gasAn = false; this.stoss = false; this.stossT = 0; this.leer = false;
    this.riese = null;                // kampf.js: strahl(a, r, max) → { t, knoten } am Körper des Riesen
    this.held = null; this.an = true;
    const el = this.el = document.createElement('div'); el.id = 'visier'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i class="m"></i><b class="l"></b><b class="r"></b>'; document.body.appendChild(el);
    this.marken = [...el.querySelectorAll('b')]; this.zustand = {};
    this._p = new T.Vector3(); this._d = new T.Vector3(); this._o = new T.Vector3(); this._q = new T.Vector3(); this._r = new T.Vector3(); this._h = new T.Vector3(); this._v = new T.Vector3(); this._w = new T.Vector3(); this._m = new T.Vector3();
    this.H = { a: new T.Vector3(), L: 10, t: 0, gespannt: true, doppel: true, schritt: (dt, e, wunsch) => this.flug(dt, e, wunsch) };
    this.seite = 0;
  }
  griff(z = this._p) { return z.copy(this.S.fuss).setY(this.S.fuss.y + GRIFF); }
  get haengt() { return this.seiten.some(q => q.dran); }

  // ---------- Zielen ----------
  // Strahl von der Kamera (ab Höhe der Figur) in Richtung d: erster Treffer in Reichweite oder null
  treffer(d, hilfe) {
    const k = this.kamera.position, p = this.griff(), vor = Math.max(0, this._q.subVectors(p, k).dot(d) + 0.6), o = this._o.copy(k).addScaledVector(d, vor), max = REICHWEITE;
    let t = freieStrecke(this.welt, o, d, max, this.ohne), knoten = null;
    const r = this.riese?.strahl(o, d, Math.min(t, max)); if (r) { t = r.t; knoten = r.knoten; }
    if (t >= max - 0.01) return null;
    const a = o.clone().addScaledVector(d, t);
    // Halt mit Hilfe: am Stamm höher greifen als man fliegt, sonst zieht es einen in den Boden
    if (hilfe && !knoten) { const l = Math.hypot(a.x - p.x, a.z - p.z); const h = Math.max(-0.35, Math.min(1, (38 - p.y) / 18)); a.y = Math.min(88, Math.max(a.y, p.y + (3 + l * 0.24) * h)); }   // weit oben greift er tiefer: man bleibt auf Kampfhöhe
    const l = a.distanceTo(p); if (l > REICHWEITE || l < (knoten ? 2 : 5)) return null;
    if (hilfe && !knoten) { const w = this._q.subVectors(a, p).divideScalar(l); if (freieStrecke(this.welt, p, w, l, this.ohne) < l - 2.5) return null; }
    return { a, knoten, lokal: knoten ? knoten.worldToLocal(a.clone()) : null };
  }
  waehlen(q) {
    const blick = this.kamera.getWorldDirection(this._d).clone(), quer = this._r.crossVectors(blick, HOCH).normalize().clone();
    const mitte = this.treffer(blick, this.hilfe);
    if (mitte && (mitte.a.y > 1 || !this.hilfe)) { mitte.direkt = true; mitte.a.addScaledVector(quer, q.s * 0.55); if (mitte.knoten) mitte.lokal = mitte.knoten.worldToLocal(mitte.a.clone()); return mitte; }
    const n = this.hilfe ? 7 : 5, gier = Math.atan2(blick.x, blick.z), nick = Math.asin(Math.max(-1, Math.min(1, blick.y)));
    for (let i = 0; i < n; i++) for (const k of NICKE) {
      const w = gier - q.s * FAECHER[i] * RAD, h = Math.max(-0.35, Math.min(1.35, Math.max(nick, -0.1) + k * RAD)), c = Math.cos(h), r = this.treffer(this._h.set(Math.sin(w) * c, Math.sin(h), Math.cos(w) * c), true);
      if (r && r.a.y > 2) return r;
    }
    return null;
  }

  // ---------- Werfen und Lösen ----------
  gedrueckt(e, i, neu = false) { return TASTEN[i].some(c => neu ? e.neu(c) : e.taste(c)); }
  werfen(q) {
    const S = this.S, w = q.wahl; if (!w) return false;
    const erstes = !this.haengt;
    if (erstes) { S.einhaken(w.a); const war = S.haken.L; this.H.t = 0; this.H.L = war; this.H.a.copy(w.a); S.haken = this.H; S.luftSprung = false; if (S.amBoden || S.vy < -2) S.vy = S.amBoden ? 8 : S.vy * 0.55; S.amBoden = false; }
    q.dran = { a: w.a.clone(), knoten: w.knoten, lokal: w.lokal, L: this.griff().distanceTo(w.a), t: 0 }; q.seil.werfen(q.dran.a); this.ereignis = 'einhaken'; return true;
  }
  loesen(q, schwung = true) {
    if (!q.dran) return; q.dran = null; q.seil.los();
    if (!this.haengt && this.S.haken === this.H) { if (schwung) { this.S.hakenLoesen(false); this.S.schwebe = 0.5; this.ereignis = 'loslassen'; } else this.S.haken = null; this.S.luftSprung = false; }
  }
  alleLoesen(schwung = false) { for (const q of this.seiten) { this.loesen(q, schwung); q.sperre = 0.35; } }

  // je Schritt, vor steuerung.bild
  schritt(dt, e, spielt) {
    this.ereignis = null; this.stoss = false; this.stossT = Math.max(0, this.stossT - dt);
    const S = this.S; if (!S.haken && this.haengt) for (const q of this.seiten) if (q.dran) { q.dran = null; q.seil.los(); }   // zurückgesetzt
    for (const q of this.seiten) {
      q.sperre = Math.max(0, q.sperre - dt); const halten = spielt && this.an && this.gedrueckt(e, q.i);
      if (q.dran) {
        const d = q.dran; d.t += dt; if (d.knoten) d.a.copy(d.lokal).applyMatrix4(d.knoten.matrixWorld);
        if (!halten) { this.loesen(q); continue; }
        // Der Halt liegt hinter einem: von selbst lösen, mit Schwung
        const r = this._q.subVectors(d.a, this.griff()), l = r.length(), v = this._v.set(S.v.x, S.vy, S.v.z), vl = v.length(); r.divideScalar(Math.max(0.01, l));
        if (d.t > 0.3 && vl > 9 && r.dot(v) / vl < -0.3 && r.y < 0.72) { this.loesen(q); q.sperre = 0.16; }
        else if (l > REICHWEITE * 1.35) this.loesen(q);
        continue;
      }
      if (!halten) { q.sperre = 0; q.warte = 0; continue; }
      if (this.gedrueckt(e, q.i, true)) { q.warte = 0.3; q.sperre = 0; }
      if (q.sperre <= 0 && q.wahl) this.werfen(q);
    }
    this.gasSchritt(dt, e, spielt && this.an);
    if (S.haken === this.H) { const a = this.H.a.set(0, 0, 0), n = this.seiten.filter(q => q.dran); for (const q of n) a.addScaledVector(q.dran.a, 1 / n.length); }
  }

  richtung(e, ziel, hoch) {
    const A = e.achse || { x: 0, y: 0 }, x = (e.taste('KeyD') ? 1 : 0) - (e.taste('KeyA') ? 1 : 0) + A.x, y = (e.taste('KeyW') ? 1 : 0) - (e.taste('KeyS') ? 1 : 0) + A.y, b = this.kamera.getWorldDirection(this._d), q = this._r.crossVectors(b, HOCH).normalize();
    ziel.copy(b); ziel.y = Math.max(-0.5, ziel.y); if (Math.abs(x) + Math.abs(y) > 0.2) ziel.multiplyScalar(y < -0.3 ? y : Math.max(0.15, y)).addScaledVector(q, x);
    ziel.y += hoch; return ziel.normalize();
  }
  gasSchritt(dt, e, spielt) {
    const S = this.S; this.gasAn = false;
    const luft = !S.amBoden && !S.klettern;
    if (S.amBoden) S.luftSprung = true; else if (!S.haken) S.luftSprung = false;
    if (spielt && luft && !(S.kojote > 0) && !(S.wandNah > 0 && !S.haken) && e.neu('Space')) {
      e.gedrueckt?.delete('Space');
      if (this.gas > STOSS * 0.9 && this.stossT <= 0) {
        const r = this.richtung(e, this._w, 0.32), v = this._v.set(S.v.x, S.vy, S.v.z), quer = v.dot(r); if (quer < 0) v.addScaledVector(r, -quer * 0.7); v.addScaledVector(r, 13);
        S.v.set(v.x, 0, v.z); S.vy = Math.max(v.y, S.haken ? v.y : 3); this.gas -= STOSS; this.stoss = true; this.stossR = r.clone(); this.stossT = 0.42; S.schwebe = 0.35; S.steigt = false;
      }
    }
    // gehalten = Schub; am Seil auch mit dem Stick am Anschlag (beide Daumen haben dann schon zu tun)
    const A = e.achse || { x: 0, y: 0 }, stick = this.hilfe && S.haken && Math.hypot(A.x, A.y) > 0.95;
    const will = spielt && luft && (e.taste('Space') || stick);
    if (this.gas <= 0.01) this.leer = true; else if (this.gas > 0.22) this.leer = false;
    if (will && !this.leer && !(S.kojote > 0)) {
      this.gasAn = true; this.gas = Math.max(0, this.gas - VERBRAUCH * dt);
      if (!S.haken) { const r = this.richtung(e, this._w, 0.12), v = Math.hypot(S.v.x, S.v.z); if (v < 36) { S.v.x += r.x * SCHUB_LUFT * dt; S.v.z += r.z * SCHUB_LUFT * dt; } S.vy = Math.min(Math.max(S.vy, 13), S.vy + (W.schwerkraft * 1.15 + r.y * 16) * dt); }
    } else this.gas = Math.min(1, this.gas + FUELLT * (S.amBoden ? 2.4 : 1) * dt);
    this.schub += ((this.gasAn ? 1 : 0) - this.schub) * Math.min(1, dt * 12);
  }

  // Flug am Seil (ersetzt das Pendel in steuerung.js, solange S.haken = this.H)
  flug(dt, e, wunsch) {
    const S = this.S, P = this.griff(new T.Vector3()), v = this._m.set(S.v.x, S.vy, S.v.z), da = this.seiten.filter(q => q.dran); this.H.t += dt;
    v.y -= W.schwerkraft * GEWICHT * dt;
    let nah = 1e9;
    for (const q of da) {
      const d = q.dran, r = this._q.subVectors(d.a, P), l = r.length(); r.divideScalar(Math.max(0.01, l)); nah = Math.min(nah, l);
      const zug = Math.min(1, d.t / 0.18) * Math.min(1, Math.max(0, (l - 3.5) / 9));
      v.addScaledVector(r, EINZUG * zug / Math.sqrt(da.length) * dt);
      // Länge: rollt sich auf und gibt nicht nach. Was nach außen zieht, geht in die Schwungrichtung
      d.L = Math.max(3.2, Math.min(d.L, l));
      const raus = -v.dot(r); if (l > d.L - 0.05 && raus > 0) { const t2 = v.lengthSq() - raus * raus, weg = raus * Math.min(1, dt * 16); v.addScaledVector(r, weg); if (t2 > 1) { const f = Math.min(1.05, Math.sqrt((t2 + 0.8 * (raus * raus - (raus - weg) ** 2)) / t2)), n = v.dot(r); v.addScaledVector(r, -n).multiplyScalar(f).addScaledVector(r, n); } if (l > d.L + 1.4) v.addScaledVector(r, (l - d.L - 1.4) * 6 * dt * 10); }
    }
    // Lenken quer zum Seil, Gas in Blickrichtung mit etwas Zug zum Halt
    if (wunsch.lengthSq() > 0.01) v.addScaledVector(this._w.copy(wunsch).setY(0), 11 * dt);
    if (this.gasAn) { const r = this.richtung(e, this._w, 0.05); if (da.length) r.multiplyScalar(0.72).addScaledVector(this._q.subVectors(this.H.a, P).normalize(), 0.42).normalize(); v.addScaledVector(r, SCHUB * dt); }
    // dicht am Halt an einer Wand: hängen bleiben statt zu zappeln
    if (nah < 5 && S.kapsel.waende.length) v.multiplyScalar(Math.exp(-dt * 5));
    const vl = v.length(); if (vl > HOECHST * 0.8) v.multiplyScalar(Math.max(0, 1 - (vl > HOECHST ? 1.6 : 0.35) * dt));
    umlenken(v, S.fuss, this.staemme, dt); this.H.gespannt = true; return fliegen(S, v, dt);
  }

  // ---------- Bild ----------
  bild(dt, griffBild, breite, hoehe, sichtbar = true) {
    const S = this.S, da = sichtbar && this.an;
    this.seite ^= 1; { const q = this.seiten[this.seite]; q.wahl = this.waehlen(q); if (!dt) { const p = this.seiten[this.seite ^ 1]; p.wahl = this.waehlen(p); } }
    this.ziel = this.seiten[0].wahl?.a || this.seiten[1].wahl?.a || null;
    for (const q of this.seiten) {
      const k = this.held?.k(q.i ? 'WristR' : 'WristL'); if (k) k.getWorldPosition(q.hand); else q.hand.copy(griffBild);
      if (q.dran) q.seil.a.copy(q.dran.a);
      q.seil.bild(dt, q.hand, this.kamera, S.haken ? Math.hypot(S.v.x, S.vy, S.v.z) : 0);
      const b = this.marken[q.i], v = q.wahl && this._q.copy(q.wahl.a).project(this.kamera), zeig = da && v && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      let x = q.s * 16, y = 0; if (zeig) { x = v.x * breite / 2; y = -v.y * hoehe / 2; if (q.wahl.direkt) { x = q.s * 13; y = 0; } }
      // weich wandern, damit die Marke nicht zwischen zwei Stämmen flackert
      q.mx = (q.mx ?? x) + (x - (q.mx ?? x)) * Math.min(1, dt * 20); q.my = (q.my ?? y) + (y - (q.my ?? y)) * Math.min(1, dt * 20);
      b.style.transform = `translate(${q.mx.toFixed(1)}px, ${q.my.toFixed(1)}px)`;
      const art = (zeig ? 'da' : '') + (q.dran ? ' dran' : '') + (zeig && q.wahl.knoten ? ' riese' : ''); if (this.zustand[q.i] !== art) { this.zustand[q.i] = art; b.className = (q.i ? 'r ' : 'l ') + art; }
    }
    if (this.zustand.an !== da) { this.zustand.an = da; this.el.classList.toggle('an', da); }
  }
}

// Zwei Seile und Gas (Riesenwald): linke Taste wirft das linke Seil, rechte das rechte, beide zusammen ziehen wie eine Schleuder.
// Gleiche Schnittstelle wie Haken (haken.js), damit start.js, Finger, Controller und Anzeige nichts davon wissen müssen.
// - Zielen mit der Maus: das Fadenkreuz. Trifft es etwas in Reichweite, fliegen beide Seile genau dorthin (eine Handbreit auseinander).
// - Zielen mit Fingern und Stick (und mit der Maus ins Freie): jedes Seil nimmt auf seiner Seite den Stamm, der am besten zur
//   gewünschten Flugrichtung passt (Blick plus Stick). Gewählt wird aus der Baumliste, nicht mit Suchstrahlen: das trifft immer.
//   Hinter einem Requiem und mit dem Stick darauf zu greifen die Haken in seinen Rücken, sonst in die Bäume, damit man ihn umkreist.
// - Flug: der Zug baut sich in einer Sekunde auf und lässt nach, je schneller man schon ist. Gelenkt wird die Flugrichtung selbst
//   (Stick oder Blick). Steht ein Halt quer zur gewünschten Richtung oder liegt er hinter einem, löst sich das Seil und greift neu.
// - Gas: Springen in der Luft tippen = Stoß (kurz unverwundbar), halten = Schub.
import * as T from 'drei';
import { W } from './werte.js?v=r0.2';
import { GRIFF } from './steuerung.js?v=r0.2';
import { freieStrecke } from './physik.js?v=r0.2';
import { Seil } from './seil.js?v=r0.2';
import { lenken, winkel } from './lenken.js?v=r0.2';

export const REICHWEITE = 95, HOECHST = 36;                        // m, m/s
const ZUG = 13.5, ZUG_TEMPO = 28, AUFBAU = 0.95, FLIEGT = 0.14;      // m/s² je Seil, darüber zieht es nicht weiter, s bis zum vollen Zug, s Flugzeit des Hakens
const GEWICHT = 0.45, SCHUB = 14, SCHUB_LUFT = 15, LENKEN = 2.3;   // Anteil der Schwerkraft am Seil, Gas am Seil und frei (m/s²), Lenken (rad/s)
const VERBRAUCH = 0.17, FUELLT = 0.3, STOSS = 0.15;                // Tank je Sekunde, je Stoß
const SEITE = 25, WEIT = 40;                                       // Grad neben dem Kurs und m, wo ein Halt am liebsten sitzt
const TASTEN = [['Maus0', 'SeilL', 'KeyQ', 'Seil'], ['Maus2', 'SeilR', 'Seil']];   // „Seil“ = der eine große Knopf auf dem Handy
const RAD = Math.PI / 180, HOCH = new T.Vector3(0, 1, 0);
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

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
export function umlenken(v, p, staemme, dt, frei = 2.6) {
  const vh = Math.hypot(v.x, v.z); if (vh < 9 || !staemme) return;
  for (const b of staemme) {
    if (p.y > b.h) continue;   // Türme haben eine Krone (h), Stämme nicht
    const x = b.x - p.x, z = b.z - p.z, ux = v.x / vh, uz = v.z / vh, vor = x * ux + z * uz, weit = vh * 0.95 + b.r; if (vor < -1 || vor > weit) continue;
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
    this.hoehe = 40; this.kampf = false; // kampf.js: gewünschte Flughöhe (m) und ob gerade gekämpft wird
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
  treffer(d) {
    const k = this.kamera.position, p = this.griff(), vor = Math.max(0, this._q.subVectors(p, k).dot(d) + 0.6), o = this._o.copy(k).addScaledVector(d, vor), max = REICHWEITE;
    let t = freieStrecke(this.welt, o, d, max, this.ohne), knoten = null;
    const r = this.riese?.strahl(o, d, Math.min(t, max)); if (r) { t = r.t; knoten = r.knoten; }
    if (t >= max - 0.01) return null;
    const a = o.clone().addScaledVector(d, t), l = a.distanceTo(p); if (l > REICHWEITE || l < (knoten ? 2 : 5)) return null;
    return { a, knoten, lokal: knoten ? knoten.worldToLocal(a.clone()) : null };
  }
  // Eingabe als Kurs: Blick plus Stick oder Tasten. stark = wie weit der Stick ausschlägt
  kurs(e) {
    const A = e?.achse || { x: 0, y: 0 }, t = c => e?.taste(c) ? 1 : 0, x = t('KeyD') - t('KeyA') + A.x, y = t('KeyW') - t('KeyS') + A.y, b = this.kamera.getWorldDirection(this._d), blick = Math.atan2(b.x, b.z), l = Math.hypot(x, y);
    return { w: l > 0.2 ? winkel(blick - Math.atan2(x, y)) : blick, stark: Math.min(1, l), blick, nick: Math.asin(klemm(b.y, -1, 1)) };
  }
  // Bester Stamm für eine Seite: nahe am Kurs, mittlere Entfernung, freie Bahn. Der bisherige behält einen Vorsprung, sonst springt die Marke
  stamm(q, K) {
    const p = this.griff(), liste = [];
    for (const b of this.staemme || []) {
      const x = b.x - p.x, z = b.z - p.z, l = Math.hypot(x, z) - b.r; if (l < 9 || l > REICHWEITE - 14 || p.y > b.h - 6) continue;
      const w = -winkel(Math.atan2(x, z) - K.w) * q.s / RAD; if (w < -3 || w > 82) continue;   // Grad zur eigenen Seite hin
      liste.push({ b, l, n: Math.abs(w - SEITE) / 22 + Math.abs(l - WEIT) / (l < WEIT ? 26 : 34) - (q.baum === b ? 0.4 : 0) });
    }
    liste.sort((a, b) => a.n - b.n);
    for (let i = 0; i < Math.min(4, liste.length); i++) {
      const { b, l } = liste[i], h = klemm(p.y + 5 + l * 0.2 + klemm((this.hoehe - p.y) * 0.32, -9, 10) + Math.max(0, Math.tan(klemm(K.nick, 0, 1))) * l * 0.45, 5, Math.min(96, (b.h ?? 200) - 3));
      // etwas zur Flugbahn hin am Stamm, nicht mitten drauf
      const kx = Math.sin(K.w), kz = Math.cos(K.w), qx = -kz * q.s, qz = kx * q.s, d = this._h.set(b.x - qx * b.r * 0.55 - p.x, h - p.y, b.z - qz * b.r * 0.55 - p.z), weit = d.length() + 2; d.divideScalar(weit - 2);
      const t = freieStrecke(this.welt, p, d, weit, this.ohne); if (t >= weit - 0.01) continue;
      const a = p.clone().addScaledVector(d, t); if (Math.hypot(a.x - b.x, a.z - b.z) > b.r * 1.45 + 0.8) continue;   // etwas anderes im Weg
      if (this.riese?.strahl(p, d, t)) continue;
      q.baum = b; return { a, knoten: null, lokal: null };
    }
    return null;
  }
  // Hinter dem Requiem und darauf zu: die Haken greifen links und rechts neben den Nacken
  ruecken(q, K) {
    const G = this.riese; if (!this.kampf || !G) return null; const n = G.zone?.('Nacken'); if (!n) return null; const p = this.griff(), x = n.p.x - p.x, z = n.p.z - p.z, l = Math.hypot(x, z);
    if (l > 72 || l < 3 || Math.abs(winkel(Math.atan2(x, z) - K.w)) > 0.65) return null;
    const vorn = (-x * Math.sin(G.gier) - z * Math.cos(G.gier)) / l; if (vorn > 0.12 && !G.kniet) return null;   // von vorn: lieber um ihn herum
    const m = G.mass || 1, d = this._h.copy(n.p).add(this._q.set(-z / l, 0, x / l).multiplyScalar(q.s * 1.5 * m)).sub(p), weit = d.length() + 4; d.normalize();
    const r = G.strahl(p, d, weit) || G.strahl(p, d.copy(n.p).sub(p).normalize(), weit); if (!r || freieStrecke(this.welt, p, d, r.t, this.ohne) < r.t - 0.5) return null;
    const a = p.clone().addScaledVector(d, r.t); return { a, knoten: r.knoten, lokal: r.knoten.worldToLocal(a.clone()) };
  }
  waehlen(q, e = this.e) {
    const K = this.kurs(e);
    if (!this.hilfe) {
      const blick = this.kamera.getWorldDirection(this._d).clone(), mitte = this.treffer(blick);
      if (mitte) { mitte.direkt = true; mitte.a.addScaledVector(this._r.crossVectors(blick, HOCH).normalize(), q.s * 0.55); if (mitte.knoten) mitte.lokal = mitte.knoten.worldToLocal(mitte.a.clone()); return mitte; }
    } else { const r = this.ruecken(q, K); if (r) return r; }
    return this.stamm(q, K) || this.gleicher(q);
  }
  // Auf dieser Seite steht nichts: das Seil geht mit an den Baum der anderen Seite
  gleicher(q) { const o = this.seiten[q.i ^ 1], w = o.dran || o.wahl; if (!w || w.knoten || !o.baum || w.a.distanceTo(this.griff()) > REICHWEITE) return null; q.baum = null; return { a: w.a.clone().setY(w.a.y + 1.4), knoten: null, lokal: null }; }

  // ---------- Werfen und Lösen ----------
  gedrueckt(e, i, neu = false) { return TASTEN[i].some(c => neu ? e.neu(c) : e.taste(c)); }
  werfen(q) {
    const S = this.S, w = q.wahl; if (!w) return false;
    const erstes = !this.haengt;
    if (erstes) { S.einhaken(w.a); const war = S.haken.L; this.H.t = 0; this.H.L = war; this.H.a.copy(w.a); S.haken = this.H; S.luftSprung = false; if (S.amBoden || S.vy < -2) S.vy = S.amBoden ? 7.5 : S.vy * 0.6; S.amBoden = false; }
    q.dran = { a: w.a.clone(), knoten: w.knoten, lokal: w.lokal, L: this.griff().distanceTo(w.a), t: 0 }; q.seil.werfen(q.dran.a); this.ereignis = 'einhaken'; this.erstes = erstes && !this.vonSelbst; this.vonSelbst = false; return true;
  }
  loesen(q, schwung = true, selbst = false) {   // selbst = greift gleich neu, dann ohne Ton und Stoß
    if (!q.dran) return; q.dran = null; q.seil.los();
    if (!this.haengt && this.S.haken === this.H) { if (schwung) { this.S.hakenLoesen(false); this.S.schwebe = 0.5; this.vonSelbst = selbst; if (!selbst) this.ereignis = 'loslassen'; } else this.S.haken = null; this.S.luftSprung = false; }
  }
  alleLoesen(schwung = false) { for (const q of this.seiten) { this.loesen(q, schwung); q.sperre = 0.35; } }

  // je Schritt, vor steuerung.bild
  schritt(dt, e, spielt) {
    this.ereignis = null; this.stoss = false; this.stossT = Math.max(0, this.stossT - dt); this.e = e;
    const S = this.S, K = this.kurs(e); S.flugLenken = LENKEN; if (!S.haken && this.haengt) for (const q of this.seiten) if (q.dran) { q.dran = null; q.seil.los(); }   // zurückgesetzt
    for (const q of this.seiten) {
      q.sperre = Math.max(0, q.sperre - dt); const halten = spielt && this.an && this.gedrueckt(e, q.i);
      if (q.dran) {
        const d = q.dran; d.t += dt; if (d.knoten) d.a.copy(d.lokal).applyMatrix4(d.knoten.matrixWorld);
        if (!halten) { this.loesen(q); continue; }
        // Der Halt liegt neben oder hinter einem, oder quer zur gewünschten Richtung: von selbst lösen, mit Schwung, und neu greifen.
        // Wer zur Seite des Seils lenkt, behält es länger und dreht sich daran um den Stamm
        const r = this._q.subVectors(d.a, this.griff()), l = r.length(), v = this._v.set(S.v.x, S.vy, S.v.z), vl = v.length(); r.divideScalar(Math.max(0.01, l));
        const zu = K.stark > 0.3 ? winkel(Math.atan2(r.x, r.z) - K.w) : 0, eng = K.stark > 0.5 && Math.abs(winkel(Math.atan2(S.v.x, S.v.z) - K.w)) > 0.6;
        d.quer = Math.abs(zu) > (eng ? 1.9 : 1.25) && (r.y < 0.85) ? (d.quer || 0) + dt : 0;
        if (d.t > 0.35 && vl > 9 && r.dot(v) / vl < (this.hilfe && !eng ? 0.12 : -0.3) && r.y < 0.72) { this.loesen(q, true, true); q.sperre = 0.1; }
        else if (this.hilfe && d.t > 0.3 && d.quer > 0.16) { this.loesen(q, true, true); q.sperre = 0.06; q.baum = null; }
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
        const r = this.richtung(e, this._w, 0.32), v = this._v.set(S.v.x, S.vy, S.v.z), quer = v.dot(r); if (quer < 0) v.addScaledVector(r, -quer * 0.7); v.addScaledVector(r, 10);
        S.v.set(v.x, 0, v.z); S.vy = Math.max(v.y, S.haken ? v.y : 3); this.gas -= STOSS; this.stoss = true; this.stossR = r.clone(); this.stossT = 0.42; S.schwebe = 0.35; S.steigt = false;
      }
    }
    // gehalten = Schub
    const will = spielt && luft && e.taste('Space');
    if (this.gas <= 0.01) this.leer = true; else if (this.gas > 0.22) this.leer = false;
    if (will && !this.leer && !(S.kojote > 0)) {
      this.gasAn = true; this.gas = Math.max(0, this.gas - VERBRAUCH * dt);
      if (!S.haken) { const r = this.richtung(e, this._w, 0.12), v = Math.hypot(S.v.x, S.v.z); if (v < 32) { S.v.x += r.x * SCHUB_LUFT * dt; S.v.z += r.z * SCHUB_LUFT * dt; } S.vy = Math.min(Math.max(S.vy, 13), S.vy + (W.schwerkraft * 1.15 + r.y * 16) * dt); }
    } else this.gas = Math.min(1, this.gas + FUELLT * (S.amBoden ? 2.4 : 1) * dt);
    this.schub += ((this.gasAn ? 1 : 0) - this.schub) * Math.min(1, dt * 12);
  }

  // Flug am Seil (ersetzt das Pendel in steuerung.js, solange S.haken = this.H)
  flug(dt, e, wunsch) {
    const S = this.S, P = this.griff(new T.Vector3()), v = this._m.set(S.v.x, S.vy, S.v.z), da = this.seiten.filter(q => q.dran), K = this.kurs(e); this.H.t += dt;
    v.y -= W.schwerkraft * GEWICHT * dt;
    let nah = 1e9;
    for (const q of da) {
      const d = q.dran, r = this._q.subVectors(d.a, P), l = r.length(); r.divideScalar(Math.max(0.01, l)); nah = Math.min(nah, l);
      // Der Haken fliegt erst hin, dann baut sich der Zug auf; wer schon schnell darauf zu fliegt, wird nicht weiter gezogen
      const u = klemm((d.t - FLIEGT) / AUFBAU), auf = d.t < FLIEGT ? 0 : 0.3 + 0.7 * u * (2 - u), satt = 1 - klemm(v.dot(r) / ZUG_TEMPO) ** 2;
      v.addScaledVector(r, ZUG * auf * satt * klemm((l - 3.5) / 9) / Math.sqrt(da.length) * 1.12 * dt);
      // Länge: rollt sich auf und gibt nur weich nach. Was nach außen zieht, geht in die Schwungrichtung
      d.L = Math.max(3.2, Math.min(d.L, l));
      const raus = -v.dot(r); if (d.t > FLIEGT && l > d.L - 0.05 && raus > 0) { const t2 = v.lengthSq() - raus * raus, weg = raus * Math.min(1, dt * (this.hilfe ? 9 : 16)); v.addScaledVector(r, weg); if (t2 > 1) { const f = Math.min(1.04, Math.sqrt((t2 + 0.8 * (raus * raus - (raus - weg) ** 2)) / t2)), n = v.dot(r); v.addScaledVector(r, -n).multiplyScalar(f).addScaledVector(r, n); } }
      if (l > d.L + 2) d.L += (l - d.L - 2) * Math.min(1, dt * 6);
    }
    // Lenken: die Flugrichtung dreht sich zum Kurs. Aus dem Stand kommt etwas Anschub dazu
    if (K.stark > 0.2) { const vh = Math.hypot(v.x, v.z); lenken(v, Math.sin(K.w), Math.cos(K.w), LENKEN * K.stark, dt); if (vh < 14) { v.x += Math.sin(K.w) * 9 * dt; v.z += Math.cos(K.w) * 9 * dt; } }
    if (this.gasAn) { const r = this.richtung(e, this._w, 0.05); if (da.length) r.multiplyScalar(0.8).addScaledVector(this._q.subVectors(this.H.a, P).normalize(), 0.3).normalize(); v.addScaledVector(r, SCHUB * (1 - klemm(v.dot(r) / HOECHST) ** 2) * dt); }
    // mit Fingern und Stick: die Seile tragen auf die gewünschte Höhe, nie am Boden entlang und nicht weit darüber hinaus.
    // Wer hinauf oder hinunter schaut, fliegt auch dorthin
    if (this.hilfe) {
      const y = S.fuss.y, soll = Math.max(5, this.hoehe + klemm(K.nick + 0.08, -0.6, 0.7) * 26); if (y < 5 && v.y < 3) v.y += (5 - y) * 7 * dt;
      // unter einem Steg: erst an den Rand hinaus, dann hinauf, sonst klebt man an der Unterseite
      let frei = true; for (const k of this.stege || []) { const x = S.fuss.x - k.x, z = S.fuss.z - k.z, l = Math.hypot(x, z) || 1; if (y > k.y - 16 && y < k.y - 0.4 && l < k.r + 2.2) { v.x += x / l * 34 * dt; v.z += z / l * 34 * dt; frei = l > k.r + 0.9 || y < k.y - 7; } }
      const steig = klemm((soll - y) * 0.55, -11, frei ? 9 : 0); if (steig > v.y || y > soll + 3) v.y += (steig - v.y) * Math.min(1, dt * 1.8);
    }
    // dicht am Halt an einer Wand: hängen bleiben statt zu zappeln
    if (nah < 5 && S.kapsel.waende.length) v.multiplyScalar(Math.exp(-dt * 5));
    const vl = v.length(); if (vl > ZUG_TEMPO) v.multiplyScalar(Math.max(0, 1 - (vl > HOECHST ? 1.6 : 0.16) * dt));
    umlenken(v, S.fuss, this.staemme, dt); this.H.gespannt = true; return fliegen(S, v, dt);
  }

  // ---------- Bild ----------
  bild(dt, griffBild, breite, hoehe, sichtbar = true) {
    const S = this.S, da = sichtbar && this.an;
    this.seite ^= 1; { const q = this.seiten[this.seite]; q.wahl = this.waehlen(q); if (!dt) { const p = this.seiten[this.seite ^ 1]; p.wahl = this.waehlen(p); } }
    this.ziel = this.seiten[0].wahl?.a || this.seiten[1].wahl?.a || null;
    for (const q of this.seiten) {
      if (this.held) this.held.seilPunkt(q.i ? 'R' : 'L', q.hand); else q.hand.copy(griffBild);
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

// Bewegung des Helden: Laufen relativ zur Kamera, Springen mit Kojotenzeit und Sprungpuffer, Doppelsprung in der Luft,
// kurzer Sprung beim frühen Loslassen, stärkere Schwerkraft beim Fallen, Rennen (Umschalt) und Gehen (X), fahrende Plattformen.
// Die Geschwindigkeit ist die Absicht des Spielers: Hänge, Stufen und Kanten bremsen sie nicht, nur Wände, die wirklich aufhalten.
import * as T from 'drei';
import { W } from './werte.js?v=v0.17';
import { STEIG_MAX, freieStrecke } from './physik.js?v=v0.17';
import { windBei } from './wind.js?v=v0.17';
import { stromBei } from './strom.js?v=v0.17';

const klemm01 = x => Math.max(0, Math.min(1, x));
const KANTE_TEMPO = 9, KANTE_TIEF = 5.5;   // Sprunghilfe: ab diesem Tempo (m/s), ab dieser Tiefe (m); niedrigere Dächer bleiben zum Herunterlaufen
export const SCHALTER = { rennen: true, gehen: true };
const v2Max = v => Math.hypot(v.x, v.z) + 0.01;
const COS_STEIL = Math.cos(STEIG_MAX);   // Böden mit flacherer Normale sind zu steil zum Stehen
const RUTSCH_MAX = 11;                   // m/s entlang des Hangs
const SEIL_DEHN = 1.2;                   // m: so weit gibt das Seil beim Fangen höchstens nach
export const GRIFF = 1.55;               // m über den Füßen: hier hängt das Seil (Hand über dem Kopf)

// steht die Figur gerade auf einer Fähre?
const traegt = (plattformen, S) => !!S.traeger && plattformen.includes(S.traeger);

export class Steuerung {
  constructor(kapsel) {
    this.kapsel = kapsel;
    this.v = new T.Vector3();       // waagrechte Geschwindigkeit
    this.vy = 0;
    this.kojote = 0;
    this.puffer = 0;
    this.steigt = false;
    this.blick = 0;                 // Blickrichtung der Figur (Winkel um die Hochachse)
    this.dreh = 0;                  // Drehgeschwindigkeit
    this.gehModus = false;
    this.sprungStart = 0; this.sprungHoechst = 0; this.letzterSprung = 0;
    this.amBoden = false;
    this.luftSprung = true;         // Doppelsprung noch frei
    this.ereignis = null;           // 'sprung' | 'doppel' | 'landung' | 'kante' | 'slide' | 'luftdash' (je Schritt; die Schleife sammelt es je Bild für Figur und Mitspieler)
    this.fallTempo = 0;             // Fallgeschwindigkeit bei der letzten Landung
    this.traeger = null;            // Plattform, auf der die Figur steht
    this.rennt = false;
    this.tempoEcht = 0;
    this.klettern = null;           // Hochziehen an einer Kante: { t, dauer, ziel, weg }
    this.rutscht = false;           // auf einem zu steilen Hang: rutscht bergab
    this.rutschS = 0;               // Tempo entlang der Falllinie (m/s)
    this.rutschQuer = 0;            // seitliches Lenken beim Rutschen (m/s)
    this.auslauf = 0;               // s nach dem Rutschen: weicher abbremsen
    this.senke = 0;                 // so weit liegt die Hangfläche unter dem Fußpunkt der Kapsel (für die Figur)
    // Eingriffe von außen (Kampf): Tempo-Faktor, feste Blickrichtung
    this.mod = { tempo: 1, blick: null, schub: 0, weg: 0, locker: false };   // schub: Schritt nach vorn beim Angriff (m/s in Blickrichtung), weg: Ruck in m für diesen Schritt
    this.fuss = new T.Vector3();
    this.haken = null;              // am Wurfhaken: { a: Anker, L: Seillänge, Lziel, t, gespannt }
    this.wand = null;               // Wandlauf: { w: Laufwand, dir, t, tempo }
    this.gleiten = null;            // auf der Schiene: { s: Schiene, i, u, dir, tempo }
    this.laufwaende = []; this.schienen = [];   // setzt start.js aus der Karte
    this.winde = []; this.tuecher = [];         // Aufwinde und Sprungtücher (wind.js), ebenso
    this.wind = null;
    this.stroeme = []; this.strom = null; this.stromV = 0; this._st = {};   // Windstrom (strom.js); stromV = Tempo, das man daraus mitnimmt
    this._gp = new T.Vector3(); this._gr = new T.Vector3();
    this._hp = new T.Vector3(); this._hn = new T.Vector3(); this._hd = new T.Vector3(); this._hv = new T.Vector3(); this._hw = new T.Vector3();
    this._w = new T.Vector3(); this._f2 = new T.Vector3(); this._f = new T.Vector3(); this._r = new T.Vector3(); this._d = new T.Vector3();
  }

  bild(dt, e, kam, plattformen = []) {
    this.ereignis = null; this.stromDrehung = 0;
    if (this.haken || this.gleiten || this.wand || this.klettern) this.strom = null;
    // Wunschrichtung relativ zur Kamera
    const vor = (e.taste('KeyW') ? 1 : 0) - (e.taste('KeyS') ? 1 : 0) + (e.achse?.y || 0);
    const seit = (e.taste('KeyD') ? 1 : 0) - (e.taste('KeyA') ? 1 : 0) + (e.achse?.x || 0);   // Stick (touch.js): stufenlos
    const f = kam.vorne(this._f), r = this._r.set(-f.z, 0, f.x);
    const wunsch = this._w.set(0, 0, 0).addScaledVector(f, vor).addScaledVector(r, seit);
    const wr = { x: wunsch.x, z: wunsch.z };   // Eingaberichtung (wunsch wird unten zum Ziel umgerechnet)
    if (wunsch.lengthSq() > 1) wunsch.normalize();
    const richtung = this._d.copy(wunsch);
    if (SCHALTER.gehen && e.neu('KeyX')) this.gehModus = !this.gehModus;
    let tempo = W.laufen;
    if (SCHALTER.gehen && this.gehModus) tempo = W.gehen;
    this.rennt = SCHALTER.rennen && (e.taste('ShiftLeft') || e.taste('ShiftRight') || !!(e.achse && (e.achse.x || e.achse.y)));
    if (this.rennt) tempo = W.rennen;
    tempo *= this.mod.tempo;
    // Bei fester Blickrichtung (Zielen) rückwärts langsamer: Rückwärtsgehen hat kurze Schritte
    this.rueck = 0;
    if (this.mod.blick != null && wunsch.lengthSq() > 0.01) {
      const wl = Math.hypot(wunsch.x, wunsch.z);
      const vorn = (wunsch.x * Math.sin(this.blick) + wunsch.z * Math.cos(this.blick)) / wl;
      this.rueck = klemm01((-vorn - 0.25) / 0.6);
      tempo = Math.min(tempo, tempo + (W.rueckwaerts - tempo) * this.rueck);
    }

    // Hochziehen läuft: festen Weg abfahren (erst hoch, dann über die Kante), dann normal weiter
    if (this.klettern) return this.kletterSchritt(dt, wunsch);
    // Am Wurfhaken: Seil als Pendel (eigener Schritt, haken.js wählt den Anker und löst aus)
    // Riesenkampf (kampf.js): Hieb und Griff des Riesen führen die Figur selbst, zwei Seile bringen ihren eigenen Flug mit (zweiseil.js)
    if (this.lenker) return this.lenker(dt, e, wunsch);
    if (this.haken) return this.haken.schritt ? this.haken.schritt(dt, e, wunsch) : this.hakenSchritt(dt, e, wunsch);
    // Wandlauf und Gleiten (M2): laufen schon oder beginnen jetzt (in der Luft an einer Lauf-Wand bzw. über einer Schiene)
    this.wandSperre = Math.max(0, (this.wandSperre || 0) - dt);
    this.gleitSperre = Math.max(0, (this.gleitSperre || 0) - dt);
    if (this.gleiten) return this.gleitSchritt(dt, e);
    if (this.wand) return this.wandSchritt(dt, e, wunsch);
    if (!this.amBoden && this.gleitSuchen()) return this.gleitSchritt(dt, e);
    if (!this.amBoden && this.wandSuchen(wunsch)) return this.wandSchritt(dt, e, wunsch);
    // Kante greifen: in der Luft gegen eine Wand gedrückt, die oben eine begehbare Kante hat. Am Boden mit Anlauf (v0.17): über
    // Kisten, Mauern und Absätze bis 2,1 m geht es ohne Halt hinüber, der Schwung bleibt
    if ((!this.amBoden || (this.anprall > 0 && this.anprallV > 4.5 && !this.strom && !this.traeger)) && wunsch.lengthSq() > 0.25 && this.vy < 5 && this.kapsel.waende.length) {
      const wl = Math.hypot(wunsch.x, wunsch.z), wx = wunsch.x / wl, wz = wunsch.z / wl;
      if (this.kapsel.waende.some(n => n.x * wx + n.z * wz < -0.5)) {
        const k = this.kapsel.kante(wx, wz);
        if (k) {
          // Schwung über die Kante (v0.10): wie schnell es gegen die Wand ging, geht danach größtenteils weiter; mit Anlauf
          // zieht sich die Figur auch schneller hoch. Vorher blieb man nach jeder Kante stehen.
          const v0 = this.anprall > 0 ? this.anprallV : 0;
          this.klettern = { t: 0, dauer: (0.24 + k.y * 0.12) * (v0 > W.laufen ? 0.72 : 1), ziel: k, weg: { x: 0, y: 0, z: 0 }, v0, x: wx, z: wz };
          this.blick = Math.atan2(wx, wz);
          this.v.set(0, 0, 0); this.vy = 0; this.steigt = false;
          this.ereignis = 'kante';
          return this.kletterSchritt(dt);
        }
      }
    }

    this.anprall = Math.max(0, (this.anprall || 0) - dt); this.wandNah = Math.max(0, (this.wandNah || 0) - dt);
    if (this.amBoden) this.wandTritte = 0;

    // Zu steiler Hang unter den Füßen: rutschen (bergab schneller werden, quer etwas lenken, kein Sprung, kein Hochlaufen)
    const ug = this.vy <= 0.5 && !this.traeger ? this.kapsel.untergrund() : null;
    const warRutsch = this.rutscht;
    // Fix v0.7: steckt das Rutschen fest (Kante zwischen Boden und Hauswand, Tempo bleibt 0), kurz nicht rutschen.
    // Sonst lag die Figur in der Rutsch-Haltung abgesenkt im Boden und kam nicht mehr los.
    this.rutschSperre = Math.max(0, (this.rutschSperre || 0) - dt);
    this.rutscht = !!(ug && ug.n.y > 0.17 && ug.n.y < COS_STEIL && ug.t < this.kapsel.radius / ug.n.y + 0.12) && this.rutschSperre <= 0;
    let bergab = null;
    if (this.rutscht) {
      const n = ug.n, sinT = Math.hypot(n.x, n.z), cosT = n.y, bx = n.x / sinT, bz = n.z / sinT;
      bergab = { x: bx, z: bz };
      // Einstieg: die jetzige Bewegung entlang der Falllinie mitnehmen
      if (!warRutsch) { this.rutschS = Math.max(0, (this.v.x * bx + this.v.z * bz) * cosT - this.vy * sinT); this.rutschQuer = 0; this.sprungStart = this.sprungHoechst = this.fuss.y; }
      this.rutschS = Math.min(RUTSCH_MAX, this.rutschS + (W.schwerkraft * sinT - 3) * dt);
      const quer = wunsch.x * -bz + wunsch.z * bx;
      this.rutschQuer += (quer * 2.6 - this.rutschQuer) * Math.min(1, dt * 6);
      this.v.set(bx * this.rutschS * cosT - bz * this.rutschQuer, 0, bz * this.rutschS * cosT + bx * this.rutschQuer);
      this.vy = -this.rutschS * sinT;
      this.kojote = W.kojote;   // v0.6: Springen geht auch beim Rutschen (der Schwung des Rutschens geht mit)
      this.auslauf = 0.45;
    } else this.auslauf = Math.max(0, this.auslauf - dt);
    // Für Figur und Haltung: erst nach 0,1 s Rutschen und noch 0,15 s danach (kein Flackern an Kanten und am Hangfuß)
    this.rutschZeit = this.rutscht ? (this.rutschZeit || 0) + dt : 0;
    this.rutschNach = this.rutscht ? 0.15 : Math.max(0, (this.rutschNach || 0) - dt);
    this.rutschBild = (this.rutschBild && this.rutschNach > 0) || this.rutschZeit > 0.1;
    // Slide nach vorn (C): aus dem Lauf flach nach vorn rutschen, wird langsamer; Sprung bricht ihn ab und nimmt den Schwung mit
    if (e.neu('KeyC')) this.slideWunsch = 0.15; else this.slideWunsch = Math.max(0, (this.slideWunsch || 0) - dt);
    this.slidePause = Math.max(0, (this.slidePause || 0) - dt);
    this.luftDashPause = Math.max(0, (this.luftDashPause || 0) - dt);
    const vS = Math.hypot(this.v.x, this.v.z);
    // Slide-Kette (Vaultline): C gehalten beim Aufkommen startet den Slide sofort und nimmt das Landetempo mit
    const slideJetzt = this.slideWunsch > 0 || (e.taste('KeyC') && this.landeZeit < 0.12);
    if (!this.slide && slideJetzt && this.amBoden && !this.rutscht && vS > 3.5 && this.slidePause <= 0) {
      this.slide = { t: 0, dauer: 0.85, x: this.v.x / vS, z: this.v.z / vS, v0: Math.min(W.hoechsttempo, Math.max(vS + W.slideSchub, W.rennen + 1.5)) };
      this.slideWunsch = 0; this.ereignis = 'slide';
    }
    if (this.slide) {
      const S = this.slide; S.t += dt;
      // bremst zum Ende auf drei Viertel (höchstens bis aufs Renntempo hinunter), nie unter das Einstiegstempo des Laufs
      const u = Math.min(1, S.t / S.dauer), ende = Math.min(S.v0, Math.max(W.rennen, S.v0 * 0.75)), v = S.v0 - (S.v0 - ende) * u * u;
      // leicht lenken mit der Eingabe
      const quer = wunsch.x * -S.z + wunsch.z * S.x;
      S.x += -S.z * quer * dt * 1.2; S.z += S.x * quer * dt * 1.2; const l = Math.hypot(S.x, S.z); S.x /= l; S.z /= l;
      this.v.set(S.x * v, 0, S.z * v);
      if (u >= 1 || !this.amBoden || this.rutscht) { this.slideRest = { x: S.x, z: S.z, t: 0.18 }; this.slide = null; this.slidePause = W.slidePause; }
    }
    // v0.6: kurz nach dem Slide (Ende, Kante, Hang) zählt ein Sprung noch als Slide-Sprung, der Schwung bricht nicht ab
    if (this.slideRest) { this.slideRest.t -= dt; if (this.slideRest.t <= 0) this.slideRest = null; }
    // Dash (Fähigkeiten): fährt weite m in dauer s, bremst zum Ende hin; sprung = kleiner Hüpfer dabei (Schlag von oben)
    if (this.dash) {
      const D = this.dash; D.t += dt;
      const u = Math.min(1, D.t / D.dauer), v = D.v * (1.35 - 0.7 * u);
      this.v.x = D.x * v; this.v.z = D.z * v;
      if (u >= 1) { this.dash = null; this.v.x *= 0.35; this.v.z *= 0.35; }
    }
    // Luft-Dash (Reel 192): in der Luft Umschalt neu drücken: kurzer Stoß in Eingabe- oder Blickrichtung, einmal je Flug;
    // der Schwung bleibt danach (siehe Überschuss unten), die Schwerkraft setzt während des Stoßes aus
    if (this.amBoden) this.luftDashFrei = true;
    this.luftZeit = this.amBoden ? 0 : (this.luftZeit || 0) + dt;
    this.dashNach = Math.max(0, (this.dashNach || 0) - dt);
    // kurz zu früh gedrückt zählt noch (v0.10), wie beim Sprung
    if (!this.amBoden && (e.neu('ShiftLeft') || e.neu('ShiftRight'))) this.dashWunsch = 0.16; else this.dashWunsch = this.amBoden ? 0 : Math.max(0, (this.dashWunsch || 0) - dt);
    if (W.luftdash > 0 && SCHALTER.rennen && !this.amBoden && !this.rutscht && !this.dash && !this.luftDash && this.luftDashFrei !== false
      && this.luftZeit > 0.06 && this.luftDashPause <= 0 && this.dashWunsch > 0) {
      this.dashWunsch = 0;
      const wl = Math.hypot(wunsch.x, wunsch.z);
      const dx = wl > 0.1 ? wunsch.x / wl : f.x, dz = wl > 0.1 ? wunsch.z / wl : f.z;
      const v0 = Math.max(Math.hypot(this.v.x, this.v.z), W.rennen * this.mod.tempo) + W.luftdash;
      this.luftDash = { t: 0, dauer: 0.18, x: dx, z: dz, v: v0 };
      this.luftDashFrei = false; this.steigt = false; this.ereignis = 'luftdash'; this.luftDashPause = W.dashPause;
    }
    if (this.luftDash) {
      const D = this.luftDash; D.t += dt;
      this.v.set(D.x * D.v, 0, D.z * D.v);
      if (D.t >= D.dauer || this.amBoden || this.klettern) { this.luftDash = null; this.v.multiplyScalar(0.88); this.dashNach = 0.35; }
    }
    this.rutschBild = this.rutschBild || !!this.slide;
    // Slide auf ebenem Boden: der Slide-Clip liegt schon am Boden (Hüfte auf Bodenhöhe), nichts absenken
    const senkeZiel = this.slide ? 0 : this.rutscht && this.rutschBild ? Math.min(0.35, this.kapsel.radius / ug.n.y - this.kapsel.radius) : 0;
    this.senke += (senkeZiel - this.senke) * Math.min(1, dt * 12);

    // Hang (v0.6): auf begehbaren Hängen gibt bergab laufen Tempo (über das Renntempo hinaus, Schwung bleibt dann wie
    // nach einem Slide), bergauf bremst es halb so stark. Nur mit Eingabe, nicht beim Rutschen
    if (this.amBoden && !this.rutscht && !this.strom && ug && ug.n.y < 0.995 && wunsch.lengthSq() > 0.01) {
      const n = ug.n, sinT = Math.hypot(n.x, n.z), bx = n.x / sinT, bz = n.z / sinT;
      const vS2 = Math.hypot(this.v.x, this.v.z);
      if (vS2 > 1) {
        const ab = (this.v.x * bx + this.v.z * bz) / vS2;   // 1 = genau bergab, -1 = bergauf
        const a = W.schwerkraft * sinT * W.hangBoost * ab * (ab < 0 ? 0.5 : 1) * dt;
        const nv = Math.max(0, Math.min(W.hoechsttempo, vS2 + a));
        this.v.x *= nv / vS2; this.v.z *= nv / vS2;
      }
    }
    // Beschleunigen und Bremsen (in der Luft nur ein Teil davon)
    const ziel = wunsch.multiplyScalar(tempo);
    // Überschuss-Tempo (Luft-Dash, Slide, Hang, Doppelsprung): solange die Eingabe grob in Laufrichtung zeigt, lenkt sie nur
    // und das Tempo sinkt langsam (am Boden W.schwungAbbau, in der Luft 1 m/s²) statt sofort auf das Lauftempo (Reel 192/193: Schwung bleibt)
    const vh = Math.hypot(this.v.x, this.v.z), zl = Math.hypot(ziel.x, ziel.z);
    if (zl > 0.01 && vh > zl + 0.05 && ziel.x * this.v.x + ziel.z * this.v.z > 0.5 * vh * zl) {
      ziel.multiplyScalar(Math.max(zl, vh - (this.amBoden ? W.schwungAbbau : 1) * dt) / zl);
    }
    // Ausfallschritt beim Hieb: zusätzlicher Zug nach vorn, kräftig beschleunigt
    if (this.mod.schub && this.amBoden) { ziel.x += Math.sin(this.blick) * this.mod.schub; ziel.z += Math.cos(this.blick) * this.mod.schub; }
    const hat = ziel.lengthSq() > 0.0001;
    let a = hat ? W.beschleunigung : W.bremsen;
    if (this.mod.schub) a = Math.max(a, 60);
    // Umkehren: erst abbremsen (Masse), dann anlaufen
    if (hat && this.v.lengthSq() > 1 && ziel.dot(this.v) < 0) a = Math.max(a, W.bremsen);
    if (!this.amBoden) a *= W.luftkontrolle;
    if (this.auslauf > 0 && !hat) a *= 0.35;                  // nach dem Rutschen unten auslaufen statt abrupt stehen
    // In der Luft ohne Eingabe: Schwung bleibt (nur leichter Luftwiderstand), sonst bremst ein Loslassen der Tasten mitten im Flug
    if (!hat && !this.amBoden) a = Math.min(a, 0.6);
    // Unten gegen einen zu steilen Hang: wie gegen eine Wand, nicht ein Stück hinauf und wieder herunter
    const st = !this.rutscht && this.amBoden ? this.kapsel.steil : null;
    if (st) {
      const dz = ziel.x * st.x + ziel.z * st.z; if (dz < 0) { ziel.x -= dz * st.x; ziel.z -= dz * st.z; }
      const dv0 = this.v.x * st.x + this.v.z * st.z; if (dv0 < 0) { this.v.x -= dv0 * st.x; this.v.z -= dv0 * st.z; }
    }
    const dv = ziel.sub(this.v);
    const schritt = a * dt;
    if (!this.rutscht && !this.slide && !this.dash && !this.luftDash && !this.strom) { if (dv.length() <= schritt) this.v.add(dv); else this.v.addScaledVector(dv.normalize(), schritt); }

    this.stromSchritt(dt, wr);

    // Sprunghilfe: im Rennen kurz vor einer Kante, hinter der es tief hinuntergeht, von selbst abspringen
    let vonSelbst = false; this.kanteNah = false;
    if (this.amBoden && !this.strom && !this.traeger && !this.rutscht && !this.dash && hat) {
      const v = Math.hypot(this.v.x, this.v.z), wl = Math.hypot(wr.x, wr.z) || 1;
      if (v > 5 && (this.v.x * wr.x + this.v.z * wr.z) / (v * wl) > 0.7) {
        const x = this.v.x / v, z = this.v.z / v, tief = w => this.kapsel.tiefeBei(x * w, z * w, KANTE_TIEF) >= KANTE_TIEF;
        this.kanteNah = tief(1 + v * 0.45);   // für den Hinweis
        if (this.kantenHilfe && v > KANTE_TEMPO && tief(0.3 + v * dt * 2) && !windBei(this.winde, this._f2.copy(this.fuss).add({ x: x * 1.5, y: 0, z: z * 1.5 }))) vonSelbst = true;
      }
    }

    // Springen
    if (e.neu('Space') || vonSelbst) this.puffer = W.puffer;
    else this.puffer = Math.max(0, this.puffer - dt);
    this.kojote = this.amBoden ? W.kojote : Math.max(0, this.kojote - dt);
    if (this.amBoden) this.luftSprung = true;
    if (this.puffer > 0 && this.kojote > 0) {
      this.vy = Math.sqrt(2 * W.schwerkraft * W.sprunghoehe);
      // Sprung aus dem Slide: weiter Sprung, der Schwung des Slides plus slideSprung geht mit (Kette Slide → Sprung → Slide)
      const S = this.slide || this.slideRest;
      if (S) {
        const vs = Math.min(W.hoechsttempo, Math.hypot(this.v.x, this.v.z) + W.slideSprung);
        this.v.set(S.x * vs, 0, S.z * vs); this.slide = null; this.slideRest = null; this.slidePause = W.slidePause;
      }
      if (this.traeger && this.traeger.delta.y > 0 && dt > 0) this.vy += this.traeger.delta.y / dt;   // Aufzug gibt Schwung mit
      this.puffer = 0; this.kojote = 0;
      this.steigt = !vonSelbst || e.taste('Space');   // von selbst: voller Sprung, auch ohne gehaltene Taste
      this.kapsel.bodenfang(false);
      this.sprungStart = this.fuss.y; this.sprungHoechst = this.fuss.y;
      this.ereignis = 'sprung';
    } else if (e.neu('Space') && !this.amBoden && this.wandNah > 0 && (this.wandTritte || 0) < 3) {
      // Wandtritt (v0.10): von jeder Wand abstoßen, höchstens dreimal bis zum nächsten Boden, Haken oder Wandlauf. Zeigt die Eingabe
      // in die Wand, geht es steil hinauf, sonst weit weg; das Tempo entlang der Wand bleibt. Danach ist der Doppelsprung wieder frei.
      const nx = this.wandNx, nz = this.wandNz, wl = Math.hypot(wr.x, wr.z), rein = wl > 0.1 && (wr.x * nx + wr.z * nz) / wl < -0.5;
      const vn = this.v.x * nx + this.v.z * nz, weg = rein ? 3 : W.wandAbsprung * 0.85;
      this.v.x += (weg - vn) * nx; this.v.z += (weg - vn) * nz;
      this.vy = Math.sqrt(2 * W.schwerkraft * (rein ? 3.0 : 2.4));
      this.wandTritte = (this.wandTritte || 0) + 1; this.wandNah = 0; this.puffer = 0; this.steigt = true;
      this.luftSprung = true; this.luftDashFrei = true;
      this.kapsel.bodenfang(false);
      if (!rein) this.blick = Math.atan2(this.v.x, this.v.z);
      this.ereignis = 'wandsprung';
    } else if (e.neu('Space') && !this.amBoden && this.luftSprung && W.doppelsprung > 0) {
      // Doppelsprung: neuer Schwung nach oben, die Richtung folgt der Eingabe
      this.vy = Math.sqrt(2 * W.schwerkraft * W.doppelsprung);
      this.luftSprung = false; this.puffer = 0;
      this.steigt = true;
      this.kapsel.bodenfang(false);
      if (hat) {
        const v0 = Math.max(Math.hypot(this.v.x, this.v.z), tempo * 0.85);
        const d = richtung.setY(0).normalize();
        this.v.set(d.x * v0, 0, d.z * v0);
      }
      this.ereignis = 'doppel';
    }
    // Früh losgelassen: Steigen abbremsen (kleiner Sprung)
    if (this.steigt && this.vy > 0 && !e.taste('Space')) { this.vy *= W.kurzsprung; this.steigt = false; }
    if (this.vy <= 0) this.steigt = false;

    let g = this.vy > 0 ? W.schwerkraft : W.schwerkraft * W.fallfaktor;
    if (this.schwebe > 0) { this.schwebe -= dt; g *= 0.55; }
    // Aufwind (wind.js): zieht auf eine Steiggeschwindigkeit, die zur Oberkante hin ausläuft, dort schwebt man. Der Schwung bleibt,
    // Doppelsprung und Dash sind wieder frei
    const wind = !this.luftDash && !(this.strom && this.stromV > 18) && !traegt(plattformen, this) ? windBei(this.winde, this.fuss) : null;
    if (wind) {
      const ziel = Math.max(-3, Math.min(17, (wind.y1 - this.fuss.y) * 2.2));
      if (!this.wind) { this.ereignis = 'aufwind'; this.sprungStart = this.sprungHoechst = this.fuss.y; }
      this.vy = this.vy > ziel ? Math.max(ziel, this.vy - g * dt) : this.vy + (ziel - this.vy) * Math.min(1, dt * 7);
      // ohne Eingabe hält der Wind einen in der Säule: mit dem Daumen heißt das hineinlaufen, loslassen, oben weiter
      if (!hat) { const k = Math.min(1, dt * 9); this.v.x += ((wind.x - this.fuss.x) * 1.6 - this.v.x) * k; this.v.z += ((wind.z - this.fuss.z) * 1.6 - this.v.z) * k; }
      this.amBoden = false; this.steigt = false; this.slide = null; this.luftSprung = true; this.luftDashFrei = true; this.wandTritte = 0;
      this.kapsel.bodenfang(false);
    }
    this.wind = wind;
    if (wind) { /* der Wind trägt */ }
    else if (this.rutscht) { /* Tempo kommt aus dem Hang */ }
    else if (this.amBoden && this.vy <= 0) this.vy = -1;      // am Boden leicht andrücken, das Fangen hält die Füße am Boden
    else if (this.strom?.luft) {                // freies Stück des Windstroms: trägt auf der Bahn, federt weich zur Mitte
      const S = this.strom; this.vy += (S.ty * this.stromV + (S.y - this.fuss.y) * 3.5 - this.vy) * Math.min(1, dt * 9);
      this.amBoden = false; this.steigt = false; this.slide = null; this.luftSprung = true; this.luftDashFrei = true; this.kapsel.bodenfang(false);
    }
    else if (this.luftDash) this.vy = 0.3;                     // Luft-Dash: kurz gerade durch die Luft
    else this.vy = Math.max(-W.maxfall, this.vy - g * dt);

    // Fahrende Plattformen: Lage vor diesem Schritt mit den Füßen vergleichen (nicht über Kontakte, die flackern)
    const fu = this.fuss, rad = this.kapsel.radius;
    let traeger = null, schieber = null;
    for (const pl of plattformen) {
      const h = pl.halb;
      const ax = pl.p.x - pl.delta.x, ay = pl.p.y - pl.delta.y, az = pl.p.z - pl.delta.z;
      const drauf = Math.abs(fu.x - ax) < h.x + rad * 0.6 && Math.abs(fu.z - az) < h.z + rad * 0.6;
      const oben = ay + h.y;
      if (drauf && this.vy <= 0.5 && fu.y > oben - 0.25 && fu.y < oben + 0.3) { traeger = pl; continue; }
      // Seitlich angeschoben: die Plattform fährt in die Figur hinein
      const neu = Math.abs(fu.x - pl.p.x) < h.x + rad + 0.02 && Math.abs(fu.z - pl.p.z) < h.z + rad + 0.02;
      if (neu && fu.y < pl.p.y + h.y - 0.05 && fu.y + 1.8 > pl.p.y - h.y) schieber = pl;
    }

    // Deckel: waagrecht nie über das Höchsttempo
    const vhNeu = Math.hypot(this.v.x, this.v.z);
    // über dem Höchsttempo (Schwung vom Seil): in der Luft weich zurück (höchstens 1,25 ×), am Boden hart
    // Aus dem Windstrom: sein Tempo gilt als Deckel und klingt danach in Ruhe ab
    if (this.strom) { /* der Strom gibt das Tempo vor */ }
    else if (this.stromV > W.hoechsttempo && vhNeu > W.hoechsttempo) this.v.multiplyScalar(Math.min(1, this.stromV / vhNeu));
    else if (vhNeu > W.hoechsttempo) {
      const ziel = this.amBoden ? W.hoechsttempo : Math.min(W.hoechsttempo * 1.25, Math.max(W.hoechsttempo, vhNeu - Math.max(6, (vhNeu - W.hoechsttempo) * 2) * dt));
      this.v.multiplyScalar(ziel / vhNeu);
    }
    // Bewegen
    const soll = { x: this.v.x * dt, y: this.vy * dt, z: this.v.z * dt };
    if (this.mod.weg) { soll.x += Math.sin(this.blick) * this.mod.weg; soll.z += Math.cos(this.blick) * this.mod.weg; }   // Kombo-Dash aus dem Clip
    let minY = null;
    if (traeger) {
      soll.x += traeger.delta.x; soll.z += traeger.delta.z;
      if (this.vy <= 0) { soll.y = traeger.delta.y - 0.002; minY = traeger.p.y + traeger.halb.y; }
    } else if (schieber) { soll.x += schieber.delta.x; soll.z += schieber.delta.z; }
    const warBoden = this.amBoden;
    // Die tragende Plattform zählt beim Abgleich nicht (ihr Collider steht noch an der alten Stelle); minY hält die Füße oben
    const m = this.kapsel.bewegen(soll, traeger ? traeger.collider : null, minY, dt);
    this.amBoden = (this.kapsel.amBoden || !!traeger) && this.vy <= 0 && !this.rutscht;
    // Wer ohne Eingabe steht, bleibt stehen: auf einer Kante glitte die runde Kapsel sonst langsam hinunter
    if (this.amBoden && warBoden && !hat && !traeger && !schieber && !this.slide && !this.strom && Math.hypot(this.v.x, this.v.z) < 0.05 && Math.hypot(m.x, m.z) < 0.05) { this.kapsel.stehen(); m.x = m.y = m.z = 0; }
    this.rutschFest = this.rutscht && Math.hypot(m.x, m.y, m.z) < Math.hypot(soll.x, soll.y, soll.z) * 0.2 ? (this.rutschFest || 0) + dt : 0;
    if (this.rutschFest > 0.2) { this.rutschSperre = 0.6; this.rutschFest = 0; this.rutschZeit = 0; this.rutschNach = 0; this.rutschBild = false; }
    if (this.vy > 0 && m.y < soll.y * 0.5) this.vy = 0;       // Kopf gestoßen
    if (this.amBoden) { this.kapsel.bodenfang(true); if (traeger) this.vy = 0; }
    // An Wänden: nur wenn eine Wand die Bewegung wirklich aufgehalten hat, den Anteil in die Wand hinein wegnehmen.
    for (const n of this.kapsel.waende) {
      const will = soll.x * n.x + soll.z * n.z, kam2 = m.x * n.x + m.z * n.z;
      if (will > -1e-5 || kam2 < will * 0.5) continue;
      const d = this.v.x * n.x + this.v.z * n.z;
      if (d < 0) {
        if (-d > 2) { this.anprall = 0.25; this.anprallV = Math.max(-d, this.anprall > 0 ? this.anprallV || 0 : 0); }   // für den Schwung über die Kante
        this.v.x -= d * n.x; this.v.z -= d * n.z;
      }
      if (!this.amBoden) { this.wandNah = 0.16; this.wandNx = n.x; this.wandNz = n.z; }
    }
    this.traeger = traeger;
    // Echtes Tempo über Grund (ohne Mitfahren) für die Gang-Animation: an einer Wand läuft die Figur nicht auf der Stelle
    if (dt > 0) {
      const ex = m.x - (traeger ? traeger.delta.x : 0), ez = m.z - (traeger ? traeger.delta.z : 0);
      const echt = Math.min(Math.hypot(ex, ez) / dt, v2Max(this.v));
      this.tempoEcht += (echt - this.tempoEcht) * Math.min(1, dt * 24);
    }
    this.landeZeit = this.amBoden ? (warBoden ? (this.landeZeit || 0) + dt : 0) : 9;
    if (!warBoden && this.amBoden) {
      this.letzterSprung = this.sprungHoechst - this.sprungStart; this.ereignis = 'landung'; this.fallTempo = -(this.vyVorher || 0);
      // v0.6: wer mit Schwung landet und weiter nach vorn will, nimmt einen Teil des Falls mit (wie ein Abrollen)
      const vL = Math.hypot(this.v.x, this.v.z), fw = Math.hypot(wr.x, wr.z) > 0.1 && vL > 3 ? (this.v.x * wr.x + this.v.z * wr.z) / (vL * Math.hypot(wr.x, wr.z)) : 0;
      if (fw > 0.7 && this.fallTempo > 4) {
        const nv = Math.min(W.hoechsttempo, vL + Math.min(5, (this.fallTempo - 4) * W.landeBoost));
        this.v.x *= nv / vL; this.v.z *= nv / vL;
      }
    }
    // Sprungtuch: jede Landung federt zurück, mit gehaltenem Sprung ein Drittel höher; der Schwung nach vorn bleibt
    if (this.amBoden && !traeger && this.tuecher.length) {
      const f = this._f2.copy(this.fuss); f.x += m.x; f.y += m.y; f.z += m.z;
      const t = this.tuecher.find(q => q.traegt(f));
      if (t) {
        this.vy = Math.sqrt(2 * W.schwerkraft * t.hoch * (e.taste('Space') ? 1.34 : 1));
        this.amBoden = false; this.steigt = false; this.slide = null; this.puffer = 0; this.kojote = 0; this.wandTritte = 0; this.luftSprung = true; this.luftDashFrei = true;
        this.kapsel.bodenfang(false); this.sprungStart = this.sprungHoechst = f.y;
        this.ereignis = 'tuch';
      }
    }
    this.vyVorher = this.vy;

    // Blickrichtung der Figur: weich zur Laufrichtung drehen (oder zur festen Richtung, z. B. beim Zielen)
    const v2 = Math.hypot(this.v.x, this.v.z);
    const alt = this.blick;
    let zielBlick = null;
    if (this.mod.blick != null) zielBlick = this.mod.blick;
    else if (bergab) zielBlick = Math.atan2(bergab.x, bergab.z);   // beim Rutschen mit dem Gesicht bergab
    else if (this.slide) zielBlick = Math.atan2(this.slide.x, this.slide.z);
    else if (this.dash) zielBlick = Math.atan2(this.dash.x, this.dash.z);
    else if (v2 > 0.3 && hat) zielBlick = Math.atan2(this.v.x, this.v.z);
    if (zielBlick != null) {
      let d = zielBlick - this.blick;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const fest = this.mod.blick != null;
      // Zielen im Stand (Fernkampf, Zauber): kleine Abweichungen nimmt der Oberkörper, die Beine drehen erst ab 40° ganz nach
      if (fest && this.mod.locker && v2 < 0.3) {
        if (Math.abs(d) > 0.7) this.nachdrehen = true;
        if (this.nachdrehen) { if (Math.abs(d) < 0.04) this.nachdrehen = false; } else d = 0;
      } else this.nachdrehen = false;
      // weich, aber mit Höchstgeschwindigkeit, damit schnelle Kehren nicht zucken; beim Zielen ruhiger, damit die Figur nicht ruckartig herumreißt
      const max = (fest ? (this.mod.locker ? 9 : 14) : v2 < 2.5 ? 20 : 14) * dt;
      this.blick += Math.max(-max, Math.min(max, d * Math.min(1, dt * (fest ? 10 : W.drehen))));
    }
    let dd = this.blick - alt; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
    this.dreh = dt > 0 ? dd / dt : 0;
    return v2;
  }

  // ---------- Windstrom ----------
  // Zieht auf das Tempo der Bahn und dreht mit ihr. Quer lenkt die Eingabe (ohne Eingabe weich zur Mitte), rückwärts bremst.
  // drehung = um so viel dreht die Bahn in diesem Schritt; start.js nimmt die Kamera mit, damit „vorn“ vorn bleibt.
  stromSchritt(dt, wr) {
    const war = this.strom, v = Math.hypot(this.v.x, this.v.z), S = this.stroeme.length && !this.rutscht ? stromBei(this.stroeme, this.fuss, v * dt * 0.5, this._st) : null;
    this.strom = S; this.stromDrehung = 0;
    if (!S) { this.stromV = Math.max(0, this.stromV - 7 * dt); return; }
    const qx = -S.z, qz = S.x, wl = Math.max(1, Math.hypot(wr.x, wr.z)), vor = (wr.x * S.x + wr.z * S.z) / wl, seit = (wr.x * qx + wr.z * qz) / wl;
    let l = this.v.x * S.x + this.v.z * S.z, q = this.v.x * qx + this.v.z * qz;
    if (!war) { this.ereignis = this.ereignis || 'strom'; this.stromQuer = q; } else {
      this.stromDrehung = Math.atan2(this._stX * S.z - this._stZ * S.x, this._stX * S.x + this._stZ * S.z);
      q = this.stromQuer;   // die Bahn dreht sich unter einem weg, das ist kein Querlaufen
    }
    this._stX = S.x; this._stZ = S.z;
    const ziel = vor < -0.35 && !S.luft ? 6 : S.tempo;
    l += Math.max(-34 * dt, Math.min(30 * dt, ziel - l));
    let zq = Math.abs(seit) > 0.15 ? seit * 10 : -S.d * 1.6;
    if (S.luft) zq = seit * 4 - S.d * 2.6;
    const rand = S.strom.breite - 1.1; if (Math.abs(S.d) > rand && zq * S.d > 0) zq = -(S.d - Math.sign(S.d) * rand) * 4;
    q += (zq - q) * Math.min(1, dt * 9); this.stromQuer = q;
    this.v.set(S.x * l + qx * q, 0, S.z * l + qz * q); this.stromV = Math.max(0, l);
    if (this.slide) { this.slide.x = S.x; this.slide.z = S.z; this.slide.v0 = Math.max(this.slide.v0, l); }
    if (this.luftDash) { this.luftDash.x = S.x; this.luftDash.z = S.z; this.luftDash.v = Math.max(this.luftDash.v, l); }
  }

  // ---------- Wandlauf (M2) ----------
  // Beginnt in der Luft an einer Lauf-Wand, wenn die Eingabe nicht von der Wand weg zeigt und das Tempo entlang der Wand reicht.
  // Der ganze Schwung entlang der Wand bleibt (mindestens Renntempo), die Schwerkraft ist schwach, nach W.wandDauer fällt man ab.
  wandSuchen(wunsch) {
    if (!(W.wandDauer > 0) || this.wandSperre > 0 || this.vy < -8 || wunsch.lengthSq() < 0.04) return false;
    for (const w of this.laufwaende || []) {
      if (!w.traegt(this.fuss, this.kapsel.radius)) continue;
      const entlang = this.v.x * w.t.x + this.v.z * w.t.z;
      if (Math.abs(entlang) < W.wandMin) continue;
      if (wunsch.x * w.n.x + wunsch.z * w.n.z > 0.35) continue;   // drückt von der Wand weg
      const dir = Math.sign(entlang);
      this.wandNx = w.n.x; this.wandNz = w.n.z;
      this.wand = { w, dir, t: 0, tempo: Math.min(W.hoechsttempo, Math.max(W.rennen, Math.abs(entlang))) };
      this.wandTritte = 0;
      this.luftSprung = true; this.luftDashFrei = true;   // v0.6: nach jeder Wand wieder ein Doppelsprung und ein Dash
      this.vy = Math.min(this.vy, 3.5);   // flacher Wandlauf: der Sprung-Schwung trägt nur leicht nach oben
      this.vy = Math.max(this.vy, 3.2);   // kleiner Hub beim Ansetzen, dann trägt die Wand
      this.slide = null; this.luftDash = null; this.steigt = false;
      this.ereignis = 'wandlauf';
      return true;
    }
    return false;
  }
  wandSchritt(dt, e, wunsch) {
    const L = this.wand, w = L.w; L.t += dt;
    const tx = w.t.x * L.dir, tz = w.t.z * L.dir;
    // Absprung: weg von der Wand, nach oben, das Tempo entlang bleibt; danach Doppelsprung und Luft-Dash frei
    if (e.neu('Space')) {
      this.wand = null; this.wandSperre = 0.35;
      this.v.set(tx * L.tempo + w.n.x * W.wandAbsprung, 0, tz * L.tempo + w.n.z * W.wandAbsprung);
      this.vy = Math.sqrt(2 * W.schwerkraft * 1.7); this.steigt = true;
      this.luftSprung = true; this.luftDashFrei = true; this.luftDashPause = 0;
      this.sprungStart = this.sprungHoechst = this.fuss.y;
      this.ereignis = 'wandsprung';
      this.puffer = 0;
      return this.bildLuft(dt);
    }
    // Schwerkraft schwach, in der ersten Viertelsekunde fast keine; Tempo sinkt kaum
    this.vy -= W.wandSchwerkraft * (L.t < 0.25 ? 0.3 : 1) * dt;
    L.tempo = Math.max(W.rennen * 0.9, L.tempo - 0.6 * dt);
    // an der Wand halten: Abstand auf Radius + 5 cm ziehen
    const { d } = w.lage(this.fuss), soll_d = this.kapsel.radius + 0.05;
    const vn = (soll_d - d) * 12;
    const soll = { x: (tx * L.tempo + w.n.x * vn) * dt, y: this.vy * dt, z: (tz * L.tempo + w.n.z * vn) * dt };
    const m = this.kapsel.bewegen(soll, null, null, dt);
    this.v.set(tx * L.tempo, 0, tz * L.tempo);
    if (this.vy > 0 && m.y < soll.y * 0.5) this.vy = 0;
    this.blick = Math.atan2(tx, tz); this.dreh = 0;
    this.tempoEcht = L.tempo; this.traeger = null;
    // Ende: Zeit um, Wand zu Ende, Boden erreicht, Eingabe losgelassen oder von der Wand weg
    const f = { x: this.fuss.x + m.x, y: this.fuss.y + m.y, z: this.fuss.z + m.z };
    const weg = wunsch.lengthSq() < 0.04 || wunsch.x * w.n.x + wunsch.z * w.n.z > 0.5;
    if (L.t > W.wandDauer || !w.traegt(f, this.kapsel.radius, 0.6) || this.kapsel.amBoden || weg) {
      this.wand = null; this.wandSperre = 0.3;
      if (!this.kapsel.amBoden) { this.v.x += w.n.x * 1.5; this.v.z += w.n.z * 1.5; }
      this.ereignis = this.ereignis || 'wandende';
    }
    this.amBoden = this.kapsel.amBoden && this.vy <= 0;
    if (this.amBoden) { this.kapsel.bodenfang(true); this.ereignis = 'landung'; this.fallTempo = -this.vy; this.vy = -1; this.wand = null; }
    this.vyVorher = this.vy;
    return L.tempo;
  }

  // ---------- Gleiten (M2) ----------
  // Beginnt, wenn die Füße in der Luft über einer Schiene ankommen (fallend oder knapp steigend). Der Schwung entlang der Schiene
  // bleibt (mindestens W.gleitMin), bergab beschleunigt die Schwerkraft, bergauf bremst sie. Am Ende fliegt man mit dem Tempo weiter.
  gleitSuchen() {
    if (this.gleitSperre > 0 || this.vy > 2 || !this.schienen?.length) return false;
    for (const sch of this.schienen) {
      const q = sch.naechster(this.fuss, this._gp);
      if (q.dh > 0.9) continue;
      const dy = this.fuss.y - q.p.y;
      if (dy < -0.6 || dy > 0.8) continue;
      const r = sch.richtung(q.i, this._gr);
      const entlang = this.v.x * r.x + this.vy * r.y + this.v.z * r.z;
      let dir = Math.sign(entlang);
      if (Math.abs(entlang) < 1) dir = Math.sign(Math.sin(this.blick) * r.x + Math.cos(this.blick) * r.z) || 1;
      this.gleiten = { s: sch, i: q.i, u: q.u, dir, tempo: Math.min(W.hoechsttempo, Math.max(W.gleitMin, Math.abs(entlang))) };
      this.luftSprung = true; this.luftDashFrei = true;
      this.slide = null; this.luftDash = null; this.steigt = false;
      this.ereignis = 'gleiten';
      return true;
    }
    return false;
  }
  gleitSchritt(dt, e) {
    const G = this.gleiten, sch = G.s;
    const r = sch.richtung(G.i, this._gr).multiplyScalar(G.dir);
    // Absprung: Tempo entlang bleibt, dazu ein normaler Sprung
    if (e.neu('Space')) {
      this.gleiten = null; this.gleitSperre = 0.35;
      const h = Math.hypot(r.x, r.z) || 1;
      this.v.set(r.x / h * G.tempo, 0, r.z / h * G.tempo);
      this.vy = Math.max(0, r.y * G.tempo) + Math.sqrt(2 * W.schwerkraft * W.sprunghoehe); this.steigt = true;
      this.luftSprung = true; this.luftDashFrei = true; this.luftDashPause = 0;
      this.sprungStart = this.sprungHoechst = this.fuss.y;
      this.ereignis = 'sprung'; this.puffer = 0;
      return this.bildLuft(dt);
    }
    G.tempo += (-W.schwerkraft * r.y * 0.9 - W.gleitReibung) * dt;
    G.tempo = Math.max(W.gleitMin, Math.min(W.hoechsttempo, G.tempo));
    const n = sch.weiter(G.i, G.u, G.dir, G.tempo * dt);
    G.i = n.i; G.u = n.u;
    const ziel = sch.punkt(G.i, G.u, this._gp); ziel.y += 0.04;
    if (n.ende) ziel.addScaledVector(r, n.ueber || 0);
    const soll = { x: ziel.x - this.fuss.x, y: ziel.y - this.fuss.y, z: ziel.z - this.fuss.z };
    this.kapsel.bewegen(soll, null, null, dt);
    const h = Math.hypot(r.x, r.z) || 1;
    this.v.set(r.x * G.tempo, 0, r.z * G.tempo); this.vy = r.y * G.tempo;
    this.blick = Math.atan2(r.x, r.z); this.dreh = 0;
    this.tempoEcht = 0; this.traeger = null; this.amBoden = false;
    this.sprungStart = this.sprungHoechst = ziel.y;
    if (n.ende) {   // vom Ende der Schiene weiterfliegen
      this.gleiten = null; this.gleitSperre = 0.4; this.vy = Math.max(this.vy, 0) + 1.2;
      this.luftSprung = true; this.luftDashFrei = true;
      this.ereignis = 'gleitende';
    }
    this.vyVorher = this.vy;
    return G.tempo * h;
  }
  // nach einem Absprung im selben Schritt: einmal normal in der Luft bewegen (ohne neue Eingabe)
  bildLuft(dt) {
    const soll = { x: this.v.x * dt, y: this.vy * dt, z: this.v.z * dt };
    this.kapsel.bodenfang(false);
    this.kapsel.bewegen(soll, null, null, dt);
    this.amBoden = false; this.traeger = null;
    this.vyVorher = this.vy;
    return Math.hypot(this.v.x, this.v.z);
  }

  // ---------- Wurfhaken (M1) ----------
  // Einhaken an Anker a (Vector3). Das Seil hängt an einem Griffpunkt 1,55 m über den Füßen; seine Länge ist der Abstand
  // beim Einhaken, in den ersten 0,5 s zieht es weich (Smoothstep) um W.hakenZug heran (nie kürzer als 3 m).
  einhaken(a) {
    const p = this._hp.copy(this.fuss); p.y += GRIFF;
    const L = p.distanceTo(a);
    this.haken = { a: a.clone(), L, L0: L, zug: Math.max(0, Math.min(W.hakenZug, L - 3)), t: 0, gespannt: true };
    this.schwebe = 0;
    this.slide = null; this.luftDash = null; this.dash = null; this.klettern = null; this.rutscht = false; this.wand = null; this.gleiten = null; this.gleitSperre = 0.3; this.wandSperre = 0.3;
    this.steigt = false; this.puffer = 0; this.wandTritte = 0; this.perfekt = false;
    this.luftSprung = true; this.luftDashFrei = true;
    this.kapsel.bodenfang(false);
    if (this.amBoden) this.sprungStart = this.sprungHoechst = this.fuss.y;
    this.ereignis = 'einhaken';
  }
  // Loslassen: der ganze Schwung bleibt (waagrecht in v, senkrecht in vy); mit sprung kommt W.hakenAbsprung nach oben dazu.
  // Danach sind Doppelsprung und Luft-Dash wieder frei (Kette Haken → Sprung/Dash → Haken).
  hakenLoesen(sprung = false) {
    if (!this.haken) return;
    const H = this.haken; this.haken = null;
    // Schub in Flugrichtung (waagrecht), aufwärts etwas mit; danach kurz weniger Schwerkraft (weiches Abheben statt Abknicken)
    const vh = Math.hypot(this.v.x, this.v.z);
    if (vh > 2) { const f = 1 + W.hakenLoesSchub / vh; this.v.x *= f; this.v.z *= f; }
    if (this.vy > 0) this.vy += W.hakenLoesSchub * 0.6;
    // Guter Moment (v0.10): im Aufschwung zwischen 18° und 60° losgelassen gibt einen Extra-Stoß, den man hört und sieht
    { const steil = Math.atan2(this.vy, vh); this.perfekt = H.t > 0.35 && vh > 8 && steil > 0.31 && steil < 1.05; if (this.perfekt) { const f = 1 + 1.8 / vh; this.v.x *= f; this.v.z *= f; this.vy += 1.0; } }
    if (sprung) { this.vy = Math.max(this.vy, 0) + W.hakenAbsprung; this.steigt = false; }
    this.schwebe = 0.3;
    this.luftSprung = true; this.luftDashFrei = true; this.luftDashPause = 0;
    this.sprungStart = this.sprungHoechst = this.fuss.y;
    this.ereignis = 'loslassen';
  }
  hakenSchritt(dt, e, wunsch) {
    const H = this.haken; H.t += dt;
    // Seil (v0.7, weicher): Länge = freie Länge minus weiches Heranziehen (Smoothstep über 0,5 s). Hängt das Seil durch, rollt
    // es sich auf (die freie Länge folgt dem Abstand), so dass es nie schlaff ist und später auch nicht ruckartig strafft.
    const P = this._hp.copy(this.fuss); P.y += GRIFF;
    const rr = this._hd.subVectors(P, H.a), rl = rr.length();
    { const u = Math.min(1, H.t / 0.5), zug = H.zug * u * u * (3 - 2 * u);
      if (rl + 0.02 < H.L0 - zug) H.L0 = Math.max(3 + zug, rl + zug);
      H.L = Math.max(3, H.L0 - zug); }
    // Geschwindigkeit in 3D: Schwerkraft (beim Fallen wie sonst stärker), Schaukeln in Eingaberichtung
    const vel = this._hv.set(this.v.x, this.vy, this.v.z);
    vel.y -= W.schwerkraft * (vel.y > 0 ? 1 : W.fallfaktor) * dt;
    if (wunsch.lengthSq() > 0.01) vel.addScaledVector(this._hw.copy(wunsch).setY(0).normalize(), W.hakenSchub * dt);
    // Fangen: über der Länge bremst das Seil das Tempo vom Anker weg über einige Bilder (gedämpft, kein Ein-Bild-Ruck)
    // und zieht sanft auf die Länge zurück. Was es radial wegnimmt, geht zu 85 % in die Schwingrichtung (Schwung bleibt).
    if (rl > H.L && rl > 0.01) {
      rr.multiplyScalar(1 / rl);
      const vr = vel.dot(rr), ziel = -(rl - H.L) * 10;
      if (vr > ziel) {
        const vr2 = vr + (ziel - vr) * Math.min(1, dt * 18);
        const vt2 = vel.lengthSq() - vr * vr;
        vel.addScaledVector(rr, vr2 - vr);
        if (vr > 0 && vt2 > 0.25) {
          const soll = Math.sqrt(vt2 + 0.85 * Math.max(0, vr * vr - Math.max(0, vr2) ** 2));
          const f = Math.min(1.6, soll / Math.sqrt(vt2));
          const vrn = vel.dot(rr);
          vel.addScaledVector(rr, -vrn).multiplyScalar(f).addScaledVector(rr, vrn);
        }
      }
    }
    // Schwunghilfe: gespannt und unter dem Anker in Flugrichtung beschleunigen (Pendel trägt sauber durch den Tiefpunkt)
    if (H.gespannt && P.y < H.a.y) {
      const vl = vel.length();
      if (vl > 2) vel.multiplyScalar(1 + W.hakenPendel * dt * Math.min(1, (H.a.y - P.y) / (0.5 * H.L)) / vl);
    }
    // Weicher Deckel am Seil: über 1,25 × Höchsttempo (ganzes Tempo) sinkt es über einige Bilder, nicht auf einen Schlag
    { const vl = vel.length(), cap = W.hoechsttempo * 1.25; if (vl > cap) vel.multiplyScalar(Math.max(cap, vl - (vl - cap) * Math.min(1, dt * 4)) / vl); }
    const Pn = this._hn.copy(P).addScaledVector(vel, dt);
    const d = this._hd.subVectors(Pn, H.a), l = d.length();
    H.gespannt = l > H.L - 0.05;
    if (l > H.L + SEIL_DEHN) Pn.copy(H.a).addScaledVector(d, (H.L + SEIL_DEHN) / l);   // hart erst bei voller Dehnung
    const soll = { x: Pn.x - P.x, y: Pn.y - P.y, z: Pn.z - P.z };
    const m = this.kapsel.bewegen(soll, null, null, dt);
    // Tempo aus der Wunschbewegung (nicht aus der tatsächlichen: Kanten sollen nicht bremsen), nur an echten Wänden kürzen
    vel.set(soll.x / dt, soll.y / dt, soll.z / dt);
    for (const n of this.kapsel.waende) {
      const will = soll.x * n.x + soll.z * n.z, kam2 = m.x * n.x + m.z * n.z;
      if (will > -1e-5 || kam2 < will * 0.5) continue;
      const dn = vel.x * n.x + vel.z * n.z; if (dn < 0) { vel.x -= dn * n.x; vel.z -= dn * n.z; }
    }
    if (vel.y > 0 && m.y < soll.y * 0.5) vel.y = 0;   // Kopf gestoßen
    const warBoden = this.amBoden;
    this.amBoden = this.kapsel.amBoden && vel.y <= 0.5;
    if (this.amBoden) vel.y = Math.max(vel.y, -1);
    const vh = Math.hypot(vel.x, vel.z);
    this.v.set(vel.x, 0, vel.z); this.vy = vel.y;
    if (!this.amBoden) this.sprungHoechst = Math.max(this.sprungHoechst, this.fuss.y + m.y);
    this.landeZeit = this.amBoden ? (warBoden ? (this.landeZeit || 0) + dt : 0) : 9;
    if (!warBoden && this.amBoden) { this.ereignis = 'landung'; this.fallTempo = -(this.vyVorher || 0); }
    this.vyVorher = this.vy;
    this.traeger = null;
    if (dt > 0) this.tempoEcht += (Math.hypot(m.x, m.z) / dt - this.tempoEcht) * Math.min(1, dt * 24);
    // Blick in Flugrichtung, ruhig
    if (vh > 1) {
      let dd = Math.atan2(vel.x, vel.z) - this.blick; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      const alt = this.blick; this.blick += Math.max(-8 * dt, Math.min(8 * dt, dd * Math.min(1, dt * 8)));
      this.dreh = (this.blick - alt) / dt;
    } else this.dreh = 0;
    return Math.hypot(vel.x, vel.y, vel.z);
  }

  kletterSchritt(dt, wunsch = null) {
    const k = this.klettern;
    k.t = Math.min(k.dauer, k.t + dt);
    const u = k.t / k.dauer;
    // erst 70 % der Zeit hoch (weich), dann über die Kante nach vorn
    const hoch = u < 0.7 ? 1 - (1 - u / 0.7) ** 2 : 1;
    const vor = u < 0.55 ? 0 : Math.min(1, (u - 0.55) / 0.45);
    const soll = { x: k.ziel.x * vor, y: k.ziel.y * hoch, z: k.ziel.z * vor };
    this.kapsel.schieben({ x: soll.x - k.weg.x, y: soll.y - k.weg.y, z: soll.z - k.weg.z });
    k.weg = soll;
    this.dreh = 0;
    this.tempoEcht = 0;
    this.amBoden = false;
    if (k.t >= k.dauer) {
      this.klettern = null; this.amBoden = true; this.kapsel.bodenfang(true); this.luftSprung = true; this.ereignis = 'landung'; this.fallTempo = 0;
      // oben mit Schwung weiterlaufen, wenn die Eingabe noch grob dorthin zeigt
      if (k.v0 && wunsch && wunsch.x * k.x + wunsch.z * k.z > 0.3) { const v = Math.min(W.hoechsttempo, Math.max(W.laufen, k.v0 * 0.85)); this.v.set(k.x * v, 0, k.z * v); this.tempoEcht = v; }
    }
    return 0;
  }

  // Nach dem Physikschritt: Fußpunkt lesen, Sprunghöhe messen
  nachher() {
    this.kapsel.fuss(this.fuss);
    // Fix v0.7: eingesunken? Liegt eine feste Fläche zwischen Fuß und Brust (mehr als 0,25 m über dem Fuß), die Figur
    // darauf stellen. Fängt seltene Fälle ab, in denen die Kapsel durch den Boden rutscht.
    if (!this.klettern && !this.haken && !this.gleiten && this.vy <= 0.5) {
      const o = this._sk || (this._sk = new T.Vector3()); o.set(this.fuss.x, this.fuss.y + 1.4, this.fuss.z);
      const frei = freieStrecke(this.kapsel.welt, o, { x: 0, y: -1, z: 0 }, 1.4, this.kapsel.collider);
      if (frei > 0.05 && frei < 1.15) {
        this.fuss.y = o.y - frei; this.kapsel.setzen(this.fuss); this.kapsel.fuss(this.fuss);
        this.vy = Math.max(this.vy, 0); this.rutscht = false; this.rutschBild = false; this.senke = 0;
      }
    }
    if (!this.amBoden) this.sprungHoechst = Math.max(this.sprungHoechst, this.fuss.y);
  }

  dashStart(richtung, weite, dauer, sprung = false) {
    const l = Math.hypot(richtung.x, richtung.z) || 1;
    this.dash = { t: 0, dauer: Math.max(0.05, dauer), x: richtung.x / l, z: richtung.z / l, v: weite / Math.max(0.05, dauer) };
    this.slide = null;
    if (sprung && this.amBoden) { this.vy = Math.max(this.vy || 0, 4.6); this.kojote = 0; this.kapsel.bodenfang(false); this.sprungStart = this.sprungHoechst = this.fuss.y; this.ereignis = 'sprung'; }
  }

  zurueck(p, blick) {
    this.klettern = null; this.haken = null; this.wand = null; this.gleiten = null; this.schwebe = 0; this.kapsel.halt = null; this.luftSprung = true; this.rutscht = false; this.senke = 0; this.auslauf = 0; this.slide = null; this.dash = null; this.luftDash = null; this.dashNach = 0; this.luftDashPause = 0; this.slidePause = 0; this.anprall = 0; this.wandNah = 0; this.wandTritte = 0;
    this.kapsel.setzen(p);
    this.v.set(0, 0, 0); this.vy = 0;
    this.blick = blick; this.fuss.copy(p);
    this.wind = null; this.strom = null; this.stromV = 0;
    this.versetzt = true;           // für die Grafik: nicht von der alten Stelle herübergleiten
  }
  // Übertritt durch einen Riss (arena.js): um d verschieben, Tempo, Blick und alles andere bleiben
  versetzen(d) { this.fuss.add(d); this.kapsel.setzen(this.fuss); this.versetzt = true; }
}

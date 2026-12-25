// Tastatur und Maus. Tasten nach Lage (e.code), damit WASD auf jeder Tastaturbelegung gleich liegt.
// Die Maus ist im Spiel gefangen (Pointer Lock): sie dreht die Kamera, in der Mitte steht das Fadenkreuz.
// Lehnt der Browser das Fangen ab und hat es auf dieser Seite noch nie geklappt (eingebettete Browser, z. B. in Apps),
// spielt man mit freier Maus: der Zeiger ist versteckt, die Bewegung dreht die Kamera, am linken/rechten Rand dreht sie weiter,
// Esc hält an.
// Mit Fingern oder Controller (geraet.js) gibt es nichts zu fangen: touch.js und pad.js drücken dieselben Tasten und setzen die
// Achse des Sticks. Greift man dabei zur Maus, dreht sie sofort die Kamera, der nächste Klick oder Tastendruck fängt sie.
import { TOUCH, PAD, IOS, EIGENES_FENSTER, art, beiWechsel } from './geraet.js?v=v0.14';

export class Eingabe {
  constructor(canvas) {
    this.canvas = canvas;
    this.unten = new Set();
    this.gedrueckt = new Set();   // in diesem Bild neu gedrückt
    this.losgelassen = new Set(); // in diesem Bild losgelassen
    this.dx = 0; this.dy = 0; this.rad = 0;
    this.gefangen = false;
    this.beiFang = null;
    this.frei = false;        // freie Maus statt Pointer Lock
    this.weich = false;       // Spiel läuft, ohne dass eine Maus gefangen ist (mit Fingern oder Controller begonnen)
    this.nachholen = false;   // die Maus wurde erst mitten im Spiel genommen: beim nächsten Klick fangen
    this.achse = { x: 0, y: 0 };   // Stick: rechts und vor, Betrag 0 … 1 = Anteil vom Renntempo
    this.jeGefangen = false;  // Pointer Lock hat auf dieser Seite schon einmal geklappt
    this.mx = null;           // freie Maus: Zeiger waagerecht 0…1

    // Gehaltene Tasten immer merken (auch Umschalt, das schon vor dem Fangen gedrückt war), neu gedrückt nur im Spiel
    addEventListener('keydown', e => {
      if (this.frei && this.nachholen && e.isTrusted && e.code !== 'Escape') this.fangNachholen();
      if ((this.frei || this.weich) && e.code === 'Escape') { this.freiLoesen(); return; }
      // Spiel-Vollbild mit Tastatur-Sperre: Esc kommt hier an statt beim Browser, also die Maus selbst freigeben (Pause)
      if (this.gefangen && e.code === 'Escape' && document.fullscreenElement) { this.loesen(); return; }
      if (this.gefangen && ['Space', 'Tab', 'F3', 'F4'].includes(e.code)) e.preventDefault();
      if (e.repeat && this.unten.has(e.code)) return;
      if (this.gefangen && !this.unten.has(e.code)) this.gedrueckt.add(e.code);
      this.unten.add(e.code);
    });
    addEventListener('keyup', e => { if (this.unten.delete(e.code)) this.losgelassen.add(e.code); });
    // Maustasten heißen Maus0 (links) und Maus2 (rechts); kein Kontextmenü (überall, browser_tasten.js)
    // Nirgends Text markieren (auch nicht per Doppelklick oder Ziehen); Eingabefelder und der Messbericht ausgenommen
    document.addEventListener('selectstart', e => { const el = e.target?.nodeType === 1 ? e.target : e.target?.parentElement; if (!el?.closest?.('input, textarea, #messText')) e.preventDefault(); });
    addEventListener('mousedown', e => {
      if (!this.gefangen || this.touch) return;
      if (this.frei && this.nachholen) { e.preventDefault(); this.fangNachholen(); return; }
      if (this.frei) e.preventDefault();   // freie Maus: Klicks markieren nichts und nehmen keinen Fokus
      const c = 'Maus' + e.button;
      if (!this.unten.has(c)) this.gedrueckt.add(c);
      this.unten.add(c);
    });
    addEventListener('mouseup', e => { const c = 'Maus' + e.button; if (this.unten.delete(c)) this.losgelassen.add(c); });
    addEventListener('contextmenu', e => { if (this.gefangen) e.preventDefault(); });
    addEventListener('blur', () => this.unten.clear());
    addEventListener('mousemove', e => {
      if (!this.gefangen || this.touch || PAD.an) return;
      this.dx += e.movementX || 0; this.dy += e.movementY || 0;
      if (this.frei) this.mx = e.clientX / Math.max(1, innerWidth);
    });
    document.addEventListener('mouseleave', () => { this.mx = null; });
    addEventListener('wheel', e => { if (this.gefangen) this.rad += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      const da = document.pointerLockElement === this.canvas;
      // nachgeholt: das Spiel läuft schon, nur die Maus ist jetzt richtig gefangen
      if (da && (this.frei || this.weich)) { this.frei = this.weich = this.nachholen = false; this.jeGefangen = true; document.body.classList.remove('freieMaus'); return; }
      if (this.frei || this.weich) return;
      this.gefangen = document.pointerLockElement === this.canvas;
      if (this.gefangen) this.jeGefangen = true;
      if (!this.gefangen) this.unten.clear();
      else this.unten.delete('Escape');
      document.body.classList.toggle('gefangen', this.gefangen);
      this.beiFang?.(this.gefangen);
    });
    document.addEventListener('pointerlockerror', () => { this._fehler = true; });
    beiWechsel(a => {
      this.mx = null;
      if (this.weich && a === 'maus') { this.weich = false; this.frei = this.nachholen = true; document.body.classList.add('freieMaus'); }
    });
  }

  async fangen() {
    // Für automatische Prüfungen: ?ohnefang tut so, als wäre die Maus gefangen
    if (new URLSearchParams(location.search).has('ohnefang')) {
      this.gefangen = true; this.weich = TOUCH.an || PAD.an; document.body.classList.add('gefangen'); this.beiFang?.(true); return;
    }
    if (this.gefangen) return;
    if (TOUCH.an || PAD.an) { this.weichFangen(); return; }
    // einmal abgelehnt und nie geklappt: gleich mit freier Maus weiter (nicht jedes Mal neu warten)
    if (this.ohneLock) { this.freiFangen(); return; }
    this._fehler = false;
    // höchstens 1,5 s warten: manche eingebettete Browser antworten nie
    const versuch = o => Promise.race([Promise.resolve().then(() => this.canvas.requestPointerLock(o)), new Promise((_, nein) => setTimeout(() => nein(new Error('keine Antwort')), 1500))]);
    let ok = true;
    try { await versuch({ unadjustedMovement: true }); }
    catch (e) { try { await versuch(); } catch (e2) { ok = false; } }
    // ältere Browser ohne Promise melden den Fehler nur als Ereignis
    if (ok && document.pointerLockElement !== this.canvas) { await new Promise(r => setTimeout(r, 200)); ok = document.pointerLockElement === this.canvas || !this._fehler; }
    if (ok) return;
    if (!this.jeGefangen) { this.ohneLock = true; this.freiFangen(); } else this.beiFang?.(false, true);
  }

  get touch() { return this.weich && art() === 'touch'; }
  fangNachholen() { this.nachholen = false; if (!this.ohneLock) Promise.resolve().then(() => this.canvas.requestPointerLock()).catch(() => {}); }
  weichFangen() {
    this.weich = true; this.gefangen = true; this.unten.clear();
    // Android: ganzer Bildschirm und quer. Das iPhone kann das nur vom Home-Bildschirm aus, auf dem iPad beendet Wischen es ständig
    if (TOUCH.an && !IOS && !EIGENES_FENSTER && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    document.body.classList.add('gefangen'); this.beiFang?.(true);
  }
  freiFangen() {
    this.frei = true; this.gefangen = true; this.mx = null; this.unten.delete('Escape');
    document.body.classList.add('gefangen', 'freieMaus'); this.beiFang?.(true);
  }
  freiLoesen() {
    this.frei = this.weich = this.nachholen = false; this.gefangen = false; this.mx = null; this.unten.clear();
    document.body.classList.remove('gefangen', 'freieMaus'); this.beiFang?.(false);
  }
  // Maus freigeben (Pause, Regler, Ende eines Messlaufs)
  loesen() { if (this.frei || this.weich || !document.pointerLockElement) this.freiLoesen(); else document.exitPointerLock?.(); }
  // Freie Maus: in den äußeren 6 % links/rechts dreht die Kamera weiter, je näher am Rand desto schneller
  rand(dt) {
    if (!this.frei || PAD.an || this.mx == null) return;
    const r = 0.06, x = this.mx;
    if (x < r) this.dx -= (1 - x / r) * 900 * dt; else if (x > 1 - r) this.dx += (1 - (1 - x) / r) * 900 * dt;
  }

  taste(code) { return this.unten.has(code); }
  neu(code) { return this.gedrueckt.has(code); }
  los(code) { return this.losgelassen.has(code); }

  // Das Spiel rechnet in festen Schritten: neue Tasten gelten genau für den nächsten Schritt (auch wenn ein Bild keinen hat),
  // der Mausweg gilt je Bild (die Kamera dreht bei jedem Bild).
  schrittEnde() { this.gedrueckt.clear(); this.losgelassen.clear(); }
  bildEnde() { this.dx = 0; this.dy = 0; this.rad = 0; }
  ende() { this.schrittEnde(); this.bildEnde(); }
}

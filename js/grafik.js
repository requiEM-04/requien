// Renderer mit WebGPU, Rückfall auf WebGL 2 (automatisch durch three.js). ?webgl in der Adresse erzwingt WebGL 2.
// Grafikstufen: leicht, mittel, hoch. Ohne eigene Wahl startet "mittel" und geht bei zu wenig Bildern auf "leicht".
import * as T from 'drei';
import { HANDY } from './geraet.js?v=v0.17';

// Handy: der Bildschirm hat zwei bis drei Bildpunkte je CSS-Pixel. Dort begrenzt mp (Millionen Bildpunkte) die Auflösung, sonst wäre
// das Bild entweder verwaschen oder viel zu groß. Die Schattenkarte bleibt klein (Safari beendet Seiten mit zu viel Speicher).
export const STUFEN = {
  leicht: { pixel: 0.75, mp: 0.55, welt: 2048, kanten: false, lampen: 3 },
  mittel: { pixel: 1, mp: 1.05, welt: 4096, kanten: true, lampen: 6 },
  hoch: { pixel: 2, mp: 1.8, welt: 4096, kanten: true, lampen: 8 },
};
const SCHLUESSEL = 'vaultline.grafik';

export function gewaehlteStufe() {
  try { const s = localStorage.getItem(SCHLUESSEL); if (STUFEN[s]) return { stufe: s, eigen: true }; } catch (e) { /* ohne Speicher */ }
  return { stufe: 'mittel', eigen: false };
}
export function stufeMerken(s) { try { localStorage.setItem(SCHLUESSEL, s); } catch (e) { /* ohne Speicher */ } }

export class Grafik {
  async start(canvas, stufe) {
    this.canvas = canvas;
    this.stufe = stufe;
    // Handy: WebGL 2. WebGPU bleibt in einzelnen Safari-Versionen schwarz, ohne einen Fehler zu melden (?webgpu schaltet es ein)
    const q = new URLSearchParams(location.search), webgl = q.has('webgl') || (HANDY && !q.has('webgpu'));
    this.r = new T.WebGPURenderer({ canvas, antialias: STUFEN[stufe].kanten, forceWebGL: webgl, powerPreference: 'high-performance' });
    await this.r.init();
    // Grafikfehler zählen: Gerät verloren oder viele Prüffehler hintereinander = das Bild steht, obwohl das Spiel läuft.
    // Dann meldet beiStoerung (start.js lädt einmal mit WebGL 2 neu), statt ein Standbild zu lassen.
    this.gpuFehler = [];
    this.beiStoerung = null;
    const stoerung = grund => { if (this._gestoert) return; this._gestoert = true; console.error('Grafik gestört:', grund); this.beiStoerung?.(grund); };
    this.r.onDeviceLost = info => stoerung('Gerät verloren: ' + (info?.message || ''));
    this.r.onError = info => {
      console.error('Grafikfehler:', info?.type, info?.message);
      const t = performance.now(); this.gpuFehler = this.gpuFehler.filter(x => t - x < 3000); this.gpuFehler.push(t);
      if (this.gpuFehler.length >= 12) stoerung('Grafikfehler in Folge: ' + (info?.message || ''));
    };
    this.backend = this.r.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
    this.r.toneMapping = T.NoToneMapping;   // die Farben stecken fertig in den Stoffen (stoffe.js)
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFShadowMap;

    this.szene = new T.Scene();
    this.kamera = new T.PerspectiveCamera(64, 1, 0.05, 600);
    this.sonne = new T.DirectionalLight('#ffffff', 1);   // das Mondlicht, siehe nachtLicht()
    this.sonne.castShadow = true;
    this.szene.add(this.sonne, this.sonne.target);
    this.mondRichtung = new T.Vector3(0, 1, 0);

    this.stufeSetzen(stufe);
    addEventListener('resize', () => this.groesse());
    // Safari ändert die Höhe auch ohne resize (Leisten ein und aus, Drehen)
    new ResizeObserver(() => this.groesse()).observe(canvas);
    this.groesse();
  }

  // Nacht (v0.10): das Mondlicht ist ein weißes Richtungslicht (die Farben stecken in den Stoffen, stoffe.js). Der Schatten der
  // unbewegten Stadt wird einmal in eine große Karte gerechnet (feld = halbe Kantenlänge in m um mitte, auch als [Breite, Höhe]), danach kostet er je
  // Bild nichts mehr. Die Figur hat ihr eigenes kleines Schattenlicht (Schicht 2), das ihr folgt: scharf und billig.
  nachtLicht(richtung, { mitte = new T.Vector3(), feld = 140, zahlen = null, weit = 300 } = {}) {
    this.lampenUniform = zahlen; this.mondRichtung = richtung;
    const s = this.sonne, k = s.shadow.camera, w = STUFEN[this.stufe];
    const [fb, fh] = Array.isArray(feld) ? feld : [feld, feld]; this.feldForm = fb / fh;   // breiter als hoch: mehr Spalten, gleich feine Schatten
    k.left = -fb; k.right = fb; k.top = fh; k.bottom = -fh; k.near = 1; k.far = weit * 2 + 20; k.layers.set(1); k.updateProjectionMatrix();
    s.shadow.mapSize.set(Math.round(this.weltSchatten(w) * this.feldForm / 64) * 64, this.weltSchatten(w)); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.09;
    s.target.position.copy(mitte); s.position.copy(mitte).addScaledVector(richtung, weit);
    s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;
    const f = this.figurLicht = new T.DirectionalLight('#ffffff', 1);
    f.userData.nurFigur = true; f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.002; f.shadow.normalBias = 0.01;
    const c = f.shadow.camera; c.left = -3; c.right = 3; c.top = 3; c.bottom = -3; c.near = 1; c.far = 90; c.layers.set(2);
    this.szene.add(f, f.target);
    this.lampenSetzen();
  }
  lampenSetzen() { if (this.lampenUniform) this.lampenUniform.value = STUFEN[this.stufe].lampen; }

  stufeSetzen(stufe) {
    this.stufe = stufe;
    const s = STUFEN[stufe];
    this.skala = 1;
    // Nur die Größe setzen: der Schatten-Knoten passt sein Ziel beim nächsten Bild selbst an. Früher wurde das Ziel hier
    // weggeworfen (Weg aus dem alten Renderer): mit WebGPU zeigten die Materialien danach auf zerstörte Texturen, jedes Bild
    // scheiterte an der Prüfung und das Bild blieb stehen (Standbild nach Grafikwechsel, Rückmeldung 09.12.)
    this.sonne.shadow.mapSize.set(Math.round(this.weltSchatten(s) * (this.feldForm || 1) / 64) * 64, this.weltSchatten(s)); this.sonne.shadow.needsUpdate = true; this.lampenSetzen();
    this.nachbild?.stufeSetzen(stufe);
    this.groesse();
  }

  // Auflösung passt sich an (auch auf „hoch“): unter etwa 40 Bildern/s rechnet das Bild mit weniger Pixeln (bis 55 %),
  // mit Luft wieder mehr. Schatten, Effekte und Sichtweite bleiben, nur die Pixelzahl sinkt. f = Anteil 0,55 … 1.
  aufloesung(f) {
    f = Math.max(0.55, Math.min(1, f));
    if (Math.abs(f - (this.skala ?? 1)) < 0.01) return;
    this.skala = f;
    this.groesse();
  }

  weltSchatten(s) { return HANDY ? Math.min(2048, s.welt) : s.welt; }
  // Bildpunkte je CSS-Pixel aus Stufe, Bildschirm und nachgeführter Auflösung
  dichte(b, h) {
    const s = STUFEN[this.stufe], d = devicePixelRatio || 1;
    return Math.min(d, HANDY ? Math.sqrt(s.mp * 1e6 / Math.max(1, b * h)) : s.pixel) * (this.skala ?? 1);
  }
  groesse() {
    const b = this.breite = this.canvas.clientWidth || innerWidth, h = this.hoehe = this.canvas.clientHeight || innerHeight, d = this.dichte(b, h);
    if (Math.abs(d - this.r.getPixelRatio()) > 1e-4) this.r.setPixelRatio(d);
    this.r.setSize(b, h, false);
    this.kamera.aspect = b / Math.max(1, h);
    this.kamera.updateProjectionMatrix();
  }

  // Das kleine Schattenlicht der Figur folgt ihr
  lichtFolgen(p) { const f = this.figurLicht; if (!f) return; f.target.position.set(p.x, p.y + 0.6, p.z); f.position.copy(f.target.position).addScaledVector(this.mondRichtung, 12); }

  // Beim Laden einmal alles zeichnen, auch was hinter der Kamera liegt oder noch versteckt ist (Seil, Aufschlag, Bänder, zweites
  // Viertel). Sonst übersetzt der Browser Shader und lädt Netze hoch, wenn sie zum ersten Mal ins Bild kommen: das ruckt beim ersten
  // Haken und beim Umdrehen. In Gruppen über mehrere Bilder, damit das Laden nie lange stockt.
  async vorwaermen(melden = null, gruppe = 60) {
    if (this.nachbild?.an) await this.nachbild.uebersetzen(); else try { await this.r.compileAsync(this.szene, this.kamera); } catch (e) { /* zeichnet dann beim ersten Bild */ }
    const versteckt = [], netze = [];
    this.szene.traverse(o => { if (!o.visible) versteckt.push(o); if (o.geometry && o.frustumCulled) netze.push(o); });
    for (const o of versteckt) o.visible = true;
    try {
      for (let i = 0; i < Math.max(1, netze.length); i += gruppe) {
        const teil = netze.slice(i, i + gruppe);
        for (const o of teil) o.frustumCulled = false;
        try { this.bild(); } finally { for (const o of teil) o.frustumCulled = true; }
        melden?.(Math.min(1, (i + gruppe) / Math.max(1, netze.length)));
        await new Promise(r => setTimeout(r));
      }
    } finally { for (const o of versteckt) o.visible = false; }
    this.bild();
  }

  // Mit Nachbild (Umrisse, Leuchten, Tempo-Zug) über die Pipeline, sonst direkt
  bild() { if (this.nachbild?.an) this.nachbild.render(); else this.r.render(this.szene, this.kamera); }
}

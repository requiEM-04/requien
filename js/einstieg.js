// Einstieg: erst das Hauptmenü (Start, Einstellungen), „Start“ lädt das Testgelände.
// Mit ?ohnefang (automatische Prüfungen) oder ?direkt geht es gleich ins Spiel.
import './browser_tasten.js?v=v0.8';
import { tonZeile, tonAnwenden, tonLesen } from './ton_einstellung.js?v=v0.8';
import { RUHE, ruheSetzen } from './ruhe.js?v=v0.8';

const P = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const GRAFIK = 'vaultline.grafik';   // gleicher Schlüssel wie grafik.js (ohne drei.js zu laden)
const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const schreib = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher */ } };
const spiel = () => import('./start.js?v=v0.8');

// Was das Spiel gleich braucht, schon während des Menüs in den Zwischenspeicher holen (nur laden, nicht auswerten)
const VORAUS = [
  '../vendor/gpu/drei-gpu.js?v=r187', '../vendor/gpu/rapier.js?v=0.21.0',
  '../modelle/koerper/mann.glb', '../modelle/clips/bewegung_clips_v2.glb', '../modelle/clips/bewegung_varianten.glb', '../modelle/clips/sprint7.glb',
];
function vorausLaden() {
  for (const u of VORAUS) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(u, import.meta.url).href; document.head.appendChild(l); }
}

if (P.has('ohnefang') || P.has('direkt')) spiel();
else menue();

function menue() {
  const laden = $('#laden'), hm = $('#hauptmenue');
  laden.hidden = true;
  hm.hidden = false;
  document.body.classList.add('menue-da');
  tonAnwenden(tonLesen());
  const tafel = hm.querySelector('[data-tafel="einstellungen"]'), nav = hm.querySelector('nav');
  const tafelAuf = an => { tafel.hidden = !an; nav.hidden = an; document.body.classList.toggle('einstellungen-offen', an); };

  // Start = Stadtviertel, „Hochhäuser“ = Übungsgelände, „Testgelände“ = graues Testgelände (start.js liest window.__vlKarte)
  for (const k of hm.querySelectorAll('[data-spiel]')) k.addEventListener('click', () => {
    window.__vlKarte = k.dataset.spiel || 'viertel';
    hm.remove(); document.body.classList.remove('menue-da', 'einstellungen-offen');
    laden.hidden = false; spiel();
  });
  $('#hauptmenue [data-einstellungen]').addEventListener('click', () => tafelAuf(true));
  tafel.querySelector('.zurueck').addEventListener('click', () => tafelAuf(false));
  // Esc und Maus-Zurück (browser_tasten.js schickt Esc) schließen die Tafel
  addEventListener('keydown', e => { if (e.code === 'Escape' && !tafel.hidden && hm.isConnected) tafelAuf(false); });

  // Grafik: gemerkte Stufe, ohne Wahl „mittel“ (das Spiel stellt bei zu wenig Bildern selbst auf „leicht“)
  const gk = [...tafel.querySelectorAll('[data-wahl="grafik"] button')];
  const gZeigen = () => { const s = lies(GRAFIK) || 'mittel'; gk.forEach(b => b.classList.toggle('an', b.dataset.wert === s)); };
  gk.forEach(b => b.onclick = () => { schreib(GRAFIK, b.dataset.wert); gZeigen(); });
  gZeigen();
  // Blitze und Wackeln (ruhe.js), Töne (ton_einstellung.js): gleiche Wahl wie in der Pause
  for (const art of ['blitze', 'wackeln']) {
    const k = [...tafel.querySelectorAll(`[data-wahl="${art}"] button`)];
    const zeigen = () => k.forEach(b => b.classList.toggle('an', b.dataset.wert === RUHE[art]));
    k.forEach(b => b.onclick = () => { ruheSetzen(art, b.dataset.wert); zeigen(); });
    zeigen();
  }
  const z = tafel.querySelector('[data-ton]');
  tonZeile({ knopf: z.querySelector('[data-ton-aus]'), regler: z.querySelector('[data-ton-regler]'), zahl: z.querySelector('[data-ton-zahl]') });

  // Leerlauf nutzen: Spiel-Dateien vorladen
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(vorausLaden);
}

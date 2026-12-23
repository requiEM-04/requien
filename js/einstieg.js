// Einstieg: erst das Hauptmenü über der gezeichneten Kulisse (kulisse.js), „Spielen“ lädt das Viertel.
// Danach der Ladebildschirm über derselben Kulisse: Balken mit Prozent, Tipps zum Bewegen. Ist das Spiel da
// (start.js blendet #laden aus), blendet die Kulisse weich aus und hält an.
// Mit ?ohnefang (automatische Prüfungen) geht es ohne Kulisse gleich ins Spiel, mit ?direkt ohne Menü.
import './browser_tasten.js?v=v0.10';
import { tonZeile, tonAnwenden, tonLesen } from './ton_einstellung.js?v=v0.10';
import { RUHE, ruheSetzen } from './ruhe.js?v=v0.10';
import { kulisseStarten } from './kulisse.js?v=v0.10';

const P = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const GRAFIK = 'vaultline.grafik';   // gleicher Schlüssel wie grafik.js (ohne drei.js zu laden)
const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const schreib = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher */ } };
const RUHIG = P.has('ruhig') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let kulisse = null;
const spiel = () => import('./start.js?v=v0.10');

// Was das Spiel gleich braucht, schon während des Menüs in den Zwischenspeicher holen (nur laden, nicht auswerten)
const VORAUS = [
  '../vendor/gpu/drei-gpu.js?v=r187', '../vendor/gpu/rapier.js?v=0.21.0',
  '../modelle/koerper/mann.glb', '../modelle/clips/bewegung_clips_v2.glb', '../modelle/clips/bewegung_varianten.glb', '../modelle/clips/sprint7.glb',
];
function vorausLaden() {
  for (const u of VORAUS) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(u, import.meta.url).href; document.head.appendChild(l); }
}

// ---------- Ort je Karte (Ladebildschirm und Pause) ----------
const ORTE = {
  viertel: ['Glockenhof', 'Dächer, Glockenturm, Wandläufe, Anker, Schienen und Gold-Splitter bei Nacht'],
  hochhaus: ['Hochhäuser', 'Übungsgelände: Anker, schräge Hochhäuser, Lauf-Wände und Schienen'],
  test: ['Testgelände', 'Laufen, Springen, Slide-Kette, Luft-Dash, Wurfhaken, Wandlauf, Gleiten, Tempobahn und Parkour'],
};
function ortSetzen() {
  const [name, unter] = ORTE[P.get('karte') || window.__vlKarte] || ORTE.viertel;
  $('#ladeOrt').textContent = name;
  $('#pauseTitel').textContent = name;
  $('#pauseUnter').textContent = unter;
}

// ---------- Ladebildschirm ----------
const TIPPS = [
  'Halte E oder die rechte Maus, solange ein oranger Ring zu sehen ist: Du schwingst am Anker.',
  'Lass das Seil kurz nach dem tiefsten Punkt los, dann trägt dich der Schwung am weitesten.',
  'C aus dem Lauf startet einen Slide. Springst du daraus ab, nimmst du Tempo mit.',
  'Halte C gedrückt: Beim Landen geht es gleich wieder in den Slide, bis zum Höchsttempo.',
  'Spring schräg an eine Wand mit orangem Streifen und halte W: Du läufst an ihr entlang.',
  'Orange Schienen tragen dich von selbst. Bergab wird es schneller, Leertaste springt ab.',
  'Nach Wand, Schiene oder Haken sind Doppelsprung und Luft-Dash wieder frei.',
  'Umschalt in der Luft: ein Luft-Dash nach vorn, einmal je Sprung.',
  'Orange heißt: Hier kannst du dich bewegen. Gold heißt: Hier gibt es etwas zu holen.',
  'Goldene Splitter schicken einen Lichtstrahl nach oben. So findest du sie von Weitem.',
  'T bringt dich zum letzten Kontrollpunkt zurück.',
  'Tab öffnet die Regler: Tempo, Sprung und Kamera nach deinem Geschmack.',
];
function ladenZeigen() {
  ortSetzen();
  const laden = $('#laden'), tipp = $('#ladeTipp'), balken = $('#ladeBalken'), prozent = $('#ladeProzent'), text = $('#ladeText');
  laden.hidden = false;
  if (text.textContent === 'Starte …') text.textContent = 'Lade Spiel …';
  // Prozent folgt dem Balken (start.js setzt nur Breite und Text)
  const zahl = () => { const w = parseFloat(balken.style.width) || 0; prozent.textContent = Math.round(w) + ' %'; };
  new MutationObserver(zahl).observe(balken, { attributes: true, attributeFilter: ['style'] });
  zahl();
  // Bis start.js den ersten Schritt meldet, kriecht der Balken ein wenig (Module laden)
  let kriech = 0;
  const kriechen = setInterval(() => { if (parseFloat(balken.style.width || 0) >= 5 || laden.hidden) return clearInterval(kriechen); kriech = Math.min(4, kriech + 0.5); balken.style.width = kriech + '%'; }, 300);
  // Tipps: wechseln alle 4,6 s, tippen sich ein (ruhig: stehen sofort da)
  let nr = Math.floor(Math.random() * TIPPS.length), tipper = 0;
  const naechster = () => {
    if (laden.hidden) { clearInterval(wechsel); clearInterval(tipper); return; }
    const satz = TIPPS[nr++ % TIPPS.length];
    clearInterval(tipper);
    if (RUHIG) { tipp.textContent = satz; return; }
    let k = 0; tipp.textContent = '';
    tipper = setInterval(() => { k += 2; tipp.textContent = satz.slice(0, k); if (k >= satz.length) clearInterval(tipper); }, 26);
  };
  naechster();
  const wechsel = setInterval(naechster, 4600);
  // Hängt es (60 s ohne Fertig), Hinweis mit „Neu laden“
  setTimeout(() => { if (!laden.hidden) $('#ladeHinweis').hidden = false; }, 60000);
  $('#ladeNeu').onclick = () => location.reload();
}
// Spiel da (start.js blendet #laden aus, oder die Fehlertafel kommt): Kulisse weich ausblenden und anhalten
function kulisseWeg() {
  const k = $('#kulisse');
  if (k.classList.contains('weg')) return;
  k.classList.add('weg');
  setTimeout(() => kulisse?.stop(), 800);
}
const spielFertig = () => $('#ladeText').textContent === 'Fertig' || !$('#fehler').hidden;
function kulisseBeimSpielWeg() {
  const laden = $('#laden');
  new MutationObserver(() => {
    const hm = $('#hauptmenue');
    if (laden.hidden && (!hm || hm.hidden)) kulisseWeg();
  }).observe(laden, { attributes: true, attributeFilter: ['hidden'] });
}

function menue() {
  const laden = $('#laden'), hm = $('#hauptmenue');
  laden.hidden = true;
  hm.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('menue-da')));
  tonAnwenden(tonLesen());
  const tafel = hm.querySelector('[data-tafel="einstellungen"]'), nav = hm.querySelector('nav');
  const tafelAuf = an => { tafel.hidden = !an; nav.hidden = an; document.body.classList.toggle('einstellungen-offen', an); };

  // Start = Stadtviertel, „Hochhäuser“ = Übungsgelände, „Testgelände“ = graues Testgelände (start.js liest window.__vlKarte)
  // Aufbruch: Menü weicht, Kulisse rückt näher, dann der Ladebildschirm über derselben Szene; das Spiel lädt schon los
  let los = false;
  for (const k of hm.querySelectorAll('[data-spiel]')) k.addEventListener('click', () => {
    if (los) return; los = true;
    window.__vlKarte = k.dataset.spiel || 'viertel';
    document.body.classList.add('aufbruch');
    kulisse?.aufbruch();
    spiel();
    setTimeout(() => {
      hm.remove(); document.body.classList.remove('menue-da', 'einstellungen-offen', 'aufbruch');
      if (spielFertig()) kulisseWeg(); else ladenZeigen();
    }, RUHIG ? 0 : 380);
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

// ---------- Los ----------
if (!P.has('ohnefang')) {
  try { kulisse = kulisseStarten($('#kulisse'), { ruhig: RUHIG }); } catch (e) { console.warn('Kulisse:', e); }
  kulisseBeimSpielWeg();
} else $('#kulisse').classList.add('weg');
if (P.has('ohnefang')) { ortSetzen(); spiel(); }
else if (P.has('direkt')) { ladenZeigen(); spiel(); }
else menue();


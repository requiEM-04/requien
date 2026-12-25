// Einstieg: erst das Hauptmenü über der gezeichneten Kulisse (kulisse.js), „Spielen“ lädt das Viertel.
// Danach der Ladebildschirm über derselben Kulisse: Balken mit Prozent, Tipps zum Bewegen. Ist das Spiel da
// (start.js blendet #laden aus), blendet die Kulisse weich aus und hält an.
// Mit ?ohnefang (automatische Prüfungen) geht es ohne Kulisse gleich ins Spiel, mit ?direkt ohne Menü.
import './browser_tasten.js?v=v0.17';
import { art } from './geraet.js?v=v0.17';
import { padText } from './pad.js?v=v0.17';
import './padmenue.js?v=v0.17';
import { einstellungenBauen } from './einstellungen.js?v=v0.17';
import { musikStart } from './musik.js?v=v0.17';
import { kulisseStarten } from './kulisse.js?v=v0.17';

const P = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const RUHIG = P.has('ruhig') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let kulisse = null;
const spiel = () => import('./start.js?v=v0.17');

// Was das Spiel gleich braucht, schon während des Menüs in den Zwischenspeicher holen (nur laden, nicht auswerten)
const VORAUS = [
  '../vendor/gpu/drei-gpu.js?v=r187', '../vendor/gpu/rapier.js?v=0.21.0',
  '../modelle/figur/laeufer.glb',
];
function vorausLaden() {
  for (const u of VORAUS) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(u, import.meta.url).href; document.head.appendChild(l); }
}

// ---------- Ort je Karte (Ladebildschirm und Pause) ----------
const ORTE = {
  viertel: ['Glockenhof', 'Finde die goldenen Splitter und die acht versteckten Sternlichter. Im Norden liegt der Windhafen.'],
  hochhaus: ['Hochhäuser', 'Übe Schwünge zwischen den Türmen: Anker an jeder Fassade, Schienen und schräge Dächer.'],
  test: ['Testgelände', 'Rampen, Tempobahn, Hakenstrecke und ein Parkour auf Zeit.'],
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
  'Lass das Seil los, wenn es wieder steil nach oben geht. Ein oranger Ring zeigt: genau im richtigen Moment.',
  'C aus dem Lauf startet einen Slide. Springst du daraus ab, nimmst du Tempo mit.',
  'Halte C gedrückt: Beim Landen geht es gleich wieder in den Slide, bis zum Höchsttempo.',
  'Spring schräg an eine Wand mit orangen Winkeln und halte W: Du läufst an ihr entlang.',
  'Leertaste direkt an einer Wand stößt dich ab, bis zu dreimal hintereinander.',
  'Mit Schwung gegen eine Kante? Halte W: Du ziehst dich hoch und läufst einfach weiter.',
  'Orange Schienen tragen dich von selbst. Bergab wird es schneller, Leertaste springt ab.',
  'Nach Wand, Schiene oder Haken sind Doppelsprung und Dash wieder frei. Die zwei Rauten unten zeigen es.',
  'Am Seil siehst du schon den nächsten Anker. Loslassen, zielen, wieder greifen.',
  'Orange trägt dich. Gold heißt: Hier gibt es etwas zu holen.',
  'Über weit entfernten Splittern steht ein goldener Lichtstrich.',
  'Blauer Wind über einem Gitter trägt dich hinauf. Mit Tempo hindurch wirft er dich weit.',
  'Gestreiftes Segeltuch federt. Halte Springen, dann geht es noch höher.',
  'Hinter dem Glockenturm liegt der Windhafen. Eine Fähre legt am Garten-Dach im Norden ab.',
  'Östlich vom Windhafen liegt die Sturmklamm. Vom Glockenhof führt eine orange Schiene ans Tor.',
  'Mit Anlauf geht es über Kisten und Mauern von selbst hinweg, der Schwung bleibt.',
  'Weck die Stadt: Mit jedem Splitter gehen mehr Fenster an. Ab der Hälfte erwacht das Wahrzeichen des Viertels.',
  'Findest du länger nichts, fliegt ein goldener Vogel zum nächsten Splitter voraus.',
  'Zwölf Sternlichter sind versteckt. In der Pause unter „Funde“ steht zu jedem ein Hinweis.',
];
const TIPPS_TOUCH = [
  'Halte den Haken-Knopf, solange ein oranger Ring zu sehen ist: Du schwingst am Anker.',
  'Zieh den Daumen beim Halten einfach weiter: So schaust du schon zum nächsten Anker.',
  'Lass das Seil los, wenn es wieder steil nach oben geht. Ein oranger Ring zeigt: genau im richtigen Moment.',
  'Linker Daumen weit nach außen heißt rennen, nur ein wenig heißt laufen.',
  'Der Tempo-Knopf ist am Boden ein Slide und in der Luft ein Dash.',
  'Bleibt der Tempo-Knopf bis zur Landung gedrückt, geht es gleich in den nächsten Slide.',
  'Spring schräg an eine Wand mit orangen Winkeln und lenke weiter darauf zu: Du läufst an ihr entlang.',
  'Springen direkt an einer Wand stößt dich ab, bis zu dreimal hintereinander.',
  'Orange Schienen tragen dich von selbst. Bergab wird es schneller, Springen löst dich.',
  'Nach Wand, Schiene oder Haken sind Doppelsprung und Dash wieder frei. Blasse Knöpfe sind gerade verbraucht.',
  'Orange trägt dich. Gold heißt: Hier gibt es etwas zu holen.',
  'Über weit entfernten Splittern steht ein goldener Lichtstrich.',
  'Blauer Wind über einem Gitter trägt dich hinauf. Mit Tempo hindurch wirft er dich weit.',
  'Gestreiftes Segeltuch federt. Halte Springen, dann geht es noch höher.',
  'Hinter dem Glockenturm liegt der Windhafen. Eine Fähre legt am Garten-Dach im Norden ab.',
  'Östlich vom Windhafen liegt die Sturmklamm. Vom Glockenhof führt eine orange Schiene ans Tor.',
  'Mit Anlauf geht es über Kisten und Mauern von selbst hinweg, der Schwung bleibt.',
  'Weck die Stadt: Mit jedem Splitter gehen mehr Fenster an. Ab der Hälfte erwacht das Wahrzeichen des Viertels.',
  'Findest du länger nichts, fliegt ein goldener Vogel zum nächsten Splitter voraus.',
  'Zwölf Sternlichter sind versteckt. In der Pause unter „Funde“ steht zu jedem ein Hinweis.',
];
// mit dem Controller: gleiche Reihenfolge, die letzten zehn gelten für alle
const TIPPS_PAD = [
  'Halte {R2}, solange ein oranger Ring zu sehen ist: Du schwingst am Anker.',
  '{L1} springt genau wie {A}. So bleiben beide Daumen auf den Sticks.',
  'Lass das Seil los, wenn es wieder steil nach oben geht. Ein oranger Ring zeigt: genau im richtigen Moment.',
  'Linker Stick ganz nach außen heißt rennen, nur ein wenig heißt gehen.',
  '{L2} ist am Boden ein Slide und in der Luft ein Dash.',
  'Bleibt {L2} bis zur Landung gedrückt, geht es gleich in den nächsten Slide.',
  'Spring schräg an eine Wand mit orangen Winkeln und lenke weiter darauf zu: Du läufst an ihr entlang.',
  'Springen direkt an einer Wand stößt dich ab, bis zu dreimal hintereinander.',
  'Drück den rechten Stick hinein: Die Kamera springt hinter dich.',
  'Nach Wand, Schiene oder Haken sind Doppelsprung und Dash wieder frei. Die zwei Rauten unten zeigen es.',
  ...TIPPS_TOUCH.slice(-10),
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
    const a = art(), tipps = a === 'pad' ? TIPPS_PAD : a === 'touch' ? TIPPS_TOUCH : TIPPS, satz = tipps[nr++ % tipps.length];
    clearInterval(tipper);
    if (satz.includes('{')) { tipp.innerHTML = padText(satz); return; }   // mit Tastenbildern: steht sofort da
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

  einstellungenBauen(tafel.querySelector('[data-einstellungs-zeilen]'));

  // Leerlauf nutzen: Spiel-Dateien vorladen
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(vorausLaden);
}

// ---------- Los ----------
if (!P.has('ohnefang')) {
  try { kulisse = kulisseStarten($('#kulisse'), { ruhig: RUHIG }); } catch (e) { console.warn('Kulisse:', e); }
  kulisseBeimSpielWeg();
  musikStart();
} else $('#kulisse').classList.add('weg');
if (P.has('ohnefang')) { ortSetzen(); spiel(); }
else if (P.has('direkt')) { ladenZeigen(); spiel(); }
else menue();


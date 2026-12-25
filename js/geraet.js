// Welches Gerät spielt? art() = 'maus' | 'touch' | 'pad' ist die Eingabe, die gerade benutzt wird; danach richten sich alle Texte
// (.nur-maus, .nur-touch, .nur-pad, .nicht-maus). Sie wechselt jederzeit, auch mitten im Spiel.
// TOUCH.an = ohne Controller wird mit Fingern bedient (Seite trägt dann body.touch, daran hängen auch die Maße fürs Handy).
// PAD.an = zuletzt kam die Eingabe vom Controller (pad.js, body.pad zusätzlich zu body.touch).
// HANDY = Finger sind die Haupteingabe: andere Grafikgrenzen (grafik.js), unabhängig davon, was zuletzt benutzt wurde.
const grob = matchMedia('(pointer: coarse)').matches;
export const HANDY = grob;
// iPadOS meldet sich als Mac, hat aber Finger
export const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
// vom Home-Bildschirm gestartet: ganzer Bildschirm ohne Browserleisten
export const EIGENES_FENSTER = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

const lies = k => { try { return localStorage.getItem('requien.' + k); } catch (e) { return null; } };
const merke = (k, w) => { try { localStorage.setItem('requien.' + k, w); } catch (e) { /* ohne Speicher */ } };

export const TOUCH = { an: grob, folgt: lies('kamerafolgt') !== 'aus', zweiKnoepfe: lies('seilknoepfe') === 'zwei' };
// Kamera im Kampf (gilt für alle Geräte): fest = sie hält das Requiem von selbst im Bild. Ohne eigene Wahl mit Fingern und Controller an,
// mit der Maus aus. ich = Sicht aus den Augen der Figur
const fest = lies('blickfest');
export const SICHT = { wahl: fest === 'an' || fest === 'aus' ? fest : null, get fest() { return this.wahl ? this.wahl === 'an' : art() !== 'maus'; }, ich: lies('sicht') === 'ich' };
export function festSetzen(an) { SICHT.wahl = an ? 'an' : 'aus'; merke('blickfest', SICHT.wahl); }
export function sichtSetzen(ich) { SICHT.ich = ich; merke('sicht', ich ? 'ich' : 'schulter'); }
export function knoepfeSetzen(zwei) { TOUCH.zweiKnoepfe = zwei; merke('seilknoepfe', zwei ? 'zwei' : 'einer'); document.body.classList.toggle('zwei-seile', zwei); }
// Sprunghilfe: wer im Rennen über eine Kante ins Tiefe läuft, springt von selbst ab. Ohne eigene Wahl mit Fingern an, sonst aus
const kante = lies('kantensprung');
export const HILFE = { wahl: kante === 'an' || kante === 'aus' ? kante : null, get kante() { return this.wahl ? this.wahl === 'an' : art() === 'touch'; } };
export function kanteSetzen(an) { HILFE.wahl = an ? 'an' : 'aus'; merke('kantensprung', HILFE.wahl); }
export function folgtSetzen(an) { TOUCH.folgt = an; merke('kamerafolgt', an ? 'an' : 'aus'); }

// blick = Tempo des rechten Sticks, umkehren = hoch und runter getauscht; zuletzt = Zeitpunkt der letzten Controller-Eingabe
const blick = parseFloat(lies('padblick'));
export const PAD = { an: false, zuletzt: -1e9, blick: Number.isFinite(blick) ? Math.max(0.3, Math.min(2, blick)) : 1, umkehren: lies('padumkehren') === 'an', ruettelt: lies('ruetteln') !== 'aus' };
export function padMerken(neu) { Object.assign(PAD, neu); merke('padblick', PAD.blick.toFixed(2)); merke('padumkehren', PAD.umkehren ? 'an' : 'aus'); merke('ruetteln', PAD.ruettelt ? 'an' : 'aus'); }

export const art = () => PAD.an ? 'pad' : TOUCH.an ? 'touch' : 'maus';
const hoerer = [];
export const beiWechsel = f => hoerer.push(f);
export function geraetSetzen({ pad = PAD.an, touch = TOUCH.an }) {
  if (pad === PAD.an && touch === TOUCH.an) return;
  PAD.an = pad; TOUCH.an = touch; zeigen(); for (const f of hoerer) f(art());
}
const zeigen = () => { document.body.classList.toggle('touch', TOUCH.an); document.body.classList.toggle('pad', PAD.an); };
zeigen(); document.body.classList.toggle('zwei-seile', TOUCH.zweiKnoepfe);
document.body.classList.toggle('ios-browser', IOS && !EIGENES_FENSTER);

// Im Menü zählt jede Berührung und jeder Klick. Mitten im Spiel nimmt ein Finger auf dem Laptop-Bildschirm nicht die Maus weg,
// vom Controller geht es aber sofort zurück zu Finger oder Maus.
addEventListener('pointerdown', e => {
  if (document.body.classList.contains('gefangen') && (!PAD.an || (document.pointerLockElement && e.pointerType !== 'mouse'))) return;
  geraetSetzen({ pad: false, touch: e.pointerType !== 'mouse' });
}, { capture: true, passive: true });
// Manche Browser schicken zu Controller-Knöpfen auch Pfeiltasten: Tasten direkt nach dem Controller zählen nicht als Wechsel
addEventListener('keydown', e => { if (PAD.an && e.isTrusted && e.code && performance.now() - PAD.zuletzt > 200) geraetSetzen({ pad: false }); }, true);
let mausWeg = 0, mausZeit = 0;
addEventListener('mousemove', e => {
  if (!PAD.an || HANDY) return;
  if (e.timeStamp - mausZeit > 250) mausWeg = 0;
  mausZeit = e.timeStamp; mausWeg += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
  if (mausWeg > 24) { mausWeg = 0; geraetSetzen({ pad: false, touch: false }); }   // ein Stoß an den Tisch reicht nicht
}, { capture: true, passive: true });
// Safari: kein Zoom mit zwei Fingern (Doppeltippen verhindert touch-action in stil.css)
for (const typ of ['gesturestart', 'gesturechange']) addEventListener(typ, e => e.preventDefault(), { passive: false });

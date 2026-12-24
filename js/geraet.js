// Welches Gerät spielt? TOUCH.an = es wird mit Fingern bedient (Seite trägt dann body.touch, die Texte wechseln über
// .nur-touch und .nur-maus). Startwert aus der Geräteart, danach zählt die letzte Berührung oder der letzte Mausklick im Menü.
// HANDY = Finger sind die Haupteingabe: andere Grafikgrenzen (grafik.js), unabhängig davon, was zuletzt benutzt wurde.
const grob = matchMedia('(pointer: coarse)').matches;
export const HANDY = grob;
// iPadOS meldet sich als Mac, hat aber Finger
export const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
// vom Home-Bildschirm gestartet: ganzer Bildschirm ohne Browserleisten
export const EIGENES_FENSTER = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

const FOLGT = 'vaultline.kamerafolgt';
let folgt = true; try { folgt = localStorage.getItem(FOLGT) !== 'aus'; } catch (e) { /* ohne Speicher */ }
export const TOUCH = { an: grob, folgt };
export function folgtSetzen(an) { TOUCH.folgt = an; try { localStorage.setItem(FOLGT, an ? 'an' : 'aus'); } catch (e) { /* ohne Speicher */ } }

const zeigen = () => document.body.classList.toggle('touch', TOUCH.an);
zeigen();
document.body.classList.toggle('ios-browser', IOS && !EIGENES_FENSTER);
// Mitten im Spiel wechselt die Steuerung nicht (ein Finger auf dem Laptop-Bildschirm nimmt nicht die Maus weg)
addEventListener('pointerdown', e => {
  if (document.body.classList.contains('gefangen')) return;
  const t = e.pointerType !== 'mouse'; if (t !== TOUCH.an) { TOUCH.an = t; zeigen(); }
}, { capture: true, passive: true });
// Safari: kein Zoom mit zwei Fingern (Doppeltippen verhindert touch-action in stil.css)
for (const typ of ['gesturestart', 'gesturechange']) addEventListener(typ, e => e.preventDefault(), { passive: false });

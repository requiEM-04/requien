// Blitze, Wackeln und Blut: „Blitze: Voll · Gedämpft“, „Wackeln: Voll · Halb · Aus“, „Blut: Voll · Wenig“ in Pause und Hauptmenü.
// Gemerkt in requien.blitze / requien.wackeln / requien.blut. Ohne gemerkte Wahl gilt die Systemeinstellung „Bewegung reduzieren“
// (dann Gedämpft und Aus). Die Verbraucher lesen RUHE direkt (kamera.js, nachbild.js, zauberbild.js, start.js).
const SCHLUESSEL = { blitze: 'requien.blitze', wackeln: 'requien.wackeln', blut: 'requien.blut' };
const WERTE = { blitze: ['voll', 'gedaempft'], wackeln: ['voll', 'halb', 'aus'], blut: ['voll', 'wenig'] };
const WACKEL_F = { voll: 1, halb: 0.45, aus: 0 };

// sanft: Blitze gedämpft (Vollbild-Blitz höchstens 0,2 und langsam statt flackernd, Himmel ohne Zucken,
// Blitzlichter schwächer, ohne Flimmern). wackelF: Faktor für Kamerawackeln und Wucht-Farbsäume. blutF: Menge des Bluts im Kampf,
// bei „Wenig“ spritzt auch nichts auf das Bild.
export const RUHE = { blitze: 'voll', wackeln: 'voll', blut: 'voll', sanft: false, wackelF: 1, blutF: 1 };

const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const systemRuhig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

export function ruheLesen(art) {
  const w = lies(SCHLUESSEL[art]);
  if (WERTE[art].includes(w)) return w;
  return art !== 'blut' && systemRuhig() ? (art === 'blitze' ? 'gedaempft' : 'aus') : 'voll';
}
export function ruheSetzen(art, wert, merken = true) {
  if (!WERTE[art]?.includes(wert)) return;
  if (merken) { try { localStorage.setItem(SCHLUESSEL[art], wert); } catch (e) { /* ohne Speicher */ } }
  RUHE[art] = wert;
  RUHE.sanft = RUHE.blitze === 'gedaempft';
  RUHE.wackelF = WACKEL_F[RUHE.wackeln];
  RUHE.blutF = RUHE.blut === 'wenig' ? 0.3 : 1;
}
ruheSetzen('blitze', ruheLesen('blitze'), false);
ruheSetzen('wackeln', ruheLesen('wackeln'), false);
ruheSetzen('blut', ruheLesen('blut'), false);

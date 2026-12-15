// Einstellbare Werte für Bewegung, Sprung und Kamera. Die Regler-Tafel setzt sie später im Spiel,
// gespeichert im Browser unter 'vaultline.werte'. Einheiten: Meter, Sekunden, Grad.
export const STANDARD = {
  gehen: 2.0,            // m/s mit X (Rückmeldung 13.12.: noch langsamer, vorher 2,4 / 5,6 / 8,8, davor 3 / 7 / 11)
  laufen: 4.6,           // m/s normal
  rennen: 8.5,           // m/s mit Umschalt (Vaultline v0.2: schneller als Ashveil 7,2)
  hoechsttempo: 22,      // m/s waagrecht: Deckel für Schwung aus Slide, Sprung, Dash und Hang
  slideSchub: 2.5,       // m/s mehr beim Einstieg in den Slide (aus Lauf oder Landung)
  slideSprung: 2.5,      // m/s mehr beim Sprung aus dem Slide (Slide-Sprung-Kette)
  schwungAbbau: 3,       // m/s² am Boden: so langsam sinkt Überschuss-Tempo, solange die Eingabe nach vorn zeigt
  slidePause: 0.25,      // s nach einem Slide bis zum nächsten (Kette Landung → Slide)
  hakenReichweite: 34,   // m: so weit greift der Wurfhaken (vom Griffpunkt über dem Kopf)
  hakenWinkel: 32,       // °: so weit darf ein Ankerpunkt neben der Bildmitte liegen
  hakenZug: 5,           // m: um so viel zieht das Seil beim Einhaken heran (in 0,3 s)
  hakenSchub: 7,         // m/s²: Schaukeln mit der Eingabe am Seil
  hakenAbsprung: 6,      // m/s nach oben beim Loslassen mit Leertaste
  wandDauer: 1.4,        // s: so lange trägt eine Lauf-Wand (0 = Wandlauf aus)
  wandMin: 5,            // m/s entlang der Wand, damit der Wandlauf beginnt
  wandSchwerkraft: 5,    // m/s² an der Wand (statt der vollen Schwerkraft)
  wandAbsprung: 7.5,     // m/s weg von der Wand beim Absprung
  gleitMin: 9,           // m/s: so schnell gleitet man mindestens auf der Schiene
  gleitReibung: 0.6,     // m/s² Bremsen auf der Schiene (bergab beschleunigt die Schwerkraft)
  rueckwaerts: 1.2,      // m/s rückwärts beim Zielen (Walk_Back passt zu 0,73 m/s)
  beschleunigung: 70,    // m/s² am Boden
  bremsen: 70,           // m/s² am Boden ohne Eingabe
  luftkontrolle: 1.0,    // Anteil der Beschleunigung in der Luft
  drehen: 30,            // wie schnell sich die Figur zur Laufrichtung dreht
  sprunghoehe: 2.15,     // m bei gehaltener Leertaste (Rückmeldung 10.12.)
  doppelsprung: 2.5,     // m, zweiter Sprung in der Luft (0 = aus; Regler-Wert 10.12.)
  luftdash: 6,           // m/s über dem Renntempo beim Luft-Dash (Umschalt in der Luft, 0 = aus)
  dashPause: 1.2,        // s: so lange nach einem Luft-Dash oder Slide kein neuer (Rückmeldung 13.12.: kleiner Cooldown)
  kurzsprung: 0.6,       // Anteil der Steiggeschwindigkeit, der beim frühen Loslassen bleibt
  schwerkraft: 17,       // m/s² beim Steigen
  fallfaktor: 1.3,       // so viel stärker zieht es beim Fallen
  maxfall: 34,           // m/s
  kojote: 0.14,          // s: Springen geht kurz nach dem Verlassen einer Kante noch
  puffer: 0.14,          // s: zu früh gedrückt zählt noch
  kamAbstand: 5.2,       // v0.5: weiter weg, die Figur wirkt kleiner und man sieht mehr vom Weg (Wunsch 15.12.)
  kamHoehe: 1.75,
  kamSchulter: 0.5,
  sichtfeld: 64,
  maus: 1.0,
  mausYUmkehren: false,
  breite: 1.0,           // Figurenbreite (die schlanke Statur aus Blender ist jetzt da)
};

const SCHLUESSEL = 'vaultline.werte';
// Stand der Standardwerte: ändern sie sich (neuer Sprung), gelten gespeicherte Bewegungswerte nicht mehr, Kamera und Maus bleiben
const STAND = 10;
// v0.5: Kamera-Abstand neu (Figur kleiner im Bild), darum bleiben diesmal nur Sichtfeld und Maus
const BLEIBEN = ['sichtfeld', 'maus', 'mausYUmkehren'];
export const W = { ...STANDARD };
try {
  const alt = JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}');
  if (alt._stand === STAND) Object.assign(W, alt);
  else for (const k of BLEIBEN) if (k in alt) W[k] = alt[k];
} catch (e) { /* ohne Speicher */ }
for (const k of Object.keys(W)) if (!(k in STANDARD)) delete W[k];

export function speichern() {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...W, _stand: STAND })); } catch (e) { /* ohne Speicher */ }
}
export function zuruecksetzen() {
  Object.assign(W, STANDARD);
  speichern();
}

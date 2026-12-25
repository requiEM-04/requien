// Einstellbare Werte für Bewegung, Sprung und Kamera. Die Regler-Tafel setzt sie später im Spiel,
// gespeichert im Browser unter 'requien.werte'. Einheiten: Meter, Sekunden, Grad.
export const STANDARD = {
  gehen: 2.0,            // m/s mit X (Rückmeldung 13.12.: noch langsamer, vorher 2,4 / 5,6 / 8,8, davor 3 / 7 / 11)
  laufen: 6.5,           // m/s normal (v0.7: schneller, vorher 5,6 / 4,6)
  rennen: 12.5,          // m/s mit Umschalt (v0.7: schneller, vorher 10,5 / 8,5)
  hoechsttempo: 30,      // m/s waagrecht (v0.7, vorher 25 / 22): Deckel für Schwung aus Slide, Sprung, Dash und Hang
  slideSchub: 3.5,         // m/s mehr beim Einstieg in den Slide (aus Lauf oder Landung)
  slideSprung: 2.5,      // m/s mehr beim Sprung aus dem Slide (Slide-Sprung-Kette)
  schwungAbbau: 1.8,     // m/s² am Boden: so langsam sinkt Überschuss-Tempo, solange die Eingabe nach vorn zeigt (v0.6, vorher 3)
  landeBoost: 0.3,       // Anteil der Fallgeschwindigkeit, der bei der Landung mit Schwung nach vorn geht (höchstens 5 m/s)
  hangBoost: 0.75,       // Anteil des Hangabtriebs, der beim Laufen bergab Tempo gibt (bergauf bremst er halb so stark)
  slidePause: 0.25,      // s nach einem Slide bis zum nächsten (Kette Landung → Slide)
  hakenReichweite: 40,   // m (v0.7, vorher 34): so weit greift der Wurfhaken (vom Griffpunkt über dem Kopf)
  hakenWinkel: 40,       // ° (v0.7, vorher 32): so weit darf ein Ankerpunkt neben der Bildmitte liegen
  hakenZug: 4,           // m: um so viel zieht das Seil beim Einhaken heran (weich in 0,5 s)
  hakenSchub: 9,         // m/s²: Schaukeln mit der Eingabe am Seil
  hakenAbsprung: 7,      // m/s nach oben beim Loslassen mit Leertaste
  hakenPendel: 4,        // m/s² Schwunghilfe in der unteren Hälfte des Pendels (in Flugrichtung)
  hakenLoesSchub: 1.2,   // m/s in Flugrichtung beim Loslassen (dazu kurz weniger Schwerkraft)
  wandDauer: 1.4,        // s: so lange trägt eine Lauf-Wand (0 = Wandlauf aus)
  wandMin: 7,            // m/s entlang der Wand, damit der Wandlauf beginnt
  wandSchwerkraft: 5,    // m/s² an der Wand (statt der vollen Schwerkraft)
  wandAbsprung: 8.5,     // m/s weg von der Wand beim Absprung
  gleitMin: 12,          // m/s: so schnell gleitet man mindestens auf der Schiene
  gleitReibung: 0.6,     // m/s² Bremsen auf der Schiene (bergab beschleunigt die Schwerkraft)
  rueckwaerts: 1.2,      // m/s rückwärts beim Zielen (Walk_Back passt zu 0,73 m/s)
  beschleunigung: 70,    // m/s² am Boden
  bremsen: 70,           // m/s² am Boden ohne Eingabe
  luftkontrolle: 1.0,    // Anteil der Beschleunigung in der Luft
  drehen: 30,            // wie schnell sich die Figur zur Laufrichtung dreht
  sprunghoehe: 3.1,      // m bei gehaltener Leertaste (v0.7: höher, vorher 2,55 / 2,15)
  doppelsprung: 3.5,     // m, zweiter Sprung in der Luft (0 = aus; v0.7, vorher 2,9 / 2,5)
  luftdash: 7,           // m/s über dem Renntempo beim Luft-Dash (Umschalt in der Luft, 0 = aus)
  dashPause: 1.2,        // s: so lange nach einem Luft-Dash oder Slide kein neuer (Rückmeldung 13.12.: kleiner Cooldown)
  kurzsprung: 0.6,       // Anteil der Steiggeschwindigkeit, der beim frühen Loslassen bleibt
  schwerkraft: 20,       // m/s² beim Steigen (v0.7: knackiger, vorher 17)
  fallfaktor: 1.3,       // so viel stärker zieht es beim Fallen
  maxfall: 40,           // m/s
  kojote: 0.14,          // s: Springen geht kurz nach dem Verlassen einer Kante noch
  puffer: 0.14,          // s: zu früh gedrückt zählt noch
  kamAbstand: 6.6,       // r0.2: engeres Bild und mehr Abstand, dadurch wirken Bäume und Requien groß (kampf.js zoomt dazu)
  kamHoehe: 1.95,
  kamSchulter: 0.55,
  sichtfeld: 60,         // senkrecht; waagrecht nie mehr als kamBreit (breite Handys zeigten sonst über 105° und alles wurde klein)
  kamBreit: 90,
  maus: 1.0,
  mausYUmkehren: false,
  breite: 1.0,           // Figurenbreite (die schlanke Statur aus Blender ist jetzt da)
};

const SCHLUESSEL = 'requien.werte';
// Stand der Standardwerte: ändern sie sich (neuer Sprung), gelten gespeicherte Bewegungswerte nicht mehr, Kamera und Maus bleiben
const STAND = 13;
// r0.2: Kamera ganz neu, darum bleibt nur die Maus
const BLEIBEN = ['maus', 'mausYUmkehren'];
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

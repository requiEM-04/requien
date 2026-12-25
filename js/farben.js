// Zentrales Farb-Blatt (Stil-Blatt Vaultline, final 15.12.: „Turm-Stadt bei Nacht“). Effekte und Oberfläche nehmen Farben nur
// von hier, nie feste Werte im Effekt-Code. Stufen je Rolle: [Licht, Mitte, Schatten] (Toon mit 3 harten Stufen).
// Leitfarben fest vergeben: Signalorange = Bewegung nutzbar, Gold = Sammeln, Weiß/Eisblau = Wind und Tempo, Ultramarin = Figur.
export const PALETTE = {
  stein: ['#A39DBD', '#6E6A8E', '#2A2848'],
  dach: ['#C2674A', '#7E3B3A', '#2E1E36'],
  metall: ['#3FA89A', '#1F6E70', '#12304A'],
  himmel: ['#070B22', '#18224F', '#4A3F86'],      // oben → Horizont
  tiefe: ['#4A4F86', '#262A5C', '#0E0F2A'],       // Wolkenmeer, Dunst nach unten
  wolke: ['#6F74A8', '#474C80', '#2A2D5A'],
  // Figur: Ultramarin in drei Abwandlungen, dunkle Hose und Stiefel, heller Saum, Schal in Signalorange (zeigt die Bewegung)
  figur: ['#6C82FF', '#3247C8', '#161C58'],
  figur2: ['#3C4CB4', '#232F86', '#10153F'],
  figur3: ['#8EA0FF', '#4B60DC', '#202A78'],
  figurhell: ['#CFD6FF', '#8E98DC', '#3E4484'],
  hose: ['#4C4F92', '#2C2E68', '#14163E'],
  stiefel: ['#3F3C6E', '#25234C', '#110F2C'],
  riemen: ['#57497A', '#332A54', '#171232'],
  hell: ['#F4EFE6', '#B7B2D2', '#5C588C'],
  tuch: ['#FFA352', '#FF7A1A', '#B3401A'],
  haut: ['#DFA283', '#A9655E', '#553052'],
  haar: ['#5D5688', '#352F5A', '#181433'],
  auge: ['#FFFFFF', '#D5D6F2', '#8085B8'],
  pupille: ['#2A2450', '#1C1838', '#120F28'],
  orange: ['#FFA352', '#FF7A1A', '#B3401A'],
  gold: ['#FFF6D6', '#FFC83A', '#B07A1E'],
  fensterAn: ['#FFE3B0', '#F2C88A'], fensterAus: '#1B1A36',
  // Abwandlungen aus denselben Tönen (v0.10), damit nicht jedes Haus gleich aussieht: kühler Schieferstein, warmer Ziegelstein,
  // Schieferdach, Eisen (Kräne, Rohre, Geländer), Holz, Bewuchs und Glut (Laternenlicht)
  stein2: ['#8E9DC2', '#55628C', '#1E2847'],
  stein3: ['#B08E9C', '#6F5068', '#2C1F3C'],
  schiefer: ['#7A88BC', '#414B7E', '#191F44'],
  eisen: ['#737CA6', '#3A4069', '#151833'],
  holz: ['#9C7A72', '#5D4552', '#241B35'],
  gruen: ['#5FA590', '#2B625F', '#112E3B'],
  // Wald der Riesen: Rinde, Laub im Mondlicht, Schwachstelle am Riesen (diese Farbe nur dort)
  rinde: ['#B3A5AE', '#6E5E78', '#37305A'],
  laub: ['#4F8A86', '#24504F', '#0D2230'],
  maske: ['#F6EEE2', '#BDB0C6', '#665C8E'],
  schwach: ['#B6FF9E', '#4FAE6A', '#0C1A22'],
  lampe: ['#FFE6B4', '#F5B062', '#8A4A3C'],
  mond: '#E6ECFF', mondlicht: '#B8C8FF', fuell: '#3A4A8A', stern: '#DCE4FF',
};
export const FARBEN = {
  wind: { kern: '#FFFFFF', rand: '#BFF1FF' },                 // Wind-Streifen, Tempo-Strahlen
  signal: { licht: PALETTE.orange[0], mitte: PALETTE.orange[1], schatten: PALETTE.orange[2] },
  gold: { kern: PALETTE.gold[0], mitte: PALETTE.gold[1], schatten: PALETTE.gold[2] },
  ui: { grund: '#15132B', schrift: '#F4EFE6', akzent: PALETTE.orange[1] },
};
// '#rrggbb' + Deckkraft → 'rgba(r, g, b, a)' für Canvas-Striche
export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

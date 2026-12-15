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
  figur: ['#6C82FF', '#3247C8', '#161C58'],
  orange: ['#FFA352', '#FF7A1A', '#B3401A'],
  gold: ['#FFF6D6', '#FFC83A', '#B07A1E'],
  fensterAn: ['#FFE3B0', '#F2C88A'], fensterAus: '#1B1A36',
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

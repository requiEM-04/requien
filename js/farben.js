// Zentrales Farb-Blatt (Wald im Morgendunst). Effekte und Oberfläche nehmen Farben nur von hier, nie feste Werte im Effekt-Code.
// Stufen je Rolle: [Licht, Mitte, Schatten], dazwischen läuft das Licht weich (stoffe.js). Alles erdig und verwittert, satte Farbe
// gibt es nur, wo sie etwas bedeutet: Glut-Orange = Seile, Gas, Bewegung. Hellgrün (schwach) = nur Schwachstellen.
export const PALETTE = {
  // Himmel und Dunst: blasse Sonne hinter Wolken
  himmel: ['#8C938F', '#ADAC9D', '#CFC4AB'],      // oben, Mitte, Horizont
  tiefe: ['#A8A08A', '#7F7A68', '#4F4B40'],       // Bodennebel: hell zur Sonne, Mitte, dunkel
  wolke: ['#D6CDB8', '#A9A698', '#83857F'],
  sonnlicht: '#FFE7BC', sonne: '#FFF4DC',
  // Bauten
  stein: ['#A79F8E', '#746D5F', '#3A362F'],
  stein2: ['#9A988E', '#696861', '#35342F'],
  stein3: ['#B5A78D', '#83765F', '#443B2E'],
  sarg: ['#7A5F48', '#4B3829', '#221912'],       // Särge: dunkles, geöltes Holz
  grab: ['#AFA287', '#7E725E', '#40382F'],       // Grabtürme der Stadt: heller, rußiger Kalkstein
  holz: ['#A08A6C', '#695642', '#30281F'],
  schindel: ['#8D8069', '#574D3F', '#28231D'],
  eisen: ['#8F8D86', '#54534F', '#282726'],
  metall: ['#9A8C74', '#615645', '#2C2721'],
  seil: ['#A89470', '#6E5E45', '#362D21'],
  banner: ['#96543F', '#6C3729', '#331A14'],
  hell: ['#DDD2BC', '#A59A85', '#554D40'],
  staub: ['#B7A88C', '#8C7F68', '#5C5344'],
  // Wald
  rinde: ['#A08B6E', '#65543F', '#2C251D'],
  laub: ['#828654', '#4C5236', '#22271C'],
  moos: ['#7F8350', '#4B5031', '#23261A'],
  pilz: ['#C2AE8B', '#8A7758', '#453A2B'],
  // Figur
  kohle: ['#625A4E', '#3D372F', '#1A1613'],      // Kapuze, Kragen, Zipfel: Filz
  leinen: ['#AFA083', '#7B6C53', '#372E23'],     // Steppmantel
  leder: ['#7C5B42', '#4C3627', '#201711'],      // Stiefel, Handschuhe, Armschienen, Riemen, Besatz
  rost: ['#94553A', '#633424', '#2A1610'],       // Schärpe und Kapuzenfutter: der eine Farbton der Figur
  wickel: ['#9A8A6E', '#6B5E49', '#2F281E'],     // Beinwickel, Flicken
  dunkel: ['#4A443D', '#2B2723', '#12100E'],     // Sohlen, Schnallenriemen, Schlauch
  griff: ['#7A5236', '#4A3222', '#20160F'],      // Sichelgriffe
  stahl: ['#C4C2BA', '#7C7B76', '#33332F'],      // Klingen, Greifhaken im Werfer
  kupfer: ['#A9754B', '#6B452B', '#2C1B12'],     // Gaskessel, Rohr am Werfer
  hose: ['#625B4F', '#3B372F', '#1A1815'],
  haut: ['#D2A184', '#97684F', '#4B3027'],
  haar: ['#5A4A3B', '#332921', '#16120F'],
  auge: ['#EFE9DD', '#C9C1B1', '#7E766A'],
  // Requien
  maske: ['#DDD1B8', '#A3967D', '#4F4739'],
  schwach: ['#C9FF8F', '#7FB04A', '#141B0F'],     // nur für Schwachstellen
  // Zeichen
  orange: ['#FFB45E', '#E07A2C', '#7F3A18'],
  gold: ['#FFF0C8', '#E2B24E', '#8A6424'],
  lampe: ['#FFDFA6', '#E9A557', '#7C4A2C'],
  schnitt: ['#F4F1E8', '#D5DAD6'],                // Klingen und Wind
};
// Stimmung je Welt: tauscht Himmel, Dunst und Sonnenlicht aus, bevor die Stoffe entstehen (start.js). Der Wald ist die Grundstimmung
export const STIMMUNG = {
  abend: {   // die Stadt: letzte Stunde vor der Nacht, schwerer Rauch von tausend Kerzen
    himmel: ['#585D63', '#857C73', '#B99C7F'], tiefe: ['#8E7A63', '#5F564C', '#38332D'], wolke: ['#C2AB90', '#827B77', '#5B5B5F'],
    sonnlicht: '#FFCF9E', sonne: '#FFE3B8',
  },
};
export const stimmungSetzen = name => { if (STIMMUNG[name]) Object.assign(PALETTE, STIMMUNG[name]); };
export const FARBEN = {
  wind: { kern: '#FBF8F0', rand: PALETTE.schnitt[1] },          // Wind-Streifen, Klingen
  signal: { licht: PALETTE.orange[0], mitte: PALETTE.orange[1], schatten: PALETTE.orange[2] },
  gold: { kern: PALETTE.gold[0], mitte: PALETTE.gold[1], schatten: PALETTE.gold[2] },
  ui: { grund: '#191714', schrift: '#EFE7D8', akzent: PALETTE.orange[1] },
};
// '#rrggbb' + Deckkraft → 'rgba(r, g, b, a)' für Canvas-Striche
export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

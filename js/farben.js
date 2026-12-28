// Zentrales Farb-Blatt (kranker Wald in rostrotem Dunst). Effekte und Oberfläche nehmen Farben nur von hier, nie feste Werte im Effekt-Code.
// Stufen je Rolle: [Licht, Mitte, Schatten], dazwischen läuft das Licht weich (stoffe.js). Alles erdig und verwittert, satte Farbe
// gibt es nur, wo sie etwas bedeutet: Glut-Orange = Seile, Gas, Bewegung. Hellgrün (schwach) = nur Schwachstellen. Rot = Blut und Fleisch,
// nass oder geronnen, leuchtet nie.
export const PALETTE = {
  // Himmel und Dunst: entzündete Sonne hinter rostigem Dunst
  himmel: ['#2C2325', '#523A38', '#7D4F42'],      // oben, Mitte, Horizont
  tiefe: ['#5A342B', '#382120', '#1C1111'],       // Bodennebel: hell zur Sonne, Mitte, dunkel
  wolke: ['#96685A', '#5C4342', '#352A2C'],
  sonnlicht: '#FFB07E', sonne: '#FFC296',
  // Blut und Wunden
  blut: ['#A3241B', '#5E0F0D', '#1F0505'],
  fleisch: ['#B5675A', '#7A332D', '#2E1010'],
  narbe: ['#C9A08C', '#94635A', '#3F2420'],
  knochen: ['#D8CBAE', '#9C8C6E', '#443A2B'],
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
  erde: ['#5A4337', '#35261F', '#17100E'],       // feuchter Waldboden
  rinde: ['#967A66', '#5C473B', '#281D19'],
  laub: ['#84603F', '#4D362A', '#221614'],
  moos: ['#7C7049', '#4A422D', '#231D17'],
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
    himmel: ['#241C22', '#442D30', '#764435'], tiefe: ['#54302A', '#321F21', '#190F12'], wolke: ['#8A5A4C', '#4E383B', '#2C2329'],
    sonnlicht: '#FF9F6C', sonne: '#FFB383',
  },
  schlucht: {   // die Naht: Die Sonne steht hinter der Wand, davor hängt Dampf wie über einem Schlachthof
    himmel: ['#2A1D1F', '#5A3330', '#96503A'], tiefe: ['#6B382C', '#40231F', '#1D1010'], wolke: ['#9A6151', '#583B38', '#2F2326'],
    sonnlicht: '#FFA372', sonne: '#FFB88A',
  },
  schacht: {   // Aeterna: im Baum. Andersherum als draußen: Nur oben ist es hell, ringsum ist es dunkel, warm und feucht wie in einem Mund
    himmel: ['#D8A88A', '#8A5040', '#512A26'], tiefe: ['#4E211F', '#331516', '#170A0C'], wolke: ['#B07A68', '#6B4540', '#3A2628'],
    sonnlicht: '#FFB594', sonne: '#FFD0B0',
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

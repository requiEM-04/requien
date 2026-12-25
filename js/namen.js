// Alle sichtbaren Eigennamen und Sätze der Geschichte an einer Stelle. Im Code heißen die Dinge neutral: wald, riese, orden, jaeger.
// index.html (Menü) nimmt Titel und Orte ebenfalls von hier (einstieg.js).
export const NAMEN = {
  titel: 'Requien', titelUnter: 'Cut the Saints',
  wald: 'Nimmerhain', waldUnter: 'Hier ruhen sie nicht',
  riese: 'Requiem', riesen: 'Requien',
  schmal: 'Der Novize', schmalUnter: 'Gerade erst erwacht',
  vier: 'Der Büßer', vierUnter: 'Er kriecht, und er springt',
  omen: 'Omen', omenUnter: 'Der Erste, der erwachte',
  orden: 'die Vesper', jaeger: 'Schnitter', siedlung: 'Schnitterstand', siedlungUnter: 'Die Letzten, die noch schneiden', alte: 'Mara',
};
// Vorspann: [ab, bis, Satz] in Sekunden (kampf.js, vorspann)
export const VORSPANN = [
  [0.5, 4.7, `Wer im ${NAMEN.wald} begraben wird, stirbt nicht. So lehrt es ${NAMEN.orden}.`],
  [5.1, 9.2, 'Sie legt ihre Toten in hohle Bäume. Und der Wald gibt sie zurück.'],
  [9.6, 13.3, `Als ${NAMEN.riesen}. Im Nacken glimmt, was vom Menschen übrig ist.`],
];
// Sätze zu den Etappen (kampf.js): beginn = beim Betreten, sieg = nach dem letzten Schnitt, ausblick = Blick vom Ausguck auf den Ersten
export const SAETZE = {
  weg: { beginn: ['Die Brücke zum Ausguck ist gerissen. Nimm die Seile.'], masken: 'Zerschlag die Masken unterwegs. Deine Klingen sind zu lange trocken.', ausblick: 'Dort unten liegt einer. Noch schläft er.' },
  schmal: { beginn: ['Schneid ihm in den Nacken, dann ist der Mensch darin frei.'], sieg: ['Das war einmal jemand. Jetzt hat er Ruhe.'] },
  vier: { beginn: ['Im Osten liegt noch einer. Er springt. Danach braucht er lange, bis er wieder steht.'], sieg: ['Spürst du das? Der ganze Wald hält den Atem an.'] },
  omen: { beginn: ['Omen. Er liegt in der Mitte des Waldes. Der Erste von allen.'], sieg: ['Omen ist frei. Aber hör hin: Tief im Wald antwortet etwas.'] },
};
// Überschrift und Auftrag je Etappe: Hauptmenü, Ladebild, Pause (0 bis 3, 4 = Omen ist erlöst)
export const STATIONEN = [
  [NAMEN.siedlung, 'Schwing dich über die gerissene Brücke zum Ausguck und zerschlag unterwegs die Übungsmasken.'],
  [NAMEN.schmal, 'Er wartet westlich vom Ausguck. Flieg um ihn herum, ein Schnitt in den Nacken erlöst ihn.'],
  [NAMEN.vier, 'Er liegt im Osten und springt. Springt er ins Leere, liegt er lange da. Zwei Schnitte in den Nacken.'],
  [NAMEN.omen, 'Er schläft in der Mitte des Waldes. Drei Schnitte in den Nacken. Ein gebrochenes Knie öffnet ihn.'],
  [NAMEN.omen, 'Omen ist erlöst. Tritt noch einmal gegen ihn an und schlag deine Zeit.'],
];

// Alle sichtbaren Eigennamen und Sätze der Geschichte an einer Stelle. Im Code heißen die Dinge neutral: wald, riese, orden, jaeger.
// index.html (Menü) nimmt Titel und Orte ebenfalls von hier (einstieg.js).
export const NAMEN = {
  titel: 'Requien', titelUnter: 'Cut the Saints',
  wald: 'Nimmerhain', waldUnter: 'Hier ruhen sie nicht',
  riese: 'Requiem', riesen: 'Requien',
  schmal: 'Der Novize', schmalUnter: 'Gerade erst erwacht',
  vier: 'Der Büßer', vierUnter: 'Er kriecht, und er springt',
  weide: 'Die Kantorin', weideUnter: 'Wer sie singen hört, ist zu nah',
  hoch: 'Der Küster', hochUnter: 'Er trägt sein Gesicht als Licht',
  omen: 'Omen', omenUnter: 'Der Erste, der erwachte',
  stadt: 'Immerruh', stadtUnter: 'Hier stirbt niemand',
  zwei: 'Die Zwillinge', zweiUnter: 'Ein Grab war genug für beide',
  prior: 'Der Prior', priorUnter: 'Drei Gesichter, und alle sehen dich',
  orden: 'die Vesper', jaeger: 'Schnitter', siedlung: 'Schnitterstand', siedlungUnter: 'Die Letzten, die noch schneiden', alte: 'Mara',
};
// Vorspann: [ab, bis, Satz] in Sekunden (kampf.js, vorspann)
export const VORSPANN = [
  [0.5, 4.7, `Wer im ${NAMEN.wald} begraben wird, stirbt nicht. So lehrt es ${NAMEN.orden}.`],
  [5.1, 9.2, 'Sie legt ihre Toten in hohle Bäume. Und der Wald gibt sie zurück.'],
  [9.6, 13.3, `Als ${NAMEN.riesen}. Im Nacken glimmt, was vom Menschen übrig ist.`],
];
// Ankunft in der Stadt (stadtszenen.js)
export const ANKUNFT = [
  [0.5, 4.5, `${NAMEN.stadt}. Die Stadt der Vesper.`],
  [4.9, 8.9, 'In jeder Nische ein Toter, vor jedem Toten ein Licht.'],
  [9.3, 12.9, 'Hier bringen sie her, wen der Wald bekommen soll.'],
];
// Sätze zu den Etappen (kampf.js): beginn = beim Betreten, sieg = nach dem letzten Schnitt, ausblick = Blick vom Ausguck auf den Ersten
export const SAETZE = {
  weg: { beginn: ['Die Brücke zum Ausguck ist gerissen. Nimm die Seile.'], masken: 'Zerschlag die Masken unterwegs. Deine Klingen sind zu lange trocken.', ausblick: 'Dort unten liegt einer. Noch schläft er.' },
  schmal: { beginn: ['Schneid ihm in den Nacken, dann ist der Mensch darin frei.'], sieg: ['Das war einmal jemand. Jetzt hat er Ruhe.'] },
  vier: { beginn: ['Im Osten liegt noch einer. Er springt. Danach braucht er lange, bis er wieder steht.'], sieg: ['Spürst du das? Der ganze Wald hält den Atem an.'] },
  weide: { beginn: ['Im Nordwesten steht eine Weide, die gestern noch nicht da war. Ihr Schleier hebt sich nur, wenn sie singt oder zuschlägt.'], sieg: ['Still. So still war es hier noch nie.'] },
  hoch: { beginn: ['Der Küster geht um. Sein Hals ist nach oben offen: Komm von oben, oder brich ihm die Knie.'], sieg: ['Sein Licht ist aus. Bleibt nur noch der in der Mitte.'] },
  stadt: { beginn: ['Hörst du das? Da klopft etwas. Im Sarg.'], luft: 'Luft …', wende: 'Der lebt. Sie setzen Lebende bei.', auf: [['Zwei klopfen noch. Hol sie heraus.'], ['Und wir haben jedes Requiem für einen Toten gehalten.'], ['Zur Kanzel. Dort wählen sie aus, wer in den Wald kommt.']], ausblick: 'Zwei Särge, Seite an Seite. Geschwister. Aus ihnen ist etwas gewachsen.' },
  zwei: { beginn: ['Nur einer schlägt zu, der andere wartet. Nimm sie dir einzeln vor.'], sieg: ['Sie haben sich an den Händen gehalten. Bis zuletzt.'] },
  prior: { beginn: ['Der Prior. Er sieht nach allen Seiten. Schlag ihm die Gesichter ein, dann nimmt er die Hände vom Nacken.'], sieg: ['Dein Bruder ist nicht hier. Er liegt in Aeterna, im ersten Baum.'] },
  omen: { beginn: ['Omen. Er liegt in der Mitte des Waldes. Der Erste von allen.'], sieg: ['Omen ist frei. Aber hör hin: Tief im Wald antwortet etwas.'] },
};
// Überschrift und Auftrag je Etappe: Hauptmenü, Ladebild, Pause (Reihenfolge wie ETAPPEN in etappen.js, am Ende einer mehr: alles geschafft)
export const STATIONEN = [
  [NAMEN.siedlung, 'Schwing dich über die gerissene Brücke zum Ausguck und zerschlag unterwegs die Übungsmasken.'],
  [NAMEN.schmal, 'Er wartet westlich vom Ausguck. Flieg um ihn herum, ein Schnitt in den Nacken erlöst ihn.'],
  [NAMEN.vier, 'Er liegt im Osten und springt. Springt er ins Leere, liegt er lange da. Zwei Schnitte in den Nacken.'],
  [NAMEN.weide, 'Sie steht im Nordwesten und sieht aus wie ein Baum. Ihr Nacken liegt nur frei, wenn sich der Schleier hebt. Zwei Schnitte.'],
  [NAMEN.hoch, 'Er wartet im Nordosten. Sein Hals ist nach oben offen: Flieg über ihn, oder brich ihm die Knie. Zwei Schnitte.'],
  [NAMEN.omen, 'Er schläft in der Mitte des Waldes. Drei Schnitte in den Nacken. Ein gebrochenes Knie öffnet ihn.'],
  [NAMEN.stadt, 'In drei Särgen klopft es. Schwing dich durch die Unterstadt, schlag sie auf und lande auf der Kanzel.'],
  [NAMEN.zwei, 'Sie liegen im Westhof, zwei zugleich. Nur einer schlägt zu, der andere wartet. Ein Schnitt für den Großen, zwei für den Kleinen.'],
  [NAMEN.prior, 'Er wartet auf dem Platz vor dem Dom. Zerschlag die Masken an seinem Hinterkopf, dann nimmt er die Hände vom Nacken. Drei Schnitte.'],
  [NAMEN.prior, 'Der Prior ist erlöst. Tritt noch einmal gegen ihn an.'],
];

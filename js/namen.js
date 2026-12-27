// Alle sichtbaren Eigennamen und Sätze der Geschichte an einer Stelle. Im Code heißen die Dinge neutral: wald, riese, orden, jaeger.
// index.html (Menü) nimmt Titel und Orte ebenfalls von hier (einstieg.js).
export const NAMEN = {
  titel: 'Requien', titelUnter: 'Cut the Saints',
  wald: 'Nimmerhain', waldUnter: 'Hier ruhen sie nicht',
  riese: 'Requiem', riesen: 'Requien',
  schmal: 'Der Novize', schmalUnter: 'Gerade erst erwacht, schon hungrig',
  vier: 'Der Büßer', vierUnter: 'Er kriecht, er springt, er schlingt',
  weide: 'Die Kantorin', weideUnter: 'Sie singt dich in ihren Mund',
  hoch: 'Der Küster', hochUnter: 'Kein Kopf, nur ein offener Hals',
  omen: 'Omen', omenUnter: 'Der Erste, der Hunger bekam',
  stadt: 'Immerruh', stadtUnter: 'Hier stirbt niemand',
  zwei: 'Die Zwillinge', zweiUnter: 'Ein Grab für beide, Hunger für zwei',
  prior: 'Der Prior', priorUnter: 'Drei Gesichter, und alle haben Hunger',
  orden: 'die Vesper', jaeger: 'Schnitter', siedlung: 'Schnitterstand', siedlungUnter: 'Die Letzten, die noch schneiden', alte: 'Mara',
};
// Vorspann: [ab, bis, Satz] in Sekunden (kampf.js, vorspann)
export const VORSPANN = [
  [0.5, 4.7, `Wer im ${NAMEN.wald} begraben wird, stirbt nicht. So lehrt es ${NAMEN.orden}.`],
  [5.1, 9.2, 'Es stimmt. Sie stehen wieder auf. Und sie haben Hunger.'],
  [9.6, 13.3, `Die ${NAMEN.riesen} fressen Menschen. Deshalb schneiden wir sie.`],
];
// Ankunft in der Stadt (stadtszenen.js)
export const ANKUNFT = [
  [0.5, 4.5, `${NAMEN.stadt}. Die Stadt der Vesper.`],
  [4.9, 8.9, 'In jeder Nische ein Toter, vor jedem Toten ein Licht.'],
  [9.3, 12.9, 'Und was aus den Gräbern läuft, trinkt der Baum im Dom.'],
];
// Sätze zu den Etappen (kampf.js): beginn = beim Betreten, sieg = nach dem letzten Schnitt, ausblick = Blick vom Ausguck auf den Ersten
export const SAETZE = {
  weg: { beginn: ['Drei haben sie heute Nacht geholt. Die Brücke ist gerissen, nimm die Seile zum Ausguck.'], masken: 'Zerschlag die Masken unterwegs. Deine Klingen sind zu lange trocken.', ausblick: 'Dort unten liegt einer. Er hat sich satt gefressen und schläft.' },
  schmal: { beginn: ['In seinem Nacken steckt noch der Mensch, der er war. Schneid ihn heraus.'], sieg: ['Das war einmal jemand. Jetzt frisst er niemanden mehr.'] },
  vier: { beginn: ['Im Osten liegt noch einer. Er springt auf alles, was warm ist. Danach braucht er lange, bis er wieder steht.'], sieg: ['Spürst du das? Der ganze Wald riecht das Blut.'] },
  weide: { beginn: ['Im Nordwesten singt eine Weide die Leute zu sich. Ihr Schleier hebt sich nur, wenn sie singt oder zuschlägt.'], sieg: ['Still. Da waren noch Stimmen in ihr. Viele.'] },
  hoch: { beginn: ['Der Küster sammelt ein, was die anderen übrig lassen. Sein Hals ist nach oben offen: Komm von oben, oder brich ihm die Knie.'], sieg: ['Sein Licht ist aus. Bleibt nur noch der in der Mitte.'] },
  stadt: { beginn: ['Hörst du das? Da klopft etwas. Im Sarg.'], luft: 'Luft …', wende: 'Der lebt. Sie setzen Lebende bei.', auf: [['Zwei klopfen noch. Hol sie heraus.'], ['Und wir haben jedes Requiem für einen Toten gehalten.'], ['Zur Kanzel. Dort wählen sie aus, wer gefressen wird.']], ausblick: 'Zwei Särge, Seite an Seite. Geschwister. Aus ihnen ist etwas gewachsen.' },
  zwei: { beginn: ['Nur einer schlägt zu, der andere wartet. Nimm sie dir einzeln vor.'], sieg: ['Sie haben sich an den Händen gehalten. Bis zuletzt.'] },
  prior: { beginn: ['Der Prior. Er hat sie gefüttert, und er hat mitgegessen. Schlag ihm die Gesichter ein, dann nimmt er die Hände vom Nacken.'], sieg: ['Dein Bruder ist nicht hier. Er liegt in Aeterna, im ersten Baum. Der Weg dorthin führt durch die Naht.'] },
  omen: { beginn: ['Omen. Der Erste von allen. Er hat ganze Dörfer gefressen.'], sieg: ['Omen ist frei. Aber hör hin: Tief im Wald antwortet etwas.'] },
};
// Überschrift und Auftrag je Etappe: Hauptmenü, Ladebild, Pause (Reihenfolge wie ETAPPEN in etappen.js, am Ende einer mehr: alles geschafft)
export const STATIONEN = [
  [NAMEN.siedlung, 'Schwing dich über die gerissene Brücke zum Ausguck und zerschlag unterwegs die Übungsmasken.'],
  [NAMEN.schmal, 'Er liegt satt westlich vom Ausguck, zwischen dem, was er übrig ließ. Flieg um ihn herum, ein Schnitt in den Nacken erlöst ihn.'],
  [NAMEN.vier, 'Er liegt im Osten und springt. Springt er ins Leere, liegt er lange da. Zwei Schnitte in den Nacken.'],
  [NAMEN.weide, 'Sie steht im Nordwesten und singt die Leute zu sich. Ihr Nacken liegt nur frei, wenn sich der Schleier hebt. Zwei Schnitte.'],
  [NAMEN.hoch, 'Er sammelt im Nordosten, was die anderen übrig lassen. Sein Hals ist nach oben offen: Flieg über ihn, oder brich ihm die Knie. Zwei Schnitte.'],
  [NAMEN.omen, 'Er schläft in der Mitte des Waldes und hat Dörfer im Bauch. Drei Schnitte in den Nacken. Ein gebrochenes Knie öffnet ihn.'],
  [NAMEN.stadt, 'In drei Särgen klopft es. Schwing dich durch die Unterstadt, schlag sie auf und lande auf der Kanzel.'],
  [NAMEN.zwei, 'Sie liegen im Westhof, zwei zugleich. Nur einer schlägt zu, der andere wartet. Ein Schnitt für den Großen, zwei für den Kleinen.'],
  [NAMEN.prior, 'Er wartet auf dem Platz vor dem Dom. Zerschlag die Masken an seinem Hinterkopf, dann nimmt er die Hände vom Nacken. Drei Schnitte.'],
  [NAMEN.prior, 'Der Prior ist erlöst. Tritt noch einmal gegen ihn an.'],
];

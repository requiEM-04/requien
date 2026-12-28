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
  naht: 'Die Naht', nahtUnter: 'Der Zehnte wird gewogen', zehnt: 'Fütterungszeit', zehntUnter: 'Zwei kommen zum Trog', amme: 'Die Amme', ammeUnter: 'Sie hat alle großgezogen, mit uns',
  aeterna: 'Aeterna', aeternaUnter: 'Der erste Baum', wieder: 'Der Erste und der Letzte', wiederUnter: 'Der Baum gibt nichts her', bruder: 'Dein Bruder', bruderUnter: 'Er hat sich den Mund zugenäht',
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
// Ankunft an der Naht (nahtszenen.js)
export const DAMM = [
  [0.6, 4.8, 'Ein Damm aus Bäumen, mit Seilen zugenäht. Jedes Licht darin ist ein Mensch.'],
  [5.2, 9.4, `${NAMEN.orden[0].toUpperCase() + NAMEN.orden.slice(1)} sagt ihnen, die Wand schützt sie.`],
  [9.8, 13.8, 'Aber man baut keinen Stall, um die Tiere zu schützen.'],
];
// Ankunft im ersten Baum (aeternaszenen.js)
export const SCHACHT = [
  [0.6, 4.4, `${NAMEN.aeterna}. Der erste Baum. Alle anderen sind nur seine Zweige.`],
  [4.9, 8.8, 'Was in Immerruh aus den Gräbern läuft, kommt hier an.'],
  [9.4, 13, 'Und es wird gebraucht.'],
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
  naht: { beginn: ['Siehst du die Käfige? Darin sitzt der Zehnte. Hol sie heraus, bevor es dunkel wird.'], zahl: 'Ich war der Zehnte in der Reihe …', wende: 'Sie zählen ab. Jeder Zehnte geht hinunter.', auf: [['Noch zwei Käfige. Bleib oben, unten ist der Trog.'], ['Einer noch. Er hängt ganz nah an der Wand.'], ['Jetzt zur Waage, mitten in der Wand. Dort sehen sie dich alle.']], ausblick: 'Still. Hört ihr das? Fütterungszeit.', dunkel: 'Die Leute löschen das Licht. Mehr können sie nicht tun.', trog: 'Unten knien sie schon am Trog.' },
  zehnt: { beginn: ['Zwei am Trog. Heute gehen sie hungrig.'], sieg: ['Hörst du? In der Wand machen sie Licht.'], klein: 'Das waren die Kleinen.', gross: 'Hier liegt, wer sie großgezogen hat.' },
  amme: { beginn: ['Die Amme. Eine Haube schützt ihren Nacken. Aber ihre Hände sind zu groß für die Wand.'], ernte: ['Sie geht an die Wand. Jetzt holt sie sich jemanden.'], drin: 'Da drin bewegt sich noch jemand.', drei: 'Drei. Drei leben noch.', sieg: ['Sie hat losgelassen. In der Wand machen sie Licht, und diesmal bleibt es an.'] },
  aeterna: { beginn: ['Drei Adern füttern das Herz. Kapp sie, dann finden wir deinen Bruder.'], bilder: [['Zwei Schnitter. Ein Feuer, ein Topf, zwei Löffel.', 'Der Baum hat es sich gemerkt.'], ['Dann kam der Winter. Er lag da und atmete nicht mehr.', 'Du bist bei ihm geblieben, bis es hell wurde.'], ['Einer trägt den anderen hinein. Hier drin stirbt niemand.', 'Das bist du. Du hast ihn hergebracht.']],
    auf: [['Das wart ihr zwei. Zwei Adern noch.'], ['Eine noch. Da stimmt etwas nicht.'], ['Du hast es gewusst. Die ganze Zeit. … Geh zum Altar.']], altar: 'Sie beten es an. Sie haben es gefüttert, mit allem, was sie hatten.', herz: 'Dein Bruder ist nicht im Baum. Er ist, was darin schlägt.', wieder: 'Und der Baum gibt nichts her.' },
  wieder: { beginn: ['Omen. Und der Erste, den du geschnitten hast. Er hat sie noch einmal hochgeschickt.'], sieg: ['Diesmal bleiben sie liegen. Hör hin: Das Herz ist aus dem Takt.'] },
  bruder: { beginn: ['Der Baum füttert ihn durch die Stränge, ob er will oder nicht. Kapp sie.'], mund: ['Er hat Hunger. All die Jahre hat er Hunger gehabt.'], sieg: ['Er hat aufgehört.'],
    takt: 'Es stolpert. Seit hundert Jahren zum ersten Mal.', haengt: 'Da hängt er. Und er träumt.', erkannt: ['Er hat sich den Mund zugenäht. Damit er niemanden frisst.'], kniet: 'Er wehrt sich nicht mehr.', gesicht: 'Er erkennt dich.', wahl: 'Er wartet.' },
  ende: {
    a: { knopf: 'Aeterna fällen', titel: 'Aeterna ist gefallen', satz: 'Niemand steht mehr auf.', saetze: [[0.6, 4, 'Schlaf jetzt.'], [7.6, 11.3, 'Das Herz wird leiser. Dann ist es still.'], [12, 17.2, 'Überall im Land legen sie sich hin. Und diesmal bleiben sie liegen.']] },
    b: { knopf: 'Seinen Platz nehmen', titel: 'Du schlägst jetzt', satz: 'Einer muss es halten.', saetze: [[0.6, 4, 'Geh nach Hause. Ich bleibe.'], [7.4, 11.3, 'Einer muss es halten, sonst holt es sich alle.'], [12, 17.2, 'Er steht im Licht und hat zum ersten Mal seit Jahren Hunger auf Brot.']] },
  },
  mahl: { jagd: ['Er hat sich einen ausgesucht. Schneid ihn, solange er nur auf sein Essen achtet.'] },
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
  [NAMEN.naht, 'Der Damm vor Aeterna, voller Menschen. Schlag die drei Käfige auf und lande auf der Waage mitten in der Wand.'],
  [NAMEN.zehnt, 'Zwei kommen zum Trog. Der Große springt, der Schmale schlägt weit. Zwei Schnitte in jeden Nacken.'],
  [NAMEN.amme, 'Sie greift in die Wand und holt Menschen heraus. Steckt ihre Hand fest, schneid das Handgelenk auf, dann reißt die Haube vom Nacken. Drei Schnitte.'],
  [NAMEN.aeterna, 'Der erste Baum, von innen. Kapp die drei Adern, die das Herz füttern, und lande auf dem Altar.'],
  [NAMEN.wieder, 'Omen und der Novize sind noch einmal aufgestanden, beide zugleich. Ein Schnitt für den Letzten, zwei für den Ersten.'],
  [NAMEN.bruder, 'Drei Stränge füttern ihn, ob er will oder nicht. Kapp einen, dann liegt sein Nacken frei. Vier Schnitte.'],
  [NAMEN.bruder, 'Du hast entschieden. Tritt noch einmal gegen ihn an und sieh, was sonst gewesen wäre.'],
];
// Abspann: Zeile, darunter kleiner
export const ABSPANN = [
  [`${NAMEN.titel}`, NAMEN.titelUnter],
  ['Gefallen sind', [NAMEN.schmal, NAMEN.vier, NAMEN.weide, NAMEN.hoch, NAMEN.omen].join(', ')],
  ['In der Stadt', [NAMEN.zwei, NAMEN.prior].join(', ')], ['An der Mauer', NAMEN.amme], ['Im ersten Baum', NAMEN.bruder],
  ['Gebaut mit', 'three.js und Rapier'], ['Danke', 'fürs Schneiden'],
];

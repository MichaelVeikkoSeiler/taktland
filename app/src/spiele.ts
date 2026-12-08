/**
 * Die Spiele von Taktland (Michael, 2026-10-02: Hauptreiter «Spiele» statt «Duell»).
 * Eine Liste für die Übersicht unter #/spiele. Ein neues Spiel kommt hierher: erst mit
 * status 'im-bau' ohne Adresse, als Platzhalter; ist es fertig, bekommt es Titel,
 * Beschreibung, Adresse und status 'spielbereit'. Platzhalter sind entfernt (Michael,
 * 2026-10-03: weitere Spiele folgen sporadisch); ein neues kann trotzdem mit «im-bau» erscheinen.
 */
import duellDunkel from './assets/auftakt-duell-dunkel.webp'
import duellHell from './assets/auftakt-duell-hell.webp'
import erratenDunkel from './assets/auftakt-erraten-dunkel.webp'
import erratenHell from './assets/auftakt-erraten-hell.webp'
import puzzleDunkel from './assets/auftakt-puzzle-dunkel.webp'
import puzzleHell from './assets/auftakt-puzzle-hell.webp'
import reisedauerDunkel from './assets/auftakt-reisedauer-dunkel.webp'
import reisedauerHell from './assets/auftakt-reisedauer-hell.webp'
import wobinichBild from './assets/auftakt-wobinich.webp'
import wobinichDunkel from './assets/auftakt-wobinich-dunkel.webp'
import probefahrenBild from './assets/auftakt-probefahren.webp'
import probefahrenDunkel from './assets/auftakt-probefahren-dunkel.webp'
// seit 2026-11-12 ein eigenes Bild in Taktland, 3dland.ch behält seine (Michael: «Dieses Bild für Virtuelle Schweiz anwenden»)
import schweiz3dHell from './assets/auftakt-virtuell-hell.webp'
import schweiz3dDunkel from './assets/auftakt-virtuell-dunkel.webp'
import spieleDunkel from './assets/auftakt-spiele-dunkel.webp'
import spieleHell from './assets/auftakt-spiele-hell.webp'
import bilderpuzzleDunkel from './assets/auftakt-bilderpuzzle-dunkel.webp'
import bilderpuzzleHell from './assets/auftakt-bilderpuzzle-hell.webp'
import gleisbauHell from './assets/auftakt-gleisbau-hell.webp'
import gleisbauDunkel from './assets/auftakt-gleisbau-dunkel.webp'
import quartettHell from './assets/auftakt-quartett-hell.webp'
import quartettDunkel from './assets/auftakt-quartett-dunkel.webp'
import dominoHell from './assets/auftakt-domino-hell.webp'
import dominoDunkel from './assets/auftakt-domino-dunkel.webp'
import memoryHell from './assets/auftakt-memory-hell.webp'
import memoryDunkel from './assets/auftakt-memory-dunkel.webp'
import rangierenHell from './assets/auftakt-rangieren-hell.webp'
import rangierenDunkel from './assets/auftakt-rangieren-dunkel.webp'

export type SpielStatus = 'spielbereit' | 'im-bau'

export interface Spiel {
  id: string
  titel: string
  beschreibung: string
  status: SpielStatus
  /** nur bei spielbereiten Spielen: wohin «Spielen» führt */
  adresse?: string
  /** kurz für die Kachel in der Übersicht, die Beschreibung steht beim Spiel */
  kurz?: string
  /** nicht in der Übersicht der Spiele, weil es eine eigene Kachel auf der Startseite hat (seit 2026-11-27, die Virtuelle Schweiz) */
  nichtInUebersicht?: true
  /** nur auf den eigenen Geräten zu sehen (nichtGezaehlt), für alle anderen gar nicht, auch nicht als «Im Bau» */
  nurEigene?: true
  /** kleines Bild auf der Kachel, hell und dunkel */
  bild?: { hell: string; dunkel?: string; alt: string }
}

// Reihenfolge seit 2026-11-27 (Michael: «Bitte bei den Spielen die Reihenfolge anpassen: 1. Virtuelle Schweiz 2. Probefahren 3. Bahnhofsuche 4. Wo fahre ich?
// 5. Fahrplan-Puzzle 6. Reisedauer 7. Duell 8. Geo 9. Bilder-Puzzle 10. Gleisbau»)
export const SPIELE: Spiel[] = [
  // seit 2026-11-07 an erster Stelle und «Virtuelle Schweiz» (Michael: «3D-Land als erstes Spiel in Spiele und neu heisst es Virtuelle Schweiz»);
  // auf 3dland.ch bleibt der Name 3D-Land
  // an letzter Stelle (Michael, 2026-10-23); Michael, 2026-10-18: «3D Schweiz heisst das Spiel», vorerst mit den Daten, die es schon gibt; das Bild ist das der Modellbahn
  {
    // seit 2026-11-06 «3D-Land» wie 3dland.ch, mit dessen Bildern (Michael: «alles auf Taktland laufen … 3D Schweiz heisst dann 3D Land und hat
    // die genau identischen Funktionen wie bei 3DLand.ch»)
    // seit 2026-11-12 wieder «Virtuelle Schweiz» statt «Virtuell» (Michael: «Spiel «Virtuell» soll wieder «Virtuelle Schweiz» heissen»)
    // seit 2026-11-27 nicht mehr unter Spiele, sie hat eine eigene Kachel auf der Startseite (Michael: «Bei den Spielen können wir Virtuelle Schweiz entfernen da es
    // ja auf der Startseite eine eigene Kachel hat»)
    id: 'schweiz3d', titel: 'Virtuelle Schweiz', status: 'spielbereit', adresse: '#/schweiz3d', nichtInUebersicht: true,
    kurz: 'Die ganze Schweiz als Modell: einen Ort, eine Adresse, einen Gipfel oder See suchen und eintauchen, auch in der VR-Brille.',
    bild: { hell: schweiz3dHell, dunkel: schweiz3dDunkel, alt: 'Illustration: Jemand mit VR-Brille zielt am Tisch mit dem Strahl eines Controllers auf einen rot-weissen Zug, der im Modell einer Landschaft mit Wald, Tunneln und Bergen über einen Viadukt fährt; über dem Zug ein Schild «IC 0X» mit Pfeil, daneben ein Handy mit demselben Modell, draussen ein See und Berge.' },
    beschreibung: 'Die ganze Schweiz als Modell. Wähle ein Feld oder such einen Ort, eine Adresse, einen Gipfel oder See, und tauche ein, bis auf ein Stück '
      + 'von 1 km. Mit einer Brille steht das Modell vor dir auf dem Tisch.',
  },
  // Michael, 2026-10-08: «neues Spiel 3D/VR», Name «Modellbahn»; die Brille gibt es nur hier, nicht unter Fahren
  {
    // Michael, 2026-11-07: «Spiele sollen heissen: Virtuell und Probefahren»
    id: 'modellbahn', titel: 'Probefahren', status: 'spielbereit', adresse: '#/modellbahn',
    kurz: 'Eine Strecke als Modell im Gelände, im Führerstand selbst fahren, auch in der VR-Brille.',
    // Bild seit 2026-11-20 (Michael: «Hier die neuen Bilder für die Spiele Wo fahre ich (Bild 1) und Probefahren (Bild 2)»)
    bild: { hell: probefahrenBild, dunkel: probefahrenDunkel, alt: 'Illustration: Eine Lokführerin im Führerstand, vor ihr das Pult und die Strecke mit Fahrleitung.' },
    beschreibung: 'Eine Strecke als Modell im Gelände: drehen, zoomen und einen Zug darüber fahren lassen, mit einer '
      + 'Brille auch auf dem Tisch vor dir. Im Führerstand fährst du selbst, mit dem echten Wetter der nächsten Station. Ein Modell, '
      + 'kein Abbild der Wirklichkeit. Dazu die Probefahrten, die einen Weg wie unterwegs abspielen.',
  },
  // seit 2026-12-04 vor «Wo fahre ich?» und Bahnhofsuche dahinter, damit nicht zwei Köpfe nacheinander stehen (Michael: «Spiele Bahnhofsuche und Fahrplan-Puzzle tauschen»)
  // Michael, 2026-11-14: «6 und 7 gerne umsetzen» (Fahrplan-Puzzle, Reisedauer); seit 2026-11-15 Michaels Bilder (Michael: «Hier die Bilder für die Spiele Fahrplan Puzzle und Reisedauer»)
  {
    id: 'puzzle', titel: 'Fahrplan-Puzzle', status: 'spielbereit', adresse: '#/puzzle',
    kurz: 'Vier Halte eines Zugs, gemischt: In welcher Reihenfolge fährt er sie an?',
    bild: { hell: puzzleHell, dunkel: puzzleDunkel, alt: 'Illustration: ein Zug am Perron, daneben ein Fahrplan mit vier Halten voller Fragezeichen.' },
    beschreibung: 'Ein Zug fährt von A nach B. Vier seiner Halte dazwischen sind gemischt: Bring sie in die richtige Reihenfolge. '
      + 'Mit dem Fahrplan von opentransportdata.swiss, allein oder mit mehreren.',
  },
  // Michael, 2026-10-18: «Wo bin ich passt gut»; seit 2026-11-20 mit eigenem Bild (Michael: «Hier die neuen Bilder …»)
  {
    id: 'wobinich', titel: 'Wo fahre ich?', status: 'spielbereit', adresse: '#/wobinich',
    kurz: 'Im Führerstand irgendwo in der Schweiz, ohne Namen: Wo warst du?',
    bild: { hell: wobinichBild, dunkel: wobinichDunkel, alt: 'Illustration: Ein Tablet mit Strecke, roter Ortsmarke und Fragezeichen auf dem Tisch am Zugfenster.' },
    beschreibung: 'Taktland setzt dich in den Führerstand, irgendwo auf einer Strecke, ohne Ortstafeln und Namen. Fahr ein '
      + 'Stück mit und tippe auf der Karte, wo du warst: je näher, desto mehr Punkte.',
  },
  {
    id: 'erraten', titel: 'Bahnhofsuche', status: 'spielbereit', adresse: '#/erraten',
    kurz: 'Sechs verdeckte Hinweise, ein Bahnhof: Wie wenige brauchst du?',
    bild: { hell: erratenHell, dunkel: erratenDunkel, alt: 'Illustration: Jemand spielt «Bahnhofsuche» auf dem Tablet.' },
    beschreibung: 'Taktland denkt an einen Bahnhof. Decke Hinweise wie Kanton, Höhe oder Ein- und Aussteigende auf und rate: '
      + 'je weniger Hinweise, desto mehr Punkte. Allein oder mit mehreren, auf einem oder mehreren Geräten.',
  },
  // am Schluss der Liste (Michael, 2026-11-15: «Spiel, Reisedauer, am Schluss.»)
  {
    id: 'fahrzeit', titel: 'Reisedauer', status: 'spielbereit', adresse: '#/fahrzeit',
    kurz: 'Wie viele Minuten braucht der Zug laut Fahrplan von A nach B?',
    bild: { hell: reisedauerHell, dunkel: reisedauerDunkel, alt: 'Illustration: ein Tablet mit einer Strecke von A nach B und einer Stoppuhr, dahinter ein Zug auf einem Viadukt.' },
    beschreibung: 'Wie viele Minuten braucht ein Zug laut Fahrplan von der Abfahrt im einen Bahnhof bis zur Ankunft im anderen? '
      + 'Dreh den Zeiger auf dem Zifferblatt: je näher, desto mehr Punkte.',
  },
  {
    id: 'duell', titel: 'Duell', status: 'spielbereit', adresse: '#/duell',
    kurz: 'Zwei Bahnhöfe, Strecken oder Tunnel: Wer liegt bei einer Zahl vorne?',
    bild: { hell: duellHell, dunkel: duellDunkel, alt: 'Illustration: ein grosser und ein kleiner Bahnhof nebeneinander.' },
    beschreibung: 'Zwei Bahnhöfe, Strecken oder Tunnel treten gegeneinander an. Du wählst, wer bei '
      + 'einer Zahl aus den Daten vorne liegt. Wie viele schaffst du hintereinander? Ein Fehler beginnt die Serie von vorn.',
  },
  {
    id: 'schweiz11', titel: 'Geo', status: 'spielbereit', adresse: '#/schweiz11',
    kurz: 'Wo liegt dieser Bahnhof, Tunnel oder diese Brücke? Setze deinen Pin.',
    bild: { hell: spieleHell, dunkel: spieleDunkel, alt: 'Illustration: Jemand setzt eine Ortsmarke auf eine Karte im Handy.' },
    beschreibung: 'Wo liegt dieser Bahnhof, dieser Tunnel, diese Brücke? Setze deinen Pin auf die Karte: '
      + 'je näher, desto mehr Punkte. Allein oder mit mehreren, auf einem oder mehreren Geräten.',
  },
  // Michael, 2026-11-21: «Kannst du dieses Puzzlespiel auf Taktland-App übernehmen und dort alle Bilder, welche wir auf Taktland integriert
  // haben, als Puzzle bereitstellen?»; das Bild der Kachel seit 2026-11-22 Michaels eigenes («Hier die Bilder fürs Bilderpuzzle, hell und dunkel»)
  {
    id: 'bilderpuzzle', titel: 'Puzzle', status: 'spielbereit', adresse: '#/bilderpuzzle',
    kurz: 'Die Bilder von Taktland oder ein eigenes Foto, in 4 bis 84 Teilen.',
    bild: { hell: bilderpuzzleHell, dunkel: bilderpuzzleDunkel, alt: 'Illustration: Eine Frau legt im Bahnhof ein Puzzle mit einem Zug auf einem Viadukt, daneben ein Kaffeebecher, draussen ein Zug am Perron.' },
    beschreibung: 'Wähle, wie viele Teile es sein sollen, und ein Bild von Taktland oder ein eigenes Foto. Zieh die Teile an ihren Platz: '
      + 'Stimmt er, rastet das Teil ein.',
  },
  // Michael, 2026-11-29: «Quartett bitte bauen»; seit 2026-11-30 für alle («Bitte das Spiel online stellen»)
  {
    id: 'quartett', titel: 'Quartett', status: 'spielbereit', adresse: '#/quartett',
    kurz: 'Supertrumpf mit Bahnhöfen: Wer hat mehr Fahrgäste, den längeren Perron?',
    bild: { hell: quartettHell, dunkel: quartettDunkel, alt: 'Illustration: Zwei Personen spielen in einem Bahnhofscafé Quartett mit karminroten Karten.' },
    beschreibung: 'Bahnhöfe als Karten: Wähle auf deiner obersten Karte eine Zahl und ob die höhere oder die tiefere gewinnt; wer gewinnt, bekommt beide Karten. Gegen Taktland oder zu zweit.',
  },
  // Michael, 2026-11-29: «Bitte beides bauen. Wie bisher darf nur ich sie sehen» (das Fahrt-Bingo dazu seit 2026-12-01 wieder weg)
  {
    // seit 2026-12-01 für alle (Michael: «Liniendomino kannst du jetzt freischalten»), mit Michaels Bildern (ChatGPT, Tag und Nacht)
    id: 'domino', titel: 'Linien-Domino', status: 'spielbereit', adresse: '#/domino',
    bild: { hell: dominoHell, dunkel: dominoDunkel, alt: 'Illustration: Auf einem Holztisch am Zugfenster liegen Dominosteine mit Haltepunkten als Kette von einem Schild «A» zu einem Schild «B», eine Hand legt den nächsten Stein an, daneben eine Tasse Kaffee, draussen ein Zug auf einer Brücke über einen Fluss.' },
    kurz: 'Von A nach B, Stein an Stein durchs Netz.',
    beschreibung: 'Lege Steine mit je zwei Bahnhöfen so aneinander, dass du von A nach B kommst. Manche führen in eine Sackgasse.',
  },
  // Kinder von 4 bis 8 (Michael, 2026-12-04: «Für Familien, die im Zug umherreisen …», «Zug Memory»); seit 2026-12-04 für alle (Michael: «Memory für alle freigeben»)
  {
    id: 'memory', titel: 'Memory', status: 'spielbereit', adresse: '#/memory',
    kurz: 'Zwei gleiche Bilder finden: Loks und Wagen oder Stimmungsbilder.',
    bild: { hell: memoryHell, dunkel: memoryDunkel, alt: 'Illustration: Ein Kind und ein Erwachsener spielen im Zug am Fenstertisch Memory mit karminroten Karten, das Kind hält eine Karte mit einer roten Lok hoch, draussen ein See und Berge.' },
    beschreibung: 'Karten umdrehen und zwei gleiche finden, mit Loks und Wagen oder mit Stimmungsbildern, von 6 bis 64 Karten. Ohne Zeit, am Schluss zählen die Züge.',
  },
  // seit 2026-12-08 für alle (Michael: «Du kannst das Spiel freigeben»)
  {
    id: 'rangieren', titel: 'Rangieren', status: 'spielbereit', adresse: '#/rangieren',
    kurz: 'Wagen mit möglichst wenigen Fahrten in die richtige Reihenfolge bringen.',
    // seit 2026-12-08 Michaels Bilder, Tag und Nacht (Michael: «Hier die Bilder fürs Spiel Rangieren»)
    bild: { hell: rangierenHell, dunkel: rangierenDunkel, alt: 'Illustration: Auf einem Holztisch am Fenster schiebt eine Hand eine gelbe Rangierlok vor eine Weiche mit drei Gleisen, darauf ein Personenwagen, ein Containerwagen sowie ein Autotransport- und ein Kesselwagen vor Prellböcken, draussen ein Zug auf einem Viadukt.' },
    beschreibung: 'Wagen mit möglichst wenigen Fahrten in die richtige Reihenfolge bringen.',
  },
  // Michael, 2026-11-22: «Man soll Gleise auf ein Layout legen können. Tunnel und Brücken und Bahnhöfe stehen auch zur Verfügung», «Nimm mal
  // Gleisbau»; das Bild der Kachel vorerst das der Modellbahn; seit 2026-11-26 an letzter Stelle, nach Reisedauer (Michael: «Bitte setze das neue Spiel Gleisbau … einfach an letzter Stelle»)
  {
    // seit 2026-11-22 «Im Bau», nicht anklickbar; #/gleisbau geht weiter, zum Weiterentwickeln (Michael: «Ist es möglich, das Spiel noch zu sperren, damit
    // man sieht, es ist in Entwicklung, die Spannung kann steigen, aber wir entwickeln das Spiel zuerst für uns noch weiter und fertig»)
    // seit 2026-12-08 für alle (Michael: «Ja, Gleisbau auch freigeben»)
    id: 'gleisbau', titel: 'Gleisbau', status: 'spielbereit', adresse: '#/gleisbau',
    kurz: 'Gleise, Bahnhöfe, Tunnel und Brücken auf ein Brett legen und den Zug fahren lassen.',
    // seit 2026-11-26 Michaels Bilder mit dem Band «Im Bau», hell und dunkel (Michael: «Kannst du diese Bilder bereits einsetzen für das Spiel Gleisbau?»)
    // seit 2026-12-08 Michaels Bilder ohne das Band «Im Bau», Tag und Nacht
    bild: { hell: gleisbauHell, dunkel: gleisbauDunkel, alt: 'Illustration: ein Brett mit Feldern auf einem Tisch, darauf Gleise mit zwei Tunneln, Berge, Bäume, Häuser und zwei Bahnhöfe, davor vier einzelne Teile: Kurve, Gerade, Tunnel und Bahnhof.' },
    beschreibung: 'Ein Brett mit 8 × 6 Feldern: Leg Gleise, Weichen, Bahnhöfe, Tunnel und Brücken, gestalte die Landschaft und lass den Zug '
      + 'fahren. Er hält an jedem Bahnhof und kehrt am Ende des Gleises um.',
  },
  // fünf neue Spiele, im Bau, nur auf den eigenen Geräten (Michael, 2026-12-06: «Alles was du baust darf nur ich sehen … die 5 aufzubauen»)
  {
    id: 'taktknoten', titel: 'Taktknoten', status: 'spielbereit', adresse: '#/taktknoten', nurEigene: true,
    kurz: 'Fahrpläne so legen, dass sich die Züge zur vollen Stunde im Knoten treffen.',
    beschreibung: 'Fahrpläne so legen, dass sich die Züge zur vollen Stunde im Knoten treffen.',
  },
  {
    id: 'stellwerk', titel: 'Stellwerk', status: 'spielbereit', adresse: '#/stellwerk', nurEigene: true,
    kurz: 'Weichen und Signale stellen, damit alle Züge pünktlich durch den Bahnhof kommen.',
    beschreibung: 'Weichen und Signale stellen, damit alle Züge pünktlich durch den Bahnhof kommen.',
  },
  {
    id: 'gueter', titel: 'Güterverkehr', // seit 2026-12-08 (Michael: «Neuer Spielename: Güterverkehr»; vorher «Güter quer durch die Schweiz»)
    status: 'spielbereit', adresse: '#/gueter', nurEigene: true,
    kurz: 'Aufträge auf der echten Netzkarte erfüllen: Züge zusammenstellen, Weg wählen, liefern.',
    beschreibung: 'Aufträge auf der echten Netzkarte erfüllen: Züge zusammenstellen, Weg wählen, liefern.',
  },
  {
    id: 'bahnhofbau', titel: 'Bahnhof gestalten', status: 'spielbereit', adresse: '#/bahnhofbau', nurEigene: true,
    kurz: 'Perrons, Treppen und Unterführungen bauen, damit alle Fahrgäste ihren Anschluss erreichen.',
    beschreibung: 'Perrons, Treppen und Unterführungen bauen, damit alle Fahrgäste ihren Anschluss erreichen.',
  },
]

/** Alle Bereiche, die zum Hauptreiter «Spiele» gehören: die Übersicht und jedes spielbereite
 *  Spiel (seine id ist auch sein Bereich in Kopf.tsx und App.tsx) */
export const SPIEL_BEREICHE: string[] = ['spiele', ...SPIELE.filter((s) => s.status === 'spielbereit' && !s.nichtInUebersicht).map((s) => s.id)]

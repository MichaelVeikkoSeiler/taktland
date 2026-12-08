import { useRef, useState, type ReactNode } from 'react'
import { VorlesenKnopf } from './VorlesenKnopf'
import type { BahnhofIndex } from '../typen'
import { zuklappTon } from '../audio'
import { tippSchliesst } from '../zuklappen'
import { useBrilleMoeglich } from '../relief'
import { MehrUeberTaktland } from './MehrUeber'
import portraet from '../assets/michael.webp'
import portraetBreit from '../assets/michael-breit.webp'

/**
 * So funktioniert Taktland, und woher die Daten stammen.
 *
 * Auch hier gilt: nichts behaupten, was die App nicht tut. Die Grenze für
 * «Mittlerer Bahnhof» ist TIER_M_DWV in pipeline/build_facts.py; ein Test
 * prüft, dass hier dieselbe Zahl steht.
 */
/** Kein Weg zurück nötig: «Taktland» im Kopf führt zur Startseite */
export function Anleitung({ index }: { index: BahnhofIndex | null }) {
  // die Brille nur erwähnen, wo der Browser eine meldet (Michael, 2026-10-08)
  const xr = useBrilleMoeglich()
  const stand = index ? datum(index.stand) : null
  return (
    <div className="px-4 pb-4">
      {/* ohne die Bildmarke darüber seit 2026-12-06 (Michael: «Das Logo oberhalb des Titels entfernen bitte»; vorher seit 2026-09-27) */}
      <h1 className="mt-6 text-2xl font-bold tracking-tight">So funktioniert Taktland</h1>
      <p className="mt-2 leading-relaxed">
        Auf der Startseite führen grosse Kacheln zur Virtuellen Schweiz, zu «Mitfahren» und zu den Spielen. Die Reiter oben führen zu Spiele (Probefahren, Fahrplan-Puzzle, Wo fahre ich?, Bahnhofsuche, Reisedauer, Duell, Geo, Puzzle, Quartett, Linien-Domino, Memory), Bahnland (Bahnhöfe,
        Strecken, Brücken, Tunnel, Bahnübergänge), Standort, Reisetasche und Info.
        Ein Tipp auf ein Thema klappt es auf.
      </p>

      {/* aufklappbar und gestrafft (Michael, 2026-10-01: «sehr, sehr viel Text») */}
      <div className="mt-6 grid gap-2">
      {/* Spiele vor Bahnhöfe, «Bahnhöfe» statt «Bahnhöfe lernen» (Michael, 2026-11-12: «Spiele zuerst und dann Bahnhöfe … lernen streichen») */}
      {/* seit 2026-12-06 hier zuoberst, vorher eine Klappe auf der Startseite (Michael: «Mehr über Taktland soll grundsätzlich bei Info weit oben
          abgelegt werden»); die Kachel «Mehr über Taktland» der Startseite führt hierher (#/anleitung/mehr), zugeklappt wie alle (Michael, 2026-12-06: «Mehr über Taktland soll defaultmässig zugeklappt sein») */}
      <Abschnitt titel="Mehr über Taktland">
        <MehrUeberTaktland index={index} />
      </Abschnitt>
      {/* ohne Vorlesen für den ganzen Abschnitt: vorgelesen wird je Spiel (Michael, 2026-12-08: «Vorgelesen werden müssen die einzelnen Spiele und nicht das
          aufklappbare Menü Spiele selber») */}
      <Abschnitt titel="Spiele" ohneVorlesen>
        <Spiel titel="Virtuelle Schweiz">
          <li>
            Die ganze Schweiz als Modell. Ein Feld antippen oder oben links einen Ort, eine Adresse, einen Gipfel oder See suchen, dann eintauchen: in Gebiete
            von 128 und 64 km, eine Region von 16 km, ein Feld von 4 km und ein Stück von 1 km; die Knöpfe unter dem Modell wechseln zwischen den Stufen, der
            gesuchte Ort bleibt rot markiert. Mit + und − an den Wänden setzt du Stücke an.
          </li>
          <li>
            Die Zeichen oben rechts im Bild schalten Orte, Züge, Schiffe, Autos, Menschen, Wanderwege, Höhenlinien, Gipfel, Wolken und Wetter ein und aus;
            was in einer Stufe nicht geht, ist blass. Gebäude, Bäume und Sonne mit Schatten sind immer da, zur jetzigen Zeit; ein Tipp auf Datum und
            Uhrzeit oben links öffnet die Zeitreise. Unten rechts merkt der Stern die Ansicht, dazu Mein Standort, Augenhöhe, Zu zweit, Ton und Vollbild.
            {xr ? ' In der Brille liegen die Schalter an den Wänden des Modells.' : ''} Auch als eigene Seite auf 3dland.ch, dort unter dem Namen 3D-Land.
          </li>
        </Spiel>
        <Spiel titel="Probefahren">
          <li>
          Eine Strecke in 3D im Gelände: auf der Karte oben Start und Ziel antippen (ein dritter Tipp macht das bisherige Ziel zum «Über») und «Start», oder eine Bergstrecke,
          eine deiner Probefahrten oder eine eigene Strecke, je Richtung mit dem Knopf «Probefahren»; «Fahrt schliessen» am Ziel führt zurück zur Karte.
          Bis etwa 200 km ist die ganze Strecke ein Modell. Drehen, zoomen und einen Zug darüber fahren lassen{xr ? '; mit der Brille steht das Modell vor dir auf dem Tisch' : ''}. Ein Modell, kein Abbild:
          Zug, Gleise und Masten sind nicht massstäblich, die Fahrt ist ein Zeitraffer.
          </li>
          <li>
            «Führerstand» setzt dich vorne in den Zug. Der rechte Hebel wählt das Tempo (oben schneller, unten langsamer), der
            linke bremst (oben bremsen, unten lösen), die rote Taste ist die Schnellbremse. Die Leuchtknöpfe schalten Zuggeräusch,
            Stirnlicht, Signalhorn, Dämmerung, Pultlicht, was gemeldet wird und die Höhe; leuchtet ein Knopf, ist er an. Auf
            dem Bildschirm ist der Führerstand ein Bild, in der Brille ein Pult in 3D.
          </li>
          <li>
            Zu sehen ist das echte Wetter der nächsten Station von MeteoSchweiz (siehe «Woher die Daten stammen»). Leuchtet der
            Sonnenschalter, ist Schönwetter.
          </li>
        </Spiel>
        <Spiel titel="Geo">
          <li>
            Ein Bahnhof, Tunnel oder eine Brücke wird genannt. Setze den Pin auf der Karte: Je näher,
            desto mehr Punkte. Jede Hilfe auf der Karte kostet 15 % der möglichen Punkte.
          </li>
        </Spiel>
        <Spiel titel="Wo fahre ich?">
          <li>
            Fünf Runden: Taktland setzt dich in den Führerstand, irgendwo auf einer Strecke, ohne Namen und Ortstafeln. Nach
            der Fahrt setzt du den Pin, wo du warst: Je näher, desto mehr Punkte. Auf der Karte siehst du immer Kantonsgrenzen, Seen, Flüsse, Ortsnamen und das Bahnnetz, ohne Abzug.
          </li>
        </Spiel>
        <Spiel titel="Fahrplan-Puzzle">
          <li>
            Fünf Runden: Ein Zug fährt laut Fahrplan von A nach B. Vier seiner Halte dazwischen sind gemischt. Ziehe sie in der Reihenfolge,
            in der er sie anfährt, in die Felder zwischen Start und Ziel (oder tippe sie an); als Hinweis zeigt eine Karte A, B und die vier Halte ohne Namen (−20 % der Punkte der Runde), nach dem Prüfen auf Wunsch die Karte der ganzen Fahrt; je richtigem Platz 25 Punkte. Danach stehen alle Halte der Fahrt mit den Zeiten da.
          </li>
          <li>
            Zu mehreren: «Mehrere auf diesem Gerät» reihum, alle ordnen dieselbe Fahrt, die Lösung kommt, wenn alle fertig sind. «Auf mehreren
            Geräten» über einen Raum mit QR-Code wie bei Geo; der Gastgeber geht zur nächsten Runde. Am Schluss die Rangliste.
          </li>
        </Spiel>
        <Spiel titel="Puzzle">
          <li>
            Wähle 4 bis 84 Teile, Puzzleteile oder Rechtecke, und ein Bild: jede Illustration von Taktland, am Tag und in der Nacht, die Schweizer Karte mit Bahnhöfen (je mehr Teile, desto mehr Bahnhöfe, die mit den meisten Ein- und Aussteigenden zuerst), oder
            ein eigenes Foto. Die Teile liegen rund um den Rahmen; zieh jedes an seinen Platz, stimmt er, rastet es ein. Das Auge oben
            rechts zeigt das Bild blass im Rahmen oder blendet es aus.
          </li>
          <li>
            Eigene Fotos bleiben im Browser dieses Geräts und werden nicht gesendet; × und «Löschen» entfernt sie wieder. Ein angefangenes Puzzle
            bricht ab, wer seine Kachel 1,5 Sekunden drückt oder im Puzzle auf × tippt und bestätigt.
          </li>
        </Spiel>
        <Spiel titel="Memory">
          <li>
            Karten umdrehen und zwei gleiche finden, für Kinder ab 4 Jahren und alle anderen. Wähle 6 bis 64 Karten und dann «Loks und Wagen» (von der
            Seite und von oben) oder Stimmungsbilder (die Illustrationen von Taktland). Ohne Zeit. Am Schluss zählen die Züge: 100 Punkte, wenn jedes Paar beim ersten Versuch passt, sonst Paare durch Züge mal 100. Die Loks und Wagen sind erfunden.
          </li>
        </Spiel>
        <Spiel titel="Rangieren">
          <li>
            Die Wagen stehen durcheinander. Bring sie mit der Lok dorthin, wo der Auftrag sie verlangt: in der richtigen Reihenfolge, bestimmte Wagen
            zusammen, jedes Gut auf sein Gleis oder einen Wagen aus der Mitte heraus. Tippe ein Gleis an, die Lok fährt hinein und kuppelt an; tippe
            einen Wagen an, um dahinter abzukuppeln.
          </li>
          <li>
            Jeder Besuch in einem Gleis ist eine Fahrt. Mit der kleinsten Zahl Fahrten gibt es drei Sterne. Dazu jeden Tag ein Tagesrätsel und
            zufällige Rätsel. Gleise, Wagen und Aufgaben sind erfunden.
          </li>
        </Spiel>
        <Spiel titel="Gleisbau">
          <li>
            Ein Brett mit Feldern: Leg Gleise, Weichen, Bahnhöfe, Tunnel und Brücken, gestalte die Landschaft und lass die Züge fahren. Sie halten
            an jedem Bahnhof und kehren am Ende des Gleises um.
          </li>
          <li>
            Das Tutorial zeigt Schritt für Schritt, wie es geht. Im freien Feld baust du, was dir gefällt, speicherst es und teilst es als Link. Im
            Bahnbetrieb erfüllst du Aufträge: Loks und Wagen kaufen, Fahrgäste und Güter fahren. Brett, Züge und Aufträge sind erfunden.
          </li>
        </Spiel>
        <Spiel titel="Linien-Domino">
          <li>
            Fünf Runden: Von einem grossen Bahnhof zu einem anderen, Stein an Stein. Jeder Stein ist ein Stück des Wegs durchs Netz zwischen zwei
            grossen Bahnhöfen. Tippe einen Stein, der an das Ende der Kette passt; er dreht sich von selbst.
          </li>
          <li>
            Manche Steine führen in eine Sackgasse. Einen Stein aus der Sackgasse zurücknehmen kostet 25 Punkte, ein Tipp auf einen Stein, der nicht passt, 10. Der Weg ist
            der kürzeste im Netz der Seite «Strecke»; ob ein Zug ihn so fährt, sagen die Daten nicht.
          </li>
        </Spiel>
        <Spiel titel="Quartett">
          <li>
            Bahnhöfe als Karten mit vier Zahlen aus den Daten der SBB: Ein- und Aussteigende an einem Werktag, Höhe, Züge am Tag auf dem
            stärksten Abschnitt beim Bahnhof und längster Perron. 20 Karten, je Seite 10, gegen Taktland oder zu zweit auf diesem Gerät.
          </li>
          <li>
            Wer dran ist, wählt «Höher gewinnt» oder «Tiefer gewinnt» und tippt auf eine Zahl seiner obersten Karte. Wer gewinnt, bekommt beide
            Karten. Gewählt wird abwechselnd. Genau gleiche Zahlen sind unentschieden, die Karten kommen in die Mitte und gehen an den Gewinner
            des nächsten Stichs. Es gewinnt, wer alle Karten hat, sonst nach 30 Stichen, wer mehr hat.
          </li>
        </Spiel>
        <Spiel titel="Reisedauer">
          <li>
            Fünf Runden: Wie viele Minuten braucht ein Zug laut Fahrplan von der Abfahrt im einen Bahnhof bis zur Ankunft im anderen? Der
            Zeiger auf dem Zifferblatt geht bis 3 Stunden, jede volle Stunde wird ein Ring. Genau getroffen gibt 100 Punkte, knapp daneben nur wenig weniger, keine mehr ab gut einem Drittel der Fahrzeit daneben (mindestens 9, höchstens 23 Minuten).
          </li>
          <li>
            Zwei Hinweise helfen, jeder kostet 15 % der Punkte der Runde: zuerst eine Karte mit den beiden Bahnhöfen, dann dazu die Halte
            dazwischen laut Fahrplan.
          </li>
          <li>
            Beide Spiele nehmen je Linie, Ziel und Folge der Halte die erste Fahrt des Tages aus dem Fahrplan von opentransportdata.swiss,
            nur Fernverkehr und RegioExpress und nur Halte an Bahnhöfen von Taktland, ohne Verspätungen.
          </li>
        </Spiel>
        <Spiel titel="Duell">
          <li>
            Zwei Bahnhöfe, Linien oder Tunnel, eine Frage, etwa: Welcher Tunnel ist länger? Danach
            stehen die Werte da.
          </li>
          <li>
            Jede richtige Antwort verlängert die Serie, eine falsche setzt sie auf 0. Je länger die
            Serie, desto knapper die Werte. Brücken fehlen, weil ihre Länge nicht in den Daten der SBB steht.
          </li>
        </Spiel>
        <Spiel titel="Bahnhofsuche">
          <li>
            Gesucht ist ein Bahnhof, sechs Hinweiskarten liegen verdeckt. Ohne Karte gibt es 80 Punkte,
            die erste aufgedeckte ist gratis, jede weitere kostet 10, der Bezirk 20. Ein falscher Tipp deckt die nächste Karte auf.
          </li>
        </Spiel>
        <Spiel titel="Tagesfahrt">
          <li>Jeden Tag eine neue Fahrt über fünf Halte, für alle dieselbe: Wortzug, Höhe, Karte mit Luftbild, Strecke und Kompass, je bis 100 Punkte.
            Der Knopf «Tagesfahrt» steht oben auf jeder Seite.</li>
        </Spiel>
        <Spiel titel="Dein Verlauf">
          <li>
            Nach jeder Partie zeigt «Deine Partien» die höchste und tiefste Punktzahl, den Schnitt der letzten sieben gegen die sieben davor und die
            letzten dreissig als Balken: Bei der Tagesfahrt je Tag, im Duell die beendeten Serien, bei Geo, Bahnhofsuche, Fahrplan-Puzzle, Reisedauer,
            Linien-Domino, Memory und «Wo fahre ich?» je Partie allein. Hängen die möglichen Punkte von der Einstellung ab, zählt der Anteil in Prozent.
          </li>
          <li>Nur auf diesem Gerät gespeichert, nicht gesendet und mit niemandem verglichen.</li>
        </Spiel>
        <Spiel titel="Zu mehreren">
          <li>Auf einem Gerät: Ihr spielt reihum und gebt das Gerät weiter.</li>
          <li>
            Auf mehreren Geräten (Geo, Bahnhofsuche, Fahrplan-Puzzle): Wer eröffnet, zeigt einen QR-Code, die anderen
            scannen ihn. Alle spielen dieselben Aufgaben gleichzeitig. Braucht Empfang.
          </li>
        </Spiel>
      </Abschnitt>

      <Abschnitt titel="Bahnhöfe">
        <Punkte>
          <li>
            Aufgenommen sind alle Bahnhöfe mit Infrastruktur der SBB oder der BLS, dazu
            Bahnhöfe anderer Bahnen wie RhB, SOB oder Matterhorn Gotthard Bahn, sofern die
            offenen Daten für mindestens drei Kapitel reichen. Bahnhöfe anderer Bahnen tragen
            das Kürzel ihrer Bahn und haben weniger Kapitel. Dazu kommen Haltestellen der BTI und der transN zwischen Travers und Buttes,
            für die keine Fahrgastzahlen erfasst sind: Von ihnen zeigt Taktland nur die
            Stammdaten.
          </li>
          <li>
            Jede Bahnhofsseite hat Kapitel, etwa Steckbrief, Perrons oder Züge: zuerst ein
            kurzer Text, dann die Zahlen mit ihrem Datensatz, dann die Fragen.
          </li>
          <li>
            Nach jeder Antwort stehen «Richtig» oder «Nicht ganz», eine Erklärung und der
            Beleg aus den Daten. Jede Frage lässt sich nochmals beantworten, es zählt die
            letzte Antwort. «zurücksetzen» löscht den Stand des Bahnhofs.
          </li>
          <li>
            Fragearten: Auswahl, Lückentext, Richtig oder falsch, Mehrfachauswahl,
            Schieberegler (knapp daneben zählt auch), Sortieren, Zuordnen und Gleis antippen.
          </li>
          <li>
            Gross heisst: Für den Bahnhof ist ein Bahnhofplan veröffentlicht. Mittel: kein
            Plan, aber mindestens 5'000 Ein- und Aussteigende an einem Werktag. Klein: alle
            übrigen. Das ist eine Sortierhilfe von Taktland, keine Einstufung der SBB.
          </li>
          <li>
            Kästen «Zum Verständnis» erklären Fachbegriffe allgemein, ohne Bezug auf den
            Bahnhof. Unter «Was diese Daten nicht sagen» steht, was fehlt. Eine 0 heisst
            «nichts erfasst», nicht «nichts vorhanden».
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Strecken, Brücken und Tunnel">
        <Punkte>
          <li>
            «Strecken» sind die Linien der Infrastruktur, etwa Linie 600, keine Zuglinien.
            Die Suche findet sie über Nummer, Namen oder einen Bahnhof. Eine Linienseite zeigt
            die Bahnhöfe nach Kilometer, die erfassten Tunnel, Brücken und Bahnübergänge und
            eine kleine Karte.
          </li>
          <li>
            Das Kapitel «Netz» nennt je Abschnitt Gleise, Spurweite, Strom und Betreiberin,
            aus dem Schienennetz des BAV (Stand 2021). Linien anderer Bahnen tragen das
            Kürzel aus dem Schienennetz und haben keine Tunnel, Brücken und Bahnübergänge:
            Diese führt nur die SBB. Tramlinien fehlen.
          </li>
          <li>
            Die Kilometrierung ist ein Standort, keine Länge. Länge und Baujahr einer Linie
            stehen nicht in den offenen Daten, die Länge einer Brücke nennt die SBB nicht.
            Wo eine Brücke mit «etwa … m» steht, ist das die Länge ihrer Zeichnung in
            swissTLM3D von swisstopo, von Taktland daraus gerechnet.
          </li>
          <li>
            «Tunnel» und «Brücken» listen alle erfassten Einträge mit ihrer Linie. Ein Tipp
            öffnet die Liste der Linie mit dem Eintrag oben. Kacheln mit Pfeil führen zur
            Liste dahinter.
          </li>
          <li>
            Die Karten sind selbst gezeichnet, ohne Kartendienst. Sie zeigen auch Seen,
            Flüsse, Gipfel, Kultur, Seilbahnen und Gebiete; die Knöpfe darunter blenden sie
            ein und aus, ein Tipp auf ein Zeichen zeigt Name und Quelle.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Strecke: ein Weg durchs Netz">
        <Punkte>
          <li>
            Start und Ziel wählen, wahlweise einen Bahnhof «Über». Taktland sucht einen Weg
            über Abschnitte, auf denen laut den Zugzahlen der SBB Personenzüge fahren, und über
            Strecken anderer Bahnen aus dem Schienennetz des BAV. Er zeigt Tunnel und Brücken in Wegrichtung. Der Weg ist berechnet; ob ein Zug ihn
            fährt, sagen die Daten nicht.
          </li>
          <li>
            Auf Strecken anderer Bahnen, etwa dem Lötschberg der BLS, stammen Tunnel und
            Brücken aus swissTLM3D von swisstopo: oft ohne Namen, mit der gerundeten Länge
            ihrer Zeichnung, von Taktland gerechnet.
          </li>
          <li>«Losfahren» startet die Fahrt auf diesem Weg, «Probefahren» spielt ihn in 3D ab.</li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Fahren">
        <Punkte>
          <li>
            «Mitfahren»: nur das Ziel wählen, der Start ist der nächste Bahnhof per GPS.
          </li>
          <li>
            Etwa 20 oder 10 Sekunden vorher meldet Taktland Tunnel, Brücken, Bahnübergänge,
            Bahnhöfe (auch ohne Halt) und Sehenswertes links oder rechts, jede Art mit eigenem Ton. Ob
            Sehenswertes vom Zug aus zu sehen ist, sagen die Daten nicht. Was gemeldet wird,
            lässt sich unten wählen; bei Sehenswertem schweigt «Nicht mehr melden» ein
            einzelnes Objekt.
          </li>
          <li>
            «Ansagen vorlesen» (unten beim Fahren und unter Einstellungen): Die Sprachausgabe des Geräts liest jede Meldung vor, etwa für Menschen,
            die nicht hinausschauen können; ein grosser Knopf «Wo bin ich?» sagt, zwischen welchen Bahnhöfen der Zug ist und wie weit es noch bis
            zum nächsten ist. Alles bleibt auf dem Gerät. Den Bildschirm eingeschaltet lassen: Mit gesperrtem Bildschirm stoppen Standort und
            Stimme, Taktland hält ihn wach, wo der Browser es erlaubt. Taktland erzählt die Strecke, es sagt nichts zu Gleis, Anschlüssen oder
            Aussteigen; dafür gelten die Ansagen im Zug und die App der Bahn. Wer einen Bildschirmleser nutzt, kann es auch aus lassen, die
            Meldungen kommen dann über ihn.
          </li>
          <li>
            Am Ziel erklingen drei Töne aufwärts und «Angekommen in …» erscheint. Ein Bahnhof
            gilt als erreicht, wenn der Zug die halbe Länge seines längsten Perrons vor
            seinem Punkt ist (ohne Perrondaten 150 m): Taktland nimmt an, dass der Punkt etwa
            in der Mitte liegt.
          </li>
          <li>
            Die Zeiten sind Schätzungen aus Standort und Tempo. Im Tunnel rechnet Taktland mit dem
            Tempo von vor der Einfahrt weiter und übergeht ungenaue Standorte, bis wieder ein genauer
            kommt. Gemeldet wird nur bei offener Seite und eingeschaltetem Bildschirm.
            Hellblau neben dem Band: Links oder rechts liegt ein See.
          </li>
          <li>
            Die Meldungen zu Bahnübergängen sind keine Sicherheitsinformation. Die Daten
            können unvollständig oder veraltet sein; es gelten allein die Signale vor Ort.
          </li>
          <li>
            Eine Probefahrt spielt einen Weg ohne Zug ab, in Echtzeit oder 2- bis 200-mal
            schneller. Die eigenen Probefahrten und die Bergstrecken stehen unter Spiele, «Probefahren», dort in 3D,
            auch in einer VR-Brille.
          </li>
          <li>
            «3D» auf der Karte zeigt auf jeder Fahrt und Probefahrt das Gelände rund um den Zug, zum
            Drehen und Zoomen. Im Führerstand zeigt es beim Fahren, was an deiner Stelle im Zug vorbeizieht, bei der
            Probefahrt, was vorne an der Spitze liegt. Die Höhe der Gleise kommt aus swissTLM3D (swisstopo); wo dort kein
            Gleis liegt, folgt der Weg dem Gelände.
          </li>
          <li>
            In 3D ist das echte Wetter der nächsten Station von MeteoSchweiz zu sehen, bewölkt, Regen oder Schnee. Der
            Sonnenschalter stellt auf Schönwetter, dann leuchtet er.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Standort">
        <Punkte>
          <li>
            «Standort bestimmen» zeigt die nächsten Bahnhöfe, Strecken, Brücken, Tunnel und
            Bahnübergänge mit der Luftlinie dorthin und eine Karte. Die Liste folgt dir bis
            «Anhalten».
          </li>
          <li>
            Die Lage ist der Punkt, den die SBB nennt; ein Tunnel ist ein einzelner Punkt,
            nicht die ganze Röhre.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Reisetasche und Fortschritt">
        <Punkte>
          <li>
            Das Logbuch hält jede Fahrt fest, mit Notizen und von Hand eingetragenen Fahrten.
            Das Sammelheft zeigt, welche Tunnel, Brücken, Bahnübergänge und Bahnhöfe du schon durchfahren
            hast; bei «Fehlt noch» stehen Bahnhöfe aller Bahnen, Tunnel, Brücken und Bahnübergänge nur die der SBB. Favoriten sind Bahnhöfe mit Stern. Das «Fahrtblatt» ist
            ein Druckbogen mit Karte und Liste zum Abhaken, auf einer oder zwei Seiten.
            Die «Einstellungen» öffnest du unten auf jeder Seite, über den Quellenangaben. Dort
            stehen hell oder dunkel (wie das Gerät, immer hell oder immer dunkel), Schriftgrösse und Schriftart, ob der Bildschirm beim Fahren wach bleibt, die
            Standardwerte dafür, was beim Fahren gemeldet wird, und unter «Audio» die Lautstärke und
            die Töne einzeln zum Ein- und Ausschalten und Anhören: beim Fahren je Art, einmal oder
            zweimal (etwa 20 und 10 Sekunden vorher), bei den Reitern und nach jeder Antwort.
          </li>
          <li>
            Alles bleibt im Browser dieses Geräts, ohne Konto. Handy und Computer zählen
            getrennt; wer die Browserdaten löscht, löscht auch den Fortschritt. Unten im
            Logbuch lässt sich alles als Datei sichern und wieder einlesen.
          </li>
          <li>
            Auf den Startbildschirm legen lohnt sich: auf dem iPhone in Safari über «Teilen»
            und «Zum Home-Bildschirm», auf Android über das Menü von Chrome. Safari löscht
            sonst den Speicher von Websites, die sieben Tage nicht geöffnet wurden.
          </li>
          <li>
            Neue Versionen lädt Taktland von selbst beim Öffnen, nicht während einer Fahrt.
            Wer Taktland vor dem 29. September 2026 unter der alten Adresse bei GitHub
            nutzte: dort die Sicherung herunterladen und hier im Logbuch einlesen.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Woher die Daten stammen">
        <Punkte>
          <li>
            Alles stammt aus offenen Daten. Taktland erfindet nichts dazu; wo etwas fehlt,
            steht es als Lücke da. Werte stehen so da, wie sie in den Daten stehen, zum Teil
            gezählt oder umgerechnet, ohne Vermutungen und ohne Vergleiche.
          </li>
          <li>
            Bahnhöfe, Linien, Tunnel und Brücken: offene Daten der SBB auf{' '}
            <Verweis href="https://data.sbb.ch">data.sbb.ch</Verweis>; die Wartehallen unter
            den Nutzungsbedingungen von{' '}
            <Verweis href="https://opentransportdata.swiss">opentransportdata.swiss</Verweis>.
          </li>
          <li>
            Das Wetter in der Modellbahn und beim Fahren: die letzte Messung der nächsten Wetterstation von MeteoSchweiz (SwissMetNet, Open
            Government Data, alle 10 Minuten neu), abgerufen bei data.geo.admin.ch. Gemessen werden Sonnenschein, Niederschlag und
            Temperatur; Wolken, Regen oder Schnee misst die Station nicht. Taktland zeichnet darum bewölkt, wo in den letzten 10
            Minuten wenig Sonne schien, Regen, wo in den letzten 30 Minuten mindestens 0,1 mm fiel, und Schnee, wenn es dabei
            höchstens 1 °C war: Annahmen fürs Bild. Nachts misst niemand Sonne, dann bleibt der Himmel klar. Der Sonnenschalter
            unten links im Bild stellt auf Schönwetter, dann leuchtet er; im Führerstand ist er ausgeblendet, das gewählte Wetter gilt weiter.
          </li>
          <li>
            Die Windhose beim Probefahren und in der Virtuellen Schweiz zeigt den zuletzt gemessenen Wind derselben Station (Mittel über 10
            Minuten, stärkste Böe, Richtung), darüber die Temperatur. In der Virtuellen Schweiz gilt die Zeit der Szene (früher gemessen, frühere
            Tage seit dem 1. Januar je Stunde, später die Prognose), beim Probefahren auf Wunsch eine Stunde der Prognose aus ihrer Tafel: die
            lokale Prognose von MeteoSchweiz (Open Government Data, stündlich neu, Stundenwerte bis 8 Tage voraus). Zur gewählten Stunde regnet
            oder schneit es im Modell nach ihrem Niederschlag (ab 0,1 mm in der Stunde, Schnee bis 1 °C), in der Tafel als blaue Balken. Der Sack
            zeigt, wohin der Wind weht, und ist ab 28 km/h ganz gestreckt wie an Flugplätzen. Es sind immer vier Windhosen: beim Probefahren nach
            jedem Drehen und Zoomen in der Mitte der vier Viertel des Bilds, in der Virtuellen Schweiz fest in der Mitte der vier Viertel des
            Modells; jede zeigt den Wind der Station, die ihrem Platz am nächsten liegt, sie steht aber nicht an der Station. Über dem Mast stehen
            links das Mittel, rechts die Böe in km/h, darüber die Temperatur; die Stationen nennt die Tafel. Die Windhosen sind gezeichnet und
            nicht massstäblich.
          </li>
          <li>
            Züge und Halte bei «In welchem Zug sitzt du?», im Fahrplan-Puzzle und in der Reisedauer: Fahrplan (GTFS) auf{' '}
            <Verweis href="https://opentransportdata.swiss">opentransportdata.swiss</Verweis>,
            täglich neu geladen. Es sind Zeiten laut Fahrplan, ohne Verspätungen,
            Ausfälle, Extrazüge und Ersatzbusse.
          </li>
          <li>
            Linien anderer Bahnen und das Kapitel «Netz»: Schienennetz des Bundesamts für
            Verkehr BAV auf{' '}
            <Verweis href="https://data.geo.admin.ch/browser/#/collections/ch.bav.schienennetz">
              data.geo.admin.ch</Verweis>, Stand 6. Juli 2021.
          </li>
          <li>
            Karten: Ortsnamen, Gipfel, Tunnel und Brücken anderer Bahnen und viele Brückenlängen
            von swisstopo (Swiss Map Vector 1000, swissTLM3D), Höhenstufen und das Gelände in 3D aus swissALTIRegio (im Führerstand nah am Zug aus swissALTI3D, auf 10 m gemittelt), Gebäude im Führerstand aus swissBUILDINGS3D, Bäume und Wald aus swissTLM3D, das Luftbild in 3D aus SWISSIMAGE (auf 10 m gemittelt, bis 500 m neben den Bahnlinien auf 2,5 m),
            Seen, Flüsse, Lage der Orte, Wald und Siedlung, in Geo auch Bahnlinien und Kantonsgrenzen aus swissTLMRegio; Grenzen vom BFS, Kulturgüter vom
            BABS, Seilbahnen vom BAV, BLN, Pärke und Moorlandschaften vom BAFU. Alle frei
            nutzbar mit Quellenangabe.
          </li>
          <li>
            Höhenstufen und Gelände in 3D aus swissALTIRegio, mit der von swisstopo verlangten Quellenangabe:
            Bundesamt für Landestopografie swisstopo; Tarquini S., I. Isola, M. Favalli,
            A. Battistini, G. Dotta (2023). TINITALY, a digital elevation model of Italy with a
            10 meters cell size (Version 1.1). Istituto Nazionale di Geofisica e Vulcanologia
            (INGV). <Verweis href="https://doi.org/10.13127/tinitaly/1.1">https://doi.org/10.13127/tinitaly/1.1</Verweis>;
            DGM Österreich, geoland.at; DGM1, Bayerische Vermessungsverwaltung –
            www.geodaten.bayern.de; DGM 1 Baden-Württemberg: LGL, www.lgl-bw.de, dl-de/by-2-0;
            RGEAlti, Institut National de l'information géographique et forestière, données
            originales téléchargées sur https://geoservices.ign.fr/rgealti#telechargement5m,
            mise à jour du juillet 2023.
          </li>
          <li>
            Programmteile anderer: three.js für die 3D-Ansicht, React und qrcode-generator, alle unter
            der MIT-Lizenz; die Lizenztexte stehen in{' '}
            <Verweis href="./lizenzen/drittsoftware.txt">drittsoftware.txt</Verweis>.
          </li>
          <li>
            Unter jeder Zahl steht ihr Datensatz. Vor jeder Veröffentlichung gleicht ein
            Prüfprogramm Texte und Fragen mit den Daten ab; es findet viele Fehler, aber nicht
            jeden.{stand && ` Die Daten wurden am ${stand} geladen.`}
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Fehler und Verfügbarkeit">
        <Punkte>
          <li>
            Die Rohdaten können Fehler enthalten, unvollständig oder veraltet sein; laut ihren{' '}
            <Verweis href="https://data.sbb.ch/page/licence/">Nutzungsbedingungen</Verweis>{' '}
            übernimmt die SBB keine Gewähr dafür. Auch beim Zählen, Umrechnen und Formulieren
            können Fehler passieren.
          </li>
          <li>
            Taktland ist zum Lernen, Nachschlagen und Mitfahren gedacht, nicht für die
            Reiseplanung. Es ist ein privates Projekt und kein Angebot einer Bahnunternehmung.
          </li>
          <li>
            Züge und Schiffe in «Virtuelle Schweiz» zeigen den Fahrplan, die Züge mit den gemeldeten Verspätungen, nicht die Wirklichkeit; Wetter, Wolken, Regen und Schnee sind Messungen und
            Prognosen von MeteoSchweiz, gezeichnet mit Annahmen, keine Warnungen; die Wanderwege zeigen nur ihre Lage laut swissTLM3D (swisstopo), ohne Sperrungen, Umleitungen, Zustand und Gefahren, und sind nicht für die Planung einer Wanderung gedacht. Für Reisen gelten der offizielle Fahrplan und die Angaben der
            Bahnen, für das Wetter MeteoSchweiz, für Wanderungen die Wegweiser vor Ort und die offiziellen Wanderkarten.
          </li>
          <li>
            Taktland ist ein freiwilliges, kostenloses Angebot. Es besteht kein Anspruch darauf, dass
            es jederzeit verfügbar ist, fehlerfrei läuft oder weiter betrieben wird; es kann ohne
            Ankündigung geändert, eingeschränkt oder eingestellt werden.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Datenschutz">
        <Punkte>
          <li>
            Verantwortlich ist Michael Veikko Seiler, erreichbar unter{' '}
            <Verweis href="mailto:hallo@taktland.ch">hallo@taktland.ch</Verweis>, auch für Fragen zu deinen Daten.
          </li>
          <li>
            Taktland ist kostenlos. Kein Konto, keine Werbung, keine Profile. Der Fortschritt bleibt im Browser; die
            App lädt keine Schriften oder Programme von fremden Diensten.
          </li>
          {/* Michael, 2026-10-09: «Müssen wir einen Cookie-Hinweis geben?»; informieren und sagen, wie man es entfernt */}
          <li>
            Cookies setzt Taktland keine. Damit die App funktioniert, speichert sie im Browser dieses Geräts
            (localStorage): Lernfortschritt und Bestwerte, Einstellungen, Favoriten (Bahnhöfe, Fahrten und Ansichten der
            Virtuellen Schweiz), Probefahrten, Spielstände, Logbuch und Sammelheft, die laufende Fahrt und den Tag, an dem zuletzt gezählt wurde (siehe
            unten). Für eine laufende Partie in Geo, der Bahnhofsuche und dem Fahrplan-Puzzle liegt ein Stand bis zum Schliessen des Fensters
            im Browser (sessionStorage). Eigene Fotos im Puzzle liegen, verkleinert, in der Datenbank des Browsers
            (IndexedDB), bis du sie dort löschst. Damit Taktland auch ohne Netz läuft, hält der Browser die App und die geladenen
            Daten in einem eigenen Zwischenspeicher. Nichts davon wird an Taktland gesendet. «Fortschritt auf diesem
            Gerät löschen» in der Fusszeile entfernt Lernfortschritt, Bestwerte im Duell und das Sammelheft; alles
            andere entfernst du in den Einstellungen des Browsers mit den Websitedaten für taktland.ch.
          </li>
          <li>
            Den Standort fragt Taktland nur beim Fahren, unter «Standort» und in «Virtuelle Schweiz» mit «Mein Standort» ab, nach deiner
            Freigabe. Er wird nie gesendet. Unter «Standort» und in «Virtuelle Schweiz» wird er nur auf dem Gerät
            verrechnet und nicht gespeichert. Beim Fahren merkt sich Taktland die Stelle auf dem
            Weg, damit eine Fahrt weitergehen kann, und hält für das Logbuch den gefahrenen Weg
            mit Datum fest, als Punkte auf der Strecke. Beides bleibt im Browser dieses Geräts
            und kommt nur in die Sicherungsdatei, wenn du sie herunterlädst; löschen lässt es
            sich mit der Fahrt im Logbuch.
          </li>
          <li>
            In der Modellbahn und beim Fahren holt Taktland, solange der Sonnenschalter nicht leuchtet, alle 10 Minuten die Messung einer Wetterstation
            direkt bei data.geo.admin.ch (Bund). Der Dienst sieht dabei wie jeder Server die IP-Adresse und erfährt, welche
            Station gefragt wird, also in welcher Gegend das Modell oder die Fahrt liegt; den Standort selbst sendet Taktland nicht.
            Ebenso, wenn die Windhose an ist oder ihre Tafel offen: die Windmessung und die Prognose der Station. In «Virtuelle Schweiz» holt
            «Wetter» dasselbe und dazu Regen und Schnee laut Wettermodell, abgelegt bei Taktland selbst (GitHub Pages, siehe unten), «Wolken» die Wolken von dort. Im Führerstand holt Taktland, solange der Sonnenschalter nicht leuchtet,
            die Wolken ebenfalls dort; die Datei ist für die ganze Schweiz dieselbe, sie verrät die Gegend nicht.
          </li>
          <li>
            Die Suche in «Virtuelle Schweiz» findet Orte, Gipfel und Seen auf dem Gerät. Ab drei Zeichen schickt sie das Eingetippte zudem an die
            Suche von swisstopo (api3.geo.admin.ch, Bund), damit sie auch Adressen findet; der Dienst sieht dabei die IP-Adresse und den Suchtext.
          </li>
          <li>
            Gelände, Luftbilder, Gebäude und Bäume für die 3D-Ansichten lädt Taktland zum Teil von daten.taktland.ch (cyon, Schweiz); wie
            jeder Webserver führt er ein Zugriffsprotokoll, das cyon verwaltet, und erfährt dabei, welche Gegend geladen wird.
          </li>
          <li>
            Ausgeliefert wird die Seite von GitHub Pages, einem Dienst von GitHub (USA); die
            Daten können dabei in die USA gelangen. GitHub speichert laut eigenen Angaben die
            IP-Adressen aus Sicherheitsgründen. Die Adresse taktland.ch ist bei cyon
            registriert. Mails an hallo@taktland.ch nimmt cyon an und leitet sie an ein Postfach
            bei GMX weiter. Beim Öffnen und beim Zurückholen fragt Taktland bei GitHub Pages ab,
            ob es verfügbar ist und ob es eine neue Version gibt, ohne etwas über dich
            mitzuschicken.
          </li>
          <li>
            Wer Geo, die Bahnhofsuche oder das Fahrplan-Puzzle auf mehreren Geräten spielt, schickt über spiel.taktland.ch
            (cyon, Schweiz) den Namen, der im Raum erscheint, und die Tipps oder Ergebnisse an die
            anderen im selben Raum. Dort liegen nur
            diese Angaben, ohne IP-Adresse und ohne Konto; nach sechs Stunden wird der Raum gelöscht.
            Wie jeder Webserver führt auch dieser ein Zugriffsprotokoll, das cyon verwaltet.
            Ebenso «Zu zweit» in der Virtuellen Schweiz: Jedes Gerät schickt jede Sekunde, wo es im Modell hinschaut und hinzeigt, wer führt dazu
            Feld, Schalter und Zeit; dort liegt je Gerät nur die letzte Angabe, ohne Namen, IP-Adresse und Konto, nach einer Minute ohne Neues fällt sie weg.
            Sind «Züge» in der Virtuellen Schweiz an, fragt Taktland alle 30 Sekunden bei spiel.taktland.ch nach den Verspätungen der Züge, die gerade
            fahren (Echtzeit von opentransportdata.swiss); geschickt werden nur deren Fahrtnummern, gespeichert wird nichts davon.
          </li>
          <li>
            «Taktland teilen» in der Fusszeile gibt nur die Adresse taktland.ch und einen Satz an das Teilen-Menü deines
            Geräts weiter, nichts von deinem Fortschritt. Ohne dieses Menü öffnet «WhatsApp» die Seite wa.me von WhatsApp
            (Meta) und «E-Mail» dein Mailprogramm, beides erst, wenn du es antippst.
          </li>
          <li>
            Gezählt wird nur, wie oft Taktland geöffnet wird: höchstens einmal am Tag
            «geöffnet» an zaehler.taktland.ch, beim ersten Mal auf einem Gerät «neu». Dazu beim Wechsel in einen anderen Bereich nur dessen Name,
            etwa «Tagesfahrt» oder «Bahnhofseite» (ohne welcher Bahnhof), und am Ende einer Tagesfahrt «zu Ende gespielt». Dort
            stehen je Tag nur Zahlen, ohne IP-Adresse, Kennung und Uhrzeit. Der Zähler liegt
            bei cyon in der Schweiz; wie jeder Webserver führt er ein Zugriffsprotokoll, das
            cyon verwaltet.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt titel="Über Taktland">
        {/* persönlich statt Aufzählung (Michael, 2026-10-01: «etwas auflockern», Variante B); Text von Michael, 2026-10-05; seit 2026-10-29 in
            der Ich-Form mit der Entstehung, unterschrieben (Michael: «wie die Produktion und Entwicklung und die Idee gewesen ist», «Erwähne aber
            auch, dass Diverses eben doch erfunden ist»), derselbe Text für LinkedIn; 2026-11-05 nach Michaels Wortlaut überarbeitet (Claude Code, Layer für Layer, ohne «Zu main» und ohne
            «gezeichnet und gewählt», Schluss mit den Anforderungen an die KI); 2026-11-12 nach Michaels Wortlaut, alle Absätze in derselben Schriftgrösse
            (Michael: «diesen Text übernehmen und alles in gleicher üblicher Schriftgrösse»); 2026-12-03 ohne Val de Travers, «Die KI» statt «Claude»,
            «die wir dann zusammengesetzt haben» (Michael: «Satz mit Val de Travers entfernen. Dann ist es neutral», «Claude durch KI ersetzen») */}
        <div className="mt-2 space-y-3 border-l-2 border-sbb-red pl-4 leading-relaxed">
          <p>Ich bin gerne mit dem Zug unterwegs und wollte mehr über das wissen, woran ich vorbeifahre. Wie heisst der Bahnhof, an dem ich
            gerade vorbeifahre? Wie heisst die Brücke oder der Tunnel, den wir soeben passieren und wie lange ist er noch?
            Aus solchen und ähnlichen Fragen ist Taktland entstanden.</p>
          <p>Keine einzige schlaue Zeile kann ich codieren. Taktland ist trotzdem eine App mit über tausend Bahnhöfen, mit Linien, Spielen,
            Mitfahren per GPS und einem Führerstand in 3D. Möglich wurde das mit Claude Code, einer KI von Anthropic. Dieser habe ich erklärt,
            was ich haben will. Die KI hat die offenen Daten von SBB, BAV, swisstopo und MeteoSchweiz und auch anderen Quellen herausgesucht und
            aufbereitet. Und so entstanden Layer für Layer, die wir dann zusammengesetzt haben.</p>
          {/* seit 2026-12-03 ohne die Beispiele vom Anfang (Michael: «Meine Rolle ist es, neue Ideen zu finden, die Möglichkeiten zu prüfen, Fehler zu...»,
              «Löschen: Und am Anfang... bis ... nächste Runde. Dann Eines wurde mir ziemlich schnell bewusst, Unschönheiten wird es») */}
          <p>Meine Rolle ist es, neue Ideen zu finden, die Möglichkeiten zu prüfen, Fehler zu suchen und der KI zurückzuspielen, was nicht stimmt
            oder mir optisch nicht gefällt: im Zug, auf dem Handy und mit der VR-Brille. Eines wurde mir ziemlich schnell bewusst: Unschönheiten
            wird es immer geben, und das ist auch in Ordnung so.</p>
          <p>Eine Regel war mir von Anfang an wichtig: Die Angaben werden nicht erfunden. Jede Zahl zu einem Bahnhof, einer Linie oder einem
            Tunnel stammt aus einer genannten Quelle, und was fehlt, steht als Lücke da. Ehrlicherweise ist aber manches doch erfunden, nämlich
            wie es aussieht. Der Zug hat kein echtes Vorbild. Der Führerstand ist ein Bild, das ich mit ChatGPT und Handarbeit gestaltet habe.
            Die Tunnelwände, der gemalte Himmel, die Ortstafeln am Gleis, die Helligkeit im Tunnel und das Licht in den Fenstern hat niemand
            gemessen. Beim Projekt Taktland fasziniert mich die Mischung aus Realität und eigener Interpretation.</p>
          <p>Vor ein paar Jahren wäre ein Projekt wie Taktland sicher ein wesentlich grösseres Unterfangen gewesen. Für mich allein, ohne
            jegliche Programmierkenntnisse, wäre es gar nicht möglich gewesen. Die KI hat mir die Programmierung abgenommen. Die Idee, die
            Entscheidungen und das Ausprobieren des Ganzen, mit mehreren Hundert, wenn nicht sogar gegen tausend Anforderungen an die KI,
            blieben bei mir.</p>
          {/* Michael, 2026-11-20: «Hommage an den öffentlichen Verkehr», dann «Bahn und Schiff», 2026-11-21 wieder «Öffentlichen Verkehr nicht nur Bahn und Schiff» */}
          <p>Taktland ist meine kleine Hommage an den öffentlichen Verkehr der Schweiz.</p>
          {/* am Desktop das ganze Bild, 112 px hoch, innerhalb der roten Linie bündig mit dem Text, Name oben bündig mit dem Bild (Michael, 2026-11-25: «Auf dem
              Desktop Bild doppelt so gross und Originalausschnitt rechteckig», dann «Bild mehr nach rechts, damit es linksbündig mit dem obenstehenden Text ist.
              rote Linie links bis an die untere Kante des Bildes ziehen. Michael Veikko Seiler und Idee, Konzept und Gestaltung oben bündig mit dem Bild») */}
          {/* seit 2026-11-25 auch auf Handy und Tablet so, dort mit dem Gesicht, 73 px (Michael: «Bild linksbündig mit oberem Text. Name oben bündig mit dem Bild.
              Links rote Linie bis an die Unterkante des Bildes») */}
          {/* Abstand zum Namen seit 2026-11-26 30 px statt 12 (Michael: «Beim Foto von mir bitte rechts davon den Abstand zum Namen um 150% vergrössern») */}
          {/* auf Handy und Tablet seit 2026-11-26 wieder enger, 16 px (Michael, Bildschirmfoto vom Handy: «den Textblock mit meinem Namen noch etwas mehr nach links zum Foto») */}
          <div className="flex items-start gap-4 xl:gap-[30px]">
            <img src={portraet} alt="Michael Veikko Seiler" width={73} height={73} className="size-[73px] flex-none object-cover xl:hidden" />
            <img src={portraetBreit} alt="Michael Veikko Seiler" width={213} height={112} className="hidden h-28 w-auto flex-none xl:block" />
            <div className="-mt-1">
              <p className="font-medium">Michael Veikko Seiler</p>
              {/* seit 2026-11-26 «Idee und Umsetzung» (Michael: «Schreib unter meinem Namen Idee und Umsetzung. Das Wort Konzept ist zu hoch gestochen und muss weg») */}
              <p className="text-sm text-sbb-metal dark:text-sbb-storm">Idee und Umsetzung</p>
            </div>
          </div>
        </div>
        {/* das Porträt links vom Namen (Michael, 2026-11-25: «Kannst du dieses Bild mal ganz unten links bei Über Taktland links von meinem Namen platzieren?») */}
        <p className="mt-4 text-sm leading-relaxed text-sbb-metal dark:text-sbb-storm">
          Der Name spielt auf den Taktfahrplan der Schweiz an. Die Texte zu Bahnhöfen und Linien setzt ein Programm aus den offenen Daten zusammen.
        </p>
      </Abschnitt>
      </div>
    </div>
  )
}

/** «2026-09-20» wird zu «20.9.2026». */
function datum(iso: string) {
  const [j, m, t] = iso.split('-').map(Number)
  return j && m && t ? `${t}.${m}.${j}` : iso
}

/** ein Thema als aufklappbare Kachel; der Titel bleibt eine Überschrift */
/** Alle Themen zu, auch beim Zurückkommen auf Info (Michael, 2026-10-02: «alle schliessen,
 *  wenn man Info verlässt»); die Quellen stehen ohnehin in der Fusszeile */
export function Abschnitt({ titel, children, offen = false, ohneVorlesen = false }: { titel: string; children: ReactNode; offen?: boolean; ohneVorlesen?: boolean }) {
  // Vorlesen (seit 2026-12-07, Michael: «Vorlesen auch bei Info unter Anleitung einbauen»)
  const [auf, setAuf] = useState(offen)
  const text = useRef<HTMLDivElement | null>(null)
  return (
    <details className="kachel group" open={offen || undefined} onToggle={(e) => setAuf(e.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3
                          [&::-webkit-details-marker]:hidden">
        <h2 className="text-lg font-semibold text-sbb-black dark:text-sbb-white">{titel}</h2>
        <span className="pfeil pfeil-unten shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">↓</span>
      </summary>
      {/* ein Tipp auf den offenen Text schliesst das Thema wieder, ausser auf einen Verweis
          oder beim Markieren von Text (Michael, 2026-10-01) */}
      <div className="cursor-pointer px-4 pb-4" onClick={(e) => {
        if (!tippSchliesst(e)) return
        zuklappTon()
        e.currentTarget.closest('details')?.removeAttribute('open')
      }}>
        {!ohneVorlesen && <VorlesenKnopf ziel={text} offen={auf} className="mb-3" />}
        <div ref={text}>{children}</div>
      </div>
    </details>
  )
}

/** ein Spiel als Unterbereich von «Spiele», auf- und zuklappbar, am Anfang zu (Michael, 2026-10-06);
 *  ein Tipp auf den offenen Text schliesst nur dieses Spiel, nicht den ganzen Bereich */
function Spiel({ titel, children }: { titel: string; children: ReactNode }) {
  const [auf, setAuf] = useState(false)
  const text = useRef<HTMLDivElement | null>(null)
  return (
    // ein eigener, heller Kasten, links bündig mit dem Titel «Spiele», dem die Spiele untergeordnet sind (Michael, 2026-10-06)
    <details className="group/spiel mt-2 rounded-lg bg-white px-4 first:mt-1 dark:bg-sbb-midnight" onToggle={(e) => { e.stopPropagation(); setAuf(e.currentTarget.open) }}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2
                          [&::-webkit-details-marker]:hidden">
        <h3 className="font-semibold text-sbb-black dark:text-sbb-white">{titel}</h3>
        <span className="pfeil pfeil-unten shrink-0 text-sm transition-transform group-open/spiel:rotate-180" aria-hidden="true">↓</span>
      </summary>
      <div className="cursor-pointer pb-3" onClick={(e) => {
        if (!tippSchliesst(e)) return
        e.stopPropagation()
        zuklappTon()
        e.currentTarget.closest('details')?.removeAttribute('open')
      }}>
        <VorlesenKnopf ziel={text} offen={auf} className="mb-2" />
        <div ref={text}><Punkte>{children}</Punkte></div>
      </div>
    </details>
  )
}

function Punkte({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed marker:text-sbb-red">
      {children}
    </ul>
  )
}

function Verweis({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
       className="underline underline-offset-2 hover:text-sbb-red">
      {children}
    </a>
  )
}

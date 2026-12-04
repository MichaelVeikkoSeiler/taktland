# Bildauftrag Gleisbau: Loks und Wagen (2026-12-03)

Michael: «Jetzt gehen wir das Zugdesign durch. Wagen für Wagen, Lok für Lok. Dafür benötige ich die Referenzbilder von dir, damit die
Grössen stimmen, und kann diese so durch ChatGPT erstellen lassen.»

Die Vorlagen liegen in `entwuerfe/gleisbau/zuege/`: je Fahrzeug ein Bild **von oben** (so fährt es auf dem Brett) und eines **von der Seite**
(so steht es im Depot und beim Kaufen). Jedes Bild ist 1536 × 1024 Pixel. Der rot gestrichelte Rahmen in der Mitte ist 1250 × 500 Pixel
(2,5 zu 1): so lang und so breit ist das Fahrzeug im Spiel. Der rote Pfeil unten zeigt die Fahrtrichtung: vorne ist rechts. Darin steht die
heutige, einfache Zeichnung. Sie zeigt nur Grösse, Farbe und was dazugehört, nicht das Aussehen.

Alle Fahrzeuge sind erfunden, keine echte Baureihe, keine Bahn, keine Marke.

## Für alle Bilder gleich (bei jedem Bild voranstellen)

```
Stil genau wie die mitgeschickten Bilder des Spiels: flache, freundliche Illustration, klare Formen, weiche Schattierung, kräftige, aber nicht grelle Farben. Ein erfundenes Schweizer Schienenfahrzeug, keine echte Baureihe. Keine Schrift, keine Nummern, keine Logos, keine Marken, keine Menschen. PNG mit durchsichtigem Hintergrund, ohne Schachbrett, ohne Boden, ohne Schienen, ohne Schatten auf dem Boden. 1536 × 1024 Pixel. Das Fahrzeug füllt genau den rot gestrichelten Rahmen der mitgeschickten Vorlage aus, vorne ist rechts. Den Rahmen und den Pfeil nicht zeichnen.
```

### Zusatz für die Bilder von oben

```
Genau senkrecht von oben gesehen, ohne jede Perspektive, man sieht nur das Dach. Gleichmässiges Licht ohne Richtung, weil sich das Fahrzeug im Spiel in alle Richtungen dreht. Keine Lampen und keine Lichter zeichnen, die setzt das Spiel selbst.
```

### Zusatz für die Bilder von der Seite

```
Genau von der Seite gesehen, ohne Perspektive, Räder unten auf einer Linie, das Fahrzeug von vorne bis hinten im Rahmen. Lampen vorne dürfen gezeichnet sein.
```

## Loks

Elektroloks haben einen Stromabnehmer mit einem Arm auf dem Dach, Dieselloks statt dessen zwei runde Lüfter und keinen Stromabnehmer.

1. **lok_adler** – Schnellzuglok «Adler», elektrisch, Grau `#5a6470`, schlank und windschnittig, die schnellste Lok.
2. **lok_libelle** – Regionallok «Libelle», elektrisch, Karmin `#a8102e`, kompakt und freundlich.
3. **lok_steinbock** – Güterlok «Steinbock», elektrisch, Tannengrün `#2f6b5e`, kantig und kräftig.
4. **lok_baer** – Güterlok «Bär», Diesel, Rotbraun `#8a3b26`, wuchtig, mit Lüftern auf dem Dach.
5. **lok_murmeli** – Rangierlok «Murmeli», Diesel, Gelb `#e0a21c`, klein und zäh, Führerhaus nicht in der Mitte, mit Lüftern.

## Wagen für Fahrgäste

6. **wagen_personenwagen** – Personenwagen, weiss mit grauem Dach, Fensterband an der Seite, Türen.
7. **wagen_steuerwagen** – Steuerwagen: wie der Personenwagen, aber rechts ein Führerstand mit Frontscheibe wie eine Lok, weisse Spitze,
   Stromabnehmer auf dem Dach.

## Güterwagen

Wo es `_leer` und `_beladen` gibt, bitte beide Bilder von oben, gleich gross und gleich gelegen, nur mit und ohne Ladung.
Von der Seite reicht das beladene.

8. **wagen_rungenwagen** – Rungenwagen: flache Plattform mit senkrechten Rungen am Rand; beladen mit Baumstämmen der Länge nach.
9. **wagen_schuettgutwagen** – Schüttgutwagen: offener grauer Kasten; leer sieht man den dunklen Boden, beladen einen Haufen Kies.
10. **wagen_kesselwagen** – Kesselwagen: liegender schwarzer Tank mit Laufsteg oben in der Mitte, Domdeckel in der Mitte (Heizöl).
11. **wagen_milchwagen** – Milchwagen: liegender weisser Tank mit blauem Streifen, Domdeckel in der Mitte.
12. **wagen_containerwagen** – Containerwagen: flacher Wagen; beladen mit einem blauen Container mit Rippen. Die anderen Farben (rot,
    grün, gelb) färbt Claude selbst um.
13. **wagen_autotransporter** – Autotransporter: offener Wagen mit Geländer; beladen mit zwei Autos hintereinander, ein rotes und ein weisses.
14. **wagen_gueterwagen** – gedeckter Güterwagen: rotbraun `#8a4b32`, gewölbtes Dach mit Rippen, Schiebetüren an der Seite.

## Reihenfolge

Am besten eines nach dem andern: zuerst das Bild von oben, dann das von der Seite. Mitschicken: die Vorlage des Fahrzeugs und zwei Bilder
des Spiels für den Stil (zum Beispiel `gb_bau_depot_01` und `gb_obj_haus_01`).

## Nach dem Erstellen

Die PNG einfach in den Chat schicken, mit dem Namen des Fahrzeugs. Claude schneidet sie aufs genaue Mass zu, macht WebP daraus und baut
sie ein: von oben auf dem Brett, von der Seite im Depot. Lampen, Schatten, Rücklichter und die Spiegelung für die Fahrt rückwärts zeichnet
das Spiel weiter selbst.

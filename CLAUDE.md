# Taktland – Regeln für die Arbeit an diesem Projekt

## Die oberste Regel: nichts erfinden

Taktland gibt **ehrliche, belegbare Informationen**. Absolut nichts wird erfunden.
Fehlt etwas oder ist etwas unklar, steht ein entsprechender Hinweis dort.

Das gilt für jede Zahl, jeden Satz und jede Frage in der App. Es gilt auch dann,
wenn eine Aussage allgemein bekannt oder offensichtlich richtig ist.

### Was daraus folgt

1. **Jede Aussage über einen Bahnhof stammt aus `data/facts/{uic}.json`.**
   Diese Datei wird aus offenen Daten erzeugt, nicht geschrieben. Was dort nicht
   steht, darf nicht in die App — auch nicht als Nebensatz.

2. **Keine Deutungen.** Verboten sind Sätze wie «Olten ist ein Pendlerbahnhof»,
   «gilt als Knotenbahnhof», «stammt aus älteren Bauzuständen», «liegt am oberen
   Zürichsee», «damit haben lange Züge Platz». Das sind Schlüsse, keine Daten.

3. **Keine Vergleiche mit anderen Bahnhöfen**, solange die Vergleichszahl nicht in
   derselben Faktendatei steht. «Der grösste Bahnhof der Schweiz» ist nicht belegt,
   auch wenn es stimmt.

4. **Allgemeines Fachwissen** – was ein Sektor ist, warum 55 cm wichtig sind – ist
   erlaubt, aber nur im Feld `erlaeuterung` und ohne Bezug auf diesen Bahnhof.
   Die App kennzeichnet es sichtbar als Erläuterung, nicht als Bahnhofsangabe.

5. **Lücken werden benannt, nicht verschwiegen.** Jede Faktendatei führt `luecken`.
   Jedes Profil übernimmt sie unverändert, die App zeigt sie an.

6. **Eine 0 heisst «nicht erfasst», nicht «nicht vorhanden».** Deshalb heissen die
   Felder `wlan_erfasst`, `billettautomaten_erfasst`, `anzahl_mit_daten`.
   Auch eine gerundete 0 ist nicht «keiner»: 119 Güterzüge im Jahr sind pro
   Tag 0, aber es sind welche.
   Und ein Platzhalter der Quelle ist keine Zahl: Die SBB schreibt 49 für
   «weniger als 50 Ein- und Aussteigende». In den Fakten bleibt das Feld leer,
   `dwv_unter` hält die Grenze fest, die App sagt «weniger als 50».

7. **Eine fehlende Angabe ist keine Tatsache.** Das ist die häufigste Fehlerklasse
   im ganzen Projekt, und sie steckte mehrfach in den Feldnamen selbst: `km`
   klang nach Länge, `gleisquerung_noetig` nach einer Tatsache, eine leere
   Höhenliste las sich wie «keine 55 cm». Ein Feldname muss sagen, was gemessen
   wurde, nicht was man daraus schliessen könnte. Wo es drei Fälle gibt - ja,
   nein, keine Angabe -, bekommt jeder sein eigenes Feld.

8. **Keine gerechneten Grössen.** Weder Summen noch Verhältnisse, auch nicht in
   Worten («die Hälfte»). Steht eine Zahl nicht in den Fakten und wird sie
   gebraucht, gehört sie in die Pipeline, nicht in den Text.

9. **Keine Glücksfragen.** Was gefragt wird, muss man wissen können. Werte, die
   weniger als 5 % auseinanderliegen, werden nicht gegeneinander gefragt,
   weder beim Sortieren noch beim Zuordnen oder beim Hotspot. Bei Jahreszahlen
   gilt statt 5 % ein Abstand von mindestens 10 Jahren (Michael, 2026-10-04). Ein Schieberegler
   darf höchstens ein Viertel seiner Spanne als richtig werten. Gleichstand ist
   kein Vorsprung: Bei gleich vielen Zügen pro Tag ist kein Abschnitt «am
   stärksten befahren». Genauso wenig darf eine Frage ihre Antwort verraten:
   «In welchem Bezirk liegt Meilen?» mit der Antwort Meilen prüft nichts. Und
   was gefragt wird, steht im Kapitel, im Text oder in der Faktenliste
   darüber: Eine Sortierfrage nach Zahlen, die nirgends stehen, ist Raten.

### Wie es geprüft wird

```bash
.venv/bin/python generator/validate.py --alle
```

Der Validator prüft mechanisch, ohne Sprachmodell: jeder `factRef` muss auflösbar
sein, jeder Wert muss stimmen, jede Zahl im Text muss aus den Fakten stammen, keine
Vermutungswörter, keine verschwiegene Lücke. Kein Profil geht ohne grünes Häkchen
in die App.

Die Regeln im Detail: `generator/SCHEMA.md`. Die Datenlage: `docs/datenlage.md`.

## Arbeitsweise

- **Diese Datei beschreibt den heutigen Stand.** Die ganze Geschichte mit Michaels Zitaten und Daten steht in `docs/chronik.md` (bis 2026-12-03 die alte CLAUDE.md vollständig, danach je Änderung ein Eintrag).
- **Bei jeder Änderung:** in `docs/chronik.md` unten einen Eintrag anhängen (Datum, Michaels Wortlaut, was geändert wurde) und hier den betroffenen Abschnitt auf den neuen Stand bringen: ersetzen, nicht anhängen; keine Ketten «seit … vorher …» in dieser Datei.
- Michael ist kein Entwickler: Antworten in einfachem Deutsch, Schweizer Rechtschreibung. Gewählte Werte (nicht aus einer Quelle) im Code und in der Chronik mit «gewählt» kennzeichnen.
- Neue Funktionen, die Michael noch nicht freigegeben hat, nur auf den eigenen Geräten zeigen (`nichtGezaehlt()` in src/zaehlen.ts).
- Neue Illustrationen von Michael kommen ins Bilderpuzzle (Bilder des Gleisbaus ausgenommen).
- Prüfen mit `cd app && npx tsc -b`; veröffentlicht wird über main (Workflow pages.yml).

## Aufbau

- **pipeline/** Rohdaten zu facts/{uic}.json (Python, pandas). **generator/** Profile schreiben und prüfen.
- **app/** PWA (React, Vite, Tailwind); Lizenzen der Bibliotheken in app/public/lizenzen/drittsoftware.txt, bei neuer Bibliothek ergänzen.
- **app/public/status.json** `"verfuegbar": false` oder fehlend sperrt Taktland überall (src/verfuegbar.ts); offline höchstens 30 Tage weiter.
- **web/** taktland.ch (reines HTML); pipeline/export_web.py legt die App unter /app/ dazu, setzt data-zahl aus dem App-Index. Abschnitt «Virtuelle Schweiz» (Michaels Illustration bilder/virtuell-hell/-dunkel.webp, in der App src/assets/auftakt-virtuell-*.webp, 1344 × 663), darunter acht Handybilder (bilder/handy-*.webp, 540 × 1170; Handy 2, Desktop 4 je Reihe); Features, Quellen und Datenschutz aktuell halten. Auftaktbild randlos (≤ 520 px), Logo/Name als sticky Leiste darunter. «So geht’s» auf dem Handy rot (rot-handy, nur-gross). robots.txt: KI-Suche erlaubt, Training gesperrt (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent, Bytespider; Content-Signal ai-train=no); sitemap.xml, llms.txt (nur was auf der Seite steht), canonical, og:*, JSON-LD WebApplication. Kein Porträt. Seit 2026-12-04 im Abschnitt Spiele die Tagesfahrt zuerst und «Dein Verlauf», im Satz oben «spielen und sehen, wie du besser wirst».
- **Gleisbau, Loks und Wagen als Bilder** (seit 2026-12-04): Michaels Sammelbild von ChatGPT (Rollmaterial/chatgpt_alle_oben_2026-12-04.webp, 18 Fahrzeuge von oben) ausgeschnitten nach app/src/assets/gleisbau/zug/ (Fläche vom Rand, masse.json mit Grösse und Körper ohne Stromabnehmer); WagenBild zeichnet ZugBild statt der Formen, Höhe im selben Massstab (470 Bildpunkte = WAGEN_LAENGE), Länge fest 0,49 (Murmeli 0,4, ZUG_BILD_LAENGE; seit 2026-12-04 gegen die Lücken), quer 1,4-mal (ZUG_BILD_BREITER), nur die Lampen darüber; Container je Wagen in vier Farben (hue-rotate), Autos in vier Farbpaaren (wagen_auto_beladen_1 bis 3, umgefärbt, gewählt). Von der Seite (Depot, Zug zusammenstellen, FahrzeugBild in GleisbauBetrieb.tsx) seit 2026-12-04 aus Michaels zweitem Sammelbild (Rollmaterial/chatgpt_alle_seite_2026-12-04.png) als seite_*.webp, Güterwagen beladen; im Autotransporter das eingeschlossene Weiss durchsichtig gemacht.
- **Rollmaterial/**, **Rollmaterial_alt/** (seit 2026-12-04): Vorlagen der Loks und Wagen des Gleisbaus; _alt bleibt, in Rollmaterial ersetzt Michael die Vorlagen unter gleichem Namen durch Bilder von ChatGPT (LIESMICH.md), danach zuschneiden und einbauen.
- **server/zaehler/** zaehler.taktland.ch (cyon, von Hand): je Tag Aufrufe (web), Geräte (app), neue (neu), ohne IP; App meldet ≤ 1×/Tag (src/zaehlen.ts); seit 2026-12-03 dazu je Wechsel in einen Bereich dessen Name (bereichZaehlen: Teil nach #/ ohne Nummern, 3dland = schweiz3d) und «tagesfahrt-ziel» (ereignisZaehlen), w=b, daten/bereiche.csv, in liste/ «Wohin die Leute gehen» (heute, gestern, 7, 30 Tage, Total); liste/ mit Passwort. Eigene Geräte: ?nichtzaehlen / ?wiederzaehlen (localStorage taktland.nichtzaehlen, nichtGezaehlt; in der App auch #/?nichtzaehlen).
- **server/daten/** daten.taktland.ch (cyon, public_html/daten, von Hand), grosse Kacheln (GitHub Pages ≤ 1 GB), .htaccess CORS. Workflow «Scharfe Umgebung» (scharf.yml, von Hand) baut Reihen aus pipeline/scharf_reihen.sh (Reihe 5 Nachträge BTI, NUR = 'scharf-r5-'; 6a–6h übrige Bahnlinien, build_scharf.py --rest k/8, ~2,8 GB, NUR = 'scharf-r6'), Pakete scharf_pakete.py (≤ 400 MB, Index scharf/index-rN.json) ins Release «scharf-1». holen.php hochladen und öffnen: holt, entpackt, fügt scharf/index.json zusammen, löscht sich; zusammen.php nur zusammenfügen. Sitzung darf keine Releases anlegen.
- **server/spiel/** spiel.taktland.ch (cyon, von Hand nach public_html/spiel.taktland.ch, Räume in daten/): raum.php reicht Ereignisse weiter, ohne IP, Räume 6 h. Rechnen auf Geräten (src/spielraum.ts, Raum.tsx, Schweiz11Online.tsx, ErratenOnline.tsx); lokal VITE_SPIEL_URL gegen php -S.
- **dreidland/** Spiel läuft in Taktland als «Virtuelle Schweiz» (erstes Spiel, spiele.ts; Reiter Spiele vor Bahnland, HAUPT in Kopf.tsx), auf 3dland.ch «3D-Land» (eigeneSeite, AUF_3DLAND). #/schweiz3d oder #/3dland öffnet gleich das Modell mit Anleitung darunter (ansichtAusAdresse); «Zurück» zu den Spielen; Bildmarke 3D-Land nur auf 3dland.ch. pages.yml: Wolken alle 3 h, Fahrplan/Züge/Schiffe täglich (actions/cache). 3dland.ch aus demselben Code (app/3dland.html, src/dreidland.tsx, vite.3dland.config.ts, scripts/3dland_fertig.mjs, app/public-3dland), Daten von taktland.ch/app/ (VITE_DATEN_BASIS) und daten.taktland.ch; Repo 3dland nur mit dreidland/veroeffentlichen.yml (täglich), Einrichten dreidland/LIESMICH.md; «3dland teilen» (Teilen.tsx). Geplant: 3dland.ch leitet auf taktland.ch/app/#/3dland weiter, wenn Michael zufrieden. Idee im Hinterkopf: 3dland.ch als mehrsprachiges Schaufenster fürs Ausland (zuerst Englisch). Taktland bleibt deutsch; auf LinkedIn nur taktland.ch.
- **data/raw/** Downloads, nicht in Git.
- **data/facts/** 1194 Bahnhöfe: SBB, andere Bahnen mit Daten für ≥ 3 Kapitel (ALLE_BAHNHOEFE_VON, ANDERE_AB_KAPITEL in pipeline/sources.py), 14 BTI- und 5 transN-Haltestellen ohne Frequenz (HALTESTELLEN_OHNE_FREQUENZ: nur Stammdaten, nicht im Duell).
- **data/bauplan.json** Handentscheide je Bahnhof. **data/profiles/**, **data/linienprofile/** gebaut, nie von Hand.
- **data/linien/** Fakten je Linie (build_linien.py), andere Bahnen und Kapitel Netz aus BAV-Schienennetz (schienennetz.py, 2021, ohne Tram). **data/linien_uebersicht.json** Linien ohne Seite, Ladetage der Quellen.
- **data/strecken.json** Netz für «Strecke» (build_strecken.py): Abschnitte mit Personenzügen plus andere Bahnen (261 BTI, 221 transN ohne Zugzahlen, BAV_OHNE_ZUGZAHLEN); bruecken_3d aus swissTLM3D nur fürs Bild (Fahrweg.nurBild); Iselle di Trasquera als GRENZPUNKTE (-1).
- **data/strecken_geometrie.json** Lage für den Fahrtmodus; fehlt/abweicht der BAV-Verlauf, kürzester Weg im swissTLM3D-Gleisnetz (verlauf_nach_tlm, abseits_m); Kilometersprünge geordnet (sprung_ordnen). Netzprüfung app/scripts/netzpruefung.ts (fahrwegBauen, src/gleisweg.ts). Offen: Burgdorf–Burgdorf Steinhof West, Campocologno–Tirano.
- **Karten-Daten** (nur zum Zeichnen): data/karte.json (build_karte.py, ohne Kartendienst), seen.json (swissTLMRegio, ≥ 0,1 km²), kartenlinien.json (für «Geo»), sehenswert.json (Gipfel swisstopo, Kulturgüter BABS, Seilbahnen BAV), bodenbedeckung.json (Wald, Siedlung), flaechen.json (BLN, Pärke, Moore, BAFU), kartengrund.json (BFS g1, Einwohner swissBOUNDARIES3D, Flüsse, Höhenstufen swissALTIRegio, Ortsnamen LK 1 Mio.; braucht rasterio, scipy, scikit-image).
- **data/tlm_bauwerke.json** Tunnel/Galerien/Brücken aller Bahnen aus swissTLM3D (fetch_tlm3d.py, build_tlm_bauwerke.py), ohne Länge (zugLaengeM in src/fahrt.ts). **tunnel_richtung.json** Portale der SBB-Tunnel laut swissTLM3D. **bruecken_bereich.json** Brückenlängen laut swissTLM3D, nur eindeutige.
- **data/schweiz11.json** Pool «Geo» (build_schweiz11.py nach export_app.py), Handy quer Karte links. **data/erraten.json** Pool «Bahnhofsuche», sechs Hinweise aus facts (build_erraten.py, Logik app/src/erraten.ts).
- **data/relief/** Bergstrecken in 3D (build_relief.py; Gotthard, Albula, Lötschberg, Brig–Zermatt, Brünig, Furka-Oberalp, Bernina, Chur–Arosa, MOB, Engelberg, Lausanne–Solothurn mit «teile»), Gelände aus data/gelaende; App komponenten/Relief.tsx (three.js). Brille (WebXR): Modell 1,2 m, tragen/skalieren/drehen (BRILLE_GROESST_M_JE_KM), A/B/X/Y für Start, Halt, Tempo; Tafel mit «Schliessen» beim Betreten. Zug Lok, 4 Wagen, Steuerwagen, Spitze karminrot; Linie auf Gleishöhe aus data/gleishoehe + 3 m (LINIE_UEBER_M), Neigung ≤ 4° (ZUG_NEIGUNG_MAX); Seilbahnen nur bis 3 km (SEILBAHN_NAH_KM).
- **data/gelaende/** 10-km-Kacheln 50 m (swissALTIRegio, .hgz, 18 MB, build_gelaende.py); «3D» beim Fahren: 30 km um Punkt 7 km voraus (fensterVorladen, GelaendeFahrt). Zuggeräusch gerechnet (src/audio.ts). Führerstand: Auge 3 m (FUEHRERSTAND_HOEHE_M), feines Gelände data/gelaende_nah (FEIN_SEITE_M), Trasse eingeebnet (TRASSE_*, gewählt), zwei halbdurchsichtige Schienen (SPUR_M, SCHIENE_M, gewählt), Tunnel als Hufeisen-Röhre mit Felswand (tunnelRoehre, felsMaterial, PORTAL_INNEN_M, TUNNEL_TAGESLICHT; erfunden), Ortstafeln (TAFEL_*, gewählt), Namen ab 1 km (SCHILD_FUEHRERSTAND_KM), Verlauf geglättet (glatt), Laden nacheinander (feinLaedt, nachNaehe, scharfBilder); Himmel gemalt (himmel). Brille: Thumbstick drücken setzt in den Führerstand in Originalgrösse (kabine, KABINE_*, Führerraum Fuehrerpult.raum).
  - Pult Bildschirm: Michaels Bild (Fuehrerbild.ts, src/assets/fuehrerstand-quer/-hoch.webp, BELEGUNG gewählt, Fuehrerpult.gross). Pult Brille: 3D (Fuehrerpult.ts): Anzeigen Strecke/Tacho 0–220/Voraus (vorListe), Hebel Bremse und Tempo (PULT_HOECHST_KMH), Tasten, zweite Reihe (zweiteLegen), Probefahrt-Zeitraffer am Hebel (PultAussen), Modellbahn-Physik Fuehrerpult.schritt (gewählt); Tastatur Pfeile, B, 0, Leertaste, H, L, P, W, T. Vollbild im Führerstand nur Bild, Sicht links/rechts am Pult (seitenblickDrehen); sonst useEchtesVollbild.
  - «Probefahren» (Modellbahn.tsx, #/modellbahn): Zusammenlegung von Probefahrt und Modell. Schritt 1 fertig: je Richtung nur Knopf «Probefahren» (RichtungKnoepfe), Probefahrt gleich in 3D, bis 200 km als Modell (MODELL_HOECHSTENS_M); fest=1 zeigt noch das Modell. Geplant: Schritt 2 (Tempo «2,5 Min.» und Hebel in die Probefahrt), Schritt 3 (alte Adressen umleiten, Modellansicht aufräumen). Modellansicht: ModellHinweis.tsx, SehenswertLegende (Vorankuendigung), XR_KNOPF, MODELL_TEMPI, ZEITRAFFER (3D ≤ 8×, ZEITRAFFER_3D_HOECHST), «Eigene Strecke» #/modellbahn/strecke mit Gelände-Band (bandBreite, ModellStrecke).

## Virtuelle Schweiz (3D Schweiz, auf 3dland.ch 3D-Land)

- **Virtuelle Schweiz: Grundlagen** («3D Schweiz» = «3D-Land» auf 3dland.ch = «Virtuelle Schweiz» in Taktland): komponenten/Schweiz3D.tsx (#/schweiz3d, #/3dland). Übersicht data/schweiz3d/ aus pipeline/build_schweiz3d.py (nach build_gelaende, build_luftbild): hoehen.hgz (Gelände auf 500 m, UInt16, Endung bewusst nicht .gz), luftbild.jpg (100 m), 1,8 MB; Ausland ohne Aufnahme im Grundton #d8d5c2. Modell direkt unter Titel/Auftaktbild, darunter Stufenzeile und Anleitung in Klappen (Abschnitt aus Anleitung.tsx; u. a. «Gebäude» vor «Züge», «Licht in der Nacht», «Seen und Seetiefe», «Woher die Daten stammen», «Was erfunden ist»). Letzter Abschnitt «Über 3D-Land» (3dland.ch, Ich-Form, mit Namen «Michael Veikko Seiler») bzw. «Über die Virtuelle Schweiz» (Taktland, ohne Namen); Schluss «… In einer etwas anderen Perspektive.»; auf 3dland.ch davor «3D-Land ist meine kleine Hommage an den öffentlichen Verkehr der Schweiz.» (in Taktland unter «Über die Virtuelle Schweiz» nicht). «Über Taktland» (Anleitung.tsx) nach Michaels Wortlaut, alle Absätze gleich gross, letzter Absatz «Taktland ist meine kleine Hommage an den öffentlichen Verkehr der Schweiz.». Texte nach Michaels Wortlaut nicht umformulieren. Auf 3dland.ch klicken Klappen hörbar (aufklappenHoeren in src/dreidland.tsx).
- **Virtuelle Schweiz: Stufen und Laden**: sechs Stufen Schweiz, 128 km, 64 km, 16 km, 4 km, 1 km. 128 km (200 m) und 64 km (100 m) über grossLaden, 16 km wie Region, RASTER_M 8, 4, 2, 1 km und 250 m. 4 km: feines Gelände und Nahbild wo vorhanden, sonst wie Region mit Hinweis; 1 km (nahLaden): zuerst scharfe Umgebung (2 m, 25 cm, bis 200 m neben Bahnlinien), dann schweiz3dfein, dann Feld darüber. Gewählt wird ein Quadrat (keine Regionen/Täler), benannt «Region um …» nach grösstem Ort der Landeskarte nach Einwohnerzahl der Gemeinde (swissBOUNDARIES3D 2026-01, einwohner_gemeinde in data/kartengrund.json, build_kartengrund.py --einwohner; sonst untere Grenze der Einwohnerklasse, KLASSE_AB). Karte zum Feld: Orte, höchster Gipfel, Seen, Kanton der Mitte. Alle Stufen in echter Höhe, keine Überhöhung. Sockel: fast schwarze matte Wand bis 6 % der Breite unter tiefsten Punkt, je Seite eigener Grauton (SOCKEL_*, gewählt); Platte darunter nur in der Brille.
- **Details auf daten.taktland.ch**: schweiz3d/ (Luftbild 2,5 m, Gelände 10 m je km, ohne weissen Rand; build_schweiz3d_details.py nach data/schweiz3d_extern, nicht in Git, ~2,3 GB; Workflow «3D Schweiz Details» .github/workflows/schweiz3d.yml, von Hand, 8 Teile; scharf_pakete.py --art schweiz3d, Release «schweiz3d-1», holen.php HOLEN = 'schweiz3d-1'); schweiz3dfein/ für 1 km (Luftbild 50 cm 2000×2000, Gelände 5 m 200×200; --fein nach data/schweiz3dfein_extern, ~34 GB; Workflow «3D Schweiz fein» schweiz3dfein.yml, 16 Teile; Release «schweiz3dfein-1»). App: schweiz3dLaden in src/gelaende.ts; fehlt der Index, nur Daten entlang der Bahnlinien.
- **Virtuelle Schweiz: Suche und Wahl**: Suchfeld (OrtSuche, oben links, 176 px) findet Orte und Weiler (data/schweiz3d/orte.json), Gipfel mit Höhe (data/schweiz3d/gipfel.json, swissTLMRegio, 3'364, build_schweiz3d.py --namen, erst beim Tippen geladen), Seen; ohne Akzente, nur Wortanfänge, Rang SUCHE_RANG, Orte mit Kanton (BFS) oder «Ausland» zuletzt. Adressen ab 3 Zeichen, 0,4 s nach Tippen, höchstens 5, über api3.geo.admin.ch SearchServer (origins=address, LV95: x ist Nord; ADRESSE_*), Platzhalter «Ort, Adresse, Gipfel»; in Datenschutz und Quellen genannt. Treffer wählt Feld um den Ort in jeder Stufe, «Gesucht: …» (gesucht, feldUmGesucht), bis man selbst wählt. Roter Kasten (kastenStoffe: Materialien vorab einmal gezeichnet). Tipp neben das Gelände nimmt Wahl zurück. «Eintauchen»-Knopf: Handy oben links (unter Suche), Tablet (istTablet, kürzere Seite ab 700 px) unten links 1,5-fach, Desktop rechts über der Reihe unten rechts. Desktop: zweiter Klick in gewählten Kasten taucht ein (waehlen); Touch: Doppeltipp bis 450 ms (DOPPELTIPP_MS, gewählt). Lupe mit Minus eine Stufe hinaus. Nach Eintauchen schaltet «Orte» sich ein, in der Brille nicht. Link von Bahnhofseite (und Tunnel/Brücken/Übergänge) #/3dland?lat=…&lon=…&name=…: lädt alle Stufen, öffnet 1 km.
- **Virtuelle Schweiz: Kamera**: nie unter dem Gelände (mind. 3 m darüber, KAMERA_UEBER_GELAENDE_KM, kameraUnten; vordere Schnittebene KAMERA_NAH_*; nicht in der Brille); fast waagrecht möglich (maxPolarAngle 0,495 π), in 4 km und 1 km bis 0,4 % der Breite ans Ziel. Startblick in Ausschnitten: 26° über Horizont, 20° westlich von Süden, Breite des Ausschnitts im Bild (BLICK_AUSSCHNITT_*, gewählt). Desktop im Feld 1 km: Doppelklick ins Gelände fliegt näher (Abstand 40 %, 0,7 s, NAEHER_*), Doppelklick in Himmel zurück (stapel).
- **Virtuelle Schweiz: Höhen, Plus/Minus, Sonne**: Schalter «Höhen» (HOEHEN_STUFEN): Linien auf 1'000–4'000 m (rot, gelb, grün, blau, gewählt) in den Wänden mit kleiner Zahl (zahlSetzen, HOEHEN_ZAHL_*) und halb durchsichtig auf dem Gelände (Marching Squares), 1,6 px (LineMaterial, HOEHEN_LINIE_PX). + und − mittig an den Wänden zur Kamera unter dem Sockel: in 16/4/1 km Reihe Stücke ansetzen/wegnehmen, höchstens 3 je Richtung, 9 total, Handy 4 (JE_RICHTUNG, hoechstens(); Annahme); an der Grenze fällt gegenüber eine Reihe weg (Knoepfe.wachsen); unterFuer ergänzt Region darunter. Sonne und Schatten: Sonnenstand über Modellmitte (src/sonne.ts, Astronomical Almanac ohne Brechung), Schattenkarte 4096 (Handy 2048), Berge ausserhalb werfen keine Schatten; «Jetzt» folgt der Uhr bis Verschiebung von Hand (jetztAn); Zeit der Szene als Versatz (versatzMs, szenenZeit in src/zuege3d.ts) gilt auch für Züge/Schiffe; ±1 h, ±1 Tag, ±1 Monat (am 31. letzter Tag des Monats). Himmelslicht am Tag fast voll, von +6° bis −6° auf Nacht (gewählt). Himmel als Verlauf (himmelMalen, #74a9dd–#f2f8fd, dunkel #050c16–#0d1b2a, gewählt), mit Sonne am Tag immer hell, Dunkelmodus wirkt sofort (useGeraetDunkel). Heute: Sonne immer an, Zeitwahl über Uhr oben im Bild (siehe späterer Abschnitt).
- **Virtuelle Schweiz: Bedienung und Knöpfe**: Wandschalter als physische Knöpfe (aus dunkel vorstehend, an eingedrückt leuchtend, KNOPF_*, LICHT; Klick knopfTon in src/audio.ts; Farben: Gelände gelb, Bäume grün, Gebäude grau, Sonne orange, Menschen #e8b48f; gewählt) über 94 % der Wand (KNOPF_WAND_ANTEIL, KNOPF_HOCH), Gruppen Orte/Gebäude/Bäume – Züge/Schiffe/Autos/Menschen – Wandern/Höhen/Gipfel/Wolken/Wetter/Sonne (KNOPF_ABSTAND); feste Plätze, nicht verfügbare gesperrt und dunkel; ausgeschaltete Schrift leuchtet schwach (SCHRIFT_LEUCHTET); Zeitreihe in zweiter Reihe rechtsbündig (SOCKEL_ZEIT, sockelTiefer, KNOPF_B). Wandknöpfe heute nur in XR, auf dem Bildschirm Symbolspalte (siehe späterer Abschnitt). Alle Schalter am Anfang aus. Orte und Höhenlinien blenden in 2,5 s von vorn nach hinten ein (VERLAUF_S, verlaufSetzen). Unten rechts Reihe: Lupe, Stern, Mein Standort, Augenhöhe, Zu zweit, Ton, XR, Vollbild (Desktop zoom 1,3, DESKTOP_KNOPF_MASS; XR am Desktop nur wenn Browser immersive-vr/-ar meldet, xrDa). Vollbild (useEchtesVollbild): Kreuz oben rechts, Modell randlos. «Mein Standort»: watchPosition, karminroter Punkt durch Berge sichtbar, erster Standort wählt Feld («Gesucht: Dein Standort»), nie gesendet. Handy in WebXR-Sitzung «✕ Schliessen» (dom-overlay). Bild 25 breit × 28 hoch, breit höchstens 85 % der Höhe. Ton aus (stummSetzen, useStumm, nicht gemerkt).
- **Virtuelle Schweiz: Brille (WebXR)**: Modell 1,2 m auf dem Tisch, Sitzung bleibt beim Eintauchen; kurzer Abzug wählt, nochmals taucht ein; gehaltener Abzug (ab 3 cm oder 0,4 s) trägt, beide skalieren 0,25–8-fach und drehen; Greiftaste Stufe zurück, Thumbstick dreht/hebt, drücken setzt zurück; Starttafel mit Tasten und rotem «Schliessen» (vorher kein anderer Abzug). Augenhöhe in der Brille ohne Knopf: im Feld 1 km zeigt der Strahl ein karminrotes Männchen (6 cm, nicht auf Knöpfen, Zügen, Schiffen, Wasser; ICH_TASTEN_KM, ICH_FLUSS_M, wasserBei), Abzug stellt in Originalgrösse hinein; dort Bogen (ICH_BOGEN_MS), >45° nach oben = Himmel = zurück (ICH_HIMMEL_GRAD); Thumbstick geht, drücken beendet (STEHEN_*, gewählt). Bäume in der Brille ohne eigenen Schatten.
- **Virtuelle Schweiz: Augenhöhe (Bildschirm)**: Knopf mit Männchen, nur 4 km und 1 km, Kamera 1,7 m über Gelände, dreht um sich, Tipp stellt dorthin, Pfeile/WASD 4 m/s (Umschalt 10×) (stehenSetzen); neues Feld beendet es.
- **Virtuelle Schweiz: Licht in der Nacht**: Fenster brennen bei Sonne unter Horizont (fensterLicht in src/gebaeudeBild.ts): Stockwerke 3 m, Achsen 3,2 m, Anteil je Stunde LICHT_ANTEIL × LICHT_MASS (0–4 Uhr halbiert), FENSTER_HELL 0,9, fern gemittelt bis 12 % (FERN_AB_M, FERN_MIN); Zufall je Stockwerk/Achse/Gebäude (FensterStil.seed), je Fenster Kreislauf 1,5–4 h mit ~8 s Übergang (FENSTER_KREIS_H, FENSTER_UEBERGANG); alles erfunden; auch im Führerstand (Dämmerung mit Anteil von 20 Uhr). Bahnhofslicht #f8f0e2.
- **Virtuelle Schweiz: Geräusche**: ohne Knopf, in 4 km und 1 km, Hörstelle (Bildschirm: Blickmitte, voll bis 1,5 km Kameraabstand, still ab 6 km; Brille: unter dem Kopf, voll bis 0,25 m, still ab 0,9 m), Siedlungsanteil aus 3×3 Punkten (data/bodenbedeckung.json), Flussnähe (data/kartengrund.json, voll bis 60 m, still ab 400 m) (UMGEBUNG_*, umgebungHoeren in src/audio.ts, UMGEBUNG_JE_S; Häufigkeit gewählt). Stadtverkehr auch in 16 km (voll bis 5 km, still ab 25 km, Siedlung 5×5 à 600 m, fern höchstens 60 %; UMGEBUNG_STADT_*). Erzeugt: Bus, Kühe, Traktor (März–Okt.), Flugzeug (6–23 Uhr); Stadt-Hupe und Krähen weg. Aufnahmen (app/public/klang/, alle CC0 von freesound.org, in Anleitung, Fusszeile beider Seiten und LICENSE nennen; weitere nur CC0 oder CC BY): stadt.mp3 (Froey_ s/700948, 62 s Schleife, STADT_*, erst bei Bedarf geladen), glocken.mp3 (deleted_user_229898 s/59901, Mai–Okt. 6–20 Uhr, Kühe/Glocken bis 2'000 m, GLOCKEN_*, weideJetzt), fluss.mp3 (Osiruswaltz s/530168, FLUSS_AUFNAHME), moewen.mp3 (se2001 s/510204; nur Seen ab 15 km² aus data/seen.json, Ufer voll bis 150 m, still ab 600 m, 6–21 Uhr; UMGEBUNG_SEE_*, MOEWEN_AUFNAHME), propeller.mp3 (Breviceps s/515293, 6–20 Uhr jedes zweite Flugzeug, PROPELLER_BIS_H), helikopter.mp3 (Tiagorlp s/693511, 7–21 Uhr, ~⅓ so oft wie Flugzeug, nie zugleich), auto.mp3 (lndip s/660324), hupe1–3.mp3 (misperpodcast s/733553, 3863 s/235363, Brett+Butter s/553150), pfiff.mp3 (SpliceSound s/218318, 0,08–1,05 s, PFIFF_LAUT 0,35; PFIFF_VOR_S 5 s vor Abfahrt, nicht am Endbahnhof, bis 600 m PFIFF_BIS_M). Gezeichnet beim Erklingen: Hochdecker (komponenten/Flugzeug.ts, 150 m über Gelände, 50 m/s, nächster Punkt nach 13 s, FLUGZEUG_*, propellerZeigen) und roter Helikopter (helikopterForm, 120 m, 35 m/s, HELIKOPTER_*). Kirchenglocken: pipeline/build_kirchen.py, 15'745 Kirchen aus swissTLMRegio (data/kirchen.json, 152 KB, export_app kopiert), Viertel- und Stundenschläge 6–22 Uhr, nur wenn Zeit von selbst läuft, voll bis 150 m, still ab 1,5 km (kirchenSchlag, KIRCHE_*), gerechnet. Schiffshorn beim Ablegen (schiffshorn, HORN_BIS_M 2,5 km). Zuggeräusch und Pfiff nur in 4 km und 1 km (ZUG_HOEREN_STUFEN).
- **Virtuelle Schweiz: Himmel**: Mond mit Phase (mondstand in src/sterne.ts, ~1° genau; Sprite in komponenten/Sternenhimmel.ts, MOND_GRAD 1,6°, Flecken erfunden MOND_FLECKEN; auch Modellbahn).
- **Virtuelle Schweiz: Wetter**: keine Wetterzeilen im Bild; Tafel des Winds unter dem Modell entfernt (Windhosen folgen weiter der Zeit; Quelle und Niederschlag der Station in Anleitung «Wetter: Wind und Niederschlag»); in Modellbahn und beim Fahren bleibt die Tafel. Bäume im Wind (baumWiegen, BAUM_WIND, Mittel der vier Windhosen, voll ab 45 km/h; Spitze 5 % Neigung, ±7 % Wiegen, ±2 % Flattern, bis 4 % Böen); mit Bäumen holt die App den Wind auch ohne «Wetter»; Schatten bewegt sich nicht mit.
- **Virtuelle Schweiz: Züge**: Stufen 4 km und 1 km. Je Zug eine Linie: je 10 m Weg die Stelle (Achse, Bahnhofsspur, Gleisfeld bis 8 m, ZUG_IM_FELD_M), Median ±40 m, von der Spitze der Achse entlang solange ≤3 m von der Spur (im Bahnhof immer), dann Lage ±60 m mit Dreiecksgewicht; beide Wagenenden auf dieser Linie (kein Einrasten je Wagen) (ZUG_QUER_*, ZUG_GLEIS_BLEIBT_M, ZUG_GLEIS_SPUR_M; gewählt). Höhe je 10 m (Achse, sonst Gelände), ±30 m gemittelt, nie steiler als ZUG_NEIGUNG (hLinie). Weg am Halt um den Unterschied zum Folgeweg verschoben (ZUG_ANSCHLUSS_M 300 m), bei Wende gilt Weg davor nicht. Wagenende mind. ZUG_UEBER_BODEN_M 0,2 m über Gelände, gehoben nur bis 4 m über der Achse (ZUG_UEBER_BODEN_BIS_M), sonst Tunnelhöhe (unter Decken verdeckt). Regel: keine Stufen, kein Zickzack zwischen Wagen. Form (komponenten/ZugForm.ts, überall): Einzelfenster (FENSTER_BREIT 0,3, FENSTER_STEG 0,1), Fensterband 0,27 (TUER_BAND), Türen TUER_BREIT 0,27, Wagen 168 (ZUG_LOK_M, ZUG_WAGEN_M; ZUG_LAENGER in Schweiz3D; Führerstand WAGEN_M 31 m), Pantograf (PANTO_*, PANTO_BREIT 0,5, PANTO_DICK 0,027), Lichtkasten auf dem Dach (LICHTKASTEN_*), Scheibe mit rotem Rahmen (SCHEIBE_*), Puffer (PUFFER_*), Steuerwagen rote Lampen (ZUG_LAMPEN 6); gewählt. Schild: «… von … nach …» (von = erster Halt im Netz), höchstens 92 % Bildbreite (SCHILD_HOECHSTENS_BREIT) und immer ganz im Bild (SCHILD_RAND_PX in schildEinpassen); nicht in der Brille. Kamera folgt Zug: Kameraknopf im Schild (schildMalen, folgenU, verfolgt), aus mit Knopf, anderem Zug oder RUECKKEHR_WEG_BILDER fehlend; Tipp daneben schliesst nur Schild. Gekoppelte Züge (gleiche Zeiten, zwei Nummern): einer weg, Echtzeit vor (kopplungFinden, gekoppeltWeg). Flügelzüge: Ende und Anfang mit gleicher Linie, gleichem Gleis 0–15 min danach (FLUEGEL_MIN, gewählt; fluegelFinden, fluegelWeg, ZugFahrt.fluegelVon/fluegelNach/vorMin/nachMin): ankommender Zug steht bis erste Hälfte abfährt; weiterfahrende als Hälften (ZugFahrt.halb: Lok, ein Wagen, Steuerwagen; ZUG_HALB_LETZT) mit seiner Verspätung; auch umgekehrt (Zusammenhängen); auch im Führerstand. Ein- und Aussteigen (mit «Züge», Halte ab 15 s): Schiebetüren je tuerStellen nur zur Perronseite (perronBei, 1,2 m), 3 s nach Ankunft auf, 5 s vor Abfahrt zu (TUER_*, TUER_LOCH_FARBE, TUER_BLATT_FARBE); mit «Menschen» 0–3 Aussteigende je Tür, Wartende bis 15 m steigen ein (AUSSTEIGEN_*, EINSTEIGEN_*, offeneTueren); gewählt.
- **Virtuelle Schweiz: Echtzeit**: GTFS-Realtime Trip Updates (opentransportdata.swiss, höchstens 2 Abfragen/min je Schlüssel). server/spiel/echtzeit.php auf spiel.taktland.ch, Schlüssel in daten/echtzeit-schluessel.txt (von Hand, nie ins Repository), höchstens alle 35 s, eigener Protobuf-Leser, 32 Teile nach crc32 der trip_id; Geräte POSTen trip_ids (a=fahrten). build_zuege3d.py schreibt zuege3d/fahrten.json (trip_ids, stop_sequence, 1,5 MB). src/echtzeit.ts alle 30 s, nur sichtbare Seite, nur wenn FeedVersion = index.stand und ≤10 min alt; Meldung je stop_sequence sonst letzte davor; Ausfälle (CANCELED/DELETED) fahren nicht; Schildzeile «Echtzeit: … Min. später», «pünktlich», «laut Fahrplan, keine Echtzeit gemeldet», «kein Halt»; Extrazüge fehlen. Workflows (pages.yml, dreidland/veroeffentlichen.yml) bauen Fahrplan Mo und Do ab 15 Uhr Schweizer Zeit neu (Tag mit «-b», Lauf 14:07 UTC). Genannt in Anleitung, Datenschutz, Fusszeile, LIESMICH von server/spiel. Nicht für den eigenen Zug im Führerstand.
- **Führerstand: Züge laut Fahrplan** (FahrplanZuege.ts): Gegenzüge nehmen keine Achse näher als 2,2 m an der eigenen Linie (GEGEN_FREI_M, eigeneBei); Zug weg, wenn das Auge in einem Wagen liegt (IN_ZUG_*). Ring der Ankündigung: xl:z-10 auf der sticky linken Spalte (Fahrtmodus.tsx).
- **Virtuelle Schweiz: Autos (Daten)**: data/autos/ aus pipeline/build_autos.py (nach fetch_tlm3d.py --strassen, in Git, export_app kopiert, ~46 MB). Autobahnen/Autostrassen aus swissTLM3D (TLM_STRASSE), getrennte Fahrbahnen (RICHTUNGSG) in Zeichnungsrichtung = Fahrtrichtung; Tunnel/Galerien/Unterführungen/Gebäude zählen zur Länge, fehlen in den Kacheln (.agz). Verkehr: ASTRA Strassenverkehrszählung übergeordnetes Netz (data.geo.admin.ch, ch.astra.strassenverkehrszaehlung-uebergeordnet, INTERLIS, 2025): Nt/Nn je Stunde Tag (6–22)/Nacht, Zählstelle über Netz bis 40 km, sonst 1'200/200 (AUTO_OHNE_ZAEHLUNG); Schwerverkehr PrctHeavyTrafficDay/Night (7./8. Wert in index.json, sonst 6 %, AUTO_LKW_OHNE_ZAEHLUNG). Übrige Strassen (10m–3m Strasse, Ein-/Ausfahrt; STRASSEN): ARE-Verkehrsmodell (NPVM 2023 und AMG, data/raw/are_belastung_strasse.gpkg; Modell, keine Zählung), ab 200 Fz/Tag (STRASSE_AB_DTV); art 2 (beide Richtungen, Spur ¼ Breite rechts, STRASSE_QUER_M) und 3 (Einbahn); Tempo nach Klasse inner-/ausserorts (10–6 m 35/80, 4 m 30/60, 3 m 25/50, Ein/Aus 60; gewählt). Ketten brechen an jeder Kreuzung (kreuzungen_finden); Verbindungen und Strassen ohne Wert als Ketten ohne eigene Autos; Kreisel (KREISEL) Einbahn im Gegenuhrzeigersinn 25 km/h (kreisel_drehen, 20. Wert); Anfang/Ende je Stück (Autobahnen Werte 10–13, übrige 16–19); Fussgänger je km (FUSS_JE_EINWOHNER 0,25 × STATPOP, 15. Wert). Siedlungsmaske in build_strassenlicht.py nach objval geordnet.
- **Virtuelle Schweiz: Autos (App)**: komponenten/Autos.ts, autosLaden in src/gelaende.ts; Knopf «Autos» nach «Schiffe», nur im Feld von 1 km (nurNah), am Anfang aus; nicht im Führerstand. Höchstens 12'000 (Handy 5'000). Autobahn: zwei Spuren 3,75 m, links 115, rechts 85 km/h; Lastwagen nur rechts; Spuren rechts des Mittelstreifens (spurenRechts, MITTEL_*); ohne Trennung 1,9 m rechts 80 km/h. Einfädeln an Ein-/Ausfahrten auf kubischer Kurve (FAEDELN_*, faedelnZwischen/Start/Lage, spurLageVor). Übrige Strassen: Spur nach gemessener Fahrbahn im Luftbild (fahrbahnMessen, spurBei, MESS_*; nur 1 km). Netz: am Kettenende weiter auf anschliessende Kette nach Verkehr (netzBauen, weiterNach, kmhAuf), Bogen (Bézier, KURVE_HALB_M 8 m, spurLage, bogen), Kurven über 7 m (Autobahn 15 m) geglättet (KURVE_GLATT_M, autoBei). Rechtsvortritt und Kreisel-Vortritt (VORTRITT_*), keine Ampeln/Signale. Kollision vermeiden (korridorPlatz, AutoRaster, KORRIDOR_*, ueberlappt); Stau erlaubt, nur Kreisblockaden lösen sich (blockadeLoesen, KORRIDOR_HOECHSTENS_S 120 s). Kolonnen 1–4 (KOLONNE_*). Halten für Fussgänger innerorts (HALT_*, stauRechnen, fussgaenger). Sonntags und an Feiertagen (VRV Art. 91, fahrverbotTag; SONNTAG_FMT Europe/Zurich) keine Lastwagen, Platz bleibt leer. Formen: Umrisse mit Rädern (AUTO_PROFILE), gerundet; Arten je festem Zufall (autoArt): SUV ⅕, Pick-up 1/15, Kleinwagen ⅙, Minibus 1/25, Kombi ⅙, Sportwagen 1/20, Mai–Sept. ⅙ Cabriolet (autoCabrio) (AUTO_ART_*, KLEINWAGEN_ANTEIL …); Sattelzug 16,5 × 2,55 × 4 m (lkwForm, LKW_*). Lack: 30 % der roten grau #8c8c8c (lackFarbe, ROT_GRAU_*). Lichter immer an, Kegel nur nachts: zwei je Auto 26 m, 4,5 m, Stärke 0,3, je Auto Länge/Helligkeit/Farbe variiert (AUTO_KEGEL_*, kegelArt, KEGEL_*); ¼ runde Scheinwerfer (autoRundeLichter, RUND_SCHEINWERFER_*), ~jedes 17. Doppelscheinwerfer bei Kleinwagen (autoDoppelLichter, DOPPEL_*, kleinDoppel); Rücklichter 45 % eckig, 15 % rund, 20 % hoch, 20 % Band (autoHeck, HECK_*). Retusche des Luftbilds unter Fahrbahnen solange an (fahrbahnRetusche; übrige ab 6 m, STRASSE_RETUSCHE_*; zurück mit retuscheZurueck). Auf Brücken Höhe der gezeichneten Fahrbahn (deckSuche in Bruecken.ts, deckRef, DECK_HOEHE_M). Entfernen von Hand: Tipp wählt (gelb #ffd23f, AUTO_TIPP_LAENGE, WAHL_FARBE), Knöpfe «… entfernen»/«Abbrechen» 22 px über dem Fahrzeug (autoKnopfRef, AUTO_KNOPF_UEBER_PX), gilt bis Neuladen; nicht Brille, nicht Zu zweit. Geräusch: auto.mp3 bei Vorbeifahrt (AUTO_SPITZE_S 4,0 s, voll bis 20 m, still ab 300 m, je Auto ≥6 s, ≤6 zugleich; AUTO_HOEREN_*, autoVorbei); Hupen kurz (Autobahn 8 %, sonst 2,5 %, AUTO_HUPE_ANTEIL, STRASSE_HUPE_ANTEIL, HUPE_KURZ) und lang bei Stau >5 s auf Autobahn (STAU_HUPE_*, HUPE_LANG); alles gewählt/erfunden; in Anleitung («Autos», Quellen, «Was erfunden ist»), Fusszeile beider Seiten, LICENSE.
- **Virtuelle Schweiz: Strassenbrücken**: Belag in Strassenfarbe der Enden aus Luftbild (belagFaktor, QuerStelle.belag in komponenten/Bruecken.ts, strassenFarbe); nahtlos an echten Enden aufs Gelände verschoben (brueckeAnschliessen); gewählt.
- **Virtuelle Schweiz: Menschen**: Knopf «Menschen» nach «Autos», 4 km und 1 km (komponenten/Menschen.ts). Wartende auf Perrons (data/perrons3d.json) = DWV/432 (WARTENDE_TEILER), nach Fläche, 1–5 Uhr niemand, 22–6 Uhr 35 %, Gruppen 1–5 (GRUPPE_PERRON, GRUPPE_RADIUS_M), Enden 55 % (PERRON_ENDE_ANTEIL). Fussgänger auf Trottoirs innerorts 1,4 m neben Fahrbahn (TROTTOIR_M) nach STATPOP 2025 (BFS, data/raw/statpop_2025_ha.csv), 7–20 Uhr voll, bis 23 Uhr 40 %, sonst 6 %. Wanderer 0,6/km (WANDERER_JE_KM), 8–18 Uhr. Gruppen 1–3 (GRUPPE_GROESSE). Figur 1,75 m, 20 Kleiderfarben (KLEID, ein Rot, sieben Grau). Bei Regen jede Dritte mit Schirm (SCHIRM_ANTEIL, schirmForm, schirmFarbe; nicht bei Schnee). Höchstens 9'000 (Handy 3'000). Alles ausser Quellen gewählt; in Anleitung und Fusszeile.
- **Zu zweit**: Raum eröffnen (4 Buchstaben, Link ?raum=, QR-Code mit QrCode aus Raum.tsx, qrcode-generator) oder Beitreten; Zeichen unten im Bild öffnet die Wahl (heute zwei Handys mit Pfeilen, siehe späterer Abschnitt). server/spiel/raum.php mit a=lage (letzte Lage je Gerät, 60 s, LAGE_ALT_S, höchstens 8) und a=lagen, Herkunft auch 3dland.ch; muss von Hand auf spiel.taktland.ch. src/zuzweit.ts jede Sekunde: Blick, Zeigepunkt, beim Führenden Stufe, Felder, Wahl, Schalter, Zeit, Stand.ausdehnung (angesetzte Stücke, je Gerät soweit hoechstens() erlaubt), Stand.zeichnungen. Wer zuletzt «Führen» drückt, führt (folgen). «Blick folgen» (am Anfang an, FOLGEN_JE_S, endet durch Ziehen über FOLGEN_LOS_PX oder Mausrad; nicht Brille/Augenhöhe). Andere als blaue Figur (ANDERE_*). Kein Ton. Zeichnen für Führende: Stecknadel, Linie, Fläche, Papierkorb (LV95 auf den Meter, Entwurf gestrichelt, höchstens 40 × 60 Punkte, ZEICHNEN_*; Karmin, depthTest aus; wenn.zeichnen); nicht in der Brille. In Anleitung und Datenschutz.
- **Offen/unklar**: Abschnitt bricht beim Thema «Zu zweit» ab; weitere Änderungen (Symbolspalte, Stufenknöpfe, Uhr oben links, Gebäude/Bäume/Sonne immer an, Ansichten merken) stehen im folgenden Teil.
- **Zu zweit (Fortsetzung)**: Zeichen zwei Handys mit Pfeilen hin und her, in jeder Stufe.
- **Virtuelle Schweiz, Stufe Schweiz**: nur das Land. Gelände ausserhalb der Landesgrenze (BFS g1, `land` in data/kartengrund.json) per alphaMap ausgeblendet (LAND_MASKE_PX), Wand entlang der Grenze (LAND_SCHRITT_M) bis knapp unter den tiefsten Punkt. Sockel bleibt Rechteck bis zum tiefsten Punkt, dunkler Deckel mit dem Land als Loch (Enklaven Büsingen, Campione gehören zum Deckel). Höhenlinien nur im Land, Grenzwand ohne Zahlen. Tipp auf den Deckel nimmt die Wahl zurück (ausserLand). Ausland als dunkelgraue Fläche knapp unter dem Deckel (Rechteck des Deckels als Loch, undurchsichtig, unbeleuchtet), dahinter Kuppel um die Kamera #2a2a2a ohne Verlauf, nachts dunkler (AUSLAND_*, LAND_*, gewählt). Startblick: Ziel LV95 2'618'000 / 1'155'000, 125 km im Bild, 40° über Horizont, 15° westlich von Süden (BLICK_SCHWEIZ_*, gewählt).
- **Bedienung auf dem Bildschirm** (Schweiz3D.tsx):
  - Schalter an den Wänden nur in einer XR-Sitzung (brilleAn); Platte unter dem Sockel nur in der Brille. Auf dem Bildschirm feste Spalte Symbole oben rechts (SCHALTER_SYMBOLE, 32 px, 8 px Abstand, am Desktop 1,3-fach; im Vollbild unter dem Kreuz, so viele Spalten wie die Höhe verlangt, vollZeilen): Orte, Züge, Schiffe, Autos, Menschen, Wandern, Höhen, Gipfel, Wolken, Wetter. An: Anthrazit, Schatten nach innen, Zeichen 30° gegen Uhrzeigersinn gedreht; aus: weiss, Schatten nach aussen; gesperrt: blass am Platz. Name als title. Symbol «Höhen»: drei gerade Linien, oben kürzer.
  - «Sonne» immer an (sonnenAn fest), ohne Symbol und Wandknopf; Sonnenstand, Schatten, Nacht zur jetzigen oder gewählten Zeit. In der Brille steht die Zeitreihe an der Wand immer.
  - Gebäude und Bäume immer an, ohne Knöpfe (gebaeudeAn, baeumeAn fest), in 4 km und 1 km, wo Daten; damit Strassen-/Bahnhofslicht und Decken immer. Gemerkte Ansichten, Links, «Zu zweit» schalten Sonne, Gebäude, Bäume nicht aus.
  - Reihe unten rechts: Lupe, Stern, Mein Standort, Augenhöhe, Zu zweit, Ton, XR, Vollbild. Mein Standort, Augenhöhe, Ton wie die Symbole (an eingedrückt, gedreht); Lupe, XR erhaben (KNOPF_AN, KNOPF_AUS, gedreht). Vollbild-Knopf unverändert. Ton: Lautsprecher schaltet allen Ton der Seite (stummSetzen, useStumm in src/audio.ts, nicht gemerkt, nicht in der Brille).
  - Oben links Suchfeld 176 px (w-44), Treffer klappen nach unten. SzenenUhr («Mo. 16.11.2026 · 21:30», Schweizer Zeit der Szene inkl. Zeitreise) in text-sm, 11 px eingerückt, ohne Hintergrund, nachts (fensterNacht > 0,5) weiss mit dunklem Schein, sonst dunkel mit hellem; Desktop rechts der Suche, sonst darunter. Knopf mit ▾ öffnet Tafel (w-64) mit Datum, «Jetzt» (neben Datum), Regler, Uhrzeit, Hinweis ausserhalb der Fahrplantage; Tipp daneben schliesst (zeitOffen, zeitTafelRef). Unter dem Modell keine Zeitzeile mehr, nur der Hinweis zum Fahrplan. «Eintauchen» auf dem Handy top-[4.25rem], Zeilen der Züge/Schiffe und Grund fehlender Fahrtnummern links top-[7.25rem].
  - Stufenknöpfe unter dem Modell: Stufe Schweiz als Michaels Umriss als Linie (64 Punkte, Strich 1,4 von 24, gewählt), dann «128 km», «64 km», «16 km», «4 km», «1 km»; jetzige Anthrazit, andere blass; Name der Stufe (mit angesetzten Stücken die Grösse) nur als title. + und − bleiben am Sockel.
  - Desktop, Feld 1 km: Doppelklick neben das Gelände (Himmel, Sockel) fliegt die Kamera zurück vor den letzten Doppelklick ins Gelände (stapel).
  - Orte beim Eintauchen: auf dem Bildschirm schaltet «Orte» sich ein, in der Brille bleibt er, wie er steht.
  - Namen nah am Boden: Kamera < 150 m über Gelände (NAMEN_NAH_M, gewählt, namenZuNah) blendet Orte, Gipfel, Gewässernamen samt Masten aus; nicht in der Brille.
- **Ansichten merken und teilen («Favoriten»)**: Stern unten im Bild merkt sofort als «Neue Ansicht», 2,5 s Hinweis im Bild, auch im Vollbild. Gemerkt (GemerkteAnsicht): Stufe, Anker (Mitte des Felds, LV95), Kamera und Ziel in LV95 und m ü. M. (aus lageRef; in der Brille ohne), Schalter, Zeit (null = jetzt, sonst ms), Ton. Liste «Favoriten» (text-lg) unter dem Modell, neueste oben, höchstens 30 (ANSICHTEN_HOECHSTENS), localStorage `taktland-ansichten`; einzeilig wie die Favoriten bei Mitfahren (Name, klein die Stufe, «Zeitreise»), roter Stern rechts in eigenem Feld (Tipp nimmt aus der Liste mit «Rückgängig»), Stift (umbenennen), Teilen (Haken nach Kopieren), Knöpfe 32 px; löschen nur mit Wischen, «Rückgängig»; «Reihenfolge ändern» (↑ ↓, «Fertig») unter der Liste. Link: #/3dland?ansicht=… (3dland.ch #?ansicht=…), JSON-Liste in base64url (ansichtCode, ansichtAusCode); Handy/Tablet Teilen-Menü, sonst Zwischenablage. Öffnen: Schalter, Ton, Zeit, Felder wie Bahnhoflink (ketteLaden), Kamera sobald das Feld steht (ansichtKamera, ansichtTick); angesetzte Stücke nicht. In Anleitung und Datenschutz («Favoriten (Bahnhöfe, Fahrten und Ansichten der Virtuellen Schweiz)»). Auch bei Mitfahren (Fahrt.tsx) heisst die Liste «Favoriten».
- **Ansicht beim Reiterwechsel**: solange das Modell offen ist, jede Sekunde im Speicher gemerkt (zuletzt, nicht während ein Feld lädt); #/schweiz3d oder #/3dland ohne Ort öffnet sie wieder; «Zurück» zur Wahl verwirft; Neuladen beginnt neu.
- **Gewässernamen**: ohne Knopf, immer an. Seen aus data/seen.json (ohne N_P, je Name grösste Fläche, die grössten 12); Flüsse aus data/kartengrund.json nur in 4 km und 1 km (längste 6, ohne Namen eines Sees), an der Linie nahe der Bildmitte entlang des Flusses gedreht (höchstens senkrecht), feiner heller Rand, Höhe des Geländes je Punkt. Kursiv, ohne Schild und Mast, feste Grösse; Farbe aus dem Luftbild (halbe Helligkeit, 1,3-fache Sättigung), dunkle Seen (< 0,22) um 0,32 heller, Flüsse dann mit dunklem Rand (GEWAESSER_DUNKEL, GEWAESSER_HELLER, GEWAESSER_*, gewählt). Sichtbar, wenn Kamera 0,3 s ruht und Platz ist: Seen in der Mitte des grössten sichtbaren Teils (Raster 48 × 48, GEWAESSER_RASTER, GEWAESSER_PLATZ ≥ 0,62); Schilder und unterste 60 px zählen nicht als Platz; Namen überdecken sich nicht (pruefen). In der Brille Seen ohne Prüfung. In «Woher die Daten stammen».
- **Sonne am Himmel**: Scheibe mit weichem Schein am Sonnenstand (src/sonne.ts), jede Stufe, bis 1° unter Horizont, tief orange und schwächer; Scheibe 1,3°, Schein 9° (SONNE_GRAD, SONNE_SCHEIBE, sonnenBild in komponenten/Sternenhimmel.ts, gewählt); nicht im Durchblick der Brille.
- **Züge in der Virtuellen Schweiz**:
  - Nur in den Feldern von 4 km und 1 km (Knopf, Zeichnen, zugFern); Schiffe ab 16 km. Zuggeräusch und Pfiff ebenso nur 4 km und 1 km (ZUG_HOEREN_STUFEN).
  - Kamera fast waagrecht (maxPolarAngle 0,495 π), in 4 km und 1 km bis 0,4 % der Breite ans Ziel, nie unter das Gelände.
  - jetztImFahrplan (src/zuege3d.ts) rechnet mit Millisekunden. Anfahren/Bremsen nach fahrtProfil (0,5 m/s², stärker wenn nötig; wegStelle), auch im Führerstand.
  - Höhe: jedes Wagenende mindestens ZUG_UEBER_BODEN_M (0,2 m, gewählt) über dem Gelände (bestandHoehe), gehoben nur bis 4 m über der Achse (ZUG_UEBER_BODEN_BIS_M, gewählt); neben einer Achse im Tunnel deren Höhe (unter Decken verdeckt, z. B. Grosse Schanze Bern). In Tunneln verdeckt.
  - Form (komponenten/ZugForm.ts, auch Modellbahn und Führerstand): nochmals 15 % schmaler; Einholmstromabnehmer auf Lok und Steuerwagen hinter dem Kopf (PANTO_*, PANTO_BREIT 0,5, PANTO_DICK 0,027); Frontscheibe schmaler, nicht bis zum Dach, roter Rahmen (SCHEIBE_*); weisser, vorne gerundeter, hinten flach auslaufender Lichtkasten auf dem Dach mit der oberen Lampe (LICHTKASTEN_*, ZUG_LAMPE_OBEN_*); feine Puffer mit Teller (PUFFER_*); Kopf ohne Kante zum Kasten, Fensterband in den Kopf (FENSTER_IM_KOPF); Fahrwerk am Kopf zurück gerundet (FAHRWERK_SCHRAEG); Lampen rechteckig mit gerundeten Ecken; Steuerwagen gleich wie Lok, Spitze weiss, drei rote Lampen (ZUG_LAMPEN 6); kein Rahmen um die Scheibe des Steuerwagens. Türen als dünner grauer Rahmen #9a9a9a links, oben, rechts mit gerundeten Ecken, bis zum weissen Kasten, je Wagen zwei nahe den Enden, Lok/Steuerwagen eine hinter dem Kopf (TUER_*, zugTueren). Alles gewählt.
  - Echtzeit: fehlt eine gültige Antwort, nennt das Schild «laut Fahrplan, Echtzeit …» mit Grund aus echtzeitStand (nicht erreichbar mit Status, andere Fahrplanfassung, veraltet, ohne Fahrtnummern).
  - Schild des Zugs: rechts karminroter Knopf mit Zugzeichen (SCHILD_KNOPF_PX, gewählt; Treffer per uv ab knopfU) öffnet den Führerstand; nicht in der Brille.
  - Zurück aus dem Führerstand: «In den Führerstand nach …» trägt &zurueck= (#/3dland?lat=…&lon=… und zuege=1); beim Fahren Knopf «Zurück zur Virtuellen Schweiz», im Vollbild oben links «‹ Virtuell» (zurueckNach in src/mitfahren.ts). Der Tab merkt sich (rueckkehr, nicht in der Adresse) Zug, Kameraversatz, Schalter, Ton, Stufe; «Zurück» setzt lat/lon auf die Stelle des Führerstands (lageBei). Die Virtuelle Schweiz stellt alles wieder her, sucht den Zug bis 60 s, setzt die Kamera mit gleichem Versatz, wählt ihn und schaut ihm nach, bis die Steuerung «start» meldet oder er 30 Bilder fehlt (RUECKKEHR_*, gewählt). Bei Verspätung kann er ausserhalb liegen. Nicht in der Brille.
- **Führerstand** (Fahren, Probefahrt, Modellbahn):
  - Züge laut Fahrplan: liegt das Auge in einem Wagen (quer bis 3 m, längs bis 5 m über die Enden), bleibt der Zug weg (IN_ZUG_* in FahrplanZuege.ts, gewählt).
  - Sonnenschalter, Windsack, Regenknopf unsichtbar im Führerstand (leisteLegen in Relief.tsx), Windsack-Tafel schliesst; Wetter gilt weiter; hinter dem Zug wieder da.
  - Wetterzeile in Modellbahn und beim Fahren nie im Bild, nur in der Tafel des Windsacks (WETTER_ZEILE_AB_PX nur noch für die Lage der Knöpfe).
  - Am Pult beim Fahren: «Beim Fahren bestimmt das Lokpersonal das Tempo» (Fuehrerpult.ts).
- **Autos (Virtuelle Schweiz)**:
  - Kurven: autoBei (Autos.ts) mittelt die Lage über 7 m davor/danach, Autobahnen 15 m (KURVE_GLATT_M, gewählt), dreiecksgewichtet.
  - Netz (build_autos.py): jede Kette an jeder Kreuzung gebrochen (kreuzungen_finden); Verbindungen in Kreuzungen und übrige Strassen ohne Wert oder < 200 Fz./Tag als Ketten ohne eigene Autos; Kreisel (KREISEL) als Einbahn im Gegenuhrzeigersinn mit 25 km/h (kreisel_drehen); je Stück Anfang und Ende der Kette (Autobahnen Wert 10–13, übrige 16–19), KREISEL als 20. Wert der übrigen Strassen; 629'560 Ketten, 87'221 km, 46 MB.
  - App (netzBauen, weiterNach, kmhAuf): am Kettenende auf anschliessende Kette (Ende bis 3 m, Einbahn nur vorwärts, keine Wende über 150°), gewählt nach Verkehr, sonst vom Anfang der eigenen; nach Zeitsprung alle an ihrem Platz. Formen je Art aus seitlichem Umriss mit schrägen Scheiben, gerundet, vier Räder (AUTO_PROFILE, gewählt).
  - Abbiegen: KURVE_HALB_M (8 m) vor dem Ende quadratische Bézierkurve auf die neue Spur (spurLage, bogen). Tempo gleitet mit 2 m/s², bremst mit 3,5 m/s² vor Vordermann (7 m, übrige Strassen) und Haltelinie (3 m vor Kreuzung). Rechtsvortritt: vorderstes Auto einer übrigen Strasse wartet bis 14 m vor der Kreuzung (Enden bis 6 m), wenn eines von rechts (> 60°) oder im Kreisel kommt; im Kreisel nie warten; nach 4 s trotzdem (VORTRITT_*, gewählt). Signale, Ampeln, Stopp in keiner Quelle.
  - Keine Kollisionen: Blick bis 45 m voraus im Streifen beider Breiten (ohne Gegenverkehr, ohne andere Autobahnspur), bremst auf 2 m (korridorPlatz, AutoRaster, Raster 45 m); gegenseitig: wer das andere rechts hat, wartet, sonst fester Zufall; gezeichnet wird kein Auto, das ein gezeichnetes überlappt (ueberlappt, quer 80 %). Stau erlaubt: hinten Wartende warten beliebig lange; nur bei Kreisblockade (jedes > 8 s) oder > 120 s Stehen verschwindet das am längsten stehende, bis es wieder frei ist (blockadeLoesen, KORRIDOR_HOECHSTENS_S, KORRIDOR_*, gewählt).
- **Bäume**:
  - Laubbäume durchs Jahr (komponenten/Laub.ts, Shader, nach Tag der Szene, szenenZeit): Austrieb Tag 100–128, danach 25 Tage heller, Färben 278–300, Laubfall 292–322, sonst Äste als dunkles Netz; je Baum ±8 Tage, je 100 m über 450 m Frühling +3, Herbst −2 Tage (AUSTRIEB, FAERBEN, FALL, STREU_TAGE, gewählt). Virtuelle Schweiz und Führerstand; in «Was erfunden ist».
  - data/waldmischung/: Waldmischungsgrad LFI (BAFU, ch.bafu.landesforstinventar-waldmischungsgrad, data.geo.admin.ch, Stand 2023-10-31, aus Sentinel-1/-2 modelliert, Anteil Laub je 10 m). pipeline/build_waldmischung.py lädt 171 MB nach data/raw, mittelt auf 50 m in 10-km-Kacheln (.mgz, UInt8 0–100, 255 ohne Angabe, 492 Kacheln, 7,8 MB, in Git, export_app kopiert). App: waldmischungLaden (src/gelaende.ts), istNadel (src/baumart.ts) mit laub: Nadel, wenn fester Zufall über dem Anteil. In Anleitung, Quellen, Fusszeile beider Seiten.
  - Ohne Angabe Annahme nach Höhe: bis 800 m Wald 40 % Nadel, Einzelbäume 10 %, bis 1'500 m steigend auf 100 % (NADEL_TIEF_WALD, NADEL_TIEF_EINZELN, gewählt); Nadelbaum schlanker Kegel (NADEL_BREITE 0,55, NADEL_HOEHE 0,8).
- **Niederschlag**: schräg im Wind: Virtuelle Schweiz Wind der Windhosen (Mittel aus mittlerem Wind und Böe, NIEDER_WIND), voll ab 45 km/h, je Meter Fall 0,9 m (Regen), 1,6 m (Schnee) (REGEN_SCHRAEG, SCHNEE_SCHRAEG, windSetzen in Niederschlag.ts); Modellbahn/Fahren Wind der Station oder Stunde (NIEDER_WIND_VOLL_KMH, wKmh in Relief.tsx); Bäume nach mittlerem Wind. Aus der Nähe (Kamera < 0,8 Breiten vom Ziel) Striche kürzer bis 12 % (NAH_AB, NAH_MIN), Deckkraft 0,45 (STRICH_DECKT); nicht in der Brille. Gewählt.
- **Wolkenballen** (WolkenBild.ts, auch Führerstand): Lage zufällig bis 0,65 Abstände verschoben, Grösse 0,65–1,35, mit 55 % kleiner Nachbarballen (BALLEN_STREU, BALLEN_NEBEN_ANTEIL, gewählt).
- **Stadtlicht im Feld 16 km**: Lampen aus data/strassenlicht ohne Gebäude, 4-mal grössere Flecken, halb so hell, ohne Masten (LICHT_FERN in Strassenlicht.ts, gewählt).
- **data/schweiz3d/orte.json**: alle Ortschaften und Weiler aus swissTLMRegio mit Rang nach Objektart (build_schweiz3d.py, 18'096). Dunkelgrauer Mast 2 px (gleiche Farbe wie Schild, ohne Rand), dunkelgraues Schild mit leicht abgerundeten Ecken, Name weiss. Je Stufe ab einem Rang, mit Abstand (ORT_*); in der Stufe Schweiz nur Orte in der Schweiz. Sichtbar mindestens 3 (wenn vorhanden), höchstens 5 im Bild, grösste nach Rang, bei Gleichstand näher an der Bildmitte, ohne Überdeckung; neu gewählt nach 0,25 s Ruhe, Brille alle 0,5 s (ortAuswahl, ORT_MIN, ORT_MAX). Gipfel gleiche Masten.
- **data/schweiz3d_probe/**: Gebäude und Bäume in 6 × 6 km um Köniz und 8 × 8 km um den Gantrisch, alles, Farben aus SWISSIMAGE 2 m (pipeline/build_schweiz3d_probe.py, 14'864 Gebäude, ~630'000 Bäume, ~11 MB); probeLaden in src/gelaende.ts; Fallback hinter schweiz3dumwelt.
- **data/schweiz3dumwelt_extern/**: Gebäude und Bäume der ganzen Schweiz auf daten.taktland.ch, nicht in Git. pipeline/build_schweiz3d_umwelt.py --art gebaeude|baeume --teil k/n (Streifen der 10-km-Spalten West–Ost), Dächer aus SWISSIMAGE 2 m übers Netz, Kronen aus data/luftbild. Workflow «3D Schweiz Gebäude und Bäume» (.github/workflows/schweiz3dumwelt.yml, von Hand, Gebäude 18, Bäume 9 Streifen), Release «schweiz3dumwelt-1», holen.php (HOLEN = 'schweiz3dumwelt-1') nach schweiz3dumwelt/gebaeude/ und /baeume/. App: probeLaden, probeDa, umweltGanz, vor den Probeausschnitten. Höchstens 1,2 Mio. Waldbäume, Handy 300'000, Brille 50'000, darüber Wald lichter, Einzelbäume bleiben (BAUM_HOECHSTENS, Annahme). compileAsync vor dem Erscheinen; Materialien einer Stufe erst 4 s nach Wechsel weg (spaeterWeg). Bild Feld 4 km 2048 px, Feld 1 km in der Brille 2048, Schattenkarte Brille 2048 (BRILLE_SCHATTEN_PX). Bei webglcontextlost endet die Sitzung mit Hinweis.
- **data/wanderwege/**: swissTLM3D Ebene Strasse mit WANDERWEGE (Wanderweg, Bergwanderweg, Alpinwanderweg), ohne Tunnel, Douglas-Peucker 2 m, je 10-km-Kachel .wwg (pipeline/build_wanderwege.py, 408'970 Stücke, 9,3 MB). App ab der Stufe 20 km (heute vermutlich 16 km, unklar), aufs Gelände gelegt, gelb/rot/blau ohne weissen Rand, 1,4 px (WANDER_PX, WANDER_FARBEN, gewählt). Schalter «Wandern», am Anfang aus; in der Brille an den Wänden.
- **data/luftbild/**: SWISSIMAGE (swisstopo, 2-m-Fassung je km, data.geo.admin.ch) auf 10 m, JPEG im 10-km-Raster, je km neuester Jahrgang (2017–2025), Jahre in index.json (pipeline/build_luftbild.py --alle, 508 Kacheln, 105 MB; Rohbilder je Kachel gelöscht; Ausland fehlt). Knopf «Luftbild», Gebiete nur als Umriss; ohne Bild oder bei reinweisser Kachel die Geländefarben (ohneLeeres); höchstens 25 Bilder geladen; Fehlendes wird zweimal einzeln nachgefragt.
- **data/luftbild_grob/**: Luftbild auf 330 und 165 px je 10-km-Kachel (~30 und 60 m; pipeline/build_luftbild_grob.py, 15 und 4 MB, in Git, export_app kopiert). luftbildKachel lädt die kleinste Fassung mit genug Bildpunkten für die Leinwand (luftbildLaden mit leinwand; grossLaden gibt 2048 oder 4096), sonst die volle.
- **data/luftbild_nah/**: Nahbild 2,5 m bis 500 m neben den Bahnlinien aus swissTLMRegio (data/kartenlinien.json), je km JPEG 400 × 400, sonst weiss (pipeline/build_luftbild_nah.py, ~10'000 km). App: zweites Netz, 6 km um den Blickpunkt, neu ab 1,5 km Weg, nur näher als 25 km (NAH_SEITE_M in Relief.tsx), Weiss und 4-px-Saum durchsichtig (NAH_SAUM), Umrisse und Km-Netz darauf.
- **data/gelaende_nah/**: swissALTI3D (2-m-Fassung, nur Übersicht gelesen) auf 10 m, gleiche km wie luftbild_nah, je km 100 × 100 Höhen in .hgz (Int32 tiefste Höhe dm, dann Zeilendifferenzen; pipeline/build_gelaende_nah.py, 97 MB, 9'672 km); feinLaden in src/gelaende.ts.
- **data/scharf/**: Versuch auf Müntschemier–Bern, Bern–Biel/Bienne, Biel/Bienne–Neuchâtel, Neuchâtel–Buttes. SWISSIMAGE 10 cm auf 25 cm (JPEG 1000 × 1000) und swissALTI3D 2 m (126 × 126, .hgz UInt16 über tiefster Höhe, 65535 ausserhalb), Kacheln 250 m, nur 200 m neben Bahnlinien (swissTLMRegio) höchstens 700 m neben dem Zug (STRECKEN in pipeline/build_scharf.py, 1'499 Kacheln, 201 MB).
  - Führerstand: Netz je Kachel, eigenes Bild bis 800 m um einen Punkt 400 m voraus, mit Tempo weiter (4 s, höchstens +1,6 km; SCHARF_BILD_M, SCHARF_VORAUS_S), sonst Leinwand des feinen Geländes, das darunter 5 m sinkt; nur mit Luftbild.
  - Verlauf alle 5 m mit Glockenkurve geglättet, Kurve rückt höchstens 0,5 m nach innen (σ = √(2·R·0,5 m), 6–35 m, Enden gespiegelt; glatt, glattBei in src/gleisweg.ts, GLATT_*).
  - Höhe der Linie (profilRechnen): Gelände ohne Brücken/Tunnel, Median ±50 m, Mittel 150 m, dann 30 m (PROFIL_MEDIAN_M …); Täler/Buckel ohne Bauwerk (< 1,5 km breit, > 6 m tief, > 8 %) gerade über-/unterquert (TAL_FENSTER_M …); 150 m vor/nach Tunnel Gerade, Linie nie darüber (TUNNEL_ANLAUF_M); wo data/gleishoehe vorhanden, gilt diese (1 m darüber). Ende ausserhalb mit grober Höhe, um Unterschied verschoben; Tunnel/Brücken für die Höhe immer alle (wegDerFahrt). Blick in Gleisrichtung, geneigt zur Linie 300 m voraus.
  - Brücken: Platte ohne Pfeiler, so breit wie die Gleise laut data/bahnbruecken.json, 3,5 m über die äussersten, andere Gleise als Schienen mit festem Abstand (Median), brueckeQuer; Rand und Gleisabstand 4,5 m Annahme. Gemalte Oberfläche (brueckenBild: Beton mit Körnung und Schalungsfugen, Schotter zwischen Randbalken, Belag) und Ambient Occlusion von Hand, erfunden.
  - Retusche unter Bahn- und Strassenbrücken (Nahbild und scharf; im Führerstand und in der Virtuellen Schweiz, retuschieren): Bild gleich neben der Brücke um die Streifenbreite verschoben (nicht gespiegelt), von beiden Seiten zur Mitte überblendet, je Seite farblich angeglichen, höchstens 40 vom Verlauf zwischen den Rändern (RETUSCHE_KLON_MAX); keine KI, keine Quelle.

## Daten für 3D und Führerstand

- **data/gebaeude/**: swissBUILDINGS3D 3.0 (swisstopo, CityGML je Kartenblatt, neuester Jahrgang; mapbox_earcut), Mitte bis 400 m neben Bahnlinien, Müntschemier–Bern–Biel/Bienne–Neuchâtel; .bgz je 500 m (pipeline/build_gebaeude.py, 23'732 Gebäude, 10,5 MB); Führerstand (gebaeudeSetzen in Relief.tsx, gebaeudeKachel in src/gelaende.ts) und «3D Schweiz». src/gebaeudeBild.ts (alles gewählt): Wände 2 m tiefer, Körnung, AO von Hand, Putzton je Gebäude (gebaeudeFarben), Luftbild auf Dächern in «3D Schweiz» (gebaeudeNetz), Fenster auch am Tag (FENSTER_GLAS, FENSTER_TAG), Fensterart je Gebäude (FENSTER_ARTEN, FENSTER_LADEN). Ohne Fenster: runde Gebäude (RUND_*) und laut GWR (BFS, GKLAS 1251/1252; pipeline/gwr.py, OHNE_FENSTER; 4. Byte der Farbe in .bgz, GebaeudeKachel.art, aOhne; nur Gebäude der ganzen Schweiz, Workflow «3D Schweiz Gebäude und Bäume», GWR nur vom Workflow erreichbar). Fehlendes Dach flach ergänzt (dach_ergaenzen, DACH_*, shapely; erfunden, nur CityGML).
- **data/baeume/**: swissTLM3D Einzelbäume und Waldflächen mit gezeichneten Bäumen (DICHTE, gewählt), Kronenfarbe aus Nahbild; .bmd (gzip) je 500 m (pipeline/build_baeume.py, 201'787 Bäume, 1,4 MB). Führerstand: InstancedMesh, BAUM_FORM (gewählt), keine Krone <5 m an der Strecke (BAUM_LICHTRAUM_M). Laub/Nadel istNadel in src/baumart.ts (Annahme; NADEL_BREITE, NADEL_HOEHE).
- **data/gleishoehe/**: Gleisachsen swissTLM3D (TLM_EISENBAHN, ohne Standseilbahnen) alle 20 m, Tunnel als negative Punktzahl (mitGleisTunneln); 10-km-Kacheln (pipeline/build_gleishoehe.py, 340, 4,3 MB). gleisHoehenLaden in Relief.tsx: Achse bis 25 m, ≤45°, Viterbi (GLEIS_STEIL 8 %), Lücken bis 1,5 km gerade, 30 m gemittelt; Linie in 3D und Führerstand. Regel: auf Doppelspur links fahren (GLEIS_RECHTS_KOSTEN, GLEIS_NACHBAR_M 3–9 m in src/gleisweg.ts). Führerstand seitlich eingerastet (pkGleis).
- **data/bahnbruecken.json**: Gleisachsen auf Brücken mit ANZAHL_SPUREN (pipeline/build_bahnbruecken.py, 6'708, 421 KB), Breite der Bahnbrücken im Führerstand (GLEIS_BEGLEITET).
- **data/strassenbruecken.json**: Strassenbrücken über der Bahn (pipeline/build_strassenbruecken.py); von der App nicht mehr gelesen, ersetzt durch data/bruecken3d.
- **data/gebaeude_extern/, data/baeume_extern/**: je Kanton für daten.taktland.ch, nicht in Git (build_gebaeude.py / build_baeume.py --kanton BE, --alle; Band in pipeline/umgebung.py, 400 m um alle Bahnlinien swissTLMRegio); FileGDB über ogr2ogr (gdal-bin); keine Krone <5 m an Gleisachsen (LICHTRAUM_M); Bäume im Führerstand bis 1,7 km (BAUM_BIS_M). Workflow «Gebäude und Bäume» (.github/workflows/umgebung.yml, von Hand), pipeline/umgebung_pakete.py, Release «umgebung-1», server/daten/holen.php (HOLEN = 'umgebung-1'). Kacheln dort gehen vor; fehlendes Verzeichnis nach einer Minute neu angefragt (NOCHMALS_MS, auch scharf/).
- **data/scharf_extern/**: weitere scharfe Kacheln für daten.taktland.ch, nicht in Git (build_scharf.py --extern --relief NAME / --weg A B); App liest scharf/index.json (DATEN_URL), Kacheln der App gehen vor.
- **data/wetterstationen.json**: 159 Stationen MeteoSchweiz (SwissMetNet, OGD; pipeline/build_wetterstationen.py aus ogd-smn_meta_stations.csv). Echtes Wetter in Probefahren und Fahren (src/wetter.ts): alle 10 Min. Messung der nächsten Station direkt bei data.geo.admin.ch (CORS). Regel: immer echtes Wetter, Sonnenschalter (leuchtend) = Schönwetter. Annahmen: Bewölkung aus Sonnenminuten, Regen ab 0,1 mm/30 Min., Schnee bis 1 °C, Stärke staerkeAus; bewoelktOhne nennt den Grund. Szene (Relief.tsx, nicht bei «Wo fahre ich?»): grauer Himmel, Regen/Schnee (NIEDER_STAND_KM, NIEDER_TISCH_M), Dunst (DUNST_JE_KM), im Tunnel nichts (augeImTunnel). Regenknopf blendet Niederschlag aus (regenAus, taktland-regen-aus). Wetterzeile nur in der Windsack-Tafel; im Führerstand Sonnenschalter, Windsack, Regenknopf unsichtbar (leisteLegen).
  - Windhose (komponenten/Windhose.ts, src/windhosen.ts): Messung und lokale Prognose (ogd-local-forecasting, bis 192 h, src/wind.ts mit Range-Teilabrufen); immer vier (vierWindhosenBauen), in «3D Schweiz» fest auf den Modellvierteln, in Probefahren nach Bewegung neu (LAENGSTENS_MS); voll ab 28 km/h (VOLL_KMH); Zahlen «Mittel | Böe», darüber °C (TEMP_UEBER); in «3D Schweiz» nach Szenenzeit (windBei, windFrueher, windVerlauf), Knopf «Wetter». WindTafel (komponenten/WindTafel.tsx, nur Probefahren/Fahren) mit Prognoseregler, Woche, Niederschlag (niederAusStunde). Geräusch wetterGeraeusch in src/audio.ts (gewählt). Striche Niederschlag.ts (FERN_AB, FERN_MIN, KLEIN_MIN, BRILLE_KLEINER, BRILLE_HALB_ANTEIL). In «3D Schweiz» Niederschlag aus data/wolken, Station nur ersatzweise.
- **data/seegrund/**: swissBATHY3D (swisstopo, 22 Seen) auf 25 m, .sgz in 10-km-Kacheln, Spiegel = Median swissALTIRegio (pipeline/build_seegrund.py, ~3 GB laden); uferAnlegen (Annäherung). App ab Region (seegrundLaden, seegrundSetzen): keine eigene Wasserfläche; See per SEE_FLACH_M; Grund nur in den Wänden (WASSER_SCHNITT_*, gewählt); Sockel nach der Oberfläche.
- **data/fels/**: swissBEDROCK (swisstopo, Band BEM) auf 50 m, .fgz (pipeline/build_fels.py, 370 Kacheln, 8 MB); Lockergestein in den Wänden LOCKER_FARBE #8a6e48 (gewählt); GeoMol und Lithologie geprüft, nicht eingebaut.
- **data/sterne.json**: 5'044 Sterne, Hipparcos (ESA) via d3-celestial 0.7.35 (BSD, drittsoftware.txt) (pipeline/build_sterne.py, 98 KB); src/sterne.ts, komponenten/Sternenhimmel.ts (HIMMEL_NACHT); auch Probefahren/Fahren bei echtem Wetter (nachtRechnen); Schönwetter und «Wo fahre ich?» immer Tag.
- **data/zuege3d/**: Züge laut Fahrplan für «3D Schweiz» (beide Seiten). pipeline/build_zuege3d.py aus GTFS opentransportdata.swiss: Züge an Netzbahnhöfen, 14 Tage, Weg per Dijkstra (src/wegsuche.ts), je 10-km-Kachel (~49 MB, nicht in Git, je_halt mit Gleis); täglich in dreidland/veroeffentlichen.yml und pages.yml (zuege3d/). src/zuege3d.ts: Stelle laut Fahrplan (ZUG_STEHT_MIN, ZUG_KURZHALT_*; Annahmen). Schweiz3D.tsx, Form komponenten/ZugForm.ts: GLATT_*, ZUG_FERN, ZUG_NAH_MASS, ZUG_NAH_1KM_MASS, ZUG_MASS_BREITE, randSchnitt; Gleise im Bahnhof aus data/gleise3d.json, sonst gleisFeld (ZUG_SPUR_*, ZUG_GLEIS_*, imGleisfeld, ZUG_IM_FELD_M, ZUG_TUNNEL_NAH_M), ausweichenWaehlen, hintereinander, ZUG_LINKS; Lichter (ZUG_LAMPE_*, ZUG_INNEN_*, ZUG_STIRN_*, ZUG_STIRN_HALT_*); alles gewählt. Hinweis 3 s (HINWEIS_KURZ_MS). Tipp zeigt Schild (ZUG_TIPP_WINKEL 1,25°, Brille 4°, ZUG_ZIEL_HELL). Geräusch zuegeHoeren (FERN_*, ZUG_HOEREN_BLICK_M, ZUG_HOEREN_BRILLE). Führerstand: komponenten/FahrplanZuege.ts (EIGEN_* blendet eigenen Zug aus). «In den Führerstand nach …»: Probefahrt nach Fahrplan (plan=, zugPlan, src/mitfahren.ts, fahrtProfil, PLAN_BESCHLEUNIGUNG), gleich im Vollbild; von 3dland.ch &von3d=1 mit «Zurück zu 3D-Land» / «‹ 3D-Land».
- **data/schiffe3d/**: Schiffe laut Fahrplan (pipeline/build_schiffe3d.py via build_zuege3d.py; GTFS route_type 4/1000, 14 Tage); Weg auf Kurslinien swissTLMRegio (data/schifflinien.json aus pipeline/build_schifflinien.py, 780 Linien, in Git; ANLEGEN_M, UMWEG); schiffe.json neben die Seite. src/schiffe3d.ts, Knopf «Schiffe», komponenten/SchiffForm.ts (gewählt), SCHIFF_FERN.
- **data/wolken/**: ICON-CH1-EPS (MeteoSchweiz, OGD, CC-BY; STAC auf data.geo.admin.ch, GRIB2 über eccodes), pipeline/build_wolken.py: CLCL/CLCM/CLCH auf 2 km, 24 h CLC mit HHL (wolken3d.wgz), niederschlag.wgz (TOT_PR, SNOWLMT); nicht in Git; Workflow von 3dland.ch und pages.yml alle 3 Stunden. src/wolken.ts, Knopf «Wolken»; Wolkenballen (wolkenBallen in komponenten/WolkenBild.ts, BALLEN_*, gewählt), auch im Führerstand (WOLKEN_FUEHRER_M, WOLKEN_NEU_M); Niederschlag je 2-km-Zelle (niederschlagBei, komponenten/Niederschlag.ts).
- **data/strassenlicht/**: Lampen erfunden, belegt nur die Lage (pipeline/build_strassenlicht.py nach fetch_tlm3d.py --strassen): Strassen in Siedlungen alle 35 m, Gleise um Bahnhöfe alle 30 m; ~1,2 Mio. + 32'000, 5 MB (.lgz). strassenlichtLaden, lampenBauen (komponenten/Strassenlicht.ts, beide Apps); LICHT_*, LICHT_MAST_* (gewählt). Anleitung «Licht in der Nacht». Fensterlicht gemittelt (src/gebaeudeBild.ts).
- **data/fahrleitung/**: Masten erfunden, belegt nur Elektrifizierung laut BAV (pipeline/build_fahrleitung.py; 155'601, 0,7 MB, .mgz, in Git). komponenten/Fahrleitung.ts (gewählt); mastenLaden, mastSetzen; MAST_AUF_BRUECKE_M; Regel: keine Masten auf der Strecke (vonLinieWeg, MAST_ABSTAND_M). Drähte fahrleitungsDraehte (ACHSE_UNTER_DRAHT_M, DRAHT_VOLL_KM, DRAHT_WEG_KM).
- **data/gleise3d.json**: Gleis je Achse aus Sektortafeln der SBB und Achsen swissTLM3D (pipeline/build_gleise3d.py; Annahme), 1'008 Gleise in 375 Bahnhöfen; unterirdische fehlen.
- **data/bruecken3d/**: Brücken aus swissTLM3D ab 12 m (pipeline/build_bruecken3d.py, 474 Kacheln, 1 MB, .bjz, in Git). brueckenLaden; komponenten/Bruecken.ts für beide (gleisPlatten, brueckenBild, gewählt, ohne Pfeiler); Luftbild darunter retuschiert (retuschieren, RETUSCHE_*; in «Was erfunden ist»), Dächer darüber mit Bild vor der Retusche; Führerstand fremdeBruecken.
- **data/brueckenart.json**: Bauart aus Wikidata (CC0) (pipeline/build_brueckenart.py; Workflow «Brückenart», von Hand). komponenten/Bauart.ts: Bogen, Pfeiler, Fachwerk (BOGEN_*, PFEILER_*, FACHWERK_*); Form erfunden.
- **data/perrons3d.json**: Perronkanten SBB (BehiG, data/raw/21197_behig-haltekantesegment.csv; Punkte auf der Gleisachse) und Gleishöhe swissTLM3D (pipeline/build_perrons3d.py; KANTE_M, gewählt; 1'310 Perrons, in Git). komponenten/Perrons.ts für beide; PERRON_HOEHER_M, PERRON_LINIE_M.
- **data/decken.json**: Decken über Gleisen aus data/gebaeude und Gleisachsen (pipeline/build_decken.py, 22, in Git); komponenten/Decken.ts, Anthrazit #3b3b3d; nicht im Führerstand.
- **data/fahrplan/**: für «Welcher Zug?»: Züge, Netzbahnhöfe, 60 Tage (pipeline/build_fahrplan.py); nicht in Git, beim Veröffentlichen montags und donnerstags neu.
- **data/standort.json**: Lage jedes Tunnels, jeder Brücke, jedes Bahnübergangs für die Seite «Standort» (pipeline/build_linien.py).

## Befehle

```bash
python pipeline/fetch.py                    # Datasets laden
python3 pipeline/fetch_schienennetz.py      # Schienennetz des BAV laden (31 MB)
.venv/bin/python pipeline/build_facts.py --all   # Fakten für alle Bahnhöfe
.venv/bin/python generator/validate.py --alle    # Profile prüfen
.venv/bin/python generator/bauplan.py 8502226 8506300  # neue Bahnhöfe in den Bauplan
.venv/bin/python generator/bauen.py 8502218 --zeigen   # Profil bauen und lesen
.venv/bin/python generator/bauen.py --alle --pruefen   # was würde ein Neubau ändern?
.venv/bin/python generator/bauen.py --alle             # alle Profile neu bauen
python3 generator/offen.py 8                     # die nächsten Bahnhöfe ohne Profil
.venv/bin/python generator/sortieren_richten.py --alle   # knappe Sortierfragen zeigen
.venv/bin/python pipeline/build_linien.py        # Fakten für die Linien
.venv/bin/python generator/linien.py 600 --zeigen    # Linienseite bauen und lesen
.venv/bin/python generator/linien.py --alle          # alle Linienseiten bauen
.venv/bin/python generator/linien.py --validieren    # Linienseiten prüfen
.venv/bin/python pipeline/build_strecken.py      # Netz für die Seite «Strecke»
cd app && npx vite build -c scripts/vite.netzpruefung.config.ts && node node_modules/.netzpruefung/netzpruefung.js   # Prüfung über das ganze Netz
python3 generator/strecken.py --validieren       # Tunnel und Brücken je Abschnitt prüfen
python3 generator/strecken.py "Zürich HB" "Lugano"   # Weg zeigen
.venv/bin/python pipeline/build_karte.py         # Netz für die kleine Tunnelkarte
.venv/bin/python pipeline/build_seen.py         # Seen für die Karten (swissTLMRegio)
python3 pipeline/build_sehenswert.py             # Gipfel, Kulturgüter, Seilbahnen, Flächen
.venv/bin/python pipeline/build_bodenbedeckung.py  # Wald und Siedlung (swissTLMRegio)
.venv/bin/python pipeline/build_kartengrund.py   # Grenzen, Flüsse, Höhenstufen für die Karten
python3 pipeline/fetch_fahrplan.py              # Fahrplan (GTFS) laden, 290 MB, entpackt 4,5 GB
.venv/bin/python pipeline/build_fahrplan.py      # Züge und Halte für «Welcher Zug?», vor export_app
.venv/bin/python pipeline/build_zuege3d.py       # Züge laut Fahrplan je Kachel für 3dland.ch (data/zuege3d) und Schiffe (data/schiffe3d), sonst im Workflow von 3dland
.venv/bin/python pipeline/build_schifflinien.py   # Kurslinien der Schiffe aus swissTLMRegio (data/schifflinien.json), vor build_zuege3d
.venv/bin/python pipeline/build_wolken.py         # Wolken aus ICON-CH1-EPS (MeteoSchweiz) für «3D Schweiz» (data/wolken), braucht eccodes, sonst im Workflow von 3dland
python3 pipeline/fetch_tlm3d.py                  # Ebene Eisenbahn aus swissTLM3D (60 MB von 3,6 GB)
.venv/bin/python pipeline/build_tlm_bauwerke.py  # Tunnel und Brücken aller Bahnen, vor build_strecken
.venv/bin/python pipeline/build_tunnel_richtung.py  # Anfang und Ende der SBB-Tunnel laut swissTLM3D
.venv/bin/python pipeline/build_bruecken_bereich.py  # Brückenlängen laut swissTLM3D, vor build_strecken
.venv/bin/python pipeline/build_schweiz11.py   # Pool für «Geo», nach export_app
.venv/bin/python pipeline/build_erraten.py      # Pool für «Bahnhofsuche» aus data/facts
.venv/bin/python pipeline/build_tagesfahrt.py   # Vorrat für «Tagesfahrt» (data/facts, data/linien, karte.json), vor export_app
.venv/bin/python pipeline/build_quartett.py         # Karten für «Quartett» aus data/facts, vor export_app
.venv/bin/python pipeline/build_kartenlinien.py   # Kantonsgrenzen und Bahnlinien für die Karte von «Geo»
python3 pipeline/build_wetterstationen.py          # Wetterstationen von MeteoSchweiz für das echte Wetter in der Modellbahn
.venv/bin/python pipeline/build_seegrund.py          # Seegrund von 22 Seen (swissBATHY3D) für «3D Schweiz», etwa 3 GB laden, vor export_app
.venv/bin/python pipeline/build_waldmischung.py       # Waldmischungsgrad LFI (BAFU) für Laub- und Nadelbäume, lädt 171 MB, vor export_app
.venv/bin/python pipeline/build_fels.py              # Felsoberfläche (swissBEDROCK) für die Wände von «3D Schweiz», vor export_app
python3 pipeline/build_sterne.py                   # Sterne (Hipparcos über d3-celestial) für den Nachthimmel in «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_relief.py       # Bergstrecken in 3D (Ausschnitt, Linie, Bauwerke; Gelände aus den Kacheln)
.venv/bin/python pipeline/build_gelaende.py     # Geländekacheln der ganzen Schweiz für «3D» auf jeder Fahrt
.venv/bin/python pipeline/build_luftbild.py --alle   # Luftbild (SWISSIMAGE) der ganzen Schweiz, Stunden, vor export_app
.venv/bin/python pipeline/build_luftbild.py --orte Gümmenen Müntschemier   # Luftbild rund um eine Strecke
.venv/bin/python pipeline/build_schweiz3d.py        # Übersicht der Schweiz für «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_schweiz3d_details.py --teil 3/8   # Details für «3D Schweiz» (daten.taktland.ch)
.venv/bin/python pipeline/build_schweiz3d_details.py --fein --teil 3/16   # dito auf 50 cm und 5 m für die Stufe 1 km
.venv/bin/python pipeline/build_wanderwege.py            # Wanderwege der Schweiz für «3D Schweiz» (nach fetch_tlm3d.py --strassen), vor export_app
.venv/bin/python pipeline/build_schweiz3d_probe.py         # Gebäude und Bäume um Köniz und den Gantrisch für «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_schweiz3d_umwelt.py --art baeume --teil 3/9   # Gebäude oder Bäume der ganzen Schweiz (daten.taktland.ch)
.venv/bin/python pipeline/build_luftbild_grob.py     # Luftbild verkleinert für die grossen Ausschnitte der Virtuellen Schweiz, nach build_luftbild, vor export_app
.venv/bin/python pipeline/build_luftbild_nah.py      # Nahbild (2,5 m) entlang der Bahnlinien, etwa eine Stunde, vor export_app
.venv/bin/python pipeline/build_gelaende_nah.py      # feines Gelände (10 m) entlang der Bahnlinien für den Führerstand, vor export_app
.venv/bin/python pipeline/build_scharf.py --extern --relief gotthard   # scharfe Kacheln für daten.taktland.ch
.venv/bin/python pipeline/build_gebaeude.py       # Gebäude (swissBUILDINGS3D) entlang Gümmenen–Bern, vor export_app
.venv/bin/python pipeline/build_scharf.py --extern --weg Bern Olten     # dito entlang des Wegs der App
.venv/bin/python pipeline/build_scharf.py --extern --rest 3/8          # alle übrigen Bahnlinien, Teil 3 von 8 (sonst Reihe 6c im Workflow)
python3 pipeline/fetch_tlm3d.py --baeume          # Einzelbaum und Bodenbedeckung aus swissTLM3D (etwa 3,3 GB)
python3 pipeline/fetch_tlm3d.py --strassen        # Strassen aus swissTLM3D (520 MB, entpackt 3,3 GB)
.venv/bin/python pipeline/build_strassenbruecken.py   # Strassenbrücken über der Bahn, vor export_app
.venv/bin/python pipeline/build_decken.py             # Decken über Gleisen (Dächer aus data/gebaeude über Gleisachsen swissTLM3D) für «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_perrons3d.py           # Perrons (Perronkanten der SBB, Gleishöhe swissTLM3D) für «3D Schweiz» und den Führerstand, vor export_app
.venv/bin/python pipeline/build_gleise3d.py            # welches Gleis wo liegt (Sektortafeln der SBB, Achsen swissTLM3D) für die Züge in «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_bruecken3d.py          # Brücken der Bahn und Strassen für «3D Schweiz» (nach fetch_tlm3d.py --strassen), vor export_app
.venv/bin/python pipeline/build_autos.py              # Autos: Fahrbahnen (swissTLM3D) und Verkehr laut ASTRA für «3D Schweiz», vor export_app
.venv/bin/python pipeline/build_fahrleitung.py         # Masten der Fahrleitung (Elektrifizierung laut BAV, Gleisachsen swissTLM3D), vor export_app
.venv/bin/python pipeline/build_gleishoehe.py         # Höhe der Gleise aus swissTLM3D, vor export_app
.venv/bin/python pipeline/build_bahnbruecken.py       # Gleisachsen auf Brücken (Breite der Bahnbrücken), vor export_app
.venv/bin/python pipeline/build_baeume.py         # Bäume und Wald entlang Gümmenen–Neuchâtel, vor export_app
.venv/bin/python pipeline/build_gebaeude.py --kanton BE   # Gebäude eines Kantons für daten.taktland.ch (--alle: alle)
.venv/bin/python pipeline/build_baeume.py --kanton BE     # dito Bäume
.venv/bin/python pipeline/umgebung_pakete.py --teil be    # Pakete für das Release umgebung-1
bash pipeline/scharf_reihen.sh 1                                       # eine der vier Reihen scharfer Strecken (sonst im Workflow)
.venv/bin/python pipeline/scharf_pakete.py --teil r1                    # Pakete für das Release scharf-1
```

Die Linienseiten folgen denselben Regeln wie die Bahnhöfe. Eine Linie ist eine
Strecke der Infrastruktur (Linie 600), keine Zuglinie. Ihre Kilometrierung ist
ein Standort, keine Länge; Länge, Baujahr und Spurzahl einer Linie stehen nicht
in den Daten (`docs/datenlage.md`).

**Ein Profil ist ein Ergebnis, kein Werkstück.** Es entsteht mit
`generator/bauen.py` aus der Faktendatei und dem Eintrag in `data/bauplan.json`
und wird nie von Hand geändert. Wer etwas ändern will, ändert den Baukasten,
die Pipeline oder den Bauplan und baut neu. So wirkt jede neue Regel mit einem
Befehl auf alle Bahnhöfe.

Neue Profile entstehen in Schüben von 20, gelesen in Gruppen von fünf: mit
`bauplan.py` in den Bauplan eintragen (der Vorschlag für die Stammdaten-Frage
wird beim Lesen geprüft), mit `bauen.py … --zeigen` lesen, dann bauen. Was dabei
auffällt, wird zur Regel im Baukasten, zur Prüfregel oder zum Abschnitt in
`generator/SCHEMA.md`, danach wird alles neu gebaut.

## Gestaltung

### Farben, Schrift, Flächen
- Folgt der Designdokumentation der SBB (digital.sbb.ch), ohne Logo und Marke der SBB.
- Akzent Karmin `#a8102e` (dunkel `#d63a55`) nur für Wichtiges, in Tailwind weiter `sbb-red`; sonst Weiss, Milk `#f6f6f6`, Cloud `#e5e5e5`, Metal `#767676`, Charcoal `#212121`.
- Keine Farbverläufe, kantige Flächen; Ausnahme Kacheln und Knöpfe.
- Schrift: nur Helvetica ("Helvetica Neue"), sonst Schrift des Geräts (system-ui), ohne Arial; `--font-sans` und web/index.html. Einstellungen: «Helvetica» oder «Schrift des Handys». Space Grotesk und Serifenschrift entfernt (Paket noch in package.json, ungenutzt). Canvas (Pult, Windhose, Schilder): «Helvetica, system-ui, sans-serif».

### Kacheln, Knöpfe, Klappe
- Kacheln für alles, was zu etwas führt: `#ebebeb`, leicht abgerundet, ohne Rahmen; Klassen `kachel`, `kachel-link`, `kachelliste` in app/src/index.css.
- Alle Knöpfe `rounded-lg`; gewählte Knöpfe Anthracite `#5a5a5a`.
- Zusatzinfos, Quellen und Hinweise unter Karten, Modellen, Listen und beim Fahren in einer Klappe, am Anfang zu («Quellen und Hinweise», komponenten/Klappe.tsx). Lücken (Regel 5) und Quellenzeile der Fusszeile bleiben sichtbar.

### Reiter und Navigation
- «Fahren» = nur Mitfahren mit Ziel, Start = nächster Bahnhof per GPS (komponenten/Fahrt.tsx).
- Probefahrten (komponenten/Probefahrten.tsx) und Bergstrecken unter Spiele; #/fahrt/probe führt dorthin.
- Fahrtblatt = vierter Reiter der Reisetasche (#/fahrtblatt, FahrtblattWahl.tsx); Name «Fahrtblatt» bleibt.
- Unterreiter auf dem Handy eng (7 px Rand, über die Breite verteilt), vier der Reisetasche ab 360 px ohne Schieben; Bahnland fünf Reiter mit 13 px und 4 px Rand, der fünfte heisst dort «Übergänge» (Seite weiter «Bahnübergänge») (Kopf.tsx).
- Tunnel, Brücken, Bahnübergänge: im Kasten «Ausgewählt» einer Linie Link «In der Virtuellen Schweiz ansehen: 1 km um die Lage laut Quelle» (#/3dland?lat=…&lon=…&name=…, Lage aus data/standort.json, bei Tunneln Punkt der Quelle; Objekte.tsx). Tunnel zusätzlich weg=… mit Verlauf aus data/karte.json (30 m vereinfacht, Anfang/Ende laut swissTLM3D wo vorhanden); Virtuelle Schweiz wählt die kleinste Stufe, in die er mit 15 % Rand passt (TUNNEL_RAND), zeigt ihn gestrichelt in Karmin, durch Berge sichtbar (STRICH_* in Schweiz3D.tsx, gewählt).

### Fahrtblatt
- Ab 768 px Von, Über (Mitte), Nach nebeneinander, sonst untereinander.
- Bahnen dort offen, klein, nebeneinander, «Alle»/«Keine», einzeln wählbar, am Anfang alle an (BahnenWahl mit offen); bei «Strecke» und «Fahren» weiter eingeklappt.
- Bahnen 16 px Abstand unter den Feldern; Knopf «Fahrtblatt erstellen» ab 768 px so breit wie «Von».

### Desktop (ab 1280 px, Tailwind xl)
- Spalte bis 1152 px (App.tsx), Fliesstext höchstens 48rem, ungeordnete Kachellisten in Spalten ab 26rem, `md:grid-cols-2`-Listen dreispaltig, Auftaktbild 400 px hoch (Auftakt.tsx).
- Modelle links 2/3, Knöpfe rechts (ZWEI_SPALTEN in Relief.tsx); beim Fahren Karte und Streckenband links, stehend.
- Bahnhof- und Linienseite: oben Angaben links, Karte rechts; Kapitel mit Fragen: Text links, Fragen rechts (KapitelBlock).
- Handy und Tablet unverändert.

### Vollbild und Drehen
- Handy quer beim Fahren: links Bild über ganze Höhe, rechts schmal Umschalter, Schliessen, Meldung, bei Probefahrt Anhalten und Tempo; ohne Schalter Tunnel … Gebiete und Tempozeile (FahrtKarte, vollbildLeiste).
- Vollbild hoch in 3D: neben Gebiete auch «Luftbild».
- Führerstand: Pult auf schmalen Bildschirmen am unteren Rand, auf flachen 8 cm tiefer.
- Manifest `orientation: any`; Vollbild ruft screen.orientation.lock('any') (useEchtesVollbild) für installierte Apps mit altem Manifest.

### Wischen, Ladeanzeige, Teilen
- Eigene Einträge (Probefahrten, gemerkte Fahrten, Favoriten, Logbuch) nach links wischen, Tipp auf «Löschen» löscht ohne Rückfrage (komponenten/Wischen.tsx); × für Maus und Tastatur bleibt.
- Ladeanzeige: drehender Ring in der Mitte, Karmin auf hellem Ring mit leichtem Schatten, in einer Karte 48 px in deren Mitte (`<Ladebalken inKarte />`), sonst 36 px Bildschirmmitte (komponenten/Ladebalken.tsx). Zählt alles über `holen`, `holenBinaer`, `ladenVerfolgen` (src/daten.ts); Abruf gibt nach 20 s ohne Antwort auf (ANTWORT_MS); erscheint nach 250 ms. Nicht gezählt: «Geo» online, Zähler, status.json. Beim Laden einer 3D-Szene (szeneLaden) mindestens 3 s sichtbar (Timing wie früher beim Balken).
- Fusszeile rechts neben der Bildmarke: «Taktland teilen» und «Einstellungen» (komponenten/Teilen.tsx); Teilen-Menü auf dem Handy, sonst E-Mail, WhatsApp, «Link kopieren»; geteilt nur https://taktland.ch mit einem Satz.

### Bildmarke und App-Symbol
- Weisses «T» aus einer Linie mit fünf Ringen als Haltepunkte, Stamm unten nach rechts, auf karminrotem abgerundetem Quadrat (app/public/logo.svg, Entwürfe entwuerfe/logo/); vor dem Namen im Kopf und App-Symbol.
- apple-touch-icon.png: T auf 86 % der Marke; icon-maskable-512.png: 70 % (Rand für Maske); aus logo.svg gerechnet; Version ?v=4 in index.html und manifest.webmanifest.
- Kein Logo der SBB; Fusszeile sagt ohne Namen, dass Taktland kein Angebot einer Bahn ist.

### Startseite und «Über Taktland»
- Start.tsx beginnt mit «Taktland ist Lernspiel und Reisebegleiter zugleich. Und auch ein bisschen ein Nachschlagewerk. …» (Reisebegleiter, nicht Reiseplaner).
- Unter «Lernen»: «Bald kommt das Unterhaltungsspiel «Gleisbau» dazu …»; bei Freigabe von Gleisbau anpassen.
- Porträt in «Über Taktland» (Anleitung.tsx): Abstand zum Namen am Desktop 30 px, Handy/Tablet 16 px; darunter «Idee und Umsetzung».

## Spiele

### Reihenfolge (SPIELE in spiele.ts, ebenso Anleitung)
- Virtuelle Schweiz, Probefahren, Bahnhofsuche, Wo fahre ich?, Fahrplan-Puzzle, Reisedauer, Duell, Geo, Bilderpuzzle, Gleisbau.
- Bilder oben auf Spielseiten über BILDER in Kopf.tsx; die Übersicht der Spiele hat das Bild der Modellbahn.

### Wo fahre ich? (#/wobinich, Code wobinich; WoBinIch.tsx, src/wobinich.ts)
- Fünf Runden, je zufälliges Stück einer Linie aus data/strecken.json: 5 bis 45 km, höchstens ein Viertel im Tunnel, beide Enden in der Schweiz.
- Führerstand wie Probefahrt (GelaendeFahrt mit verdeckt, vorneAnfang): keine Schilder/Ortstafeln, am Pult «?» statt Start/Ziel, nur Art des Nächsten; kein «Hinter den Zug», kein Führerstand-Wechsel, kein XR (auch nicht am Pult). Luftbild immer, Gipfel, Kultur, Seilbahnen, Gebiete, Km-Netz nie; gemerkte Kartenwahl gilt dort nicht. Höhe immer wie echt, ohne Höhenschalter.
- 45 s Fahrt, Tempo 40 bis 120 km/h am Pult (gewählt); dann Pin auf der Karte von «Geo» mit dessen Hilfen, Wertung wie dort (punkte, nullGrenzeM ganze Schweiz). Auflösung: Bahnhöfe davor/danach und Linie.
- Nach der Auflösung «Strecke nochmals fahren, mit Namen» (unter «Nächste Runde»), am Schluss je Runde «Nochmals fahren»: mit Namen, Ortstafeln, ohne Zeitgrenze, ohne Punkte; «Zurück» führt zurück.
- Bilder von Michael: src/assets/auftakt-wobinich.webp und -dunkel.webp (Kachel und oben).

### Probefahren
- Eigene Bilder: src/assets/auftakt-probefahren.webp und -dunkel.webp (1344 × 756), Kachel und oben.

### Fahrplan-Puzzle (#/puzzle) und Reisedauer (#/fahrzeit)
- Vorrat data/fahrplan/spiel.json aus pipeline/build_fahrplan.py (spiel_schreiben, beim Veröffentlichen gebaut): je Muster (Gattung, Linie, Ziel, Halte) die erste Fahrt, nur IC, ICN, IR, RE, EC, ICE, TGV, RJX, NJ, EN, PE (SPIEL_GATTUNGEN, gewählt), Halte nur an Bahnhöfen im Netz; je Fahrt bis drei Paare mit Fahrzeit in Minuten (10 bis 180, in der Pipeline gerechnet).
- Logik src/fahrplanspiele.ts, Darstellung komponenten/Fahrplanspiele.tsx; je fünf Runden, keine Linie zweimal; Bestwert auf dem Gerät.
- Zugname «RE 4128» (zugTitel) ist selbst eine Klappe mit rotem Pfeil (Bezeichnung): Linie (route_short_name, nur wenn anders), Gattung (route_desc) mit Namen (GATTUNG_NAME), Zugnummer (trip_short_name), dazu «Erläuterung» allgemein.
- Bilder: src/assets/auftakt-puzzle-*.webp, auftakt-reisedauer-*.webp (hell/dunkel), Kachel und oben.
- Puzzle: von erstem nach letztem Halt, vier Halte dazwischen gemischt, in Reihenfolge tippen, 25 Punkte je richtigem Platz. Desktop (xl): waagrecht über ganze Breite, Start, vier Felder, Ziel in einer Reihe, Dreiecke statt Pfeilen.
- Puzzle für mehrere: «Wer spielt» wie bei Geo; «Mehrere auf diesem Gerät» reihum (bis 8 Namen, gemerkt), Rangliste (gleiche Punkte gleicher Platz); «Auf mehreren Geräten» über raum.php (#/puzzle/mit/CODE, FahrplanPuzzleOnline, PUZZLE_RAUM): Gastgeber zieht Runden (Nummer im Vorrat, Reihenfolgen, stand), anderer Vorratsstand → «neu laden»; kein neues raum.php nötig.
- Reisedauer: gleich erste Runde ohne «Spielen»-Knopf. Zeile «RE 4128 von … nach …»; Linie und Ziel des Zugs in der Klappe.
- Eingabe Zifferblatt (Zifferblatt in Fahrplanspiele.tsx, gewählt): Zeiger über 60 Minuten, Weiterdrehen bis 180, je volle Stunde Ring innen, laufender Bogen aussen Karmin, Mitte «1 h 13», − und + je Minute, Pfeiltasten. Nach Prüfen: Fahrplan als grüner Zeiger und halb durchsichtige grüne Fläche ab 0, je Stunde Scheibe; Halte dazwischen je Stunde auf eigenem Ring (1. aussen, 2./3. innen grün gestrichelt mit «2. Stunde»), grüner Punkt mit Nummer, Liste darunter mit Namen und Zeit (RUNDE_R); rote Stundenringe des Tipps dann weg.
- Dauern überall «45 Min.» oder «1 h 28 Min.» (dauerText).
- Wertung: toleranz 18 %, mindestens 4, höchstens 11 Minuten; Punkte 100 · (1 − (d / (2·toleranz+1))^1,5) (DAUER_KURVE, dauerPunkte, gewählt); 0 ab 2·toleranz+1 (Regel 9).
- Fragen: meist mit mindestens einem bekannten Halt dazwischen, im Mittel jede vierte ohne (DAUER_OHNE_HALTE_ANTEIL 0,25, dauerZiehen, gewählt).
- Hinweise je −15 % (DAUER_HINWEIS_ABZUG): «Karte» zuerst, dann «Zwischenhalte» und «Massstab und Strecke» in beliebiger Folge (Bits H_KARTE, H_HALTE, H_STRECKE); ohne Halte «Keine Zwischenhalte» ohne Abzug, nicht wählbar. Karte = Netzkarte mit beiden Bahnhöfen rot umrandet, Halte laut Fahrplan (nur Bahnhöfe von Taktland), Lage aus dem Index (DauerKarte). Massstab unten links bis ein Viertel der Breite (0,5 bis 100 km, MASSSTAB_KM, gewählt); Strecke schwarz als kürzester Weg im Netz der Seite «Strecke» (wegSuchen, data/strecken.json) auf den Linien von data/karte.json, sonst gerade; Beschriftung sagt, dass der Fahrplan den Weg nicht nennt.

### Bilderpuzzle (#/bilderpuzzle; Spiel komponenten/Bilderpuzzle.tsx, Spielfeld src/bilderpuzzle.ts)
- Teile: 4 bis 84 (84 = 12 × 7) (TEILE); Form «Puzzleteil» oder «Rechtecke», je mit Zeichen; Teile 0,8 bis 1,25 so breit wie hoch (TEIL_FORMAT); Kachel «4 bis 84».
- Bilder: alle Auftaktbilder aus src/assets hell und dunkel («…, Nacht») per import.meta.glob, neue kommen von selbst; Namen nur als aria-label (NAMEN); ohne Führerstand. Eigene Fotos (verkleinert auf 2'000 px, data:-Adresse in IndexedDB taktland-bilderpuzzle, nie gesendet, im Datenschutz), am Schluss der Wahl samt «Eigenes Bild oder Foto»; löschen mit ×.
- Bild blass im Rahmen an/aus (localStorage taktland.bilderpuzzle.v1).
- Ganzes Fenster: Rahmen Mitte, Teile rundherum; Einrasten bis halbe kürzere Seite (EINRASTEN); antwortTon, Konfetti; kein Punktestand, kein Bestwert.
- Gelöst: Bild so gross wie möglich, «Geschafft!», «Neues Bild» (rot), «Nochmal» (weiss).
- Drehen des Geräts verteilt lose Teile neu (neuGroesse); nach Loslassen zoomt das Spiel auf Rahmen und lose Teile (heranzoomen, 0,35 s, ab 3 % Grösse / 4 % Lage, gewählt), nie beim Ziehen.
- Laufendes Puzzle je Gerät gemerkt (localStorage taktland.bilderpuzzle.laufend, PuzzleStand); Kachel «Weiterpuzzeln»; anderes Bild oder andere Teile beginnen neu.
- Bild der Kachel: src/assets/auftakt-bilderpuzzle-hell.webp und -dunkel.webp, auch als Puzzle wählbar.

### Gleisbau (#/gleisbau)
Sichtbarkeit und Einstieg
- «Im Bau» (status im-bau in spiele.ts): Bildkachel (src/assets/auftakt-gleisbau-hell/-dunkel.webp, mit Absperrband) an letzter Stelle, für andere gedämpft ohne Link; auf eigenen Geräten (nichtGezaehlt, ?nichtzaehlen) öffnet sie (Spiele.tsx); oben dasselbe Bild (Kopf.tsx). Nicht in Anleitung, Spiele-Text, taktland.ch. Freigabe: status 'spielbereit', Nennungen wieder einsetzen, Satz «Bald kommt» auf der Startseite anpassen.
- Eigenes Gerät auch per siebenmal innert 4 s auf «Taktland» in der Fusszeile (Rückfrage, Neuladen; eigenesGeraetTipp in src/zaehlen.ts).
- #/gleisbau = Wahl (SpielWahl in Gleisbau.tsx): Tutorial (Sterne, beim ersten Mal «Empfohlen für den Anfang»), Freies Feld (#/gleisbau?frei: eigene Bretter, «Neues Brett», «So geht's»), Bahnbetrieb (mit Geld).
- Echte Strecken und «Strecke ab einem Bahnhof» entfernt; alte Links führen zum Tutorial; gleisbau-strecken.json, gleisbau-varianten.json und pipeline/build_gleisbau_strecken.py liegen ungenutzt.
- 3D-Ansicht entfernt (Gleisbau3D.tsx weg).
- Später: Züge mit eigenen Bildern von Michael, sobald Konzept und Lerndesign stehen.

Dateien
- Logik src/gleisbau.ts, Darstellung komponenten/Gleisbau.tsx, Bilder komponenten/GleisbauBilder.tsx, von Hand gezeichnete Bauwerke komponenten/GleisbauBauwerke.tsx, Bretterliste komponenten/GleisbauBretter.tsx, Betrieb/Depot komponenten/GleisbauBetrieb.tsx, eigene Aufträge komponenten/GleisbauEigen.tsx + src/gleisbauEigen.ts, Aufgaben src/gleisbauAufgaben.ts, Fahrgäste src/gleisbauFahrgaeste.ts, Güter src/gleisbauGueter.ts, Busse src/gleisbauBus.ts, Fahrzeuge src/gleisbauFahrzeuge.ts.
- Bilder von Michael (ChatGPT) in app/src/assets/gleisbau (WebP, aufbereitet mit entwuerfe/gleisbau/bilder_vorbereiten.py), Masse in app/src/assets/gleisbau-masse.json.

Brett und Bedienung
- Je Feld ein Grund und höchstens ein Gleisstück mit Drehung; Grösse frei 3 bis 192 breit, 3 bis 108 hoch (MIN_SEITE, MAX_BREITE, MAX_HOEHE); «Neues Brett» fragt Breite/Höhe (Vorschlag 8 × 6), «Grösse ändern» (GroesseWahl); am dunklen Rand (RAHMEN_B 0,24 Felder) je Seite zwei helle Dreiecke (#e9e9e9) zum Erweitern/Verkleinern (brettRand), nicht beim Fahren und in Aufgaben.
- Geöffnetes Brett im ganzen Fenster; alles unter dem Brett: Aufgabe/Hinweis/Stand über ganze Breite, dann Zeile Zurück, Titel, ↶ (unbegrenzt, nur im Speicher), Menü ⋯, Pause/Weiter, ▶ (nennt Zahl der Züge) / ■; zuunterst Werkzeuge in Reitern Gleise, Züge, Bauwerke, Strasse, Landschaft (GRUPPEN), auf dem Handy 13 px mit 6 px Rand. Am Ende jeder Kategorie «Entfernen» (ENTFERNEN).
- Zoom: zwei Finger/Mausrad 1-fach bis etwa 60 px je Feld (zoomMax); «Ganzes Brett zeigen»; unten rechts Lupe +/− (1,6-fach) und «Verschieben» (schiebeModus), sichtbar ab Feldern unter 28 px oder hineingezoomt.
- Werkzeug drehen: zweiter Tipp auf das Werkzeug; Tipp aufs Feld legt, nochmals tippen dreht; Tab/Umschalt-Tab dreht das schwebende Gleis (Maus über Brett); Cmd/Ctrl+Z rückgängig.
- Langes Drücken (450 ms, Abbruch ab 8 px) verschiebt/tauscht ein Feld (verschieben), grosse Kurven als Ganzes.
- Maus: Klick wählt Feld (gestrichelt karmin, auswahl), Entf/Rückschritt nimmt obersten Inhalt Schicht um Schicht bis Wiese, Esc hebt auf; zwei offene Enden mit Ziehen verbinden (kürzester Weg, Kurve +0,6, KURVE_KOSTEN; endenWeg, verbindenFertig); Vorschau des Gleises halb durchsichtig (vorschau). Auf Touch nicht.
- Ziehen mit «Linie», «Gerade» oder «Kurve» legt Linie (linieLegen, linieAusGleis): Abzweig wird Weiche, Ring schliesst als Kurve, Gerade quer wird Kreuzung, über Kurve Doppelkurve, an grosse Kurven anschliessbar. touch-none auf dem Brett, solange Linie gewählt.
- Malen: Boden, Fluss, Strasse, Hochebene, Tal durch Ziehen (MAL_WERKZEUGE, malenAnwenden).
- Offene Gleisenden als karminroter Punkt beim Bauen (offeneEnden), Prellböcke nicht.
- Bretter: jedes speichert sich selbst (GespeichertesBrett, id, geaendert; localStorage taktland.gleisbau.bretter), #/gleisbau?id=…; Liste als Kacheln mit Name, Grösse, Änderung; Stift, Teilen, Wischen mit «Rückgängig». Link #/gleisbau?brett=… (brettCode, brettAusCode, «1~», Teile «~b», «~a», «~o», «~u», «~f», «~w», «~k», «~h», «~s», «~t», «~c», «~v», «~x», «~y», «~e», «~r», Namen «n»), wird beim Öffnen «Geteiltes Brett»; altes taktland.gleisbau.v1 wird «Mein Brett». Im Datenschutz genannt.
- Menü: Fahrgäste, Anzahl Züge 1 bis 4 (taktland.gleisbau.zuege, ZUEGE_MAX; Spitzen Karmin, Blau, Grün, Orange), Länge des Zugs 0 bis 6 Wagen (taktland.gleisbau.wagen), Anzahl Busse 0 bis 4, Taktfahrplan (nur frei), Grösse, Beispiel (zufallsBeispiel, wächst mit der Fläche), Leeren, Link teilen, «So geht's»; in Aufgaben «Neu beginnen», kein «Leeren».

Elemente
- Gleise: Gerade, Kurve, grosse Kurven 2 × 2 und 3 × 3 (bogen2, bogen3, Griff im Eckfeld aussen dreht/löscht; grossGeometrie, Knopf heisst nur «Kurve»), Doppelkurve, Weiche R und L (weiche, weiche_l), Dreiweg, T-Weiche (tweiche), Kreuzung, Überführung (je Ebene belegt, ebenenFelder), Prellbock, Drehscheibe, Doppelspur, Doppelspur-Kurve, Gleiswechsel, X-Weiche, Y-Weiche, Y-Kurve R/L (Spurabstand 0,17 Felder, SPUR_ABSTAND; Spur nur an gleiche Spur), «Ohne Strom» (Feld.ohneStrom: ohne Fahrleitung, ohne Schild; Meldung «Kein Strom!»), Ampel (im Bahnbetrieb gleich nach Linie, Gerade, Kurve).
- Bahnhof gerade oder in der Kurve (kurvenbahnhof, Perron aussen); benachbarte Bahnhofsfelder = ein Bahnhof (bahnhofNamen; ein Name, ein Halt im letzten Feld), gerade Felder mit durchgehendem rotem Dach (F.bahnhofDach #c4452f) bis an den Feldrand, Mittelperron (PerronVerbindungen). Werkzeug «Name»: Suche im Index der App, Name gilt für ganzen Bahnhof; Schilder mindestens 12 px Schrift, höchstens 3,5-fach (schildMass). Buchstaben A, B, C.
- Tunnel: Gleis auf Berg; Felder nacheinander ein Tunnel (tunnelWeiter), überall dasselbe Portalbild gegen Süden, gegen Nord/West/Ost nur dunkler Strich (PORTAL_STRICH_*), Felsdecke gestrichelt (TUNNEL_STRICH); auch grosse Kurven (bogenTunnel).
- Brücke legt keinen See darunter (Feld.bruecke); Gleis über Wasser oder Fluss ist Brücke (ueberWasser), auch grosse Kurven; Viadukt (Stein); Gleis über Tal auf dunkelgrauem Damm (DAMM_FARBE #5a5a5a).
- Bauwerke: Depot (auf Prellbock, Züge starten dort), Güter (Güterschuppen), Galerie, Lärmschutzwand, Unterführung (am geraden Bahnhof), Unterwerk, Stellwerk, Wasserturm, Tankstelle, Hafenkran, Knoten (nur mit Takt). Depots/Schuppen nebeneinander nahtlos (BauBild). Unterwerk: gibt es eines, haben nur Gleise bis 6 Felder Strom (UNTERWERK_REICHWEITE).
- Landschaft: Wiese (Muster 6 × 3, WiesenMuster), Wald (Laub/Nadel, Boden verläuft 0,3 Felder, WALD_VERLAUF), Fels/Berg, See/Wasser, Fluss (Viertelkreise, mündet in See), Dorf, Industrie (Halle oder Silos), Rebberg, Schnee, Acker, Kirche, Bauernhof, Hochebene und Tal (Feld.hang 18/19; Kante 0,2 im Feld, Ecken 0,3, Licht von oben links, scharf: EBENE_EINZUG, EBENE_RUND, BOESCHUNG_*, KANTE_WEICH 0; Rampe bei Gleis/Strasse, RAMPE_BREIT; alte hang 0 bis 17 werden weiter gezeigt). Gebiete gerundet aus Vierteln (gebietPfad/gebietPfadWenn), am Brettrand bis an die Kante. Stege 0,03 Felder; Vignette innen links/rechts 0,8 Felder.
- Strasse (eigener Reiter): verbindet sich wie gezogen (strKanten, strasseVerbinden), Kurven als Viertelkreis, Bahnübergang nur quer über Gerade mit Schranken (SchrankenBild), unter Bahnbrücke an Land als Unterführung (strasseUnterBruecke); Haltestelle, Wendeplatz, Strassenbrücke, Tunnel; über Wasser von selbst Brücke.
- Wagen (abgestellt, Feld.wagen) wird angekuppelt; ob noch als Werkzeug vorhanden (unklar).
- Oberleitung über Gleisen mit Strom (OberleitungBild, Masten 0,3 Felder neben dem Gleis), nicht im Tunnel. Schwellen gleichmässig (schwellen).

Züge und Fahrt
- Reiter «Züge» öffnet überall die Zusammenstellung (ZugWahl in GleisbauBetrieb.tsx) mit Drag and Drop: Plätze Lok, «+» für bis zu 2 weitere Loks (MEHR_LOKS; Zugkraft addiert, Tempo der langsamsten, Diesel fährt ohne Fahrleitung; zugLok), Wagen; Summe Kosten, Fahrgäste, Ladungen, Geld. Im Tutorial und frei ohne Kosten. Fertiger Zug als Kärtchen «Dein Zug», aufs Gleis ziehen oder tippen, rastet bis 1,6 Felder ein (ZUG_EINRASTEN, zugFeldBei). «Deine Züge» untereinander mit Ändern, Verschieben, ✕.
- Loks mit Zeichen: Blitz Strom, Tropfen Diesel, Wagenzahl, fünf Tempobalken (tempoBalken, LokWerte, LokLegende); Namen wie «Güterlok, Diesel» (lokArt). Personenwagen 4 Plätze (auch Steuerwagen), eine Ladung je Güterwagen; Texte «für 1 Ladung Kies».
- Zug: Form von oben, Stromabnehmer Einholm (bei Diesel zwei Lüfter), Wagen auf Drehgestellen (DREHGESTELL 0,17); Tipp auf fahrenden Zug: Wagen −/+, Fahrtrichtung, Wagen abstellen, Abkuppeln, Zug entfernen (ZUG_TIPP).
- Fahrt: Höchsttempo 1,5 Felder/s, Anfahren 2,2 s, Bremsen 1,1 Felder/s² (ANFAHREN, BREMSEN, KRIECHEN, BREMS_SICHT), Kurven höchstens √(1,3·r), Bremsen davor 2,2 (KURVE_QUER, KURVE_FREI, KURVE_BREMSEN); Halt im Bahnhof so, dass der erste Personenwagen in der Mitte steht (nachlauf, personenVersatz); startet Richtung mit mehr Gleis, wendet in Sackgassen gleich nach dem Halt (sackgasse, wendenNachHalt); Ampel rot: hält ohne Umkehren.
- Mehrere Züge: Felder belegt (Zug.belegt), wartet; nach 2,5 s kehrt der länger Wartende um (UMKEHREN_NACH_S); Signale an Weichen/Kreuzungen (SignalBild).
- Unsichtbar in Tunnel, Galerie, Depot und unter Überführung (imTunnel, unterBruecke).
- Stromzug ohne Fahrleitung rollt aus (STROMLOS_BREMSEN = ein Drittel von 1,6), fährt wieder an, wenn er vorher Fahrleitung erreicht; Diesellok schleppt ab.
- Fahrgäste schwarze Punkte ohne Buchstaben auf dem Perron vor/hinter dem Dach (perronPunkt), gehen in 1,1 s zum nächsten Personenwagen (GEHEN_MS); alle 4 s einer, höchstens 4 je Bahnhof.
- Güter: Ladungen an Schuppen (Kisten); Wagen für Wagen (0,45 Felder/s, 0,9 s Halt; Zug.kriechen, ladeSchritte, gueterWagen, fzId) nur, wenn genug Gleis hinter dem Schuppen, sonst alles auf einmal; wartet bis 10 s, alle 0,6 s eine Ladung (gueterWarten, LADEN_*).
- Busse: rechts, 0,9 Felder/s, zufällige Abzweige, wenden am Ende, 2,5 s an Haltestellen, warten an Bahnübergängen, Anschluss an Bahnhöfe bis 25 s.
- Ton: Zuggeräusch (zuggeraeuschTempo, ZUG_KLANG_MS), Pfiff 0,9 s vor Abfahrt; Glocke an Dörfern nur mit Taktfahrplan.
- Taktfahrplan (nur frei, nicht in Aufgaben/Aufträgen): Aus, 15, 30, 60 Min. (taktland.gleisbau.takt), Uhr ab 07:00, 1 Spielminute = 1 s (UHR_START_MIN), Knoten mit Abfahrten zur Taktzeit, «Anschluss»; Umsteigen und Aufgaben zum Takt noch offen.
- Alle Masse, Tempi, Farben, Zeiten im Gleisbau (gewählt).

Tutorial (src/gleisbauAufgaben.ts)
- Acht Lektionen auf einem wachsenden Brett 12 × 8 (STUFEN_REIHE, ZUSAETZE): 1 Seewil–Bergau, 2 Fluss/Flussau mit Brücke, 3 Berg/Alpwil mit Tunnel, 4 Waldegg, 5 Rundkurs, 6 Pendler (15 Fahrgäste), 7 Forst Tannegg–Sägerei Seewil (5 Ladungen), 8 beides; jede baut auf der gelösten vorherigen auf (taktland.gleisbau.reihe), Schloss bis zur Lösung, geprüft nach Bahnhofsnamen.
- Hinweise der Reihe nach (fuehrung, FUEHRUNG), pulsierende Werkzeuge und Felder; nur Hinweis unter dem Brett, bis erledigt; über dem Brett «Lektion n von 8» karmin und Name gross; rote Punkte nur in Lektion 1 erklärt.
- Bahnhof nur links und rechts angeschlossen; Rundkurs: 2 Minuten im Kreis über eine Brücke.
- «Tutorial zurücksetzen» mit Rückfrage (reiheZuruecksetzen).
- Kein «Prüfen»-Knopf; «Geschafft!» kommt selbst, unten über den Knöpfen, Lösung bleibt sichtbar, Fahrt hält an; Knöpfe «Nächste Lektion» / «Zum Bahnbetrieb» / «Zu den Aufträgen» (D8 «Weiterfahren lassen» ohne Lohn); jede Fahrt beginnt die Prüfung neu.

Bahnbetrieb und Aufgabenregeln
- Umschalter «Aufträge | Depot» (#/gleisbau?depot), Titel «Bahnbetrieb: …»; 12 vorbereitete Aufträge mit Geld und Lohn, #/gleisbau?aufgabe=…; Hindernisse wachsen mit Schwierigkeit; Häfen am Wasser; Industrie statt Wohnhäusern.
- Werkzeuge nur «Gleise» (mit Ampel) und «Züge».
- Prellböcke Pflicht: offenes Gleisende ohne Prellbock → «Entgleist!» (entgleisenAnEnde).
- Depot: Kasten «Dein Depot», Kaufen (nur Preis auf Knopf, KNOPF_PREIS 36 px), Verkaufen für drei Viertel, auf 100 gerundet, mindestens 100 (verkaufswert); eingesetzte nicht verkaufbar.
- Ohne gesetzten Zug fährt im Auftrag nichts; Zug mit erfüllter Aufgabe bleibt am nächsten Halt stehen.
- Nach allen Aufträgen «Neuer Auftrag» (auftragErzeugt, Kennung g-n, je Nummer immer gleich, Sparten reihum, ohne Sterne und Baugrenze).
- Fest in Aufgaben/Aufträgen: vorgegebene Gleise, Bauten und Landschaft (fest, festGrund; Schloss beim Antippen, festMelden); Name, Zug, Knoten, Ampel, Wagen, «Ohne Strom» änderbar; Prellböcke nicht fest; offene Enden vorgegebener Stücke auf der Rückseite als gezeichneter Prellbock (hinten).

Eigene Aufträge
- Menü eines eigenen Bretts «Als Auftrag teilen …»: Brett als feste Ausgangslage, Titel (40), Text (240), Fahrgäste/Ladungen (je bis 200), Budget (0 = ohne); «Selbst ausprobieren» oder Link #/gleisbau?eigen=…&z=…&t=…&x=…, ohne Server; Sterne je Auftrag auf dem Gerät.

### Gleisbau (Ergänzungen)
- Nur auf den eigenen Geräten (nichtGezaehlt); Startseite nennt ihn «bald».
- Bahnbetrieb (#/gleisbau?betrieb, app/src/gleisbauBetrieb.ts, komponenten/GleisbauBetrieb.tsx): Willkommen und Fragen (Schwierigkeit, Sparte); 12 Aufträge (AUFTRAEGE) nach Leicht/Mittel/Schwer und Personen/Güter/Mix, Freischalten stufeOffen; Lohn, Baukosten (baukosten), Gewinn, Wiederholen ein Viertel (WIEDERHOLT_ANTEIL); Depot; Start CHF 500. Fiktive Loks Murmeli, Libelle, Steinbock, Bär, Adler und Wagen (app/src/gleisbauFahrzeuge.ts, GueterwagenBild); «Zug zusammenstellen» (ZugWahl) bis zur Zugkraft; Ladung nur passend und auf Routen (gueterStart); Anlagen an Güterschuppen (Feld.anlage, «~m»); Stand in localStorage taktland.gleisbau.betrieb; alles erfunden (gewählt). Im Auftrag Zug nicht veränderbar (Richtung, Abkuppeln, Entfernen bleiben); Vollformat während der Fahrt (gross in Gleisbau.tsx).
- Aufgaben ohne gesetzte Züge: ein Zug; ohne gesetzten Zug fährt keiner. Keine Sterne mehr (Haken; intern fortschritt, erledigt).
- Checkliste vor der Fahrt (fahrCheck, netzZahl): Gleis, keine offenen Enden, ein Netz, Zug, Bahnhof bzw. zwei Güterschuppen. Drei Versuche, dann 5 Min. Pause (versucheLesen, versuchBrauchen).
- Code der Bretter (brettCode, brettAusCode): nur ergänzen, nie umbauen; Neues als Teil «~x…» oder hinten an GRUND_Z, STRASSE_Z, ARTEN, GLEIS_Z; nie umordnen oder streichen; sonst neue Version (heute «1~») mit Umrechnung. Löschende Regeln nur mit Rückfrage; Grenzen nie so senken, dass Gespeichertes nicht lädt.
- Grösse: neu höchstens 100 × 70 (MAX_*), lesbar bis 192 × 108 (LESBAR_*); Vorgabe 10 × 16, Desktop 22 × 14 (amDesktop).
- Landschaft je Brett: Sommerland, Winterland, Stadtleben (Neues Brett, Menü; gewählte karminrot mit Haken); grundboden gilt für Entfernen, Leeren, Ansetzen (brettRand); «Wiese» heisst dort Schnee/Pflaster (BODEN_NAME, KnopfBoden). Keine Werkzeuge Winter, Stadt, Schnee, Industrie; Winterland ohne Rebberg, Acker. Winterfassungen (WINTER), Eis; Stadt ein Gebäude je Feld nach Tiefe (STADT_STUFEN, STADT_BREITE, STADT_HOEHE, HOCHHAUS_*). Fehlen: Stadtkirche, Kiosk, Veloständer, Park, Platz. Bildaufträge in entwuerfe/gleisbau/.
- Natürliche Ränder (natuerlich, verschieben; gewählt): Welle bis 0,1 Felder, Seen/Flüsse als Maske weichgezeichnet (SEE_WEICH, MUENDUNG_*, flussBand), Ebenen ebenso (EBENE_WEICH); Böschung je Boden (BOESCHUNG_FARBEN).
- Tiefe: Schatten nach unten rechts (GleisSchatten, Wagen, Objekte, UFER_SCHATTEN); Berge ohne graue Fläche, innen grösser, am Rand abgeschnitten (Objekt.rand).
- Strom: ein Mast je Feld neben dem Schotter (OberleitungBild), Fahrdraht über der Mitte; Schotter gekörnt (SchotterMuster).
- Strassen mit Gehsteigen (GEHSTEIG, RANDSTEIN), Mittellinie nahtlos, am Brettrand Kante; zwei Busse je Abschnitt (Bus.setzen), per Tipp entfernbar, verschwinden am Rand (raender).
- Taktfahrplan: analoge Uhr oben links auf vier Feldern (UhrBild, uhrFeld), Löschen darunter nur nach Rückfrage (uhrBelegt, uhrPlatz); Knotenbahnhöfe mit Uhrsymbol.
- Gleisstücke: Kurven drehen auf jeder Kachel, 1/2/3er-Kurven ineinander (Feld.teil2, teilbar); Gleiswechsel tippen inkl. gespiegelt (gleiswechsel_l); Kurvenweichen R/L (bogenweiche, _l); Doppelweiche; doppelprellbock; Zug hält vor Prellbock (PRELL_ABSTAND), fährt nach Tipp zurück.
- Bauwerke: Überführung über Gleis oder Strasse mit kurzen Rampen (UeberfuehrungRampen); Werkzeug «Unterführung» weg (alte zeigen sie); Gleis unter Strasse als «Brücke» unter Strasse (strBruecke); Bahnhof Doppelspur und Mittelperron (doppelbahnhof, _m); Passerelle («~q», PasserelleBild); «Personenunterführung». Keine Gebäude auf Wasser, kein Fluss durch Dorf.
- Laden nur wo der Wagen steht, zwei Wagen je Feld (WAGEN_LAENGE, ladeFelder, ladePlan, kriechen, ladeAlle); Fahrgäste je Wagen.
- Kurven: engste 1,05 Felder/s (KURVE_ENG_TEMPO), beschleunigen ab KURVE_FRUEHER (kurvenGrenze).
- Grund als eigenes SVG (will-change); bei Bedarf Filter mit feMorphology prüfen.
- Idee, nicht beschlossen: Gleisbau zu mehreren, je Spieler ein Viertel, über raum.php.
### Startseite, Desktop, Tablet
- Startseite (Start.tsx): Satz, Kacheln Virtuelle Schweiz, Mitfahren, Spielen; «Ausserdem» (Bahnhöfe und Strecken, auf Handy und Tablet seit 2026-12-03 an erster Stelle «Weichenwerk» mit rotem «Bald» statt «In deiner Nähe», ohne Link ausser auf den eigenen Geräten, Reisetasche); Klappe «Mehr über Taktland», ab 1024 px zweispaltig ab «Kein Reiseplaner». Desktop: oben Probefahren statt Mitfahren, Mitfahren statt «In deiner Nähe» (NUR_KLEIN, NUR_DESKTOP).
- Virtuelle Schweiz nicht unter Spiele (Spiel.nichtInUebersicht), «Zurück» zur Startseite; kein Knopf «Fahren» im Kopf; Reiter Anthracite, gewählter mit karminrotem Strich.
- Desktop (xl): Spalte 1152 px, Fliesstext 48rem, Auftaktbild 400 px, Modelle links 2/3 (ZWEI_SPALTEN), Seiten zweigeteilt (KapitelBlock). Tablet: Spalte 70vw + 230 px (auch 3dland.ch). Handy/Tablet: Auftaktbilder im Format 1344 × 664 (Auftakt.tsx).
- Vollbild beim Fahren quer zweispaltig (FahrtKarte, vollbildLeiste); Drehen erlaubt (orientation: any, screen.orientation.lock).
- Wischen löscht eigene Einträge ohne Rückfrage (Wischen.tsx), × für Maus.
- Laden: drehender karminroter Ring in der Mitte (Ladebalken.tsx, inKarte), ab 250 ms, Abbruch nach 20 s (ANTWORT_MS).
- Fusszeile: Teilen und Einstellungen (Teilen.tsx, nur https://taktland.ch); Satz «Was du in Taktland speicherst, bleibt auf diesem Gerät … Es gibt kein Konto»; Knopf «Lernfortschritt auf diesem Gerät löschen».
### Bildmarke und Marke
- Bildmarke: weisses «T» aus einer Linie mit fünf Haltepunkten (alle Ringe, Stamm biegt unten nach rechts) auf karminrotem (#a8102e) abgerundetem Quadrat (app/public/logo.svg, Entwürfe entwuerfe/logo/); vor dem Namen im Kopf, App-Symbol; Karmin ist Akzentfarbe.
- Kein Logo, keine Bildmarke der SBB; Farb- und Formensprache übernommen, Marke nicht. Fusszeile: Taktland ist kein Angebot einer Bahnunternehmung, ohne Namen.
- «Taktland» beim IGE als Wortmarke (Individualmarke) angemeldet, Klassen 9, 41, 42; Klasse 28 bewusst weggelassen (später eigene Anmeldung); «Taktland®» erst nach der Eintragung.

### 3dland.ch
- Englisch: src/sprache.ts (t(), sprache(), zahlOrt de-CH/en-GB), src/sprache-en.ts, src/dreidland-sprache.ts als erster Import in src/dreidland.tsx; ?lang=en/de, sonst localStorage dreidland.sprache, sonst Browsersprache (de… → Deutsch, sonst Englisch); Fusszeile «Deutsch · English»; im Auftaktbild Bildmarke oben links, DE/EN ganz rechts (SpracheOben, ein Drittel kleiner). Englische Anleitung komponenten/Schweiz3DEn.tsx: wer die deutsche Anleitung von 3D-Land ändert, ändert diese mit. Namen aus Daten unübersetzt. Taktland bleibt deutsch, ruft spracheSetzen nie auf.
- Desktop (xl): Auftaktbild (Auftakt mit randlos, RANDLOS) und Modell (eigeneSeite) randlos über die ganze Breite, Modell 85 % der Höhe; html overflow-x: clip; Texte über die ganze Spalte (text-breit). Taktland unverändert.

### Fusszeile und Quellenzeile
- Quellenzeile Taktland: «Daten: SBB, opentransportdata.swiss, BAV, swisstopo, BFS, BABS, BAFU, MeteoSchweiz, ASTRA, ARE, Wikidata, ESA (Hipparcos), Aufnahmen von freesound.org.»; was wofür in der Klappe «Alle Datenquellen und Lizenzen»; neue Quellen in beiden nennen.

### Spiele: Fahrplan-Puzzle
- Ziehen und Ablegen: oben freie Halte (verschwindet, wenn alle gelegt), darunter Start, vier Felder, Ziel mit breiten Pfeilen (64 × 14); Ziehen tauscht, Tipp setzt ins erste freie Feld, Tipp auf belegtes nimmt zurück (gewaehlt, -1 leer, puzzleVoll); knopfTon beim Setzen/Zurücknehmen; «Prüfen»/«Abgeben» gleich unter dem Ziel.
- Hinweis «Karte −20 %» (PUZZLE_KARTE_ABZUG, puzzleWert, je Spieler hilfen): A und B rot, vier Halte als Ringe ohne Namen, Netzkarte ohneOrte; nach dem Prüfen «Karte der Fahrt einblenden». Auch mehrere auf einem Gerät und mehrere Geräte (fünfte Zahl der Antwort, raum.php unverändert).

### Spiele: Bahnhofsuche
- Erste aufgedeckte Karte gratis, auch durch falschen Tipp (moeglich in erraten.ts, Karte zeigt «gratis»); höchstens 80 Punkte; auch zu zweit und mehrere Geräte.

### Spiele: Duell
- Keine Frage nach Betriebspunkten; neu «Auf welcher Linie ist der längste erfasste Tunnel länger?» (linie_laengster_tunnel, tunnel.laengster_m aus build_linien.py, min_anteil 0.2) in pipeline/build_vergleich.py; Kopie app/public/data/vergleich.json mit nachführen. Keine Kurven- und keine Zugzahl-je-Linie-Frage (nicht belegt).
- Nur zufällige Paare (kein «Zwei Bahnhöfe selbst wählen»).
- Einträge als Kacheln nebeneinander (zwei Spalten, ab md drei/vier, Handy zu zweit je Zeile), Zahl nach dem Tipp gross; «Nächste Frage» rechts (Duell.tsx).

### Spiele: Geo und Bilderpuzzle
- Karte von «Geo» (und «Wo fahre ich?») ohne Körnung (Schweiz11Karte.tsx).
- Bilderpuzzle: 4 bis 84 Teile; erstes Bild die Schweizer Karte mit Bahnhöfen (src/puzzlekarte.ts, Canvas 2400 px, aus kartengrund, seen, karte.json und Index; 10 + 2,4 Bahnhöfe je Teil, BAHNHOEFE_*, gewählt; KARTE_ID in Bilderpuzzle.tsx). Neue Bilder von Michael kommen immer gleich ins Puzzle, Tag-/Nacht-Paare zu den Paaren: Auftaktbilder und Höhenbilder der Tagesfahrt automatisch (DATEIEN in src/bilderpuzzle.ts, Name in NAMEN), Einzelbilder nach app/src/assets/bilderpuzzle/ mit Titel in PUZZLE_NAMEN.
- Abbrechen: in der Liste 1,5 s auf «Weiterpuzzeln» drücken (ABBRECHEN_DRUCK_MS), dann Ja/Nein; im Puzzle × oben, «Abbrechen?»; ein fertiges Puzzle gilt nicht als angefangen (geloest).

### Spiele: Zug-Memory (Kinder)
- Seit 2026-12-04, vorerst nur auf den eigenen Geräten (nurEigene in spiele.ts), #/memory, komponenten/ZugMemory.tsx (Michael: «Für Familien, die im Zug umherreisen … Kinder zwischen 4 und 8 Jahren», «Zug Memory»): Paare aus den 14 Seitenansichten (seite_*.webp), 6, 12 oder 16 Karten, Karten drehen sich in 3D, Rückseite Karmin mit Bildmarke, gefundene Paare grün umrandet, falsches Paar dreht nach 1,1 s zurück; ohne Punkte, Zeit und Text zum Spielen nötig; am Ende «Super gemacht!», Konfetti (konfettiWerfen aus Bilderpuzzle.tsx), Knöpfe ↻ und Grösse. Kachelbild auftakt-zugmemory.webp aus den Seitenansichten gesetzt (gewählt). Weitere Ideen für Kinder besprochen: Zug bauen, Fenster-Bingo mit Bildern, Wagen zählen, Geräusche erraten.
### Spiele: Historie
- Seit 2026-12-04 je Spiel mit Punkten «Deine Partien» wie bei der Tagesfahrt (Michael: «Mir gefällt die Historie bei der Tagesfahrt. Bitte bei den anderen Spielen auch einbauen. Jedenfalls dort wo sinnvoll und machbar»): src/spielverlauf.ts (localStorage taktland.spielverlauf.v1, je beendete Einzelpartie Zeit, Punkte, Höchstpunkte, Einstellung; höchstens 300 je Spiel), komponenten/SpielVerlauf.tsx (Gespielt, Höchste und Tiefste mit Datum, Schnitt der letzten 7 gegen die 7 davor, Balken der letzten 30 Partien, «Alle Partien»; sind die Höchstpunkte verschieden, in Prozent).
- Geo und Bahnhofsuche (nur allein), Fahrplan-Puzzle (nur allein), Reisedauer, Linien-Domino, Wo fahre ich?: am Ende offen, vor dem Spiel zugeklappt «Deine bisherigen Partien» (Wo fahre ich? nur am Ende). Duell: jede beendete Serie ab 1 als «Serie», zugeklappt «Deine bisherigen Serien» unten. Nicht bei Quartett, Bilderpuzzle, Probefahren, Virtuelle Schweiz (keine Punkte oder eigene Bilanz).
### Spiele: Tagesfahrt
- #/tagesfahrt, für alle (Knopf oben auf jeder Seite); nicht in der Liste der Spiele und der Anleitung. Einstieg über Knopf im Kopf (TagesfahrtKnopf in Kopf.tsx): rot «Jeden Tag neu», gespielt grün «Heute gespielt» mit Punkten.
- Täglich für alle dieselbe Fahrt über fünf Halte (bis 2026-12-02 vier; alte Tage mit vier Punkten bleiben im Verlauf, HALTE_FRUEHER), je bis 100, ohne Server (Datum als Zufall, src/tagesfahrt.ts); Vorrat data/tagesfahrt.json (Kopie app/public/data) aus pipeline/build_tagesfahrt.py, Bahnhöfe aus den 100 grössten (OBEN_RANG). Zug ist der Adler; Titel mit Wochentag.
- Halt 3 seit 2026-12-03 für alle als Luftbild (komponenten/TagesfahrtLuftbild.tsx: SWISSIMAGE 10 m und Nahbild 2,5 m bis 6 km, Breiten LUFT_W 1,5 / 5 / 15 / 45 km, ab 4 km das Streckennetz dunkel darüber, ohne Namen; im Ausland ohne Aufnahme der Grundton); die Netzkarte nur noch als Rest im Code (luft).
- Halte: 1 Wortzug (Wagen ordnen; Hilfen Kanton, 1. und 2. Buchstabe je −25 %), 2 Höhe (seit 2026-12-03 nur ein Ausschnitt von 1'200 m, HOEHE_FENSTER_M, je Tag zufällig verschoben, Lösung mindestens 200 m vom Rand, unten nie unter 200 m, gleichmässig; je 100 m ein Bahnhof als Fähnchen, zuerst HOEHE_BEISPIELE, dann nach Rang; Zahlen rechts der Linie; ziehen im Bild, voll bis 50 m, 0 ab 450 m (bis 2026-12-02 100 und 600)), 3 Karte (vier Bahnhöfe, falscher Tipp zoomt hinaus, 100/60/30/0), 5 Kompass (seit 2026-12-03, KompassHalt: vier der 100 grössten ohne A und B, je zwei mindestens 10 km in der Richtung auseinander, KOMPASS_AB_KM nach Michael statt 5 % aus Regel 9; Richtung nord, süd, ost oder west; antippen in der Reihenfolge, 25 je Platz; danach eine Karte, darin zwischen je zwei Linien der Abstand in km mit Pfeil (aus der Lage im Index, gerundet; oben/unten oder links/rechts, wo die Bahnhöfe weiter weg sind, schmal daneben), Namen nah beieinander links, ohne Legende und Namen (ohneNamen) mit gestrichelter Linie quer zur Richtung durch jeden), 4 Strecke (vier Linien, Hinweise Form, Band, Höhen; A/B-Punkte; 100/60/30/0).
- Ergebnis-Punkte #3f9f58 / #e3ad2f / #a5a5a5 (punktFarbe), Teilen 🟢🟡⚪ ohne Lösungen; Liste «Deine Fahrt», Serie; darunter «Deine Tagesfahrten» (komponenten/TagesfahrtVerlauf.tsx, seit 2026-12-03): Zahl der Fahrten, höchste und tiefste mit Datum, Schnitt der letzten 7 gegen die 7 davor (besser/schlechter), Balken der letzten 30 Tage (heute karmin, höchste gestrichelt), Schnitt je Halt, «Alle Fahrten»; unterwegs zugeklappt unter dem Halt; nur auf dem Gerät, kein öffentliches Ranking; Stand taktland.tagesfahrt.v1; eigene Geräte: «Aufgaben zurücksetzen, neue Bahnhöfe» (probeNeu). Werte gewählt.
- Offen: Zahl unter dem Zeiger des Höhenmessers, hellerer Höhenmesser, Text zum Teilen.
### Spiele: Linien-Domino
- #/domino, für alle (in spiele.ts spielbereit, in Anleitung, Startseite, Einstieg Spiele, taktland.ch); Logik src/domino.ts, Darstellung komponenten/Domino.tsx.
- Fünf Runden A nach B zwischen zwei der 70 grössten Bahnhöfe, 60–200 km Luftlinie; kürzester Weg im Netz (wegSuchen), grosse Bahnhöfe als Steine (3–6), 2–3 falsche Steine (Bahnhof des Wegs zu grossem Bahnhof abseits, höchstens 70 km); Steine zufällig gedreht, drehen sich beim Passen; Sackgasse, wenn nichts passt; 100 je Runde, −25 je zurückgenommenen falschen Stein, −10 je nicht passenden; Bestwert taktland.domino.best; nach dem Ziel Satz, dass die Daten nicht sagen, ob ein Zug so fährt. Gewählt.
- Bilder auftakt-domino-hell/-dunkel.webp, auch als Paar im Bilderpuzzle.

### Spiele: Quartett
- #/quartett, für alle (Anleitung, Startseite, taktland.ch). data/quartett.json aus pipeline/build_quartett.py (754 Bahnhöfe mit allen vier Zahlen: Ein- und Aussteigende am Werktag, Höhe, Züge am Tag auf stärkstem Abschnitt, längster Perron; gerundet wie gezeigt); Logik src/quartett.ts, Darstellung komponenten/Quartett.tsx.
- 20 Karten, je Seite 10 (KARTEN_JE_SPIEL); beide wählen abwechselnd Richtung («▲ Höher gewinnt» / «▼ Tiefer gewinnt») und Zahl; Unentschieden nur bei genau gleichen Zahlen (Ausnahme von Regel 9), Karten in die Mitte, wer gewählt hat, wählt nochmals; höchstens 30 Stiche, oben «Stich n von 30 · Mitte: k»; mehr Karten gewinnt. Gegen Taktland (Zahl und Richtung, mit der seine Karte im Vorrat am meisten schlägt) oder zu zweit mit Übergabe; Bilanz taktland.quartett.v1. Gewählt.
- Anzeige: «✓ Gewinnt» grün / «✗ Verliert» karminrot mit Abstand zu den Karten, Gewinnerkarte grüner Rahmen, Verlierer blass mit karminroter Zeile; Ergebnis mit Balken grün/karmin/gelb; «Weiter» rechts, im grünen Feld grün mit weisser Schrift; Name immer zwei Zeilen hoch.
- Bilder auftakt-quartett-hell/-dunkel.webp.

### Entfernt
- Fahrt-Bingo ist entfernt (komponenten/FahrtBingo.tsx gelöscht, kein Knopf im Fahrtmodus).

### Probefahren und Fahren
- «Auf der Karte wählen» auf Probefahren (komponenten/KartenWahl.tsx, für alle): Bahnhöfe nach Grösse je Zoom (BAHNHOEFE_GANZ, ABSTAND_PX), A, B, «Über wählen», «Andere Richtung», «Neu wählen».
- Probefahrt nach Fahrplan (für alle): probeZuegeSuchen (src/fahrplan.ts) schnellster und öfter haltender Zug (PROBE_LANGSAM_HOECHSTENS), probePlan (src/mitfahren.ts), Wahl vor dem Start, sonst gleichmässig.
- Jede Probefahrt beginnt in 3D im Führerstand (fahrtStarten, fuehrerstandVormerken); rechter Hebel Fahrplan (sonst 100), 200, 400, 800 km/h (PultSteuerung.namen, rafferWaehlen), Halte nur in der ersten Stufe. Im 3D-Bild oben links Zeichen der nicht gewählten Ansicht und Tempi.
- 3D beim Fahren: immer Höhe wie echt, Luftbild fest an, keine Kartenschalter; Seitenverhältnis 0,94, höchstens 75 % Höhe (FahrtAnzeige.tsx); Karte nur «Ganzer Weg» und «3D». Grösseres Vollbild-Kreuz (Fuehrerbild.ts). Modellbahn unverändert.
- Mitfahren unterwegs: Startbahnhof, dessen Weg am Standort vorbeiführt (UNTERWEGS_* in Fahrt.tsx), Hinweis «Unterwegs: …».
- «Ansagen vorlesen» (Einstellung.vorlesen, src/vorlesen.ts, de-CH, VORLESEN_HINWEIS, Knopf «Wo bin ich?», Wake Lock, nichts gesendet). Keine Store-App vorerst.
### Virtuelle Schweiz und Echtzeit
- Tablets und iPads sparsam wie Handy: knapp() in Schweiz3D.tsx bei pointer: coarse oder iOS → hoechstens() 4 statt 9, Luftbild grosse Stufen, Bild Stufe 1 km und Schatten 2048.
- Service Worker (app/public/sw.js) lädt zuege3d/, schiffe3d/, wolken/ zuerst aus dem Netz wie data/; fahrten.json je Fassung neu (reisenLaden(stand) in src/echtzeit.ts).

### Barrierefreiheit
- Geprüft mit axe-core (WCAG 2 A/AA, best-practice): ein <main> je Seite in App.tsx, «Standort» als h1, Regler mit aria-label (Frage.tsx), Link und Pfeil im dd (Bahnhof.tsx), Erläuterungen als div role="note"; grauer Text (text-sbb-metal) auf Kachel, Milk, Segmenten, Erläuterungen im hellen Modus #666666 (Regel am Ende von index.css), auf Weiss Metal.
- Kamera mit Bildbeschreibung bewusst nicht gebaut (Sprachmodell, Foto verlässt Gerät, widerspricht «nichts erfinden»).

### taktland.ch
- Beschreibung, og:description, JSON-LD und llms.txt nennen Virtuelle Schweiz mit Zügen laut Fahrplan, Spiele, Mitfahren per GPS; Fahrplan-Puzzle auf mehreren Geräten, Quartett zu zweit.
- «Taktland öffnen →» auch auf dem Handy gleich unter dem Einstieg; darunter Kachel «Tipp: Taktland als App auf den Home-Bildschirm» je Gerät (iPhone, Android, sonst beides), wo angeboten Knopf «Als App installieren» (beforeinstallprompt); auf dem Handy unten «Taktland öffnen →», sobald der obere aus dem Bild ist (nicht beim Schluss). Den Installationstipp unbedingt beibehalten. Drei Schritte unter «Loslegen» bleiben.

### Offen und vorgemerkt
- Oberfläche, alle Geräte: unter jeder Spielkachel ein Satz mit Dauer, dafür Namensaufzählung in der Einleitung weg; Reiter grösser und kräftiger; Grund zum Wiederkommen («Weiter, wo du warst», Fortschritt).
- Handy: GPS-Frage bei Mitfahren kurz erklären, Hinweis auf Probefahren.
- Tablet hoch: Spielkacheln drei je Reihe; Textbreite der Startseite begrenzen. Tablet quer: Auftaktbild flacher.
- Desktop: über der Falz ein Angebot; Virtuelle Schweiz hervorheben; Reiter grösser; Auftaktbild evtl. über die ganze Breite.
- Spielideen, nicht entschieden: Frage oder Fahrt des Tages mit Auflösung und Rangliste um 21 Uhr über spiel.taktland.ch (10 s, Name freiwillig, nach 7 Tagen gelöscht), Bahnhof des Tages (6 Versuche), Pünktlich! (Lokführer nach Fahrplan), Luftbild-Rätsel; keine Tunnel/Brücken als Tagesfrage, keine Echtzeit-Fragen.
- «Versteckte Züge» (vorgemerkt, nicht bauen): Schweiz als 3D-Relief (data/schweiz3d) mit Raster 10 × 10 (A–J, 1–10), je Seite fünf Züge 2–5 Felder; abwechselnd Feld tippen: «Nichts» grau, «Wagen gefunden!» gelbes Fähnchen, «Ganzer Zug gefunden!» Zug erscheint (ZugForm.ts) mit Pfiff; ohne kriegerischen Hintergrund (keine Schüsse, Treffer, Versenken); gegen Taktland, zu zweit mit Übergabe, zwei Geräte über raum.php; Variante: Züge nur entlang echter Bahnlinien. Offen: Name, Variante, Reihenfolge; zuerst nur eigene Geräte.

## Sprache
- Deutsch, Schweizer Rechtschreibung: ss statt ß.
- Zahlen ab 1000 mit Apostroph (5'000).
- «Perron» statt Bahnsteig, «Billett» statt Fahrkarte.

## Quellenangabe
- Daten von data.sbb.ch; die Lizenz verlangt eine sichtbare Quellenangabe: in der Fusszeile immer eine Zeile mit allen Quellen, darunter aufklappbar was wofür («Alle Datenquellen und Lizenzen», details/summary).
- Kein SBB-Logo, kein Auftritt, der ein offizielles SBB-Produkt suggeriert.

### LICENSE
- Alle Rechte vorbehalten für Taktland und 3D-Land: Code, Texte, Gestaltung, Illustrationen, Auftaktbilder, Bildmarken.
- Ausgenommen Daten Dritter und mitgelieferte Bibliotheken (app/public/lizenzen/drittsoftware.txt).
- Erlaubnis über hallo@taktland.ch; dieselbe LICENSE im Repository 3DLand. Neue Datenquellen dort ergänzen.

### Info
- komponenten/Anleitung.tsx: «Spiele» als erster Abschnitt, danach «Bahnhöfe».
- Porträt unter «Über Taktland» links von «Michael Veikko Seiler» (Anleitung.tsx), eckig: Handy und Tablet das Gesicht 73 × 73 px (src/assets/michael.webp), Desktop (xl) das ganze Bild 112 px hoch (src/assets/michael-breit.webp); linksbündig mit dem Text innerhalb der roten Linie, Linie bis zur Unterkante des Bilds, Name und Rolle oben bündig mit dem Bild. Nicht auf taktland.ch und nicht auf 3dland.ch.

### Datenschutz und Haftung
- In Taktland unter Info (komponenten/Anleitung.tsx): auch «Wetter» in «3D Schweiz» (3dland.ch) und daten.taktland.ch; unter «Fehler und Verfügbarkeit»: Fahrplan und Wetter sind keine Wirklichkeit und keine Warnungen.
- Auf 3dland.ch in der Fusszeile (src/dreidland.tsx): Verantwortlicher, GitHub Pages (USA), cyon, localStorage und derselbe Haftungssatz.
- Neue Dienste, die die App abruft, dort nennen.
- Wanderwege (unter «Fehler und Verfügbarkeit», Fusszeile von 3dland.ch, Quellen der Virtuellen Schweiz): nur die Lage laut swissTLM3D, ohne Sperrungen, Umleitungen, Zustand und Gefahren, nicht für die Planung einer Wanderung; dafür Wegweiser vor Ort und offizielle Wanderkarten.
- In 3dland genannt: SBB Open Data (Linien, Kilometrierung, Sektortafeln) und BAV; in «3D Schweiz» Wind mit Temperatur und Verlauf, Gleise laut Sektortafeln, Fahrdraht als Annahme, Mitfahren nach Fahrplan.

### KI-Bilder
- Auftaktbilder, Bildmarke von 3D-Land, Führerstand und weitere Illustrationen (Spiele, Bilderpuzzle, Gleisbau) von Michael mit seinem ChatGPT-Abo und eigenen Prompts erstellt; so genannt in der Fusszeile (App.tsx, dreidland.tsx), unter «Über Taktland» und «Über 3D-Land»; der Führerstand ohne Vorlage Dritter.

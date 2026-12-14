import wortHell from '../assets/logo-wort-hell.svg'
import wortDunkel from '../assets/logo-wort-dunkel.svg'
import wortHellMarke from '../assets/logo-wort-hell-marke.svg'
import wortDunkelMarke from '../assets/logo-wort-dunkel-marke.svg'
import { useDunkel } from '../einstellungen'
import anleitungDunkel from '../assets/auftakt-anleitung-dunkel.webp'
import anleitungHell from '../assets/auftakt-anleitung-hell.webp'
import bahnhoefeDunkel from '../assets/auftakt-bahnhoefe-dunkel.webp'
import bahnhoefeHell from '../assets/auftakt-bahnhoefe-hell.webp'
import brueckenDunkel from '../assets/auftakt-bruecken-dunkel.webp'
import brueckenHell from '../assets/auftakt-bruecken-hell.webp'
import puzzleDunkel from '../assets/auftakt-puzzle-dunkel.webp'
import puzzleHell from '../assets/auftakt-puzzle-hell.webp'
import tagesfahrtHell from '../assets/auftakt-tagesfahrt-hell.webp'
import tagesfahrtDunkel from '../assets/auftakt-tagesfahrt-dunkel.webp'
import quartettHell from '../assets/auftakt-quartett-hell.webp'
import quartettDunkel from '../assets/auftakt-quartett-dunkel.webp'
import dominoHell from '../assets/auftakt-domino-hell.webp'
import dominoDunkel from '../assets/auftakt-domino-dunkel.webp'
import memoryHell from '../assets/auftakt-memory-hell.webp'
import rangierenHell from '../assets/auftakt-rangieren-hell.webp'
import rangierenDunkel from '../assets/auftakt-rangieren-dunkel.webp'
import memoryDunkel from '../assets/auftakt-memory-dunkel.webp'
import reisedauerDunkel from '../assets/auftakt-reisedauer-dunkel.webp'
import reisedauerHell from '../assets/auftakt-reisedauer-hell.webp'
import duellDunkel from '../assets/auftakt-duell-dunkel.webp'
import duellHell from '../assets/auftakt-duell-hell.webp'
import logbuchDunkel from '../assets/auftakt-logbuch-dunkel.webp'
import modellbahnDunkel from '../assets/auftakt-modellbahn-dunkel.webp'
import modellbahnHell from '../assets/auftakt-modellbahn-hell.webp'
import logbuchHell from '../assets/auftakt-logbuch-hell.webp'
import erratenDunkel from '../assets/auftakt-erraten-dunkel.webp'
import erratenHell from '../assets/auftakt-erraten-hell.webp'
import fahrtDunkel from '../assets/auftakt-fahrt-dunkel.webp'
import fahrtHell from '../assets/auftakt-fahrt-hell.webp'
import bilderpuzzleHell from '../assets/auftakt-bilderpuzzle-hell.webp'
import gleisbauHell from '../assets/auftakt-gleisbau-hell.webp'
import gleisbauDunkel from '../assets/auftakt-gleisbau-dunkel.webp'
import bilderpuzzleDunkel from '../assets/auftakt-bilderpuzzle-dunkel.webp'
import wobinichBild from '../assets/auftakt-wobinich.webp'
import wobinichDunkel from '../assets/auftakt-wobinich-dunkel.webp'
import probefahrenBild from '../assets/auftakt-probefahren.webp'
import probefahrenDunkel from '../assets/auftakt-probefahren-dunkel.webp'
import linienDunkel from '../assets/auftakt-linien-dunkel.webp'
import linienHell from '../assets/auftakt-linien-hell.webp'
import spieleDunkel from '../assets/auftakt-spiele-dunkel.webp'
import spieleHell from '../assets/auftakt-spiele-hell.webp'
import standortDunkel from '../assets/auftakt-standort-dunkel.webp'
import standortHell from '../assets/auftakt-standort-hell.webp'
// seit 2026-11-12 ein eigenes Bild in Taktland, 3dland.ch behält seine (Michael: «Dieses Bild für Virtuelle Schweiz anwenden»)
import schweiz3dHell from '../assets/auftakt-virtuell-hell.webp'
import schweiz3dDunkel from '../assets/auftakt-virtuell-dunkel.webp'
import startDunkel from '../assets/auftakt-start-dunkel.webp'
import startHell from '../assets/auftakt-start-hell.webp'
import tunnelDunkel from '../assets/auftakt-tunnel-dunkel.webp'
import tunnelHell from '../assets/auftakt-tunnel-hell.webp'
import { useEffect, useRef, useState } from 'react'
import { Auftakt, type AuftaktBild } from './Auftakt'
import { reiterTon, wischTon } from '../audio'
import { SPIEL_BEREICHE } from '../spiele'
import { GESPEICHERT, heuteGespielt } from '../tagesfahrt'
import { useEinstellungen } from '../einstellungen'

export type Bereich = 'bahnhoefe' | 'linien' | 'tunnel' | 'bruecken' | 'bahnuebergaenge' | 'spiele' | 'duell' | 'schweiz11' | 'erraten' | 'wobinich' | 'puzzle' | 'fahrzeit' | 'bilderpuzzle' | 'gleisbau' | 'schweiz3d' | 'modellbahn' | 'standort' | 'logbuch' | 'sammelheft' | 'favoriten' | 'fahrtblatt' | 'einstellungen'

/** Die Unterreiter von «Bahnland», in dieser Reihenfolge */
const OBJEKTE: Array<{ bereich: Bereich; text: string; adresse: string }> = [
  // die Startseite (#/) ist die Einleitung; die Bahnhöfe sind ein Bereich wie die anderen
  { bereich: 'bahnhoefe', text: 'Bahnhöfe', adresse: '#/bahnhoefe' },
  // Michael, 2026-09-22: «Bereich Linien soll neu Strecken heissen», Brücken vor Tunnel
  { bereich: 'linien', text: 'Strecken', adresse: '#/strecken' },
  { bereich: 'bruecken', text: 'Brücken', adresse: '#/bruecken' },
  { bereich: 'tunnel', text: 'Tunnel', adresse: '#/tunnel' },
  // Michael, 2026-10-01: «Eigener Reiter Bahnübergänge unter Bahnland»
  // Michael, 2026-11-07: «Hier im SeitwärtsReiter nur Übergänge damit es ganz drauf ist»
  { bereich: 'bahnuebergaenge', text: 'Übergänge', adresse: '#/bahnuebergaenge' },
]

/** Die Unterreiter der «Reisetasche»: Logbuch, Sammelheft und Favoriten
 *  (Michael, 2026-09-25: «Umbau in Taktland: Reisetasche mit Favoriten») */
const REISETASCHE: Array<{ bereich: Bereich; text: string; adresse: string }> = [
  { bereich: 'logbuch', text: 'Logbuch', adresse: '#/logbuch' },
  { bereich: 'sammelheft', text: 'Sammelheft', adresse: '#/sammelheft' },
  { bereich: 'favoriten', text: 'Favoriten', adresse: '#/favoriten' },
  // vorher unter Fahren (Michael, 2026-10-16: «Fahrblatt neuer Reiter (vierter) unter Reisetasche»)
  { bereich: 'fahrtblatt', text: 'Fahrtblatt', adresse: '#/fahrtblatt' },
  // Audio und Einstellungen waren Reiter hier; seit 2026-10-06 ist Audio ein Teil der Einstellungen,
  // die über die Fusszeile erreichbar sind (Michael)
]

/** «Fahren» hat keine Unterreiter mehr, nur noch Mitfahren (Michael, 2026-10-16: «Unter Fahren nur noch das Mitfahren»;
 *  vorher dazu Probefahren, heute bei der Modellbahn, und Fahrtblatt, heute in der Reisetasche) */
export type FahrtTeil = 'neu'

/** Die Hauptreiter. Bahnhöfe, Strecken, Brücken und Tunnel sind unter «Bahnland»
 *  zusammengefasst (Michael, 2026-09-25: «ziemlich eng, alle diese Reiter
 *  nebeneinander»); ihre Unterreiter erscheinen, sobald man dort ist. */
const HAUPT: Array<{ schluessel: string; text: string; bereiche: Bereich[]; adresse?: string }> = [
  // «Spiele» statt «Duell» (Michael, 2026-10-02): die Übersicht und jedes Spiel darin (src/spiele.ts); seit 2026-11-07 vor Bahnland
  // (Michael: «Spiele vor Bahnland»)
  { schluessel: 'spiele', text: 'Spiele', bereiche: SPIEL_BEREICHE as Bereich[], adresse: '#/spiele' },
  { schluessel: 'objekte', text: 'Bahnland', bereiche: OBJEKTE.map((o) => o.bereich) },  // Name: Michael, 2026-09-25
  { schluessel: 'standort', text: 'Standort', bereiche: ['standort'], adresse: '#/standort' },
  // erst «Logbuch», seit 2026-09-25 «Reisetasche» (Michael)
  { schluessel: 'reisetasche', text: 'Reisetasche', bereiche: REISETASCHE.map((r) => r.bereich), adresse: '#/logbuch' },
  // die Anleitung, bisher das «i» neben dem Namen (Michael, 2026-09-25)
  { schluessel: 'info', text: 'Info', bereiche: [], adresse: '#/anleitung' },
]

/** «Bahnland» führt dorthin zurück, wo man zuletzt war, am Anfang zu den Bahnhöfen */
let letzteObjekte = OBJEKTE[0]

/** Auftaktbilder je Bereich, dazu eines für die Anleitung. Ein Bereich ohne
 *  Eintrag erscheint ohne Bild. */
const BILDER: Partial<Record<Bereich | 'anleitung' | 'start' | 'fahrt' | 'probefahren' | 'tagesfahrt' | 'quartett' | 'domino' | 'memory' | 'rangieren', AuftaktBild>> = {
  start: {
    hell: startHell, dunkel: startDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Ein Mann wartet am Perron, davor ein Bahnübergang und ein Tunnel, dahinter ein Zug auf einem Viadukt über einem See.',
  },
  // Michael, 2026-09-25: «Bilder für den Reiter Info»
  anleitung: {
    hell: anleitungHell, dunkel: anleitungDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Ein Mann sitzt am Bahnhof an einem Tisch und liest auf dem Handy eine Seite mit einem Info-Zeichen, links ein Zug am Perron, rechts ein See mit Dorf und Bergen.',
  },
  bahnhoefe: {
    hell: bahnhoefeHell, dunkel: bahnhoefeDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Schräg von vorne an einem Perron: Menschen steigen aus einem Zug, andere warten in einer Reihe.',
  },
  linien: {
    hell: linienHell, dunkel: linienDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Zwei Gleise mit Fahrleitung auf einem Damm, dahinter Bäume, eine Stadt, eine Brücke über einen Fluss und Berge.',
  },
  tunnel: {
    hell: tunnelHell, dunkel: tunnelDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Ein Gleis führt in ein Tunnelportal im Fels, links Wasser mit einer Brücke, eine Stadt und Berge.',
  },
  bruecken: {
    hell: brueckenHell, dunkel: brueckenDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Eine Bahnbrücke mit Fahrleitung führt über einen Fluss, dahinter eine Stadt und Berge.',
  },
  standort: {
    hell: standortHell, dunkel: standortDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Ein Mann schaut neben dem Gleis auf eine Karte in seinem Handy, vor ihm ein Tunnelportal mit einer roten Ortsmarke, links ein See.',
  },
  // Michael, 2026-09-25: «Bilder für den Fahrtmodus»
  fahrt: {
    hell: fahrtHell, dunkel: fahrtDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Blick aus dem Zugfenster auf ein Tunnelportal, einen See mit Dorf und Berge, auf dem Tisch ein Handy mit Taktland, das einen Tunnel meldet.',
  },
  // Michael, 2026-09-25: «Bilder fürs Logbuch hell und dunkel»
  logbuch: {
    hell: logbuchHell, dunkel: logbuchDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Blick aus dem Zugfenster auf einen See mit Uferort, Kirchturm und Viadukt, auf dem Tisch ein offenes rotes Notizbuch mit einer Strecke aus Punkten, ein Handy und ein Becher.',
  },
  // Michael, 2026-10-04: eigenes Bildpaar für «Bahnhofsuche»
  erraten: {
    hell: erratenHell, dunkel: erratenDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Jemand sitzt auf dem Sofa und spielt auf dem Tablet «Bahnhofsuche» mit sechs verdeckten Hinweiskarten.',
  },
  // Michael, 2026-10-03: eigenes Bildpaar für die Spiele, das Duell behält seines
  spiele: {
    hell: spieleHell, dunkel: spieleDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Jemand setzt auf einer Brücke eine rote Ortsmarke auf eine Karte im Handy, dahinter ein See mit Dorf, Berge und ein Zug auf einem Viadukt vor einem Tunnel.',
  },
  // Michael, 2026-10-10: eigenes Bildpaar für die Modellbahn, auch oben auf der Übersicht der Spiele
  modellbahn: {
    hell: modellbahnHell, dunkel: modellbahnDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration: Jemand mit VR-Brille und zwei Controllern dreht am Tisch das Modell einer Bergstrecke mit Wald, Schnee, Tunneln, einem Viadukt über einen Fluss und einem Zug; daneben liegt ein Handy mit demselben Modell, draussen Berge und ein See.',
  },
  // Michael, 2026-10-21: eigenes Bildpaar für «3D Schweiz»; seit 2026-11-06 «3D-Land» mit den Bildern von 3dland.ch
  schweiz3d: {
    hell: schweiz3dHell, dunkel: schweiz3dDunkel, breite: 1344, hoehe: 663,
    alt: 'Illustration: Jemand mit VR-Brille zielt am Tisch mit dem Strahl eines Controllers auf einen rot-weissen Zug, der im Modell einer Landschaft mit Wald, Tunneln und Bergen über einen Viadukt fährt; über dem Zug ein Schild «IC 0X» mit Pfeil, daneben ein Handy mit demselben Modell, draussen ein See und Berge.',
  },
  // Michael, 2026-11-15: «Bilder auch oben auf den Spielseiten zeigen», dieselben wie auf den Kacheln
  // seit 2026-11-29 Michaels Bilder der Tagesfahrt (Morgen am Bahndamm mit Rätselheft; Nacht mit Laterne)
  // Michael, 2026-11-29 (Bilder aus ChatGPT, Tag und Nacht)
  // Michael, 2026-12-01: «Das sind die Bilder für das Spiel Domino» (ChatGPT, Tag und Nacht)
  // Michael, 2026-12-04: «Hier die Bilder fürs Memory» (ChatGPT, Tag und Nacht)
  memory: {
    hell: memoryHell, dunkel: memoryDunkel, breite: 1344, hoehe: 756,
    alt: 'Illustration: Ein Kind und ein Erwachsener spielen im Zug am Fenstertisch Memory mit karminroten Karten, das Kind hält eine Karte mit einer roten Lok hoch, draussen ein See und Berge.',
  },
  // Michael, 2026-12-08: «Hier die Bilder fürs Spiel Rangieren»
  rangieren: {
    hell: rangierenHell, dunkel: rangierenDunkel, breite: 1344, hoehe: 1008,
    alt: 'Illustration: Auf einem Holztisch am Fenster schiebt eine Hand eine gelbe Rangierlok vor eine Weiche mit drei Gleisen, darauf ein Personenwagen, ein Containerwagen sowie ein Autotransport- und ein Kesselwagen vor Prellböcken, draussen ein Zug auf einem Viadukt.',
  },
  domino: {
    hell: dominoHell, dunkel: dominoDunkel, breite: 1344, hoehe: 757,
    alt: 'Illustration: Auf einem Holztisch am Zugfenster liegen Dominosteine mit Haltepunkten als Kette von einem Schild «A» zu einem Schild «B», eine Hand legt den nächsten Stein an, daneben eine Tasse Kaffee, draussen ein Zug auf einer Brücke über einen Fluss.',
  },
  quartett: {
    hell: quartettHell, dunkel: quartettDunkel, breite: 1344, hoehe: 756,
    alt: 'Illustration: Zwei Personen spielen in einem Bahnhofscafé Quartett mit karminroten Karten, auf dem Tisch zwei aufgedeckte Karten mit Zahlen, draussen ein Zug am Perron.',
  },
  tagesfahrt: {
    hell: tagesfahrtHell, dunkel: tagesfahrtDunkel, breite: 1536, hoehe: 1024,
    alt: 'Illustration: Auf einem Holztisch ein Rätselheft mit Bleistift, dahinter fährt ein rot-weisser Zug an vier kleinen Tafeln vorbei, ein See und Berge.',
  },
  puzzle: {
    hell: puzzleHell, dunkel: puzzleDunkel, breite: 1344, hoehe: 757,
    alt: 'Illustration: ein Zug am Perron unter einer Tafel «A → B», daneben ein Fahrplan mit vier Halten voller Fragezeichen, dahinter ein See und Berge.',
  },
  fahrzeit: {
    hell: reisedauerHell, dunkel: reisedauerDunkel, breite: 1344, hoehe: 756,
    alt: 'Illustration: ein Tablet mit einer Strecke von A nach B und einer Stoppuhr mit «? min», dahinter ein Zug auf einem Viadukt, ein See und Berge.',
  },
  // Michael, 2026-11-26: «Kannst du diese Bilder bereits einsetzen für das Spiel Gleisbau?»
  gleisbau: {
    // seit 2026-12-08 Michaels Bilder ohne das Band «Im Bau», Tag und Nacht
    hell: gleisbauHell, dunkel: gleisbauDunkel, breite: 1344, hoehe: 672,
    alt: 'Illustration: ein Brett mit Feldern auf einem Tisch, darauf Gleise mit zwei Tunneln, Berge, Bäume, Häuser und zwei Bahnhöfe, davor vier einzelne Teile: Kurve, Gerade, Tunnel und Bahnhof.',
  },
  // Michael, 2026-11-22: «Hier die Bilder fürs Bilderpuzzle, hell und dunkel»
  bilderpuzzle: {
    hell: bilderpuzzleHell, dunkel: bilderpuzzleDunkel, breite: 1344, hoehe: 757,
    alt: 'Illustration: Eine Frau legt im Bahnhof ein Puzzle mit einem Zug auf einem Viadukt, daneben ein Kaffeebecher, draussen ein Zug am Perron und eine Uhr.',
  },
  // Michael, 2026-11-20: «Hier die neuen Bilder für die Spiele Wo fahre ich (Bild 1) und Probefahren (Bild 2)», dazu die Nacht für «Wo fahre ich?» («hier das Nachtmodus Bild für Wo fahre ich»)
  wobinich: {
    hell: wobinichBild, dunkel: wobinichDunkel, breite: 1344, hoehe: 756,
    alt: 'Illustration: Ein Tablet mit einer Strecke, einer roten Ortsmarke und einem Fragezeichen steht im Zug auf dem Tisch am Fenster, draussen zieht die Landschaft vorbei.',
  },
  probefahren: {
    // die finalen Bilder (Michael, 2026-11-20: «Hier die zwei finalen Bilder für «Probefahren»»), am Tag sonnig, nachts im Regen unter dem Mond
    hell: probefahrenBild, dunkel: probefahrenDunkel, breite: 1344, hoehe: 756,
    alt: 'Illustration: Blick über die Schulter einer Lokführerin auf das Pult und durch die Frontscheibe auf eine Strecke mit Fahrleitung, links Häuser und Berge, rechts ein See und Wald.',
  },
  duell: {
    hell: duellHell, dunkel: duellDunkel, breite: 1344, hoehe: 664,
    alt: 'Illustration in zwei Hälften: links ein moderner Bahnhof mit Passerelle, Glaslift und Zug, rechts ein kleiner Bahnhof mit Holzdach vor einem Tunnel.',
  },
}

/**
 * Kopf jeder Seite: Name, Anleitung und die Reiter der Bereiche, darüber das
 * Auftaktbild des Bereichs. Es steht auch auf den Seiten darunter, etwa auf
 * einer Bahnhofs- oder Linienseite (Michael, 2026-09-22: «Ich finde es
 * schöner, wenn die Auftaktbilder bleiben»). Die Anleitung gehört zu keinem
 * Bereich und hat ein eigenes Bild.
 */
export function Kopf({ aktiv, startseite, anleitung = false, fahrt = null }: {
  aktiv: Bereich | null
  startseite: boolean
  anleitung?: boolean
  /** unter «Fahren»: welche Unterseite */
  fahrt?: FahrtTeil | null
}) {
  const schluessel = anleitung ? 'anleitung' : startseite ? 'start' : aktiv ?? 'bahnhoefe'
  // die ganze Reisetasche mit dem Bild des Logbuchs
  const bild = fahrt ? BILDER.fahrt
    : aktiv === 'sammelheft' || aktiv === 'favoriten' || aktiv === 'fahrtblatt' ? BILDER.logbuch
    // die Einstellungen mit dem Bild von Info
    : aktiv === 'einstellungen' ? BILDER.anleitung
    // die Bahnübergänge mit dem Bild der Startseite, darauf ist einer zu sehen
    : aktiv === 'bahnuebergaenge' ? BILDER.start
    // die Übersicht der Spiele und die Modellbahn mit dem Bild der Modellbahn (Michael, 2026-10-10), Geo mit dem
    // bisherigen Bild der Spiele, das Duell mit seinem
    // seit 2026-11-20 Probefahren mit eigenem Bild, die Übersicht behält das der Modellbahn
    : aktiv === 'modellbahn' ? BILDER.probefahren
    // die Übersicht seit 2026-11-27 mit dem Bild von Probefahren (Michael: «Ja das von Probefahren»; das der Modellbahn zeigt die VR-Brille wie die Virtuelle Schweiz)
    // die Tagesfahrt gehört zum Reiter Spiele, hat aber ihr eigenes Bild (2026-11-29)
    : aktiv === 'spiele' && window.location.hash.startsWith('#/tagesfahrt') ? BILDER.tagesfahrt
    : aktiv === 'spiele' && window.location.hash.startsWith('#/quartett') ? BILDER.quartett
    : aktiv === 'spiele' && window.location.hash.startsWith('#/domino') ? BILDER.domino
    : aktiv === 'spiele' && window.location.hash.startsWith('#/memory') ? BILDER.memory
    : aktiv === 'spiele' && window.location.hash.startsWith('#/rangieren') ? BILDER.rangieren
    : aktiv === 'spiele' ? BILDER.probefahren
    : aktiv === 'schweiz11' ? BILDER.spiele
    // das Bilderpuzzle vorerst mit dem Bild der Startseite, bis es ein eigenes gibt (2026-11-21)
    : aktiv === 'bilderpuzzle' ? BILDER.bilderpuzzle
    // Gleisbau seit 2026-11-26 mit eigenem Bild
    : aktiv === 'gleisbau' ? BILDER.gleisbau
    : BILDER[schluessel]
  const titel = 'text-3xl font-bold tracking-tight'
  const objekteAktiv = OBJEKTE.find((o) => o.bereich === aktiv)
  useEffect(() => { if (objekteAktiv) letzteObjekte = objekteAktiv }, [objekteAktiv])
  // unter «Bahnland» und «Reisetasche» eine zweite Zeile mit den Unterreitern
  const unter: { name: string; liste: Array<{ bereich: string; text: string; adresse: string }>; raster: string } | null =
    fahrt ? null
    : objekteAktiv ? { name: 'Bahnland', liste: OBJEKTE, raster: 'flex' }
    : REISETASCHE.some((l) => l.bereich === aktiv) ? { name: 'Reisetasche', liste: REISETASCHE, raster: 'flex' } : null
  const unterAktiv: string | null = fahrt ?? aktiv
  const unterLeiste = useRef<HTMLElement>(null)
  const schrift = useEinstellungen()
  useEffect(() => {
    const leiste = unterLeiste.current
    const hier = leiste?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!leiste || !hier) return
    // ganz ins Bild, mit dem Rand von 16 px; auch wenn eine andere Schrift die Zeile verbreitert
    const rechts = hier.offsetLeft + hier.offsetWidth + 16 - leiste.clientWidth
    if (rechts > leiste.scrollLeft) leiste.scrollLeft = rechts
    else if (hier.offsetLeft - 16 < leiste.scrollLeft) leiste.scrollLeft = hier.offsetLeft - 16
  }, [unterAktiv, schrift.groesse, schrift.schrift])
  return (
    <header className="print:hidden border-b border-sbb-cloud px-4 pt-8 dark:border-sbb-iron">
      {/* ohne Knopf «Aktualisieren»: neue Versionen lädt die App von selbst (serviceWorker.ts;
          Michael, 2026-10-01: «benötigen wir nicht mehr») */}
      {/* ohne die Bildmarke von 3D-Land oben rechts (Michael, 2026-11-08: «Das Logo oben rechts bei Taktland kann weg»); auf 3dland.ch bleibt sie */}
      {bild && <Auftakt key={schluessel} bild={bild} />}
      <div className="flex items-center justify-between gap-4">
        {/* die Bildmarke vor dem Namen, statt des roten Strichs (Michael, 2026-09-27); seit 2026-12-05 «Taktland®», das ® hochgestellt ohne Abstand
            (Michael: «Taktland mit dem Registerzeichen, ohne Abstand dazwischen … beim Titel auf der App und auf der Marketingseite») */}
        {startseite
          ? <h1 className={`${titel} flex items-center`}><Wortmarke /></h1>
          : <a href="#/" className={`${titel} flex items-center`}><Wortmarke /></a>}
        {/* ganz rechts; das «i» ist zum Reiter «Info» geworden (Michael, 2026-09-25) */}
        {/* die Tagesfahrt als Knopf auf jeder Seite, seit 2026-12-03 für alle (Michael: «Tagesfahrt freigeben und ganz vorne zeigen») */}
        <TagesfahrtKnopf />
        {/* der rote Knopf «Fahren» seit 2026-11-27 weg, «Im Zug: Fahren» ist eine Kachel auf der Startseite (Michael: «Den Fahren Button oben rechts kann weg, da wir da
            auch eine eigene Kachel haben»); die Adresse #/fahrt bleibt */}
      </div>
      {/* Fünf Hauptreiter; unter «Bahnland» eine zweite Zeile mit den Unterreitern */}
      <Schiebeleiste name="Bereiche" aussen="-mb-px mt-4" grund="bg-white dark:bg-sbb-midnight"
           className="flex justify-between gap-x-2 text-base
                      max-[359px]:gap-x-1.5 max-[359px]:text-[14px] sm:justify-start sm:gap-x-6">
        {HAUPT.map((h) => {
          const hier = (h.schluessel === 'info' && anleitung) || (aktiv !== null && h.bereiche.includes(aktiv))
          return (
            <a key={h.schluessel} href={h.adresse ?? letzteObjekte.adresse} aria-current={hier ? 'page' : undefined}
               onClick={reiterTon}
               // seit 2026-11-27 kräftiger und etwas dunkler, damit man sieht, dass man sie antippen kann (Rückmeldung zur Oberfläche, Michael: «Ja gerne so einbauen»)
               className={`shrink-0 border-b-2 pb-2 pt-1 font-semibold transition-colors ${hier
                 ? 'border-sbb-red text-sbb-black dark:border-[#d63a55] dark:text-sbb-white'
                 : 'border-transparent text-sbb-anthracite hover:text-sbb-black dark:text-sbb-cloud dark:hover:text-sbb-white'}`}>
              {h.text}
            </a>
          )
        })}
      </Schiebeleiste>
      {unter && (
        // passt die Zeile nicht (fünf Reiter, grosse Schrift), lässt sie sich seitlich schieben;
        // der gewählte Reiter rückt ins Bild, ohne die Seite zu bewegen
        <Schiebeleiste name={unter.name} leiste={unterLeiste}
             aussen="-mx-4 border-t border-sbb-cloud bg-sbb-milk dark:border-sbb-iron dark:bg-sbb-charcoal"
             grund="bg-sbb-milk dark:bg-sbb-charcoal"
             // auf dem Handy enger, damit die vier der Reisetasche ohne Schieben Platz haben (Michael, 2026-11-07: «Oder die unteren Register leicht
             // zusammenrücken»), verteilt über die Breite
             // fünf Reiter (Bahnland) auf dem Handy noch etwas enger und kleiner, damit sie ab 360 Bildpunkten ganz Platz haben (Michael, 2026-11-07:
             // «Hier im SeitwärtsReiter nur Übergänge damit es ganz drauf ist»)
             className={`${unter.raster} justify-between gap-x-0 px-2 py-2 ${unter.liste.length >= 5 ? 'text-[13px]' : 'text-sm'} max-[359px]:text-[13px] sm:justify-start sm:gap-x-2 sm:px-4 sm:text-sm`}>
          {unter.liste.map((o) => {
            const hier = o.bereich === unterAktiv
            return (
              <a key={o.bereich} href={o.adresse} aria-current={hier ? 'page' : undefined} onClick={reiterTon}
                 className={`shrink-0 whitespace-nowrap rounded-lg py-1.5 text-center font-medium ${unter.raster === 'flex' && unter.liste.length < 5 ? 'px-[7px]' : 'px-1'} transition-colors sm:px-3 ${hier
                   ? 'bg-sbb-anthracite text-white dark:bg-sbb-white dark:text-sbb-black'
                   : 'text-sbb-metal hover:text-sbb-black dark:text-sbb-storm dark:hover:text-sbb-white'}`}>
                {o.text}
              </a>
            )
          })}
        </Schiebeleiste>
      )}
    </header>
  )
}

/**
 * Eine Reiterzeile, die sich seitlich schieben lässt, wenn sie nicht ins Bild passt.
 * Liegt links oder rechts noch etwas verborgen, steht dort ein einfacher Pfeil ohne
 * Stamm; ein Tipp darauf schiebt die Zeile weiter (Michael, 2026-10-02).
 */
export function Schiebeleiste({ name, aussen, grund, className, leiste, was = 'Reiter', children }: {
  name: string
  /** Rand und Hintergrund um die Zeile */
  aussen: string
  /** Hintergrund unter den Pfeilen, wie die Zeile */
  grund: string
  className: string
  leiste?: React.RefObject<HTMLElement | null>
  /** was links und rechts verborgen liegt, für Bildschirmleser */
  was?: string
  children: React.ReactNode
}) {
  const eigene = useRef<HTMLElement | null>(null)
  const nav = leiste ?? eigene
  const [mehr, setMehr] = useState({ links: false, rechts: false })
  useEffect(() => {
    const el = nav.current
    if (!el) return
    const pruefen = () => {
      const links = el.scrollLeft > 2
      const rechts = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      setMehr((alt) => (alt.links === links && alt.rechts === rechts ? alt : { links, rechts }))
    }
    pruefen()
    el.addEventListener('scroll', pruefen, { passive: true })
    const ro = new ResizeObserver(pruefen)
    ro.observe(el)
    for (const k of el.children) ro.observe(k)
    return () => { el.removeEventListener('scroll', pruefen); ro.disconnect() }
  })
  const schieben = (richtung: 1 | -1) => {
    const el = nav.current
    if (!el) return
    perPfeil.current = true
    el.scrollBy({ left: richtung * el.clientWidth * 0.6, behavior: 'smooth' })
  }
  // auch beim Wischen mit dem Finger ein Wischton, einmal je Bewegung (Michael, 2026-10-02):
  // gleich bei der ersten Bewegung, nicht erst am Ende (kam etwa 0,5 s zu spät);
  // nach einem Tipp auf den Pfeil hat dieser schon geklungen
  const perPfeil = useRef(false)
  useEffect(() => {
    const el = nav.current
    if (!el) return
    let vorher = el.scrollLeft
    let gespielt = false
    // nur wenn jemand die Zeile berührt; rückt die App den gewählten Reiter ins Bild, nicht
    let beruehrt = false
    const an = () => { beruehrt = true; vorher = el.scrollLeft }
    const bewegt = () => {
      if (!beruehrt || gespielt || perPfeil.current) return
      const d = el.scrollLeft - vorher
      if (Math.abs(d) < 3) return
      gespielt = true
      wischTon(d > 0 ? 'rechts' : 'links')
    }
    const ende = () => { vorher = el.scrollLeft; gespielt = false; beruehrt = false; perPfeil.current = false }
    const arten = ['touchstart', 'pointerdown', 'wheel'] as const
    for (const a of arten) el.addEventListener(a, an, { passive: true })
    el.addEventListener('scroll', bewegt, { passive: true })
    el.addEventListener('scrollend', ende)
    return () => {
      for (const a of arten) el.removeEventListener(a, an)
      el.removeEventListener('scroll', bewegt)
      el.removeEventListener('scrollend', ende)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pfeil = (seite: 'links' | 'rechts') => mehr[seite] && (
    <button type="button" tabIndex={-1} onClick={() => { wischTon(seite); schieben(seite === 'links' ? -1 : 1) }}
            aria-label={`${name}: weitere ${was} ${seite}`}
            className={`absolute inset-y-0 ${seite === 'links' ? 'left-0' : 'right-0'} z-10 flex w-7 items-center
                        justify-center text-sbb-black dark:text-sbb-white ${grund}`}>
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <path d={seite === 'links' ? 'M7.5 2 3.5 6l4 4' : 'M4.5 2l4 4-4 4'} fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
  return (
    <div className={`relative ${aussen}`}>
      <nav aria-label={name} ref={nav}
           className={`overflow-x-auto [scrollbar-width:none] ${className}`}>
        {children}
      </nav>
      {pfeil('links')}
      {pfeil('rechts')}
    </div>
  )
}

/**
 * Knopf zur Tagesfahrt: rot, solange heute nicht gespielt, danach grün mit den Punkten; darüber klein, dass es täglich neu ist
 * (Michael, 2026-11-29: «Tagesfahrt nicht gemacht rot und wenn gemacht grüner Button. Leider ist wohl Anfänger nicht klar dass es sich um ein
 * Tagesspiel handelt»; vorher weiss mit rotem Punkt)
 */
function TagesfahrtKnopf() {
  const [punkte, setPunkte] = useState(() => heuteGespielt())
  useEffect(() => {
    const neu = () => setPunkte(heuteGespielt())
    window.addEventListener(GESPEICHERT, neu)
    window.addEventListener('hashchange', neu)
    return () => { window.removeEventListener(GESPEICHERT, neu); window.removeEventListener('hashchange', neu) }
  }, [])
  const gespielt = punkte !== null
  return (
    <a href="#/tagesfahrt" aria-label={gespielt ? `Tagesfahrt, heute gespielt: ${punkte} Punkte` : 'Tagesfahrt, jeden Tag neu, heute noch nicht gespielt'}
       className={`flex min-h-11 flex-none flex-col items-center justify-center rounded-lg px-3 py-1 leading-tight text-white shadow-sm
                   ${gespielt ? 'bg-[#2e7d32] hover:bg-[#256628]' : 'bg-sbb-red hover:bg-sbb-red125'}`}>
      <span className="text-[11px] font-medium opacity-90">{gespielt ? 'Heute gespielt' : 'Jeden Tag neu'}</span>
      <span className="flex items-center gap-1 text-sm font-bold">
        {gespielt
          // ohne Haken (Michael, 2026-12-01: «Das Gutzeichen braucht es nicht. Nur heute gespielt und unten dran die Punktzahl»)
          ? `${punkte} Punkte`
          : 'Tagesfahrt'}
      </span>
    </a>
  )
}

/**
 * Bild- und Wortmarke von Taktland in einem Bild (seit 2026-12-05, Michael: «Dieses Logo gefällt mir gut. Kannst du das bitte übernehmen?», hell und
 * dunkel aus ChatGPT, freigestellt): drei Linien, die sich in einem Knoten treffen, daneben «Taktland®»; nach hell oder dunkel der App
 */
// das ® seit 2026-12-14 nur noch in der Fusszeile (marke), oben ohne (Michael: «Bitte das R bei Taktland nur noch in der Fusszeile aufführen»)
export function Wortmarke({ klasse = 'h-10', marke = false }: { klasse?: string; marke?: boolean }) {
  const dunkel = useDunkel()
  const bild = marke ? (dunkel ? wortDunkelMarke : wortHellMarke) : (dunkel ? wortDunkel : wortHell)
  return <img src={bild} alt={marke ? 'Taktland®' : 'Taktland'} className={`${klasse} w-auto shrink-0`} />
}

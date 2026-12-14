import { Wortmarke } from './komponenten/Kopf'
import { lazy, Suspense, useEffect, useState } from 'react'
import ZugMemory from './komponenten/ZugMemory'
import { eigenesGeraetTipp } from './zaehlen'
import { allesZuruecksetzen, bearbeiteBahnhoefe, bearbeiteteLinien } from './fortschritt'
import { Anleitung } from './komponenten/Anleitung'
import { Bahnhof } from './komponenten/Bahnhof'
import { Duell } from './komponenten/Duell'
import { Spiele } from './komponenten/Spiele'
import { Schweiz11 } from './komponenten/Schweiz11'
import { Schweiz11Online } from './komponenten/Schweiz11Online'
import { Erraten } from './komponenten/Erraten'
import { WoBinIch } from './komponenten/WoBinIch'
import { FahrplanPuzzle, FahrplanPuzzleOnline, Fahrzeit } from './komponenten/Fahrplanspiele'
import { ErratenOnline } from './komponenten/ErratenOnline'
import { Bilderpuzzle } from './komponenten/Bilderpuzzle'
import { Quartett } from './komponenten/Quartett'
import { Domino } from './komponenten/Domino'
import { Tagesfahrt } from './komponenten/Tagesfahrt'
import { Gleisbau } from './komponenten/Gleisbau'
import { Taktknoten } from './komponenten/Taktknoten'
import { Stellwerk } from './komponenten/Stellwerk'
import { Rangieren } from './komponenten/Rangieren'
import { Gueterverkehr } from './komponenten/Gueterverkehr'
import { BahnhofBauen } from './komponenten/BahnhofBauen'
import { nichtGezaehlt } from './zaehlen'
// three.js nur für das 3D-Relief, erst dort geladen
const ReliefSeite = lazy(() => ladenVerfolgen(import('./komponenten/Relief')))
const Schweiz3D = lazy(() => ladenVerfolgen(import('./komponenten/Schweiz3D')))
import { Zurueck } from './komponenten/Zurueck'
import { Ladebalken } from './komponenten/Ladebalken'
import { Fahrt } from './komponenten/Fahrt'
import { Fortsetzen } from './komponenten/Fortsetzen'
import { OhneZiel } from './komponenten/OhneZiel'
import { Fahrtblatt } from './komponenten/Fahrtblatt'
import { FahrtblattWahl } from './komponenten/FahrtblattWahl'
import { Sammelheft } from './komponenten/Sammelheft'
import { Favoriten } from './komponenten/Favoriten'
import { Logbuch } from './komponenten/Logbuch'
import { type Bereich, type FahrtTeil, Kopf } from './komponenten/Kopf'
import { Linie } from './komponenten/Linie'
import { Linien } from './komponenten/Linien'
import { Objekte } from './komponenten/Objekte'
import { eintragAusAdresse, type Filter, filterAusAdresse } from './listen'
import type { ListenArt } from './typen'
import { Standort } from './komponenten/Standort'
import { Start } from './komponenten/Start'
import { Modellbahn } from './komponenten/Modellbahn'
import { Strecke, type StreckenWahl, wahlAusAdresse } from './komponenten/Strecke'
import { Suche, type ListenStand } from './komponenten/Suche'
import {
  ersteSortierung, Uebersicht, type UebersichtArt, type UebersichtStand,
} from './komponenten/Uebersicht'
import { indexLaden, ladenVerfolgen } from './daten'
import type { BahnhofIndex } from './typen'
import { Ladefehler } from './komponenten/Ladefehler'
import { EinstellungenSeite } from './komponenten/EinstellungenSeite'
import Teilen, { SYMBOL } from './komponenten/Teilen'

/** Die Seite steht in der Adresse (#/bahnhof/8503000, #/linie/600), damit
 *  Seiten teilbar und mit «Zurück» erreichbar sind. */
type Seite =
  | { art: 'start' } | { art: 'liste' } | { art: 'duell' } | { art: 'spiele' } | { art: 'schweiz11' } | { art: 'schweiz11mit'; raum: string } | { art: 'erraten' } | { art: 'wobinich' } | { art: 'puzzle' } | { art: 'puzzlemit'; raum: string } | { art: 'fahrzeit' } | { art: 'tagesfahrt' } | { art: 'bilderpuzzle' } | { art: 'gleisbau' } | { art: 'neuesSpiel'; id: string } | { art: 'quartett' } | { art: 'domino' } | { art: 'memory' } | { art: 'schweiz3d' } | { art: 'erratenmit'; raum: string } | { art: 'relief'; name: string; vonLinie: boolean } | { art: 'modellbahn' } | { art: 'anleitung' } | { art: 'linien' }
  | { art: 'standort' } | { art: 'fahrt'; teil: FahrtTeil } | { art: 'sammelheft' } | { art: 'logbuch' } | { art: 'favoriten' } | { art: 'einstellungen' } | { art: 'ohneziel' }
  | { art: 'fahrtblatt'; wahl: StreckenWahl } | { art: 'fahrtblattwahl' }
  | { art: 'uebersicht'; liste: UebersichtArt }
  | { art: 'strecke'; wahl: StreckenWahl; modell?: boolean; fest?: boolean }
  | { art: 'bahnhof'; uic: number } | { art: 'linie'; nr: number }
  | { art: 'objekte'; nr: number; liste: ListenArt; filter: Filter | null; eintrag: number | null }

function seiteAusAdresse(): Seite {
  const h = window.location.hash
  const bahnhof = /^#\/bahnhof\/(\d+)$/.exec(h)
  if (bahnhof) return { art: 'bahnhof', uic: Number(bahnhof[1]) }
  // #/linie/600/bruecken?kanton=Ticino: die Liste hinter einer Kachel
  const objekte = /^#\/linie\/(\d+)\/(tunnel|bruecken|bahnuebergaenge|netz)(?:\?(.*))?$/.exec(h)
  if (objekte) {
    return { art: 'objekte', nr: Number(objekte[1]), liste: objekte[2] as ListenArt,
             filter: filterAusAdresse(objekte[3]), eintrag: eintragAusAdresse(objekte[3]) }
  }
  const linie = /^#\/linie\/(\d+)$/.exec(h)
  if (linie) return { art: 'linie', nr: Number(linie[1]) }
  if (h === '#/duell') return { art: 'duell' }
  if (h === '#/spiele') return { art: 'spiele' }
  if (h === '#/schweiz11') return { art: 'schweiz11' }
  const geoRaum = /^#\/schweiz11\/mit\/([A-Za-z]{4})$/.exec(h)
  if (geoRaum) return { art: 'schweiz11mit', raum: geoRaum[1].toUpperCase() }
  const puzzleRaum = h.match(/^#\/puzzle\/mit\/([A-Za-z]{4})$/)
  if (puzzleRaum) return { art: 'puzzlemit', raum: puzzleRaum[1].toUpperCase() }
  if (h === '#/erraten') return { art: 'erraten' }
  if (h === '#/wobinich') return { art: 'wobinich' }
  if (h === '#/puzzle') return { art: 'puzzle' }
  if (h === '#/fahrzeit') return { art: 'fahrzeit' }
  // das Tagesspiel (Michael, 2026-11-29), nur über die Startseite, nicht in der Übersicht der Spiele
  if (h === '#/tagesfahrt') return { art: 'tagesfahrt' }
  if (h === '#/bilderpuzzle') return { art: 'bilderpuzzle' }
  if (h === '#/quartett') return { art: 'quartett' }
  if (h === '#/domino') return { art: 'domino' }
  if (h === '#/memory') return { art: 'memory' }
  if (h === '#/gleisbau' || h.startsWith('#/gleisbau?')) return { art: 'gleisbau' }
  // fünf neue Spiele im Bau, nur auf den eigenen Geräten (2026-12-06)
  const neu = /^#\/(taktknoten|stellwerk|rangieren|gueter|bahnhofbau)(?:\?.*)?$/.exec(h)
  if (neu) return { art: 'neuesSpiel', id: neu[1] }
  // #/3dland für Links von aussen (Michael, 2026-11-06: «bei LinkedIn nur auf Taktland.ch hinweisen»)
  if (h === '#/schweiz3d' || h === '#/3dland' || h.startsWith('#/3dland?') || h.startsWith('#/schweiz3d?')) return { art: 'schweiz3d' }
  // die Modellbahn (Michael, 2026-10-08): eigene Strecke, Bergstrecken; die alten Adressen der Reliefs führen dorthin
  if (h === '#/modellbahn') return { art: 'modellbahn' }
  const modellStrecke = /^#\/modellbahn\/strecke(?:\?(.*))?$/.exec(h)
  // fest=1: eine gemerkte Probefahrt, nur ansehen, nicht ändern (Michael, 2026-10-08)
  if (modellStrecke) return { art: 'strecke', wahl: wahlAusAdresse(modellStrecke[1]), modell: true, fest: /(^|&)fest=1/.test(modellStrecke[1] ?? '') }
  // #/relief/…: von einer Linienseite her, «Zurück» führt dorthin (Michael, 2026-10-08)
  const relief = /^#\/(modellbahn|relief|fahrt\/3d)\/([a-z]+)$/.exec(h)
  if (relief) return { art: 'relief', name: relief[2], vonLinie: relief[1] === 'relief' }
  const suchRaum = /^#\/erraten\/mit\/([A-Za-z]{4})$/.exec(h)
  if (suchRaum) return { art: 'erratenmit', raum: suchRaum[1].toUpperCase() }
  if (h === '#/standort') return { art: 'standort' }
  // Fahren ist nur noch Mitfahren (Michael, 2026-10-16); Probefahren und der frühere Reiter «3D» stehen bei der Modellbahn,
  // das Fahrtblatt in der Reisetasche, alte Adressen führen dorthin
  if (h === '#/fahrt') return { art: 'fahrt', teil: 'neu' }
  if (h === '#/fahrt/probe' || h === '#/fahrt/3d') return { art: 'modellbahn' }
  if (h === '#/fahrt/blatt' || h === '#/fahrtblatt') return { art: 'fahrtblattwahl' }
  if (h === '#/ohneziel') return { art: 'ohneziel' }
  if (h === '#/sammelheft') return { art: 'sammelheft' }
  if (h === '#/logbuch') return { art: 'logbuch' }
  if (h === '#/favoriten') return { art: 'favoriten' }
  // #/audio: früher ein eigener Reiter, heute ein Teil der Einstellungen
  if (h === '#/einstellungen' || h === '#/audio') return { art: 'einstellungen' }
  if (h === '#/anleitung' || h === '#/anleitung/mehr') return { art: 'anleitung' }
  // #/linien: die frühere Adresse, damit alte Lesezeichen weiter gehen
  if (h === '#/strecken' || h === '#/linien') return { art: 'linien' }
  const blatt = /^#\/fahrtblatt(?:\?(.*))?$/.exec(h)
  if (blatt) return { art: 'fahrtblatt', wahl: wahlAusAdresse(blatt[1]) }
  const strecke = /^#\/strecke(?:\?(.*))?$/.exec(h)
  if (strecke) return { art: 'strecke', wahl: wahlAusAdresse(strecke[1]) }
  if (h === '#/tunnel') return { art: 'uebersicht', liste: 'tunnel' }
  if (h === '#/bruecken') return { art: 'uebersicht', liste: 'bruecken' }
  if (h === '#/bahnuebergaenge') return { art: 'uebersicht', liste: 'bahnuebergaenge' }
  if (h === '#/bahnhoefe') return { art: 'liste' }
  // #/ und alles Unbekannte: die Startseite mit der Einleitung
  return { art: 'start' }
}

/** Von welcher Übersicht aus eine Linie geöffnet wurde. Dorthin führt ihr
 *  Zurück-Link, und dieser Reiter bleibt markiert. */
type Herkunft = 'linien' | UebersichtArt

const ZURUECK_ZU: Record<Herkunft, { text: string; adresse: string }> = {
  linien: { text: 'Alle Strecken', adresse: '#/strecken' },
  tunnel: { text: 'Alle Tunnel', adresse: '#/tunnel' },
  bruecken: { text: 'Alle Brücken', adresse: '#/bruecken' },
  bahnuebergaenge: { text: 'Alle Bahnübergänge', adresse: '#/bahnuebergaenge' },
}

function bereichVon(seite: Seite, herkunft: Herkunft): Bereich | null {
  switch (seite.art) {
    case 'liste': case 'bahnhof': return 'bahnhoefe'
    case 'start': return null
    case 'linien': return 'linien'
    case 'strecke': return seite.modell ? 'modellbahn' : 'linien'
    case 'linie': case 'objekte': return herkunft
    case 'relief': return seite.vonLinie ? 'linien' : 'modellbahn'
    case 'modellbahn': return 'modellbahn'
    case 'uebersicht': return seite.liste
    case 'duell': return 'duell'
    case 'spiele': return 'spiele'
    case 'schweiz11': case 'schweiz11mit': return 'schweiz11'
    case 'erraten': case 'erratenmit': return 'erraten'
    case 'wobinich': return 'wobinich'
    case 'puzzle': case 'puzzlemit': return 'puzzle'
    case 'fahrzeit': return 'fahrzeit'
    case 'tagesfahrt': return 'spiele'
    case 'bilderpuzzle': return 'bilderpuzzle'
    case 'gleisbau': return 'gleisbau'
    case 'neuesSpiel': return 'spiele'
    case 'quartett': return 'spiele'
    case 'domino': return 'spiele'
    case 'memory': return 'spiele'
    case 'schweiz3d': return 'schweiz3d'
    case 'standort': return 'standort'
    case 'logbuch': return 'logbuch'
    case 'favoriten': return 'favoriten'
    case 'einstellungen': return 'einstellungen'
    case 'sammelheft': return 'sammelheft'
    case 'fahrtblatt': case 'fahrtblattwahl': return 'fahrtblatt'
    case 'anleitung': case 'fahrt': case 'ohneziel': return null
  }
}

function neuerStand(art: UebersichtArt): UebersichtStand {
  return { begriff: '', seite: 0, sortierung: ersteSortierung(art) }
}

export default function App() {
  const [index, setIndex] = useState<BahnhofIndex | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  const [seite, setSeite] = useState<Seite>(seiteAusAdresse())
  // bleibt stehen, während ein Bahnhof offen ist: zurück auf derselben Seite
  const [liste, setListe] = useState<ListenStand>({
    begriff: '', seite: 0, sortierung: 'alphabet',
  })
  const [uebersichten, setUebersichten] = useState<Record<UebersichtArt, UebersichtStand>>({
    tunnel: neuerStand('tunnel'), bruecken: neuerStand('bruecken'), bahnuebergaenge: neuerStand('bahnuebergaenge'),
  })
  const [herkunft, setHerkunft] = useState<Herkunft>('linien')
  if (seite.art === 'linien' && herkunft !== 'linien') setHerkunft('linien')
  if (seite.art === 'uebersicht' && herkunft !== seite.liste) setHerkunft(seite.liste)

  useEffect(() => {
    indexLaden().then(setIndex).catch((e: Error) => setFehler(e.message))
    const beiWechsel = () => setSeite(seiteAusAdresse())
    window.addEventListener('hashchange', beiWechsel)
    return () => window.removeEventListener('hashchange', beiWechsel)
  }, [])

  // nach der Adresse, nicht nach dem Objekt: sonst sprang die Seite bei
  // jedem Neuzeichnen nach oben
  const adresse = seite.art === 'bahnhof' ? `b${seite.uic}` : seite.art === 'linie' ? `l${seite.nr}`
    : seite.art === 'objekte' ? window.location.hash
    : seite.art === 'uebersicht' ? seite.liste : seite.art === 'fahrtblatt' ? window.location.hash
    : seite.art === 'fahrt' ? `fahrt ${seite.teil}` : seite.art
  useEffect(() => { window.scrollTo(0, 0) }, [adresse])

  function oeffnen(neu: number) { window.location.hash = `#/bahnhof/${neu}` }
  function zurueck() { window.location.hash = '#/bahnhoefe' }
  const zurueckZu = ZURUECK_ZU[herkunft]
  const bereich = bereichVon(seite, herkunft)

  return (
    <div className="min-h-dvh bg-sbb-white text-sbb-black dark:bg-sbb-midnight dark:text-sbb-white">
      <Ladebalken />
      {/* auf dem Tablet breiter: 672 Pixel wirkten dort verloren (Michael, 2026-09-22); auf dem Desktop noch breiter, der
          Fliesstext bleibt lesbar schmal (index.css), Listen stehen in Spalten (Michael, 2026-10-12) */}
      {/* auf dem Tablet seit 2026-11-28 der Rand links und rechts 70 % schmaler (Michael: «Links und rechts nicht so viel weißen Rand auf dem Tablet. 70% weniger»):
          768 px + 70 % des Rests = 70vw + 230 px */}
      <div className="mx-auto max-w-2xl md:max-w-[calc(70vw+230px)] xl:max-w-6xl">
        <Kopf aktiv={bereich} startseite={seite.art === 'start'} anleitung={seite.art === 'anleitung'}
              fahrt={seite.art === 'fahrt' ? seite.teil : seite.art === 'ohneziel' ? 'neu' : null} />
        <Fortsetzen />
        {/* der Hauptbereich jeder Seite für Bildschirmleser (seit 2026-11-28, Prüfung mit axe: «Document should have one main landmark») */}
        <main>

        {fehler && (
          <Ladefehler className="px-4 py-8" was="Die Bahnhofsliste konnte nicht geladen werden." fehler={fehler} />
        )}

        {!index && !fehler && <p className="px-4 py-8 text-sbb-metal">Wird geladen …</p>}

        {seite.art === 'start' && index && <Start index={index} />}
        {seite.art === 'anleitung' && <Anleitung index={index} />}
        {seite.art === 'spiele' && <Spiele />}
        {seite.art === 'schweiz11' && <Schweiz11 index={index} />}
        {seite.art === 'schweiz11mit' && <Schweiz11Online key={seite.raum} raum={seite.raum} index={index} />}
        {seite.art === 'erraten' && <Erraten index={index} />}
        {seite.art === 'wobinich' && <WoBinIch index={index} />}
        {seite.art === 'puzzle' && <FahrplanPuzzle index={index} />}
        {seite.art === 'puzzlemit' && <FahrplanPuzzleOnline key={seite.raum} raum={seite.raum} index={index} />}
        {seite.art === 'fahrzeit' && <Fahrzeit index={index} />}
        {seite.art === 'tagesfahrt' && <Tagesfahrt index={index} />}
        {seite.art === 'bilderpuzzle' && <Bilderpuzzle />}
        {seite.art === 'gleisbau' && <Gleisbau />}
        {/* die neuen Spiele nur auf den eigenen Geräten (taktland.ch/?nichtzaehlen), sonst nicht zu finden */}
        {seite.art === 'neuesSpiel' && !nichtGezaehlt() && seite.id !== 'rangieren' && (
          <div className="px-4 py-6"><p>Diese Seite gibt es nicht.</p><a href="#/spiele" className="mt-2 inline-block underline">Zu den Spielen</a></div>
        )}
        {/* Rangieren seit 2026-12-08 für alle */}
        {seite.art === 'neuesSpiel' && (nichtGezaehlt() || seite.id === 'rangieren') && (
          seite.id === 'taktknoten' ? <Taktknoten /> : seite.id === 'stellwerk' ? <Stellwerk /> : seite.id === 'rangieren' ? <Rangieren />
            : seite.id === 'gueter' ? <Gueterverkehr index={index} /> : <BahnhofBauen />
        )}
        {seite.art === 'quartett' && <Quartett />}
        {seite.art === 'domino' && <Domino />}
        {seite.art === 'memory' && <ZugMemory />}
        {seite.art === 'schweiz3d' && <Suspense fallback={<p className="px-4 py-8 text-sbb-metal">Wird geladen …</p>}><Schweiz3D /></Suspense>}
        {seite.art === 'erratenmit' && <ErratenOnline key={seite.raum} raum={seite.raum} index={index} />}
        {/* das Duell gehört zu «Spiele» (Michael, 2026-10-02); seine Adresse #/duell bleibt */}
        {seite.art === 'duell' && (
          <>
            <div className="px-4">
              <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
            </div>
            <Duell index={index} />
          </>
        )}
        {seite.art === 'standort' && <Standort index={index} />}
        {seite.art === 'fahrt' && <Fahrt index={index} />}
        {seite.art === 'fahrtblattwahl' && <FahrtblattWahl index={index} />}
        {seite.art === 'ohneziel' && <OhneZiel index={index} />}
        {seite.art === 'fahrtblatt' && <Fahrtblatt index={index} wahl={seite.wahl} />}
        {seite.art === 'sammelheft' && <Sammelheft index={index} />}
        {seite.art === 'logbuch' && <Logbuch index={index} />}
        {seite.art === 'favoriten' && <Favoriten index={index} oeffnen={oeffnen} />}
        {seite.art === 'einstellungen' && <EinstellungenSeite />}
        {seite.art === 'linien' && <Linien index={index} />}
        {seite.art === 'uebersicht' && (
          <Uebersicht key={seite.liste} art={seite.liste} stand={uebersichten[seite.liste]}
                      aendern={(neu) => setUebersichten((u) => ({ ...u, [seite.liste]: neu }))} />
        )}
        {seite.art === 'strecke' && <Strecke key={seite.modell ? 'modell' : 'strecke'} index={index} wahl={seite.wahl} modell={seite.modell} fest={seite.fest} />}
        {seite.art === 'modellbahn' && <Modellbahn index={index} />}
        {seite.art === 'relief' && (
          <Suspense fallback={<p className="px-4 py-8 text-sbb-metal">Das Relief wird geladen …</p>}>
            <ReliefSeite key={seite.name} name={seite.name} vonLinie={seite.vonLinie} />
          </Suspense>
        )}
        {seite.art === 'linie' && (
          <Linie key={seite.nr} nr={seite.nr} zurueckText={zurueckZu.text}
                 zurueck={() => { window.location.hash = zurueckZu.adresse }} />
        )}
        {seite.art === 'objekte' && (
          <Objekte nr={seite.nr} art={seite.liste} filter={seite.filter} markiert={seite.eintrag}
                   zurueck={() => { window.location.hash = `#/linie/${seite.nr}` }} />
        )}
        {seite.art === 'liste' && index
          && <Suche index={index} oeffnen={oeffnen} stand={liste} aendern={setListe} />}
        {seite.art === 'bahnhof' && index && (
          <Bahnhof uic={seite.uic} zurueck={zurueck}
                   eintrag={index.bahnhoefe.find((b) => b.uic === seite.uic)} />
        )}

        </main>
        <footer className="print:hidden mt-6 border-t border-sbb-cloud px-4 pt-4 pb-6 text-xs
                           text-sbb-metal dark:border-sbb-iron dark:text-sbb-storm">
          {/* die Bildmarke klein über den Angaben (Michael, 2026-09-27); rechts daneben Teilen und Einstellungen als
              Symbole (Michael, 2026-10-10: «als Icon rechtsbündig auf Höhe des Logos») */}
          <div className="mb-3 flex items-center justify-between gap-2">
            {/* siebenmal rasch tippen markiert das Gerät als eigenes (eigenesGeraetTipp in src/zaehlen.ts); cursor-pointer, sonst meldet Safari auf iPhone
                und iPad Tipps auf ein gewöhnliches Element nicht als Klick, touch-manipulation gegen das Zoomen beim raschen Tippen */}
            <p onClick={eigenesGeraetTipp} className="flex cursor-pointer touch-manipulation select-none items-center gap-3 text-[21px] font-bold text-sbb-black dark:text-sbb-white">
              {/* eingetragene Marke seit 2026-12-03 (Michael, 2026-12-05: «Taktland mit dem neuen Registerzeichen kannst du gerne eintragen»); Logo, Wort und ® 1,5-mal
                  so gross wie vorher, das ® direkt am Wort (Michael: «die Registermark ist noch etwas zu weit weg von Taktland … 150% größer») */}
              {/* seit 2026-12-05 die neue Marke als Bild (Michael: «Dieses Logo gefällt mir gut») */}
              <Wortmarke klasse="h-9" marke />
            </p>
            <div className="flex items-center gap-2">
              <Teilen />
              <a href="#/einstellungen" aria-label="Einstellungen" title="Einstellungen" className={SYMBOL}>
                {/* Zahnrad */}
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                </svg>
              </a>
            </div>
          </div>
          {/* eine Zeile mit allen Quellen bleibt immer sichtbar, was wofür ist, klappt auf (Michael, 2026-10-09:
              «Quellenangaben ein- und ausklappbar», mit Blick auf Barrierefreiheit: details/summary des Browsers) */}
          <p>
            {/* seit 2026-11-28 alle Herausgeber, nur mit Kürzeln; vorher fehlten MeteoSchweiz, ASTRA, ARE und weitere (Michael: «Warum ist das so und nicht alles
                zusammen und das dann aufklappbar?», dann «Ja gern»); wer was liefert, darunter in der Klappe */}
            Daten: SBB, opentransportdata.swiss, BAV, swisstopo, BFS, BABS, BAFU, MeteoSchweiz, ASTRA, ARE, Wikidata, ESA (Hipparcos), Aufnahmen von freesound.org.
            Taktland ist ein privates Projekt und kein Angebot einer Bahnunternehmung.
            {/* seit 2026-12-05 (Michael: «Evtl Taktland als geschützte Marke in der Schweiz an passender Stelle (evtl nur wo ganz klein) erwähnen?») */}
            {' '}Taktland® ist eine in der Schweiz eingetragene Marke.
          </p>
          <details className="klapp mt-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-sbb-black underline
                                underline-offset-2 dark:text-sbb-white">
              Alle Datenquellen und Lizenzen
            </summary>
            <p className="mt-1">
              Datenquelle: SBB Open Data, data.sbb.ch; Wartehallen und Fahrplan, auch für die Züge und Schiffe in «Virtuelle Schweiz», und die Echtzeit der Züge dort (GTFS-Realtime): opentransportdata.swiss;
              Linien anderer Bahnen und Netz: Bundesamt für Verkehr BAV, Schienennetz;
              Seen, Flüsse, Wald, Siedlung, Lage der Orte und in Geo Bahnlinien und Kantonsgrenzen, in «Virtuelle Schweiz» die Kurslinien der Schiffe (swissTLMRegio), Luftbild in 3D (SWISSIMAGE), Höhenstufen und das Gelände in 3D (swissALTIRegio, im Führerstand swissALTI3D, mit Höhenmodellen aus Italien, Österreich, Deutschland und Frankreich, Quellen unter Info),
              Gipfel und Ortsnamen (Swiss Map Vector 1000), Brückenlängen und beim Fahren Tunnel und Brücken
              anderer Bahnen, auch in 3D (swissTLM3D): Bundesamt für Landestopografie swisstopo. Landes- und Kantonsgrenzen:
              Bundesamt für Statistik BFS. Kulturgüter: Bundesamt für
              Bevölkerungsschutz BABS. Seilbahnen: Bundesamt für Verkehr BAV. BLN, Pärke und
              Moorlandschaften, in «Virtuelle Schweiz» der Waldmischungsgrad LFI für Laub- und Nadelbäume: Bundesamt für Umwelt BAFU. Wetter in der Modellbahn und beim Fahren, Wind und Windprognose dort und in «Virtuelle Schweiz»: MeteoSchweiz (SwissMetNet und lokale Prognose, Open Government Data); Wolken in «Virtuelle Schweiz»: Wettermodell ICON-CH1-EPS, MeteoSchweiz (CC-BY). Verkehr für die Autos in «Virtuelle Schweiz»: Strassenverkehrszählung, Bundesamt für Strassen ASTRA, und Verkehrsmodell «Belastung Personen- und Güterverkehr Strasse», Bundesamt für Raumentwicklung ARE (NPVM 2023, AMG UVEK); Menschen: Einwohner je Hektare, STATPOP 2025, Bundesamt für Statistik BFS; Fahrbahnen: swissTLM3D (swisstopo). Seegrund und Felsoberfläche in «Virtuelle Schweiz»: swissBATHY3D und swissBEDROCK (swisstopo); Einwohnerzahl der Gemeinden für den Namen eines Felds dort: swissBOUNDARIES3D (swisstopo). Bauart der Brücken in «Virtuelle Schweiz»: Wikidata (CC0); Gebäude ohne Fenster dort: Gebäude- und Wohnungsregister GWR, BFS. Sterne in «Virtuelle Schweiz»: Hipparcos-Katalog der ESA, aufbereitet von d3-celestial (Olaf Frohn, BSD-Lizenz). Kirchen für die Glocken dort: swissTLMRegio (swisstopo). Verkehr in der Stadt, Kuhglocken und Fluss dort: Aufnahmen «Background traffic noise» von Froey_, «cowbells2» von deleted_user_229898 «Rapidly Flowing Water (loopable)» von Osiruswaltz; Autos und Propellerflugzeug: «car9» von lndip und «Propeller plane» von Breviceps; «Helicopter Swirling» von Tiagorlp; Pfiff «Referee whistle blow, gymnasium» von SpliceSound; Hupen «Beeping car horn from inside car, engine off» von misperpodcast, «car horn 1» von 3863, «Car Horn Honk 01» von Brett+Butter; Möwen: «ES Seagulls from Window 01» von se2001, alle freesound.org (CC0).
              Entstanden mit Unterstützung von KI (Claude Code; Auftaktbilder und Führerstand: ChatGPT).
              Taktland kann Fehler enthalten. Die Rohdaten können unvollständig oder veraltet
              sein, und auch beim Aufbereiten können Fehler passieren. Taktland ist zum Lernen,
              Nachschlagen und Mitfahren gedacht, nicht für die Reiseplanung.
            </p>
          </details>
          <p className="mt-2">
            <a href="#/anleitung" className="underline underline-offset-2 hover:text-sbb-black
                                             dark:hover:text-sbb-white">
              Anleitung, Datenquellen und Datenschutz
            </a>
          </p>
          <p className="mt-1">
            Kontakt:{' '}
            <a href="mailto:hallo@taktland.ch" className="underline underline-offset-2 hover:text-sbb-black
                                                       dark:hover:text-sbb-white">
              hallo@taktland.ch
            </a>
          </p>
          <p className="mt-1">
            {/* seit 2026-11-28 nicht mehr nur der Lernfortschritt (Michael: «Guter Vorschlag», auf: heute bleiben auch Favoriten, Fahrten und Bretter auf dem Gerät) */}
            Was du in Taktland speicherst, bleibt auf diesem Gerät: Lernfortschritt, Favoriten, Fahrten, Spielstände und Bretter. Es gibt kein Konto;
            gezählt wird nur, wie oft Taktland und seine Bereiche geöffnet werden, nur als Zahlen je Tag.
          </p>
          <Zuruecksetzen />
          {index && <p className="mt-1">Daten geladen am {index.stand.split('-').map(Number).reverse().join('.')}</p>}
        </footer>
      </div>
    </div>
  )
}

/**
 * Löscht den ganzen Fortschritt auf diesem Gerät. Zwei Schritte, weil sich das
 * nicht rückgängig machen lässt und ein Fehlgriff Wochen an Arbeit kostet.
 */
function Zuruecksetzen() {
  const [fragt, setFragt] = useState(false)
  const [fertig, setFertig] = useState(false)
  const anzahl = fragt ? bearbeiteBahnhoefe().length : 0
  const linien = fragt ? bearbeiteteLinien().length : 0
  const teile = [
    ...(anzahl ? [`bei ${anzahl} ${anzahl === 1 ? 'Bahnhof' : 'Bahnhöfen'}`] : []),
    ...(linien ? [`bei ${linien} ${linien === 1 ? 'Linie' : 'Linien'}`] : []),
  ]

  // Die Bestätigung soll nicht für immer stehen bleiben
  useEffect(() => {
    if (!fertig) return
    const uhr = setTimeout(() => { setFertig(false); setFragt(false) }, 4000)
    return () => clearTimeout(uhr)
  }, [fertig])

  if (fertig) {
    return <p className="mt-2 text-sbb-black dark:text-sbb-white">Alles gelöscht.</p>
  }

  if (!fragt) {
    return (
      <button
        type="button" onClick={() => setFragt(true)}
        className="mt-2 underline underline-offset-2 hover:text-sbb-black
                   dark:hover:text-sbb-white"
      >
        Lernfortschritt auf diesem Gerät löschen
      </button>
    )
  }

  return (
    <div className="mt-2 border-l-2 border-sbb-red pl-3">
      <p className="text-sbb-black dark:text-sbb-white">
        {teile.length > 0
          ? `Damit werden die Antworten ${teile.join(' und ')} `
            + 'und alle Bestwerte im Duell gelöscht. Das lässt sich nicht rückgängig machen.'
          : 'Damit werden alle Antworten und alle Bestwerte im Duell gelöscht. '
            + 'Das lässt sich nicht rückgängig machen.'}
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => { allesZuruecksetzen(); setFertig(true) }}
          className="rounded-lg bg-sbb-red px-3 py-2 font-bold text-white hover:bg-sbb-red125"
        >
          Ja, alles löschen
        </button>
        <button
          type="button" onClick={() => setFragt(false)}
          className="border border-sbb-cloud px-3 py-2 dark:border-sbb-iron"
        >
          Abbrechen
        </button>
      </div>
    </div>
  )
}

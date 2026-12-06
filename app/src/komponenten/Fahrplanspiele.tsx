import { SPIELEN_KNOPF } from './SpielKnopf'
import { type PointerEvent as Zeiger, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { partieMerken, type SpielId } from '../spielverlauf'
import { SpielVerlauf } from './SpielVerlauf'
import { antwortTon, knopfTon } from '../audio'
import {
  bestwert, bestwertFesthalten, DAUER_HINWEIS_ABZUG, dauerPunkte, type DauerRunde, dauerZiehen, mitZwischenhalt, PUZZLE_HALTE, PUZZLE_KARTE_ABZUG, PUZZLE_PUNKTE_JE_HALT, puzzlePunkte,
  type PuzzleRunde, puzzleZiehen, REGLER_BIS_MIN, RUNDEN, type SpielFahrt, type SpielVorrat, toleranz, uhr, vorratLaden, zugTitel,
} from '../fahrplanspiele'
import { nachbarnBauen } from '../bahnen'
import { streckenLaden } from '../daten'
import type { BahnhofIndex, StreckenAbschnitt, StreckenNetz } from '../typen'
import { wegSuchen } from '../wegsuche'
import { Ladefehler } from './Ladefehler'
import { type Box, KartenPlatz, lage, Netzkarte, pfad, type Stueck, useKarte } from './Netzkarte'
import { type Mitspieler, type RaumSpiel, useRaumSeite } from './Raum'
import { raumEroeffnen, teilnahmeMerken } from '../spielraum'
import { Klappe } from './Klappe'
import { SpielTitel } from './SpielTitel'
import { Zurueck } from './Zurueck'

const ROT = 'min-h-12 rounded-lg bg-sbb-red px-6 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40'
const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'

function useVorrat(index: BahnhofIndex | null) {
  const [vorrat, setVorrat] = useState<SpielVorrat | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  useEffect(() => { vorratLaden().then(setVorrat).catch((e: Error) => setFehler(e.message)) }, [])
  const namen = useMemo(() => new Map((index?.bahnhoefe ?? []).map((b) => [b.uic, b.name])), [index])
  return { vorrat, fehler, namen }
}

/** alle Halte der Fahrt laut Fahrplan, die Halte der Runde hervorgehoben */
function HalteListe({ f, namen, hervor }: { f: SpielFahrt; namen: Map<number, string>; hervor: Set<number> }) {
  return (
    <ol className="mt-3 space-y-0.5 text-sm">
      {f.h.map(([u, an, ab], i) => (
        <li key={i} className={hervor.has(i) ? 'font-bold' : 'text-sbb-metal dark:text-sbb-storm'}>
          <span className="inline-block w-20 tabular-nums">{an !== null && i > 0 ? `an ${uhr(an)}` : ''}</span>
          <span className="inline-block w-20 tabular-nums">{ab !== null && i < f.h.length - 1 ? `ab ${uhr(ab)}` : ''}</span>
          {namen.get(u) ?? u}
        </li>
      ))}
    </ol>
  )
}

function Kopf({ titel, text, best }: { titel: string; text: string; best: number | null }) {
  return (
    <>
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel={titel}><p className="mt-2 leading-relaxed">{text}</p></SpielTitel>
      {best !== null && <p className={`mt-1 ${LEISE}`}>Dein Bestwert: {best} Punkte</p>}
    </>
  )
}

function Quelle({ v }: { v: SpielVorrat }) {
  return (
    <Klappe className="mt-6"><p className={LEISE}>
      Fahrplan als GTFS von opentransportdata.swiss, Stand {v.stand}: die erste Fahrt des Tages je Linie und Ziel, nur Halte an Bahnhöfen von Taktland. Zeiten in
      ganzen Minuten, ohne Verspätungen.
    </p></Klappe>
  )
}

function Ende({ summe, hoechst, neu, nochmals, spiel }: { summe: number; hoechst: number; neu: boolean; nochmals: () => void; spiel: SpielId }) {
  return (
    <div className="mt-6 text-center">
      <p className={LEISE}>{RUNDEN} Runden gespielt</p>
      <p className="mt-2 text-4xl font-bold">{summe} Punkte</p>
      <p className={LEISE}>von höchstens {hoechst}{neu ? ' · neuer Bestwert' : ''}</p>
      <button type="button" onClick={nochmals} className={`mt-6 ${ROT}`}>Nochmals</button>
      <SpielVerlauf spiel={spiel} />
    </div>
  )
}

/** Namen der Zuggattungen im Vorrat (SPIEL_GATTUNGEN in pipeline/build_fahrplan.py); allgemeines Wissen, nicht aus dem Fahrplan */
const GATTUNG_NAME: Record<string, string> = {
  IC: 'InterCity', ICN: 'InterCity-Neigezug', IR: 'InterRegio', RE: 'RegioExpress', EC: 'EuroCity', ICE: 'Intercity-Express',
  TGV: 'Train à Grande Vitesse', RJX: 'railjet xpress', NJ: 'Nightjet', EN: 'EuroNight', PE: 'Panorama Express',
}

/**
 * was die Bezeichnung des Zugs heisst (Michael, 2026-11-18: «eine kurze Erklärung zur Bezeichnung: was heisst RE mit zwei Zahlen
 * etc. Vielleicht gibt das eine Hilfestellung und lernt einem zugleich»): die Teile laut Fahrplan, darunter die Erläuterung
 */
function Bezeichnung({ f, titel, ziel }: { f: SpielFahrt; titel: string; ziel?: string }) {
  const linie = f.l && f.l !== f.g ? f.l : null
  return (
    <details className="klapp mt-1">
      <summary className="cursor-pointer text-xl font-bold leading-snug" title={`Was heisst «${zugTitel(f)}»?`}>{titel}</summary>
      <div className={`mt-1 mb-2 space-y-2 ${LEISE}`}>
      <ul className="space-y-0.5">
        <li><b>{f.g}</b>: die Zuggattung{GATTUNG_NAME[f.g] ? `, ${GATTUNG_NAME[f.g]}` : ''}</li>
        {f.n && <li><b>{f.n}</b>: die Zugnummer dieser Fahrt</li>}
        {linie && <li><b>{linie}</b>: die Linie</li>}
        {ziel && <li><b>{ziel}</b>: das Ziel des Zugs</li>}
      </ul>
      <p>Diese Angaben stehen so im Fahrplan.</p>
      <p><i>Erläuterung:</i> Die Zuggattung sagt, welche Art Zug es ist. Eine Linie fasst Fahrten zusammen, die regelmässig
        dieselbe Strecke fahren. Die Zugnummer bezeichnet die einzelne Fahrt.</p>
      </div>
    </details>
  )
}

/** sind alle Felder belegt? (gewaehlt hat je Feld den Halt, -1 leer) */
export const puzzleVoll = (g: number[]) => g.length === PUZZLE_HALTE && g.every((x) => x >= 0)

/**
 * die Halte zum Ordnen, seit 2026-11-28 mit Ziehen und Ablegen (Michael: «Kann man dieses Spiel nicht Drag and Drop lösen? Oben die vier Bahnhöfe, darunter leere Felder.
 * Mit kurzen Pfeilen dazwischen»): oben die Halte, darunter Start, vier Felder und Ziel mit Pfeilen; einen Halt in ein Feld ziehen (ein belegtes tauscht), ein Tipp setzt
 * ihn ins erste freie Feld, ein Tipp auf ein belegtes Feld nimmt ihn zurück; nach dem Prüfen grün und rot
 */
function PuzzleWahl({ runde, name, gewaehlt, setGewaehlt, gewertet, knopf }: {
  runde: PuzzleRunde; name: (u: number) => string; gewaehlt: number[]; setGewaehlt: (g: number[]) => void; gewertet: boolean
  /** «Prüfen» gleich unter dem Ziel, nicht unter den Hinweisen (Michael, 2026-11-29: «Das Prüfen Button ist leider recht weit unten») */
  knopf?: ReactNode
}) {
  const felder = Array.from({ length: PUZZLE_HALTE }, (_, k) => gewaehlt[k] ?? -1)
  const [zug, setZug] = useState<{ i: number; von: number; x: number; y: number; x0: number; y0: number; los: boolean } | null>(null)
  const [ueber, setUeber] = useState<number | null>(null)
  const frei = runde.gemischt.filter((i) => !felder.includes(i))
  // Halt i nach Feld ziel (-1: zurück nach oben); von: woher er kommt (-1: von oben); ein belegtes Ziel tauscht mit von
  const setzen = (i: number, von: number, ziel: number) => {
    const n = [...felder]
    if (von >= 0) n[von] = -1
    if (ziel >= 0) { const alt = n[ziel]; n[ziel] = i; if (alt >= 0 && von >= 0) n[von] = alt }
    setGewaehlt(n)
    // der Klick der Knöpfe: einrastend in ein Feld, lösend zurück nach oben (Michael, 2026-11-28: «Evtl mit Ton den wir schon haben hinterlegen»)
    knopfTon(ziel >= 0)
  }
  const feldBei = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-puzzlefeld]') as HTMLElement | null
    return el ? Number(el.dataset.puzzlefeld) : el === null && document.elementFromPoint(x, y)?.closest('[data-puzzleoben]') ? -1 : null
  }
  const greifen = (i: number, von: number) => (e: Zeiger) => {
    if (gewertet || (e.pointerType === 'mouse' && e.button !== 0)) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setZug({ i, von, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, los: false })
  }
  const bewegen = (e: Zeiger) => {
    if (!zug) return
    const los = zug.los || Math.hypot(e.clientX - zug.x0, e.clientY - zug.y0) > 6
    setZug({ ...zug, x: e.clientX, y: e.clientY, los })
    if (los) setUeber(feldBei(e.clientX, e.clientY))
  }
  const loslassen = (e: Zeiger) => {
    if (!zug) return
    if (!zug.los) {
      // ein Tipp: von oben ins erste freie Feld, aus einem Feld zurück nach oben
      if (zug.von < 0) { const k = felder.indexOf(-1); if (k >= 0) setzen(zug.i, -1, k) } else setzen(zug.i, zug.von, -1)
    } else {
      const ziel = feldBei(e.clientX, e.clientY)
      if (ziel !== null && ziel !== zug.von) setzen(zug.i, zug.von, ziel)
    }
    setZug(null); setUeber(null)
  }
  const KARTE = 'flex min-h-12 touch-none select-none items-center rounded-lg px-3 font-medium'
  // breiter Pfeil zwischen den Feldern (Michael, 2026-11-29: «Pfeile wesentlich breiter»; Masse gewählt)
  // am Desktop (ab xl) läuft die Kette waagrecht über die ganze Breite, zwischen den Feldern ein einfaches Dreieck (Michael, 2026-12-01: «Auf dem
  // Desktop soll das Spiel horizontal laufen und die Pfeile durch einfache Dreiecke ersetzen. Das Spiel soll über die ganze Breite abgebildet werden»)
  const pfeil = (
    <>
      <svg viewBox="0 0 64 14" className="mx-auto block h-5 w-16 text-sbb-metal xl:hidden dark:text-sbb-storm" aria-hidden="true" fill="none" stroke="currentColor"
           strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 3l28 8 28-8" /></svg>
      <svg viewBox="0 0 10 12" className="hidden h-4 w-3.5 shrink-0 text-sbb-metal xl:block dark:text-sbb-storm" aria-hidden="true" fill="currentColor">
        <path d="M0 0L10 6L0 12Z" /></svg>
    </>
  )
  return (
    <>
      <Bezeichnung f={runde.f} titel={`${zugTitel(runde.f)} von ${name(runde.f.h[0][0])} nach ${name(runde.f.h[runde.f.h.length - 1][0])}`} />
      <p className={LEISE}>In welcher Reihenfolge hält er hier?</p>
      {!gewertet && frei.length > 0 && (
        <div data-puzzleoben="" className="mt-3 flex min-h-14 flex-wrap gap-2 rounded-lg border border-dashed border-sbb-cloud p-2 dark:border-sbb-iron">
          {frei.map((i) => (
            <button key={i} type="button" onPointerDown={greifen(i, -1)} onPointerMove={bewegen} onPointerUp={loslassen} onPointerCancel={() => { setZug(null); setUeber(null) }}
                    className={`${KARTE} cursor-grab bg-sbb-anthracite text-white ${zug?.i === i && zug.los ? 'opacity-30' : ''}`}>{name(runde.f.h[i][0])}</button>
          ))}
        </div>
      )}
      <div className="mt-3 max-w-md xl:flex xl:max-w-none xl:items-center xl:gap-2">
        <div className={`${KARTE} bg-[#ebebeb] font-bold xl:min-w-0 xl:flex-1 dark:bg-sbb-iron`}>{name(runde.f.h[0][0])}</div>
        {felder.map((i, k) => {
          const richtig = gewertet && i >= 0 && runde.richtig[k] === i
          return (
            <div key={k} className="xl:flex xl:min-w-0 xl:flex-[1.3] xl:items-center xl:gap-2">
              {pfeil}
              {i >= 0 ? (
                <button type="button" data-puzzlefeld={k} disabled={gewertet} onPointerDown={greifen(i, k)} onPointerMove={bewegen} onPointerUp={loslassen}
                        onPointerCancel={() => { setZug(null); setUeber(null) }}
                        className={`${KARTE} w-full gap-3 text-left text-white xl:min-w-0 xl:flex-1 ${gewertet ? (richtig ? 'bg-[#2e7d32]' : 'bg-sbb-red') : 'cursor-grab bg-sbb-anthracite'}
                                    ${ueber === k ? 'ring-2 ring-sbb-red ring-offset-2' : ''} ${zug?.i === i && zug.los ? 'opacity-30' : ''}`}>
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-current text-sm font-bold">{k + 1}</span>
                  {name(runde.f.h[i][0])}
                </button>
              ) : (
                <div data-puzzlefeld={k} className={`${KARTE} gap-3 border-2 border-dashed xl:min-w-0 xl:flex-1 ${ueber === k ? 'border-sbb-red bg-sbb-red/10' : 'border-sbb-cloud dark:border-sbb-iron'} ${LEISE}`}>
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-current text-sm font-bold">{k + 1}</span>
                  Halt hierher ziehen
                </div>
              )}
            </div>
          )
        })}
        {pfeil}
        <div className={`${KARTE} bg-[#ebebeb] font-bold xl:min-w-0 xl:flex-1 dark:bg-sbb-iron`}>{name(runde.f.h[runde.f.h.length - 1][0])}</div>
      </div>
      {knopf}
      {!gewertet && <p className={`mt-2 ${LEISE}`}>Ziehe die Halte in die Felder oder tippe sie an. Ein Tipp auf ein Feld nimmt den Halt zurück.</p>}
      {zug?.los && (
        <div className={`${KARTE} pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 bg-sbb-anthracite text-white shadow-xl`} style={{ left: zug.x, top: zug.y }}>
          {name(runde.f.h[zug.i][0])}
        </div>
      )}
    </>
  )
}

/** Punkte einer Antwort, mit Karte als Hinweis 20 % weniger */
const puzzleWert = (r: PuzzleRunde, a: number[], karte?: boolean) => Math.round(puzzlePunkte(r, a) * (karte ? 1 - PUZZLE_KARTE_ABZUG : 1))

/**
 * die Karte im Fahrplan-Puzzle (Michael, 2026-11-28: «bei der Auflösung auch die Karte einblenden … Vorher auch schon; dafür ohne die Bahnhofnamen aber Punkte.
 * Hinweisabzug -20%»): als Hinweis A und B rot, die vier Halte als Ringe, ohne Namen, auch ohne die Orte der Karte; in der Auflösung alle Halte der Fahrt mit Namen,
 * die vier gefragten als Ringe; Lage der Bahnhöfe aus dem Index der App
 */
function PuzzleKarte({ runde, lageVon, name, loesung }: {
  runde: PuzzleRunde; lageVon: (u: number) => [number, number] | null; name: (u: number) => string; loesung: boolean
}) {
  const { daten, linien, fehler } = useKarte()
  const inhalt = useMemo(() => {
    const letzte = runde.f.h.length - 1
    const idx = loesung ? runde.f.h.map((_, i) => i) : [0, ...runde.richtig, letzte]
    const pkt = idx.flatMap((i) => {
      const u = runde.f.h[i][0], xy = lageVon(u)
      return xy ? [{ x: xy[0], y: xy[1], name: name(u), uic: u, art: i === 0 ? 'A' : i === letzte ? 'B' : runde.richtig.includes(i) ? 'ring' : 'halt' }] : []
    })
    if (!pkt.length) return null
    const xs = pkt.map((p) => p.x), ys = pkt.map((p) => p.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    return { pkt, box: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: Math.max((x1 - x0) * 1.4, (y1 - y0) * 1.4 * 1.6, 0.15) } as Box }
  }, [runde, lageVon, name, loesung])
  if (fehler) return <p className={`mt-3 ${LEISE}`}>Die Karte konnte nicht geladen werden.</p>
  if (!daten || !linien || !inhalt) return <KartenPlatz />
  return (
    <div className="mt-3">
      <Netzkarte daten={daten} linien={linien} start={inhalt.box} punkte={loesung ? inhalt.pkt : []} ohneOrte={!loesung} titel={loesung ? 'Karte der Fahrt' : 'Karte zum Hinweis'}
        zeichnen={(px) => (
          <>
            {inhalt.pkt.filter((p) => p.art === 'halt').map((p) => <circle key={p.uic} cx={p.x} cy={p.y} r={3.5 * px} className="fill-sbb-black dark:fill-sbb-white" />)}
            {inhalt.pkt.filter((p) => p.art === 'ring').map((p) => (
              <circle key={p.uic} cx={p.x} cy={p.y} r={6.5 * px} strokeWidth={3} vectorEffect="non-scaling-stroke" className="fill-white stroke-sbb-black dark:fill-sbb-midnight dark:stroke-sbb-white" />
            ))}
            {inhalt.pkt.filter((p) => p.art === 'A' || p.art === 'B').map((p) => (
              <g key={p.uic}>
                <circle cx={p.x} cy={p.y} r={9 * px} className="fill-sbb-red" />
                <text x={p.x} y={p.y + 4 * px} fontSize={11 * px} textAnchor="middle" className="fill-white font-bold">{p.art}</text>
              </g>
            ))}
          </>
        )}
        beschriftung={loesung
          ? <>Rot A und B, Ringe: die vier gefragten Halte, Punkte: die übrigen Halte laut Fahrplan (nur Bahnhöfe, die Taktland kennt), jeweils dort, wo der Index der App ihre Lage angibt. Grau das Streckennetz.</>
          : <>Rot A und B, Ringe: die vier gefragten Halte, ohne Namen, dort, wo der Index der App ihre Lage angibt. Grau das Streckennetz, ohne die Namen der Orte.</>} />
    </div>
  )
}

/** nach einer Runde: die richtige Reihenfolge, die Punkte je Spieler und alle Halte der Fahrt */
function PuzzleLoesung({ runde, namen, name, spieler, punkte }: {
  runde: PuzzleRunde; namen: Map<number, string>; name: (u: number) => string; spieler?: Array<{ name: string; punkte: number }>; punkte?: number
}) {
  return (
    <>
      <p className="mt-4 font-bold">{punkte !== undefined ? `${punkte} Punkte · ` : ''}richtig ist: {runde.richtig.map((i) => name(runde.f.h[i][0])).join(', ')}</p>
      {spieler && (
        <ul className="mt-2 text-sm">
          {spieler.map((s, k) => <li key={k}><b>{s.name}</b>: {s.punkte} Punkte</li>)}
        </ul>
      )}
      <p className={`mt-2 ${LEISE}`}>Alle Halte dieser Fahrt laut Fahrplan:</p>
      <HalteListe f={runde.f} namen={namen} hervor={new Set(runde.richtig)} />
    </>
  )
}

const PUZZLE_EINSTELLUNG = 'taktland.fahrplanpuzzle.einstellungen.v1'
const MAX_SPIELER = 8

/**
 * «Fahrplan-Puzzle» (Michael, 2026-11-14): ein Zug von A nach B, vier seiner Halte dazwischen gemischt; man tippt sie in der
 * Reihenfolge, in der der Zug sie anfährt. Je richtigem Platz 25 Punkte. Seit 2026-11-15 auch für mehrere (Michael: «Fahrplan Puzzle
 * auch für Mehrspieler bauen»): reihum auf diesem Gerät oder auf mehreren Geräten über einen Raum wie bei «Geo».
 */
export function FahrplanPuzzle({ index }: { index: BahnhofIndex | null }) {
  const { vorrat, fehler, namen } = useVorrat(index)
  const gemerkt = useMemo(() => {
    try { const x = JSON.parse(localStorage.getItem(PUZZLE_EINSTELLUNG) ?? '{}'); return x as { art?: string; namen?: string[]; meinName?: string } } catch { return {} }
  }, [])
  const [art, setArt] = useState<'a' | 'g' | 'o'>(gemerkt.art === 'g' || gemerkt.art === 'o' ? gemerkt.art : 'a')
  const [spielerNamen, setSpielerNamen] = useState<string[]>(Array.isArray(gemerkt.namen) && gemerkt.namen.length >= 2 ? gemerkt.namen.slice(0, MAX_SPIELER) : ['Spieler 1', 'Spieler 2'])
  const [meinName, setMeinName] = useState(gemerkt.meinName ?? '')
  const [code, setCode] = useState('')
  const [eroeffnet, setEroeffnet] = useState<'nein' | 'laeuft' | string>('nein')
  useEffect(() => { try { localStorage.setItem(PUZZLE_EINSTELLUNG, JSON.stringify({ art, namen: spielerNamen, meinName })) } catch { /* nur jetzt */ } }, [art, spielerNamen, meinName])

  // eine Partie: die Runden im Voraus gezogen, keine Linie zweimal; je Runde und Spieler die Wahl
  const [runden, setRunden] = useState<PuzzleRunde[] | null>(null)
  const [nr, setNr] = useState(0)
  const [wer, setWer] = useState(0)
  const [gewaehlt, setGewaehlt] = useState<number[]>([])
  const [antworten, setAntworten] = useState<number[][][]>([])
  // je Runde und Spieler: Karte als Hinweis genommen (−20 %); karte: der jetzige Spieler hat sie offen; loesungKarte: die Karte in der Auflösung
  const [hilfen, setHilfen] = useState<boolean[][]>([])
  const [karte, setKarte] = useState(false)
  const [loesungKarte, setLoesungKarte] = useState(false)
  const [neu, setNeu] = useState(false)
  const name = useCallback((u: number) => namen.get(u) ?? String(u), [namen])
  const lagen = useMemo(() => new Map((index?.bahnhoefe ?? []).filter((b) => b.lat !== null && b.lon !== null)
    .map((b) => [b.uic, lage(b.lat!, b.lon!)] as const)), [index])
  const lageVon = useCallback((u: number) => lagen.get(u) ?? null, [lagen])
  const spieler = art === 'g' ? spielerNamen.map((n) => n.trim()) : ['Du']

  function starten() {
    if (!vorrat) return
    setRunden(rundenZiehen(vorrat, namen))
    setNr(0); setWer(0); setGewaehlt([]); setAntworten([]); setHilfen([]); setKarte(false); setLoesungKarte(false); setNeu(false)
  }
  async function eroeffnen() {
    setEroeffnet('laeuft')
    try {
      const raum = await raumEroeffnen()
      teilnahmeMerken({ raum, name: meinName.trim(), gastgeber: true })
      window.location.hash = `#/puzzle/mit/${raum}`
    } catch (x) { setEroeffnet(x instanceof Error ? x.message : 'Der Raum konnte nicht eröffnet werden.') }
  }

  const runde = runden?.[nr] ?? null
  const rundeFertig = (antworten[nr]?.length ?? 0) >= spieler.length
  const summen = spieler.map((_, k) => antworten.reduce((s, a, r) => s + (a[k] && runden?.[r] ? puzzleWert(runden[r], a[k], hilfen[r]?.[k]) : 0), 0))

  // jede neue Runde beginnt oben bei «Runde … von 5» (Michael, 2026-12-04: «Bei diesem spiel bei jederneuen runde auf diese höhe springen»)
  const puzzleRundeRef = useRef<HTMLParagraphElement | null>(null)
  useEffect(() => {
    if (nr > 0 && runden && nr < runden.length) puzzleRundeRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nr])
  return (
    <div className="px-4 pb-6">
      <Kopf titel="Fahrplan-Puzzle" best={bestwert('puzzle')}
            text={`Ein Zug fährt von A nach B. Vier seiner Halte dazwischen sind gemischt: Ziehe sie in der Reihenfolge, in der er sie anfährt, in die Felder. Fünf Runden, je richtigem Platz ${PUZZLE_PUNKTE_JE_HALT} Punkte.`} />
      {fehler && <div className="mt-4"><Ladefehler was="Der Fahrplan für das Spiel konnte nicht geladen werden." fehler={fehler} /></div>}
      {!fehler && !vorrat && <p className={`mt-4 ${LEISE}`}>Wird geladen …</p>}
      {vorrat && !runden && (
        <div className="max-w-md">
          <fieldset className="mt-5">
            <legend className={LEISE}>Wer spielt</legend>
            <div className="segmente mt-1.5 grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr) minmax(0, 3fr)' }}>
              {([['a', 'Allein'], ['g', 'Mehrere auf diesem Gerät'], ['o', 'Auf mehreren Geräten']] as const).map(([w, t]) => (
                <button key={w} type="button" aria-pressed={art === w} onClick={() => setArt(w)}
                        className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
              ))}
            </div>
          </fieldset>
          {art === 'g' && (
            <div className="mt-4 grid gap-2">
              {spielerNamen.map((n, k) => (
                <div key={k} className="flex gap-2">
                  <input value={n} maxLength={20} aria-label={`Name von Spieler ${k + 1}`}
                         onChange={(ev) => setSpielerNamen(spielerNamen.map((x, j) => j === k ? ev.target.value : x))}
                         className="min-w-0 flex-1 rounded-lg border border-sbb-cloud bg-white px-3 py-2 dark:border-sbb-iron dark:bg-sbb-midnight" />
                  {spielerNamen.length > 2 && (
                    <button type="button" aria-label="Entfernen" onClick={() => setSpielerNamen(spielerNamen.filter((_, j) => j !== k))}
                            className="rounded-lg border border-sbb-cloud px-3 dark:border-sbb-iron">×</button>
                  )}
                </div>
              ))}
              {spielerNamen.length < MAX_SPIELER && (
                <button type="button" onClick={() => setSpielerNamen([...spielerNamen, `Spieler ${spielerNamen.length + 1}`])}
                        className="justify-self-start rounded-lg border border-sbb-cloud px-4 py-2 text-sm font-medium dark:border-sbb-iron">Spieler hinzufügen</button>
              )}
              <p className={LEISE}>Reihum: Alle ordnen dieselbe Fahrt, die anderen schauen weg. Die Lösung kommt, wenn alle fertig sind.</p>
            </div>
          )}
          {art === 'o' && (
            <div className="mt-4">
              <label className={`block ${LEISE}`} htmlFor="puzzle-mein-name">Dein Name</label>
              <input id="puzzle-mein-name" value={meinName} maxLength={20} onChange={(ev) => setMeinName(ev.target.value)}
                     className="mt-1.5 w-full rounded-lg border border-sbb-cloud bg-white px-3 py-2 dark:border-sbb-iron dark:bg-sbb-midnight" />
              <p className={`mt-2 ${LEISE}`}>
                Du eröffnest einen Raum und zeigst den QR-Code; die anderen scannen ihn mit ihrem Gerät. Alle ordnen dieselben Fahrten. Braucht Empfang.
              </p>
              <button type="button" disabled={!meinName.trim() || eroeffnet === 'laeuft'} onClick={() => void eroeffnen()} className={`mt-3 w-full ${ROT}`}>
                {eroeffnet === 'laeuft' ? 'Raum wird eröffnet …' : 'Raum eröffnen'}
              </button>
              {eroeffnet !== 'nein' && eroeffnet !== 'laeuft' && <p className="mt-2 border-l-2 border-sbb-red pl-3 text-sm">{eroeffnet}</p>}
              <form className="mt-4 flex gap-2" onSubmit={(ev) => {
                ev.preventDefault()
                if (/^[A-Za-z]{4}$/.test(code.trim())) window.location.hash = `#/puzzle/mit/${code.trim().toUpperCase()}`
              }}>
                <input value={code} maxLength={4} aria-label="Code eines Raums" placeholder="Code" onChange={(ev) => setCode(ev.target.value)}
                       autoCapitalize="characters"
                       className="w-28 rounded-lg border border-sbb-cloud bg-white px-3 py-2 uppercase tracking-widest dark:border-sbb-iron dark:bg-sbb-midnight" />
                <button type="submit" disabled={!/^[A-Za-z]{4}$/.test(code.trim())}
                        className="rounded-lg border border-sbb-cloud px-4 font-medium disabled:opacity-40 dark:border-sbb-iron">Beitreten</button>
              </form>
            </div>
          )}
          {art !== 'o' && (
            <button type="button" disabled={!index || (art === 'g' && spielerNamen.some((n) => !n.trim()))} className={`mt-5 ${SPIELEN_KNOPF}`}
                    onClick={starten}>Spielen</button>
          )}
        </div>
      )}
      {runden && !runden.length && <p className="mt-4">Es liess sich keine passende Fahrt finden.</p>}
      {runden && runde && nr < runden.length && (
        <div className="mt-5">
          <p ref={puzzleRundeRef} className={`scroll-mt-3 ${LEISE}`}>Runde {nr + 1} von {runden.length}{spieler.length > 1 ? '' : ` · ${summen[0]} Punkte`}</p>
          {spieler.length > 1 && !rundeFertig && <p className="mt-1 text-lg font-bold">{spieler[wer]} ist dran</p>}
          {!rundeFertig && (
            <>
              <PuzzleWahl key={`${nr}-${wer}`} runde={runde} name={name} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} gewertet={false} knopf={
              <button type="button" disabled={!puzzleVoll(gewaehlt)} className={`mt-3 w-full md:w-auto ${ROT}`} onClick={() => {
                const a = [...antworten]; a[nr] = [...(a[nr] ?? []), gewaehlt]; setAntworten(a)
                const h = [...hilfen]; h[nr] = [...(h[nr] ?? []), karte]; setHilfen(h)
                setGewaehlt([]); setKarte(false)
                if (spieler.length === 1) antwortTon(puzzlePunkte(runde, gewaehlt) === PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT ? 'richtig' : 'falsch')
                else setWer(wer + 1)
              }}>{spieler.length > 1 && wer + 1 < spieler.length ? `Fertig, weiter an ${spieler[wer + 1]}` : 'Prüfen'}</button>
              } />
              <p className={`mt-3 ${LEISE}`}>Hinweis · kostet {Math.round(PUZZLE_KARTE_ABZUG * 100)} % der Punkte dieser Runde</p>
              <button type="button" aria-pressed={karte} disabled={karte} onClick={() => setKarte(true)}
                      className="mt-1.5 rounded-lg border border-sbb-cloud bg-white px-3 py-2 text-sm font-medium disabled:opacity-60 dark:border-sbb-iron dark:bg-sbb-midnight">
                Karte {karte ? '✓' : <span className="text-sbb-red">−{Math.round(PUZZLE_KARTE_ABZUG * 100)} %</span>}
              </button>
              {karte && <PuzzleKarte runde={runde} lageVon={lageVon} name={name} loesung={false} />}
            </>
          )}
          {rundeFertig && (
            <>
              {spieler.length === 1 && <PuzzleWahl runde={runde} name={name} gewaehlt={antworten[nr][0]} setGewaehlt={() => {}} gewertet />}
              <PuzzleLoesung runde={runde} namen={namen} name={name} punkte={spieler.length === 1 ? puzzleWert(runde, antworten[nr][0], hilfen[nr]?.[0]) : undefined}
                             spieler={spieler.length > 1 ? spieler.map((n, k) => ({ name: n, punkte: puzzleWert(runde, antworten[nr][k], hilfen[nr]?.[k]) })) : undefined} />
              {hilfen[nr]?.some(Boolean) && <p className={`mt-1 ${LEISE}`}>Mit Karte {Math.round(PUZZLE_KARTE_ABZUG * 100)} % weniger{spieler.length > 1
                ? `: ${spieler.filter((_, k) => hilfen[nr]?.[k]).join(', ')}` : ''}.</p>}
              <button type="button" aria-expanded={loesungKarte} onClick={() => setLoesungKarte(!loesungKarte)}
                      className="mt-3 rounded-lg border border-sbb-cloud bg-white px-3 py-2 text-sm font-medium dark:border-sbb-iron dark:bg-sbb-midnight">
                {loesungKarte ? 'Karte ausblenden' : 'Karte der Fahrt einblenden'}
              </button>
              {loesungKarte && <PuzzleKarte runde={runde} lageVon={lageVon} name={name} loesung />}
              <button type="button" className={`mt-4 w-full md:w-auto ${ROT}`} onClick={() => {
                if (nr + 1 >= runden.length) { if (spieler.length === 1) { setNeu(bestwertFesthalten('puzzle', summen[0])); partieMerken('puzzle', summen[0], runden.length * PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT) } setNr(runden.length); return }
                setNr(nr + 1); setWer(0); setLoesungKarte(false)
              }}>{nr + 1 >= runden.length ? 'Ergebnis' : 'Nächste Runde'}</button>
            </>
          )}
        </div>
      )}
      {runden && runden.length > 0 && nr >= runden.length && (
        spieler.length === 1
          ? <Ende summe={summen[0]} hoechst={runden.length * PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT} neu={neu} nochmals={starten} spiel="puzzle" />
          : <Rangliste spieler={spieler.map((n, k) => ({ name: n, punkte: summen[k] }))} hoechst={runden.length * PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT}
                       nochmals={starten} schliessen={() => setRunden(null)} />
      )}
      {!(runden && runden.length > 0 && nr >= runden.length) && <SpielVerlauf spiel="puzzle" zugeklappt />}
      {vorrat && <Quelle v={vorrat} />}
    </div>
  )
}

/** die Runden einer Partie, keine Linie zweimal */
function rundenZiehen(v: SpielVorrat, namen: Map<number, string>): PuzzleRunde[] {
  const r: PuzzleRunde[] = [], schon = new Set<string>()
  for (let k = 0; k < RUNDEN; k++) {
    const x = puzzleZiehen(v, (u) => namen.has(u), schon)
    if (!x) break
    r.push(x); schon.add(`${x.f.g}|${x.f.l}`)
  }
  return r
}

function Rangliste({ spieler, hoechst, nochmals, schliessen, warten }: {
  spieler: Array<{ name: string; punkte: number }>; hoechst: number; nochmals?: () => void; schliessen: () => void; warten?: string
}) {
  const sortiert = [...spieler].sort((a, b) => b.punkte - a.punkte)
  return (
    <div className="mt-6">
      <p className={LEISE}>{RUNDEN} Runden gespielt, höchstens {hoechst} Punkte</p>
      <ol className="mt-3 space-y-1">
        {sortiert.map((s, k) => (
          <li key={k} className="flex justify-between rounded-lg bg-[#ebebeb] px-3 py-2 dark:bg-sbb-iron">
            {/* gleich viele Punkte, gleicher Platz */}
            <span><b>{sortiert.findIndex((x) => x.punkte === s.punkte) + 1}.</b> {s.name}</span><span className="font-bold tabular-nums">{s.punkte}</span>
          </li>
        ))}
      </ol>
      {warten && <p className={`mt-3 ${LEISE}`}>{warten}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {nochmals && <button type="button" onClick={nochmals} className={ROT}>Nochmals</button>}
        <button type="button" onClick={schliessen} className="min-h-12 rounded-lg border border-sbb-cloud px-6 font-bold dark:border-sbb-iron">Schliessen</button>
      </div>
    </div>
  )
}

/** ein Start auf mehreren Geräten: die Runden als Nummer der Fahrt im Vorrat und die Reihenfolgen, dazu der Stand des Vorrats */
interface PuzzleStart { stand: string; runden: Array<{ i: number; richtig: number[]; gemischt: number[] }>; spieler: Mitspieler[] }
const PUZZLE_RAUM: RaumSpiel<PuzzleStart> = {
  start: (d) => {
    const st = d as PuzzleStart | null
    return st && typeof st.stand === 'string' && Array.isArray(st.runden) && Array.isArray(st.spieler) ? st : null
  },
  spieler: (s) => s.spieler,
  fragen: (s) => s.runden.length,
  max: MAX_SPIELER,
}

/** #/puzzle/mit/CODE: beitreten, Warteraum, Spiel; der Stand entsteht auf jedem Gerät aus denselben Ereignissen (spielraum.ts, Raum.tsx) */
export function FahrplanPuzzleOnline({ raum, index }: { raum: string; index: BahnhofIndex | null }) {
  const { vorrat, fehler, namen } = useVorrat(index)
  const r = useRaumSeite<PuzzleStart, number[]>({
    raum, spiel: PUZZLE_RAUM, titel: 'Fahrplan-Puzzle auf mehreren Geräten', zurueck: { hash: '#/puzzle', text: 'Fahrplan-Puzzle' },
    spielName: 'Fahrplan-Puzzle', adresseSpiel: 'puzzle', laden: { fehler, fertig: !!vorrat && !!index },
    neuerStart: (dabei) => vorrat ? puzzleStart(vorrat, namen, dabei) : null,
  })
  if (r.vorspiel) return r.vorspiel
  const st = r.stand.start!
  if (!vorrat || st.stand !== vorrat.stand || st.runden.some((x) => !vorrat.fahrten[x.i])) {
    return r.rahmen(<p className="mt-6">Auf diesem Gerät ist ein anderer Fahrplan geladen als beim Gastgeber. Lade Taktland neu, damit alle Geräte dieselbe Fassung haben.</p>)
  }
  const runden: PuzzleRunde[] = st.runden.map((x) => ({ f: vorrat.fahrten[x.i], richtig: x.richtig, gemischt: x.gemischt }))
  const lagen = new Map((index?.bahnhoefe ?? []).filter((b) => b.lat !== null && b.lon !== null).map((b) => [b.uic, lage(b.lat!, b.lon!)] as const))
  return <PuzzleOnlineSpiel key={r.stand.partie} r={r} runden={runden} namen={namen} vorrat={vorrat} lageVon={(u) => lagen.get(u) ?? null} />
}

function puzzleStart(v: SpielVorrat, namen: Map<number, string>, dabei: Mitspieler[]): PuzzleStart {
  return { stand: v.stand, spieler: dabei, runden: rundenZiehen(v, namen).map((x) => ({ i: v.fahrten.indexOf(x.f), richtig: x.richtig, gemischt: x.gemischt })) }
}

function PuzzleOnlineSpiel({ r, runden, namen, vorrat, lageVon }: {
  r: ReturnType<typeof useRaumSeite<PuzzleStart, number[]>>; runden: PuzzleRunde[]; namen: Map<number, string>; vorrat: SpielVorrat
  lageVon: (u: number) => [number, number] | null
}) {
  const { stand, ich, gastgeber, schicken, verlassen } = r
  const spieler = stand.start!.spieler
  const frage = stand.frage
  const runde = runden[frage]
  const tipps = stand.tipps[frage] ?? {}
  const meiner = tipps[ich]
  const alle = spieler.every((m) => tipps[m.id])
  const phase = stand.ende ? 'ende' : !meiner && !stand.aufgeloest.has(frage) ? 'frage' : alle || stand.aufgeloest.has(frage) ? 'loesung' : 'warten'
  const [gewaehlt, setGewaehlt] = useState<number[]>([])
  const [gesendet, setGesendet] = useState(-1)
  // die Karte als Hinweis (seit 2026-11-28, Michael: «Ja» auf die Frage, ob auch auf mehreren Geräten): mitgeschickt als fünfte Zahl der Antwort (1 = mit Karte),
  // so braucht raum.php nichts Neues; die ersten vier sind die Felder
  const [karte, setKarte] = useState(false)
  const [loesungKarte, setLoesungKarte] = useState(false)
  useEffect(() => { setGewaehlt([]); setKarte(false); setLoesungKarte(false) }, [frage])
  const name = useCallback((u: number) => namen.get(u) ?? String(u), [namen])
  const mitKarte = (a?: number[]) => a?.[PUZZLE_HALTE] === 1
  const punkteVon = (id: string, k: number) => {
    const a = stand.tipps[k]?.[id]
    return a ? puzzleWert(runden[k], a.slice(0, PUZZLE_HALTE), mitKarte(a)) : 0
  }
  const summe = (id: string) => runden.reduce((s, _, k) => s + punkteVon(id, k), 0)
  const gastName = spieler[0]?.name ?? 'der Gastgeber'

  return r.rahmen(
    <div className="mt-4">
      {phase !== 'ende' && <p className={LEISE}>Runde {frage + 1} von {runden.length} · {spieler.find((m) => m.id === ich)?.name}</p>}
      {phase === 'frage' && gesendet !== frage && (
        <>
          <PuzzleWahl runde={runde} name={name} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} gewertet={false} knopf={
          <button type="button" disabled={!puzzleVoll(gewaehlt)} className={`mt-3 w-full md:w-auto ${ROT}`} onClick={() => {
            setGesendet(frage)
            antwortTon(puzzlePunkte(runde, gewaehlt) === PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT ? 'richtig' : 'falsch')
            void schicken('tipp', { frage, antwort: karte ? [...gewaehlt, 1] : gewaehlt })
          }}>Abgeben</button>
          } />
          <p className={`mt-3 ${LEISE}`}>Hinweis · kostet {Math.round(PUZZLE_KARTE_ABZUG * 100)} % der Punkte dieser Runde</p>
          <button type="button" aria-pressed={karte} disabled={karte} onClick={() => setKarte(true)}
                  className="mt-1.5 rounded-lg border border-sbb-cloud bg-white px-3 py-2 text-sm font-medium disabled:opacity-60 dark:border-sbb-iron dark:bg-sbb-midnight">
            Karte {karte ? '✓' : <span className="text-sbb-red">−{Math.round(PUZZLE_KARTE_ABZUG * 100)} %</span>}
          </button>
          {karte && <PuzzleKarte runde={runde} lageVon={lageVon} name={name} loesung={false} />}
        </>
      )}
      {(phase === 'warten' || (phase === 'frage' && gesendet === frage)) && (
        <div className="mt-4">
          <p className="text-xl font-bold">Deine Reihenfolge ist abgegeben</p>
          <p className={`mt-1 ${LEISE}`}>Warte auf {spieler.filter((m) => !tipps[m.id]).map((m) => m.name).join(', ') || 'die Vermittlung'} …</p>
          {gastgeber && (
            <button type="button" onClick={() => void schicken('aufloesen', { frage })}
                    className="mt-4 rounded-lg border border-sbb-cloud px-4 py-2 font-medium dark:border-sbb-iron">Nicht länger warten und auflösen</button>
          )}
        </div>
      )}
      {phase === 'loesung' && (
        <>
          {meiner && <PuzzleWahl runde={runde} name={name} gewaehlt={meiner.slice(0, PUZZLE_HALTE)} setGewaehlt={() => {}} gewertet />}
          <PuzzleLoesung runde={runde} namen={namen} name={name} spieler={spieler.map((m) => ({ name: m.name, punkte: punkteVon(m.id, frage) }))} />
          {spieler.some((m) => mitKarte(tipps[m.id])) && <p className={`mt-1 ${LEISE}`}>Mit Karte {Math.round(PUZZLE_KARTE_ABZUG * 100)} % weniger: {spieler.filter((m) => mitKarte(tipps[m.id])).map((m) => m.name).join(', ')}.</p>}
          <button type="button" aria-expanded={loesungKarte} onClick={() => setLoesungKarte(!loesungKarte)}
                  className="mt-3 rounded-lg border border-sbb-cloud bg-white px-3 py-2 text-sm font-medium dark:border-sbb-iron dark:bg-sbb-midnight">
            {loesungKarte ? 'Karte ausblenden' : 'Karte der Fahrt einblenden'}
          </button>
          {loesungKarte && <PuzzleKarte runde={runde} lageVon={lageVon} name={name} loesung />}
          {gastgeber
            ? <button type="button" className={`mt-4 w-full md:w-auto ${ROT}`} onClick={() => void schicken('weiter', { frage })}>
                {frage + 1 >= runden.length ? 'Ergebnis' : 'Nächste Runde'}</button>
            : <p className={`mt-4 ${LEISE}`}>{gastName} geht weiter, sobald alle die Lösung gesehen haben.</p>}
        </>
      )}
      {phase === 'ende' && (
        <Rangliste spieler={spieler.map((m) => ({ name: m.name, punkte: summe(m.id) }))} hoechst={runden.length * PUZZLE_HALTE * PUZZLE_PUNKTE_JE_HALT}
                   nochmals={gastgeber ? () => void schicken('start', puzzleStart(vorrat, namen, stand.dabei)) : undefined}
                   schliessen={verlassen} warten={gastgeber ? undefined : `${gastName} kann eine neue Runde starten.`} />
      )}
      <Quelle v={vorrat} />
    </div>,
  )
}

/** die Hinweise in «Reisedauer» als Bits: Karte, Zwischenhalte, Massstab und Strecke; die beiden letzten erst nach der Karte, in beliebiger Folge */
const H_KARTE = 1, H_HALTE = 2, H_STRECKE = 4
const hinweisZahl = (h: number) => [H_KARTE, H_HALTE, H_STRECKE].filter((b) => h & b).length

/** 1 km in Einheiten der Karte: y ist die Breite in Grad, x die Länge mal LAENGE_ZU_BREITE, beide etwa 111,2 km je Einheit */
const KM = 1 / 111.2
/** runde Längen für den Massstab, gewählt; die längste, die höchstens ein Viertel der Breite des Ausschnitts misst */
const MASSSTAB_KM = [0.5, 1, 2, 5, 10, 20, 50, 100]

/** Punkte einer Linie zwischen zwei Kilometern, in Richtung von → bis */
function linieZwischen(stuecke: Stueck[], von: number, bis: number): Array<[number, number]> {
  const [a, b] = von < bis ? [von, bis] : [bis, von]
  const pkt: Array<[number, number, number]> = []
  for (const s of stuecke) s.km.forEach((k, i) => { if (k >= a && k <= b) pkt.push([k, s.x[i], s.y[i]]) })
  pkt.sort((p, q) => p[0] - q[0])
  if (von > bis) pkt.reverse()
  return pkt.map(([, x, y]) => [x, y])
}

/** der Verlauf eines Abschnitts von «von» nach «nach» (oder umgekehrt): auf den Linien der Karte, wo er sie kennt, sonst gerade */
export function abschnittVerlauf(e: StreckenAbschnitt, vorwaerts: boolean, linien: Map<number, Stueck[]>, netz: StreckenNetz): Array<[number, number]> {
  const ende = (k: string): Array<[number, number]> => { const l = netz.lagen[k]; return l ? [lage(l[0], l[1])] : [] }
  const teile = e.teile ?? []
  const pkt: Array<[number, number]> = []
  for (const t of vorwaerts ? teile : [...teile].reverse()) {
    const st = linien.get(t.linie)
    if (!st) continue
    pkt.push(...(vorwaerts ? linieZwischen(st, t.km_von, t.km_bis) : linieZwischen(st, t.km_bis, t.km_von)))
  }
  return pkt.length >= 2 ? pkt : [...ende(vorwaerts ? e.von : e.nach), ...ende(vorwaerts ? e.nach : e.von)]
}

/**
 * Hinweise in «Reisedauer» (Michael, 2026-11-18: «Ein Hinweis ist eine einfache Karte und zweiter Hinweis sind alle Zwischenhalte in der Karte»):
 * die Karte mit dem Netz und den beiden Bahnhöfen, dazu die Halte dazwischen laut Fahrplan; Lage der Bahnhöfe aus dem Index der App.
 * Seit 2026-11-22 dazu Massstab und Strecke (Michael: «bei der Karte einen Zusatzhinweis optional einblenden lassen: masstab wie viel ist ein
 * Kilometer lang? Und Strecke einblenden lassen als schwarze Linie»): je Paar aufeinanderfolgender Halte der kürzeste Weg im Netz der Seite
 * «Strecke» wie bei den Zügen der Virtuellen Schweiz (der Fahrplan nennt den Weg nicht), auf den Linien der Karte, ohne Verlauf gerade
 */
function DauerKarte({ runde, hinweise, lageVon, name }: {
  runde: DauerRunde; hinweise: number; lageVon: (u: number) => [number, number] | null; name: (u: number) => string
}) {
  const { daten, linien, fehler } = useKarte()
  const mitStrecke = !!(hinweise & H_STRECKE)
  const [netz, setNetz] = useState<StreckenNetz | null>(null)
  useEffect(() => { if (mitStrecke && !netz) streckenLaden().then(setNetz).catch(() => {}) }, [mitStrecke, netz])
  const nachbarn = useMemo(() => (netz ? nachbarnBauen(netz, new Set()) : null), [netz])
  const strecke = useMemo(() => {
    if (!mitStrecke || !netz || !nachbarn || !linien) return null
    const kuerzel = runde.f.h.slice(runde.von, runde.bis + 1).map(([u]) => netz.bahnhoefe[String(u)]).filter((k): k is string => !!k)
    const pkt: Array<[number, number]> = []
    for (let i = 1; i < kuerzel.length; i++) {
      const w = wegSuchen(nachbarn, kuerzel[i - 1], kuerzel[i])
      if (!w) continue
      w.abschnitte.forEach((e, k) => pkt.push(...abschnittVerlauf(e, e.von === w.punkte[k], linien, netz)))
    }
    return pkt.length >= 2 ? pkt : null
  }, [mitStrecke, netz, nachbarn, linien, runde])
  const inhalt = useMemo(() => {
    const idx = hinweise & H_HALTE ? Array.from({ length: runde.bis - runde.von + 1 }, (_, i) => runde.von + i) : [runde.von, runde.bis]
    const pkt = idx.flatMap((i) => {
      const u = runde.f.h[i][0], xy = lageVon(u)
      return xy ? [{ x: xy[0], y: xy[1], name: name(u), uic: u, ende: i === runde.von || i === runde.bis }] : []
    })
    if (!pkt.length) return null
    const xs = pkt.map((p) => p.x), ys = pkt.map((p) => p.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const box: Box = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: Math.max((x1 - x0) * 1.4, (y1 - y0) * 1.4 * 1.6, 0.15) }
    return { pkt, box }
  }, [runde, hinweise, lageVon, name])
  if (fehler) return <p className={`mt-3 ${LEISE}`}>Die Karte konnte nicht geladen werden.</p>
  if (!daten || !linien || !inhalt) return <KartenPlatz />
  return (
    <div className="mt-3">
      <Netzkarte daten={daten} linien={linien} start={inhalt.box} punkte={inhalt.pkt} titel="Karte zum Hinweis"
        zeichnen={(px, box, h) => {
          const km = [...MASSSTAB_KM].reverse().find((k) => k * KM <= box.w / 4) ?? MASSSTAB_KM[0]
          const x0 = box.cx - box.w / 2 + 12 * px, y0 = box.cy + h / 2 - 12 * px, x1 = x0 + km * KM
          return (
            <>
              {strecke && <path d={pfad(strecke)} fill="none" strokeWidth={3} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
                                strokeLinecap="round" className="stroke-sbb-black dark:stroke-sbb-white" />}
              {inhalt.pkt.filter((p) => p.ende).map((p) => (
                <circle key={p.uic} cx={p.x} cy={p.y} r={8.5 * px} className="fill-sbb-red" />
              ))}
              {mitStrecke && (
                <g className="fill-sbb-black stroke-sbb-black dark:fill-sbb-white dark:stroke-sbb-white">
                  <rect x={x0 - 4 * px} y={y0 - 20 * px} width={x1 - x0 + 8 * px} height={26 * px} rx={4 * px}
                        className="fill-white/85 stroke-none dark:fill-sbb-midnight/85" />
                  <path d={`M${x0},${y0 - 5 * px}V${y0}H${x1}V${y0 - 5 * px}`} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                  <text x={(x0 + x1) / 2} y={y0 - 7 * px} fontSize={11 * px} textAnchor="middle" className="stroke-none font-bold">
                    {km.toLocaleString('de-CH')} km
                  </text>
                </g>
              )}
            </>
          )
        }}
        beschriftung={<>Rot umrandet: die beiden Bahnhöfe der Frage{hinweise & H_HALTE ? ', Ringe: die Halte dazwischen laut Fahrplan (nur Bahnhöfe, die Taktland kennt)' : ''}, jeweils dort,
          wo der Index der App ihre Lage angibt. Grau das Streckennetz.{mitStrecke ? <> Schwarz die Strecke: von Halt zu Halt der kürzeste Weg im
          Netz der App, der Fahrplan nennt den Weg nicht; wo die Karte den Verlauf nicht kennt, gerade. Unten links der Massstab.</> : null}</>} />
      {mitStrecke && !strecke && <p className={`mt-1 ${LEISE}`}>{netz ? 'Die Strecke liess sich im Netz nicht finden.' : 'Strecke wird geladen …'}</p>}
    </div>
  )
}

/**
 * «Reisedauer» (Michael, 2026-11-14): wie viele Minuten braucht ein Zug laut Fahrplan von der Abfahrt in A bis zur
 * Ankunft in B? Der Regler geht von 0 bis 180 Minuten; 100 Punkte genau getroffen, je Minute daneben weniger, keine ab 2 · toleranz() + 1 Minuten.
 */
export function Fahrzeit({ index }: { index: BahnhofIndex | null }) {
  const { vorrat, fehler, namen } = useVorrat(index)
  const [nr, setNr] = useState(-1)
  const [runde, setRunde] = useState<DauerRunde | null>(null)
  const [tipp, setTipp] = useState(0)
  const [punkte, setPunkte] = useState<number[]>([])
  const [linien, setLinien] = useState<Set<string>>(new Set())
  const [neu, setNeu] = useState(false)
  const [hinweise, setHinweise] = useState(0)
  const name = useCallback((u: number) => namen.get(u) ?? String(u), [namen])
  const lagen = useMemo(() => new Map((index?.bahnhoefe ?? []).filter((b) => b.lat !== null && b.lon !== null)
    .map((b) => [b.uic, lage(b.lat!, b.lon!)] as const)), [index])
  const lageVon = useCallback((u: number) => lagen.get(u) ?? null, [lagen])
  const ziehen = (schon: Set<string>) => {
    if (!vorrat) return
    const r = dauerZiehen(vorrat, (u) => namen.has(u), schon)
    setRunde(r); setTipp(0); setHinweise(0)
    if (r) setLinien(new Set([...schon, `${r.f.g}|${r.f.l}`]))
  }
  // ohne Knopf «Spielen»: sobald Fahrplan und Bahnhöfe da sind, gleich die erste Runde mit dem Zifferblatt (Michael, 2026-12-01: «Und beim Spiel
  // «Reisedauer» soll nicht zuerst ein Button «Spielen» kommen, es soll direkt zur kurzen Anleitung … kommen und das Zifferblatt erscheinen»)
  useEffect(() => {
    if (vorrat && index && nr < 0) { setNr(0); setPunkte([]); setNeu(false); ziehen(new Set()) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vorrat, index, nr])
  const gewertet = punkte.length > nr && nr >= 0
  const summe = punkte.reduce((a, b) => a + b, 0)
  // jede neue Runde beginnt oben bei «Runde … von 5» (Michael, 2026-12-03: «Bei jeder neuen Runde im Reisedauer auf diese Höhe springen ok?»)
  const rundeRef = useRef<HTMLParagraphElement | null>(null)
  useEffect(() => {
    if (nr > 0 && nr < RUNDEN) rundeRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [nr])

  return (
    <div className="px-4 pb-6">
      <Kopf titel="Reisedauer" best={bestwert('dauer')}
            text="Wie viele Minuten braucht der Zug laut Fahrplan von der Abfahrt im einen Bahnhof bis zur Ankunft im anderen? Dreh den Zeiger auf dem Zifferblatt. Fünf Runden, je bis 100 Punkte." />
      {fehler && <div className="mt-4"><Ladefehler was="Der Fahrplan für das Spiel konnte nicht geladen werden." fehler={fehler} /></div>}
      {!fehler && !vorrat && <p className={`mt-4 ${LEISE}`}>Wird geladen …</p>}
      {vorrat && nr >= 0 && nr < RUNDEN && !runde && <p className="mt-4">Es liess sich keine passende Fahrt finden.</p>}
      {vorrat && nr >= 0 && nr < RUNDEN && runde && (
        <div className="mt-5">
          <p ref={rundeRef} className={`scroll-mt-3 ${LEISE}`}>Runde {nr + 1} von {RUNDEN} · {summe} Punkte</p>
          <Bezeichnung f={runde.f} titel={`${zugTitel(runde.f)} von ${name(runde.f.h[runde.von][0])} nach ${name(runde.f.h[runde.bis][0])}`}
                       ziel={runde.f.z !== name(runde.f.h[runde.bis][0]) ? runde.f.z : undefined} />
          <p className={`mt-3 ${LEISE}`}>Hinweise · jeder kostet {Math.round(DAUER_HINWEIS_ABZUG * 100)} % der Punkte dieser Runde</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { n: H_KARTE, text: 'Karte', geht: true },
              { n: H_HALTE, ...(mitZwischenhalt(runde.f, runde.von, runde.bis, (u) => namen.has(u))
                ? { text: 'Zwischenhalte', geht: !!(hinweise & H_KARTE) } : { text: 'Keine Zwischenhalte', geht: false, keine: true }) },
              { n: H_STRECKE, text: 'Massstab und Strecke', geht: !!(hinweise & H_KARTE) },
            ].map((h) => {
              const an = !!(hinweise & h.n)
              return (
                <button key={h.n} type="button" aria-pressed={an} disabled={an || !h.geht || gewertet} onClick={() => setHinweise(hinweise | h.n)}
                        className={`rounded-lg px-2.5 py-1.5 text-sm font-medium disabled:cursor-default ${an
                          ? 'bg-sbb-anthracite text-white dark:bg-sbb-white dark:text-sbb-black'
                          : `kachel kachel-link ${h.geht && !gewertet ? '' : 'opacity-40'}`}`}>
                  {h.text} {an ? '✓' : 'keine' in h ? null : <span className="text-sbb-red">−{Math.round(DAUER_HINWEIS_ABZUG * 100)} %</span>}
                </button>
              )
            })}
          </div>
          {hinweise > 0 && <DauerKarte runde={runde} hinweise={hinweise} lageVon={lageVon} name={name} />}
          <Zifferblatt wert={tipp} setWert={setTipp} gesperrt={gewertet} echt={gewertet ? runde.min : null}
                       halte={gewertet ? runde.f.h.slice(runde.von + 1, runde.bis).flatMap(([u, an, ab]) => {
                         const t = an ?? ab, t0 = runde.f.h[runde.von][2]
                         return t !== null && t0 !== null ? [{ min: t - t0, name: name(u) }] : []
                       }) : []} />
          {!gewertet && (
            <button type="button" className={`mt-4 w-full md:w-auto ${ROT}`} onClick={() => {
              const p = Math.round(dauerPunkte(runde.min, tipp) * (1 - DAUER_HINWEIS_ABZUG * hinweisZahl(hinweise)))
              antwortTon(p >= 50 ? 'richtig' : 'falsch')
              setPunkte([...punkte, p])
            }}>Prüfen</button>
          )}
          {gewertet && (
            <>
              <p className="mt-4 font-bold">
                {punkte[nr]} Punkte · laut Fahrplan {dauerText(runde.min)}: ab {name(runde.f.h[runde.von][0])} {uhr(runde.f.h[runde.von][2])},
                an {name(runde.f.h[runde.bis][0])} {uhr(runde.f.h[runde.bis][1])}
              </p>
              <p className={LEISE}>100 Punkte genau getroffen, nahe daran nur wenig weniger, keine mehr ab {2 * toleranz(runde.min) + 1} Minuten daneben{hinweise
                ? `; ${hinweisZahl(hinweise)} ${hinweisZahl(hinweise) === 1 ? 'Hinweis' : 'Hinweise'}, −${Math.round(DAUER_HINWEIS_ABZUG * 100 * hinweisZahl(hinweise))} %` : ''}.</p>
              <p className={`mt-2 ${LEISE}`}>Alle Halte dieser Fahrt laut Fahrplan:</p>
              <HalteListe f={runde.f} namen={namen} hervor={new Set([runde.von, runde.bis])} />
              <button type="button" className={`mt-4 w-full md:w-auto ${ROT}`} onClick={() => {
                if (nr + 1 >= RUNDEN) { setNeu(bestwertFesthalten('dauer', summe)); partieMerken('dauer', summe, RUNDEN * 100); setNr(RUNDEN); return }
                setNr(nr + 1); ziehen(linien)
              }}>{nr + 1 >= RUNDEN ? 'Ergebnis' : 'Nächste Runde'}</button>
            </>
          )}
        </div>
      )}
      {vorrat && nr >= RUNDEN && (
        <Ende summe={summe} hoechst={RUNDEN * 100} neu={neu} nochmals={() => { setNr(0); setPunkte([]); setNeu(false); ziehen(new Set()) }} spiel="dauer" />
      )}
      {vorrat && nr < RUNDEN && <SpielVerlauf spiel="dauer" zugeklappt />}
      {vorrat && <Quelle v={vorrat} />}
    </div>
  )
}

/**
 * Zifferblatt statt Regler (Michael, 2026-11-29: «wäre toll wenn man die Dauer mit einem Zifferblatt schätzen könnte. Bei über 60min wird das
 * ästhetisch ansprechend dargestellt»): ein Zeiger über 60 Minuten, Drehen im Kreis zählt weiter, bis REGLER_BIS_MIN; jede volle Stunde ein
 * Ring innen, der laufende Bogen aussen in Karmin; in der Mitte «1 h 13 Min.». Nach dem Prüfen der Fahrplan als grüner Zeiger. Gestalt gewählt.
 */
/** Dauer einheitlich (Michael, 2026-11-29: «Alles in Minuten oder dann überall mit h und dahinter Min»): «45 Min.», «1 h 28 Min.» */
export const dauerText = (m: number) => (m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} Min.`)

/** Radius der Halte in der ersten, zweiten und dritten Stunde (gewählt): je Stunde ein Ring weiter innen */
const RUNDE_R = [100, 66, 40]

function Zifferblatt({ wert, setWert, gesperrt, echt, halte = [] }: {
  wert: number; setWert: (n: number) => void; gesperrt: boolean; echt: number | null
  /** nach dem Prüfen: die Halte dazwischen, Minuten nach der Abfahrt laut Fahrplan (Michael, 2026-11-29: «Bei der Auflösung die Halte klein in der Uhr einblenden») */
  halte?: Array<{ min: number; name: string }>
}) {
  const ref = useRef<SVGSVGElement | null>(null)
  const zieht = useRef(false)
  const C = 120, R = 100
  const winkel = (m: number) => ((m % 60) / 60) * 2 * Math.PI
  const punkt = (m: number, r: number): [number, number] => [C + r * Math.sin(winkel(m)), C - r * Math.cos(winkel(m))]
  const setzen = (e: { clientX: number; clientY: number }, ziehen = false) => {
    const b = ref.current?.getBoundingClientRect()
    if (!b) return
    const x = (e.clientX - b.left) / b.width * 240 - C, y = (e.clientY - b.top) / b.height * 240 - C
    let a = Math.atan2(x, -y); if (a < 0) a += 2 * Math.PI
    const imKreis = Math.round(a / (2 * Math.PI) * 60) % 60
    // die Runde, die dem jetzigen Wert am nächsten liegt: so zählt Weiterdrehen über 60 hinaus
    let best = wert, abst = Infinity
    for (let h = 0; h <= REGLER_BIS_MIN / 60; h++) {
      const m = h * 60 + imKreis
      if (m > REGLER_BIS_MIN) continue
      if (Math.abs(m - wert) < abst) { abst = Math.abs(m - wert); best = m }
    }
    // beim Ziehen kein Sprung über den halben Kreis (sonst sprang es von 0 rückwärts auf 59)
    if (best !== wert && (!ziehen || abst <= 30)) setWert(best)
  }
  const taste = (e: React.KeyboardEvent) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]
    if (d === undefined || gesperrt) return
    e.preventDefault(); setWert(Math.max(0, Math.min(REGLER_BIS_MIN, wert + d)))
  }
  const stunden = Math.floor(wert / 60), rest = wert % 60
  const bogen = (m: number, r: number) => {
    if (m <= 0) return ''
    if (m >= 60) return `M${C} ${C - r}A${r} ${r} 0 1 1 ${C - 0.01} ${C - r}`
    const [x, y] = punkt(m, r)
    return `M${C} ${C - r}A${r} ${r} 0 ${m > 30 ? 1 : 0} 1 ${x} ${y}`
  }
  const [zx, zy] = punkt(wert, R - 18)
  const ex = echt !== null ? punkt(echt, R - 18) : null
  return (
    <div className="mx-auto mt-4 max-w-[19rem]">
      <svg ref={ref} viewBox="0 0 240 240" role="slider" tabIndex={gesperrt ? -1 : 0} aria-label="Reisedauer in Minuten"
           aria-valuemin={0} aria-valuemax={REGLER_BIS_MIN} aria-valuenow={wert} aria-valuetext={dauerText(wert)} onKeyDown={taste}
           onPointerDown={(e) => { if (gesperrt) return; zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); setzen(e) }}
           onPointerMove={(e) => { if (zieht.current) setzen(e, true) }} onPointerUp={() => { zieht.current = false }} onPointerCancel={() => { zieht.current = false }}
           className={`w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-sbb-red rounded-full ${gesperrt ? '' : 'cursor-pointer touch-none'}`}>
        <circle cx={C} cy={C} r={R + 14} className="fill-sbb-milk dark:fill-sbb-charcoal" />
        {/* volle Stunden als Ringe innen */}
        {echt === null && Array.from({ length: stunden }, (_, h) => (
          <circle key={h} cx={C} cy={C} r={R - 30 - h * 8} fill="none" strokeWidth="5" className="stroke-sbb-red" opacity={0.35 + 0.25 * h} />
        ))}
        {/* die laufende Stunde aussen */}
        <circle cx={C} cy={C} r={R} fill="none" strokeWidth="8" className="stroke-sbb-cloud dark:stroke-sbb-iron" />
        <path d={bogen(rest, R)} fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-sbb-red" />
        {Array.from({ length: 60 }, (_, m) => {
          const [x1, y1] = punkt(m, R - (m % 5 === 0 ? 12 : 8)), [x2, y2] = punkt(m, R - 4)
          return <line key={m} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={m % 5 === 0 ? 2 : 1} className="stroke-sbb-metal dark:stroke-sbb-storm" />
        })}
        {[0, 15, 30, 45].map((m) => { const [x, y] = punkt(m, R - 21); return <text key={m} x={x} y={y + 4} fontSize="11" textAnchor="middle" className="fill-sbb-metal dark:fill-sbb-storm">{m}</text> })}
        {/* die Lösung als grüne, halb durchsichtige Fläche von 0 bis zum Fahrplan, je volle Stunde eine ganze Scheibe darunter
            (Michael, 2026-11-29: «Lösung muss der Anteil grün etwas transparent aufgefüllt werden») */}
        {echt !== null && Array.from({ length: Math.floor(echt / 60) }, (_, h) => <circle key={h} cx={C} cy={C} r={R - 4} fill="#2e7d32" opacity="0.22" />)}
        {echt !== null && echt % 60 > 0 && (() => {
          const [x, y] = punkt(echt, R - 4)
          return <path d={`M${C} ${C}L${C} ${C - R + 4}A${R - 4} ${R - 4} 0 ${echt % 60 > 30 ? 1 : 0} 1 ${x} ${y}Z`} fill="#2e7d32" opacity="0.3" />
        })()}
        {ex && <line x1={C} y1={C} x2={ex[0]} y2={ex[1]} strokeWidth="4" strokeLinecap="round" stroke="#2e7d32" />}
        {/* die Halte je Stunde auf einem eigenen Ring, mit Nummer; die Namen in der Liste darunter (Michael, 2026-11-29: «Ist klar in welcher der
            Umdrehung die Zwischenhalte liegen? Ich denke leider nicht») */}
        {[1, 2].filter((h) => halte.some((x) => Math.min(2, Math.floor(x.min / 60)) === h)).map((h) => (
          <g key={h}>
            <circle cx={C} cy={C} r={RUNDE_R[h]} fill="none" stroke="#2e7d32" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x={C} y={C - RUNDE_R[h] - 4} fontSize="8" fontWeight="bold" textAnchor="middle" fill="#2e7d32">{h + 1}. Stunde</text>
          </g>
        ))}
        {halte.map((h, i) => {
          const [x, y] = punkt(h.min, RUNDE_R[Math.min(2, Math.floor(h.min / 60))])
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="6" fill="#2e7d32" stroke="white" strokeWidth="1.2" />
              <text x={x} y={y + 0.4} fontSize="7" fontWeight="bold" textAnchor="middle" dominantBaseline="middle" fill="white">{i + 1}</text>
            </g>
          )
        })}
        <line x1={C} y1={C} x2={zx} y2={zy} strokeWidth="4" strokeLinecap="round" className="stroke-sbb-charcoal dark:stroke-sbb-white" />
        <circle cx={zx} cy={zy} r="9" className="fill-sbb-red" />
        <circle cx={C} cy={C} r="5" className="fill-sbb-charcoal dark:fill-sbb-white" />
        <text x={C} y={C + 26} fontSize={wert < 60 ? 22 : 18} fontWeight="bold" textAnchor="middle" className="fill-sbb-black tabular-nums dark:fill-sbb-white">
          {dauerText(wert)}
        </text>
      </svg>
      {!gesperrt && (
        <div className="mt-2 flex items-center justify-center gap-3">
          <button type="button" aria-label="Eine Minute weniger" onClick={() => setWert(Math.max(0, wert - 1))}
                  className="size-11 rounded-full border border-sbb-cloud bg-white text-xl font-bold dark:border-sbb-iron dark:bg-sbb-midnight">−</button>
          <span className="text-sm text-sbb-metal dark:text-sbb-storm">Zeiger drehen, auch mehrmals rundum</span>
          <button type="button" aria-label="Eine Minute mehr" onClick={() => setWert(Math.min(REGLER_BIS_MIN, wert + 1))}
                  className="size-11 rounded-full border border-sbb-cloud bg-white text-xl font-bold dark:border-sbb-iron dark:bg-sbb-midnight">+</button>
        </div>
      )}
      {echt !== null && <p className="mt-1 text-center text-sm text-sbb-metal dark:text-sbb-storm">Grün der Fahrplan: {dauerText(echt)}</p>}
      {halte.length > 0 && (
        <ol className="mt-2 grid gap-1 text-sm">
          {halte.map((h, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="flex size-5 flex-none items-center justify-center rounded-full bg-[#2e7d32] text-xs font-bold text-white">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{h.name}</span>
              <span className="tabular-nums text-sbb-metal dark:text-sbb-storm">{dauerText(h.min)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

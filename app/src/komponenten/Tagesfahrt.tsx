/**
 * «Tagesfahrt» (Michael, 2026-11-29): das Tagesspiel mit vier Halten. Oben das Band der Fahrt mit dem Zug, darunter der
 * Halt, an dem er steht. Logik, Zufall und Speicher in src/tagesfahrt.ts; die Halte in TagesfahrtWortzug.tsx und
 * TagesfahrtHalte.tsx.
 */
import murmeliSeite from '../assets/gleisbau/zug/seite_lok_murmeli.webp'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { abfahrtsPfiff } from '../audio'
import {
  type Aufgaben, aufgabenZiehen, datumText, GESAMT, HALT_NAMEN, HALTE, heute, lesen, type Laufend, neuLaufend, probeLesen, probeNeu, schreiben, serie,
  RICHTUNG_TEXT, type Speicher, summe, tagesfahrtLaden, teilenText, type TfVorrat, punktFarbe, wochentag,
} from '../tagesfahrt'
import type { BahnhofIndex } from '../typen'
import { ereignisZaehlen, nichtGezaehlt } from '../zaehlen'
import { Ladefehler } from './Ladefehler'
import { Wortzug } from './TagesfahrtWortzug'
import { HoehenHalt, KompassHalt, StreckenHalt, ZoomHalt } from './TagesfahrtHalte'
import { Zurueck } from './Zurueck'
import { Verlauf } from './TagesfahrtVerlauf'

export const ROT = 'min-h-12 rounded-lg bg-sbb-red px-6 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40'
export const WEISS = 'min-h-12 rounded-lg border border-sbb-cloud bg-white px-4 font-medium text-sbb-black hover:border-sbb-black disabled:opacity-40 ' +
  'dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white dark:hover:border-sbb-white'
export const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'

/** wünscht das Gerät weniger Bewegung, springen Zug und Wagen statt zu fahren */
export const wenigBewegung = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

/** Fahrtzeit des Zugs im Band von Halt zu Halt (gewählt) */
const BAND_FAHRT_MS = 1600

/**
 * Das Band der Fahrt oben: eine Linie mit den vier Halten und dem Ziel, der rote Zug steht am jetzigen Halt und fährt
 * nach jedem gelösten Halt zum nächsten. Über jedem gelösten Halt seine Punkte.
 */
function Fahrtband({ halt, punkte }: { halt: number; punkte: Array<number | null> }) {
  // fünf Halte seit 2026-12-03 (vorher vier mit 84 Schritt)
  const B = 350, x0 = 26, schritt = 62
  const xHalt = (i: number) => x0 + i * schritt
  const xZiel = B - 14
  // am Ziel hält der Zug kurz vor dem Strich, sonst ragte er über den Rand (seit 2026-11-29)
  const zugX = halt < HALTE ? xHalt(halt) : xZiel - 21
  const weich = wenigBewegung() ? undefined : `transform ${BAND_FAHRT_MS}ms cubic-bezier(.45,0,.3,1)`
  return (
    <svg viewBox={`0 -4 ${B} 78`} className="mt-4 w-full max-w-xl" role="img"
         aria-label={`Fahrt mit vier Halten: ${halt < HALTE ? `der Zug steht am Halt ${halt + 1}, ${HALT_NAMEN[halt]}` : 'der Zug ist am Ziel'}`}>
      {/* seit 2026-12-05 im Karmin der Marke (seit 2026-12-06 wie die App, Michael: «das Logo auch im richtigen Rot wie der Rest im App»), die Halte als Ringe wie dort (Michael: «Bitte bei diese Halten auch einen Kreis wie die im Logo machen. Auch
          gleiche Farbe. Die horizontale Linie auch»); was noch kommt, blasser */}
      <line x1={x0} x2={xZiel} y1="40" y2="40" strokeWidth="3" strokeOpacity={0.3} className="stroke-sbb-red" />
      {/* das gefahrene Stück voll, als Strich, der mit dem Zug wächst */}
      <line x1={x0} x2={xZiel} y1="40" y2="40" strokeWidth="3" className="stroke-sbb-red"
            strokeDasharray={xZiel - x0} strokeDashoffset={halt < HALTE ? xZiel - zugX : 0} style={{ transition: weich?.replace('transform', 'stroke-dashoffset') }} />
      {HALT_NAMEN.map((n, i) => (
        <g key={n}>
          <circle cx={xHalt(i)} cy="40" r="6.5" strokeWidth="2.6" className="fill-white stroke-sbb-red dark:fill-sbb-midnight" />
          <text x={xHalt(i)} y="66" fontSize="11" textAnchor="middle" className={`${i === halt ? 'font-bold' : ''} fill-sbb-black dark:fill-sbb-white`}>{n}</text>
          {punkte[i] !== null && (
            // nur die Zahl, ohne Punkt davor (Michael, 2026-11-30: «Ohne das Zeichen links neben der Punktzahl»)
            <text x={xHalt(i)} y="10" fontSize="11" textAnchor="middle" className="fill-sbb-metal dark:fill-sbb-storm">{punkte[i]}</text>
          )}
        </g>
      ))}
      <path d={`M${xZiel} 31V49`} strokeWidth="3" className="stroke-sbb-charcoal dark:stroke-sbb-white" />
      {/* am Ziel ist die Linie ganz gefahren, auch das Stück vor dem Strich, wo der Zug hält, und «Ziel» steht fett (seit 2026-12-06, Michael: «Fällt dir was auf?») */}
      <text x={xZiel} y="66" fontSize="11" textAnchor="end" className={halt < HALTE ? 'fill-sbb-metal dark:fill-sbb-storm' : 'font-bold fill-sbb-black dark:fill-sbb-white'}>Ziel</text>
      {/* der Zug: der Adler aus dem Gleisbau (seit 2026-11-29, Michael: «Nimm den Adler für den Zug. So ist es einheitlicher»); seit 2026-12-05 das Murmeli als Bild */}
      <g style={{ transform: `translate(${zugX - 18}px, 15px) scale(0.6)`, transition: weich }}><Murmeli /></g>
    </svg>
  )
}

/**
 * die Lok der Tagesfahrt: das Murmeli aus dem Gleisbau als Bild von der Seite, nach rechts, in 60 × 24 wie FahrzeugBild (seit 2026-12-05, Michael: «Bitte auch
 * in solchen Fällen die neuen Züge nehmen. Hier bitte Murmeli»; vorher der gezeichnete Adler); das Bild schaut nach links und wird gespiegelt
 */
export function Murmeli() {
  return <image href={murmeliSeite} x={-55} y={-1} width={50} height={24.4} preserveAspectRatio="xMidYMax meet" transform="scale(-1 1)" />
}

/** der Punkt für das Ergebnis eines Halts */
function Punkt({ p }: { p: number }) {
  return (
    <span aria-hidden="true" className="inline-block size-3.5 flex-none rounded-full"
          style={{ background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,.6), rgba(255,255,255,0) 45%, rgba(0,0,0,.28) 100%), ${punktFarbe(p)}`,
                   boxShadow: '0 1px 1.5px rgba(0,0,0,.25)' }} />
  )
}

/** «Weiter zum nächsten Halt» und das Ergebnis eines Halts */
export function HaltErgebnis({ punkte, text, weiter, letzter, children }: {
  punkte: number; text: React.ReactNode; weiter: () => void; letzter: boolean; children?: React.ReactNode
}) {
  return (
    <div className="mt-5 rounded-lg bg-sbb-milk p-4 dark:bg-sbb-charcoal" aria-live="polite">
      <p className="flex items-center gap-2 text-lg font-bold"><Punkt p={punkte} /> {punkte} Punkte</p>
      <p className="mt-1">{text}</p>
      {children}
      <button type="button" onClick={weiter} className={`mt-4 ${ROT}`}>{letzter ? 'Zum Ziel' : 'Weiter zum nächsten Halt'}</button>
    </div>
  )
}

export function Tagesfahrt({ index }: { index: BahnhofIndex | null }) {
  const [vorrat, setVorrat] = useState<TfVorrat | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  useEffect(() => { tagesfahrtLaden().then(setVorrat).catch((e: Error) => setFehler(e.message)) }, [])
  // der Tag beim Öffnen; wer über Mitternacht spielt, spielt die Fahrt von gestern fertig
  const tag = useMemo(() => heute(), [])
  const lageVon = useMemo(() => {
    const m = new Map<number, [number, number]>()
    for (const b of index?.bahnhoefe ?? []) if (b.lat !== null && b.lon !== null) m.set(b.uic, [b.lat, b.lon])
    return (u: number) => m.get(u) ?? null
  }, [index])
  const [probe, setProbe] = useState(() => (nichtGezaehlt() ? probeLesen(tag) : 0))
  const auf = useMemo(() => (vorrat && index ? aufgabenZiehen(vorrat, tag, lageVon, probe) : null), [vorrat, index, tag, lageVon, probe])
  const [speicher, setSpeicher] = useState<Speicher>(() => lesen())

  const laufendAus = useCallback((s: Speicher, a: Aufgaben): Laufend => {
    const l = s.laufend
    // Stände von vor dem Kompass (vier Halte): die Punkte um den fünften Halt ergänzen, wer fertig war, steht am Kompass
    const auffuellen = (p: Array<number | null>) => [...p, ...Array(Math.max(0, HALTE - p.length)).fill(null)]
    if (l && l.tag === tag && l.wort.plaetze.length === a.wagen.length) {
      if (l.punkte.length >= HALTE && l.kompass) return l
      const punkte = auffuellen(l.punkte)
      return { ...l, punkte, kompass: l.kompass ?? { reihe: [], fertig: false }, halt: Math.min(l.halt, punkte.findIndex((p) => p === null) < 0 ? HALTE : l.halt) }
    }
    const fertig = s.tage[tag]
    if (fertig) {
      const punkte = auffuellen(fertig)
      const offen = punkte.findIndex((p) => p === null)
      return { ...neuLaufend(tag, a.wagen.length), halt: offen < 0 ? HALTE : offen, punkte }
    }
    return neuLaufend(tag, a.wagen.length)
  }, [tag])

  const aendern = useCallback((f: (l: Laufend) => Laufend) => {
    if (!auf) return
    setSpeicher((alt) => {
      const l = f(laufendAus(alt, auf))
      let tage = alt.tage
      if ((!tage[tag] || tage[tag].length < HALTE) && l.punkte.every((p) => p !== null)) {
        tage = { ...tage, [tag]: l.punkte as number[] }
        ereignisZaehlen('tagesfahrt-ziel')
      }
      const neu = { laufend: l, tage }
      schreiben(neu)
      return neu
    })
  }, [auf, laufendAus, tag])

  if (fehler) return <div className="px-4 py-6"><Ladefehler was="Die Tagesfahrt konnte nicht geladen werden." fehler={fehler} /></div>
  if (!vorrat || !index) return <div className="px-4 py-6"><p className={LEISE}>Die Fahrt wird geladen …</p></div>
  if (!auf) {
    return (
      <div className="px-4 py-6">
        <Kopf tag={tag} />
        <p className="mt-4">Für heute liess sich aus den Daten keine Fahrt zusammenstellen.</p>
      </div>
    )
  }
  const lauf = laufendAus(speicher, auf)
  const loesen = (i: number) => (p: number, mehr?: (l: Laufend) => Laufend) =>
    aendern((l) => { const n = mehr ? mehr(l) : l; const punkte = [...n.punkte]; punkte[i] = p; return { ...n, punkte } })
  const weiter = () => {
    abfahrtsPfiff(1)
    aendern((l) => ({ ...l, halt: Math.min(HALTE, l.halt + 1) }))
    window.scrollTo({ top: 0, behavior: wenigBewegung() ? 'auto' : 'smooth' })
  }
  const letzter = lauf.halt === HALTE - 1
  const neuWuerfeln = () => { setProbe(probeNeu(tag)); setSpeicher(lesen()); window.scrollTo({ top: 0 }) }
  return (
    <div className="px-4 py-6">
      <Kopf tag={tag} kurz={lauf.halt > 0 || lauf.punkte[0] !== null || lauf.wort.plaetze.some((k) => k >= 0)} />
      <Fahrtband halt={lauf.halt} punkte={lauf.punkte} />
      <div className="mt-2" key={probe}>
        {lauf.halt === 0 && (
          <Wortzug key={`w${tag}`} auf={auf} zustand={lauf.wort} punkte={lauf.punkte[0]} letzter={false} weiter={weiter}
                   setZustand={(w) => aendern((l) => ({ ...l, wort: w }))}
                   loesen={(p, w) => loesen(0)(p, (l) => ({ ...l, wort: w }))} />
        )}
        {lauf.halt === 1 && (
          <HoehenHalt auf={auf} vorrat={vorrat} tipp={lauf.hoehe.tipp} punkte={lauf.punkte[1]} weiter={weiter} letzter={false}
                      loesen={(p, tipp) => loesen(1)(p, (l) => ({ ...l, hoehe: { tipp } }))} />
        )}
        {lauf.halt === 2 && (
          <ZoomHalt auf={auf} lageVon={lageVon} zustand={lauf.zoom} punkte={lauf.punkte[2]} weiter={weiter} letzter={false}
                    falschTippen={(u) => aendern((l) => ({ ...l, zoom: { ...l.zoom, falsch: [...l.zoom.falsch, u] } }))}
                    loesen={(p) => loesen(2)(p, (l) => ({ ...l, zoom: { ...l.zoom, fertig: true } }))} />
        )}
        {lauf.halt === 3 && (
          <StreckenHalt auf={auf} vorrat={vorrat} lageVon={lageVon} zustand={lauf.strecke} punkte={lauf.punkte[3]} weiter={weiter} letzter={letzter}
                        falschTippen={(nr) => aendern((l) => ({ ...l, strecke: { ...l.strecke, falsch: [...l.strecke.falsch, nr] } }))}
                        loesen={(p) => loesen(3)(p, (l) => ({ ...l, strecke: { ...l.strecke, fertig: true } }))} />
        )}
        {lauf.halt === 4 && (
          <KompassHalt auf={auf} lageVon={lageVon} zustand={lauf.kompass ?? { reihe: [], fertig: false }} punkte={lauf.punkte[4]} weiter={weiter} letzter={letzter}
                       setReihe={(reihe) => aendern((l) => ({ ...l, kompass: { reihe, fertig: false } }))}
                       loesen={(p) => loesen(4)(p, (l) => ({ ...l, kompass: { reihe: l.kompass?.reihe ?? [], fertig: true } }))} />
        )}
        {lauf.halt >= HALTE && <Ende auf={auf} punkte={lauf.punkte.map((p) => p ?? 0)} tage={speicher.tage} tag={tag} aufgegeben={lauf.wort.aufgegeben} neu={nichtGezaehlt() ? neuWuerfeln : undefined} />}
      </div>
      {/* unterwegs der eigene Verlauf zugeklappt, damit er die Rätsel nicht verdrängt */}
      {lauf.halt < HALTE && Object.keys(speicher.tage).length > 0 && (
        <details className="klapp mt-10">
          <summary className="inline-flex min-h-8 cursor-pointer items-center font-medium underline underline-offset-2">Deine bisherigen Tagesfahrten</summary>
          <Verlauf tage={speicher.tage} tag={tag} />
        </details>
      )}
      {nichtGezaehlt() && lauf.halt < HALTE && (
        <button type="button" className={`mt-8 ${WEISS}`} onClick={neuWuerfeln}>
          Neue Probefahrt mit anderen Bahnhöfen (nur auf deinen Geräten)
        </button>
      )}
      <p className={`mt-8 ${LEISE}`}>
        Daten: Bahnhöfe, Kantone und Höhen aus den Stammdaten, Ein- und Aussteigende von data.sbb.ch; Linien, Tunnel und Brücken der SBB
        mit ihrem Kilometer; Lage der Bahnhöfe aus dem Index der App. Stand des Vorrats: {datumText(vorrat.gebaut)}.
      </p>
    </div>
  )
}

/** der Satz zum Spiel nur vor dem ersten Halt, danach nur das Datum (seit 2026-11-29: er schob die Rätsel nach unten) */
function Kopf({ tag, kurz = false }: { tag: string; kurz?: boolean }) {
  return (
    <>
      <Zurueck onClick={() => { window.location.hash = '#/' }} text="Startseite" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Tagesfahrt am {wochentag(tag)}</h1>
      {!kurz && (
        <p className="mt-1 leading-relaxed">
          Jeden Tag eine neue Fahrt über fünf Halte, für alle dieselbe. An jedem Halt ein Rätsel, je bis 100 Punkte.
        </p>
      )}
    </>
  )
}

/** Teilen: auf dem Handy das Menü des Geräts, sonst in die Zwischenablage; nur die Zeichen und die Punkte, keine Lösungen */
function TeilenKnopf({ text }: { text: string }) {
  const [kopiert, setKopiert] = useState(false)
  const teilen = async () => {
    const handy = (() => { try { return window.matchMedia('(pointer: coarse)').matches } catch { return false } })()
    if (handy && 'share' in navigator) {
      try { await navigator.share({ text }); return } catch (e) { if ((e as DOMException).name === 'AbortError') return }
    }
    try {
      await navigator.clipboard.writeText(text)
      setKopiert(true)
      window.setTimeout(() => setKopiert(false), 3000)
    } catch {
      window.prompt('Zum Kopieren', text)
    }
  }
  return <button type="button" onClick={() => void teilen()} className={ROT}>{kopiert ? 'Kopiert' : 'Teilen'}</button>
}

function Ende({ auf, punkte, tage, tag, aufgegeben, neu }: { auf: Aufgaben; punkte: number[]; tage: Record<string, number[]>; tag: string; aufgegeben: boolean; neu?: () => void }) {
  const gesamt = summe(punkte)
  const tageInFolge = serie(tage, tag)
  const text = teilenText(tag, punkte)
  const link = 'font-medium underline underline-offset-2'
  return (
    <div className="mt-4">
      {/* eine Liste statt Punkte, Summe und Lösungen getrennt (seit 2026-11-29): je Halt Lösung und Punkte */}
      <h2 className="text-xl font-bold">Deine Fahrt</h2>
      <ol className="mt-3 divide-y divide-sbb-cloud dark:divide-sbb-iron">
        {HALT_NAMEN.map((n, i) => (
          <li key={n} className="flex items-center gap-3 py-2.5">
            <Punkt p={punkte[i]} />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{n}</span>
              <span className="block text-sm text-sbb-metal dark:text-sbb-storm">
                {i === 0 && <><a className={link} href={`#/bahnhof/${auf.a.id}`}>{auf.a.name}</a></>}
                {i === 1 && <><a className={link} href={`#/bahnhof/${auf.a.id}`}>{auf.a.name}</a>, {Math.round(auf.a.hoehe).toLocaleString('de-CH')} m ü. M.</>}
                {i === 2 && <a className={link} href={`#/bahnhof/${auf.b.id}`}>{auf.b.name}</a>}
                {i === 3 && <a className={link} href={`#/linie/${auf.linie.nr}`}>Linie {auf.linie.nr}, {auf.linie.name}</a>}
                {i === 4 && <>von {RICHTUNG_TEXT[auf.kompass.r][0]} nach {RICHTUNG_TEXT[auf.kompass.r][1]}: {auf.kompass.loesung.map((b, k) => (
                  <span key={b.id}>{k > 0 && ', '}<a className={link} href={`#/bahnhof/${b.id}`}>{b.name}</a></span>))}</>}
              </span>
            </span>
            <span className="flex-none text-right tabular-nums font-bold">{i === 0 && aufgegeben ? <span className="font-normal text-sbb-metal dark:text-sbb-storm">aufgegeben</span> : punkte[i]}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-4xl font-bold">{gesamt} <span className="text-xl font-normal">von {GESAMT} Punkten</span></p>
      <p className={`mt-1 ${LEISE}`}>
        {tageInFolge === 1 ? '1 Tag' : `${tageInFolge} Tage`} in Folge gespielt
      </p>
      {/* die Vorschau mit denselben Punkten wie oben; geteilt wird der Text (mit Emojis, deren Farbe das Gerät wählt) */}
      <div className="mt-4 max-w-md rounded-lg bg-sbb-milk p-3 text-sm dark:bg-sbb-charcoal">
        <p>Taktland · Tagesfahrt {datumText(tag)}</p>
        <p className="mt-1 flex items-center gap-1">{punkte.map((p, i) => <Punkt key={i} p={p} />)}<span className="ml-1">{gesamt}/{GESAMT}</span></p>
        <p className="mt-1">https://taktland.ch</p>
      </div>
      <div className="mt-3"><TeilenKnopf text={text} /></div>
      <p className="mt-6 font-bold">Morgen gibt es eine neue Fahrt.</p>
      <Verlauf tage={tage} tag={tag} />
      {/* nur auf den eigenen Geräten, zum Testen (Michael, 2026-11-29: «einen Button am Ende der Fahrt … wo ich die Aufgaben zurücksetzen kann»); weiss, nicht gleich wichtig wie Teilen */}
      {neu && <button type="button" onClick={neu} className={`mt-8 ${WEISS}`}>Aufgaben zurücksetzen, neue Bahnhöfe</button>}
    </div>
  )
}

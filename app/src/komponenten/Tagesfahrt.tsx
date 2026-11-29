/**
 * «Tagesfahrt» (Michael, 2026-11-29): das Tagesspiel mit vier Halten. Oben das Band der Fahrt mit dem Zug, darunter der
 * Halt, an dem er steht. Logik, Zufall und Speicher in src/tagesfahrt.ts; die Halte in TagesfahrtWortzug.tsx und
 * TagesfahrtHalte.tsx.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { abfahrtsPfiff } from '../audio'
import {
  type Aufgaben, aufgabenZiehen, bestwert, datumText, GESAMT, HALT_NAMEN, HALTE, heute, lesen, type Laufend, neuLaufend, probeLesen, probeNeu, schreiben, serie,
  type Speicher, summe, tagesfahrtLaden, teilenText, type TfVorrat, punktFarbe,
} from '../tagesfahrt'
import type { BahnhofIndex } from '../typen'
import { LOKS } from '../gleisbauFahrzeuge'
import { nichtGezaehlt } from '../zaehlen'
import { Ladefehler } from './Ladefehler'
import { Wortzug } from './TagesfahrtWortzug'
import { HoehenHalt, StreckenHalt, ZoomHalt } from './TagesfahrtHalte'
import { Zurueck } from './Zurueck'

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
  const B = 350, x0 = 28, schritt = 84
  const xHalt = (i: number) => x0 + i * schritt
  const xZiel = B - 14
  // am Ziel hält der Zug kurz vor dem Strich, sonst ragte er über den Rand (seit 2026-11-29)
  const zugX = halt < HALTE ? xHalt(halt) : xZiel - 21
  const weich = wenigBewegung() ? undefined : `transform ${BAND_FAHRT_MS}ms cubic-bezier(.45,0,.3,1)`
  return (
    <svg viewBox={`0 -4 ${B} 78`} className="mt-4 w-full max-w-xl" role="img"
         aria-label={`Fahrt mit vier Halten: ${halt < HALTE ? `der Zug steht am Halt ${halt + 1}, ${HALT_NAMEN[halt]}` : 'der Zug ist am Ziel'}`}>
      <defs>
        {/* Glanz oben links und Schatten unten rechts über der Farbe: leicht räumlich wie Punkt */}
        <radialGradient id="tf-glanz" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </radialGradient>
      </defs>
      <line x1={x0} x2={xZiel} y1="40" y2="40" strokeWidth="3" className="stroke-sbb-cloud dark:stroke-sbb-iron" />
      {/* das gefahrene Stück dunkel, als Strich, der mit dem Zug wächst */}
      <line x1={x0} x2={xZiel} y1="40" y2="40" strokeWidth="3" className="stroke-sbb-charcoal dark:stroke-sbb-white"
            strokeDasharray={xZiel - x0} strokeDashoffset={xZiel - zugX} style={{ transition: weich?.replace('transform', 'stroke-dashoffset') }} />
      {HALT_NAMEN.map((n, i) => (
        <g key={n}>
          <circle cx={xHalt(i)} cy="40" r="6" strokeWidth="2.5"
                  className={punkte[i] !== null ? 'fill-sbb-charcoal stroke-sbb-charcoal dark:fill-sbb-white dark:stroke-sbb-white' : 'fill-white stroke-sbb-charcoal dark:fill-sbb-midnight dark:stroke-sbb-white'} />
          <text x={xHalt(i)} y="66" fontSize="11" textAnchor="middle" className={`${i === halt ? 'font-bold' : ''} fill-sbb-black dark:fill-sbb-white`}>{n}</text>
          {punkte[i] !== null && (
            <g>
              <circle cx={xHalt(i) - 11} cy="6.2" r="4.5" fill={punktFarbe(punkte[i]!)} />
              <circle cx={xHalt(i) - 11} cy="6.2" r="4.5" fill="url(#tf-glanz)" />
              <text x={xHalt(i) - 4} y="10" fontSize="11" className="fill-sbb-metal dark:fill-sbb-storm">{punkte[i]}</text>
            </g>
          )}
        </g>
      ))}
      <path d={`M${xZiel} 31V49`} strokeWidth="3" className="stroke-sbb-charcoal dark:stroke-sbb-white" />
      <text x={xZiel} y="66" fontSize="11" textAnchor="end" className="fill-sbb-metal dark:fill-sbb-storm">Ziel</text>
      {/* der Zug: der Adler aus dem Gleisbau (seit 2026-11-29, Michael: «Nimm den Adler für den Zug. So ist es einheitlicher») */}
      <g style={{ transform: `translate(${zugX - 18}px, 15px) scale(0.6)`, transition: weich }}><Adler /></g>
    </svg>
  )
}

/** der Adler, die Schnellzuglok aus dem Gleisbau, von der Seite, nach rechts, in 60 × 24 wie FahrzeugBild */
export function Adler() {
  return (
    <>
      <rect x={4} y={6} width={50} height={13} rx={3} fill={LOKS.adler.farbe} stroke="#2f2f2f" strokeWidth={1} />
      <rect x={44} y={8} width={8} height={5} rx={1} fill="#1f2a36" />
      <path d="M22,6 L30,1 L38,1" stroke="#3a3a3a" strokeWidth={1.4} fill="none" />
      {[12, 22, 38, 48].map((x) => <circle key={x} cx={x} cy={20} r={2.5} fill="#2f2f2f" />)}
    </>
  )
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
    if (l && l.tag === tag && l.wort.plaetze.length === a.wagen.length) return l
    const fertig = s.tage[tag]
    if (fertig) return { ...neuLaufend(tag, a.wagen.length), halt: HALTE, punkte: [...fertig] }
    return neuLaufend(tag, a.wagen.length)
  }, [tag])

  const aendern = useCallback((f: (l: Laufend) => Laufend) => {
    if (!auf) return
    setSpeicher((alt) => {
      const l = f(laufendAus(alt, auf))
      let tage = alt.tage
      if (!tage[tag] && l.punkte.every((p) => p !== null)) tage = { ...tage, [tag]: l.punkte as number[] }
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
        {lauf.halt >= HALTE && <Ende auf={auf} punkte={lauf.punkte.map((p) => p ?? 0)} tage={speicher.tage} tag={tag} aufgegeben={lauf.wort.aufgegeben} neu={nichtGezaehlt() ? neuWuerfeln : undefined} />}
      </div>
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
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Tagesfahrt</h1>
      {kurz ? <p className={`mt-1 ${LEISE}`}>{datumText(tag)}</p> : (
        <p className="mt-1 leading-relaxed">
          {datumText(tag)}: Jeden Tag eine neue Fahrt über vier Halte, für alle dieselbe. An jedem Halt ein Rätsel, je bis 100 Punkte.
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
  const best = bestwert(tage)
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
              </span>
            </span>
            <span className="flex-none text-right tabular-nums font-bold">{i === 0 && aufgegeben ? <span className="font-normal text-sbb-metal dark:text-sbb-storm">aufgegeben</span> : punkte[i]}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-4xl font-bold">{gesamt} <span className="text-xl font-normal">von {GESAMT} Punkten</span></p>
      <p className={`mt-1 ${LEISE}`}>
        {tageInFolge === 1 ? '1 Tag' : `${tageInFolge} Tage`} in Folge gespielt{best !== null ? ` · Bestwert ${best} Punkte` : ''}
      </p>
      {/* die Vorschau mit denselben Punkten wie oben; geteilt wird der Text (mit Emojis, deren Farbe das Gerät wählt) */}
      <div className="mt-4 max-w-md rounded-lg bg-sbb-milk p-3 text-sm dark:bg-sbb-charcoal">
        <p>Taktland · Tagesfahrt {datumText(tag)}</p>
        <p className="mt-1 flex items-center gap-1">{punkte.map((p, i) => <Punkt key={i} p={p} />)}<span className="ml-1">{gesamt}/{GESAMT}</span></p>
        <p className="mt-1">https://taktland.ch</p>
      </div>
      <div className="mt-3"><TeilenKnopf text={text} /></div>
      <p className="mt-6 font-bold">Morgen gibt es eine neue Fahrt.</p>
      {/* nur auf den eigenen Geräten, zum Testen (Michael, 2026-11-29: «einen Button am Ende der Fahrt … wo ich die Aufgaben zurücksetzen kann»); weiss, nicht gleich wichtig wie Teilen */}
      {neu && <button type="button" onClick={neu} className={`mt-8 ${WEISS}`}>Aufgaben zurücksetzen, neue Bahnhöfe</button>}
    </div>
  )
}

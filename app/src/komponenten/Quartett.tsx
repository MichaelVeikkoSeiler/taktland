/**
 * «Quartett» (Michael, 2026-11-29: «Quartett bitte bauen»): ein Supertrumpf mit Bahnhöfen, gegen Taktland oder zu zweit auf diesem Gerät.
 * Logik in src/quartett.ts, Karten aus data/quartett.json (pipeline/build_quartett.py).
 */
import { SPIELEN_KNOPF } from './SpielKnopf'
import { useEffect, useState } from 'react'
import { antwortTon, knopfTon } from '../audio'
import {
  bilanzLesen, bilanzSchreiben, computerWahl, EIGENSCHAFTEN, ende, KARTEN_JE_SPIEL, neuesSpiel, type QKarte, type QStand, type QVorrat,
  RUNDEN_HOECHSTENS, stich, vergleich, vorratLaden, wert,
} from '../quartett'
import { Klappe } from './Klappe'
import { Ladefehler } from './Ladefehler'
import { SpielTitel } from './SpielTitel'
import { Zurueck } from './Zurueck'

const ROT = 'min-h-12 rounded-lg bg-sbb-red px-6 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40'
const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'
/** so lange überlegt Taktland, bevor es wählt (gewählt) */
const DENKEN_MS = 1100
/** so lange dreht sich eine Karte um (gewählt) */
const DREHEN_MS = 450

type Art = 'allein' | 'zuzweit'
type Phase = 'waehlen' | 'uebergabe' | 'ergebnis' | 'ende'

/** kleine Zeichen je Eigenschaft (gezeichnet) */
function Zeichen({ e }: { e: number }) {
  const p = { viewBox: '0 0 24 24', className: 'size-5 flex-none', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  if (e === 0) return <svg {...p}><circle cx="8" cy="7" r="3" /><circle cx="16.5" cy="8" r="2.5" /><path d="M2.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M13.5 14.6c.9-.4 1.9-.6 3-.6 2.6 0 4.5 2 4.5 5" /></svg>
  if (e === 1) return <svg {...p}><path d="M2 20l7-12 4 6 3-4 6 10z" /><path d="M7.5 10.5l1.5 1 1.5-1" /></svg>
  if (e === 2) return <svg {...p}><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 10h14M9 21l-2 0M15 21h2M8 17l-2 4M16 17l2 4" /><circle cx="9" cy="13.5" r=".8" /><circle cx="15" cy="13.5" r=".8" /></svg>
  return <svg {...p}><path d="M2 14h20M4 14v4M20 14v4M2 10h20" /><path d="M6 10V7h12v3" /></svg>
}

/** eine Karte von vorn; wahl: Zeilen sind Knöpfe; markiert: die gewählte Zeile mit Ausgang */
function Karte({ k, nr, wahl, markiert, gross = false, ausgang }: {
  k: QKarte; nr?: number; wahl?: (e: number) => void; markiert?: { e: number; aus: 'sieg' | 'niederlage' | 'gleich' }; gross?: boolean
  /** nach dem Aufdecken: die Gewinnerkarte mit grünem Rahmen, die andere blass (Michael, 2026-11-30: «Gewinn oder verlieren. Noch besser farblich markieren») */
  ausgang?: 'sieg' | 'niederlage' | 'gleich'
}) {
  const rahmen = ausgang === 'sieg' ? 'border-[#2e7d32] ring-4 ring-[#2e7d32]/35' : ausgang === 'niederlage' ? 'border-sbb-red opacity-55 saturate-50'
    : ausgang === 'gleich' ? 'border-[#e3ad2f] ring-4 ring-[#e3ad2f]/35' : 'border-sbb-red'
  return (
    <div className={`overflow-hidden rounded-xl border-2 bg-white shadow-md transition-[opacity,filter] duration-300 dark:bg-sbb-charcoal ${rahmen} ${gross ? 'w-full max-w-sm' : 'w-full'}`}>
      <div className="flex items-start justify-between gap-2 bg-sbb-red px-3 py-2 text-white">
        {/* nebeneinander immer Platz für zwei Zeilen, damit die Zahlen beider Karten auf gleicher Höhe stehen (Michael, 2026-11-30) */}
        <span className={`min-w-0 font-bold leading-tight ${gross ? 'text-xl' : 'line-clamp-2 min-h-[2.5em] text-base'}`}>{k.name}</span>
        <span className="flex-none rounded bg-white/20 px-1.5 text-xs font-bold leading-5">{k.kt}</span>
      </div>
      {nr !== undefined && <p className="px-3 pt-1 text-[11px] text-sbb-metal dark:text-sbb-storm">Karte {nr} von {KARTEN_JE_SPIEL}</p>}
      <ul className={`grid ${gross ? 'gap-1.5 p-2.5' : 'gap-1 p-1.5'}`}>
        {EIGENSCHAFTEN.map((x, e) => {
          const m = markiert?.e === e ? markiert.aus : null
          const farbe = m === 'sieg' ? 'bg-[#2e7d32] text-white' : m === 'niederlage' ? 'bg-sbb-red text-white'
            : m === 'gleich' ? 'bg-[#e3ad2f] text-sbb-black' : 'bg-sbb-milk dark:bg-sbb-midnight'
          const inhalt = (
            <>
              <Zeichen e={e} />
              <span className="min-w-0 flex-1 text-left">
                <span className={`block font-medium leading-tight ${gross ? 'text-[15px]' : 'text-[12px]'}`}>{x.name}</span>
                {gross && x.zusatz && <span className="block text-[11px] leading-tight opacity-70">{x.zusatz}</span>}
              </span>
              <span className={`flex-none font-bold tabular-nums ${gross ? 'text-lg' : 'text-[13px]'}`}>{wert(k.w[e], e)}</span>
            </>
          )
          return (
            <li key={e}>
              {wahl
                ? <button type="button" onClick={() => wahl(e)} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 ${farbe} hover:ring-2 hover:ring-sbb-red`}>{inhalt}</button>
                : <div className={`flex items-center gap-1.5 rounded-lg ${gross ? 'px-2.5 py-2' : 'px-1.5 py-1.5'} ${farbe}`}>{inhalt}</div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** die Rückseite: Karmin mit der Bildmarke */
function Rueckseite({ n, wer }: { n: number; wer: string }) {
  return (
    <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-sbb-red bg-sbb-red
                    bg-[repeating-linear-gradient(45deg,rgba(255,255,255,.08)_0_6px,transparent_6px_12px)] text-white shadow-md">
      <img src="./logo.svg?v=5" alt="" className="size-12 rounded-lg ring-2 ring-white/60" />
      <span className="text-sm font-bold">{wer}</span>
      <span className="text-xs opacity-80">{n} Karten</span>
    </div>
  )
}

export function Quartett() {
  const [vorrat, setVorrat] = useState<QVorrat | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  useEffect(() => { vorratLaden().then(setVorrat).catch((e: Error) => setFehler(e.message)) }, [])
  const [art, setArt] = useState<Art>('allein')
  const [namen, setNamen] = useState<[string, string]>(['', ''])
  const [stand, setStand] = useState<QStand | null>(null)
  const [phase, setPhase] = useState<Phase>('waehlen')
  const [gewaehlt, setGewaehlt] = useState<number | null>(null)
  /** gewinnt die tiefere Zahl? (vor dem Tippen gewählt) */
  const [tiefer, setTiefer] = useState(false)
  const [aus, setAus] = useState<ReturnType<typeof stich> | null>(null)
  const [gedreht, setGedreht] = useState(false)
  const [bilanz, setBilanz] = useState(bilanzLesen)

  const name = (i: 0 | 1) => (art === 'allein' ? (i === 0 ? 'Du' : 'Taktland') : namen[i].trim() || `Spieler ${i + 1}`)
  const computerDran = art === 'allein' && stand?.dran === 1 && phase === 'waehlen'

  const waehlen = (e: number, t = tiefer) => {
    if (!stand || phase !== 'waehlen') return
    knopfTon(true)
    const r = stich(stand, e, t)
    setGewaehlt(e); setTiefer(t); setAus(r); setPhase('ergebnis'); setGedreht(false)
    window.setTimeout(() => {
      setGedreht(true)
      if (r.gewinner === null) knopfTon(false)
      else if (art === 'allein') antwortTon(r.gewinner === 0 ? 'richtig' : 'falsch')
      else antwortTon('richtig')
    }, DREHEN_MS)
  }

  // Taktland wählt nach einer Pause
  useEffect(() => {
    if (!computerDran || !stand || !vorrat) return
    const t = window.setTimeout(() => { const w = computerWahl(vorrat, stand.stapel[1][0]); waehlen(w.e, w.tiefer) }, DENKEN_MS)
    return () => window.clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computerDran, stand, vorrat])

  const starten = () => {
    if (!vorrat) return
    const s = neuesSpiel(vorrat)
    setStand(s); setGewaehlt(null); setAus(null); setGedreht(false); setTiefer(false)
    setPhase(art === 'zuzweit' ? 'uebergabe' : 'waehlen')
    window.scrollTo({ top: 0 })
  }
  const weiter = () => {
    if (!aus) return
    const s = aus.danach
    setStand(s); setGewaehlt(null); setAus(null); setGedreht(false); setTiefer(false)
    const e = ende(s)
    if (e !== undefined) {
      setPhase('ende')
      if (art === 'allein') { bilanzSchreiben(e === 0); setBilanz(bilanzLesen()) }
      antwortTon(art === 'allein' && e !== 0 ? 'falsch' : 'bestwert')
      return
    }
    setPhase(art === 'zuzweit' && s.dran !== stand?.dran ? 'uebergabe' : 'waehlen')
  }

  if (fehler) return <div className="px-4 py-6"><Ladefehler was="Die Karten konnten nicht geladen werden." fehler={fehler} /></div>

  return (
    <div className="px-4 py-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Quartett">{!stand && (
          <p className="mt-1 leading-relaxed">
            {KARTEN_JE_SPIEL} Bahnhöfe, gemischt und verteilt. Wer dran ist, sagt «Höher gewinnt» oder «Tiefer gewinnt» und wählt auf seiner obersten
            Karte eine Zahl. Wer gewinnt, bekommt beide Karten. Gewählt wird abwechselnd. Sind die Zahlen genau gleich, ist es unentschieden, die
            Karten kommen in die Mitte. Wer alle Karten hat, gewinnt, sonst nach {RUNDEN_HOECHSTENS} Stichen, wer mehr hat.
          </p>)}
      </SpielTitel>
      {!stand && (
        <>
          <p className={`mt-5 ${LEISE}`}>Wer spielt</p>
          {/* wie bei Geo und Bahnhofsuche: gewählt dunkelgrau (seit 2026-12-06, Michael: «Ja, alle fünf umsetzen bitte»; vorher gewählt weiss) */}
          <div className="segmente mt-1.5 grid max-w-md grid-cols-2">
            {([['allein', 'Gegen Taktland'], ['zuzweit', 'Zu zweit auf diesem Gerät']] as const).map(([a, t]) => (
              <button key={a} type="button" aria-pressed={art === a} onClick={() => setArt(a)}
                      className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
            ))}
          </div>
          {art === 'zuzweit' && (
            <div className="mt-3 grid max-w-md grid-cols-2 gap-2">
              {([0, 1] as const).map((i) => (
                <input key={i} value={namen[i]} maxLength={16} placeholder={`Spieler ${i + 1}`} aria-label={`Name Spieler ${i + 1}`}
                       onChange={(e) => { const n: [string, string] = [...namen]; n[i] = e.target.value; setNamen(n) }}
                       className="min-h-12 rounded-lg border border-sbb-cloud bg-white px-3 dark:border-sbb-iron dark:bg-sbb-midnight" />
              ))}
            </div>
          )}
          <button type="button" disabled={!vorrat} onClick={starten} className={`mt-4 ${SPIELEN_KNOPF}`}>{vorrat ? 'Spielen' : 'Karten werden geladen …'}</button>
          {bilanz.gespielt > 0 && <p className={`mt-3 ${LEISE}`}>Gegen Taktland: {bilanz.gewonnen} von {bilanz.gespielt} Spielen gewonnen</p>}
        </>
      )}

      {stand && phase !== 'ende' && (
        <>
          {/* Stand: Karten je Seite und in der Mitte */}
          <div className="mt-3 flex max-w-xl items-center justify-between gap-2 text-sm">
            <span className={`rounded-lg px-2.5 py-1 font-bold ${stand.dran === 0 ? 'bg-sbb-anthracite text-white' : 'bg-sbb-milk dark:bg-sbb-charcoal'}`}>{name(0)}: {stand.stapel[0].length}</span>
            <span className={`text-center ${LEISE}`}>Stich {Math.min(stand.runde + 1, RUNDEN_HOECHSTENS)} von {RUNDEN_HOECHSTENS}{stand.mitte.length ? ` · Mitte: ${stand.mitte.length}` : ''}</span>
            <span className={`rounded-lg px-2.5 py-1 font-bold ${stand.dran === 1 ? 'bg-sbb-anthracite text-white' : 'bg-sbb-milk dark:bg-sbb-charcoal'}`}>{name(1)}: {stand.stapel[1].length}</span>
          </div>

          {phase === 'uebergabe' && (
            <div className="mt-4 max-w-sm rounded-xl bg-sbb-milk p-5 text-center dark:bg-sbb-charcoal">
              <p className="text-xl font-bold">{name(stand.dran)} ist dran</p>
              <p className={`mt-1 ${LEISE}`}>Gib das Gerät weiter. Nur wer dran ist, schaut auf die Karte.</p>
              <button type="button" onClick={() => setPhase('waehlen')} className={`mt-4 ${ROT}`}>Meine Karte zeigen</button>
            </div>
          )}

          {phase === 'waehlen' && (
            <div className="mt-4">
              {computerDran
                ? <p className="font-medium">Taktland ist dran und wählt …</p>
                : (
                  <>
                    <p className="font-medium">{art === 'allein' ? 'Du bist dran:' : `${name(stand.dran)} ist dran:`} Wähle, ob die höhere oder die tiefere Zahl gewinnt, dann tippe auf die Zahl.</p>
                    <div className="mt-2 grid max-w-sm grid-cols-2 gap-1 rounded-lg bg-sbb-milk p-1 dark:bg-sbb-charcoal" role="radiogroup" aria-label="Wer gewinnt">
                      {([false, true] as const).map((t) => (
                        <button key={String(t)} type="button" role="radio" aria-checked={tiefer === t} onClick={() => { knopfTon(true); setTiefer(t) }}
                                className={`min-h-11 rounded-lg px-3 font-bold ${tiefer === t ? 'bg-sbb-anthracite text-white' : ''}`}>
                          {t ? '▼ Tiefer gewinnt' : '▲ Höher gewinnt'}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              <div className="mt-3 grid max-w-xl grid-cols-[minmax(0,1fr)_6.5rem] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
                {/* allein sieht man immer die eigene Karte; zu zweit die von dem, der dran ist */}
                <Karte k={stand.stapel[art === 'allein' ? 0 : stand.dran][0]} gross wahl={computerDran ? undefined : waehlen} />
                <Rueckseite n={stand.stapel[art === 'allein' ? 1 : 1 - stand.dran].length} wer={name(art === 'allein' ? 1 : (1 - stand.dran) as 0 | 1)} />
              </div>
            </div>
          )}

          {phase === 'ergebnis' && aus && gewaehlt !== null && (
            <div className="mt-4">
              <p className="font-medium">
                {name(stand.dran)} wählt <b>{EIGENSCHAFTEN[gewaehlt].name}</b>, <b>{tiefer ? 'tiefer' : 'höher'} gewinnt</b>.
              </p>
              <div className="mt-3 grid max-w-xl grid-cols-2 gap-2">
                {([0, 1] as const).map((i) => {
                  const k = stand.stapel[i][0], v = vergleich(k.w[gewaehlt], stand.stapel[1 - i][0].w[gewaehlt], tiefer)
                  const verdeckt = !gedreht && (art === 'allein' ? i === 1 : i !== stand.dran)
                  return (
                    <div key={i} className="min-w-0">
                      <p className={`mb-3 flex items-center gap-1.5 text-sm font-bold ${LEISE}`}>
                        {name(i)}
                        {gedreht && v !== 0 && (
                          <span className={`rounded px-1.5 py-0.5 text-xs text-white ${v > 0 ? 'bg-[#2e7d32]' : 'bg-sbb-red'}`}>{v > 0 ? '✓ Gewinnt' : '✗ Verliert'}</span>
                        )}
                      </p>
                      <div className="[perspective:900px]">
                        <div className="relative transition-transform [transform-style:preserve-3d]"
                             style={{ transform: verdeckt ? 'rotateY(180deg)' : 'none', transitionDuration: `${DREHEN_MS}ms` }}>
                          <div className="[backface-visibility:hidden]">
                            <Karte k={k} markiert={gedreht ? { e: gewaehlt, aus: v === 0 ? 'gleich' : v > 0 ? 'sieg' : 'niederlage' } : { e: gewaehlt, aus: 'gleich' }}
                                   ausgang={gedreht ? (v === 0 ? 'gleich' : v > 0 ? 'sieg' : 'niederlage') : undefined} />
                          </div>
                          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><Rueckseite n={stand.stapel[i].length} wer={name(i)} /></div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              {gedreht && (
                <div className={`mt-4 max-w-xl rounded-lg border-l-8 p-4 ${aus.gewinner === null ? 'border-[#e3ad2f] bg-[#e3ad2f]/15'
                  : art === 'allein' && aus.gewinner === 1 ? 'border-sbb-red bg-sbb-red/10' : 'border-[#2e7d32] bg-[#2e7d32]/12'}`} aria-live="polite">
                  <p className={`text-lg font-bold ${aus.gewinner === null ? '' : art === 'allein' && aus.gewinner === 1 ? 'text-sbb-red' : 'text-[#2e7d32] dark:text-[#6fbf73]'}`}>
                    {aus.gewinner === null ? 'Unentschieden' : art === 'allein' ? (aus.gewinner === 0 ? 'Du gewinnst den Stich' : 'Taktland gewinnt den Stich') : `${name(aus.gewinner)} gewinnt den Stich`}
                  </p>
                  <p className={`mt-1 ${LEISE}`}>
                    {aus.gewinner === null
                      ? `Genau gleich. Beide Karten kommen in die Mitte, ${name(stand.dran)} wählt nochmals.`
                      : `${wert(stand.stapel[0][0].w[gewaehlt], gewaehlt)} gegen ${wert(stand.stapel[1][0].w[gewaehlt], gewaehlt)}${stand.mitte.length ? `, dazu ${stand.mitte.length} Karten aus der Mitte` : ''}.`}
                  </p>
                  {/* im grünen Feld auch der Knopf grün (Michael, 2026-11-30: «muss der Weiter-Button weiße Schrift auf grünem Button sein») */}
                  <div className="mt-3 flex justify-end">
                    <button type="button" onClick={weiter} className={aus.gewinner !== null && !(art === 'allein' && aus.gewinner === 1)
                      ? 'min-h-12 rounded-lg bg-[#2e7d32] px-6 font-bold text-white hover:bg-[#256628]' : ROT}>Weiter</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {stand && phase === 'ende' && (() => {
        const e = ende(stand)
        return (
          <div className="mt-4 max-w-md rounded-xl bg-sbb-milk p-5 dark:bg-sbb-charcoal" aria-live="polite">
            <p className="text-2xl font-bold">
              {e === null || e === undefined ? 'Unentschieden' : art === 'allein' ? (e === 0 ? 'Gewonnen!' : 'Taktland gewinnt') : `${name(e)} gewinnt`}
            </p>
            <p className={`mt-1 ${LEISE}`}>
              {stand.runde >= RUNDEN_HOECHSTENS ? `Nach ${RUNDEN_HOECHSTENS} Stichen zählen die Karten: ` : ''}{name(0)} {stand.stapel[0].length}, {name(1)} {stand.stapel[1].length} Karten.
            </p>
            {art === 'allein' && <p className={`mt-1 ${LEISE}`}>Gegen Taktland: {bilanz.gewonnen} von {bilanz.gespielt} Spielen gewonnen</p>}
            <button type="button" onClick={starten} className={`mt-4 ${ROT}`}>Nochmals mischen</button>
            <button type="button" onClick={() => setStand(null)} className="ml-3 mt-4 min-h-12 rounded-lg border border-sbb-cloud px-4 font-medium dark:border-sbb-iron">Andere Spieler</button>
          </div>
        )
      })()}

      <Klappe className="mt-8">
        <p className={LEISE}>
          Jede Zahl stammt aus den offenen Daten der SBB ({vorrat?.quelle ?? 'data.sbb.ch'}), auf ganze Zahlen gerundet. Ein- und Aussteigende an
          einem Werktag{vorrat?.jahre.dwv ? ` (meist ${vorrat.jahre.dwv})` : ''}; Höhe laut Stammdaten; Züge am Tag auf dem stärksten Abschnitt beim
          Bahnhof, beide Richtungen zusammen{vorrat?.jahre.zuege ? ` (${vorrat.jahre.zuege})` : ''}: das sind nicht die Züge, die dort halten;
          längster Perron laut den Perronkanten. Im Spiel sind nur Bahnhöfe, für die alle vier Zahlen erfasst sind ({vorrat?.karten.length ?? '…'}).
          Taktland wählt die Zahl und die Richtung, mit der seine Karte unter allen die meisten anderen schlägt. Nach {RUNDEN_HOECHSTENS} Stichen gewinnt, wer mehr Karten hat.
        </p>
      </Klappe>
    </div>
  )
}

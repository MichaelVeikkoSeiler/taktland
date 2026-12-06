import { useEffect, useRef, useState } from 'react'
import { antwortTon, knopfTon } from '../audio'
import {
  BILDER, Bilderpuzzle as Spielfeld, bildLaden, eigeneLaden, eigenesHinzufuegen, eigenesLoeschen, type Form, type PuzzleBild, type PuzzleStand, TEILE,
} from '../bilderpuzzle'
import { karteZeichnen } from '../puzzlekarte'
import { SpielTitel } from './SpielTitel'
import { Zurueck } from './Zurueck'

/** die Schweizer Karte mit Bahnhöfen hat keine Datei, sie wird je Zahl der Teile gezeichnet */
const KARTE_ID = 'schweizer-karte', KARTE_NACHT_ID = 'schweizer-karte-nacht'
const KARTE_TITEL = 'Schweizer Karte mit Bahnhöfen'

const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'
const SPEICHER = 'taktland.bilderpuzzle.v1'

interface Wahl { teile: number; form: Form; vorlage: boolean }

/**
 * Das laufende Puzzle je Gerät (Michael, 2026-11-24: «dass das Bilderputzle immer auf dem letzten Stand ist, pro Gerät, so kann man immer
 * weiterfahren, wenn man mal abbrechen muss»): Bild, Teile, Form und der Stand der Teile; gelöst wird es gelöscht
 */
const LAUFEND = 'taktland.bilderpuzzle.laufend'
interface Laufend { bild: string; teile: number; form: Form; stand: PuzzleStand }
function laufendLesen(): Laufend | null {
  try {
    const l = JSON.parse(localStorage.getItem(LAUFEND) ?? 'null') as Laufend | null
    // ein schon fertiges Puzzle (alle Teile gelegt) gilt nicht als angefangen; so verschwindet auch ein altes «Weiterpuzzeln»
    return l && typeof l.bild === 'string' && Array.isArray(l.stand?.lagen) && !l.stand.lagen.every((x) => x[2] === 1) ? l : null
  } catch { return null }
}
function laufendMerken(l: Laufend | null) {
  try { if (l) localStorage.setItem(LAUFEND, JSON.stringify(l)); else localStorage.removeItem(LAUFEND) } catch { /* ohne Speicher */ }
}

function wahlLesen(): Wahl {
  const grund: Wahl = { teile: 12, form: 'puzzle', vorlage: true }
  try {
    const w = JSON.parse(localStorage.getItem(SPEICHER) ?? '{}') as Partial<Wahl>
    return {
      teile: TEILE.includes(w.teile as (typeof TEILE)[number]) ? w.teile! : grund.teile,
      form: w.form === 'quadrat' ? 'quadrat' : 'puzzle',
      vorlage: w.vorlage !== false,
    }
  } catch { return grund }
}

/**
 * Bilderpuzzle (Spiele, #/bilderpuzzle; Michael, 2026-11-21): Anzahl Teile und Form wählen, dann ein Bild antippen. Die Bilder sind die
 * Illustrationen von Taktland, dazu eigene Fotos, die nur auf dem Gerät bleiben. Gespielt wird im ganzen Fenster (src/bilderpuzzle.ts).
 */
/** so lange auf eine angefangene Kachel drücken, bis die Frage zum Abbrechen kommt (Michael: «1.5sec») */
const ABBRECHEN_DRUCK_MS = 1500

export function Bilderpuzzle() {
  const [wahl, setWahl] = useState<Wahl>(wahlLesen)
  const [eigene, setEigene] = useState<PuzzleBild[]>([])
  const [ohneSpeicher, setOhneSpeicher] = useState(false)
  const [meldung, setMeldung] = useState<{ text: string; fehler?: boolean } | null>(null)
  const [spiel, setSpiel] = useState<PuzzleBild | null>(null)
  const [scharf, setScharf] = useState<string | null>(null)
  const datei = useRef<HTMLInputElement>(null)
  // ein angefangenes Puzzle: beim Öffnen der Seite gleich weiter, sobald das Bild bekannt ist (eigene Bilder kommen erst aus dem Speicher)
  const [laufend, setLaufend] = useState<Laufend | null>(laufendLesen)
  // ein angefangenes Puzzle abbrechen: 1,5 s auf die Kachel drücken, dann bestätigen (Michael, 2026-11-29: «angefangene Puzzle soll man bei dieser
  // Ansicht oder auch im Puzzle selber abbrechen können. Hier durch 1.5sec drücken und bestätigen»)
  const [abbrechenFrage, setAbbrechenFrage] = useState(false)
  const druckUhr = useRef<number | null>(null)
  const langGedrueckt = useRef(false)
  const druckEnde = () => { if (druckUhr.current !== null) { window.clearTimeout(druckUhr.current); druckUhr.current = null } }
  const abbrechen = () => { laufendMerken(null); setLaufend(null); setAbbrechenFrage(false) }
  const weiterGeprueft = useRef(false)
  // die Schweizer Karte mit Bahnhöfen, gezeichnet für die gewählte Zahl der Teile (src/puzzlekarte.ts; Michael, 2026-11-29)
  // dazu die Nacht (seit 2026-12-06, Michael: «Ja, mach die Nachtversion selbst»)
  const [karte, setKarte] = useState<PuzzleBild[]>([])
  useEffect(() => {
    let aus = false
    Promise.all([karteZeichnen(wahl.teile), karteZeichnen(wahl.teile, true)])
      .then(([tag, nacht]) => { if (!aus) setKarte([{ id: KARTE_ID, titel: KARTE_TITEL, url: tag }, { id: KARTE_NACHT_ID, titel: `${KARTE_TITEL}, Nacht`, url: nacht }]) }).catch(() => {})
    return () => { aus = true }
  }, [wahl.teile])
  const laufendesBild = laufend ? [...BILDER, ...eigene].find((b) => b.id === laufend.bild) ?? null : null
  useEffect(() => {
    if (weiterGeprueft.current || !laufend) return
    if (laufend.bild === KARTE_ID || laufend.bild === KARTE_NACHT_ID) {
      weiterGeprueft.current = true
      const nacht = laufend.bild === KARTE_NACHT_ID
      karteZeichnen(laufend.teile, nacht).then((url) => setSpiel({ id: laufend.bild, titel: nacht ? `${KARTE_TITEL}, Nacht` : KARTE_TITEL, url })).catch(() => {})
      return
    }
    if (laufendesBild) { weiterGeprueft.current = true; setSpiel(laufendesBild) }
  }, [laufend, laufendesBild])

  useEffect(() => { try { localStorage.setItem(SPEICHER, JSON.stringify(wahl)) } catch { /* nur für jetzt */ } }, [wahl])
  useEffect(() => {
    eigeneLaden().then((l) => { if (l) setEigene((jetzt) => [...jetzt, ...l.filter((e) => !jetzt.some((j) => j.id === e.id))]); else setOhneSpeicher(true) })
  }, [])
  useEffect(() => {
    if (!scharf) return
    const t = setTimeout(() => setScharf(null), 3000)
    return () => clearTimeout(t)
  }, [scharf])

  async function hinzufuegen(dateien: File[]) {
    if (!dateien.length) return
    setMeldung({ text: dateien.length > 1 ? `${dateien.length} Bilder werden geladen …` : 'Das Bild wird geladen …' })
    let gut = 0, schlecht = 0
    for (const d of dateien) {
      try {
        const { bild, gemerkt } = await eigenesHinzufuegen(d)
        if (!gemerkt) setOhneSpeicher(true)
        setEigene((l) => [bild, ...l]); gut++
      } catch { schlecht++ }
    }
    setMeldung(schlecht === dateien.length
      ? { text: 'Das Bild liess sich nicht öffnen. Wähle ein Foto im Format JPG oder PNG.', fehler: true }
      : schlecht ? { text: `${gut} Bilder hinzugefügt, ${schlecht} liessen sich nicht öffnen.`, fehler: true }
      : { text: gut === 1 ? 'Das Bild ist hinzugefügt. Tippe darauf, um es zu puzzeln.' : `${gut} Bilder sind hinzugefügt.` })
  }

  function loeschen(b: PuzzleBild) {
    if (scharf !== b.id) { setScharf(b.id); return }
    setScharf(null)
    setEigene((l) => l.filter((e) => e.id !== b.id))
    void eigenesLoeschen(b.id)
  }

  const knopf = (an: boolean) => `h-10 min-w-12 rounded-lg border px-3 text-base font-bold tabular-nums ${an
    ? 'border-sbb-anthracite bg-sbb-anthracite text-white dark:border-sbb-white dark:bg-sbb-white dark:text-sbb-black'
    : 'border-sbb-cloud bg-white hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white'}`

  return (
    <div className="px-4 pb-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Puzzle">
      <p className="mt-2 max-w-3xl leading-relaxed">
        Wähle, wie viele Teile es sein sollen, und tippe auf ein Bild. Die Teile liegen rund um den Rahmen. Zieh jedes an seinen Platz:
        Stimmt er, rastet es ein. Zum Puzzeln gibt es alle Bilder von Taktland, am Tag und in der Nacht, oder ein eigenes Foto.
      </p>
      </SpielTitel>

      <div className="mt-5 grid gap-5">
        <fieldset>
          <legend className={LEISE}>Wie viele Teile?</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {TEILE.map((n) => (
              <button key={n} type="button" aria-pressed={wahl.teile === n} onClick={() => setWahl({ ...wahl, teile: n })}
                      className={knopf(wahl.teile === n)}>{n}</button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-x-8 gap-y-5">
          <fieldset className="min-w-64">
            <legend className={LEISE}>Form der Teile</legend>
            <div className="segmente mt-1.5 grid grid-cols-2">
              {/* «Rechtecke» statt «Quadrate», die Teile sind meist nicht quadratisch, je mit einem Zeichen (Michael, 2026-11-23: «lieber Rechtecke statt
                  Quadrate schreiben. Bitte noch ein passendes Icon dazu») */}
              {([['puzzle', 'Puzzleteile'], ['quadrat', 'Rechtecke']] as const).map(([w, t]) => (
                <button key={w} type="button" aria-pressed={wahl.form === w} onClick={() => setWahl({ ...wahl, form: w })}
                        className="segment flex items-center justify-center gap-2 px-3 py-2">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    {w === 'puzzle'
                      ? <path d="M4 7h4.2a2.3 2.3 0 1 1 4.6 0H17v4.2a2.3 2.3 0 1 1 0 4.6V20h-4.2a2.3 2.3 0 1 0-4.6 0H4v-4.2a2.3 2.3 0 1 0 0-4.6z" />
                      : <><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="M9 5v14M15 5v14M3 12h18" /></>}
                  </svg>
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="min-w-64">
            <legend className={LEISE}>Bild blass im Rahmen</legend>
            <div className="segmente mt-1.5 grid grid-cols-2">
              {([[true, 'Zeigen'], [false, 'Nicht zeigen']] as const).map(([w, t]) => (
                <button key={t} type="button" aria-pressed={wahl.vorlage === w} onClick={() => setWahl({ ...wahl, vorlage: w })}
                        className="segment px-3 py-2">{t}</button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <h2 className="mt-8 text-xl font-bold tracking-tight">Bild antippen und los</h2>
      {meldung && (
        <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${meldung.fehler
          ? 'bg-sbb-red text-white' : 'kachel'}`}>{meldung.text}</p>
      )}
      <input ref={datei} type="file" accept="image/*" multiple hidden aria-label="Eigenes Bild hinzufügen"
             onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void hinzufuegen(l) }} />
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {/* ohne Namen, die eigenen Bilder und «Eigenes Bild oder Foto» am Schluss (Michael, 2026-11-22: «Bildernamen entfernen. Eigenes Bild am Schluss») */}
        {[...karte, ...BILDER, ...eigene].map((b) => (
          <li key={b.id} className="relative flex">
            <button type="button" onClick={() => {
                      if (langGedrueckt.current) { langGedrueckt.current = false; return }
                      if (laufend && (laufend.bild !== b.id || laufend.teile !== wahl.teile || laufend.form !== wahl.form)) { laufendMerken(null); setLaufend(null) }
                      if (b.id === KARTE_ID || b.id === KARTE_NACHT_ID) { karteZeichnen(wahl.teile, b.id === KARTE_NACHT_ID).then((url) => setSpiel({ ...b, url })).catch(() => {}); return }
                      setSpiel(b) }}
                    onPointerDown={() => {
                      langGedrueckt.current = false
                      if (laufend?.bild !== b.id) return
                      druckEnde()
                      druckUhr.current = window.setTimeout(() => { druckUhr.current = null; langGedrueckt.current = true; setAbbrechenFrage(true); knopfTon(false) }, ABBRECHEN_DRUCK_MS)
                    }}
                    onPointerUp={druckEnde} onPointerLeave={druckEnde} onPointerCancel={druckEnde}
                    onContextMenu={(e) => { if (laufend?.bild === b.id) e.preventDefault() }}
                    aria-label={`${b.titel} puzzeln`}
                    className="kachel kachel-link flex w-full flex-col overflow-hidden text-left">
              <img src={b.url} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover" />
              {laufend?.bild === b.id && <span className="absolute left-1.5 top-1.5 rounded-lg bg-sbb-red px-2.5 py-1 text-sm font-bold text-white">Weiterpuzzeln</span>}
              {laufend?.bild === b.id && <span className="sr-only">Lange drücken, um das angefangene Puzzle abzubrechen</span>}
            </button>
            {laufend?.bild === b.id && abbrechenFrage && (
              <div role="alertdialog" aria-label="Angefangenes Puzzle abbrechen?"
                   className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-lg bg-black/85 p-1.5 text-center text-white">
                <p className="text-sm font-bold leading-tight">Puzzle abbrechen?</p>
                <div className="flex justify-center gap-1.5">
                  <button type="button" autoFocus onClick={abbrechen} className="rounded-lg bg-sbb-red px-2.5 py-1 text-sm font-bold">Ja</button>
                  <button type="button" onClick={() => setAbbrechenFrage(false)} className="rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-sbb-black">Nein</button>
                </div>
              </div>
            )}
            {b.eigenes && (
              <button type="button" onClick={() => loeschen(b)} aria-label="Bild löschen"
                      className={`absolute right-1.5 top-1.5 rounded-lg px-2.5 py-1 text-sm font-bold ${scharf === b.id
                        ? 'bg-sbb-red text-white' : 'bg-white/90 text-sbb-black'}`}>
                {scharf === b.id ? 'Löschen' : '×'}
              </button>
            )}
          </li>
        ))}
        <li className="flex">
          <button type="button" onClick={() => datei.current?.click()}
                  className="flex aspect-[2/1] min-h-full w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed
                             border-sbb-cement px-2 text-center text-sm font-bold leading-tight hover:border-sbb-black dark:border-sbb-granite dark:hover:border-sbb-white">
            <span className="text-2xl leading-none text-sbb-red dark:text-[#d63a55]" aria-hidden="true">+</span>
            Eigenes Bild oder Foto
          </button>
        </li>
      </ul>
      <p className={`mt-4 ${LEISE}`}>
        Eigene Bilder bleiben im Browser dieses Geräts und werden nicht gesendet. Löschen: × und dann «Löschen» antippen.
        {ohneSpeicher && ' Dieser Browser kann sie nicht speichern: Nach dem Schliessen sind sie wieder weg.'}
      </p>

      {spiel && <Spiel key={`${spiel.id}`} bild={spiel}
                       wahl={laufend?.bild === spiel.id ? { ...wahl, teile: laufend.teile, form: laufend.form } : wahl}
                       gemerkt={laufend?.bild === spiel.id ? laufend.stand : null}
                       merken={(l) => { laufendMerken(l); setLaufend(l) }}
                       abbrechen={() => { laufendMerken(null); setLaufend(null); setSpiel(null) }}
                       vorlageAendern={(v) => setWahl((w) => ({ ...w, vorlage: v }))}
                       schliessen={() => setSpiel(null)} />}
    </div>
  )
}

/** Das Spiel im ganzen Fenster, über allem */
function Spiel({ bild, wahl, gemerkt, merken, vorlageAendern, schliessen, abbrechen }: {
  bild: PuzzleBild; wahl: Wahl; gemerkt: PuzzleStand | null; merken: (l: Laufend | null) => void; vorlageAendern: (v: boolean) => void; schliessen: () => void
  abbrechen: () => void
}) {
  const [frage, setFrage] = useState(false)
  const geloest = useRef(false)
  // der gemerkte Stand gilt nur beim ersten Aufbau, «Nochmal» beginnt neu
  const standJetzt = useRef(gemerkt)
  const flaeche = useRef<HTMLDivElement>(null)
  const feld = useRef<Spielfeld | null>(null)
  const konfetti = useRef<HTMLCanvasElement>(null)
  const [stand, setStand] = useState<[number, number]>([0, 0])
  const [fertig, setFertig] = useState(false)
  const [runde, setRunde] = useState(0)
  const [fehler, setFehler] = useState(false)
  const [vorlage, setVorlage] = useState(wahl.vorlage)
  // beim Start gilt, was gerade eingestellt ist, ohne dass das Umschalten das Spiel neu beginnt
  const vorlageJetzt = useRef(wahl.vorlage)

  // die Seite darunter steht still
  useEffect(() => {
    const vorher = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = vorher }
  }, [])

  useEffect(() => {
    let aus = false
    bildLaden(bild.url).then((img) => {
      if (aus || !flaeche.current) return
      feld.current = new Spielfeld(flaeche.current, {
        bild: img, teile: wahl.teile, form: wahl.form, vorlage: vorlageJetzt.current,
        beiStand: (g, a) => setStand([g, a]),
        beiEinrasten: () => antwortTon('richtig'),
        stand: standJetzt.current,
        // nach dem letzten Teil nichts mehr merken: sonst stand danach wieder «Weiterpuzzeln» (Michael, 2026-11-29: «Es steht Weiterpuzzlen obwohl es fertig ist»)
        beiAenderung: (s) => { if (!geloest.current) merken({ bild: bild.id, teile: wahl.teile, form: wahl.form, stand: s }) },
        beiFertig: () => {
          geloest.current = true
          merken(null)
          window.setTimeout(() => { antwortTon('bestwert'); if (konfetti.current) konfettiWerfen(konfetti.current) }, 250)
          window.setTimeout(() => setFertig(true), 1100)
        },
      })
    }).catch(() => { if (!aus) setFehler(true) })
    return () => { aus = true; feld.current?.beenden(); feld.current = null }
  }, [bild.url, wahl.teile, wahl.form, runde])

  function vorlageUm() {
    const neu = !vorlage
    vorlageJetzt.current = neu
    setVorlage(neu)
    feld.current?.vorlageZeigen(neu)
    vorlageAendern(neu)
  }

  const rund = 'rounded-lg border border-sbb-cloud bg-white/90 font-bold shadow-sm dark:border-sbb-iron dark:bg-sbb-midnight/90'
  return (
    <div className="fixed inset-0 z-[60] select-none overflow-hidden overscroll-none bg-sbb-milk text-sbb-black dark:bg-sbb-midnight dark:text-sbb-white"
         role="dialog" aria-label={`Puzzle: ${bild.titel}`}>
      <div ref={flaeche} className="absolute inset-0 touch-none" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[200000] flex items-start justify-between gap-2 p-2.5"
           style={{ paddingTop: 'calc(env(safe-area-inset-top) + 10px)', paddingLeft: 'calc(env(safe-area-inset-left) + 10px)', paddingRight: 'calc(env(safe-area-inset-right) + 10px)' }}>
        <button type="button" onClick={schliessen} className={`pointer-events-auto px-4 py-2.5 ${rund}`}>
          <span className="pfeil pfeil-links" aria-hidden="true">←</span> Bilder
        </button>
        <div className="flex items-center gap-2">
          {!fertig && (frage ? (
            <span className={`pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 ${rund}`} role="alertdialog" aria-label="Puzzle abbrechen?">
              <span className="px-1 text-sm">Abbrechen?</span>
              <button type="button" autoFocus onClick={abbrechen} className="rounded-lg bg-sbb-red px-3 py-1 text-sm font-bold text-white">Ja</button>
              <button type="button" onClick={() => setFrage(false)} className="rounded-lg border border-sbb-cloud px-3 py-1 text-sm dark:border-sbb-iron">Nein</button>
            </span>
          ) : (
            <button type="button" onClick={() => setFrage(true)} aria-label="Puzzle abbrechen" title="Puzzle abbrechen" className={`pointer-events-auto px-3 py-2.5 ${rund}`}>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          ))}
          <button type="button" onClick={vorlageUm} aria-pressed={vorlage} title="Bild blass im Rahmen"
                  aria-label="Bild blass im Rahmen zeigen" className={`pointer-events-auto px-3 py-2.5 ${rund} ${vorlage ? '' : 'opacity-60'}`}>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" fill="currentColor" />
              {!vorlage && <path d="M4 4l16 16" />}
            </svg>
          </button>
          <p className={`px-4 py-2.5 tabular-nums ${rund}`} aria-live="polite">{stand[0]} / {stand[1]}</p>
        </div>
      </div>
      {fehler && <p className="absolute inset-x-4 top-24 kachel p-4">Das Bild liess sich nicht laden.</p>}
      <canvas ref={konfetti} className="pointer-events-none absolute inset-0 z-[150000] size-full" />
      {/* gelöst: das ganze Bild so gross wie möglich über dem Spiel, darunter «Neues Bild» rot und «Nochmal» weiss (Michael, 2026-11-23: «wenn das letzte
          Teil gelegt wird und es korrekt ist, wäre es schön, wenn das Bild dann so groß wie möglich dargestellt wird. Rot sollte die Taste sein, wenn man ein
          neues Bild auswählen möchte, weiß die Taste, wenn man es nochmal wiederholen möchte») */}
      {fertig && (
        <div className="absolute inset-0 z-[200001] flex flex-col items-center justify-center gap-4 bg-sbb-milk p-3 dark:bg-sbb-midnight"
             style={{ paddingTop: 'calc(env(safe-area-inset-top) + 64px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)',
                      animation: 'puzzle-fertig 0.6s ease-out' }}>
          <style>{'@keyframes puzzle-fertig { from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: none } }'}</style>
          <img src={bild.url} alt={bild.titel} className="min-h-0 max-h-full w-full flex-initial rounded-lg object-contain shadow-lg" />
          <p className="text-2xl font-bold tracking-tight">Geschafft!</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" autoFocus onClick={schliessen}
                    className="rounded-lg bg-sbb-red px-5 py-3 font-bold text-white hover:bg-sbb-red125">Neues Bild</button>
            <button type="button" onClick={() => { standJetzt.current = null; geloest.current = false; setFertig(false); setRunde((r) => r + 1) }}
                    className="rounded-lg border border-sbb-cloud bg-white px-5 py-3 font-bold hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-charcoal dark:hover:border-sbb-white">
              Nochmal
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** kurz Konfetti in den Farben von Taktland */
export function konfettiWerfen(c: HTMLCanvasElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  c.width = c.clientWidth; c.height = c.clientHeight
  const farben = ['#a8102e', '#d63a55', '#5a5a5a', '#b35900', '#1d3f8a', '#2f7d4f']
  const zufall = (a: number, b: number) => a + Math.random() * (b - a)
  const stuecke = Array.from({ length: 150 }, () => ({
    x: c.width / 2 + zufall(-60, 60), y: c.height * 0.55, vx: zufall(-9, 9), vy: zufall(-19, -7),
    g: zufall(7, 14), w: zufall(0, 6), vw: zufall(-0.3, 0.3), f: farben[Math.floor(Math.random() * farben.length)],
  }))
  const t0 = performance.now()
  const bild = (t: number) => {
    if (!c.isConnected) return
    ctx.clearRect(0, 0, c.width, c.height)
    for (const s of stuecke) {
      s.vy += 0.38; s.vx *= 0.99; s.x += s.vx; s.y += s.vy; s.w += s.vw
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.w); ctx.fillStyle = s.f; ctx.fillRect(-s.g / 2, -s.g / 4, s.g, s.g / 2); ctx.restore()
    }
    if (t - t0 < 4000) requestAnimationFrame(bild); else ctx.clearRect(0, 0, c.width, c.height)
  }
  requestAnimationFrame(bild)
}

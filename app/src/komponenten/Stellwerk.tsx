/**
 * «Stellwerk» (docs/spielideen.md, Abschnitt 2; Michael, 2026-12-06): man ist Fahrdienstleiterin oder Fahrdienstleiter eines Bahnhofs und stellt die
 * Fahrstrassen mit zwei Tipps, Startsignal und Ziel. Fünf Levels nacheinander, ein ruhiger Modus ohne Zeitdruck. Die Logik in src/stellwerk.ts, das
 * Gleisbild in StellwerkBild.tsx. Gleisbilder, Züge, Fahrpläne und Punkte sind fürs Spiel erfunden; im Bau nur auf den eigenen Geräten.
 */
import { useEffect, useRef, useState } from 'react'
import { abfahrtsPfiff, antwortTon, knopfTon, reiterTon, tonSpielen } from '../audio'
import { useDunkel } from '../einstellungen'
import { partieMerken } from '../spielverlauf'
import {
  ABZUG_GLEIS, ABZUG_MIN, angekuendigt, aufloesen, ankunft, type Bilanz, bilanz, type Fortschritt, fortschrittLesen, fortschrittMerken, GUETER_TOLERANZ,
  brauchtFahrstrasse, gesperrt, moeglich, istGueter, LEVELS, minSek, offen, PUNKTE_ZUG, schritt, type Spiel, spielNeu, stellen, uhr, zielName, zufallsLevel, zugVor, type Zug,
} from '../stellwerk'
import { Klappe } from './Klappe'
import { useEchtesVollbild } from './Netzkarte'
import { SPIELEN_KNOPF } from './SpielKnopf'
import { SpielTitel } from './SpielTitel'
import { SpielVerlauf } from './SpielVerlauf'
import { Stern } from './Stern'
import { StellwerkBild } from './StellwerkBild'
import { Zurueck } from './Zurueck'

const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'
/** so viele Sekunden dauert eine Spielminute bei 1× (gewählt) */
const SEK_JE_MIN = 4
/** Tempo: 1× und 2× (seit 2026-12-07 ohne 4×, Michael: «etwas vereinfachen») */
const TEMPI = [1, 2] as const
/** Zufallsfahrplan in diesen Levels */
const ZUFALL_LEVELS = [2, 3]
type Tempo = typeof TEMPI[number]
/** so lange bleibt eine Rückmeldung stehen (gewählt) */
const MELDUNG_MS = 3500
const WEISS_KNOPF = 'min-h-12 rounded-lg border border-sbb-cloud bg-white px-6 font-bold hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white'

export function Stellwerk() {
  const [fort, setFort] = useState(fortschrittLesen)
  const [lvNr, setLvNr] = useState(() => {
    const f = fortschrittLesen()
    // das erste offene Level, das noch nicht drei Sterne hat
    return LEVELS.find((l) => offen(f, l.nr) && (f.beste[l.nr]?.sterne ?? 0) < 3)?.nr ?? 1
  })
  const [ruhig, setRuhig] = useState(false)
  const [zufaellig, setZufaellig] = useState(false)
  const [runde, setRunde] = useState(0)
  const [laeuft, setLaeuft] = useState(false)

  const lv = LEVELS.find((l) => l.nr === lvNr) ?? LEVELS[0]
  const darf = (nr: number) => ruhig || offen(fort, nr)

  const wahl = <T extends string | number | boolean>(titel: string, wert: T, optionen: Array<[T, string]>, setzen: (w: T) => void) => (
    <fieldset className="mt-5">
      <legend className={LEISE}>{titel}</legend>
      <div className="segmente mt-1.5 grid" style={{ gridTemplateColumns: `repeat(${optionen.length}, minmax(0, 1fr))` }}>
        {optionen.map(([w, t]) => (
          <button key={String(w)} type="button" aria-pressed={wert === w} onClick={() => { if (wert !== w) reiterTon(); setzen(w) }}
                  className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
        ))}
      </div>
    </fieldset>
  )

  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Stellwerk"><Anleitung /></SpielTitel>
      {laeuft ? (
        <Partie key={`${lv.nr}-${ruhig}-${runde}`} nr={lv.nr} ruhig={ruhig} zufaellig={zufaellig && ZUFALL_LEVELS.includes(lv.nr)}
                onEnde={setFort}
                onWeiter={(nr) => { setLvNr(nr); setRunde((r) => r + 1) }}
                onZurueck={() => setLaeuft(false)} />
      ) : (
        <>
          <p className="mt-3 max-w-prose leading-relaxed">
            Du bist im Stellwerk. Tippe einen Zug an, dann das Gleis, auf das er fahren soll.
          </p>
          <fieldset className="mt-5">
            <legend className={LEISE}>Level</legend>
            <div className="mt-1.5 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {LEVELS.map((l) => {
                const b = fort.beste[l.nr], frei = darf(l.nr), gewaehlt = l.nr === lvNr
                return (
                  <button key={l.nr} type="button" disabled={!frei} aria-pressed={gewaehlt}
                          onClick={() => { if (!gewaehlt) reiterTon(); setLvNr(l.nr) }}
                          className={`kachel kachel-link flex items-center gap-3 px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-45
                                      ${gewaehlt ? 'outline-2 outline-sbb-anthracite dark:outline-sbb-storm' : ''}`}>
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-lg font-bold
                                      ${gewaehlt ? 'bg-sbb-anthracite text-white' : 'bg-white text-sbb-black dark:bg-sbb-midnight dark:text-sbb-white'}`}>
                      {frei ? l.nr : <Schloss />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-tight">{l.name}</span>
                      <span className="block text-sm leading-tight text-sbb-metal dark:text-sbb-storm">
                        {frei ? l.kurz : `Erst Level ${l.nr - 1} mit einem Stern`}
                      </span>
                    </span>
                    {b && !ruhig && <span className="flex shrink-0" aria-label={`${b.sterne} von 3 Sternen`}>{[1, 2, 3].map((i) => <Stern key={i} voll={b.sterne >= i} />)}</span>}
                  </button>
                )
              })}
            </div>
          </fieldset>
          {wahl('Spielart', ruhig, [[false, 'Mit Fahrplan und Punkten'], [true, 'Ruhig, ohne Zeitdruck']], setRuhig)}
          {ZUFALL_LEVELS.includes(lv.nr) && wahl('Fahrplan', zufaellig, [[false, 'Wie immer'], [true, 'Zufällig, jedes Mal neu']], setZufaellig)}
          <p className={`mt-3 ${LEISE}`}>{lv.text}{ruhig ? ' Ruhig: keine Punkte, die Züge warten einfach.' : ''}</p>
          <div className="mt-5"><button type="button" className={SPIELEN_KNOPF} disabled={!darf(lv.nr)} onClick={() => setLaeuft(true)}>Spielen</button></div>
          <SpielVerlauf spiel="stellwerk" zugeklappt />
        </>
      )}
      <Klappe className="mt-6">
        <p className={LEISE}>
          Gleisbilder, Strecken, Züge, Fahrpläne (auch die zufälligen), Fahrzeiten, Störungen und Punkte sind fürs Spiel erfunden. Die Gestaltung des Gleisbilds ist gewählt, kein
          Abbild eines bestimmten Stellwerks oder Bahnhofs: Gleise hell, eine gestellte Fahrstrasse gelb, ein besetztes Gleis rot, Signale rot oder grün.
        </p>
        <p className={LEISE}>
          Erläuterung: Auf der Doppelspur in Level 5 bis 7 fahren die Züge links, wie in der Schweiz üblich. «Pünktlich» heisst hier weniger als eine Minute zu
          spät (fürs Spiel gewählt). Eine Spielminute dauert bei 1× vier Sekunden. Die Fahrstrassen lassen sich auch über die Signale stellen: zuerst das Startsignal, dann das Zielsignal.
        </p>
        <p className={LEISE}>Dein Fortschritt (Sterne je Level) bleibt nur auf diesem Gerät gespeichert.</p>
      </Klappe>
    </div>
  )
}

function Schloss() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-label="gesperrt">
      <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function Anleitung() {
  return (
    <div className="mt-2 max-w-prose space-y-2 leading-relaxed">
      <p><b>So geht es:</b> Tippe einen Zug an. Die Gleise, auf die er fahren kann, leuchten gelb. Tippe eines an, am besten das mit ✓, das er sich wünscht.
        Der Zug fährt los, die Weichen stellen sich selbst. Die Zeile über dem Gleisbild sagt dir immer, was als Nächstes zu tun ist.</p>
      <p><b>Abfahren:</b> Hat ein Zug am Perron gehalten, tippe ihn wieder an und dann die Ausfahrt («nach Osten»). Er fährt zur Abfahrtszeit laut Fahrplan.</p>
      <p><b>Farben:</b> gelb ist für einen Zug reserviert, rot ist besetzt. Ein Weg, der einen reservierten oder besetzten kreuzt, geht erst, wenn er wieder frei
        ist. Signale zeigen grün, wenn der Weg frei ist.</p>
      <p><b>Punkte:</b> je Zug {PUNKTE_ZUG}, je Minute Verspätung bei der Abfahrt {ABZUG_MIN} weniger, ein anderes Gleis als gewünscht {ABZUG_GLEIS} weniger
        (nicht, wenn es gesperrt war). Güterzüge dürfen {GUETER_TOLERANZ} Minuten länger brauchen. Ab 40 % ein Stern, ab 70 % zwei, ab 90 % drei; ein Stern
        öffnet das nächste Level.</p>
      <p><b>Ruhig:</b> ohne Uhr und Punkte, die Züge warten einfach. <b>Vollbild:</b> der Knopf mit den vier Ecken, auf dem Handy am besten quer.</p>
    </div>
  )
}

/** eine laufende Partie */
function Partie({ nr, ruhig, zufaellig, onEnde, onWeiter, onZurueck }: {
  nr: number; ruhig: boolean; zufaellig: boolean
  onEnde: (f: Fortschritt) => void
  onWeiter: (nr: number) => void
  onZurueck: () => void
}) {
  const [lv] = useState(() => { const l = LEVELS.find((x) => x.nr === nr)!; return zufaellig ? zufallsLevel(l) : l })
  const spiel = useRef<Spiel>(spielNeu(lv, ruhig))
  // nur beim Entwickeln: der Spielstand für Prüfskripte
  useEffect(() => { if (import.meta.env.DEV) (window as unknown as { stellwerk?: Spiel }).stellwerk = spiel.current }, [])
  const [voll, setVoll] = useState(false)
  useEchtesVollbild(voll, setVoll)
  const [fenster, setFenster] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const neu = () => setFenster({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', neu)
    return () => window.removeEventListener('resize', neu)
  }, [])
  const [, setTakt] = useState(0)
  const [tempo, setTempo] = useState<Tempo>(1)
  const [pause, setPause] = useState(false)
  const [wahlSig, setWahlSig] = useState<string | null>(null)
  // Rückmeldung auf einen Tipp oder eine Störung, einige Sekunden statt der Zeile «Was jetzt?»
  const [meldung, setMeldungRoh] = useState<{ text: string; bis: number; gut: boolean } | null>(null)
  // eine Erfolgsmeldung nur kurz, damit der nächste Schritt gleich wieder dasteht
  const setMeldung = (text: string, gut = false) => setMeldungRoh({ text, bis: performance.now() + (gut ? 1200 : MELDUNG_MS), gut })
  const [ergebnis, setErgebnis] = useState<Bilanz | null>(null)
  const nacht = useDunkel()
  const brett = useRef<HTMLDivElement>(null)
  const tempoRef = useRef(tempo)
  const pauseRef = useRef(pause)
  useEffect(() => { tempoRef.current = tempo; pauseRef.current = pause }, [tempo, pause])

  useEffect(() => {
    brett.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])

  // die Uhr des Spiels
  useEffect(() => {
    let vor = performance.now(), id = 0
    const lauf = (jetzt: number) => {
      const dtS = Math.min(0.1, (jetzt - vor) / 1000)
      vor = jetzt
      const s = spiel.current
      if (!pauseRef.current && !document.hidden && !s.fertig) {
        const daVor = s.zuege.filter((z) => z.status !== 'erwartet').length
        const abVor = s.zuege.filter((z) => z.abfahrt !== undefined).length
        schritt(s, (dtS * tempoRef.current) / SEK_JE_MIN)
        if (s.zuege.filter((z) => z.status !== 'erwartet').length > daVor) tonSpielen('ankunft')
        // ein Pfiff, wenn ein Reisezug nach dem Halt abfährt
        if (s.zuege.filter((z) => z.abfahrt !== undefined).length > abVor) abfahrtsPfiff(0.5)
        if (s.meldungen.length) { setMeldung(s.meldungen[s.meldungen.length - 1]); s.meldungen.length = 0 }
        if (s.fertig) {
          const b = bilanz(s)
          setErgebnis(b)
          setWahlSig(null)
          if (!ruhig) {
            partieMerken('stellwerk', b.punkte, b.moeglich, `Level ${lv.nr} · ${lv.name}${zufaellig ? ' · zufälliger Fahrplan' : ''}`)
            if (!zufaellig) onEnde(fortschrittMerken(lv.nr, b.punkte, b.sterne))
            antwortTon(b.sterne >= 3 ? 'bestwert' : b.sterne >= 1 ? 'richtig' : 'falsch')
          } else antwortTon('bestwert')
        }
        setTakt((t) => t + 1)
      }
      id = requestAnimationFrame(lauf)
    }
    id = requestAnimationFrame(lauf)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = spiel.current
  // nur die Ziele, die jetzt gehen, leuchten
  const ziele = new Set(wahlSig ? moeglich(s, wahlSig).map((f) => f.ziel) : [])

  const tipp = (id: string | null) => {
    if (s.fertig) return
    if (!id) { setWahlSig(null); return }
    if (wahlSig) {
      if (id === wahlSig) { setWahlSig(null); return }
      const fs = s.netz.strassen.find((f) => f.start === wahlSig && f.ziel === id)
      if (fs) {
        const z = zugVor(s, fs.start)
        const r = stellen(s, fs)
        // kurz und freundlich, wenn es geklappt hat
        setMeldung(r.ok && z ? `${z.plan.name} fährt ${fs.aus ? `nach ${zielName(z, s.netz)}` : fs.gleis ? `auf Gleis ${fs.gleis}` : 'weiter'}.` : r.text, r.ok)
        if (r.ok) { knopfTon(true); setWahlSig(null) } else antwortTon('falsch')
        setTakt((t) => t + 1)
        return
      }
    }
    if (!s.netz.signale.has(id)) { setMeldung(wahlSig ? 'Dorthin geht es nicht. Tippe ein gelb leuchtendes Gleis an.' : 'Tippe zuerst einen Zug an.'); return }
    const g = s.gestellt.find((x) => x.fs.start === id)
    if (g && wahlSig) {
      // bei gewähltem Start löst ein Tipp auf ein grünes Signal nichts auf, damit nichts aus Versehen verschwindet
      setWahlSig(null); setMeldung('Dieser Zug hat seinen Weg schon. Nochmals antippen löst ihn wieder auf.')
      return
    }
    if (g) {
      if (g.zug === null && aufloesen(s, id)) { setMeldung('Weg wieder aufgelöst.'); knopfTon(false) } else setMeldung('Dieser Zug fährt gerade.')
      setWahlSig(null); setTakt((t) => t + 1)
      return
    }
    if (!s.netz.strassen.some((f) => f.start === id)) { setMeldung('Von hier geht es nicht weiter.'); return }
    reiterTon()
    setWahlSig(id)
    setMeldungRoh(null)
  }

  const naechstes = LEVELS.find((l) => l.nr === nr + 1)
  const rueckGilt = !!meldung && performance.now() < meldung.bis
  const rueck = rueckGilt ? meldung.text : null
  const rueckFehler = rueckGilt && !meldung.gut
  const jetzt = rueck ?? wasJetzt(s, wahlSig)
  const sp = [...new Set([...gesperrt(s).values()].map((x) => x.text))]
  const bald = [...new Map(angekuendigt(s).map((x) => [x.text, x])).values()]
  // so hoch darf das Gleisbild werden: im Vollbild der ganze Bildschirm ohne Kopf- und Meldezeile, sonst gut die Hälfte (gewählt)
  const hoehe = voll ? Math.max(200, fenster.h - 118) : Math.max(260, Math.min(fenster.h * 0.58, 620))

  const steuerung = (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => setPause(!pause)} aria-pressed={pause}
              className="h-10 min-w-24 rounded-lg border border-sbb-cloud bg-white px-3 text-sm font-bold text-sbb-black hover:border-sbb-black aria-pressed:border-sbb-anthracite aria-pressed:bg-sbb-anthracite aria-pressed:text-white dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white dark:hover:border-sbb-white">
        {pause ? '▶ Weiter' : '❚❚ Pause'}
      </button>
      <div className="segmente grid w-32 grid-cols-3" role="group" aria-label="Tempo">
        {TEMPI.map((t) => (
          <button key={t} type="button" aria-pressed={tempo === t} onClick={() => { if (tempo !== t) reiterTon(); setTempo(t) }}
                  className="segment px-1 py-2 text-sm leading-tight">{t}×</button>
        ))}
      </div>
      <button type="button" onClick={() => { setVoll(!voll); knopfTon(!voll) }} aria-pressed={voll} aria-label={voll ? 'Vollbild beenden' : 'Vollbild'}
              title={voll ? 'Vollbild beenden' : 'Vollbild, auf dem Handy am besten quer'}
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-sbb-cloud bg-white text-sbb-black hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white dark:hover:border-sbb-white">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {voll ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
        </svg>
      </button>
    </div>
  )
  const bild = (
    <div ref={brett} className={`relative w-full scroll-mt-2 overflow-hidden rounded-lg ${voll ? 'bg-[#070a0e]' : 'mt-2 bg-[#10161d] dark:bg-[#070a0e]'}`}>
      <StellwerkBild s={s} wahl={wahlSig} ziele={ziele} nacht={nacht} hoehe={hoehe} onTipp={tipp} />
      {pause && !s.fertig && (
        <button type="button" onClick={() => setPause(false)} className="absolute inset-0 flex items-center justify-center bg-black/45 text-lg font-bold text-white">
          Pause · weiter
        </button>
      )}
    </div>
  )
  const stoerungen = (
    <>
      {sp.length > 0 && <p className="mt-1 text-sm font-bold text-[#b4530f] dark:text-[#ff8a3d]">{sp.join(' · ')}</p>}
      {bald.map((x) => <p key={x.text} className="mt-1 text-sm text-[#b4530f] dark:text-[#ff8a3d]">Angekündigt ab {uhr(x.von)}: {x.text}</p>)}
    </>
  )

  if (voll) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#070a0e] text-white"
           style={{ paddingLeft: 'calc(env(safe-area-inset-left) + 8px)', paddingRight: 'calc(env(safe-area-inset-right) + 8px)', paddingTop: 'calc(env(safe-area-inset-top) + 6px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 6px)' }}>
        <div className="flex flex-none items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xs text-sbb-storm">Level {lv.nr} · {lv.name}</div>
            {!ruhig && <div className="text-xl font-bold tabular-nums" aria-label="Uhrzeit im Spiel">{uhr(s.t)}</div>}
          </div>
          {steuerung}
        </div>
        <div className="flex min-h-0 flex-1 items-center overflow-hidden">{bild}</div>
        <p className="min-h-10 flex-none text-[15px] font-bold leading-snug text-white" aria-live="polite">{ergebnis ? 'Fertig! Schliesse das Vollbild für die Auswertung.' : jetzt}</p>
      </div>
    )
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <div className={LEISE}>Level {lv.nr} · {lv.name}{ruhig ? ' · ruhig' : ''}{zufaellig ? ' · zufälliger Fahrplan' : ''}</div>
          {!ruhig && <div className="text-2xl font-bold tabular-nums" aria-label="Uhrzeit im Spiel">{uhr(s.t)}</div>}
        </div>
        {steuerung}
      </div>
      {/* eine Zeile, die immer den nächsten Schritt sagt (seit 2026-12-07, Michael: «Kannst du Stellwerk etwas vereinfachen?») */}
      <p className={`mt-2 flex min-h-12 items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-bold leading-snug
                     ${rueckFehler ? 'bg-[#fdeee0] text-[#8a3d00] dark:bg-[#3a2410] dark:text-[#ffb070]' : 'bg-sbb-milk dark:bg-sbb-iron'}`} aria-live="polite">
        <span className="shrink-0 rounded bg-sbb-anthracite px-1.5 py-0.5 text-xs text-white">Was jetzt?</span>
        <span>{ergebnis ? 'Fertig!' : jetzt}</span>
      </p>
      {bild}
      {stoerungen}

      {ergebnis && <Ergebnis b={ergebnis} ruhig={ruhig} s={s} naechstes={naechstes && (ruhig || ergebnis.sterne >= 1) ? naechstes.nr : null}
                             onNeu={() => onWeiter(nr)} onWeiter={onWeiter} onZurueck={onZurueck} />}

      <h2 className="mt-5 text-lg font-bold">Fahrplan</h2>
      <ul className="kachel mt-2 divide-y divide-white px-3 dark:divide-sbb-charcoal md:columns-2 md:gap-8">
        {[...s.zuege].sort((a, b) => a.plan.an - b.plan.an || a.nr - b.nr).map((z) => <FahrplanZeile key={z.nr} z={z} s={s} />)}
      </ul>
      <p className={`mt-1.5 flex flex-wrap gap-x-3 ${LEISE}`}>
        {(['kommt', 'wartet', 'faehrt', 'gut', 'spaet'] as Zustand[]).filter((k) => !ruhig || k !== 'spaet').map((k) => (
          <span key={k} className="inline-flex items-center gap-1"><Punkt z={k} />{ZUSTAND[k].text}</span>
        ))}
      </p>
      {!ergebnis && (
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          <button type="button" onClick={() => onWeiter(nr)} className={`${LEISE} underline underline-offset-2`}>Neu beginnen</button>
          <button type="button" onClick={onZurueck} className={`${LEISE} underline underline-offset-2`}>Anderes Level</button>
        </div>
      )}
    </div>
  )
}

type Zustand = 'kommt' | 'wartet' | 'faehrt' | 'gut' | 'spaet'
/** Zustand eines Zugs als Farbpunkt (Farben gewählt) */
const ZUSTAND: Record<Zustand, { farbe: string; text: string }> = {
  kommt: { farbe: '#a8a8a8', text: 'kommt' }, wartet: { farbe: '#e8780e', text: 'wartet auf dich' }, faehrt: { farbe: '#2f7fd6', text: 'fährt oder hält' },
  gut: { farbe: '#2a9d55', text: 'am Ziel' }, spaet: { farbe: '#a8102e', text: 'zu spät' },
}
function Punkt({ z }: { z: Zustand }) {
  return <span aria-hidden="true" className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: ZUSTAND[z].farbe }} />
}

/** eine Zeile je Zug: Farbpunkt, Name, Ziel, Gleis, Abfahrt (seit 2026-12-07 statt zwei Zeilen mit Text) */
function FahrplanZeile({ z, s }: { z: Zug; s: Spiel }) {
  const p = z.plan
  const g = istGueter(z)
  const zustand: Zustand = z.status === 'fertig' ? (s.ruhig || (z.punkte ?? 0) >= 90 ? 'gut' : 'spaet')
    : z.status === 'erwartet' ? 'kommt'
      : brauchtFahrstrasse(s).includes(z) ? 'wartet' : 'faehrt'
  return (
    <li className={`flex break-inside-avoid items-center gap-2 py-2 text-sm ${z.status === 'fertig' ? 'opacity-60' : ''}`} title={ZUSTAND[zustand].text}>
      <Punkt z={zustand} />
      <span className="sr-only">{ZUSTAND[zustand].text}:</span>
      <span className="w-14 shrink-0 font-bold">{p.name}</span>
      <span className="min-w-0 flex-1 truncate">→ {zielName(z, s.netz)}</span>
      <span className="shrink-0 text-sbb-metal dark:text-sbb-storm">{g ? 'Güter' : `Gl. ${p.gleis}`}</span>
      {!s.ruhig && <span className="w-11 shrink-0 text-right tabular-nums">{uhr(p.ab + (p.spaet ?? 0))}</span>}
    </li>
  )
}

/** der nächste Schritt in einem Satz */
function wasJetzt(s: Spiel, wahlSig: string | null): string {
  if (s.fertig) return 'Fertig!'
  if (wahlSig) {
    const z = zugVor(s, wahlSig)
    const ziele = moeglich(s, wahlSig)
    const name = z ? z.plan.name : 'Der Zug'
    if (!ziele.length) return `Für ${name} ist gerade kein Weg frei. Tippe daneben und warte kurz.`
    const aus = ziele.find((f) => f.aus)
    if (aus && z) return `Wohin soll ${name}? Tippe «nach ${zielName(z, s.netz)}» an.`
    if (z && z.plan.gleis && !z.gehalten) {
      if (ziele.some((f) => f.gleis === z.plan.gleis)) return `Wohin soll ${name}? Tippe Gleis ${z.plan.gleis} an (mit ✓).`
      return `Gleis ${z.plan.gleis} ist besetzt. Tippe Gleis ${ziele[0].gleis} an.`
    }
    return `Wohin soll ${name}? Tippe ein gelb leuchtendes Gleis an.`
  }
  const warten = brauchtFahrstrasse(s)
  const z = warten.find((x) => moeglich(s, x.naechstes).length > 0)
  if (z) {
    const k = s.netz.knoten.get(z.plan.von)!
    const von = k.name ?? (k.x > 0 ? 'Osten' : 'Westen')
    if (!z.imBild) return `${z.plan.name} wartet im ${von}: tippe ihn an.`
    if (z.gehalten) return s.ruhig || s.t >= z.plan.ab ? `${z.plan.name} ist bereit zur Abfahrt: tippe ihn an.` : `${z.plan.name} fährt um ${uhr(z.plan.ab)} ab: tippe ihn an.`
    return `${z.plan.name} braucht den nächsten Weg: tippe ihn an.`
  }
  if (warten.length) return `${warten[0].plan.name} wartet, bis ein Weg frei wird.`
  const haelt = s.zuege.find((x) => x.status === 'haelt')
  if (haelt) return `${haelt.plan.name} hält an Gleis ${haelt.gleisIst ?? '?'}. Warte kurz.`
  const faehrt = s.zuege.find((x) => x.status === 'faehrt' && x.imBild)
  if (faehrt) return `${faehrt.plan.name} fährt. Warte kurz.`
  const kommt = s.zuege.filter((x) => x.status === 'erwartet').sort((a, b) => ankunft(a.plan) - ankunft(b.plan))[0]
  return kommt ? `Gleich kommt ${kommt.plan.name}${s.ruhig ? '' : ` um ${uhr(ankunft(kommt.plan))}`}.` : 'Warte kurz.'
}

function Ergebnis({ b, ruhig, s, naechstes, onNeu, onWeiter, onZurueck }: {
  b: Bilanz; ruhig: boolean; s: Spiel; naechstes: number | null
  onNeu: () => void; onWeiter: (nr: number) => void; onZurueck: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  const warte = s.zuege.reduce((a, z) => a + z.warteSumme, 0)
  return (
    <div ref={ref} className="kachel mt-3 px-4 py-4 text-center" aria-live="polite">
      <p className="text-2xl font-bold">{ruhig ? 'Alle Züge sind am Ziel!' : b.sterne >= 3 ? 'Ausgezeichnet!' : b.sterne >= 1 ? 'Geschafft!' : 'Noch nicht ganz.'}</p>
      {!ruhig && (
        <>
          <div className="mt-3 flex justify-center gap-4" aria-label={`${b.sterne} von 3 Sternen`}>
            {[1, 2, 3].map((i) => <span key={i} className="inline-block scale-150"><Stern voll={b.sterne >= i} /></span>)}
          </div>
          <dl className="mx-auto mt-4 grid max-w-sm grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-left">
            <dt className="text-sbb-metal dark:text-sbb-storm">Punkte</dt><dd className="text-right font-bold tabular-nums">{fmt(b.punkte)} von {fmt(b.moeglich)}</dd>
            <dt className="text-sbb-metal dark:text-sbb-storm">Pünktlich</dt><dd className="text-right font-bold tabular-nums">{b.puenktlich} von {b.reisezuege} Reisezügen</dd>
            <dt className="text-sbb-metal dark:text-sbb-storm">Vor Rot gewartet</dt><dd className="text-right font-bold tabular-nums">{minSek(warte)}</dd>
          </dl>
          {b.sterne < 1 && <p className={`mt-2 ${LEISE}`}>Für das nächste Level braucht es einen Stern.</p>}
        </>
      )}
      <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
        {naechstes && <button type="button" className={SPIELEN_KNOPF} onClick={() => onWeiter(naechstes)}>Nächstes Level</button>}
        <button type="button" onClick={onNeu} className={WEISS_KNOPF}>Nochmals</button>
        <button type="button" onClick={onZurueck} className={WEISS_KNOPF}>Alle Levels</button>
      </div>
    </div>
  )
}

/** Zahlen ab 1000 mit Apostroph */
const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "'")

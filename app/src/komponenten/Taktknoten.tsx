import { useEffect, useMemo, useRef, useState } from 'react'
import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'
import { SPIELEN_KNOPF } from './SpielKnopf'
import { Klappe } from './Klappe'
import { SpielVerlauf } from './SpielVerlauf'
import { partieMerken } from '../spielverlauf'
import { useDunkel } from '../einstellungen'
import { antwortTon, knopfTon, reiterTon } from '../audio'
import {
  type Anschluss, type Level, type Linie, type Stand, LEVELS, UMSTEIGEN_MIN, UMSTEIGEN_MAX, HALT_MIN, TOLERANZ_MIN,
  abfahrt, bewerten, ereignisse as ereignisseVon, fahrplan, fortschrittLesen, massnahmeUmschalten, mod, startStand, sterneMerken, zufallsLevel, zugLagen,
} from '../taktknoten'
import { GrosseUhr, minute, OK, TaktKarte, VERPASST } from './TaktknotenBilder'

const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'
const ROT = 'min-h-11 rounded-lg bg-sbb-red px-5 font-bold text-white hover:bg-sbb-red125'
const WEISS = 'min-h-11 rounded-lg border border-sbb-cement bg-white px-4 font-bold text-sbb-charcoal hover:bg-sbb-milk dark:border-sbb-iron dark:bg-sbb-charcoal dark:text-sbb-white dark:hover:bg-sbb-iron'
const PLUSMINUS = 'flex size-11 flex-none items-center justify-center rounded-lg border border-sbb-cement bg-white text-xl font-bold text-sbb-charcoal hover:bg-sbb-milk active:bg-sbb-cloud dark:border-sbb-iron dark:bg-sbb-charcoal dark:text-sbb-white dark:hover:bg-sbb-iron'
/** eine Stunde Abspielen dauert so viele Sekunden (gewählt) */
const STUNDE_S = 30

function Sterne({ n, gross = false }: { n: number; gross?: boolean }) {
  return (
    <span aria-label={`${n} von 3 Sternen`} className={`whitespace-nowrap ${gross ? 'text-3xl' : 'text-base'} leading-none tracking-wider`}>
      {[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className={i < n ? 'text-sbb-red dark:text-[#ff6b84]' : 'text-sbb-cement dark:text-sbb-iron'}>★</span>)}
    </span>
  )
}

/** Taktknoten: der Taktfahrplan als Rätsel (docs/spielideen.md, Abschnitt 1); Spielwelt erfunden, Logik in src/taktknoten.ts */
export function Taktknoten() {
  const [level, setLevel] = useState<Level | null>(null)
  const [fortschritt, setFortschritt] = useState(fortschrittLesen)
  const nr = level?.nr ?? null
  const oeffnen = (l: Level) => { setLevel(l); window.scrollTo({ top: 0 }) }
  const zufall = () => oeffnen(zufallsLevel(1 + Math.floor(Math.random() * 99_999)).level)

  const weiter = () => {
    const offen = LEVELS.find((l) => (fortschritt[l.nr] ?? 0) === 0) ?? LEVELS.find((l) => (fortschritt[l.nr] ?? 0) < 3) ?? LEVELS[0]
    oeffnen(offen)
  }

  return (
    <div className="px-4 pb-6">
      <Zurueck onClick={() => { if (level) { setLevel(null); setFortschritt(fortschrittLesen()) } else window.location.hash = '#/spiele' }}
               text={level ? 'Alle Levels' : 'Alle Spiele'} />
      <SpielTitel titel="Taktknoten"><Anleitung /></SpielTitel>
      {!level || nr === null
        ? <Menue fortschritt={fortschritt} weiter={weiter} zufall={() => { reiterTon(); zufall() }} waehlen={(n) => { reiterTon(); oeffnen(LEVELS[n - 1]) }} />
        : <LevelSpiel key={`${nr}-${level.titel}`} level={level}
                      fertig={() => setFortschritt(fortschrittLesen())}
                      naechstes={() => {
                        setFortschritt(fortschrittLesen())
                        if (nr === 0) zufall()
                        else if (nr < LEVELS.length) oeffnen(LEVELS[nr])
                        else setLevel(null)
                      }}
                      zurMenue={() => { setFortschritt(fortschrittLesen()); setLevel(null); window.scrollTo({ top: 0 }) }} />}

      <Klappe className="mt-8">
        <p className={`max-w-xl ${LEISE}`}>
          Die Spielwelt ist erfunden: Orte, Strecken, Fahrzeiten, Linien, Kreuzungsstellen und Baukosten gibt es so nicht. Nichts davon stammt aus den
          Daten von Taktland oder aus einem echten Fahrplan. Das Zufallsnetz wird auf dem Gerät gewürfelt; sein Ziel ist die Zahl Anschlüsse, die eine
          Suche des Spiels gefunden hat, darum ist es sicher erreichbar.
        </p>
        <p className={`max-w-xl ${LEISE}`}>
          Gewählte Spielregeln: Umsteigen braucht {UMSTEIGEN_MIN} bis {UMSTEIGEN_MAX} Minuten, ein Zug hält {HALT_MIN} Minuten (in Knoten, wo es angegeben
          ist, länger), die Gegenrichtung fährt spiegelbildlich zur Minute 0, Begegnungen auf einspurigen Strecken müssen auf {TOLERANZ_MIN} Minute genau an
          einem Ort oder einer Kreuzungsstelle liegen.
        </p>
      </Klappe>
    </div>
  )
}

function Anleitung() {
  return (
    <div className="mt-3 max-w-xl space-y-2 leading-relaxed">
      <p>
        Auf einer kleinen, erfundenen Karte fahren Linien hin und her, jede im Stunden- oder Halbstundentakt. Du stellst je Linie die Abfahrt am ersten
        Ort ein, mit <b>−</b> und <b>+</b> oder dem Schieber. Ziel: An den Orten soll man umsteigen können.
      </p>
      <p>
        <b>Anschluss:</b> Zwischen der Ankunft der einen Linie und der Abfahrt der anderen liegen {UMSTEIGEN_MIN} bis {UMSTEIGEN_MAX} Minuten. Weniger reicht
        nicht zum Umsteigen, mehr ist zu langes Warten.
      </p>
      <p>
        <b>Taktuhr:</b> Jeder Ort ist eine Uhr mit 60 Minuten. Striche innen sind Ankünfte, Striche aussen Abfahrten, in der Farbe der Linie. Grün ist der
        Ring, wenn alle Anschlüsse dort klappen, rot, wenn einer fehlt. Tippe einen Ort an, dann erscheint seine Taktuhr gross, mit den Umsteigezeiten als
        Bogen.
      </p>
      <p>
        <b>Gegenrichtung:</b> Im Spiel fährt jede Linie zurück spiegelbildlich zur Minute 0. Fährt sie hin zur Minute 05 ab, kommt sie zurück zur Minute 55
        an. Darum gilt jeder Anschluss auch umgekehrt, und die Züge einer Linie begegnen sich unterwegs immer zur Minute 00 oder 30.
      </p>
      <p>
        <b>Einspurig</b> (dicke Linie): Dort dürfen sich Züge nur in einem Ort oder an einer Kreuzungsstelle begegnen (Linse auf der Strecke). Eine Begegnung
        auf offener Strecke zeigt ein rotes Kreuz.
      </p>
      <p>
        <b>Bauen:</b> Manche Levels haben Bausteine für Massnahmen: Strecke ausbauen, schnellere Züge, Halt streichen, Kreuzungsstelle bauen. Tippe eine
        Massnahme nochmals an, um sie zurückzunehmen.
      </p>
      <p>
        <b>Sterne:</b> einer fürs Ziel, einer für die Bonuszahl an Anschlüssen (wo es eine gibt, sonst mit dem Ziel), einer, wenn du nicht mehr Bausteine
        brauchst als nötig. «Stunde abspielen» zeigt die Züge eine Stunde lang auf der Karte.
      </p>
      <p className={LEISE}>
        Erläuterung: Im Taktfahrplan fahren Züge jede Stunde oder halbe Stunde zur selben Minute. In einem Knoten kommen mehrere Linien kurz vor einer
        bestimmten Minute an und fahren kurz danach wieder ab; so passen die Anschlüsse in alle Richtungen.
      </p>
    </div>
  )
}

function Menue({ fortschritt, weiter, waehlen, zufall }: { fortschritt: Record<number, number>; weiter: () => void; waehlen: (n: number) => void; zufall: () => void }) {
  const summe = LEVELS.reduce((s, l) => s + (fortschritt[l.nr] ?? 0), 0)
  return (
    <>
      <p className="mt-2 max-w-xl leading-relaxed">
        Stell die Abfahrten so, dass die Züge in den Knoten aufeinander warten: kurz vor der vollen Stunde an, kurz danach weiter. Fünf Rätsel, vom ersten
        Knoten bis zum kleinen Netz.
      </p>
      <button type="button" onClick={weiter} className={`mt-4 ${SPIELEN_KNOPF}`}>Spielen</button>
      <p className={`mt-6 ${LEISE}`}>Levels · {summe} von {LEVELS.length * 3} Sternen</p>
      <ol className="kachelliste mt-2 max-w-2xl">
        {LEVELS.map((l) => (
          <li key={l.nr}>
            <button type="button" onClick={() => waehlen(l.nr)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left">
              <span className="flex size-8 flex-none items-center justify-center rounded-full bg-white text-sm font-bold dark:bg-sbb-iron">{l.nr}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{l.titel}</span>
                <span className={`block ${LEISE}`}>{l.ziel} {l.ziel === 1 ? 'Anschluss' : 'Anschlüsse'}{l.budget ? ` · ${l.budget} ${l.budget === 1 ? 'Baustein' : 'Bausteine'}` : ''}</span>
              </span>
              <Sterne n={fortschritt[l.nr] ?? 0} />
            </button>
          </li>
        ))}
      </ol>
      <div className="kachel mt-4 max-w-2xl p-4">
        <p className="font-bold">Zufallsnetz</p>
        <p className={`mt-1 ${LEISE}`}>Ein gewürfeltes Netz mit drei oder vier Linien. Das Spiel sucht vorher selbst eine Lösung, das Ziel ist also immer erreichbar.</p>
        <button type="button" onClick={zufall} className={`mt-3 ${WEISS}`}>Netz würfeln</button>
      </div>
      <SpielVerlauf spiel="taktknoten" zugeklappt />
    </>
  )
}

/** Fahrplan einer Linie kurz: «Minutenau :05 → Taktwil :22» */
function FahrplanZeile({ level, stand, linie }: { level: Level; stand: Stand; linie: Linie }) {
  const d = abfahrt(stand, linie)
  const h = fahrplan(level, stand, linie)
  const name = (k: string) => level.knoten.find((x) => x.id === k)!.name
  const hin = h.filter((x) => x.haelt).map((x, i, l) => {
    const zeit = i === 0 ? minute(d + x.ab) : i === l.length - 1 ? minute(d + x.an) : `${minute(d + x.an)}/${minute(d + x.ab)}`
    return `${name(x.knoten)} ${zeit}`
  })
  const rueck = [...h].reverse().filter((x) => x.haelt).map((x, i, l) => {
    const zeit = i === 0 ? minute(-(d + x.an)) : i === l.length - 1 ? minute(-(d + x.ab)) : `${minute(-(d + x.ab))}/${minute(-(d + x.an))}`
    return `${name(x.knoten)} ${zeit}`
  })
  const gestrichen = h.filter((x) => !x.haelt).map((x) => name(x.knoten))
  return (
    <div className={`mt-2 space-y-0.5 ${LEISE} tabular-nums`}>
      <p>{hin.join(' → ')}</p>
      <p>{rueck.join(' → ')}</p>
      {gestrichen.length > 0 && <p>ohne Halt in {gestrichen.join(', ')}</p>}
    </div>
  )
}

function anschlussText(level: Level, a: Anschluss) {
  const name = (k: string) => level.knoten.find((x) => x.id === k)!.name
  const linie = (l: string) => level.linien.find((x) => x.id === l)!.name
  return `${linie(a.an.linie)} aus ${name(a.an.von)} → ${linie(a.ab.linie)} nach ${name(a.ab.nach)}`
}

function LevelSpiel({ level, fertig, naechstes, zurMenue }: { level: Level; fertig: () => void; naechstes: () => void; zurMenue: () => void }) {
  const dunkel = useDunkel()
  const [stand, setStand] = useState<Stand>(() => startStand(level))
  const [gewaehlt, setGewaehlt] = useState(() => {
    const zahl = new Map<string, number>()
    for (const l of level.linien) for (const k of l.weg) zahl.set(k, (zahl.get(k) ?? 0) + 1)
    return [...zahl.entries()].sort((a, b) => b[1] - a[1])[0][0]
  })
  const [tau, setTau] = useState<number | null>(null)
  const [tipp, setTipp] = useState(false)
  const [ergebnis, setErgebnis] = useState<{ sterne: number; neu: boolean } | null>(null)
  const [knapp, setKnapp] = useState<string | null>(null)
  const bew = useMemo(() => bewerten(level, stand), [level, stand])
  const ev = useMemo(() => ereignisseVon(level, stand), [level, stand])
  const zuege = useMemo(() => (tau === null ? null : zugLagen(level, stand, tau)), [level, stand, tau])
  const warGeloest = useRef(false)
  const rafRef = useRef(0)

  const warErreicht = useRef(bew.erreicht)
  useEffect(() => {
    if (bew.geloest && !warGeloest.current) antwortTon('richtig')
    else if (bew.erreicht > warErreicht.current) reiterTon()
    warGeloest.current = bew.geloest
    warErreicht.current = bew.erreicht
  }, [bew.geloest, bew.erreicht])

  // auf Handy und Tablet: ist die Karte nach oben weggerollt, bleibt oben eine Leiste mit kleiner Karte und Taktuhr stehen
  const karteRef = useRef<HTMLDivElement>(null)
  const spielRef = useRef<HTMLDivElement>(null)
  const [leiste, setLeiste] = useState(false)
  useEffect(() => {
    let raf = 0
    const pruefen = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const k = karteRef.current?.getBoundingClientRect(), sp = spielRef.current?.getBoundingClientRect()
        setLeiste(!!k && !!sp && window.innerWidth < 1280 && k.bottom < 0 && sp.bottom > 320)
      })
    }
    pruefen()
    window.addEventListener('scroll', pruefen, { passive: true })
    window.addEventListener('resize', pruefen)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', pruefen); window.removeEventListener('resize', pruefen) }
  }, [ergebnis])

  // beim Abspielen ein leiser Ton, wenn ein Zug ankommt und dort ein Anschluss klappt
  const ankunftZeiten = useMemo(() => {
    const takt = new Map(level.linien.map((l) => [l.id, l.takt]))
    const t: number[] = []
    for (const a of bew.anschluesse) {
      if (!a.ok) continue
      for (const m of [a.anMin, mod(-a.abMin, 60)]) {
        const p = takt.get(a.an.linie) === 30 || takt.get(a.ab.linie) === 30 ? 30 : 60
        for (let x = m % p; x < 60; x += p) t.push(x)
      }
    }
    return [...new Set(t)]
  }, [level, bew.anschluesse])
  const zeitenRef = useRef(ankunftZeiten)
  zeitenRef.current = ankunftZeiten
  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  const abspielen = () => {
    if (tau !== null) { cancelAnimationFrame(rafRef.current); setTau(null); return }
    const t0 = performance.now()
    let vorher = -1
    const schritt = (t: number) => {
      const m = ((t - t0) / 1000 / STUNDE_S) * 60
      if (m >= 60) { setTau(null); return }
      if (zeitenRef.current.some((x) => x > vorher && x <= m)) reiterTon()
      vorher = m
      setTau(m)
      rafRef.current = requestAnimationFrame(schritt)
    }
    rafRef.current = requestAnimationFrame(schritt)
  }

  const setzen = (linie: string, d: number) => setStand((s) => ({ ...s, abfahrt: { ...s.abfahrt, [linie]: mod(d, 60) } }))
  const bauen = (id: string) => {
    const neu = massnahmeUmschalten(level, stand, id)
    if (!neu) { setKnapp(id); window.setTimeout(() => setKnapp((k) => (k === id ? null : k)), 2200); antwortTon('falsch'); return }
    knopfTon(!stand.gebaut.includes(id))
    setStand(neu)
  }
  const abschliessen = () => {
    const neu = level.nr > 0 && sterneMerken(level.nr, bew.sterne)
    partieMerken('taktknoten', bew.sterne, 3, level.nr > 0 ? `Level ${level.nr} · ${level.titel}` : 'Zufallsnetz')
    if (neu) antwortTon('bestwert')
    setErgebnis({ sterne: bew.sterne, neu })
    fertig()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const ok = dunkel ? OK.nacht : OK.hell, rot = dunkel ? VERPASST.nacht : VERPASST.hell
  const frei = level.budget - bew.kosten
  const ortName = level.knoten.find((k) => k.id === gewaehlt)?.name ?? ''
  const hierAn = bew.anschluesse.filter((a) => a.knoten === gewaehlt)

  const uhr = (
    <div className="kachel p-4">
      <p className="font-bold">Taktuhr {ortName}</p>
      <p className={LEISE}>Innen Ankünfte, aussen Abfahrten. Zieh einen Strich am Punkt um die Uhr, um die Abfahrt seiner Linie zu verstellen. Tippe auf der Karte einen anderen Ort an.</p>
      <div className="mt-2"><GrosseUhr level={level} ereignisse={ev} anschluesse={bew.anschluesse} knoten={gewaehlt} dunkel={dunkel} ziehen={setzen} /></div>
      {hierAn.length === 0 && <p className={`mt-2 ${LEISE}`}>Hier kann man nicht umsteigen.</p>}
    </div>
  )

  if (ergebnis) {
    return (
      <div className="mt-4 max-w-xl">
        <div className="kachel p-5" aria-live="polite">
          <p className={LEISE}>{level.nr > 0 ? `Level ${level.nr} · ` : ''}{level.titel}</p>
          <p className="mt-2"><Sterne n={ergebnis.sterne} gross /></p>
          <p className="mt-3 text-lg font-bold">{bew.erreicht} {bew.erreicht === 1 ? 'Anschluss' : 'Anschlüsse'}, {bew.kosten} {bew.kosten === 1 ? 'Baustein' : 'Bausteine'}</p>
          {ergebnis.neu && <p className="mt-1 font-bold text-sbb-green dark:text-[#4cd48a]">Neuer Bestwert für dieses Level!</p>}
          <ul className={`mt-3 space-y-1 ${LEISE}`}>
            <li>★ Ziel: {level.ziel} {level.ziel === 1 ? 'Anschluss' : 'Anschlüsse'}</li>
            <li>{bew.erreicht >= (level.bonus ?? level.ziel) ? '★' : '☆'} {level.bonus ? `Bonus: ${level.bonus} Anschlüsse` : 'Bonus: mit dem Ziel erreicht'}</li>
            <li>{bew.kosten <= level.par ? '★' : '☆'} höchstens {level.par} {level.par === 1 ? 'Baustein' : 'Bausteine'}</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {level.nr === 0
              ? <button type="button" onClick={naechstes} className={ROT}>Neues Zufallsnetz</button>
              : level.nr < LEVELS.length
              ? <button type="button" onClick={naechstes} className={ROT}>Nächstes Level</button>
              : <button type="button" onClick={zurMenue} className={ROT}>Alle Levels</button>}
            <button type="button" onClick={() => setErgebnis(null)} className={WEISS}>Weiter tüfteln</button>
          </div>
        </div>
        <SpielVerlauf spiel="taktknoten" />
      </div>
    )
  }

  return (
    <div className="mt-3" ref={spielRef}>
      {leiste && (
        <div className="fixed inset-x-0 top-0 z-30 border-b border-sbb-cloud bg-white/95 px-3 pb-2 pt-1.5 shadow-md backdrop-blur dark:border-sbb-iron dark:bg-sbb-midnight/95 xl:hidden"
             aria-label="Karte und Taktuhr">
          <p className="text-sm font-bold">
            <span style={{ color: bew.erreicht >= level.ziel ? ok : undefined }}>Anschlüsse {bew.erreicht} von {level.ziel}</span>
            {bew.konflikte > 0 && <span style={{ color: rot }}> · {bew.konflikte} auf offener Strecke</span>}
            {bew.geloest && <span style={{ color: ok }}> · Ziel erreicht</span>}
          </p>
          <div className="mx-auto mt-1 grid max-w-xl grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center gap-2">
            <div className="overflow-hidden rounded-md">
              <TaktKarte level={level} stand={stand} bew={bew} ereignisse={ev} dunkel={dunkel} gewaehlt={gewaehlt}
                         waehlen={(k) => { if (k !== gewaehlt) reiterTon(); setGewaehlt(k) }} zuege={zuege} tau={tau} />
            </div>
            <GrosseUhr level={level} ereignisse={ev} anschluesse={bew.anschluesse} knoten={gewaehlt} dunkel={dunkel} ziehen={setzen} klein />
          </div>
        </div>
      )}
      <p className={LEISE}>{level.nr > 0 ? `Level ${level.nr} von ${LEVELS.length}` : 'Gewürfelt'}</p>
      <h2 className="text-xl font-bold">{level.titel}</h2>
      <p className="mt-1 max-w-2xl leading-relaxed">{level.aufgabe}</p>

      {/* Stand: Anschlüsse, Begegnungen, Bausteine */}
      <div className="mt-3 flex flex-wrap gap-2 text-sm" aria-live="polite">
        <span className="kachel px-3 py-1.5 font-bold" style={{ color: bew.erreicht >= level.ziel ? ok : undefined }}>
          Anschlüsse {bew.erreicht} von {level.ziel}{level.bonus ? ` (Bonus ${level.bonus})` : ''}
        </span>
        {bew.kreuzungen.length > 0 && (
          <span className="kachel px-3 py-1.5 font-bold" style={{ color: bew.konflikte ? rot : ok }}>
            {bew.konflikte ? `${bew.konflikte} ${bew.konflikte === 1 ? 'Begegnung' : 'Begegnungen'} auf offener Strecke` : 'Kreuzungen passen'}
          </span>
        )}
        {level.budget > 0 && <span className="kachel px-3 py-1.5">Bausteine {frei} von {level.budget} frei</span>}
      </div>

      {bew.geloest && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-sbb-green-bg p-3 dark:bg-[#12301f]">
          <p className="font-bold text-sbb-green dark:text-[#4cd48a]">Ziel erreicht</p>
          <Sterne n={bew.sterne} />
          <button type="button" onClick={abschliessen} className={`${ROT} ml-auto`}>Level abschliessen</button>
        </div>
      )}

      <div className="mt-4 grid gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start">
        <div className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <div ref={karteRef} className="overflow-hidden rounded-lg">
            <TaktKarte level={level} stand={stand} bew={bew} ereignisse={ev} dunkel={dunkel} gewaehlt={gewaehlt}
                       waehlen={(k) => { if (k !== gewaehlt) reiterTon(); setGewaehlt(k) }} zuege={zuege} tau={tau} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={abspielen} className={WEISS} aria-pressed={tau !== null}>{tau !== null ? '■ Anhalten' : '▶ Stunde abspielen'}</button>
            <button type="button" onClick={() => { setTipp(!tipp) }} className={WEISS} aria-expanded={tipp}>Tipp</button>
            <button type="button" onClick={() => { setStand(startStand(level)); knopfTon(false) }} className={WEISS}>Neu beginnen</button>
          </div>
          {tipp && <p className="kachel max-w-2xl p-3 text-sm leading-relaxed">{level.tipp}</p>}
          <div className="hidden xl:block">{uhr}</div>
        </div>

        <div className="min-w-0 space-y-4">
          <section aria-label="Linien">
            <h3 className="font-bold">Abfahrten</h3>
            <ul className="mt-2 space-y-2">
              {level.linien.map((l) => {
                const d = abfahrt(stand, l)
                const erster = level.knoten.find((k) => k.id === l.weg[0])!.name
                return (
                  <li key={l.id} className="kachel p-3">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-6 flex-none rounded-sm" style={{ background: dunkel ? l.farbeNacht : l.farbe }} aria-hidden="true" />
                      <span className="font-bold">{l.name}</span>
                      <span className={LEISE}>{l.takt === 30 ? 'Halbstundentakt' : 'Stundentakt'}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" className={PLUSMINUS} aria-label={`${l.name} eine Minute früher`} onClick={() => setzen(l.id, d - 1)}>−</button>
                      <div className="min-w-0 flex-1 text-center">
                        <span className={`block ${LEISE}`}>ab {erster}</span>
                        <span className="block text-2xl font-bold tabular-nums">{minute(d)}</span>
                      </div>
                      <button type="button" className={PLUSMINUS} aria-label={`${l.name} eine Minute später`} onClick={() => setzen(l.id, d + 1)}>+</button>
                    </div>
                    <input type="range" min={0} max={59} step={1} value={d} aria-label={`Abfahrt ${l.name} ab ${erster}`}
                           onChange={(e) => setzen(l.id, Number(e.target.value))}
                           className="mt-2 w-full" style={{ accentColor: dunkel ? l.farbeNacht : l.farbe }} />
                    <FahrplanZeile level={level} stand={stand} linie={l} />
                  </li>
                )
              })}
            </ul>
          </section>

          <div className="xl:hidden">{uhr}</div>

          {level.massnahmen.length > 0 && (
            <section aria-label="Bauen">
              <h3 className="font-bold">Bauen</h3>
              <p className={LEISE}>{frei} von {level.budget} {level.budget === 1 ? 'Baustein' : 'Bausteinen'} frei. Nochmals tippen nimmt eine Massnahme zurück.</p>
              <ul className="mt-2 space-y-2">
                {level.massnahmen.map((m) => {
                  const an = stand.gebaut.includes(m.id)
                  return (
                    <li key={m.id}>
                      <button type="button" aria-pressed={an} onClick={() => bauen(m.id)}
                              className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${an ? 'bg-sbb-anthracite text-white' : 'kachel kachel-link'}`}>
                        <span className="min-w-0 flex-1 text-sm leading-snug">{m.text}</span>
                        <span className="flex-none text-sm font-bold">{an ? 'gebaut' : `${m.kosten} ${m.kosten === 1 ? 'Baustein' : 'Bausteine'}`}</span>
                      </button>
                      {knapp === m.id && <p className="mt-1 text-sm font-bold text-sbb-red dark:text-[#ff6b84]">Dafür reichen die Bausteine nicht. Nimm zuerst eine andere Massnahme zurück.</p>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <section aria-label="Anschlüsse">
            <h3 className="font-bold">Anschlüsse</h3>
            <p className={LEISE}>Je Zeile gilt auch die Gegenrichtung, mit derselben Umsteigezeit.</p>
            <ul className="mt-2 space-y-1.5">
              {level.knoten.filter((k) => bew.anschluesse.some((a) => a.knoten === k.id)).flatMap((k) =>
                bew.anschluesse.filter((a) => a.knoten === k.id).map((a, i) => (
                  <li key={`${k.id}-${i}`}>
                    <button type="button" onClick={() => setGewaehlt(k.id)} className="kachel kachel-link flex w-full items-start gap-2 px-3 py-2 text-left text-sm">
                      <span className="mt-1 size-3 flex-none rounded-full" style={{ background: a.ok ? ok : rot }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="font-bold">{k.name}:</span> {anschlussText(level, a)}
                        <span className="block tabular-nums" style={{ color: a.ok ? ok : rot }}>
                          an {minute(a.anMin)}, ab {minute(a.abMin)}: {a.warte} Min. · {a.ok ? 'erreicht' : a.warte < UMSTEIGEN_MIN ? 'zu knapp' : 'zu lange warten'}
                        </span>
                      </span>
                    </button>
                  </li>
                )))}
            </ul>
            {bew.kreuzungen.some((k) => !k.ok) && (
              <p className="mt-2 text-sm font-bold" style={{ color: rot }}>
                {bew.kreuzungen.filter((k) => !k.ok).map((k) => {
                  const kante = level.kanten.find((x) => x.id === k.kante)!
                  const a = level.knoten.find((x) => x.id === kante.a)!.name, b = level.knoten.find((x) => x.id === kante.b)!.name
                  return `Linie ${level.linien.find((x) => x.id === k.linie)!.name}: Begegnung zur Minute ${minute(k.tau)} zwischen ${a} und ${b}, ohne Kreuzungsstelle.`
                }).join(' ')}
              </p>
            )}
          </section>

          {level.erlaeuterung && <p className={`max-w-2xl ${LEISE}`}>{level.erlaeuterung}</p>}
        </div>
      </div>
    </div>
  )
}

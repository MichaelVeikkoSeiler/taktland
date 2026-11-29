/**
 * Tagesfahrt, Halt 1 «Wortzug» (Michael, 2026-11-29: «Rangieren light»): oben das Abstellgleis mit den Wagen in gemischter
 * Reihenfolge, je Wagen ein Buchstabe des gesuchten Bahnhofs, unten das Hauptgleis mit der Lok und so vielen leeren Plätzen,
 * wie der Name Buchstaben hat. Einen Wagen auf einen Platz ziehen oder antippen (er rollt an den nächsten freien Platz),
 * einen platzierten Wagen zurück aufs Abstellgleis ziehen oder auf einen anderen Platz (dann tauschen sie), ein Tipp nimmt ihn
 * zurück. Gleiche Buchstaben sind austauschbar: gewertet wird das Wort. Stimmt es, pfeift die Lok und der Zug fährt ab.
 * Ziehen wie im Fahrplan-Puzzle (PuzzleWahl in Fahrplanspiele.tsx): Pointer Events mit Pointer Capture.
 */
import { type PointerEvent as Zeiger, useLayoutEffect, useRef, useState } from 'react'
import { abfahrtsPfiff, antwortTon, knopfTon } from '../audio'
import { type Aufgaben, buchstaben, type Laufend, WORT_HILFE_ABZUG, wortPunkte } from '../tagesfahrt'
import { LOKS } from '../gleisbauFahrzeuge'
import { HaltErgebnis, LEISE, ROT, WEISS, wenigBewegung } from './Tagesfahrt'

type Wort = Laufend['wort']
interface Rechteck { x: number; y: number; w: number; h: number }

/** so lange rollt ein Wagen an seinen Platz (gewählt) */
const ROLLEN_MS = 420
/** so lange fährt der fertige Zug ab (gewählt) */
const ABFAHRT_MS = 1900

export function Wortzug({ auf, zustand, punkte, setZustand, loesen, weiter, letzter }: {
  auf: Aufgaben; zustand: Wort; punkte: number | null
  setZustand: (w: Wort) => void; loesen: (p: number, w: Wort) => void; weiter: () => void; letzter: boolean
}) {
  const wort = buchstaben(auf.a.name)
  const n = wort.length
  const { plaetze, hilfen, fest, aufgegeben } = zustand
  const fest2 = zustand.fest2 ?? null
  // ältere Stände kannten nur «zuerst Kanton, dann erster Buchstabe»
  const kanton = zustand.kanton ?? hilfen >= 1
  const istFest = (k: number) => k === fest || k === fest2
  const geloest = punkte !== null
  const feld = useRef<HTMLDivElement | null>(null)
  const [masse, setMasse] = useState<{ abstell: Rechteck[]; platz: Rechteck[]; oben: Rechteck; breite: number } | null>(null)
  const [zug, setZug] = useState<{ k: number; von: number; x: number; y: number; x0: number; y0: number; dx: number; dy: number; fx: number; fy: number; los: boolean } | null>(null)
  const gezogen = useRef(false)
  const [abfahrt, setAbfahrt] = useState<'nein' | 'wartet' | 'faehrt' | 'weg'>('nein')
  const [frage, setFrage] = useState(false)
  const ruhig = wenigBewegung()

  // die Plätze messen, nach jedem Bild und wenn sich die Breite ändert
  useLayoutEffect(() => {
    const el = feld.current
    if (!el) return
    const messen = () => {
      const r = el.getBoundingClientRect()
      const rel = (e: Element): Rechteck => { const q = e.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height } }
      const abstell = [...el.querySelectorAll('[data-abstell]')].map(rel)
      const platz = [...el.querySelectorAll('[data-platz]')].map(rel)
      const oben = el.querySelector('[data-abstellgleis]')
      if (oben) setMasse({ abstell, platz, oben: rel(oben), breite: r.width })
    }
    messen()
    const ro = new ResizeObserver(messen)
    ro.observe(el)
    return () => ro.disconnect()
  }, [n])

  const setzen = (neu: number[], ankunft: boolean) => {
    window.setTimeout(() => knopfTon(ankunft), ruhig ? 0 : ROLLEN_MS - 40)
    const w = { ...zustand, plaetze: neu }
    if (neu.every((k) => k >= 0) && neu.map((k) => auf.wagen[k]).join('') === wort.join('')) {
      setAbfahrt('wartet')
      loesen(wortPunkte(hilfen, false), w)
      window.setTimeout(() => {
        antwortTon('richtig')
        abfahrtsPfiff(1)
        setAbfahrt('faehrt')
        window.setTimeout(() => setAbfahrt('weg'), ruhig ? 0 : ABFAHRT_MS)
      }, ruhig ? 0 : ROLLEN_MS + 150)
    } else setZustand(w)
  }

  /** Wagen k nach Platz ziel (-1: zurück aufs Abstellgleis); ein belegter Platz tauscht oder schickt den Wagen dort zurück */
  const schieben = (k: number, ziel: number) => {
    if (geloest || istFest(k) || (ziel >= 0 && (ziel === platzVon(fest) || ziel === platzVon(fest2)))) return
    const neu = [...plaetze]
    const von = neu.indexOf(k)
    if (von >= 0) neu[von] = -1
    if (ziel >= 0) {
      const alt = neu[ziel]
      neu[ziel] = k
      if (alt >= 0 && von >= 0) neu[von] = alt
    }
    setzen(neu, ziel >= 0)
  }
  const platzVon = (f: number | null) => (f === null ? -1 : plaetze.indexOf(f))

  const antippen = (k: number) => {
    if (gezogen.current) { gezogen.current = false; return }
    if (geloest || istFest(k)) return
    if (plaetze.includes(k)) schieben(k, -1)
    else { const frei = plaetze.indexOf(-1); if (frei >= 0) schieben(k, frei) }
  }

  const zielBei = (x: number, y: number): number | null => {
    if (!masse || !feld.current) return null
    const r = feld.current.getBoundingClientRect()
    const px = x - r.left, py = y - r.top
    // ein Platz etwas grosszügiger als er gezeichnet ist
    const j = masse.platz.findIndex((p) => px >= p.x - 3 && px <= p.x + p.w + 3 && py >= p.y - 14 && py <= p.y + p.h + 14)
    if (j >= 0) return j
    const o = masse.oben
    return py >= o.y - 14 && py <= o.y + o.h + 14 ? -1 : null
  }
  const greifen = (k: number) => (e: Zeiger<HTMLButtonElement>) => {
    if (geloest || istFest(k) || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const q = e.currentTarget.getBoundingClientRect()
    const f = feld.current?.getBoundingClientRect()
    setZug({ k, von: plaetze.indexOf(k), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dx: e.clientX - q.left, dy: e.clientY - q.top, fx: f?.left ?? 0, fy: f?.top ?? 0, los: false })
  }
  const bewegen = (e: Zeiger<HTMLButtonElement>) => {
    if (!zug) return
    const los = zug.los || Math.hypot(e.clientX - zug.x0, e.clientY - zug.y0) > 6
    setZug({ ...zug, x: e.clientX, y: e.clientY, los })
  }
  const loslassen = (e: Zeiger<HTMLButtonElement>) => {
    if (!zug) return
    if (zug.los) {
      gezogen.current = true
      const ziel = zielBei(e.clientX, e.clientY)
      if (ziel !== null && ziel !== zug.von) schieben(zug.k, ziel)
      // ein Klick folgt nicht immer auf ein Ziehen: die Sperre nach kurzer Zeit wieder lösen
      window.setTimeout(() => { gezogen.current = false }, 60)
    }
    setZug(null)
  }

  const fertigOderWeiter = (w: Wort) => {
    const neu = w.plaetze
    if (neu.every((i) => i >= 0) && neu.map((i) => auf.wagen[i]).join('') === wort.join('')) {
      setAbfahrt('wartet'); loesen(wortPunkte(w.hilfen, false), w)
      window.setTimeout(() => { antwortTon('richtig'); abfahrtsPfiff(1); setAbfahrt('faehrt'); window.setTimeout(() => setAbfahrt('weg'), ruhig ? 0 : ABFAHRT_MS) }, ruhig ? 0 : ROLLEN_MS + 150)
    } else setZustand(w)
  }
  const kantonZeigen = () => {
    if (geloest || kanton) return
    knopfTon(true)
    setZustand({ ...zustand, kanton: true, hilfen: hilfen + 1 })
  }
  /** Hilfe Buchstabe: ein Wagen mit dem Buchstaben an Platz p rastet dort ein */
  const buchstabeZeigen = (p: 0 | 1) => {
    if (geloest || (p === 0 ? fest !== null : fest2 !== null) || p >= n) return
    const neu = [...plaetze]
    const anderer = p === 0 ? fest2 : fest
    let k = neu[p] >= 0 && neu[p] !== anderer && auf.wagen[neu[p]] === wort[p] ? neu[p] : -1
    if (k < 0) {
      const kandidaten = auf.wagen.map((b, i) => (b === wort[p] && i !== anderer ? i : -1)).filter((i) => i >= 0)
      k = kandidaten.find((i) => !neu.includes(i)) ?? kandidaten[0]
      const von = neu.indexOf(k)
      if (von >= 0) neu[von] = -1
      // was auf dem Platz stand, geht zurück aufs Abstellgleis
      neu[p] = k
    }
    window.setTimeout(() => knopfTon(true), ruhig ? 0 : ROLLEN_MS - 40)
    fertigOderWeiter({ ...zustand, kanton, plaetze: neu, hilfen: hilfen + 1, ...(p === 0 ? { fest: k } : { fest2: k }) })
  }

  const aufgeben = () => {
    // die Lösung: je Platz ein noch freier Wagen mit dem richtigen Buchstaben
    const frei = auf.wagen.map((_, i) => i)
    const neu = wort.map((b) => { const i = frei.findIndex((k) => auf.wagen[k] === b); return frei.splice(i, 1)[0] })
    antwortTon('falsch')
    loesen(0, { ...zustand, plaetze: neu, aufgegeben: true })
  }

  const voll = plaetze.every((k) => k >= 0)
  const falsch = voll && !geloest
  const abfahrtPx = abfahrt === 'faehrt' || abfahrt === 'weg' ? (masse?.breite ?? 400) + 40 : 0
  const abfahrtStil = { transform: `translateX(${abfahrtPx}px)`, transition: ruhig ? undefined : `transform ${ABFAHRT_MS}ms cubic-bezier(.55,0,.85,.4)` }
  const angezeigt = plaetze.map((k) => (k >= 0 ? auf.wagen[k] : '_')).join(' ')
  const PLATZ = 'h-11 min-w-0 flex-1 basis-0 max-w-11'

  return (
    <div className="mt-2">
      <h2 className="text-xl font-bold">Halt 1: Wortzug</h2>
      <p className="mt-1">Welcher Bahnhof ist gesucht? Kupple die Wagen in der richtigen Reihenfolge an die Lok.</p>
      {kanton && <p className="mt-2 font-medium">Kanton: {auf.a.kanton} ({auf.a.kt})</p>}
      <div ref={feld} className="relative mt-3 touch-none select-none overflow-hidden rounded-lg bg-sbb-milk px-3 pb-3 pt-2 dark:bg-sbb-charcoal">
        <p className="text-xs text-sbb-metal dark:text-sbb-storm">Abstellgleis</p>
        <div data-abstellgleis="" className="relative mt-1 flex gap-1 pb-2 pl-3">
          {/* Prellbock am Ende des Abstellgleises */}
          <span aria-hidden="true" className="absolute bottom-0.5 left-0 h-5 w-1.5 rounded-sm bg-sbb-red" />
          {auf.wagen.map((_, k) => <div key={k} data-abstell={k} className={PLATZ} />)}
          <Schienen />
        </div>
        <p className="mt-3 text-xs text-sbb-metal dark:text-sbb-storm">Hauptgleis</p>
        <div className="relative mt-1 flex items-end gap-1 pb-2">
          {plaetze.map((k, j) => (
            <div key={j} data-platz={j} className={`${PLATZ} rounded-md border-2 border-dashed ${k >= 0 ? 'border-transparent' : 'border-sbb-cement dark:border-sbb-iron'}`} />
          ))}
          <div style={abfahrtStil} className="h-11 w-10 flex-none sm:w-14"><Lok /></div>
          <Schienen />
        </div>
        {masse && auf.wagen.map((b, k) => {
          const j = plaetze.indexOf(k)
          const ziel = j >= 0 ? masse.platz[j] : masse.abstell[k]
          if (!ziel) return null
          const hier = zug?.k === k && zug.los
          const x = hier ? zug.x - zug.fx - zug.dx : ziel.x
          const y = hier ? zug.y - zug.fy - zug.dy : ziel.y
          const imZug = j >= 0
          return (
            <button key={k} type="button" disabled={geloest && abfahrt === 'nein'}
                    onPointerDown={greifen(k)} onPointerMove={bewegen} onPointerUp={loslassen} onPointerCancel={() => setZug(null)}
                    onClick={() => antippen(k)}
                    aria-label={imZug ? `Wagen ${b} auf Platz ${j + 1}${istFest(k) ? ', eingerastet' : ''}` : `Wagen ${b} auf dem Abstellgleis`}
                    className={`absolute flex items-start justify-center ${istFest(k) || geloest ? '' : 'cursor-grab'} ${hier ? 'z-30 cursor-grabbing' : 'z-10'}`}
                    style={{
                      left: x, top: y, width: ziel.w, height: ziel.h,
                      transition: hier || ruhig ? undefined : `left ${ROLLEN_MS}ms cubic-bezier(.3,.7,.4,1), top ${ROLLEN_MS}ms cubic-bezier(.3,.7,.4,1), transform ${ABFAHRT_MS}ms cubic-bezier(.55,0,.85,.4)`,
                      transform: imZug && !hier ? `translateX(${abfahrtPx}px)` : hier ? 'scale(1.08)' : undefined,
                    }}>
              <Wagen buchstabe={b} fest={istFest(k)} gezogen={hier} />
            </button>
          )
        })}
      </div>
      <p className="sr-only" aria-live="polite">Am Zug: {angezeigt}</p>
      {!geloest && (
        <>
          <p className={`mt-2 ${LEISE}`}>Ziehe die Wagen auf die Plätze oder tippe sie an. Ein Tipp auf einen Wagen am Zug stellt ihn zurück.</p>
          {falsch && <p className="mt-2 font-medium text-sbb-red" aria-live="polite">Das ist noch nicht der Name. Tausche Wagen, bis er stimmt.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {!kanton && <button type="button" onClick={kantonZeigen} className={WEISS}>Kanton (−{WORT_HILFE_ABZUG * 100} %)</button>}
            {fest === null && <button type="button" onClick={() => buchstabeZeigen(0)} className={WEISS}>Erster Buchstabe (−{WORT_HILFE_ABZUG * 100} %)</button>}
            {fest !== null && fest2 === null && n > 2 && (
              <button type="button" onClick={() => buchstabeZeigen(1)} className={WEISS}>Zweiter Buchstabe (−{WORT_HILFE_ABZUG * 100} %)</button>
            )}
            {!frage
              ? <button type="button" onClick={() => setFrage(true)} className={WEISS}>Aufgeben</button>
              : <button type="button" onClick={aufgeben} className={ROT}>Wirklich aufgeben (0 Punkte)</button>}
          </div>
        </>
      )}
      {geloest && abfahrt !== 'wartet' && abfahrt !== 'faehrt' && (
        <HaltErgebnis punkte={punkte} weiter={weiter} letzter={letzter}
                      text={<>{aufgegeben ? 'Gesucht war' : 'Richtig:'} <b>{auf.a.name}</b> im Kanton {auf.a.kanton}.
                        {hilfen > 0 && !aufgegeben ? ` Mit ${hilfen === 1 ? 'einer Hilfe' : hilfen === 2 ? 'zwei Hilfen' : 'drei Hilfen'}.` : ''} Am nächsten Halt geht es um seine Höhe.</>} />
      )}
    </div>
  )
}

/** zwei Schienen unter einem Gleis */
function Schienen() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2 border-y-2 border-sbb-granite dark:border-sbb-smoke" />
  )
}

/** ein Wagen mit seinem Buchstaben, zwei Räder darunter */
function Wagen({ buchstabe, fest, gezogen }: { buchstabe: string; fest: boolean; gezogen: boolean }) {
  return (
    <span className={`relative flex h-9 w-full items-center justify-center rounded-md text-lg font-bold text-white
                      ${fest ? 'bg-sbb-charcoal ring-2 ring-sbb-red dark:bg-sbb-black' : 'bg-sbb-anthracite'} ${gezogen ? 'shadow-xl' : 'shadow-sm'}`}>
      {buchstabe}
      <span aria-hidden="true" className="absolute -bottom-1.5 left-[18%] size-2.5 rounded-full bg-sbb-charcoal dark:bg-sbb-cement" />
      <span aria-hidden="true" className="absolute -bottom-1.5 right-[18%] size-2.5 rounded-full bg-sbb-charcoal dark:bg-sbb-cement" />
    </span>
  )
}

/** die Lok rechts am Zug: der Adler aus dem Gleisbau, höher gezeichnet, damit er zu den Wagen passt (seit 2026-11-29, Michael: «Nimm den Adler für den Zug») */
function Lok() {
  return (
    <svg viewBox="0 0 56 44" className="h-11 w-full" preserveAspectRatio="none" role="img" aria-label="Lok">
      <path d="M17 8 L28 1 L40 1" stroke="#3a3a3a" strokeWidth={2} fill="none" />
      <rect x={2} y={8} width={52} height={27} rx={4} fill={LOKS.adler.farbe} stroke="#2f2f2f" strokeWidth={1.2} />
      <rect x={41} y={12} width={10} height={9} rx={1.5} fill="#1f2a36" />
      {[10, 20, 36, 46].map((x) => <circle key={x} cx={x} cy={38.5} r={4} fill="#2f2f2f" />)}
    </svg>
  )
}

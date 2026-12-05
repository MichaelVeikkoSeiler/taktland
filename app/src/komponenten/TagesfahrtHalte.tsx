/**
 * Tagesfahrt, Halte 2 bis 4 (Michael, 2026-11-29): «Höhe» mit Regler und Höhenmesser, «Zoom» mit der Karte um einen
 * Bahnhof, die bei jedem falschen Tipp weiter hinauszoomt, «Strecke» mit drei Hinweisen nacheinander (Form, Band, Höhen).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { antwortTon } from '../audio'
import {
  type Aufgaben, HOEHE_BEISPIELE, HOEHE_NULL_M, HOEHE_SCHRITT, HOEHE_VOLL_M, hoehePunkte, type Laufend, type TfLinie,
  type TfVorrat, tippPunkte, TIPP_PUNKTE, KOMPASS_AB_KM, KOMPASS_JE_PLATZ, kompassPunkte, inRichtung, RICHTUNG_TEXT, type Richtung,
} from '../tagesfahrt'
import { type Box, KartenPlatz, lage, Netzkarte, type Stueck, useKarte } from './Netzkarte'
import { LuftbildZoom } from './TagesfahrtLuftbild'
import { useDunkel } from '../einstellungen'
import { Murmeli, HaltErgebnis, LEISE, ROT, WEISS, wenigBewegung } from './Tagesfahrt'

// Höhen auf den Meter (die Daten haben Zentimeter), mit Apostroph
const m = (h: number) => `${Math.round(h).toLocaleString('de-CH')} m`

/* ---------- Halt 2: Höhe ---------- */

/** das gemalte Bild (kommt von Michael), ohne Bild ein schlichter Verlauf */
const BILDER = import.meta.glob<string>('../assets/tagesfahrt-hoehe-*.webp', { eager: true, import: 'default' })
const BILD_HELL = BILDER['../assets/tagesfahrt-hoehe-hell.webp']
const BILD_DUNKEL = BILDER['../assets/tagesfahrt-hoehe-dunkel.webp']

/** die Lösung grün wie die richtige Antwort bei der Karte, nicht in Karmin (seit 2026-11-29: Rot hiess sonst «falsch») */
const LOESUNG_GRUEN = '#2e7d32'
/** seit 2026-12-03 gleichmässig im Ausschnitt (vorher 200 bis 2'200 m, unten gedehnt); je Stufe so hoch ein Beispiel (Michael: «mehr Referenzorte …
 *  in möglichst regelmäßigen Abständen»; gewählt) */
const BEISPIEL_STUFE_M = 100
/** Abstand zweier Beispiele auf der Skala in Prozent der Höhe, sonst fällt das obere weg (gewählt) */
const BEISPIEL_ABSTAND = 4.5
/** Beschriftung der Skala und des Höhenmessers je so viele Meter (gewählt) */
const SKALA_SCHRITT_M = 200

/** der Höhenmesser: 300° Bogen über den Ausschnitt (gewählt) */
const BOGEN = 300

function Hoehenmesser({ wert, echt, von, bis }: { wert: number; echt: number | null; von: number; bis: number }) {
  const winkel = (h: number) => -BOGEN / 2 + ((Math.max(von, Math.min(bis, h)) - von) / (bis - von)) * BOGEN
  const ticks: number[] = []
  for (let h = Math.ceil(von / 50) * 50; h <= bis; h += 50) ticks.push(h)
  const punkt = (w: number, r: number): [number, number] => {
    const a = (w - 90) * Math.PI / 180
    return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]
  }
  const ruhig = wenigBewegung()
  return (
    <svg viewBox="0 0 200 200" className="w-full drop-shadow-lg" aria-hidden="true">
      <circle cx="100" cy="100" r="97" className="fill-sbb-granite" />
      <circle cx="100" cy="100" r="90" className="fill-[#1b1b1b]" />
      {ticks.map((h) => {
        const gross = h % SKALA_SCHRITT_M === 0
        const [x1, y1] = punkt(winkel(h), gross ? 70 : 77)
        const [x2, y2] = punkt(winkel(h), 85)
        return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={gross ? 2.4 : 1.2} />
      })}
      {ticks.filter((h) => h % SKALA_SCHRITT_M === 0).map((h) => {
        const [x, y] = punkt(winkel(h), 56)
        return <text key={h} x={x} y={y + 4} fontSize="10.5" textAnchor="middle" fill="#fff" fontWeight="bold">{h.toLocaleString('de-CH')}</text>
      })}
      {echt !== null && (() => {
        const [x1, y1] = punkt(winkel(echt), 86)
        const [x2, y2] = punkt(winkel(echt), 96)
        return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="5" strokeLinecap="round" stroke={LOESUNG_GRUEN} />
      })()}
      <text x="100" y="134" fontSize="15" textAnchor="middle" fill="#fff" fontWeight="bold" className="tabular-nums">{wert.toLocaleString('de-CH')}</text>
      <text x="100" y="148" fontSize="9" textAnchor="middle" fill="#bbb">m ü. M.</text>
      <g style={{ transform: `rotate(${winkel(wert)}deg)`, transformOrigin: '100px 100px', transition: ruhig ? undefined : 'transform 250ms ease-out' }}>
        <path d="M100 22 L104 100 L100 112 L96 100 Z" className="fill-sbb-red" />
      </g>
      <circle cx="100" cy="100" r="7" fill="#ddd" stroke="#555" strokeWidth="1.5" />
    </svg>
  )
}

export function HoehenHalt({ auf, vorrat, tipp, punkte, loesen, weiter, letzter }: {
  auf: Aufgaben; vorrat: TfVorrat; tipp: number | null; punkte: number | null
  loesen: (p: number, tipp: number) => void; weiter: () => void; letzter: boolean
}) {
  const dunkelNun = useDunkel()
  const von = auf.hoeheVon, bis = auf.hoeheBis
  // am Anfang die Mitte des Ausschnitts; er ist zufällig verschoben, die Mitte verrät nichts
  const [wert, setWert] = useState(tipp ?? Math.round((von + bis) / 2 / 100) * 100)
  const geprueft = punkte !== null && tipp !== null
  const echt = auf.a.hoehe
  // die Beispiele mit ihrer Höhe aus den Daten; ist A eines davon, fällt sein Fähnchen weg
  // Lage auf der Skala in Prozent der Höhe des Bilds, oben und unten 6 % Rand (gewählt), gleichmässig im Ausschnitt
  const yPct = (h: number) => 6 + (1 - Math.max(0, Math.min(1, (h - von) / (bis - von)))) * 88
  const hoeheBei = (pct: number) => {
    const t = Math.max(0, Math.min(1, 1 - (pct - 6) / 88))
    return Math.round((von + t * (bis - von)) / HOEHE_SCHRITT) * HOEHE_SCHRITT
  }
  // je Stufe von BEISPIEL_STUFE_M ein Bahnhof, nie der gesuchte: zuerst die bekannten aus HOEHE_BEISPIELE, dann nach Rang bei den Ein- und
  // Aussteigenden, dann nach Stufe; liegt einer auf der Skala näher als BEISPIEL_ABSTAND an einem schon gewählten, fällt er weg
  const beispiele = useMemo(() => {
    const vorne = (b: TfVorrat['bahnhoefe'][number]) => {
      const k = HOEHE_BEISPIELE.indexOf(b.name)
      return [k >= 0 ? k : 999, b.r ?? 999, b.s ?? 9, b.id]
    }
    const vor = (x: TfVorrat['bahnhoefe'][number], y: TfVorrat['bahnhoefe'][number]) => {
      const a = vorne(x), c = vorne(y)
      for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) return a[i] - c[i]
      return 0
    }
    const kandidaten = vorrat.bahnhoefe.filter((b) => b.id !== auf.a.id && b.name !== auf.a.name && b.hoehe >= von && b.hoehe <= bis)
    const da: typeof kandidaten = []
    for (let h = von; h < bis; h += BEISPIEL_STUFE_M) {
      const stufe = kandidaten.filter((b) => b.hoehe >= h && b.hoehe < h + BEISPIEL_STUFE_M).sort(vor)
      const b = stufe.find((x) => da.every((y) => Math.abs(yPct(y.hoehe) - yPct(x.hoehe)) >= BEISPIEL_ABSTAND))
      if (b) da.push(b)
    }
    return da
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vorrat, auf])
  // Fähnchen ohne Überdeckung: von unten nach oben, je mindestens 5 % Abstand
  const faehnchen = useMemo(() => {
    const liste = [...beispiele.map((b) => ({ id: b.id, text: `${b.name} ${m(b.hoehe)}`, h: b.hoehe, rot: false })),
      ...(geprueft ? [{ id: auf.a.id, text: `${auf.a.name} ${m(echt)}`, h: echt, rot: true }] : [])].sort((a, b) => a.h - b.h)
    let letztes = Infinity
    return liste.map((f) => {
      const y = Math.min(yPct(f.h), letztes - 5.5)
      letztes = y
      return { ...f, y, yEcht: yPct(f.h) }
    })
  }, [beispiele, geprueft, auf, echt])
  const skala: number[] = []
  for (let h = Math.ceil(von / SKALA_SCHRITT_M) * SKALA_SCHRITT_M; h <= bis; h += SKALA_SCHRITT_M) skala.push(h)
  // Ziehen an der Skala statt eines waagrechten Reglers (seit 2026-11-29): die Höhe folgt dem Finger
  const skalaRef = useRef<HTMLDivElement | null>(null)
  const ziehtRef = useRef(false)
  // die Seite darf beim Ziehen nicht mitrollen (Michael, 2026-12-03: «verschiebt es meistens das ganze Bild im Hintergrund, wenn ich am roten Regler
  // die Höhe verstellen will»): touch-action allein genügt nicht jedem Browser (Safari), darum touchmove ohne passive abfangen
  useEffect(() => {
    const el = skalaRef.current
    if (!el || geprueft) return
    const halten = (e: TouchEvent) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', halten, { passive: false })
    el.addEventListener('touchmove', halten, { passive: false })
    return () => { el.removeEventListener('touchstart', halten); el.removeEventListener('touchmove', halten) }
  }, [geprueft])
  const setzenBei = (clientY: number) => {
    const r = skalaRef.current?.getBoundingClientRect()
    if (!r || geprueft) return
    setWert(hoeheBei(((clientY - r.top) / r.height) * 100))
  }
  const taste = (e: React.KeyboardEvent) => {
    if (geprueft) return
    const d = { ArrowUp: HOEHE_SCHRITT, ArrowRight: HOEHE_SCHRITT, ArrowDown: -HOEHE_SCHRITT, ArrowLeft: -HOEHE_SCHRITT, PageUp: 100, PageDown: -100 }[e.key]
    if (d === undefined) return
    e.preventDefault()
    setWert((w) => Math.max(von, Math.min(bis, w + d)))
  }
  const pruefen = () => {
    const p = hoehePunkte(wert, echt)
    antwortTon(p >= 80 ? 'richtig' : 'falsch')
    loesen(p, wert)
  }
  const daneben = Math.round(Math.abs((tipp ?? wert) - echt))
  return (
    <div className="mt-2">
      <h2 className="text-xl font-bold">Halt 2: Höhe</h2>
      <p className="mt-1">Wie hoch liegt <b>{auf.a.name}</b>?</p>
      {/* ziehen im ganzen Bild, nicht nur an der Skala: der Daumen verdeckte sonst die Zahlen (seit 2026-11-29, Michael: «kann man fast nicht
          erkennen wo man ihn hinschiebt da man mit dem Daumen die Zahlen verdeckt und er ist auch zu fest rechts am Handyrand») */}
      <div ref={skalaRef} role="slider" tabIndex={geprueft ? -1 : 0} aria-label={`Höhe von ${auf.a.name} in Metern über Meer`}
           aria-valuemin={von} aria-valuemax={bis} aria-valuenow={geprueft ? tipp : wert} aria-valuetext={`${m(geprueft ? tipp : wert)} über Meer`}
           aria-disabled={geprueft || undefined} onKeyDown={taste}
           onPointerDown={(e) => { if (geprueft) return; ziehtRef.current = true; e.currentTarget.setPointerCapture(e.pointerId); setzenBei(e.clientY) }}
           onPointerMove={(e) => { if (ziehtRef.current) setzenBei(e.clientY) }}
           onPointerUp={() => { ziehtRef.current = false }} onPointerCancel={() => { ziehtRef.current = false }}
           className={`relative mx-auto mt-3 aspect-[2/3] max-h-[36rem] w-full max-w-md select-none overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sbb-red
                      ${geprueft ? '' : 'cursor-ns-resize touch-none'}
                      bg-[linear-gradient(to_bottom,#8fbde8_0%,#d9e9f6_42%,#c9d3bf_62%,#8a9a7c_82%,#6c7b60_100%)]
                      dark:bg-[linear-gradient(to_bottom,#0b1726_0%,#1d2c40_45%,#2b3428_70%,#1c2219_100%)]`}>
        {BILD_HELL && (
          <picture>
            <img src={dunkelNun && BILD_DUNKEL ? BILD_DUNKEL : BILD_HELL} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full select-none object-cover [-webkit-touch-callout:none] [-webkit-user-drag:none]" />
          </picture>
        )}
        <div className="pointer-events-none absolute left-[3%] top-1/2 w-[46%] -translate-y-1/2"><Hoehenmesser wert={geprueft ? tipp : wert} echt={geprueft ? echt : null} von={von} bis={bis} /></div>
        {/* der Tipp als rote Linie quer durchs Bild, mit der Zahl links: sichtbar, wo der Daumen auch liegt */}
        <div className="pointer-events-none absolute inset-x-0 z-10 flex -translate-y-1/2 items-center" aria-hidden="true"
             style={{ top: `${yPct(geprueft ? tipp : wert)}%`, transition: wenigBewegung() || ziehtRef.current ? undefined : 'top 250ms ease-out' }}>
          <span className="ml-2 rounded bg-sbb-red px-1.5 py-0.5 text-xs font-bold text-white shadow">{m(geprueft ? tipp : wert)}</span>
          <span className="h-0.5 flex-1 bg-sbb-red/80" />
        </div>
        {/* die Skala rechts, mit Abstand zum Rand */}
        <div className="pointer-events-none absolute inset-y-0 right-6 w-[50%]">
          <div className="absolute inset-y-[6%] right-4 w-0.5 bg-sbb-charcoal/70 dark:bg-white/70" />
          {skala.map((h) => (
            /* Zahl und Strich weg, wo ein Fähnchen auf ihrer Höhe steht, sonst überdeckte es sie (gewählt: 3,5 % der Höhe);
               bis 2026-11-29 blieb der Strich allein stehen (Michael: «horizontalen kurzen Strich in der senkrechten Linie») */
            /* seit 2026-12-03 rechts der Linie, damit die vielen Fähnchen sie nicht verdecken */
            <div key={h} className="absolute -right-[1.85rem] flex w-[2.6rem] -translate-y-1/2 items-center" style={{ top: `${yPct(h)}%` }}>
              <span className="h-0.5 w-2 flex-none bg-sbb-charcoal/70 dark:bg-white/70" />
              <span className="ml-0.5 text-[10px] font-medium text-sbb-charcoal [text-shadow:0_0_3px_#fff] dark:text-white dark:[text-shadow:0_0_3px_#000]">{h.toLocaleString('de-CH')}</span>
            </div>
          ))}
          <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {faehnchen.map((f) => (
              <path key={f.id} d={`M70 ${f.y} L88 ${f.yEcht}`} fill="none" strokeWidth="1.2" vectorEffect="non-scaling-stroke"
                    className={f.rot ? '' : 'stroke-sbb-charcoal dark:stroke-white'} stroke={f.rot ? LOESUNG_GRUEN : undefined} />
            ))}
          </svg>
          {faehnchen.map((f) => (
            <div key={f.id} className={`absolute right-[30%] max-w-[92%] -translate-y-1/2 truncate rounded px-1.5 py-0.5 text-[11px] leading-tight shadow-sm
                                        ${f.rot ? 'font-bold text-white' : 'bg-white/90 text-sbb-black dark:bg-sbb-midnight/90 dark:text-white'}`}
                 style={{ top: `${f.y}%`, background: f.rot ? LOESUNG_GRUEN : undefined }}>{f.text}</div>
          ))}
          {/* der eigene Tipp auf der Skala, zum Ziehen grösser */}
          <div className="pointer-events-none absolute right-1 size-0 -translate-y-1/2 border-y-[11px] border-r-[16px] border-y-transparent border-r-sbb-red drop-shadow"
               style={{ top: `${yPct(geprueft ? tipp : wert)}%`, transition: wenigBewegung() || ziehtRef.current ? undefined : 'top 250ms ease-out' }} aria-hidden="true" />
        </div>
      </div>
      <div className="mx-auto mt-4 max-w-md">
        {!geprueft && <p className="font-medium">Zieh mit dem Finger irgendwo im Bild nach oben oder unten. Dein Tipp: {m(wert)} ü. M.</p>}
        {!geprueft && <button type="button" onClick={pruefen} className={`mt-4 ${ROT}`}>Prüfen</button>}
        {!geprueft && (
          <p className={`mt-2 ${LEISE}`}>
            Volle Punkte bis {HOEHE_VOLL_M} m daneben, dann weniger, keine mehr ab {HOEHE_NULL_M} m. Die Fähnchen zeigen Bahnhöfe mit ihrer Höhe laut Daten. Die Skala zeigt {m(bis - von)}, die Lösung liegt irgendwo darin.
          </p>
        )}
      </div>
      {geprueft && (
        <HaltErgebnis punkte={punkte} weiter={weiter} letzter={letzter}
                      text={<><b>{auf.a.name}</b> liegt laut Daten auf {m(echt)} ü. M. {daneben === 0 ? 'Genau getroffen.' : `Dein Tipp lag ${m(daneben)} daneben.`}</>} />
      )}
    </div>
  )
}

/* ---------- Halt 3: Zoom ---------- */

/** Breite des Ausschnitts nach 0, 1, 2 und 3 falschen Tipps, in Einheiten der Netzkarte (etwa Grad Breite; gewählt) */
const ZOOM_W = [0.035, 0.11, 0.34, 1.0]
const ZOOM_MS = 900

export function ZoomHalt({ auf, lageVon, zustand, punkte, falschTippen, loesen, weiter, letzter }: {
  auf: Aufgaben; lageVon: (u: number) => [number, number] | null; zustand: Laufend['zoom']; punkte: number | null
  falschTippen: (uic: number) => void; loesen: (p: number) => void; weiter: () => void; letzter: boolean
}) {
  const { daten, linien, fehler } = useKarte()
  // das Luftbild seit 2026-12-03 für alle (Michael: «Luftbild bei der Karte für alle freigeben»)
  const luft = true
  const [lat, lon] = lageVon(auf.b.id) ?? [46.8, 8.2]
  const [x, y] = lage(lat, lon)
  const fertig = punkte !== null
  const ziel = ZOOM_W[Math.min(fertig ? 3 : zustand.falsch.length, ZOOM_W.length - 1)]
  const [w, setW] = useState(ziel)
  const jetzt = useRef(w)
  // sanft hinaus: die Breite wächst gleichmässig im Verhältnis, nicht in Schritten
  useEffect(() => {
    const von = jetzt.current
    if (von === ziel) return
    if (wenigBewegung()) { jetzt.current = ziel; setW(ziel); return }
    const t0 = performance.now()
    let id = 0
    const schritt = (t: number) => {
      const a = Math.min(1, (t - t0) / ZOOM_MS)
      const e = a < 0.5 ? 2 * a * a : 1 - (-2 * a + 2) ** 2 / 2
      const neu = von * (ziel / von) ** e
      jetzt.current = neu
      setW(neu)
      if (a < 1) id = requestAnimationFrame(schritt)
    }
    id = requestAnimationFrame(schritt)
    return () => cancelAnimationFrame(id)
  }, [ziel])
  const start: Box = useMemo(() => ({ cx: x, cy: y, w }), [x, y, w])
  const tippen = (uic: number) => {
    if (fertig || zustand.falsch.includes(uic)) return
    if (uic === auf.b.id) { antwortTon('richtig'); loesen(tippPunkte(zustand.falsch.length)); return }
    antwortTon('falsch')
    if (zustand.falsch.length + 1 >= auf.wahlB.length - 1) {
      // alle anderen sind weg: die Lösung ohne Punkte
      falschTippen(uic)
      loesen(0)
    } else falschTippen(uic)
  }
  return (
    <div className="mt-2">
      <h2 className="text-xl font-bold">Halt 3: Karte</h2>
      <p className="mt-1">Welcher Bahnhof liegt unter dem roten Punkt? Jeder falsche Tipp zoomt {luft ? 'das Luftbild' : 'die Karte'} weiter hinaus.</p>
      {luft ? (
        <>
          <LuftbildZoom lat={lat} lon={lon} stufe={fertig ? 3 : zustand.falsch.length} linien={linien} name={fertig ? auf.b.name : null} />
          <p className={`mt-1 ${LEISE}`}>Luftbild: SWISSIMAGE, swisstopo. Rot der gesuchte Bahnhof, dort, wo der Index der App seine Lage angibt. Weiter draussen dunkel die Bahnlinien.</p>
        </>
      ) : fehler ? <p className={`mt-3 ${LEISE}`}>Die Karte konnte nicht geladen werden.</p>
        : !daten || !linien ? <KartenPlatz />
        : (
          <Netzkarte daten={daten} linien={linien} start={start} ohneOrte ohneNamen starr titel="Karte um den gesuchten Bahnhof"
            punkte={fertig ? [{ x, y, name: auf.b.name, uic: auf.b.id }] : []}
            zeichnen={(px) => (
              <circle cx={x} cy={y} r={8 * px} strokeWidth={2.5} vectorEffect="non-scaling-stroke" className="fill-sbb-red stroke-white dark:stroke-sbb-midnight" />
            )}
            beschriftung={<>Rot der gesuchte Bahnhof, dort, wo der Index der App seine Lage angibt. Grau das Streckennetz, ohne Namen.</>} />
        )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {auf.wahlB.map((b) => {
          const weg = zustand.falsch.includes(b.id)
          const richtig = fertig && b.id === auf.b.id
          return (
            <button key={b.id} type="button" disabled={fertig || weg} onClick={() => tippen(b.id)} aria-pressed={richtig || undefined}
                    className={`${WEISS} text-left ${weg ? 'border-sbb-red text-sbb-red line-through dark:border-[#d63a55] dark:text-[#d63a55]' : ''}
                                ${richtig ? '!border-[#2e7d32] !bg-[#2e7d32] font-bold !text-white !opacity-100' : ''}`}>
              {b.name}
            </button>
          )
        })}
      </div>
      {!fertig && <p className={`mt-2 ${LEISE}`}>Punkte: {TIPP_PUNKTE.slice(0, 3).join(', ')} je nach Zahl der Tipps.</p>}
      {fertig && (
        <HaltErgebnis punkte={punkte} weiter={weiter} letzter={letzter}
                      text={<>Gesucht war <b>{auf.b.name}</b> im Kanton {auf.b.kanton}.</>} />
      )}
    </div>
  )
}

/* ---------- Halt 4: Strecke ---------- */

/**
 * A und B: Anfang und Ende der Linie, in Form, Band, Höhen und den Antworten gleich (Michael, 2026-11-29: «Bei der Strecke muss beschriftet
 * sein Startpunkt, Endpunkt. Das muss unten bei der Auswahl auch so stehen, A und B. In runden Punkten»)
 */
function Marke({ t }: { t: 'A' | 'B' }) {
  return (
    <span aria-hidden="true" className="inline-flex size-[22px] flex-none items-center justify-center rounded-full bg-sbb-charcoal text-xs font-bold text-white dark:bg-sbb-white dark:text-sbb-black">
      {t}
    </span>
  )
}
/** dieselbe Marke in einer Zeichnung: Mitte x, y, Radius r in deren Einheiten */
function MarkeSvg({ t, x, y, r }: { t: 'A' | 'B'; x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} className="fill-sbb-charcoal dark:fill-sbb-white" />
      <text x={x} y={y + r * 0.38} fontSize={r * 1.1} fontWeight="bold" textAnchor="middle" className="fill-white dark:fill-sbb-black">{t}</text>
    </g>
  )
}
/** Name einer Linie mit A vor dem Anfang und B vor dem Ende; Teile dazwischen ohne Marke */
function LinienName({ name }: { name: string }) {
  const teile = name.split(/\s+-\s+/)
  if (teile.length < 2) return <>{name}</>
  return (
    // B immer unter A (seit 2026-11-29, Michael: «B immer unter A. Sieht aufgeräumter aus»); Teile dazwischen klein als «über …»
    <span className="grid gap-1">
      <span className="flex items-center gap-2"><Marke t="A" /><span>{teile[0]}</span></span>
      {/* ein Ort unterwegs klein dazwischen, sonst sah er wie ein Doppelname aus (Michael, 2026-11-29: «Wiso bei A immer zwei Namen?») */}
      {teile.length > 2 && <span className="pl-[30px] text-sm font-normal opacity-75">über {teile.slice(1, -1).join(', ')}</span>}
      <span className="flex items-center gap-2"><Marke t="B" /><span>{teile[teile.length - 1]}</span></span>
    </span>
  )
}

/** die Breite eines Elements in Bildpunkten, folgt der Grösse des Fensters; am Anfang 350 */
function useBreite() {
  const ref = useRef<HTMLDivElement>(null)
  const [b, setB] = useState(350)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setB(Math.max(200, Math.round(el.clientWidth))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, b] as const
}

/** die Form der Linie aus der Karte, ohne Karte darunter, gezeichnet wie mit einem Stift; A am Ende beim ersten Bahnhof der Kilometrierung */
function Silhouette({ stuecke, anfang }: { stuecke: Stueck[]; anfang: [number, number] | null }) {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const s of stuecke) s.x.forEach((x, i) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, s.y[i]); y1 = Math.max(y1, s.y[i]) })
  const seite = Math.max(x1 - x0, y1 - y0, 1e-4)
  const breite = seite * 0.013
  // Marken etwa 22 Bildpunkte gross: Bild höchstens 320 × 192 Bildpunkte (gewählt)
  const proPx = Math.max((x1 - x0 + seite * 0.16) / 320, (y1 - y0 + seite * 0.16) / 192)
  const r = 11 * proPx
  const rand = Math.max(seite * 0.08, r * 1.3)
  // Enden der Stücke: A das nächste beim ersten Bahnhof, B das am weitesten von A
  const enden = stuecke.flatMap((s) => (s.x.length ? [[s.x[0], s.y[0]], [s.x[s.x.length - 1], s.y[s.y.length - 1]]] as Array<[number, number]> : []))
  const d = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1])
  const a = anfang && enden.length ? enden.reduce((m, p) => (d(p, anfang) < d(m, anfang) ? p : m)) : null
  const b = a ? enden.reduce((m, p) => (d(p, a) > d(m, a) ? p : m)) : null
  return (
    // so breit wie die Form bei 192 Bildpunkten Höhe, höchstens die ganze Breite (seit 2026-12-03, Michael: «Hinweis 1 sollte sich auf einem hellgrauen Feld wie
    // jetzt befinden, das sich den Proportionen der Strecke, der Form anpasst»)
    <svg viewBox={`${x0 - rand} ${y0 - rand} ${x1 - x0 + 2 * rand} ${y1 - y0 + 2 * rand}`} className="block h-48 max-w-full"
         style={{ aspectRatio: `${x1 - x0 + 2 * rand} / ${y1 - y0 + 2 * rand}` }} role="img" aria-label="Form der gesuchten Linie von A nach B">
      {stuecke.map((s, i) => (
        <path key={i} d={s.x.map((x, j) => `${j ? 'L' : 'M'}${x} ${s.y[j]}`).join('')} pathLength={1} fill="none" strokeWidth={breite}
              strokeLinecap="round" strokeLinejoin="round" className="tf-zeichnen stroke-sbb-charcoal dark:stroke-sbb-white" />
      ))}
      {a && b && <><MarkeSvg t="A" x={a[0]} y={a[1]} r={r} /><MarkeSvg t="B" x={b[0]} y={b[1]} r={r} /></>}
    </svg>
  )
}

/** Band der Linie nach ihrer Kilometrierung: Tunnel als Balken, Brücken als Bögen, Bahnhöfe als Punkte, ohne Namen, ein Zug fährt es ab */
// seit 2026-12-03 ein Bildpunkt je Einheit über die ganze Breite, so bleibt das Band auch am Desktop niedrig (Michael: «Hinweis 2 auf die ganze Breite so
// lassen, aber weniger hoch machen. Der Zug soll kleiner sein»)
function Band({ l, B }: { l: TfLinie; B: number }) {
  const R = 14
  const alle = [l.km[0], l.km[1], ...l.t.flat(), ...l.b, ...l.h.map(([, k]) => k)]
  const lo = Math.min(...alle), hi = Math.max(...alle)
  const vorwaerts = l.km[0] <= l.km[1]
  const xBei = (k: number) => { const a = (k - lo) / (hi - lo || 1); return R + (vorwaerts ? a : 1 - a) * (B - 2 * R) }
  return (
    <svg viewBox={`0 0 ${B} 64`} width={B} height={64} className="block" role="img" aria-label="Band der gesuchten Linie von A nach B mit Tunneln, Brücken und Bahnhöfen, ohne Namen">
      <MarkeSvg t="A" x={R} y={52} r={8} /><MarkeSvg t="B" x={B - R} y={52} r={8} />
      <line x1={R} x2={B - R} y1="30" y2="30" strokeWidth="3" className="stroke-sbb-charcoal dark:stroke-sbb-white" />
      {[R, B - R].map((x) => <line key={x} x1={x} x2={x} y1="24" y2="36" strokeWidth="2.5" className="stroke-sbb-charcoal dark:stroke-sbb-white" />)}
      {l.t.map(([a, b], i) => {
        const [xa, xb] = [xBei(a), xBei(b)].sort((p, q) => p - q)
        return <rect key={`t${i}`} x={xa} y="25" width={Math.max(2.5, xb - xa)} height="10" rx="1.5" className="fill-fahrt-tunnel dark:fill-sbb-storm" />
      })}
      {l.b.map((k, i) => {
        const x = xBei(k)
        return <path key={`b${i}`} d={`M${x - 3} 33 Q${x} 25.5 ${x + 3} 33`} fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-fahrt-bruecke" />
      })}
      {l.h.map(([u, k]) => (
        <circle key={`h${u}`} cx={xBei(k)} cy="30" r="3" strokeWidth="1" className="fill-fahrt-bahnhof stroke-white dark:fill-fahrt-bahnhof-hell dark:stroke-sbb-midnight" />
      ))}
      <g>
        {!wenigBewegung() && <animateTransform attributeName="transform" type="translate" from={`${R - 9} 0`} to={`${B - R - 9} 0`} dur="9s" repeatCount="indefinite" />}
        <g transform={wenigBewegung() ? `translate(${R - 9} 0)` : undefined}>
          <g transform="translate(-2 20) scale(0.4)"><Murmeli /></g>
        </g>
      </g>
    </svg>
  )
}

/** Höhen der Bahnhöfe der Linie nach ihrem Kilometer, gerade verbunden */
// seit 2026-12-03 so gross wie das Band darüber (Michael: «bei Hinweis 3 die Höhen, auch hier gleiche Größe wie der Hinweis 2»)
function Profil({ l, hoehen, B }: { l: TfLinie; hoehen: Map<number, number>; B: number }) {
  const pkt = l.h.flatMap(([u, k]) => (hoehen.has(u) ? [{ k, h: hoehen.get(u)! }] : []))
  if (pkt.length < 2) return <p className={LEISE}>Für diese Linie fehlen die Höhen der Bahnhöfe.</p>
  const H = 52, R = 14, OBEN = 14, UNTEN = 8
  const alle = [l.km[0], l.km[1], ...l.t.flat(), ...l.b, ...l.h.map(([, k]) => k)]
  const lo = Math.min(...alle), hi = Math.max(...alle)
  const vorwaerts = l.km[0] <= l.km[1]
  const xBei = (k: number) => { const a = (k - lo) / (hi - lo || 1); return R + (vorwaerts ? a : 1 - a) * (B - 2 * R) }
  const hs = pkt.map((p) => p.h)
  const hmin = Math.min(...hs), hmax = Math.max(...hs)
  // fürs Zeichnen mindestens 100 m Spanne (gewählt), sonst wirkte eine flache Linie wie ein Gebirge
  const spanne = Math.max(hmax - hmin, 100), mitte = (hmax + hmin) / 2
  const yBei = (h: number) => OBEN + (1 - (h - (mitte - spanne / 2)) / spanne) * (H - OBEN - UNTEN)
  const sortiert = [...pkt].sort((a, b) => xBei(a.k) - xBei(b.k))
  const hoch = pkt.find((p) => p.h === hmax)!, tief = pkt.find((p) => p.h === hmin)!
  return (
    <svg viewBox={`0 0 ${B} ${H + 12}`} width={B} height={H + 12} className="block" role="img" aria-label="Höhenprofil aus den Höhen der Bahnhöfe der gesuchten Linie von A nach B">
      <MarkeSvg t="A" x={R} y={H + 3} r={8} /><MarkeSvg t="B" x={B - R} y={H + 3} r={8} />
      <polyline points={sortiert.map((p) => `${xBei(p.k)},${yBei(p.h)}`).join(' ')} fill="none" strokeWidth="2" strokeLinejoin="round"
                className="stroke-sbb-charcoal dark:stroke-sbb-white" />
      {sortiert.map((p, i) => <circle key={i} cx={xBei(p.k)} cy={yBei(p.h)} r="3" className="fill-fahrt-bahnhof dark:fill-fahrt-bahnhof-hell" />)}
      {[hoch, tief].filter((p, i) => i === 0 || p !== hoch).map((p, i) => {
        const x = xBei(p.k)
        const rechts = x > B * 0.6
        return (
          <text key={i} x={x + (rechts ? -6 : 6)} y={yBei(p.h) + (p === hoch ? -6 : 14)} fontSize="11" textAnchor={rechts ? 'end' : 'start'}
                className="fill-sbb-black dark:fill-sbb-white">{m(p.h)}</text>
        )
      })}
    </svg>
  )
}

export function StreckenHalt({ auf, vorrat, lageVon, zustand, punkte, falschTippen, loesen, weiter, letzter }: {
  auf: Aufgaben; vorrat: TfVorrat; lageVon: (u: number) => [number, number] | null; zustand: Laufend['strecke']; punkte: number | null
  falschTippen: (nr: number) => void; loesen: (p: number) => void; weiter: () => void; letzter: boolean
}) {
  const { linien } = useKarte()
  const fertig = punkte !== null
  const stufe = fertig ? 3 : Math.min(3, zustand.falsch.length + 1)
  const hoehen = useMemo(() => new Map(vorrat.bahnhoefe.map((b) => [b.id, b.hoehe])), [vorrat])
  const l = auf.linie
  // der Bahnhof mit Lage am nächsten beim Anfang der Kilometrierung, für A in der Form
  const anfang = useMemo(() => {
    let best: [number, number] | null = null, abst = Infinity
    for (const [u, k] of l.h) {
      const ll = lageVon(u)
      if (ll && Math.abs(k - l.km[0]) < abst) { abst = Math.abs(k - l.km[0]); best = lage(ll[0], ll[1]) }
    }
    return best
  }, [l, lageVon])
  const tippen = (nr: number) => {
    if (fertig || zustand.falsch.includes(nr)) return
    if (nr === l.nr) { antwortTon('richtig'); loesen(tippPunkte(zustand.falsch.length)); return }
    antwortTon('falsch')
    falschTippen(nr)
    if (zustand.falsch.length + 1 >= auf.wahlL.length - 1) loesen(0)
  }
  const KARTE = 'mt-3 rounded-lg bg-sbb-milk p-3 dark:bg-sbb-charcoal'
  const [mass, breite] = useBreite()
  return (
    <div className="mt-2">
      <h2 className="text-xl font-bold">Halt 4: Strecke</h2>
      <p className="mt-1">Welche Linie ist das? Mit jedem falschen Tipp kommt ein Hinweis dazu.</p>
      <div ref={mass} aria-hidden="true" className="mx-3 h-0" />
      <div className={`${KARTE} mx-auto w-fit max-w-full`}>
        <p className="text-sm font-bold">Hinweis 1: die Form</p>
        {linien?.get(l.nr) ? <Silhouette key={l.nr} stuecke={linien.get(l.nr)!} anfang={anfang} /> : <div className="h-48" aria-hidden="true" />}
      </div>
      {stufe >= 2 && (
        <div className={KARTE}>
          <p className="text-sm font-bold">Hinweis 2: Tunnel, Brücken und Bahnhöfe</p>
          <Band l={l} B={breite} />
          <p className={`mt-1 ${LEISE}`}>
            <span className="mr-1 inline-block h-2 w-4 rounded-sm bg-fahrt-tunnel align-middle dark:bg-sbb-storm" />Tunnel,{' '}
            <span className="font-bold text-fahrt-bruecke">⌒</span> Brücke,{' '}
            <span className="mx-0.5 inline-block size-2 rounded-full bg-fahrt-bahnhof align-middle dark:bg-fahrt-bahnhof-hell" /> Bahnhof:
            je an seinem Kilometer der Linie, ohne Namen.
          </p>
        </div>
      )}
      {stufe >= 3 && (
        <div className={KARTE}>
          <p className="text-sm font-bold">Hinweis 3: die Höhen</p>
          <Profil l={l} hoehen={hoehen} B={breite} />
          <p className={`mt-1 ${LEISE}`}>Höhen der Bahnhöfe laut Daten, dazwischen gerade verbunden, kein gemessenes Gelände.</p>
        </div>
      )}
      <div className="mt-4 grid gap-2">
        {auf.wahlL.map((x) => {
          const weg = zustand.falsch.includes(x.nr)
          const richtig = fertig && x.nr === l.nr
          return (
            <button key={x.nr} type="button" disabled={fertig || weg} onClick={() => tippen(x.nr)} aria-pressed={richtig || undefined}
                    aria-label={x.name.replace(/\s+-\s+/g, ' bis ')} data-name={x.name}
                    className={`${WEISS} py-2 text-left ${weg ? 'border-sbb-red text-sbb-red line-through dark:border-[#d63a55] dark:text-[#d63a55]' : ''}
                                ${richtig ? '!border-[#2e7d32] !bg-[#2e7d32] font-bold !text-white !opacity-100' : ''}`}>
              <LinienName name={x.name} />
            </button>
          )
        })}
      </div>
      {!fertig && <p className={`mt-2 ${LEISE}`}>Die Linien heissen wie in den offenen Daten, nach Anfang A und Ende B. Punkte: {TIPP_PUNKTE.slice(0, 3).join(', ')} je nach Zahl der Tipps.</p>}
      {fertig && (
        <HaltErgebnis punkte={punkte} weiter={weiter} letzter={letzter}
                      text={<>Gesucht war die Linie {l.nr}, <b>{l.name.replace(/\s+-\s+/g, ' – ')}</b>. <a className="underline underline-offset-2" href={`#/linie/${l.nr}`}>Zur Linie</a></>} />
      )}
    </div>
  )
}

/* ---------- Halt 5: Kompass ---------- */

/** der Pfeil der Richtung: N oben, O rechts; gedreht in die gefragte Richtung */
function Kompass({ r }: { r: Richtung }) {
  const dreh = { nord: 0, ost: 90, sued: 180, west: 270 }[r]
  return (
    <svg viewBox="-30 -30 60 60" className="size-16 flex-none" aria-hidden="true">
      <circle r="27" strokeWidth="1.5" className="fill-sbb-milk stroke-sbb-cloud dark:fill-sbb-charcoal dark:stroke-sbb-iron" />
      {(['N', 'O', 'S', 'W'] as const).map((t, i) => {
        const a = (i * 90 * Math.PI) / 180
        return <text key={t} x={Math.sin(a) * 20} y={-Math.cos(a) * 20 + 3.5} fontSize="9" textAnchor="middle" className="fill-sbb-metal dark:fill-sbb-storm">{t}</text>
      })}
      <g transform={`rotate(${dreh})`}>
        <path d="M0,-15 L5,2 L0,-1 L-5,2 Z" className="fill-sbb-red" />
        <path d="M0,15 L5,2 L0,-1 L-5,2 Z" className="fill-sbb-charcoal dark:fill-sbb-white" opacity=".35" />
      </g>
    </svg>
  )
}

/**
 * Halt 5 (Michael, 2026-12-03: «welcher Bahnhof liegt nördlicher, östlicher?»): vier Bahnhöfe der Reihe nach antippen, zuerst der, der am
 * weitesten in der gefragten Richtung liegt. Je richtigem Platz 25 Punkte. Danach die Karte mit den vier Bahnhöfen und je einer Linie quer
 * zur Richtung, so sieht man, wer weiter liegt. Je zwei liegen mindestens KOMPASS_AB_KM auseinander (Regel 9).
 */
export function KompassHalt({ auf, lageVon, zustand, punkte, setReihe, loesen, weiter, letzter }: {
  auf: Aufgaben; lageVon: (u: number) => [number, number] | null; zustand: { reihe: number[]; fertig: boolean }; punkte: number | null
  setReihe: (reihe: number[]) => void; loesen: (p: number) => void; weiter: () => void; letzter: boolean
}) {
  const { daten, linien, fehler } = useKarte()
  const { r, wahl, loesung } = auf.kompass
  const [von, nach, ste] = RICHTUNG_TEXT[r]
  const fertig = punkte !== null
  const reihe = zustand.reihe
  const tippen = (uic: number) => {
    if (fertig) return
    const k = reihe.indexOf(uic)
    // nochmals tippen nimmt ihn und alle danach wieder heraus
    setReihe(k >= 0 ? reihe.slice(0, k) : [...reihe, uic])
  }
  const pruefen = () => {
    const p = kompassPunkte(reihe, loesung)
    antwortTon(p === 100 ? 'richtig' : 'falsch')
    loesen(p)
  }
  const orte = loesung.map((b) => { const l = lageVon(b.id) ?? [46.8, 8.2]; const [x, y] = lage(l[0], l[1]); return { b, x, y } })
  const start: Box = useMemo(() => {
    const xs = orte.map((o) => o.x), ys = orte.map((o) => o.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    // Rand für die Namen rechts der Punkte (gewählt)
    return { cx: (x0 + x1) / 2 + 0.1, cy: (y0 + y1) / 2, w: Math.max((x1 - x0) * 1.3 + 0.7, (y1 - y0) * 1.35 * 1.6 + 0.3, 0.6) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auf])
  const quer = r === 'nord' || r === 'sued'
  // in der Auflösung je Bahnhof, wie weit er vom vorigen in der Richtung liegt (Michael, 2026-12-03: «Spannend hingegen wären die Diferenzen in
  // Kilometern angegeben»; gerechnet aus der Lage im Index der App wie die Regel der 10 km, auf den km gerundet)
  const abstand = (i: number) => {
    const a = lageVon(loesung[i - 1].id), b = lageVon(loesung[i].id)
    return a && b ? Math.round(inRichtung(r, a) - inRichtung(r, b)) : null
  }
  return (
    <div className="mt-2">
      <h2 className="text-xl font-bold">Halt 5: Kompass</h2>
      <div className="mt-1 flex items-center gap-3">
        <Kompass r={r} />
        <p>Tippe die vier Bahnhöfe von {von} nach {nach} an: zuerst der {ste}. Nochmals tippen nimmt einen wieder heraus.</p>
      </div>
      <ol className="mt-4 space-y-2">
        {(fertig ? loesung : wahl).map((b, i) => {
          const platz = reihe.indexOf(b.id)
          const ok = fertig && reihe[i] === b.id
          return (
            <li key={b.id}>
              <button type="button" disabled={fertig} onClick={() => tippen(b.id)}
                      className={`${WEISS} flex w-full items-center gap-3 text-left disabled:!opacity-100
                                  ${fertig ? (ok ? '!border-[#2e7d32] !bg-[#2e7d32] !text-white' : '!border-sbb-red') : ''}`}>
                <span className={`inline-flex size-7 flex-none items-center justify-center rounded-full text-sm font-bold
                                  ${fertig ? (ok ? 'bg-white text-[#2e7d32]' : 'bg-sbb-red text-white') : platz >= 0 ? 'bg-sbb-charcoal text-white dark:bg-sbb-white dark:text-sbb-black' : 'border border-sbb-cloud dark:border-sbb-iron'}`}>
                  {fertig ? i + 1 : platz >= 0 ? platz + 1 : ''}
                </span>
                <span className="flex-1 font-medium">{b.name}</span>
                {fertig && !ok && <span className="text-sm">dein Platz: {reihe.indexOf(b.id) + 1 || '–'}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {!fertig && (
        <>
          <button type="button" className={`mt-4 ${ROT}`} disabled={reihe.length < loesung.length} onClick={pruefen}>Prüfen</button>
          <p className={`mt-2 ${LEISE}`}>Je Bahnhof am richtigen Platz {KOMPASS_JE_PLATZ} Punkte. Je zwei liegen mindestens {KOMPASS_AB_KM} km auseinander.</p>
        </>
      )}
      {fertig && (
        <HaltErgebnis punkte={punkte} weiter={weiter} letzter={letzter}
                      text={<>Von {von} nach {nach}: {loesung.map((b) => b.name).join(', ')}.</>}>
          {fehler ? <p className={`mt-3 ${LEISE}`}>Die Karte konnte nicht geladen werden.</p>
            : !daten || !linien ? <KartenPlatz />
            : (
              <Netzkarte daten={daten} linien={linien} start={start} ohneOrte ohneNamen titel="Die vier Bahnhöfe auf der Karte"
                zeichnen={(px, box, h) => (
                  <>
                    {orte.map((o) => quer
                      ? <line key={`l${o.b.id}`} x1={box.cx - box.w} x2={box.cx + box.w} y1={o.y} y2={o.y} strokeWidth={1} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" className="stroke-sbb-red" />
                      : <line key={`l${o.b.id}`} y1={box.cy - h} y2={box.cy + h} x1={o.x} x2={o.x} strokeWidth={1} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" className="stroke-sbb-red" />)}
                    {/* der Abstand zwischen je zwei Linien auf der Karte, mit Pfeil (seit 2026-12-03, Michael: «Die Distanzangaben … sollen auf der Karte
                        zwischen den Linien schön platziert werden»): oben oder unten, links oder rechts, wo die beiden Bahnhöfe weiter weg sind */}
                    {orte.slice(1).map((o, k) => {
                      const v = orte[k], km = abstand(k + 1)
                      if (km === null) return null
                      const rand = 16 * px
                      const text = `${km.toLocaleString('de-CH')} km`
                      const schrift = { fontSize: 11 * px, strokeWidth: 3 * px, paintOrder: 'stroke' as const,
                        className: 'fill-sbb-black stroke-white font-bold dark:fill-sbb-white dark:stroke-sbb-midnight' }
                      const pfeil = (x1: number, y1: number, x2: number, y2: number) => {
                        const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, sp = 4 * px
                        const kopf = (x: number, y: number, d: number) => `M${x - d * ux * sp - uy * sp},${y - d * uy * sp + ux * sp} L${x},${y} L${x - d * ux * sp + uy * sp},${y - d * uy * sp - ux * sp}`
                        return <path d={`M${x1},${y1} L${x2},${y2} ${kopf(x1, y1, -1)} ${kopf(x2, y2, 1)}`} fill="none" strokeWidth={1.3} vectorEffect="non-scaling-stroke"
                                     className="stroke-sbb-black dark:stroke-sbb-white" />
                      }
                      if (!quer) {
                        const oben = box.cy - h / 2 + rand, unten = box.cy + h / 2 - rand
                        const y = Math.min(Math.abs(o.y - oben), Math.abs(v.y - oben)) >= Math.min(Math.abs(o.y - unten), Math.abs(v.y - unten)) ? oben : unten
                        const a = Math.min(o.x, v.x) + 2 * px, b = Math.max(o.x, v.x) - 2 * px
                        // ist der Abstand zu schmal für die Zahl, steht sie rechts daneben
                        const eng = b - a < 46 * px
                        return <g key={`d${o.b.id}`}>{pfeil(a, y, b, y)}<text x={eng ? b + 6 * px : (a + b) / 2} y={eng ? y + 4 * px : y - 4 * px} textAnchor={eng ? 'start' : 'middle'} {...schrift}>{text}</text></g>
                      }
                      const links = box.cx - box.w / 2 + 2 * rand, rechts = box.cx + box.w / 2 - 2 * rand
                      const x = Math.min(Math.abs(o.x - links), Math.abs(v.x - links)) >= Math.min(Math.abs(o.x - rechts), Math.abs(v.x - rechts)) ? links : rechts
                      const a = Math.min(o.y, v.y) + 2 * px, b = Math.max(o.y, v.y) - 2 * px
                      return <g key={`d${o.b.id}`}>{pfeil(x, a, x, b)}<text x={x + (x === links ? 5 : -5) * px} y={(a + b) / 2 + 4 * px} textAnchor={x === links ? 'start' : 'end'} {...schrift}>{text}</text></g>
                    })}
                    {orte.map((o, i) => (
                      <g key={o.b.id}>
                        <circle cx={o.x} cy={o.y} r={9 * px} strokeWidth={2} vectorEffect="non-scaling-stroke" className="fill-sbb-red stroke-white dark:stroke-sbb-midnight" />
                        <text x={o.x} y={o.y + 4 * px} fontSize={11 * px} textAnchor="middle" className="fill-white font-bold">{i + 1}</text>
                        {/* liegt ein Bahnhof davor nah daneben, steht der Name links, sonst überdecken sich die Namen */}
                        {(() => {
                          const links = orte.slice(0, i).some((v) => Math.abs(v.y - o.y) < 16 * px && Math.abs(v.x - o.x) < 130 * px && v.x <= o.x + 2 * px)
                            && orte.slice(0, i).every((v) => !(Math.abs(v.y - o.y) < 16 * px && v.x < o.x && o.x - v.x > 130 * px))
                          return <text x={o.x + (links ? -13 : 13) * px} y={o.y + 4 * px} fontSize={12 * px} strokeWidth={3 * px} paintOrder="stroke" textAnchor={links ? 'end' : 'start'}
                                       className="fill-sbb-black stroke-white font-bold dark:fill-sbb-white dark:stroke-sbb-midnight">{o.b.name}</text>
                        })()}
                      </g>
                    ))}
                  </>
                )}
                beschriftung={<>Rot die vier Bahnhöfe in der richtigen Reihenfolge, dort, wo der Index der App ihre Lage angibt; gestrichelt je eine Linie {quer ? 'von West nach Ost' : 'von Nord nach Süd'} durch jeden, dazwischen der Abstand in dieser Richtung, gerechnet aus der Lage und auf den km gerundet.</>} />
            )}
        </HaltErgebnis>
      )}
    </div>
  )
}

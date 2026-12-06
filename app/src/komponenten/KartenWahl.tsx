/**
 * Probefahren auf der Karte wählen (Michael, 2026-12-01: «Beim Probefahren wäre doch eigentlich sehr cool, wenn man eine Schweizerkarte hätte und
 * dort die wichtigsten Bahnhöfe sehen und miteinander verbinden könnte. Zoomt man hinein erscheinen weitere Bahnhöfe. Durchs Verbinden erhält man die
 * Richtung die man fahren will. Beim Loslassen kommt eine Frage, ob man die Strecke von A nach B fahren will und kann gleich starten», «Bau das bitte
 * direkt ein, aber als Alternative zum bisherigen Modell ok?», «Auch gleich mit dem «Über»»):
 * die Karte von Taktland mit dem Netz; ganz herausgezoomt die Bahnhöfe mit den meisten Ein- und Aussteigenden, näher mehr (BAHNHOEFE_GANZ, gewählt);
 * auf dem Handy zwei Tipps (Start, dann Ziel), am Computer auch Ziehen von A nach B; seit 2026-12-04 in der Karte «Start» oben rechts, die
 * andere Richtung als Doppelpfeil unten rechts über −, + und Vollbild (Michael: «Beim Probefahren auf der Karte sollen die Buttons weg»). Der Weg ist der kürzeste im Netz der Seite «Strecke», wie bei «Eigene Strecke».
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { knopfTon } from '../audio'
import { nachbarnBauen } from '../bahnen'
import { streckenLaden } from '../daten'
import { dreiDVormerken } from '../relief'
import type { IndexEintrag, StreckenNetz } from '../typen'
import { wegSuchen } from '../wegsuche'
import { abschnittVerlauf } from './Fahrplanspiele'
import { type Box, KARTEN_KNOPF, KartenPlatz, lage, Netzkarte, pfad, useKarte } from './Netzkarte'
import { probeStarten } from './Probefahrten'
import { FesteKarte, type Kategorie } from './Sehenswert'
/** was die Karte zum Wählen nie zeigt (seit 2026-12-06) */
const KARTE_FEST = new Set<Kategorie>(['gipfel', 'kgs', 'seilbahn', 'kmnetz', 'luftbild', 'wetter'])
import { ausKarte, ausKarteSetzen } from '../mitfahren'

/** so viele Bahnhöfe ganz herausgezoomt, näher mit dem Quadrat des Zooms mehr (gewählt) */
const BAHNHOEFE_GANZ = 25
/** so viele Bildpunkte Abstand halten zwei gezeigte Bahnhöfe mindestens (gewählt) */
const ABSTAND_PX = 16
/** so weit neben einem Bahnhof trifft ein Tipp oder das Loslassen ihn noch, Bildpunkte (gewählt) */
const TREFFER_PX = 18

interface Halt { uic: number; name: string; x: number; y: number; rang: number }

export function KartenWahl({ ziele }: { ziele: IndexEintrag[] }) {
  const { daten, linien, fehler } = useKarte()
  const [netz, setNetz] = useState<StreckenNetz | null>(null)
  useEffect(() => { streckenLaden().then(setNetz).catch(() => {}) }, [])
  const nachbarn = useMemo(() => (netz ? nachbarnBauen(netz, new Set()) : null), [netz])
  // nach «Fahrt schliessen» wieder mit der gefahrenen Strecke
  const [von, setVon] = useState<number | null>(ausKarte?.von ?? null)
  const [nach, setNach] = useState<number | null>(ausKarte?.nach ?? null)
  const [ueber, setUeber] = useState<number | null>(ausKarte?.ueber ?? null)
  const oben = useRef<HTMLDivElement | null>(null)
  useEffect(() => { if (ausKarte) window.setTimeout(() => oben.current?.scrollIntoView({ block: 'start' }), 300) }, [])
  const [zug, setZug] = useState<{ x: number; y: number } | null>(null)
  const zugVon = useRef<number | null>(null)
  /** die Maus hat schon beim Loslassen gewählt: der Klick danach zählt nicht nochmals */
  const mausFertig = useRef(false)

  // nur Bahnhöfe, die im Netz liegen, geordnet nach Ein- und Aussteigenden (ohne Angabe zuletzt)
  const halte = useMemo<Halt[]>(() => ziele
    .filter((b) => b.lat !== null && b.lon !== null && (!netz || netz.bahnhoefe[String(b.uic)]))
    .sort((a, b) => (b.dwv ?? -1) - (a.dwv ?? -1))
    .map((b, rang) => { const [x, y] = lage(b.lat!, b.lon!); return { uic: b.uic, name: b.name, x, y, rang } }), [ziele, netz])
  const nachUic = useMemo(() => new Map(halte.map((h) => [h.uic, h])), [halte])
  const start = useMemo<Box>(() => {
    const [x0, y0] = lage(47.85, 5.9), [x1, y1] = lage(45.8, 10.55)
    const ganz = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: (x1 - x0) * 1.02 }
    // zurück von der Fahrt: der Ausschnitt um die gefahrene Strecke, mit Rand, höchstens die ganze Schweiz (gewählt)
    const p = ausKarte ? [ausKarte.von, ausKarte.nach, ausKarte.ueber].map((u) => ziele.find((b) => b.uic === u))
      .filter((b): b is IndexEintrag => !!b && b.lat !== null && b.lon !== null).map((b) => lage(b.lat!, b.lon!)) : []
    if (p.length < 2) return ganz
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
    const w = Math.min(ganz.w, Math.max(ganz.w / 12, (Math.max(...xs) - Math.min(...xs)) * 1.8, (Math.max(...ys) - Math.min(...ys)) * 1.8 * 1.5))
    return { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, w }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // der Weg: von (über) nach, je Stück der kürzeste im Netz
  const weg = useMemo(() => {
    if (!netz || !nachbarn || !linien || !von || !nach) return null
    const k = [von, ueber, nach].filter((u): u is number => !!u).map((u) => netz.bahnhoefe[String(u)])
    if (k.some((x) => !x)) return null
    const pkt: Array<[number, number]> = []
    for (let i = 1; i < k.length; i++) {
      const w = wegSuchen(nachbarn, k[i - 1], k[i])
      if (!w) return null
      w.abschnitte.forEach((e, j) => pkt.push(...abschnittVerlauf(e, e.von === w.punkte[j], linien, netz)))
    }
    return pkt.length >= 2 ? pkt : null
  }, [netz, nachbarn, linien, von, nach, ueber])

  /*
   * seit 2026-12-04 ohne Knöpfe unter der Karte (Michael: «Über wählen neu: Man klickt einfach weitere Bahnhöfe an, so ist der zweite dann der
   * Über-Bahnhof», «Neu Wählen neu: einfach neben die bereits ausgewählte Strecke klicken und man kann neu beginnen»): der dritte Bahnhof wird das
   * neue Ziel, das bisherige Ziel der Bahnhof «über»; ist «über» schon gewählt, wechselt nur noch das Ziel
   */
  const tippen = (uic: number) => {
    knopfTon(true)
    if (uic === von) { neu(); return }
    if (uic === nach) { if (ueber) { setNach(ueber); setUeber(null) } else setNach(null); return }
    if (uic === ueber) { setUeber(null); return }
    if (!von) { setVon(uic); return }
    if (!nach) { setNach(uic); return }
    if (!ueber) setUeber(nach)
    setNach(uic)
  }
  const neu = () => { setVon(null); setNach(null); setUeber(null) }
  /** ein Tipp neben die Bahnhöfe: neu beginnen, nur wenn die Maus oder der Finger dabei kaum gewandert ist */
  const leerDruck = useRef<{ x: number; y: number } | null>(null)

  if (fehler) return <p className="mt-3 text-sm text-sbb-metal">Die Karte konnte nicht geladen werden.</p>
  if (!daten || !linien) return <KartenPlatz />
  const name = (u: number | null) => (u ? nachUic.get(u)?.name ?? String(u) : '')
  const anleitung = !von ? 'Tippe auf den Start.' : !nach ? `Start: ${name(von)}. Jetzt das Ziel antippen.` : null

  return (
    <div ref={oben} className="mt-4 scroll-mt-4">
      <p className="min-h-6 text-sm font-medium">{anleitung ?? `${name(von)} → ${name(nach)}${ueber ? ` über ${name(ueber)}` : ''}`}</p>
      <p className="text-xs text-sbb-metal dark:text-sbb-storm">
        {!von || !nach ? '' : !weg && netz ? <span className="text-sbb-red">Im Netz liess sich kein Weg finden.</span>
          : 'Ein weiterer Bahnhof wird das Ziel, der bisherige der Halt «über». Ein Tipp daneben beginnt neu.'}
      </p>
      {/* ohne die Schalter Orte, Gipfel, Kultur, Seilbahn, Gebiete, Wald und Siedlung darunter (seit 2026-12-06, Michael: Bildschirmfoto, durchgestrichen) */}
      {/* immer gleich: Gebiete, Wald und Siedlung an, Gipfel, Kultur, Seilbahnen, Km-Netz, Luftbild aus, was auch gemerkt ist (seit 2026-12-06, Michael:
          «Ja, immer gleich zeigen») */}
      <FesteKarte versteckt={KARTE_FEST}>
      <Netzkarte daten={daten} linien={linien} start={start} ohneOrte ohneLegende titel="Karte zum Wählen der Strecke" knoepfeInKarte radOhneTaste
        obenRechts={von && nach && weg ? (
          <button type="button" onClick={() => { dreiDVormerken(); probeStarten({ von, nach, ueber }); ausKarteSetzen({ von, nach, ueber }) }}
                  className="flex h-10 items-center gap-2 rounded-lg bg-sbb-red px-4 font-bold text-white shadow-[0_1px_3px_rgba(0,0,0,0.45)] hover:bg-sbb-red125">
            <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg>Start
          </button>
        ) : undefined}
        untenRechts={von && nach ? (
          <button type="button" onClick={() => { knopfTon(true); setVon(nach); setNach(von) }} aria-label="Andere Richtung" title="Andere Richtung" className={KARTEN_KNOPF}>
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 5.5h11M10 2.5l3 3-3 3M14 10.5H3M6 7.5l-3 3 3 3" />
            </svg>
          </button>
        ) : undefined}
        beschriftung={<>Bahnhöfe laut Index der App, ganz herausgezoomt die mit den meisten Ein- und Aussteigenden laut SBB, näher weitere. Der Weg ist
          der kürzeste im Netz der Seite «Strecke», wie bei «Eigene Strecke»; ob ein Zug ihn so fährt, sagen die Daten nicht.</>}
        zeichnen={(px, box, h) => {
          const x0 = box.cx - box.w / 2, x1 = box.cx + box.w / 2, y0 = box.cy - h / 2, y1 = box.cy + h / 2
          const drin = (p: Halt) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1
          const wieviel = Math.round(BAHNHOEFE_GANZ * (start.w / box.w) ** 2)
          const gezeigt: Halt[] = []
          const gewaehlt = [von, nach, ueber].filter((u): u is number => !!u).map((u) => nachUic.get(u)).filter((p): p is Halt => !!p)
          for (const p of [...gewaehlt, ...halte]) {
            if (gezeigt.length >= wieviel + gewaehlt.length) break
            if (!drin(p) || gezeigt.includes(p)) continue
            if (gezeigt.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < ABSTAND_PX * px)) continue
            gezeigt.push(p)
          }
          // die Namen nur, wo sie einander nicht berühren (grob: 6,2 Bildpunkte je Zeichen, gewählt)
          const namen: Array<{ p: Halt; links: boolean }> = []
          for (const p of gezeigt) {
            const b = (p.name.length * 6.2 + 10) * px, links = p.x > box.cx
            const r = links ? [p.x - b, p.x] : [p.x, p.x + b]
            if (namen.some((n) => {
              const bn = (n.p.name.length * 6.2 + 10) * px, rn = n.links ? [n.p.x - bn, n.p.x] : [n.p.x, n.p.x + bn]
              return Math.abs(n.p.y - p.y) < 13 * px && r[0] < rn[1] && rn[0] < r[1]
            })) continue
            namen.push({ p, links })
          }
          const marke = (u: number | null, text: string) => {
            const p = u ? nachUic.get(u) : null
            return p && (
              <g key={text} pointerEvents="none">
                <circle cx={p.x} cy={p.y} r={10 * px} className="fill-sbb-red stroke-white" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                <text x={p.x} y={p.y + 4 * px} fontSize={11 * px} fontWeight="bold" textAnchor="middle" className="fill-white">{text}</text>
              </g>
            )
          }
          const punktBei = (e: React.PointerEvent<SVGElement>) => {
            const s = (e.currentTarget as SVGElement).ownerSVGElement
            const m = s?.getScreenCTM()
            if (!s || !m) return null
            const q = s.createSVGPoint(); q.x = e.clientX; q.y = e.clientY
            const r = q.matrixTransform(m.inverse())
            return { x: r.x, y: r.y }
          }
          const naechster = (x: number, y: number) => {
            let best: Halt | null = null, d = TREFFER_PX * px
            for (const p of gezeigt) { const dd = Math.hypot(p.x - x, p.y - y); if (dd < d) { d = dd; best = p } }
            return best
          }
          return (
            <>
              {von && (
                <rect x={box.cx - box.w * 2} y={box.cy - h * 2} width={box.w * 4} height={h * 4} fill="transparent"
                      onPointerDown={(e) => { leerDruck.current = { x: e.clientX, y: e.clientY } }}
                      onClick={(e) => {
                        const d = leerDruck.current; leerDruck.current = null
                        if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
                        knopfTon(false); neu()
                      }} />
              )}
              {weg && <path d={pfad(weg)} fill="none" strokeWidth={4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"
                            className="stroke-sbb-red" />}
              {zug && zugVon.current && nachUic.get(zugVon.current) && (
                <line x1={nachUic.get(zugVon.current)!.x} y1={nachUic.get(zugVon.current)!.y} x2={zug.x} y2={zug.y} strokeWidth={3}
                      strokeDasharray="6 4" vectorEffect="non-scaling-stroke" className="stroke-sbb-red" pointerEvents="none" />
              )}
              {gezeigt.map((p) => (
                <circle key={p.uic} cx={p.x} cy={p.y} r={4.5 * px} strokeWidth={1.5} vectorEffect="non-scaling-stroke" pointerEvents="none"
                        className="fill-white stroke-sbb-charcoal dark:fill-sbb-midnight dark:stroke-sbb-white" />
              ))}
              {namen.map(({ p, links }) => (
                <text key={`n${p.uic}`} x={p.x + (links ? -8 : 8) * px} y={p.y + 3.5 * px} fontSize={10.5 * px} fontWeight="bold" pointerEvents="none"
                      textAnchor={links ? 'end' : 'start'} className="fill-sbb-black stroke-white dark:fill-sbb-white dark:stroke-sbb-midnight"
                      strokeWidth={3} paintOrder="stroke" vectorEffect="non-scaling-stroke">{p.name}</text>
              ))}
              {marke(ueber, 'Ü')}
              {marke(nach, 'B')}
              {marke(von, 'A')}
              {/* die Trefferflächen: ein Tipp wählt, mit der Maus auch Ziehen von A nach B */}
              {gezeigt.map((p) => (
                <circle key={`t${p.uic}`} cx={p.x} cy={p.y} r={TREFFER_PX * px} fill="transparent" className="cursor-pointer"
                  onPointerDown={(e) => {
                    if (e.pointerType !== 'mouse' || e.button !== 0) return
                    e.stopPropagation(); (e.currentTarget as SVGElement).setPointerCapture(e.pointerId)
                    zugVon.current = p.uic
                  }}
                  onPointerMove={(e) => {
                    if (zugVon.current === null) return
                    const q = punktBei(e)
                    if (q && Math.hypot(q.x - p.x, q.y - p.y) > 8 * px) setZug(q)
                  }}
                  onPointerUp={(e) => {
                    const a = zugVon.current
                    zugVon.current = null
                    if (a === null) return
                    mausFertig.current = true
                    const q = punktBei(e)
                    const b = q && zug ? naechster(q.x, q.y) : null
                    setZug(null)
                    if (b && b.uic !== a) { knopfTon(true); setVon(a); setNach(b.uic); setUeber(null); return }
                    if (!zug) tippen(a)
                  }}
                  onClick={() => { if (mausFertig.current) { mausFertig.current = false; return } tippen(p.uic) }}>
                  <title>{p.name}</title>
                </circle>
              ))}
            </>
          )
        }} />
      </FesteKarte>
    </div>
  )
}

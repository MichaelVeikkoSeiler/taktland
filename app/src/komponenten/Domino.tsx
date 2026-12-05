/**
 * «Linien-Domino» (Michael, 2026-11-29): von A nach B Stein an Stein legen, Logik in src/domino.ts. Ein Stein passt, wenn eines seiner Enden der
 * Bahnhof am Ende der Kette ist; er dreht sich dann von selbst. Ein falscher Stein führt in eine Sackgasse: zurücknehmen kostet Punkte.
 */
import { partieMerken } from '../spielverlauf'
import { SpielVerlauf } from './SpielVerlauf'
import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { antwortTon, knopfTon } from '../audio'
import { indexLaden, streckenLaden } from '../daten'
import {
  ABZUG_PASST_NICHT, ABZUG_SACKGASSE, bestLesen, bestSetzen, type DRunde, type DStation, type DVorrat, punkteRunde, RUNDEN, rundenZiehen,
  type Stein, vorratBauen,
} from '../domino'
import { Ladefehler } from './Ladefehler'
import type { StreckenNetz } from '../typen'
import { wegSuchen } from '../wegsuche'
import { abschnittVerlauf } from './Fahrplanspiele'
import { type Box, KartenPlatz, lage, Netzkarte, pfad, SEITENVERHAELTNIS, useKarte } from './Netzkarte'
import { Zurueck } from './Zurueck'

const ROT = 'min-h-12 rounded-lg bg-sbb-red px-6 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40'
const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'

/*
 * Gestaltung seit 2026-12-05 (Michael, 2026-12-04: «Wie können wir das Liniendomino noch viel attraktiver gestalten? … ästhetisch überhaupt noch nicht da,
 * wo ich sein möchte», dann «Bitte alle Schritte fürs Domino umbauen für alle»), nach dem Auftaktbild: Steine crème mit roter Linie und Haltepunkten als
 * Ringe wie im Logo, Start und Ziel als Schilder A und B, die Kette als Strecke in Schlangenlinie auf einem Holztisch, eine kleine Karte mit der gelegten
 * Strecke, Steine gleiten an die Kette und rasten mit einem Klick ein, ein falscher wackelt, am Ziel fährt ein Zug die Kette ab. Farben und Masse gewählt.
 */
const CREME = '#f7f1e4', RILLE = '#ddd0b6', KARMIN = '#a8102e'
const STEIN_SCHATTEN = '0 2px 0 #d6c8ab, 0 5px 10px rgba(60,35,10,.22)'
/** die Haltepunkte auf dem Stein, Anteil der Breite von links (gewählt) */
const PUNKT_L = 18, PUNKT_R = 82
/** Holztisch: ein heller Ton mit feiner Maserung, im Dunkelmodus dunkler (gewählt) */
const TISCH = 'bg-[#e6cfaa] dark:bg-[#3b2c1f] [background-image:repeating-linear-gradient(176deg,rgba(120,80,40,.07)_0_2px,transparent_2px_11px),repeating-linear-gradient(181deg,rgba(255,255,255,.08)_0_1px,transparent_1px_23px)]'
/** leichte Schräge der Steine in der Hand, je Stein fest */
const schraeg = (id: number) => ((id * 37) % 7) - 3

/** Schild A oder B wie im Auftaktbild */
function Schild({ text, klein }: { text: string; klein?: boolean }) {
  return (
    <span className={`inline-flex flex-none items-center justify-center rounded-md bg-sbb-red font-bold text-white shadow-[0_2px_4px_rgba(0,0,0,.3)] ring-2 ring-white ${klein ? 'size-6 text-sm' : 'size-8 text-lg'}`}>{text}</span>
  )
}

/** ein Dominostein: crème, in der Mitte eine Rille, darauf die rote Linie mit zwei Haltepunkten, darunter die Bahnhöfe; links und rechts je nach Lage */
const DStein = forwardRef<HTMLDivElement, {
  links: DStation; rechts: DStation; art?: 'hand' | 'gelegt' | 'sackgasse'; onClick?: () => void; drehung?: number; label?: string; klein?: boolean
}>(function DStein({ links, rechts, art = 'hand', onClick, drehung = 0, label, klein }, ref) {
  const inhalt = (
    <>
      <span aria-hidden="true" className="absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 rounded" style={{ background: RILLE }} />
      <span aria-hidden="true" className="absolute top-[21px] h-[3px]" style={{ left: `${PUNKT_L}%`, right: `${100 - PUNKT_R}%`, background: art === 'sackgasse' ? '#767676' : KARMIN }} />
      {[PUNKT_L, PUNKT_R].map((x) => (
        <span key={x} aria-hidden="true" className="absolute top-[14px] size-[17px] -translate-x-1/2 rounded-full border-[3.5px] bg-white"
              style={{ left: `${x}%`, borderColor: art === 'sackgasse' ? '#767676' : KARMIN }} />
      ))}
      {/* in der Hand kleiner, zwei nebeneinander auch auf dem Handy; lange Namen dort auf zwei Zeilen */}
      <span className={`absolute inset-x-0 flex items-end ${klein ? 'bottom-1.5 top-[36px]' : 'bottom-2'}`}>
        {[links, rechts].map((h, i) => (
          <span key={i} className={`w-1/2 px-1.5 text-center font-bold leading-tight text-[#2b2118] ${klein ? 'line-clamp-2 break-words text-[11.5px] sm:text-[12.5px]' : 'truncate text-[13px]'}`}>{h.name}</span>
        ))}
      </span>
    </>
  )
  const stil = { background: art === 'sackgasse' ? '#efe3e0' : CREME, boxShadow: STEIN_SCHATTEN, transform: drehung ? `rotate(${drehung}deg)` : undefined }
  const k = `relative block w-full rounded-xl text-left ${klein ? 'h-[70px]' : 'h-[66px]'}`
  return onClick
    ? <button ref={ref as React.Ref<HTMLButtonElement>} type="button" onClick={onClick} aria-label={label} style={stil}
              className={`${k} transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sbb-red`}>{inhalt}</button>
    : <div ref={ref} style={stil} className={k} aria-label={label}>{inhalt}</div>
})

/** ein senkrechtes Stück Strecke zwischen zwei Steinen der Kette, an der Seite des Haltepunkts */
function Verbindung({ x, gestrichelt }: { x: number; gestrichelt?: boolean }) {
  return (
    <div className="relative h-4" aria-hidden="true">
      <span className="absolute inset-y-0 w-[3px] -translate-x-1/2" style={{ left: `${x}%`, background: gestrichelt ? undefined : KARMIN,
        backgroundImage: gestrichelt ? `repeating-linear-gradient(180deg, ${KARMIN} 0 4px, transparent 4px 8px)` : undefined }} />
    </div>
  )
}

/** die kleine Karte: A, B und die gelegten Steine als Strecke im Netz (der kürzeste Weg wie auf der Seite «Strecke») */
function DominoKarte({ runde, kette, netz, nachbarn }: { runde: DRunde; kette: Stein[]; netz: StreckenNetz; nachbarn: DVorrat['nachbarn'] }) {
  const { daten, linien, fehler } = useKarte()
  const start = useMemo<Box>(() => {
    const p = [runde.start, runde.ziel, ...runde.weg].map((s) => lage(s.lat, s.lon))
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.5, (Math.max(...ys) - Math.min(...ys)) * 1.5 * SEITENVERHAELTNIS, 0.5)
    return { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, w }
  }, [runde])
  const stuecke = useMemo(() => (linien ? kette.map((s) => {
    const w = wegSuchen(nachbarn, s.a.k, s.b.k)
    const pkt: Array<[number, number]> = []
    w?.abschnitte.forEach((e, j) => pkt.push(...abschnittVerlauf(e, e.von === w.punkte[j], linien, netz)))
    return { s, pkt: pkt.length >= 2 ? pkt : [lage(s.a.lat, s.a.lon), lage(s.b.lat, s.b.lon)] }
  }) : []), [kette, linien, netz, nachbarn])
  if (fehler) return null
  if (!daten || !linien) return <KartenPlatz />
  const halte = [runde.start, ...kette.map((s) => s.b)]
  return (
    <Netzkarte key={`${runde.start.k}-${runde.ziel.k}`} daten={daten} linien={linien} start={start} ohneOrte knoepfeInKarte titel="Karte der gelegten Strecke"
      beschriftung={<>Die gelegten Steine als Strecke: je Stein der kürzeste Weg im Netz der Seite «Strecke»; ob ein Zug ihn so fährt, sagen die Daten nicht.
        Lage der Bahnhöfe laut Index der App.</>}
      zeichnen={(px) => (
        <>
          {stuecke.map(({ s, pkt }) => (
            <path key={s.id} d={pfad(pkt)} fill="none" strokeWidth={4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"
                  className={s.richtig ? 'stroke-sbb-red' : 'stroke-sbb-metal'} strokeDasharray={s.richtig ? undefined : '6 4'} />
          ))}
          {halte.slice(1, -1).map((h) => { const [x, y] = lage(h.lat, h.lon); return (
            <circle key={h.k} cx={x} cy={y} r={4.5 * px} strokeWidth={2.5} vectorEffect="non-scaling-stroke" className="fill-white stroke-sbb-red" />
          ) })}
          {[[runde.start, 'A'], [runde.ziel, 'B']].map(([h, t]) => { const st = h as DStation, [x, y] = lage(st.lat, st.lon); return (
            <g key={t as string}>
              <rect x={x - 9 * px} y={y - 9 * px} width={18 * px} height={18 * px} rx={4 * px} className="fill-sbb-red stroke-white" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              <text x={x} y={y + 4.5 * px} fontSize={12 * px} fontWeight="bold" textAnchor="middle" className="fill-white">{t as string}</text>
              <text x={x + 13 * px} y={y + 4 * px} fontSize={11 * px} fontWeight="bold" className="fill-sbb-black stroke-white dark:fill-sbb-white dark:stroke-sbb-midnight"
                    strokeWidth={3} paintOrder="stroke" vectorEffect="non-scaling-stroke">{st.name}</text>
            </g>
          ) })}
        </>
      )} />
  )
}

export function Domino() {
  const [vorrat, setVorrat] = useState<DVorrat | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  const [netz, setNetz] = useState<StreckenNetz | null>(null)
  useEffect(() => {
    Promise.all([streckenLaden(), indexLaden()]).then(([n, i]) => { setNetz(n); setVorrat(vorratBauen(n, i)) }).catch((e: Error) => setFehler(e.message))
  }, [])
  // für die Bewegung: wo der Stein in der Hand lag, die Steine der Hand und der Kette, die Kette selbst, der Zug am Ziel
  const flug = useRef<{ id: number; rect: DOMRect; drehung: number } | null>(null)
  const handRefs = useRef(new Map<number, HTMLElement>())
  const ketteRefs = useRef(new Map<number, HTMLElement>())
  const ketteBox = useRef<HTMLDivElement | null>(null)
  const zugRef = useRef<HTMLDivElement | null>(null)
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const [runden, setRunden] = useState<DRunde[] | null>(null)
  const [nr, setNr] = useState(0)
  const [kette, setKette] = useState<Stein[]>([])
  const [sackgassen, setSackgassen] = useState(0)
  const [passtNicht, setPasstNicht] = useState(0)
  const [punkte, setPunkte] = useState<number[]>([])
  const [neuBest, setNeuBest] = useState(false)
  const [best, setBest] = useState(bestLesen)

  const runde = runden?.[nr] ?? null
  const ende = runde ? (kette.length ? kette[kette.length - 1].b : runde.start) : null
  const fertig = !!runde && ende?.k === runde.ziel.k
  const hand = useMemo(() => (runde ? runde.steine.filter((s) => !kette.some((k) => k.id === s.id)) : []), [runde, kette])
  const passt = (s: Stein) => !!ende && (s.a.k === ende.k || s.b.k === ende.k)
  const sackgasse = !!runde && !fertig && kette.length > 0 && !hand.some(passt)
  const summe = punkte.reduce((a, b) => a + b, 0)

  const starten = () => {
    if (!vorrat) return
    setRunden(rundenZiehen(vorrat)); setNr(0); setKette([]); setSackgassen(0); setPasstNicht(0); setPunkte([]); setNeuBest(false)
  }
  const legen = (s: Stein) => {
    if (!ende || fertig) return
    if (!passt(s)) {
      antwortTon('falsch'); setPasstNicht(passtNicht + 1);
      // der Stein wackelt kurz
      if (!ruhig()) handRefs.current.get(s.id)?.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${schraeg(s.id)}deg)` })), { duration: 420 })
      return
    }
    const el = handRefs.current.get(s.id)
    if (el) flug.current = { id: s.id, rect: el.getBoundingClientRect(), drehung: schraeg(s.id) }
    if (ruhig() || !el) knopfTon(true)
    const gedreht = s.a.k === ende.k ? s : { ...s, a: s.b, b: s.a }
    const neu = [...kette, gedreht]
    setKette(neu)
    if (gedreht.b.k === runde!.ziel.k) {
      const p = punkteRunde(sackgassen, passtNicht)
      setPunkte([...punkte, p])
      window.setTimeout(() => antwortTon(p >= 75 ? 'richtig' : 'falsch'), 450)
    }
  }
  const zuruecknehmen = () => {
    if (!kette.length || fertig) return
    const weg = kette[kette.length - 1]
    if (!weg.richtig) setSackgassen(sackgassen + 1)
    knopfTon(false)
    setKette(kette.slice(0, -1))
  }
  const weiter = () => {
    if (nr + 1 >= (runden?.length ?? 0)) {
      const n = bestSetzen(summe); setNeuBest(n); setBest(bestLesen()); partieMerken('domino', summe, RUNDEN * 100); setNr(RUNDEN)
      if (n) antwortTon('bestwert')
      return
    }
    setNr(nr + 1); setKette([]); setSackgassen(0); setPasstNicht(0)
    window.scrollTo({ top: 0 })
  }

  // der Stein gleitet aus der Hand an seinen Platz in der Kette und dreht sich dabei, bis er passt; beim Einrasten ein Klick
  useLayoutEffect(() => {
    const f = flug.current
    flug.current = null
    if (!f) return
    const el = ketteRefs.current.get(f.id)
    const i = kette.findIndex((k) => k.id === f.id)
    if (!el || i < 0) { knopfTon(true); return }
    const r = el.getBoundingClientRect()
    const urspruenglich = runde!.steine.find((x) => x.id === f.id)!
    // in der Hand links a; in der Kette links a der gedrehten, in ungeraden Reihen b
    const linksJetzt = i % 2 ? kette[i].b : kette[i].a
    const dreh = (linksJetzt.k === urspruenglich.a.k ? 0 : 180) + f.drehung
    const dx = f.rect.left + f.rect.width / 2 - (r.left + r.width / 2), dy = f.rect.top + f.rect.height / 2 - (r.top + r.height / 2)
    const a = el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${f.rect.width / r.width}) rotate(${dreh}deg)` }, { transform: 'none' }],
      { duration: 460, easing: 'cubic-bezier(.2,.75,.25,1)' })
    a.onfinish = () => knopfTon(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kette])

  // am Ziel fährt ein kleiner Zug die Kette von A nach B ab
  useEffect(() => {
    if (!fertig || ruhig()) return
    const box = ketteBox.current, zug = zugRef.current
    if (!box || !zug) return
    const t = window.setTimeout(() => {
      const b = box.getBoundingClientRect()
      const punkte: Array<[number, number]> = []
      kette.forEach((k, i) => {
        const el = ketteRefs.current.get(k.id)
        if (!el) return
        const r = el.getBoundingClientRect(), y = r.top - b.top + 22.5
        const [ein, aus] = i % 2 ? [PUNKT_R, PUNKT_L] : [PUNKT_L, PUNKT_R]
        punkte.push([r.left - b.left + (r.width * ein) / 100, y], [r.left - b.left + (r.width * aus) / 100, y])
      })
      if (punkte.length < 2) return
      const bild = punkte.map(([x, y]) => ({ transform: `translate(${x - 13}px, ${y - 7}px)`, opacity: 1 }))
      bild.push({ ...bild[bild.length - 1], opacity: 0 })
      zug.animate(bild, { duration: 650 * kette.length + 400, easing: 'linear' })
    }, 550)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fertig])

  if (fehler) return <div className="px-4 py-6"><Ladefehler was="Das Netz konnte nicht geladen werden." fehler={fehler} /></div>
  const reihe = kette.length
  /** Haltepunkt, an dem die Reihe i beginnt und endet */
  const ausgang = (i: number) => (i % 2 ? PUNKT_L : PUNKT_R)
  const SchildZeile = ({ text, name, x, unten }: { text: string; name: string; x: number; unten?: boolean }) => (
    <div className={`relative h-8 ${unten ? '' : ''}`}>
      <div className={`absolute top-0 flex items-center gap-2 ${x > 50 ? 'flex-row-reverse' : ''}`} style={{ left: `${x}%`, transform: 'translateX(-16px)', ...(x > 50 ? { transform: 'translateX(calc(-100% + 16px))' } : {}) }}>
        <Schild text={text} /><span className="whitespace-nowrap text-sm font-bold text-[#2b2118] dark:text-[#f3e6d0]">{name}</span>
      </div>
    </div>
  )
  return (
    <div className="px-4 py-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Linien-Domino</h1>
      {!runden && <>
        <p className="mt-1 max-w-xl leading-relaxed">
          Von A nach B, Stein an Stein: Jeder Stein ist ein Stück eines Wegs durchs Netz zwischen zwei grossen Bahnhöfen. Lege ihn an das Ende der
          Kette, wo einer seiner Bahnhöfe passt. Manche Steine führen in eine Sackgasse.
        </p>
        {best !== null && <p className={`mt-1 ${LEISE}`}>Dein Bestwert: {best} Punkte</p>}
        <button type="button" disabled={!vorrat} onClick={starten} className={`mt-4 ${ROT}`}>{vorrat ? 'Spielen' : 'Netz wird geladen …'}</button>
      </>}
      {runden && !runden.length && <p className="mt-4">Es liess sich keine passende Runde finden.</p>}

      {runde && nr < runden!.length && (
        <div className="mt-4 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
          <div className={`rounded-2xl p-4 shadow-[inset_0_0_0_1px_rgba(90,60,30,.15)] sm:p-6 ${TISCH}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#6b5640] dark:text-[#cdb89a]">Runde {nr + 1} von {runden!.length} · {summe} Punkte</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-lg font-bold text-[#2b2118] dark:text-[#f3e6d0]">
                  <Schild text="A" klein />{runde.start.name}<span aria-hidden="true" className="text-[#a08868]">→</span><Schild text="B" klein />{runde.ziel.name}
                </p>
              </div>
              {reihe > 0 && !fertig && (
                <button type="button" onClick={zuruecknehmen} aria-label="Letzten Stein zurücknehmen" title="Letzten Stein zurücknehmen"
                        className="flex size-10 flex-none items-center justify-center rounded-lg bg-white/80 text-lg shadow-[0_1px_3px_rgba(0,0,0,.3)] dark:bg-sbb-midnight/80">↶</button>
              )}
            </div>

            {/* die Kette als Strecke: Schild A, die Steine in Schlangenlinie, dann der nächste Platz und Schild B */}
            <div ref={ketteBox} className="relative mx-auto mt-4 max-w-md">
              <SchildZeile text="A" name={runde.start.name} x={PUNKT_L} />
              <Verbindung x={PUNKT_L} />
              {kette.map((k, i) => (
                <div key={k.id}>
                  <DStein ref={(el) => { if (el) ketteRefs.current.set(k.id, el); else ketteRefs.current.delete(k.id) }}
                          links={i % 2 ? k.b : k.a} rechts={i % 2 ? k.a : k.b} art={sackgasse && i === reihe - 1 ? 'sackgasse' : 'gelegt'}
                          label={`${k.a.name} – ${k.b.name}`} />
                  <Verbindung x={ausgang(i)} gestrichelt={!fertig && i === reihe - 1} />
                </div>
              ))}
              {!fertig && (
                <>
                  <div className="flex h-[66px] items-center justify-center rounded-xl border-2 border-dashed border-[#a8102e]/45 bg-white/25 px-3 text-center text-sm font-medium text-[#6b5640] dark:text-[#cdb89a]">
                    {reihe === 0 ? `Erster Stein ab ${runde.start.name}` : sackgasse ? 'Sackgasse: kein Stein passt mehr' : `Nächster Stein ab ${ende!.name}`}
                  </div>
                  <Verbindung x={ausgang(reihe)} gestrichelt />
                </>
              )}
              <SchildZeile text="B" name={runde.ziel.name} x={fertig ? ausgang(reihe - 1) : ausgang(reihe)} />
              {/* der Zug am Ziel */}
              <div ref={zugRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 flex h-3.5 w-[26px] items-center justify-center rounded-full opacity-0 shadow-[0_1px_3px_rgba(0,0,0,.45)]"
                   style={{ background: KARMIN }}>
                <span className="h-1 w-[16px] rounded-sm bg-white/90" />
              </div>
            </div>

            {sackgasse && (
              <div className="mx-auto mt-4 max-w-md rounded-xl bg-white/80 p-3 dark:bg-sbb-midnight/80" aria-live="polite">
                <p className="font-bold text-sbb-red">Sackgasse: Von {ende!.name} passt kein Stein weiter.</p>
                <button type="button" onClick={zuruecknehmen} className="mt-2 rounded-lg bg-sbb-red px-4 py-2 font-bold text-white">Letzten Stein zurücknehmen (−{ABZUG_SACKGASSE})</button>
              </div>
            )}
            {!fertig && (
              <>
                <p className="mt-6 font-bold text-[#2b2118] dark:text-[#f3e6d0]">Deine Steine</p>
                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 sm:gap-y-5">
                  {hand.map((st) => (
                    <DStein key={st.id} ref={(el) => { if (el) handRefs.current.set(st.id, el); else handRefs.current.delete(st.id) }}
                            links={st.a} rechts={st.b} drehung={schraeg(st.id)} klein onClick={() => legen(st)} label={`Stein ${st.a.name} und ${st.b.name}`} />
                  ))}
                </div>
                <p className="mt-4 text-sm text-[#6b5640] dark:text-[#cdb89a]">Tippe einen Stein, der an «{ende!.name}» passt; er dreht sich von selbst. Passt er nicht: −{ABZUG_PASST_NICHT}. Einen Stein aus der Sackgasse zurücknehmen: −{ABZUG_SACKGASSE}.</p>
              </>
            )}
            {fertig && (
              <div className="mx-auto mt-5 max-w-md rounded-xl p-4" style={{ background: CREME, boxShadow: STEIN_SCHATTEN }} aria-live="polite">
                <p className="text-lg font-bold text-[#2b2118]">In {runde.ziel.name} angekommen · {punkte[nr]} Punkte</p>
                <p className="mt-1 text-sm text-[#6b5640]">Der Weg durchs Netz: {runde.weg.map((st) => st.name).join(' – ')}. Ob ein Zug ihn so fährt, sagen die Daten nicht.</p>
                <button type="button" onClick={weiter} className={`mt-3 ${ROT}`}>{nr + 1 >= runden!.length ? 'Zum Ergebnis' : 'Nächste Runde'}</button>
              </div>
            )}
          </div>
          {netz && vorrat && <div className="min-w-0 xl:sticky xl:top-4"><DominoKarte runde={runde} kette={kette} netz={netz} nachbarn={vorrat.nachbarn} /></div>}
        </div>
      )}

      {runden && runden.length > 0 && nr >= runden.length && (
        <div className={`mt-5 max-w-md rounded-2xl p-5 ${TISCH}`}>
          <div className="rounded-xl p-5" style={{ background: CREME, boxShadow: STEIN_SCHATTEN }}>
            <p className="text-2xl font-bold text-[#2b2118]">{summe} von {runden.length * 100} Punkten</p>
            {neuBest && <p className="mt-1 font-bold text-[#2e7d32]">Neuer Bestwert!</p>}
            {best !== null && !neuBest && <p className="mt-1 text-sm text-[#6b5640]">Bestwert: {best} Punkte</p>}
            <button type="button" onClick={starten} className={`mt-4 ${ROT}`}>Nochmals spielen</button>
          </div>
        </div>
      )}
      {runden && runden.length > 0 && nr >= runden.length ? <SpielVerlauf spiel="domino" /> : <SpielVerlauf spiel="domino" zugeklappt />}

      <p className={`mt-8 max-w-xl ${LEISE}`}>
        Daten: das Netz der Seite «Strecke» (Abschnitte mit Personenzügen laut Zugzahlen der SBB, Strecken anderer Bahnen aus dem Schienennetz
        des BAV), der kürzeste Weg darin; gross sind die Bahnhöfe mit den meisten Ein- und Aussteigenden laut den Daten der SBB.
      </p>
    </div>
  )
}

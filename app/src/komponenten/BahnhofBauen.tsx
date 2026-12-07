import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'
import { SPIELEN_KNOPF } from './SpielKnopf'
import { Klappe } from './Klappe'
import { SpielVerlauf } from './SpielVerlauf'
import { partieMerken } from '../spielverlauf'
import { antwortTon, knopfTon, reiterTon, tonSpielen } from '../audio'
import { useDunkel } from '../einstellungen'
import { BahnhofBauZoom } from './BahnhofBauZoom'
import { useEchtesVollbild } from './Netzkarte'
import {
  Betrieb, bauen, bauenPruefen, bauLesen, istFrei, type Bau, type Ergebnis, fahrgaesteVon, gesamtKosten, LEVELS, leererBau, planVon, PREIS,
  speicherLesen, speicherSchreiben, uhr, type Werkzeug, WERKZEUG_KURZ, WERKZEUG_NAME, zahl,
} from '../bahnhofbau'
import {
  AutomatBild, BahnhofBauBrett, BankBild, DachBild, gastPunkt, KioskBild, LiftBild, OK_FARBE, PassBild, PerronBild, RampeBild, TreppeBild, UnterBild, VeloBild, WEG_FARBE, WegBild, ZIEL_FARBE,
} from './BahnhofBauBrett'

/** «1 Fahrgast kam», «3 Fahrgäste kamen» */
const fg = (n: number, eins: string, mehr: string) => (n === 1 ? `1 Fahrgast ${eins}` : `${n} Fahrgäste ${mehr}`)
/** Zeit in echten Sekunden als Text: «45 Sekunden», «1½ Minuten» */
const dauerText = (sek: number) => { if (sek < 55) return `${Math.round(sek / 5) * 5} Sekunden`; const h = Math.round(sek / 30) / 2; return `${String(Math.floor(h)).replace(/^0$/, '')}${h % 1 ? '½' : ''} Minute${h > 1 ? 'n' : ''}` }
const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'
/** Zeitraffer: Sekunden Betrieb je Sekunde (gewählt) */
const TEMPI: Array<[number, string]> = [[8, 'Langsam'], [20, 'Normal'], [60, 'Schnell']]

type Phase = 'wahl' | 'bauen' | 'betrieb' | 'fertig'

function WerkzeugZeichen({ w }: { w: Werkzeug }) {
  const inhalt: Record<Werkzeug, ReactNode> = {
    perron: <PerronBild x={0} y={0} />, dach: <DachBild x={0} y={0} />, weg: <WegBild x={0} y={0} />, unterfuehrung: <UnterBild x={0} y={0} />,
    passerelle: <PassBild x={0} y={0} />, treppe: <TreppeBild x={0} y={0} />, rampe: <RampeBild x={0} y={0} />, lift: <LiftBild x={0} y={0} />,
    automat: <AutomatBild x={0} y={0} />, kiosk: <KioskBild x={0} y={0} />, velo: <VeloBild x={0} y={0} />, bank: <BankBild x={0} y={0} />,
    abriss: <path d="M0.25,0.25 L0.75,0.75 M0.75,0.25 L0.25,0.75" stroke="currentColor" strokeWidth={0.09} strokeLinecap="round" />,
  }
  return (
    <svg viewBox="-0.05 -0.05 1.1 1.1" className="size-8 shrink-0" aria-hidden="true">
      {w !== 'abriss' && <rect x={-0.05} y={-0.05} width={1.1} height={1.1} rx={0.14} fill="#c4e19f" />}
      {w === 'unterfuehrung' || w === 'passerelle' ? <><rect x={-0.05} y={0.2} width={1.1} height={0.6} fill="#c2bbb0" /><rect x={-0.05} y={0.32} width={1.1} height={0.05} fill="#4a4a4a" /><rect x={-0.05} y={0.63} width={1.1} height={0.05} fill="#4a4a4a" /></> : null}
      {inhalt[w]}
    </svg>
  )
}

function Sterne({ n, gross = false }: { n: number; gross?: boolean }) {
  return (
    <span className={`inline-flex gap-0.5 ${gross ? 'text-3xl' : 'text-base'}`} role="img" aria-label={`${n} von 3 Sternen`}>
      {[0, 1, 2].map((k) => <span key={k} aria-hidden="true" className={k < n ? 'text-sbb-red' : 'text-sbb-cloud dark:text-sbb-iron'}>★</span>)}
    </span>
  )
}

function Punkt({ farbe, innen = false, kreuz = false, ring = false }: { farbe: string; innen?: boolean; kreuz?: boolean; ring?: boolean }) {
  return (
    <svg viewBox="-1 -1 2 2" className="inline-block size-3.5 align-[-2px]" aria-hidden="true">
      {ring ? <circle r={0.7} fill="none" stroke={farbe} strokeWidth={0.35} /> : <circle r={0.85} fill={farbe} stroke="#fff" strokeWidth={0.2} />}
      {innen && <circle r={0.35} fill="#fff" />}
      {kreuz && <path d="M-0.4,-0.4 L0.4,0.4 M0.4,-0.4 L-0.4,0.4" stroke="#fff" strokeWidth={0.22} />}
    </svg>
  )
}

function Schloss() {
  return (
    <svg viewBox="0 0 16 16" className="inline-block size-3.5 align-[-2px]" fill="none" stroke="currentColor" strokeWidth={1.6} aria-label="gesperrt" role="img">
      <rect x={3} y={7} width={10} height={7} rx={1.5} fill="currentColor" stroke="none" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  )
}

/** Bahnhof gestalten: Aufbauspiel um den Bahnhof (Michael, 2026-12-06: «hammermässig spannend»); Logik in src/bahnhofbau.ts */
export function BahnhofBauen() {
  const nacht = useDunkel()
  const gespeichert = useMemo(() => speicherLesen(), [])
  const [nr, setNr] = useState<number>(gespeichert.level && LEVELS[gespeichert.level - 1] ? gespeichert.level : 1)
  const [sterne, setSterne] = useState<Record<number, number>>(gespeichert.sterne)
  const level = LEVELS[nr - 1]
  const plan = useMemo(() => planVon(level), [level])
  const [bau, setBau] = useState<Bau[]>(() => bauLesen(nr, plan))
  const [phase, setPhase] = useState<Phase>('wahl')
  const [werkzeug, setWerkzeug] = useState<Werkzeug>('perron')
  const [meldung, setMeldung] = useState<string | null>(null)
  const [tempo, setTempo] = useState(20)
  const [tick, setTick] = useState(0)
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null)
  const betrieb = useRef<Betrieb | null>(null)
  const oben = useRef<HTMLParagraphElement>(null)
  const auswertung = useRef<HTMLDivElement>(null)
  // am Ende sanft zur Auswertung, damit klar ist, dass die Runde fertig ist
  useEffect(() => { if (phase === 'fertig') window.setTimeout(() => auswertung.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 900) }, [phase])
  const [voll, setVoll] = useState(false)
  useEchtesVollbild(voll, setVoll)
  /** der gewählte Fahrgast (Tipp aufs Brett im Betrieb und danach) */
  const [gewaehlt, setGewaehlt] = useState<number | null>(null)
  /** der Bau vor dem laufenden Strich: kommt ein zweiter Finger (Zoom), wird er zurückgenommen */
  const vorStrich = useRef<Bau[] | null>(null)
  const gesperrt = useRef(false)

  // ein anderes Level: sein Bau
  const levelWechseln = (n: number) => { setNr(n); setBau(bauLesen(n, planVon(LEVELS[n - 1]))); speicherSchreiben({ level: n }) }
  const bauSetzen = (b: Bau[]) => { setBau(b); speicherSchreiben({ bau: { ...speicherLesen().bau, [nr]: b } }) }

  const kosten = gesamtKosten(bau), frei = level.budget - kosten

  const bauenAn = (k: number, neu: boolean) => {
    if (neu) { vorStrich.current = bau; gesperrt.current = false } else if (gesperrt.current) return
    const r = bauenPruefen(plan, bau, k, werkzeug)
    if (r === '') return
    if (r) { if (neu) setMeldung(r); return }
    const b = bauen(bau, k, werkzeug), mehr = gesamtKosten(b) - kosten
    if (mehr > frei) { setMeldung(`Das Budget reicht nicht: ${WERKZEUG_NAME[werkzeug]} kostet ${zahl(mehr)} Fr., frei sind ${zahl(Math.max(0, frei))} Fr.`); return }
    setMeldung(null)
    if (werkzeug === 'abriss' && mehr === 0) return
    knopfTon(werkzeug !== 'abriss')
    bauSetzen(b)
  }

  // der Betrieb läuft im Zeitraffer
  useEffect(() => {
    if (phase !== 'betrieb') return
    let rahmen = 0, zuletzt = performance.now(), rest = 0
    const angekommen = new Set<string>()
    const lauf = (jetzt: number) => {
      const s = betrieb.current
      if (!s) return
      const dt = Math.min(0.1, (jetzt - zuletzt) / 1000)
      zuletzt = jetzt
      rest += dt * tempo
      let n = 0
      while (rest >= 0.5 && !s.fertig && n++ < 400) { s.schritt(); rest -= 0.5 }
      for (const z of level.zuege) if (s.t >= z.an && !angekommen.has(z.id)) { angekommen.add(z.id); if (s.t - z.an < 5) tonSpielen('bahnhof') }
      setTick((x) => x + 1)
      if (s.fertig) {
        const e = s.ergebnis()
        setErgebnis(e)
        setPhase('fertig')
        partieMerken('bahnhofbau', e.punkte, 100, `Level ${level.nr} · ${level.titel}`)
        const alt = speicherLesen().sterne[level.nr] ?? 0
        if (e.sterne > alt) { const neu = { ...speicherLesen().sterne, [level.nr]: e.sterne }; speicherSchreiben({ sterne: neu }); setSterne(neu) }
        antwortTon(e.sterne === 3 ? 'bestwert' : e.sterne >= 1 ? 'richtig' : 'falsch')
        return
      }
      rahmen = requestAnimationFrame(lauf)
    }
    rahmen = requestAnimationFrame(lauf)
    return () => cancelAnimationFrame(rahmen)
  }, [phase, tempo, level])

  const starten = () => {
    setGewaehlt(null)
    betrieb.current = new Betrieb(plan, bau)
    setErgebnis(null)
    setPhase('betrieb')
    oben.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  const zumBauen = () => { setGewaehlt(null); betrieb.current = null; setErgebnis(null); setPhase('bauen') }

  const s = betrieb.current
  const zaehler = s ? s.gaeste.reduce((a, g) => { if (g.status === 'ok') a.ok++; else if (g.status === 'weg') a.weg++; else if (g.status !== 'neu') a.unterwegs++; return a }, { ok: 0, weg: 0, unterwegs: 0 }) : null

  const wahl = <T extends string | number>(titel: string, wert: T, optionen: Array<[T, ReactNode]>, setzen: (w: T) => void) => (
    <fieldset className="mt-4">
      <legend className={LEISE}>{titel}</legend>
      <div className="segmente mt-1.5 grid" style={{ gridTemplateColumns: `repeat(${optionen.length}, minmax(0, 1fr))` }}>
        {optionen.map(([w, t]) => (
          <button key={String(w)} type="button" aria-pressed={wert === w} onClick={() => { if (w !== wert) reiterTon(); setzen(w) }}
                  className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
        ))}
      </div>
    </fieldset>
  )

  const fahrplan = (
    <ul className="mt-2 space-y-1 text-sm">
      {level.zuege.map((z) => {
        const aus = level.stroeme.filter((x) => x.von.art === 'zug' && x.von.id === z.id).reduce((a, x) => a + x.n, 0)
        const ein = level.stroeme.filter((x) => x.nach.art === 'zug' && x.nach.id === z.id).reduce((a, x) => a + x.n, 0)
        return (
          <li key={z.id} className="flex gap-2">
            <span className="w-24 shrink-0 font-bold tabular-nums">{uhr(level, z.an)}–{uhr(level, z.ab)}</span>
            <span>Zug, Gleis {z.gleis}, von {z.von === 'W' ? 'Westen' : 'Osten'} · {aus} aus, {ein} ein</span>
          </li>
        )
      })}
      {level.busse.map((b) => {
        const ein = level.stroeme.filter((x) => x.nach.art === 'bus' && x.nach.id === b.id).reduce((a, x) => a + x.n, 0)
        const aus = level.stroeme.filter((x) => x.von.art === 'bus' && x.von.id === b.id).reduce((a, x) => a + x.n, 0)
        return (
          <li key={b.id} className="flex gap-2">
            <span className="w-24 shrink-0 font-bold tabular-nums">{uhr(level, b.an)}–{uhr(level, b.ab)}</span>
            <span>Bus · {aus} aus, {ein} ein</span>
          </li>
        )
      })}
    </ul>
  )

  const legende = (
    <p className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 ${LEISE}`}>
      <span><Punkt farbe={ZIEL_FARBE.zug} /> zum Zug</span>
      <span><Punkt farbe={ZIEL_FARBE.bus} /> zum Bus</span>
      <span><Punkt farbe={ZIEL_FARBE.stadt} /> in die Stadt</span>
      {level.stufenlos > 0 && <span><Punkt farbe="#6b6b6b" innen /> braucht einen Weg ohne Stufen</span>}
      <span><Punkt farbe={OK_FARBE} ring /> erreicht</span>
      <span><Punkt farbe={WEG_FARBE} kreuz /> verpasst</span>
    </p>
  )

  const hinweise = (e: Ergebnis): string[] => {
    const h: string[] = []
    if (e.ohnePerron.length) h.push(`An Gleis ${e.ohnePerron.join(' und ')} fehlt ein Perron, wo der Zug hält: Dort kann niemand ein- oder aussteigen.`)
    if (e.fehler.perron && !e.ohnePerron.length) h.push(`${fg(e.fehler.perron, 'fand', 'fanden')} keinen Perron.`)
    if (e.fehler.weg) h.push(`${fg(e.fehler.weg, 'fand', 'fanden')} keinen Weg. Über die Gleise führen nur Unterführung oder Passerelle, und jeder Perron braucht einen Abgang: Treppe, Rampe oder Lift.`)
    if (e.fehler.stufen) h.push(`${fg(e.fehler.stufen, 'mit Rollstuhl oder Kinderwagen kam', 'mit Rollstuhl oder Kinderwagen kamen')} nicht über die Treppen. Eine Rampe oder ein Lift hilft.`)
    if (e.fehler.spaet) h.push(`${fg(e.fehler.spaet, 'kam', 'kamen')} zu spät. Kürzere Wege, breitere Perrons und mehr Abgänge helfen.`)
    if (e.ohneBillett) h.push(`${fg(e.ohneBillett, 'suchte', 'suchten')} einen Billettautomaten.`)
    if (e.nass) h.push(`${fg(e.nass, 'wartete', 'warteten')} im Regen ohne Perrondach.`)
    if (e.ohneVelo) h.push(`${fg(e.ohneVelo, 'suchte', 'suchten')} einen Platz fürs Velo.`)
    if (e.hitze.some((v) => v > 30)) h.push('Rot und orange: Dort war es eng. Mehr Platz oder ein zweiter Weg verteilt die Leute.')
    if (!h.length) h.push('Alles lief rund. Geht es noch günstiger oder mit kürzeren Wegen?')
    return h
  }

  const anleitung = (
    <div className="mt-2 space-y-2 leading-relaxed">
      <p>Baue einen Bahnhof, durch den alle Fahrgäste rechtzeitig kommen. Gleise, Bushaltestelle und Ausgang zur Stadt sind fest. Du baust mit deinem Budget.</p>
      <p><b>Bauen:</b> Wähle unten ein Werkzeug und tippe aufs Brett. Perrons, Wegplatten, Unterführung und Passerelle kannst du über mehrere Felder ziehen.
        Die gestrichelten Umrisse zeigen, wo die Züge halten.</p>
      <ul className="list-disc space-y-1 pl-5">
        <li><b>Perron</b> neben dem Gleis: Nur dort steigt man ein und aus.</li>
        <li><b>Unterführung</b> oder <b>Passerelle</b> führt über die Gleise. Sie muss bis unter oder über die Perrons reichen.</li>
        <li><b>Treppe</b>, <b>Rampe</b> oder <b>Lift</b> auf dem Perron verbindet ihn mit der Unterführung oder Passerelle. Treppen sind schnell, aber nicht stufenlos.</li>
        <li><b>Perrondach</b> über dem Perron: Wer im Regen wartet, bleibt trocken.</li>
        <li><b>Wegplatten</b> machen Wege über die Wiese schneller. <b>Billettautomat</b>, <b>Velostation</b>, <b>Kiosk</b> (bringt Einnahmen) und <b>Sitzbank</b> machen Fahrgäste zufrieden.</li>
      </ul>
      <p><b>Betrieb:</b> Mit «Betrieb starten» läuft eine halbe Stunde im Zeitraffer. Die Punkte gehen zum Zug (blau), zum Bus (gelb) oder in die Stadt (grau).
        Grün heisst erreicht, rot verpasst. Orange und rot eingefärbte Felder zeigen Gedränge. Tippe auf einen Fahrgast: Sein Weg und sein Ziel erscheinen.</p>
      <p><b>Zoomen:</b> mit zwei Fingern oder mit + und − unten rechts im Brett; daneben das Vollbild.</p>
      <p><b>Auswertung:</b> bis 60 Punkte für erreichte Ziele, 30 für zufriedene Fahrgäste, 10 für gespartes Geld. Drei Sterne gibt es, wenn fast alle ihr Ziel
        erreichen und zufrieden sind. Ein Stern schaltet das nächste Level frei. Dein Bau bleibt auf diesem Gerät gespeichert.</p>
      <p className={LEISE}><b>Erläuterung</b> (allgemein, nicht zu einem bestimmten Bahnhof): Ein Perron ist die erhöhte Fläche neben dem Gleis, von der man in den Zug steigt.
        Ist seine Kante etwa so hoch wie der Boden im Zug, kommt man ohne Stufe hinein; 55 cm über der Schiene ist eine solche Höhe für viele Züge mit tiefem Einstieg.
        Stufenlos heisst: ohne Treppe erreichbar, mit Rampe oder Lift. Das brauchen Menschen im Rollstuhl, mit Kinderwagen, Rollator oder schwerem Gepäck.</p>
    </div>
  )

  const quellen = (
    <Klappe className="mt-8">
      <p className={`max-w-xl ${LEISE}`}>
        Alles in diesem Spiel ist erfunden: Bahnhöfe, Fahrpläne, Fahrgäste, Gehzeiten, Gedränge, Kosten und Punkte. Es zeigt keinen echten Bahnhof und keine
        echten Zahlen. Bilder: die Grafiken von Gleisbau (Häuser, Haltestelle, Unterführung, Passerelle, Loks und Wagen); Gleise, Perrons, Rampe, Lift, Automat,
        Kiosk, Velostation und Bank selbst gezeichnet.
      </p>
    </Klappe>
  )

  // ---------- Wahl ----------
  if (phase === 'wahl') {
    const frei1 = istFrei(level.nr, sterne)
    return (
      <div className="px-4 pb-8">
        <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
        <SpielTitel titel="Bahnhof gestalten">{anleitung}</SpielTitel>
        {wahl('Level', nr, LEVELS.map((l) => [l.nr, <span key={l.nr} className="block">{l.nr}<span className="block text-xs">{sterne[l.nr] ? '★'.repeat(sterne[l.nr]) : istFrei(l.nr, sterne) ? ' ' : <Schloss />}</span></span>]), (w) => levelWechseln(w))}
        <div className="kachel mt-4 p-4 md:max-w-xl">
          <p className="text-xs font-bold uppercase tracking-wide text-sbb-red">Level {level.nr}</p>
          <h2 className="text-xl font-bold">{level.titel}</h2>
          <p className="mt-1 leading-relaxed">{level.ziel}</p>
          <p className={`mt-2 ${LEISE}`}>{level.zuege.length} Züge, {level.busse.length} Busse, {fahrgaesteVon(level)} Fahrgäste · Budget {zahl(level.budget)} Fr.
            {level.stufenlos > 0 && ' · mit stufenlosem Zugang'}</p>
          {(sterne[level.nr] ?? 0) > 0 && <p className="mt-1"><Sterne n={sterne[level.nr]} /></p>}
          {!frei1 && <p className="mt-2 flex items-center gap-1.5 text-sm font-medium"><Schloss /> Noch gesperrt: Hol zuerst in Level {level.nr - 1} mindestens einen Stern.</p>}
        </div>
        <div className="mt-6"><button type="button" className={SPIELEN_KNOPF} disabled={!frei1} onClick={() => { setPhase('bauen'); setMeldung(null) }}>Spielen</button></div>
        <SpielVerlauf spiel="bahnhofbau" zugeklappt />
        {quellen}
      </div>
    )
  }

  // ein Tipp im Betrieb wählt den nächsten Fahrgast bis 0,6 Felder daneben
  const waehlen = (x: number, y: number) => {
    const b = betrieb.current
    if (!b) return
    let best: number | null = null, bd = 0.6
    for (const g of b.gaeste) {
      if (g.status === 'neu') continue
      const l = b.lage(g)
      if (!l) continue
      const p = gastPunkt(g.id, l.x, l.y), d = Math.hypot(p.x - x, p.y - y)
      if (d < bd) { bd = d; best = g.id }
    }
    if (best !== gewaehlt) reiterTon()
    setGewaehlt(best)
  }
  const gast = gewaehlt !== null ? betrieb.current?.gaeste.find((g) => g.id === gewaehlt) ?? null : null
  const gastWeg = gast && betrieb.current ? betrieb.current.wegVon(gast) : null
  const gastText = (() => {
    if (!gast || !betrieb.current) return null
    const b = betrieb.current, n = gast.nach
    const ziel = n.art === 'stadt' ? 'in die Stadt' : n.art === 'bus' ? `zum Bus, ab ${uhr(level, b.bus(n.id).ab)}` : `zum Zug auf Gleis ${b.zug(n.id).gleis}, ab ${uhr(level, b.zug(n.id).ab)}`
    const von = gast.von.art === 'stadt' ? 'aus der Stadt' : gast.von.art === 'bus' ? 'vom Bus' : `vom Zug auf Gleis ${b.zug(gast.von.id).gleis}`
    const zuerst = gast.halte.length && gast.status !== 'ok' && gast.status !== 'weg' ? ` Zuerst ${gast.halte[0] === 'automat' ? 'zum Billettautomaten' : 'zur Velostation'}.` : ''
    const stand = gast.status === 'ok' ? 'Erreicht.' : gast.status === 'weg'
      ? `Verpasst: ${gast.fehler === 'perron' ? 'kein Perron' : gast.fehler === 'stufen' ? 'kein Weg ohne Stufen' : gast.fehler === 'spaet' ? 'zu spät' : 'kein Weg'}.`
      : gast.status === 'wartet' ? 'Wartet.' : gast.status === 'dienst' ? (gast.halte[0] === 'automat' ? 'Kauft ein Billett.' : 'Stellt das Velo ab.') : 'Unterwegs.'
    return `Fahrgast ${von} ${ziel}.${gast.stufenlos ? ' Braucht einen Weg ohne Stufen.' : ''}${zuerst} ${stand}`
  })()

  const brett = (
    <div className="mt-3" style={{ maxWidth: `min(100%, calc((100svh - ${voll ? 110 : 190}px) * ${((plan.w + 0.36) / (plan.h + 1.43)).toFixed(3)}))` }}>
      <BahnhofBauZoom voll={voll} setVoll={setVoll} verschiebenMitEinem={phase !== 'bauen'}
                      onZweiFinger={() => { if (phase === 'bauen' && vorStrich.current) { gesperrt.current = true; bauSetzen(vorStrich.current); vorStrich.current = null } }}>
        <BahnhofBauBrett plan={plan} bau={bau} nacht={nacht} betrieb={phase === 'bauen' ? null : betrieb.current} tick={tick}
                         werkzeug={phase === 'bauen' ? werkzeug : null} onBauen={phase === 'bauen' ? bauenAn : undefined}
                         hitze={phase === 'fertig' ? ergebnis?.hitze : null} geister={phase === 'bauen'}
                         onWahl={phase === 'bauen' ? undefined : waehlen}
                         auswahl={gast && gastWeg ? { id: gast.id, knoten: gastWeg.knoten, ziel: gastWeg.ziel, farbe: ZIEL_FARBE[gast.nach.art] } : null} />
      </BahnhofBauZoom>
      {phase !== 'bauen' && (
        <p className={`mt-1.5 min-h-10 ${gastText ? 'text-sm leading-snug' : LEISE}`} aria-live="polite">
          {gastText ?? 'Tippe auf einen Fahrgast, um seinen Weg und sein Ziel zu sehen. Zwei Finger oder + und − zoomen.'}
        </p>
      )}
    </div>
  )

  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { if (phase === 'bauen') setPhase('wahl'); else zumBauen() }} text={phase === 'bauen' ? 'Levels' : 'Weiter bauen'} />
      <SpielTitel titel="Bahnhof gestalten">{anleitung}</SpielTitel>
      <div className={voll ? 'fixed inset-0 z-[60] overflow-y-auto bg-white px-3 pb-6 pt-[max(8px,env(safe-area-inset-top))] xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8 dark:bg-sbb-midnight'
        : 'xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8'}>
        <div className="min-w-0">
          <p ref={oben} className="mt-3 scroll-mt-2 text-xs font-bold uppercase tracking-wide text-sbb-red">Level {level.nr} · {level.titel}</p>
          {phase === 'bauen' && (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 tabular-nums">
              <span className="font-bold">Budget {zahl(level.budget)} Fr.</span>
              <span className={LEISE}>verbaut {zahl(kosten)} Fr. · frei <span className={frei < 0 ? 'font-bold text-sbb-red' : ''}>{zahl(frei)} Fr.</span></span>
            </p>
          )}
          {phase !== 'bauen' && s && zaehler && (() => {
            // wie lange es noch geht (Michael, 2026-12-07: «Nicht so klar wann die Runde fertig ist. Also ich meine wie lange dauert es noch»)
            const fertig = phase === 'fertig', bis = level.dauer, anteil = fertig ? 1 : Math.min(1, s.t / bis)
            const nochMin = Math.max(0, Math.ceil((bis - s.t) / 60))
            const naechster = level.zuege.filter((z) => z.an > s.t).sort((a, b) => a.an - b.an)[0]
            return (
              <>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-4 tabular-nums">
                  <span className="text-2xl font-bold">{uhr(level, Math.min(s.t, bis))}</span>
                  <span><Punkt farbe={OK_FARBE} ring /> {zaehler.ok} erreicht</span>
                  <span><Punkt farbe={WEG_FARBE} kreuz /> {zaehler.weg} verpasst</span>
                  {!fertig && <span className={LEISE}>{zaehler.unterwegs} unterwegs</span>}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sbb-cloud dark:bg-sbb-iron" role="progressbar" aria-label="Betrieb"
                     aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(anteil * 100)}>
                  <div className="h-full bg-sbb-red" style={{ width: `${anteil * 100}%` }} />
                </div>
                <p className={`mt-1 tabular-nums ${fertig ? 'font-bold' : LEISE}`} aria-live="polite">
                  {fertig ? `Betrieb beendet um ${uhr(level, bis)}. Die Auswertung steht unten.`
                    : s.t < bis ? `Betrieb bis ${uhr(level, bis)} · noch ${nochMin} Min.${naechster ? ` · nächster Zug ${uhr(level, naechster.an)} auf Gleis ${naechster.gleis}` : ' · kein Zug mehr'}`
                      : `${uhr(level, bis)}: Die letzten Fahrgäste gehen noch ans Ziel.`}
                </p>
              </>
            )
          })()}
          {brett}
          {phase === 'bauen' && (
            <>
              <p className="mt-2 min-h-5 text-sm font-medium text-sbb-red" aria-live="polite">{meldung ?? ''}</p>
              <div className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6" role="toolbar" aria-label="Werkzeuge">
                {[...level.werkzeuge, 'abriss' as Werkzeug].map((w) => (
                  <button key={w} type="button" aria-pressed={werkzeug === w} onClick={() => { reiterTon(); setWerkzeug(w); setMeldung(null) }}
                          className={`flex min-h-12 items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-sm leading-tight ${werkzeug === w
                            ? 'bg-sbb-anthracite text-white dark:bg-sbb-white dark:text-sbb-black' : 'bg-sbb-kachel hover:bg-sbb-silver dark:bg-sbb-charcoal dark:hover:bg-sbb-iron'}`}>
                    <WerkzeugZeichen w={w} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{WERKZEUG_KURZ[w]}</span>
                      <span className={`block text-xs tabular-nums ${werkzeug === w ? 'opacity-80' : 'text-sbb-metal dark:text-sbb-storm'}`}>{w === 'abriss' ? 'Geld zurück' : `${zahl(PREIS[w])} Fr.`}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="min-w-0">
          {phase === 'betrieb' && (
            <>
              <div className="xl:mt-9">{legende}</div>
              {wahl('Tempo', tempo, TEMPI, setTempo)}
              <button type="button" onClick={zumBauen} className={`mt-4 underline underline-offset-2 ${LEISE}`}>Abbrechen und weiterbauen</button>
            </>
          )}
          {phase === 'bauen' && (
            <>
              <div className="mt-5 xl:mt-9"><button type="button" className={SPIELEN_KNOPF} onClick={starten}>Betrieb starten</button></div>
              <p className={`mt-2 ${LEISE}`}>{uhr(level, 0)} bis {uhr(level, level.dauer)}: eine halbe Stunde Betrieb, im Zeitraffer etwa {dauerText(level.dauer / 20)} bei «Normal».</p>
              <h3 className="mt-5 font-bold">Fahrplan {uhr(level, 0)}–{uhr(level, level.dauer)}</h3>
              {fahrplan}
              <p className={`mt-3 ${LEISE}`}>{level.ziel}</p>
              {level.stufenlos > 0 && <p className={`mt-1 ${LEISE}`}>Etwa jeder {Math.round(1 / level.stufenlos)}. Fahrgast braucht einen Weg ohne Stufen.</p>}
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <button type="button" className={`underline underline-offset-2 ${LEISE}`} onClick={() => { if (kosten && confirm('Alles abreissen?')) bauSetzen(leererBau(plan)) }}>Alles abreissen</button>
                <button type="button" className={`underline underline-offset-2 ${LEISE}`} onClick={() => setPhase('wahl')}>Anderes Level</button>
              </div>
            </>
          )}
          {phase === 'fertig' && ergebnis && (
            <div ref={auswertung} className="mt-6 scroll-mt-4 border-t-4 border-sbb-red pt-4 xl:mt-9" aria-live="polite">
              <p className="text-xs font-bold uppercase tracking-wide text-sbb-red">Betrieb beendet um {uhr(level, level.dauer)}</p>
              <h2 className="text-xl font-bold">Auswertung</h2>
              <Sterne n={ergebnis.sterne} gross />
              <p className="mt-1 text-2xl font-bold">{ergebnis.punkte} von 100 Punkten</p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 tabular-nums">
                <dt className={LEISE}>Ziel erreicht</dt><dd>{ergebnis.erreicht} von {ergebnis.total}</dd>
                <dt className={LEISE}>Zufriedenheit</dt><dd>{Math.round(ergebnis.zufr)} von 100</dd>
                <dt className={LEISE}>Kosten</dt><dd>{zahl(ergebnis.kosten)} von {zahl(level.budget)} Fr.</dd>
                {ergebnis.einnahmen > 0 && <><dt className={LEISE}>Kiosk</dt><dd>{zahl(ergebnis.einnahmen)} Fr. Einnahmen</dd></>}
              </dl>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-snug">
                {hinweise(ergebnis).map((t) => <li key={t}>{t}</li>)}
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" className={SPIELEN_KNOPF} onClick={zumBauen}>Weiter bauen</button>
                {nr < LEVELS.length && ergebnis.sterne > 0 && (
                  <button type="button" onClick={() => { betrieb.current = null; setErgebnis(null); levelWechseln(nr + 1); setPhase('bauen') }}
                          className="min-h-12 w-full rounded-lg border border-sbb-cloud bg-white px-6 font-bold hover:border-sbb-black md:w-auto dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white">
                    Nächstes Level
                  </button>
                )}
              </div>
              <SpielVerlauf spiel="bahnhofbau" zugeklappt />
            </div>
          )}
        </div>
      </div>
      {quellen}
    </div>
  )
}

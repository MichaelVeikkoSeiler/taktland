/**
 * Güter quer durch die Schweiz (docs/spielideen.md, Abschnitt 4; Michael, 2026-12-06: «Alles was du baust darf nur ich sehen»): ein kleiner Güterbetrieb auf
 * der Netzkarte von Taktland. Aufträge zwischen Bahnhöfen der Stufe, ein Zug aus Lok und passenden Wagen, der kürzeste Weg im Netz der Seite «Strecke»,
 * der Zug fährt im Zeitraffer auf den Linien der Karte. Logik in src/gueter.ts. Belegt sind nur Netz, Linien und Lage der Bahnhöfe; alles andere ist erfunden.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { BahnhofIndex, StreckenNetz } from '../typen'
import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'
import { SPIELEN_KNOPF } from './SpielKnopf'
import { Klappe } from './Klappe'
import { SpielVerlauf } from './SpielVerlauf'
import { partieMerken } from '../spielverlauf'
import { streckenLaden } from '../daten'
import { antwortTon, knopfTon, reiterTon } from '../audio'
import { useDunkel } from '../einstellungen'
import { type Box, KartenPlatz, lage as kartenLage, Netzkarte, pfad, useKarte } from './Netzkarte'
import { FahrzeugBild } from './GleisbauBetrieb'
import { FesteKarte, type Kategorie } from './Sehenswert'
import { GUETER } from '../gleisbauFahrzeuge'
import type { Gut, LokTyp, WagenTyp } from '../gleisbauFahrzeuge'
import {
  abfahren, chf, fortschreiten, gewinn, GUETER_LADEN_H, GUETER_LOK_LISTE, GUETER_RUECKNAHME, GUETER_STUFEN, GUETER_WAGEN, GUETER_WAGEN_JE_KM, GUETER_ZU_SPAET,
  type GueterAuftrag, type GueterSpiel, type GueterStufe, gueterLesen, gueterLok, gueterMerken, gueterNacht, gueterUhr, gueterWege, type GueterWegFn,
  GUT_NAME, gutVonWagen, lokKaufen, naechstesEreignis, neuesSpiel, passendeWagen, stufeBahnhoefe, vorschlag, wagenAbgeben, leerFahren, leerVorschlag, wagenKaufen, zahl, zugLage, zugTun,
} from '../gueter'

/** so viele Sekunden dauert eine Spielstunde bei 1× (gewählt) */
const S_JE_H = 3
const TEMPI = [0, 1, 2, 5] as const
/** die Karte immer gleich: ohne Gipfel, Kultur, Seilbahnen, Gebiete, Km-Netz, Luftbild und Wetter (gewählt, wie Probefahren auf der Karte) */
const KARTE_FEST = new Set<Kategorie>(['gipfel', 'kgs', 'seilbahn', 'gebiete', 'kmnetz', 'luftbild', 'wetter'])
type Reiter = 'auftraege' | 'zuege' | 'depot'
interface ErgebnisDaten { gewinn: number; ziel: number; erreicht: boolean; puenktlich: number; spaet: number; bester: boolean }

/** die Uhr läuft ausserhalb von React: nur die Züge auf der Karte und die Anzeigen zeichnen jedes Bild neu */
interface Uhr { zeit: number; hoerer: Set<() => void> }
const melden = (u: Uhr) => u.hoerer.forEach((f) => f())
function useZeit(u: Uhr, raster = 0) {
  return useSyncExternalStore((f) => { u.hoerer.add(f); return () => { u.hoerer.delete(f) } },
    () => (raster ? Math.floor(u.zeit / raster) * raster : u.zeit))
}

export function Gueterverkehr({ index }: { index: BahnhofIndex | null }) {
  const dunkel = useDunkel()
  const [gesp, setGesp] = useState(gueterLesen)
  const [stufeId, setStufeId] = useState(gesp.laufend?.stufe ?? GUETER_STUFEN.find((s) => !((gesp.geloest[s.id] ?? -1) >= s.ziel))?.id ?? 'mittelland')
  const stufe = GUETER_STUFEN.find((s) => s.id === stufeId) ?? GUETER_STUFEN[0]
  /** die Stufen der Reihe nach: offen, wenn die vorige ihr Ziel erreicht hat */
  const stufeGesperrt = (id: string) => {
    const i = GUETER_STUFEN.findIndex((s) => s.id === id), vor = GUETER_STUFEN[i - 1]
    return i > 0 && !((gesp.geloest[vor.id] ?? -Infinity) >= vor.ziel)
  }
  const [spiel, setSpielRoh] = useState<GueterSpiel | null>(null)
  const spielRef = useRef<GueterSpiel | null>(null)
  const setSpiel = (s: GueterSpiel | null) => { spielRef.current = s; setSpielRoh(s) }
  const uhr = useRef<Uhr>({ zeit: 0, hoerer: new Set() }).current
  const [tempo, setTempo] = useState<number>(1)
  const [reiter, setReiter] = useState<Reiter>('auftraege')
  const [auftragWahl, setAuftragWahl] = useState<number | null>(null)
  const [zugWahl, setZugWahl] = useState<number | null>(null)
  const [ergebnis, setErgebnis] = useState<ErgebnisDaten | null>(null)

  const { daten, linien, fehler } = useKarte()
  const [netz, setNetz] = useState<StreckenNetz | null>(null)
  useEffect(() => { streckenLaden().then(setNetz).catch(() => {}) }, [])
  const weg = useMemo<GueterWegFn | null>(() => (netz && linien ? gueterWege(netz, linien) : null), [netz, linien])

  // Bahnhöfe aus dem Index der App, nur wo das Netz sie kennt
  const { nachName, lageVon, nameVon } = useMemo(() => {
    const nachName = new Map<string, number>(), lagen = new Map<number, [number, number]>(), namen = new Map<number, string>()
    for (const b of index?.bahnhoefe ?? []) {
      if (b.lat === null || b.lon === null || (netz && !netz.bahnhoefe[String(b.uic)])) continue
      nachName.set(b.name, b.uic); lagen.set(b.uic, kartenLage(b.lat, b.lon)); namen.set(b.uic, b.name)
    }
    return { nachName, lageVon: (u: number) => lagen.get(u) ?? null, nameVon: (u: number) => namen.get(u) ?? String(u) }
  }, [index, netz])
  const orte = useMemo(() => stufeBahnhoefe(stufe, nachName), [stufe, nachName])
  const depot = nachName.get(stufe.depot) ?? orte[0]
  const bereit = !!(weg && index && daten && orte.length > 1)

  const merken = (s: GueterSpiel | null, geloest = gesp.geloest) => {
    const g = { geloest, laufend: s && !s.fertig ? { ...s, zeit: uhr.zeit } : undefined }
    setGesp(g); gueterMerken(g)
  }

  /** das Spiel mit der jetzigen Uhrzeit */
  const jetzt = (): GueterSpiel | null => (spielRef.current ? { ...spielRef.current, zeit: uhr.zeit } : null)

  const beenden = (s: GueterSpiel) => {
    const g = gewinn(s), erreicht = g >= stufe.ziel
    const bisher = gesp.geloest[stufe.id]
    const bester = bisher === undefined || g > bisher
    const geloest = { ...gesp.geloest, ...(bester ? { [stufe.id]: g } : {}) }
    partieMerken('gueter', Math.max(0, g), stufe.ziel, `${stufe.name} · ${s.puenktlich} pünktlich, ${s.spaet} zu spät`)
    setErgebnis({ gewinn: g, ziel: stufe.ziel, erreicht, puenktlich: s.puenktlich, spaet: s.spaet, bester: bester && g > 0 })
    antwortTon(erreicht ? 'bestwert' : 'falsch')
    merken(null, geloest)
    setSpiel(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // der Zeitraffer: läuft die Uhr über ein Ereignis, rechnet src/gueter.ts alles bis dahin
  const beendenRef = useRef(beenden); beendenRef.current = beenden
  const merkenRef = useRef(merken); merkenRef.current = merken
  useEffect(() => {
    if (!spiel || !tempo || !weg) return
    let letzt = performance.now(), id = 0, gemerkt = letzt
    const schritt = (t: number) => {
      const dt = Math.min(0.25, (t - letzt) / 1000); letzt = t
      const s = spielRef.current
      if (!s) return
      uhr.zeit = Math.min(s.ende, uhr.zeit + (dt * tempo) / S_JE_H)
      if (uhr.zeit >= naechstesEreignis(s)) {
        const r = fortschreiten(s, uhr.zeit, stufe, orte, weg, nameVon)
        r.toene.forEach((x, i) => window.setTimeout(() => antwortTon(x), i * 250))
        if (r.spiel.fertig) { melden(uhr); beendenRef.current(r.spiel); return }
        setSpiel(r.spiel); merkenRef.current(r.spiel)
      } else if (t - gemerkt > 3000) { gemerkt = t; merkenRef.current(s) }
      melden(uhr)
      id = requestAnimationFrame(schritt)
    }
    id = requestAnimationFrame(schritt)
    return () => cancelAnimationFrame(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spiel === null, tempo, weg, stufe, orte])

  const starten = () => {
    if (!weg) return
    knopfTon(true)
    uhr.zeit = 0
    const s = neuesSpiel(stufe, depot, Math.floor(Math.random() * 2 ** 31))
    const r = fortschreiten(s, 0, stufe, orte, weg, nameVon)
    setErgebnis(null); setReiter('auftraege'); setAuftragWahl(null); setZugWahl(null); setTempo(1)
    setSpiel(r.spiel); merken(r.spiel)
    melden(uhr)
  }
  const aendern = (f: (s: GueterSpiel) => GueterSpiel) => {
    const s = jetzt()
    if (!s) return
    const n = f(s)
    if (n === s) return
    setSpiel(n); merken(n)
  }

  const startBox = useMemo<Box>(() => {
    const p = orte.map((u) => lageVon(u)).filter((x): x is [number, number] => !!x)
    if (!p.length) return { cx: 8.2 * 0.6565, cy: -46.8, w: 4 }
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.18, (Math.max(...ys) - Math.min(...ys)) * 1.18 * 1.6)
    return { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, w }
  }, [orte, lageVon])

  const wahl = <T extends string | number>(titel: string, wert: T, optionen: Array<[T, string]>, setzen: (w: T) => void, oben = 'mt-5', gesperrt?: (w: T) => boolean) => (
    <fieldset className={oben}>
      {titel && <legend className="text-sm text-sbb-metal dark:text-sbb-storm">{titel}</legend>}
      <div className="segmente mt-1.5 grid" style={{ gridTemplateColumns: `repeat(${optionen.length}, minmax(0, 1fr))` }}>
        {optionen.map(([w, t]) => (
          <button key={String(w)} type="button" aria-pressed={wert === w} disabled={gesperrt?.(w)} onClick={() => { if (wert !== w) reiterTon(); setzen(w) }}
                  className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
        ))}
      </div>
    </fieldset>
  )

  const auftrag = spiel?.auftraege.find((a) => a.id === auftragWahl) ?? null
  /** der Hinweis für den Anfang: erst der erste Auftrag, dann die Uhr */
  const erster = spiel && spiel.puenktlich + spiel.spaet === 0 ? spiel.auftraege.find((a) => a.erster) : undefined
  const ersteFahrt = spiel && spiel.puenktlich + spiel.spaet === 0 && spiel.zuege.some((z) => z.auftrag)
  const laufend = gesp.laufend && !gesp.laufend.fertig ? gesp.laufend : null

  return (
    <div className="px-4 pb-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Güter quer durch die Schweiz">
        <div className="mt-2 space-y-2 leading-relaxed">
          <p>Du führst einen kleinen Güterbetrieb auf dem Netz von Taktland. Nimm Aufträge an, stelle passende Wagen an deine Lok und schicke den Zug los:
            Er fährt den kürzesten Weg im Netz, im Zeitraffer auf der Karte.</p>
          <p>Jedes Gut braucht seinen Wagen: Holz den Rungenwagen, Kies den Schüttgutwagen, Container den Containerwagen, Milch den Milchwagen, Heizöl den
            Kesselwagen, Autos den Autowagen, Stückgut den gedeckten Güterwagen. Eine Lok zieht nur so viele Wagen, wie ihre Zugkraft erlaubt.</p>
          <p>Jede Fahrt kostet je km, auch leer zum Auftrag hin; Laden und Entladen dauern je {GUETER_LADEN_H} Stunde. Pünktlich geliefert gibt es den ganzen
            Lohn, zu spät nur {Math.round(GUETER_ZU_SPAET * 100)} %. Fahren geht immer, das Konto darf dafür ins Minus; kaufen kannst du nur mit Geld. Ein Zug bleibt am Ziel stehen, bis du ihn wieder losschickst. Mit dem Gewinn kaufst du
            weitere Wagen und Loks; Wagen, die du abgibst, bringen {Math.round(GUETER_RUECKNAHME * 100)} % ihres Preises zurück.</p>
          <p>Erreiche den Gewinn der Stufe, bevor die Spieltage um sind. Mit «Pause» hältst du die Uhr an und planst in Ruhe. Ein Tipp auf einen Zug in der
            Karte zeigt ihn in der Liste.</p>
          <p className="text-sm text-sbb-metal dark:text-sbb-storm">Ein Spiel: Aufträge, Güter, Löhne, Fristen, Tempo und Preise sind erfunden und sagen nichts
            über echte Güterzüge. Echt sind nur das Netz und die Lage der Bahnhöfe.</p>
        </div>
      </SpielTitel>

      {!spiel && (
        <div className="mt-2">
          {ergebnis && <Ergebnis e={ergebnis} stufe={stufe} />}
          {wahl('Stufe', stufeId, GUETER_STUFEN.map((s) => [s.id, `${s.name}${(gesp.geloest[s.id] ?? -1) >= s.ziel ? ' ✓' : stufeGesperrt(s.id) ? ' 🔒' : ''}`]),
            (w) => { setStufeId(w); setErgebnis(null) }, 'mt-4', stufeGesperrt)}
          {GUETER_STUFEN.some((s) => stufeGesperrt(s.id)) && (
            <p className="mt-1.5 text-sm text-sbb-metal dark:text-sbb-storm">Erreiche das Ziel einer Stufe, dann öffnet sich die nächste.</p>
          )}
          <div className="kachel mt-3 grid gap-1 p-4">
            <p className="font-bold">{stufe.name}: {stufe.text}</p>
            <p className="text-sm">Ziel: {chf(stufe.ziel)} Gewinn in {stufe.tage} Spieltagen. Startgeld {chf(stufe.geld)}.</p>
            <div className="mt-1"><ZugBild z={stufe.start} /></div>
            <p className="text-sm text-sbb-metal dark:text-sbb-storm">Lok {gueterLok(stufe.start.lok).name} mit {stufe.start.wagen.length} Wagen im Depot {stufe.depot}.
              {gesp.geloest[stufe.id] !== undefined && <> Bisher bester Gewinn: {chf(gesp.geloest[stufe.id])}.</>}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={SPIELEN_KNOPF} disabled={!bereit} onClick={starten}>{bereit ? 'Spielen' : 'Netz wird geladen …'}</button>
            {laufend && bereit && (
              <button type="button" onClick={() => {
                setStufeId(laufend.stufe); uhr.zeit = laufend.zeit; setErgebnis(null); setSpiel(laufend); setTempo(0); knopfTon(true)
              }} className="min-h-12 w-full rounded-lg border border-sbb-cloud bg-white px-6 font-bold hover:border-sbb-black md:w-auto dark:border-sbb-iron dark:bg-sbb-midnight">
                Weiterspielen: {GUETER_STUFEN.find((x) => x.id === laufend.stufe)?.name}, {gueterUhr(laufend.zeit)}</button>
            )}
          </div>
          {fehler && <p className="mt-2 text-sm text-sbb-red">Die Karte konnte nicht geladen werden.</p>}
          <div className="mt-6"><SpielVerlauf spiel="gueter" zugeklappt /></div>
        </div>
      )}

      {spiel && (
        <div className="mt-3 xl:grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-6">
          <div className="xl:sticky xl:top-2 xl:self-start">
            <Kopf spiel={spiel} uhr={uhr} stufe={stufe} tempo={tempo} setTempo={(t) => { reiterTon(); setTempo(t) }} />
            {!daten || !linien ? <KartenPlatz /> : (
              <FesteKarte versteckt={KARTE_FEST}>
              {/* die Hinweise der Netzkarte stehen unten in «Quellen und Hinweise», hier nur einmal */}
              <div className="[&_figcaption]:hidden">
              <Netzkarte daten={daten} linien={linien} start={startBox} ohneOrte ohneLegende knoepfeInKarte radOhneTaste titel="Karte des Güterbetriebs"
                beschriftung={<>Bahnhöfe und Lage laut Index der App; Wege laut Netz der Seite «Strecke», nur Normalspur, auf den Linien der Karte gezeichnet.
                  Viereck: das Depot; kleine Farbfelder: Güter, die dort warten; Kreise mit Zahl: deine Züge.</>}
                zeichnen={(px, box, h) => (
                  <KartenEbene px={px} box={box} h={h} spiel={spiel} uhr={uhr} orte={orte} lageVon={lageVon} nameVon={nameVon} weg={weg} dunkel={dunkel}
                    auftrag={auftrag} zugWahl={zugWahl} depot={depot}
                    zugTippen={(id) => { knopfTon(true); setZugWahl(id); setReiter('zuege') }} />
                )} />
              </div>
              </FesteKarte>
            )}
            <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-sbb-metal dark:text-sbb-storm">
              <span>▢ Depot</span><span>■ wartende Güter</span><span>① deine Züge</span><span>A → B gewählter Auftrag</span>
            </p>
            <Meldung spiel={spiel} />
          </div>
          <div>
            {wahl('', reiter, [['auftraege', `Aufträge (${spiel.auftraege.length})`], ['zuege', `Züge (${spiel.zuege.length})`], ['depot', 'Depot']], setReiter, 'mt-3 xl:mt-0')}
            {erster && !ersteFahrt && (
              <p role="note" className="mt-3 rounded-lg border-2 border-sbb-red p-3 text-sm leading-relaxed">
                <span className="font-bold">So beginnst du: </span>Tippe unter «Aufträge» auf «Erster Auftrag» ({erster.menge} × {GUT_NAME[erster.gut]} ab {nameVon(erster.von)}).
                Zug 1 hat die passenden Wagen schon dabei. Dann «Abfahren».
              </p>
            )}
            {ersteFahrt && (
              <p role="note" className="mt-3 rounded-lg border-2 border-sbb-red p-3 text-sm leading-relaxed">
                <span className="font-bold">Dein Zug fährt. </span>Mit 2× und 5× vergeht die Zeit schneller. Für die anderen Aufträge brauchst du andere Wagen:
                Kaufe sie unter «Züge», wenn der Zug steht, oder schicke ihn mit «Leer fahren» dorthin, wo du ihn brauchst.
              </p>
            )}
            {reiter === 'auftraege' && weg && (
              <Auftraege spiel={spiel} uhr={uhr} weg={weg} nameVon={nameVon} gewaehlt={auftragWahl}
                waehlen={(id) => { knopfTon(id !== null); setAuftragWahl(id) }}
                abfahren={(zugId, a) => {
                  const s = jetzt(); if (!s) return
                  const z = s.zuege.find((x) => x.id === zugId); if (!z) return
                  const v = vorschlag(s, z, a, weg)
                  if (!v.ok) return
                  knopfTon(true)
                  const n = abfahren(s, zugId, a.id, v)
                  setSpiel(n); merken(n); setAuftragWahl(null); setZugWahl(zugId)
                  if (!tempo) setTempo(1)
                }} />
            )}
            {reiter === 'zuege' && (
              <Zuege spiel={spiel} uhr={uhr} stufe={stufe} nameVon={nameVon} gewaehlt={zugWahl} orte={orte} weg={weg}
                leer={(zugId, nach) => {
                  if (!weg) return
                  knopfTon(true); aendern((s) => leerFahren(s, zugId, nach, weg))
                  if (!tempo) setTempo(1)
                }}
                waehlen={(id) => { knopfTon(id !== null); setZugWahl(id) }}
                kaufen={(zugId, g) => { knopfTon(true); aendern((s) => wagenKaufen(s, zugId, g)) }}
                abgeben={(zugId, i) => { knopfTon(false); aendern((s) => wagenAbgeben(s, zugId, i)) }} />
            )}
            {reiter === 'depot' && (
              <Depot spiel={spiel} depotName={nameVon(depot)} kaufen={(l) => {
                const s = jetzt(); if (!s) return
                knopfTon(true)
                const n = lokKaufen(s, l, depot)
                if (n === s) return
                setSpiel(n); merken(n); setZugWahl(n.zuege[n.zuege.length - 1].id); setReiter('zuege')
              }} />
            )}
            <button type="button" className="mt-5 min-h-8 text-sm text-sbb-metal underline underline-offset-2 hover:text-sbb-black dark:text-sbb-storm dark:hover:text-sbb-white"
                    onClick={() => { const s = jetzt(); if (s && window.confirm('Partie jetzt beenden und werten?')) beenden(s) }}>Partie beenden</button>
          </div>
        </div>
      )}

      <Klappe className="mt-6">
        <p className="text-sm">Ein Spiel. Echt sind nur das Netz und die Lage der Bahnhöfe: Bahnhöfe und ihre Lage aus dem Index der App (SBB Open Data), die Wege im
          Netz der Seite «Strecke» (SBB Open Data und Schienennetz des BAV), gezeichnet auf den Linien der Karte. Der Weg ist der kürzeste im Netz; das Spiel nimmt
          nur Abschnitte von SBB, BLS, SOB, DB, ÖBB, HBL und HBS, ohne die Schmalspurbahnen. Die Länge eines Wegs ist auf der vereinfachten Linie der Karte
          gemessen und gerundet, keine Angabe der Bahnen.</p>
        <p className="text-sm">Erfunden und gewählt sind: alle Aufträge, Güter, Mengen, Löhne und Fristen, das Tempo der Loks ({GUETER_LOK_LISTE.map((l) =>
          `${gueterLok(l).name} ${gueterLok(l).kmh} km/h`).join(', ')}), ihre Zugkraft, die Kosten je km, die Preise, die Dauer von Laden und Entladen und die
          Spielzeit ({S_JE_H} Sekunden je Spielstunde bei 1×). Strom, Fahrleitung, Steigungen, Gleise, andere Züge und Fahrpläne kennt das Spiel nicht. Ob und
          welche Güterzüge zwischen diesen Bahnhöfen fahren, sagen die Daten von Taktland nicht. Loks und Wagen: die Bilder aus dem Gleisbau, keine echten
          Fahrzeuge.</p>
        <p className="text-sm">Karte: Seen und Flüsse aus swissTLMRegio (swisstopo), Seen unter 0,1 km² fehlen; Höhenstufen ab 1000, 2000 und 3000 m aus
          swissALTIRegio (swisstopo), vereinfacht; Wald und Siedlung aus swissTLMRegio (swisstopo), vereinfacht, kleine Flächen fehlen; Landes- und Kantonsgrenzen:
          BFS. Zoomen mit zwei Fingern, mit «+» und «−» oder mit dem Mausrad; Ziehen verschiebt die Karte, sobald sie näher steht.</p>
        <p className="text-sm">Der Spielstand bleibt nur auf diesem Gerät.</p>
      </Klappe>
    </div>
  )
}

function Ergebnis({ e, stufe }: { e: ErgebnisDaten; stufe: GueterStufe }) {
  return (
    <div className="kachel mb-2 mt-4 grid gap-1 p-4" role="status">
      <p className="text-xl font-bold">{e.erreicht ? 'Ziel erreicht!' : 'Ziel nicht erreicht'}</p>
      <p>Gewinn in «{stufe.name}»: <span className={`font-bold tabular-nums ${e.gewinn < 0 ? 'text-sbb-red' : ''}`}>{chf(e.gewinn)}</span> (Ziel {chf(e.ziel)})</p>
      <p className="text-sm text-sbb-metal dark:text-sbb-storm">{e.puenktlich} {e.puenktlich === 1 ? 'Lieferung' : 'Lieferungen'} pünktlich, {e.spaet} zu spät.
        {e.bester ? ' Dein bester Gewinn in dieser Stufe.' : ''}</p>
    </div>
  )
}

/** oben: Uhr, Geld, Fortschritt zum Ziel, Zeitraffer */
function Kopf({ spiel, uhr, stufe, tempo, setTempo }: { spiel: GueterSpiel; uhr: Uhr; stufe: GueterStufe; tempo: number; setTempo: (t: number) => void }) {
  const zeit = useZeit(uhr, 1 / 12)
  const g = gewinn(spiel)
  const anteil = Math.max(0, Math.min(1, g / stufe.ziel))
  const nacht = gueterNacht(zeit)
  return (
    <div className="mb-1 grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex items-center gap-1.5 font-bold tabular-nums">
          {nacht
            ? <svg viewBox="0 0 16 16" className="size-4" role="img" aria-label="Nacht"><path d="M10.5 2.2A6 6 0 1 0 13.8 11 5 5 0 0 1 10.5 2.2z" fill="currentColor" /></svg>
            : <svg viewBox="0 0 16 16" className="size-4" role="img" aria-label="Tag"><circle cx="8" cy="8" r="3.2" fill="currentColor" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>}
          {gueterUhr(zeit)}
          <span className="font-normal text-sbb-metal dark:text-sbb-storm">von {stufe.tage}</span>
        </p>
        <p className={`font-bold tabular-nums ${spiel.geld < 0 ? 'text-sbb-red' : ''}`}>{chf(spiel.geld)}</p>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="shrink-0 text-sbb-metal dark:text-sbb-storm">Gewinn</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sbb-cloud dark:bg-sbb-iron" aria-hidden="true">
          <div className="h-full rounded-full bg-sbb-red transition-[width] duration-500" style={{ width: `${anteil * 100}%` }} />
        </div>
        <span className={`shrink-0 tabular-nums ${g < 0 ? 'text-sbb-red' : ''}`}>{zahl(g)} / {zahl(stufe.ziel)}</span>
      </div>
      <div className="segmente grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }} role="group" aria-label="Zeitraffer">
        {TEMPI.map((t) => (
          <button key={t} type="button" aria-pressed={tempo === t} onClick={() => setTempo(t)} className="segment px-1 py-1.5 text-sm leading-tight"
                  aria-label={t ? `Zeitraffer ${t}-fach` : 'Uhr anhalten'}>{t ? `${t}×` : 'Pause'}</button>
        ))}
      </div>
    </div>
  )
}

function Meldung({ spiel }: { spiel: GueterSpiel }) {
  if (!spiel.meldungen.length) return <p className="mt-1 min-h-10 text-sm text-sbb-metal dark:text-sbb-storm">Wähle unten einen Auftrag und schicke deinen Zug los.</p>
  // die letzten zwei, die ältere blasser
  return (
    <div className="mt-1 min-h-10 text-sm" aria-live="polite">
      {spiel.meldungen.slice(0, 2).map((m, i) => (
        <p key={`${m.t}-${i}`} className={`${m.art === 'schlecht' ? 'text-sbb-red' : ''} ${i ? 'opacity-60' : ''}`}>
          <span className="tabular-nums text-sbb-metal dark:text-sbb-storm">{gueterUhr(m.t, true)} </span>{m.text}
        </p>
      ))}
    </div>
  )
}

/** das kleine farbige Feld eines Guts */
function GutZeichen({ g }: { g: Gut }) {
  return <span className="inline-block size-3 shrink-0 rounded-sm border border-sbb-charcoal/40 align-middle dark:border-white/40" style={{ background: GUETER[g].farbe }} aria-hidden="true" />
}

/** einen stehenden Zug ohne Auftrag zu einem Bahnhof schicken */
function LeerFahrt({ spiel, zugId, orte, weg, nameVon, leer }: {
  spiel: GueterSpiel; zugId: number; orte: number[]; weg: GueterWegFn; nameVon: (u: number) => string; leer: (zugId: number, nach: number) => void
}) {
  const z = spiel.zuege.find((x) => x.id === zugId)!
  const ziele = orte.filter((u) => u !== z.ort).sort((a, b) => nameVon(a).localeCompare(nameVon(b), 'de'))
  const [wahlNach, setNach] = useState<number>(ziele[0])
  const nach = ziele.includes(wahlNach) ? wahlNach : ziele[0]
  const v = nach ? leerVorschlag(spiel, z, nach, weg) : null
  return (
    <div className="grid gap-1.5">
      <p className="font-bold">Leer fahren</p>
      <div className="flex flex-wrap items-center gap-2">
        <select value={nach} onChange={(e) => setNach(Number(e.target.value))} aria-label="Leer fahren nach"
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-sbb-cloud bg-white px-2 dark:border-sbb-iron dark:bg-sbb-midnight">
          {ziele.map((u) => <option key={u} value={u}>{nameVon(u)}</option>)}
        </select>
        <button type="button" disabled={!v?.ok} onClick={() => leer(zugId, nach)} className={`min-h-11 px-4 font-bold ${WEISS_KNOPF}`}>Leer fahren</button>
      </div>
      {v ? <p className="tabular-nums text-sbb-metal dark:text-sbb-storm">etwa {zahl(v.km)} km, an {gueterUhr(v.an)}, kostet {chf(v.kosten)}</p>
        : <p className="text-sbb-red">Im Netz des Spiels liess sich kein Weg finden.</p>}
    </div>
  )
}

const WEISS_KNOPF = 'rounded-lg border border-sbb-cloud bg-white hover:border-sbb-black disabled:opacity-40 dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white'

function Auftraege({ spiel, uhr, weg, nameVon, gewaehlt, waehlen, abfahren }: {
  spiel: GueterSpiel; uhr: Uhr; weg: GueterWegFn; nameVon: (u: number) => string; gewaehlt: number | null
  waehlen: (id: number | null) => void; abfahren: (zugId: number, a: GueterAuftrag) => void
}) {
  // die Vorschläge nur je Viertelstunde neu
  const zeit = useZeit(uhr, 0.25)
  if (!spiel.auftraege.length) return <p className="mt-3 text-sm text-sbb-metal dark:text-sbb-storm">Gerade keine Aufträge. Bald kommen neue.</p>
  return (
    <ul className="mt-3 grid gap-2">
      {spiel.auftraege.map((a) => {
        const offen = a.id === gewaehlt
        const s = { ...spiel, zeit }
        return (
          <li key={a.id} className={`rounded-lg ${offen ? 'bg-sbb-milk ring-2 ring-sbb-red dark:bg-sbb-charcoal' : 'kachel'}`}>
            <button type="button" onClick={() => waehlen(offen ? null : a.id)} aria-expanded={offen} className="grid w-full gap-0.5 p-3 text-left">
              <span className="flex items-center gap-2 font-bold"><GutZeichen g={a.gut} />{a.menge} × {GUT_NAME[a.gut]}
                <span className="ml-auto tabular-nums">{chf(a.lohn)}</span></span>
              {a.erster && <span className="w-fit rounded bg-sbb-red px-1.5 text-xs font-bold text-white">Erster Auftrag</span>}
              <span>{nameVon(a.von)} → {nameVon(a.nach)}</span>
              <span className="text-sm text-sbb-metal dark:text-sbb-storm">etwa {zahl(a.km)} km · liefern bis {gueterUhr(a.frist)} · ausgeschrieben bis {gueterUhr(a.bis, true)}</span>
            </button>
            {offen && (
              <div className="grid gap-2 px-3 pb-3">
                <p className="text-sm text-sbb-metal dark:text-sbb-storm">Braucht {a.menge} × {GUETER_WAGEN[a.gut].name}. Mit welchem Zug?</p>
                {spiel.zuege.map((z) => {
                  const v = vorschlag(s, z, a, weg)
                  const puenktlich = v.an <= a.frist
                  return (
                    <div key={z.id} className="grid gap-1.5 rounded-lg bg-white p-2.5 dark:bg-sbb-midnight">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <ZugNummer n={z.id} />
                        <ZugBild z={z} klein />
                        <span className="text-sm text-sbb-metal dark:text-sbb-storm">{zugTun(z, zeit, nameVon)}</span>
                      </div>
                      {!z.plan && v.an > s.zeit && (
                        <p className="text-sm tabular-nums">Ankunft {gueterUhr(v.an)},{' '}
                          <span className={puenktlich ? 'font-bold' : 'font-bold text-sbb-red'}>{puenktlich ? 'pünktlich' : `zu spät: nur ${chf(a.lohn * GUETER_ZU_SPAET)}`}</span>
                          {' '}· Kosten {chf(v.kosten)}{v.leerKm > 0.5 ? `, davon ${zahl(v.leerKm)} km leer` : ''}</p>
                      )}
                      {v.ok
                        ? <button type="button" onClick={() => abfahren(z.id, a)} className="min-h-11 rounded-lg bg-sbb-red px-4 font-bold text-white hover:bg-sbb-red125">Abfahren</button>
                        : <p className="text-sm text-sbb-red">{v.grund}{v.grund?.startsWith('Es fehlen') ? ' Kaufe sie unter «Züge».' : ''}</p>}
                    </div>
                  )
                })}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function ZugNummer({ n }: { n: number }) {
  return <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sbb-anthracite text-xs font-bold text-white dark:bg-sbb-white dark:text-sbb-black">{n}</span>
}

function ZugBild({ z, klein = false }: { z: { lok: LokTyp; wagen: WagenTyp[] }; klein?: boolean }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-end gap-px">
      <FahrzeugBild lok={z.lok} klasse={klein ? 'h-4 w-10' : 'h-6 w-16'} />
      {z.wagen.map((w, i) => <FahrzeugBild key={i} wagen={w} klasse={klein ? 'h-3.5 w-8' : 'h-5 w-12'} />)}
    </span>
  )
}

function Zuege({ spiel, uhr, stufe, nameVon, gewaehlt, waehlen, kaufen, abgeben, orte, weg, leer }: {
  orte: number[]; weg: GueterWegFn | null; leer: (zugId: number, nach: number) => void
  spiel: GueterSpiel; uhr: Uhr; stufe: GueterStufe; nameVon: (u: number) => string; gewaehlt: number | null
  waehlen: (id: number | null) => void; kaufen: (zugId: number, g: Gut) => void; abgeben: (zugId: number, i: number) => void
}) {
  const zeit = useZeit(uhr, 0.25)
  return (
    <ul className="mt-3 grid gap-2">
      {spiel.zuege.map((z) => {
        const l = gueterLok(z.lok), offen = z.id === gewaehlt
        const ankunft = z.plan?.length ? z.plan[z.plan.length - 1].t1 : null
        return (
          <li key={z.id} className={`rounded-lg ${offen ? 'bg-sbb-milk ring-2 ring-sbb-red dark:bg-sbb-charcoal' : 'kachel'}`}>
            <button type="button" onClick={() => waehlen(offen ? null : z.id)} aria-expanded={offen} className="grid w-full gap-1.5 p-3 text-left">
              <span className="flex items-center gap-2 font-bold"><ZugNummer n={z.id} />{l.name}
                <span className="font-normal text-sbb-metal dark:text-sbb-storm">· {z.wagen.length} von {l.zugkraft} Wagen</span></span>
              <ZugBild z={z} />
              <span className="text-sm">{zugTun(z, zeit, nameVon)}{ankunft !== null ? `, fertig ${gueterUhr(ankunft)}` : ''}</span>
            </button>
            {offen && (
              <div className="grid gap-3 px-3 pb-3 text-sm">
                <p className="text-sbb-metal dark:text-sbb-storm">{l.kmh} km/h, zieht {l.zugkraft} Wagen, kostet CHF {l.jeKm.toFixed(2).replace('.', ',')} je km und {GUETER_WAGEN_JE_KM.toString().replace('.', ',')} je Wagen und km.</p>
                {z.plan ? <p>Unterwegs lässt sich am Zug nichts ändern.</p> : (
                  <>
                    {weg && <LeerFahrt spiel={{ ...spiel, zeit }} zugId={z.id} orte={orte} weg={weg} nameVon={nameVon} leer={leer} />}
                    <div className="grid gap-1.5">
                      <p className="font-bold">Wagen kaufen <span className="font-normal text-sbb-metal dark:text-sbb-storm">(gleich in {nameVon(z.ort)} angehängt)</span></p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {stufe.gueter.map((g) => {
                          const w = GUETER_WAGEN[g]
                          const voll = z.wagen.length >= l.zugkraft
                          return (
                            <button key={g} type="button" disabled={voll || spiel.geld < w.preis} onClick={() => kaufen(z.id, g)}
                                    className={`flex min-h-11 items-center gap-2 px-2 text-left ${WEISS_KNOPF}`}>
                              <FahrzeugBild wagen={w.wagen} klasse="h-5 w-11" />
                              <span className="flex-1 leading-tight">{w.name}<span className="block text-xs text-sbb-metal dark:text-sbb-storm">für {GUT_NAME[g]} · am Zug: {passendeWagen(z, g)}</span></span>
                              <span className="text-xs font-bold tabular-nums">{chf(w.preis)}</span>
                            </button>
                          )
                        })}
                      </div>
                      {z.wagen.length >= l.zugkraft && <p className="text-sbb-metal dark:text-sbb-storm">Die Lok zieht nicht mehr Wagen. Gib einen ab oder kaufe im Depot eine stärkere Lok.</p>}
                    </div>
                    {z.wagen.length > 0 && (
                      <div className="grid gap-1.5">
                        <p className="font-bold">Wagen abgeben <span className="font-normal text-sbb-metal dark:text-sbb-storm">({Math.round(GUETER_RUECKNAHME * 100)} % zurück)</span></p>
                        <div className="flex flex-wrap gap-1.5">
                          {z.wagen.map((w, i) => {
                            const g = gutVonWagen(w)
                            return (
                              <button key={i} type="button" onClick={() => abgeben(z.id, i)} title={`${g ? GUETER_WAGEN[g].name : 'Wagen'} abgeben`}
                                      className={`flex min-h-9 items-center gap-1 px-2 ${WEISS_KNOPF}`}>
                                <FahrzeugBild wagen={w} klasse="h-4 w-9" /><span aria-hidden="true">×</span>
                                <span className="text-xs tabular-nums">+{zahl(g ? GUETER_WAGEN[g].preis * GUETER_RUECKNAHME : 0)}</span>
                                <span className="sr-only">{g ? GUETER_WAGEN[g].name : 'Wagen'} abgeben</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Depot({ spiel, depotName, kaufen }: { spiel: GueterSpiel; depotName: string; kaufen: (l: LokTyp) => void }) {
  return (
    <div className="mt-3">
      <p className="text-sm text-sbb-metal dark:text-sbb-storm">Eine neue Lok steht im Depot {depotName} bereit, noch ohne Wagen.</p>
      <ul className="mt-2 grid gap-2">
        {GUETER_LOK_LISTE.map((lt) => {
          const l = gueterLok(lt)
          return (
            <li key={lt} className="kachel flex items-center gap-3 p-3">
              <FahrzeugBild lok={lt} klasse="h-8 w-20" />
              <span className="flex-1 leading-tight"><span className="font-bold">{l.name}</span>
                <span className="block text-sm text-sbb-metal dark:text-sbb-storm">{l.kmh} km/h · {l.zugkraft} Wagen · CHF {l.jeKm.toFixed(2).replace('.', ',')} je km</span></span>
              <button type="button" disabled={spiel.geld < l.preis} onClick={() => kaufen(lt)}
                      className={`min-h-11 shrink-0 px-3 text-sm font-bold tabular-nums ${WEISS_KNOPF}`}>{chf(l.preis)}</button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** was auf der Karte liegt: Bahnhöfe der Stufe, der gewählte Auftrag, die Wege und die Züge */
function KartenEbene({ px, box, h, spiel, uhr, orte, lageVon, nameVon, weg, dunkel, auftrag, zugWahl, depot, zugTippen }: {
  px: number; box: Box; h: number; spiel: GueterSpiel; uhr: Uhr; orte: number[]; lageVon: (u: number) => [number, number] | null; nameVon: (u: number) => string
  weg: GueterWegFn | null; dunkel: boolean; auftrag: GueterAuftrag | null; zugWahl: number | null; depot: number; zugTippen: (id: number) => void
}) {
  const x0 = box.cx - box.w / 2, x1 = box.cx + box.w / 2, y0 = box.cy - h / 2, y1 = box.cy + h / 2
  const punkte = orte.map((u) => ({ u, l: lageVon(u) })).filter((p): p is { u: number; l: [number, number] } => !!p.l)
  // Bahnhöfe mit offenen Aufträgen ab hier
  const abHier = new Map<number, Gut[]>()
  for (const a of spiel.auftraege) abHier.set(a.von, [...(abHier.get(a.von) ?? []), a.gut])
  // Namen nur ohne Überdeckung, zuerst die wichtigen
  const namen: Array<{ u: number; x: number; y: number; links: boolean }> = []
  const wichtig = new Set<number>([...(auftrag ? [auftrag.von, auftrag.nach] : []), depot, ...abHier.keys()])
  for (const p of [...punkte].sort((a, b) => Number(wichtig.has(b.u)) - Number(wichtig.has(a.u)))) {
    const [x, y] = p.l
    if (x < x0 || x > x1 || y < y0 || y > y1) continue
    const n = nameVon(p.u), b = (n.length * 6.2 + 10) * px, links = x > box.cx
    const r = links ? [x - b, x] : [x, x + b]
    if (namen.some((q) => {
      const bq = (nameVon(q.u).length * 6.2 + 10) * px, rq = q.links ? [q.x - bq, q.x] : [q.x, q.x + bq]
      return Math.abs(q.y - y) < 13 * px && r[0] < rq[1] && rq[0] < r[1]
    })) continue
    namen.push({ u: p.u, x, y, links })
  }
  const vorschau = auftrag && weg ? weg(auftrag.von, auftrag.nach) : null
  const marke = (u: number, text: string) => {
    const l = lageVon(u)
    return l && (
      <g key={`m${text}`} pointerEvents="none">
        <circle cx={l[0]} cy={l[1]} r={10 * px} className="fill-sbb-red stroke-white" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <text x={l[0]} y={l[1] + 4 * px} fontSize={11 * px} fontWeight="bold" textAnchor="middle" className="fill-white">{text}</text>
      </g>
    )
  }
  return (
    <>
      {/* die Wege der fahrenden Züge, leer gestrichelt, der gewählte rot */}
      {spiel.zuege.filter((z) => z.plan).flatMap((z) => z.plan!.map((p, i) => p.art === 'fahrt' && (
        <path key={`w${z.id}-${i}`} d={pfad(p.pkt)} fill="none" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"
              strokeWidth={z.id === zugWahl ? 4 : 2.5} strokeDasharray={p.beladen ? undefined : '5 4'} pointerEvents="none"
              className={z.id === zugWahl ? 'stroke-sbb-red' : 'stroke-sbb-anthracite dark:stroke-sbb-storm'} />
      )))}
      {vorschau && <path d={pfad(vorschau.pkt)} fill="none" strokeWidth={4} strokeDasharray="7 5" vectorEffect="non-scaling-stroke" strokeLinecap="round"
                         className="stroke-sbb-red" pointerEvents="none" />}
      {punkte.map(({ u, l }) => (
        <g key={u} pointerEvents="none">
          {u === depot && <rect x={l[0] - 8 * px} y={l[1] - 8 * px} width={16 * px} height={16 * px} rx={2.5 * px} strokeWidth={1.5} vectorEffect="non-scaling-stroke"
                                 className="fill-sbb-cloud stroke-sbb-charcoal dark:fill-sbb-iron dark:stroke-sbb-white" />}
          <circle cx={l[0]} cy={l[1]} r={4.5 * px} strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="fill-white stroke-sbb-charcoal dark:fill-sbb-midnight dark:stroke-sbb-white" />
          {(abHier.get(u) ?? []).slice(0, 3).map((g, i) => (
            <rect key={i} x={l[0] + (-9 + i * 7) * px} y={l[1] - 15 * px} width={6 * px} height={6 * px} rx={1 * px} fill={GUETER[g].farbe}
                  strokeWidth={1} vectorEffect="non-scaling-stroke" className="stroke-sbb-charcoal dark:stroke-white" />
          ))}
        </g>
      ))}
      {namen.map(({ u, x, y, links }) => (
        <text key={`n${u}`} x={x + (links ? -8 : 8) * px} y={y + 3.5 * px} fontSize={10.5 * px} fontWeight="bold" pointerEvents="none" textAnchor={links ? 'end' : 'start'}
              className="fill-sbb-black stroke-white dark:fill-sbb-white dark:stroke-sbb-midnight" strokeWidth={3} paintOrder="stroke" vectorEffect="non-scaling-stroke">{nameVon(u)}</text>
      ))}
      {auftrag && marke(auftrag.nach, 'B')}
      {auftrag && marke(auftrag.von, 'A')}
      <ZugSymbole px={px} spiel={spiel} uhr={uhr} lageVon={lageVon} dunkel={dunkel} zugWahl={zugWahl} zugTippen={zugTippen} />
    </>
  )
}

/** die Züge auf der Karte: nur sie zeichnen jedes Bild neu */
function ZugSymbole({ px, spiel, uhr, lageVon, dunkel, zugWahl, zugTippen }: {
  px: number; spiel: GueterSpiel; uhr: Uhr; lageVon: (u: number) => [number, number] | null; dunkel: boolean; zugWahl: number | null; zugTippen: (id: number) => void
}) {
  const zeit = useZeit(uhr)
  const nacht = gueterNacht(zeit)
  // stehen mehrere Züge am selben Ort, rücken sie nebeneinander
  const gesehen = new Map<string, number>()
  return (
    <>
      {spiel.zuege.map((z) => {
        const p = zugLage(z, zeit, lageVon)
        if (!p) return null
        const k = `${p.x.toFixed(4)},${p.y.toFixed(4)}`
        const n = gesehen.get(k) ?? 0
        gesehen.set(k, n + 1)
        const x = p.x + (p.faehrt ? 0 : (10 + n * 19) * px), y = p.y + (p.faehrt ? 0 : 11 * px)
        const an = z.id === zugWahl
        return (
          <g key={z.id} className="cursor-pointer" onClick={(e) => { e.stopPropagation(); zugTippen(z.id) }}>
            {/* nachts (Spielzeit oder Dunkelmodus) ein warmer Schein um fahrende Züge, gewählt */}
            {p.faehrt && (nacht || dunkel) && <circle cx={x} cy={y} r={17 * px} fill="#ffd27a" opacity={0.3} pointerEvents="none" />}
            <circle cx={x} cy={y} r={9 * px} strokeWidth={2} vectorEffect="non-scaling-stroke"
                    className={an ? 'fill-sbb-red stroke-white' : p.faehrt ? 'fill-sbb-anthracite stroke-white dark:fill-sbb-white dark:stroke-sbb-midnight'
                      : 'fill-white stroke-sbb-anthracite dark:fill-sbb-midnight dark:stroke-sbb-white'} />
            <text x={x} y={y + 3.8 * px} fontSize={10.5 * px} fontWeight="bold" textAnchor="middle" pointerEvents="none"
                  className={an ? 'fill-white' : p.faehrt ? 'fill-white dark:fill-sbb-black' : 'fill-sbb-anthracite dark:fill-sbb-white'}>{z.id}</text>
            <circle cx={x} cy={y} r={16 * px} fill="transparent"><title>Zug {z.id}</title></circle>
          </g>
        )
      })}
    </>
  )
}

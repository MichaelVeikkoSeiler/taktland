import { useCallback, useEffect, useMemo, useState } from 'react'
import { tonBereitlegen } from '../fahrt'
import {
  favoritUmschalten, gemerktLesen, type GemerkteFahrt,
} from '../fahrten'
import { alphabetisch, useFavoriten } from '../favoriten'
import type { BahnhofIndex, IndexEintrag } from '../typen'
import { abstandM, abstandText, freigabeHilfe } from '../umgebung'
import { BahnhofFeld, fahrtAdresse, type StreckenWahl } from './Strecke'
import { Stern } from './Stern'
import Wischen from './Wischen'
import { BahnenWahl } from './BahnenWahl'
import { fahrtZiele, namenFuerFahrt, streckenLaden } from '../daten'
import { nachbarnBauen, useBahnenAus } from '../bahnen'
import { wegSuchen } from '../wegsuche'
import type { StreckenNetz } from '../typen'

/** Ab so vielen Metern bis zum nächsten Bahnhof fragt die Seite nach */
const WEIT_M = 3000
/** unterwegs: so viele nächste Bahnhöfe bis so weit weg prüfen, gleich gilt bis so viele Meter Unterschied (gewählt) */
const UNTERWEGS_KANDIDATEN = 6, UNTERWEGS_BIS_M = 25_000, UNTERWEGS_GLEICH_M = 150

/** kürzester Abstand in Metern vom Punkt zur Linie durch die Lagen [Breite, Länge] */
function abstandZumWeg(p: { lat: number; lon: number }, lagen: Array<[number, number]>): number {
  const kx = 111_320 * Math.cos((p.lat * Math.PI) / 180), ky = 110_540
  const xy = (l: [number, number]) => ({ x: (l[1] - p.lon) * kx, y: (l[0] - p.lat) * ky })
  let best = Infinity
  for (let k = 0; k < lagen.length; k++) {
    const a = xy(lagen[k]), b = xy(lagen[Math.min(k + 1, lagen.length - 1)])
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy
    const t = l2 ? Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / l2)) : 0
    best = Math.min(best, Math.hypot(a.x + t * dx, a.y + t * dy))
  }
  return best
}

type Suche =
  | { art: 'aus' } | { art: 'sucht' } | { art: 'verweigert' } | { art: 'fehler'; text: string }
  | { art: 'gefunden'; uic: number; m: number; genau: number; lat: number; lon: number }

/**
 * Der Weg in den Fahrtmodus über den Spezialknopf: nur das Ziel eingeben, der Start ist der nächste Bahnhof im Netz,
 * per GPS (Michael, 2026-10-21: «nur noch mit Ziel. Ohne Start und Ziel und auch ohne "ohne Ziel"»), dazu die gemerkten
 * Fahrten. Gestartet wird auf der Seite «Strecke», die den Weg sucht.
 */
export function Fahrt({ index }: { index: BahnhofIndex | null }) {
  const [wahl, setWahl] = useState<StreckenWahl>({ von: null, nach: null, ueber: null })
  const [suche, setSuche] = useState<Suche>({ art: 'aus' })
  const [gemerkt, setGemerkt] = useState(gemerktLesen)
  const bahnhof = useMemo(() => new Map((index?.bahnhoefe ?? []).map((b) => [b.uic, b])), [index])
  const zielNamen = useMemo(() => namenFuerFahrt(index), [index])
  const name = useCallback((uic: number | null) => (uic ? bahnhof.get(uic)?.name ?? zielNamen.get(uic) ?? String(uic) : ''),
                           [bahnhof, zielNamen])
  // nur Bahnhöfe, zu denen die Seite «Strecke» Wege kennt
  const imNetz = useMemo(() => fahrtZiele(index), [index])
  // Favoritenbahnhöfe als Ziel mit einem Tipp (Michael, 2026-09-26)
  const favoritenUic = useFavoriten()
  const favoriten = useMemo(() => alphabetisch(favoritenUic.map((u) => bahnhof.get(u))
    .filter((b): b is IndexEintrag => !!b && b.im_netz)), [favoritenUic, bahnhof])

  function standortSuchen() {
    if (!('geolocation' in navigator)) {
      setSuche({ art: 'fehler', text: 'Dieser Browser gibt keinen Standort heraus.' })
      return
    }
    setSuche({ art: 'sucht' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lon: pos.coords.longitude }
        let best: { b: IndexEintrag; m: number } | null = null
        for (const b of imNetz) {
          if (b.lat === null || b.lon === null) continue
          const m = abstandM(p, b.lat, b.lon)
          if (!best || m < best.m) best = { b, m }
        }
        if (!best) {
          setSuche({ art: 'fehler', text: 'Kein Bahnhof im Netz gefunden.' })
          return
        }
        setSuche({ art: 'gefunden', uic: best.b.uic, m: best.m, genau: pos.coords.accuracy, lat: p.lat, lon: p.lon })
      },
      (err) => setSuche(err.code === err.PERMISSION_DENIED ? { art: 'verweigert' }
        : { art: 'fehler', text: 'Der Standort ist gerade nicht zu bekommen.' }),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    )
  }

  // den Start gleich suchen, sobald die Bahnhöfe da sind
  useEffect(() => {
    if (index && suche.art === 'aus') standortSuchen()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  // unterwegs beginnen (Michael, 2026-12-02: «Beim Mitfahren soll man auch während der Fahrt beginnen können. Also von aktuellen Standort dann halt»):
  // liegt der nächste Bahnhof noch vor dem Zug, begänne der Weg vor dem Standort; darum unter den nächsten Bahnhöfe der, dessen Weg zum Ziel am
  // nächsten am Standort vorbeiführt (Luftlinien zwischen den Betriebspunkten), bei fast gleichem Abstand der nähere
  const bahnenAus = useBahnenAus()
  const [netz, setNetz] = useState<StreckenNetz | null>(null)
  useEffect(() => { void streckenLaden().then(setNetz).catch(() => {}) }, [])
  const start = useMemo(() => {
    if (suche.art !== 'gefunden' || !wahl.nach || !netz) return null
    const p = { lat: suche.lat, lon: suche.lon }, ziel = netz.bahnhoefe[String(wahl.nach)]
    if (!ziel) return null
    const nachbarn = nachbarnBauen(netz, bahnenAus)
    const kandidaten = imNetz.flatMap((b) => (b.lat !== null && b.lon !== null && netz.bahnhoefe[String(b.uic)] && b.uic !== wahl.nach
      ? [{ uic: b.uic, m: abstandM(p, b.lat, b.lon) }] : [])).sort((a, c) => a.m - c.m).slice(0, UNTERWEGS_KANDIDATEN).filter((k) => k.m < UNTERWEGS_BIS_M)
    let best: { uic: number; m: number; d: number } | null = null
    for (const k of kandidaten) {
      const weg = wegSuchen(nachbarn, netz.bahnhoefe[String(k.uic)], ziel)
      if (!weg) continue
      const d = abstandZumWeg(p, weg.punkte.map((x) => netz.lagen[x]).filter(Boolean))
      if (!best || d < best.d - UNTERWEGS_GLEICH_M || (d < best.d + UNTERWEGS_GLEICH_M && k.m < best.m)) best = { ...k, d }
    }
    return best
  }, [suche, wahl.nach, netz, bahnenAus, imNetz])
  const von = suche.art === 'gefunden' ? start?.uic ?? suche.uic : null
  const fahrt: StreckenWahl = { von, nach: wahl.nach, ueber: null }
  const bereit = fahrt.von !== null && fahrt.nach !== null && fahrt.von !== fahrt.nach

  function starten(w: StreckenWahl, probe = false) {
    // der Ton braucht den Tipp; die Seite «Strecke» holt ihn beim Start ab
    tonBereitlegen()
    window.location.hash = fahrtAdresse(w, probe)
  }

  const fahrtText = (f: GemerkteFahrt) =>
    `${name(f.von)} → ${name(f.nach)}${f.ueber ? ` (über ${name(f.ueber)})` : ''}`

  return (
    <div className="px-4 pb-4">
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Mitfahren</h1>
      <p className="mt-2 leading-relaxed">
        Im Zug meldet Taktland Tunnel, Brücken und Bahnhöfe auf deinem Weg, etwa 20 oder 10
        Sekunden vorher. Dafür braucht Taktland den Standort; dieser bleibt auf dem Gerät.
      </p>

      {/* Letzte Fahrten, Sammelheft und Logbuch stehen in der Reisetasche
          (Michael, 2026-09-25: «Es ist ja bereits alles in der Reisetasche») */}
      {gemerkt.favoriten.length > 0 && index && (
        <div className="mt-6">
          <FahrtListe titel="Favoriten" fahrten={gemerkt.favoriten} text={fahrtText}
                      favorit={() => true} starten={(f) => starten(f)}
                      umschalten={(f) => setGemerkt(favoritUmschalten(f))} />
        </div>
      )}

      <section className="mt-6">
      <div className="mt-4 space-y-3">
        <StartPerGps suche={suche} name={name} neu={standortSuchen} unterwegs={start && suche.art === 'gefunden' && start.uic !== suche.uic ? start.uic : null} />
        <BahnhofFeld bezeichnung="Nach" wert={wahl.nach} bahnhoefe={imNetz} name={name}
                     aendern={(u) => setWahl((w) => ({ ...w, nach: u }))} />
        {favoriten.length > 0 && (
          <div>
            <span className="block text-xs text-sbb-metal dark:text-sbb-storm">Ziel aus den Favoriten</span>
            <div className="mt-1 flex flex-wrap gap-2">
              {favoriten.map((b) => {
                const hier = wahl.nach === b.uic
                return (
                  <button key={b.uic} type="button" aria-pressed={hier}
                          onClick={() => setWahl((w) => ({ ...w, nach: b.uic }))}
                          className={`min-h-11 rounded-lg px-3 py-2 text-sm font-medium ${hier
                            ? 'bg-sbb-anthracite text-white dark:bg-sbb-white dark:text-sbb-black'
                            : 'kachel kachel-link'}`}>
                    {b.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <BahnenWahl />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" disabled={!bereit} onClick={() => starten(fahrt)}
                className="rounded-lg bg-sbb-red px-4 py-3 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40">
          Losfahren
        </button>
        <button type="button" disabled={!bereit} onClick={() => starten(fahrt, true)}
                className="rounded-lg border border-sbb-cloud bg-white px-4 py-3 font-medium hover:border-sbb-black
                           disabled:opacity-40 dark:border-sbb-iron dark:bg-sbb-midnight
                           dark:hover:border-sbb-white">
          Probefahrt
        </button>
      </div>
      {fahrt.von !== null && fahrt.von === fahrt.nach && (
        <p className="mt-2 text-sm">Start und Ziel sind derselbe Bahnhof.</p>
      )}
      <p className="mt-3 text-sm text-sbb-metal dark:text-sbb-storm">
        Zur Auswahl stehen die Bahnhöfe, zu denen Taktland Wege kennt. Gemerkte
        Fahrten bleiben auf diesem Gerät.
      </p>
      </section>
    </div>
  )
}

function StartPerGps({ suche, name, neu, unterwegs }: {
  suche: Suche
  name: (uic: number | null) => string
  neu: () => void
  /** unterwegs: der Bahnhof hinter dem Zug, ab dem der Weg zum Ziel am Standort vorbeiführt */
  unterwegs: number | null
}) {
  const knopf = 'text-sm text-sbb-metal underline underline-offset-2 hover:text-sbb-black dark:text-sbb-storm dark:hover:text-sbb-white'
  return (
    <div>
      <span className="block text-xs text-sbb-metal dark:text-sbb-storm">Von (nächster Bahnhof per GPS)</span>
      <div className="mt-1 kachel px-4 py-3">
        {suche.art === 'gefunden' && unterwegs ? (
          <>
            <p className="text-lg">{name(unterwegs)}</p>
            <p className="text-sm text-sbb-metal dark:text-sbb-storm">
              Unterwegs: Der Weg beginnt beim Bahnhof hinter dir und führt an deinem Standort vorbei, die Fahrt beginnt dort, wo du bist.
            </p>
          </>
        ) : suche.art === 'gefunden' ? (
          <>
            <p className="text-lg">{name(suche.uic)}</p>
            <p className="text-sm text-sbb-metal dark:text-sbb-storm">
              {abstandText(suche.m)} entfernt · GPS auf etwa {Math.round(suche.genau)} m genau
            </p>
            {suche.m > WEIT_M && (
              <p className="mt-1 text-sm">Das ist recht weit weg. Stimmt der Start?</p>
            )}
          </>
        ) : suche.art === 'sucht' ? (
          <p className="text-lg text-sbb-metal dark:text-sbb-storm">Standort wird gesucht …</p>
        ) : suche.art === 'verweigert' ? (
          <p>{freigabeHilfe('ohne ihn findet Taktland den Start nicht')}</p>
        ) : suche.art === 'fehler' ? (
          <p>{suche.text}</p>
        ) : (
          <p className="text-lg text-sbb-metal dark:text-sbb-storm">…</p>
        )}
      </div>
      <div className="mt-1 flex gap-4">
        {suche.art !== 'sucht' && <button type="button" onClick={neu} className={knopf}>Neu suchen</button>}
      </div>
    </div>
  )
}

function FahrtListe({ titel, fahrten, text, favorit, starten, umschalten }: {
  titel: string
  fahrten: GemerkteFahrt[]
  text: (f: GemerkteFahrt) => string
  favorit: (f: GemerkteFahrt) => boolean
  starten: (f: GemerkteFahrt) => void
  umschalten: (f: GemerkteFahrt) => void
}) {
  return (
    <section>
      <h2 className="text-lg font-bold">{titel}</h2>
      <ul className="mt-2 kachelliste">
        {fahrten.map((f) => (
          <li key={`${f.von}-${f.nach}-${f.ueber}`}>
            {/* gemerkte Fahrten: nach links wischen und bestätigen nimmt sie aus der Liste (Michael, 2026-10-08) */}
            <Wischen frage={`Gemerkte Fahrt ${text(f)} löschen?`} loeschen={() => { if (favorit(f)) umschalten(f) }}>
            <div className="flex items-stretch">
            <button type="button" onClick={() => starten(f)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-3 text-left
                               hover:bg-sbb-milk dark:hover:bg-sbb-charcoal">
              <span className="min-w-0 truncate font-medium">{text(f)}</span>
              <span className="shrink-0 text-sm font-bold text-sbb-red">Starten</span>
            </button>
            <button type="button" onClick={() => umschalten(f)} aria-pressed={favorit(f)}
                    aria-label={favorit(f) ? 'Nicht mehr merken' : 'Fahrt merken'}
                    className="flex shrink-0 items-center border-l border-sbb-cloud px-3 hover:bg-sbb-milk
                               dark:border-sbb-iron dark:hover:bg-sbb-charcoal">
              <Stern voll={favorit(f)} />
            </button>
            </div>
            </Wischen>
          </li>
        ))}
      </ul>
    </section>
  )
}

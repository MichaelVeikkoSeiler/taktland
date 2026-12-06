import { useCallback, useEffect, useMemo, useState } from 'react'
import { partieMerken } from '../spielverlauf'
import { SpielVerlauf } from './SpielVerlauf'
import {
  auswahlLesen, auswahlMerken, duellstandLesen, duellstandMerken, type Duellstand,
} from '../fortschritt'
import { vergleichLaden } from '../daten'
import type { BahnhofIndex, Kategorie, Vergleichsdaten } from '../typen'
import { kantoneText } from '../kanton'
import { Ladefehler } from './Ladefehler'
import { Auswahl } from './Auswahl'
import { Klappe } from './Klappe'
import { antwortTon, reiterTon } from '../audio'

/**
 * Bahnhöfe, Linien oder Tunnel gegeneinander. Die Fragen entstehen hier aus
 * den Werten in vergleich.json, es wird nichts geschrieben und nichts geschätzt.
 *
 * Warum das geht, ohne gegen die Belegpflicht zu verstossen: Beide Werte
 * stammen unverändert aus den Faktendateien, und pipeline/build_vergleich.py
 * lässt nur Grössen zu, die für jeden Bahnhof erhoben sind. Wo bloss der
 * Datenbestand verglichen wird - etwa beim längsten erfassten Perron -, sagt
 * die Frage das ausdrücklich.
 */

/** Ein Kanton braucht genug Einträge, sonst findet sich kein faires Paar.
 *  Die Grenze ist dieselbe, die versuchen() ohnehin verlangt. */
const MINDESTENS = 8

/** Was gegeneinander antritt. Brücken nicht: Von ihnen ist nur die Zahl der
 *  Baueinheiten erfasst, und drei von vier haben genau eine. */
type Bereich = 'bahnhoefe' | 'linien' | 'tunnel'

const BEREICHE: Record<Bereich, { name: string; mehrzahlDativ: string }> = {
  bahnhoefe: { name: 'Bahnhöfe', mehrzahlDativ: 'Bahnhöfen' },
  linien: { name: 'Linien', mehrzahlDativ: 'Linien' },
  tunnel: { name: 'Tunnel', mehrzahlDativ: 'Tunneln' },
}

/**
 * Die Auswahl steht als ein Wort im Speicher, auch der Bestwert hängt daran:
 * «CH» und «ZH» für die Bahnhöfe (so hiess es schon vor den Bereichen, damit
 * bleiben alte Bestwerte gültig), «TUNNEL» und «TUNNEL:UR», «LINIEN».
 */
function zerlegen(auswahl: string): { bereich: Bereich; gebiet: string } {
  if (auswahl === 'LINIEN') return { bereich: 'linien', gebiet: 'CH' }
  if (auswahl === 'TUNNEL') return { bereich: 'tunnel', gebiet: 'CH' }
  if (auswahl.startsWith('TUNNEL:')) return { bereich: 'tunnel', gebiet: auswahl.slice(7) }
  return { bereich: 'bahnhoefe', gebiet: /^[A-Z]{2}$/.test(auswahl) ? auswahl : 'CH' }
}

function zusammensetzen(bereich: Bereich, gebiet: string) {
  if (bereich === 'linien') return 'LINIEN'
  if (bereich === 'tunnel') return gebiet === 'CH' ? 'TUNNEL' : `TUNNEL:${gebiet}`
  return gebiet
}

const KANTONSNAME: Record<string, string> = {
  AG: 'Aargau', AI: 'Appenzell Innerrhoden', AR: 'Appenzell Ausserrhoden',
  BE: 'Bern', BL: 'Basel-Landschaft', BS: 'Basel-Stadt', FR: 'Freiburg',
  GE: 'Genf', GL: 'Glarus', GR: 'Graubünden', JU: 'Jura', LU: 'Luzern',
  NE: 'Neuenburg', NW: 'Nidwalden', OW: 'Obwalden', SG: 'St. Gallen',
  SH: 'Schaffhausen', SO: 'Solothurn', SZ: 'Schwyz', TG: 'Thurgau',
  TI: 'Tessin', UR: 'Uri', VD: 'Waadt', VS: 'Wallis', ZG: 'Zug', ZH: 'Zürich',
}

/** Was gegeneinander antritt: ein Bahnhof, eine Linie oder ein Tunnel */
interface Gegenstand {
  schluessel: string
  name: string
  /** unter dem Namen: der Kanton beim Bahnhof, die Linie beim Tunnel, der
   *  Name bei der Linie */
  unterzeile: string | null
  /** Kantonskürzel für die Auswahl nach Kanton; leer bei den Linien */
  kantone: string[]
  /** Bemerkung der Quelle, etwa was eine Tunnellänge umfasst */
  bemerkung?: string | null
  werte: Record<string, number>
  /** wohin «Mehr dazu» führt: Bahnhofsseite oder Linie des Tunnels */
  link: string
  linkText: string
}

interface Runde {
  kategorie: Kategorie
  eintraege: Gegenstand[]
  richtig: number
}

/** Stand des Duells, solange die Seite offen ist. Wer über «Mehr dazu» auf
 *  eine Bahnhofsseite geht und zurückkommt, soll die Serie nicht verlieren. */
let zwischenstand: { auswahl: string; serie: number; runde: Runde | null;
                     gewaehlt: number | null } | null = null


function zufall<T>(liste: T[]): T {
  return liste[Math.floor(Math.random() * liste.length)]
}

function wertVon(b: Gegenstand, k: Kategorie) {
  return b.werte[k.id]
}

/** Reicht der Abstand, damit die Frage kein Münzwurf ist? */
function weitGenug(a: number, b: number, k: Kategorie) {
  const abstand = Math.abs(a - b)
  const anteil = abstand / Math.max(Math.abs(a), Math.abs(b), 1)
  return abstand >= k.min_abstand && anteil >= k.min_anteil
}

/** Gibt es in diesem Feld überhaupt ein faires Paar? Wenn der kleinste und
 *  der grösste Wert einer Kategorie nicht weit genug auseinanderliegen, dann
 *  keine zwei Werte dazwischen. */
function hatFairesPaar(feld: Gegenstand[], kategorien: Kategorie[]) {
  return kategorien.some((k) => {
    const werte = feld.map((g) => wertVon(g, k)).filter((v) => v != null)
    return werte.length >= MINDESTENS
      && weitGenug(Math.min(...werte), Math.max(...werte), k)
  })
}

/**
 * Sucht ein Feld für eine Kategorie. Mit wachsender Serie rücken die Werte
 * näher zusammen - aber nie näher als der Mindestabstand der Kategorie.
 *
 * Genau daran ist die erste Fassung gescheitert: Bei Serie 8 verlangte sie
 * Kandidaten, die höchstens 17 Prozent auseinanderliegen, während «Züge pro
 * Tag» mindestens 25 Prozent fordert. Die Bedingung widersprach sich selbst,
 * es gab kein Paar mehr, und das Spiel blieb beim Laden stehen. Wer eine
 * Serie von 8 schaffte, wurde also dafür bestraft.
 */
function versuchen(feldAlle: Gegenstand[], kategorie: Kategorie,
                   serie: number, engziehen: boolean, anzahl: number): Runde | null {
  const feld = feldAlle.filter((b) => wertVon(b, kategorie) != null)
  if (feld.length < MINDESTENS) return null

  const locker = 1 / (1 + Math.min(serie, 8) * 0.6)
  const enge = engziehen ? Math.max(kategorie.min_anteil * 1.6, locker) : 1

  for (let versuch = 0; versuch < 60; versuch++) {
    const erster = zufall(feld)
    const a = wertVon(erster, kategorie)
    const passend = feld.filter((b) => {
      if (b.schluessel === erster.schluessel) return false
      const v = wertVon(b, kategorie)
      if (!weitGenug(a, v, kategorie)) return false
      return Math.abs(a - v) <= Math.max(Math.abs(a), Math.abs(v)) * enge
    })
    if (passend.length < anzahl - 1) continue

    const gewaehlt = [erster]
    const rest = [...passend]
    while (gewaehlt.length < anzahl && rest.length) {
      const kandidat = rest.splice(Math.floor(Math.random() * rest.length), 1)[0]
      // auch untereinander müssen die Werte weit genug auseinanderliegen
      if (gewaehlt.every((g) => weitGenug(wertVon(g, kategorie),
                                          wertVon(kandidat, kategorie), kategorie))) {
        gewaehlt.push(kandidat)
      }
    }
    if (gewaehlt.length < anzahl) continue

    const gemischt = [...gewaehlt].sort(() => Math.random() - 0.5)
    const werte = gemischt.map((b) => wertVon(b, kategorie))
    // vorn liegt der höchste Wert, beim Jahr der ersten Inbetriebnahme der tiefste
    const bester = kategorie.richtung === 'tiefster' ? Math.min(...werte) : Math.max(...werte)
    return { kategorie, eintraege: gemischt, richtig: werte.indexOf(bester) }
  }
  return null
}

/**
 * Baut eine Runde. Ab einer Serie von 4 stehen manchmal vier zur Wahl. Geht
 * eine Kategorie nicht auf, kommt die nächste dran, dann wird ohne Verengung
 * gesucht und zuletzt mit zweien statt vieren. So bleibt das Spiel nie stehen.
 */
function rundeBauen(kategorien: Kategorie[], feld: Gegenstand[],
                    serie: number): Runde | null {
  const reihenfolge = [...kategorien].sort(() => Math.random() - 0.5)
  const anzahlen = serie >= 4 && Math.random() < 0.4 ? [4, 2] : [2]
  for (const anzahl of anzahlen) {
    for (const eng of [true, false]) {
      for (const kategorie of reihenfolge) {
        const runde = versuchen(feld, kategorie, serie, eng, anzahl)
        if (runde) return runde
      }
    }
  }
  return null
}

function zahl(n: number, k: Kategorie) {
  const text = k.format === 'jahr'
    ? String(n)
    : n.toLocaleString('de-CH', { maximumFractionDigits: 20 })
  const einheit = n === 1 && k.einheit_einzahl ? k.einheit_einzahl : k.einheit
  return einheit ? `${text} ${einheit}` : text
}

/** Setzt den Punkt nur, wenn nicht schon einer dasteht: «m ü. M.» endet selbst
 *  auf einen Punkt, sonst stünden zwei. */
function mitPunkt(text: string) {
  return text.endsWith('.') ? text : `${text}.`
}

export function Duell(_: { index: BahnhofIndex | null }) {
  const [daten, setDaten] = useState<Vergleichsdaten | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  const [auswahl, setAuswahl] = useState<string>(() => auswahlLesen())
  const gemerkt = zwischenstand?.auswahl === auswahl ? zwischenstand : null
  const [runde, setRunde] = useState<Runde | null>(gemerkt?.runde ?? null)
  const [gewaehlt, setGewaehlt] = useState<number | null>(gemerkt?.gewaehlt ?? null)
  const [serie, setSerie] = useState(gemerkt?.serie ?? 0)
  const [stand, setStand] = useState<Duellstand>(() => duellstandLesen())

  useEffect(() => { zwischenstand = { auswahl, serie, runde, gewaehlt } },
            [auswahl, serie, runde, gewaehlt])
  const { bereich, gebiet } = zerlegen(auswahl)

  const kategorien = useMemo((): Kategorie[] => {
    if (!daten) return []
    if (bereich === 'tunnel') return daten.tunnel_kategorien ?? []
    if (bereich === 'linien') return daten.linien_kategorien ?? []
    return daten.kategorien
  }, [daten, bereich])

  /** Alle Einträge des Bereichs, noch ohne Auswahl nach Kanton */
  const alle = useMemo((): Gegenstand[] => {
    if (!daten) return []
    if (bereich === 'tunnel') {
      return (daten.tunnel ?? []).map((t) => ({
        schluessel: t.id, name: t.name, unterzeile: `Linie ${t.linie}`,
        kantone: t.kantone ?? [], bemerkung: t.bemerkung, werte: t.werte,
        // id «Linie:Stelle»: der Tunnel in der Liste seiner Linie, hervorgehoben
        link: `#/linie/${t.linie}/tunnel?eintrag=${t.id.split(':')[1]}`,
        linkText: `${t.name} (Linie ${t.linie})`,
      }))
    }
    if (bereich === 'linien') {
      return (daten.linien ?? []).map((l) => ({
        schluessel: `L${l.linie}`, name: `Linie ${l.linie}`, unterzeile: l.name,
        kantone: [], werte: l.werte, link: `#/linie/${l.linie}`, linkText: `Linie ${l.linie}`,
      }))
    }
    return daten.bahnhoefe.map((b) => ({
      schluessel: String(b.uic), name: b.name,
      unterzeile: kantoneText(b),
      kantone: b.kanton ? [b.kanton, ...(b.kanton_auch ?? [])] : [], werte: b.werte,
      link: `#/bahnhof/${b.uic}`, linkText: b.name,
    }))
  }, [daten, bereich])

  const bereiche: Array<[Bereich, string]> = daten ? [
    ['bahnhoefe', 'Bahnhöfe'],
    ...((daten.linien?.length ?? 0) > 0 ? [['linien', 'Strecken'] as [Bereich, string]] : []),
    ...((daten.tunnel?.length ?? 0) > 0 ? [['tunnel', 'Tunnel'] as [Bereich, string]] : []),
  ] : []

  /** Die Kantone, in denen der Bereich genug Einträge für faire Paare hat.
   *  Eine Linie hat in den Daten keinen Kanton. */
  const kantone = useMemo(() => {
    if (bereich === 'linien') return []
    const je = new Map<string, Gegenstand[]>()
    for (const g of alle) {
      for (const k of g.kantone) {
        const liste = je.get(k) ?? []
        liste.push(g)
        je.set(k, liste)
      }
    }
    return [...je.entries()]
      .filter(([, liste]) => hatFairesPaar(liste, kategorien))
      .map(([k, liste]) => ({ kuerzel: k, name: KANTONSNAME[k] ?? k, anzahl: liste.length }))
      .sort((a, b) => a.name.localeCompare(b.name, 'de-CH'))
  }, [alle, bereich, kategorien])

  const feld = useMemo(
    () => (gebiet === 'CH' ? alle : alle.filter((g) => g.kantone.includes(gebiet))),
    [alle, gebiet],
  )

  // Eine gemerkte Kantonsauswahl, die es nicht mehr gibt, wird zur ganzen Schweiz
  useEffect(() => {
    if (daten && gebiet !== 'CH' && !kantone.some((k) => k.kuerzel === gebiet)) {
      auswahlWechseln(zusammensetzen(bereich, 'CH'))
    }
  }, [daten, bereich, gebiet, kantone])

  useEffect(() => {
    vergleichLaden().then(setDaten).catch((e: Error) => setFehler(e.message))
  }, [])

  const naechste = useCallback((mitSerie: number) => {
    if (!daten) return
    setGewaehlt(null)
    setRunde(rundeBauen(kategorien, feld, mitSerie))
  }, [daten, feld, kategorien])

  useEffect(() => { if (daten && !runde) naechste(0) }, [daten, runde, naechste])

  function auswahlWechseln(neu: string) {
    setAuswahl(neu)
    auswahlMerken(neu)
    setSerie(0)
    setGewaehlt(null)
    setRunde(null)   // der useEffect oben baut die erste Runde im neuen Feld
  }

  function waehlen(i: number) {
    if (gewaehlt !== null || !runde) return
    setGewaehlt(i)
    const richtig = i === runde.richtig
    const neueSerie = richtig ? serie + 1 : 0
    // ein neuer Bestwert klingt anders als ein einfaches «Richtig» (Michael, 2026-10-01)
    antwortTon(!richtig ? 'falsch' : neueSerie > (stand.rekorde[auswahl] ?? 0) ? 'bestwert' : 'richtig')
    setSerie(neueSerie)
    setVorher({ serie, rekord: stand.rekorde[auswahl] ?? 0 })
    // eine beendete Serie in die Historie (seit 2026-12-04), mit dem gewählten Bereich und Gebiet
    if (!richtig && serie > 0) partieMerken('duell', serie, null, `${BEREICHE[bereich].name}${gebiet === 'CH' ? '' : ` · ${gebiet}`}`)
    setStand(duellstandMerken(auswahl, richtig, richtig ? neueSerie : serie))
  }
  /** die Serie und der Bestwert vor dem letzten Tipp, für den Satz nach der Auflösung */
  const [vorher, setVorher] = useState<{ serie: number; rekord: number } | null>(null)

  const rekord = stand.rekorde[auswahl] ?? 0

  const quote = useMemo(
    () => (stand.gespielt ? Math.round((stand.richtig / stand.gespielt) * 100) : null),
    [stand],
  )

  if (fehler) return <Ladefehler className="px-4 py-8" was="Der Vergleich konnte nicht geladen werden." fehler={fehler} />
  if (!daten) return <p className="px-4 py-8 text-sbb-metal">Wird geladen …</p>

  const k = runde?.kategorie
  const aufgeloest = gewaehlt !== null
  const getroffen = runde !== null && gewaehlt === runde.richtig

  return (
    <div className="px-4 pb-4">
      <div className="mt-6 flex items-baseline justify-between border-b border-sbb-cloud
                      pb-3 dark:border-sbb-iron">
        <h1 className="text-2xl font-bold tracking-tight">Duell</h1>
        <p className="text-sm text-sbb-metal dark:text-sbb-storm">
          Serie <span className="font-bold tabular-nums text-sbb-black dark:text-sbb-white">{serie}</span>
          {rekord > 0 && <> · Bestwert {rekord}</>}
          {quote !== null && <> · {quote}% richtig</>}
        </p>
      </div>

      {/* die Regel in einem Satz (Michael, 2026-12-03: «Lassen wir es endlos aber die Methodik evtl klarer erklären. Aha ok ich muss mehr nacheinander
          richtig haben. Sollen User denken»; der Satz zum Taktfahrplan: «Vermerken dass die Bahn auch Endlos ist. Irgendeinen Kontext zur Bahn finden») */}
      <p className="mt-3 text-[15px] leading-snug">
        Wie viele schaffst du <b>hintereinander</b>? Jede richtige Antwort verlängert deine Serie, eine falsche beginnt sie von vorn.
        Je länger die Serie, desto knapper liegen die Zahlen. Ein Ende gibt es nicht, wie beim Taktfahrplan: Ist eine Serie vorbei, fährt gleich die
        nächste ab.
      </p>

      {/* Die Auswahl steht ausserhalb des Frageteils: Beim Wechsel wird die
          Runde kurz verworfen, und ein Feld, das dabei verschwindet, lässt
          sich nicht bedienen. */}
      {/* Bereich als Knöpfe und Gebiet als Liste wie bei «Geo» (Michael, 2026-12-06: Spiele einheitlich) */}
      <fieldset className="mt-5">
        <legend className="text-sm text-sbb-metal dark:text-sbb-storm">Bereich</legend>
        <div className="segmente mt-1.5 grid" style={{ gridTemplateColumns: `repeat(${bereiche.length}, minmax(0, 1fr))` }}>
          {bereiche.map(([w, t]) => (
            <button key={w} type="button" aria-pressed={bereich === w}
                    onClick={() => { if (bereich !== w) { reiterTon(); auswahlWechseln(zusammensetzen(w, 'CH')) } }}
                    className="segment whitespace-normal px-1 py-2 text-sm leading-tight">{t}</button>
          ))}
        </div>
      </fieldset>
      {bereich !== 'linien' && (
        <div className="mt-5">
          <span className="block text-sm text-sbb-metal dark:text-sbb-storm">Gebiet</span>
          <Auswahl
            titel="Gebiet" wert={gebiet}
            waehlen={(w) => { if (w !== gebiet) reiterTon(); auswahlWechseln(zusammensetzen(bereich, w)) }}
            optionen={[{ wert: 'CH', text: 'Ganze Schweiz' },
                       ...kantone.map((kt) => ({ wert: kt.kuerzel, text: `${kt.name} (${kt.anzahl})`, kurz: kt.name }))]}
            className="mt-1.5 w-full rounded-lg border border-sbb-cloud bg-white px-3 py-2.5 text-sbb-black
                       dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white"
          />
        </div>
      )}

      {/* «Zwei Bahnhöfe selbst wählen» seit 2026-11-28 weg (Michael: «Man soll nicht zwei Bahnhöfe selber wählen können») */}
      {runde && k ? (
        <>
          <p className="mt-6 text-sm text-sbb-metal dark:text-sbb-storm">
            {k.titel}
          </p>
          <p className="mt-1 text-lg font-medium">
            {runde.eintraege.length > 2 ? k.frage_mehrere : k.frage}
          </p>

          {/* die Duellierenden nebeneinander (Michael, 2026-12-01: «Beim Duell-Spiel sollen die beiden Duellierenden nebeneinander stehen») */}
          <ul className={`mt-4 grid gap-2 ${runde.eintraege.length === 2 ? 'grid-cols-2' : runde.eintraege.length === 3 ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}`}>
            {runde.eintraege.map((b, i) => {
              const istRichtig = i === runde.richtig
              const rahmen = !aufgeloest
                ? 'border-transparent bg-sbb-kachel dark:bg-sbb-charcoal hover:bg-sbb-silver dark:hover:bg-sbb-iron'
                : istRichtig
                  ? 'border-sbb-green bg-sbb-green-bg dark:bg-sbb-green/15'
                  : i === gewaehlt
                    ? 'border-sbb-red bg-white dark:bg-sbb-midnight'
                    : 'border-transparent bg-sbb-kachel dark:bg-sbb-charcoal opacity-60'
              return (
                <li key={b.schluessel}>
                  <button
                    type="button" onClick={() => waehlen(i)} disabled={aufgeloest}
                    className={`flex size-full min-h-24 flex-col justify-between gap-2 rounded-lg border px-4 py-4
                                text-left transition ${rahmen}`}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium [overflow-wrap:anywhere]">{b.name}</span>
                      {b.unterzeile && (
                        <span className="block text-sm text-sbb-metal dark:text-sbb-storm">
                          {b.unterzeile}
                        </span>
                      )}
                    </span>
                    {aufgeloest && (
                      <span className="tabular-nums">
                        <span className="block text-lg font-bold">{zahl(wertVon(b, k), k)}</span>
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          {aufgeloest && (
            <>
              <div className={`mt-4 border-l-2 px-3 py-2 text-sm ${
                getroffen
                  ? 'border-sbb-green bg-sbb-green-bg text-sbb-black dark:bg-sbb-green/15 dark:text-sbb-white'
                  : 'border-sbb-red bg-sbb-white text-sbb-black dark:bg-sbb-midnight dark:text-sbb-white'
              }`}>
                <p className="font-bold">
                  {getroffen
                    ? `Richtig · Serie ${serie}${vorher && serie > vorher.rekord && vorher.rekord > 0 ? ', neuer Bestwert!' : ''}`
                    : `Nicht ganz${vorher && vorher.serie > 0 ? ` · deine Serie endet bei ${vorher.serie}` : ''}`}
                </p>
                {/* «führt mit 304 Züge pro Tag» wäre falsch gebeugt, und die
                    Einheiten lassen sich nicht zuverlässig beugen. Der
                    Doppelpunkt umgeht das. */}
                <p className="mt-0.5">
                  {runde.eintraege[runde.richtig].name} liegt vorn:{' '}
                  {mitPunkt(zahl(wertVon(runde.eintraege[runde.richtig], k), k))}
                </p>
                {/* Was eine Tunnellänge umfasst, sagt manchmal nur die Bemerkung
                    («Länge der Oströhre», «4947m gehört Frankreich») */}
                {runde.eintraege.filter((b) => b.bemerkung).map((b) => (
                  <p key={b.schluessel} className="mt-1">
                    Die Quelle vermerkt zu {b.name}: «{b.bemerkung}»
                  </p>
                ))}
                {/* Bei art «erfasst» verlangt generator/validate_vergleich.py
                    einen hinweis, der das sagt. Darum hier keine zweite, fast
                    gleich lautende Zeile. */}
                {k.hinweis && <p className="mt-1">{k.hinweis}</p>}
                <p className="mt-1 text-xs text-sbb-metal dark:text-sbb-storm">
                  Quelle: {k.quelle}
                </p>
                <p className="mt-2">
                  Mehr dazu:{' '}
                  {runde.eintraege.map((b, i) => (
                    <span key={b.schluessel}>
                      {i > 0 && ' · '}
                      <a href={b.link} className="underline underline-offset-2 hover:text-sbb-red">
                        {b.linkText}
                      </a>
                    </span>
                  ))}
                </p>
              </div>

              {/* unten rechts (Michael, 2026-12-01: «Der Button «Nächste Frage» dann unten rechts») */}
              <div className="mt-4 flex justify-end">
                <button
                  type="button" onClick={() => naechste(serie)}
                  className="rounded-lg bg-sbb-red px-6 py-3 font-bold text-white hover:bg-sbb-red125"
                >
                  Nächste Frage
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <div className="mt-6">
          <p>
            {gebiet === 'CH'
              ? 'Zu dieser Runde liess sich kein faires Paar finden.'
              : `Im Kanton ${KANTONSNAME[gebiet] ?? gebiet} liessen sich keine `
                + `${BEREICHE[bereich].name} finden, die weit genug auseinanderliegen.`}
          </p>
          <button
            type="button"
            onClick={() => (gebiet === 'CH'
              ? naechste(0) : auswahlWechseln(zusammensetzen(bereich, 'CH')))}
            className="mt-4 rounded-lg bg-sbb-red px-4 py-3 font-bold text-white hover:bg-sbb-red125"
          >{gebiet === 'CH' ? 'Nochmals versuchen' : 'Ganze Schweiz spielen'}</button>
        </div>
      )}

      <Klappe className="mt-8">
      <p className="text-xs text-sbb-metal dark:text-sbb-storm">
        {fussnote(bereich, gebiet, feld.length)}{' '}
        Datenstand: {bereich === 'bahnhoefe' ? daten.datenstand
          : bereich === 'tunnel' ? daten.tunnel_datenstand ?? daten.datenstand
          : daten.linien_datenstand ?? daten.tunnel_datenstand ?? daten.datenstand}.
        {bereich !== 'linien' && kantone.length < 26
          && ` Kantone mit zu wenigen ${BEREICHE[bereich].mehrzahlDativ} für faire Paare fehlen `
             + 'in der Auswahl.'}
      </p>
      </Klappe>
      <SpielVerlauf spiel="duell" serie zugeklappt />
    </div>
  )
}

/** Wer mitspielt und woher die Werte stammen, unter dem Duell */
function fussnote(bereich: Bereich, gebiet: string, anzahl: number) {
  const kanton = KANTONSNAME[gebiet] ?? gebiet
  if (bereich === 'linien') {
    return `${anzahl} Linien der SBB mit eigener Seite in Taktland sind dabei; Linien anderer Bahnen fehlen. Die Werte sind in `
      + 'den offenen Daten gezählt. Eine Linie hat in den Daten keinen Kanton, darum gibt es '
      + 'sie nur für die ganze Schweiz.'
  }
  const wer = bereich === 'tunnel'
    ? (gebiet === 'CH' ? `Alle ${anzahl} Tunnel aus den offenen Daten sind dabei.`
      : `${anzahl} Tunnel im Kanton ${kanton}, nach der Kantonsangabe der Quelle.`)
    : (gebiet === 'CH' ? `${anzahl} Bahnhöfe sind dabei; Haltestellen ohne Fahrgastzahlen in den Daten fehlen.`
      : `${anzahl} Bahnhöfe im Kanton ${kanton}.`)
  return `${wer} Jeder Wert stammt unverändert aus den offenen Daten.`
}


/**
 * Fahrt-Bingo (Michael, 2026-11-29: «Bitte beides bauen. Wie bisher darf nur ich sie sehen. Bei Bingo … Man muss die Felder selber abhacken und
 * zwar während einem gewissen Zeitfenster»): beim Mitfahren und bei der Probefahrt eine Karte mit Feldern aus dem, was laut Daten auf dem Weg
 * vorne liegt (Tunnel, Brücken, Bahnübergänge, Bahnhöfe nach ihrer Endung, Seen und Sehenswertes links oder rechts). Ein Feld zählt nur, wenn man
 * es antippt, während der Zug dort ist oder höchstens FENSTER_S danach; ein Tipp daneben sperrt das Feld SPERRE_S lang. Wer eine Reihe voll hat,
 * hat Bingo. Taktland zeigt nicht, wann ein Feld offen ist: aufpassen ist das Spiel. Alles gewählt.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { antwortTon, knopfTon } from '../audio'
import type { FahrObjekt, Fahrweg } from '../fahrt'

/** so lange nach dem Ende eines Gegenstands zählt ein Tipp noch (gewählt) */
const FENSTER_S = 12
/** so viele Meter vor dem Anfang zählt ein Tipp schon (gewählt) */
const VOR_M = 80
/** so lange ist ein Feld nach einem Tipp daneben gesperrt (gewählt) */
const SPERRE_S = 10
/** Rest des Wegs für eine Karte 2 × 2 und 3 × 3, darüber 4 × 4 (gewählt) */
const KURZ_KM = 20, LANG_KM = 70
/** Endungen von Bahnhofsnamen, die zu einem Feld werden können (gewählt) */
const ENDUNGEN = ['wil', 'dorf', 'bach', 'berg', 'ingen', 'hausen', 'au', 'egg', 'stein', 'see']

interface Ereignis { id: string; arten: string[]; s0: number; s1: number }
interface Feld { art: string; text: string }

function artenVon(o: FahrObjekt, name: string): Array<[string, string]> {
  const a: Array<[string, string]> = []
  if (o.art === 'tunnel') {
    a.push(['tunnel', 'Tunnel'])
    if (o.sAus !== null && o.sAus - o.s >= 1000) a.push(['tunnel1km', 'Tunnel\nüber 1 km'])
  }
  if (o.art === 'bruecke') a.push(['bruecke', 'Brücke'])
  if (o.art === 'bahnuebergang') a.push(['bahnuebergang', 'Bahnübergang'])
  if (o.art === 'bahnhof') {
    const n = name.toLocaleLowerCase('de-CH').replace(/\s.*$/, '')
    for (const e of ENDUNGEN) if (n.endsWith(e) && n.length > e.length + 2) a.push([`bhf-${e}`, `Bahnhof\n«…${e}»`])
  }
  const sw = o.sehenswert
  if (sw) {
    if (sw.sorte === 'gipfel' && sw.seite) a.push([`gipfel-${sw.seite}`, `Gipfel ${sw.seite}`])
    if (sw.sorte === 'kgs') a.push(['kgs', 'Kulturgut'])
    if (sw.sorte === 'seilbahn') a.push(['seilbahn', 'Seilbahn'])
    if (sw.sorte === 'flaeche') a.push(['flaeche', 'Schutzgebiet'])
  }
  return a
}

function mischen<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

const LINIEN = (n: number) => {
  const l: number[][] = []
  for (let r = 0; r < n; r++) l.push(Array.from({ length: n }, (_, c) => r * n + c))
  for (let c = 0; c < n; c++) l.push(Array.from({ length: n }, (_, r) => r * n + c))
  l.push(Array.from({ length: n }, (_, i) => i * n + i), Array.from({ length: n }, (_, i) => i * n + n - 1 - i))
  return l
}

export function FahrtBingo({ fahrweg, sJetzt, name }: { fahrweg: Fahrweg; sJetzt: number | null; name: (o: FahrObjekt) => string }) {
  const [an, setAn] = useState(false)
  // alle Ereignisse des Wegs mit ihren Arten
  const ereignisse = useMemo<Ereignis[]>(() => {
    const e: Ereignis[] = []
    for (const o of fahrweg.objekte) {
      const arten = artenVon(o, name(o))
      if (arten.length) e.push({ id: o.kennung + '@' + o.s, arten: arten.map((x) => x[0]), s0: o.s, s1: o.sAus ?? o.s })
    }
    for (const u of fahrweg.seeUfer ?? []) e.push({ id: `see@${u.s0}`, arten: [`see-${u.seite}`], s0: u.s0, s1: u.s1 })
    return e
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fahrweg])
  const texte = useMemo(() => {
    const t = new Map<string, string>([['see-links', 'See links'], ['see-rechts', 'See rechts']])
    for (const o of fahrweg.objekte) for (const [k, v] of artenVon(o, name(o))) t.set(k, v)
    return t
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fahrweg])

  const [karte, setKarte] = useState<{ felder: Feld[]; n: number } | null>(null)
  const [erledigt, setErledigt] = useState<boolean[]>([])
  const [gesperrt, setGesperrt] = useState<number[]>([])
  const [verbraucht, setVerbraucht] = useState<Set<string>>(new Set())
  const [fehler, setFehler] = useState(0)
  const [bingos, setBingos] = useState(0)
  const [blitz, setBlitz] = useState<{ i: number; gut: boolean } | null>(null)
  const [jetzt, setJetzt] = useState(Date.now())
  // je Ereignis: wann der Zug am Ende vorbei war (für das Fenster danach)
  const vorbei = useRef(new Map<string, number>())

  useEffect(() => {
    if (!an) return
    const id = window.setInterval(() => setJetzt(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [an])
  useEffect(() => {
    if (sJetzt === null) return
    for (const e of ereignisse) if (sJetzt > e.s1 && !vorbei.current.has(e.id)) vorbei.current.set(e.id, Date.now())
  }, [sJetzt, ereignisse])

  /**
   * Die Grösse der Karte nach dem Rest des Wegs (Michael, 2026-11-29: «Je nach Länge, Dauer und oder Komplexität kann es mehr oder weniger
   * Kontaktpunkte haben»): unter KURZ_KM 2 × 2, unter LANG_KM 3 × 3, sonst 4 × 4, und nur so gross, wie es Felder gibt; je Art höchstens
   * so oft, wie sie vorne vorkommt, und höchstens dreimal (gewählt)
   */
  const neueKarte = () => {
    const ab = (sJetzt ?? 0) + 200
    const zahl = new Map<string, number>()
    for (const e of ereignisse) if (e.s0 > ab) for (const a of e.arten) zahl.set(a, (zahl.get(a) ?? 0) + 1)
    const restKm = (Math.max(0, ...ereignisse.map((e) => e.s1)) - ab) / 1000
    const arten = mischen([...zahl.keys()])
    const felder: string[] = []
    for (let mal = 1; mal <= 3; mal++) for (const a of arten) if ((zahl.get(a) ?? 0) >= mal) felder.push(a)
    const gewuenscht = restKm < KURZ_KM ? 2 : restKm < LANG_KM ? 3 : 4
    let n = gewuenscht
    while (n >= 2 && felder.length < n * n) n--
    if (n < 2) { setKarte({ felder: [], n: 0 }); return }
    const f = mischen(felder.slice(0, n * n)).map((a) => ({ art: a, text: texte.get(a) ?? a }))
    setKarte({ felder: f, n }); setErledigt(f.map(() => false)); setGesperrt(f.map(() => 0)); setVerbraucht(new Set()); setFehler(0); setBingos(0)
  }

  const offen = (e: Ereignis) => sJetzt !== null && sJetzt >= e.s0 - VOR_M
    && (sJetzt <= e.s1 || (vorbei.current.get(e.id) ?? Infinity) + FENSTER_S * 1000 >= jetzt)

  const tippen = (i: number) => {
    if (!karte || erledigt[i] || gesperrt[i] > Date.now()) return
    const art = karte.felder[i].art
    const e = ereignisse.find((x) => x.arten.includes(art) && !verbraucht.has(`${x.id}:${art}`) && offen(x))
    if (!e) {
      antwortTon('falsch'); setFehler(fehler + 1)
      const g = [...gesperrt]; g[i] = Date.now() + SPERRE_S * 1000; setGesperrt(g)
      setBlitz({ i, gut: false }); window.setTimeout(() => setBlitz(null), 600)
      return
    }
    knopfTon(true)
    const neu = [...erledigt]; neu[i] = true; setErledigt(neu)
    setVerbraucht(new Set([...verbraucht, `${e.id}:${art}`]))
    setBlitz({ i, gut: true }); window.setTimeout(() => setBlitz(null), 600)
    const volle = LINIEN(karte.n).filter((l) => l.every((k) => neu[k])).length
    if (volle > bingos) { setBingos(volle); window.setTimeout(() => antwortTon('bestwert'), 250) }
  }

  // ein Feld ist verpasst, wenn vorne nicht mehr genug davon kommt
  const verpasst = (i: number) => {
    if (!karte || erledigt[i] || sJetzt === null) return false
    const art = karte.felder[i].art
    const noch = ereignisse.filter((e) => e.arten.includes(art) && !verbraucht.has(`${e.id}:${art}`) && (e.s1 >= sJetzt || offen(e))).length
    const gleiche = karte.felder.filter((f, k) => f.art === art && !erledigt[k]).length
    const vorMir = karte.felder.slice(0, i).filter((f, k) => f.art === art && !erledigt[k]).length
    return noch < gleiche && vorMir >= noch
  }

  if (!an) {
    return (
      <button type="button" onClick={() => { setAn(true); if (!karte) neueKarte() }}
              className="mt-3 w-full rounded-lg border border-sbb-cloud px-4 py-2 font-medium dark:border-sbb-iron">Fahrt-Bingo spielen</button>
    )
  }
  const alle = karte && karte.n > 0 && erledigt.every(Boolean)
  return (
    <section className="mt-3 rounded-lg bg-sbb-milk p-3 dark:bg-sbb-charcoal" aria-label="Fahrt-Bingo">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">Fahrt-Bingo{bingos > 0 && <span className="ml-2 rounded bg-sbb-red px-1.5 py-0.5 text-sm text-white">{alle ? 'Volle Karte!' : bingos > 1 ? `${bingos} × Bingo` : 'Bingo!'}</span>}</p>
        <div className="flex gap-2 text-sm">
          <button type="button" onClick={neueKarte} className="underline underline-offset-2">Neue Karte</button>
          <button type="button" onClick={() => setAn(false)} className="underline underline-offset-2">Zuklappen</button>
        </div>
      </div>
      {karte && karte.n === 0 && <p className="mt-2 text-sm">Auf dem Rest dieses Wegs liegt zu wenig für eine Karte.</p>}
      {karte && karte.n > 0 && (
        <>
          <div className={`mt-2 grid gap-1.5 ${karte.n === 4 ? 'grid-cols-4' : karte.n === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {karte.felder.map((f, i) => {
              const zu = gesperrt[i] > jetzt, weg = verpasst(i)
              return (
                <button key={i} type="button" onClick={() => tippen(i)} disabled={erledigt[i] || weg}
                        className={`relative flex min-h-16 items-center justify-center whitespace-pre-line rounded-lg px-1 text-center ${karte.n === 4 ? 'text-[11px]' : 'text-[13px]'} font-bold leading-tight transition-colors
                          ${erledigt[i] ? 'bg-[#2e7d32] text-white' : weg ? 'bg-sbb-cloud text-sbb-metal line-through dark:bg-sbb-iron' : zu ? 'bg-sbb-cloud text-sbb-metal dark:bg-sbb-iron' : 'bg-white dark:bg-sbb-midnight'}
                          ${blitz?.i === i ? (blitz.gut ? 'scale-105' : 'animate-pulse ring-2 ring-sbb-red') : ''}`}>
                  {erledigt[i] && <span aria-hidden="true" className="absolute right-1 top-0.5 text-xs">✓</span>}
                  {f.text}
                  {zu && !erledigt[i] && <span className="absolute bottom-0.5 text-[10px] font-normal">gesperrt</span>}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-sbb-metal dark:text-sbb-storm">
            Tippe ein Feld, wenn der Zug dort ist: beim Durchfahren und bis {FENSTER_S} Sekunden danach. Ein Tipp zur falschen Zeit sperrt das
            Feld {SPERRE_S} Sekunden.{fehler > 0 ? ` Daneben: ${fehler}.` : ''} Die Felder kommen aus den Daten zum Weg; ob man es vom Zug aus sieht, sagen sie nicht.
          </p>
        </>
      )}
    </section>
  )
}

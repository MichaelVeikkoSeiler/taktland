/**
 * «Zug-Memory» für Kinder von 4 bis 8 Jahren (Michael, 2026-12-04: «Für Familien, die im Zug umherreisen … etwas für Kinder zwischen 4 und 8 Jahren»,
 * dann «Zug Memory»): Kartenpaare mit den Loks und Wagen aus Michaels Seitenansichten (assets/gleisbau/zug/seite_*.webp). Ohne Lesen spielbar, kein
 * Verlieren, keine Zeit, keine Punkte; ein falsches Paar dreht sich einfach wieder um. Funktioniert ohne Empfang, keine Links hinaus. Alles gewählt.
 */
import { useEffect, useRef, useState } from 'react'
import { antwortTon } from '../audio'
import { konfettiWerfen } from './Bilderpuzzle'
import { Zurueck } from './Zurueck'

const BILDER = import.meta.glob<string>('../assets/gleisbau/zug/seite_*.webp', { eager: true, import: 'default' })
/** die Motive: jede Lok und jeder Wagen einmal, Güterwagen beladen, mit dem Namen fürs Vorlesen */
const MOTIVE: Array<[string, string]> = [
  ['lok_adler', 'Schnellzuglok'], ['lok_libelle', 'rote Lok'], ['lok_steinbock', 'grüne Lok'], ['lok_baer', 'braune Diesellok'],
  ['lok_murmeli', 'gelbe Rangierlok'], ['wagen_person', 'Personenwagen'], ['wagen_steuer', 'Steuerwagen'], ['wagen_rungen_beladen', 'Holzwagen'],
  ['wagen_schuett_beladen', 'Kieswagen'], ['wagen_kessel', 'schwarzer Tankwagen'], ['wagen_milch', 'Milchwagen'], ['wagen_container_beladen', 'Containerwagen'],
  ['wagen_auto_beladen', 'Autowagen'], ['wagen_gedeckt', 'Güterwagen'],
].filter(([n]) => BILDER[`../assets/gleisbau/zug/seite_${n}.webp`]) as Array<[string, string]>

/** drei Grössen, als Zahl der Paare (gewählt): klein für die Jüngsten */
const GROESSEN = [3, 6, 8]
/** so lange bleibt ein falsches Paar offen (gewählt) */
const FALSCH_MS = 1100

interface Karte { id: number; motiv: number; offen: boolean; gefunden: boolean }

function mischen<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
function legen(paare: number): Karte[] {
  const motive = mischen(MOTIVE.map((_, i) => i)).slice(0, paare)
  return mischen(motive.flatMap((m) => [m, m])).map((motiv, id) => ({ id, motiv, offen: false, gefunden: false }))
}

export default function ZugMemory() {
  const [paare, setPaare] = useState<number | null>(null)
  const [karten, setKarten] = useState<Karte[]>([])
  const [sperre, setSperre] = useState(false)
  const konfetti = useRef<HTMLCanvasElement | null>(null)
  const lob = useRef<HTMLDivElement | null>(null)
  const fertig = karten.length > 0 && karten.every((k) => k.gefunden)

  useEffect(() => {
    if (!fertig) return
    const t = window.setTimeout(() => {
      antwortTon('bestwert')
      if (konfetti.current) konfettiWerfen(konfetti.current)
      // das Lob ins Bild, auch wenn die Karten den Bildschirm füllen
      lob.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, 350)
    return () => window.clearTimeout(t)
  }, [fertig])

  const starten = (n: number) => { setPaare(n); setKarten(legen(n)); setSperre(false) }
  const tippen = (k: Karte) => {
    if (sperre || k.offen || k.gefunden) return
    const offen = karten.filter((x) => x.offen && !x.gefunden)
    const neu = karten.map((x) => (x.id === k.id ? { ...x, offen: true } : x))
    setKarten(neu)
    if (offen.length !== 1) return
    const a = offen[0]
    if (a.motiv === k.motiv) {
      antwortTon('richtig')
      window.setTimeout(() => setKarten((ks) => ks.map((x) => (x.motiv === k.motiv ? { ...x, gefunden: true } : x))), 300)
    } else {
      setSperre(true)
      window.setTimeout(() => { setKarten((ks) => ks.map((x) => (x.gefunden ? x : { ...x, offen: false }))); setSperre(false) }, FALSCH_MS)
    }
  }

  // Spalten: auf dem Handy 3 bei 6 Karten, sonst 4; breiter mehr
  const spalten = paare === 3 ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'
  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Zug-Memory</h1>
      {paare === null ? (
        <>
          <p className="mt-1 leading-relaxed">Finde zwei gleiche Züge. Tippe zwei Karten an. Sind sie gleich, bleiben sie offen.</p>
          <p className="mt-4 font-bold">Wie viele Karten?</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {GROESSEN.filter((n) => n <= MOTIVE.length).map((n) => (
              <button key={n} type="button" onClick={() => starten(n)} aria-label={`${n * 2} Karten`}
                      className="kachel kachel-link flex min-w-24 flex-col items-center gap-2 px-5 py-4">
                <span className="grid grid-cols-4 gap-1" aria-hidden="true">
                  {Array.from({ length: n * 2 }, (_, i) => <span key={i} className="block h-4 w-3 rounded-sm bg-sbb-red" />)}
                </span>
                <span className="text-2xl font-bold">{n * 2}</span>
              </button>
            ))}
          </div>
          <p className="mt-6 text-sm text-sbb-metal dark:text-sbb-storm">Für Kinder ab 4 Jahren. Ohne Punkte, ohne Zeit. Die Loks und Wagen sind erfunden.</p>
        </>
      ) : (
        <>
          <div className={`relative mt-4 grid gap-2 sm:gap-3 ${spalten}`}>
            {karten.map((k) => {
              const zu = !k.offen && !k.gefunden
              const [name, wort] = MOTIVE[k.motiv]
              return (
                <button key={k.id} type="button" onClick={() => tippen(k)} aria-label={zu ? 'Verdeckte Karte' : wort}
                        className="aspect-[4/3] [perspective:600px]">
                  <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${zu ? '' : '[transform:rotateY(180deg)]'}`}>
                    {/* Rückseite: Karmin mit der Bildmarke */}
                    <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-sbb-red shadow [backface-visibility:hidden]">
                      <img src="./logo.svg" alt="" className="size-1/3 opacity-90" />
                    </span>
                    {/* Vorderseite: das Fahrzeug auf einem Gleis */}
                    <span className={`absolute inset-0 flex flex-col justify-end rounded-xl bg-white p-2 shadow [backface-visibility:hidden] [transform:rotateY(180deg)]
                                      ${k.gefunden ? 'ring-4 ring-[#3f9f58]' : ''}`}>
                      <img src={BILDER[`../assets/gleisbau/zug/seite_${name}.webp`]} alt="" className="mx-auto max-h-[70%] w-full object-contain object-bottom" />
                      <span className="mt-0.5 block h-1 rounded bg-sbb-metal" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              )
            })}
            <canvas ref={konfetti} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />
          </div>
          {fertig ? (
            <div ref={lob} className="mt-6 text-center" aria-live="polite">
              <p className="text-3xl font-bold">Super gemacht!</p>
              <div className="mt-4 flex justify-center gap-3">
                <button type="button" onClick={() => starten(paare)} aria-label="Nochmals spielen"
                        className="flex size-16 items-center justify-center rounded-full bg-sbb-red text-3xl font-bold text-white">↻</button>
                <button type="button" onClick={() => setPaare(null)} aria-label="Andere Grösse"
                        className="flex size-16 items-center justify-center rounded-full border border-sbb-cloud bg-white text-xl dark:border-sbb-iron dark:bg-sbb-midnight">▦</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setPaare(null)} className="mt-6 text-sm text-sbb-metal underline underline-offset-2 dark:text-sbb-storm">Andere Grösse</button>
          )}
        </>
      )}
    </div>
  )
}

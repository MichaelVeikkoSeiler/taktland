/**
 * «Zug-Memory» für Kinder von 4 bis 8 Jahren (Michael, 2026-12-04: «Für Familien, die im Zug umherreisen … etwas für Kinder zwischen 4 und 8 Jahren»,
 * dann «Zug Memory»): Kartenpaare mit den Loks und Wagen aus Michaels Seitenansichten (assets/gleisbau/zug/seite_*.webp). Ohne Lesen spielbar, kein
 * Verlieren, keine Zeit, keine Punkte; ein falsches Paar dreht sich einfach wieder um. Funktioniert ohne Empfang, keine Links hinaus. Alles gewählt.
 */
import { useEffect, useRef, useState } from 'react'
import { antwortTon } from '../audio'
import { konfettiWerfen } from './Bilderpuzzle'
import { Zurueck } from './Zurueck'
import { BILDER } from '../bilderpuzzle'

const SEITE = import.meta.glob<string>('../assets/gleisbau/zug/seite_*.webp', { eager: true, import: 'default' })
const OBEN = import.meta.glob<string>('../assets/gleisbau/zug/{lok,wagen}_*.webp', { eager: true, import: 'default' })
/** ein Motiv: das Bild, das Wort fürs Vorlesen und ob es die Karte füllt (Stimmungsbild) oder auf einem Gleis steht (Fahrzeug) */
interface Motiv { url: string; wort: string; voll: boolean }
const WORT: Record<string, string> = {
  lok_adler: 'Schnellzuglok', lok_libelle: 'rote Lok', lok_steinbock: 'grüne Lok', lok_baer: 'braune Diesellok', lok_murmeli: 'gelbe Rangierlok',
  wagen_person: 'Personenwagen', wagen_steuer: 'Steuerwagen', wagen_rungen: 'Holzwagen', wagen_schuett: 'Kieswagen', wagen_kessel: 'schwarzer Tankwagen',
  wagen_milch: 'Milchwagen', wagen_container: 'Containerwagen', wagen_auto: 'Autowagen', wagen_gedeckt: 'Güterwagen',
}
const wortVon = (name: string) => {
  const grund = name.replace(/_(leer|beladen)(_\d)?$/, '')
  return `${WORT[grund] ?? 'Wagen'}${name.includes('_leer') ? ', leer' : ''}`
}
/**
 * Rollmaterial: alle Loks und Wagen von der Seite und von oben (seit 2026-12-04 beide, sonst reichten sie nicht für 32 Paare; Michael: «es soll aber noch die
 * Möglichkeit von 24 und 32 Paare geben»)
 */
const ROLLMATERIAL: Motiv[] = [
  ...Object.entries(SEITE).map(([p, url]) => ({ url, wort: `${wortVon(p.replace(/^.*seite_/, '').replace('.webp', ''))} von der Seite`, voll: false })),
  ...Object.entries(OBEN).map(([p, url]) => ({ url, wort: `${wortVon(p.replace(/^.*\//, '').replace('.webp', ''))} von oben`, voll: false })),
]
/** Stimmungsbilder: Michaels Illustrationen wie im Bilderpuzzle (Auftaktbilder hell und dunkel, Bilder nur fürs Puzzle) */
const STIMMUNG: Motiv[] = BILDER.map((b) => ({ url: b.url, wort: b.titel, voll: true }))
const SAMMLUNGEN = { roll: ROLLMATERIAL, stimmung: STIMMUNG }
type Sammlung = keyof typeof SAMMLUNGEN

/** fünf Grössen, als Zahl der Paare (gewählt): klein für die Jüngsten, 24 und 32 seit 2026-12-04 */
const GROESSEN = [3, 6, 8, 24, 32]
/** so lange bleibt ein falsches Paar offen (gewählt) */
const FALSCH_MS = 1100

interface Karte { id: number; motiv: number; offen: boolean; gefunden: boolean }

function mischen<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
function legen(paare: number, l: Motiv[]): Karte[] {
  const motive = mischen(l.map((_, i) => i)).slice(0, paare)
  return mischen(motive.flatMap((m) => [m, m])).map((motiv, id) => ({ id, motiv, offen: false, gefunden: false }))
}

export default function ZugMemory() {
  const [paare, setPaare] = useState<number | null>(null)
  // nach der Menge die Art der Bilder (Michael, 2026-12-04: «Nach der Wahl der Menge soll man wählen ob man Rollmaterial oder Stimmungsbilder haben möchte»)
  const [sammlung, setSammlung] = useState<Sammlung | null>(null)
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

  const starten = (n: number, sm: Sammlung) => { setPaare(n); setSammlung(sm); setKarten(legen(n, SAMMLUNGEN[sm])); setSperre(false) }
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
  const spalten = paare === 3 ? 'grid-cols-3' : paare === 32 ? 'grid-cols-8' : paare === 24 ? 'grid-cols-6 sm:grid-cols-8' : 'grid-cols-3 sm:grid-cols-4'
  const klein = (paare ?? 0) > 8
  const motive = sammlung ? SAMMLUNGEN[sammlung] : ROLLMATERIAL
  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Memory</h1>
      {paare === null ? (
        <>
          <p className="mt-1 leading-relaxed">Finde zwei gleiche Bilder. Tippe zwei Karten an. Sind sie gleich, bleiben sie offen.</p>
          <p className="mt-4 font-bold">Wie viele Karten?</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {GROESSEN.map((n) => (
              <button key={n} type="button" onClick={() => { setPaare(n); setSammlung(null); setKarten([]) }} aria-label={`${n * 2} Karten`}
                      className="kachel kachel-link flex min-w-24 flex-col items-center gap-2 px-5 py-4">
                <span className={`grid gap-0.5 ${n > 8 ? 'grid-cols-8' : 'grid-cols-4 gap-1'}`} aria-hidden="true">
                  {Array.from({ length: n * 2 }, (_, i) => <span key={i} className={`block rounded-sm bg-sbb-red ${n > 8 ? 'h-2 w-1.5' : 'h-4 w-3'}`} />)}
                </span>
                <span className="text-2xl font-bold">{n * 2}</span>
              </button>
            ))}
          </div>
          <p className="mt-6 text-sm text-sbb-metal dark:text-sbb-storm">Ab 4 Jahren. Ohne Punkte, ohne Zeit. Die Loks und Wagen sind erfunden.</p>
        </>
      ) : !karten.length ? (
        <>
          <p className="mt-1 leading-relaxed">{paare * 2} Karten. Welche Bilder?</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-xl">
            {([['roll', 'Rollmaterial', SEITE['../assets/gleisbau/zug/seite_lok_libelle.webp'], false], ['stimmung', 'Stimmungsbilder', STIMMUNG[0]?.url, true]] as const).map(([k, t, url, voll]) => (
              <button key={k} type="button" onClick={() => starten(paare, k)} className="kachel kachel-link flex flex-col overflow-hidden text-left">
                <span className={`flex aspect-[4/3] w-full items-end ${voll ? '' : 'bg-white p-3'}`}>
                  {url && <img src={url} alt="" className={voll ? 'size-full object-cover' : 'w-full object-contain'} />}
                </span>
                <span className="px-3 py-2 font-bold">{t}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPaare(null)} className="mt-6 text-sm text-sbb-metal underline underline-offset-2 dark:text-sbb-storm">Andere Grösse</button>
        </>
      ) : (
        <>
          <div className={`relative mt-4 grid ${klein ? 'gap-1 sm:gap-2' : 'gap-2 sm:gap-3'} ${spalten}`}>
            {karten.map((k) => {
              const zu = !k.offen && !k.gefunden
              const { url, wort, voll } = motive[k.motiv]
              return (
                <button key={k.id} type="button" onClick={() => tippen(k)} aria-label={zu ? 'Verdeckte Karte' : wort}
                        className="aspect-[4/3] [perspective:600px]">
                  <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${zu ? '' : '[transform:rotateY(180deg)]'}`}>
                    {/* Rückseite: Karmin mit der Bildmarke */}
                    <span className={`absolute inset-0 flex items-center justify-center bg-sbb-red shadow [backface-visibility:hidden] ${klein ? 'rounded-md' : 'rounded-xl'}`}>
                      <img src="./logo.svg" alt="" className="size-1/3 opacity-90" />
                    </span>
                    {/* Vorderseite: das Fahrzeug auf einem Gleis, ein Stimmungsbild über die ganze Karte */}
                    <span className={`absolute inset-0 flex flex-col justify-end overflow-hidden bg-white shadow [backface-visibility:hidden] [transform:rotateY(180deg)]
                                      ${klein ? 'rounded-md' : 'rounded-xl'} ${voll ? '' : klein ? 'p-1' : 'p-2'} ${k.gefunden ? `${klein ? 'ring-2' : 'ring-4'} ring-[#3f9f58]` : ''}`}>
                      {voll ? <img src={url} alt="" className="size-full object-cover" /> : <>
                        <img src={url} alt="" className="mx-auto max-h-[70%] w-full object-contain object-bottom" />
                        <span className="mt-0.5 block h-1 rounded bg-sbb-metal" aria-hidden="true" />
                      </>}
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
                <button type="button" onClick={() => starten(paare, sammlung ?? 'roll')} aria-label="Nochmals spielen"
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

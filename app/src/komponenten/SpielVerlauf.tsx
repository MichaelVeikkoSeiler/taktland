/**
 * «Deine Partien» für die Spiele mit Punkten, wie «Deine Tagesfahrten» (komponenten/TagesfahrtVerlauf.tsx; Michael, 2026-12-04: «Mir gefällt die
 * Historie bei der Tagesfahrt. Bitte bei den anderen Spielen auch einbauen»). Aus src/spielverlauf.ts, nur auf dem Gerät.
 * Sind die Höchstpunkte nicht bei allen Partien gleich (Geo, Bahnhofsuche: Zahl der Fragen wählbar), zählt der Anteil in Prozent.
 */
import { useEffect, useState } from 'react'
import { type Partie, partienLesen, type SpielId, VERLAUF_GEAENDERT } from '../spielverlauf'

/** so viele Partien zeigt das Bild (gewählt) */
const BILD_PARTIEN = 30
/** so viele Partien bilden den Schnitt für «besser oder schlechter» (gewählt) */
const SCHNITT = 7

const schnitt = (z: number[]) => Math.round(z.reduce((a, b) => a + b, 0) / z.length)
const datum = (t: string) => new Date(t).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** die Partien dieses Spiels, neu gelesen, sobald eine dazukommt */
export function usePartien(spiel: SpielId): Partie[] {
  const [l, setL] = useState(() => partienLesen(spiel))
  useEffect(() => {
    const neu = () => setL(partienLesen(spiel))
    window.addEventListener(VERLAUF_GEAENDERT, neu)
    return () => window.removeEventListener(VERLAUF_GEAENDERT, neu)
  }, [spiel])
  return l
}

/**
 * serie: beim Duell zählt die Länge der Serie, nicht Punkte; zugeklappt: als Klappe «Deine bisherigen Partien» (vor dem Spiel),
 * sonst offen mit Titel (am Ende einer Partie)
 */
export function SpielVerlauf({ spiel, serie = false, zugeklappt = false }: { spiel: SpielId; serie?: boolean; zugeklappt?: boolean }) {
  const partien = usePartien(spiel)
  if (!partien.length) return null
  const hs = new Set(partien.map((x) => x.h))
  const prozent = !serie && hs.size > 1
  const wert = (x: Partie) => (prozent && x.h ? Math.round((100 * x.p) / x.h) : x.p)
  const einheit = serie ? '' : prozent ? ' %' : ''
  const werte = partien.map(wert)
  const hoch = Math.max(...werte), tief = Math.min(...werte)
  const hochP = partien[werte.lastIndexOf(hoch)], tiefP = partien[werte.lastIndexOf(tief)]
  const neu = werte.slice(-SCHNITT), alt = werte.slice(-2 * SCHNITT, -SCHNITT)
  const trend = alt.length >= 2 && neu.length >= 2 ? schnitt(neu) - schnitt(alt) : null
  const wort = serie ? ['Serien', 'Längste', 'Kürzeste'] : ['Partien', 'Höchste', 'Tiefste']
  const kachel = 'rounded-lg bg-sbb-milk p-3 dark:bg-sbb-charcoal'
  const klein = 'text-sm text-sbb-metal dark:text-sbb-storm'

  const inhalt = (
    <>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className={kachel}><p className={klein}>Gespielt</p><p className="text-2xl font-bold">{partien.length}</p><p className={klein}>{wort[0]}</p></div>
        <div className={kachel}><p className={klein}>{wort[1]}</p><p className="text-2xl font-bold">{hoch}{einheit}</p><p className={klein}>am {datum(hochP.t)}</p></div>
        <div className={kachel}><p className={klein}>{wort[2]}</p><p className="text-2xl font-bold">{tief}{einheit}</p><p className={klein}>am {datum(tiefP.t)}</p></div>
        <div className={kachel}>
          <p className={klein}>Schnitt letzte {neu.length}</p>
          <p className="text-2xl font-bold">{schnitt(neu)}{einheit}</p>
          <p className={klein}>
            {trend === null ? `Vergleich ab mehr ${wort[0]}`
              : trend > 0 ? <span className="font-medium text-[#3f9f58]">▲ {trend}{einheit} besser als davor</span>
              : trend < 0 ? <span className="font-medium text-sbb-red">▼ {-trend}{einheit} schlechter als davor</span>
              : 'gleich wie davor'}
          </p>
        </div>
      </div>
      <h3 className="mt-6 font-bold">Die letzten {Math.min(BILD_PARTIEN, partien.length)} {wort[0]}</h3>
      <Balken werte={werte.slice(-BILD_PARTIEN)} hoch={hoch} oben={prozent ? 100 : serie ? Math.max(5, hoch) : Math.max(...partien.map((x) => x.h ?? x.p), hoch)} />
      <details className="klapp mt-4">
        <summary className="inline-flex min-h-8 cursor-pointer items-center underline underline-offset-2">Alle {wort[0]}</summary>
        <ol className="mt-2 divide-y divide-sbb-cloud dark:divide-sbb-iron">
          {[...partien].reverse().map((x) => (
            <li key={x.t} className="flex gap-3 py-1.5 text-sm">
              <span className="flex-none tabular-nums">{datum(x.t)}</span>
              <span className="min-w-0 flex-1 truncate text-sbb-metal dark:text-sbb-storm">{x.i ?? ''}</span>
              <span className="flex-none text-right font-bold tabular-nums">{x.p}{x.h ? <span className="font-normal text-sbb-metal dark:text-sbb-storm"> / {x.h}</span> : ''}</span>
            </li>
          ))}
        </ol>
      </details>
      <p className={`mt-3 ${klein}`}>
        Nur auf diesem Gerät gespeichert, nicht gesendet und mit niemandem verglichen.{prozent ? ' Weil die möglichen Punkte je nach Einstellung verschieden sind, zählt der Anteil daran.' : ''}
        {serie ? ' Gezählt werden beendete Serien.' : ''}
      </p>
    </>
  )
  if (zugeklappt) {
    return (
      <details className="klapp mt-8">
        <summary className="inline-flex min-h-8 cursor-pointer items-center font-medium underline underline-offset-2">Deine bisherigen {wort[0]}</summary>
        {inhalt}
      </details>
    )
  }
  return (
    <section className="mt-10 text-left">
      <h2 className="text-xl font-bold">Deine {wort[0]}</h2>
      {inhalt}
    </section>
  )
}

/** je Partie ein Balken, die neueste rechts in Karmin, die höchste gestrichelt */
function Balken({ werte, hoch, oben }: { werte: number[]; hoch: number; oben: number }) {
  const B = 360, H = 110, unten = 8, rand = 6, n = Math.max(werte.length, 10)
  const w = B / n
  const y = (p: number) => H - unten - (Math.min(p, oben) / Math.max(1, oben)) * (H - unten - rand)
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="mt-2 w-full max-w-xl" role="img" aria-label={`die letzten ${werte.length}, höchste ${hoch}`}>
      {[0, 0.5, 1].map((a) => <line key={a} x1="0" x2={B} y1={y(a * oben)} y2={y(a * oben)} strokeWidth="0.6" className="stroke-sbb-cloud dark:stroke-sbb-iron" />)}
      <line x1="0" x2={B} y1={y(hoch)} y2={y(hoch)} strokeWidth="1" strokeDasharray="3 3" className="stroke-sbb-metal dark:stroke-sbb-storm" />
      {werte.map((p, i) => (
        <rect key={i} x={i * w + w * 0.18} y={y(p)} width={w * 0.64} height={Math.max(1.5, H - unten - y(p))} rx="1"
              className={i === werte.length - 1 ? 'fill-sbb-red' : 'fill-sbb-charcoal dark:fill-sbb-white'}><title>{String(p)}</title></rect>
      ))}
    </svg>
  )
}

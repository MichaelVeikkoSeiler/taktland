/**
 * «Deine Tagesfahrten» (Michael, 2026-12-03: «eine History für jeden Einzelnen, damit er sieht, ob er sich verbessert oder
 * verschlechtert, was die maximale Punktzahl war und die tiefste Punktzahl»): alles aus den gespielten Tagen auf diesem Gerät
 * (Speicher.tage in src/tagesfahrt.ts), nichts wird gesendet, kein öffentliches Ranking.
 */
import { datumText, GESAMT, HALT_NAMEN, HOECHST, summe, tagDavor } from '../tagesfahrt'

/** so viele Tage zeigt das Bild der Fahrten (gewählt) */
const BILD_TAGE = 30
/** so viele Fahrten bilden den Schnitt für «besser oder schlechter» (gewählt) */
const SCHNITT_FAHRTEN = 7

const kurz = (tag: string) => { const [, m, d] = tag.split('-'); return `${Number(d)}.${Number(m)}.` }
const schnitt = (z: number[]) => Math.round(z.reduce((a, b) => a + b, 0) / z.length)

export function Verlauf({ tage, tag }: { tage: Record<string, number[]>; tag: string }) {
  const gespielt = Object.keys(tage).sort()
  if (gespielt.length === 0) return null
  const summen = gespielt.map((t) => summe(tage[t]))
  const hoch = Math.max(...summen), tief = Math.min(...summen)
  const hochTag = gespielt[summen.lastIndexOf(hoch)], tiefTag = gespielt[summen.lastIndexOf(tief)]

  // die letzten Fahrten gegen die davor, je bis SCHNITT_FAHRTEN
  const neu = summen.slice(-SCHNITT_FAHRTEN)
  const alt = summen.slice(-2 * SCHNITT_FAHRTEN, -SCHNITT_FAHRTEN)
  const trend = alt.length >= 2 && neu.length >= 2 ? schnitt(neu) - schnitt(alt) : null

  // die letzten BILD_TAGE Kalendertage bis heute, auch ohne Fahrt
  const tageImBild: string[] = []
  for (let t = tag, i = 0; i < BILD_TAGE; i++, t = tagDavor(t)) tageImBild.unshift(t)

  const kachel = 'rounded-lg bg-sbb-milk p-3 dark:bg-sbb-charcoal'
  const klein = 'text-sm text-sbb-metal dark:text-sbb-storm'
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Deine Tagesfahrten</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className={kachel}><p className={klein}>Gespielt</p><p className="text-2xl font-bold">{gespielt.length}</p><p className={klein}>{gespielt.length === 1 ? 'Fahrt' : 'Fahrten'}</p></div>
        <div className={kachel}><p className={klein}>Höchste</p><p className="text-2xl font-bold">{hoch}</p><p className={klein}>am {datumText(hochTag)}</p></div>
        <div className={kachel}><p className={klein}>Tiefste</p><p className="text-2xl font-bold">{tief}</p><p className={klein}>am {datumText(tiefTag)}</p></div>
        <div className={kachel}>
          <p className={klein}>Schnitt letzte {neu.length}</p>
          <p className="text-2xl font-bold">{schnitt(neu)}</p>
          <p className={klein}>
            {trend === null ? 'Vergleich ab mehr Fahrten'
              : trend > 0 ? <span className="font-medium text-[#3f9f58]">▲ {trend} besser als davor</span>
              : trend < 0 ? <span className="font-medium text-sbb-red">▼ {-trend} schlechter als davor</span>
              : 'gleich wie davor'}
          </p>
        </div>
      </div>

      <h3 className="mt-6 font-bold">Die letzten {BILD_TAGE} Tage</h3>
      <Balken tage={tage} tageImBild={tageImBild} heute={tag} hoch={hoch} />

      <h3 className="mt-6 font-bold">Schnitt je Halt</h3>
      <ul className="mt-2 space-y-1.5">
        {HALT_NAMEN.map((n, i) => {
          // den Kompass gibt es erst seit 2026-12-03: nur Tage, an denen der Halt gespielt wurde
          const mit = gespielt.filter((t) => tage[t].length > i)
          if (!mit.length) return null
          const s = schnitt(mit.map((t) => tage[t][i]))
          return (
            <li key={n} className="flex items-center gap-3">
              <span className="w-20 flex-none text-sm">{n}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-sbb-cloud dark:bg-sbb-iron">
                <span className="block h-full rounded-full bg-sbb-charcoal dark:bg-sbb-white" style={{ width: `${(s / HOECHST) * 100}%` }} />
              </span>
              <span className="w-10 flex-none text-right text-sm tabular-nums">{s}</span>
            </li>
          )
        })}
      </ul>

      <details className="klapp mt-6">
        <summary className="inline-flex min-h-8 cursor-pointer items-center underline underline-offset-2">Alle Fahrten</summary>
        <ol className="mt-2 divide-y divide-sbb-cloud dark:divide-sbb-iron">
          {[...gespielt].reverse().map((t) => (
            <li key={t} className="flex gap-3 py-1.5 text-sm">
              <span className="flex-1">{datumText(t)}</span>
              <span className="text-sbb-metal tabular-nums dark:text-sbb-storm">{tage[t].join(' · ')}</span>
              <span className="w-10 text-right font-bold tabular-nums">{summe(tage[t])}</span>
            </li>
          ))}
        </ol>
      </details>
      <p className={`mt-3 ${klein}`}>Nur auf diesem Gerät gespeichert, nicht gesendet und mit niemandem verglichen. Höchstens {GESAMT} Punkte je Fahrt
        {gespielt.some((t) => tage[t].length < GESAMT / HOECHST) && ', bis 2. Dezember 2026 waren es vier Halte und höchstens 400'}.</p>
    </section>
  )
}

/** je Tag ein Balken mit den Punkten der Fahrt; ohne Fahrt ein kleiner Strich am Boden */
function Balken({ tage, tageImBild, heute, hoch }: { tage: Record<string, number[]>; tageImBild: string[]; heute: string; hoch: number }) {
  const B = 360, H = 120, unten = 18, oben = 6
  const w = B / tageImBild.length
  const y = (p: number) => H - unten - (p / GESAMT) * (H - unten - oben)
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="mt-2 w-full max-w-xl" role="img"
         aria-label={`Punkte der letzten ${tageImBild.length} Tage, höchste ${hoch}`}>
      {[0, GESAMT / 2, GESAMT].map((p) => (
        <line key={p} x1="0" x2={B} y1={y(p)} y2={y(p)} strokeWidth="0.6" className="stroke-sbb-cloud dark:stroke-sbb-iron" />
      ))}
      {/* die höchste Fahrt als gestrichelte Linie */}
      <line x1="0" x2={B} y1={y(hoch)} y2={y(hoch)} strokeWidth="1" strokeDasharray="3 3" className="stroke-sbb-metal dark:stroke-sbb-storm" />
      {tageImBild.map((t, i) => {
        const p = tage[t] ? summe(tage[t]) : null
        const x = i * w + w * 0.18, bw = w * 0.64
        return p === null
          ? <rect key={t} x={x} y={H - unten - 1.5} width={bw} height={1.5} className="fill-sbb-cloud dark:fill-sbb-iron" />
          : <rect key={t} x={x} y={y(p)} width={bw} height={Math.max(1.5, H - unten - y(p))} rx="1"
                  className={t === heute ? 'fill-sbb-red' : 'fill-sbb-charcoal dark:fill-sbb-white'}><title>{`${datumText(t)}: ${p}`}</title></rect>
      })}
      {[0, Math.floor(tageImBild.length / 2), tageImBild.length - 1].map((i) => (
        <text key={i} x={i * w + w / 2} y={H - 4} fontSize="9" textAnchor={i === 0 ? 'start' : i === tageImBild.length - 1 ? 'end' : 'middle'}
              className="fill-sbb-metal dark:fill-sbb-storm">{i === tageImBild.length - 1 ? 'heute' : kurz(tageImBild[i])}</text>
      ))}
      <text x={B} y={y(GESAMT) + 8} fontSize="8" textAnchor="end" className="fill-sbb-metal dark:fill-sbb-storm">{GESAMT}</text>
    </svg>
  )
}


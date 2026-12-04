/**
 * «Linien-Domino» (Michael, 2026-11-29): von A nach B Stein an Stein legen, Logik in src/domino.ts. Ein Stein passt, wenn eines seiner Enden der
 * Bahnhof am Ende der Kette ist; er dreht sich dann von selbst. Ein falscher Stein führt in eine Sackgasse: zurücknehmen kostet Punkte.
 */
import { partieMerken } from '../spielverlauf'
import { SpielVerlauf } from './SpielVerlauf'
import { useEffect, useMemo, useState } from 'react'
import { antwortTon, knopfTon } from '../audio'
import { indexLaden, streckenLaden } from '../daten'
import {
  ABZUG_PASST_NICHT, ABZUG_SACKGASSE, bestLesen, bestSetzen, type DRunde, type DStation, type DVorrat, punkteRunde, RUNDEN, rundenZiehen,
  type Stein, vorratBauen,
} from '../domino'
import { Ladefehler } from './Ladefehler'
import { Zurueck } from './Zurueck'

const ROT = 'min-h-12 rounded-lg bg-sbb-red px-6 font-bold text-white hover:bg-sbb-red125 disabled:opacity-40'
const LEISE = 'text-sm text-sbb-metal dark:text-sbb-storm'

/** ein Dominostein: zwei Hälften mit je einem Bahnhof */
function DStein({ a, b, art = 'hand', onClick, wackelt }: {
  a: DStation; b: DStation; art?: 'hand' | 'gelegt' | 'falsch'; onClick?: () => void; wackelt?: boolean
}) {
  const farbe = art === 'gelegt' ? 'bg-sbb-anthracite text-white' : art === 'falsch' ? 'bg-sbb-cloud text-sbb-metal line-through dark:bg-sbb-iron'
    : 'bg-white dark:bg-sbb-midnight'
  const inhalt = (
    <>
      <span className="min-w-0 flex-1 truncate px-2 py-2.5 text-center text-sm font-bold">{a.name}</span>
      <span aria-hidden="true" className="w-0.5 self-stretch bg-current opacity-30" />
      <span className="min-w-0 flex-1 truncate px-2 py-2.5 text-center text-sm font-bold">{b.name}</span>
    </>
  )
  const k = `flex w-full items-center rounded-xl border-2 border-sbb-charcoal shadow-sm dark:border-sbb-white ${farbe} ${wackelt ? 'animate-pulse ring-2 ring-sbb-red' : ''}`
  return onClick ? <button type="button" onClick={onClick} aria-label={`Stein ${a.name} und ${b.name}`} className={k}>{inhalt}</button> : <div className={k}>{inhalt}</div>
}

export function Domino() {
  const [vorrat, setVorrat] = useState<DVorrat | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  useEffect(() => {
    Promise.all([streckenLaden(), indexLaden()]).then(([n, i]) => setVorrat(vorratBauen(n, i))).catch((e: Error) => setFehler(e.message))
  }, [])
  const [runden, setRunden] = useState<DRunde[] | null>(null)
  const [nr, setNr] = useState(0)
  const [kette, setKette] = useState<Stein[]>([])
  const [sackgassen, setSackgassen] = useState(0)
  const [passtNicht, setPasstNicht] = useState(0)
  const [punkte, setPunkte] = useState<number[]>([])
  const [wackelt, setWackelt] = useState<number | null>(null)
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
      antwortTon('falsch'); setPasstNicht(passtNicht + 1); setWackelt(s.id); window.setTimeout(() => setWackelt(null), 600)
      return
    }
    knopfTon(true)
    const gedreht = s.a.k === ende.k ? s : { ...s, a: s.b, b: s.a }
    const neu = [...kette, gedreht]
    setKette(neu)
    if (gedreht.b.k === runde!.ziel.k) {
      const p = punkteRunde(sackgassen, passtNicht)
      setPunkte([...punkte, p])
      window.setTimeout(() => antwortTon(p >= 75 ? 'richtig' : 'falsch'), 200)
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

  if (fehler) return <div className="px-4 py-6"><Ladefehler was="Das Netz konnte nicht geladen werden." fehler={fehler} /></div>
  return (
    <div className="px-4 py-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Linien-Domino</h1>
      <p className="mt-1 max-w-xl leading-relaxed">
        Von A nach B, Stein an Stein: Jeder Stein ist ein Stück eines Wegs durchs Netz zwischen zwei grossen Bahnhöfen. Lege ihn an das Ende der
        Kette, wo einer seiner Bahnhöfe passt. Manche Steine führen in eine Sackgasse.
      </p>
      {best !== null && !runden && <p className={`mt-1 ${LEISE}`}>Dein Bestwert: {best} Punkte</p>}
      {!runden && <button type="button" disabled={!vorrat} onClick={starten} className={`mt-4 ${ROT}`}>{vorrat ? 'Spielen' : 'Netz wird geladen …'}</button>}
      {runden && !runden.length && <p className="mt-4">Es liess sich keine passende Runde finden.</p>}

      {runde && nr < runden!.length && (
        <div className="mt-5 max-w-xl">
          <p className={LEISE}>Runde {nr + 1} von {runden!.length} · {summe} Punkte</p>
          <p className="mt-1 text-xl font-bold">Von {runde.start.name} nach {runde.ziel.name}</p>
          {/* die Kette */}
          <div className="mt-3 grid gap-1.5">
            <div className="flex items-center gap-2 rounded-lg bg-[#ebebeb] px-3 py-2 font-bold dark:bg-sbb-iron"><span className={LEISE}>Start</span>{runde.start.name}</div>
            {kette.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <span aria-hidden="true" className="w-4 text-center text-sbb-metal">↓</span>
                <div className="min-w-0 flex-1"><DStein a={s.a} b={s.b} art="gelegt" /></div>
                {i === kette.length - 1 && !fertig && (
                  <button type="button" onClick={zuruecknehmen} aria-label="Letzten Stein zurücknehmen" className="flex-none rounded-lg border border-sbb-cloud px-2.5 py-2 text-sm dark:border-sbb-iron">↶</button>
                )}
              </div>
            ))}
            {!fertig && <div className="flex items-center gap-2 rounded-lg border-2 border-dashed border-sbb-cloud px-3 py-2 dark:border-sbb-iron"><span className={LEISE}>Ziel</span><b>{runde.ziel.name}</b></div>}
          </div>
          {sackgasse && (
            <div className="mt-3 rounded-lg bg-sbb-red/10 p-3" aria-live="polite">
              <p className="font-bold text-sbb-red">Sackgasse: Von {ende!.name} passt kein Stein weiter.</p>
              <button type="button" onClick={zuruecknehmen} className="mt-2 rounded-lg bg-sbb-red px-4 py-2 font-bold text-white">Letzten Stein zurücknehmen (−{ABZUG_SACKGASSE})</button>
            </div>
          )}
          {!fertig && (
            <>
              <p className="mt-4 font-medium">Deine Steine</p>
              <div className="mt-2 grid gap-2 min-[480px]:grid-cols-2">
                {hand.map((s) => <DStein key={s.id} a={s.a} b={s.b} onClick={() => legen(s)} wackelt={wackelt === s.id} />)}
              </div>
              <p className={`mt-2 ${LEISE}`}>Tippe einen Stein, der an «{ende!.name}» passt. Passt er nicht: −{ABZUG_PASST_NICHT}. Ein Stein in die Sackgasse zurücknehmen: −{ABZUG_SACKGASSE}.</p>
            </>
          )}
          {fertig && (
            <div className="mt-4 rounded-lg bg-sbb-milk p-4 dark:bg-sbb-charcoal" aria-live="polite">
              <p className="text-lg font-bold">In {runde.ziel.name} angekommen · {punkte[nr]} Punkte</p>
              <p className={`mt-1 ${LEISE}`}>Der Weg durchs Netz: {runde.weg.map((s) => s.name).join(' – ')}. Ob ein Zug ihn so fährt, sagen die Daten nicht.</p>
              <button type="button" onClick={weiter} className={`mt-3 ${ROT}`}>{nr + 1 >= runden!.length ? 'Zum Ergebnis' : 'Nächste Runde'}</button>
            </div>
          )}
        </div>
      )}

      {runden && runden.length > 0 && nr >= runden.length && (
        <div className="mt-5 max-w-md rounded-lg bg-sbb-milk p-5 dark:bg-sbb-charcoal">
          <p className="text-2xl font-bold">{summe} von {runden.length * 100} Punkten</p>
          {neuBest && <p className="mt-1 font-bold text-[#2e7d32]">Neuer Bestwert!</p>}
          {best !== null && !neuBest && <p className={`mt-1 ${LEISE}`}>Bestwert: {best} Punkte</p>}
          <button type="button" onClick={starten} className={`mt-4 ${ROT}`}>Nochmals spielen</button>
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

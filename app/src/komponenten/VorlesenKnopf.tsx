import { useEffect, useState, type RefObject } from 'react'
import { sprechen, verstummen, vorlesenMoeglich } from '../vorlesen'

/** liest gerade ein Knopf vor? Nur einer zugleich: ein neuer hält den alten an */
let anhaltenVorher: (() => void) | null = null

/**
 * Knopf «Vorlesen» (seit 2026-12-07, Michael: «Bei den Spielanleitungen soll es einen Button haben, damit man die Anleitungen auch vorlesen lassen kann»,
 * dann «Vorlesen auch bei Info unter Anleitung einbauen»): die Sprachausgabe des Geräts (src/vorlesen.ts, Web Speech API, nichts wird gesendet) liest den
 * sichtbaren Text des Elements `ziel` Satz für Satz; beim Vorlesen heisst er «Anhalten». Ist `offen` falsch (zugeklappt), hält er an. Ohne Sprachausgabe
 * im Browser erscheint er nicht.
 */
export function VorlesenKnopf({ ziel, offen = true, className = 'mt-3' }: { ziel: RefObject<HTMLElement | null>; offen?: boolean; className?: string }) {
  const [liest, setLiest] = useState(false)
  useEffect(() => () => { if (liest) verstummen() }, [liest])
  useEffect(() => { if (!offen && liest) { verstummen(); setLiest(false) } }, [offen, liest])
  useEffect(() => {
    if (!liest) return
    // fertig, sobald die Stimme schweigt (die Web Speech API meldet das Ende über mehrere Sätze nicht verlässlich)
    const uhr = window.setInterval(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) setLiest(false) }, 500)
    return () => window.clearInterval(uhr)
  }, [liest])
  if (!vorlesenMoeglich()) return null
  const umschalten = () => {
    if (liest) { verstummen(); setLiest(false); return }
    const inhalt = (ziel.current?.innerText ?? '').replace(/\s+\n/g, '\n').trim()
    if (!inhalt) return
    anhaltenVorher?.()
    verstummen()
    // in Sätzen und Absätzen, sonst brechen manche Stimmen nach etwa 15 Sekunden ab
    for (const teil of inhalt.split(/(?<=[.!?:])\s+|\n+/)) sprechen(teil)
    setLiest(true)
    anhaltenVorher = () => setLiest(false)
  }
  return (
    <button type="button" onClick={umschalten} aria-pressed={liest}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-sbb-cloud bg-white px-3 text-sm font-medium text-sbb-black hover:border-sbb-black
                        dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white dark:hover:border-sbb-white ${className}`}>
      {/* Lautsprecher mit Wellen, beim Vorlesen ein Quadrat zum Anhalten (gezeichnet, gewählt) */}
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {liest ? <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
          : <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></>}
      </svg>
      {liest ? 'Anhalten' : 'Vorlesen'}
    </button>
  )
}

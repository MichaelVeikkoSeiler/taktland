import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sprechen, verstummen, vorlesenMoeglich } from '../vorlesen'

/**
 * Titel eines Spiels mit dem Knopf «Anleitung» daneben (seit 2026-12-06, Michael: «links oben der Titel …, rechts davon ein roter Button, worauf
 * Anleitung steht … mit einem senkrechten animierten Pfeil gegen unten … Wenn man draufklickt, kommt die Anleitung. Das Spiel verschiebt sich nach unten.
 * Wenn man die Anleitung wieder … zudeckt, kommt das Spiel wieder hinauf … dass Leute, die ein Spiel immer wieder spielen, … direkt in das Spiel
 * hineingelangen»): die Anleitung ist am Anfang zu und klappt weich auf. Ohne Anleitung (children leer) nur der Titel. Der Ton beim Auf- und Zuklappen
 * kommt vom Knopf mit aria-expanded (src/audio.ts).
 */
export function SpielTitel({ titel, children, className = 'mt-4' }: { titel: ReactNode; children?: ReactNode; className?: string }) {
  const [offen, setOffen] = useState(false)
  // Vorlesen (seit 2026-12-07, Michael: «Bei den Spielanleitungen soll es einen Button haben, damit man die Anleitungen auch vorlesen lassen kann»):
  // die Sprachausgabe des Geräts (src/vorlesen.ts, Web Speech API, nichts wird gesendet), der Text der aufgeklappten Anleitung, Satz für Satz
  const [liest, setLiest] = useState(false)
  const text = useRef<HTMLDivElement | null>(null)
  const kann = vorlesenMoeglich()
  useEffect(() => () => verstummen(), [])
  useEffect(() => { if (!offen && liest) { verstummen(); setLiest(false) } }, [offen, liest])
  useEffect(() => {
    if (!liest) return
    // fertig, sobald die Stimme schweigt (die Web Speech API meldet das Ende nicht verlässlich über mehrere Sätze)
    const uhr = window.setInterval(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) setLiest(false) }, 500)
    return () => window.clearInterval(uhr)
  }, [liest])
  const vorlesen = () => {
    if (liest) { verstummen(); setLiest(false); return }
    const inhalt = (text.current?.innerText ?? '').replace(/\s+\n/g, '\n').trim()
    if (!inhalt) return
    verstummen()
    // in Sätzen und Absätzen, sonst brechen manche Stimmen nach etwa 15 Sekunden ab
    for (const teil of inhalt.split(/(?<=[.!?:])\s+|\n+/)) sprechen(teil)
    setLiest(true)
  }
  return (
    <>
      <div className={`flex items-center justify-between gap-3 ${className}`}>
        <h1 className="text-2xl font-bold tracking-tight">{titel}</h1>
        {children && (
          <button type="button" aria-expanded={offen} onClick={() => setOffen(!offen)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-sbb-red px-3.5 text-[15px] font-bold text-white hover:bg-sbb-red125">
            {/* ein offenes Buch (seit 2026-12-06, Michael: «Könntest du zum Anleitungsbutton noch ein passendes Icon hinzufügen»; gezeichnet, gewählt) */}
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 6.5C10.2 5 7.6 4.5 3.5 4.5v13c4.1 0 6.7.5 8.5 2 1.8-1.5 4.4-2 8.5-2v-13c-4.1 0-6.7.5-8.5 2Z" />
              <path d="M12 6.5v13" />
            </svg>
            Anleitung
            <span aria-hidden="true" className="pfeil pfeil-unten" style={{ color: '#fff', fontSize: '1.15em', rotate: offen ? '180deg' : '0deg', transition: 'rotate 150ms' }}>↓</span>
          </button>
        )}
      </div>
      {children && (
        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${offen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
             aria-hidden={!offen} inert={!offen}>
          <div className="min-h-0 overflow-hidden">
            {kann && (
              <button type="button" onClick={vorlesen} aria-pressed={liest}
                      className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-sbb-cloud bg-white px-3 text-sm font-medium hover:border-sbb-black
                                 dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white">
                {/* Lautsprecher mit Wellen, beim Vorlesen ein Quadrat zum Anhalten (gezeichnet, gewählt) */}
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {liest ? <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
                    : <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></>}
                </svg>
                {liest ? 'Anhalten' : 'Vorlesen'}
              </button>
            )}
            <div ref={text}>{children}</div>
          </div>
        </div>
      )}
    </>
  )
}

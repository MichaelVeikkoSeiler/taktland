import { useRef, useState, type ReactNode } from 'react'
import { VorlesenKnopf } from './VorlesenKnopf'

/**
 * Titel eines Spiels mit dem Knopf «Anleitung» daneben (seit 2026-12-06, Michael: «links oben der Titel …, rechts davon ein roter Button, worauf
 * Anleitung steht … mit einem senkrechten animierten Pfeil gegen unten … Wenn man draufklickt, kommt die Anleitung. Das Spiel verschiebt sich nach unten.
 * Wenn man die Anleitung wieder … zudeckt, kommt das Spiel wieder hinauf … dass Leute, die ein Spiel immer wieder spielen, … direkt in das Spiel
 * hineingelangen»): die Anleitung ist am Anfang zu und klappt weich auf. Ohne Anleitung (children leer) nur der Titel. Der Ton beim Auf- und Zuklappen
 * kommt vom Knopf mit aria-expanded (src/audio.ts).
 */
export function SpielTitel({ titel, children, className = 'mt-4' }: { titel: ReactNode; children?: ReactNode; className?: string }) {
  const [offen, setOffen] = useState(false)
  const text = useRef<HTMLDivElement | null>(null)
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
            <VorlesenKnopf ziel={text} offen={offen} />
            <div ref={text}>{children}</div>
          </div>
        </div>
      )}
    </>
  )
}

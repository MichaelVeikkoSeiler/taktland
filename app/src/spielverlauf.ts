/**
 * Die eigene Historie der Spiele (Michael, 2026-12-04: «Mir gefällt die Historie bei der Tagesfahrt. Bitte bei den anderen Spielen auch
 * einbauen. Jedenfalls dort wo sinnvoll und machbar»): je beendete Einzelpartie Zeitpunkt, Punkte und Höchstpunkte, nur auf dem Gerät
 * (localStorage SCHLUESSEL), nichts wird gesendet. Die Tagesfahrt hat ihren eigenen Speicher (src/tagesfahrt.ts).
 */

export type SpielId = 'geo' | 'erraten' | 'puzzle' | 'dauer' | 'domino' | 'wobinich' | 'duell' | 'memory'
  | 'taktknoten' | 'stellwerk' | 'rangieren' | 'gueter' | 'bahnhofbau'

export interface Partie {
  /** Zeitpunkt, ISO */
  t: string
  /** Punkte, beim Duell die Länge der Serie */
  p: number
  /** höchstens möglich, beim Duell null */
  h: number | null
  /** kurz die Einstellung, etwa «10 Fragen · Bahnhöfe · Kanton BE» */
  i?: string
}

const SCHLUESSEL = 'taktland.spielverlauf.v1'
/** so viele Partien je Spiel bleiben gemerkt (gewählt) */
const HOECHSTENS = 300
export const VERLAUF_GEAENDERT = 'taktland-spielverlauf'

function alles(): Partial<Record<SpielId, Partie[]>> {
  try { return (JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') ?? {}) as Partial<Record<SpielId, Partie[]>> } catch { return {} }
}

export function partienLesen(spiel: SpielId): Partie[] {
  const l = alles()[spiel]
  return Array.isArray(l) ? l.filter((x) => x && typeof x.t === 'string' && Number.isFinite(x.p)) : []
}

export function partieMerken(spiel: SpielId, p: number, h: number | null, i?: string) {
  try {
    const a = alles()
    const l = [...(a[spiel] ?? []), { t: new Date().toISOString(), p, h, ...(i ? { i } : {}) }]
    a[spiel] = l.slice(-HOECHSTENS)
    localStorage.setItem(SCHLUESSEL, JSON.stringify(a))
    window.dispatchEvent(new Event(VERLAUF_GEAENDERT))
  } catch { /* ohne Speicher keine Historie */ }
}

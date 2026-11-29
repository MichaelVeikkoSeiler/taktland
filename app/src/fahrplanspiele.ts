/**
 * «Fahrplan-Puzzle» und «Reisedauer» (Michael, 2026-11-14: «6 und 7 gerne umsetzen»): zwei Spiele mit dem Fahrplan.
 * Der Vorrat ist data/fahrplan/spiel.json aus pipeline/build_fahrplan.py (spiel_schreiben): je Muster eine Fahrt mit ihren Halten
 * laut Fahrplan, dazu Paare von Halten mit der Fahrzeit, in der Pipeline gerechnet. Hier nur Ziehen und Werten, ohne Darstellung.
 */
import { holen } from './daten'

export interface SpielFahrt {
  n: string; g: string; l: string; z: string
  /** [UIC, Ankunft, Abfahrt] in Minuten ab Mitternacht des Verkehrstags */
  h: Array<[number, number | null, number | null]>
  /** [Halt, Halt, Fahrzeit in Minuten laut Fahrplan] */
  p: Array<[number, number, number]>
}
export interface SpielVorrat { quelle: string; stand: string; tag: string; fahrten: SpielFahrt[] }

export const RUNDEN = 5
/** so viele Halte ordnet man im Puzzle (gewählt) */
export const PUZZLE_HALTE = 4
export const PUZZLE_PUNKTE_JE_HALT = 25
/** die Karte als Hinweis im Puzzle kostet so viel der Punkte der Runde (Michael, 2026-11-28: «Hinweisabzug -20%») */
export const PUZZLE_KARTE_ABZUG = 0.2
/** der Regler von «Reisedauer» geht von 0 bis hier, wie SPIEL_BIS_MIN in der Pipeline */
export const REGLER_BIS_MIN = 180
/** volle Punkte bis zu dieser Abweichung, halbe bis zur doppelten: 12 % der Fahrzeit, mindestens 3, höchstens 11 Minuten (seit 2026-11-15, vorher 8 % und mindestens 2;
 *  Michael: «Etwas mehr Toleranz beim Spiel Reisedauer»), so wertet
 *  der Regler höchstens 44 Minuten, weniger als ein Viertel seiner Spanne (CLAUDE.md, Regel 9; gewählt) */
export function toleranz(min: number): number {
  // seit 2026-11-29 18 % und mindestens 4 (vorher 12 % und 3; Michael: «Die Reisedauer ist etwas zu streng»); höchstens 11 bleibt (Regel 9)
  return Math.min(11, Math.max(4, Math.round(min * 0.18)))
}

export async function vorratLaden(): Promise<SpielVorrat> {
  return holen<SpielVorrat>('data/fahrplan/spiel.json')
}

export function zugTitel(f: SpielFahrt): string {
  return `${f.g} ${f.n}`.trim()
}

export function uhr(min: number | null): string {
  if (min === null) return '–'
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

function zufall<T>(l: T[]): T { return l[Math.floor(Math.random() * l.length)] }
function mischen<T>(l: T[]): T[] {
  const a = [...l]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export interface PuzzleRunde { f: SpielFahrt; /** die gezogenen Halte in der richtigen Reihenfolge (Index in f.h) */ richtig: number[]; gemischt: number[] }

/** eine Fahrt mit mindestens PUZZLE_HALTE Halten zwischen dem ersten und dem letzten, alle mit Namen; nicht zweimal dieselbe Linie */
export function puzzleZiehen(v: SpielVorrat, hatName: (uic: number) => boolean, schon: Set<string>): PuzzleRunde | null {
  const passend = v.fahrten.filter((f) => f.h.length >= PUZZLE_HALTE + 2 && f.h.every(([u]) => hatName(u)) && !schon.has(`${f.g}|${f.l}`))
  if (!passend.length) return null
  const f = zufall(passend)
  const innen = Array.from({ length: f.h.length - 2 }, (_, i) => i + 1)
  const richtig = mischen(innen).slice(0, PUZZLE_HALTE).sort((a, b) => a - b)
  let gemischt = mischen(richtig)
  while (gemischt.every((x, i) => x === richtig[i])) gemischt = mischen(richtig)
  return { f, richtig, gemischt }
}

export function puzzlePunkte(r: PuzzleRunde, gewaehlt: number[]): number {
  return gewaehlt.reduce((s, x, i) => s + (x === r.richtig[i] ? PUZZLE_PUNKTE_JE_HALT : 0), 0)
}

export interface DauerRunde { f: SpielFahrt; von: number; bis: number; min: number }

/** so oft eine Frage ohne Halt dazwischen (gewählt; Michael, 2026-11-22: «Es dürfen Fragen ohne Zwischenhalte vorkommen aber nur ca jede 3. Bis 5.») */
export const DAUER_OHNE_HALTE_ANTEIL = 0.25

/** ob zwischen zwei Halten einer liegt, den Taktland kennt */
export function mitZwischenhalt(f: SpielFahrt, von: number, bis: number, hatName: (uic: number) => boolean) {
  return f.h.slice(von + 1, bis).some(([u]) => hatName(u))
}

/** meist Paare mit mindestens einem Halt dazwischen, den Taktland kennt, damit der Hinweis «Zwischenhalte» etwas zeigt
 *  (Michael, 2026-11-22: «Beim Test beim Spiel Reisedauer kamen stehts Fragen die keine Zwischenhalte hatten. Kannst du das bitte ändern?»),
 *  mit DAUER_OHNE_HALTE_ANTEIL eines ohne; gibt es die gewünschte Art nicht, die andere */
export function dauerZiehen(v: SpielVorrat, hatName: (uic: number) => boolean, schon: Set<string>): DauerRunde | null {
  const ohne = Math.random() < DAUER_OHNE_HALTE_ANTEIL
  const suchen = (ohneHalte: boolean) => {
    const passt = (f: SpielFahrt, [a, b]: [number, number, number]) => hatName(f.h[a][0]) && hatName(f.h[b][0])
      && mitZwischenhalt(f, a, b, hatName) !== ohneHalte
    return { passt, passend: v.fahrten.filter((f) => !schon.has(`${f.g}|${f.l}`) && f.p.some((x) => passt(f, x))) }
  }
  let { passt, passend } = suchen(ohne)
  if (!passend.length) ({ passt, passend } = suchen(!ohne))
  if (!passend.length) return null
  const f = zufall(passend)
  const [von, bis, min] = zufall(f.p.filter((x) => passt(f, x)))
  return { f, von, bis, min }
}

/** Punkte in Schritten von 1: 100 genau getroffen, gleichmässig weniger mit jeder Minute daneben, 0 ab 2 · toleranz() + 1 Minuten
 *  (seit 2026-11-15, vorher 100 bis toleranz(), 50 bis zum Doppelten; Michael: «Viel feinere Punktesbstimmung. Nicht 100 und 50 sondern im 1er schritt»);
 *  Punkte gibt es so höchstens 22 Minuten daneben, 44 Minuten des Reglers (Regel 9) */
/** jeder Hinweis in «Reisedauer» (Karte, Zwischenhalte, seit 2026-11-22 Massstab und Strecke) nimmt 15 % der Punkte (Michael, 2026-11-18: «Hinweis 1: -15% Hinweis 2 -15%») */
export const DAUER_HINWEIS_ABZUG = 0.15

/** nahe am Ziel nimmt es langsamer ab, weiter weg schneller (Hoch 1,5, seit 2026-11-29, gewählt; Michael: «etwas zu streng») */
export const DAUER_KURVE = 1.5
export function dauerPunkte(min: number, tipp: number): number {
  const d = Math.abs(tipp - min), null_ab = 2 * toleranz(min) + 1
  return Math.max(0, Math.round(100 * (1 - Math.min(1, d / null_ab) ** DAUER_KURVE)))
}

const BEST = { puzzle: 'taktland.fahrplanpuzzle.best', dauer: 'taktland.fahrzeit.best' } as const
export function bestwert(art: keyof typeof BEST): number | null {
  try { const x = Number(localStorage.getItem(BEST[art])); return Number.isFinite(x) && x > 0 ? x : null } catch { return null }
}
export function bestwertFesthalten(art: keyof typeof BEST, punkte: number): boolean {
  const alt = bestwert(art)
  if (alt !== null && punkte <= alt) return false
  try { localStorage.setItem(BEST[art], String(punkte)) } catch { /* nur für jetzt */ }
  return true
}

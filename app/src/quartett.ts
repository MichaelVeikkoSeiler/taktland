/**
 * «Quartett» (Michael, 2026-11-29: «Quartett bitte bauen»): ein Supertrumpf mit Bahnhöfen, Logik ohne Darstellung (komponenten/Quartett.tsx).
 *
 * Jede Karte ist ein Bahnhof mit vier Zahlen aus data/facts (data/quartett.json aus pipeline/build_quartett.py). Wer dran ist, wählt eine
 * Eigenschaft und ob die höhere oder die tiefere Zahl gewinnt (Michael, 2026-11-30: «Zudem soll man immer wählen können ob man einen Tieferen
 * Wert wert vermutrt oder einen höheren wert. So hat man auch bei tiefen Werten eine Chance»); wer gewinnt, bekommt beide Karten unter den
 * eigenen Stapel. Nur genau gleiche Zahlen (wie gezeigt, gerundet) sind unentschieden (Michael, 2026-11-30: «Unentschieden nur bei exakt
 * gleichen Werten»; vorher unter 5 % nach Regel 9): beide Karten in die Mitte, wer den nächsten Stich gewinnt,
 * nimmt sie dazu, und wer gewählt hat, wählt nochmals. Sonst wählt abwechselnd mal der eine, mal der andere, nicht der Gewinner des Stichs
 * (Michael, 2026-11-30: «es spielt ganz von alleine für mich ich kann den Wert nicht selber bestimmen»: Taktland gewann und wählte immer wieder). Es gewinnt, wer alle Karten hat, sonst nach RUNDEN_HOECHSTENS, wer mehr hat.
 */
import { holen } from './daten'

export interface QKarte { id: number; name: string; kt: string; w: [number, number, number, number] }
export interface QVorrat { quelle: string; jahre: { dwv: number | null; zuege: number | null }; karten: QKarte[] }

export const EIGENSCHAFTEN = [
  { name: 'Ein- und Aussteigende', zusatz: 'an einem Werktag', einheit: '' },
  { name: 'Höhe', zusatz: 'über Meer', einheit: 'm' },
  { name: 'Züge am Tag', zusatz: 'stärkster Abschnitt, beide Richtungen', einheit: '' },
  { name: 'Längster Perron', zusatz: '', einheit: 'm' },
] as const

/** Karten je Spiel, je Seite die Hälfte (gewählt) */
export const KARTEN_JE_SPIEL = 20
/** spätestens dann ist Schluss, es gewinnt, wer mehr Karten hat (Michael, 2026-11-30: «Ja, 30 Stiche»; vorher 60) */
export const RUNDEN_HOECHSTENS = 30

export const vorratLaden = () => holen<QVorrat>('data/quartett.json')

export const wert = (w: number, e: number) => `${w.toLocaleString('de-CH')}${EIGENSCHAFTEN[e].einheit ? ` ${EIGENSCHAFTEN[e].einheit}` : ''}`

/** 1: a gewinnt, -1: b gewinnt, 0: genau gleich; tiefer: die tiefere Zahl gewinnt */
export function vergleich(a: number, b: number, tiefer = false): -1 | 0 | 1 {
  if (a === b) return 0
  return (a > b) !== tiefer ? 1 : -1
}

function mischen<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export interface QStand {
  /** die Stapel, oben ist der Anfang; 0 ich (oder Spieler 1), 1 Taktland (oder Spieler 2) */
  stapel: [QKarte[], QKarte[]]
  /** Karten aus Unentschieden */
  mitte: QKarte[]
  dran: 0 | 1
  runde: number
}

export function neuesSpiel(v: QVorrat): QStand {
  const namen = new Set<string>()
  const karten: QKarte[] = []
  for (const k of mischen(v.karten)) {
    if (karten.length >= KARTEN_JE_SPIEL) break
    if (namen.has(k.name)) continue
    namen.add(k.name); karten.push(k)
  }
  return { stapel: [karten.filter((_, i) => i % 2 === 0), karten.filter((_, i) => i % 2 === 1)], mitte: [], dran: Math.random() < 0.5 ? 0 : 1, runde: 0 }
}

/** Ausgang eines Stichs mit Eigenschaft e (tiefer: die tiefere Zahl gewinnt): gewinner 0, 1 oder null (unentschieden), und der Stand danach */
export function stich(s: QStand, e: number, tiefer = false): { gewinner: 0 | 1 | null; danach: QStand } {
  const [a, b] = [s.stapel[0][0], s.stapel[1][0]]
  const v = vergleich(a.w[e], b.w[e], tiefer)
  const rest: [QKarte[], QKarte[]] = [s.stapel[0].slice(1), s.stapel[1].slice(1)]
  if (v === 0) return { gewinner: null, danach: { stapel: rest, mitte: [...s.mitte, a, b], dran: s.dran, runde: s.runde + 1 } }
  const g: 0 | 1 = v > 0 ? 0 : 1
  // die Gewinnerkarte zuerst, dann die andere, dann die aus der Mitte
  rest[g] = [...rest[g], g === 0 ? a : b, g === 0 ? b : a, ...s.mitte]
  return { gewinner: g, danach: { stapel: rest, mitte: [], dran: (1 - s.dran) as 0 | 1, runde: s.runde + 1 } }
}

/** Ende: wer gewonnen hat (null unentschieden), oder undefined, solange es weitergeht */
export function ende(s: QStand): 0 | 1 | null | undefined {
  const [n0, n1] = [s.stapel[0].length, s.stapel[1].length]
  if (n0 === 0 || n1 === 0 || s.runde >= RUNDEN_HOECHSTENS) return n0 === n1 ? null : n0 > n1 ? 0 : 1
  return undefined
}

/**
 * Die Wahl von Taktland: die Eigenschaft und Richtung, bei der die oberste Karte im ganzen Vorrat am meisten Karten schlägt (Anteil der Karten
 * mit kleinerem, bei «tiefer» mit grösserem Wert; gewählt). Taktland sieht dabei nur die eigene Karte, wie es die Regeln wollen.
 */
export function computerWahl(v: QVorrat, k: QKarte): { e: number; tiefer: boolean } {
  let beste = { e: 0, tiefer: false }, anteil = -1
  for (let e = 0; e < EIGENSCHAFTEN.length; e++) {
    for (const tiefer of [false, true]) {
      const a = v.karten.filter((x) => (tiefer ? x.w[e] > k.w[e] : x.w[e] < k.w[e])).length / v.karten.length
      if (a > anteil) { anteil = a; beste = { e, tiefer } }
    }
  }
  return beste
}

/** gespielt und gewonnen gegen Taktland, auf dem Gerät */
const SCHLUESSEL = 'taktland.quartett.v1'
export function bilanzLesen(): { gespielt: number; gewonnen: number } {
  try {
    const x = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as { gespielt?: number; gewonnen?: number } | null
    return { gespielt: Number(x?.gespielt) || 0, gewonnen: Number(x?.gewonnen) || 0 }
  } catch { return { gespielt: 0, gewonnen: 0 } }
}
export function bilanzSchreiben(gewonnen: boolean) {
  const b = bilanzLesen()
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ gespielt: b.gespielt + 1, gewonnen: b.gewonnen + (gewonnen ? 1 : 0) })) } catch { /* nur für jetzt */ }
}

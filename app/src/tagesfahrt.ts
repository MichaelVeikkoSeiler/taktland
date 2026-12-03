/**
 * «Tagesfahrt» (Michael, 2026-11-29): das Tagesspiel, Logik ohne Darstellung (komponenten/Tagesfahrt.tsx).
 *
 * Jeden Tag spielen alle dieselbe Fahrt über fünf Halte, je ein Minispiel, je bis 100 Punkte:
 * 1 «Wortzug» (Bahnhof A aus Wagen mit Buchstaben), 2 «Höhe» (wie hoch liegt A?), 3 «Zoom» (welcher Bahnhof B liegt
 * unter dem roten Punkt?), 4 «Strecke» (welche Linie ist das?), 5 «Kompass» (vier Bahnhöfe von Norden nach Süden oder
 * von Osten nach Westen ordnen; seit 2026-12-03, Michael: «Oder welcher Bahnhof liegt nördlicher, östlicher?», «Nimm diese
 * als 5. Frage in die Tagesfahrt fix hinein»). Bis 2026-12-02 waren es vier Halte; gemerkte Tage mit vier Punkten bleiben. Ohne Server: was gefragt wird, folgt allein aus dem
 * Datum nach Schweizer Zeit (Europe/Zurich), mit einem festen Zufall und den Vorräten in fester Reihenfolge (Bahnhöfe
 * nach Nummer, Linien nach Nummer). Nur der heutige Tag, einmal, kein Archiv.
 *
 * Daten: data/tagesfahrt.json aus pipeline/build_tagesfahrt.py (Bahnhöfe mit Kanton, Höhe und Stufe nach Rang bei den
 * Ein- und Aussteigenden, Linien mit Tunneln, Brücken und Bahnhöfen am Kilometer), die Lage aus dem Index der App.
 *
 * Gemerkt auf dem Gerät (localStorage SCHLUESSEL): der Stand von heute, auch mitten in einem Halt, damit Neuladen
 * weder neu würfelt noch einen zweiten Versuch gibt, und die Punkte je Tag; Serie und Bestwert folgen daraus.
 */

import { holen } from './daten'

export interface TfBahnhof {
  id: number
  name: string
  /** Kantonskürzel und Name laut Quelle */
  kt: string
  kanton: string
  /** m ü. M. laut Stammdaten */
  hoehe: number
  /** Stufe nach Rang bei den Ein- und Aussteigenden: 1 die obersten 20 %, 2 bis 50 %, 3 der Rest; fehlt ohne Fahrgastzahl */
  s?: 1 | 2 | 3
  /** Rang bei den Ein- und Aussteigenden, nur die ersten 100 (Wortzug und Höhe; Halt «Karte» die ersten 50) */
  r?: number
}

export interface TfLinie {
  nr: number
  name: string
  /** Kilometer am Anfang und am Ende der Kilometrierung */
  km: [number, number]
  /** Tunnel je [km von, km bis] */
  t: Array<[number, number]>
  /** Brücken je km */
  b: number[]
  /** Bahnhöfe je [uic, km] */
  h: Array<[number, number]>
}

export interface TfVorrat { gebaut: string; bahnhoefe: TfBahnhof[]; linien: TfLinie[] }

let vorrat: Promise<TfVorrat> | null = null
export function tagesfahrtLaden(): Promise<TfVorrat> {
  vorrat ??= holen<TfVorrat>('data/tagesfahrt.json').then((d) => ({
    gebaut: d.gebaut,
    bahnhoefe: d.bahnhoefe.filter((b) => Number.isInteger(b.id) && b.name && b.kt && b.kanton && Number.isFinite(b.hoehe)).sort((a, b) => a.id - b.id),
    linien: d.linien.filter((l) => Number.isInteger(l.nr) && l.name).sort((a, b) => a.nr - b.nr),
  }))
  return vorrat
}

/* ---------- Datum und Zufall ---------- */

const TAG_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' })

/** der heutige Tag nach Schweizer Zeit als JJJJ-MM-TT; Wechsel um Mitternacht */
export function heute(jetzt = new Date()): string {
  return TAG_FMT.format(jetzt)
}

/** 29.11.2026 */
export function datumText(tag: string): string {
  const [j, m, d] = tag.split('-')
  return `${d}.${m}.${j}`
}

/** der Tag davor, als JJJJ-MM-TT */
/** der Wochentag des Tages, «Sonntag» (seit 2026-11-29 statt des Datums, Michael: «Datum muss nicht stehen. Wochentag ist klarer») */
export function wochentag(tag: string): string {
  return new Date(`${tag}T12:00:00Z`).toLocaleDateString('de-CH', { weekday: 'long', timeZone: 'UTC' })
}

export function tagDavor(tag: string): string {
  const [j, m, d] = tag.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, d - 1)).toISOString().slice(0, 10)
}

/** fester Zufall aus einem Text: xmur3 als Keim, mulberry32 als Folge */
export function zufallAus(text: string): () => number {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  let a = (h ^= h >>> 16) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function mischen<T>(liste: T[], z: () => number): T[] {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(z() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const nimm = <T>(liste: T[], z: () => number): T => liste[Math.floor(z() * liste.length)]

/* ---------- die Aufgaben des Tages ---------- */

/** Halt 1: ein Wort aus 4 bis 10 Buchstaben, ohne Leerzeichen, Bindestrich, Schrägstrich und Punkt; Umlaute und Akzente erlaubt */
export const WORT = /^\p{L}{4,10}$/u
/** Halt 2: der Regler, in m ü. M. (gewählt; Bahnhöfe ausserhalb kommen nicht dran) */
export const HOEHE_VON = 200, HOEHE_BIS = 2200, HOEHE_SCHRITT = 10
/** Halt 2: die Skala zeigt nur einen Ausschnitt so hoch, je Tag zufällig verschoben, die Lösung mindestens HOEHE_RAND_M vom Rand, unten nie unter
 *  HOEHE_VON (seit 2026-12-03, Michael: «nicht die ganze Skala … sondern nur den Lösungsbereich», «Ja, so umsetzen mit 1'200 m»; mittig verriete sie die Antwort, Regel 9) */
export const HOEHE_FENSTER_M = 1200, HOEHE_RAND_M = 200
/** Halt 2: die Beispiele auf der Skala, Namen wie in den Daten, nach Vorrang: zu nahe am vorderen fällt das hintere weg (gewählt,
 *  Michael: «Basel Zürich Bern Sion Zermatt etc», seit 2026-11-29 mehr: «Rechts mehr bekannte Orte verteilt über die Höhen») */
export const HOEHE_BEISPIELE = ['Zürich HB', 'Bern', 'Basel SBB', 'Lugano', 'Chur', 'St. Moritz', 'Zermatt', 'Davos Platz', 'Andermatt', 'Engelberg',
  'Einsiedeln', 'Oberalppass', 'Brig', 'St. Gallen', 'Luzern', 'Sion', 'Genève', 'Lausanne', 'La Chaux-de-Fonds', 'Arosa', 'Scuol-Tarasp',
  'Kandersteg', 'Göschenen']
/** Halt 3: die drei anderen Bahnhöfe zur Wahl liegen mindestens so weit von B (gewählt), damit sie nicht im Bild sind */
export const ZOOM_ABLENKER_AB_KM = 25
/** Halt 4: so viele Tunnel und Brücken zusammen hat eine Linie mindestens (wie in pipeline/build_tagesfahrt.py) */
export const MERKMALE_AB = 3
/** Halt 5: zwei Bahnhöfe liegen in der gefragten Richtung mindestens so weit auseinander (CLAUDE.md Regel 9; Michael, 2026-12-03:
 *  «Passt so mit den 10 Kilometer»), sonst kommen sie nicht zusammen dran */
export const KOMPASS_AB_KM = 10
/** Halt 5: so viele Bahnhöfe werden geordnet */
export const KOMPASS_ZAHL = 4
/** Halt 5: die Richtung, in die geordnet wird: zuerst der, der am weitesten in diese Richtung liegt */
export type Richtung = 'nord' | 'sued' | 'ost' | 'west'
export const RICHTUNGEN: Richtung[] = ['nord', 'sued', 'ost', 'west']
/** «Norden» … und das Gegenteil, für den Satz «von Norden nach Süden» */
export const RICHTUNG_TEXT: Record<Richtung, [string, string, string]> = {
  nord: ['Norden', 'Süden', 'nördlichste'], sued: ['Süden', 'Norden', 'südlichste'],
  ost: ['Osten', 'Westen', 'östlichste'], west: ['Westen', 'Osten', 'westlichste'],
}
/** wie weit liegt eine Lage in Richtung r, in km (Breite und Länge in Grad; Länge mit dem Kosinus der mittleren Breite der Schweiz) */
export function inRichtung(r: Richtung, [lat, lon]: [number, number]): number {
  const ns = lat * 111.2, ow = lon * 111.32 * Math.cos(46.8 * Math.PI / 180)
  return r === 'nord' ? ns : r === 'sued' ? -ns : r === 'ost' ? ow : -ow
}

/** Wörter ab drei Buchstaben, klein, wie in pipeline/build_erraten.py */
const woerter = (s: string) => new Set((s.toLowerCase().match(/\p{L}{3,}/gu) ?? []))
/** verrät der Kanton den Namen? (Kanton Zug bei Zug, Bern bei Bern; CLAUDE.md Regel 9: die Hilfe darf die Antwort nicht nennen) */
const kantonVerraet = (b: TfBahnhof) => [...woerter(b.kanton)].some((w) => woerter(b.name).has(w))

/** die Buchstaben eines Namens als Wagen, gross geschrieben */
export const buchstaben = (name: string) => [...name.toLocaleUpperCase('de-CH')]

export interface Aufgaben {
  tag: string
  /** Bahnhof A: Wortzug und Höhe */
  a: TfBahnhof
  /** die Wagen von A auf dem Abstellgleis, gemischt (je Wagen ein Buchstabe) */
  wagen: string[]
  /** Bahnhof B: Zoom */
  b: TfBahnhof
  /** die vier Bahnhöfe zur Wahl, gemischt, B darunter */
  wahlB: TfBahnhof[]
  /** die gesuchte Linie */
  linie: TfLinie
  /** die vier Linien zur Wahl, gemischt */
  wahlL: TfLinie[]
  /** Halt 2: der Ausschnitt der Skala in m ü. M. */
  hoeheVon: number
  hoeheBis: number
  /** Halt 5: die Richtung, die Bahnhöfe in der gezeigten Reihenfolge (gemischt) und in der richtigen (zuerst der am weitesten in r) */
  kompass: { r: Richtung; wahl: TfBahnhof[]; loesung: TfBahnhof[] }
}

/** Abstand in km zweier Lagen (Breite, Länge in Grad), als Kugel */
function km(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180
  const s = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(s))
}

/**
 * Die Aufgaben eines Tages. Gleicher Tag und gleicher Vorrat, gleiche Aufgaben; lage gibt die Lage eines Bahnhofs aus dem
 * Index der App (Breite, Länge) oder null.
 */
export function aufgabenZiehen(v: TfVorrat, tag: string, lage: (uic: number) => [number, number] | null, probe = 0): Aufgaben | null {
  const z = zufallAus(`taktland-tagesfahrt-${tag}${probe ? `-probe${probe}` : ''}`)
  const oben = v.bahnhoefe.filter((b) => b.s === 1 || b.s === 2)
  // Wortzug und Höhe aus den 100 mit den meisten Ein- und Aussteigenden (Michael, 2026-11-29: «Die 100 grössten nehmen»)
  const poolA = oben.filter((b) => b.r !== undefined && b.r <= 100 && WORT.test(b.name) && !kantonVerraet(b) && b.hoehe >= HOEHE_VON && b.hoehe <= HOEHE_BIS)
  if (!poolA.length) return null
  const a = nimm(poolA, z)
  const wort = buchstaben(a.name)
  let wagen = mischen(wort, z)
  // nie schon in der richtigen Reihenfolge (bei lauter gleichen Buchstaben ginge es nicht anders)
  for (let i = 0; i < 20 && wagen.join('') === wort.join(''); i++) wagen = mischen(wort, z)

  // Halt «Karte» nur mit den 50 Bahnhöfen mit den meisten Ein- und Aussteigenden (Michael, 2026-11-29: «Zur Auswahl stehen sollten
  // allgemein Bahnhöfe, die zu den Top 50 gehören»; Aarau, Baar, St-Maurice, Koblenz war zu schwierig)
  const poolB = v.bahnhoefe.filter((b) => b.r !== undefined && b.r <= 50 && b.id !== a.id && b.name !== a.name && lage(b.id))
  if (!poolB.length) return null
  const b = nimm(poolB, z)
  const lb = lage(b.id)!
  const namen = new Set([b.name])
  const ablenker: TfBahnhof[] = []
  // andere aus den 50, weit genug weg, mit anderem Namen
  for (const kandidaten of [poolB]) {
    for (const x of mischen(kandidaten, z)) {
      if (ablenker.length >= 3) break
      const lx = lage(x.id)
      if (!lx || namen.has(x.name) || x.id === b.id || km(lb, lx) < ZOOM_ABLENKER_AB_KM) continue
      namen.add(x.name)
      ablenker.push(x)
    }
  }
  if (ablenker.length < 3) return null
  const wahlB = mischen([b, ...ablenker], z)

  const poolL = v.linien.filter((l) => l.t.length + l.b.length >= MERKMALE_AB && l.h.length >= 2)
  if (poolL.length < 4) return null
  const linie = nimm(poolL, z)
  const lNamen = new Set([linie.name])
  const andere: TfLinie[] = []
  for (const l of mischen(poolL, z)) {
    if (andere.length >= 3) break
    if (l.nr === linie.nr || lNamen.has(l.name)) continue
    lNamen.add(l.name)
    andere.push(l)
  }
  if (andere.length < 3) return null
  const wahlL = mischen([linie, ...andere], z)

  // Halt 5: aus den 100 grössten, ohne A und B, je zwei mindestens KOMPASS_AB_KM in der Richtung auseinander
  const r = nimm(RICHTUNGEN, z)
  const poolK = v.bahnhoefe.filter((x) => x.r !== undefined && x.r <= 100 && x.id !== a.id && x.id !== b.id && lage(x.id))
  const kNamen = new Set<string>()
  const gewaehlt: TfBahnhof[] = []
  for (const x of mischen(poolK, z)) {
    if (gewaehlt.length >= KOMPASS_ZAHL) break
    if (kNamen.has(x.name)) continue
    const w = inRichtung(r, lage(x.id)!)
    if (gewaehlt.some((y) => Math.abs(inRichtung(r, lage(y.id)!) - w) < KOMPASS_AB_KM)) continue
    kNamen.add(x.name)
    gewaehlt.push(x)
  }
  if (gewaehlt.length < KOMPASS_ZAHL) return null
  const loesung = [...gewaehlt].sort((x, y) => inRichtung(r, lage(y.id)!) - inRichtung(r, lage(x.id)!))
  let kWahl = mischen(gewaehlt, z)
  for (let i = 0; i < 20 && kWahl.every((x, k) => x.id === loesung[k].id); i++) kWahl = mischen(gewaehlt, z)
  // Halt 2: der Ausschnitt der Skala, zuletzt gezogen, damit die anderen Halte des Tages gleich bleiben
  const vonMin = Math.max(HOEHE_VON, a.hoehe - HOEHE_FENSTER_M + HOEHE_RAND_M)
  const vonMax = Math.max(vonMin, a.hoehe - HOEHE_RAND_M)
  const hoeheVon = Math.round((vonMin + z() * (vonMax - vonMin)) / HOEHE_SCHRITT) * HOEHE_SCHRITT
  return { tag, a, wagen, b, wahlB, linie, wahlL, kompass: { r, wahl: kWahl, loesung }, hoeheVon, hoeheBis: hoeheVon + HOEHE_FENSTER_M }
}

/* ---------- Wertung ---------- */

export const HALTE = 5
/** bis 2026-12-02 hatte die Fahrt vier Halte; solche Tage bleiben im Verlauf */
export const HALTE_FRUEHER = 4
export const HOECHST = 100
export const GESAMT = HALTE * HOECHST
export const HALT_NAMEN = ['Wortzug', 'Höhe', 'Karte', 'Strecke', 'Kompass']
/** Halt 5: je Bahnhof am richtigen Platz (wie beim Fahrplan-Puzzle) */
export const KOMPASS_JE_PLATZ = HOECHST / KOMPASS_ZAHL
export const kompassPunkte = (reihe: number[], loesung: TfBahnhof[]) => loesung.filter((b, k) => reihe[k] === b.id).length * KOMPASS_JE_PLATZ

/** Halt 1: jede Hilfe kostet 25 % der Punkte des Halts (gewählt), Aufgeben 0 */
export const WORT_HILFE_ABZUG = 0.25
export const wortPunkte = (hilfen: number, aufgegeben: boolean) => aufgegeben ? 0 : Math.round(HOECHST * (1 - WORT_HILFE_ABZUG * hilfen))

/** Halt 2 «locker» (Michael): volle Punkte bis HOEHE_VOLL_M daneben, dann gleichmässig weniger, keine ab HOEHE_NULL_M */
/** seit 2026-12-03 strenger (Michael: «Die Bewertung beim 2. Halt darf leicht strenger sein»; vorher 100 und 600, gewählt) */
export const HOEHE_VOLL_M = 50, HOEHE_NULL_M = 450
export function hoehePunkte(tipp: number, echt: number): number {
  const d = Math.abs(tipp - echt)
  if (d <= HOEHE_VOLL_M) return HOECHST
  if (d >= HOEHE_NULL_M) return 0
  return Math.round(HOECHST * (HOEHE_NULL_M - d) / (HOEHE_NULL_M - HOEHE_VOLL_M))
}

/** Halt 3 und 4: Punkte nach der Zahl falscher Tipps davor (gewählt) */
export const TIPP_PUNKTE = [100, 60, 30, 0]
export const tippPunkte = (falsch: number) => TIPP_PUNKTE[Math.min(falsch, TIPP_PUNKTE.length - 1)]

/** Zeichen fürs Teilen (gewählt): 🟢 ab 80 Punkten, 🟡 ab 30, sonst 🔴; seit 2026-11-29 Punkte statt Quadrate (Michael: «Statt quadrate lieber Punkte und nicht so leuchtend») */
export const zeichen = (p: number) => (p >= 80 ? '🟢' : p >= 30 ? '🟡' : '⚪')
/** in der App als gezeichneter Punkt, gedämpft statt der leuchtenden Zeichen (Farben gewählt) */
/** unter 30 Punkten grau statt rot (seit 2026-11-29: Rot ist die Akzentfarbe, nicht «falsch»; gewählt) */
// seit 2026-11-29 überall dieselben, zwischen den gedämpften und den Emojis, leicht räumlich (Michael: «Die farbigen Punkte müssen
// einheitlich sein. Oben sind sie jetzt zu flau und unten zu leuchtig. Nimm einen Kompromiss … leicht dreidimensional»); fürs Teilen ⚪ statt 🔴
export const punktFarbe = (p: number) => (p >= 80 ? '#3f9f58' : p >= 30 ? '#e3ad2f' : '#a5a5a5')

export function teilenText(tag: string, punkte: number[]): string {
  const summe = punkte.reduce((a, b) => a + b, 0)
  return `Taktland · Tagesfahrt ${datumText(tag)}\n🚆 ${punkte.map(zeichen).join('')} ${summe}/${GESAMT}\nhttps://taktland.ch`
}

/* ---------- Speicher ---------- */

export const SCHLUESSEL = 'taktland.tagesfahrt.v1'

/** der Stand eines Tages, mitten im Spiel */
export interface Laufend {
  tag: string
  /** der Halt, an dem der Zug steht (0 bis 4), 5: am Ziel */
  halt: number
  /** Punkte je gelöstem Halt */
  punkte: Array<number | null>
  /** Wortzug: je Platz der Wagen (Nummer auf dem Abstellgleis) oder -1, die Hilfen, aufgegeben */
  /** hilfen zählt alle Hilfen; kanton gezeigt; fest, fest2 die eingerasteten Wagen für den ersten und zweiten Buchstaben (seit 2026-11-29
   *  frei wählbar, Michael: «Beide Hilfen sollen gleichzeitig gewählt werden können … Optional dann noch ein zweiter Buchstaben») */
  wort: { plaetze: number[]; hilfen: number; fest: number | null; aufgegeben: boolean; kanton?: boolean; fest2?: number | null }
  /** Höhe: der geprüfte Tipp */
  hoehe: { tipp: number | null }
  /** Zoom und Strecke: die falschen Tipps (uic bzw. Nummer der Linie), fertig wenn gelöst */
  zoom: { falsch: number[]; fertig: boolean }
  strecke: { falsch: number[]; fertig: boolean }
  /** Kompass: die getippte Reihenfolge (uic), fertig wenn geprüft; fehlt in Ständen von vor 2026-12-03 */
  kompass?: { reihe: number[]; fertig: boolean }
}

export interface Speicher {
  laufend: Laufend | null
  /** Punkte je Tag, wenn alle Halte gespielt sind (bis 2026-12-02 vier, seither fünf) */
  tage: Record<string, number[]>
}

export function neuLaufend(tag: string, n: number): Laufend {
  return {
    tag, halt: 0, punkte: Array(HALTE).fill(null),
    wort: { plaetze: Array(n).fill(-1), hilfen: 0, fest: null, aufgegeben: false },
    hoehe: { tipp: null }, zoom: { falsch: [], fertig: false }, strecke: { falsch: [], fertig: false }, kompass: { reihe: [], fertig: false },
  }
}

export function lesen(): Speicher {
  try {
    const x = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Partial<Speicher> | null
    const tage: Record<string, number[]> = {}
    for (const [k, v] of Object.entries(x?.tage ?? {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v) && (v.length === HALTE || v.length === HALTE_FRUEHER) && v.every((p) => Number.isFinite(p))) tage[k] = v
    }
    const l = x?.laufend
    const laufend = l && typeof l.tag === 'string' && Array.isArray(l.punkte) && l.wort && Array.isArray(l.wort.plaetze) ? l : null
    return { laufend, tage }
  } catch {
    return { laufend: null, tage: {} }
  }
}

export const GESPEICHERT = 'taktland-tagesfahrt'
export function schreiben(s: Speicher) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)) } catch { /* ohne Speicher nur für jetzt */ }
  // der Knopf im Kopf zeigt die Punkte von heute gleich nach dem Ziel
  try { window.dispatchEvent(new Event(GESPEICHERT)) } catch { /* ohne Fenster */ }
}

export const summe = (p: number[]) => p.reduce((a, b) => a + b, 0)

/** Tage in Folge mit gespielter Fahrt, bis heute (oder bis gestern, wenn heute noch nicht gespielt ist) */
export function serie(tage: Record<string, number[]>, tag: string): number {
  let t = tage[tag] ? tag : tagDavor(tag)
  let n = 0
  while (tage[t]) { n++; t = tagDavor(t) }
  return n
}

export function bestwert(tage: Record<string, number[]>): number | null {
  const s = Object.values(tage).map(summe)
  return s.length ? Math.max(...s) : null
}

/** für die Startseite: die Punkte von heute, wenn schon gespielt */
export function heuteGespielt(): number | null {
  const t = lesen().tage[heute()]
  return t && t.length === HALTE ? summe(t) : null
}

/**
 * Probefahrten nur auf den eigenen Geräten (nichtGezaehlt; Michael, 2026-11-29: «Setze die Tagesfahrt wieder zurück, damit ich sie
 * noch einmal durchspielen kann. Mit einem anderen Bahnhof»): je Tag eine Nummer, die den Zufall ändert; eine neue löscht den Stand
 * und die Punkte von heute. Für alle anderen gilt immer die Fahrt des Tages.
 */
const PROBE_SCHLUESSEL = 'taktland.tagesfahrt.probe'
export function probeLesen(tag: string): number {
  try {
    const x = JSON.parse(localStorage.getItem(PROBE_SCHLUESSEL) ?? 'null') as { tag?: string; n?: number } | null
    return x && x.tag === tag && Number.isInteger(x.n) ? x.n! : 0
  } catch { return 0 }
}
export function probeNeu(tag: string): number {
  const n = probeLesen(tag) + 1
  try { localStorage.setItem(PROBE_SCHLUESSEL, JSON.stringify({ tag, n })) } catch { /* ohne Speicher nur für jetzt */ }
  const s = lesen()
  const tage = { ...s.tage }
  delete tage[tag]
  schreiben({ laufend: null, tage })
  return n
}

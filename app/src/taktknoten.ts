/**
 * Taktknoten (Spiel, seit 2026-12-06, docs/spielideen.md Abschnitt 1): die Idee des Taktfahrplans als Rätsel. Logik ohne Darstellung, die Darstellung
 * steht in komponenten/Taktknoten.tsx.
 *
 * Die Spielwelt ist erfunden: Orte, Strecken, Fahrzeiten und Linien gibt es so nicht, nichts davon stammt aus den Daten von Taktland.
 *
 * Spielregeln (gewählt):
 * - Jede Linie fährt im Stunden- oder Halbstundentakt hin und zurück. Man stellt nur die Abfahrt am ersten Ort ein; die Gegenrichtung fährt
 *   spiegelbildlich zur Minute 0: was hin zur Minute m geschieht, geschieht zurück zur Minute −m (Symmetrie). Darum gilt jeder Anschluss in beide
 *   Richtungen mit derselben Umsteigezeit, und auf einer Strecke kreuzen sich die Züge einer Linie immer zur Minute 0 oder 30 (im Halbstundentakt
 *   auch 15 und 45).
 * - Ein Anschluss zählt, wenn zwischen Ankunft der einen und Abfahrt der anderen Linie 3 bis 8 Minuten liegen (UMSTEIGEN_MIN, UMSTEIGEN_MAX).
 * - An Orten in der Mitte einer Linie hält der Zug HALT_MIN Minuten.
 * - Auf einer einspurigen Strecke dürfen sich zwei Züge nur an einem Ort oder an einer Kreuzungsstelle begegnen (auf TOLERANZ_MIN genau).
 */

export const UMSTEIGEN_MIN = 3
export const UMSTEIGEN_MAX = 8
/** Halt eines Zugs an einem Ort in der Mitte seiner Linie, in Minuten (gewählt) */
export const HALT_MIN = 2
/** so genau muss eine Kreuzung an einem Ort oder einer Kreuzungsstelle liegen, in Minuten Fahrzeit (gewählt) */
export const TOLERANZ_MIN = 1
/** kürzeste Fahrzeit einer Strecke nach allen Massnahmen (gewählt) */
const FAHRZEIT_MIN = 2

export interface Knoten {
  id: string; name: string; x: number; y: number
  /** wo der Name steht (sonst unten, am unteren Rand oben) */
  name_bei?: 'oben' | 'unten' | 'links' | 'rechts' | 'linksoben'
}
export interface Kante {
  id: string; a: string; b: string
  /** Fahrzeit in Minuten (erfunden) */
  min: number
  einspurig?: boolean
  /** bestehende Kreuzungsstellen, Anteil der Strecke ab a (0 bis 1) */
  kreuzung?: Array<{ bei: number; name: string }>
}
export interface Linie {
  id: string; name: string; farbe: string; farbeNacht: string
  /** Orte der Reihe nach, «hin» vom ersten zum letzten */
  weg: string[]
  takt: 60 | 30
  /** Abfahrt am ersten Ort beim Start des Levels */
  start: number
  /** längere Halte an Orten in der Mitte, Minuten je Ort (sonst HALT_MIN) */
  halt?: Record<string, number>
}
export type Massnahme = { id: string; kosten: number; text: string } & (
  | { art: 'ausbau'; kante: string; minus: number }
  | { art: 'schneller'; linie: string; minus: number }
  | { art: 'halt'; linie: string; knoten: string }
  | { art: 'kreuzung'; kante: string; bei: number; name: string }
)
export interface Level {
  nr: number; titel: string
  /** worum es geht, ein bis zwei Sätze */
  aufgabe: string
  /** Hilfe, wenn man nicht weiterkommt */
  tipp: string
  /** allgemeine Erläuterung, ohne Bezug auf eine echte Strecke */
  erlaeuterung?: string
  knoten: Knoten[]; kanten: Kante[]; linien: Linie[]
  massnahmen: Massnahme[]
  /** Bausteine, die man für Massnahmen ausgeben kann */
  budget: number
  /** so viele Anschlüsse braucht es */
  ziel: number
  /** so viele Anschlüsse für den zweiten Stern, fehlt er: der zweite Stern gibt es mit dem Ziel */
  bonus?: number
  /** so viele Bausteine höchstens für den dritten Stern */
  par: number
}
export interface Stand { abfahrt: Record<string, number>; gebaut: string[] }

export const mod = (x: number, m: number) => ((x % m) + m) % m

/* ------------------------------------------------------------ Fahrplan */

export interface Halt {
  knoten: string
  /** Ankunft und Abfahrt «hin», Minuten nach der Abfahrt am ersten Ort */
  an: number; ab: number
  /** hält der Zug hier (Enden immer, sonst nicht, wenn der Halt gestrichen ist) */
  haelt: boolean
}

function massnahmenVon(level: Level, stand: Stand): Massnahme[] {
  return level.massnahmen.filter((m) => stand.gebaut.includes(m.id))
}

/** Kante zwischen zwei Orten, gleich in welcher Richtung */
export function kanteZwischen(level: Level, a: string, b: string): Kante {
  const k = level.kanten.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))
  if (!k) throw new Error(`keine Strecke ${a}–${b}`)
  return k
}

/** Fahrzeit einer Linie auf einer Kante nach den gebauten Massnahmen */
export function fahrzeit(level: Level, stand: Stand, linie: Linie, kante: Kante): number {
  let t = kante.min
  for (const m of massnahmenVon(level, stand)) {
    if (m.art === 'ausbau' && m.kante === kante.id) t -= m.minus
    if (m.art === 'schneller' && m.linie === linie.id) t -= m.minus
  }
  return Math.max(FAHRZEIT_MIN, t)
}

/** Fahrzeit einer Kante ohne Linie (für die Karte): nach Ausbau */
export function kantenzeit(level: Level, stand: Stand, kante: Kante): number {
  let t = kante.min
  for (const m of massnahmenVon(level, stand)) if (m.art === 'ausbau' && m.kante === kante.id) t -= m.minus
  return Math.max(FAHRZEIT_MIN, t)
}

export function haltGestrichen(level: Level, stand: Stand, linie: string, knoten: string): boolean {
  return massnahmenVon(level, stand).some((m) => m.art === 'halt' && m.linie === linie && m.knoten === knoten)
}

/** die Halte einer Linie «hin» mit Zeiten ab ihrer Abfahrt */
export function fahrplan(level: Level, stand: Stand, linie: Linie): Halt[] {
  const halte: Halt[] = []
  let t = 0
  linie.weg.forEach((k, i) => {
    if (i > 0) t += fahrzeit(level, stand, linie, kanteZwischen(level, linie.weg[i - 1], k))
    const ende = i === 0 || i === linie.weg.length - 1
    const haelt = ende || !haltGestrichen(level, stand, linie.id, k)
    const an = t
    if (!ende && haelt) t += linie.halt?.[k] ?? HALT_MIN
    halte.push({ knoten: k, an, ab: t, haelt })
  })
  return halte
}

/* ------------------------------------------------------------ Ereignisse und Anschlüsse */

export interface Ereignis {
  linie: string; knoten: string; art: 'an' | 'ab'
  /** Minute in der Stunde (0 bis 59), im Halbstundentakt dazu dieselbe + 30 */
  min: number
  /** woher (an) oder wohin (ab) */
  nachbar: string
  richtung: 'hin' | 'zurueck'
  /** min = vz · (Abfahrt + versatz): daraus die Abfahrt, wenn man den Strich auf der Taktuhr zieht */
  vz: 1 | -1; versatz: number
}

/** die Abfahrt am ersten Ort, bei der ein Ereignis auf die Minute m fällt */
export function abfahrtFuer(e: Pick<Ereignis, 'vz' | 'versatz'>, m: number): number {
  return mod(e.vz * m - e.versatz, 60)
}

export function abfahrt(stand: Stand, linie: Linie): number {
  return mod(stand.abfahrt[linie.id] ?? linie.start, 60)
}

/** alle Ankünfte und Abfahrten an Orten, wo die Linie hält */
export function ereignisse(level: Level, stand: Stand): Ereignis[] {
  const l: Ereignis[] = []
  for (const linie of level.linien) {
    const d = abfahrt(stand, linie)
    const h = fahrplan(level, stand, linie)
    h.forEach((x, i) => {
      if (!x.haelt) return
      const vor = linie.weg[i - 1], nach = linie.weg[i + 1]
      if (vor) {
        l.push({ linie: linie.id, knoten: x.knoten, art: 'an', min: mod(d + x.an, 60), nachbar: vor, richtung: 'hin', vz: 1, versatz: x.an })
        l.push({ linie: linie.id, knoten: x.knoten, art: 'ab', min: mod(-(d + x.an), 60), nachbar: vor, richtung: 'zurueck', vz: -1, versatz: x.an })
      }
      if (nach) {
        l.push({ linie: linie.id, knoten: x.knoten, art: 'ab', min: mod(d + x.ab, 60), nachbar: nach, richtung: 'hin', vz: 1, versatz: x.ab })
        l.push({ linie: linie.id, knoten: x.knoten, art: 'an', min: mod(-(d + x.ab), 60), nachbar: nach, richtung: 'zurueck', vz: -1, versatz: x.ab })
      }
    })
  }
  return l
}

export interface Anschluss {
  knoten: string
  /** an aus (linie, von), ab mit (linie, nach); umgekehrt gilt dieselbe Zeit */
  an: { linie: string; von: string }
  ab: { linie: string; nach: string }
  /** Minuten zwischen Ankunft und Abfahrt */
  warte: number
  /** Minute der Ankunft und der Abfahrt «hin» (für die Taktuhr) */
  anMin: number; abMin: number
  ok: boolean
}

/**
 * Anschlüsse an jedem Ort: von jeder ankommenden Linie auf jede andere, die nicht dorthin zurückfährt, woher man kommt. Je Paar zählt nur eine
 * Richtung, die Gegenrichtung hat wegen der Symmetrie dieselbe Umsteigezeit.
 */
export function anschluesse(level: Level, stand: Stand): Anschluss[] {
  const ev = ereignisse(level, stand)
  const takt = new Map(level.linien.map((l) => [l.id, l.takt]))
  const res: Anschluss[] = []
  const gesehen = new Set<string>()
  for (const a of ev) {
    if (a.art !== 'an') continue
    for (const b of ev) {
      if (b.art !== 'ab' || b.knoten !== a.knoten || b.linie === a.linie || b.nachbar === a.nachbar) continue
      const schluessel = [a.knoten, ...[`${a.linie}:${a.nachbar}`, `${b.linie}:${b.nachbar}`].sort()].join('|')
      if (gesehen.has(schluessel)) continue
      gesehen.add(schluessel)
      const p = Math.min(takt.get(a.linie)!, takt.get(b.linie)!)
      const warte = mod(b.min - a.min, p)
      res.push({ knoten: a.knoten, an: { linie: a.linie, von: a.nachbar }, ab: { linie: b.linie, nach: b.nachbar }, warte, anMin: a.min, abMin: b.min,
        ok: warte >= UMSTEIGEN_MIN && warte <= UMSTEIGEN_MAX })
    }
  }
  return res
}

/* ------------------------------------------------------------ Kreuzungen auf einspurigen Strecken */

export interface Kreuzung {
  kante: string; linie: string
  /** Anteil der Strecke ab kante.a */
  bei: number
  /** Minute in der Stunde */
  tau: number
  ok: boolean
  /** Name der Kreuzungsstelle, wo es passt */
  stelle?: string
}

/** alle Kreuzungsstellen einer Kante, bestehende und gebaute */
export function kreuzungsstellen(level: Level, stand: Stand, kante: Kante): Array<{ bei: number; name: string; gebaut: boolean }> {
  const l = (kante.kreuzung ?? []).map((k) => ({ ...k, gebaut: false }))
  for (const m of massnahmenVon(level, stand)) if (m.art === 'kreuzung' && m.kante === kante.id) l.push({ bei: m.bei, name: m.name, gebaut: true })
  return l
}

/** wo sich die Züge einer Linie auf einspurigen Strecken unterwegs begegnen (Begegnungen an den Orten zählen nicht) */
export function kreuzungen(level: Level, stand: Stand): Kreuzung[] {
  const res: Kreuzung[] = []
  for (const linie of level.linien) {
    const d = abfahrt(stand, linie)
    const h = fahrplan(level, stand, linie)
    for (let i = 0; i + 1 < linie.weg.length; i++) {
      const kante = kanteZwischen(level, linie.weg[i], linie.weg[i + 1])
      if (!kante.einspurig) continue
      const t = h[i + 1].an - h[i].ab
      const hinA = d + h[i].ab
      const rueckB = -(d + h[i + 1].an)
      const vorwaerts = kante.a === linie.weg[i]
      const stellen = kreuzungsstellen(level, stand, kante)
      const gefunden = new Set<string>()
      for (let k = -3; k <= 3; k++) {
        for (let j = -3; j <= 3; j++) {
          const a = hinA + k * linie.takt, b = rueckB + j * linie.takt
          const tau = (a + b + t) / 2
          if (tau < a || tau > a + t || tau < b || tau > b + t) continue
          const u = tau - a
          if (u <= TOLERANZ_MIN || u >= t - TOLERANZ_MIN) continue
          const schluessel = `${mod(tau, 60)}`
          if (gefunden.has(schluessel)) continue
          gefunden.add(schluessel)
          const bei = vorwaerts ? u / t : 1 - u / t
          const stelle = stellen.find((s) => Math.abs(s.bei - bei) * t <= TOLERANZ_MIN)
          res.push({ kante: kante.id, linie: linie.id, bei, tau: mod(tau, 60), ok: !!stelle, stelle: stelle?.name })
        }
      }
    }
  }
  return res
}

/* ------------------------------------------------------------ Bewertung */

export interface Bewertung {
  anschluesse: Anschluss[]
  erreicht: number
  kreuzungen: Kreuzung[]
  konflikte: number
  kosten: number
  geloest: boolean
  sterne: number
}

export function kosten(level: Level, stand: Stand): number {
  return massnahmenVon(level, stand).reduce((s, m) => s + m.kosten, 0)
}

export function bewerten(level: Level, stand: Stand): Bewertung {
  const a = anschluesse(level, stand)
  const erreicht = a.filter((x) => x.ok).length
  const kr = kreuzungen(level, stand)
  const konflikte = kr.filter((x) => !x.ok).length
  const k = kosten(level, stand)
  const geloest = erreicht >= level.ziel && konflikte === 0 && k <= level.budget
  const sterne = !geloest ? 0 : 1 + (erreicht >= (level.bonus ?? level.ziel) ? 1 : 0) + (k <= level.par ? 1 : 0)
  return { anschluesse: a, erreicht, kreuzungen: kr, konflikte, kosten: k, geloest, sterne }
}

/** eine Massnahme gebaut oder zurückgebaut; null, wenn das Budget nicht reicht */
export function massnahmeUmschalten(level: Level, stand: Stand, id: string): Stand | null {
  if (stand.gebaut.includes(id)) return { ...stand, gebaut: stand.gebaut.filter((x) => x !== id) }
  const m = level.massnahmen.find((x) => x.id === id)
  if (!m || kosten(level, stand) + m.kosten > level.budget) return null
  return { ...stand, gebaut: [...stand.gebaut, id] }
}

export function startStand(level: Level): Stand {
  return { abfahrt: Object.fromEntries(level.linien.map((l) => [l.id, l.start])), gebaut: [] }
}

/* ------------------------------------------------------------ Züge auf der Karte */

export interface ZugLage { linie: string; x: number; y: number; richtung: 'hin' | 'zurueck'; steht: boolean }

/** wo die Züge «hin» einer Linie zur Zeit sigma (Minuten) stehen; die Gegenrichtung ist dieselbe Rechnung zur Zeit −sigma */
function lagenHin(level: Level, stand: Stand, linie: Linie, sigma: number): Array<{ x: number; y: number; steht: boolean }> {
  const d = abfahrt(stand, linie)
  const h = fahrplan(level, stand, linie)
  const dauer = h[h.length - 1].an
  const ort = new Map(level.knoten.map((k) => [k.id, k]))
  const res: Array<{ x: number; y: number; steht: boolean }> = []
  for (let k = 0; k < 60 / linie.takt; k++) {
    const e0 = mod(sigma - d - k * linie.takt, 60)
    for (const e of [e0, e0 + 60]) {
      if (e > dauer) continue
      for (let i = 0; i < h.length; i++) {
        const p = ort.get(h[i].knoten)!
        if (e >= h[i].an && e <= h[i].ab) { res.push({ x: p.x, y: p.y, steht: true }); break }
        const n = h[i + 1]
        if (n && e > h[i].ab && e < n.an) {
          const q = ort.get(n.knoten)!
          const f = (e - h[i].ab) / (n.an - h[i].ab)
          res.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, steht: false })
          break
        }
      }
    }
  }
  return res
}

export function zugLagen(level: Level, stand: Stand, tau: number): ZugLage[] {
  const res: ZugLage[] = []
  for (const linie of level.linien) {
    for (const p of lagenHin(level, stand, linie, tau)) res.push({ linie: linie.id, ...p, richtung: 'hin' })
    for (const p of lagenHin(level, stand, linie, -tau)) res.push({ linie: linie.id, ...p, richtung: 'zurueck' })
  }
  return res
}

/* ------------------------------------------------------------ Fortschritt */

const SCHLUESSEL = 'taktland.taktknoten.v1'
export type Fortschritt = Record<number, number>

export function fortschrittLesen(): Fortschritt {
  try {
    const f = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') as unknown
    return f && typeof f === 'object' ? (f as Fortschritt) : {}
  } catch { return {} }
}

/** merkt die Sterne eines Levels, wenn es mehr sind als bisher; gibt zurück, ob es ein neuer Bestwert ist */
export function sterneMerken(nr: number, sterne: number): boolean {
  const f = fortschrittLesen()
  if ((f[nr] ?? 0) >= sterne) return false
  f[nr] = sterne
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(f)) } catch { /* ohne Speicher kein Fortschritt */ }
  return true
}

/* ------------------------------------------------------------ Levels (alles erfunden) */

const BLAU = { farbe: '#2f6fd0', farbeNacht: '#6fa3ff' }
const ORANGE = { farbe: '#d9801a', farbeNacht: '#ffb057' }
const VIOLETT = { farbe: '#7b4fc4', farbeNacht: '#b996ff' }
const TUERKIS = { farbe: '#0f8a8a', farbeNacht: '#4fd6d0' }

export const LEVELS: Level[] = [
  {
    nr: 1, titel: 'Erster Knoten',
    aufgabe: 'In Taktwil treffen sich zwei Linien. Stell die Abfahrten so ein, dass man in Taktwil umsteigen kann.',
    tipp: 'Die blaue Linie braucht 17 Minuten bis Taktwil. Fährt sie zur Minute 40 ab, ist sie zur Minute 57 dort, dann sollte die orange zwischen 00 und 05 abfahren.',
    knoten: [
      { id: 'mi', name: 'Minutenau', x: 60, y: 185 },
      { id: 'ta', name: 'Taktwil', x: 200, y: 100 },
      { id: 'ze', name: 'Zeigerberg', x: 340, y: 185 },
    ],
    kanten: [
      { id: 'mi-ta', a: 'mi', b: 'ta', min: 17 },
      { id: 'ta-ze', a: 'ta', b: 'ze', min: 22 },
    ],
    linien: [
      { id: 'blau', name: 'Blau', ...BLAU, weg: ['mi', 'ta'], takt: 60, start: 0 },
      { id: 'orange', name: 'Orange', ...ORANGE, weg: ['ta', 'ze'], takt: 60, start: 30 },
    ],
    massnahmen: [], budget: 0, ziel: 1, par: 0,
  },
  {
    nr: 2, titel: 'Dreieck',
    aufgabe: 'Drei Orte, drei Linien. An jedem Ort soll man umsteigen können: drei Anschlüsse.',
    tipp: 'Fang bei einem Ort an und geh im Kreis: Jede Linie, die du stellst, legt die Ankunft am nächsten Ort fest. Rund ums Dreieck sind es 45 Minuten Fahrt, dazu dreimal 5 Minuten Umsteigen, das gibt genau eine Stunde.',
    knoten: [
      { id: 'ta', name: 'Taktwil', x: 200, y: 50 },
      { id: 'se', name: 'Sekundingen', x: 75, y: 215 },
      { id: 'os', name: 'Pendelbach', x: 325, y: 215 },
    ],
    kanten: [
      { id: 'ta-se', a: 'ta', b: 'se', min: 13 },
      { id: 'se-os', a: 'se', b: 'os', min: 15 },
      { id: 'os-ta', a: 'os', b: 'ta', min: 17 },
    ],
    linien: [
      { id: 'blau', name: 'Blau', ...BLAU, weg: ['ta', 'se'], takt: 60, start: 0 },
      { id: 'orange', name: 'Orange', ...ORANGE, weg: ['se', 'os'], takt: 60, start: 0 },
      { id: 'violett', name: 'Violett', ...VIOLETT, weg: ['os', 'ta'], takt: 60, start: 0 },
    ],
    massnahmen: [], budget: 0, ziel: 3, par: 0,
  },
  {
    nr: 3, titel: 'Einspurig',
    aufgabe: 'Blau und Orange fahren auf einspurigen Strecken. Ihre Züge dürfen sich nur in einem Ort oder an einer Kreuzungsstelle begegnen. Schaffe beide Anschlüsse ohne Begegnung auf offener Strecke.',
    tipp: 'Hin und zurück begegnen sich die Züge einer Linie immer zur Minute 00 oder 30. Wo das auf der Strecke ist, hängt von der Abfahrt ab. Passt keine bestehende Kreuzungsstelle, bau eine an der richtigen Stelle.',
    knoten: [
      { id: 'mi', name: 'Minutenau', x: 45, y: 215 },
      { id: 'ta', name: 'Taktwil', x: 160, y: 130 },
      { id: 'be', name: 'Signalberg', x: 330, y: 55 },
      { id: 'sl', name: 'Perronsee', x: 355, y: 215 },
    ],
    kanten: [
      { id: 'mi-ta', a: 'mi', b: 'ta', min: 15, einspurig: true },
      { id: 'ta-be', a: 'ta', b: 'be', min: 40, einspurig: true, kreuzung: [{ bei: 17 / 40, name: 'Viertelmatt' }] },
      { id: 'be-sl', a: 'be', b: 'sl', min: 11 },
    ],
    linien: [
      { id: 'blau', name: 'Blau', ...BLAU, weg: ['mi', 'ta'], takt: 60, start: 10 },
      { id: 'orange', name: 'Orange', ...ORANGE, weg: ['ta', 'be'], takt: 60, start: 20 },
      { id: 'violett', name: 'Violett', ...VIOLETT, weg: ['be', 'sl'], takt: 60, start: 0 },
    ],
    massnahmen: [
      { id: 'kr-holz', art: 'kreuzung', kante: 'ta-be', bei: 10 / 40, name: 'Sekundenried', kosten: 1, text: 'Kreuzungsstelle Sekundenried bauen (10 Min. nach Taktwil)' },
      { id: 'kr-moos', art: 'kreuzung', kante: 'ta-be', bei: 25 / 40, name: 'Wartacker', kosten: 1, text: 'Kreuzungsstelle Wartacker bauen (25 Min. nach Taktwil)' },
      { id: 'kr-ried', art: 'kreuzung', kante: 'mi-ta', bei: 7 / 15, name: 'Minutenried', kosten: 1, text: 'Kreuzungsstelle Minutenried bauen (7 Min. nach Minutenau)' },
    ],
    budget: 1, ziel: 2, par: 1,
  },
  {
    nr: 4, titel: 'Zwei Knoten',
    aufgabe: 'Taktwil und Pendelbach sollen beide Knoten sein, mit allen drei Anschlüssen. Mit 40 Minuten zwischen den beiden geht das nicht auf.',
    tipp: 'Rund ums Dreieck braucht es 36 bis 51 Minuten Fahrt (oder eine Stunde mehr), damit drei Umsteigezeiten von 3 bis 8 Minuten die Stunde füllen. Mit 62 Minuten ist es zu viel. Bau die Strecke Taktwil–Pendelbach aus.',
    erlaeuterung: 'Allgemein: Beim Konzept «Bahn 2000» wurden Strecken so ausgebaut, dass die Fahrzeit zwischen grossen Knoten knapp unter einer halben oder ganzen Stunde liegt. Dann kommen die Züge in jedem Knoten kurz vor der vollen oder halben Stunde an und fahren kurz danach wieder ab.',
    knoten: [
      { id: 'ta', name: 'Taktwil', x: 60, y: 110 },
      { id: 'os', name: 'Pendelbach', x: 340, y: 110 },
      { id: 'se', name: 'Sekundingen', x: 200, y: 225 },
    ],
    kanten: [
      { id: 'ta-os', a: 'ta', b: 'os', min: 40 },
      { id: 'ta-se', a: 'ta', b: 'se', min: 10 },
      { id: 'se-os', a: 'se', b: 'os', min: 12 },
    ],
    linien: [
      { id: 'orange', name: 'Orange', ...ORANGE, weg: ['ta', 'os'], takt: 60, start: 0 },
      { id: 'blau', name: 'Blau', ...BLAU, weg: ['ta', 'se'], takt: 60, start: 20 },
      { id: 'violett', name: 'Violett', ...VIOLETT, weg: ['se', 'os'], takt: 60, start: 40 },
    ],
    massnahmen: [
      { id: 'ausbau', art: 'ausbau', kante: 'ta-os', minus: 13, kosten: 2, text: 'Neubaustrecke Taktwil–Pendelbach (−13 Min.)' },
      { id: 'or-schnell', art: 'schneller', linie: 'orange', minus: 2, kosten: 1, text: 'Schnellere Züge für Orange (−2 Min. je Strecke)' },
      { id: 'bl-schnell', art: 'schneller', linie: 'blau', minus: 2, kosten: 1, text: 'Schnellere Züge für Blau (−2 Min. je Strecke)' },
      { id: 'vi-schnell', art: 'schneller', linie: 'violett', minus: 2, kosten: 1, text: 'Schnellere Züge für Violett (−2 Min. je Strecke)' },
    ],
    budget: 3, ziel: 3, par: 2,
  },
  {
    nr: 5, titel: 'Kleines Netz',
    aufgabe: 'Ein ganzes Netz: Blau fährt im Halbstundentakt, Türkis auf einer einspurigen Strecke. Schaffe 6 Anschlüsse, für den Bonus alle 8.',
    tipp: 'Fang mit Taktwil an: Blau und Orange halten dort je 5 Minuten, so passen alle vier Anschlüsse, wenn beide etwa gleichzeitig ankommen. Dann Pendelbach, wo drei Linien enden. Für alle acht ist die Schleife Taktwil–Pendelbach–Sekundingen zu lang: Welche Massnahme verkürzt sie genug?',
    knoten: [
      { id: 'mi', name: 'Minutenau', x: 45, y: 185 },
      { id: 'ze', name: 'Zeigerberg', x: 175, y: 36, name_bei: 'rechts' },
      { id: 'ta', name: 'Taktwil', x: 175, y: 140, name_bei: 'linksoben' },
      { id: 'os', name: 'Pendelbach', x: 320, y: 110, name_bei: 'oben' },
      { id: 'se', name: 'Sekundingen', x: 175, y: 236, name_bei: 'links' },
      { id: 'mu', name: 'Weichenhof', x: 282, y: 196 },
      { id: 'be', name: 'Signalberg', x: 352, y: 222, name_bei: 'unten' },
    ],
    kanten: [
      { id: 'mi-ta', a: 'mi', b: 'ta', min: 18 },
      { id: 'ta-os', a: 'ta', b: 'os', min: 22 },
      { id: 'ze-ta', a: 'ze', b: 'ta', min: 14 },
      { id: 'ta-se', a: 'ta', b: 'se', min: 11 },
      { id: 'se-mu', a: 'se', b: 'mu', min: 10 },
      { id: 'mu-os', a: 'mu', b: 'os', min: 11 },
      { id: 'os-be', a: 'os', b: 'be', min: 16, einspurig: true },
    ],
    linien: [
      { id: 'blau', name: 'Blau', ...BLAU, weg: ['mi', 'ta', 'os'], takt: 30, start: 0, halt: { ta: 5 } },
      { id: 'orange', name: 'Orange', ...ORANGE, weg: ['ze', 'ta', 'se'], takt: 60, start: 0, halt: { ta: 5 } },
      { id: 'violett', name: 'Violett', ...VIOLETT, weg: ['se', 'mu', 'os'], takt: 60, start: 0 },
      { id: 'tuerkis', name: 'Türkis', ...TUERKIS, weg: ['os', 'be'], takt: 60, start: 0 },
    ],
    massnahmen: [
      { id: 'ausbau', art: 'ausbau', kante: 'ta-os', minus: 7, kosten: 2, text: 'Strecke Taktwil–Pendelbach ausbauen (−7 Min.)' },
      { id: 'halt-mu', art: 'halt', linie: 'violett', knoten: 'mu', kosten: 1, text: 'Halt von Violett in Weichenhof streichen (−2 Min.)' },
      { id: 'or-schnell', art: 'schneller', linie: 'orange', minus: 1, kosten: 1, text: 'Schnellere Züge für Orange (−1 Min. je Strecke)' },
      { id: 'kr-bi', art: 'kreuzung', kante: 'os-be', bei: 0.5, name: 'Taktmatt', kosten: 1, text: 'Kreuzungsstelle Taktmatt bauen (8 Min. nach Pendelbach)' },
    ],
    budget: 3, ziel: 6, bonus: 8, par: 2,
  },
]

/* ------------------------------------------------------------ Zufälliges Netz */

/** Zufallszahlen aus einem Startwert (mulberry32), damit ein Netz mit derselben Nummer gleich bleibt */
export function zufallAus(start: number): () => number {
  let a = start >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** die beste gefundene Einstellung: von vielen zufälligen Anfängen aus je Linie die beste Minute, bis nichts mehr besser wird */
export function besteLoesung(level: Level, gebaut: string[], versuche: number, zufall: () => number): { erreicht: number; stand: Stand } {
  const wert = (s: Stand) => { const b = bewerten(level, s); return b.konflikte ? -b.konflikte : b.erreicht }
  let best = -Infinity, bestStand = startStand(level)
  for (let v = 0; v < versuche; v++) {
    let s: Stand = { gebaut, abfahrt: Object.fromEntries(level.linien.map((l) => [l.id, Math.floor(zufall() * 60)])) }
    let w = wert(s), besser = true
    while (besser) {
      besser = false
      for (const l of level.linien) {
        for (let d = 0; d < 60; d++) {
          const s2 = { ...s, abfahrt: { ...s.abfahrt, [l.id]: d } }
          const w2 = wert(s2)
          if (w2 > w) { w = w2; s = s2; besser = true }
        }
      }
    }
    if (w > best) { best = w; bestStand = s }
  }
  return { erreicht: best, stand: bestStand }
}

const ZUFALL_ORTE = ['Taktwil', 'Minutenau', 'Zeigerberg', 'Sekundingen', 'Pendelbach', 'Weichenhof', 'Signalberg', 'Perronsee', 'Fahrplanegg',
  'Halbstunden', 'Gleisau', 'Anschlusswil', 'Viertelried', 'Taktmatt']
const ZUFALL_FARBEN = [{ name: 'Blau', ...BLAU }, { name: 'Orange', ...ORANGE }, { name: 'Violett', ...VIOLETT }, { name: 'Türkis', ...TUERKIS }]

/**
 * Netzformen für das zufällige Netz (gewählt): Orte als Punkte auf der Karte, Strecken als Paare, je Linie die Orte der Reihe nach.
 * Lage und Fahrzeiten werden gewürfelt.
 */
const FORMEN: Array<{ orte: Array<[number, number]>; linien: number[][]; knoten?: number }> = [
  // Stern mit drei Linien und einem Bogen aussen
  { orte: [[200, 130], [60, 70], [340, 70], [200, 240]], linien: [[1, 0], [0, 2], [0, 3], [2, 3]] },
  // Dreieck mit Ast
  { orte: [[110, 70], [290, 70], [200, 200], [360, 220]], linien: [[0, 1], [1, 2], [2, 0], [1, 3]] },
  // Kreuz: zwei Linien durch einen Knoten, dazu eine Querverbindung
  { orte: [[50, 140], [200, 135], [350, 130], [200, 30], [200, 240]], linien: [[0, 1, 2], [3, 1, 4], [2, 4]], knoten: 1 },
  // Kette mit Dreieck
  { orte: [[45, 200], [160, 120], [300, 60], [330, 210]], linien: [[0, 1], [1, 2], [2, 3], [3, 1]] },
]

/** ein zufälliges, lösbares Netz: das Ziel ist, was die Suche gefunden hat, also sicher erreichbar */
export function zufallsLevel(nummer: number): { level: Level; loesung: Stand } {
  for (let versuch = 0; ; versuch++) {
    const z = zufallAus(nummer * 7919 + versuch * 104729 + 1)
    const form = FORMEN[Math.floor(z() * FORMEN.length)]
    const namen = [...ZUFALL_ORTE].sort(() => z() - 0.5)
    const knoten: Knoten[] = form.orte.map(([x, y], i) => ({
      id: `o${i}`, name: namen[i], x: Math.round(x + (z() - 0.5) * 30), y: Math.round(Math.min(225, Math.max(40, y + (z() - 0.5) * 24))),
    }))
    const kanten: Kante[] = []
    for (const weg of form.linien) {
      for (let i = 1; i < weg.length; i++) {
        kanten.push({ id: `k${kanten.length}`, a: `o${weg[i - 1]}`, b: `o${weg[i]}`, min: 8 + Math.floor(z() * 22) })
      }
    }
    // eine Strecke vielleicht einspurig, mit einer Kreuzungsstelle irgendwo
    const einspurig = z() < 0.5 ? kanten[Math.floor(z() * kanten.length)] : null
    if (einspurig) { einspurig.einspurig = true; einspurig.kreuzung = [{ bei: Math.round((0.25 + z() * 0.5) * einspurig.min) / einspurig.min, name: 'Ausweiche' }] }
    const linien: Linie[] = form.linien.map((weg, i) => ({
      id: `l${i}`, ...ZUFALL_FARBEN[i], weg: weg.map((o) => `o${o}`),
      takt: (z() < 0.2 ? 30 : 60) as 30 | 60, start: Math.floor(z() * 60),
      ...(weg.length > 2 && form.knoten !== undefined ? { halt: { [`o${form.knoten}`]: 5 } } : {}),
    }))
    const level: Level = {
      nr: 0, titel: `Zufallsnetz ${nummer}`,
      aufgabe: 'Ein gewürfeltes Netz. Das Ziel ist so viele Anschlüsse, wie die Suche des Spiels gefunden hat; mehr geht vielleicht nicht.',
      tipp: 'Beginne am Ort mit den meisten Linien. Ein Kreis im Netz geht nur auf, wenn Fahrzeiten und Umsteigezeiten zusammen eine ganze (oder halbe) Stunde ergeben.',
      knoten, kanten, linien, massnahmen: [], budget: 0, ziel: 0, par: 0,
    }
    const { erreicht, stand } = besteLoesung(level, [], 25, z)
    const start = bewerten(level, startStand(level))
    if (erreicht >= 3 && start.erreicht < erreicht) {
      level.ziel = erreicht
      return { level, loesung: stand }
    }
  }
}

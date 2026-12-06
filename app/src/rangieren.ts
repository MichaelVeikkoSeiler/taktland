/**
 * Rangieren (Spielidee 3 in docs/spielideen.md): ein Rangierrätsel wie das «Inglenook» der Modellbahner. Ein Ausziehgleis mit der Lok, dahinter über
 * Weichen zwei oder drei Stumpengleise mit Platz für eine bestimmte Zahl Wagen. Die Lok fährt mit den Wagen, die an ihr hängen, in ein Gleis, kuppelt
 * dort an alle stehenden Wagen an und fährt mit so vielen zurück, wie man will. Ziel: auf Gleis 1 stehen die verlangten Wagen in der verlangten Reihenfolge.
 * Gleisanlage, Wagen und Rätsel sind fürs Spiel erfunden. Nur die Logik, die Darstellung steht in komponenten/Rangieren.tsx.
 *
 * Reihenfolgen: der Zug an der Lok von der Lok aus gezählt, die Wagen in einem Gleis von der Weiche aus. Fährt die Lok mit dem Zug Z in ein Gleis mit den
 * Wagen G, hängt danach Z + G an ihr (von der Weiche aus gesehen dieselbe Reihenfolge; was im Gleis keinen Platz hat, steht über die Weiche hinaus); fährt
 * sie mit den ersten k wieder hinaus, bleiben die übrigen stehen: k höchstens so viele, wie ins Ausziehgleis passen, die übrigen höchstens so viele, wie ins
 * Gleis passen.
 * Eine Fahrt ist ein Besuch eines Gleises (hinein und wieder hinaus). Jede Fahrt lässt sich umkehren, das Netz der Stellungen ist also ungerichtet.
 */

export type WagenArt = 'kessel' | 'milch' | 'rungen' | 'schuett' | 'gedeckt' | 'container' | 'auto' | 'person'

/** die Bilder von der Seite (assets/gleisbau/zug/seite_*.webp) und die Namen für Auftrag und Vorlesen */
export const WAGEN: Record<WagenArt, { bild: string; name: string }> = {
  kessel: { bild: 'wagen_kessel', name: 'Kesselwagen' },
  milch: { bild: 'wagen_milch', name: 'Milchwagen' },
  rungen: { bild: 'wagen_rungen_beladen', name: 'Holzwagen' },
  schuett: { bild: 'wagen_schuett_beladen', name: 'Kieswagen' },
  gedeckt: { bild: 'wagen_gedeckt', name: 'Gedeckter Güterwagen' },
  container: { bild: 'wagen_container_beladen', name: 'Containerwagen' },
  auto: { bild: 'wagen_auto_beladen', name: 'Autowagen' },
  person: { bild: 'wagen_person', name: 'Personenwagen' },
}
export const WAGEN_ARTEN = Object.keys(WAGEN) as WagenArt[]

/** die Gleisanlage: Platz im Ausziehgleis (Wagen ohne Lok) und je Stumpengleis; Gleis 0 ist das Zielgleis */
export interface Anlage { auszieh: number; gleise: number[] }

/** eine Stellung mit der Lok im Ausziehgleis */
export interface Stellung { zug: WagenArt[]; gleise: WagenArt[][] }

export interface Raetsel {
  id: string
  titel: string
  anlage: Anlage
  start: Stellung
  /** die Wagen auf Gleis 1 am Schluss, von der Weiche aus */
  ziel: WagenArt[]
  /** so wenige Fahrten reichen (Breitensuche) */
  beste: number
}

export const geloest = (gleise: WagenArt[][], ziel: WagenArt[]) =>
  gleise[0].length === ziel.length && gleise[0].every((w, i) => w === ziel[i])


// ---- Suche ----------------------------------------------------------------------------------------------------------------------------------

/** eine Stellung als Text, je Wagen ein Buchstabe */
function schluessel(z: string, g: string[]) { return z + '|' + g.join('|') }

/**
 * Breitensuche: die kleinste Zahl Fahrten von einer der Stellungen bis zum Ziel, oder null, wenn es nicht geht oder mehr als grenze Stellungen
 * nötig wären; dazu, von welcher Stellung aus (start) und der Weg (je Fahrt Gleis und Zahl der Wagen, die die Lok mitnimmt).
 * Wagen werden als Buchstaben gerechnet; gleiche Arten sind gleich. Mehrere Stellungen braucht der Tipp, wenn die Lok in einem Gleis steht: jede Wahl
 * beim Abkuppeln ist dann eine Stellung ohne weitere Fahrt.
 */
export function sucheVon(anlage: Anlage, starts: Stellung[], ziel: WagenArt[], grenze = 400_000):
  { fahrten: number; start: number; weg: Array<[number, number]> } | null {
  const code = (l: WagenArt[]) => l.map((w) => String.fromCharCode(97 + WAGEN_ARTEN.indexOf(w))).join('')
  const zielC = code(ziel)
  const vorher = new Map<string, [string, number, number] | null>()
  const startNr = new Map<string, number>()
  let reihe: Array<[string, string[]]> = []
  for (let i = 0; i < starts.length; i++) {
    const z0 = code(starts[i].zug), g0 = starts[i].gleise.map(code)
    if (g0[0] === zielC) return { fahrten: 0, start: i, weg: [] }
    const k = schluessel(z0, g0)
    if (vorher.has(k)) continue
    vorher.set(k, null); startNr.set(k, i); reihe.push([z0, g0])
  }
  let tiefe = 0
  while (reihe.length) {
    tiefe++
    const naechste: Array<[string, string[]]> = []
    for (const [z, g] of reihe) {
      const k0 = schluessel(z, g)
      for (let j = 0; j < g.length; j++) {
        const c = z + g[j]
        for (let k = Math.max(0, c.length - anlage.gleise[j]); k <= Math.min(c.length, anlage.auszieh); k++) {
          const nz = c.slice(0, k), ng = g.slice(); ng[j] = c.slice(k)
          const nk = schluessel(nz, ng)
          if (vorher.has(nk)) continue
          vorher.set(nk, [k0, j, k])
          if (ng[0] === zielC) {
            const weg: Array<[number, number]> = []
            let x = nk
            for (;;) { const v = vorher.get(x); if (!v) break; weg.unshift([v[1], v[2]]); x = v[0] }
            return { fahrten: tiefe, start: startNr.get(x) ?? 0, weg }
          }
          if (vorher.size > grenze) return null
          naechste.push([nz, ng])
        }
      }
    }
    reihe = naechste
  }
  return null
}
export function besteFahrten(anlage: Anlage, s: Stellung, ziel: WagenArt[], grenze = 400_000) {
  return sucheVon(anlage, [s], ziel, grenze)
}

// ---- feste Rätsel ---------------------------------------------------------------------------------------------------------------------------

/**
 * Die Levels: von drei Wagen und zwei Gleisen bis zum kleinen Rangierbahnhof mit acht Wagen und drei Gleisen (5, 3, 3; wie das «Inglenook»).
 * Startstellungen mit scripts in scratchpad gesucht (zufällig, nach der Bestlösung gewählt); die Bestlösung hier ist die der Breitensuche.
 */
export const RAETSEL: Raetsel[] = [
  { id: 'l1', titel: 'Drei Wagen', anlage: { auszieh: 2, gleise: [3,2]}, start: {zug: [], gleise: [['kessel', 'milch'], ['rungen']]}, ziel: ['kessel', 'rungen', 'milch'], beste: 3 },
  { id: 'l2', titel: 'Vier Wagen', anlage: { auszieh: 2, gleise: [4,3]}, start: {zug: [], gleise: [['rungen'], ['milch', 'container', 'kessel']]}, ziel: ['kessel', 'container', 'milch', 'rungen'], beste: 6 },
  { id: 'l3', titel: 'Drei Gleise', anlage: { auszieh: 2, gleise: [3,2,2]}, start: {zug: [], gleise: [['auto', 'milch'], ['schuett'], ['gedeckt']]}, ziel: ['auto', 'milch', 'schuett'], beste: 6 },
  { id: 'l4', titel: 'Fünf Wagen', anlage: { auszieh: 2, gleise: [4,3,3]}, start: {zug: [], gleise: [['schuett', 'kessel'], ['rungen', 'person'], ['container']]}, ziel: ['rungen', 'person', 'kessel', 'container'], beste: 8 },
  { id: 'l5', titel: 'Sechs Wagen', anlage: { auszieh: 3, gleise: [4,3,3]}, start: {zug: [], gleise: [['rungen', 'kessel'], ['container'], ['auto', 'gedeckt', 'milch']]}, ziel: ['rungen', 'container', 'milch', 'gedeckt'], beste: 10 },
  { id: 'l6', titel: 'Kleiner Rangierbahnhof', anlage: { auszieh: 3, gleise: [5,3,3]}, start: {zug: [], gleise: [['container', 'auto', 'person', 'milch', 'kessel'], ['schuett', 'gedeckt'], ['rungen']]}, ziel: ['gedeckt', 'schuett', 'kessel', 'milch', 'auto'], beste: 12 },
]

// ---- Zufall -------------------------------------------------------------------------------------------------------------------------------

const mischen = <T,>(a: T[]): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

/** die Wagen zufällig auf die Gleise verteilen, die Lok allein im Ausziehgleis */
export function zufallsStellung(anlage: Anlage, wagen: WagenArt[]): Stellung | null {
  const gleise: WagenArt[][] = anlage.gleise.map(() => [])
  for (const w of mischen(wagen)) {
    const frei = anlage.gleise.map((_, j) => j).filter((j) => gleise[j].length < anlage.gleise[j])
    if (!frei.length) return null
    gleise[frei[Math.floor(Math.random() * frei.length)]].push(w)
  }
  return { zug: [], gleise }
}

/** Grössen des zufälligen Rätsels: Wagen, Anlage, Wagen im Ziel, gesuchte Zahl Fahrten (gewählt) */
export const ZUFALL_GROESSEN = {
  klein: { wagen: 4, anlage: { auszieh: 2, gleise: [3, 2, 2] }, ziel: 3, von: 4, bis: 6 },
  mittel: { wagen: 5, anlage: { auszieh: 2, gleise: [4, 3, 3] }, ziel: 4, von: 6, bis: 9 },
  gross: { wagen: 6, anlage: { auszieh: 3, gleise: [4, 3, 3] }, ziel: 4, von: 8, bis: 12 },
} as const
export type ZufallGroesse = keyof typeof ZUFALL_GROESSEN

/** ein zufälliges, lösbares Rätsel: so lange gezogen, bis die Breitensuche eine Bestlösung im gesuchten Bereich findet */
export function zufallsRaetsel(groesse: ZufallGroesse): Raetsel {
  const g = ZUFALL_GROESSEN[groesse]
  const anlage: Anlage = { auszieh: g.anlage.auszieh, gleise: [...g.anlage.gleise] }
  let reserve: Raetsel | null = null
  for (let versuch = 0; versuch < 60; versuch++) {
    const wagen = mischen(WAGEN_ARTEN).slice(0, g.wagen)
    const start = zufallsStellung(anlage, wagen)
    if (!start) continue
    const ziel = mischen(wagen).slice(0, g.ziel)
    const b = besteFahrten(anlage, start, ziel)
    if (!b || b.fahrten === 0) continue
    const r: Raetsel = { id: 'zufall', titel: 'Zufälliges Rätsel', anlage, start, ziel, beste: b.fahrten }
    if (b.fahrten >= g.von && b.fahrten <= g.bis) return r
    if (!reserve || Math.abs(b.fahrten - g.von) < Math.abs(reserve.beste - g.von)) reserve = r
  }
  return reserve ?? RAETSEL[0]
}

/** Sterne nach Fahrten: drei mit der Bestlösung, zwei bis anderthalbmal so viele, sonst einer (gewählt) */
export const sterneVon = (fahrten: number, beste: number) => (fahrten <= beste ? 3 : fahrten <= Math.round(beste * 1.5) ? 2 : 1)
/** Punkte für die Historie: 100 mit der Bestlösung, sonst Bestlösung durch Fahrten mal 100 */
export const punkteVon = (fahrten: number, beste: number) => Math.round((100 * beste) / Math.max(beste, fahrten))

// ---- Fortschritt --------------------------------------------------------------------------------------------------------------------------

const SPEICHER = 'taktland.rangieren.v1'
/** beste: die wenigsten Fahrten je Rätsel; sterne: die meisten Sterne (mit Tipp einer weniger) */
export interface Fortschritt { beste: Record<string, number>; sterne: Record<string, number>; kind: boolean; zuletzt?: string }
export function fortschrittLesen(): Fortschritt {
  try {
    const f = JSON.parse(localStorage.getItem(SPEICHER) ?? '{}') as Partial<Fortschritt>
    return {
      beste: f.beste && typeof f.beste === 'object' ? f.beste : {}, sterne: f.sterne && typeof f.sterne === 'object' ? f.sterne : {},
      kind: !!f.kind, zuletzt: typeof f.zuletzt === 'string' ? f.zuletzt : undefined,
    }
  } catch { return { beste: {}, sterne: {}, kind: false } }
}

/** gelöst ist ein Rätsel, wenn es Sterne oder eine beste Zahl Fahrten hat (die erste Fassung merkte nur diese) */
export const geloestFrueher = (f: Fortschritt, id: string) => (f.sterne[id] ?? 0) > 0 || f.beste[id] !== undefined
/** die Levels der Reihe nach: offen ist das erste und jedes nach einem gelösten; für Kinder alle */
export const offen = (f: Fortschritt, i: number) => f.kind || i === 0 || geloestFrueher(f, RAETSEL[i - 1].id)
export function fortschrittSchreiben(f: Fortschritt) {
  try { localStorage.setItem(SPEICHER, JSON.stringify(f)) } catch { /* ohne Speicher kein Fortschritt */ }
}

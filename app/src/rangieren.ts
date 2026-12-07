/**
 * Rangieren (Spielidee 3 in docs/spielideen.md): ein Rangierrätsel wie das «Inglenook» der Modellbahner. Ein Ausziehgleis mit der Lok, dahinter über
 * Weichen zwei bis vier Stumpengleise mit Platz für eine bestimmte Zahl Wagen. Die Lok fährt mit den Wagen, die an ihr hängen, in ein Gleis, kuppelt
 * dort an alle stehenden Wagen an und fährt mit so vielen zurück, wie man will. Gleisanlage, Wagen und Rätsel sind fürs Spiel erfunden. Nur die Logik,
 * die Darstellung steht in komponenten/Rangieren.tsx.
 *
 * Aufgaben (seit 2026-12-07, Michael: «weitere Aufgaben»): der Auftrag ist eine Liste von Bedingungen, je eine für ein Gleis: genau diese Wagen, in dieser
 * Reihenfolge oder in beliebiger. Damit gehen Reihenfolge (Gleis 1 geordnet), Zusammenstellen (Gleis 1 ungeordnet, aus gleichen Wagen), Verteilen (je Gut
 * ein Gleis, ungeordnet) und Herausholen (ein Wagen nach Gleis 1, die übrigen wieder geordnet an ihrem Platz).
 *
 * Reihenfolgen: der Zug an der Lok von der Lok aus gezählt, die Wagen in einem Gleis von der Weiche aus. Fährt die Lok mit dem Zug Z in ein Gleis mit den
 * Wagen G, hängt danach Z + G an ihr (von der Weiche aus gesehen dieselbe Reihenfolge; was im Gleis keinen Platz hat, steht über die Weiche hinaus); fährt
 * sie mit den ersten k wieder hinaus, bleiben die übrigen stehen: k höchstens so viele, wie ins Ausziehgleis passen, die übrigen höchstens so viele, wie ins
 * Gleis passen.
 * Eine Fahrt ist ein Besuch eines Gleises (hinein und wieder hinaus). Jede Fahrt lässt sich umkehren, das Netz der Stellungen ist also ungerichtet.
 */

export type WagenArt = 'kessel' | 'milch' | 'rungen' | 'schuett' | 'gedeckt' | 'container' | 'auto' | 'person'

/** die Bilder von der Seite (assets/gleisbau/zug/seite_*.webp) und die Namen für Auftrag und Vorlesen (eins und mehrere im Satz) */
export const WAGEN: Record<WagenArt, { bild: string; name: string; eins: string; mehr: string }> = {
  kessel: { bild: 'wagen_kessel', name: 'Kesselwagen', eins: 'Kesselwagen', mehr: 'Kesselwagen' },
  milch: { bild: 'wagen_milch', name: 'Milchwagen', eins: 'Milchwagen', mehr: 'Milchwagen' },
  rungen: { bild: 'wagen_rungen_beladen', name: 'Holzwagen', eins: 'Holzwagen', mehr: 'Holzwagen' },
  schuett: { bild: 'wagen_schuett_beladen', name: 'Kieswagen', eins: 'Kieswagen', mehr: 'Kieswagen' },
  gedeckt: { bild: 'wagen_gedeckt', name: 'Gedeckter Güterwagen', eins: 'gedeckter Güterwagen', mehr: 'gedeckte Güterwagen' },
  container: { bild: 'wagen_container_beladen', name: 'Containerwagen', eins: 'Containerwagen', mehr: 'Containerwagen' },
  auto: { bild: 'wagen_auto_beladen', name: 'Autowagen', eins: 'Autowagen', mehr: 'Autowagen' },
  person: { bild: 'wagen_person', name: 'Personenwagen', eins: 'Personenwagen', mehr: 'Personenwagen' },
}
export const WAGEN_ARTEN = Object.keys(WAGEN) as WagenArt[]

/** die Gleisanlage: Platz im Ausziehgleis (Wagen ohne Lok) und je Stumpengleis */
export interface Anlage { auszieh: number; gleise: number[] }

/** eine Stellung mit der Lok im Ausziehgleis */
export interface Stellung { zug: WagenArt[]; gleise: WagenArt[][] }

/** am Schluss stehen auf dem Gleis genau diese Wagen, von der Weiche aus; geordnet: in dieser Reihenfolge */
export interface Bedingung { gleis: number; wagen: WagenArt[]; geordnet: boolean }

export type GruppeId = 'reihe' | 'menge' | 'verteilen' | 'heraus'
export const GRUPPEN: Array<{ id: GruppeId; titel: string; kurz: string }> = [
  { id: 'reihe', titel: 'Reihenfolge', kurz: 'Wagen in der richtigen Reihenfolge auf Gleis 1' },
  { id: 'menge', titel: 'Zusammenstellen', kurz: 'Bestimmte Wagen holen, die übrigen bleiben stehen' },
  { id: 'verteilen', titel: 'Verteilen', kurz: 'Jedes Gut auf sein Gleis' },
  { id: 'heraus', titel: 'Herausholen', kurz: 'Einen Wagen aus der Mitte holen, die anderen wieder hin' },
]

export interface Raetsel {
  id: string
  gruppe: GruppeId
  titel: string
  anlage: Anlage
  start: Stellung
  ziel: Bedingung[]
  /** so wenige Fahrten reichen (Breitensuche) */
  beste: number
}

const sortiert = (l: string) => [...l].sort().join('')
export const erfuellt = (gleise: WagenArt[][], ziel: Bedingung[]) => ziel.every((b) => {
  const g = gleise[b.gleis]
  if (g.length !== b.wagen.length) return false
  return b.geordnet ? g.every((w, i) => w === b.wagen[i]) : [...g].sort().join() === [...b.wagen].sort().join()
})

/** der Auftrag einer Bedingung als Satz, etwa «Gleis 2: genau 2 Holzwagen und 1 Kieswagen, Reihenfolge egal» */
export function auftragSatz(b: Bedingung): string {
  if (!b.wagen.length) return `Gleis ${b.gleis + 1}: leer`
  if (b.geordnet) return `Gleis ${b.gleis + 1}: ${b.wagen.length === 1 ? `nur 1 ${WAGEN[b.wagen[0]].eins}` : 'genau diese Wagen in dieser Reihenfolge'}`
  const n = new Map<WagenArt, number>()
  for (const w of b.wagen) n.set(w, (n.get(w) ?? 0) + 1)
  const teile = [...n].map(([w, k]) => `${k} ${k === 1 ? WAGEN[w].eins : WAGEN[w].mehr}`)
  const liste = teile.length > 1 ? `${teile.slice(0, -1).join(', ')} und ${teile[teile.length - 1]}` : teile[0]
  return `Gleis ${b.gleis + 1}: genau ${liste}${n.size > 1 ? ', Reihenfolge egal' : ''}`
}

// ---- Suche ----------------------------------------------------------------------------------------------------------------------------------

/** eine Stellung als Text, je Wagen ein Buchstabe */
function schluessel(z: string, g: string[]) { return z + '|' + g.join('|') }

/**
 * Breitensuche: die kleinste Zahl Fahrten von einer der Stellungen bis zum Ziel, oder null, wenn es nicht geht oder mehr als grenze Stellungen
 * nötig wären; dazu, von welcher Stellung aus (start) und der Weg (je Fahrt Gleis und Zahl der Wagen, die die Lok mitnimmt).
 * Wagen werden als Buchstaben gerechnet; gleiche Arten sind gleich. Mehrere Stellungen braucht der Tipp, wenn die Lok in einem Gleis steht: jede Wahl
 * beim Abkuppeln ist dann eine Stellung ohne weitere Fahrt.
 */
export function sucheVon(anlage: Anlage, starts: Stellung[], ziel: Bedingung[], grenze = 400_000):
  { fahrten: number; start: number; weg: Array<[number, number]> } | null {
  const code = (l: WagenArt[]) => l.map((w) => String.fromCharCode(97 + WAGEN_ARTEN.indexOf(w))).join('')
  const zc = ziel.map((b) => ({ g: b.gleis, n: b.wagen.length, geordnet: b.geordnet, c: b.geordnet ? code(b.wagen) : sortiert(code(b.wagen)) }))
  const fertig = (g: string[]) => zc.every((b) => g[b.g].length === b.n && (b.geordnet ? g[b.g] === b.c : sortiert(g[b.g]) === b.c))
  const vorher = new Map<string, [string, number, number] | null>()
  const startNr = new Map<string, number>()
  let reihe: Array<[string, string[]]> = []
  for (let i = 0; i < starts.length; i++) {
    const z0 = code(starts[i].zug), g0 = starts[i].gleise.map(code)
    if (fertig(g0)) return { fahrten: 0, start: i, weg: [] }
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
          if (fertig(ng)) {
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
export function besteFahrten(anlage: Anlage, s: Stellung, ziel: Bedingung[], grenze = 400_000) {
  return sucheVon(anlage, [s], ziel, grenze)
}

// ---- feste Rätsel ---------------------------------------------------------------------------------------------------------------------------

const reihe = (gleis: number, wagen: WagenArt[]): Bedingung => ({ gleis, wagen, geordnet: true })
const menge = (gleis: number, wagen: WagenArt[]): Bedingung => ({ gleis, wagen, geordnet: false })
/**
 * Die Levels in Gruppen. Reihenfolge: von drei Wagen und zwei Gleisen bis zum kleinen Rangierbahnhof (8 Wagen, Gleise 5, 3, 3, wie das «Inglenook»).
 * Startstellungen mit Skripten gesucht (zufällig, nach der Bestlösung gewählt); die Bestlösung ist die der Breitensuche.
 */
export const RAETSEL: Raetsel[] = [
  { id: 'l1', gruppe: 'reihe', titel: 'Drei Wagen', anlage: { auszieh: 2, gleise: [3,2]}, start: {zug: [], gleise: [['kessel', 'milch'], ['rungen']]}, ziel: [reihe(0, ['kessel', 'rungen', 'milch'])], beste: 3 },
  { id: 'l2', gruppe: 'reihe', titel: 'Vier Wagen', anlage: { auszieh: 2, gleise: [4,3]}, start: {zug: [], gleise: [['rungen'], ['milch', 'container', 'kessel']]}, ziel: [reihe(0, ['kessel', 'container', 'milch', 'rungen'])], beste: 6 },
  { id: 'l3', gruppe: 'reihe', titel: 'Drei Gleise', anlage: { auszieh: 2, gleise: [3,2,2]}, start: {zug: [], gleise: [['auto', 'milch'], ['schuett'], ['gedeckt']]}, ziel: [reihe(0, ['auto', 'milch', 'schuett'])], beste: 6 },
  { id: 'l4', gruppe: 'reihe', titel: 'Fünf Wagen', anlage: { auszieh: 2, gleise: [4,3,3]}, start: {zug: [], gleise: [['schuett', 'kessel'], ['rungen', 'person'], ['container']]}, ziel: [reihe(0, ['rungen', 'person', 'kessel', 'container'])], beste: 8 },
  { id: 'l5', gruppe: 'reihe', titel: 'Sechs Wagen', anlage: { auszieh: 3, gleise: [4,3,3]}, start: {zug: [], gleise: [['rungen', 'kessel'], ['container'], ['auto', 'gedeckt', 'milch']]}, ziel: [reihe(0, ['rungen', 'container', 'milch', 'gedeckt'])], beste: 10 },
  { id: 'l6', gruppe: 'reihe', titel: 'Kleiner Rangierbahnhof', anlage: { auszieh: 3, gleise: [5,3,3]}, start: {zug: [], gleise: [['container', 'auto', 'person', 'milch', 'kessel'], ['schuett', 'gedeckt'], ['rungen']]}, ziel: [reihe(0, ['gedeckt', 'schuett', 'kessel', 'milch', 'auto'])], beste: 12 },
  { id: 'z1', gruppe: 'menge', titel: 'Zwei Holzwagen', anlage: {auszieh: 2, gleise: [3, 2, 2]}, start: {zug: [], gleise: [['milch', 'rungen'], ['rungen'], ['kessel']]},
    ziel: [menge(0, ['rungen', 'rungen'])], beste: 3 },
  { id: 'z2', gruppe: 'menge', titel: 'Holz und Milch', anlage: {auszieh: 2, gleise: [4, 3, 3]}, start: {zug: [], gleise: [['schuett', 'rungen'], ['rungen', 'kessel'], ['milch', 'milch']]},
    ziel: [menge(0, ['rungen', 'rungen', 'milch'])], beste: 5 },
  { id: 'z3', gruppe: 'menge', titel: 'Vier Güter', anlage: {auszieh: 3, gleise: [4, 3, 3]}, start: {zug: [], gleise: [['kessel', 'kessel', 'rungen', 'rungen'], ['container'], ['schuett', 'schuett']]},
    ziel: [menge(0, ['rungen', 'schuett', 'kessel', 'container'])], beste: 6 },
  { id: 'z4', gruppe: 'menge', titel: 'Mit Reihenfolge', anlage: {auszieh: 3, gleise: [4, 3, 3]}, start: {zug: [], gleise: [['milch', 'auto', 'rungen'], ['milch'], ['gedeckt', 'rungen']]},
    ziel: [reihe(0, ['milch', 'rungen', 'rungen', 'milch'])], beste: 9 },
  { id: 'v1', gruppe: 'verteilen', titel: 'Zwei Güter', anlage: {auszieh: 2, gleise: [3, 2, 2]}, start: {zug: [], gleise: [['schuett'], ['rungen'], ['rungen', 'schuett']]},
    ziel: [menge(1, ['rungen', 'rungen']), menge(2, ['schuett', 'schuett'])], beste: 4 },
  { id: 'v2', gruppe: 'verteilen', titel: 'Kurzes Ausziehgleis', anlage: {auszieh: 1, gleise: [3, 2, 2]}, start: {zug: [], gleise: [['milch', 'milch', 'kessel'], ['kessel'], []]},
    ziel: [menge(1, ['kessel', 'kessel']), menge(2, ['milch', 'milch'])], beste: 6 },
  { id: 'v3', gruppe: 'verteilen', titel: 'Vier Gleise', anlage: {auszieh: 2, gleise: [3, 2, 2, 2]}, start: {zug: [], gleise: [['rungen'], ['rungen', 'container'], ['schuett'], ['container', 'schuett']]},
    ziel: [menge(1, ['rungen', 'rungen']), menge(2, ['schuett', 'schuett']), menge(3, ['container', 'container'])], beste: 7 },
  { id: 'v4', gruppe: 'verteilen', titel: 'Gemischter Zug', anlage: {auszieh: 3, gleise: [4, 3, 3, 3]}, start: {zug: ['kessel', 'auto', 'gedeckt'], gleise: [['auto', 'gedeckt'], [], ['kessel'], ['kessel', 'auto']]},
    ziel: [menge(1, ['auto', 'auto', 'auto']), menge(2, ['kessel', 'kessel', 'kessel']), menge(3, ['gedeckt', 'gedeckt'])], beste: 9 },
  { id: 'h1', gruppe: 'heraus', titel: 'Aus der Mitte', anlage: {auszieh: 2, gleise: [2, 3]}, start: {zug: [], gleise: [[], ['milch', 'kessel', 'person']]},
    ziel: [reihe(0, ['kessel']), reihe(1, ['milch', 'person'])], beste: 3 },
  { id: 'h2', gruppe: 'heraus', titel: 'Kurzes Ausziehgleis', anlage: {auszieh: 1, gleise: [2, 3, 2]}, start: {zug: [], gleise: [[], ['kessel', 'person', 'milch'], []]},
    ziel: [reihe(0, ['person']), reihe(1, ['kessel', 'milch'])], beste: 6 },
  { id: 'h3', gruppe: 'heraus', titel: 'Vier in der Reihe', anlage: {auszieh: 2, gleise: [3, 4, 2]}, start: {zug: [], gleise: [[], ['container', 'person', 'kessel', 'auto'], ['milch']]},
    ziel: [reihe(0, ['kessel']), reihe(1, ['container', 'person', 'auto'])], beste: 6 },
  { id: 'h4', gruppe: 'heraus', titel: 'Volle Gleise', anlage: {auszieh: 2, gleise: [2, 5, 3]}, start: {zug: [], gleise: [[], ['schuett', 'person', 'auto', 'rungen', 'milch'], ['container', 'kessel']]},
    ziel: [reihe(0, ['auto']), reihe(1, ['schuett', 'person', 'rungen', 'milch'])], beste: 6 },
]
export const raetselDerGruppe = (g: GruppeId) => RAETSEL.filter((r) => r.gruppe === g)

// ---- Erzeugen (Zufall und Tagesrätsel) ---------------------------------------------------------------------------------------------------

export type Zufall = () => number
/** ein Zufall mit Startwert (mulberry32), damit das Tagesrätsel überall gleich ist */
export function zufallMit(startwert: number): Zufall {
  let a = startwert >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const mischen = <T,>(a: T[], rnd: Zufall): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

/** die Wagen zufällig auf die Gleise verteilen (ohne die gesperrten), die Lok allein im Ausziehgleis */
export function zufallsStellung(anlage: Anlage, wagen: WagenArt[], rnd: Zufall = Math.random, ohne: number[] = []): Stellung | null {
  const gleise: WagenArt[][] = anlage.gleise.map(() => [])
  for (const w of mischen(wagen, rnd)) {
    const frei = anlage.gleise.map((_, j) => j).filter((j) => !ohne.includes(j) && gleise[j].length < anlage.gleise[j])
    if (!frei.length) return null
    gleise[frei[Math.floor(rnd() * frei.length)]].push(w)
  }
  return { zug: [], gleise }
}

export type Groesse = 'klein' | 'mittel' | 'gross'
export const GROESSEN: Record<Groesse, string> = { klein: 'Klein', mittel: 'Mittel', gross: 'Gross' }

/** je Gruppe und Grösse: Anlage, Wagen (Zahl je Art) und der gesuchte Bereich der Bestlösung; alles gewählt */
const ERZEUGEN: Record<GruppeId, Record<Groesse, { anlage: Anlage; arten: number[]; ziel: number; von: number; bis: number }>> = {
  reihe: {
    klein: { anlage: { auszieh: 2, gleise: [3, 2, 2] }, arten: [1, 1, 1, 1], ziel: 3, von: 4, bis: 6 },
    mittel: { anlage: { auszieh: 2, gleise: [4, 3, 3] }, arten: [1, 1, 1, 1, 1], ziel: 4, von: 6, bis: 9 },
    gross: { anlage: { auszieh: 3, gleise: [4, 3, 3] }, arten: [1, 1, 1, 1, 1, 1], ziel: 4, von: 8, bis: 12 },
  },
  menge: {
    klein: { anlage: { auszieh: 2, gleise: [3, 2, 2] }, arten: [2, 1, 1], ziel: 2, von: 3, bis: 5 },
    mittel: { anlage: { auszieh: 2, gleise: [4, 3, 3] }, arten: [2, 2, 1, 1], ziel: 3, von: 4, bis: 7 },
    gross: { anlage: { auszieh: 3, gleise: [4, 3, 3] }, arten: [3, 2, 2, 1], ziel: 4, von: 6, bis: 9 },
  },
  verteilen: {
    klein: { anlage: { auszieh: 2, gleise: [3, 2, 2] }, arten: [2, 2], ziel: 0, von: 3, bis: 6 },
    mittel: { anlage: { auszieh: 2, gleise: [3, 2, 2, 2] }, arten: [2, 2, 2], ziel: 0, von: 5, bis: 9 },
    gross: { anlage: { auszieh: 3, gleise: [4, 3, 3, 3] }, arten: [3, 3, 2], ziel: 0, von: 6, bis: 11 },
  },
  heraus: {
    klein: { anlage: { auszieh: 1, gleise: [2, 3, 2] }, arten: [1, 1, 1], ziel: 0, von: 3, bis: 8 },
    mittel: { anlage: { auszieh: 2, gleise: [3, 4, 2] }, arten: [1, 1, 1, 1, 1], ziel: 0, von: 4, bis: 9 },
    gross: { anlage: { auszieh: 2, gleise: [2, 5, 3] }, arten: [1, 1, 1, 1, 1, 1], ziel: 0, von: 5, bis: 12 },
  },
}

/** ein Vorschlag ohne Prüfung: Start und Auftrag einer Gruppe */
function vorschlag(gruppe: GruppeId, groesse: Groesse, rnd: Zufall): { anlage: Anlage; start: Stellung; ziel: Bedingung[] } | null {
  const e = ERZEUGEN[gruppe][groesse]
  const anlage: Anlage = { auszieh: e.anlage.auszieh, gleise: [...e.anlage.gleise] }
  const arten = mischen(WAGEN_ARTEN, rnd).slice(0, e.arten.length)
  const wagen = arten.flatMap((a, i) => Array<WagenArt>(e.arten[i]).fill(a))
  if (gruppe === 'reihe' || gruppe === 'menge') {
    const start = zufallsStellung(anlage, wagen, rnd)
    if (!start) return null
    return { anlage, start, ziel: [{ gleis: 0, wagen: mischen(wagen, rnd).slice(0, e.ziel), geordnet: gruppe === 'reihe' }] }
  }
  if (gruppe === 'verteilen') {
    // je Art ein Gleis ab Gleis 2; Gleis 1 ist der Platz zum Ordnen
    const start = zufallsStellung(anlage, wagen, rnd)
    if (!start) return null
    return { anlage, start, ziel: arten.map((a, i) => ({ gleis: i + 1, wagen: wagen.filter((w) => w === a), geordnet: false })) }
  }
  // herausholen: auf Gleis 2 eine Reihe, ein Wagen aus der Mitte soll nach Gleis 1, die übrigen bleiben in ihrer Reihenfolge; Gleis 1 am Anfang leer
  const reihe = wagen.slice(0, Math.min(wagen.length, anlage.gleise[1]))
  const rest = wagen.slice(reihe.length)
  const mitte = 1 + Math.floor(rnd() * Math.max(1, reihe.length - 2))
  const gleise: WagenArt[][] = anlage.gleise.map(() => [])
  gleise[1] = reihe
  for (const w of rest) {
    const frei = anlage.gleise.map((_, j) => j).filter((j) => j > 1 && gleise[j].length < anlage.gleise[j])
    if (!frei.length) return null
    gleise[frei[Math.floor(rnd() * frei.length)]].push(w)
  }
  return {
    anlage, start: { zug: [], gleise },
    ziel: [{ gleis: 0, wagen: [reihe[mitte]], geordnet: true }, { gleis: 1, wagen: reihe.filter((_, i) => i !== mitte), geordnet: true }],
  }
}

/** ein lösbares Rätsel: so lange gezogen, bis die Breitensuche eine Bestlösung im gesuchten Bereich findet */
export function raetselErzeugen(gruppe: GruppeId, groesse: Groesse, rnd: Zufall = Math.random, id = 'zufall', titel = 'Zufälliges Rätsel'): Raetsel {
  const e = ERZEUGEN[gruppe][groesse]
  let reserve: Raetsel | null = null
  for (let versuch = 0; versuch < 40; versuch++) {
    const v = vorschlag(gruppe, groesse, rnd)
    if (!v) continue
    const b = besteFahrten(v.anlage, v.start, v.ziel, 600_000)
    if (!b || b.fahrten === 0) continue
    const r: Raetsel = { id, gruppe, titel, ...v, beste: b.fahrten }
    if (b.fahrten >= e.von && b.fahrten <= e.bis) return r
    if (!reserve || Math.abs(b.fahrten - e.von) < Math.abs(reserve.beste - e.von)) reserve = r
  }
  return reserve ?? RAETSEL[0]
}

/** der Tag in der Schweiz als Text (JJJJ-MM-TT) */
export const heute = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
/**
 * das Tagesrätsel: für alle am selben Tag dasselbe (Startwert aus dem Datum), die Gruppe wechselt mit dem Tag, mittlere Grösse. Die Suche läuft auf dem
 * Gerät; mit demselben Startwert kommt überall dasselbe Rätsel heraus.
 */
export function tagesRaetsel(tag = heute()): Raetsel {
  let h = 2166136261
  for (const c of tag) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const tagNr = Math.round(Date.parse(`${tag}T12:00:00Z`) / 86_400_000)
  const gruppe = GRUPPEN[((tagNr % 4) + 4) % 4].id
  const [, m, d] = tag.split('-')
  return raetselErzeugen(gruppe, 'mittel', zufallMit(h), `tag-${tag}`, `Tagesrätsel ${Number(d)}.${Number(m)}.`)
}

/** Sterne nach Fahrten: drei mit der Bestlösung, zwei bis anderthalbmal so viele, sonst einer (gewählt) */
export const sterneVon = (fahrten: number, beste: number) => (fahrten <= beste ? 3 : fahrten <= Math.round(beste * 1.5) ? 2 : 1)
/** Punkte für die Historie: 100 mit der Bestlösung, sonst Bestlösung durch Fahrten mal 100 */
export const punkteVon = (fahrten: number, beste: number) => Math.round((100 * beste) / Math.max(beste, fahrten))

// ---- Fortschritt --------------------------------------------------------------------------------------------------------------------------

const SPEICHER = 'taktland.rangieren.v1'
/** beste: die wenigsten Fahrten je Rätsel; sterne: die meisten Sterne (mit Tipp einer weniger) */
export interface Fortschritt {
  beste: Record<string, number>; sterne: Record<string, number>; kind: boolean; zuletzt?: string
  /** das Tagesrätsel: Tag und die wenigsten Fahrten an diesem Tag */
  tag?: { datum: string; beste: number }
}
export function fortschrittLesen(): Fortschritt {
  try {
    const f = JSON.parse(localStorage.getItem(SPEICHER) ?? '{}') as Partial<Fortschritt>
    return {
      beste: f.beste && typeof f.beste === 'object' ? f.beste : {}, sterne: f.sterne && typeof f.sterne === 'object' ? f.sterne : {},
      kind: !!f.kind, zuletzt: typeof f.zuletzt === 'string' ? f.zuletzt : undefined,
      tag: f.tag && typeof f.tag.datum === 'string' && Number.isFinite(f.tag.beste) ? f.tag : undefined,
    }
  } catch { return { beste: {}, sterne: {}, kind: false } }
}

/** gelöst ist ein Rätsel, wenn es Sterne oder eine beste Zahl Fahrten hat (die erste Fassung merkte nur diese) */
export const geloestFrueher = (f: Fortschritt, id: string) => (f.sterne[id] ?? 0) > 0 || f.beste[id] !== undefined
/** die Levels der Reihe nach je Gruppe: offen ist das erste jeder Gruppe und jedes nach einem gelösten derselben Gruppe; für Kinder alle */
export const offen = (f: Fortschritt, id: string) => {
  const r = RAETSEL.find((x) => x.id === id)
  if (!r || f.kind) return true
  const l = raetselDerGruppe(r.gruppe), i = l.indexOf(r)
  return i <= 0 || geloestFrueher(f, l[i - 1].id)
}
export function fortschrittSchreiben(f: Fortschritt) {
  try { localStorage.setItem(SPEICHER, JSON.stringify(f)) } catch { /* ohne Speicher kein Fortschritt */ }
}

/**
 * «Stellwerk» (docs/spielideen.md, Abschnitt 2): die Logik ohne Darstellung. Ein Gleisbild aus Knoten und Kanten, Signale an Knoten mit einer
 * Fahrtrichtung, Fahrstrassen von Signal zu Signal (oder zur Ausfahrt, zum Prellbock), Züge nach einem kleinen Fahrplan. Alles fürs Spiel erfunden:
 * Gleisbilder, Orte, Fahrzeiten, Züge und Punkte; kein Abbild eines bestimmten Stellwerks oder Bahnhofs.
 *
 * Fahrtrichtung: jede Kante verbindet zwei Knoten mit verschiedenem x, ein Zug fährt nach rechts (+1) oder links (−1). Eine Fahrstrasse folgt von
 * ihrem Startsignal den Kanten in dessen Richtung, bis ein Signal derselben Richtung, eine Ausfahrt in dieser Richtung oder ein Prellbock kommt.
 * Weichen sind Knoten mit mehr als einer Kante auf einer Seite; sie stellen sich mit der Fahrstrasse selbst.
 * Eine Fahrstrasse belegt ihre Kanten und die Knoten dazwischen; sie lässt sich nicht stellen, wenn eines davon schon zu einer anderen gehört,
 * ein Zug darauf steht oder es gesperrt ist. Hinter dem Zug löst sie sich Stück für Stück auf.
 */

export type Dir = 1 | -1
export type ZugArt = 'IC' | 'IR' | 'RE' | 'S' | 'G'

export interface Knoten {
  id: string; x: number; y: number
  /** am Rand: hier kommen Züge in dieser Richtung herein */
  ein?: Dir
  /** am Rand: hier verlassen Züge in dieser Richtung das Bild */
  aus?: Dir
  /** Name der Strecke am Rand, etwa «Osten» */
  name?: string
  prellbock?: boolean
}
export interface Kante { id: string; a: string; b: string; gleis?: string; perron?: boolean }
export interface Signal { id: string; knoten: string; dir: Dir }

export interface PlanZug {
  name: string; art: ZugArt
  /** Randknoten, an dem er ankommt, und der, an dem er das Bild verlässt */
  von: string; nach: string
  /** gewünschtes Gleis (Reisezüge) */
  gleis?: string
  /** Ankunft am Einfahrsignal und Abfahrt laut Plan, Spielminuten; beim Güterzug die Durchfahrt am Ausfahrrand */
  an: number; ab: number
  /** Haltezeit am Perron, Minuten */
  halt?: number
  /** kommt so viele Minuten zu spät an (Störung), zählt nicht gegen einen */
  spaet?: number
}

export interface Sperre {
  res: string; von: number; bis: number; text: string
  /** dieses Gleis ist dadurch nicht oder nur halb erreichbar: eine Gleisänderung kostet dann nichts */
  gleis?: string
  /** Meldung, wenn sie endet */
  frei?: string
}

export interface Level {
  nr: number; name: string; kurz: string
  /** ein Satz zur Aufgabe */
  text: string
  knoten: Knoten[]
  kanten: Kante[]
  signale: [string, Dir][]
  zuege: PlanZug[]
  sperren?: Sperre[]
}

export interface Pt { x: number; y: number }
export interface Stueck { kante: string | null; x0: number; y0: number; x1: number; y1: number; l: number; c0: number }

export interface Fahrstrasse {
  id: string; start: string; ziel: string
  dir: Dir
  kanten: string[]; knotenFolge: string[]
  /** Belegung mit dem Abstand vom Start, ab dem sie hinter dem Zug frei wird */
  res: { key: string; bis: number }[]
  stuecke: Omit<Stueck, 'c0'>[]
  laenge: number
  gleis?: string; perron: boolean
  /** Ausfahrt: der Randknoten */
  aus?: string
  prellbock: boolean
}

export interface Netz {
  knoten: Map<string, Knoten>; kanten: Map<string, Kante>
  signale: Map<string, Signal>
  /** Signal an einem Knoten in einer Richtung */
  signalAn: (k: string, d: Dir) => Signal | undefined
  strassen: Fahrstrasse[]
  /** alle Ziele, auch Ausfahrt (aus:knoten) und Prellbock (pb:knoten) */
  breite: number; hoehe: number
}

export const sigId = (k: string, d: Dir) => `${k}${d > 0 ? '>' : '<'}`

function kanteVon(a: string, b: string, gleis?: string, perron?: boolean): Kante {
  return { id: `${a}-${b}`, a, b, ...(gleis ? { gleis } : {}), ...(perron ? { perron } : {}) }
}

export function netzBauen(lv: Level): Netz {
  const knoten = new Map(lv.knoten.map((k) => [k.id, k]))
  const kanten = new Map(lv.kanten.map((k) => [k.id, k]))
  const signale = new Map<string, Signal>()
  for (const [k, d] of lv.signale) signale.set(sigId(k, d), { id: sigId(k, d), knoten: k, dir: d })
  const signalAn = (k: string, d: Dir) => signale.get(sigId(k, d))
  const nachbarn = (k: string, d: Dir) => {
    const p = knoten.get(k)!
    return lv.kanten.filter((e) => e.a === k || e.b === k).map((e) => ({ e, o: e.a === k ? e.b : e.a }))
      .filter(({ o }) => (knoten.get(o)!.x - p.x) * d > 0)
  }
  const strassen: Fahrstrasse[] = []
  for (const s of signale.values()) {
    const suche = (k: string, weg: Kante[], folge: string[]) => {
      for (const { e, o } of nachbarn(k, s.dir)) {
        const w = [...weg, e], f = [...folge, o], ok = knoten.get(o)!
        let ziel: string | null = null
        if (signalAn(o, s.dir)) ziel = sigId(o, s.dir)
        else if (ok.aus === s.dir) ziel = `aus:${o}`
        else if (ok.prellbock) ziel = `pb:${o}`
        else if (ok.ein || ok.aus) continue
        if (ziel) strassen.push(strasseBauen(s, ziel, w, f))
        else suche(o, w, f)
      }
    }
    suche(s.knoten, [], [s.knoten])
  }
  function strasseBauen(s: Signal, ziel: string, w: Kante[], f: string[]): Fahrstrasse {
    const stuecke: Omit<Stueck, 'c0'>[] = []
    const res: { key: string; bis: number }[] = []
    let c = 0
    w.forEach((e, i) => {
      const p = knoten.get(f[i])!, q = knoten.get(f[i + 1])!
      const l = Math.hypot(q.x - p.x, q.y - p.y)
      if (i > 0) res.push({ key: `n:${f[i]}`, bis: c })
      stuecke.push({ kante: e.id, x0: p.x, y0: p.y, x1: q.x, y1: q.y, l })
      c += l
      res.push({ key: `k:${e.id}`, bis: c })
    })
    const letzte = w[w.length - 1]
    return {
      id: `${s.id}→${ziel}`, start: s.id, ziel, dir: s.dir, kanten: w.map((e) => e.id), knotenFolge: f, res, stuecke, laenge: c,
      gleis: letzte.gleis, perron: !!letzte.perron, aus: ziel.startsWith('aus:') ? ziel.slice(4) : undefined, prellbock: ziel.startsWith('pb:'),
    }
  }
  const xs = lv.knoten.map((k) => k.x), ys = lv.knoten.map((k) => k.y)
  return { knoten, kanten, signale, signalAn, strassen, breite: Math.max(...xs), hoehe: Math.max(...ys) + Math.min(...ys) }
}

/* ------------------------------------------------------------------ Levels ------------------------------------------------------------------ */

/** Hilfe: Gleis von a nach b mit Perron */
const gl = (a: string, b: string, gleis: string, perron = true) => kanteVon(a, b, gleis, perron)

/**
 * Kennenlernen (seit 2026-12-07, Michael: «Kannst du Stellwerk etwas vereinfachen?»): derselbe Kreuzungsbahnhof mit nur zwei Zügen, die Zeile «Was jetzt?»
 * führt Schritt für Schritt
 */
const L0: Level = {
  nr: 1, name: 'Kennenlernen', kurz: 'Zwei Züge kreuzen sich',
  text: 'Zwei Züge, ein Bahnhof. Die Zeile über dem Gleisbild sagt dir jeden Schritt.',
  knoten: [], kanten: [], signale: [],
  zuege: [
    { name: 'IR 15', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 0.5, ab: 6 },
    { name: 'IR 16', art: 'IR', von: 'O', nach: 'W', gleis: '2', an: 2.5, ab: 8 },
  ],
}

const L1: Level = {
  nr: 2, name: 'Kreuzungsbahnhof', kurz: 'Einspur, 2 Gleise',
  text: 'Eine einspurige Strecke, ein Bahnhof mit zwei Gleisen. Hier kreuzen sich die Züge aus Westen und Osten.',
  knoten: [
    { id: 'W', x: 0, y: 2, ein: 1, aus: -1, name: 'Westen' }, { id: 'A', x: 3, y: 2 },
    { id: 'G1w', x: 5, y: 1 }, { id: 'G1e', x: 13, y: 1 }, { id: 'G2w', x: 5, y: 3 }, { id: 'G2e', x: 13, y: 3 },
    { id: 'D', x: 15, y: 2 }, { id: 'O', x: 18, y: 2, ein: -1, aus: 1, name: 'Osten' },
  ],
  kanten: [kanteVon('W', 'A'), kanteVon('A', 'G1w'), kanteVon('A', 'G2w'), gl('G1w', 'G1e', '1'), gl('G2w', 'G2e', '2'),
    kanteVon('G1e', 'D'), kanteVon('G2e', 'D'), kanteVon('D', 'O')],
  signale: [['W', 1], ['O', -1], ['G1e', 1], ['G2e', 1], ['G1w', -1], ['G2w', -1]],
  zuege: [
    { name: 'IR 15', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 1, ab: 5 },
    { name: 'IR 16', art: 'IR', von: 'O', nach: 'W', gleis: '2', an: 2, ab: 6 },
    { name: 'S 7', art: 'S', von: 'W', nach: 'O', gleis: '1', an: 8, ab: 12 },
    { name: 'S 8', art: 'S', von: 'O', nach: 'W', gleis: '2', an: 9, ab: 13 },
    { name: 'IR 17', art: 'IR', von: 'W', nach: 'O', gleis: '2', an: 14, ab: 18 },
    { name: 'IR 18', art: 'IR', von: 'O', nach: 'W', gleis: '1', an: 15, ab: 19 },
  ],
}

const L2: Level = {
  nr: 3, name: 'Abzweigung', kurz: '3 Gleise, 3 Strecken',
  text: 'Im Osten zweigt eine Strecke nach Norden ab. Jeder Zug muss auf die richtige Strecke weiterfahren.',
  knoten: [
    { id: 'W', x: 0, y: 3, ein: 1, aus: -1, name: 'Westen' }, { id: 'A', x: 2.5, y: 3 },
    { id: 'G1w', x: 5, y: 1.5 }, { id: 'G1e', x: 13, y: 1.5 }, { id: 'G2w', x: 5, y: 3 }, { id: 'G2e', x: 13, y: 3 },
    { id: 'G3w', x: 5, y: 4.5 }, { id: 'G3e', x: 13, y: 4.5 },
    { id: 'D', x: 15.5, y: 3 }, { id: 'K', x: 17, y: 0.6 },
    { id: 'O', x: 19, y: 3, ein: -1, aus: 1, name: 'Osten' }, { id: 'N', x: 19, y: 0.6, ein: -1, aus: 1, name: 'Norden' },
  ],
  kanten: [kanteVon('W', 'A'), kanteVon('A', 'G1w'), kanteVon('A', 'G2w'), kanteVon('A', 'G3w'),
    gl('G1w', 'G1e', '1'), gl('G2w', 'G2e', '2'), gl('G3w', 'G3e', '3'),
    kanteVon('G1e', 'D'), kanteVon('G2e', 'D'), kanteVon('G3e', 'D'), kanteVon('D', 'O'), kanteVon('D', 'K'), kanteVon('K', 'N')],
  signale: [['W', 1], ['O', -1], ['N', -1], ['G1e', 1], ['G2e', 1], ['G3e', 1], ['G1w', -1], ['G2w', -1], ['G3w', -1]],
  zuege: [
    { name: 'IR 11', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 1, ab: 5 },
    { name: 'S 2', art: 'S', von: 'N', nach: 'W', gleis: '3', an: 2, ab: 6 },
    { name: 'RE 12', art: 'RE', von: 'O', nach: 'W', gleis: '2', an: 4, ab: 9 },
    { name: 'S 3', art: 'S', von: 'W', nach: 'N', gleis: '3', an: 8, ab: 12 },
    { name: 'IR 13', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 10, ab: 14 },
    { name: 'S 4', art: 'S', von: 'N', nach: 'W', gleis: '2', an: 11, ab: 15 },
    { name: 'RE 14', art: 'RE', von: 'O', nach: 'W', gleis: '3', an: 14, ab: 18 },
    { name: 'S 5', art: 'S', von: 'W', nach: 'N', gleis: '1', an: 16, ab: 20 },
  ],
}

const L3: Level = {
  nr: 4, name: 'Kopfbahnhof', kurz: '4 Gleise, Züge wenden',
  text: 'Alle Gleise enden am Prellbock. Ein Zug fährt ein, hält, wendet und fährt in dieselbe Richtung wieder hinaus.',
  knoten: [
    { id: 'NW', x: 0, y: 2.6, ein: 1, aus: -1, name: 'Nordwesten' }, { id: 'SW', x: 0, y: 4.4, ein: 1, aus: -1, name: 'Südwesten' },
    { id: 'A', x: 3, y: 3.5 },
    { id: 'G1w', x: 5.5, y: 0.5 }, { id: 'G1p', x: 14, y: 0.5, prellbock: true },
    { id: 'G2w', x: 5.5, y: 2.5 }, { id: 'G2p', x: 14, y: 2.5, prellbock: true },
    { id: 'G3w', x: 5.5, y: 4.5 }, { id: 'G3p', x: 14, y: 4.5, prellbock: true },
    { id: 'G4w', x: 5.5, y: 6.5 }, { id: 'G4p', x: 14, y: 6.5, prellbock: true },
  ],
  kanten: [kanteVon('NW', 'A'), kanteVon('SW', 'A'), kanteVon('A', 'G1w'), kanteVon('A', 'G2w'), kanteVon('A', 'G3w'), kanteVon('A', 'G4w'),
    gl('G1w', 'G1p', '1'), gl('G2w', 'G2p', '2'), gl('G3w', 'G3p', '3'), gl('G4w', 'G4p', '4')],
  signale: [['NW', 1], ['SW', 1], ['G1w', -1], ['G2w', -1], ['G3w', -1], ['G4w', -1]],
  zuege: [
    { name: 'IR 41', art: 'IR', von: 'NW', nach: 'NW', gleis: '1', an: 1, ab: 7, halt: 2 },
    { name: 'S 12', art: 'S', von: 'SW', nach: 'SW', gleis: '3', an: 2, ab: 8, halt: 2 },
    { name: 'RE 51', art: 'RE', von: 'NW', nach: 'SW', gleis: '2', an: 4, ab: 10, halt: 2 },
    { name: 'IR 43', art: 'IR', von: 'SW', nach: 'NW', gleis: '4', an: 6, ab: 12, halt: 2 },
    { name: 'S 14', art: 'S', von: 'SW', nach: 'SW', gleis: '3', an: 10, ab: 16, halt: 2 },
    { name: 'IR 45', art: 'IR', von: 'NW', nach: 'NW', gleis: '1', an: 11, ab: 17, halt: 2 },
    { name: 'RE 53', art: 'RE', von: 'NW', nach: 'SW', gleis: '2', an: 14, ab: 20, halt: 2 },
    { name: 'S 16', art: 'S', von: 'SW', nach: 'SW', gleis: '4', an: 15, ab: 21, halt: 2 },
  ],
}

/** Knoten an einer Doppelspur: nach rechts oben, nach links unten (Linksverkehr) */
const KNOTEN4: Pick<Level, 'knoten' | 'kanten' | 'signale'> = {
  knoten: [
    { id: 'WE', x: 0, y: 2, ein: 1, name: 'Westen' }, { id: 'WA', x: 0, y: 6, aus: -1 },
    { id: 'A', x: 2, y: 2 }, { id: 'B', x: 3.5, y: 6 },
    { id: 'G1w', x: 5, y: 1 }, { id: 'G1e', x: 14, y: 1 }, { id: 'G2w', x: 5, y: 3 }, { id: 'G2e', x: 14, y: 3 },
    { id: 'G3w', x: 5, y: 5 }, { id: 'G3e', x: 14, y: 5 }, { id: 'G4w', x: 5, y: 7 }, { id: 'G4e', x: 14, y: 7 },
    { id: 'H', x: 15.5, y: 6 }, { id: 'D', x: 17, y: 2 },
    { id: 'OA', x: 19, y: 2, aus: 1, name: 'Osten' }, { id: 'OE', x: 19, y: 6, ein: -1 },
  ],
  kanten: [kanteVon('WE', 'A'), kanteVon('A', 'G1w'), kanteVon('A', 'G2w'), kanteVon('A', 'B'), kanteVon('WA', 'B'), kanteVon('B', 'G3w'), kanteVon('B', 'G4w'),
    gl('G1w', 'G1e', '1'), gl('G2w', 'G2e', '2'), gl('G3w', 'G3e', '3'), gl('G4w', 'G4e', '4'),
    kanteVon('G1e', 'D'), kanteVon('G2e', 'D'), kanteVon('G3e', 'H'), kanteVon('G4e', 'H'), kanteVon('H', 'D'), kanteVon('H', 'OE'), kanteVon('D', 'OA')],
  signale: [['WE', 1], ['OE', -1], ['G1e', 1], ['G2e', 1], ['G3e', 1], ['G4e', 1], ['G3w', -1], ['G4w', -1]],
}

const L4: Level = {
  nr: 5, name: 'Knoten mit Güterzug', kurz: 'Doppelspur, Gütergleis',
  text: 'Eine Doppelspur: nach Osten oben, nach Westen unten. Die Güterzüge kreuzen dabei die Gegenrichtung; sie dürfen warten.',
  ...KNOTEN4,
  zuege: [
    { name: 'IR 21', art: 'IR', von: 'WE', nach: 'OA', gleis: '1', an: 1, ab: 5 },
    { name: 'S 4', art: 'S', von: 'OE', nach: 'WA', gleis: '3', an: 2, ab: 6 },
    { name: 'G 601', art: 'G', von: 'WE', nach: 'OA', an: 3, ab: 12 },
    { name: 'RE 31', art: 'RE', von: 'OE', nach: 'WA', gleis: '3', an: 7, ab: 11 },
    { name: 'IR 23', art: 'IR', von: 'WE', nach: 'OA', gleis: '2', an: 8, ab: 12 },
    { name: 'S 6', art: 'S', von: 'OE', nach: 'WA', gleis: '4', an: 10, ab: 14 },
    { name: 'IR 25', art: 'IR', von: 'WE', nach: 'OA', gleis: '1', an: 13, ab: 17 },
    { name: 'G 603', art: 'G', von: 'WE', nach: 'OA', an: 14, ab: 24 },
    { name: 'S 8', art: 'S', von: 'OE', nach: 'WA', gleis: '3', an: 16, ab: 20 },
    { name: 'RE 33', art: 'RE', von: 'OE', nach: 'WA', gleis: '4', an: 18, ab: 22 },
  ],
}

const L5: Level = {
  nr: 6, name: 'Störung', kurz: 'Gleise gesperrt, Verspätung',
  text: 'Derselbe Knoten, aber heute ist nicht alles da: gesperrte Gleise und ein verspäteter Zug. Plane um.',
  ...KNOTEN4,
  sperren: [
    { res: 'k:G3w-G3e', von: 0, bis: 13, text: 'Gleis 3 gesperrt (Bauarbeiten)' },
    { res: 'k:G1w-G1e', von: 12, bis: 40, text: 'Gleis 1 gesperrt (Fahrleitung beschädigt)' },
  ],
  zuege: [
    { name: 'IR 21', art: 'IR', von: 'WE', nach: 'OA', gleis: '1', an: 1, ab: 5 },
    { name: 'S 4', art: 'S', von: 'OE', nach: 'WA', gleis: '3', an: 2, ab: 6 },
    { name: 'IR 23', art: 'IR', von: 'WE', nach: 'OA', gleis: '2', an: 4, ab: 8, spaet: 4 },
    { name: 'G 601', art: 'G', von: 'WE', nach: 'OA', an: 5, ab: 14 },
    { name: 'RE 31', art: 'RE', von: 'OE', nach: 'WA', gleis: '4', an: 7, ab: 11 },
    { name: 'IR 25', art: 'IR', von: 'WE', nach: 'OA', gleis: '1', an: 12, ab: 16 },
    { name: 'S 6', art: 'S', von: 'OE', nach: 'WA', gleis: '3', an: 13, ab: 17 },
    { name: 'G 603', art: 'G', von: 'WE', nach: 'OA', an: 15, ab: 26 },
    { name: 'IR 27', art: 'IR', von: 'WE', nach: 'OA', gleis: '2', an: 18, ab: 22 },
    { name: 'S 8', art: 'S', von: 'OE', nach: 'WA', gleis: '4', an: 19, ab: 23 },
  ],
}

const L6: Level = {
  ...L2,
  nr: 7, name: 'Weichenstörung', kurz: 'Weichen lassen sich nicht stellen',
  text: 'Der Bahnhof mit der Abzweigung, aber zwei Weichen klemmen. Schau genau, welche Wege noch gehen, sonst bleibt ein Zug stecken.',
  sperren: [
    { res: 'k:A-G1w', von: 6, bis: 14, gleis: '1', text: 'Weichenstörung West: die Weiche bleibt auf Gleis 2', frei: 'Weiche West wieder in Ordnung' },
    { res: 'k:A-G3w', von: 6, bis: 14, gleis: '3', text: 'Weichenstörung West: die Weiche bleibt auf Gleis 2', frei: 'Weiche West wieder in Ordnung' },
    { res: 'k:G3e-D', von: 18, bis: 40, gleis: '3', text: 'Weichenstörung Ost: die Weiche lässt sich nicht nach Gleis 3 stellen', frei: 'Weiche Ost wieder in Ordnung' },
  ],
  zuege: [
    { name: 'IR 61', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 1, ab: 5 },
    { name: 'S 62', art: 'S', von: 'O', nach: 'W', gleis: '2', an: 2, ab: 6 },
    { name: 'S 63', art: 'S', von: 'N', nach: 'W', gleis: '3', an: 4, ab: 8 },
    { name: 'RE 64', art: 'RE', von: 'W', nach: 'N', gleis: '3', an: 8, ab: 12 },
    { name: 'IR 65', art: 'IR', von: 'O', nach: 'W', gleis: '1', an: 9, ab: 13 },
    { name: 'S 66', art: 'S', von: 'N', nach: 'W', gleis: '3', an: 11, ab: 15 },
    { name: 'IR 67', art: 'IR', von: 'W', nach: 'O', gleis: '1', an: 14, ab: 18 },
    { name: 'S 68', art: 'S', von: 'W', nach: 'N', gleis: '2', an: 16, ab: 20 },
    { name: 'RE 69', art: 'RE', von: 'O', nach: 'W', gleis: '3', an: 18, ab: 22 },
  ],
}

L0.knoten = L1.knoten; L0.kanten = L1.kanten; L0.signale = L1.signale

export const LEVELS: Level[] = [L0, L1, L2, L3, L4, L5, L6]

/* --------------------------------------------------------------- Simulation --------------------------------------------------------------- */

/** Länge eines Zugs in Einheiten des Gleisbilds (gewählt) */
export const ZUG_L = 2.6
/** Tempo in Einheiten je Spielminute, Anfahren und Bremsen je Minute² (gewählt) */
const V_REISE = 10, V_GUETER = 7, ANFAHREN = 24, BREMSEN = 30
/** Halt am Perron, Minuten (gewählt) */
export const HALT_MIN = 1
/** so viele Minuten vorher wird eine Störung angekündigt (gewählt) */
export const ANGEKUENDIGT = 4
/** so lange darf ein Güterzug über seinen Plan hinaus brauchen, ohne Punkte zu kosten (gewählt) */
export const GUETER_TOLERANZ = 5
/** Punkte je Zug und Abzug je Minute Verspätung, für eine Gleisänderung (gewählt) */
export const PUNKTE_ZUG = 100, ABZUG_MIN = 20, ABZUG_GUETER_MIN = 10, ABZUG_GLEIS = 20

export type ZugStatus = 'erwartet' | 'wartet' | 'faehrt' | 'haelt' | 'fertig'

export interface Zug {
  nr: number; plan: PlanZug
  status: ZugStatus
  /** liegt im Bild (sonst wartet er vor dem Einfahrsignal) */
  imBild: boolean
  bahn: Stueck[]
  kopf: number; v: number; dir: Dir
  /** das Ziel am Ende der Fahrerlaubnis: Signal, «aus:…» oder «pb:…» */
  naechstes: string
  haltFaellig: boolean; gehalten: boolean
  haltBis?: number
  gleisIst?: string
  /** Wartezeit vor Rot jetzt und insgesamt, Minuten */
  warteJetzt: number; warteSumme: number
  abfahrt?: number; ende?: number
  punkte?: number; verspaetung?: number
  /** hielt an einem anderen Gleis als gewünscht, ohne dass dieses gesperrt war */
  gleisAenderung?: boolean
  /** warum er die gestellte Fahrstrasse nicht nimmt */
  hinweis?: string
}

export interface Gestellt { fs: Fahrstrasse; zug: number | null; off: number; frei: boolean[] }

export interface Spiel {
  lv: Level; netz: Netz; t: number; ruhig: boolean
  zuege: Zug[]; gestellt: Gestellt[]
  fertig: boolean
  /** Meldungen für die Anzeige; die Darstellung holt sie ab */
  meldungen: string[]
}

export function spielNeu(lv: Level, ruhig: boolean): Spiel {
  const netz = netzBauen(lv)
  const zuege: Zug[] = lv.zuege.map((p, nr) => {
    const k = netz.knoten.get(p.von)!
    const d = k.ein!
    return {
      nr, plan: p, status: 'erwartet', imBild: false, bahn: [], kopf: 0, v: 0, dir: d, naechstes: sigId(p.von, d),
      haltFaellig: false, gehalten: false, warteJetzt: 0, warteSumme: 0,
    }
  })
  return { lv, netz, t: 0, ruhig, zuege, gestellt: [], fertig: false, meldungen: [] }
}

export const istGueter = (z: Zug) => z.plan.art === 'G'
export const ankunft = (p: PlanZug) => p.an + (p.spaet ?? 0)
export const bahnLaenge = (b: Stueck[]) => (b.length ? b[b.length - 1].c0 + b[b.length - 1].l : 0)

function anhaengen(b: Stueck[], s: Omit<Stueck, 'c0'>) { b.push({ ...s, c0: bahnLaenge(b) }) }

/** Punkt auf der Bahn im Abstand s */
export function punktAuf(b: Stueck[], s: number): Pt {
  for (const p of b) {
    if (s <= p.c0 + p.l || p === b[b.length - 1]) {
      const f = p.l ? Math.max(0, Math.min(1, (s - p.c0) / p.l)) : 0
      return { x: p.x0 + (p.x1 - p.x0) * f, y: p.y0 + (p.y1 - p.y0) * f }
    }
  }
  return { x: 0, y: 0 }
}
/** die Punkte des Zugs von hinten nach vorne */
export function zugPunkte(z: Zug): Pt[] {
  const a = z.kopf - ZUG_L, e = z.kopf
  const pts: Pt[] = [punktAuf(z.bahn, a)]
  for (const p of z.bahn) if (p.c0 > a && p.c0 < e) pts.push({ x: p.x0, y: p.y0 })
  pts.push(punktAuf(z.bahn, e))
  return pts
}

/** Kanten, auf denen ein Zug steht */
export function besetzt(s: Spiel): Map<string, number> {
  const m = new Map<string, number>()
  for (const z of s.zuege) {
    if (!z.imBild || z.status === 'fertig') continue
    const a = z.kopf - ZUG_L, e = z.kopf
    for (const p of z.bahn) if (p.kante && p.c0 < e - 1e-6 && p.c0 + p.l > a + 1e-6) m.set(p.kante, z.nr)
  }
  return m
}
/** reservierte Belegungen der gestellten Fahrstrassen */
export function reserviert(s: Spiel): Map<string, Gestellt> {
  const m = new Map<string, Gestellt>()
  for (const g of s.gestellt) g.fs.res.forEach((r, i) => { if (!g.frei[i]) m.set(r.key, g) })
  return m
}
/** Störungen, die bald beginnen */
export function angekuendigt(s: Spiel): Sperre[] {
  return (s.lv.sperren ?? []).filter((sp) => s.t < sp.von && s.t >= sp.von - ANGEKUENDIGT)
}
export function gesperrt(s: Spiel): Map<string, Sperre> {
  const m = new Map<string, Sperre>()
  for (const sp of s.lv.sperren ?? []) if (s.t >= sp.von && s.t < sp.bis) m.set(sp.res, sp)
  return m
}

/** der Zug, der als Nächster vor diesem Signal steht oder dorthin fährt (auch einer, der noch erwartet wird) */
export function zugVor(s: Spiel, signal: string): Zug | undefined {
  return s.zuege.filter((z) => z.status !== 'fertig' && z.naechstes === signal && !s.gestellt.some((g) => g.zug === z.nr && g.fs.start === signal))
    .sort((a, b) => ankunft(a.plan) - ankunft(b.plan) || a.nr - b.nr)[0]
}

/** passt die Fahrstrasse zu diesem Zug? sonst der Grund */
function passtZu(z: Zug, fs: Fahrstrasse): string | null {
  if (fs.aus && fs.aus !== z.plan.nach) return `${z.plan.name} fährt nach ${zielName(z)}, nicht hier hinaus.`
  if (!istGueter(z) && !z.gehalten && !fs.perron && !fs.aus) return `${z.plan.name} braucht ein Gleis mit Perron.`
  return null
}
export function zielName(z: Zug, netz?: Netz): string {
  const n = netz?.knoten.get(z.plan.nach)?.name
  return n ?? NACH_NAME[z.plan.nach] ?? z.plan.nach
}
/** Namen der Ausfahrten ohne eigenen Namen am Randknoten */
const NACH_NAME: Record<string, string> = { WA: 'Westen', OA: 'Osten', W: 'Westen', O: 'Osten', N: 'Norden', NW: 'Nordwesten', SW: 'Südwesten' }

export type StellErgebnis = { ok: true; text: string } | { ok: false; text: string }

/** eine Fahrstrasse stellen */
/** lässt sich die Fahrstrasse jetzt stellen? sonst der Grund in einfachen Worten */
export function pruefen(s: Spiel, fs: Fahrstrasse): string | null {
  if (s.gestellt.some((g) => g.fs.start === fs.start)) return 'Dieser Zug hat seinen Weg schon.'
  const sp = gesperrt(s)
  for (const r of fs.res) {
    const x = sp.get(r.key)
    if (x) return `Geht nicht: ${x.text}.`
  }
  const bel = besetzt(s)
  for (const k of fs.kanten) if (bel.has(k)) return `Geht gerade nicht: dort steht ${s.zuege[bel.get(k)!].plan.name}.`
  const res = reserviert(s)
  for (const r of fs.res) if (res.has(r.key)) return 'Geht gerade nicht: der Weg kreuzt einen gelben. Warte, bis er frei ist.'
  const z = zugVor(s, fs.start)
  if (z) { const grund = passtZu(z, fs); if (grund) return grund }
  return null
}

/** eine Fahrstrasse stellen */
export function stellen(s: Spiel, fs: Fahrstrasse): StellErgebnis {
  const grund = pruefen(s, fs)
  if (grund) return { ok: false, text: grund }
  const z = zugVor(s, fs.start)
  s.gestellt.push({ fs, zug: null, off: 0, frei: fs.res.map(() => false) })
  return { ok: true, text: z ? `Fahrstrasse für ${z.plan.name} gestellt.` : 'Fahrstrasse gestellt.' }
}

/** die Fahrstrassen ab diesem Signal, die sich jetzt stellen lassen */
export function moeglich(s: Spiel, start: string): Fahrstrasse[] {
  return s.netz.strassen.filter((f) => f.start === start && !pruefen(s, f))
}

/** eine noch nicht befahrene Fahrstrasse auflösen */
export function aufloesen(s: Spiel, start: string): boolean {
  const i = s.gestellt.findIndex((g) => g.fs.start === start && g.zug === null)
  if (i < 0) return false
  s.gestellt.splice(i, 1)
  return true
}

/** darf der Zug jetzt über das Signal vor ihm hinaus? */
function darfWeiter(s: Spiel, z: Zug): boolean {
  if (z.status === 'haelt' || z.status === 'fertig' || z.status === 'erwartet' || z.haltFaellig) return false
  if (z.naechstes.startsWith('aus:') || z.naechstes.startsWith('pb:')) return false
  if (!istGueter(z) && z.gehalten && !s.ruhig && s.t < z.plan.ab) return false
  return true
}

/**
 * Züge, die jetzt auf eine Fahrstrasse warten (oder gleich warten): vor dem Einfahrsignal, bereit zur Abfahrt (eine Minute vorher) oder auf dem Weg
 * zu einem Signal ohne Fahrstrasse; die dringendsten zuerst. Für die Zeile «Was jetzt?»
 */
export function brauchtFahrstrasse(s: Spiel): Zug[] {
  return s.zuege.filter((z) => {
    if (z.status === 'fertig' || z.status === 'erwartet' || z.status === 'haelt' || z.haltFaellig) return false
    if (!s.netz.signale.has(z.naechstes) || s.gestellt.some((g) => g.fs.start === z.naechstes) || zugVor(s, z.naechstes) !== z) return false
    if (!istGueter(z) && z.gehalten && !s.ruhig && s.t < z.plan.ab - 1) return false
    return true
  }).sort((a, b) => (a.gehalten ? a.plan.ab : ankunft(a.plan)) - (b.gehalten ? b.plan.ab : ankunft(b.plan)))
}

function steht(z: Zug) { return z.kopf >= bahnLaenge(z.bahn) - 1e-4 }

function zugNimmt(s: Spiel, z: Zug, g: Gestellt) {
  const fs = g.fs
  if (!z.imBild) {
    const k = s.netz.knoten.get(z.plan.von)!
    const lz = ZUG_L + 0.6
    z.bahn = []
    anhaengen(z.bahn, { kante: null, x0: k.x - fs.dir * lz, y0: k.y, x1: k.x, y1: k.y, l: lz })
    z.kopf = lz; z.imBild = true
  }
  g.zug = z.nr
  g.off = bahnLaenge(z.bahn)
  for (const st of fs.stuecke) anhaengen(z.bahn, st)
  if (fs.aus) {
    const k = s.netz.knoten.get(fs.aus)!
    anhaengen(z.bahn, { kante: null, x0: k.x, y0: k.y, x1: k.x + fs.dir * (ZUG_L + 1), y1: k.y, l: ZUG_L + 1 })
  }
  z.dir = fs.dir
  z.naechstes = fs.ziel
  z.haltFaellig = !istGueter(z) && !z.gehalten && fs.perron && !fs.aus
  if (z.gehalten && z.abfahrt === undefined) z.abfahrt = s.t
  z.status = 'faehrt'
  z.warteJetzt = 0
  z.hinweis = undefined
}

/** am Prellbock: der Zug wendet, sein Ende wird der Kopf, er fährt bis vor das Signal am anderen Ende des Gleises */
function wenden(s: Spiel, z: Zug) {
  const a = z.kopf - ZUG_L, e = z.kopf
  // die Stücke unter dem Zug, mit ihrer Kante
  const teile: { kante: string | null; p: Pt; q: Pt }[] = []
  for (const p of z.bahn) {
    const s0 = Math.max(p.c0, a), s1 = Math.min(p.c0 + p.l, e)
    if (s1 - s0 > 1e-6) teile.push({ kante: p.kante, p: punktAuf([p], s0), q: punktAuf([p], s1) })
  }
  // die Belegung der alten Fahrstrasse geht an den Zug selbst über
  s.gestellt = s.gestellt.filter((g) => g.zug !== z.nr)
  const neu: Stueck[] = []
  for (const t of teile.reverse()) anhaengen(neu, { kante: t.kante, x0: t.q.x, y0: t.q.y, x1: t.p.x, y1: t.p.y, l: Math.hypot(t.p.x - t.q.x, t.p.y - t.q.y) })
  const d = (-z.dir) as Dir
  const kante = neu[neu.length - 1]?.kante ?? teile[0]?.kante
  const k = s.netz.kanten.get(kante!)!
  const ka = s.netz.knoten.get(k.a)!, kb = s.netz.knoten.get(k.b)!
  const vorne = (kb.x - ka.x) * d > 0 ? kb : ka
  const kopf = neu.length ? { x: neu[neu.length - 1].x1, y: neu[neu.length - 1].y1 } : punktAuf(z.bahn, a)
  anhaengen(neu, { kante: k.id, x0: kopf.x, y0: kopf.y, x1: vorne.x, y1: vorne.y, l: Math.hypot(vorne.x - kopf.x, vorne.y - kopf.y) })
  z.bahn = neu; z.kopf = bahnLaenge(neu) - neu[neu.length - 1].l; z.v = 0; z.dir = d
  const sig = s.netz.signalAn(vorne.id, d)
  z.naechstes = sig ? sig.id : `pb:${vorne.id}`
}

/** war das gewünschte Gleis in dieser Zeit gesperrt? dann kostet die Gleisänderung nichts */
export function gleisWarGesperrt(s: Spiel, gleis: string, von: number, bis: number): boolean {
  const k = s.lv.kanten.find((e) => e.gleis === gleis)
  return (s.lv.sperren ?? []).some((sp) => (sp.gleis === gleis || (!!k && sp.res === `k:${k.id}`)) && sp.von < bis && sp.bis > von)
}

function punkteRechnen(s: Spiel, z: Zug) {
  const p = z.plan
  if (istGueter(z)) {
    const d = Math.max(0, (z.ende ?? s.t) - (p.ab + (p.spaet ?? 0)) - GUETER_TOLERANZ)
    z.verspaetung = d
    z.punkte = Math.max(0, Math.round(PUNKTE_ZUG - ABZUG_GUETER_MIN * Math.floor(d)))
  } else {
    const d = Math.max(0, (z.abfahrt ?? s.t) - (p.ab + (p.spaet ?? 0)))
    z.verspaetung = d
    z.gleisAenderung = !!(p.gleis && z.gleisIst && z.gleisIst !== p.gleis && !gleisWarGesperrt(s, p.gleis, ankunft(p), z.abfahrt ?? s.t))
    z.punkte = Math.max(0, Math.round(PUNKTE_ZUG - ABZUG_MIN * Math.floor(d) - (z.gleisAenderung ? ABZUG_GLEIS : 0)))
  }
}

/** einen Schritt weiter, dt in Spielminuten */
export function schritt(s: Spiel, dtGesamt: number) {
  if (s.fertig) return
  let rest = dtGesamt
  while (rest > 1e-9) {
    const dt = Math.min(rest, 0.02)
    rest -= dt
    einSchritt(s, dt)
    if (s.fertig) return
  }
}

function einSchritt(s: Spiel, dt: number) {
  const tVor = s.t
  s.t += dt
  // Sperren beginnen und enden
  for (const sp of s.lv.sperren ?? []) {
    if (sp.von >= ANGEKUENDIGT && tVor < sp.von - ANGEKUENDIGT && s.t >= sp.von - ANGEKUENDIGT) s.meldungen.push(`Angekündigt ab ${uhr(sp.von)}: ${sp.text}.`)
    if (tVor < sp.von && s.t >= sp.von) s.meldungen.push(`Störung: ${sp.text}.`)
    if (tVor < sp.bis && s.t >= sp.bis) s.meldungen.push(sp.frei ? `${sp.frei}.` : `Wieder frei: ${sp.text.replace(/ gesperrt.*$/, '')}.`)
  }
  // Ankünfte
  for (const z of s.zuege) {
    if (z.status === 'erwartet' && s.t >= ankunft(z.plan)) {
      z.status = 'wartet'
      if (z.plan.spaet && tVor < ankunft(z.plan)) s.meldungen.push(`${z.plan.name} ist ${z.plan.spaet} Minuten verspätet eingetroffen.`)
    }
  }
  // Fahrstrassen an Züge geben
  const reihe = [...s.zuege].sort((a, b) => ankunft(a.plan) - ankunft(b.plan) || a.nr - b.nr)
  for (const g of s.gestellt) {
    if (g.zug !== null) continue
    const z = reihe.find((x) => x.status !== 'fertig' && x.naechstes === g.fs.start)
    if (!z || !darfWeiter(s, z)) continue
    if (!z.imBild && z.status !== 'wartet') continue
    const grund = passtZu(z, g.fs)
    if (grund) { if (z.hinweis !== grund) { z.hinweis = grund; s.meldungen.push(grund) } continue }
    zugNimmt(s, z, g)
  }
  // Fahren
  for (const z of s.zuege) {
    if (z.status === 'wartet' && !z.imBild) { if (!s.ruhig) { z.warteJetzt += dt; z.warteSumme += dt } continue }
    if (z.status === 'haelt') {
      if (s.t >= (z.haltBis ?? 0)) {
        z.gehalten = true; z.haltFaellig = false; z.status = 'faehrt'
        if (z.naechstes.startsWith('pb:')) wenden(s, z)
      }
      continue
    }
    if (z.status !== 'faehrt') continue
    const ende = bahnLaenge(z.bahn)
    const vmax = istGueter(z) ? V_GUETER : V_REISE
    const restWeg = ende - z.kopf
    const vBrems = Math.sqrt(Math.max(0, 2 * BREMSEN * restWeg))
    const vZiel = Math.min(vmax, vBrems)
    z.v = z.v < vZiel ? Math.min(vZiel, z.v + ANFAHREN * dt) : vZiel
    z.kopf = Math.min(ende, z.kopf + Math.max(z.v, restWeg > 0.002 ? 0.3 : 0) * dt)
    if (steht(z)) {
      z.v = 0
      if (z.naechstes.startsWith('aus:')) {
        z.status = 'fertig'; z.ende = s.t; z.imBild = false
        punkteRechnen(s, z)
        continue
      }
      if (z.haltFaellig) {
        z.status = 'haelt'
        z.haltBis = s.t + (s.ruhig ? 0.6 : z.plan.halt ?? HALT_MIN)
        const g = s.gestellt.find((x) => x.zug === z.nr && x.fs.ziel === z.naechstes)
        z.gleisIst = g?.fs.gleis
        continue
      }
      if (darfWeiter(s, z) && !s.ruhig) { z.warteJetzt += dt; z.warteSumme += dt }
    }
  }
  // hinter den Zügen auflösen
  for (const g of s.gestellt) {
    if (g.zug === null) continue
    const z = s.zuege[g.zug]
    const hinten = z.status === 'fertig' ? Infinity : z.kopf - ZUG_L
    g.fs.res.forEach((r, i) => { if (!g.frei[i] && hinten >= g.off + r.bis - 1e-6) g.frei[i] = true })
  }
  s.gestellt = s.gestellt.filter((g) => g.frei.some((f) => !f))
  if (s.zuege.every((z) => z.status === 'fertig')) s.fertig = true
}

export interface Bilanz { punkte: number; moeglich: number; puenktlich: number; reisezuege: number; sterne: number }

/** pünktlich heisst hier: weniger als eine Minute zu spät (fürs Spiel gewählt) */
export function bilanz(s: Spiel): Bilanz {
  const moeglich = s.zuege.length * PUNKTE_ZUG
  const punkte = s.zuege.reduce((a, z) => a + (z.punkte ?? 0), 0)
  const reise = s.zuege.filter((z) => !istGueter(z))
  const puenktlich = reise.filter((z) => (z.verspaetung ?? 99) < 1).length
  const anteil = punkte / moeglich
  const sterne = anteil >= 0.9 ? 3 : anteil >= 0.7 ? 2 : anteil >= 0.4 ? 1 : 0
  return { punkte, moeglich, puenktlich, reisezuege: reise.length, sterne }
}

/* --------------------------------------------------------------- Fortschritt --------------------------------------------------------------- */

const SCHLUESSEL = 'taktland.stellwerk.v1'
export interface Fortschritt { beste: Record<number, { punkte: number; sterne: number }> }

export function fortschrittLesen(): Fortschritt {
  try {
    const f = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') as Partial<Fortschritt>
    return { beste: f && typeof f.beste === 'object' && f.beste ? f.beste : {} }
  } catch { return { beste: {} } }
}
export function fortschrittMerken(nr: number, punkte: number, sterne: number): Fortschritt {
  const f = fortschrittLesen()
  const alt = f.beste[nr]
  if (!alt || punkte > alt.punkte) f.beste[nr] = { punkte, sterne: Math.max(sterne, alt?.sterne ?? 0) }
  else if (sterne > alt.sterne) f.beste[nr] = { ...alt, sterne }
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(f)) } catch { /* ohne Speicher kein Fortschritt */ }
  return f
}
/** ein Level ist offen, wenn es das erste ist oder das davor mindestens einen Stern hat */
export function offen(f: Fortschritt, nr: number): boolean {
  return nr === 1 || (f.beste[nr - 1]?.sterne ?? 0) >= 1
}

/** Uhrzeit des Spiels: es beginnt um 6 Uhr (gewählt) */
export function uhr(min: number): string {
  const m = Math.floor(6 * 60 + min)
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Spielminuten auf die halbe Minute, etwa «1½ Min.» (seit 2026-12-06 statt «1:30», das wie Sekunden aussah) */
export function minSek(min: number): string {
  const h = Math.round(min * 2) / 2
  if (h < 0.5) return 'unter ½ Min.'
  const ganz = Math.floor(h)
  return `${ganz || ''}${h - ganz ? '½' : ''} Min.`
}

/* ------------------------------------------------- Auto-Spieler und zufälliger Fahrplan ------------------------------------------------- */

/** führt die Fahrstrasse von diesem Ziel aus (über höchstens vier weitere) zur Ausfahrt? */
function fuehrtNach(s: Spiel, ziel: string, nach: string, tiefe = 0): boolean {
  if (ziel === `aus:${nach}`) return true
  if (tiefe > 4) return false
  const sp = gesperrt(s)
  return s.netz.strassen.some((f) => f.start === ziel && !f.res.some((x) => sp.has(x.key)) && fuehrtNach(s, f.ziel, nach, tiefe + 1))
}

/**
 * ein einfacher Spieler, der jedem Zug die nächste passende Fahrstrasse stellt (Wunschgleis zuerst, die Ausfahrt erst kurz vor der Abfahrt); damit
 * prüft der zufällige Fahrplan, ob er sich lösen lässt
 */
export function autoZug(s: Spiel) {
  for (const z of s.zuege) {
    if (z.status === 'fertig' || z.status === 'erwartet') continue
    const sig = z.naechstes
    if (!s.netz.signale.has(sig) || s.gestellt.some((g) => g.fs.start === sig) || zugVor(s, sig) !== z) continue
    if (!istGueter(z) && (z.haltFaellig || z.status === 'haelt' || (z.gehalten && !s.ruhig && s.t < z.plan.ab - 0.4))) continue
    const sp = gesperrt(s)
    const kand = s.netz.strassen.filter((f) => f.start === sig && !f.res.some((x) => sp.has(x.key)) && (f.ziel === `aus:${z.plan.nach}` || f.prellbock || fuehrtNach(s, f.ziel, z.plan.nach)))
      .sort((a, b) => Number(b.gleis === z.plan.gleis) - Number(a.gleis === z.plan.gleis) || Number(!!b.aus) - Number(!!a.aus))
    for (const f of kand) if (stellen(s, f).ok) break
  }
}

export function autoSpielen(lv: Level, bis = 90): Bilanz {
  const s = spielNeu(lv, false)
  while (!s.fertig && s.t < bis) { autoZug(s); schritt(s, 0.05) }
  return bilanz(s)
}

function zufall(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * ein zufälliger Fahrplan auf dem Gleisbild eines Levels (seit 2026-12-06, für Level 1 und 2): Züge von zufälligen Rändern zu einer Ausfahrt der
 * Gegenseite, Wunschgleis zufällig, Abstände 1 bis 3 Minuten, Abfahrt 4 bis 5 Minuten nach der Ankunft (gewählt); behalten wird nur ein Fahrplan,
 * den der einfache Spieler mit mindestens 90 % der Punkte schafft, damit er sich sicher lösen lässt
 */
export function zufallsLevel(basis: Level, seed = Date.now()): Level {
  const r = zufall(seed)
  const wahl = <T,>(l: T[]) => l[Math.floor(r() * l.length)]
  const ein = basis.knoten.filter((k) => k.ein)
  const gleise = basis.kanten.filter((e) => e.perron).map((e) => e.gleis!)
  const n = basis.zuege.length
  let bestes: Level | null = null, besteAnteil = -1
  for (let versuch = 0; versuch < 40; versuch++) {
    const nummern = new Set<number>()
    const zuege: PlanZug[] = []
    let t = 1
    for (let i = 0; i < n; i++) {
      const von = wahl(ein)
      const nach = wahl(basis.knoten.filter((k) => k.aus === von.ein))
      const art = wahl<ZugArt>(['IR', 'IR', 'S', 'S', 'RE'])
      let nr = 10 + Math.floor(r() * 89)
      while (nummern.has(nr)) nr = 10 + Math.floor(r() * 89)
      nummern.add(nr)
      zuege.push({ name: `${art} ${nr}`, art, von: von.id, nach: nach.id, gleis: wahl(gleise), an: t, ab: t + 4 + Math.round(r()) })
      t += wahl([1, 1, 2, 2, 3])
    }
    const lv: Level = { ...basis, zuege, text: `${basis.text} Heute mit einem zufälligen Fahrplan.` }
    const b = autoSpielen(lv)
    const anteil = b.punkte / b.moeglich
    if (anteil > besteAnteil) { bestes = lv; besteAnteil = anteil }
    if (anteil >= 0.9) break
  }
  return bestes!
}

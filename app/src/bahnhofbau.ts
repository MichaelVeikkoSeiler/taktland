/**
 * Bahnhof gestalten (Michael, 2026-12-06: «hammermässig spannend»): ein Aufbauspiel um den Bahnhof selbst. Auf einem Raster liegen fest die Gleise, die
 * Bushaltestelle und der Ausgang zur Stadt; man baut Perrons, Unterführungen, Passerellen, Treppen, Rampen, Lifte und mehr. Im Betrieb kommen Züge nach
 * Fahrplan, Fahrgäste steigen aus und gehen über die Wegsuche (Dijkstra auf dem Raster, je Feld drei Ebenen: oben, unten, darüber) zu Bus, Stadt oder Zug.
 * Alles erfunden: Bahnhöfe, Fahrpläne, Fahrgäste, Gehzeiten, Kosten und Regeln sind fürs Spiel gewählt, keine Wirklichkeit.
 * Logik hier, die Darstellung in komponenten/BahnhofBauen.tsx und komponenten/BahnhofBauBrett.tsx.
 */

// ---------- Raster und Bauten ----------

/** fester Grund je Feld: Boden (bebaubar), Gleis, Haus (Deko), Stadtausgang, Bushaltestelle */
export type Grund = 'boden' | 'gleis' | 'haus' | 'stadt' | 'bus'
export type Belag = 'perron' | 'weg'
export type Moebel = 'automat' | 'kiosk' | 'velo' | 'bank'
export type Zugang = 'treppe' | 'rampe' | 'lift'
/** was auf einem Feld gebaut ist: Belag, Möbel, Unterführung darunter (u), Passerelle darüber (p), Zugang zwischen den Ebenen (z) */
/** d: Perrondach über dem Perron (seit der zweiten Runde) */
export interface Bau { b?: Belag; m?: Moebel; u?: 1; p?: 1; z?: Zugang; d?: 1 }
export type Werkzeug = Belag | Moebel | Zugang | 'unterfuehrung' | 'passerelle' | 'dach' | 'abriss'

/** Preise in Franken, fürs Spiel gewählt */
export const PREIS: Record<Exclude<Werkzeug, 'abriss'>, number> = {
  perron: 200, weg: 40, dach: 150, unterfuehrung: 500, passerelle: 400, treppe: 300, rampe: 600, lift: 1500,
  automat: 400, kiosk: 900, velo: 500, bank: 80,
}
export const WERKZEUG_NAME: Record<Werkzeug, string> = {
  perron: 'Perron', weg: 'Wegplatten', dach: 'Perrondach', unterfuehrung: 'Unterführung', passerelle: 'Passerelle', treppe: 'Treppe', rampe: 'Rampe', lift: 'Lift',
  automat: 'Billettautomat', kiosk: 'Kiosk', velo: 'Velostation', bank: 'Sitzbank', abriss: 'Abreissen',
}
export const WERKZEUG_KURZ: Record<Werkzeug, string> = {
  perron: 'Perron', weg: 'Weg', dach: 'Dach', unterfuehrung: 'Unterführung', passerelle: 'Passerelle', treppe: 'Treppe', rampe: 'Rampe', lift: 'Lift',
  automat: 'Automat', kiosk: 'Kiosk', velo: 'Velo', bank: 'Bank', abriss: 'Abreissen',
}
/** Linien zum Ziehen: diese Werkzeuge malen über mehrere Felder */
export const ZIEHBAR: Werkzeug[] = ['perron', 'weg', 'dach', 'unterfuehrung', 'passerelle', 'abriss']

export function kostenVon(b: Bau | undefined): number {
  if (!b) return 0
  return (b.b ? PREIS[b.b] : 0) + (b.m ? PREIS[b.m] : 0) + (b.u ? PREIS.unterfuehrung : 0) + (b.p ? PREIS.passerelle : 0) + (b.z ? PREIS[b.z] : 0) + (b.d ? PREIS.dach : 0)
}
export const gesamtKosten = (bau: Bau[]) => bau.reduce((s, b) => s + kostenVon(b), 0)

// ---------- Levels ----------

export interface Zug { id: string; gleis: number; von: 'W' | 'O'; an: number; ab: number; x0: number; laenge: number }
export interface Bus { id: string; an: number; ab: number }
export type Quelle = { art: 'zug'; id: string } | { art: 'bus'; id: string } | { art: 'stadt' }
export type Ziel = { art: 'zug'; id: string } | { art: 'bus'; id: string } | { art: 'stadt' }
export interface Strom { von: Quelle; nach: Ziel; n: number }

export interface Level {
  nr: number; titel: string; ziel: string
  /** Karte: H Haus, S Stadtausgang, B Bushaltestelle, = Gleis, . Boden */
  karte: string[]
  budget: number; dauer: number; start: string
  zuege: Zug[]; busse: Bus[]; stroeme: Strom[]
  /** Anteil der Fahrgäste, die stufenlos gehen müssen (Rollstuhl, Kinderwagen) */
  stufenlos: number
  /** Anteil, der aus der Stadt kommend ein Billett braucht */
  billett: number
  /** Anteil, der mit dem Velo von der Stadt kommt oder in die Stadt fährt */
  velo: number
  /** es regnet: Wartende ohne Dach werden unzufrieden */
  regen?: boolean
  werkzeuge: Werkzeug[]
  seed: number
}

const GRUND_W: Werkzeug[] = ['perron', 'weg', 'unterfuehrung', 'treppe', 'bank']
const MIT_PASS: Werkzeug[] = [...GRUND_W, 'passerelle', 'automat', 'kiosk']
const MIT_LIFT: Werkzeug[] = [...MIT_PASS, 'rampe', 'lift']
const ALLE_W: Werkzeug[] = ['perron', 'weg', 'dach', 'unterfuehrung', 'passerelle', 'treppe', 'rampe', 'lift', 'automat', 'kiosk', 'velo', 'bank']

/** Zeit in Sekunden ab Beginn des Betriebs */
const m = (min: number, s = 0) => min * 60 + s

export const LEVELS: Level[] = [
  {
    nr: 1, titel: 'Dorfbahnhof', seed: 11, start: '07:00', dauer: m(30), budget: 7000,
    ziel: 'Zwei Gleise, ein Bus. Baue Perrons und eine Unterführung, damit alle zum Zug, zum Bus und in die Stadt kommen.',
    karte: [
      'HHHHHHSHHHHHHH',
      '...........BB.',
      '..............',
      '==============',
      '..............',
      '==============',
      '..............',
    ],
    zuege: [
      { id: 'a', gleis: 1, von: 'W', an: m(4), ab: m(5), x0: 3, laenge: 8 },
      { id: 'b', gleis: 2, von: 'O', an: m(16), ab: m(17), x0: 3, laenge: 8 },
    ],
    busse: [{ id: 'x', an: m(6), ab: m(8) }, { id: 'y', an: m(18), ab: m(20) }],
    stroeme: [
      { von: { art: 'zug', id: 'a' }, nach: { art: 'stadt' }, n: 7 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'bus', id: 'x' }, n: 3 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'a' }, n: 6 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'stadt' }, n: 6 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'bus', id: 'y' }, n: 4 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'b' }, n: 8 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'b' }, n: 4 },
    ],
    stufenlos: 0, billett: 0, velo: 0, werkzeuge: GRUND_W,
  },
  {
    nr: 2, titel: 'Umsteigen', seed: 23, start: '08:00', dauer: m(30), budget: 9000,
    ziel: 'Drei Gleise. Züge treffen sich kurz: Wer umsteigt, muss in wenigen Minuten am anderen Perron sein.',
    karte: [
      'HHHHHHSHHHHHHH',
      '..BB..........',
      '..............',
      '==============',
      '..............',
      '==============',
      '..............',
      '==============',
      '..............',
    ],
    zuege: [
      { id: 'a', gleis: 1, von: 'W', an: m(5), ab: m(6), x0: 3, laenge: 8 },
      { id: 'b', gleis: 2, von: 'O', an: m(5, 30), ab: m(8), x0: 3, laenge: 8 },
      { id: 'c', gleis: 3, von: 'W', an: m(18), ab: m(19), x0: 3, laenge: 8 },
      { id: 'd', gleis: 2, von: 'W', an: m(18, 30), ab: m(21), x0: 3, laenge: 8 },
    ],
    busse: [{ id: 'x', an: m(3), ab: m(10) }, { id: 'y', an: m(15), ab: m(23) }],
    stroeme: [
      { von: { art: 'zug', id: 'a' }, nach: { art: 'zug', id: 'b' }, n: 9 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'stadt' }, n: 5 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'bus', id: 'x' }, n: 3 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'b' }, n: 6 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'b' }, n: 4 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'zug', id: 'd' }, n: 10 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'stadt' }, n: 5 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'bus', id: 'y' }, n: 3 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'c' }, n: 6 },
      { von: { art: 'bus', id: 'y' }, nach: { art: 'zug', id: 'd' }, n: 4 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'd' }, n: 5 },
    ],
    stufenlos: 0, billett: 0.25, velo: 0, werkzeuge: MIT_PASS,
  },
  {
    nr: 3, titel: 'Stufenlos', seed: 37, start: '09:00', dauer: m(30), budget: 10000,
    ziel: 'Der Bus hält auf der anderen Seite der Gleise. Jeder fünfte Fahrgast braucht einen Weg ohne Stufen: mit Lift oder Rampe.',
    karte: [
      'HHHHHHSHHHHHHH',
      '..............',
      '==============',
      '..............',
      '==============',
      '..............',
      '..BB..........',
    ],
    zuege: [
      { id: 'a', gleis: 1, von: 'O', an: m(4), ab: m(5), x0: 3, laenge: 8 },
      { id: 'b', gleis: 2, von: 'W', an: m(14), ab: m(15), x0: 3, laenge: 8 },
      { id: 'c', gleis: 1, von: 'W', an: m(22), ab: m(23), x0: 3, laenge: 8 },
    ],
    busse: [{ id: 'x', an: m(2), ab: m(9) }, { id: 'y', an: m(16), ab: m(19) }, { id: 'z', an: m(24), ab: m(27) }],
    stroeme: [
      { von: { art: 'zug', id: 'a' }, nach: { art: 'bus', id: 'x' }, n: 6 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'stadt' }, n: 6 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'b' }, n: 6 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'b' }, n: 6 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'bus', id: 'y' }, n: 5 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'stadt' }, n: 5 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'bus', id: 'z' }, n: 6 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'c' }, n: 6 },
      { von: { art: 'bus', id: 'y' }, nach: { art: 'zug', id: 'c' }, n: 5 },
    ],
    stufenlos: 0.2, billett: 0.25, velo: 0, werkzeuge: MIT_LIFT,
  },
  {
    nr: 4, titel: 'Stosszeit', seed: 41, start: '07:30', dauer: m(30), budget: 22000, regen: true,
    ziel: 'Morgens um halb acht, und es regnet: viermal so viele Fahrgäste. Breite Perrons, mehrere Abgänge und Perrondächer helfen.',
    karte: [
      'HHHHHHSHHHHHHH',
      '...........BB.',
      '..............',
      '==============',
      '..............',
      '..............',
      '==============',
      '..............',
    ],
    zuege: [
      { id: 'a', gleis: 1, von: 'W', an: m(4), ab: m(5, 30), x0: 2, laenge: 10 },
      { id: 'b', gleis: 2, von: 'O', an: m(5), ab: m(7), x0: 2, laenge: 10 },
      { id: 'c', gleis: 1, von: 'O', an: m(19), ab: m(20, 30), x0: 2, laenge: 10 },
      { id: 'd', gleis: 2, von: 'W', an: m(20), ab: m(22), x0: 2, laenge: 10 },
    ],
    busse: [{ id: 'x', an: m(2), ab: m(10) }, { id: 'y', an: m(17), ab: m(25) }],
    stroeme: [
      { von: { art: 'zug', id: 'a' }, nach: { art: 'stadt' }, n: 30 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'zug', id: 'b' }, n: 10 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'bus', id: 'x' }, n: 8 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'stadt' }, n: 26 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'bus', id: 'x' }, n: 8 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'a' }, n: 16 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'b' }, n: 18 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'b' }, n: 8 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'stadt' }, n: 28 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'zug', id: 'd' }, n: 10 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'stadt' }, n: 28 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'bus', id: 'y' }, n: 10 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'c' }, n: 16 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'd' }, n: 16 },
      { von: { art: 'bus', id: 'y' }, nach: { art: 'zug', id: 'd' }, n: 8 },
    ],
    stufenlos: 0.1, billett: 0.3, velo: 0.2, werkzeuge: ALLE_W,
  },
  {
    nr: 5, titel: 'Knoten', seed: 53, start: '17:00', dauer: m(30), budget: 26000,
    ziel: 'Vier Gleise, zwei Busse, zwei Ausgänge. Um Viertel nach treffen sich vier Züge, und alle steigen um.',
    karte: [
      'HHHHHHHSHHHHHHHH',
      '..........BB....',
      '................',
      '================',
      '................',
      '================',
      '................',
      '================',
      '................',
      '================',
      '................',
      '..BB.....HHHSHHH',
    ],
    zuege: [
      { id: 'a', gleis: 1, von: 'W', an: m(13), ab: m(17), x0: 3, laenge: 10 },
      { id: 'b', gleis: 2, von: 'O', an: m(13, 30), ab: m(17, 30), x0: 3, laenge: 10 },
      { id: 'c', gleis: 3, von: 'W', an: m(14), ab: m(17), x0: 3, laenge: 10 },
      { id: 'd', gleis: 4, von: 'O', an: m(14, 30), ab: m(17, 30), x0: 3, laenge: 10 },
      { id: 'e', gleis: 2, von: 'W', an: m(4), ab: m(5), x0: 3, laenge: 8 },
      { id: 'f', gleis: 3, von: 'O', an: m(24), ab: m(25), x0: 3, laenge: 8 },
    ],
    busse: [{ id: 'x', an: m(10), ab: m(20) }, { id: 'y', an: m(9), ab: m(20, 30) }],
    stroeme: [
      { von: { art: 'zug', id: 'a' }, nach: { art: 'zug', id: 'b' }, n: 8 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'zug', id: 'c' }, n: 6 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'zug', id: 'd' }, n: 8 },
      { von: { art: 'zug', id: 'a' }, nach: { art: 'stadt' }, n: 14 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'zug', id: 'a' }, n: 8 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'zug', id: 'c' }, n: 8 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'zug', id: 'd' }, n: 6 },
      { von: { art: 'zug', id: 'b' }, nach: { art: 'bus', id: 'y' }, n: 8 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'zug', id: 'a' }, n: 6 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'zug', id: 'b' }, n: 8 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'zug', id: 'd' }, n: 8 },
      { von: { art: 'zug', id: 'c' }, nach: { art: 'bus', id: 'x' }, n: 8 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'zug', id: 'a' }, n: 8 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'zug', id: 'b' }, n: 6 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'zug', id: 'c' }, n: 8 },
      { von: { art: 'zug', id: 'd' }, nach: { art: 'stadt' }, n: 14 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'a' }, n: 12 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'b' }, n: 12 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'c' }, n: 12 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'd' }, n: 12 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'a' }, n: 6 },
      { von: { art: 'bus', id: 'x' }, nach: { art: 'zug', id: 'd' }, n: 6 },
      { von: { art: 'bus', id: 'y' }, nach: { art: 'zug', id: 'b' }, n: 6 },
      { von: { art: 'bus', id: 'y' }, nach: { art: 'zug', id: 'c' }, n: 6 },
      { von: { art: 'zug', id: 'e' }, nach: { art: 'stadt' }, n: 16 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'e' }, n: 10 },
      { von: { art: 'zug', id: 'f' }, nach: { art: 'stadt' }, n: 14 },
      { von: { art: 'stadt' }, nach: { art: 'zug', id: 'f' }, n: 12 },
    ],
    stufenlos: 0.12, billett: 0.3, velo: 0.15, werkzeuge: ALLE_W,
  },
]

// ---------- Karte lesen ----------

export interface Plan {
  level: Level; w: number; h: number; grund: Grund[]
  /** Zeile je Gleisnummer (1, 2 …) */
  gleisZeile: number[]
}

export function planVon(level: Level): Plan {
  const h = level.karte.length, w = level.karte[0].length
  const grund: Grund[] = [], gleisZeile: number[] = []
  level.karte.forEach((z, j) => {
    if (z.includes('=')) gleisZeile.push(j)
    for (const c of z) grund.push(c === '=' ? 'gleis' : c === 'H' ? 'haus' : c === 'S' ? 'stadt' : c === 'B' ? 'bus' : 'boden')
  })
  return { level, w, h, grund, gleisZeile }
}

export const leererBau = (p: Plan): Bau[] => Array.from({ length: p.w * p.h }, () => ({}))

/** Felder neben dem Gleis eines Zugs, auf denen man ein- und aussteigt: Perron, oben, ohne Möbel */
export function zugFelder(p: Plan, bau: Bau[], z: Zug): number[] {
  const j = p.gleisZeile[z.gleis - 1], raus: number[] = []
  for (let i = z.x0; i < z.x0 + z.laenge; i++) for (const v of [j - 1, j + 1]) {
    if (v < 0 || v >= p.h) continue
    const k = v * p.w + i
    if (p.grund[k] === 'boden' && bau[k].b === 'perron' && !bau[k].m) raus.push(k)
  }
  return raus
}

// ---------- Bauen ----------

/** prüft, ob ein Werkzeug auf ein Feld darf; gibt einen Grund zurück, wenn nicht */
export function bauenPruefen(p: Plan, bau: Bau[], k: number, w: Werkzeug): string | null {
  const g = p.grund[k], b = bau[k]
  switch (w) {
    case 'abriss': return null
    case 'dach':
      if (b.b !== 'perron') return 'Ein Dach gehört über einen Perron.'
      if (b.d) return ''
      return null
    case 'perron': case 'weg':
      if (g !== 'boden') return g === 'gleis' ? 'Auf dem Gleis geht das nicht.' : 'Hier ist kein Bauplatz.'
      if (b.m) return 'Hier steht schon etwas.'
      if (b.b === w) return ''
      return null
    case 'unterfuehrung': case 'passerelle':
      if (g !== 'boden' && g !== 'gleis') return 'Hier ist kein Bauplatz.'
      if ((w === 'unterfuehrung' && b.u) || (w === 'passerelle' && b.p)) return ''
      return null
    case 'treppe': case 'rampe': case 'lift':
      if (g !== 'boden') return 'Treppe, Rampe und Lift gehören neben das Gleis.'
      if (!b.u && !b.p) return 'Zuerst eine Unterführung oder Passerelle bis hierher bauen.'
      if (b.m) return 'Hier steht schon etwas.'
      if (b.z === w) return ''
      return null
    default:
      if (g !== 'boden') return 'Hier ist kein Bauplatz.'
      if (b.z) return 'Hier ist schon ein Abgang.'
      if (b.m === w) return ''
      return null
  }
}

/** baut und gibt den neuen Bau zurück (die anderen Felder unverändert) */
export function bauen(bau: Bau[], k: number, w: Werkzeug): Bau[] {
  const neu = bau.slice(), b = { ...bau[k] }
  if (w === 'abriss') { neu[k] = {}; return neu }
  if (w === 'dach') b.d = 1
  else if (w === 'perron' || w === 'weg') { b.b = w; if (w === 'weg') delete b.d }
  else if (w === 'unterfuehrung') b.u = 1
  else if (w === 'passerelle') b.p = 1
  else if (w === 'treppe' || w === 'rampe' || w === 'lift') b.z = w
  else b.m = w
  neu[k] = b
  return neu
}

// ---------- Wegsuche ----------

/** Ebene: 0 oben, 1 Unterführung, 2 Passerelle */
const E = 3
/** Gehzeit je Feld in Sekunden (ein Feld etwa 5 m, gewählt) */
const ZEIT = { platte: 4, boden: 6.5, ausgang: 4, unten: 4, oben: 4.2, abgang: 5 }
const UEBERGANG: Record<Zugang, number> = { treppe: 9, rampe: 15, lift: 20 }
/** wie viele gleichzeitig ohne Gedränge auf einem Feld oder im Übergang sein können (gewählt) */
const PLATZ = { platte: 5, boden: 4, ausgang: 12, unten: 5, oben: 4, abgang: 3 }
export const UEBERGANG_PLATZ: Record<Zugang, number> = { treppe: 6, rampe: 10, lift: 4 }

export interface Netz {
  p: Plan; bau: Bau[]
  /** Kosten, um den Knoten zu betreten (oben, unten, darüber); Infinity = nicht begehbar */
  zeit: Float32Array
  platz: Float32Array
}

export function netzBauen(p: Plan, bau: Bau[]): Netz {
  const n = p.w * p.h, zeit = new Float32Array(n * E).fill(Infinity), platz = new Float32Array(n * E).fill(1)
  for (let k = 0; k < n; k++) {
    const g = p.grund[k], b = bau[k]
    // Bank und Automat stehen am Rand: man kommt daran vorbei, aber enger; Kiosk und Velostation sperren das Feld
    const durch = !b.m || b.m === 'bank' || b.m === 'automat'
    if ((g === 'boden' && durch) || g === 'stadt' || g === 'bus') {
      const t = g !== 'boden' ? ZEIT.ausgang : b.z || b.m ? ZEIT.abgang : b.b ? ZEIT.platte : ZEIT.boden
      zeit[k * E] = t
      platz[k * E] = g !== 'boden' ? PLATZ.ausgang : b.m ? 2 : b.z ? PLATZ.abgang : b.b ? PLATZ.platte : PLATZ.boden
    }
    if (b.u && (g === 'boden' || g === 'gleis')) { zeit[k * E + 1] = ZEIT.unten; platz[k * E + 1] = PLATZ.unten }
    if (b.p && (g === 'boden' || g === 'gleis')) { zeit[k * E + 2] = ZEIT.oben; platz[k * E + 2] = PLATZ.oben }
  }
  return { p, bau, zeit, platz }
}

/** Nachbarn eines Knotens mit der Zeit für den Schritt; stufenlos ohne Treppen */
export function nachbarn(nz: Netz, knoten: number, stufenlos: boolean, f: (nach: number, t: number, zugang: Zugang | null) => void) {
  const { p, bau, zeit } = nz, k = Math.floor(knoten / E), e = knoten % E, i = k % p.w, j = Math.floor(k / p.w)
  const ziel = (kk: number) => { const t = zeit[kk * E + e]; if (t < Infinity) f(kk * E + e, t, null) }
  if (i > 0) ziel(k - 1)
  if (i < p.w - 1) ziel(k + 1)
  if (j > 0) ziel(k - p.w)
  if (j < p.h - 1) ziel(k + p.w)
  const z = bau[k].z
  if (z && p.grund[k] === 'boden' && !(stufenlos && z === 'treppe')) {
    const t = UEBERGANG[z]
    if (e === 0) { if (bau[k].u) f(k * E + 1, t, z); if (bau[k].p) f(k * E + 2, t, z) } else if (zeit[k * E] < Infinity) f(k * E, t, z)
  }
}

/** Entfernung jedes Knotens zum nächsten Ziel (rückwärts von den Zielen, die Wege sind symmetrisch bis auf die Gehzeit des betretenen Felds) */
export function feld(nz: Netz, ziele: number[], stufenlos: boolean): Float32Array {
  const N = nz.zeit.length, d = new Float32Array(N).fill(Infinity)
  // einfacher Haufen
  const heap: Array<[number, number]> = []
  const push = (x: [number, number]) => { heap.push(x); let a = heap.length - 1; while (a > 0) { const b = (a - 1) >> 1; if (heap[b][0] <= heap[a][0]) break; [heap[a], heap[b]] = [heap[b], heap[a]]; a = b } }
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let a = 0; for (;;) { const l = 2 * a + 1, r = l + 1; let s = a; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === a) break; [heap[a], heap[s]] = [heap[s], heap[a]]; a = s } } return top }
  for (const z of ziele) { const q = z * E; if (nz.zeit[q] < Infinity) { d[q] = 0; push([0, q]) } }
  while (heap.length) {
    const [dist, b] = pop()
    if (dist > d[b]) continue
    // Vorgänger a: Schritt a → b kostet die Zeit von b (oder den Übergang); die Nachbarschaft ist symmetrisch
    nachbarn(nz, b, stufenlos, (a, _t, zugang) => {
      const t = zugang ? UEBERGANG[zugang] : nz.zeit[b]
      const c = dist + t
      if (c < d[a]) { d[a] = c; push([c, a]) }
    })
  }
  return d
}

// ---------- Simulation ----------

export type Grundfehler = 'perron' | 'weg' | 'stufen' | 'spaet'
export type Status = 'geht' | 'wartet' | 'dienst' | 'ok' | 'weg'

export interface Fahrgast {
  id: number
  von: Quelle; nach: Ziel
  stufenlos: boolean; billett: boolean; velo: boolean
  start: number
  /** Zwischenziele: Velostation, Billettautomat */
  halte: Array<'velo' | 'automat'>
  status: Status | 'neu'
  fehler?: Grundfehler
  knoten: number; nachK: number; t0: number; t1: number; zugang: Zugang | null
  /** Zeit, ab der der Fahrgast steht oder fertig ist */
  seit: number
  ende: number
  gehzeit: number; ideal: number
  zufr: number
  wandern: number
  kiosk: boolean; bank: boolean; ohneBillett: boolean; ohneVelo: boolean
  /** hat im Regen ohne Dach gewartet */
  nass: boolean
  /** Zeile des Felds für die Wegsuche */
  feldKey: string
}

export interface Ergebnis {
  total: number; erreicht: number; verpasst: number
  fehler: Record<Grundfehler, number>
  zufr: number; kosten: number; einnahmen: number; punkte: number; sterne: number
  ohneBillett: number; ohneVelo: number; nass: number
  hitze: Float32Array
  /** Gleise ohne Perron */
  ohnePerron: number[]
}

/** fester Zufall (mulberry32) */
function zufall(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Takt der Simulation in Sekunden */
export const SCHRITT = 0.5
const AUTOMAT_S = 25, VELO_S = 12
/** so viele Felder geht ein Wartender am Perron weiter, um Platz zu finden (gewählt) */
const WANDERN = 6
const KIOSK_ANTEIL = 0.22, KIOSK_FR = 6
/** Zug fährt so lange ein und aus (für die Darstellung) */
export const EINFAHRT_S = 25

export class Betrieb {
  p: Plan; bau: Bau[]; nz: Netz; t = 0
  gaeste: Fahrgast[] = []
  besetzt: Float32Array
  uebergang = new Map<number, number>()
  hitze: Float32Array
  automatFrei = new Map<number, number>()
  einnahmen = 0
  felder = new Map<string, Float32Array>()
  stadtFelder: number[] = []; busFelder: number[] = []
  zugFelderVon = new Map<string, number[]>()
  rnd: () => number
  fertig = false
  ende: number

  constructor(p: Plan, bau: Bau[]) {
    this.p = p; this.bau = bau; this.nz = netzBauen(p, bau)
    const N = p.w * p.h
    this.besetzt = new Float32Array(N * E); this.hitze = new Float32Array(N)
    this.rnd = zufall(p.level.seed)
    p.grund.forEach((g, k) => { if (g === 'stadt') this.stadtFelder.push(k); if (g === 'bus') this.busFelder.push(k) })
    for (const z of p.level.zuege) this.zugFelderVon.set(z.id, zugFelder(p, bau, z))
    this.ende = Math.max(p.level.dauer, ...p.level.zuege.map((z) => z.ab + 60))
    this.erzeugen()
  }

  zug(id: string) { return this.p.level.zuege.find((z) => z.id === id)! }
  bus(id: string) { return this.p.level.busse.find((b) => b.id === id)! }

  /** alle Fahrgäste mit Startzeit und Merkmalen, nach festem Zufall */
  erzeugen() {
    const L = this.p.level, r = this.rnd
    let id = 0
    // aussteigen: je Feld neben dem Zug einer alle 3 s, verteilt
    for (const s of L.stroeme) {
      for (let q = 0; q < s.n; q++) {
        let start = 0
        if (s.von.art === 'stadt') {
          const z = s.nach.art === 'zug' ? this.zug(s.nach.id) : null
          const ab = z ? z.ab : L.dauer
          start = Math.max(0, ab - 60 * (3 + r() * 7))
        } else if (s.von.art === 'bus') start = this.bus(s.von.id).an + 4 + r() * 25
        else start = this.zug(s.von.id).an + 8 + r() * 40
        const stufenlos = r() < L.stufenlos
        const ausStadt = s.von.art === 'stadt'
        const billett = ausStadt && s.nach.art === 'zug' && r() < L.billett
        const velo = (ausStadt || s.nach.art === 'stadt') && r() < L.velo
        const halte: Array<'velo' | 'automat'> = []
        if (velo && ausStadt) halte.push('velo')
        if (billett) halte.push('automat')
        if (velo && s.nach.art === 'stadt') halte.push('velo')
        this.gaeste.push({
          id: id++, von: s.von, nach: s.nach, stufenlos, billett, velo, start, halte, status: 'neu',
          knoten: -1, nachK: -1, t0: 0, t1: 0, zugang: null, seit: 0, ende: 0, gehzeit: 0, ideal: 0, zufr: 100, wandern: 0,
          kiosk: false, bank: false, ohneBillett: false, ohneVelo: false, nass: false, feldKey: '',
        })
      }
    }
    this.gaeste.sort((a, b) => a.start - b.start)
  }

  frist(g: Fahrgast): number {
    if (g.nach.art === 'zug') return this.zug(g.nach.id).ab
    if (g.nach.art === 'bus') return this.bus(g.nach.id).ab
    return Infinity
  }

  /** Zielfelder für den nächsten Abschnitt */
  ziele(g: Fahrgast): { key: string; felder: number[] } {
    const nb = (art: Moebel) => {
      const raus: number[] = []
      this.bau.forEach((b, k) => {
        if (b.m !== art || this.p.grund[k] !== 'boden') return
        const i = k % this.p.w, j = Math.floor(k / this.p.w)
        for (const [u, v] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) if (u >= 0 && v >= 0 && u < this.p.w && v < this.p.h) raus.push(v * this.p.w + u)
      })
      return raus
    }
    if (g.halte.length) {
      const h = g.halte[0]
      return { key: h, felder: nb(h === 'velo' ? 'velo' : 'automat') }
    }
    if (g.nach.art === 'stadt') return { key: 'stadt', felder: this.stadtFelder }
    if (g.nach.art === 'bus') return { key: 'bus', felder: this.busFelder }
    return { key: `zug:${g.nach.id}`, felder: this.zugFelderVon.get(g.nach.id) ?? [] }
  }

  feldFuer(key: string, felder: number[], stufenlos: boolean): Float32Array {
    const k = `${key}|${stufenlos ? 1 : 0}`
    let f = this.felder.get(k)
    if (!f) { f = feld(this.nz, felder, stufenlos); this.felder.set(k, f) }
    return f
  }

  /** Startfeld je Quelle */
  startKnoten(g: Fahrgast): number | null {
    const r = this.rnd
    const wahl = (l: number[]) => (l.length ? l[Math.floor(r() * l.length)] : null)
    if (g.von.art === 'stadt') return wahl(this.stadtFelder)
    if (g.von.art === 'bus') return wahl(this.busFelder)
    return wahl(this.zugFelderVon.get(g.von.id) ?? [])
  }

  verpassen(g: Fahrgast, f: Grundfehler) {
    if (g.knoten >= 0 && (g.status === 'geht' || g.status === 'wartet' || g.status === 'dienst')) this.verlassen(g)
    if (g.nachK >= 0) {
      this.besetzt[g.nachK] = Math.max(0, this.besetzt[g.nachK] - 1)
      if (g.zugang) { const c = Math.floor(g.knoten / E); this.uebergang.set(c, Math.max(0, (this.uebergang.get(c) ?? 1) - 1)) }
      g.nachK = -1; g.zugang = null
    }
    g.status = 'weg'; g.fehler = f; g.seit = this.t; g.zufr = 0
  }

  betreten(k: number) { this.besetzt[k]++ }
  verlassen(g: Fahrgast) { if (g.knoten >= 0) this.besetzt[g.knoten] = Math.max(0, this.besetzt[g.knoten] - (g.status === 'wartet' ? 0.5 : 1)) }

  /** setzt den Fahrgast auf den nächsten Abschnitt oder meldet einen Fehler */
  abschnitt(g: Fahrgast): boolean {
    while (g.halte.length) {
      const { felder } = this.ziele(g)
      if (felder.length) break
      if (g.halte[0] === 'automat') g.ohneBillett = true; else g.ohneVelo = true
      g.halte.shift()
    }
    const { key, felder } = this.ziele(g)
    if (!felder.length) {
      if (g.halte.length) { if (g.halte[0] === 'automat') g.ohneBillett = true; else g.ohneVelo = true; g.halte.shift(); return this.abschnitt(g) }
      this.verpassen(g, g.nach.art === 'zug' ? 'perron' : 'weg'); return false
    }
    const f = this.feldFuer(key, felder, g.stufenlos)
    if (f[g.knoten] === Infinity) {
      // ein Zwischenziel, das man nicht erreicht, wird ausgelassen
      if (g.halte.length) { if (g.halte[0] === 'automat') g.ohneBillett = true; else g.ohneVelo = true; g.halte.shift(); return this.abschnitt(g) }
      const ohneStufen = g.stufenlos && this.feldFuer(key, felder, false)[g.knoten] < Infinity
      this.verpassen(g, ohneStufen ? 'stufen' : g.nach.art === 'zug' && !felder.length ? 'perron' : 'weg'); return false
    }
    g.feldKey = `${key}|${g.stufenlos ? 1 : 0}`
    g.ideal += f[g.knoten]
    return true
  }

  stehtZug(z: Zug) { return this.t >= z.an && this.t < z.ab }
  stehtBus(b: Bus) { return this.t >= b.an && this.t < b.ab }

  schritt() {
    const t = this.t, p = this.p
    // neue Fahrgäste
    for (const g of this.gaeste) {
      if (g.status !== 'neu') continue
      if (g.start > t) break
      if (g.von.art === 'zug' && !this.zugFelderVon.get(g.von.id)?.length) { g.status = 'weg'; g.fehler = 'perron'; g.seit = t; g.zufr = 0; continue }
      const k = this.startKnoten(g)
      if (k === null) { g.status = 'weg'; g.fehler = 'weg'; g.seit = t; g.zufr = 0; continue }
      g.knoten = k * E; g.nachK = -1; g.status = 'geht'; g.seit = t; g.gehzeit = 0
      this.betreten(g.knoten)
      if (!this.abschnitt(g)) continue
    }
    // gehen
    for (const g of this.gaeste) {
      if (g.status === 'geht') this.gehen(g)
      else if (g.status === 'dienst') {
        if (t >= g.t1) { g.status = 'geht'; g.halte.shift(); if (this.abschnitt(g)) this.gehen(g) }
      } else if (g.status === 'wartet') this.warten(g)
      if ((g.status === 'geht' || g.status === 'wartet' || g.status === 'dienst') && t > this.frist(g)) this.verpassen(g, 'spaet')
    }
    // Gedränge
    const N = p.w * p.h
    for (let k = 0; k < N; k++) {
      let x = 0
      for (let e = 0; e < E; e++) { const b = this.besetzt[k * E + e]; if (b) x = Math.max(x, b / this.nz.platz[k * E + e]) }
      if (x > 0.7) this.hitze[k] += (x - 0.7) * SCHRITT
    }
    this.t += SCHRITT
    if (this.t >= this.ende && this.gaeste.every((g) => g.status === 'ok' || g.status === 'weg')) this.fertig = true
    if (this.t >= this.ende + 300) {
      for (const g of this.gaeste) if (g.status !== 'ok' && g.status !== 'weg') this.verpassen(g, 'spaet')
      this.fertig = true
    }
  }

  gehen(g: Fahrgast) {
    const t = this.t
    if (g.nachK >= 0) {
      if (t < g.t1) return
      // angekommen auf dem nächsten Knoten
      if (g.zugang) { const c = Math.floor(g.knoten / E); this.uebergang.set(c, Math.max(0, (this.uebergang.get(c) ?? 1) - 1)) }
      this.besetzt[g.knoten] = Math.max(0, this.besetzt[g.knoten] - 1)
      g.knoten = g.nachK; g.nachK = -1; g.zugang = null
      this.kioskPruefen(g)
    }
    const f = this.felder.get(g.feldKey)!
    const d = f[g.knoten]
    if (d === 0) {
      // am Perron weiter zu einem freieren Feld, damit sich die Wartenden verteilen (höchstens WANDERN Felder, nicht auf einen Abgang)
      if (!g.halte.length && g.nach.art === 'zug' && g.wandern < WANDERN) {
        const ziele = this.zugFelderVon.get(g.nach.id) ?? [], hier = this.besetzt[g.knoten] + (this.bau[Math.floor(g.knoten / E)].z ? 2 : 0)
        let best = -1, bestB = hier - 1.5
        nachbarn(this.nz, g.knoten, g.stufenlos, (b, _t, z) => {
          if (z || !ziele.includes(Math.floor(b / E))) return
          const v = this.besetzt[b] + (this.bau[Math.floor(b / E)].z ? 2 : 0) + this.rnd() * 0.5
          if (v < bestB) { bestB = v; best = b }
        })
        if (best >= 0) {
          g.wandern++
          const tt = this.nz.zeit[best]
          g.nachK = best; g.t0 = t; g.t1 = t + tt; g.zugang = null
          this.besetzt[best]++
          return
        }
      }
      this.ankommen(g); return
    }
    // der nächste Schritt: nur näher ans Ziel, gewählt nach Zeit mal Gedränge
    let best = -1, bestW = Infinity, bestT = 0, bestZ: Zugang | null = null
    nachbarn(this.nz, g.knoten, g.stufenlos, (b, tt, z) => {
      if (!(f[b] < d)) return
      const druck = 1 + Math.max(0, this.besetzt[b] + 1 - this.nz.platz[b]) / this.nz.platz[b]
      const w = tt * druck + f[b] + this.rnd() * 0.8
      if (w < bestW) { bestW = w; best = b; bestT = tt * druck; bestZ = z }
    })
    if (best < 0) { this.verpassen(g, 'weg'); return }
    if (bestZ) {
      const c = Math.floor(g.knoten / E), n = this.uebergang.get(c) ?? 0
      if (n >= UEBERGANG_PLATZ[bestZ as Zugang]) { g.gehzeit += SCHRITT; return }
      this.uebergang.set(c, n + 1)
    }
    g.nachK = best; g.t0 = t; g.t1 = t + bestT; g.zugang = bestZ; g.gehzeit += bestT
    this.besetzt[best]++
  }

  ankommen(g: Fahrgast) {
    const t = this.t
    if (g.halte.length) {
      // am Automaten anstehen, an der Velostation abstellen oder holen
      const h = g.halte[0]
      if (h === 'automat') {
        const c = Math.floor(g.knoten / E), frei = this.automatFrei.get(c) ?? 0
        const beginn = Math.max(t, frei)
        this.automatFrei.set(c, beginn + AUTOMAT_S)
        g.status = 'dienst'; g.t1 = beginn + AUTOMAT_S
      } else { g.status = 'dienst'; g.t1 = t + VELO_S }
      return
    }
    if (g.nach.art === 'stadt') { this.fertigMachen(g); return }
    g.status = 'wartet'; g.seit = t
    // wartet halb so dicht
    this.besetzt[g.knoten] = Math.max(0, this.besetzt[g.knoten] - 0.5)
    const k = Math.floor(g.knoten / E), i = k % this.p.w, j = Math.floor(k / this.p.w)
    for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
      const b = this.bau[v * this.p.w + u]
      if (u >= 0 && v >= 0 && u < this.p.w && v < this.p.h && b?.m === 'bank') g.bank = true
    }
    this.kioskPruefen(g)
    this.warten(g)
  }

  warten(g: Fahrgast) {
    const t = this.t
    if (g.nach.art === 'zug') { const z = this.zug(g.nach.id); if (this.stehtZug(z) && t >= z.an + 12) this.fertigMachen(g) }
    else if (g.nach.art === 'bus') { const b = this.bus(g.nach.id); if (this.stehtBus(b)) this.fertigMachen(g) }
  }

  kioskPruefen(g: Fahrgast) {
    if (g.kiosk || g.knoten % E !== 0) return
    const k = Math.floor(g.knoten / E), i = k % this.p.w, j = Math.floor(k / this.p.w)
    for (const [u, v] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
      if (u < 0 || v < 0 || u >= this.p.w || v >= this.p.h) continue
      if (this.bau[v * this.p.w + u].m === 'kiosk') {
        g.kiosk = true
        if (this.rnd() < KIOSK_ANTEIL) { this.einnahmen += KIOSK_FR; g.zufr = Math.min(100, g.zufr + 5) }
        return
      }
    }
  }

  fertigMachen(g: Fahrgast) {
    this.besetzt[g.knoten] = Math.max(0, this.besetzt[g.knoten] - (g.status === 'wartet' ? 0.5 : 1))
    const wartete = g.status === 'wartet' ? this.t - g.seit : 0
    g.status = 'ok'; g.seit = this.t; g.ende = this.t
    // Zufriedenheit: Umwege durch Gedränge, Wartestellen, fehlender Automat oder Veloplatz, Bank
    let z = g.zufr
    if (g.ideal > 0) z -= Math.min(35, 45 * Math.max(0, g.gehzeit / g.ideal - 1))
    if (g.ohneBillett) z -= 25
    if (g.ohneVelo) z -= 25
    // im Regen ohne Dach gewartet (mehr als 20 s, am Feld, wo er einsteigt; gewählt)
    if (this.p.level.regen && g.nach.art !== 'stadt' && wartete > 20 && !this.bau[Math.floor(g.knoten / E)]?.d && g.knoten % E === 0) { g.nass = true; z -= 35 }
    if (g.bank) z += 8
    g.zufr = Math.max(0, Math.min(100, z))
  }

  /** der restliche Weg eines Fahrgasts zu seinem nächsten Ziel (Knoten) und die Felder seines Ziels, für die Anzeige */
  wegVon(g: Fahrgast): { knoten: number[]; ziel: number[] } {
    const raus: number[] = []
    const { felder } = this.ziele(g)
    if (g.status === 'ok') return { knoten: raus, ziel: [] }
    if (g.status === 'weg' || g.knoten < 0) return { knoten: raus, ziel: felder }
    const f = this.felder.get(g.feldKey)
    let k = g.nachK >= 0 ? g.nachK : g.knoten
    raus.push(g.knoten)
    if (g.nachK >= 0) raus.push(g.nachK)
    if (!f) return { knoten: raus, ziel: felder }
    for (let n = 0; n < 400 && f[k] > 0; n++) {
      let best = -1
      nachbarn(this.nz, k, g.stufenlos, (b) => { if (f[b] < f[k] && (best < 0 || f[b] < f[best])) best = b })
      if (best < 0) break
      raus.push(best); k = best
    }
    return { knoten: raus, ziel: felder }
  }

  /** Lage zum Zeichnen: x, y in Feldern, Ebene (0, 1, 2 auch gemischt) */
  lage(g: Fahrgast): { x: number; y: number; e: number } | null {
    if (g.knoten < 0) return null
    const w = this.p.w
    const at = (kn: number) => { const k = Math.floor(kn / E); return { x: (k % w) + 0.5, y: Math.floor(k / w) + 0.5, e: kn % E } }
    const a = at(g.knoten)
    if (g.status !== 'geht' || g.nachK < 0) return a
    const b = at(g.nachK), s = g.t1 > g.t0 ? Math.min(1, Math.max(0, (this.t - g.t0) / (g.t1 - g.t0))) : 1
    return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, e: a.e + (b.e - a.e) * s }
  }

  /** Lage eines Zugs: Mitte der Spitze in Feldern oder null, wenn er nicht im Bild ist */
  zugLage(z: Zug): number | null {
    const t = this.t, p = this.p, stand = z.x0 + (z.von === 'W' ? z.laenge : 0)
    if (t < z.an - EINFAHRT_S || t > z.ab + EINFAHRT_S) return null
    const weit = p.w + z.laenge
    const s = (x: number) => x * x
    if (t < z.an) { const q = (z.an - t) / EINFAHRT_S; return z.von === 'W' ? stand - s(q) * weit : stand + s(q) * weit }
    if (t >= z.ab) { const q = (t - z.ab) / EINFAHRT_S; return z.von === 'W' ? stand + s(q) * weit : stand - s(q) * weit }
    return stand
  }

  ergebnis(): Ergebnis {
    const fehler: Record<Grundfehler, number> = { perron: 0, weg: 0, stufen: 0, spaet: 0 }
    let erreicht = 0, summe = 0, ohneBillett = 0, ohneVelo = 0, nass = 0
    for (const g of this.gaeste) {
      if (g.status === 'ok') erreicht++
      else if (g.fehler) fehler[g.fehler]++
      summe += g.status === 'ok' ? g.zufr : 0
      if (g.ohneBillett) ohneBillett++
      if (g.ohneVelo) ohneVelo++
      if (g.nass) nass++
    }
    const total = this.gaeste.length
    const zufr = total ? summe / total : 0
    const kosten = gesamtKosten(this.bau), budget = this.p.level.budget
    const anteil = total ? erreicht / total : 0
    const rest = Math.max(0, Math.min(1, 1 - (kosten - this.einnahmen) / budget))
    const punkte = Math.round(60 * anteil + 30 * (zufr / 100) + 10 * rest * anteil)
    const sterne = anteil >= 0.98 && zufr >= 75 ? 3 : anteil >= 0.9 && zufr >= 55 ? 2 : anteil >= 0.7 ? 1 : 0
    const ohnePerron = this.p.level.zuege.filter((z) => !this.zugFelderVon.get(z.id)?.length).map((z) => z.gleis)
    return { total, erreicht, verpasst: total - erreicht, fehler, zufr, kosten, einnahmen: this.einnahmen, punkte, sterne, ohneBillett, ohneVelo, nass, hitze: this.hitze, ohnePerron: [...new Set(ohnePerron)] }
  }
}

// ---------- Uhr und Zahlen ----------

export function uhr(level: Level, t: number): string {
  const [h, mi] = level.start.split(':').map(Number)
  const s = h * 3600 + mi * 60 + Math.floor(t)
  return `${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`
}
/** Zahlen ab 1000 mit Apostroph */
/** Ebene eines Knotens (0 oben, 1 unten, 2 darüber) und sein Feld */
export const knotenFeld = (k: number) => Math.floor(k / E)
export const knotenEbene = (k: number) => k % E
export const zahl = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")

export const fahrgaesteVon = (l: Level) => l.stroeme.reduce((s, x) => s + x.n, 0)

// ---------- Speicher ----------

const SPEICHER = 'taktland.bahnhofbau.v1'
interface Gespeichert { bau: Record<number, Bau[]>; sterne: Record<number, number>; level?: number }

export function speicherLesen(): Gespeichert {
  try {
    const x = JSON.parse(localStorage.getItem(SPEICHER) ?? '{}') as Partial<Gespeichert>
    return { bau: x.bau ?? {}, sterne: x.sterne ?? {}, level: x.level }
  } catch { return { bau: {}, sterne: {} } }
}
export function speicherSchreiben(neu: Partial<Gespeichert>) {
  try { localStorage.setItem(SPEICHER, JSON.stringify({ ...speicherLesen(), ...neu })) } catch { /* ohne Speicher geht es weiter */ }
}
/** Level n ist frei, wenn das vorige mindestens einen Stern hat */
export const istFrei = (nr: number, sterne: Record<number, number>) => nr <= 1 || (sterne[nr - 1] ?? 0) >= 1

export function bauLesen(nr: number, p: Plan): Bau[] {
  const b = speicherLesen().bau[nr]
  return Array.isArray(b) && b.length === p.w * p.h ? b.map((x) => ({ ...(x ?? {}) })) : leererBau(p)
}

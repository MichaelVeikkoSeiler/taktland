/**
 * Fahrzeuge für den Bahnbetrieb im Gleisbau (Michael, 2026-11-25: «Diverse fiktive Loks und Wagen stehen bereit. Vor allem beim Gütertransport»):
 * fiktive Loks mit Namen, Tempo, Zugkraft und Antrieb, Wagen je Gut. Keine echten Baureihen, alle Namen, Zahlen und Preise gewählt
 */

/** die Güter: jedes passt nur auf seinen Wagen */
export type Gut = 'holz' | 'kies' | 'oel' | 'milch' | 'container' | 'autos' | 'stueckgut'
export const GUETER: Record<Gut, { name: string; mehrzahl: string; farbe: string }> = {
  holz: { name: 'Holz', mehrzahl: 'Ladungen Holz', farbe: '#a0703f' },
  kies: { name: 'Kies', mehrzahl: 'Ladungen Kies', farbe: '#9a958a' },
  oel: { name: 'Heizöl', mehrzahl: 'Ladungen Heizöl', farbe: '#2b2b2b' },
  milch: { name: 'Milch', mehrzahl: 'Ladungen Milch', farbe: '#f2f2ee' },
  container: { name: 'Container', mehrzahl: 'Container', farbe: '#2f6fb0' },
  autos: { name: 'Autos', mehrzahl: 'Ladungen Autos', farbe: '#c43c2c' },
  stueckgut: { name: 'Stückgut', mehrzahl: 'Ladungen', farbe: '#b8783f' },
}

/** die Wagen: person trägt Fahrgäste, die anderen je ein Gut (gedeckt nimmt jedes, nur im freien Bauen) */
export type WagenTyp = 'person' | 'rungen' | 'schuett' | 'kessel' | 'milch' | 'container' | 'auto' | 'gedeckt'
export interface WagenArt { name: string; preis: number; gut: Gut | null; plaetze: number; text: string }
export const WAGEN_ARTEN: Record<WagenTyp, WagenArt> = {
  person: { name: 'Personenwagen', preis: 300, gut: null, plaetze: 4, text: '4 Plätze für Fahrgäste' },
  rungen: { name: 'Rungenwagen', preis: 250, gut: 'holz', plaetze: 1, text: 'für 1 Ladung Holz' },
  schuett: { name: 'Schüttgutwagen', preis: 250, gut: 'kies', plaetze: 1, text: 'für 1 Ladung Kies' },
  kessel: { name: 'Kesselwagen', preis: 400, gut: 'oel', plaetze: 1, text: 'für 1 Ladung Heizöl' },
  milch: { name: 'Milchwagen', preis: 350, gut: 'milch', plaetze: 1, text: 'für 1 Ladung Milch' },
  container: { name: 'Containerwagen', preis: 300, gut: 'container', plaetze: 1, text: 'für 1 Container' },
  auto: { name: 'Autotransporter', preis: 450, gut: 'autos', plaetze: 1, text: 'für 1 Ladung Autos' },
  gedeckt: { name: 'Güterwagen', preis: 0, gut: null, plaetze: 1, text: 'für 1 Ladung, jedes Gut' },
}
/** ob ein Wagen dieses Gut trägt */
export const passt = (w: WagenTyp, g: Gut) => w === 'gedeckt' || WAGEN_ARTEN[w].gut === g
  // Stückgut gibt es nur beim freien Bauen, dort trägt es jeder Güterwagen (seit 2026-11-26, mit allen Wagen beim freien Bauen)
  || (g === 'stueckgut' && w !== 'person')

/** die Loks: Tempo in Feldern je Sekunde, Zugkraft in Wagen */
export type LokTyp = 'murmeli' | 'libelle' | 'steinbock' | 'baer' | 'adler' | 'blitz' | 'dampf' | 'tender'
export interface LokArt { name: string; art: string; diesel: boolean; /** Dampf statt Diesel (fährt ebenso ohne Fahrleitung) */ dampf?: boolean; tempo: number; zugkraft: number; preis: number; farbe: string; text: string }
export const LOKS: Record<LokTyp, LokArt> = {
  murmeli: { name: 'Murmeli', art: 'Rangierlok', diesel: true, tempo: 1.0, zugkraft: 3, preis: 800, farbe: '#e0a21c', text: 'Klein und zäh, fährt auch ohne Fahrleitung' },
  libelle: { name: 'Libelle', art: 'Regionallok', diesel: false, tempo: 1.6, zugkraft: 4, preis: 1200, farbe: '#a8102e', text: 'Flink im Regionalverkehr' },
  steinbock: { name: 'Steinbock', art: 'Güterlok', diesel: false, tempo: 1.3, zugkraft: 8, preis: 2500, farbe: '#2f6b5e', text: 'Stark, für lange Güterzüge' },
  baer: { name: 'Bär', art: 'Güterlok', diesel: true, tempo: 1.1, zugkraft: 7, preis: 2200, farbe: '#8a3b26', text: 'Zieht schwere Züge auch ohne Fahrleitung' },
  adler: { name: 'Adler', art: 'Schnellzuglok', diesel: false, tempo: 2.2, zugkraft: 6, preis: 3500, farbe: '#5a6470', text: 'Die schnellste Lok im Depot' },
  // seit 2026-12-05 (Michael: «Kannst du noch weitere Züge kreieren? Personenzug Topmodern und eine alte Dampflok»; Bilder aus ChatGPT): der Triebzug zieht seine eigenen
  // Wagen (Personenwagen und Steuerwagen sehen hinter ihm wie er aus), die Dampflok fährt ohne Fahrleitung, der Tender hängt mit «+» hinter ihr und zieht nichts
  blitz: { name: 'Blitz', art: 'Triebzug', diesel: false, tempo: 2.0, zugkraft: 5, preis: 3200, farbe: '#a8102e', text: 'Topmodern und schnell, mit passenden Wagen' },
  dampf: { name: 'Dampfross', art: 'Dampflok', diesel: true, dampf: true, tempo: 0.9, zugkraft: 5, preis: 1500, farbe: '#2b2b2b', text: 'Alt und gemütlich, fährt ohne Fahrleitung, der Kohlentender fährt immer mit' },
  tender: { name: 'Tender', art: 'Kohlentender', diesel: true, dampf: true, tempo: 2.2, zugkraft: 0, preis: 200, farbe: '#2b2b2b', text: 'Kohle für die Dampflok, fährt immer mit ihr' },
}

/** ein Zug: Lok und Wagen von vorne nach hinten */
export interface Zusammenstellung { lok: LokTyp; wagen: WagenTyp[]; /** weitere Loks hinter der ersten (seit 2026-11-27) */ mehr?: LokTyp[] }
/**
 * mehrere Loks (Michael, 2026-11-27: «Es sollen mehrere Loks aneinandergehängt werden können»): höchstens MEHR_LOKS weitere; die Zugkraft zählt zusammen, das Tempo
 * ist das der langsamsten, mit einer Diesellok fährt der Zug auch ohne Fahrleitung (gewählt)
 */
export const MEHR_LOKS = 2
export const alleLoks = (z: Zusammenstellung): LokTyp[] => [z.lok, ...(z.mehr ?? [])]
export const zugkraftVon = (l: LokTyp[]) => l.reduce((a, x) => a + LOKS[x].zugkraft, 0)
export function zugLok(z: Zusammenstellung) {
  const l = alleLoks(z).map((x) => LOKS[x])
  return { typ: z.lok, diesel: l.some((x) => x.diesel), tempo: Math.min(...l.map((x) => x.tempo)), mehr: (z.mehr ?? []).map((t) => ({ typ: t, diesel: LOKS[t].diesel })) }
}
export const lokNamen = (z: Zusammenstellung) => alleLoks(z).map((x) => LOKS[x].name).join(' + ')

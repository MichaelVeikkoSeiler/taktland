/**
 * Güter quer durch die Schweiz (docs/spielideen.md, Abschnitt 4): die Spiellogik, getrennt von der Darstellung (komponenten/Gueterverkehr.tsx).
 * Belegt sind nur das Netz der Seite «Strecke» (data/strecken.json), der Verlauf der Linien (data/karte.json) und die Lage der Bahnhöfe (Index der App).
 * Aufträge, Güter, Mengen, Löhne, Fristen, Tempo, Kosten und Preise sind fürs Spiel erfunden (alles gewählt) und sagen nichts über echte Güterverkehre.
 */
import type { Gut, LokTyp, WagenTyp } from './gleisbauFahrzeuge'
import type { StreckenNetz } from './typen'
import { bahnVon } from './bahnen'
import { type Nachbarn, wegSuchen } from './wegsuche'
import { abschnittVerlauf } from './komponenten/Fahrplanspiele'
import type { Stueck } from './komponenten/Netzkarte'

export const GUETER_SCHLUESSEL = 'taktland.gueter.v1'

/** Bahnen, deren Abschnitte das Spiel befährt: nur die Normalspur (gewählt; Schmalspurbahnen wie RhB, MGB, zb fehlen im Spiel) */
export const GUETER_BAHNEN = new Set(['SBB', 'BLS', 'SOB', 'DB', 'OeBB', 'HBL', 'HBS'])

/** ein Grad Breite in km, für die Länge des Wegs auf der Karte */
const KM_JE_GRAD = 111.2
/** so viele Spielstunden dauert Laden und Entladen je (gewählt) */
export const GUETER_LADEN_H = 1
/** ein Auftrag bleibt so viele Spielstunden ausgeschrieben (gewählt) */
const AUSGESCHRIEBEN_H = 8
/** alle so viele Spielstunden kommt ein neuer Auftrag, solange weniger als AUFTRAEGE_HOECHSTENS offen sind (gewählt) */
const NEU_ALLE_H = 1.5
const AUFTRAEGE_HOECHSTENS = 6
/** zu spät geliefert gibt es diesen Anteil des Lohns (gewählt) */
export const GUETER_ZU_SPAET = 0.5
/** zurückgegebene Wagen bringen diesen Anteil des Preises (gewählt) */
export const GUETER_RUECKNAHME = 0.5

/** Loks im Spiel: Tempo in km/h, Zugkraft in Wagen, Kosten je km in CHF, Preis (alles gewählt; Namen und Bilder aus dem Gleisbau) */
export const GUETER_LOKS: Partial<Record<LokTyp, { name: string; kmh: number; zugkraft: number; jeKm: number; preis: number }>> = {
  murmeli: { name: 'Murmeli', kmh: 60, zugkraft: 3, jeKm: 1.5, preis: 3000 },
  libelle: { name: 'Libelle', kmh: 100, zugkraft: 4, jeKm: 2.5, preis: 5000 },
  baer: { name: 'Bär', kmh: 80, zugkraft: 7, jeKm: 3, preis: 7000 },
  steinbock: { name: 'Steinbock', kmh: 90, zugkraft: 8, jeKm: 3.5, preis: 9000 },
  adler: { name: 'Adler', kmh: 120, zugkraft: 6, jeKm: 4, preis: 11000 },
}
export const GUETER_LOK_LISTE = Object.keys(GUETER_LOKS) as LokTyp[]
export const gueterLok = (l: LokTyp) => GUETER_LOKS[l]!

/** Wagen im Spiel je Gut: Preis, Lohn je Wagen und km, Grundlohn je Wagen (gewählt) */
export const GUETER_WAGEN: Record<Gut, { wagen: WagenTyp; name: string; preis: number; jeKm: number; grund: number }> = {
  holz: { wagen: 'rungen', name: 'Rungenwagen', preis: 600, jeKm: 4.2, grund: 200 },
  kies: { wagen: 'schuett', name: 'Schüttgutwagen', preis: 500, jeKm: 3.8, grund: 200 },
  container: { wagen: 'container', name: 'Containerwagen', preis: 700, jeKm: 4.4, grund: 250 },
  oel: { wagen: 'kessel', name: 'Kesselwagen', preis: 900, jeKm: 5, grund: 250 },
  milch: { wagen: 'milch', name: 'Milchwagen', preis: 800, jeKm: 5, grund: 250 },
  autos: { wagen: 'auto', name: 'Autowagen', preis: 900, jeKm: 4.8, grund: 300 },
  stueckgut: { wagen: 'gedeckt', name: 'Gedeckter Güterwagen', preis: 700, jeKm: 4.4, grund: 250 },
}
export const GUT_NAME: Record<Gut, string> = { holz: 'Holz', kies: 'Kies', container: 'Container', oel: 'Heizöl', milch: 'Milch', autos: 'Autos', stueckgut: 'Stückgut' }
export const gutVonWagen = (w: WagenTyp): Gut | null => (Object.keys(GUETER_WAGEN) as Gut[]).find((g) => GUETER_WAGEN[g].wagen === w) ?? null
/** Kosten je Wagen und km, beladen oder leer (gewählt) */
export const GUETER_WAGEN_JE_KM = 0.3

export interface GueterStufe {
  id: string
  name: string
  text: string
  tage: number
  geld: number
  ziel: number
  depot: string
  bahnhoefe: string[]
  gueter: Gut[]
  start: { lok: LokTyp; wagen: WagenTyp[] }
}

const MITTELLAND = ['Bern', 'Olten', 'Basel SBB', 'Zürich HB', 'Biel/Bienne', 'Solothurn', 'Aarau', 'Luzern', 'Thun', 'Fribourg/Freiburg', 'Langenthal', 'Burgdorf']
const DEUTSCHSCHWEIZ = [...MITTELLAND, 'Winterthur', 'St. Gallen', 'Schaffhausen', 'Chur', 'Zug', 'Arth-Goldau', 'Interlaken Ost', 'Spiez', 'Baden',
  'Rapperswil SG', 'Romanshorn', 'Sargans', 'Wil SG', 'Weinfelden', 'Brugg AG', 'Liestal']
const SCHWEIZ = [...DEUTSCHSCHWEIZ, 'Lausanne', 'Genève', 'Neuchâtel', 'Yverdon-les-Bains', 'Sion', 'Brig', 'Visp', 'Martigny', 'Bellinzona', 'Lugano',
  'Vevey', 'Montreux', 'Nyon', 'Aigle']

export const GUETER_STUFEN: GueterStufe[] = [
  { id: 'mittelland', name: 'Mittelland', text: '12 Bahnhöfe, 2 Spieltage, Holz, Kies und Container', tage: 2, geld: 3000, ziel: 5000, depot: 'Olten',
    bahnhoefe: MITTELLAND, gueter: ['holz', 'kies', 'container'], start: { lok: 'libelle', wagen: ['rungen', 'rungen', 'container', 'container'] } },
  { id: 'deutschschweiz', name: 'Deutschschweiz', text: '28 Bahnhöfe, 3 Spieltage, dazu Milch und Heizöl', tage: 3, geld: 6000, ziel: 12000, depot: 'Zürich HB',
    bahnhoefe: DEUTSCHSCHWEIZ, gueter: ['holz', 'kies', 'container', 'milch', 'oel'], start: { lok: 'baer', wagen: ['rungen', 'rungen', 'schuett', 'schuett', 'container', 'container'] } },
  { id: 'schweiz', name: 'Ganze Schweiz', text: '42 Bahnhöfe, 5 Spieltage, alle Güter', tage: 5, geld: 10000, ziel: 30000, depot: 'Bern',
    bahnhoefe: SCHWEIZ, gueter: ['holz', 'kies', 'container', 'milch', 'oel', 'autos', 'stueckgut'], start: { lok: 'steinbock', wagen: ['container', 'container', 'container', 'rungen', 'rungen', 'schuett', 'schuett'] } },
]

export interface GueterAuftrag {
  id: number
  gut: Gut
  menge: number
  von: number
  nach: number
  km: number
  lohn: number
  /** Spielstunde, bis zu der geliefert sein soll */
  frist: number
  /** ausgeschrieben bis */
  bis: number
  /** der erste Auftrag einer Partie: geht mit dem Startzug ohne Kauf */
  erster?: true
}

export type GueterAbschnitt =
  | { art: 'fahrt'; t0: number; t1: number; pkt: Array<[number, number]>; km: number[]; beladen: boolean }
  | { art: 'halt'; t0: number; t1: number; uic: number; laden: boolean }

export interface GueterZug {
  id: number
  lok: LokTyp
  wagen: WagenTyp[]
  /** wo er steht, oder wohin er fährt */
  ort: number
  plan?: GueterAbschnitt[]
  auftrag?: GueterAuftrag
}

export interface GueterMeldung { t: number; text: string; art: 'gut' | 'schlecht' | 'info' }

export interface GueterSpiel {
  stufe: string
  /** Spielstunden seit Tag 1, 06:00 */
  zeit: number
  ende: number
  geld: number
  start: number
  zuege: GueterZug[]
  auftraege: GueterAuftrag[]
  naechsterAuftrag: number
  nr: number
  zufall: number
  puenktlich: number
  spaet: number
  meldungen: GueterMeldung[]
  fertig?: boolean
}

export interface GueterGespeichert { geloest: Record<string, number>; laufend?: GueterSpiel }

export function gueterLesen(): GueterGespeichert {
  try {
    const x = JSON.parse(localStorage.getItem(GUETER_SCHLUESSEL) ?? '{}') as Partial<GueterGespeichert>
    return { geloest: x.geloest && typeof x.geloest === 'object' ? x.geloest : {}, laufend: x.laufend && Array.isArray(x.laufend.zuege) ? x.laufend : undefined }
  } catch { return { geloest: {} } }
}
export function gueterMerken(g: GueterGespeichert) {
  try { localStorage.setItem(GUETER_SCHLUESSEL, JSON.stringify(g)) } catch { /* ohne Speicher nur jetzt */ }
}

/** fester Zufall (mulberry32), der Stand liegt im Spiel, damit ein gemerktes Spiel gleich weitergeht */
function zufall(s: GueterSpiel): number {
  let t = (s.zufall = (s.zufall + 0x6D2B79F5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const ganz = (s: GueterSpiel, a: number, b: number) => a + Math.floor(zufall(s) * (b - a + 1))

/** Uhrzeit im Spiel: «Tag 1, 06:00» */
export function gueterUhr(h: number, kurz = false) {
  const ab = h + 6
  const tag = Math.floor(ab / 24) + 1
  const m = Math.floor(((ab % 24) + 24) % 24 * 60)
  const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0')
  return kurz ? `${hh}:${mm}` : `Tag ${tag}, ${hh}:${mm}`
}
/** nachts (20 bis 6 Uhr) */
export const gueterNacht = (h: number) => { const u = ((h + 6) % 24 + 24) % 24; return u >= 20 || u < 6 }
export const chf = (n: number) => `CHF ${Math.round(n).toLocaleString('de-CH').replace(/’/g, "'")}`
export const zahl = (n: number) => Math.round(n).toLocaleString('de-CH').replace(/’/g, "'")

/** ein Weg im Netz: Punkte in der Zeichnung der Netzkarte und die Länge bis zu jedem Punkt */
export interface GueterWeg { pkt: Array<[number, number]>; km: number[]; laenge: number }

/** sucht Wege im Netz der Seite «Strecke» über die Bahnen des Spiels, je Paar einmal */
export function gueterWege(netz: StreckenNetz, linien: Map<number, Stueck[]>) {
  const nachbarn: Nachbarn = new Map()
  for (const e of netz.abschnitte) {
    if (!GUETER_BAHNEN.has(bahnVon(e))) continue
    nachbarn.set(e.von, [...(nachbarn.get(e.von) ?? []), [e.nach, e]])
    nachbarn.set(e.nach, [...(nachbarn.get(e.nach) ?? []), [e.von, e]])
  }
  const cache = new Map<string, GueterWeg | null>()
  return (von: number, nach: number): GueterWeg | null => {
    const s = `${von}-${nach}`
    if (cache.has(s)) return cache.get(s)!
    const a = netz.bahnhoefe[String(von)], b = netz.bahnhoefe[String(nach)]
    let r: GueterWeg | null = null
    if (a && b && a !== b) {
      const w = wegSuchen(nachbarn, a, b)
      if (w) {
        const pkt: Array<[number, number]> = []
        w.abschnitte.forEach((e, j) => {
          for (const p of abschnittVerlauf(e, e.von === w.punkte[j], linien, netz)) {
            const l = pkt[pkt.length - 1]
            if (!l || l[0] !== p[0] || l[1] !== p[1]) pkt.push(p)
          }
        })
        if (pkt.length >= 2) {
          const km = [0]
          for (let i = 1; i < pkt.length; i++) km.push(km[i - 1] + Math.hypot(pkt[i][0] - pkt[i - 1][0], pkt[i][1] - pkt[i - 1][1]) * KM_JE_GRAD)
          r = { pkt, km, laenge: km[km.length - 1] }
        }
      }
    }
    cache.set(s, r)
    return r
  }
}
export type GueterWegFn = ReturnType<typeof gueterWege>

/** Bahnhöfe der Stufe, die im Index und im Netz liegen, mit Nummer */
export function stufeBahnhoefe(stufe: GueterStufe, nachName: Map<string, number>): number[] {
  return stufe.bahnhoefe.map((n) => nachName.get(n)).filter((u): u is number => u !== undefined)
}

export function neuesSpiel(stufe: GueterStufe, depot: number, saat: number): GueterSpiel {
  return {
    stufe: stufe.id, zeit: 0, ende: stufe.tage * 24, geld: stufe.geld, start: stufe.geld,
    zuege: [{ id: 1, lok: stufe.start.lok, wagen: [...stufe.start.wagen], ort: depot }],
    auftraege: [], naechsterAuftrag: 0, nr: 1, zufall: saat | 0, puenktlich: 0, spaet: 0, meldungen: [],
  }
}

/** ein neuer Auftrag zwischen zwei Bahnhöfen der Stufe, mindestens 25 km Weg (gewählt) */
function auftragErfinden(s: GueterSpiel, stufe: GueterStufe, orte: number[], weg: GueterWegFn, erster = false): GueterAuftrag | null {
  // der erste Auftrag: ab dem Depot, mit dem Gut, für das der Startzug die meisten Wagen hat, so viele Wagen, wie er davon hat
  const z0 = s.zuege[0]
  const startGut = stufe.gueter.map((g) => [g, z0 ? passendeWagen(z0, g) : 0] as const).sort((a, b) => b[1] - a[1])[0]
  for (let versuch = 0; versuch < 40; versuch++) {
    const von = erster && z0 ? z0.ort : orte[ganz(s, 0, orte.length - 1)], nach = orte[ganz(s, 0, orte.length - 1)]
    if (von === nach) continue
    const w = weg(von, nach)
    if (!w || w.laenge < (erster ? 40 : 25)) continue
    if (s.auftraege.some((a) => a.von === von && a.nach === nach)) continue
    const gut = erster ? startGut[0] : stufe.gueter[ganz(s, 0, stufe.gueter.length - 1)]
    const menge = erster ? Math.max(1, startGut[1]) : ganz(s, 2, Math.min(6, Math.max(...s.zuege.map((z) => gueterLok(z.lok).zugkraft), 4) - 1))
    const g = GUETER_WAGEN[gut]
    const lohn = Math.round((menge * (w.laenge * g.jeKm + g.grund)) / 50) * 50
    // Frist: Fahrt mit 70 km/h, Laden und Entladen, dazu Luft; Milch knapper (gewählt)
    const luft = erster ? 8 : gut === 'milch' ? ganz(s, 3, 5) : ganz(s, 5, 10)
    const frist = s.zeit + Math.ceil(w.laenge / 70 + 2 * GUETER_LADEN_H + luft)
    return { id: s.nr++, gut, menge, von, nach, km: w.laenge, lohn, frist, bis: s.zeit + AUSGESCHRIEBEN_H + (erster ? 4 : 0), ...(erster ? { erster: true as const } : {}) }
  }
  return null
}

/** wie viele Wagen für dieses Gut am Zug hängen */
export const passendeWagen = (z: GueterZug, g: Gut) => z.wagen.filter((w) => w === GUETER_WAGEN[g].wagen).length

export interface GueterVorschlag { ok: boolean; grund?: string; kosten: number; an: number; leerKm: number; plan: GueterAbschnitt[] }

/** was eine Fahrt kostet und wann der Zug ankommt, ohne sie anzutreten */
export function vorschlag(s: GueterSpiel, z: GueterZug, a: GueterAuftrag, weg: GueterWegFn): GueterVorschlag {
  const lok = gueterLok(z.lok)
  const plan: GueterAbschnitt[] = []
  let t = s.zeit, leerKm = 0
  const fahrt = (von: number, nach: number, beladen: boolean): boolean => {
    const w = weg(von, nach)
    if (!w) return false
    const dauer = w.laenge / lok.kmh
    plan.push({ art: 'fahrt', t0: t, t1: t + dauer, pkt: w.pkt, km: w.km, beladen })
    t += dauer
    return true
  }
  let ok = true
  if (z.ort !== a.von) { ok = fahrt(z.ort, a.von, false); leerKm = plan[0]?.art === 'fahrt' ? plan[0].km[plan[0].km.length - 1] : 0 }
  plan.push({ art: 'halt', t0: t, t1: t + GUETER_LADEN_H, uic: a.von, laden: true }); t += GUETER_LADEN_H
  ok = ok && fahrt(a.von, a.nach, true)
  plan.push({ art: 'halt', t0: t, t1: t + GUETER_LADEN_H, uic: a.nach, laden: false }); t += GUETER_LADEN_H
  const km = leerKm + a.km
  const kosten = Math.round(km * (lok.jeKm + z.wagen.length * GUETER_WAGEN_JE_KM))
  const n = passendeWagen(z, a.gut)
  let grund: string | undefined
  if (z.plan) grund = 'Der Zug ist unterwegs.'
  else if (!ok) grund = 'Im Netz des Spiels liess sich kein Weg finden.'
  else if (n < a.menge) grund = `Es fehlen ${a.menge - n} × ${GUETER_WAGEN[a.gut].name}.`
  return { ok: !grund, grund, kosten, an: t, leerKm, plan }
}

/** den Auftrag annehmen: die Kosten gleich bezahlen, der Zug fährt los */
export function abfahren(s: GueterSpiel, zugId: number, auftragId: number, v: GueterVorschlag): GueterSpiel {
  const n = structuredClone(s)
  const a = n.auftraege.find((x) => x.id === auftragId)
  const z = n.zuege.find((x) => x.id === zugId)
  if (!a || !z || !v.ok) return s
  n.geld -= v.kosten
  z.plan = v.plan
  z.auftrag = a
  z.ort = a.nach
  n.auftraege = n.auftraege.filter((x) => x.id !== auftragId)
  return n
}

/** wann das nächste Ereignis fällig ist */
export function naechstesEreignis(s: GueterSpiel): number {
  let t = Math.min(s.ende, s.naechsterAuftrag)
  for (const z of s.zuege) if (z.plan?.length) t = Math.min(t, z.plan[z.plan.length - 1].t1)
  for (const a of s.auftraege) t = Math.min(t, a.bis)
  return t
}

export interface GueterErgebnis { spiel: GueterSpiel; toene: Array<'richtig' | 'falsch'> }

/** alles bis zur Zeit t: Ankünfte, verfallene und neue Aufträge, das Ende */
export function fortschreiten(alt: GueterSpiel, t: number, stufe: GueterStufe, orte: number[], weg: GueterWegFn, name: (u: number) => string): GueterErgebnis {
  const s = structuredClone(alt)
  const toene: Array<'richtig' | 'falsch'> = []
  const bis = Math.min(t, s.ende)
  for (let schutz = 0; schutz < 200; schutz++) {
    const e = naechstesEreignis(s)
    if (e > bis) break
    s.zeit = e
    for (const z of s.zuege) {
      const p = z.plan
      if (!p?.length || p[p.length - 1].t1 > e) continue
      const a = z.auftrag
      if (a) {
        const puenktlich = p[p.length - 1].t1 <= a.frist + 1e-9
        const lohn = puenktlich ? a.lohn : Math.round(a.lohn * GUETER_ZU_SPAET)
        s.geld += lohn
        if (puenktlich) s.puenktlich++; else s.spaet++
        s.meldungen.unshift({ t: e, art: puenktlich ? 'gut' : 'schlecht',
          text: `Zug ${z.id}: ${GUT_NAME[a.gut]} in ${name(a.nach)} ${puenktlich ? 'pünktlich' : 'zu spät'} geliefert, ${chf(lohn)}` })
        toene.push(puenktlich ? 'richtig' : 'falsch')
      } else s.meldungen.unshift({ t: e, art: 'info', text: `Zug ${z.id} ist leer in ${name(z.ort)} angekommen.` })
      z.plan = undefined
      z.auftrag = undefined
    }
    const vorher = s.auftraege.length
    s.auftraege = s.auftraege.filter((a) => a.bis > e)
    if (s.auftraege.length < vorher) s.meldungen.unshift({ t: e, art: 'info', text: 'Ein Auftrag ist verfallen, ein anderer Betrieb hat ihn übernommen.' })
    if (s.naechsterAuftrag <= e) {
      // am Anfang gleich vier Aufträge
      const wieviele = e === 0 ? 4 : 1
      for (let k = 0; k < wieviele && s.auftraege.length < AUFTRAEGE_HOECHSTENS; k++) {
        const a = auftragErfinden(s, stufe, orte, weg, e === 0 && k === 0)
        if (a) s.auftraege.push(a)
      }
      s.naechsterAuftrag = e + NEU_ALLE_H
    }
    if (e >= s.ende) { s.fertig = true; break }
  }
  s.zeit = bis
  s.meldungen = s.meldungen.slice(0, 12)
  return { spiel: s, toene }
}

/** wo ein Zug zur Zeit t ist, in der Zeichnung der Netzkarte */
export function zugLage(z: GueterZug, t: number, lage: (u: number) => [number, number] | null): { x: number; y: number; faehrt: boolean } | null {
  const p = z.plan
  if (!p?.length) { const l = lage(z.ort); return l ? { x: l[0], y: l[1], faehrt: false } : null }
  const ab = p.find((x) => t < x.t1) ?? p[p.length - 1]
  if (ab.art === 'halt') { const l = lage(ab.uic); return l ? { x: l[0], y: l[1], faehrt: false } : null }
  const f = Math.max(0, Math.min(1, (t - ab.t0) / (ab.t1 - ab.t0 || 1)))
  const ziel = f * ab.km[ab.km.length - 1]
  let i = 1
  while (i < ab.km.length - 1 && ab.km[i] < ziel) i++
  const k0 = ab.km[i - 1], k1 = ab.km[i]
  const q = (ziel - k0) / (k1 - k0 || 1)
  const [x0, y0] = ab.pkt[i - 1], [x1, y1] = ab.pkt[i]
  return { x: x0 + (x1 - x0) * q, y: y0 + (y1 - y0) * q, faehrt: true }
}

/** was der Zug gerade tut, in Worten */
export function zugTun(z: GueterZug, t: number, name: (u: number) => string): string {
  const p = z.plan
  if (!p?.length) return `steht in ${name(z.ort)}`
  const ab = p.find((x) => t < x.t1) ?? p[p.length - 1]
  const g = z.auftrag ? GUT_NAME[z.auftrag.gut] : ''
  if (ab.art === 'halt') return ab.laden ? `lädt ${g} in ${name(ab.uic)}` : `entlädt ${g} in ${name(ab.uic)}`
  return ab.beladen ? `fährt mit ${g} nach ${name(z.ort)}` : `fährt leer nach ${name(z.auftrag?.von ?? z.ort)}`
}

/** eine Leerfahrt ohne Auftrag: Dauer und Kosten, ohne sie anzutreten */
export function leerVorschlag(s: GueterSpiel, z: GueterZug, nach: number, weg: GueterWegFn) {
  const w = z.ort !== nach ? weg(z.ort, nach) : null
  if (!w || z.plan) return null
  const lok = gueterLok(z.lok)
  const dauer = w.laenge / lok.kmh
  const kosten = Math.round(w.laenge * (lok.jeKm + z.wagen.length * GUETER_WAGEN_JE_KM))
  // Fahrten gehen auch ohne Geld, das Konto darf ins Minus (gewählt), damit ein Betrieb nie festsitzt
  return { km: w.laenge, an: s.zeit + dauer, kosten, ok: true,
    plan: [{ art: 'fahrt', t0: s.zeit, t1: s.zeit + dauer, pkt: w.pkt, km: w.km, beladen: false }] as GueterAbschnitt[] }
}
export function leerFahren(s: GueterSpiel, zugId: number, nach: number, weg: GueterWegFn): GueterSpiel {
  const z = s.zuege.find((x) => x.id === zugId)
  const v = z && leerVorschlag(s, z, nach, weg)
  if (!v || !v.ok) return s
  const n = structuredClone(s)
  const nz = n.zuege.find((x) => x.id === zugId)!
  n.geld -= v.kosten
  nz.plan = v.plan
  nz.ort = nach
  return n
}

/** Wagen kaufen und an einen stehenden Zug hängen */
export function wagenKaufen(s: GueterSpiel, zugId: number, gut: Gut): GueterSpiel {
  const z = s.zuege.find((x) => x.id === zugId)
  const g = GUETER_WAGEN[gut]
  if (!z || z.plan || s.geld < g.preis || z.wagen.length >= gueterLok(z.lok).zugkraft) return s
  const n = structuredClone(s)
  const nz = n.zuege.find((x) => x.id === zugId)!
  nz.wagen.push(g.wagen)
  n.geld -= g.preis
  return n
}
export function wagenAbgeben(s: GueterSpiel, zugId: number, i: number): GueterSpiel {
  const z = s.zuege.find((x) => x.id === zugId)
  if (!z || z.plan || !z.wagen[i]) return s
  const n = structuredClone(s)
  const nz = n.zuege.find((x) => x.id === zugId)!
  const g = gutVonWagen(nz.wagen[i])
  nz.wagen.splice(i, 1)
  n.geld += Math.round((g ? GUETER_WAGEN[g].preis : 0) * GUETER_RUECKNAHME)
  return n
}
export function lokKaufen(s: GueterSpiel, lok: LokTyp, depot: number): GueterSpiel {
  const l = gueterLok(lok)
  if (s.geld < l.preis) return s
  const n = structuredClone(s)
  n.geld -= l.preis
  n.zuege.push({ id: Math.max(0, ...n.zuege.map((z) => z.id)) + 1, lok, wagen: [], ort: depot })
  return n
}

/** Gewinn der Partie: Geld am Schluss weniger Geld am Anfang (Fahrzeuge zählen nicht) */
export const gewinn = (s: GueterSpiel) => s.geld - s.start

/**
 * «Linien-Domino» (Michael, 2026-11-29: «Bitte beides bauen. Wie bisher darf nur ich sie sehen»), Logik ohne Darstellung
 * (komponenten/Domino.tsx): Von A nach B, Stein an Stein. Jeder Stein ist ein Stück eines Wegs durchs Netz der Seite «Strecke» zwischen zwei
 * grossen Bahnhöfen; dazu Steine, die von einem Bahnhof des Wegs zu einem anderen grossen Bahnhof abseits führen, in eine Sackgasse. Der Weg ist
 * der kürzeste im Netz (wegSuchen), wie auf der Seite «Strecke»; ob ein Zug ihn so fährt, sagen die Daten nicht. Gross heisst: unter den
 * GROSSE Bahnhöfen mit den meisten Ein- und Aussteigenden laut Index der App. Alles Weitere gewählt.
 */
import { nachbarnBauen } from './bahnen'
import type { BahnhofIndex, StreckenNetz } from './typen'
import { type Nachbarn, wegSuchen } from './wegsuche'

export const RUNDEN = 5
/** so viele Bahnhöfe gelten als gross (gewählt) */
const GROSSE = 70
/** Luftlinie von A nach B in km (gewählt) */
const LUFT_VON = 60, LUFT_BIS = 200
/** Steine des Wegs (gewählt) */
const STEINE_VON = 3, STEINE_BIS = 6
/** falsche Steine je Runde (gewählt) */
export const FALSCHE = 3
/** Abzug je Sackgasse und je Stein, der nicht passt (gewählt) */
export const ABZUG_SACKGASSE = 25, ABZUG_PASST_NICHT = 10

export interface DStation { k: string; uic: number; name: string; lat: number; lon: number; dwv: number }
export interface Stein { id: number; a: DStation; b: DStation; richtig: boolean }
export interface DRunde { start: DStation; ziel: DStation; steine: Stein[]; weg: DStation[] }

const km = (a: DStation, b: DStation) => {
  const x = (b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180), y = b.lat - a.lat
  return Math.hypot(x, y) * 111.2
}
function mischen<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export interface DVorrat { gross: DStation[]; nachbarn: Nachbarn }

export function vorratBauen(netz: StreckenNetz, index: BahnhofIndex): DVorrat {
  const gross = index.bahnhoefe
    .filter((b) => b.dwv !== null && b.lat !== null && b.lon !== null && netz.bahnhoefe[String(b.uic)])
    .sort((a, b) => b.dwv! - a.dwv!)
    .slice(0, GROSSE)
    .map((b) => ({ k: netz.bahnhoefe[String(b.uic)], uic: b.uic, name: b.name, lat: b.lat!, lon: b.lon!, dwv: b.dwv! }))
  return { gross, nachbarn: nachbarnBauen(netz, new Set()) }
}

/** eine Runde, oder null, wenn der Zufall keine passende fand */
function rundeVersuchen(v: DVorrat): DRunde | null {
  const [start, ziel] = mischen(v.gross)
  if (!start || !ziel) return null
  const luft = km(start, ziel)
  if (luft < LUFT_VON || luft > LUFT_BIS) return null
  const w = wegSuchen(v.nachbarn, start.k, ziel.k)
  if (!w) return null
  const aufWeg = new Set(w.punkte)
  const nachK = new Map(v.gross.map((s) => [s.k, s]))
  let halte = w.punkte.map((k) => nachK.get(k)).filter((s): s is DStation => !!s)
  // zu viele: die kleineren weglassen, Start und Ziel bleiben
  while (halte.length - 1 > STEINE_BIS) {
    const mitte = halte.slice(1, -1)
    const kleinster = mitte.reduce((m, s) => (s.dwv < m.dwv ? s : m))
    halte = halte.filter((s) => s !== kleinster)
  }
  if (halte.length - 1 < STEINE_VON || halte[0] !== start || halte[halte.length - 1] !== ziel) return null
  let id = 0
  const steine: Stein[] = []
  for (let i = 1; i < halte.length; i++) steine.push({ id: id++, a: halte[i - 1], b: halte[i], richtig: true })
  // falsche: von einem Bahnhof des Wegs (nicht dem Ziel) zu einem grossen Bahnhof abseits des Wegs, höchstens 70 km Luftlinie (gewählt)
  const namen = new Set(halte.map((s) => s.k))
  for (const von of mischen(halte.slice(0, -1))) {
    if (steine.length - (halte.length - 1) >= FALSCHE) break
    const nach = mischen(v.gross).find((x) => !namen.has(x.k) && !aufWeg.has(x.k) && km(von, x) <= 70 && wegSuchen(v.nachbarn, von.k, x.k))
    if (!nach) continue
    namen.add(nach.k)
    steine.push({ id: id++, a: von, b: nach, richtig: false })
  }
  if (steine.length - (halte.length - 1) < 2) return null
  // beliebig gedreht, damit die Richtung nichts verrät
  return { start, ziel, weg: halte, steine: mischen(steine).map((s) => (Math.random() < 0.5 ? s : { ...s, a: s.b, b: s.a })) }
}

export function rundenZiehen(v: DVorrat): DRunde[] {
  const r: DRunde[] = []
  const paare = new Set<string>()
  for (let i = 0; i < 400 && r.length < RUNDEN; i++) {
    const x = rundeVersuchen(v)
    if (!x || paare.has(x.start.k) || paare.has(x.ziel.k)) continue
    paare.add(x.start.k); paare.add(x.ziel.k)
    r.push(x)
  }
  return r
}

export const punkteRunde = (sackgassen: number, passtNicht: number) =>
  Math.max(0, 100 - ABZUG_SACKGASSE * sackgassen - ABZUG_PASST_NICHT * passtNicht)

const BEST = 'taktland.domino.best'
export function bestLesen(): number | null {
  try { const x = Number(localStorage.getItem(BEST)); return Number.isFinite(x) && x > 0 ? x : null } catch { return null }
}
/** true, wenn es ein neuer Bestwert ist */
export function bestSetzen(p: number): boolean {
  const alt = bestLesen()
  if (alt !== null && alt >= p) return false
  try { localStorage.setItem(BEST, String(p)) } catch { /* nur für jetzt */ }
  return true
}

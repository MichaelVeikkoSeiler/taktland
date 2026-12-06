/**
 * Die Schweizer Karte mit Bahnhöfen als Bild fürs Bilderpuzzle (Michael, 2026-11-29: «Kannst du beim Bilderpuzzle noch die Schweizerkarte mit
 * Bahnhöfen hinterlegen. Je mehr Teile ausgewählt je mehr Bahnhöfe sind aufgeführt»): auf dem Gerät gezeichnet (Canvas) aus denselben Daten wie
 * die Karten der App: Landesgrenze und Kantone (BFS, data/kartengrund.json), grosse Flüsse (swissTLMRegio), Seen (data/seen.json), das
 * Streckennetz (data/karte.json) und die Bahnhöfe mit den meisten Ein- und Aussteigenden laut Index der App (SBB). Je Teil gut zwei Bahnhöfe
 * mehr (BAHNHOEFE_*, gewählt); Namen nur, wo sie einander nicht überdecken. Farben und Grössen gewählt.
 */
import { indexLaden, karteLaden, kartengrundLaden, seenLaden } from './daten'
import type { KodierterZug } from './typen'

const LAENGE_ZU_BREITE = 73_000 / 111_200
/** so viele Bahnhöfe: BAHNHOEFE_GRUND + Teile · BAHNHOEFE_JE_TEIL (4 Teile 20, 84 Teile gut 210) */
const BAHNHOEFE_GRUND = 10
const BAHNHOEFE_JE_TEIL = 2.4
const BREITE = 2400

type Pkt = [number, number]
const pkt = (la: number, lo: number): Pkt => [lo / 1e5 * LAENGE_ZU_BREITE, -la / 1e5]
function zug(z: KodierterZug): Pkt[] {
  let [la, lo] = z.start
  const p = [pkt(la, lo)]
  for (let i = 0; i < z.d.length; i += 2) { la += z.d[i]; lo += z.d[i + 1]; p.push(pkt(la, lo)) }
  return p
}

let daten: Promise<{
  land: Pkt[][]; kantone: Pkt[][]; fluesse: Pkt[][]; seen: Pkt[][][]; linien: Pkt[][]; bahnhoefe: Array<{ name: string; p: Pkt; dwv: number }>
}> | null = null

function datenLaden() {
  daten ??= Promise.all([kartengrundLaden(), seenLaden(), karteLaden(), indexLaden()]).then(([g, s, k, ix]) => {
    const linien: Pkt[][] = []
    for (const stuecke of Object.values(k.linien)) {
      for (const { start, d } of stuecke) {
        let [, la, lo] = start
        const p = [pkt(la, lo)]
        for (let i = 0; i < d.length; i += 3) { la += d[i + 1]; lo += d[i + 2]; p.push(pkt(la, lo)) }
        linien.push(p)
      }
    }
    return {
      land: g.land.map(zug),
      kantone: g.kanton.map(zug),
      fluesse: g.fluesse.filter((f) => f.k >= 4).map(zug),
      seen: s.seen.map((see) => see.ringe.map(zug)),
      linien,
      bahnhoefe: ix.bahnhoefe
        .filter((b) => b.lat !== null && b.lon !== null && b.dwv !== null && !b.ohne_bahnhofseite)
        .map((b) => ({ name: b.name, p: [b.lon! * LAENGE_ZU_BREITE, -b.lat!] as Pkt, dwv: b.dwv! }))
        .sort((a, b) => b.dwv - a.dwv),
    }
  }).catch((e) => { daten = null; throw e })
  return daten
}

const bilder = new Map<string, Promise<string>>()

/** Farben am Tag und in der Nacht (Nacht seit 2026-12-06, Michael: «Ja, mach die Nachtversion selbst»; Farben gewählt) */
const TAG = { ausland: '#e4ebef', land: '#f5f1e6', kanton: '#d9d0bd', grenze: '#a8a08e', fluss: '#8fbbd9', see: '#a9cfe9', ufer: '#86b4d6', linie: '#5a5a5a',
  punkt: '#a8102e', ring: '#ffffff', schein: '', name: '#212121', nameRand: 'rgba(255,255,255,.92)' }
const NACHT = { ausland: '#0c1626', land: '#1f2630', kanton: '#323b47', grenze: '#56606e', fluss: '#2c4f70', see: '#1b3a5c', ufer: '#2f5b85', linie: '#8a8f96',
  punkt: '#ffd27a', ring: '#fff6dc', schein: 'rgba(255,200,110,0.55)', name: '#f4efe4', nameRand: 'rgba(12,22,38,.92)' }

/** das Bild als JPEG-Adresse, je Zahl der Teile einmal gezeichnet */
export function karteZeichnen(teile: number, nacht = false): Promise<string> {
  const schluessel = `${teile}${nacht ? 'n' : ''}`
  let p = bilder.get(schluessel)
  if (!p) {
    p = datenLaden().then((d) => zeichnen(d, teile, nacht))
    p.catch(() => bilder.delete(schluessel))
    bilder.set(schluessel, p)
  }
  return p
}

function zeichnen(d: Awaited<ReturnType<typeof datenLaden>>, teile: number, nacht: boolean): string {
  const F = nacht ? NACHT : TAG
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const r of d.land) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const rand = (x1 - x0) * 0.04
  x0 -= rand; x1 += rand; y0 -= rand; y1 += rand
  const k = BREITE / (x1 - x0)
  const hoehe = Math.round((y1 - y0) * k)
  const c = document.createElement('canvas')
  c.width = BREITE; c.height = hoehe
  const g = c.getContext('2d')!
  const X = (p: Pkt) => (p[0] - x0) * k, Y = (p: Pkt) => (p[1] - y0) * k
  const weg = (ringe: Pkt[][], zu: boolean) => {
    g.beginPath()
    for (const r of ringe) { r.forEach((p, i) => (i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)))); if (zu) g.closePath() }
  }
  // Ausland, Land, Kantone
  g.fillStyle = F.ausland; g.fillRect(0, 0, BREITE, hoehe)
  weg(d.land, true); g.fillStyle = F.land; g.fill('evenodd')
  weg(d.kantone, true); g.strokeStyle = F.kanton; g.lineWidth = 2; g.stroke()
  weg(d.land, true); g.strokeStyle = F.grenze; g.lineWidth = 3.5; g.stroke()
  // Flüsse und Seen
  // Flüsse nur in der Schweiz, das Ausland bleibt ruhig
  g.save(); weg(d.land, true); g.clip('evenodd')
  weg(d.fluesse, false); g.strokeStyle = F.fluss; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke()
  g.restore()
  for (const see of d.seen) { weg(see, true); g.fillStyle = F.see; g.fill('evenodd'); g.strokeStyle = F.ufer; g.lineWidth = 1.5; g.stroke() }
  // Strecken
  weg(d.linien, false); g.strokeStyle = F.linie; g.lineWidth = 2.6; g.lineCap = 'round'; g.stroke()
  // Bahnhöfe und Namen
  const n = Math.round(BAHNHOEFE_GRUND + teile * BAHNHOEFE_JE_TEIL)
  const auswahl = d.bahnhoefe.slice(0, n)
  const schrift = Math.round(Math.max(20, Math.min(44, 46 - n * 0.12)))
  const r = Math.max(6, schrift * 0.32)
  for (const b of auswahl) {
    g.beginPath(); g.arc(X(b.p), Y(b.p), r, 0, 2 * Math.PI)
    // nachts leuchten die Bahnhöfe mit einem warmen Schein
    if (F.schein) { g.save(); g.shadowColor = F.schein; g.shadowBlur = r * 4; g.fillStyle = F.punkt; g.fill(); g.restore() }
    g.fillStyle = F.punkt; g.fill(); g.lineWidth = r * 0.45; g.strokeStyle = F.ring; g.stroke()
  }
  g.font = `bold ${schrift}px Helvetica, Arial, sans-serif`
  g.textBaseline = 'middle'
  const belegt: Array<[number, number, number, number]> = auswahl.map((b) => [X(b.p) - r, Y(b.p) - r, X(b.p) + r, Y(b.p) + r])
  for (const b of auswahl) {
    const w = g.measureText(b.name).width, x = X(b.p), y = Y(b.p)
    for (const rechts of [true, false]) {
      const lx = rechts ? x + r * 1.8 : x - r * 1.8 - w
      const f: [number, number, number, number] = [lx - 4, y - schrift * 0.6, lx + w + 4, y + schrift * 0.6]
      if (f[0] < 0 || f[2] > BREITE) continue
      if (belegt.some((q) => q[0] < f[2] && f[0] < q[2] && q[1] < f[3] && f[1] < q[3] && !(q[2] - q[0] === 2 * r && Math.hypot((q[0] + r) - x, (q[1] + r) - y) < 1))) continue
      belegt.push(f)
      g.lineWidth = schrift * 0.28; g.strokeStyle = F.nameRand; g.lineJoin = 'round'; g.strokeText(b.name, lx, y)
      g.fillStyle = F.name; g.fillText(b.name, lx, y)
      break
    }
  }
  return c.toDataURL('image/jpeg', 0.9)
}

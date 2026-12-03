/**
 * Gleisbau mit den Bildern von ChatGPT (Michael, 2026-11-22/23: abgestimmt mit ChatGPT, «Ich würde gerne mal testen»): Grund, Texturen und Objekte
 * als Bilder, Gleise, Ufer, Waldrand, Felsgebiet und Schatten im Programm. Die Bilder liegen in src/assets/gleisbau (aus Michaels PNG zugeschnitten,
 * gesäubert und verkleinert), ihre Masse in src/assets/gleisbau-masse.json. Lage, Auswahl und Grösse der Objekte nach festem Zufall je Feld.
 * Ein Baukasten, keine Wirklichkeit: alle Masse und Regeln gewählt.
 */
import { type Brett, type Feld, flussKanten, strasseAlsBruecke, strasseGerade, strasseUeberGleis, grosseKurve, grossGeometrie, istBahnhof, spalten, strassenKanten, type Stueck, tunnelWeiter, kanteVon, wege, wegPunkte, zeilen, type Grundboden, grundboden, grossLinien } from '../gleisbau'
import type { ReactElement } from 'react'
import MASSE from '../assets/gleisbau-masse.json'

const URLS = import.meta.glob('../assets/gleisbau/*.webp', { eager: true, import: 'default' }) as Record<string, string>
type Masse = { w: number; h: number; oeffnung?: number[]; balken?: number }
const M = MASSE as Record<string, Masse>
export const bild = (name: string) => URLS[`../assets/gleisbau/${name}.webp`]
export const masse = (name: string) => M[name]

/** fester Zufall je Feld, damit die Landschaft beim Neuzeichnen bleibt */
export function zufall(i: number, j: number, k: number) {
  const x = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return x - Math.floor(x)
}

/** Höhe der Kachel ohne ihre dunklere Unterkante (wie in Gleisbau.tsx) */
const KACHEL_H = 0.935

/** die Texturen als Muster über das ganze Brett, je Bild zwei Felder breit; ausserhalb von display:none, sonst zeichnet Chrome sie nicht */
/**
 * Schotter mit Körnung (Michael, 2026-12-01: «Schotter zudem etwas strukturiert»): auf dem Grundton viele kleine Steine in drei Tönen nach festem
 * Zufall, als Muster von 0,5 Feldern, damit das Bild der Gleise gleich bleibt; Grösse, Dichte und Farben gewählt
 */
const SCHOTTER_STEINE = (() => {
  let z = 12345
  const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647 }
  const toene = ['#a59d91', '#d4cec4', '#8f887e', '#bdb5a8']
  return Array.from({ length: 140 }, () => ({ x: r() * 0.5, y: r() * 0.5, rx: 0.006 + r() * 0.008, ry: 0.005 + r() * 0.006, w: r() * 180, f: toene[Math.floor(r() * toene.length)] }))
})()
function SchotterMuster() {
  return (
    <pattern id="gb-schotter" patternUnits="userSpaceOnUse" width={0.5} height={0.5}>
      <rect width={0.5} height={0.5} fill="#c2bbb0" />
      {SCHOTTER_STEINE.map((s, k) => [-0.5, 0, 0.5].flatMap((dx) => [-0.5, 0, 0.5].map((dy) => (
        <ellipse key={`${k},${dx},${dy}`} cx={s.x + dx} cy={s.y + dy} rx={s.rx} ry={s.ry} fill={s.f} transform={`rotate(${s.w} ${s.x + dx} ${s.y + dy})`} />
      ))).filter((_, n) => { const dx = [-0.5, 0, 0.5][Math.floor(n / 3)], dy = [-0.5, 0, 0.5][n % 3]; const x = s.x + dx, y = s.y + dy; return x > -0.02 && x < 0.52 && y > -0.02 && y < 0.52 }))}
    </pattern>
  )
}

export function MusterDefs() {
  const muster = (id: string, name: string) => (
    <pattern key={id} id={id} patternUnits="userSpaceOnUse" width={2} height={2}>
      <image href={bild(name)} width={2} height={2} preserveAspectRatio="none" />
    </pattern>
  )
  return (
    <svg width={0} height={0} aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        {muster('gb-wald', 'gb_textur_waldboden_01')}
        {muster('gb-wald-winter', 'gb_textur_waldboden_winter_01')}
        {muster('gb-eis', 'gb_textur_eis_01')}
        {muster('gb-fels', 'gb_textur_fels_01')}
        {muster('gb-wasser', 'gb_textur_wasser_01')}
        {muster('gb-reben', 'gb_textur_rebberg_01')}
        {muster('gb-schnee', 'gb_textur_schnee_01')}
        {muster('gb-acker', 'gb_textur_acker_01')}
        <SchotterMuster />
      </defs>
    </svg>
  )
}

/**
 * Gelände (Michael, 2026-11-24: «Elemente für die Landschaft …, die eine gewisse Topologie darstellen? Irgendwie mit einem Verlauf pro Element; teilweise
 * auch diagonal»). Seit 2026-11-26 multipliziert auf den Grund statt darübergelegt, mit einer steilen Böschung in der Mitte des Felds statt eines Verlaufs von
 * Kante zu Kante, dazu Aussen- und Innenecken, damit man Hochebenen und Täler legen kann (Michael: «Der Verlauf über der Wiese soll nicht ein darüberliegender
 * Lauf sein, sondern multipliziert auf der Wiese. Zudem soll der Verlauf nicht linear von der einen Kante zur anderen Kante sein, sondern ein schärferer Verlauf
 * innerhalb der Kante. So soll es auch Kurven geben, damit man wie eine Plattform, die höher zu liegen scheint, produzieren kann. Eine Hochebene quasi oder ein
 * Tal»). Die hohe Seite bleibt, wie sie ist, die Böschung ist dunkel, am Fuss am dunkelsten, die tiefe Seite leicht dunkler. Nummern: 0 bis 7 Kante, hoch
 * in Richtung N, NO, O, SO, S, SW, W, NW; 8 Hügel, 9 Mulde (wie bisher); 10 bis 13 Aussenecke, hoch in der Ecke NO, SO, SW, NW (Ecke einer Hochebene);
 * 14 bis 17 Innenecke, tief in der Ecke NO, SO, SW, NW (Ecke eines Tals). Stärken und Lage der Böschung gewählt
 */
export const GELAENDE_NAMEN = ['Kante, oben im Norden', 'Kante, oben im Nordosten', 'Kante, oben im Osten', 'Kante, oben im Südosten', 'Kante, oben im Süden',
  'Kante, oben im Südwesten', 'Kante, oben im Westen', 'Kante, oben im Nordwesten', 'Hügel', 'Mulde',
  'Aussenecke, oben im Nordosten', 'Aussenecke, oben im Südosten', 'Aussenecke, oben im Südwesten', 'Aussenecke, oben im Nordwesten',
  'Innenecke, unten im Nordosten', 'Innenecke, unten im Südosten', 'Innenecke, unten im Südwesten', 'Innenecke, unten im Nordwesten', 'Hochebene', 'Tal']
/** in welcher Reihenfolge ein Tipp die Formen durchgeht: zuerst die geraden Kanten, dann die Ecken, die schrägen, Hügel und Mulde */
/**
 * seit 2026-11-26 nur noch Hochebene (18) und Tal (19), die Böschung rechnet sich aus den Nachbarn wie bei Wald und Wasser (Michael: «irgendwie passt das noch
 * nicht so gut mit dem Gelände … durch mehrfaches Klicken das Element zu wechseln, aber es ist noch nicht nahtlos umsetzbar»); 0 bis 17 bleiben für alte Bretter
 */
export const GELAENDE_FOLGE = [18, 19]
const SCHATTEN = '#3c5a28'
/**
 * Schatten und Licht der Böschung je Boden des Bretts (Michael, 2026-12-02: «Hochebene und Täler haben eine grünen Schatten. Bitte anpassen der Umgebung»):
 * im Schnee blaugrau, in der Stadt grau, Farben gewählt
 */
export const BOESCHUNG_FARBEN: Record<Grundboden, { schatten: string; licht: string }> = {
  wiese: { schatten: SCHATTEN, licht: '#eaf7a8' },
  winter: { schatten: '#4f6684', licht: '#ffffff' },
  stadt: { schatten: '#33363b', licht: '#f4f5f7' },
}
/** Stufen von tief (t 0) nach hoch (t 1): tiefe Seite leicht, Fuss der Böschung am dunkelsten, oben nichts */
const STUFEN: Array<[number, number]> = [[0, 0.16], [0.34, 0.16], [0.38, 0.5], [0.66, 0.06], [0.7, 0], [1, 0]]
const stops = (umgekehrt: boolean) => (umgekehrt ? [...STUFEN].reverse().map(([t, a]) => [1 - t, a] as [number, number]) : STUFEN)
  .map(([o, a], k) => <stop key={k} offset={o} stopColor={SCHATTEN} stopOpacity={a} />)
export function GelaendeVerlaeufe() {
  // Ecken: NO, SO, SW, NW
  const ecke = [[1, 0], [1, 1], [0, 1], [0, 0]]
  return (
    <svg width={0} height={0} aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        {Array.from({ length: 8 }, (_, d) => {
          const a = (d * Math.PI) / 4, sx = Math.round(Math.sin(a)), sy = Math.round(Math.cos(a))
          // von der tiefen Seite (t 0) zur hohen (t 1), über Eck von Ecke zu Ecke
          return <linearGradient key={d} id={`gb-hang-${d}`} x1={0.5 - 0.5 * sx} y1={0.5 + 0.5 * sy} x2={0.5 + 0.5 * sx} y2={0.5 - 0.5 * sy}>{stops(false)}</linearGradient>
        })}
        <radialGradient id="gb-hang-8" cx={0.5} cy={0.5} r={0.62}>{stops(true)}</radialGradient>
        <radialGradient id="gb-hang-9" cx={0.5} cy={0.5} r={0.62}>{stops(false)}</radialGradient>
        {ecke.map(([x, y], q) => <radialGradient key={`a${q}`} id={`gb-hang-${10 + q}`} cx={x} cy={y} r={1}>{stops(true)}</radialGradient>)}
        {ecke.map(([x, y], q) => <radialGradient key={`i${q}`} id={`gb-hang-${14 + q}`} cx={x} cy={y} r={1}>{stops(false)}</radialGradient>)}
      </defs>
    </svg>
  )
}
/** Breite und Weichheit der Böschung und ihre Stärke (gewählt) */
/**
 * Breite, Weichheit und Stärke der Böschung (gewählt); seit 2026-11-26 Licht von oben links (Michael: «Ja, Licht von oben links einbauen … Die Kante ist noch
 * etwas zu scharf»): die Böschung ist um BOESCHUNG_LICHT nach unten rechts verschoben dunkel und nach oben links verschoben hell, so liegt bei der Hochebene
 * die helle Böschung oben links und die dunkle unten rechts, beim Tal umgekehrt; die Kante selbst um KANTE_WEICH weich
 */
const BOESCHUNG_BREIT = 0.16, BOESCHUNG_WEICH = 0.09, BOESCHUNG_LICHT = 0.12, BOESCHUNG_STAERKE = 0.75, LICHT_STAERKE = 0.22, KANTE_WEICH = 0
const EBENE_EINZUG = 0.2, EBENE_RUND = 0.3, EBENE_WEICH = 0.3, RAMPE_BREIT = 0.38, DAMM_FARBE = '#5a5a5a'
export function GelaendeBild({ brett }: { brett: Brett }) {
  const raus: ReactElement[] = [], farben = BOESCHUNG_FARBEN[grundboden(brett)]
  // Hochebene und Tal als Gebiet: die Hochebene wirft ausserhalb ihres Rands eine Böschung, im Tal liegt sie innerhalb
  // seit 2026-11-26 die Kante im Feld eingerückt und stärker gerundet, nicht auf den Fugen (Michael: «bitte mehr abgerundet und nicht so strikt den Fugen entlang»)
  // seit 2026-12-02 mit natürlichen Rändern wie die Seen (natuerlich)
  // am Rand des Bretts ein Feld weiter, damit sie dort beim Runden nicht zurückweichen
  const ausserhalb = (h: number) => {
    const sp = spalten(brett), ze = zeilen(brett), raus: string[] = []
    const q = (x0: number, y0: number, x1: number, y1: number) => raus.push(`M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`)
    brett.forEach((z, j) => z.forEach((f, i) => {
      if (f.hang !== h) return
      if (i === 0) q(-1, j, 0, j + 1)
      if (i === sp - 1) q(sp, j, sp + 1, j + 1)
      if (j === 0) q(i, -1, i + 1, 0)
      if (j === ze - 1) q(i, ze, i + 1, ze + 1)
    }))
    return raus.join(' ')
  }
  const mitRand = (d: string, h: number) => (d ? `${d} ${ausserhalb(h)}` : d)
  const hoch = mitRand(natuerlich(gebietPfadWenn(brett, (f) => f.hang === 18, EBENE_EINZUG, EBENE_RUND), spalten(brett), zeilen(brett)), 18),
    tal = mitRand(natuerlich(gebietPfadWenn(brett, (f) => f.hang === 19, EBENE_EINZUG, EBENE_RUND), spalten(brett), zeilen(brett)), 19)
  if (hoch || tal) {
    const sp = spalten(brett), ze = zeilen(brett), nah: Array<[number, number]> = []
    brett.forEach((z, j) => z.forEach((_, i) => {
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const h = brett[v]?.[u]?.hang; if (h === 18 || h === 19) { nah.push([i, j]); return } }
    }))
    const flt = { filterUnits: 'userSpaceOnUse' as const, primitiveUnits: 'userSpaceOnUse' as const, x: -1, y: -1, width: sp + 2, height: ze + 2 }
    const rahmen = { maskUnits: 'userSpaceOnUse' as const, x: -1, y: -1, width: sp + 2, height: ze + 2 }
    const L = BOESCHUNG_LICHT
    /**
     * Rampen (Michael, 2026-11-26: «hast du einen Vorschlag für eine Rampe?», dann «Ja gern»): wo ein Gleis oder eine Strasse über die Böschung führt, ist sie
     * unterbrochen, so liegen sie auf einem flachen Damm; nur fürs Auge, der Zug fährt gleich schnell (Breite gewählt)
     */
    const rampen: string[] = [], gleisRampen: string[] = []
    const linie = (pt: Array<{ x: number; y: number }>, gleis = false) => (gleis ? gleisRampen : rampen).push(pt.map((q, k) => `${k ? 'L' : 'M'}${q.x.toFixed(3)},${q.y.toFixed(3)}`).join(' '))
    const nahSet = new Set(nah.map(([i, j]) => `${i},${j}`))
    brett.forEach((z, j) => z.forEach((f, i) => {
      if (f.gleis && !f.teil) {
        const n = grosseKurve(f.gleis)
        if (n) {
          const G = grossGeometrie(i, j, f.gleis)
          if (G.zellen.some(([u, v]) => nahSet.has(`${u},${v}`))) for (const l of grossLinien(G)) linie(l, true)
        } else if (nahSet.has(`${i},${j}`)) for (const [a, c] of wege(f.gleis)) linie(wegPunkte({ i, j, ein: a, aus: c } as Stueck, 10), true)
      }
      if (f.strasse && nahSet.has(`${i},${j}`)) for (const k of strassenKanten(brett, i, j)) linie([{ x: i + 0.5, y: j + 0.5 }, { x: i + 0.5 + [0, 0.5, 0, -0.5][k], y: j + 0.5 + [-0.5, 0, 0.5, 0][k] }])
    }))
    const alle = [...rampen, ...gleisRampen]
    const rampe = alle.length ? <path d={alle.join(' ')} fill="none" stroke="#000" strokeWidth={RAMPE_BREIT} strokeLinecap="round" filter="url(#gb-ebene-kante)" /> : null
    // zuerst die Ecken rund wie bei den Seen (Michael, 2026-12-02: «Ja, Hochebenen und Täler auch rund machen»): weichgezeichnet und bei der Hälfte geschnitten
    const rundStufe = <><feGaussianBlur stdDeviation={EBENE_WEICH} /><feComponentTransfer><feFuncA type="linear" slope={24} intercept={-11.5} /></feComponentTransfer></>
    // je Richtung ein Filter: die Fläche gewachsen (aus) oder geschrumpft (ein), verschoben und weich
    const filter = (id: string, op: 'dilate' | 'erode', dx: number) => (
      <filter id={id} {...flt}>{rundStufe}<feMorphology operator={op} radius={BOESCHUNG_BREIT} /><feOffset dx={dx} dy={dx} /><feGaussianBlur stdDeviation={BOESCHUNG_WEICH} /></filter>
    )
    const maske = (id: string, d: string, aussen: boolean, f: string) => (
      <mask id={id} {...rahmen}>
        {aussen
          ? <><path d={d} fill="#fff" filter={`url(#${f})`} /><path d={d} fill="#000" filter="url(#gb-ebene-kante)" /></>
          : <><path d={d} fill="#fff" filter="url(#gb-ebene-kante)" /><path d={d} fill="#000" filter={`url(#${f})`} /></>}
        {rampe}
      </mask>
    )
    const flaeche = (m: string, farbe: string) => <rect x={-1} y={-1} width={sp + 2} height={ze + 2} fill={farbe} mask={`url(#${m})`} />
    // ein Gleis über ein Tal liegt auf einem dunkelgrauen Damm statt auf Gras (Michael, 2026-11-27: «Wenn ein Gleis über ein Tal führt, soll die Rampe dunkelgrau
    // und nicht grün sein»); gezeichnet nur im Band der Böschung innerhalb des Tals, Farbe gewählt
    const damm = tal && gleisRampen.length
      ? <path d={gleisRampen.join(' ')} fill="none" stroke={DAMM_FARBE} strokeWidth={RAMPE_BREIT} strokeLinecap="butt" mask="url(#gb-tal-band)" />
      : null
    raus.push(
      <g key="ebenen" pointerEvents="none">
        <defs>
          <clipPath id="gb-ebene-kacheln">{nah.map(([i, j]) => <rect key={`${i},${j}`} x={i + 0.015} y={j + 0.015} width={0.97} height={KACHEL_H} rx={0.05} />)}</clipPath>
          <filter id="gb-ebene-kante" {...flt}>{rundStufe}<feGaussianBlur stdDeviation={KANTE_WEICH} /></filter>
          {filter('gb-ebene-aus-dunkel', 'dilate', L)}{filter('gb-ebene-aus-hell', 'dilate', -L)}
          {filter('gb-ebene-ein-dunkel', 'erode', L)}{filter('gb-ebene-ein-hell', 'erode', -L)}
          {hoch && <>{maske('gb-hoch-dunkel', hoch, true, 'gb-ebene-aus-dunkel')}{maske('gb-hoch-hell', hoch, true, 'gb-ebene-aus-hell')}</>}
          {damm && <filter id="gb-ebene-ein" {...flt}><feMorphology operator="erode" radius={BOESCHUNG_BREIT + L} /></filter>}
          {damm && <mask id="gb-tal-band" {...rahmen}><path d={tal!} fill="#fff" /><path d={tal!} fill="#000" filter="url(#gb-ebene-ein)" /></mask>}
          {tal && <>{maske('gb-tal-dunkel', tal, false, 'gb-ebene-ein-dunkel')}{maske('gb-tal-hell', tal, false, 'gb-ebene-ein-hell')}</>}
        </defs>
        <g clipPath="url(#gb-ebene-kacheln)">
          <g opacity={BOESCHUNG_STAERKE} style={{ mixBlendMode: 'multiply' }}>
            {hoch && flaeche('gb-hoch-dunkel', farben.schatten)}{tal && flaeche('gb-tal-dunkel', farben.schatten)}
          </g>
          <g opacity={LICHT_STAERKE}>
            {hoch && flaeche('gb-hoch-hell', farben.licht)}{tal && flaeche('gb-tal-hell', farben.licht)}
          </g>
          {damm}
        </g>
      </g>,
    )
  }
  brett.forEach((z, j) => z.forEach((f, i) => {
    if (f.hang === undefined || f.hang >= 18) return
    raus.push(<rect key={`${i},${j}`} x={i + 0.015} y={j + 0.015} width={0.97} height={KACHEL_H} rx={0.05} fill={`url(#gb-hang-${f.hang})`} pointerEvents="none"
                    style={{ mixBlendMode: 'multiply' }} />)
  }))
  return <>{raus}</>
}

/**
 * natürliche Ränder (Michael, 2026-12-02: «Bei den Seen wäre natürlich am schönsten wenn diese nicht so starr gerade Uferkanten hätten sonder etwas natürlicher
 * geformt würden. Das gleiche gilt für Flüsse, Täler und Hochebenen»): jeder Punkt eines Umrisses wird nach einem festen, weichen Rauschen über das ganze Brett
 * verschoben, bis NATUR_WEIT Felder; gleiche Punkte gleich, so passen Ufer und Wasser und die Viertel der Gebiete weiter genau aneinander; am Rand des Bretts
 * nimmt die Verschiebung bis NATUR_RAND ab, damit Seen und Täler dort bis an die Kante reichen (Werte gewählt)
 */
/** wie weit der Schatten der Böschung ins Wasser reicht, nach unten rechts (gewählt) */
const UFER_SCHATTEN = [0.09, 0.12]
const NATUR_WEIT = 0.1, NATUR_FREQ = 0.6, NATUR_RAND = 0.35, NATUR_SCHRITT = 0.04
const gitter = (i: number, j: number, s: number) => { let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1 }
function rauschen(x: number, y: number, s: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), c = v * v * v * (v * (v * 6 - 15) + 10)
  const o = gitter(i, j, s) * (1 - a) + gitter(i + 1, j, s) * a, w = gitter(i, j + 1, s) * (1 - a) + gitter(i + 1, j + 1, s) * a
  return o * (1 - c) + w * c
}
function verschieben(x: number, y: number, sp: number, ze: number): [number, number] {
  const rand = Math.max(0, Math.min(1, Math.min(x, y, sp - x, ze - y) / NATUR_RAND)), k = NATUR_WEIT * rand * rand * (3 - 2 * rand)
  // nur grosse, weiche Wellen (Michael, 2026-12-02: «Viel Schwungvoller, Runder»; vorher mit feinem Zittern)
  const n = (sx: number) => rauschen(x * NATUR_FREQ, y * NATUR_FREQ, sx)
  return [x + k * n(1), y + k * n(2)]
}
/** einen Pfad aus M, L, Q, C und Z (absolut) fein unterteilen und verschieben; sonst unverändert */
const halb = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-6
export function natuerlich(d: string, sp: number, ze: number, gebiet = true): string {
  if (!d || /[a-y]/.test(d.replace(/e-?\d/g, ''))) return d
  const raus: string[] = []
  let px = 0, py = 0, sx = 0, sy = 0
  const punkt = (x: number, y: number, m: boolean) => { const [a, c] = verschieben(x, y, sp, ze); raus.push(`${m ? 'M' : 'L'}${a.toFixed(3)},${c.toFixed(3)}`) }
  for (const [, cmd, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const z = rest.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (cmd === 'M') { px = sx = z[0]; py = sy = z[1]; punkt(px, py, true); continue }
    const kurve = (f: (t: number) => [number, number], l: number) => { const n = Math.max(1, Math.ceil(l / NATUR_SCHRITT)); for (let k = 1; k <= n; k++) { const [x, y] = f(k / n); punkt(x, y, false) } }
    if (cmd === 'L' || cmd === 'Z') {
      const [x, y] = cmd === 'L' ? [z[0], z[1]] : [sx, sy]
      // Linien im Innern eines Gebiets (auf dem Raster der halben Felder) bleiben ein Stück: zwei Viertel teilen sie genau, das spart Punkte
      const innen = gebiet && ((x === px && halb(x)) || (y === py && halb(y)))
      kurve((t) => [px + (x - px) * t, py + (y - py) * t], innen ? 0 : Math.hypot(x - px, y - py)); px = x; py = y
      if (cmd === 'Z') raus.push('Z')
    } else if (cmd === 'Q') {
      const [qx, qy, x, y] = z, x0 = px, y0 = py
      kurve((t) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * qx + t * t * x, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * qy + t * t * y], Math.hypot(qx - x0, qy - y0) + Math.hypot(x - qx, y - qy)); px = x; py = y
    } else if (cmd === 'C') {
      const [ax, ay, bx, by, x, y] = z, x0 = px, y0 = py
      kurve((t) => { const m = 1 - t; return [m ** 3 * x0 + 3 * m * m * t * ax + 3 * m * t * t * bx + t ** 3 * x, m ** 3 * y0 + 3 * m * m * t * ay + 3 * m * t * t * by + t ** 3 * y] },
        Math.hypot(ax - x0, ay - y0) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by)); px = x; py = y
    }
  }
  return raus.join(' ')
}

/**
 * ein Fluss als Fläche, deren Breite leicht schwankt (Michael, 2026-12-02: «Fluss darf von der Breite her leicht variieren»): um jede Linie (aus natuerlich, nur M
 * und L) beidseits die halbe Breite mal 1 ± FLUSS_SCHWANKUNG nach dem Rauschen an der Stelle; gleiche Stelle gleiche Breite, so passen die Stücke aneinander
 */
const FLUSS_SCHWANKUNG = 0.14, FLUSS_FREQ = 0.9
export const flussFaktor = (x: number, y: number) => 1 + FLUSS_SCHWANKUNG * rauschen(x * FLUSS_FREQ, y * FLUSS_FREQ, 11)
export function flussBand(d: string, breit: number): string {
  const raus: string[] = []
  for (const teil of d.split('M').filter((t) => t.trim())) {
    const p = teil.split('L').map((q) => q.trim().split(',').map(Number) as [number, number])
    if (p.length < 2) continue
    const links: string[] = [], rechts: string[] = []
    p.forEach(([x, y], k) => {
      const [ax, ay] = p[Math.max(0, k - 1)], [bx, by] = p[Math.min(p.length - 1, k + 1)], l = Math.hypot(bx - ax, by - ay) || 1
      const h = (breit / 2) * flussFaktor(x, y), nx = -(by - ay) / l * h, ny = (bx - ax) / l * h
      links.push(`${(x + nx).toFixed(3)},${(y + ny).toFixed(3)}`); rechts.unshift(`${(x - nx).toFixed(3)},${(y - ny).toFixed(3)}`)
    })
    raus.push(`M${links.join(' L')} L${rechts.join(' L')} Z`)
  }
  return raus.join(' ')
}

/** Einzug der Gebiete vom Rand der Felder, an denen kein gleicher Grund anschliesst, und Rundung der Ecken (gewählt) */
const EINZUG: Record<string, number> = { wald: 0.07, berg: 0.07, ufer: 0.06, wasser: 0.13, rebberg: 0.07, schnee: 0.05, acker: 0.07 }
const RUND = 0.2, SEE_RUND = 0.37, SEE_WEICH = 0.3, MUENDUNG_AUS = 0.32, MUENDUNG_EIN = 0.2, MUENDUNG_UFER = 0.8, MUENDUNG_WASSER = 0.66
/** wie breit der Waldboden in die Wiese verläuft, in Feldern (gewählt) */
const WALD_VERLAUF = 0.3
const FUELLUNG: Record<string, string> = { wald: 'url(#gb-wald)', berg: 'url(#gb-fels)', ufer: '#d8cf9a', wasser: 'url(#gb-wasser)', rebberg: 'url(#gb-reben)', schnee: 'url(#gb-schnee)', acker: 'url(#gb-acker)' }

/**
 * Ein Gebiet (Wald, Fels, Ufer, Wasser) als Fläche aus Vierteln: je Viertel eines Felds schaut das Programm auf die beiden Nachbarn an seinen Kanten
 * und den über Eck; wo kein gleicher Grund anschliesst, rückt die Fläche um den Einzug ein, aussen gerundet, innen mit einer Kehle. So verschmelzen
 * gleiche Felder zu einem Gebiet, die Fugen bleiben (auf die Kacheln zugeschnitten)
 */
function gebietPfad(b: Brett, grund: Feld['grund'], e: number) {
  return gebietPfadWenn(b, (f) => f.grund === grund, e)
}
function gebietPfadWenn(b: Brett, gilt: (f: Feld) => boolean, e: number, rund = RUND) {
  const sp = spalten(b), ze = zeilen(b)
  // ausserhalb des Bretts geht das Gebiet weiter: am Rand kein Einzug, See, Wald und Gelände laufen bis an die Kante (Michael, 2026-11-27: «Wenn See oder
  // Geländeelemente an den Rand kommen, dann sollen sie dort auch bis zum Rand gezeichnet werden»)
  const gleich = (i: number, j: number) => (i < 0 || j < 0 || i >= sp || j >= ze ? true : gilt(b[j][i]))
  const teile: string[] = []
  for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
    if (!gilt(b[j][i])) continue
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const cx = i + (sx < 0 ? 1 : 0), cy = j + (sy < 0 ? 1 : 0)
      const ex = gleich(i - sx, j) ? 0 : e, ey = gleich(i, j - sy) ? 0 : e
      const P = (u: number, v: number) => `${(cx + sx * u).toFixed(3)},${(cy + sy * v).toFixed(3)}`
      let d: string
      if (ex > 0 && ey > 0) {
        const r = Math.min(rund, 0.5 - ex, 0.5 - ey)
        d = `M${P(ex + r, ey)} L${P(0.5, ey)} L${P(0.5, 0.5)} L${P(ex, 0.5)} L${P(ex, ey + r)} Q${P(ex, ey)} ${P(ex + r, ey)} Z`
      } else if (ex > 0 || ey > 0) {
        d = `M${P(ex, ey)} L${P(0.5, ey)} L${P(0.5, 0.5)} L${P(ex, 0.5)} Z`
      } else if (gleich(i - sx, j - sy)) {
        d = `M${P(0, 0)} L${P(0.5, 0)} L${P(0.5, 0.5)} L${P(0, 0.5)} Z`
      } else {
        d = `M${P(e, 0)} L${P(0.5, 0)} L${P(0.5, 0.5)} L${P(0, 0.5)} L${P(0, e)} Q${P(e, e)} ${P(e, 0)} Z`
      }
      teile.push(d)
    }
  }
  return teile.join(' ')
}

/** Grund und Gebiete des ganzen Bretts, auf die Kacheln zugeschnitten (clipPath gleisbau-kacheln) */
/**
 * Die Wiese aller Felder als ein Muster von 6 × 3 Feldern (Kante, Fläche, Bild je Feld gespiegelt wie früher einzeln), über das ganze Brett: bis 192 × 108
 * Felder wären sonst zehntausende Bilder (seit 2026-11-24, Michael: «Brettgrösse auf 192x108 erhöhen»)
 */
export function WiesenMuster({ sp, ze, kante, flaeche, boden = 'wiese' }: { sp: number; ze: number; kante: string; flaeche: string; boden?: Grundboden }) {
  const wiese = bild(`gb_grund_${boden}_01`)
  const zellen: ReactElement[] = []
  for (let v = 0; v < 3; v++) for (let u = 0; u < 6; u++) {
    const fx = u % 2 === 1, fy = (2 * u + v) % 3 === 0
    zellen.push(
      <g key={`${u},${v}`}>
        <rect x={u + 0.015} y={v + 0.015} width={0.97} height={0.97} rx={0.05} fill={kante} />
        <rect x={u + 0.015} y={v + 0.015} width={0.97} height={KACHEL_H} rx={0.05} fill={flaeche} />
        <g clipPath={`url(#gb-zelle-${u}-${v})`}>
          <image href={wiese} x={0} y={0} width={1} height={1} preserveAspectRatio="none"
                 transform={`translate(${fx ? u + 1 : u} ${fy ? v + 1 : v}) scale(${fx ? -1 : 1} ${fy ? -1 : 1})`} />
        </g>
      </g>,
    )
  }
  return (
    <>
      <defs>
        {Array.from({ length: 18 }, (_, k) => (
          <clipPath key={k} id={`gb-zelle-${k % 6}-${Math.floor(k / 6)}`}>
            <rect x={(k % 6) + 0.015} y={Math.floor(k / 6) + 0.015} width={0.97} height={KACHEL_H} rx={0.05} />
          </clipPath>
        ))}
        <pattern id="gb-wiesen" patternUnits="userSpaceOnUse" width={6} height={3}>{zellen}</pattern>
      </defs>
      <rect x={0} y={0} width={sp} height={ze} fill="url(#gb-wiesen)" />
    </>
  )
}

export function Landschaft({ brett, boden = 'wiese' }: { brett: Brett; boden?: Grundboden }) {
  // im Winter Waldboden mit Schnee, Seen und Flüsse zugefroren, das Ufer verschneit (seit 2026-12-02, Bilder von Michael)
  const fl = boden === 'winter' ? { ...FUELLUNG, wald: 'url(#gb-wald-winter)', wasser: 'url(#gb-eis)', ufer: '#dde5f0' } : FUELLUNG
  const wiese = bild('gb_grund_wiese_01')
  // nur die Felder mit anderem Grund oder einem Fluss; die Wiese kommt aus WiesenMuster
  const besondere: Array<[number, number]> = []
  brett.forEach((z, j) => z.forEach((f, i) => { if (f.grund !== boden || f.fluss) besondere.push([i, j]) }))
  const waldD = gebietPfad(brett, 'wald', 0)
  return (
    <>
      <defs>
        <clipPath id="gleisbau-kacheln">
          {besondere.map(([i, j]) => <rect key={`${i},${j}`} x={i + 0.015} y={j + 0.015} width={0.97} height={KACHEL_H} rx={0.05} />)}
        </clipPath>
      </defs>
      <g clipPath="url(#gleisbau-kacheln)">
        {/* die Wiese je Feld nur gespiegelt, nicht gedreht: ihre Flächen sind waagrecht gestreckt */}
        {besondere.map(([i, j]) => {
          const fx = (i + 2 * j) % 2 === 1, fy = (2 * i + j) % 3 === 0, g = brett[j][i].grund
          // Winter und Stadt als eigener Boden wie die Wiese (seit 2026-12-02)
          // unter Dorf, Wald, Berg und Wasser der Boden des Bretts (im Winter Schnee statt Wiese)
          const unter = g === 'winter' || g === 'stadt' || g === 'wiese' ? g : boden
          return <image key={`w${i},${j}`} href={unter === 'wiese' ? wiese : bild(`gb_grund_${unter}_01`)} x={0} y={0} width={1} height={1} preserveAspectRatio="none"
                        transform={`translate(${fx ? i + 1 : i} ${fy ? j + 1 : j}) scale(${fx ? -1 : 1} ${fy ? -1 : 1})`} />
        })}
        {/* der Waldboden ohne Kante: innen voll, gegen aussen in die Wiese verlaufend (Michael, 2026-11-27: «Wald soll keinen dunkleren Boden haben oder wenn dann
            mit einem Verlauf (innen dunkler gegen aussen heller wie die Wiese, damit es keine Kante gibt)»; Breite des Verlaufs gewählt) */}
        {waldD && <>
          <defs>
            <filter id="gb-wald-weich" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={-1} y={-1} width={spalten(brett) + 2} height={zeilen(brett) + 2}>
              <feMorphology operator="erode" radius={WALD_VERLAUF * 0.6} /><feGaussianBlur stdDeviation={WALD_VERLAUF * 0.5} />
            </filter>
            <mask id="gb-wald-maske" maskUnits="userSpaceOnUse" x={-1} y={-1} width={spalten(brett) + 2} height={zeilen(brett) + 2}>
              <path d={waldD} fill="#fff" filter="url(#gb-wald-weich)" />
            </mask>
          </defs>
          <rect x={-1} y={-1} width={spalten(brett) + 2} height={zeilen(brett) + 2} fill={fl.wald} mask="url(#gb-wald-maske)" />
        </>}
        <path d={gebietPfad(brett, 'rebberg', EINZUG.rebberg)} fill={fl.rebberg} />
        <path d={gebietPfad(brett, 'schnee', EINZUG.schnee)} fill={fl.schnee} />
        <path d={gebietPfad(brett, 'acker', EINZUG.acker)} fill={fl.acker} />
        {/* Berge ohne graue Fläche, die Gipfel stehen auf dem Boden des Bretts (Michael, 2026-12-02: «Berge sollen … auf dem Untergrund transparent sein. Keine graue
            Fläche also») */}
        {/* Seen und Flüsse als eine Fläche (seit 2026-12-02, Michael: «die Flüsse verfliessen mit den Seen noch nicht schön»): Ufer und Wasser je eine Maske,
            darin der See weichgezeichnet und bei der Hälfte wieder scharf geschnitten, so ohne Ecken (Michael, 2026-12-02: «Was ich nicht so gern sehe sind
            ecken»; SEE_WEICH gewählt), die Flüsse als Linien dazu, an jeder Mündung ein breiteres Stück, das im Weichzeichnen mit dem See zu einem runden
            Trichter verschmilzt (MUENDUNG_*, gewählt); am Rand des Bretts läuft der See ein Feld weiter, damit er dort nicht zurückweicht */}
        {(() => {
          const sp = spalten(brett), ze = zeilen(brett), see = (f: Feld) => f.grund === 'wasser'
          const raus: string[] = []
          brett.forEach((z, j) => z.forEach((f, i) => {
            if (!see(f)) return
            // nur ausserhalb des Bretts, je Seite ein Feld weit
            const q = (x0: number, y0: number, x1: number, y1: number) => raus.push(`M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`)
            if (i === 0) q(-1, j, 0, j + 1)
            if (i === sp - 1) q(sp, j, sp + 1, j + 1)
            if (j === 0) q(i, -1, i + 1, 0)
            if (j === ze - 1) q(i, ze, i + 1, ze + 1)
          }))
          const seeD = gebietPfadWenn(brett, see, EINZUG.ufer, 0)
          // Flüsse: von der Mitte zu jeder Kante, an der Fluss oder Wasser anschliesst (Breiten gewählt); seit 2026-11-26 (Michael: «Bitte Flusskurven so schön rund
          // wie die Gleise und Strassen») zwei Kanten über Eck als Viertelkreis, zwei gegenüber gerade, sonst je Stück von der Mitte zur Kante mit einem Kreis
          const d: string[] = [], m: string[] = [], mund: string[] = []
          const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], K = 0.5 * 0.5523
          for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
            // grenzt ein Flussfeld an mehreren Seiten an den See, mündet es nur an der ersten
            const k0 = flussKanten(brett, i, j), inSee = k0.filter((e) => see(brett[j + DY[e]]?.[i + DX[e]] ?? { grund: 'wiese' }))
            const k = inSee.length > 1 ? k0.filter((e) => !inSee.includes(e) || e === inSee[0]) : k0
            const cx = i + 0.5, cy = j + 0.5
            const rand = (e: number) => [cx + 0.5 * DX[e], cy + 0.5 * DY[e]]
            if (k.length === 2 && (k[0] + k[1]) % 2 === 1) {
              const [a2, c] = k, [ax, ay] = rand(a2), [bx, by] = rand(c)
              d.push(`M${ax},${ay} C${ax - K * DX[a2]},${ay - K * DY[a2]} ${bx - K * DX[c]},${by - K * DY[c]} ${bx},${by}`)
            } else if (k.length === 2) {
              const [ax, ay] = rand(k[0]), [bx, by] = rand(k[1])
              d.push(`M${ax},${ay} L${bx},${by}`)
            } else {
              for (const e of k) { const [ex, ey] = rand(e); d.push(`M${cx},${cy} L${ex},${ey}`) }
              if (k.length) m.push(`M${cx},${cy} l0,0`)
            }
            // die Mündung: ein Stück vom Fluss bis in den See
            for (const e of k) if (inSee.includes(e)) { const [ex, ey] = rand(e); mund.push(`M${ex - MUENDUNG_AUS * DX[e]},${ey - MUENDUNG_AUS * DY[e]} L${ex + MUENDUNG_EIN * DX[e]},${ey + MUENDUNG_EIN * DY[e]}`) }
          }
          if (!seeD && !d.length) return null
          const dn = natuerlich(d.join(' '), sp, ze, false), mundN = natuerlich(mund.join(' '), sp, ze, false)
          const ufer = natuerlich(gebietPfadWenn(brett, see, EINZUG.ufer, SEE_RUND + EINZUG.wasser - EINZUG.ufer), sp, ze) + ' ' + raus.join(' ')
          const wasser = natuerlich(gebietPfadWenn(brett, see, EINZUG.wasser, SEE_RUND), sp, ze) + ' ' + raus.join(' ')
          const r = { x: -2, y: -2, width: sp + 4, height: ze + 4 }
          const kreise = m.map((x) => { const [cx, cy] = x.slice(1).split(' ')[0].split(',').map(Number); return verschieben(cx, cy, sp, ze) })
          const linien = (breit: number) => <>
            <path d={flussBand(dn, breit)} fill="#fff" />
            {kreise.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={(breit / 2) * flussFaktor(x, y)} fill="#fff" />)}
          </>
          return <>
            <defs>
              <filter id="gb-see-rund" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" {...r}>
                <feGaussianBlur stdDeviation={SEE_WEICH} />
                <feComponentTransfer><feFuncA type="linear" slope={24} intercept={-11.5} /></feComponentTransfer>
              </filter>
              <mask id="gb-see-ufer" maskUnits="userSpaceOnUse" {...r}>
                <g filter="url(#gb-see-rund)">{seeD && <path d={ufer} fill="#fff" />}<path d={mundN} stroke="#fff" strokeWidth={MUENDUNG_UFER} strokeLinecap="round" fill="none" /></g>
                {linien(0.46)}
              </mask>
              <g id="gb-see-form">
                <g filter="url(#gb-see-rund)">{seeD && <path d={wasser} fill="#fff" />}<path d={mundN} stroke="#fff" strokeWidth={MUENDUNG_WASSER} strokeLinecap="round" fill="none" /></g>
                {linien(0.34)}
              </g>
              <mask id="gb-see-wasser" maskUnits="userSpaceOnUse" {...r}><use href="#gb-see-form" /></mask>
              {/* das Wasser am Ufer oben links dunkler, im Schatten der Böschung (Michael, 2026-12-03: «Alles reizt mich»; Versatz und Stärke gewählt):
                  wo das Wasser ist, aber nicht das um UFER_SCHATTEN verschobene Wasser, weich */}
              <filter id="gb-see-schwarz" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" {...r}>
                <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /><feGaussianBlur stdDeviation={0.05} />
              </filter>
              <mask id="gb-see-schatten" maskUnits="userSpaceOnUse" {...r}>
                <rect {...r} fill="#fff" />
                <use href="#gb-see-form" transform={`translate(${UFER_SCHATTEN[0]} ${UFER_SCHATTEN[1]})`} filter="url(#gb-see-schwarz)" />
              </mask>
            </defs>
            <rect {...r} fill={fl.ufer} mask="url(#gb-see-ufer)" />
            <rect {...r} fill={fl.wasser} mask="url(#gb-see-wasser)" />
            <g mask="url(#gb-see-wasser)"><rect {...r} fill={boden === 'winter' ? '#2b4a6b' : '#103a5c'} opacity={0.38} mask="url(#gb-see-schatten)" /></g>
          </>
        })()}
      </g>
    </>
  )
}

/** ein Objekt: Name des Bilds, Fusspunkt (x, y), Breite in Feldern, gespiegelt */
/** rand: darf über den Rand des Bretts ragen und wird dort abgeschnitten (Berge, die weitergehen) */
export interface Objekt { name: string; x: number; y: number; b: number; spiegeln: boolean; rand?: boolean }

/** Breite je Objekt in Feldern (gewählt, nach der Spezifikation mit ChatGPT) */
const BREITE: Record<string, number> = {
  gb_obj_laubbaum_01: 0.25, gb_obj_laubbaum_02: 0.25, gb_obj_laubbaum_03: 0.15, gb_obj_laubbaum_04: 0.3,
  gb_obj_nadelbaum_01: 0.17, gb_obj_nadelbaum_02: 0.17, gb_obj_nadelbaum_03: 0.17, gb_obj_nadelbaum_04: 0.17,
  gb_obj_busch_01: 0.13, gb_obj_busch_02: 0.12, gb_obj_fels_01: 0.14, gb_obj_fels_02: 0.16,
  gb_obj_haus_01: 0.24, gb_obj_haus_02: 0.24, gb_obj_haus_03: 0.26, gb_obj_haus_04: 0.26, gb_obj_haus_05: 0.25, gb_obj_haus_06: 0.22,
  gb_obj_gipfel_gross_01: 0.95, gb_obj_gipfel_gross_02: 1.1, gb_obj_gipfel_gross_03: 1.2,
  gb_obj_kirche_01: 0.4, gb_obj_bauernhof_01: 0.42, gb_obj_nadelbaum_schnee_01: 0.2,
  gb_obj_gipfel_klein_01: 0.75, gb_obj_gipfel_klein_02: 0.75, gb_obj_gipfel_klein_03: 0.7,
  // Stadt, Winter und Scheune (Michael, 2026-12-02, mit ChatGPT; Breiten gewählt)
  gb_obj_stadt_block_01: 0.44, gb_obj_stadt_buero_01: 0.42, gb_obj_stadt_altstadt_01: 0.22, gb_obj_stadt_altstadt_02: 0.22,
  gb_obj_stadt_hochhaus_01: 0.2, gb_obj_stadt_ecke_01: 0.4, gb_obj_laubbaum_winter_01: 0.26, gb_obj_busch_winter_01: 0.14, gb_obj_scheune_01: 0.28,
  gb_obj_haus_winter_01: 0.25, gb_obj_haus_winter_02: 0.26, gb_obj_haus_winter_03: 0.27, gb_obj_kirche_winter_01: 0.37, gb_obj_bauernhof_winter_01: 0.42,
  gb_obj_scheune_winter_01: 0.28, gb_obj_nadelbaum_schnee_02: 0.2, gb_obj_fels_winter_01: 0.15, gb_obj_schneemann_01: 0.1, gb_obj_baum_platz_winter_01: 0.2,
  gb_obj_brunnen_winter_01: 0.17, gb_obj_brunnen_winter_02: 0.17, gb_obj_laterne_winter_01: 0.12, gb_obj_stadt_bahnhof_01: 0.85, gb_obj_stadt_parkhaus_01: 0.42,
}
const LAUB = ['gb_obj_laubbaum_01', 'gb_obj_laubbaum_02', 'gb_obj_laubbaum_03', 'gb_obj_laubbaum_04']
const NADEL = ['gb_obj_nadelbaum_01', 'gb_obj_nadelbaum_02', 'gb_obj_nadelbaum_03', 'gb_obj_nadelbaum_04']
const BUSCH = ['gb_obj_busch_01', 'gb_obj_busch_02']
const FELS = ['gb_obj_fels_01', 'gb_obj_fels_02']
const GROSS = ['gb_obj_gipfel_gross_01', 'gb_obj_gipfel_gross_02', 'gb_obj_gipfel_gross_03']
const KLEIN = ['gb_obj_gipfel_klein_01', 'gb_obj_gipfel_klein_02', 'gb_obj_gipfel_klein_03']
const HAEUSER = ['gb_obj_haus_01', 'gb_obj_haus_02', 'gb_obj_haus_03', 'gb_obj_haus_05']
/** Gebäude der Stadt je Tiefe: am Rand Altstadt und Eckhäuser, dann Wohnblöcke, innen Bürohäuser und Hochhäuser (gewählt) */
const STADT_STUFEN = [
  ['gb_obj_stadt_altstadt_01', 'gb_obj_stadt_altstadt_02', 'gb_obj_stadt_ecke_01'],
  ['gb_obj_stadt_block_01', 'gb_obj_stadt_ecke_01', 'gb_obj_stadt_parkhaus_01'],
  ['gb_obj_stadt_block_01', 'gb_obj_stadt_buero_01'],
  ['gb_obj_stadt_buero_01', 'gb_obj_stadt_hochhaus_01'],
]
/** Breite des einen Gebäudes je Feld nach der Stufe, in Feldern, und des Hochhauses in der Mitte (gewählt) */
const STADT_BREITE = [0.56, 0.66, 0.74, 0.8], HOCHHAUS_BREIT = 0.36, HOCHHAUS_ANTEIL = 0.3, STADT_HOEHE = 0.85
/**
 * im Winter die Winterfassung jedes Objekts (Michael, 2026-12-02: «Sommer oder Winter oder Urban», die Bilder mit ChatGPT): Häuser, Kirche, Bauernhof,
 * Scheune, Bäume, Büsche und Felsen mit Schnee; die Zuordnung gewählt, die Kapelle bleibt ohne Schnee
 */
const WINTER: Record<string, string> = {
  gb_obj_haus_01: 'gb_obj_haus_winter_01', gb_obj_haus_02: 'gb_obj_haus_winter_02', gb_obj_haus_03: 'gb_obj_haus_winter_03',
  gb_obj_haus_04: 'gb_obj_haus_winter_03', gb_obj_haus_05: 'gb_obj_haus_winter_02', gb_obj_kirche_01: 'gb_obj_kirche_winter_01',
  gb_obj_bauernhof_01: 'gb_obj_bauernhof_winter_01', gb_obj_scheune_01: 'gb_obj_scheune_winter_01',
  gb_obj_laubbaum_01: 'gb_obj_laubbaum_winter_01', gb_obj_laubbaum_02: 'gb_obj_laubbaum_winter_01', gb_obj_laubbaum_03: 'gb_obj_laubbaum_winter_01', gb_obj_laubbaum_04: 'gb_obj_laubbaum_winter_01',
  gb_obj_nadelbaum_01: 'gb_obj_nadelbaum_schnee_01', gb_obj_nadelbaum_02: 'gb_obj_nadelbaum_schnee_02', gb_obj_nadelbaum_03: 'gb_obj_nadelbaum_schnee_01', gb_obj_nadelbaum_04: 'gb_obj_nadelbaum_schnee_02',
  gb_obj_busch_01: 'gb_obj_busch_winter_01', gb_obj_busch_02: 'gb_obj_busch_winter_01', gb_obj_fels_01: 'gb_obj_fels_winter_01', gb_obj_fels_02: 'gb_obj_fels_winter_01',
}
/** das Winterbild eines Objekts, sonst dasselbe */
export const winterBild = (name: string) => WINTER[name] ?? name
const DORFPLATZ_WINTER = ['gb_obj_brunnen_winter_01', 'gb_obj_brunnen_winter_02', 'gb_obj_baum_platz_winter_01', 'gb_obj_laterne_winter_01']
const waehle = (l: string[], z: number) => l[Math.min(l.length - 1, Math.floor(z * l.length))]
const hoehe = (name: string, b: number) => { const m = masse(name); return m ? (b * m.h) / m.w : b }

/** die Punkte aller Gleise ausserhalb von Tunneln, dazu die Perrons der Bahnhöfe: dort steht kein Objekt */
function gleisPunkte(b: Brett, imTunnel: (b: Brett, x: number, y: number) => boolean) {
  const p: Array<[number, number]> = []
  for (let j = 0; j < zeilen(b); j++) for (let i = 0; i < spalten(b); i++) {
    const g = b[j][i].gleis
    if (!g) continue
    const pts: Array<{ x: number; y: number; w: number }> = []
    if (grosseKurve(g)) {
      const G = grossGeometrie(i, j, g)
      for (const l of grossLinien(G)) pts.push(...l)
    } else {
      for (const [a, c] of wege(g)) pts.push(...wegPunkte({ i, j, ein: a, aus: c } as Stueck, 10))
    }
    for (const q of pts) if (!imTunnel(b, q.x, q.y)) p.push([q.x, q.y])
    if (istBahnhof(g)) for (let k = 0; k <= 8; k++) for (let m = 0; m <= 8; m++) p.push([i + k / 8, j + m / 8])
  }
  // auch auf Flüssen steht nichts
  for (let j = 0; j < zeilen(b); j++) for (let i = 0; i < spalten(b); i++) {
    for (const k of flussKanten(b, i, j)) for (let t = 0; t <= 5; t++) for (const q of [-0.2, 0, 0.2]) {
      p.push([i + 0.5 + [0, 1, 0, -1][k] * t * 0.1 + [1, 0, 1, 0][k] * q, j + 0.5 + [-1, 0, 1, 0][k] * t * 0.1 + [0, 1, 0, 1][k] * q])
    }
  }
  // auch auf Strassen steht nichts
  for (let j = 0; j < zeilen(b); j++) for (let i = 0; i < spalten(b); i++) {
    // durch den Berg ein Tunnel, darüber dürfen Gipfel stehen
    if (b[j][i].grund === 'berg') continue
    for (const k of strassenKanten(b, i, j)) for (let t = 0; t <= 5; t++) for (const q of [-0.13, 0, 0.13]) {
      p.push([i + 0.5 + [0, 1, 0, -1][k] * t * 0.1 + [1, 0, 1, 0][k] * q, j + 0.5 + [-1, 0, 1, 0][k] * t * 0.1 + [0, 1, 0, 1][k] * q])
    }
  }
  return p
}

/**
 * Die Objekte des Bretts (Bäume, Büsche, Felsen, Gipfel, Häuser) nach festem Zufall je Feld. Kein Objekt verdeckt ein offenes Gleis: der Kasten,
 * den sein Bild über dem Fusspunkt einnimmt, bleibt frei von Gleispunkten. Im Wald dicht, am Rand lockerer, auf der Fuge zwischen zwei Waldfeldern
 * weitere Bäume; über zusammenhängenden Bergen grosse und kleine Gipfel, über einem Tunnel ein kleiner; je Dorf höchstens eine Kapelle, die
 * Scheune eher am Rand (alles gewählt)
 */
export function objekteBauen(b: Brett, imTunnel: (b: Brett, x: number, y: number) => boolean): Objekt[] {
  const sp = spalten(b), ze = zeilen(b)
  const gp = gleisPunkte(b, imTunnel)
  const grund = (i: number, j: number) => (i >= 0 && j >= 0 && i < sp && j < ze ? b[j][i].grund : null)
  const raus: Objekt[] = []
  const wieseDicht = Math.min(1, 900 / (sp * ze))
  // die Gleispunkte je Feld, damit grosse Bretter (bis 192 × 108) schnell bleiben
  const raster = new Map<string, Array<[number, number]>>()
  for (const q of gp) { const k = `${Math.floor(q[0])},${Math.floor(q[1])}`; const l = raster.get(k); if (l) l.push(q); else raster.set(k, [q]) }
  const frei = (x: number, y: number, bb: number, h: number) => {
    const x0 = x - bb / 2 - 0.05, x1 = x + bb / 2 + 0.05, y0 = y - h - 0.03, y1 = y + 0.1
    for (let u = Math.floor(x0); u <= Math.floor(x1); u++) for (let v = Math.floor(y0); v <= Math.floor(y1); v++) {
      for (const [px, py] of raster.get(`${u},${v}`) ?? []) if (px > x0 && px < x1 && py > y0 && py < y1) return false
    }
    return true
  }
  const winter = grundboden(b) === 'winter', bahnhofGebaut = new Set<string>()
  const setze = (name0: string, x: number, y: number, s: number, z: number, pruefen = true, rand = false) => {
    const name = winter ? WINTER[name0] ?? name0 : name0
    const bb = (BREITE[name] ?? 0.2) * s
    if (!rand) x = Math.max(bb / 2 + 0.03, Math.min(sp - bb / 2 - 0.03, x)) // nicht über den Rand des Bretts
    if (pruefen && !frei(x, y, bb, hoehe(name, bb))) return
    raus.push({ name, x, y, b: bb, spiegeln: z < 0.5, ...(rand ? { rand: true } : {}) })
  }
  /**
   * Tiefe im Gebirge: 1 am Rand, je Feld weiter innen 1 mehr (auch über Eck); innen grössere Gipfel (Michael, 2026-12-02: «Berge sollen sich wenn über mehrere
   * Kacheln in der Mitte vergrössern»; Massstab je Stufe gewählt)
   */
  const tiefe = new Map<string, number>()
  {
    let rand: Array<[number, number]> = []
    for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
      if (grund(i, j) !== 'berg') continue
      let aussen = false
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const g = grund(u, v); if (g !== null && g !== 'berg') aussen = true }
      if (aussen) { tiefe.set(`${i},${j}`, 1); rand.push([i, j]) }
    }
    for (let t = 2; rand.length; t++) {
      const neu: Array<[number, number]> = []
      for (const [i, j] of rand) for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
        if (grund(u, v) === 'berg' && !tiefe.has(`${u},${v}`)) { tiefe.set(`${u},${v}`, t); neu.push([u, v]) }
      }
      rand = neu
    }
  }
  const BERG_GROESSER = 0.4, BERG_HOECHSTENS = 2
  /*
   * Stadt wie das Gebirge (Michael, 2026-12-03: «Je höher die Ansammlung, desto höher und größer die Gebäude, ähnliche Gebäude zueinander, damit es sich wie
   * Quartiere verhält»): Tiefe 1 am Rand der Bebauung (neben anderem Grund, Gleis, Strasse oder dem Rand des Bretts), innen je Feld 1 mehr; je Tiefe andere
   * Gebäude (STADT_STUFEN), grösser, und je Quartier von 3 × 3 Feldern dieselbe Art (gewählt)
   */
  const bebaut = (i: number, j: number) => { const f = b[j]?.[i]; return !!f && f.grund === 'stadt' && !f.gleis && !f.teil && !f.strasse && !f.objekt }
  const stadtTiefe = new Map<string, number>()
  {
    let rand: Array<[number, number]> = []
    for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
      if (!bebaut(i, j)) continue
      let aussen = false
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) if (!bebaut(u, v)) aussen = true
      if (aussen) { stadtTiefe.set(`${i},${j}`, 1); rand.push([i, j]) }
    }
    for (let t = 2; rand.length; t++) {
      const neu: Array<[number, number]> = []
      for (const [i, j] of rand) for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
        if (bebaut(u, v) && !stadtTiefe.has(`${u},${v}`)) { stadtTiefe.set(`${u},${v}`, t); neu.push([u, v]) }
      }
      rand = neu
    }
  }
  // je Dorf (zusammenhängende Dorffelder) das Feld mit der Kapelle
  const kapelle = new Set<string>()
  const gesehen = new Set<string>()
  for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
    if (grund(i, j) !== 'dorf' || gesehen.has(`${i},${j}`)) continue
    const dorf: Array<[number, number]> = [], offen: Array<[number, number]> = [[i, j]]
    gesehen.add(`${i},${j}`)
    while (offen.length) {
      const [u, v] = offen.pop()!
      dorf.push([u, v])
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${u + du},${v + dv}`
        if (grund(u + du, v + dv) === 'dorf' && !gesehen.has(k)) { gesehen.add(k); offen.push([u + du, v + dv]) }
      }
    }
    dorf.sort((a, c) => zufall(a[0], a[1], 90) - zufall(c[0], c[1], 90))
    kapelle.add(`${dorf[0][0]},${dorf[0][1]}`)
  }
  for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
    const f = b[j][i], z = (k: number) => zufall(i, j, k)
    const rand = [grund(i, j - 1), grund(i + 1, j), grund(i, j + 1), grund(i - 1, j)].filter((g) => g !== f.grund).length
    // Kirche und Bauernhof, von Hand gesetzt, allein im Feld
    // Kirche und Bauernhof seit 2026-12-03 im Massstab der Dorfhäuser (vorher dreimal so breit; Michael: «Die Grösse der Gebäude wirken im Verhältnis unschön»),
    // zum Bauernhof eine Scheune daneben (gewählt)
    if (f.objekt && !f.gleis) {
      if (f.objekt === 'kirche') setze('gb_obj_kirche_01', i + 0.5, j + 0.82, 1, z(1), false)
      if (f.objekt === 'bauernhof') { setze('gb_obj_bauernhof_01', i + 0.4, j + 0.66, 1, z(1), false); setze('gb_obj_scheune_01', i + 0.72, j + 0.9, 1, z(2), false) }
      continue
    }
    if (f.grund === 'schnee') {
      // im Schnee ein paar verschneite Tannen (gewählt)
      for (let k = 0; k < 3; k++) if (z(k) < 0.4) setze('gb_obj_nadelbaum_schnee_01', i + 0.18 + k * 0.32 + (z(k + 5) - 0.5) * 0.1, j + 0.35 + z(k + 10) * 0.55, 0.85 + z(k + 15) * 0.3, z(k + 20))
      continue
    }
    if (f.grund === 'wald') {
      for (let k = 0; k < 9; k++) {
        const x = i + 0.12 + z(k) * 0.76, y = j + 0.22 + z(k + 20) * 0.74
        const amRand = x - i < 0.25 && grund(i - 1, j) !== 'wald' || i + 1 - x < 0.25 && grund(i + 1, j) !== 'wald'
          || y - j < 0.3 && grund(i, j - 1) !== 'wald' || j + 1 - y < 0.2 && grund(i, j + 1) !== 'wald'
        if (amRand && z(k + 40) < 0.45) continue
        const art = z(k + 60), name = art < 0.15 ? waehle(BUSCH, z(k + 80)) : art < 0.5 ? waehle(NADEL, z(k + 80)) : waehle(LAUB, z(k + 80))
        setze(name, x, y, (amRand ? 0.8 : 0.85) + z(k + 100) * 0.3, z(k + 120))
      }
      // auf der Fuge zum Waldfeld im Osten und Süden
      if (grund(i + 1, j) === 'wald') for (let k = 0; k < 2; k++) setze(waehle([...LAUB, ...NADEL], z(140 + k)), i + 1 + (z(142 + k) - 0.5) * 0.12, j + 0.35 + k * 0.4, 0.9 + z(144 + k) * 0.2, z(146 + k))
      if (grund(i, j + 1) === 'wald') for (let k = 0; k < 2; k++) setze(waehle([...LAUB, ...NADEL], z(150 + k)), i + 0.3 + k * 0.4, j + 1 + (z(152 + k) - 0.5) * 0.1, 0.9 + z(154 + k) * 0.2, z(156 + k))
    } else if (f.grund === 'berg') {
      if (f.gleis || f.teil) {
        // über dem Tunnel ein kleiner Gipfel, nur wo im Feld kein Portal steht (sonst verdeckt er es); der Fels deckt das Gleis
        const kanten = f.gleis && !grosseKurve(f.gleis) ? [...new Set(wege(f.gleis).flat().map(kanteVon))].filter((k) => k >= 0) : []
        if (!f.teil && !grosseKurve(f.gleis) && kanten.every((k) => tunnelWeiter(b, i, j, k))) setze(waehle(KLEIN, z(1)), i + 0.5 + (z(2) - 0.5) * 0.1, j + 0.52, 0.85, z(3))
      } else {
        // ein Brett nur aus Berg hat keinen Rand: dort gilt die Mitte als 1
        const t = tiefe.get(`${i},${j}`) ?? 1, gross = Math.min(BERG_HOECHSTENS, 1 + (t - 1) * BERG_GROESSER)
        const amRand = i === 0 || j === 0 || i === sp - 1 || j === ze - 1
        setze(t > 1 || z(1) < 0.65 ? waehle(GROSS, z(2)) : waehle(KLEIN, z(2)), i + 0.5 + (z(3) - 0.5) * 0.16, j + 0.8, (0.9 + z(4) * 0.15) * gross, z(5), t === 1, amRand)
        /*
         * am Rand des Bretts geht das Gebirge weiter: je Seite ein Gipfel jenseits des Rands, abgeschnitten (Michael, 2026-12-02: «du kannst die Berge am Rand
         * sogar gerne abgeschnitten darstellen. Wirkung: es geht dort weiter»; Lage und Grösse gewählt)
         */
        if (i === 0) setze(waehle(GROSS, z(30)), -0.1, j + 0.75 + (z(31) - 0.5) * 0.2, (0.95 + z(32) * 0.2) * gross, z(33), false, true)
        if (i === sp - 1) setze(waehle(GROSS, z(34)), sp + 0.1, j + 0.75 + (z(35) - 0.5) * 0.2, (0.95 + z(36) * 0.2) * gross, z(37), false, true)
        if (j === 0) setze(waehle(GROSS, z(38)), i + 0.5 + (z(39) - 0.5) * 0.3, 0.3, (0.95 + z(40) * 0.2) * gross, z(41), false, true)
        if (j === ze - 1) setze(waehle(GROSS, z(42)), i + 0.5 + (z(43) - 0.5) * 0.3, ze + 0.45, (0.95 + z(44) * 0.2) * gross, z(45), false, true)
        if (grund(i + 1, j) === 'berg' && !b[j][i + 1].gleis && z(6) < 0.6) setze(waehle(KLEIN, z(7)), i + 1, j + 0.45, 0.8, z(8))
      }
      if (z(9) < 0.5) setze(waehle(FELS, z(10)), i + 0.15 + z(11) * 0.7, j + 0.9, 0.9 + z(12) * 0.3, z(13))
      if (rand && z(14) < 0.5) setze(waehle(NADEL, z(15)), i + 0.12 + z(16) * 0.76, j + 0.93, 0.9, z(17))
    } else if (f.grund === 'dorf' && f.fluss) {
      // ein Dorf auf einem Fluss aus älteren Brettern: keine Häuser im Wasser (seit 2026-12-03)
      continue
    } else if (f.grund === 'dorf') {
      const mitKapelle = kapelle.has(`${i},${j}`)
      for (let k = 0; k < 3; k++) {
        const x = i + 0.22 + k * 0.28 + (z(k) - 0.5) * 0.06, y = j + 0.38 + z(k + 5) * 0.5
        // am Rand ab und zu ein Bauernhaus oder seit 2026-12-02 eine Scheune (Michael: «Scheune ins Dorf»)
        const name = mitKapelle && k === 1 ? 'gb_obj_haus_06' : rand && z(k + 30) < 0.25 ? (z(k + 35) < 0.5 ? 'gb_obj_haus_04' : 'gb_obj_scheune_01') : waehle(HAEUSER, z(k + 11))
        setze(name, x, y, 0.95 + z(k + 20) * 0.1, z(k + 40))
      }
      // im Winter statt des Baums ab und zu ein Brunnen, ein Baum mit Gitter oder eine Laterne (gewählt)
      if (z(60) < 0.5) setze(winter && z(64) < 0.6 ? waehle(DORFPLATZ_WINTER, z(65)) : waehle(LAUB, z(61)), i + 0.12 + z(62) * 0.76, j + 0.93, 0.85, z(63))
    } else if (f.grund === 'stadt') {
      // Stadt (Michael, 2026-12-02: «Urban … und zudem urbane Gebäude»): zwei Gebäude je Feld, schmale Altstadthäuser zu zweit (gewählt)
      // neben einem Bahnhof das Bahnhofsgebäude, über das ganze Feld (seit 2026-12-02)
      // je Bahnhof nur eines, auf dem ersten Stadtfeld daneben
      const bf = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([di, dj]) => [i + di, j + dj]).find(([u, v]) => istBahnhof(b[v]?.[u]?.gleis))
      if (bf && !bahnhofGebaut.has(`${bf[0]},${bf[1]}`)) { bahnhofGebaut.add(`${bf[0]},${bf[1]}`); setze('gb_obj_stadt_bahnhof_01', i + 0.5, j + 0.88, 1, z(1)); continue }
      const t = Math.min(stadtTiefe.get(`${i},${j}`) ?? 1, STADT_STUFEN.length), stufe = STADT_STUFEN[t - 1]
      // die Art des Quartiers: je 3 × 3 Felder eine, in drei von vier Fällen gilt sie, sonst ein Gebäude der Stufe nach Zufall
      const quartier = zufall(Math.floor(i / 3), Math.floor(j / 3), 77)
      /*
       * seit 2026-12-03 ein Gebäude je Feld, gegen die Mitte grösser, Hochhäuser ragen über das Feld darüber (Michael: «Die Hochhäuser sollen gegen die Mitte noch
       * etwas größer sein. Dort soll dann nur noch ein Gebäude auf einer Kachel sein … Pro Kachel allgemein nur ein Gebäude. Hochhäuser dürfen überragend sein über
       * das darüber angeordnete Kachelfeld»): so breit wie STADT_BREITE der Stufe, Hochhäuser schmal und je Stufe höher (gewählt)
       */
      let name = z(60) < 0.75 ? waehle(stufe, quartier) : waehle(stufe, z(11))
      // Hochhäuser nur einzeln zwischen den Bürohäusern, sonst stehen sie über mehrere Reihen als Wand (Anteil gewählt)
      if (name.includes('hochhaus') && z(61) > HOCHHAUS_ANTEIL) name = 'gb_obj_stadt_buero_01'
      const hoch = name.includes('hochhaus')
      const roh = stadtTiefe.get(`${i},${j}`) ?? 1, hochMass = Math.min(1.6, 1 + Math.max(0, roh - STADT_STUFEN.length) * 0.15)
      const s = hoch ? (HOCHHAUS_BREIT * hochMass) / (BREITE[name] ?? 0.2) : (STADT_BREITE[t - 1] / (BREITE[name] ?? 0.3)) * (0.94 + z(20) * 0.1)
      // ausser Hochhäusern höchstens so hoch wie ein Feld (schmale Altstadthäuser wurden sonst zu Türmen)
      const sH = hoch ? s : Math.min(s, STADT_HOEHE / Math.max(1e-6, hoehe(name, BREITE[name] ?? 0.3)))
      setze(name, i + 0.5 + (z(0) - 0.5) * 0.06, j + 0.9, sH, z(40), !hoch)
    } else if (f.grund === 'winter') {
      // Winter wie die Wiese, mit verschneiten Büschen und kahlen Bäumen (Michael, 2026-12-02: «Als Boden je Feld»)
      if (z(18) > wieseDicht) continue
      if (z(1) < 0.3) setze('gb_obj_busch_winter_01', i + 0.15 + z(3) * 0.7, j + 0.25 + z(4) * 0.65, 0.9 + z(5) * 0.3, z(6))
      if (z(7) < 0.2) setze('gb_obj_laubbaum_winter_01', i + 0.15 + z(9) * 0.7, j + 0.35 + z(10) * 0.55, 0.9 + z(11) * 0.2, z(12))
      if (z(13) < 0.12) setze(z(14) < 0.5 ? 'gb_obj_nadelbaum_schnee_01' : 'gb_obj_nadelbaum_schnee_02', i + 0.15 + z(15) * 0.7, j + 0.3 + z(16) * 0.6, 0.9, z(17))
      if (z(19) < 0.04) setze('gb_obj_schneemann_01', i + 0.2 + z(21) * 0.6, j + 0.4 + z(22) * 0.5, 1, z(23))
    } else if (f.grund === 'wiese') {
      // auf grossen Brettern weniger Schmuck auf der Wiese, sonst wird das Bild zu langsam (bis 900 Felder wie bisher, gewählt)
      if (z(18) > wieseDicht) continue
      if (z(1) < 0.25) setze(waehle(BUSCH, z(2)), i + 0.15 + z(3) * 0.7, j + 0.25 + z(4) * 0.65, 0.9 + z(5) * 0.3, z(6))
      if (z(7) < 0.12) setze(waehle(LAUB, z(8)), i + 0.15 + z(9) * 0.7, j + 0.35 + z(10) * 0.55, 0.9 + z(11) * 0.2, z(12))
      if (z(13) < 0.06) setze(waehle(FELS, z(14)), i + 0.15 + z(15) * 0.7, j + 0.3 + z(16) * 0.6, 0.9, z(17))
    }
  }
  return raus.sort((a, c) => a.y - c.y)
}

/** ein Objekt mit Schatten, der Fusspunkt unten in der Mitte */
export function ObjektBild({ o }: { o: Objekt }) {
  const h = hoehe(o.name, o.b)
  return (
    <g clipPath={o.rand ? 'url(#gb-brett-clip)' : undefined}>
      {/* ein weicher Schatten am Fuss, nach unten rechts (Licht von oben links; seit 2026-12-03 grösser und versetzt, gewählt) */}
      <ellipse cx={o.x + o.b * 0.12} cy={o.y + 0.015} rx={o.b * 0.5} ry={o.b * 0.13} fill="rgba(0,0,0,.12)" />
      <ellipse cx={o.x + o.b * 0.08} cy={o.y + 0.01} rx={o.b * 0.36} ry={o.b * 0.09} fill="rgba(0,0,0,.14)" />
      <image href={bild(o.name)} x={-o.b / 2} y={-h} width={o.b} height={h} preserveAspectRatio="none"
             transform={`translate(${o.x} ${o.y})${o.spiegeln ? ' scale(-1 1)' : ''}`} />
    </g>
  )
}

/**
 * Ein Tunnelportal am Punkt (x, y). Süd, West und Ost als Bild, so gross, dass die Öffnung 0,36
 * Felder misst; Nord fehlt noch (das Bild hatte das Schachbrett mitgemalt), dort vorerst ein schlichtes Portal
 */
export function PortalBild({ x, y, aus }: { x: number; y: number; aus?: { dx: number; dy: number } }) {
  // führt das Gleis nach Norden, Westen oder Osten aus dem Berg, nur ein dunkler Strich quer zum Gleis, so breit wie die Öffnung (Michael, 2026-11-27:
  // «Tunnel-Nordportale sollen nur einen dunklen Strich haben, ebenso die West- und Ostportale»; Breite und Dicke gewählt)
  if (aus && !(aus.dy > 0 && aus.dy >= Math.abs(aus.dx))) {
    const n = Math.hypot(aus.dx, aus.dy) || 1, qx = -aus.dy / n * PORTAL_STRICH_L / 2, qy = aus.dx / n * PORTAL_STRICH_L / 2
    return <line x1={x - qx} y1={y - qy} x2={x + qx} y2={y + qy} stroke={TUNNEL_DUNKEL} strokeWidth={PORTAL_STRICH_B} strokeLinecap="round" />
  }
  // in jeder Richtung dasselbe Portal von vorne (Michael, 2026-11-23: «Eigentlich reicht es, wenn wir nur immer das gleiche Tunnelportal verwenden»):
  // die Unterkante der Öffnung am Punkt, die Öffnung 0,3 Felder weit, das Portal höchstens 0,62 breit (gewählt)
  const name = 'gb_bau_tunnelportal_s', m = masse(name)
  if (!m?.oeffnung) return null
  const [ox0, , ox1, oy1] = m.oeffnung
  const s = Math.min(0.3 / (ox1 - ox0), 0.62 / m.w)
  return <image href={bild(name)} x={x - ((ox0 + ox1) / 2) * s} y={y - oy1 * s + 0.06} width={m.w * s} height={m.h * s} preserveAspectRatio="none" />
}

/** Farben und Breite der Strassen (gewählt) */
// breiter und mit Gehsteigen (Michael, 2026-12-01: «Weiter sollen die Strassen Gehsteige haben und etwas breiter sein»; Masse und Farben gewählt)
const STRASSE_B = 0.28, BELAG = '#8f9096', GEHSTEIG = 0.065, GEHSTEIG_FARBE = '#d3d0c8', RANDSTEIN = '#a7a59e'

/** der Weg der Strasse in einem Feld: von der Mitte zu jeder Kante, eine Kurve über Eck als Viertelkreis wie die Gleise; je Teil die Länge für die Mittellinie */
function strassenTeile(brett: Brett, i: number, j: number, k: number[]): Array<{ d: string; l: number }> {
  const cx = i + 0.5, cy = j + 0.5
  // in ein Dorf hinein reicht die Strasse ein Stück über die Kante
  const lang = (r: number) => brett[j + [-1, 0, 1, 0][r]]?.[i + [0, 1, 0, -1][r]]?.grund === 'dorf' && !brett[j + [-1, 0, 1, 0][r]][i + [0, 1, 0, -1][r]].strasse ? 0.72 : 0.5
  const kante = (r: number, l: number) => ({ x: cx + [0, l, 0, -l][r], y: cy + [-l, 0, l, 0][r] })
  if (k.length === 2 && (k[0] + k[1]) % 2 === 1 && !brett[j][i].wende) {
    // eine Kurve als Viertelkreis um die Ecke des Felds wie die Gleise (Michael, 2026-11-25: «wenn die Kurven so schön viertelrund sind wie die Gleise»)
    const a = kante(k[0], 0.5), e = kante(k[1], 0.5), m = { x: a.x + e.x - cx, y: a.y + e.y - cy }
    const sweep = (a.x - m.x) * (e.y - m.y) - (a.y - m.y) * (e.x - m.x) > 0 ? 1 : 0
    const a2 = kante(k[0], lang(k[0])), e2 = kante(k[1], lang(k[1]))
    return [{ d: `M${a2.x},${a2.y} L${a.x},${a.y} A0.5,0.5 0 0 ${sweep} ${e.x},${e.y} L${e2.x},${e2.y}`, l: lang(k[0]) + lang(k[1]) - 1 + Math.PI / 4 }]
  }
  return k.map((r) => { const p = kante(r, lang(r)); return { d: `M${cx},${cy} L${p.x},${p.y}`, l: lang(r) } })
}
function strassenWeg(brett: Brett, i: number, j: number, k: number[]): string {
  return strassenTeile(brett, i, j, k).map((t) => t.d).join(' ')
}
/** die Mittellinie nahtlos (Michael, 2026-12-01: «Sie sollen auch wie die Gleise nahtlos sein»): jedes Stück beginnt und endet mitten in einem Strich, so ergeben
 *  zwei halbe an jeder Kante und in jeder Mitte einen ganzen; die Teilung je Stück so gestreckt, dass sie aufgeht */
const MITTE_TEIL = 0.125
function Mittellinie({ d, l }: { d: string; l: number }) {
  const t = l / Math.max(1, Math.round(l / MITTE_TEIL))
  return <path d={d} stroke="#ffffff" strokeWidth={0.018} strokeDasharray={`${t / 2} ${t / 2}`} strokeDashoffset={t / 4} fill="none" opacity={0.8} />
}
const PORTAL_STRICH_L = 0.34, PORTAL_STRICH_B = 0.06
const STRASSE_DECK = '#d6d6d6', STRASSE_GELAENDER = '#7a7a7a', TUNNEL_DUNKEL = '#2e2e30', HALT_GELB = '#f2c230'

/**
 * die Strassen aller Felder mit hellem Rand und gestrichelter Mitte; seit 2026-11-25 (Michael: «Gerne alle»): über Wasser, Fluss oder als Strassenbrücke
 * auf einer Brücke mit Geländer, im Berg ein Tunnel (nur angedeutet, mit Portalen), ein Wendeplatz als runder Platz, eine Haltestelle mit Wartehäuschen
 * und gelber Markierung; über ein Gleis führt die Strassenbrücke darüber (StrassenUeberBild). Alles gewählt
 */
export function StrassenBild({ brett }: { brett: Brett }) {
  const teile: string[] = [], deck: string[] = [], tunnel: string[] = [], striche: Array<{ d: string; l: number }> = []
  const extra: ReactElement[] = []
  for (let j = 0; j < zeilen(brett); j++) for (let i = 0; i < spalten(brett); i++) {
    const k = strassenKanten(brett, i, j)
    if (!k.length) continue
    const f = brett[j][i], d = strassenWeg(brett, i, j, k)
    if (strasseUeberGleis(f)) continue
    if (f.grund === 'berg') {
      tunnel.push(d)
      // ein Portal, wo die Strasse aus dem Berg kommt
      for (const r of k) {
        const n = brett[j + [-1, 0, 1, 0][r]]?.[i + [0, 1, 0, -1][r]]
        if (!n || n.grund === 'berg') continue
        const x = i + 0.5 + [0, 0.44, 0, -0.44][r], y = j + 0.5 + [-0.44, 0, 0.44, 0][r], quer = r % 2 === 0
        const bw = STRASSE_B + 2 * GEHSTEIG + 0.06, bt = 0.1
        extra.push(<rect key={`p${i},${j},${r}`} x={x - (quer ? bw : bt) / 2} y={y - (quer ? bt : bw) / 2} width={quer ? bw : bt} height={quer ? bt : bw} rx={0.03}
                         fill={TUNNEL_DUNKEL} stroke="#8f9398" strokeWidth={0.025} />)
      }
      continue
    }
    teile.push(d)
    striche.push(...strassenTeile(brett, i, j, k))
    if (strasseAlsBruecke(f)) deck.push(d)
    if (f.wende) extra.push(<g key={`w${i},${j}`}><circle cx={i + 0.5} cy={j + 0.5} r={0.27 + GEHSTEIG} fill={GEHSTEIG_FARBE} stroke={RANDSTEIN} strokeWidth={0.02} />
      <circle cx={i + 0.5} cy={j + 0.5} r={0.27} fill={BELAG} stroke={RANDSTEIN} strokeWidth={0.02} /></g>)
    if (f.haltestelle && strasseGerade(brett, i, j)) {
      // Wartehäuschen auf der rechten Seite, gelbe Markierung auf der Spur davor (Seite gewählt)
      const waag = k.includes(1)
      const hx = waag ? i + 0.5 : i + 0.5 + STRASSE_B / 2 + GEHSTEIG + 0.03, hy = waag ? j + 0.5 + STRASSE_B / 2 + GEHSTEIG + 0.03 : j + 0.5
      extra.push(
        <g key={`h${i},${j}`}>
          <rect x={waag ? i + 0.32 : i + 0.5 + 0.005} y={waag ? j + 0.5 + 0.005 : j + 0.32} width={waag ? 0.36 : STRASSE_B / 2 - 0.02} height={waag ? STRASSE_B / 2 - 0.02 : 0.36}
                fill="none" stroke={HALT_GELB} strokeWidth={0.025} />
          <rect x={hx - (waag ? 0.14 : 0.05)} y={hy - (waag ? 0.05 : 0.14)} width={waag ? 0.28 : 0.1} height={waag ? 0.1 : 0.28} rx={0.02} fill="#6a6a6a" />
          <rect x={hx - (waag ? 0.12 : 0.03)} y={hy - (waag ? 0.03 : 0.12)} width={waag ? 0.24 : 0.06} height={waag ? 0.06 : 0.24} rx={0.015} fill="#9aa3a8" />
          <circle cx={waag ? i + 0.2 : hx} cy={waag ? hy : j + 0.2} r={0.045} fill={HALT_GELB} stroke="#5a5a5a" strokeWidth={0.015} />
        </g>,
      )
    }
  }
  if (!teile.length && !tunnel.length) return null
  const d = teile.join(' '), dd = deck.join(' ')
  return (
    <g pointerEvents="none">
      {dd && <path d={dd} stroke={STRASSE_GELAENDER} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.08} fill="none" />}
      {dd && <path d={dd} stroke={STRASSE_DECK} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.04} fill="none" />}
      {tunnel.length > 0 && <path d={tunnel.join(' ')} stroke={TUNNEL_DUNKEL} strokeWidth={STRASSE_B * 0.55} strokeDasharray="0.08 0.06" fill="none" opacity={0.35} />}
      {/* seit 2026-12-03 ohne runde Enden: am Rand des Bretts endet die Strasse mit einer Kante (Michael) */}
      {d && <path d={d} stroke={RANDSTEIN} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.02} strokeLinecap="butt" fill="none" />}
      {d && <path d={d} stroke={GEHSTEIG_FARBE} strokeWidth={STRASSE_B + 2 * GEHSTEIG} strokeLinecap="butt" fill="none" />}
      {d && <path d={d} stroke={RANDSTEIN} strokeWidth={STRASSE_B + 0.02} strokeLinecap="butt" fill="none" />}
      {d && <path d={d} stroke={BELAG} strokeWidth={STRASSE_B} strokeLinecap="butt" fill="none" />}
      {extra}
      {striche.map((t, n) => <Mittellinie key={n} {...t} />)}
    </g>
  )
}

/** die Strassenbrücken über einem Gleis, über den Zügen gezeichnet: Schatten, Brücke mit Geländer, darauf die Strasse */
export function StrassenUeberBild({ brett }: { brett: Brett }) {
  const l: string[] = []
  for (let j = 0; j < zeilen(brett); j++) for (let i = 0; i < spalten(brett); i++) {
    const f = brett[j][i]
    if (!strasseUeberGleis(f)) continue
    l.push(f.gleis!.dreh % 2 === 0 ? `M${i},${j + 0.5} L${i + 1},${j + 0.5}` : `M${i + 0.5},${j} L${i + 0.5},${j + 1}`)
  }
  if (!l.length) return null
  const d = l.join(' ')
  return (
    <g pointerEvents="none">
      <path d={d} stroke="#000000" strokeOpacity={0.22} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.08} fill="none" transform="translate(0.04 0.05)" />
      <path d={d} stroke={STRASSE_GELAENDER} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.08} fill="none" />
      <path d={d} stroke={STRASSE_DECK} strokeWidth={STRASSE_B + 2 * GEHSTEIG + 0.04} fill="none" />
      <path d={d} stroke={GEHSTEIG_FARBE} strokeWidth={STRASSE_B + 2 * GEHSTEIG} fill="none" />
      <path d={d} stroke={RANDSTEIN} strokeWidth={STRASSE_B + 0.02} fill="none" />
      <path d={d} stroke={BELAG} strokeWidth={STRASSE_B} fill="none" />
      {l.map((x, n) => <Mittellinie key={n} d={x} l={1} />)}
    </g>
  )
}

/** ein Bus von oben: Kasten in seiner Farbe, helles Dach, Fensterband und Frontscheibe (gewählt) */
export function BusBild({ x, y, w, farbe }: { x: number; y: number; w: number; farbe: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${(w * 180) / Math.PI})`} pointerEvents="none">
      <rect x={-0.165} y={-0.062} width={0.33} height={0.124} rx={0.03} fill="#000000" opacity={0.2} transform="translate(0.015 0.02)" />
      <rect x={-0.165} y={-0.062} width={0.33} height={0.124} rx={0.03} fill={farbe} stroke="#3a3a3a" strokeWidth={0.012} />
      <rect x={-0.14} y={-0.064} width={0.24} height={0.022} rx={0.008} fill="#2e3a44" />
      <rect x={-0.14} y={0.042} width={0.24} height={0.022} rx={0.008} fill="#2e3a44" />
      <rect x={-0.12} y={-0.035} width={0.21} height={0.07} rx={0.015} fill="#ffffff" opacity={0.35} />
      <rect x={0.118} y={-0.05} width={0.034} height={0.1} rx={0.012} fill="#2e3a44" />
    </g>
  )
}

/**
 * Schranken an den Bahnübergängen: je Seite des Gleises ein Mast am Rand der Strasse und ein rot-weisser Baum, der sich schliesst, wenn ein Wagen
 * näher als SCHRANKE_ZU Felder ist, und erst wieder öffnet, wenn alle weiter weg sind; dazwischen gleitend. Von oben gesehen wird ein offener Baum
 * kurz (er steht senkrecht). Alles gewählt
 */
const SCHRANKE_ZU = 1.3, SCHRANKE_AUF = 1.9
export function SchrankenBild({ brett, wagen }: { brett: Brett; wagen: Array<{ x: number; y: number }> }) {
  const raus: ReactElement[] = []
  for (let j = 0; j < zeilen(brett); j++) for (let i = 0; i < spalten(brett); i++) {
    const f = brett[j][i]
    if (!f.strasse || f.gleis?.art !== 'gerade' || f.strBruecke || f.bruecke) continue
    const cx = i + 0.5, cy = j + 0.5
    const d = Math.min(9, ...wagen.map((w) => Math.hypot(w.x - cx, w.y - cy)))
    const zu = Math.max(0, Math.min(1, (SCHRANKE_AUF - d) / (SCHRANKE_AUF - SCHRANKE_ZU)))
    // die Strasse quer zum Gleis; die Bäume liegen parallel zum Gleis, auf der Strasse
    const gleisSenkrecht = f.gleis.dreh % 2 === 0
    for (const seite of [-1, 1]) {
      // Mast am Rand der Strasse, Baum über die halbe Strasse
      const along = seite * 0.3 // Abstand vom Gleis entlang der Strasse
      const mast = gleisSenkrecht ? { x: cx + along, y: cy - seite * (STRASSE_B / 2 + GEHSTEIG + 0.02) } : { x: cx - seite * (STRASSE_B / 2 + GEHSTEIG + 0.02), y: cy + along }
      const lang = 0.03 + zu * (STRASSE_B + GEHSTEIG + 0.0)
      const richtung = gleisSenkrecht ? { x: 0, y: seite } : { x: seite, y: 0 }
      const ende = { x: mast.x + richtung.x * lang, y: mast.y + richtung.y * lang }
      raus.push(
        <g key={`${i},${j},${seite}`}>
          <line x1={mast.x} y1={mast.y} x2={ende.x} y2={ende.y} stroke="#ffffff" strokeWidth={0.045} strokeLinecap="round" />
          <line x1={mast.x} y1={mast.y} x2={ende.x} y2={ende.y} stroke="#c8102e" strokeWidth={0.045} strokeDasharray="0.04 0.04" />
          <circle cx={mast.x} cy={mast.y} r={0.035} fill="#3a3a3c" />
          {zu > 0.05 && <circle cx={mast.x} cy={mast.y} r={0.02} fill="#ff3b30" />}
        </g>,
      )
    }
  }
  return <g pointerEvents="none">{raus}</g>
}

/**
 * Industrie (seit 2026-11-27; Michael: «Industriegebäude anzeigen statt Wohnhäuser»): je Feld ohne Gleis eine Halle mit Sägezahndach oder ein Lager mit zwei
 * Silos auf grauem Platz, von Hand gezeichnet, keine Bilder; Lage, Formen und Farben gewählt
 */
export function IndustrieFeld({ i, j, art }: { i: number; j: number; art: number }) {
  const x = (u: number) => i + u, y = (v: number) => j + v
  return (
    <g pointerEvents="none">
      <rect x={x(0.08)} y={y(0.1)} width={0.84} height={0.72} rx={0.06} fill="#c9c7bf" />
      {art === 0 ? (
        <g>
          {/* Halle mit Sägezahndach: Wand vorne, darüber Zähne mit Glas */}
          <rect x={x(0.14)} y={y(0.5)} width={0.62} height={0.18} fill="#9c968a" />
          <rect x={x(0.14)} y={y(0.2)} width={0.62} height={0.3} fill="#e2e0d8" />
          {[0, 1, 2, 3].map((k) => <path key={k} d={`M${x(0.14 + k * 0.155)},${y(0.5)} L${x(0.14 + k * 0.155)},${y(0.24)} L${x(0.295 + k * 0.155)},${y(0.5)} Z`} fill="#b9b5aa" />)}
          {[0, 1, 2, 3].map((k) => <line key={`g${k}`} x1={x(0.142 + k * 0.155)} y1={y(0.25)} x2={x(0.142 + k * 0.155)} y2={y(0.5)} stroke="#7fa3c2" strokeWidth={0.025} />)}
          <rect x={x(0.2)} y={y(0.56)} width={0.12} height={0.12} fill="#6d685e" />
          {/* Kamin */}
          <rect x={x(0.8)} y={y(0.14)} width={0.06} height={0.5} fill="#8d4a36" />
          <rect x={x(0.795)} y={y(0.14)} width={0.07} height={0.03} fill="#5c3024" />
        </g>
      ) : (
        <g>
          {/* Lager mit flachem Dach und zwei Silos */}
          <rect x={x(0.14)} y={y(0.36)} width={0.46} height={0.32} fill="#a39d90" />
          <rect x={x(0.14)} y={y(0.28)} width={0.46} height={0.1} fill="#d6d3ca" />
          <rect x={x(0.2)} y={y(0.5)} width={0.14} height={0.18} fill="#5f5a51" />
          {[0.68, 0.82].map((u) => (
            <g key={u}>
              <rect x={x(u - 0.06)} y={y(0.26)} width={0.12} height={0.42} fill="#d8d8d8" />
              <ellipse cx={x(u)} cy={y(0.26)} rx={0.06} ry={0.025} fill="#efefef" />
              <rect x={x(u - 0.06)} y={y(0.4)} width={0.12} height={0.02} fill="#b5b5b5" />
            </g>
          ))}
        </g>
      )}
    </g>
  )
}
export function IndustrieBild({ brett }: { brett: Brett }) {
  const raus: ReactElement[] = []
  brett.forEach((z, j) => z.forEach((f, i) => {
    if (f.grund !== 'industrie' || f.gleis || f.strasse) return
    raus.push(<IndustrieFeld key={`${i},${j}`} i={i} j={j} art={(i * 7 + j * 13) % 3 === 0 ? 1 : 0} />)
  }))
  return <>{raus}</>
}

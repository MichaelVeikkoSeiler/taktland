/**
 * Das Brett von «Bahnhof gestalten»: Draufsicht in der Bildsprache von Gleisbau (Grund, Häuser, Haltestelle, Unterführung und Passerelle als Bilder von
 * Gleisbau, Loks und Wagen von oben aus assets/gleisbau/zug), dazu selbst gezeichnet Gleise, Perrons, Rampe, Lift, Automat, Kiosk, Velostation und Bank.
 * Nachts ein dunkelblauer Schleier mit Lichtern wie in GleisbauNacht. Alles erfunden, Farben und Masse gewählt.
 */
import { memo, useRef, type PointerEvent as RPointerEvent, type ReactElement } from 'react'
import type { Bau, Betrieb, Fahrgast, Plan, Werkzeug, Zug } from '../bahnhofbau'
import { bauenPruefen, ZIEHBAR } from '../bahnhofbau'
import ZUG_MASSE from '../assets/gleisbau/zug/masse.json'

const GB = import.meta.glob<string>('../assets/gleisbau/gb_{bau,obj,grund}_*.webp', { eager: true, import: 'default' })
const ZUG = import.meta.glob<string>('../assets/gleisbau/zug/{lok,wagen}_*.webp', { eager: true, import: 'default' })
const gb = (n: string) => GB[`../assets/gleisbau/${n}.webp`]
const zugBild = (n: string) => ZUG[`../assets/gleisbau/zug/${n}.webp`]
const ZM = ZUG_MASSE as Record<string, { w: number; h: number; koerper: number[] }>

/** Farben wie in Gleisbau (F in Gleisbau.tsx) */
const F = {
  tablett: '#3a3a3c', wiese: '#c4e19f', wieseKante: '#b5d48f', schotter: '#c2bbb0', schwelle: '#8b8074', schiene: '#4a4a4a',
  perron: '#d6d6d6', perronKante: '#b8b8b8', weg: '#e8e1d4', wegFuge: '#cfc5b3', strasse: '#d8d1c4',
}
/** Farbe eines Fahrgasts nach seinem Ziel (gewählt) */
export const ZIEL_FARBE = { zug: '#2f6fd6', bus: '#e3a400', stadt: '#6b6b6b' }
export const OK_FARBE = '#1f9d4c', WEG_FARBE = '#d61f2c'

const HAEUSER = ['gb_obj_stadt_block_01', 'gb_obj_stadt_altstadt_01', 'gb_obj_stadt_buero_01', 'gb_obj_stadt_altstadt_02', 'gb_obj_stadt_ecke_01', 'gb_obj_stadt_hochhaus_01', 'gb_obj_stadt_parkhaus_01']
const HAUS_MASSE: Record<string, [number, number]> = {
  gb_obj_stadt_block_01: [320, 318], gb_obj_stadt_altstadt_01: [147, 320], gb_obj_stadt_buero_01: [320, 316], gb_obj_stadt_altstadt_02: [148, 320],
  gb_obj_stadt_ecke_01: [223, 320], gb_obj_stadt_hochhaus_01: [106, 320], gb_obj_stadt_parkhaus_01: [320, 293], gb_obj_stadt_bahnhof_01: [320, 192],
}
const zufall = (i: number, j: number, k = 0) => { const x = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x) }

/** Rand oben, damit die Häuser der ersten Zeile Platz haben */
export const OBEN = 1.25
const RAND = 0.18

// ---------- kleine Zeichen, auch für die Werkzeugleiste ----------

export function TreppeBild({ x, y, oben = false }: { x: number; y: number; oben?: boolean }) {
  // Treppe hinunter: das Bild der Unterführung aus Gleisbau, ausgeschnitten; Treppe zur Passerelle gezeichnet
  if (!oben) {
    return <svg x={x + 0.02} y={y - 0.14} width={0.96} height={1.12} viewBox="318 278 172 206" preserveAspectRatio="xMidYMid meet" overflow="hidden">
      <image href={gb('gb_bau_unterfuehrung_01')} width={512} height={512} />
    </svg>
  }
  return (
    <g>
      <rect x={x + 0.2} y={y + 0.08} width={0.6} height={0.84} rx={0.05} fill="#9a9a9a" stroke="#5a5a5a" strokeWidth={0.03} />
      {[0, 1, 2, 3, 4, 5].map((s) => <line key={s} x1={x + 0.24} x2={x + 0.76} y1={y + 0.16 + s * 0.13} y2={y + 0.16 + s * 0.13} stroke="#e8e8e8" strokeWidth={0.05} />)}
      <line x1={x + 0.2} x2={x + 0.2} y1={y + 0.08} y2={y + 0.92} stroke="#5a5a5a" strokeWidth={0.05} />
      <line x1={x + 0.8} x2={x + 0.8} y1={y + 0.08} y2={y + 0.92} stroke="#5a5a5a" strokeWidth={0.05} />
    </g>
  )
}
export function RampeBild({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 0.12} y={y + 0.1} width={0.76} height={0.8} rx={0.06} fill="#bdb7ad" stroke="#6e6a63" strokeWidth={0.03} />
      <path d={`M${x + 0.2},${y + 0.25} H${x + 0.8} M${x + 0.8},${y + 0.5} H${x + 0.2} M${x + 0.2},${y + 0.75} H${x + 0.8}`} stroke="#f4f1ea" strokeWidth={0.12} strokeLinecap="round" fill="none" />
      <path d={`M${x + 0.2},${y + 0.25} H${x + 0.8} M${x + 0.8},${y + 0.5} H${x + 0.2} M${x + 0.2},${y + 0.75} H${x + 0.8}`} stroke="#8a857d" strokeWidth={0.02} fill="none" strokeDasharray="0.05 0.05" />
    </g>
  )
}
export function LiftBild({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 0.16} y={y + 0.12} width={0.68} height={0.76} rx={0.06} fill="#bfe0f2" stroke="#4d5a63" strokeWidth={0.05} />
      <rect x={x + 0.16} y={y + 0.12} width={0.68} height={0.17} rx={0.05} fill="#4d5a63" />
      <path d={`M${x + 0.5},${y + 0.36} l-0.12,0.14 h0.24 Z M${x + 0.5},${y + 0.8} l-0.12,-0.14 h0.24 Z`} fill="#2e3a44" />
      <line x1={x + 0.5} x2={x + 0.5} y1={y + 0.5} y2={y + 0.66} stroke="#2e3a44" strokeWidth={0.04} />
    </g>
  )
}
export function AutomatBild({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 0.3} y={y + 0.62} width={0.46} height={0.12} rx={0.03} fill="#000" opacity={0.18} />
      <rect x={x + 0.26} y={y + 0.16} width={0.48} height={0.6} rx={0.06} fill="#e9e9e9" stroke="#4a4a4a" strokeWidth={0.035} />
      <rect x={x + 0.33} y={y + 0.24} width={0.34} height={0.2} rx={0.03} fill="#2f6fd6" />
      <rect x={x + 0.33} y={y + 0.5} width={0.16} height={0.06} rx={0.02} fill="#4a4a4a" />
      <rect x={x + 0.53} y={y + 0.5} width={0.14} height={0.16} rx={0.02} fill="#bdbdbd" />
    </g>
  )
}
export function KioskBild({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 0.12} y={y + 0.28} width={0.8} height={0.62} rx={0.04} fill="#000" opacity={0.15} />
      <rect x={x + 0.1} y={y + 0.24} width={0.8} height={0.62} rx={0.04} fill="#f4f1ea" stroke="#6a6a6a" strokeWidth={0.03} />
      {[0, 1, 2, 3, 4].map((s) => <rect key={s} x={x + 0.06 + s * 0.176} y={y + 0.12} width={0.176} height={0.22} fill={s % 2 ? '#ffffff' : '#2f8f6b'} />)}
      <rect x={x + 0.06} y={y + 0.12} width={0.88} height={0.22} fill="none" stroke="#3d6b57" strokeWidth={0.03} />
      <rect x={x + 0.2} y={y + 0.46} width={0.6} height={0.16} rx={0.02} fill="#e0b25c" />
      <rect x={x + 0.24} y={y + 0.66} width={0.2} height={0.14} fill="#c94a32" /><rect x={x + 0.5} y={y + 0.66} width={0.24} height={0.14} fill="#3f78b5" />
    </g>
  )
}
export function VeloBild({ x, y }: { x: number; y: number }) {
  const velo = (dx: number, dy: number, f: string) => (
    <g key={f} transform={`translate(${x + dx} ${y + dy})`}>
      <circle cx={0} cy={0} r={0.1} fill="none" stroke="#333" strokeWidth={0.035} />
      <circle cx={0.26} cy={0} r={0.1} fill="none" stroke="#333" strokeWidth={0.035} />
      <path d="M0,0 L0.1,-0.12 L0.22,-0.12 L0.26,0 M0.1,-0.12 L0.13,0" stroke={f} strokeWidth={0.04} fill="none" strokeLinecap="round" />
    </g>
  )
  return (
    <g>
      <rect x={x + 0.04} y={y + 0.08} width={0.92} height={0.84} rx={0.05} fill="#8a8f96" opacity={0.35} />
      <rect x={x + 0.04} y={y + 0.08} width={0.92} height={0.14} rx={0.04} fill="#6a7077" />
      {velo(0.18, 0.42, '#c94a32')}{velo(0.18, 0.72, '#2f6fd6')}{velo(0.56, 0.57, '#2f8f6b')}
    </g>
  )
}
export function BankBild({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 0.14} y={y + 0.5} width={0.72} height={0.1} rx={0.03} fill="#000" opacity={0.18} />
      <rect x={x + 0.12} y={y + 0.34} width={0.76} height={0.16} rx={0.03} fill="#d0743a" stroke="#8a4a22" strokeWidth={0.025} />
      <rect x={x + 0.12} y={y + 0.54} width={0.76} height={0.13} rx={0.03} fill="#d9824a" stroke="#8a4a22" strokeWidth={0.025} />
      <rect x={x + 0.18} y={y + 0.67} width={0.06} height={0.12} fill="#4a4a4a" /><rect x={x + 0.76} y={y + 0.67} width={0.06} height={0.12} fill="#4a4a4a" />
    </g>
  )
}
export function DachBild({ x, y }: { x: number; y: number }) {
  return <g><rect x={x} y={y + 0.15} width={1} height={0.7} fill={F.perron} /><rect x={x + 0.06} y={y + 0.22} width={0.88} height={0.56} fill="#6a6f75" /><rect x={x + 0.06} y={y + 0.22} width={0.88} height={0.26} fill="#7d838a" /></g>
}
export function PerronBild({ x, y }: { x: number; y: number }) {
  return <g><rect x={x} y={y + 0.15} width={1} height={0.7} fill={F.perron} /><line x1={x} x2={x + 1} y1={y + 0.27} y2={y + 0.27} stroke="#fff" strokeWidth={0.05} /></g>
}
export function WegBild({ x, y }: { x: number; y: number }) {
  return <g><rect x={x + 0.05} y={y + 0.05} width={0.9} height={0.9} fill={F.weg} stroke={F.wegFuge} strokeWidth={0.04} /><path d={`M${x + 0.5},${y + 0.05} V${y + 0.95} M${x + 0.05},${y + 0.5} H${x + 0.95}`} stroke={F.wegFuge} strokeWidth={0.04} /></g>
}
export function UnterBild({ x, y }: { x: number; y: number }) {
  return <g><rect x={x + 0.22} y={y} width={0.56} height={1} fill="#2b2b2d" opacity={0.35} /><path d={`M${x + 0.22},${y} V${y + 1} M${x + 0.78},${y} V${y + 1}`} stroke="#2b2b2d" strokeWidth={0.04} strokeDasharray="0.1 0.07" /></g>
}
export function PassBild({ x, y }: { x: number; y: number }) {
  return <svg x={x + 0.25} y={y} width={0.5} height={1} viewBox="0 0 63 126" preserveAspectRatio="none"><image href={gb('gb_bau_passerelle_01')} width={63} height={320} preserveAspectRatio="none" /></svg>
}

// ---------- das Brett ----------

interface Props {
  plan: Plan; bau: Bau[]; nacht: boolean
  betrieb: Betrieb | null
  /** zwingt das Neuzeichnen im Betrieb */
  tick: number
  werkzeug: Werkzeug | null
  onBauen?: (k: number, neu: boolean) => void
  /** nach dem Betrieb: Gedränge als Farbfläche */
  hitze?: Float32Array | null
  /** im Bauen: wo die Züge halten */
  geister?: boolean
  /** ohne Werkzeug: ein Tipp aufs Brett (Lage in Feldern), um einen Fahrgast zu wählen */
  onWahl?: (x: number, y: number) => void
  /** der gewählte Fahrgast: sein restlicher Weg (Knoten) und die Felder seines Ziels */
  auswahl?: { id: number; knoten: number[]; ziel: number[]; farbe: string } | null
}

export function BahnhofBauBrett({ plan, bau, nacht, betrieb, tick, werkzeug, onBauen, hitze, geister, onWahl, auswahl }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const druck = useRef<{ letzt: number } | null>(null)
  const { w, h } = plan

  const feldBei = (e: RPointerEvent): number | null => {
    const s = svg.current, m = s?.getScreenCTM()
    if (!s || !m) return null
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    const i = Math.floor(pt.x), j = Math.floor(pt.y)
    if (i < 0 || j < 0 || i >= w || j >= h) return null
    return j * w + i
  }
  const tipp = (e: { clientX: number; clientY: number }) => {
    const s = svg.current, m = s?.getScreenCTM()
    if (!s || !m || !onWahl) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    onWahl(pt.x, pt.y)
  }
  const runter = (e: RPointerEvent) => {
    if (!onBauen || !werkzeug) return
    const k = feldBei(e)
    if (k === null) return
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    druck.current = { letzt: k }
    onBauen(k, true)
  }
  const bewegen = (e: RPointerEvent) => {
    if (!druck.current || !onBauen || !werkzeug || !ZIEHBAR.includes(werkzeug)) return
    const k = feldBei(e)
    if (k === null || k === druck.current.letzt) return
    druck.current.letzt = k
    onBauen(k, false)
  }
  const los = () => { druck.current = null }

  const vb = `${-RAND} ${-OBEN} ${w + 2 * RAND} ${h + OBEN + RAND}`
  return (
    <svg ref={svg} viewBox={vb} className={`block w-full select-none ${onBauen || onWahl ? 'cursor-pointer' : ''}`} role="img"
         aria-label={`Bahnhof mit ${plan.gleisZeile.length} Gleisen, ${w} × ${h} Felder`}
         onPointerDown={runter} onClick={onWahl ? tipp : undefined} onPointerMove={bewegen} onPointerUp={los} onPointerCancel={los} onContextMenu={(e) => e.preventDefault()}>
      <Grund plan={plan} />
      <Bauten plan={plan} bau={bau} />
      {geister && <Geister plan={plan} />}
      {betrieb && <Zuege betrieb={betrieb} plan={plan} nacht={nacht} tick={tick} />}
      <Oben plan={plan} bau={bau} />
      <Busse plan={plan} betrieb={betrieb} tick={tick} />
      <Haeuser plan={plan} />
      {nacht && <NachtLicht plan={plan} bau={bau} />}
      {betrieb && nacht && <ZugLicht betrieb={betrieb} plan={plan} tick={tick} />}
      {hitze && <Hitze plan={plan} hitze={hitze} />}
      {betrieb && !hitze && <Gedraenge betrieb={betrieb} tick={tick} />}
      {plan.level.regen && <Regen plan={plan} t={betrieb?.t ?? 0} />}
      {auswahl && <Auswahl plan={plan} a={auswahl} />}
      {betrieb && <Gaeste betrieb={betrieb} tick={tick} schluss={!!hitze} gewaehlt={auswahl?.id ?? -1} />}
      {onBauen && werkzeug && <Raster plan={plan} bau={bau} werkzeug={werkzeug} />}
    </svg>
  )
}

/** Grund: Rand, Wiese, Stadt, Gleise */
const Grund = memo(function Grund({ plan }: { plan: Plan }) {
  const { w, h, grund } = plan, raus: ReactElement[] = []
  raus.push(<rect key="t" x={-RAND} y={-RAND} width={w + 2 * RAND} height={h + 2 * RAND} rx={0.16} fill={F.tablett} />)
  raus.push(<defs key="d">
    <pattern id="bb-stadt" patternUnits="userSpaceOnUse" width={3} height={3}><image href={gb('gb_grund_stadt_01')} width={3} height={3} preserveAspectRatio="none" /></pattern>
  </defs>)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const g = grund[j * w + i]
    if (g === 'boden') raus.push(<rect key={`g${i},${j}`} x={i} y={j} width={1.002} height={1.002} fill={(i + j) % 2 ? F.wiese : '#c0dd9a'} />)
    else if (g === 'haus') raus.push(<rect key={`g${i},${j}`} x={i} y={j} width={1.002} height={1.002} fill="url(#bb-stadt)" />)
    else if (g === 'stadt' || g === 'bus') raus.push(<rect key={`g${i},${j}`} x={i} y={j} width={1.002} height={1.002} fill={F.strasse} />)
  }
  // Gleise über die ganze Breite
  for (const j of plan.gleisZeile) {
    raus.push(<g key={`gl${j}`}>
      <rect x={0} y={j} width={w} height={1} fill="#9a9387" />
      <rect x={0} y={j + 0.12} width={w} height={0.76} fill={F.schotter} />
      {Array.from({ length: w * 4 }, (_, s) => <rect key={s} x={s * 0.25 + 0.06} y={j + 0.2} width={0.12} height={0.6} fill={F.schwelle} />)}
      <rect x={0} y={j + 0.29} width={w} height={0.06} fill={F.schiene} />
      <rect x={0} y={j + 0.65} width={w} height={0.06} fill={F.schiene} />
    </g>)
  }
  // Stadtausgang: Pfeil hinaus
  grund.forEach((g, k) => {
    if (g !== 'stadt') return
    const i = k % w, j = Math.floor(k / w), hinauf = j < h / 2
    raus.push(<g key={`s${k}`} transform={`translate(${i + 0.5} ${j + 0.5}) rotate(${hinauf ? 0 : 180})`}>
      <path d="M0,-0.36 L0.26,-0.06 L0.1,-0.06 L0.1,0.32 L-0.1,0.32 L-0.1,-0.06 L-0.26,-0.06 Z" fill="#ffffff" stroke="#6a6a6a" strokeWidth={0.03} />
    </g>)
  })
  // Haltestelle der Busse: Fahrbahnmarkierung
  grund.forEach((g, k) => {
    if (g !== 'bus') return
    const i = k % w, j = Math.floor(k / w)
    raus.push(<rect key={`b${k}`} x={i + 0.04} y={j + 0.08} width={0.92} height={0.84} fill="none" stroke="#e3a400" strokeWidth={0.05} strokeDasharray="0.12 0.08" />)
  })
  return <g pointerEvents="none">{raus}</g>
})

/** Belag, Unterführung, Möbel und Abgänge (alles unter den Zügen) */
const Bauten = memo(function Bauten({ plan, bau }: { plan: Plan; bau: Bau[] }) {
  const { w, h } = plan, raus: ReactElement[] = [], unter: ReactElement[] = [], oben: ReactElement[] = []
  const hat = (i: number, j: number, f: (b: Bau) => boolean) => i >= 0 && j >= 0 && i < w && j < h && f(bau[j * w + i])
  const gleis = (j: number) => plan.gleisZeile.includes(j)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const b = bau[j * w + i], x = i, y = j
    if (b.b === 'perron') {
      raus.push(<rect key={`p${i},${j}`} x={x} y={y} width={1.002} height={1.002} fill={F.perron} />)
      // Kante zum Gleis mit weisser Linie
      if (gleis(j - 1)) raus.push(<g key={`pk${i},${j}o`}><rect x={x} y={y} width={1.002} height={0.08} fill={F.perronKante} /><rect x={x} y={y + 0.16} width={1.002} height={0.04} fill="#fff" /></g>)
      if (gleis(j + 1)) raus.push(<g key={`pk${i},${j}u`}><rect x={x} y={y + 0.92} width={1.002} height={0.08} fill={F.perronKante} /><rect x={x} y={y + 0.8} width={1.002} height={0.04} fill="#fff" /></g>)
      // Rand zur Wiese
      if (!hat(i - 1, j, (n) => n.b === 'perron') && !gleis(j)) raus.push(<rect key={`pl${i},${j}`} x={x} y={y} width={0.05} height={1} fill={F.perronKante} />)
      if (!hat(i + 1, j, (n) => n.b === 'perron')) raus.push(<rect key={`pr${i},${j}`} x={x + 0.95} y={y} width={0.05} height={1} fill={F.perronKante} />)
    } else if (b.b === 'weg') {
      raus.push(<g key={`w${i},${j}`}><rect x={x} y={y} width={1.002} height={1.002} fill={F.weg} />
        <path d={`M${x + 0.5},${y} V${y + 1} M${x},${y + 0.5} H${x + 1}`} stroke={F.wegFuge} strokeWidth={0.03} /><rect x={x} y={y} width={1} height={1} fill="none" stroke={F.wegFuge} strokeWidth={0.03} /></g>)
    }
    if (b.u) {
      const n = hat(i, j - 1, (q) => !!q.u), s = hat(i, j + 1, (q) => !!q.u), o = hat(i + 1, j, (q) => !!q.u), wst = hat(i - 1, j, (q) => !!q.u)
      const senk = n || s || !(o || wst)
      unter.push(<g key={`u${i},${j}`}>
        {senk
          ? <><rect x={x + 0.2} y={y + (n ? 0 : 0.2)} width={0.6} height={(n ? 0.2 : 0) + 0.6 + (s ? 0.2 : 0)} fill="#2b2b2d" opacity={0.32} /></>
          : null}
        {(o || wst) && <rect x={x + (wst ? 0 : 0.2)} y={y + 0.2} width={(wst ? 0.2 : 0) + 0.6 + (o ? 0.2 : 0)} height={0.6} fill="#2b2b2d" opacity={0.32} />}
        <rect x={x + 0.2} y={y + 0.2} width={0.6} height={0.6} fill="none" stroke="#2b2b2d" strokeWidth={0.035} strokeDasharray="0.08 0.06" opacity={0.7} />
      </g>)
    }
    if (b.z) {
      const zeichen = b.z === 'treppe' ? <TreppeBild x={x} y={y} oben={!b.u && !!b.p} /> : b.z === 'rampe' ? <RampeBild x={x} y={y} /> : <LiftBild x={x} y={y} />
      oben.push(<g key={`z${i},${j}`}>{zeichen}</g>)
    }
    if (b.m) {
      const M = b.m === 'automat' ? AutomatBild : b.m === 'kiosk' ? KioskBild : b.m === 'velo' ? VeloBild : BankBild
      oben.push(<M key={`m${i},${j}`} x={x} y={y} />)
    }
  }
  return <g pointerEvents="none">{raus}{unter}{oben}</g>
})

/** Passerelle über allem ausser den Häusern */
const Oben = memo(function Oben({ plan, bau }: { plan: Plan; bau: Bau[] }) {
  const { w, h } = plan, raus: ReactElement[] = []
  const hat = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && !!bau[j * w + i].p
  const dach = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && !!bau[j * w + i].d
  // Perrondächer: ein dunkles Band mit First über zusammenhängenden Feldern, Stützen alle zwei Felder (gezeichnet, gewählt)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!dach(i, j)) continue
    const l = dach(i - 1, j), r = dach(i + 1, j)
    raus.push(<g key={`d${i},${j}`} opacity={0.82}>
      <rect x={i + (l ? 0 : 0.06)} y={j + 0.18} width={1 - (l ? 0 : 0.06) - (r ? 0 : 0.06)} height={0.64} rx={l || r ? 0 : 0.06} fill="#000" opacity={0.18} transform="translate(0.05 0.07)" />
      <rect x={i + (l ? 0 : 0.06)} y={j + 0.18} width={1.002 - (l ? 0 : 0.06) - (r ? 0 : 0.06)} height={0.64} fill="#6a6f75" />
      <rect x={i + (l ? 0 : 0.06)} y={j + 0.18} width={1.002 - (l ? 0 : 0.06) - (r ? 0 : 0.06)} height={0.3} fill="#7d838a" />
      <line x1={i + (l ? 0 : 0.06)} x2={i + 1 - (r ? 0 : 0.06)} y1={j + 0.48} y2={j + 0.48} stroke="#4c5156" strokeWidth={0.03} />
    </g>)
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!bau[j * w + i].p) continue
    const senk = hat(i, j - 1) || hat(i, j + 1) || !(hat(i - 1, j) || hat(i + 1, j))
    raus.push(<g key={`${i},${j}`} transform={senk ? undefined : `rotate(90 ${i + 0.5} ${j + 0.5})`}>
      <rect x={i + 0.3} y={j + 0.05} width={0.5} height={1} fill="#000" opacity={0.18} />
      <PassBild x={i} y={j} />
    </g>)
    // die Treppe zur Passerelle
    if (bau[j * w + i].z && !bau[j * w + i].u) raus.push(<g key={`t${i},${j}`} opacity={0.95}>{bau[j * w + i].z === 'treppe' ? <TreppeBild x={i} y={j} oben /> : bau[j * w + i].z === 'rampe' ? <RampeBild x={i} y={j} /> : <LiftBild x={i} y={j} />}</g>)
  }
  return <g pointerEvents="none">{raus}</g>
})

/** Häuser der Stadt, vor dem Bahnhof das Bahnhofsgebäude */
const Haeuser = memo(function Haeuser({ plan }: { plan: Plan }) {
  const { w, grund } = plan, raus: ReactElement[] = []
  grund.forEach((g, k) => {
    if (g !== 'haus') return
    const i = k % w, j = Math.floor(k / w)
    const name = HAEUSER[Math.floor(zufall(i, j) * HAEUSER.length)], [bw, bh] = HAUS_MASSE[name]
    // am unteren Rand niedriger, sonst verdecken sie die Zeile darüber
    const breit = 0.96, hoch = Math.min(j === plan.h - 1 ? 1.05 : 1.9, (breit * bh) / bw)
    const b2 = (hoch * bw) / bh
    raus.push(<image key={k} href={gb(name)} x={i + 0.5 - b2 / 2} y={j + 0.98 - hoch} width={b2} height={hoch} preserveAspectRatio="none" />)
  })
  return <g pointerEvents="none">{raus}</g>
})

/** wo die Züge halten: gestrichelte Umrisse mit der Zeit */
function Geister({ plan }: { plan: Plan }) {
  return (
    <g pointerEvents="none">
      {plan.level.zuege.map((z, n) => {
        const j = plan.gleisZeile[z.gleis - 1]
        const ueber = plan.level.zuege.slice(0, n).filter((q) => q.gleis === z.gleis).length
        return (
          <g key={z.id}>
            <rect x={z.x0 + 0.05} y={j + 0.18 + ueber * 0.04} width={z.laenge - 0.1} height={0.64} rx={0.18} fill="#ffffff" fillOpacity={0.22} stroke="#2f2f2f" strokeWidth={0.05} strokeDasharray="0.2 0.12" />
            <path d={z.von === 'W' ? `M${z.x0 + z.laenge - 0.5},${j + 0.5} l-0.3,-0.18 v0.36 Z` : `M${z.x0 + 0.5},${j + 0.5} l0.3,-0.18 v0.36 Z`} fill="#2f2f2f" />
          </g>
        )
      })}
    </g>
  )
}

/** Zusammensetzung eines Zugs: Lok, Wagen, Steuerwagen, je Fahrzeug zwei Felder */
function zugTeile(z: Zug, n: number): string[] {
  const blitz = n % 2 === 0, anz = Math.max(2, Math.round(z.laenge / 2))
  const lok = blitz ? 'lok_blitz' : ['lok_libelle', 'lok_adler', 'lok_steinbock'][n % 3]
  return [lok, ...Array.from({ length: anz - 2 }, () => (blitz ? 'wagen_blitz' : 'wagen_person')), blitz ? 'wagen_blitz_steuer' : 'wagen_steuer']
}

function Zuege({ betrieb, plan }: { betrieb: Betrieb; plan: Plan; nacht: boolean; tick: number }) {
  return (
    <g pointerEvents="none">
      <defs><clipPath id="bb-brett"><rect x={0} y={-1} width={plan.w} height={plan.h + 2} /></clipPath></defs>
      <g clipPath="url(#bb-brett)">
        {plan.level.zuege.map((z, n) => {
          const front = betrieb.zugLage(z)
          if (front === null) return null
          const j = plan.gleisZeile[z.gleis - 1], cy = j + 0.5, teile = zugTeile(z, n), dir = z.von === 'W' ? 1 : -1
          return (
            <g key={z.id}>
              {teile.map((name, q) => {
                const m = ZM[name], url = zugBild(name)
                if (!m || !url) return null
                const L = 1.96, k = L / 470 * 1.0, hoehe = m.h * k * 1.35, mitte = ((m.koerper[0] + m.koerper[1]) / 2) * k * 1.35
                // Mitte des Fahrzeugs q: von der Spitze rückwärts
                const cx = front - dir * (q * 2 + 1)
                // Lok schaut in Fahrtrichtung, der Steuerwagen am Schluss nach hinten
                const spiegel = (q === teile.length - 1 ? -dir : dir) < 0
                return (
                  <g key={q} transform={`translate(${cx} ${cy})${spiegel ? ' scale(-1 1)' : ''}`}>
                    <rect x={-L / 2 + 0.06} y={-hoehe / 2 + 0.06} width={L - 0.08} height={hoehe - 0.04} rx={0.1} fill="#000" opacity={0.2} />
                    <image href={url} x={-L / 2} y={-mitte} width={L} height={hoehe} preserveAspectRatio="none" />
                  </g>
                )
              })}
            </g>
          )
        })}
      </g>
    </g>
  )
}

function Busse({ plan, betrieb }: { plan: Plan; betrieb: Betrieb | null; tick: number }) {
  const felder: number[] = []
  plan.grund.forEach((g, k) => { if (g === 'bus') felder.push(k) })
  if (!felder.length) return null
  const k0 = felder[0], i = k0 % plan.w, j = Math.floor(k0 / plan.w), n = felder.length
  const steht = betrieb ? plan.level.busse.some((b) => betrieb.t >= b.an && betrieb.t < b.ab) : false
  return (
    <g pointerEvents="none">
      {steht && (
        <g transform={`translate(${i + n / 2} ${j + 0.55})`}>
          <rect x={-n / 2 + 0.08} y={-0.26} width={n - 0.1} height={0.6} rx={0.12} fill="#000" opacity={0.2} />
          <rect x={-n / 2 + 0.04} y={-0.32} width={n - 0.08} height={0.6} rx={0.12} fill="#e3a400" stroke="#3a3a3a" strokeWidth={0.04} />
          <rect x={-n / 2 + 0.2} y={-0.28} width={n - 0.5} height={0.1} rx={0.04} fill="#2e3a44" />
          <rect x={-n / 2 + 0.2} y={0.14} width={n - 0.5} height={0.1} rx={0.04} fill="#2e3a44" />
          <rect x={-n / 2 + 0.3} y={-0.12} width={n - 0.7} height={0.2} rx={0.05} fill="#fff" opacity={0.4} />
        </g>
      )}
      <image href={gb('gb_obj_haltestelle_01')} x={i + n - 1.02} y={j - 0.45} width={0.9} height={(0.9 * 269) / 320} />
    </g>
  )
}

/** feines Raster beim Bauen, und wo das Werkzeug darf */
const Raster = memo(function Raster({ plan, bau, werkzeug }: { plan: Plan; bau: Bau[]; werkzeug: Werkzeug }) {
  const { w, h } = plan, raus: ReactElement[] = []
  for (let k = 0; k < w * h; k++) {
    const i = k % w, j = Math.floor(k / w)
    const r = bauenPruefen(plan, bau, k, werkzeug)
    raus.push(<rect key={k} x={i + 0.03} y={j + 0.03} width={0.94} height={0.94} rx={0.08} fill={r === null && werkzeug !== 'abriss' ? '#ffffff' : 'none'} fillOpacity={0.12}
                    stroke="#1a1a1a" strokeOpacity={0.12} strokeWidth={0.02} />)
  }
  return <g pointerEvents="none">{raus}</g>
})

/** Gedränge im Betrieb: je Feld, wie voll es gerade ist */
function Gedraenge({ betrieb }: { betrieb: Betrieb; tick: number }) {
  const { w, h } = betrieb.p, raus: ReactElement[] = []
  for (let k = 0; k < w * h; k++) {
    let x = 0
    for (let e = 0; e < 3; e++) { const b = betrieb.besetzt[k * 3 + e]; if (b) x = Math.max(x, b / betrieb.nz.platz[k * 3 + e]) }
    if (x <= 0.8) continue
    const a = Math.min(0.55, (x - 0.8) * 0.5)
    raus.push(<rect key={k} x={k % w} y={Math.floor(k / w)} width={1} height={1} fill={x > 1.4 ? '#e5322d' : '#f39a1d'} opacity={a} />)
  }
  return <g pointerEvents="none">{raus}</g>
}

/** nach dem Betrieb: wo es eng war (Sekunden über 70 % voll) */
function Hitze({ plan, hitze }: { plan: Plan; hitze: Float32Array }) {
  const raus: ReactElement[] = []
  hitze.forEach((v, k) => {
    if (v < 4) return
    const s = Math.min(1, v / 60)
    raus.push(<rect key={k} x={k % plan.w} y={Math.floor(k / plan.w)} width={1} height={1} fill={s > 0.5 ? '#e5322d' : '#f39a1d'} opacity={0.15 + s * 0.3} />)
  })
  return <g pointerEvents="none">{raus}</g>
}

/** wo ein Fahrgast gezeichnet wird: leicht versetzt, damit Gruppen nicht auf einem Punkt liegen */
export function gastPunkt(id: number, x: number, y: number) {
  return { x: x + (((id * 37) % 11) / 11 - 0.5) * 0.42, y: y + (((id * 53) % 13) / 13 - 0.5) * 0.42 }
}

function Gast({ g, x, y, e, t, schluss, gewaehlt }: { g: Fahrgast; x: number; y: number; e: number; t: number; schluss: boolean; gewaehlt: boolean }) {
  const ziel = ZIEL_FARBE[g.nach.art]
  const { x: cx, y: cy } = gastPunkt(g.id, x, y)
  if (g.status === 'ok') {
    const alt = t - g.seit
    if (alt > 25 || schluss) return null
    return <circle cx={cx} cy={cy} r={0.12 + alt * 0.008} fill="none" stroke={OK_FARBE} strokeWidth={0.06} opacity={1 - alt / 25} />
  }
  if (g.status === 'weg') return <g><circle cx={cx} cy={cy} r={0.14} fill={WEG_FARBE} stroke="#fff" strokeWidth={0.04} /><path d={`M${cx - 0.06},${cy - 0.06} l0.12,0.12 M${cx + 0.06},${cy - 0.06} l-0.12,0.12`} stroke="#fff" strokeWidth={0.035} /></g>
  const unten = Math.max(0, 1 - Math.abs(e - 1)) // Anteil in der Unterführung
  return (
    <g opacity={gewaehlt ? 1 : 1 - 0.55 * unten}>
      {gewaehlt && <circle cx={cx} cy={cy} r={0.3} fill="none" stroke="#a8102e" strokeWidth={0.07} />}
      <circle cx={cx} cy={cy} r={gewaehlt ? 0.17 : 0.13} fill={ziel} stroke="#fff" strokeWidth={0.035} />
      {g.stufenlos && <circle cx={cx} cy={cy} r={0.055} fill="#fff" />}
    </g>
  )
}

function Gaeste({ betrieb, schluss, gewaehlt }: { betrieb: Betrieb; tick: number; schluss: boolean; gewaehlt: number }) {
  const raus: ReactElement[] = []
  let letzt: ReactElement | null = null
  for (const g of betrieb.gaeste) {
    if (g.status === 'neu') continue
    const l = betrieb.lage(g)
    if (!l) continue
    if (g.id !== gewaehlt) raus.push(<Gast key={g.id} g={g} x={l.x} y={l.y} e={l.e} t={betrieb.t} schluss={schluss} gewaehlt={false} />)
    else letzt = <Gast key={g.id} g={g} x={l.x} y={l.y} e={l.e} t={betrieb.t} schluss={false} gewaehlt />
  }
  return <g pointerEvents="none">{raus}{letzt}</g>
}

/** der Weg des gewählten Fahrgasts: gestrichelte Linie, unten blasser; sein Ziel umrandet */
function Auswahl({ plan, a }: { plan: Plan; a: { knoten: number[]; ziel: number[]; farbe: string } }) {
  const pt = (k: number) => { const f = Math.floor(k / 3); return [(f % plan.w) + 0.5, Math.floor(f / plan.w) + 0.5] }
  const d = a.knoten.map((k, n) => { const [x, y] = pt(k); return `${n ? 'L' : 'M'}${x},${y}` }).join(' ')
  return (
    <g pointerEvents="none">
      {a.ziel.map((k) => <rect key={k} x={(k % plan.w) + 0.06} y={Math.floor(k / plan.w) + 0.06} width={0.88} height={0.88} rx={0.1} fill={a.farbe} fillOpacity={0.18} stroke={a.farbe} strokeWidth={0.06} />)}
      {a.knoten.length > 1 && <>
        <path d={d} fill="none" stroke="#fff" strokeWidth={0.16} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
        <path d={d} fill="none" stroke="#a8102e" strokeWidth={0.08} strokeDasharray="0.18 0.1" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </g>
  )
}

/** Regen über dem Brett (Level mit Regen): schräge Striche, die im Betrieb fallen (gezeichnet, gewählt) */
function Regen({ plan, t }: { plan: Plan; t: number }) {
  const n = Math.round(plan.w * plan.h * 0.9), raus: ReactElement[] = []
  for (let k = 0; k < n; k++) {
    const x0 = zufall(k, 1) * (plan.w + 1) - 0.5, y0 = zufall(k, 2) * (plan.h + OBEN) - OBEN
    const v = 0.8 + zufall(k, 3) * 0.6, y = ((y0 + OBEN + t * v * 0.6) % (plan.h + OBEN)) - OBEN, x = x0 - ((t * v * 0.15) % 1)
    raus.push(<line key={k} x1={x} y1={y} x2={x - 0.08} y2={y + 0.3} />)
  }
  return (
    <g pointerEvents="none">
      <clipPath id="bb-regen"><rect x={0} y={-0.4} width={plan.w} height={plan.h + 0.4} /></clipPath>
      <g clipPath="url(#bb-regen)" stroke="#9cc4e8" strokeWidth={0.025} strokeLinecap="round" opacity={0.7}>{raus}</g>
    </g>
  )
}

// ---------- Nacht ----------

const NachtLicht = memo(function NachtLicht({ plan, bau }: { plan: Plan; bau: Bau[] }) {
  const { w, h } = plan, licht: ReactElement[] = []
  for (let k = 0; k < w * h; k++) {
    const i = k % w, j = Math.floor(k / w), b = bau[k], g = plan.grund[k]
    if (b.b === 'perron' && (i + j) % 2 === 0) licht.push(<circle key={`p${k}`} cx={i + 0.5} cy={j + 0.5} r={1} fill="url(#bb-n-kalt)" opacity={0.6} />)
    if (b.b === 'weg' && (i + j) % 3 === 0) licht.push(<circle key={`w${k}`} cx={i + 0.5} cy={j + 0.5} r={0.7} fill="url(#bb-n-orange)" opacity={0.5} />)
    if (b.z) licht.push(<circle key={`z${k}`} cx={i + 0.5} cy={j + 0.5} r={0.6} fill="url(#bb-n-warm)" opacity={0.7} />)
    if (b.m === 'kiosk') licht.push(<circle key={`k${k}`} cx={i + 0.5} cy={j + 0.55} r={0.9} fill="url(#bb-n-warm)" opacity={0.9} />)
    if (b.m === 'automat') licht.push(<circle key={`a${k}`} cx={i + 0.5} cy={j + 0.35} r={0.4} fill="url(#bb-n-blau)" opacity={0.9} />)
    if (b.m === 'velo') licht.push(<circle key={`v${k}`} cx={i + 0.5} cy={j + 0.3} r={0.5} fill="url(#bb-n-kalt)" opacity={0.6} />)
    if (b.p) licht.push(<circle key={`pa${k}`} cx={i + 0.5} cy={j + 0.5} r={0.45} fill="url(#bb-n-kalt)" opacity={0.6} />)
    if (g === 'bus' || g === 'stadt') licht.push(<circle key={`b${k}`} cx={i + 0.5} cy={j + 0.4} r={0.8} fill="url(#bb-n-orange)" opacity={0.6} />)
    if (g === 'haus') licht.push(<ellipse key={`h${k}`} cx={i + 0.5} cy={j + 0.1} rx={0.45} ry={0.7} fill="url(#bb-n-warm)" opacity={zufall(i, j, 3) * 0.6 + 0.25} />)
  }
  return (
    <g pointerEvents="none">
      <defs>
        {([['warm', '#ffcf7a'], ['orange', '#ffb04a'], ['kalt', '#dfeaff'], ['blau', '#9cc8ff'], ['rot', '#ff3b30'], ['hell', '#fff6d8']] as const).map(([n, c]) => (
          <radialGradient key={n} id={`bb-n-${n}`}>
            <stop offset="0" stopColor={c} stopOpacity={0.95} />
            <stop offset="0.35" stopColor={c} stopOpacity={0.45} />
            <stop offset="1" stopColor={c} stopOpacity={0} />
          </radialGradient>
        ))}
        <linearGradient id="bb-n-kegel" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff3cf" stopOpacity={0.6} />
          <stop offset="1" stopColor="#fff3cf" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={-RAND} y={-OBEN} width={w + 2 * RAND} height={h + OBEN + RAND} fill="#081329" opacity={0.6} />
      {licht}
    </g>
  )
})

function ZugLicht({ betrieb, plan }: { betrieb: Betrieb; plan: Plan; tick: number }) {
  return (
    <g pointerEvents="none" clipPath="url(#bb-brett)">
      {plan.level.zuege.map((z) => {
        const front = betrieb.zugLage(z)
        if (front === null) return null
        const j = plan.gleisZeile[z.gleis - 1], cy = j + 0.5, dir = z.von === 'W' ? 1 : -1, hinten = front - dir * z.laenge
        return (
          <g key={z.id}>
            <line x1={Math.min(front, hinten) + 0.2} x2={Math.max(front, hinten) - 0.2} y1={cy - 0.13} y2={cy - 0.13} stroke="#ffd98a" strokeWidth={0.05} strokeDasharray="0.14 0.08" opacity={0.85} />
            <line x1={Math.min(front, hinten) + 0.2} x2={Math.max(front, hinten) - 0.2} y1={cy + 0.13} y2={cy + 0.13} stroke="#ffd98a" strokeWidth={0.05} strokeDasharray="0.14 0.08" opacity={0.85} />
            <g transform={`translate(${front} ${cy}) scale(${dir} 1)`}>
              <path d="M0,-0.1 Q1,-0.5 2.2,-0.8 L2.2,0.8 Q1,0.5 0,0.1 Z" fill="url(#bb-n-kegel)" />
              {[-0.12, 0.12].map((y) => <circle key={y} cx={0} cy={y} r={0.12} fill="url(#bb-n-hell)" />)}
            </g>
            {[-0.12, 0.12].map((y) => <circle key={y} cx={hinten} cy={cy + y} r={0.12} fill="url(#bb-n-rot)" />)}
          </g>
        )
      })}
    </g>
  )
}

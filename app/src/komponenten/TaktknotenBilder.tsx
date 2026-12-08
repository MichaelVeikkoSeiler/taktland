/**
 * Zeichnungen für Taktknoten (komponenten/Taktknoten.tsx): die erfundene Karte mit den Taktuhren an den Orten und die grosse Taktuhr eines Orts.
 * Alles selbst gezeichnet, Farben gewählt.
 */
import { useId, useRef, useState } from 'react'
import {
  type Anschluss, type Bewertung, type Ereignis, type Kante, type Level, type Stand, type ZugLage,
  abfahrtFuer, kantenzeit, kreuzungsstellen, mod,
} from '../taktknoten'

export const OK = { hell: '#00873d', nacht: '#4cd48a' }
export const VERPASST = { hell: '#a8102e', nacht: '#ff5f7a' }

export const minute = (m: number) => `:${String(mod(Math.round(m), 60)).padStart(2, '0')}`

/** Winkel einer Minute auf dem Zifferblatt, 0 oben, im Uhrzeigersinn */
function punkt(cx: number, cy: number, r: number, m: number): [number, number] {
  const w = (m / 60) * 2 * Math.PI
  return [cx + r * Math.sin(w), cy - r * Math.cos(w)]
}
/** ein Pfeil von (x1, y1) nach (x2, y2): Ankünfte zeigen zur Mitte der Uhr, Abfahrten nach aussen (seit 2026-12-07, Michael: «Bitte aus den Ankunft
 *  und Abfahrtslinien Pfeile machen»; Grösse der Spitze gewählt) */
function Pfeil({ x1, y1, x2, y2, farbe, breite, kopf }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breite: number; kopf: number }) {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / l, uy = (y2 - y1) / l
  const bx = x2 - ux * kopf, by = y2 - uy * kopf, qx = -uy * kopf * 0.62, qy = ux * kopf * 0.62
  return <>
    <line x1={x1} y1={y1} x2={bx + ux * 0.5} y2={by + uy * 0.5} stroke={farbe} strokeWidth={breite} strokeLinecap="round" />
    <path d={`M ${x2} ${y2} L ${bx + qx} ${by + qy} L ${bx - qx} ${by - qy} Z`} fill={farbe} stroke={farbe} strokeWidth={breite * 0.35} strokeLinejoin="round" />
  </>
}
function bogen(cx: number, cy: number, r: number, von: number, dauer: number): string {
  const [x1, y1] = punkt(cx, cy, r, von)
  const [x2, y2] = punkt(cx, cy, r, von + Math.max(0.01, dauer))
  return `M ${x1} ${y1} A ${r} ${r} 0 ${dauer > 30 ? 1 : 0} 1 ${x2} ${y2}`
}

/** die Minuten eines Ereignisses in der Stunde (im Halbstundentakt zweimal) */
function minutenVon(e: Ereignis, takt: number): number[] {
  return takt === 30 ? [e.min % 30, (e.min % 30) + 30] : [e.min]
}

interface KarteProps {
  level: Level; stand: Stand; bew: Bewertung; ereignisse: Ereignis[]; dunkel: boolean
  gewaehlt: string; waehlen: (k: string) => void
  zuege: ZugLage[] | null; tau: number | null
}

/** Status eines Orts: alle Anschlüsse da, einer fehlt, keine */
function ortStatus(a: Anschluss[], k: string): 'ok' | 'fehlt' | 'keiner' {
  const l = a.filter((x) => x.knoten === k)
  if (!l.length) return 'keiner'
  return l.every((x) => x.ok) ? 'ok' : 'fehlt'
}

export function TaktKarte({ level, stand, bew, ereignisse, dunkel, gewaehlt, waehlen, zuege, tau }: KarteProps) {
  const id = useId().replace(/:/g, '')
  const ort = new Map(level.knoten.map((k) => [k.id, k]))
  const linie = new Map(level.linien.map((l) => [l.id, l]))
  const farbe = (l: string) => (dunkel ? linie.get(l)!.farbeNacht : linie.get(l)!.farbe)
  const ok = dunkel ? OK.nacht : OK.hell, rot = dunkel ? VERPASST.nacht : VERPASST.hell
  const grund = dunkel ? '#161a20' : '#eef1e9'
  const text = dunkel ? '#e8e8e8' : '#212121'
  const leise = dunkel ? '#a8a8a8' : '#686868'
  const R = 23

  /** welche Linie fährt über die Kante (in den Levels jede Kante genau eine) */
  const linieDer = (k: Kante) => level.linien.find((l) => l.weg.some((w, i) => i > 0 && ((l.weg[i - 1] === k.a && w === k.b) || (l.weg[i - 1] === k.b && w === k.a))))

  return (
    <svg viewBox="0 0 400 270" className="block h-auto w-full touch-manipulation select-none" role="img"
         aria-label={`Karte von ${level.titel}: ${level.knoten.map((k) => k.name).join(', ')}`}>
      <defs>
        <filter id={`${id}-glanz`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect x="0" y="0" width="400" height="270" rx="10" fill={grund} />
      {/* ein paar Hügel und ein See, nur zur Stimmung */}
      <g opacity={dunkel ? 0.35 : 0.55}>
        <ellipse cx="365" cy="20" rx="70" ry="28" fill={dunkel ? '#22303a' : '#cfe3f1'} />
        <path d="M0 270 Q 60 240 120 262 T 230 270 Z" fill={dunkel ? '#1d2a22' : '#d8e7c8'} />
        <path d="M250 0 Q 300 22 340 0 Z" fill={dunkel ? '#1d2a22' : '#d8e7c8'} />
      </g>

      {/* Strecken: Doppelspur zwei feine Linien, einspurig eine dicke; darauf die Fahrzeit */}
      {level.kanten.map((k) => {
        const a = ort.get(k.a)!, b = ort.get(k.b)!
        const l = linieDer(k)
        const f = l ? farbe(l.id) : leise
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
        const nx = -dy / len, ny = dx / len
        const t = kantenzeit(level, stand, k)
        const mx = (a.x + b.x) / 2 + nx * 13, my = (a.y + b.y) / 2 + ny * 13
        const beschriftung = t !== k.min ? `${t} Min.` : `${k.min} Min.`
        return (
          <g key={k.id}>
            {k.einspurig
              ? <>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={f} strokeWidth="4.5" strokeLinecap="round" />
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={grund} strokeWidth="1.2" strokeDasharray="2 6" />
                </>
              : [-2.6, 2.6].map((o) => (
                  <line key={o} x1={a.x + nx * o} y1={a.y + ny * o} x2={b.x + nx * o} y2={b.y + ny * o} stroke={f} strokeWidth="2.6" strokeLinecap="round" />
                ))}
            {kreuzungsstellen(level, stand, k).map((s) => {
              const x = a.x + dx * s.bei, y = a.y + dy * s.bei
              const w = (Math.atan2(dy, dx) * 180) / Math.PI
              return (
                <g key={s.name} transform={`translate(${x} ${y}) rotate(${w})`}>
                  <path d="M -11 0 Q 0 -9 11 0 Q 0 9 -11 0 Z" fill={grund} stroke={f} strokeWidth="2.4" />
                </g>
              )
            })}
            {level.massnahmen.filter((m) => m.art === 'kreuzung' && m.kante === k.id && !stand.gebaut.includes(m.id)).map((m) => {
              if (m.art !== 'kreuzung') return null
              const x = a.x + dx * m.bei, y = a.y + dy * m.bei
              const w = (Math.atan2(dy, dx) * 180) / Math.PI
              return (
                <g key={m.id} transform={`translate(${x} ${y}) rotate(${w})`} opacity="0.75">
                  <path d="M -11 0 Q 0 -9 11 0 Q 0 9 -11 0 Z" fill="none" stroke={leise} strokeWidth="1.2" strokeDasharray="2.5 2" />
                </g>
              )
            })}
            <g transform={`translate(${mx} ${my})`}>
              <rect x="-21" y="-8" width="42" height="16" rx="8" fill={dunkel ? '#2a2f36' : '#ffffff'} opacity="0.92" />
              <text textAnchor="middle" dy="4" fontSize="10" fontWeight={t !== k.min ? 700 : 500} fill={t !== k.min ? ok : text}>{beschriftung}</text>
            </g>
          </g>
        )
      })}

      {/* Begegnungen auf einspurigen Strecken: an einer Kreuzungsstelle ein grüner Punkt, sonst ein rotes Kreuz */}
      {bew.kreuzungen.map((kr, i) => {
        const k = level.kanten.find((x) => x.id === kr.kante)!
        const a = ort.get(k.a)!, b = ort.get(k.b)!
        const x = a.x + (b.x - a.x) * kr.bei, y = a.y + (b.y - a.y) * kr.bei
        return kr.ok
          ? <circle key={i} cx={x} cy={y} r="3.5" fill={ok} />
          : (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="11" fill={rot} opacity="0.18" />
              <path d="M -6 -6 L 6 6 M 6 -6 L -6 6" stroke={rot} strokeWidth="3" strokeLinecap="round" />
              <text y="-13" textAnchor="middle" fontSize="10" fontWeight="700" fill={rot}>{minute(kr.tau)}</text>
            </g>
          )
      })}

      {/* Orte mit Taktuhr */}
      {level.knoten.map((k) => {
        const st = ortStatus(bew.anschluesse, k.id)
        const ring = st === 'ok' ? ok : st === 'fehlt' ? rot : (dunkel ? '#5a5a5a' : '#a8a8a8')
        const ev = ereignisse.filter((e) => e.knoten === k.id)
        const bei = k.name_bei ?? (k.y < 215 ? 'unten' : 'oben')
        const [nx, ny, anker]: [number, number, 'middle' | 'start' | 'end'] = bei === 'unten' ? [k.x, k.y + R + 16, 'middle'] : bei === 'oben' ? [k.x, k.y - R - 9, 'middle']
          : bei === 'links' ? [k.x - R - 6, k.y + 4, 'end'] : bei === 'rechts' ? [k.x + R + 6, k.y + 4, 'start'] : [k.x - R + 2, k.y - R - 4, 'end']
        const sel = gewaehlt === k.id
        return (
          <g key={k.id} role="button" tabIndex={0} aria-pressed={sel} aria-label={`${k.name} wählen`}
             onClick={() => waehlen(k.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehlen(k.id) } }}
             className="cursor-pointer outline-none">
            <circle cx={k.x} cy={k.y} r={R + 10} fill="transparent" />
            {sel && <circle cx={k.x} cy={k.y} r={R + 6} fill="none" stroke={dunkel ? '#ffffff' : '#212121'} strokeWidth="1.5" strokeDasharray="3 3" />}
            <circle cx={k.x} cy={k.y} r={R} fill={dunkel ? '#1f242b' : '#ffffff'} stroke={ring} strokeWidth={st === 'keiner' ? 1.5 : 3}
                    filter={dunkel && st === 'ok' ? `url(#${id}-glanz)` : undefined} />
            {[0, 15, 30, 45].map((m) => {
              const [x1, y1] = punkt(k.x, k.y, R - 2, m), [x2, y2] = punkt(k.x, k.y, R - 5, m)
              return <line key={m} x1={x1} y1={y1} x2={x2} y2={y2} stroke={leise} strokeWidth="1" />
            })}
            {ev.flatMap((e, i) => minutenVon(e, linie.get(e.linie)!.takt).map((m) => {
              // beide ausserhalb des Rings (seit 2026-12-08, Michael: «die Pfeile Einfahrt und Ausfahrt müssen Pfeile ausserhalb des Kreises sein»):
              // Ankunft von aussen zum Ring hin, Abfahrt vom Ring nach aussen
              const nah = ev.some((f) => f.art !== e.art && minutenVon(f, linie.get(f.linie)!.takt).some((t) => Math.abs(mod(t - m + 30, 60) - 30) < 2))
              const mm = nah ? m + (e.art === 'an' ? -1.6 : 1.6) : m
              const [x1, y1] = punkt(k.x, k.y, e.art === 'an' ? R + 13 : R + 1, mm)
              const [x2, y2] = punkt(k.x, k.y, e.art === 'an' ? R + 1 : R + 13, mm)
              return <Pfeil key={`${i}-${m}`} x1={x1} y1={y1} x2={x2} y2={y2} farbe={farbe(e.linie)} breite={2.4} kopf={5} />
            }))}
            <circle cx={k.x} cy={k.y} r="1.6" fill={leise} />
            <text x={nx} y={ny} textAnchor={anker} fontSize="13" fontWeight="700" fill={text}
                  paintOrder="stroke" stroke={grund} strokeWidth="3" strokeLinejoin="round">{k.name}</text>
          </g>
        )
      })}

      {/* Züge beim Abspielen */}
      {zuege?.map((z, i) => (
        <circle key={i} cx={z.x} cy={z.y} r={z.steht ? 5 : 6} fill={farbe(z.linie)} stroke={dunkel ? '#fff8d8' : '#ffffff'} strokeWidth="2"
                filter={dunkel ? `url(#${id}-glanz)` : undefined} />
      ))}
      {tau !== null && (
        <g transform="translate(14 14)">
          <rect width="64" height="26" rx="6" fill={dunkel ? '#2a2f36' : '#ffffff'} opacity="0.95" />
          <text x="32" y="18" textAnchor="middle" fontSize="15" fontWeight="700" fill={text} style={{ fontVariantNumeric: 'tabular-nums' }}>{minute(Math.floor(tau))}</text>
        </g>
      )}
    </svg>
  )
}

/** Minutenzahlen auf einem Ring so verteilen, dass sie sich nicht überdecken: gleiche Zahl nur einmal, zu nahe Zahlen abwechselnd weiter innen
 *  oder aussen (Abstand in Minuten gewählt) */
function zahlenVerteilen<T extends { m: number }>(l: T[]): Array<T & { stufe: number }> {
  const sortiert = [...l].sort((a, b) => a.m - b.m)
  const res: Array<T & { stufe: number }> = []
  for (const x of sortiert) {
    if (res.some((r) => r.m === x.m)) continue
    const nah = res.filter((r) => Math.abs(mod(r.m - x.m + 30, 60) - 30) < 4)
    let stufe = 0
    while (nah.some((r) => r.stufe === stufe)) stufe++
    res.push({ ...x, stufe: Math.min(stufe, 2) })
  }
  return res
}

/**
 * die grosse Taktuhr eines Orts mit allen Ankünften (innen) und Abfahrten (aussen) und den Umsteigezeiten als Bogen; ziehen: ein Strich lässt sich
 * mit Finger oder Maus um die Uhr ziehen, das verstellt die Abfahrt seiner Linie
 */
export function GrosseUhr({ level, ereignisse, anschluesse, knoten, dunkel, ziehen, klein = false }: {
  level: Level; ereignisse: Ereignis[]; anschluesse: Anschluss[]; knoten: string; dunkel: boolean
  ziehen?: (linie: string, abfahrt: number) => void; klein?: boolean
}) {
  const C = 120, R = 92
  const svgRef = useRef<SVGSVGElement>(null)
  const zug = useRef<Pick<Ereignis, 'linie' | 'vz' | 'versatz'> | null>(null)
  const [aktiv, setAktiv] = useState<string | null>(null)
  const linie = new Map(level.linien.map((l) => [l.id, l]))
  const farbe = (l: string) => (dunkel ? linie.get(l)!.farbeNacht : linie.get(l)!.farbe)
  const ok = dunkel ? OK.nacht : OK.hell, rot = dunkel ? VERPASST.nacht : VERPASST.hell
  const text = dunkel ? '#e8e8e8' : '#212121', leise = '#8d8d8d'
  const ev = ereignisse.filter((e) => e.knoten === knoten)
  const an = anschluesse.filter((a) => a.knoten === knoten)
  const name = level.knoten.find((k) => k.id === knoten)?.name ?? ''
  const striche = ev.flatMap((e) => minutenVon(e, linie.get(e.linie)!.takt).map((m) => ({ e, m })))
  // die Minuten von Ankünften und Abfahrten innen am Ring, gemeinsam verteilt (die Pfeile liegen seit 2026-12-08 aussen)
  const zahlen = zahlenVerteilen(striche)
  const nahAnkunft = (m: number) => striche.some((s) => Math.abs(mod(s.m - m + 30, 60) - 30) < 4)

  const minuteBei = (x: number, y: number) => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return null
    const p = new DOMPoint(x, y).matrixTransform(ctm.inverse())
    return mod(Math.round((Math.atan2(p.x - C, -(p.y - C)) / (2 * Math.PI)) * 60), 60)
  }
  const bewegen = (ev2: React.PointerEvent) => {
    if (!zug.current || !ziehen) return
    const m = minuteBei(ev2.clientX, ev2.clientY)
    if (m !== null) ziehen(zug.current.linie, abfahrtFuer(zug.current, m))
  }

  return (
    <svg ref={svgRef} viewBox="-14 -14 268 268" className={`mx-auto block h-auto w-full ${klein ? '' : 'max-w-[320px]'} select-none`} role="img"
         aria-label={`Taktuhr von ${name}`}
         onPointerMove={bewegen}
         onPointerUp={() => { zug.current = null; setAktiv(null) }} onPointerCancel={() => { zug.current = null; setAktiv(null) }}>
      <circle cx={C} cy={C} r={R + 30} fill={dunkel ? '#1b1f25' : '#f6f6f6'} />
      <circle cx={C} cy={C} r={R} fill={dunkel ? '#22272e' : '#ffffff'} stroke={dunkel ? '#5a5a5a' : '#bdbdbd'} strokeWidth="1.5" />
      {Array.from({ length: 60 }, (_, m) => {
        const lang = m % 5 === 0
        const [x1, y1] = punkt(C, C, R - 1, m), [x2, y2] = punkt(C, C, R - (lang ? 7 : 3.5), m)
        return <line key={m} x1={x1} y1={y1} x2={x2} y2={y2} stroke={leise} strokeWidth={lang ? 1.4 : 0.7} />
      })}
      {[0, 15, 30, 45].filter((m) => !nahAnkunft(m)).map((m) => {
        const [x, y] = punkt(C, C, R - 17, m)
        return <text key={m} x={x} y={y + 4} textAnchor="middle" fontSize="11" fill={leise}>{String(m).padStart(2, '0')}</text>
      })}
      {/* Umsteigezeiten als Bogen: grün erreicht, rot gestrichelt verpasst */}
      {an.map((a, i) => {
        const r = 52 - i * 6
        if (r < 16) return null
        const p = Math.min(linie.get(a.an.linie)!.takt, linie.get(a.ab.linie)!.takt)
        const starts = p === 30 ? [a.anMin % 30, (a.anMin % 30) + 30] : [a.anMin]
        return starts.map((s) => (
          <path key={`${i}-${s}`} d={bogen(C, C, r, s, a.warte)} fill="none" stroke={a.ok ? ok : rot} strokeWidth={a.ok ? 3.5 : 1.8}
                strokeDasharray={a.ok ? undefined : '3 3'} strokeLinecap="round" opacity={a.ok ? 1 : 0.8} />
        ))
      })}
      {striche.map(({ e, m }, i) => {
        const innen = e.art === 'an'
        // beide ausserhalb des Rings wie auf der Karte (seit 2026-12-08, Michael: «Ja grosse Uhr auch umstellen»): Ankunft von aussen zum Ring,
        // Abfahrt vom Ring nach aussen; der Griffpunkt aussen am Pfeil
        // fallen Ankunft und Abfahrt fast zusammen, rücken beide Pfeile leicht auseinander (gewählt)
        const nah = striche.some((t) => t.e.art !== e.art && Math.abs(mod(t.m - m + 30, 60) - 30) < 1.5)
        const mm = nah ? m + (innen ? -0.9 : 0.9) : m
        const [x1, y1] = punkt(C, C, innen ? R + 24 : R + 2, mm)
        const [x2, y2] = punkt(C, C, innen ? R + 2 : R + 24, mm)
        const greifbar = !!ziehen
        const [gx, gy] = innen ? [x1, y1] : [x2, y2]
        return (
          <g key={i}>
            <Pfeil x1={x1} y1={y1} x2={x2} y2={y2} farbe={farbe(e.linie)} breite={aktiv === e.linie ? 5.5 : 4} kopf={9} />
            <circle cx={gx} cy={gy} r={greifbar ? 4.5 : 3} fill={farbe(e.linie)} stroke={greifbar ? (dunkel ? '#22272e' : '#ffffff') : 'none'} strokeWidth="1.5" />
            {greifbar && (
              <circle cx={gx} cy={gy} r="15" fill="transparent" style={{ touchAction: 'none', cursor: 'grab' }}
                      onPointerDown={(p) => {
                        p.preventDefault()
                        zug.current = { linie: e.linie, vz: e.vz, versatz: e.versatz }
                        setAktiv(e.linie)
                        svgRef.current?.setPointerCapture(p.pointerId)
                      }}>
                <title>{`${linie.get(e.linie)!.name}: ziehen verstellt die Abfahrt`}</title>
              </circle>
            )}
          </g>
        )
      })}
      {zahlen.map((z) => ({ ...z, r: R - 17 - z.stufe * 11 })).map((z, i) => {
        const [tx, ty] = punkt(C, C, z.r, z.m)
        return (
          <text key={`z${i}`} x={tx} y={ty + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={farbe(z.e.linie)} pointerEvents="none"
                paintOrder="stroke" stroke={dunkel ? '#1b1f25' : '#f6f6f6'} strokeWidth="2.5">{String(z.m).padStart(2, '0')}</text>
        )
      })}
      <circle cx={C} cy={C} r="2.5" fill={text} />
    </svg>
  )
}

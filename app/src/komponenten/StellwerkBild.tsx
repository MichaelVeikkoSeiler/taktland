/**
 * Das Gleisbild von «Stellwerk» (src/stellwerk.ts): dunkler Grund, Gleise als helle Linien, eine gestellte Fahrstrasse gelb, ein besetztes Gleis rot,
 * Signale rot oder grün, die Züge als Balken auf dem Gleis. Gestaltung gewählt, kein Abbild eines bestimmten Stellwerks.
 * Nachts (Dunkelmodus der App) leuchten Signale, Fahrstrassen und Züge mit einem weichen Schein.
 */
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { besetzt, type Dir, gesperrt, istGueter, minSek, reserviert, type Spiel, type Zug, zugPunkte, zugVor } from '../stellwerk'

/** Farben des Gleisbilds (gewählt) */
const SW = {
  grund: '#10161d', grundNacht: '#070a0e', frei: '#8e98a3', gelb: '#f4c430', rot: '#ef4637', gruen: '#38d26a', perron: '#3a434d',
  text: '#c3cad2', leise: '#77818c', gesperrt: '#ff8a3d', reise: '#f2f2f2', gueter: '#c08a4a', karmin: '#d63a55', wahl: '#ffffff',
}

export interface Tippbar { id: string; x: number; y: number }

/** wo die Lampe eines Signals sitzt: rechts vom Gleis in Fahrtrichtung (im Bild unter dem Gleis nach rechts, darüber nach links) */
function lampe(x: number, y: number, d: Dir) { return { x: x - d * 0.42, y: y + d * 0.5 } }

export function StellwerkBild({ s, wahl, ziele, nacht, onTipp }: {
  s: Spiel
  /** gewähltes Startsignal */
  wahl: string | null
  /** gültige Ziele zum gewählten Start */
  ziele: Set<string>
  nacht: boolean
  onTipp: (id: string | null) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const huelle = useRef<HTMLDivElement>(null)
  const [breitePx, setBreitePx] = useState(1000)
  useEffect(() => {
    const el = huelle.current
    if (!el) return
    const ro = new ResizeObserver(() => setBreitePx(el.clientWidth || 1000))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const { netz, lv } = s
  // auf schmalen Bildschirmen das Gleisbild waagrecht stauchen und senkrecht strecken, damit Schrift und Signale gross genug bleiben (mindestens
  // etwa 20 Bildpunkte je Einheit; gewählt)
  const maxX = Math.max(...lv.knoten.map((k) => k.x))
  const cx = Math.max(0.45, Math.min(1, (breitePx / 20 - 6) / maxX)), cy = cx < 1 ? 1.6 : 1
  const knoten = lv.knoten.map((k) => ({ ...k, x: k.x * cx, y: k.y * cy }))
  const kn = new Map(knoten.map((k) => [k.id, k]))
  const zp = (z: Zug) => zugPunkte(z).map((q) => ({ x: q.x * cx, y: q.y * cy }))
  const xs = knoten.map((k) => k.x), ys = knoten.map((k) => k.y)
  const x0 = Math.min(...xs) - 3.4, x1 = Math.max(...xs) + 3.4, y0 = Math.min(...ys) - 1.1, y1 = Math.max(...ys) + 1.5
  const bel = besetzt(s), res = reserviert(s), sp = gesperrt(s)
  const startMitStrasse = new Map(s.gestellt.map((g) => [g.fs.start, g]))

  // was sich antippen lässt
  const tippbar: Tippbar[] = []
  for (const sig of netz.signale.values()) {
    const k = kn.get(sig.knoten)!, l = lampe(k.x, k.y, sig.dir)
    tippbar.push({ id: sig.id, x: l.x, y: l.y }, { id: sig.id, x: k.x, y: k.y })
  }
  for (const k of knoten) {
    if (k.aus) tippbar.push({ id: `aus:${k.id}`, x: k.x + k.aus * 0.6, y: k.y })
    if (k.prellbock) tippbar.push({ id: `pb:${k.id}`, x: k.x + 0.3, y: k.y })
  }
  // wartende Züge vor der Einfahrt: der Zug selbst wählt sein Einfahrsignal
  const warteSchilder: { x: number; y: number; d: Dir; signal: string; text: string; mehr: number; warte: number }[] = []
  for (const k of knoten) {
    if (!k.ein) continue
    const sig = `${k.id}${k.ein > 0 ? '>' : '<'}`
    const wartend = s.zuege.filter((z) => z.status === 'wartet' && !z.imBild && z.naechstes === sig)
    if (!wartend.length) continue
    const erster = zugVor(s, sig) ?? wartend[0]
    const x = k.x - k.ein * 2.05
    warteSchilder.push({ x, y: k.y, d: k.ein, signal: sig, text: erster.plan.name, mehr: wartend.length - 1, warte: erster.warteJetzt })
    tippbar.push({ id: sig, x, y: k.y })
  }
  // Züge im Bild: ein Tipp auf den Zug wählt das Signal vor ihm
  for (const z of s.zuege) {
    if (!z.imBild || z.status === 'fertig' || !netz.signale.has(z.naechstes)) continue
    const p = zp(z), m = p[Math.floor(p.length / 2)]
    tippbar.push({ id: z.naechstes, x: m.x, y: m.y })
  }

  const tippen = (e: PointerEvent<SVGSVGElement>) => {
    const el = svg.current
    if (!el) return
    const m = el.getScreenCTM()
    if (!m) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    let best: Tippbar | null = null, bd = Infinity
    for (const t of tippbar) {
      // gültige Ziele gehen vor
      const d = Math.hypot(t.x - pt.x, t.y - pt.y) - (ziele.has(t.id) ? 0.5 : 0)
      if (d < bd) { bd = d; best = t }
    }
    onTipp(best && bd < 1.5 ? best.id : null)
  }

  const farbe = (kante: string) => {
    if (bel.has(kante)) return SW.rot
    if (res.has(`k:${kante}`)) return SW.gelb
    return SW.frei
  }
  const leuchten = nacht ? 'url(#sw-schein)' : undefined

  return (
    <div ref={huelle}>
    <svg ref={svg} data-cx={cx} data-cy={cy} viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="block w-full touch-manipulation select-none" role="img"
         aria-label={`Gleisbild ${lv.name}`} onPointerDown={tippen} style={{ cursor: 'pointer' }}>
      <defs>
        <filter id="sw-schein" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="0.12" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="sw-bild"><rect x={Math.min(...xs) - 0.15} y={y0} width={Math.max(...xs) - Math.min(...xs) + 0.3} height={y1 - y0} /></clipPath>
      </defs>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={nacht ? SW.grundNacht : SW.grund} />

      {/* Perrons und Gleisnummern */}
      {lv.kanten.filter((e) => e.gleis).map((e) => {
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        const xa = Math.min(a.x, b.x), xb = Math.max(a.x, b.x)
        return (
          <g key={`p${e.id}`}>
            {e.perron && <rect x={xa + 1} y={a.y + 0.2} width={xb - xa - 2} height={0.26} rx={0.05} fill={SW.perron} />}
            <text x={(xa + xb) / 2} y={a.y - 0.28} fontSize={0.55} fill={SW.leise} textAnchor="middle" fontWeight={700}>{e.gleis}</text>
          </g>
        )
      })}

      {/* Strecken am Rand */}
      {knoten.filter((k) => k.name).map((k) => {
        const links = k.x <= Math.min(...xs)
        return <text key={`n${k.id}`} x={links ? x0 + 0.25 : x1 - 0.25} y={k.y + 1.3} fontSize={0.48} fill={SW.leise} textAnchor={links ? 'start' : 'end'}>{k.name}</text>
      })}

      {/* Gleise: frei, dann gestellt, dann besetzt */}
      {[0, 1, 2].map((stufe) => lv.kanten.map((e) => {
        const f = farbe(e.id)
        const st = f === SW.rot ? 2 : f === SW.gelb ? 1 : 0
        if (st !== stufe) return null
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        return <line key={`${stufe}${e.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={f} strokeWidth={st ? 0.2 : 0.14} strokeLinecap="round"
                     filter={st ? leuchten : undefined} />
      }))}
      {/* Gleis über den Rand hinaus */}
      {knoten.filter((k) => k.ein || k.aus).map((k) => {
        const d = k.x <= Math.min(...xs) ? -1 : 1
        return <line key={`r${k.id}`} x1={k.x} y1={k.y} x2={k.x + d * 0.5} y2={k.y} stroke={SW.frei} strokeWidth={0.14} strokeDasharray="0.12 0.1" />
      })}
      {/* Weichen: ein Punkt, wo sich Gleise teilen */}
      {knoten.filter((k) => lv.kanten.filter((e) => e.a === k.id || e.b === k.id).length > 2).map((k) => (
        <circle key={`w${k.id}`} cx={k.x} cy={k.y} r={0.13} fill={res.has(`n:${k.id}`) ? SW.gelb : SW.frei} />
      ))}
      {/* gesperrt */}
      {lv.kanten.filter((e) => sp.has(`k:${e.id}`)).map((e) => {
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        const n = Math.max(1, Math.round(Math.abs(b.x - a.x) / 1.6))
        return (
          <g key={`s${e.id}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={SW.gesperrt} strokeWidth={0.12} strokeDasharray="0.3 0.25" />
            {Array.from({ length: n }, (_, i) => {
              const f = (i + 0.5) / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f
              return <path key={i} d={`M${x - 0.18} ${y - 0.18}L${x + 0.18} ${y + 0.18}M${x - 0.18} ${y + 0.18}L${x + 0.18} ${y - 0.18}`} stroke={SW.gesperrt} strokeWidth={0.09} />
            })}
          </g>
        )
      })}

      {/* Prellböcke und Ausfahrten */}
      {knoten.filter((k) => k.prellbock).map((k) => (
        <g key={`pb${k.id}`}>
          <path d={`M${k.x + 0.12} ${k.y - 0.32}V${k.y + 0.32}`} stroke={SW.text} strokeWidth={0.16} />
          {ziele.has(`pb:${k.id}`) && <ZielRing x={k.x + 0.12} y={k.y} />}
        </g>
      ))}
      {knoten.filter((k) => k.aus).map((k) => {
        const d = k.aus!, x = k.x + d * 0.6
        return (
          <g key={`aus${k.id}`}>
            <path d={`M${x - d * 0.22} ${k.y - 0.28}L${x + d * 0.18} ${k.y}L${x - d * 0.22} ${k.y + 0.28}`} fill="none" stroke={SW.text} strokeWidth={0.1} strokeLinejoin="round" />
            {ziele.has(`aus:${k.id}`) && <ZielRing x={x} y={k.y} />}
          </g>
        )
      })}

      {/* Signale */}
      {[...netz.signale.values()].map((sig) => {
        const k = kn.get(sig.knoten)!, l = lampe(k.x, k.y, sig.dir)
        const g = startMitStrasse.get(sig.id)
        const gruen = !!g && g.zug === null
        const fuss = { x: l.x, y: k.y + sig.dir * 0.12 }
        return (
          <g key={sig.id}>
            <line x1={fuss.x} y1={fuss.y} x2={l.x} y2={l.y} stroke={SW.leise} strokeWidth={0.07} />
            {/* ein kleiner Pfeil zeigt die Richtung */}
            <path d={`M${l.x + sig.dir * 0.25} ${l.y - 0.13}L${l.x + sig.dir * 0.42} ${l.y}L${l.x + sig.dir * 0.25} ${l.y + 0.13}Z`} fill={SW.leise} />
            <circle cx={l.x} cy={l.y} r={0.2} fill={gruen ? SW.gruen : SW.rot} stroke="#000" strokeWidth={0.04} filter={leuchten} />
            {wahl === sig.id && <circle cx={l.x} cy={l.y} r={0.38} fill="none" stroke={SW.wahl} strokeWidth={0.08} />}
            {ziele.has(sig.id) && <ZielRing x={l.x} y={l.y} />}
          </g>
        )
      })}

      {/* Züge */}
      <g clipPath="url(#sw-bild)">
        {s.zuege.filter((z) => z.imBild && z.status !== 'fertig').map((z) => {
          const p = zp(z)
          const kopf = p[p.length - 1], vor = p[p.length - 2] ?? kopf
          const lg = Math.hypot(kopf.x - vor.x, kopf.y - vor.y) || 1
          const spitze = { x: kopf.x - ((kopf.x - vor.x) / lg) * Math.min(0.35, lg), y: kopf.y - ((kopf.y - vor.y) / lg) * Math.min(0.35, lg) }
          const pts = p.map((q) => `${q.x},${q.y}`).join(' ')
          return (
            <g key={`z${z.nr}`} filter={leuchten}>
              <polyline points={pts} fill="none" stroke="#000" strokeWidth={0.5} strokeLinejoin="round" opacity={0.6} />
              <polyline points={pts} fill="none" stroke={istGueter(z) ? SW.gueter : SW.reise} strokeWidth={0.36} strokeLinejoin="round" />
              <line x1={spitze.x} y1={spitze.y} x2={kopf.x} y2={kopf.y} stroke={SW.karmin} strokeWidth={0.36} />
            </g>
          )
        })}
      </g>
      {/* Namen der Züge und die Wartezeit */}
      {s.zuege.filter((z) => z.imBild && z.status !== 'fertig').map((z) => {
        const p = zp(z), a = p[0], e = p[p.length - 1]
        const mx = Math.max(Math.min(...xs) + 1, Math.min(Math.max(...xs) - 1, (a.x + e.x) / 2)), my = (a.y + e.y) / 2
        const warte = !s.ruhig && z.warteJetzt > 0.1
        return (
          <g key={`t${z.nr}`} pointerEvents="none">
            <text x={mx} y={my - 0.42} fontSize={0.52} fontWeight={700} fill="#fff" textAnchor="middle" stroke="#000" strokeWidth={0.12} paintOrder="stroke">{z.plan.name}</text>
            {warte && <text x={mx} y={my + 0.85} fontSize={0.46} fontWeight={700} fill={SW.gesperrt} textAnchor="middle" stroke="#000" strokeWidth={0.1} paintOrder="stroke">wartet {minSek(z.warteJetzt)}</text>}
            {z.status === 'haelt' && <text x={mx} y={my + 0.85} fontSize={0.42} fill={SW.text} textAnchor="middle" stroke="#000" strokeWidth={0.1} paintOrder="stroke">hält</text>}
          </g>
        )
      })}

      {/* Züge vor der Einfahrt */}
      {warteSchilder.map((w) => {
        const b = 2.5, h = 0.95
        const warte = !s.ruhig && w.warte > 0.1
        return (
          <g key={`ws${w.signal}`}>
            <rect x={w.x - b / 2} y={w.y - h / 2} width={b} height={h} rx={0.18} fill="#1d2731" stroke={warte ? SW.gesperrt : SW.leise} strokeWidth={0.07} />
            <path d={`M${w.x + w.d * (b / 2 + 0.05)} ${w.y - 0.2}L${w.x + w.d * (b / 2 + 0.3)} ${w.y}L${w.x + w.d * (b / 2 + 0.05)} ${w.y + 0.2}Z`} fill={warte ? SW.gesperrt : SW.leise} />
            <text x={w.x} y={w.y + 0.17} fontSize={0.5} fontWeight={700} fill="#fff" textAnchor="middle">{w.text}{w.mehr ? ` +${w.mehr}` : ''}</text>
            {warte && <text x={w.x} y={w.y - 0.62} fontSize={0.42} fontWeight={700} fill={SW.gesperrt} textAnchor="middle">{minSek(w.warte)}</text>}
            {wahl === w.signal && <rect x={w.x - b / 2 - 0.12} y={w.y - h / 2 - 0.12} width={b + 0.24} height={h + 0.24} rx={0.26} fill="none" stroke={SW.wahl} strokeWidth={0.07} />}
          </g>
        )
      })}
    </svg>
    </div>
  )
}

function ZielRing({ x, y }: { x: number; y: number }) {
  return (
    <circle cx={x} cy={y} r={0.42} fill="none" stroke={SW.gelb} strokeWidth={0.08}>
      <animate attributeName="r" values="0.36;0.5;0.36" dur="1.2s" repeatCount="indefinite" />
      <animate attributeName="opacity" values="1;0.45;1" dur="1.2s" repeatCount="indefinite" />
    </circle>
  )
}



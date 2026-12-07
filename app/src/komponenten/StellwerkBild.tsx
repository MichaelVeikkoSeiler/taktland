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
function lampe(x: number, y: number, d: Dir, g: number) { return { x: x - d * 0.42 * g, y: y + d * 0.55 * g } }

/**
 * Massstab: so gross wie der Platz erlaubt (Breite gemessen, Höhe vorgegeben), höchstens 70 Bildpunkte je Einheit. Auf schmalen Bildschirmen wird das
 * Gleisbild waagrecht gestaucht (bis 45 %) und senkrecht gestreckt, und Signale, Schrift und Züge werden grösser (g), damit sie gut zu sehen und zu
 * tippen sind (seit 2026-12-06, auf dem Handy war das Bild nur 130 Bildpunkte hoch; alles gewählt)
 */
function massstab(maxX: number, hoehe0: number, w: number, h: number, randF: number) {
  let g = 1.3, u = 30, cx = 1, cy = 1
  for (let i = 0; i < 3; i++) {
    const mx = 2 * randF * g, ny = 3.15 * g
    u = Math.min(h / (hoehe0 + ny), w / (maxX * 0.75 + mx), 70)
    cx = Math.max(0.75, Math.min(1, (w / u - mx) / maxX))
    cy = Math.max(1, Math.min(cx < 1 ? 3 : 1.7, (h / u - ny) / Math.max(1, hoehe0)))
    g = Math.max(1, Math.min(1.6, 30 / u))
  }
  return { g, u, cx, cy }
}

export function StellwerkBild({ s, wahl, ziele, nacht, hoehe, onTipp }: {
  s: Spiel
  /** gewähltes Startsignal */
  wahl: string | null
  /** gültige Ziele zum gewählten Start */
  ziele: Set<string>
  nacht: boolean
  /** so hoch darf das Bild höchstens werden, Bildpunkte */
  hoehe: number
  onTipp: (id: string | null) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const huelle = useRef<HTMLDivElement>(null)
  const [breitePx, setBreitePx] = useState(0)
  useEffect(() => {
    const el = huelle.current
    if (!el) return
    const ro = new ResizeObserver(() => setBreitePx(el.clientWidth))
    ro.observe(el)
    setBreitePx(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const { netz, lv } = s
  const maxX = Math.max(...lv.knoten.map((k) => k.x))
  const yRoh = lv.knoten.map((k) => k.y)
  // schmal: die wartenden Züge als Knöpfe über dem Bild statt als Schilder am Rand, damit das Gleisbild mehr Breite hat
  const schmal = (breitePx || 360) < 640
  const randF = schmal ? 1.25 : 3.25
  const { g, u, cx, cy } = massstab(maxX, Math.max(...yRoh) - Math.min(...yRoh), breitePx || 360, hoehe, randF)
  const knoten = lv.knoten.map((k) => ({ ...k, x: k.x * cx, y: k.y * cy }))
  const kn = new Map(knoten.map((k) => [k.id, k]))
  const zp = (z: Zug) => zugPunkte(z).map((q) => ({ x: q.x * cx, y: q.y * cy }))
  const xs = knoten.map((k) => k.x), ys = knoten.map((k) => k.y)
  const rand = randF * g
  const x0 = Math.min(...xs) - rand, x1 = Math.max(...xs) + rand, y0 = Math.min(...ys) - 1.5 * g, y1 = Math.max(...ys) + 1.65 * g
  const bel = besetzt(s), res = reserviert(s), sp = gesperrt(s)
  const startMitStrasse = new Map(s.gestellt.map((g) => [g.fs.start, g]))

  // was sich antippen lässt
  const tippbar: Tippbar[] = []
  for (const sig of netz.signale.values()) {
    const k = kn.get(sig.knoten)!, l = lampe(k.x, k.y, sig.dir, g)
    tippbar.push({ id: sig.id, x: l.x, y: l.y }, { id: sig.id, x: k.x, y: k.y })
  }
  for (const k of knoten) {
    if (k.aus) tippbar.push({ id: `aus:${k.id}`, x: k.x + k.aus * 0.7 * g, y: k.y })
    if (k.prellbock) tippbar.push({ id: `pb:${k.id}`, x: k.x + 0.3 * g, y: k.y })
  }
  // wartende Züge vor der Einfahrt: der Zug selbst wählt sein Einfahrsignal
  const warteSchilder: { x: number; y: number; d: Dir; signal: string; text: string; mehr: number; warte: number; strecke: string }[] = []
  for (const k of knoten) {
    if (!k.ein) continue
    const sig = `${k.id}${k.ein > 0 ? '>' : '<'}`
    const wartend = s.zuege.filter((z) => z.status === 'wartet' && !z.imBild && z.naechstes === sig)
    if (!wartend.length) continue
    const erster = zugVor(s, sig) ?? wartend[0]
    const x = k.x - k.ein * (0.85 + 1.2) * g
    warteSchilder.push({ x, y: k.y, d: k.ein, signal: sig, text: erster.plan.name, mehr: wartend.length - 1, warte: erster.warteJetzt, strecke: k.name ?? (k.x > 0 ? 'Osten' : 'Westen') })
    if (!schmal) tippbar.push({ id: sig, x, y: k.y })
  }
  // Züge im Bild: ein Tipp auf den Zug wählt das Signal vor ihm
  for (const z of s.zuege) {
    if (!z.imBild || z.status === 'fertig' || !netz.signale.has(z.naechstes)) continue
    const p = zp(z), m = p[Math.floor(p.length / 2)]
    tippbar.push({ id: z.naechstes, x: m.x, y: m.y })
  }

  // Ziele des gewählten Zugs als ganze Gleise: das letzte Stück jeder möglichen Fahrstrasse (das Gleis am Perron oder das Stück zur Ausfahrt), gross
  // zum Tippen (seit 2026-12-07, Michael: «Kannst du Stellwerk etwas vereinfachen?»: Zug antippen, dann das Gleis, wohin er soll)
  const zugGewaehlt = wahl ? zugVor(s, wahl) : undefined
  const zielStuecke = (wahl ? netz.strassen.filter((f) => f.start === wahl && ziele.has(f.ziel)) : []).map((f) => {
    const kante = netz.kanten.get(f.kanten[f.kanten.length - 1])!
    const a = kn.get(kante.a)!, b = kn.get(kante.b)!
    const ausName = f.aus ? (kn.get(f.aus)?.name ?? (kn.get(f.aus)!.x > 0 ? 'Osten' : 'Westen')) : ''
    const text = f.aus ? `nach ${ausName}` : `Gleis ${f.gleis ?? '?'}`
    const gewuenscht = !!zugGewaehlt && (f.aus ? f.aus === zugGewaehlt.plan.nach : !!f.gleis && f.gleis === zugGewaehlt.plan.gleis)
    return { id: f.ziel, kante: kante.id, a, b, text, gewuenscht }
  })
  const abstandZu = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
    return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t))
  }

  const tippen = (e: PointerEvent<SVGSVGElement>) => {
    const el = svg.current
    if (!el) return
    const m = el.getScreenCTM()
    if (!m) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    // zuerst die leuchtenden Ziele, auf der ganzen Länge des Gleises
    let zbest: string | null = null, zd = Infinity
    for (const z of zielStuecke) {
      const d = abstandZu(pt, z.a, z.b)
      if (d < zd) { zd = d; zbest = z.id }
    }
    if (zbest && zd < 1.1 * g) { onTipp(zbest); return }
    let best: Tippbar | null = null, bd = Infinity
    for (const t of tippbar) {
      // gültige Ziele gehen vor
      const d = Math.hypot(t.x - pt.x, t.y - pt.y) - (ziele.has(t.id) ? 0.5 * g : 0)
      if (d < bd) { bd = d; best = t }
    }
    onTipp(best && bd < 1.5 * g ? best.id : null)
  }

  const farbe = (kante: string) => {
    if (bel.has(kante)) return SW.rot
    if (res.has(`k:${kante}`)) return SW.gelb
    return SW.frei
  }
  const leuchten = nacht ? 'url(#sw-schein)' : undefined

  return (
    <div ref={huelle} className="w-full">
    {schmal && (
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-1.5 px-1.5 pt-1.5" aria-label="Wartende Züge">
        {warteSchilder.length === 0 && <span className="px-1 text-sm text-[#77818c]">Kein Zug wartet vor der Einfahrt.</span>}
        {[...warteSchilder].sort((a, b) => a.d - b.d).map((w) => {
          const warte = !s.ruhig && w.warte >= 0.25
          return (
            <button key={w.signal} type="button" onClick={() => onTipp(w.signal)} aria-pressed={wahl === w.signal}
                    className={`flex min-h-11 items-center gap-1.5 rounded-lg border-2 bg-[#1d2731] px-2.5 text-left text-sm font-bold text-white
                                ${wahl === w.signal ? 'border-white' : warte ? 'border-[#ff8a3d]' : 'border-[#77818c]'} ${w.d < 0 ? 'ml-auto' : ''}`}>
              {w.d < 0 && <span aria-hidden="true">←</span>}
              <span className="leading-tight">{w.text}{w.mehr ? ` +${w.mehr}` : ''}
                <span className="block text-xs font-normal text-[#c3cad2]">von {w.strecke}{warte ? <b className="text-[#ff8a3d]"> · {minSek(w.warte)}</b> : ''}</span>
              </span>
              {w.d > 0 && <span aria-hidden="true">→</span>}
            </button>
          )
        })}
      </div>
    )}
    <svg ref={svg} data-cx={cx} data-cy={cy} data-g={g} viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="mx-auto block touch-manipulation select-none" role="img"
         aria-label={`Gleisbild ${lv.name}`} onPointerDown={tippen}
         style={{ cursor: 'pointer', width: Math.min(breitePx || 360, (x1 - x0) * u), maxWidth: '100%' }}>
      <defs>
        <filter id="sw-schein" filterUnits="userSpaceOnUse" x={x0} y={y0} width={x1 - x0} height={y1 - y0}>
          <feGaussianBlur stdDeviation={0.12 * g} result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="sw-bild"><rect x={Math.min(...xs) - 0.15} y={y0} width={Math.max(...xs) - Math.min(...xs) + 0.3} height={y1 - y0} /></clipPath>
      </defs>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={nacht ? SW.grundNacht : SW.grund} />

      {/* Perrons und Gleisnummern */}
      {lv.kanten.filter((e) => e.gleis).map((e) => {
        const istZiel = zielStuecke.some((z) => z.kante === e.id)
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        const xa = Math.min(a.x, b.x), xb = Math.max(a.x, b.x)
        return (
          <g key={`p${e.id}`}>
            {e.perron && <rect x={xa + 0.9 * g} y={a.y + 0.22 * g} width={Math.max(0.5, xb - xa - 1.8 * g)} height={0.26 * g} rx={0.05} fill={SW.perron} />}
            {!istZiel && <text x={xa * 0.7 + xb * 0.3} y={a.y - 0.3 * g} fontSize={0.55 * g} fill={SW.leise} textAnchor="middle" fontWeight={700}>{e.gleis}</text>}
          </g>
        )
      })}

      {/* Strecken am Rand */}
      {knoten.filter((k) => k.name).map((k) => {
        const links = k.x <= Math.min(...xs)
        return <text key={`n${k.id}`} x={links ? x0 + 0.25 : x1 - 0.25} y={k.y + 1.35 * g} fontSize={0.46 * g} fill={SW.text} textAnchor={links ? 'start' : 'end'} stroke={nacht ? SW.grundNacht : SW.grund} strokeWidth={0.16 * g} paintOrder="stroke">{k.name}</text>
      })}

      {/* Gleise: frei, dann gestellt, dann besetzt */}
      {[0, 1, 2].map((stufe) => lv.kanten.map((e) => {
        const f = farbe(e.id)
        const st = f === SW.rot ? 2 : f === SW.gelb ? 1 : 0
        if (st !== stufe) return null
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        return <line key={`${stufe}${e.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={f} strokeWidth={(st ? 0.2 : 0.14) * g} strokeLinecap="round"
                     filter={st ? leuchten : undefined} />
      }))}
      {/* Gleis über den Rand hinaus */}
      {knoten.filter((k) => k.ein || k.aus).map((k) => {
        const d = k.x <= Math.min(...xs) ? -1 : 1
        return <line key={`r${k.id}`} x1={k.x} y1={k.y} x2={k.x + d * 0.5 * g} y2={k.y} stroke={SW.frei} strokeWidth={0.14 * g} strokeDasharray={`${0.12 * g} ${0.1 * g}`} />
      })}
      {/* Weichen: ein Punkt, wo sich Gleise teilen */}
      {knoten.filter((k) => lv.kanten.filter((e) => e.a === k.id || e.b === k.id).length > 2).map((k) => (
        <circle key={`w${k.id}`} cx={k.x} cy={k.y} r={0.14 * g} fill={res.has(`n:${k.id}`) ? SW.gelb : SW.frei} />
      ))}
      {/* gesperrt */}
      {lv.kanten.filter((e) => sp.has(`k:${e.id}`)).map((e) => {
        const a = kn.get(e.a)!, b = kn.get(e.b)!
        const n = Math.max(1, Math.round(Math.abs(b.x - a.x) / (1.6 * g)))
        return (
          <g key={`s${e.id}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={SW.gesperrt} strokeWidth={0.12 * g} strokeDasharray={`${0.3 * g} ${0.25 * g}`} />
            {Array.from({ length: n }, (_, i) => {
              const f = (i + 0.5) / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f
              return <path key={i} d={`M${x - 0.2 * g} ${y - 0.2 * g}L${x + 0.2 * g} ${y + 0.2 * g}M${x - 0.2 * g} ${y + 0.2 * g}L${x + 0.2 * g} ${y - 0.2 * g}`} stroke={SW.gesperrt} strokeWidth={0.1 * g} />
            })}
          </g>
        )
      })}

      {/* Prellböcke und Ausfahrten */}
      {knoten.filter((k) => k.prellbock).map((k) => (
        <g key={`pb${k.id}`}>
          <path d={`M${k.x + 0.12 * g} ${k.y - 0.34 * g}V${k.y + 0.34 * g}`} stroke={SW.text} strokeWidth={0.17 * g} />
        </g>
      ))}
      {knoten.filter((k) => k.aus).map((k) => {
        const d = k.aus!, x = k.x + d * 0.7 * g
        return (
          <g key={`aus${k.id}`}>
            <path d={`M${x - d * 0.24 * g} ${k.y - 0.3 * g}L${x + d * 0.2 * g} ${k.y}L${x - d * 0.24 * g} ${k.y + 0.3 * g}`} fill="none" stroke={SW.text} strokeWidth={0.11 * g} strokeLinejoin="round" />
          </g>
        )
      })}

      {/* Signale */}
      {[...netz.signale.values()].map((sig) => {
        const k = kn.get(sig.knoten)!, l = lampe(k.x, k.y, sig.dir, g)
        const gs = startMitStrasse.get(sig.id)
        const gruen = !!gs && gs.zug === null
        const fuss = { x: l.x, y: k.y + sig.dir * 0.12 * g }
        return (
          <g key={sig.id}>
            <line x1={fuss.x} y1={fuss.y} x2={l.x} y2={l.y} stroke={SW.leise} strokeWidth={0.07 * g} />
            {/* ein kleiner Pfeil zeigt die Richtung */}
            <path d={`M${l.x + sig.dir * 0.32 * g} ${l.y - 0.14 * g}L${l.x + sig.dir * 0.5 * g} ${l.y}L${l.x + sig.dir * 0.32 * g} ${l.y + 0.14 * g}Z`} fill={SW.leise} />
            <circle cx={l.x} cy={l.y} r={0.26 * g} fill={gruen ? SW.gruen : SW.rot} stroke="#000" strokeWidth={0.04 * g} filter={leuchten} />
            {wahl === sig.id && <circle cx={l.x} cy={l.y} r={0.46 * g} fill="none" stroke={SW.wahl} strokeWidth={0.09 * g} />}
          </g>
        )
      })}

      {/* Ziele des gewählten Zugs: leuchtende Gleise mit Namen */}
      {zielStuecke.map((z) => {
        const mx = (z.a.x + z.b.x) / 2, my = (z.a.y + z.b.y) / 2
        return (
          <g key={`ziel${z.id}`} pointerEvents="none">
            <line x1={z.a.x} y1={z.a.y} x2={z.b.x} y2={z.b.y} stroke={SW.gelb} strokeWidth={0.8 * g} strokeLinecap="round">
              <animate attributeName="opacity" values="0.55;0.2;0.55" dur="1.4s" repeatCount="indefinite" />
            </line>
            <text x={mx} y={my - 0.55 * g} fontSize={0.5 * g} fontWeight={700} fill={SW.gelb} textAnchor="middle" stroke="#000" strokeWidth={0.14 * g} paintOrder="stroke">
              {z.text}{z.gewuenscht ? ' ✓' : ''}
            </text>
          </g>
        )
      })}

      {/* Züge */}
      <g clipPath="url(#sw-bild)">
        {s.zuege.filter((z) => z.imBild && z.status !== 'fertig').map((z) => {
          const p = zp(z)
          const kopf = p[p.length - 1], vor = p[p.length - 2] ?? kopf
          const lg = Math.hypot(kopf.x - vor.x, kopf.y - vor.y) || 1
          const spitze = { x: kopf.x - ((kopf.x - vor.x) / lg) * Math.min(0.4 * g, lg), y: kopf.y - ((kopf.y - vor.y) / lg) * Math.min(0.4 * g, lg) }
          const pts = p.map((q) => `${q.x},${q.y}`).join(' ')
          return (
            <g key={`z${z.nr}`} filter={leuchten}>
              {zugGewaehlt?.nr === z.nr && <polyline points={pts} fill="none" stroke={SW.wahl} strokeWidth={0.8 * g} strokeLinejoin="round" />}
              <polyline points={pts} fill="none" stroke="#000" strokeWidth={0.56 * g} strokeLinejoin="round" opacity={0.6} />
              <polyline points={pts} fill="none" stroke={istGueter(z) ? SW.gueter : SW.reise} strokeWidth={0.42 * g} strokeLinejoin="round" />
              <line x1={spitze.x} y1={spitze.y} x2={kopf.x} y2={kopf.y} stroke={SW.karmin} strokeWidth={0.42 * g} />
            </g>
          )
        })}
      </g>
      {/* Namen der Züge und die Wartezeit */}
      {s.zuege.filter((z) => z.imBild && z.status !== 'fertig').map((z) => {
        const p = zp(z), a = p[0], e = p[p.length - 1]
        // die Schrift auf der Seite ohne Signallampe (nach rechts oben, nach links unten), etwas zum Zugende hin
        const mx = Math.max(Math.min(...xs) + 1.2 * g, Math.min(Math.max(...xs) - 1.2 * g, a.x * 0.6 + e.x * 0.4)), my = (a.y + e.y) / 2
        const oben = z.dir > 0
        const yName = oben ? my - 0.45 * g : my + 0.85 * g, yZusatz = oben ? yName - 0.55 * g : yName + 0.55 * g
        const warte = !s.ruhig && z.warteJetzt >= 0.25
        return (
          <g key={`t${z.nr}`} pointerEvents="none">
            <text x={mx} y={yName} fontSize={0.52 * g} fontWeight={700} fill="#fff" textAnchor="middle" stroke="#000" strokeWidth={0.12 * g} paintOrder="stroke">{z.plan.name}</text>
            {warte && <text x={mx} y={yZusatz} fontSize={0.44 * g} fontWeight={700} fill={SW.gesperrt} textAnchor="middle" stroke="#000" strokeWidth={0.1 * g} paintOrder="stroke">wartet {minSek(z.warteJetzt)}</text>}
            {z.status === 'haelt' && <text x={mx} y={yZusatz} fontSize={0.42 * g} fill={SW.text} textAnchor="middle" stroke="#000" strokeWidth={0.1 * g} paintOrder="stroke">hält</text>}
          </g>
        )
      })}

      {/* Züge vor der Einfahrt */}
      {!schmal && warteSchilder.map((w) => {
        const b = 2.4 * g, h = 0.95 * g
        const warte = !s.ruhig && w.warte >= 0.25
        return (
          <g key={`ws${w.signal}`}>
            <rect x={w.x - b / 2} y={w.y - h / 2} width={b} height={h} rx={0.18 * g} fill="#1d2731" stroke={warte ? SW.gesperrt : SW.leise} strokeWidth={0.07 * g} />
            <path d={`M${w.x + w.d * (b / 2 + 0.05 * g)} ${w.y - 0.2 * g}L${w.x + w.d * (b / 2 + 0.3 * g)} ${w.y}L${w.x + w.d * (b / 2 + 0.05 * g)} ${w.y + 0.2 * g}Z`} fill={warte ? SW.gesperrt : SW.leise} />
            <text x={w.x} y={w.y + 0.17 * g} fontSize={0.48 * g} fontWeight={700} fill="#fff" textAnchor="middle">{w.text}{w.mehr ? ` +${w.mehr}` : ''}</text>
            {warte && <text x={w.x} y={w.y - 0.65 * g} fontSize={0.42 * g} fontWeight={700} fill={SW.gesperrt} textAnchor="middle">{minSek(w.warte)}</text>}
            {wahl === w.signal && <rect x={w.x - b / 2 - 0.12 * g} y={w.y - h / 2 - 0.12 * g} width={b + 0.24 * g} height={h + 0.24 * g} rx={0.26 * g} fill="none" stroke={SW.wahl} strokeWidth={0.08 * g} />}
          </g>
        )
      })}
    </svg>
    </div>
  )
}


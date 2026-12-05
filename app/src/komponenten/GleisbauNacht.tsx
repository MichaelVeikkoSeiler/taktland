/**
 * Gleisbau bei Nacht (Michael, 2026-12-05: «das ganze Taktland im Dunkelmodus mit attraktiven Beleuchtungen in der Nacht … Gleisbau. Dort zb die Züge mit
 * Scheinwerfer. Häuser mit Lichter etc.»; mit dem Dunkelmodus der App, src/einstellungen.ts): ein dunkelblauer Schleier über dem ganzen Brett, darüber
 * das Licht: Scheinwerfer und Schlusslichter der Züge und Busse, warm erleuchtete Wagen, Lichtschein an Häusern und Industrie, Strassenlampen, Perronlicht
 * und die leuchtenden Ampeln. Alles erfunden, nicht aus einer Quelle; Farben, Grössen und Stärken gewählt
 */
import type { ReactElement } from 'react'
import { ampelGilt, type Brett, istBahnhof, WAGEN_LAENGE, type WagenLage } from '../gleisbau'
import type { BusLage } from '../gleisbauBus'
import { hoehe, type Objekt } from './GleisbauBilder'

/** wie dunkel die Nacht ist und welche Farbe der Schleier hat */
export const NACHT_SCHLEIER = { farbe: '#081329', deckt: 0.7 }
/** Objekte mit Licht: Häuser, Stadt, Kirche, Bauernhof, Scheune; Bäume, Büsche und Felsen bleiben dunkel */
const MIT_LICHT = /haus|stadt|kirche|bauernhof|scheune|laterne|brunnen/

/** der Schleier und das feste Licht (Gebäude, Strassen, Perrons, Ampeln); ändert sich nur, wenn gebaut wird */
export function NachtStill({ brett, objekte, sp, ze, rand, tunnel }: {
  brett: Brett; objekte: Objekt[]; sp: number; ze: number; rand: number
  /** ob ein Punkt im Tunnel liegt: dort kein Licht */
  tunnel: (x: number, y: number) => boolean
}) {
  const licht: ReactElement[] = []
  // Gebäude: ein warmer Schein um die Fenster, etwas über dem Fuss
  objekte.forEach((o, k) => {
    if (!MIT_LICHT.test(o.name)) return
    const h = hoehe(o.name, o.b)
    licht.push(<ellipse key={`o${k}`} cx={o.x} cy={o.y - h * 0.42} rx={o.b * 0.62} ry={h * 0.5} fill="url(#gb-n-warm)" opacity={0.7} />)
  })
  brett.forEach((z, j) => z.forEach((f, i) => {
    // Wasserturm, Stellwerk und die anderen Bauwerke als Objekt, Industrie
    if (f.objekt && !f.gleis && f.objekt !== 'kirche' && f.objekt !== 'bauernhof') licht.push(<circle key={`b${i},${j}`} cx={i + 0.5} cy={j + 0.6} r={0.42} fill="url(#gb-n-warm)" opacity={0.5} />)
    if (f.grund === 'industrie' && !f.gleis && !f.strasse) licht.push(<circle key={`i${i},${j}`} cx={i + 0.5} cy={j + 0.55} r={0.5} fill="url(#gb-n-gelb)" opacity={0.5} />)
    // Strassenlampen: je Strassenfeld eine an der Ecke oben links, orange wie Natriumdampf
    if (f.strasse && !(f.grund === 'berg')) {
      licht.push(<circle key={`s${i},${j}`} cx={i + 0.18} cy={j + 0.18} r={0.42} fill="url(#gb-n-orange)" opacity={0.6} />)
      licht.push(<circle key={`sl${i},${j}`} cx={i + 0.18} cy={j + 0.18} r={0.025} fill="#ffe2a8" />)
    }
    // Perronlicht: kühl, über dem Bahnhof
    if (istBahnhof(f.gleis) && !tunnel(i + 0.5, j + 0.5)) {
      licht.push(<circle key={`p${i},${j}`} cx={i + 0.5} cy={j + 0.5} r={0.62} fill="url(#gb-n-kalt)" opacity={0.55} />)
    }
    // Ampeln leuchten rot oder grün (dieselbe Stelle wie in AmpelBild)
    if (ampelGilt(f)) {
      const rot = f.ampel === 'rot'
      licht.push(<circle key={`a${i},${j}`} cx={i + 0.8} cy={j + 0.62 + (rot ? -0.02 : 0.08) - 0.12} r={0.16} fill={rot ? 'url(#gb-n-rot)' : 'url(#gb-n-gruen)'} opacity={0.9} />)
    }
  }))
  return (
    <g pointerEvents="none">
      <defs>
        {([['warm', '#ffcf7a'], ['gelb', '#ffe08a'], ['orange', '#ffb04a'], ['kalt', '#dfeaff'], ['rot', '#ff3b30'], ['gruen', '#3bd36a'], ['hell', '#fff6d8']] as const).map(([n, c]) => (
          <radialGradient key={n} id={`gb-n-${n}`}>
            <stop offset="0" stopColor={c} stopOpacity={0.95} />
            <stop offset="0.35" stopColor={c} stopOpacity={0.45} />
            <stop offset="1" stopColor={c} stopOpacity={0} />
          </radialGradient>
        ))}
        <linearGradient id="gb-n-kegel" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff3cf" stopOpacity={0.6} />
          <stop offset="0.45" stopColor="#fff3cf" stopOpacity={0.2} />
          <stop offset="1" stopColor="#fff3cf" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={-rand} y={-rand} width={sp + 2 * rand} height={ze + 2 * rand} rx={0.14} fill={NACHT_SCHLEIER.farbe} opacity={NACHT_SCHLEIER.deckt} />
      {licht}
    </g>
  )
}

/** das Licht der Fahrzeuge, jedes Bild neu: erleuchtete Wagen, Scheinwerfer der Spitze, Schlusslichter; Busse ebenso */
export function NachtFahrzeuge({ wagen, busse, tunnel }: {
  wagen: WagenLage[][]; busse: BusLage[]
  /** ob ein Wagen im Tunnel, unter der Galerie oder im Depot steht: dort kein Licht */
  tunnel: (x: number, y: number) => boolean
}) {
  const licht: ReactElement[] = []
  const halb = WAGEN_LAENGE / 2
  wagen.forEach((l, z) => l.forEach((w0, k) => {
    if (tunnel(w0.x, w0.y)) return
    // hinter dem Blitz ist der letzte Personenwagen sein hinterer Kopf (wie in wagenZeichnen)
    const blitzEnde = k === l.length - 1 && k > 0 && w0.art !== 3 && !w0.gueter && l.some((x) => x.art === 0 && x.typ === 'blitz')
    const w = blitzEnde ? { ...w0, art: 3, vorne: false } : w0
    const kopf = w.art === 0 || w.art === 3
    const g = `translate(${w.x} ${w.y}) rotate(${(w.w * 180) / Math.PI})`
    const innen = !w.gueter && w.typ !== 'tender'
    licht.push(
      <g key={`w${z}-${k}`} transform={g}>
        {innen && <ellipse cx={0} cy={0} rx={halb * 1.15} ry={0.17} fill="url(#gb-n-warm)" opacity={0.45} />}
        {/* die Fenster beidseits als Reihe warmer Lichter */}
        {innen && [-0.052, 0.052].map((y) => <line key={y} x1={-halb + 0.05} x2={halb - 0.05} y1={y} y2={y} stroke="#ffd98a" strokeWidth={0.022} strokeDasharray="0.045 0.022" opacity={0.85} />)}
        {kopf && w.typ !== 'tender' && (
          <g transform={w.vorne ? undefined : 'scale(-1 1)'}>
            {w.vorne
              ? <>
                {/* ein weicher Lichtfleck vor der Lok, darin der Kegel, kurz und breit (gewählt) */}
                <ellipse cx={halb + 0.55} cy={0} rx={0.6} ry={0.38} fill="url(#gb-n-hell)" opacity={0.35} />
                <path d={`M${halb},-0.05 Q${halb + 0.5},-0.3 ${halb + 1.05},-0.5 L${halb + 1.05},0.5 Q${halb + 0.5},0.3 ${halb},0.05 Z`} fill="url(#gb-n-kegel)" />
                {[-0.05, 0.05].map((y) => <circle key={y} cx={halb} cy={y} r={0.07} fill="url(#gb-n-hell)" />)}
              </>
              : [-0.05, 0.05].map((y) => <circle key={y} cx={halb} cy={y} r={0.08} fill="url(#gb-n-rot)" />)}
          </g>
        )}
      </g>,
    )
  }))
  // Busse: kleinere Scheinwerfer, Schlusslichter
  busse.forEach((b, k) => {
    if (b.tunnel) return
    licht.push(
      <g key={`bus${k}`} transform={`translate(${b.x} ${b.y}) rotate(${(b.w * 180) / Math.PI})`}>
        <path d="M0.165,-0.04 Q0.45,-0.2 0.8,-0.32 L0.8,0.32 Q0.45,0.2 0.165,0.04 Z" fill="url(#gb-n-kegel)" opacity={0.8} />
        {[-0.05, 0.05].map((y) => <line key={y} x1={-0.12} x2={0.1} y1={y} y2={y} stroke="#ffd98a" strokeWidth={0.018} strokeDasharray="0.035 0.02" opacity={0.8} />)}
        {[-0.045, 0.045].map((y) => <circle key={y} cx={-0.165} cy={y} r={0.06} fill="url(#gb-n-rot)" />)}
      </g>,
    )
  })
  return <g pointerEvents="none">{licht}</g>
}

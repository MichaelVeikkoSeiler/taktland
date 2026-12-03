/**
 * Tagesfahrt, Halt 3 «Karte» mit Luftbild (Michael, 2026-12-03: «diese Ansicht der Karte macht mich noch nicht so richtig glücklich. Man sieht
 * viel Fläche, kann sie nicht einordnen», auf den Vorschlag «Ja, Luftbild bauen bitte»): SWISSIMAGE von swisstopo um den gesuchten Bahnhof,
 * nah das Nahbild (2,5 m, nur bis 500 m neben den Bahnlinien), darunter das Luftbild auf 10 m; jeder falsche Tipp zoomt hinaus, ab der zweiten
 * Stufe das Streckennetz dunkel darüber. Ohne Namen. Gezeichnet auf einer Leinwand, die Bilder aus src/gelaende.ts.
 */
import { useEffect, useRef, useState } from 'react'
import { luftbildLaden, nahbildLaden } from '../gelaende'
import { lv95 } from '../relief'
import { LAENGE_ZU_BREITE, type Stueck } from './Netzkarte'
import { wenigBewegung } from './Tagesfahrt'

/** Breite des Ausschnitts in Metern nach 0, 1, 2 und 3 falschen Tipps (gewählt) */
export const LUFT_W = [1500, 5000, 15000, 45000]
/** bis zu dieser Breite kommt das Nahbild dazu (gewählt) */
const NAH_BIS_M = 6000
/** ab dieser Breite liegt das Streckennetz über dem Bild (gewählt) */
const NETZ_AB_M = 4000
const VERH = 1.6
const ZOOM_MS = 900
const GRUND = '#d8d5c2'

type Bild = { e: number; n: number; s: number; bild: ImageBitmap }

export function LuftbildZoom({ lat, lon, stufe, linien, name }: {
  lat: number; lon: number; stufe: number; linien: Map<number, Stueck[]> | null; name: string | null
}) {
  const [E, N] = lv95(lat, lon)
  const ziel = LUFT_W[Math.min(stufe, LUFT_W.length - 1)]
  const [w, setW] = useState(ziel)
  const jetzt = useRef(w)
  const leinwand = useRef<HTMLCanvasElement | null>(null)
  // geladene Bilder: zuerst die groben, darüber die nahen; je Kachel einmal
  const grob = useRef(new Map<string, Bild>())
  const nah = useRef(new Map<string, Bild>())
  const [, setGeladen] = useState(0)
  const [laedt, setLaedt] = useState(true)

  // die Linien in Landeskoordinaten, einmal
  const netz = useRef<Array<Array<[number, number]>> | null>(null)
  if (linien && !netz.current) {
    netz.current = [...linien.values()].flat().map((s) => s.x.map((x, i) => lv95(-s.y[i], x / LAENGE_ZU_BREITE)))
  }

  // Bilder für die Zielbreite laden
  useEffect(() => {
    let weg = false
    const halb = ziel / 2, halbH = ziel / VERH / 2
    const px = Math.min(1600, Math.round((leinwand.current?.clientWidth ?? 600) * (window.devicePixelRatio || 1)))
    setLaedt(true)
    const raster = { ost: E - halb, nord: N + halbH, m: 10, breite: Math.ceil(ziel / 10), hoehe: Math.ceil(ziel / VERH / 10) }
    const auftraege: Array<Promise<unknown>> = [
      luftbildLaden(raster, undefined, px).then((l) => {
        if (weg || !l) return
        for (const k of l.kacheln) grob.current.set(`${k.ex}_${k.ny}@${k.bild.width}`, { e: k.ex * l.kachel_m, n: k.ny * l.kachel_m, s: l.kachel_m, bild: k.bild })
      }),
    ]
    if (ziel <= NAH_BIS_M) {
      auftraege.push(nahbildLaden(E - halb, N - halbH, E + halb, N + halbH).then((nb) => {
        if (weg || !nb) return
        for (const k of nb.kacheln) nah.current.set(`${k.ke}_${k.kn}`, { e: k.ke * 1000, n: k.kn * 1000, s: 1000, bild: k.bild })
      }))
    }
    Promise.all(auftraege).catch(() => null).finally(() => { if (!weg) { setLaedt(false); setGeladen((x) => x + 1) } })
    return () => { weg = true }
  }, [E, N, ziel])

  // sanft hinaus wie bisher bei der gezeichneten Karte
  useEffect(() => {
    const von = jetzt.current
    if (von === ziel) return
    if (wenigBewegung()) { jetzt.current = ziel; setW(ziel); return }
    const t0 = performance.now()
    let id = 0
    const schritt = (t: number) => {
      const a = Math.min(1, (t - t0) / ZOOM_MS)
      const e = a < 0.5 ? 2 * a * a : 1 - (-2 * a + 2) ** 2 / 2
      const neu = von * (ziel / von) ** e
      jetzt.current = neu
      setW(neu)
      if (a < 1) id = requestAnimationFrame(schritt)
    }
    id = requestAnimationFrame(schritt)
    return () => cancelAnimationFrame(id)
  }, [ziel])

  // zeichnen
  useEffect(() => {
    const c = leinwand.current
    if (!c) return
    const B = Math.min(1600, Math.round(c.clientWidth * (window.devicePixelRatio || 1)))
    const H = Math.round(B / VERH)
    if (c.width !== B) { c.width = B; c.height = H }
    const g = c.getContext('2d')
    if (!g) return
    const mpp = w / B
    const e0 = E - w / 2, n0 = N + (H * mpp) / 2
    const x = (e: number) => (e - e0) / mpp, y = (n: number) => (n0 - n) / mpp
    g.fillStyle = GRUND
    g.fillRect(0, 0, B, H)
    g.imageSmoothingQuality = 'high'
    const legen = (b: Bild) => {
      const x0 = x(b.e), y0 = y(b.n + b.s), s = b.s / mpp
      if (x0 > B || y0 > H || x0 + s < 0 || y0 + s < 0) return
      g.drawImage(b.bild, x0, y0, s, s)
    }
    // die gröbsten zuerst, dann die feineren derselben Kachel darüber
    ;[...grob.current.values()].sort((a, b) => a.bild.width - b.bild.width).forEach(legen)
    if (w <= NAH_BIS_M * 1.5) nah.current.forEach(legen)
    if (w >= NETZ_AB_M && netz.current) {
      const zeichne = (farbe: string, breite: number) => {
        g.strokeStyle = farbe; g.lineWidth = breite; g.lineJoin = 'round'; g.lineCap = 'round'
        g.beginPath()
        for (const p of netz.current!) {
          p.forEach(([e, n], i) => (i ? g.lineTo(x(e), y(n)) : g.moveTo(x(e), y(n))))
        }
        g.stroke()
      }
      const d = window.devicePixelRatio || 1
      zeichne('rgba(255,255,255,.7)', 3 * d)
      zeichne('#2f2f2f', 1.3 * d)
    }
    const d = window.devicePixelRatio || 1
    g.beginPath(); g.arc(B / 2, H / 2, 9 * d, 0, Math.PI * 2)
    g.fillStyle = '#a8102e'; g.fill(); g.lineWidth = 3 * d; g.strokeStyle = '#fff'; g.stroke()
    if (name) {
      g.font = `bold ${15 * d}px Helvetica, Arial, sans-serif`
      g.lineWidth = 4 * d; g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = '#212121'
      g.strokeText(name, B / 2 + 14 * d, H / 2 + 5 * d); g.fillText(name, B / 2 + 14 * d, H / 2 + 5 * d)
    }
  })

  return (
    <div className="relative mt-4">
      <canvas ref={leinwand} className="block aspect-[1.6] w-full rounded-lg bg-[#d8d5c2]" role="img"
              aria-label="Luftbild um den gesuchten Bahnhof, ohne Namen, der Bahnhof als roter Punkt in der Mitte" />
      {laedt && <p className="absolute left-2 top-2 rounded bg-white/85 px-2 py-0.5 text-xs text-sbb-black">Luftbild wird geladen …</p>}
      <p className="absolute bottom-1.5 right-2 rounded bg-white/80 px-1.5 text-[11px] text-sbb-black">{w >= 1000 ? `${Math.round(w / 100) / 10} km` : `${Math.round(w)} m`} breit</p>
    </div>
  )
}

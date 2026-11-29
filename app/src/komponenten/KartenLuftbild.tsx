/**
 * Luftbild als Grund einer Netzkarte (Michael, 2026-11-29, Tagesfahrt: «Bei den Karten wäre es gut, wenn diese Gelände zeigen
 * würden, also als Landschaftskarte, so wie wir es in der virtuellen Schweiz sehen»): dieselben Kacheln von SWISSIMAGE wie in der
 * Virtuellen Schweiz (data/luftbild, 10 km je Kachel, 1'000 Bildpunkte, dazu data/luftbild_grob mit 330 und 165), je Kachel ein
 * Bild, das über drei Ecken von LV95 in die Zeichnung der Karte gelegt wird (Breite und Länge, x nach Osten). Geladen wird die
 * kleinste Fassung, die so viele Bildpunkte hat, wie die Kachel auf dem Bildschirm zeigt.
 */
import { useEffect, useState } from 'react'
import { holenBinaer, holen } from '../daten'
import { lv95, wgs } from '../relief'
import { type Box, lage } from './Netzkarte'

interface Index { kachel_m: number; pixel: number; kacheln: Record<string, unknown> }
let indexLaden: Promise<Index | null> | null = null
const index = () => (indexLaden ??= holen<Index>('data/luftbild/index.json').catch(() => null))
let grobLaden: Promise<number[]> | null = null
const grob = () => (grobLaden ??= holen<{ pixel: number[] }>('data/luftbild_grob/index.json').then((i) => [...i.pixel].sort((a, b) => a - b)).catch(() => []))

/** geladene Bilder als Adresse, je Kachel und Fassung; bleiben für die Sitzung */
const bilder = new Map<string, Promise<string | null>>()
function bild(name: string, px: number, voll: number, stufen: number[]) {
  const fassung = stufen.find((s) => s >= px && s < voll) ?? voll
  const schluessel = `${name}@${fassung}`
  let p = bilder.get(schluessel)
  if (!p) {
    p = holenBinaer(fassung < voll ? `data/luftbild_grob/${fassung}/${name}.jpg` : `data/luftbild/${name}.jpg`)
      .then((b) => URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })))
      .catch(() => { bilder.delete(schluessel); return null })
    bilder.set(schluessel, p)
  }
  return p
}

/** Ecke einer Kachel (Ost, Nord in m) in der Zeichnung */
const ecke = (e: number, n: number) => { const [la, lo] = wgs(e, n); return lage(la, lo) }

export function LuftbildEbene({ box, verh, breitePx }: { box: Box; verh: number; breitePx: number }) {
  const [kacheln, setKacheln] = useState<Array<{ name: string; url: string; m: string }>>([])
  const h = box.w / verh
  useEffect(() => {
    let aus = false
    void (async () => {
      const ix = await index()
      if (!ix || aus) return
      const stufen = await grob()
      const k = ix.kachel_m
      // die Ecken des Ausschnitts in LV95 über die Gegenrichtung genähert: aus den Ecken der Zeichnung
      const ecken = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => {
        const x = box.cx + sx * box.w * 0.6, y = box.cy + sy * h * 0.6
        const lat = -y, lon = x / (lage(0, 1)[0])
        return lv95(lat, lon)
      })
      const es = ecken.map((c) => c[0]), ns = ecken.map((c) => c[1])
      const ex0 = Math.floor(Math.min(...es) / k), ex1 = Math.floor(Math.max(...es) / k)
      const ny0 = Math.floor(Math.min(...ns) / k), ny1 = Math.floor(Math.max(...ns) / k)
      if ((ex1 - ex0 + 1) * (ny1 - ny0 + 1) > 120) return
      // so viele Bildpunkte zeigt eine Kachel auf dem Bildschirm (doppelte Dichte für scharfe Bildschirme)
      const [a] = ecke(ex0 * k, ny0 * k), [b] = ecke((ex0 + 1) * k, ny0 * k)
      const px = Math.ceil((Math.abs(b - a) / box.w) * breitePx * 2)
      const namen: string[] = []
      for (let ex = ex0; ex <= ex1; ex++) for (let ny = ny0; ny <= ny1; ny++) if (ix.kacheln[`${ex}_${ny}`]) namen.push(`${ex}_${ny}`)
      const geladen = await Promise.all(namen.map(async (name) => {
        const url = await bild(name, px, ix.pixel, stufen)
        if (!url) return null
        const [ex, ny] = name.split('_').map(Number)
        // Bild von 1 × 1: links oben Nordwest, rechts Nordost, unten Südwest
        const [x00, y00] = ecke(ex * k, (ny + 1) * k)
        const [x10, y10] = ecke((ex + 1) * k, (ny + 1) * k)
        const [x01, y01] = ecke(ex * k, ny * k)
        return { name, url, m: `matrix(${x10 - x00} ${y10 - y00} ${x01 - x00} ${y01 - y00} ${x00} ${y00})` }
      }))
      if (!aus) setKacheln(geladen.filter((x): x is { name: string; url: string; m: string } => x !== null))
    })()
    return () => { aus = true }
  }, [box.cx, box.cy, box.w, h, breitePx])
  return (
    <g aria-hidden="true">
      {kacheln.map((t) => (
        <image key={t.name} href={t.url} x={0} y={0} width={1.003} height={1.003} preserveAspectRatio="none" transform={t.m} />
      ))}
    </g>
  )
}

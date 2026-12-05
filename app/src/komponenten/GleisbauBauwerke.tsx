/**
 * Die Bauwerke, die es seit 2026-11-27 im Gleisbau gibt (Michael: «Tönt ja alles super - bitte alles bauen»): von Hand gezeichnet im Stil der Bilder, bis
 * Michael eigene Bilder schickt; Gestalt, Masse und Farben gewählt, nicht aus einer Vorlage. Je Feld eine Einheit gross, Mitte bei (i + 0,5, j + 0,5)
 */
import type { Feld, Objektart } from '../gleisbau'
import { bild, masse } from './GleisbauBilder'


/**
 * Wasserturm, Tankstelle, Stellwerk, Unterwerk, Hafenkran: ein Objekt allein im Feld, unten in der Mitte auf dem Boden; seit 2026-12-05 Michaels Bilder
 * (Michael, mit ChatGPT: «Nimm nur was du brauchen kannst»), Breite in Feldern gewählt; gross: auf dem Knopf etwas grösser
 */
const OBJEKT_BILD: Record<Exclude<Objektart, 'kirche' | 'bauernhof'>, [string, number]> = {
  wasserturm: ['gb_obj_wasserturm_01', 0.4], tankstelle: ['gb_obj_tankstelle_01', 0.66], stellwerk: ['gb_obj_stellwerk_01', 0.46],
  unterwerk: ['gb_obj_unterwerk_01', 0.66], hafenkran: ['gb_obj_hafenkran_01', 0.7],
}
export function NeuesObjektBild({ art, i, j, gross = false }: { art: Objektart; i: number; j: number; gross?: boolean }) {
  if (art === 'kirche' || art === 'bauernhof') return null
  const [name, b0] = OBJEKT_BILD[art], b = gross ? Math.min(0.92, b0 * 1.3) : b0, m = masse(name), h = m ? (b * m.h) / m.w : b
  const x = i + 0.5, y = j + (gross ? 0.95 : 0.9)
  return (
    <g pointerEvents="none">
      <ellipse cx={x + b * 0.1} cy={y - 0.02} rx={b * 0.5} ry={b * 0.13} fill="rgba(0,0,0,.12)" />
      <image href={bild(name)} x={x - b / 2} y={y - h} width={b} height={h} preserveAspectRatio="none" />
    </g>
  )
}

/**
 * Lärmschutzwand an einer Geraden: eine Wand auf einer Seite des Gleises, nochmals tippen dreht sie auf die andere (Drehung 0 und 2 links und rechts eines
 * senkrechten Gleises, 1 und 3 oben und unten eines waagrechten)
 */
export function LaermBild({ f, i, j }: { f: Feld; i: number; j: number }) {
  const d = f.gleis?.dreh ?? 0
  // seit 2026-12-05 Michaels Bild, ein ganzes Feld mit der Wand links des senkrechten Gleises
  return <image href={bild('gb_bau_laerm_01')} x={i} y={j} width={1} height={1} preserveAspectRatio="none" pointerEvents="none" transform={`rotate(${d * 90} ${i + 0.5} ${j + 0.5})`} />
}

/** Unterführung an einem geraden Bahnhof: ein Treppenabgang aussen auf dem Perron, hinter dem Dach */
export function UnterfuehrungBild({ f, i, j }: { f: Feld; i: number; j: number }) {
  const d = f.gleis?.dreh ?? 0
  // seit 2026-12-05 Michaels Bild, ein ganzes Feld mit dem Abgang unten rechts
  return <image href={bild('gb_bau_unterfuehrung_01')} x={i} y={j} width={1} height={1} preserveAspectRatio="none" pointerEvents="none" transform={`rotate(${d * 90} ${i + 0.5} ${j + 0.5})`} />
}

/** Viadukt: unter dem Gleis Steinbögen, gezeichnet entlang der Punkte des Gleises (Breite und Bögen gewählt) */
export function ViaduktBild({ punkte }: { punkte: Array<{ x: number; y: number; w: number }> }) {
  if (punkte.length < 2) return null
  const lin = (o: number) => punkte.map((q, k) => `${k ? 'L' : 'M'}${(q.x - Math.sin(q.w) * o).toFixed(3)},${(q.y + Math.cos(q.w) * o).toFixed(3)}`).join(' ')
  const d = lin(0)
  return (
    <g pointerEvents="none">
      <path d={d} transform="translate(0.05 0.08)" fill="none" stroke="rgba(0,0,0,.22)" strokeWidth={0.46} />
      <path d={d} fill="none" stroke="#b9ab92" strokeWidth={0.44} />
      {/* Steinfugen quer und die Bögen als dunkle Halbkreise am Rand */}
      <path d={d} fill="none" stroke="#9c8e76" strokeWidth={0.44} strokeDasharray="0.02 0.1" />
      <path d={lin(0.2)} fill="none" stroke="#6e624f" strokeWidth={0.03} strokeDasharray="0.14 0.06" />
      <path d={lin(-0.2)} fill="none" stroke="#6e624f" strokeWidth={0.03} strokeDasharray="0.14 0.06" />
    </g>
  )
}

/** Drehscheibe: eine runde Grube mit drei Gleisen hinaus, die Bühne zeigt zum gestellten Gleis (Stellung 0 gerade, 1 rechts, 2 links) */
export function DrehscheibeBild({ f, i, j }: { f: Feld; i: number; j: number }) {
  const g = f.gleis!, cx = i + 0.5, cy = j + 0.5
  const ziel = [0, 1, 3][g.stellung ?? 0], winkel = (((ziel + g.dreh) % 4) * 90) - 90
  // seit 2026-12-05 Michaels Bilder: die Grube mit den vier Gleisstücken über das ganze Feld, darauf die Bühne, die sich dreht (Länge gewählt)
  const lang = 0.72, m = masse('gb_bau_drehscheibe_buehne_01'), hoch = m ? (lang * m.h) / m.w : 0.17
  return (
    <g pointerEvents="none">
      <image href={bild('gb_bau_drehscheibe_01')} x={i} y={j} width={1} height={1} preserveAspectRatio="none" />
      <g transform={`rotate(${winkel} ${cx} ${cy})`}>
        <rect x={cx - lang / 2} y={cy - hoch / 2} width={lang} height={hoch} fill="rgba(0,0,0,.25)" transform="translate(0.02 0.03)" />
        <image href={bild('gb_bau_drehscheibe_buehne_01')} x={cx - lang / 2} y={cy - hoch / 2} width={lang} height={hoch} preserveAspectRatio="none" />
      </g>
    </g>
  )
}

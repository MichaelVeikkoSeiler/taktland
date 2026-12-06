/**
 * Zoom und Verschieben für das Brett von «Bahnhof gestalten» (Koordinator, 2026-12-06: «damit Level 5 gut baubar ist»): zwei Finger zoomen und
 * verschieben, die Knöpfe + und − zoomen um die Mitte, ein Knopf schaltet das Vollbild. Mit einem Finger wird weiter gebaut; beginnt ein zweiter
 * Finger, meldet onZweiFinger, damit der begonnene Strich zurückgenommen wird. Mausrad mit Strg zoomt, mit gedrückter Maus und Leertaste nichts
 * Besonderes: am Desktop reichen die Knöpfe. Grenzen gewählt.
 */
import { useRef, useState, type ReactNode, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react'

const MAX = 3.5
interface Sicht { s: number; x: number; y: number }

export function BahnhofBauZoom({ children, onZweiFinger, voll, setVoll, verschiebenMitEinem }: {
  children: ReactNode; onZweiFinger?: () => void; voll: boolean; setVoll: (v: boolean) => void
  /** ohne Werkzeug (im Betrieb) verschiebt auch ein Finger */
  verschiebenMitEinem: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const [sicht, setSicht] = useState<Sicht>({ s: 1, x: 0, y: 0 })
  const finger = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef<{ d: number; mx: number; my: number; v: Sicht; einer: boolean } | null>(null)
  const bewegt = useRef(false)

  const begrenzt = (v: Sicht): Sicht => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return v
    const s = Math.max(1, Math.min(MAX, v.s))
    return { s, x: Math.min(0, Math.max(r.width - r.width * s, v.x)), y: Math.min(0, Math.max(r.height - r.height * s, v.y)) }
  }
  const zoomUm = (faktor: number, mx?: number, my?: number) => setSicht((v) => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return v
    const cx = mx ?? r.width / 2, cy = my ?? r.height / 2, s = Math.max(1, Math.min(MAX, v.s * faktor))
    const px = (cx - v.x) / v.s, py = (cy - v.y) / v.s
    return begrenzt({ s, x: cx - px * s, y: cy - py * s })
  })

  const lage = (e: RPointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const neuStart = () => {
    const f = [...finger.current.values()]
    if (f.length >= 2) {
      const [a, b] = f
      start.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, v: sicht, einer: false }
    } else if (f.length === 1 && verschiebenMitEinem && sicht.s > 1) {
      start.current = { d: 1, mx: f[0].x, my: f[0].y, v: sicht, einer: true }
    } else start.current = null
  }
  const runter = (e: RPointerEvent) => {
    if (e.pointerType === 'mouse' && !verschiebenMitEinem) return
    finger.current.set(e.pointerId, lage(e))
    if (finger.current.size === 2) {
      onZweiFinger?.()
      // das Brett soll den zweiten Finger nicht als Bauen sehen
      e.stopPropagation()
    }
    bewegt.current = false
    neuStart()
  }
  const bewegen = (e: RPointerEvent) => {
    if (!finger.current.has(e.pointerId)) return
    finger.current.set(e.pointerId, lage(e))
    const st = start.current
    if (!st) return
    const f = [...finger.current.values()]
    if (!st.einer && f.length >= 2) {
      e.stopPropagation()
      const [a, b] = f, d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      const s = Math.max(1, Math.min(MAX, st.v.s * d / st.d)), px = (st.mx - st.v.x) / st.v.s, py = (st.my - st.v.y) / st.v.s
      setSicht(begrenzt({ s, x: mx - px * s, y: my - py * s }))
    } else if (st.einer) {
      const dx = f[0].x - st.mx, dy = f[0].y - st.my
      if (Math.hypot(dx, dy) > 6) bewegt.current = true
      setSicht(begrenzt({ s: st.v.s, x: st.v.x + dx, y: st.v.y + dy }))
    }
  }
  const los = (e: RPointerEvent) => {
    finger.current.delete(e.pointerId)
    neuStart()
  }
  const rad = (e: RWheelEvent) => {
    if (!e.ctrlKey) return
    e.preventDefault()
    const r = box.current!.getBoundingClientRect()
    zoomUm(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top)
  }

  const knopf = 'flex size-9 items-center justify-center rounded-lg border border-sbb-cloud bg-white/90 text-lg font-bold text-sbb-black shadow-sm hover:border-sbb-black disabled:opacity-40 dark:border-sbb-iron dark:bg-sbb-midnight/90 dark:text-sbb-white'
  return (
    <div className="relative">
      <div ref={box} className="relative overflow-hidden rounded-lg" style={{ touchAction: sicht.s > 1 || !verschiebenMitEinem ? 'none' : 'pan-y' }}
           onPointerDownCapture={runter} onPointerMoveCapture={bewegen} onPointerUpCapture={los} onPointerCancelCapture={los} onWheel={rad}
           onClickCapture={(e) => { if (bewegt.current) { e.stopPropagation(); bewegt.current = false } }}>
        <div style={{ transform: `translate(${sicht.x}px, ${sicht.y}px) scale(${sicht.s})`, transformOrigin: '0 0' }}>{children}</div>
      </div>
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        <button type="button" className={knopf} aria-label="Hineinzoomen" disabled={sicht.s >= MAX} onClick={() => zoomUm(1.4)}>+</button>
        <button type="button" className={knopf} aria-label="Hinauszoomen" disabled={sicht.s <= 1} onClick={() => zoomUm(1 / 1.4)}>−</button>
        <button type="button" className={knopf} aria-label={voll ? 'Vollbild schliessen' : 'Vollbild'} onClick={() => setVoll(!voll)}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {voll ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </svg>
        </button>
      </div>
    </div>
  )
}

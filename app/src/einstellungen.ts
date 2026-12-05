import { useSyncExternalStore } from 'react'

/**
 * Persönliche Einstellungen (Michael, 2026-10-01): Bildschirm wach halten beim
 * Fahren, Schriftgrösse und Schriftart. Sie bleiben auf diesem Gerät.
 */
export type Groesse = 'normal' | 'gross' | 'sehrgross'
export type Schrift = 'helvetica' | 'system'
/** Hell oder dunkel: wie das Gerät, oder fest (seit 2026-12-05, Michael: Dunkelmodus des Handys «dazu der Schalter in den Einstellungen» ist «in Ordnung») */
export type Darstellung = 'geraet' | 'hell' | 'dunkel'
export interface Einstellungen { wach: boolean; groesse: Groesse; schrift: Schrift; darstellung: Darstellung }
export const DARSTELLUNGEN: Record<Darstellung, { text: string }> = { geraet: { text: 'Wie Gerät' }, hell: { text: 'Hell' }, dunkel: { text: 'Dunkel' } }

const SCHLUESSEL = 'taktland.einstellungen.v1'

/** Schriftgrösse als Anteil der Grundgrösse; alle Masse der App hängen daran (rem) */
export const GROESSEN: Record<Groesse, { text: string; prozent: number }> = {
  // «Basic» statt «Normal» (Michael, 2026-10-01: wer gross wählt, ist nicht «nicht normal»)
  normal: { text: 'Basic', prozent: 100 },
  gross: { text: 'Gross', prozent: 112.5 },
  sehrgross: { text: 'Sehr gross', prozent: 125 },
}

/**
 * Zwei Schriften, keine geladen: Helvetica, wo das Gerät sie hat, sonst die Schrift des Handys, und die Schrift des Handys (auf Android meist
 * Roboto, auf dem iPhone San Francisco). Seit 2026-11-26 ohne Space Grotesk und Serifenschrift, ohne Arial (Michael: «Schriftart nur noch auf
 * Helvetica beschränken (Default) sonst Schrift des Handys»); wer eine der beiden gewählt hatte, liest wieder Helvetica
 */
export const SCHRIFTEN: Record<Schrift, { text: string; familie: string }> = {
  helvetica: { text: 'Helvetica', familie: 'Helvetica, "Helvetica Neue", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  system: { text: 'Schrift des Handys', familie: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
}

let stand: Einstellungen = lesen()
const hoerer = new Set<() => void>()

function lesen(): Einstellungen {
  let x: Record<string, unknown> = {}
  try { x = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') } catch { /* Standard */ }
  return {
    wach: x.wach !== false,
    groesse: (Object.keys(GROESSEN) as Groesse[]).includes(x.groesse as Groesse) ? x.groesse as Groesse : 'normal',
    schrift: (Object.keys(SCHRIFTEN) as Schrift[]).includes(x.schrift as Schrift) ? x.schrift as Schrift : 'helvetica',
    darstellung: (Object.keys(DARSTELLUNGEN) as Darstellung[]).includes(x.darstellung as Darstellung) ? x.darstellung as Darstellung : 'geraet',
  }
}

const geraetDunkel = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
/** ob die App gerade dunkel ist (Einstellung oder, mit «Wie Gerät», das Gerät) */
export function istDunkel(): boolean { return stand.darstellung === 'dunkel' || (stand.darstellung === 'geraet' && geraetDunkel()) }
let dunkelStand = false
const dunkelHoerer = new Set<() => void>()
/** ob die App dunkel ist, folgt dem Schalter und dem Wechsel am Gerät */
export function useDunkel(): boolean {
  return useSyncExternalStore((h) => { dunkelHoerer.add(h); return () => dunkelHoerer.delete(h) }, () => dunkelStand)
}
let mediaGehoert = false

/** Schriftgrösse, Schriftart und hell oder dunkel auf die ganze Seite legen; dunkel als Klasse .dark auf html (Tailwind, @custom-variant in index.css) */
export function anwenden() {
  const h = document.documentElement
  const d = istDunkel()
  h.classList.toggle('dark', d)
  h.style.colorScheme = d ? 'dark' : 'light'
  if (d !== dunkelStand) { dunkelStand = d; dunkelHoerer.forEach((f) => f()) }
  if (!mediaGehoert && typeof matchMedia === 'function') { mediaGehoert = true; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', anwenden) }
  h.style.fontSize = stand.groesse === 'normal' ? '' : `${GROESSEN[stand.groesse].prozent}%`
  h.style.setProperty('--font-sans', SCHRIFTEN[stand.schrift].familie)
}

export function einstellungenSetzen(neu: Partial<Einstellungen>) {
  stand = { ...stand, ...neu }
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)) } catch { /* nur für jetzt */ }
  anwenden()
  hoerer.forEach((h) => h())
}

export function useEinstellungen(): Einstellungen {
  return useSyncExternalStore((h) => { hoerer.add(h); return () => hoerer.delete(h) }, () => stand)
}

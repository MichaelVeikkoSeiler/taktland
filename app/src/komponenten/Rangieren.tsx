/**
 * Rangieren (Spielidee 3 in docs/spielideen.md; Michael, 2026-12-06: «Alles was du baust darf nur ich sehen»): ein Rangierrätsel wie das «Inglenook» der
 * Modellbahner. Ein Ausziehgleis mit der Lok, über Weichen zwei oder drei Stumpengleise; die Lok fährt mit den Wagen, die an ihr hängen, in ein Gleis, kuppelt
 * dort an und fährt mit so vielen zurück, wie man will. Gleisanlage, Wagen und Rätsel sind erfunden, die Bilder von Loks und Wagen sind die des Gleisbaus
 * (assets/gleisbau/zug/seite_*.webp, im Massstab von masse_seite.json). Logik und Suche der Bestlösung in src/rangieren.ts. Masse, Farben, Tempi gewählt.
 */
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'
import { Klappe } from './Klappe'
import { SPIELEN_KNOPF } from './SpielKnopf'
import { SpielVerlauf } from './SpielVerlauf'
import { partieMerken } from '../spielverlauf'
import { abfahrtsPfiff, antwortTon, knopfTon, reiterTon, zuggeraeuschAus, zuggeraeuschTempo } from '../audio'
import { useDunkel } from '../einstellungen'
import {
  type Fortschritt, fortschrittLesen, fortschrittSchreiben, geloest, offen, punkteVon, RAETSEL, type Raetsel, type Stellung, sterneVon, sucheVon, WAGEN, type WagenArt, zufallsRaetsel,
  type ZufallGroesse, ZUFALL_GROESSEN,
} from '../rangieren'
import MASSE_SEITE from '../assets/gleisbau/zug/masse_seite.json'

const SEITE = import.meta.glob<string>('../assets/gleisbau/zug/seite_*.webp', { eager: true, import: 'default' })
const bildVon = (name: string) => SEITE[`../assets/gleisbau/zug/seite_${name}.webp`]
const MASSE = MASSE_SEITE as Record<string, { w: number; h: number; koerper: number[] }>
/** die Rangierlok: die gelbe «Murmeli» des Gleisbaus */
const LOK = 'lok_murmeli'
/** ein Platz im Gleis, in Bildpunkten der Vorlagen: knapp länger als der längste Wagen (Personenwagen 508), seit der zweiten Runde enger, damit die Wagen grösser sind */
const PLATZ_VORLAGE = 515
/** die Lok braucht weniger als einen Platz */
const LOK_PLATZ = (MASSE[LOK].w + 24) / PLATZ_VORLAGE
/** Länge der Weichen in Plätzen */
const WEICHE = 0.7
/** grösster Platz in Bildpunkten (am Desktop), im Kindermodus grösser */
const PLATZ_HOECHSTENS = { normal: 104, kind: 128 }
/**
 * «Grösser» (zweite Runde, Wunsch: auf dem Handy grössere Wagen): passt die ganze Anlage nur mit Plätzen unter GROSS_AB in die Breite, zeigt das Brett
 * die Wagen mit GROSS_U und lässt sich seitwärts schieben; während der Fahrt folgt es der Lok. Ein Knopf schaltet zur ganzen Anlage zurück. Gewählt.
 */
const GROSS_U = { normal: 86, kind: 104 }, GROSS_AB = { normal: 70, kind: 92 }
/** Tempo der Lok in Plätzen je Sekunde und kürzeste Fahrt */
const TEMPO = 2.6, FAHRT_MIN_MS = 450
/** Lücke zwischen abgekuppelten Wagen, in Plätzen */
const LUECKE = 0.14
/** Abstand des letzten Wagens zum Bogen, wenn der Zug im Ausziehgleis steht, in Plätzen */
const AUSZIEH_ABSTAND = 0.12

interface Lage {
  /** −1: Lok im Ausziehgleis, sonst im Gleis j */
  ort: number
  /** am Ausziehgleis der Zug an der Lok; in einem Gleis alles, woran die Lok steht (der Zug und die Wagen des Gleises) */
  zug: WagenArt[]
  gleise: WagenArt[][]
  /** in einem Gleis: so viele Wagen hängen an der Lok */
  k: number
  fahrten: number
}
const startLage = (r: Raetsel): Lage => ({ ort: -1, zug: [...r.start.zug], gleise: r.start.gleise.map((g) => [...g]), k: r.start.zug.length, fahrten: 0 })

interface Fahrt {
  j: number
  /** was an der Lok hängt */
  gruppe: WagenArt[]
  /** Anfang des Lokplatzes, in Bildpunkten, von und nach */
  von: number; nach: number
  /** stehende Wagen je Gleis während der Fahrt */
  stehen: WagenArt[][]
  t0: number; dauer: number
  fertig: () => void
}

const glatt = (t: number) => t * t * (3 - 2 * t)
const weich = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)
const ROT = '#a8102e', ROT_DUNKEL = '#d63a55'

export function Rangieren() {
  const dunkel = useDunkel()
  const [fort, setFort] = useState<Fortschritt>(fortschrittLesen)
  const kind = fort.kind
  const [wahl, setWahl] = useState<string>(() => fort.zuletzt ?? RAETSEL[0].id)
  const [zufallGroesse, setZufallGroesse] = useState<ZufallGroesse>('mittel')
  const [raetsel, setRaetsel] = useState<Raetsel | null>(null)
  const [lage, setLage] = useState<Lage | null>(null)
  const [verlauf, setVerlauf] = useState<Lage[]>([])
  const [fahrt, setFahrt] = useState<Fahrt | null>(null)
  const [jetzt, setJetzt] = useState(0)
  const [meldung, setMeldung] = useState<string | null>(null)
  const [fertig, setFertig] = useState(false)
  const brettRef = useRef<HTMLDivElement | null>(null)
  const schiebRef = useRef<HTMLDivElement | null>(null)
  const [breite, setBreite] = useState(360)
  /** grosse Wagen zum Schieben: null heisst «von selbst» (wenn die ganze Anlage zu klein würde) */
  const [grossWahl, setGrossWahl] = useState<boolean | null>(null)
  /** der Tipp: ein Gleis (−1 Ausziehgleis) oder ein Fahrzeug im Gleis der Lok (0 die Lok, i der i-te Wagen), mit Text */
  const [tipp, setTipp] = useState<{ gleis?: number; fahrzeug?: number; text: string } | null>(null)
  const [tippGenutzt, setTippGenutzt] = useState(false)
  const [rechnet, setRechnet] = useState(false)

  const fortSetzen = (f: Partial<Fortschritt>) => setFort((alt) => { const n = { ...alt, ...f }; fortschrittSchreiben(n); return n })

  useEffect(() => {
    const el = brettRef.current
    if (!el) return
    const neu = () => setBreite(el.clientWidth)
    neu()
    const ro = new ResizeObserver(neu); ro.observe(el)
    return () => ro.disconnect()
  }, [raetsel])

  // die Fahrt: je Bild die Zeit, am Ende die neue Lage
  useEffect(() => {
    if (!fahrt) return
    let id = 0
    const schritt = () => {
      const t = performance.now()
      setJetzt(t)
      const anteil = Math.min(1, (t - fahrt.t0) / fahrt.dauer)
      // das Rollen: am lautesten in der Mitte der Fahrt
      zuggeraeuschTempo(3 * Math.sin(Math.PI * anteil) + 0.6, ((1 - anteil) * fahrt.dauer) / 1000, null, 0.55, true, 'diesel')
      if (anteil >= 1) { fahrt.fertig(); return }
      id = requestAnimationFrame(schritt)
    }
    id = requestAnimationFrame(schritt)
    return () => cancelAnimationFrame(id)
  }, [fahrt])
  useEffect(() => () => zuggeraeuschAus(), [])

  const starten = (r: Raetsel) => {
    setRaetsel(r); setLage(startLage(r)); setVerlauf([]); setFahrt(null); setMeldung(null); setFertig(false); setTipp(null); setTippGenutzt(false)
    window.setTimeout(() => brettRef.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 60)
  }
  // ein gesperrtes Rätsel gilt nicht als Wahl (etwa nach dem Wechsel aus dem Kindermodus)
  const wahlNr = RAETSEL.findIndex((x) => x.id === wahl)
  const wahlGilt = wahl === 'zufall' || (wahlNr >= 0 && offen(fort, wahlNr)) ? wahl : RAETSEL[0].id
  const spielen = () => {
    const r = wahlGilt === 'zufall' ? zufallsRaetsel(zufallGroesse) : RAETSEL.find((x) => x.id === wahlGilt) ?? RAETSEL[0]
    fortSetzen({ zuletzt: wahlGilt })
    starten(r)
  }

  // ---- Geometrie -------------------------------------------------------------------------------------------------------------------------
  /*
   * Die Anlage als Kehre, damit sie auf dem Handy breit genug Platz hat: oben das Ausziehgleis, rechts ein Bogen hinunter, darunter nach links Gleis 1
   * und, über Weichen gleich nach dem Bogen, die übrigen Gleise. Alles läuft auf einem Weg s (in Bildpunkten): 0 am Prellbock des Ausziehgleises, dann
   * der Bogen, dann im Gleis nach links bis zu dessen Prellbock. Die Fahrzeuge stehen aufrecht; nach dem Bogen fahren sie nach links (gespiegelt).
   */
  const g = useMemo(() => {
    if (!raetsel || breite < 100) return null
    const a = raetsel.anlage
    const laengstes = Math.max(...a.gleise)
    const weiche = a.gleise.length > 1 ? WEICHE : 0.25
    const auszieh = LOK_PLATZ + a.auszieh + 0.1
    const breitestes = Math.max(laengstes + weiche, auszieh)
    const kH = Math.max(...[LOK, ...Object.values(WAGEN).map((w) => w.bild)].map((n) => MASSE[n].h)) / PLATZ_VORLAGE
    // Breite = U · (Rand + breitestes + Rand) + Radius, Radius = (kH · U + 30) / 2
    const passt = Math.min(kind ? PLATZ_HOECHSTENS.kind : PLATZ_HOECHSTENS.normal, (breite - 4 - 15) / (0.15 + breitestes + 0.15 + kH / 2))
    const grossU = kind ? GROSS_U.kind : GROSS_U.normal
    const grossMoeglich = passt < grossU - 4
    const gross = grossMoeglich && (grossWahl ?? passt < (kind ? GROSS_AB.kind : GROSS_AB.normal))
    const U = gross ? grossU : passt
    const bildH = (name: string) => (MASSE[name].h / PLATZ_VORLAGE) * U
    const bildL = (name: string) => (MASSE[name].w / PLATZ_VORLAGE) * U
    const zeile = kH * U + 32
    const r = zeile / 2
    const xJ = (0.15 + breitestes) * U
    const xA = xJ - auszieh * U
    const Lh = xJ - xA, bogen = Math.PI * r, Z = weiche * U
    const y0 = 8 + kH * U
    // Zeilen: 0 Ausziehgleis, 1 Gleis 1, dann die übrigen Gleise
    const yZeile = (z: number) => y0 + z * zeile
    const yGleis = (j: number) => yZeile(j + 1)
    const ende = a.gleise.map((c) => Lh + bogen + Z + c * U)
    const xBei = (s: number) => (s <= Lh ? xA + s : s >= Lh + bogen ? xJ - (s - Lh - bogen) : xJ + r * Math.sin((s - Lh) / r))
    const punkt = (j: number, s: number): { x: number; y: number; teil: 'auszieh' | 'bogen' | 'gleis' } => {
      if (s <= Lh) return { x: xA + s, y: y0, teil: 'auszieh' }
      if (s < Lh + bogen) { const t = (s - Lh) / r; return { x: xJ + r * Math.sin(t), y: y0 + r - r * Math.cos(t), teil: 'bogen' } }
      const u = s - Lh - bogen, y1 = yGleis(0)
      const y = j === 0 || u >= Z ? yGleis(j) : y1 + (yGleis(j) - y1) * glatt(u / Z)
      return { x: xJ - u, y, teil: 'gleis' }
    }
    const hoehe = yGleis(a.gleise.length - 1) + 24
    return { U, bildH, bildL, xH0: 0.05 * U, xA, xJ, Lh, bogen, Z, ende, y0, yGleis, hoehe, punkt, xBei, breiteSvg: xJ + r + 0.15 * U, zeile, r, gross, grossMoeglich }
  }, [raetsel, breite, kind, grossWahl])
  // ---- Fahren ----------------------------------------------------------------------------------------------------------------------------
  /** Anfang des Lokplatzes, wenn die Lok im Gleis j an n Wagen steht und k davon an ihr hängen */
  const lokImGleis = useCallback((j: number, n: number, k: number) => {
    if (!g) return 0
    return g.ende[j] - n * g.U - (k < n ? LUECKE * g.U : 0) - LOK_PLATZ * g.U
  }, [g])
  /**
   * Anfang des Lokplatzes im Ausziehgleis mit n Wagen: nur so weit hinein wie nötig, der letzte Wagen knapp vor dem Bogen (Michael, 2026-12-07: «Nur soweit
   * ins Ausziehgleis fahren wie nötig»); vorher stand die Lok immer am Prellbock. Abstand zum Bogen gewählt.
   */
  const lokImAuszieh = useCallback((n: number) => {
    if (!g) return 0
    return Math.max(g.xH0, g.Lh - AUSZIEH_ABSTAND * g.U - (LOK_PLATZ + n) * g.U)
  }, [g])

  // mit «Grösser» folgt das Brett der Lok: während der Fahrt bei jedem Bild, sonst nach jeder Änderung sanft
  useEffect(() => {
    const el = schiebRef.current
    if (!g?.gross || !el || !lage) return
    let s: number, j: number
    if (fahrt) { const t = Math.min(1, Math.max(0, (jetzt - fahrt.t0) / fahrt.dauer)); s = fahrt.von + (fahrt.nach - fahrt.von) * weich(t); j = fahrt.j }
    else if (lage.ort < 0) { s = lokImAuszieh(lage.zug.length); j = 0 } else { s = lokImGleis(lage.ort, lage.zug.length, lage.k); j = lage.ort }
    const x = g.punkt(j, s + (LOK_PLATZ * g.U) / 2).x - el.clientWidth / 2
    if (fahrt) el.scrollLeft = x
    else el.scrollTo({ left: x, behavior: 'smooth' })
  }, [jetzt, fahrt, lage, g, lokImGleis, lokImAuszieh])


  const fahren = (f: Omit<Fahrt, 't0' | 'dauer' | 'fertig'>, dann: () => void) => {
    if (!g) return
    const weg = Math.abs(f.nach - f.von) / g.U
    const dauer = Math.max(FAHRT_MIN_MS, (weg / TEMPO) * 1000 + 250)
    setFahrt({ ...f, t0: performance.now(), dauer, fertig: dann })
  }

  /** Sterne nach Fahrten; mit Tipp einer weniger, mindestens einer */
  const sterneMit = (fahrten: number) => (raetsel ? Math.max(1, sterneVon(fahrten, raetsel.beste) - (tippGenutzt ? 1 : 0)) : 1)

  /** der Tipp: die nächste Fahrt der besten Lösung von hier aus (Breitensuche, bei acht Wagen bis etwa eine Sekunde) */
  const tippGeben = () => {
    if (!lage || !raetsel || fahrt || fertig || rechnet) return
    setRechnet(true); setMeldung(null); reiterTon()
    const l = lage, a = raetsel.anlage
    window.setTimeout(() => {
      let t: { gleis?: number; fahrzeug?: number; text: string } = { text: 'Von hier aus findet das Spiel keine Lösung. Mach eine Fahrt rückgängig.' }
      if (l.ort < 0) {
        const b = sucheVon(a, [{ zug: l.zug, gleise: l.gleise }], raetsel.ziel, 4_000_000)
        if (b && b.weg.length) t = { gleis: b.weg[0][0], text: `Fahre in Gleis ${b.weg[0][0] + 1}. Von hier aus reichen noch ${b.fahrten} ${b.fahrten === 1 ? 'Fahrt' : 'Fahrten'}.` }
      } else {
        // jede erlaubte Wahl beim Abkuppeln ist ein Anfang
        const j = l.ort, ks: number[] = [], starts: Stellung[] = []
        for (let k = Math.max(0, l.zug.length - a.gleise[j]); k <= Math.min(l.zug.length, a.auszieh); k++) {
          ks.push(k); starts.push({ zug: l.zug.slice(0, k), gleise: l.gleise.map((x, i) => (i === j ? l.zug.slice(k) : x)) })
        }
        const b = sucheVon(a, starts, raetsel.ziel, 4_000_000)
        if (b) {
          const k = ks[b.start]
          const weiter = b.weg.length ? `in Gleis ${b.weg[0][0] + 1}` : 'ins Ausziehgleis'
          if (k !== l.k) t = { fahrzeug: k, text: k === 0 ? 'Lass alle Wagen hier stehen: Tippe die Lok an.' : `Nimm ${k === 1 ? '1 Wagen' : `${k} Wagen`} mit: Tippe den blinkenden Wagen an.` }
          else t = { gleis: b.weg.length ? b.weg[0][0] : -1, text: `Richtig angekuppelt. Fahre ${weiter}.` }
        }
      }
      setTipp(t); setTippGenutzt(true); setRechnet(false)
    }, 30)
  }

  /** nach jeder Fahrt aus einem Gleis: ist der Auftrag erfüllt? */
  const pruefen = (l: Lage) => {
    if (!raetsel || l.ort === 0 || !geloest(l.gleise, raetsel.ziel)) return false
    setFertig(true)
    const beste = raetsel.beste
    const st = sterneMit(l.fahrten)
    window.setTimeout(() => antwortTon(!kind && st === 3 ? 'bestwert' : 'richtig'), 200)
    if (!kind) {
      // mit Tipp drei Viertel der Punkte (gewählt)
      partieMerken('rangieren', Math.round(punkteVon(l.fahrten, beste) * (tippGenutzt ? 0.75 : 1)), 100,
        `${raetsel.titel} · ${l.fahrten} Fahrten${tippGenutzt ? ' · mit Tipp' : ''}`)
      if (raetsel.id !== 'zufall') {
        setFort((alt) => {
          const b = alt.beste[raetsel.id], s0 = alt.sterne[raetsel.id] ?? 0
          const n = { ...alt, beste: { ...alt.beste, [raetsel.id]: b === undefined ? l.fahrten : Math.min(b, l.fahrten) }, sterne: { ...alt.sterne, [raetsel.id]: Math.max(s0, st) } }
          fortschrittSchreiben(n); return n
        })
      }
    }
    return true
  }

  /** aus dem Gleis zurück ins Ausziehgleis; dann (wenn nicht fertig) weiter */
  const hinaus = (l: Lage, dann?: (neu: Lage) => void) => {
    if (!g || !raetsel || l.ort < 0) return
    const j = l.ort
    const mit = l.zug.slice(0, l.k), bleiben = l.zug.slice(l.k)
    if (mit.length > raetsel.anlage.auszieh) {
      antwortTon('falsch')
      setMeldung(`Ins Ausziehgleis passen höchstens ${raetsel.anlage.auszieh} Wagen. Tippe den letzten Wagen an, den die Lok mitnehmen soll.`)
      return
    }
    if (bleiben.length > raetsel.anlage.gleise[j]) {
      antwortTon('falsch')
      setMeldung(`Auf Gleis ${j + 1} ist nur Platz für ${raetsel.anlage.gleise[j]} Wagen. Die Lok muss mehr Wagen mitnehmen.`)
      return
    }
    setMeldung(null)
    setVerlauf((v) => [...v, l])
    const stehen = l.gleise.map((x, i) => (i === j ? bleiben : x))
    fahren({ j, gruppe: mit, von: lokImGleis(j, l.zug.length, l.k), nach: lokImAuszieh(mit.length), stehen }, () => {
      const neu: Lage = { ort: -1, zug: mit, gleise: stehen, k: mit.length, fahrten: l.fahrten }
      setFahrt(null); setLage(neu); zuggeraeuschAus()
      if (pruefen(neu)) return
      dann?.(neu)
    })
  }

  /** aus dem Ausziehgleis ins Gleis j */
  const hinein = (l: Lage, j: number) => {
    if (!g) return
    setMeldung(null)
    const stehen = l.gleise
    const n = l.zug.length + stehen[j].length
    abfahrtsPfiff(0.45)
    fahren({ j, gruppe: l.zug, von: lokImAuszieh(l.zug.length), nach: lokImGleis(j, n, n), stehen }, () => {
      const neu: Lage = { ort: j, zug: [...l.zug, ...stehen[j]], gleise: stehen.map((x, i) => (i === j ? [] : x)), k: n, fahrten: l.fahrten + 1 }
      setFahrt(null); setLage(neu); zuggeraeuschAus()
      // Puffer und Kupplung: zwei Anschläge kurz nacheinander
      if (stehen[j].length) { knopfTon(false); window.setTimeout(() => knopfTon(true), 90) }
    })
  }

  const gleisTippen = (ziel: number) => {
    if (!lage || fahrt || fertig || !raetsel) return
    setTipp(null)
    if (lage.ort === ziel) {
      if (ziel >= 0) setMeldung('Die Lok steht schon hier. Tippe den letzten Wagen an, den sie mitnehmen soll, und dann ein anderes Gleis.')
      return
    }
    if (lage.ort < 0) { setVerlauf((v) => [...v, lage]); hinein(lage, ziel); return }
    if (ziel < 0) { hinaus(lage); return }
    // von Gleis zu Gleis: zuerst ins Ausziehgleis, dann hinein
    hinaus(lage, (neu) => hinein(neu, ziel))
  }

  const kuppeln = (k: number) => {
    if (!lage || fahrt || fertig || lage.ort < 0) return
    // nochmals denselben Wagen antippen: wieder alle ankuppeln
    const neuK = k === lage.k ? lage.zug.length : k
    if (neuK === lage.k) return
    knopfTon(neuK > lage.k)
    setMeldung(null); setTipp(null)
    setLage({ ...lage, k: neuK })
  }

  const rueckgaengig = () => {
    if (fahrt || !verlauf.length) return
    const alt = verlauf[verlauf.length - 1]
    setVerlauf((v) => v.slice(0, -1)); setLage(alt); setMeldung(null); setFertig(false); setTipp(null); reiterTon()
  }

  // ---- Zeichnen -------------------------------------------------------------------------------------------------------------------------
  /** ein Fahrzeug auf dem Weg ab s, in einem Platz der Länge platz; aufrecht, nach dem Bogen gespiegelt, auf den Weichen leicht geneigt */
  const wagenBild = (key: string, name: string, slot: number, platz: number, j: number,
    o: { blass?: boolean; tippen?: () => void; label?: string; geist?: boolean } = {}) => {
    if (!g) return null
    const l = g.bildL(name), h = g.bildH(name)
    const sm = slot + platz / 2
    const a = g.punkt(j, sm - l / 2), b = g.punkt(j, sm + l / 2), m = g.punkt(j, sm)
    const gespiegelt = m.teil === 'gleis' || (m.teil === 'bogen' && sm - g.Lh > g.bogen / 2)
    let cx = m.x, cy = m.y, winkel = 0
    if (a.teil === b.teil && a.teil !== 'bogen') {
      const li = gespiegelt ? b : a, re = gespiegelt ? a : b
      cx = (li.x + re.x) / 2; cy = (li.y + re.y) / 2
      winkel = (Math.atan2(re.y - li.y, re.x - li.x) * 180) / Math.PI
    }
    const nacht = dunkel && !o.geist
    const tippen = o.tippen
    return (
      <g key={key} transform={`translate(${cx} ${cy}) rotate(${winkel})`} opacity={o.geist ? (dunkel ? 0.16 : 0.22) : o.blass ? 0.55 : 1}
         onClick={tippen ? (e) => { e.stopPropagation(); tippen() } : undefined}
         style={{ cursor: tippen ? 'pointer' : undefined, pointerEvents: tippen ? 'auto' : 'none' }}
         role={tippen ? 'button' : undefined} aria-label={o.label} tabIndex={tippen ? 0 : undefined}
         onKeyDown={tippen ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tippen() } } : undefined}>
        {tippen && <rect x={-l / 2 - 4} y={-h - 10} width={l + 8} height={h + 18} fill="transparent" />}
        <image href={bildVon(name)} x={-l / 2} y={-h + 1.5} width={l} height={h} preserveAspectRatio="none" transform={gespiegelt ? 'scale(-1 1)' : undefined}
               style={nacht ? { filter: 'brightness(0.62) saturate(0.85)' } : o.geist ? { filter: 'grayscale(1)' } : undefined} />
      </g>
    )
  }

  /** die Lok mit dem Zug an ihr, ab dem Lokplatz s, im Gleis j; k: so viele hängen an (die übrigen mit Lücke dahinter) */
  const zugZeichnen = (s: number, j: number, wagen: WagenArt[], k: number, aktiv: boolean, faehrt: boolean) => {
    if (!g) return null
    const teile: ReactNode[] = []
    const lokL = g.bildL(LOK)
    // Licht der Lok bei Nacht: an ihrem freien Ende (vom Zug weg), ein Kegel und die Lampen; im Bogen ohne Kegel
    if (dunkel) {
      const sA = s + (LOK_PLATZ * g.U - lokL) / 2, sB = sA + lokL
      const p = g.punkt(j, sA), q = g.punkt(j, sB)
      const y = p.y - g.bildH(LOK) * 0.3, rich = p.teil === 'auszieh' ? -1 : 1
      teile.push(<g key="licht" pointerEvents="none">
        {p.teil !== 'bogen' && <path d={`M${p.x} ${y} L${p.x + rich * 2.2 * g.U} ${y - 0.4 * g.U} L${p.x + rich * 2.2 * g.U} ${y + 0.45 * g.U} Z`}
                                     fill={rich < 0 ? 'url(#ra-kegel-l)' : 'url(#ra-kegel-r)'} opacity={faehrt ? 0.9 : 0.6} />}
        <circle cx={p.x} cy={y} r={0.1 * g.U} fill="url(#ra-lampe)" />
        {!wagen.length && <circle cx={q.x} cy={q.y - g.bildH(LOK) * 0.3} r={0.08 * g.U} fill="url(#ra-rot)" />}
      </g>)
    }
    teile.push(wagenBild('lok', LOK, s, LOK_PLATZ * g.U, j, { tippen: aktiv ? () => kuppeln(0) : undefined, label: aktiv ? 'Lok: alle Wagen abkuppeln' : undefined }))
    let x = s + LOK_PLATZ * g.U
    wagen.forEach((w, i) => {
      if (i === k) x += LUECKE * g.U
      // Kupplung zwischen zwei Fahrzeugen, die aneinander hängen
      if (i < k) {
        const p = g.punkt(j, x)
        if (p.teil !== 'bogen') {
          const yk = p.y - 0.08 * g.U
          teile.push(<line key={`k${i}`} x1={p.x - 0.05 * g.U} x2={p.x + 0.05 * g.U} y1={yk} y2={yk} stroke={dunkel ? '#9aa0aa' : '#3a3a3a'} strokeWidth={Math.max(1.5, 0.025 * g.U)} pointerEvents="none" />)
        }
      }
      teile.push(wagenBild(w, WAGEN[w].bild, x, g.U, j, {
        blass: aktiv && i >= k, tippen: aktiv ? () => kuppeln(i + 1) : undefined,
        label: aktiv ? `${WAGEN[w].name}: bis hier mitnehmen` : undefined,
      }))
      x += g.U
    })
    // wo abgekuppelt ist: ein feiner roter Strich
    if (aktiv && k < wagen.length) {
      const p = g.punkt(j, s + LOK_PLATZ * g.U + k * g.U + (LUECKE * g.U) / 2)
      teile.push(<path key="ab" d={`M${p.x} ${p.y - g.bildH(WAGEN[wagen[k]].bild) - 6} V${p.y + 4}`} stroke={dunkel ? ROT_DUNKEL : ROT} strokeWidth={2} strokeDasharray="3 3" pointerEvents="none" />)
    }
    return teile
  }

  const brett = () => {
    if (!g || !raetsel || !lage) return null
    const a = raetsel.anlage
    const schiene = dunkel ? '#7d8390' : '#5a5a5a'
    const schwelle = dunkel ? '#2c3240' : '#b8b0a3'
    const text = dunkel ? '#a8a8a8' : '#666666'
    const prell = dunkel ? '#7a2a36' : ROT
    /** der Weg eines Gleises als Linie; Gleis 1 mit Ausziehgleis und Bogen, die übrigen ab dem Bogen */
    const gleisPfad = (j: number, von = j === 0 ? -0.15 * g.U : g.Lh + g.bogen, bis = g.ende[j] + 0.12 * g.U) => {
      const n = 60
      let d = ''
      for (let i = 0; i <= n; i++) { const p = g.punkt(j, von + ((bis - von) * i) / n); d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}` }
      return d
    }
    const strich = (j: number, s: number) => { const p = g.punkt(j, s); return <line key={`${j}-${s}`} x1={p.x} x2={p.x} y1={p.y + 4} y2={p.y + 8} stroke={schiene} strokeWidth={1} /> }
    const prellbock = (j: number, s: number, links: boolean) => {
      const p = g.punkt(j, s), b = Math.max(4, 0.07 * g.U)
      return <g key={`p${j}-${s}`}>
        <rect x={links ? p.x - b : p.x} y={p.y - 0.17 * g.U} width={b} height={0.17 * g.U} fill={prell} rx={1} />
        {dunkel && <circle cx={p.x + (links ? -b / 2 : b / 2)} cy={p.y - 0.22 * g.U} r={0.12 * g.U} fill="url(#ra-rot)" />}
      </g>
    }
    // während der Fahrt die stehenden Wagen der Fahrt, sonst die der Lage
    let zugTeile: ReactNode = null
    let stehen = lage.gleise
    if (fahrt) {
      const t = Math.min(1, Math.max(0, (jetzt - fahrt.t0) / fahrt.dauer))
      const s = fahrt.von + (fahrt.nach - fahrt.von) * weich(t)
      stehen = fahrt.stehen
      zugTeile = zugZeichnen(s, fahrt.j, fahrt.gruppe, fahrt.gruppe.length, false, true)
    } else if (lage.ort < 0) {
      zugTeile = zugZeichnen(lokImAuszieh(lage.zug.length), 0, lage.zug, lage.zug.length, false, false)
    } else {
      zugTeile = zugZeichnen(lokImGleis(lage.ort, lage.zug.length, lage.k), lage.ort, lage.zug, lage.k, !fertig, false)
    }
    // der Tipp blinkt: ein Gleis als karminrotes Band, ein Fahrzeug mit einem Rahmen
    const blinken = <animate attributeName="opacity" values="0.15;0.85;0.15" dur="1.1s" repeatCount="indefinite" />
    let tippZeichen: ReactNode = null
    if (tipp && !fahrt && tipp.gleis !== undefined) {
      const d = tipp.gleis < 0 ? gleisPfad(0, -0.15 * g.U, g.Lh) : gleisPfad(tipp.gleis, g.Lh + g.bogen)
      tippZeichen = <path d={d} fill="none" stroke={dunkel ? ROT_DUNKEL : ROT} strokeWidth={10} strokeLinecap="round" pointerEvents="none">{blinken}</path>
    } else if (tipp && !fahrt && tipp.fahrzeug !== undefined && lage.ort >= 0) {
      const lokS = lokImGleis(lage.ort, lage.zug.length, lage.k), i = tipp.fahrzeug
      const s0 = i === 0 ? lokS : lokS + LOK_PLATZ * g.U + (i - 1) * g.U + (i - 1 >= lage.k ? LUECKE * g.U : 0)
      const len = i === 0 ? LOK_PLATZ * g.U : g.U, name = i === 0 ? LOK : WAGEN[lage.zug[i - 1]].bild
      const p = g.punkt(lage.ort, s0 + len / 2), h = g.bildH(name)
      tippZeichen = <rect x={p.x - len / 2} y={p.y - h - 5} width={len} height={h + 9} rx={6} fill="none" stroke={dunkel ? ROT_DUNKEL : ROT} strokeWidth={3} pointerEvents="none">{blinken}</rect>
    }
    const geister = raetsel.ziel.map((w, i) => wagenBild(`geist-${w}`, WAGEN[w].bild, g.ende[0] - (raetsel.ziel.length - i) * g.U, g.U, 0, { geist: true }))
    const stehende = stehen.flatMap((ws, j) => ws.map((w, i) => wagenBild(w, WAGEN[w].bild, g.ende[j] - (ws.length - i) * g.U, g.U, j)))
    const trefferH = g.zeile - 2
    const name = (j: number) => `Gleis ${j + 1}${j === 0 ? ' · Ziel' : ''}`
    const links = (j: number) => g.punkt(j, g.ende[j] + 0.12 * g.U).x
    return (
      <svg width={g.breiteSvg} height={g.hoehe} viewBox={`0 0 ${g.breiteSvg} ${g.hoehe}`} className="mx-auto block select-none" role="group" aria-label="Rangiergleise">
        <defs>
          {(['l', 'r'] as const).map((s) => (
            <linearGradient key={s} id={`ra-kegel-${s}`} x1={s === 'l' ? 1 : 0} x2={s === 'l' ? 0 : 1} y1="0" y2="0">
              <stop offset="0" stopColor="#fff3cf" stopOpacity={0.55} /><stop offset="1" stopColor="#fff3cf" stopOpacity={0} />
            </linearGradient>
          ))}
          {([['lampe', '#fff6d8'], ['rot', '#ff3b30'], ['warm', '#ffcf7a']] as const).map(([n, c]) => (
            <radialGradient key={n} id={`ra-${n}`}>
              <stop offset="0" stopColor={c} stopOpacity={1} /><stop offset="0.4" stopColor={c} stopOpacity={0.5} /><stop offset="1" stopColor={c} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {/* bei Nacht: warmes Licht zweier Lampen über dem Gleisfeld (erfunden) */}
        {dunkel && [g.xJ - 0.4 * g.U, g.xJ - 2.6 * g.U].map((x, i) => (
          <circle key={`l${i}`} cx={x} cy={g.yGleis(0) - 0.2 * g.U} r={1.7 * g.U} fill="url(#ra-warm)" opacity={0.13} pointerEvents="none" />
        ))}
        {/* Gleise: Schwellen, Schiene, Plätze als feine Striche, Prellböcke */}
        <g pointerEvents="none">
          {a.gleise.map((_, j) => <path key={`s${j}`} d={gleisPfad(j)} fill="none" stroke={schwelle} strokeWidth={Math.max(6, 0.09 * g.U)} strokeDasharray="2 5" />)}
          {a.gleise.map((_, j) => <path key={`r${j}`} d={gleisPfad(j)} fill="none" stroke={schiene} strokeWidth={2} />)}
          {a.gleise.flatMap((c, j) => Array.from({ length: c + 1 }, (_, i) => strich(j, g.ende[j] - i * g.U)))}
          {Array.from({ length: a.auszieh + 1 }, (_, i) => strich(0, g.xH0 + LOK_PLATZ * g.U + i * g.U))}
          {a.gleise.map((_, j) => prellbock(j, g.ende[j] + 0.1 * g.U, true))}
          {prellbock(0, -0.15 * g.U, true)}
        </g>
        {/* Namen und Platz */}
        <text x={Math.max(3, g.xA - 0.1 * g.U)} y={g.y0 + 20} fontSize={11} fill={text}>Ausziehgleis · {a.auszieh}</text>
        {a.gleise.map((c, j) => (
          <text key={`t${j}`} x={Math.max(3, links(j) - 0.1 * g.U)} y={g.yGleis(j) + 20} fontSize={11} fill={j === 0 ? (dunkel ? ROT_DUNKEL : ROT) : text} fontWeight={j === 0 ? 700 : 400}>{name(j)} · {c}</text>
        ))}
        {/* Treffer: je Gleis eine Fläche */}
        <rect x={g.xA - 0.3 * g.U} y={g.y0 - trefferH + 12} width={g.xJ - g.xA + 0.3 * g.U} height={trefferH} fill="transparent" style={{ cursor: 'pointer' }} onClick={() => gleisTippen(-1)}
              role="button" aria-label="Ausziehgleis" />
        {a.gleise.map((_, j) => {
          const x0 = links(j) - 0.3 * g.U, x1 = j === 0 ? g.xJ + g.r : g.xJ - g.Z / 2
          return <rect key={`h${j}`} x={x0} y={g.yGleis(j) - trefferH + 12} width={x1 - x0} height={trefferH}
                       fill="transparent" style={{ cursor: 'pointer' }} onClick={() => gleisTippen(j)} role="button" aria-label={name(j)} />
        })}
        {geister}
        {stehende}
        {zugTeile}
        {tippZeichen}
      </svg>
    )
  }
  const hinweis = () => {
    if (!lage || fertig) return ''
    if (fahrt) return 'Die Lok fährt …'
    if (lage.ort < 0) return lage.zug.length ? 'Tippe ein Gleis an: Die Lok schiebt die Wagen hinein und kuppelt an.' : 'Tippe ein Gleis an: Die Lok fährt hin und kuppelt an die Wagen dort.'
    const mit = lage.k
    return `${mit === 0 ? 'Kein Wagen hängt' : mit === 1 ? '1 Wagen hängt' : `${mit} Wagen hängen`} an der Lok. Tippe den letzten Wagen an, den sie mitnehmen soll, dann ein anderes Gleis.`
  }

  const auftrag = (r: Raetsel) => {
    // so gross wie die Wagen im Brett (für Kinder grösser), aber auf dem Handy höchstens so, dass der Auftrag in eine Zeile passt
    const summe = r.ziel.reduce((x, w) => x + MASSE[WAGEN[w].bild].w / 140, 0)
    const zeile = (breite - 40 - 8 * r.ziel.length) / summe
    const h = kind ? Math.max(34, 0.4 * (g?.U ?? 0)) : Math.min(Math.max(19, 0.264 * (g?.U ?? 0)), Math.max(14, zeile))
    return (
      <div className="flex flex-wrap items-end gap-1.5">
        {/* so, wie sie auf Gleis 1 stehen sollen: links der Prellbock, rechts die Weiche */}
        {[...r.ziel].reverse().map((w) => {
          const m = MASSE[WAGEN[w].bild], hb = (h * m.h) / 140
          return <img key={w} src={bildVon(WAGEN[w].bild)} alt={WAGEN[w].name} style={{ height: hb, width: (hb * m.w) / m.h }} className="-scale-x-100" />
        })}
      </div>
    )
  }

  const wahlKnoepfe = <T extends string | boolean>(titel: string, wert: T, optionen: Array<[T, ReactNode]>, setzen: (w: T) => void, klassen = '',
    gesperrt: (w: T) => boolean = () => false) => (
    <fieldset className="mt-5">
      <legend className="text-sm text-sbb-metal dark:text-sbb-storm">{titel}</legend>
      <div className={`segmente mt-1.5 grid ${klassen}`} style={klassen ? undefined : { gridTemplateColumns: `repeat(${optionen.length}, minmax(0, 1fr))` }}>
        {optionen.map(([w, t]) => (
          <button key={String(w)} type="button" aria-pressed={wert === w} onClick={() => { if (wert !== w) reiterTon(); setzen(w) }} disabled={gesperrt(w)}
                  className="segment whitespace-normal px-1 py-2 text-sm leading-tight disabled:cursor-not-allowed disabled:opacity-45">{t}</button>
        ))}
      </div>
    </fieldset>
  )
  const sterne = (n: number, klasse: string) => (
    <span className={klasse} aria-label={`${n} von 3 Sternen`}>{'★'.repeat(n)}<span className="opacity-30">{'★'.repeat(3 - n)}</span></span>
  )
  const sterneBei = (id: string) => {
    const b = fort.beste[id], r = RAETSEL.find((x) => x.id === id)
    const n = fort.sterne[id] ?? (b !== undefined && r ? sterneVon(b, r.beste) : 0)
    if (!n || kind) return null
    return sterne(n, 'block text-xs tracking-widest')
  }

  const knopf = 'min-h-10 rounded-lg border border-sbb-cloud bg-white px-3 text-sm font-bold hover:border-sbb-black disabled:opacity-40 dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white'
  const rotKnopf = 'min-h-10 rounded-lg bg-sbb-red px-4 text-sm font-bold text-white hover:bg-sbb-red125'
  const naechstes = raetsel && raetsel.id !== 'zufall' ? RAETSEL[RAETSEL.findIndex((x) => x.id === raetsel.id) + 1] : undefined

  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { zuggeraeuschAus(); window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Rangieren">
        <div className="mt-2 space-y-2 leading-relaxed">
          <p>Die Wagen stehen durcheinander. Bring sie mit der Lok in die verlangte Reihenfolge auf <b>Gleis 1</b>. Der Auftrag zeigt die Wagen so, wie sie dort stehen sollen; auf Gleis 1 sind sie blass vorgezeichnet. Die Lok fährt durch den Bogen rechts vom Ausziehgleis in die Gleise darunter.</p>
          <p><b>Fahren:</b> Tippe ein Gleis an. Die Lok fährt mit allen Wagen, die an ihr hängen, hinein und kuppelt an die Wagen, die dort stehen.</p>
          <p><b>Abkuppeln:</b> Steht die Lok in einem Gleis, tippe den letzten Wagen an, den sie mitnehmen soll. Die Wagen dahinter bleiben stehen. Tippst du die Lok an, bleiben alle stehen. Tippe dann ein anderes Gleis an.</p>
          <p><b>Platz:</b> Die Zahl beim Namen sagt, wie viele Wagen auf ein Gleis passen. Ins Ausziehgleis passen nur wenige. Beim Ankuppeln dürfen die Wagen über die Weiche hinausragen, stehen bleiben dürfen sie dort nicht.</p>
          {!kind && <p><b>Fahrten:</b> Jeder Besuch in einem Gleis ist eine Fahrt. Mit der kleinsten Zahl Fahrten gibt es drei Sterne, bis anderthalbmal so viele zwei.</p>}
          <p><b>Tipp:</b> Der Knopf «Tipp» zeigt die nächste Fahrt der besten Lösung: Das Gleis oder der Wagen blinkt.{!kind && ' Wer einen Tipp braucht, bekommt einen Stern weniger.'}</p>
          <p><b>Grösser:</b> Ist die Anlage für den Bildschirm lang, zeigt das Brett die Wagen grösser und lässt sich seitwärts schieben; es folgt der Lok. Der Knopf «Ganze Anlage» zeigt alles auf einmal.</p>
        </div>
      </SpielTitel>

      {!raetsel || !lage ? (
        <>
          {wahlKnoepfe<string>('Rätsel', wahlGilt, [
            ...RAETSEL.map((r, i): [string, ReactNode] => [r.id, <span key={r.id}>{i + 1} · {r.titel}{offen(fort, i) ? sterneBei(r.id)
              : <span className="block text-xs">nach Rätsel {i}</span>}</span>]),
            ['zufall', 'Zufälliges Rätsel'],
          ], setWahl, 'grid-cols-2 md:grid-cols-4', (w) => { const i = RAETSEL.findIndex((x) => x.id === w); return i >= 0 && !offen(fort, i) })}
          {!kind && <p className="mt-1.5 text-sm text-sbb-metal dark:text-sbb-storm">Die Rätsel öffnen sich der Reihe nach; für Kinder und das zufällige Rätsel sind alle offen.</p>}
          {wahlGilt === 'zufall' && wahlKnoepfe<ZufallGroesse>('Grösse', zufallGroesse,
            (Object.keys(ZUFALL_GROESSEN) as ZufallGroesse[]).map((k) => [k, `${ZUFALL_GROESSEN[k].wagen} Wagen, ${ZUFALL_GROESSEN[k].anlage.gleise.length} Gleise`]), setZufallGroesse)}
          {wahlKnoepfe<boolean>('Spielart', kind, [[false, 'Mit Fahrten und Sternen'], [true, 'Für Kinder: ohne Zählen, grosse Bilder']], (k) => fortSetzen({ kind: k }))}
          <div className="mt-6"><button type="button" onClick={spielen} className={SPIELEN_KNOPF}>Spielen</button></div>
          {!kind && <div className="mt-6"><SpielVerlauf spiel="rangieren" zugeklappt /></div>}
        </>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div>
              <p className="text-sm text-sbb-metal dark:text-sbb-storm">{raetsel.titel} · Auftrag für Gleis 1</p>
              <div className="mt-1">{auftrag(raetsel)}</div>
              {!kind && <p className="mt-0.5 text-xs text-sbb-metal dark:text-sbb-storm">{[...raetsel.ziel].reverse().map((w) => WAGEN[w].name).join(', ')}</p>}
            </div>
            {!kind && (
              <p className="text-sm tabular-nums" aria-live="polite">
                <span className="text-2xl font-bold">{lage.fahrten}</span> <span className="text-sbb-metal dark:text-sbb-storm">{lage.fahrten === 1 ? 'Fahrt' : 'Fahrten'} · beste Lösung {raetsel.beste}{tippGenutzt ? ' · mit Tipp' : ''}</span>
              </p>
            )}
          </div>

          {/* auf dem Handy über die ganze Breite; mit «Grösser» seitwärts zu schieben */}
          <div ref={brettRef} className={`relative -mx-4 mt-3 overflow-hidden sm:mx-0 sm:rounded-lg ${dunkel ? 'bg-[#0d1629]' : 'bg-[#eef0e8]'}`}>
            <div ref={schiebRef} className={`py-2 ${g?.gross ? 'overflow-x-auto' : ''}`}>{brett()}</div>
          </div>
          <p className="mt-2 min-h-10 text-sm text-sbb-metal dark:text-sbb-storm" aria-live="polite">
            {meldung ? <span className="text-sbb-red dark:text-[#d63a55]">{meldung}</span>
              : rechnet ? 'Das Spiel sucht die beste nächste Fahrt …'
              : tipp ? <span className="font-bold text-sbb-black dark:text-sbb-white">Tipp: {tipp.text}</span> : hinweis()}
          </p>

          {fertig && (
            <div className="kachel mt-2 p-4 text-center" aria-live="polite">
              <p className="text-2xl font-bold">{kind ? 'Super rangiert!' : 'Auftrag erfüllt!'}</p>
              {!kind && (
                <>
                  {sterne(sterneMit(lage.fahrten), 'mt-1 block text-3xl tracking-widest text-sbb-red dark:text-[#d63a55]')}
                  <p className="mt-1 text-sm text-sbb-metal dark:text-sbb-storm">
                    {lage.fahrten} Fahrten{lage.fahrten <= raetsel.beste ? ', die beste Lösung!' : ` · es geht mit ${raetsel.beste}`}{tippGenutzt ? ' · mit Tipp ein Stern weniger' : ''}
                  </p>
                </>
              )}
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {naechstes && <button type="button" onClick={() => { setWahl(naechstes.id); fortSetzen({ zuletzt: naechstes.id }); starten(naechstes) }} className={rotKnopf}>Nächstes Rätsel</button>}
                {raetsel.id === 'zufall' && <button type="button" onClick={() => starten(zufallsRaetsel(zufallGroesse))} className={rotKnopf}>Neues Rätsel</button>}
                <button type="button" onClick={() => starten(raetsel)} className={knopf}>Nochmals</button>
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={tippGeben} disabled={fertig || !!fahrt || rechnet} className={knopf}>Tipp</button>
            <button type="button" onClick={rueckgaengig} disabled={!verlauf.length || !!fahrt} className={knopf}>↶ Rückgängig</button>
            {g?.grossMoeglich && (
              <button type="button" onClick={() => { reiterTon(); setGrossWahl(!g.gross) }} aria-pressed={g.gross} className={`${knopf} inline-flex items-center gap-1.5`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
                  <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21M7.5 10.5h6" />{!g.gross && <path d="M10.5 7.5v6" />}
                </svg>
                {g.gross ? 'Ganze Anlage' : 'Grösser'}
              </button>
            )}
            <button type="button" onClick={() => { reiterTon(); starten(raetsel) }} disabled={!!fahrt} className={knopf}>Neu starten</button>
            <button type="button" onClick={() => { zuggeraeuschAus(); setRaetsel(null); setLage(null); setFahrt(null) }} className={knopf}>Anderes Rätsel</button>
          </div>
          {fertig && !kind && <div className="mt-4"><SpielVerlauf spiel="rangieren" /></div>}
        </>
      )}

      <Klappe className="mt-6">
        <p className="text-sm text-sbb-metal dark:text-sbb-storm">Gleisanlage, Wagen und Rätsel sind fürs Spiel erfunden, nach dem Vorbild der Rangierrätsel der Modellbahner. Die beste Zahl Fahrten rechnet das Spiel mit einer vollständigen Suche über alle Stellungen; eine Fahrt ist ein Besuch in einem Gleis.</p>
        <p className="text-sm text-sbb-metal dark:text-sbb-storm">Die Lok und die Wagen sind die Bilder des Gleisbaus. Das Rollen und das Kuppeln sind gerechnete Klänge, der Pfiff ist eine Aufnahme («Referee whistle blow gymnasium» von SpliceSound, freesound.org, CC0).</p>
        <p className="text-sm text-sbb-metal dark:text-sbb-storm">Der Fortschritt bleibt nur auf diesem Gerät.</p>
      </Klappe>
    </div>
  )
}
